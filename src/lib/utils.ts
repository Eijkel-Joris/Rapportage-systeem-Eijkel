import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const datumFormatter = new Intl.DateTimeFormat("nl-NL", {
  timeZone: "Europe/Amsterdam",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const datumTijdFormatter = new Intl.DateTimeFormat("nl-NL", {
  timeZone: "Europe/Amsterdam",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** dd-mm-jjjj */
export function formatDatum(waarde: string | Date | null | undefined): string {
  if (!waarde) return "–";
  return datumFormatter.format(new Date(waarde));
}

/** dd-mm-jjjj uu:mm */
export function formatDatumTijd(waarde: string | Date | null | undefined): string {
  if (!waarde) return "–";
  return datumTijdFormatter.format(new Date(waarde));
}
