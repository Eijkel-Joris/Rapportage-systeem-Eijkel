"use client";

import exifr from "exifr";
import { binnenRd, wgs84NaarRd } from "@/lib/geo/rd";

export const MAX_FOTO_PX = 2000;
export const MAX_THUMB_PX = 400;

export interface VerwerkteFoto {
  blob: Blob;
  thumb: Blob;
  breedte: number;
  hoogte: number;
  genomen_op: string | null;
  /** RD-coördinaat uit EXIF-GPS (of later handmatig). */
  locatie: [number, number] | null;
}

async function naarJpeg(bron: ImageBitmap, maxPx: number, kwaliteit: number) {
  const schaal = Math.min(1, maxPx / Math.max(bron.width, bron.height));
  const b = Math.round(bron.width * schaal);
  const h = Math.round(bron.height * schaal);
  const canvas = document.createElement("canvas");
  canvas.width = b;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bron, 0, 0, b, h);
  const blob = await new Promise<Blob>((ok, fout) =>
    canvas.toBlob((x) => (x ? ok(x) : fout(new Error("Foto kon niet worden verwerkt"))), "image/jpeg", kwaliteit),
  );
  return { blob, breedte: b, hoogte: h };
}

/** Comprimeer client-side naar max. 2000 px (JPEG) + thumbnail, en lees EXIF-tijd en -GPS uit. */
export async function verwerkFoto(bestand: File): Promise<VerwerkteFoto> {
  let genomen_op: string | null = null;
  let locatie: [number, number] | null = null;
  try {
    const exif = await exifr.parse(bestand, { gps: true, pick: ["DateTimeOriginal", "latitude", "longitude"] });
    if (exif?.DateTimeOriginal instanceof Date && !Number.isNaN(exif.DateTimeOriginal.getTime())) {
      genomen_op = exif.DateTimeOriginal.toISOString();
    }
    if (typeof exif?.latitude === "number" && typeof exif?.longitude === "number") {
      const [x, y] = wgs84NaarRd(exif.latitude, exif.longitude);
      if (binnenRd(x, y)) locatie = [x, y];
    }
  } catch {
    // Geen of onleesbare EXIF: geen probleem.
  }
  const bitmap = await createImageBitmap(bestand, { imageOrientation: "from-image" });
  try {
    const groot = await naarJpeg(bitmap, MAX_FOTO_PX, 0.82);
    const klein = await naarJpeg(bitmap, MAX_THUMB_PX, 0.7);
    return { blob: groot.blob, thumb: klein.blob, breedte: groot.breedte, hoogte: groot.hoogte, genomen_op, locatie };
  } finally {
    bitmap.close();
  }
}

/** Huidige GPS-positie in RD (of null), met korte time-out zodat het formulier niet blijft hangen. */
export function huidigeLocatieRd(timeoutMs = 8000): Promise<[number, number] | null> {
  if (typeof navigator === "undefined" || !navigator.geolocation) return Promise.resolve(null);
  return new Promise((ok) => {
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const [x, y] = wgs84NaarRd(p.coords.latitude, p.coords.longitude);
        ok(binnenRd(x, y) ? [x, y] : null);
      },
      () => ok(null),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60_000 },
    );
  });
}
