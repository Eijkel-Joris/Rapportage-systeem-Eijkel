"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { createClient } from "@/lib/supabase/client";

type Status =
  | { soort: "laden" }
  | { soort: "instellen"; factorId: string; qr: string; geheim: string }
  | { soort: "verifieren"; factorId: string }
  | { soort: "fout"; melding: string };

export function MfaFormulier({ volgende }: { volgende: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>({ soort: "laden" });
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);
  const gestart = useRef(false);

  useEffect(() => {
    // Eenmalig (React Strict Mode draait effects in dev twee keer → dubbele inschrijving).
    if (gestart.current) return;
    gestart.current = true;
    const supabase = createClient();
    (async () => {
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) return setStatus({ soort: "fout", melding: "Kon de 2FA-instellingen niet laden." });
      const geverifieerd = data.totp.find((f) => f.status === "verified");
      if (geverifieerd) return setStatus({ soort: "verifieren", factorId: geverifieerd.id });

      // Halfafgemaakte registraties opruimen en opnieuw beginnen.
      for (const f of data.all.filter((f) => f.factor_type === "totp" && f.status !== "verified")) {
        await supabase.auth.mfa.unenroll({ factorId: f.id });
      }
      const inschrijving = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: `Eijkelboom ${new Date().toISOString().slice(0, 16).replace("T", " ")} ${crypto.randomUUID().slice(0, 4)}`,
        issuer: "Eijkelboom",
      });
      if (inschrijving.error) return setStatus({ soort: "fout", melding: "Kon 2FA niet starten." });
      setStatus({
        soort: "instellen",
        factorId: inschrijving.data.id,
        qr: inschrijving.data.totp.qr_code,
        geheim: inschrijving.data.totp.secret,
      });
    })();
  }, []);

  async function verstuur(formData: FormData) {
    if (status.soort !== "instellen" && status.soort !== "verifieren") return;
    setBezig(true);
    setFout(null);
    const code = String(formData.get("code") ?? "").trim();
    const { error } = await createClient().auth.mfa.challengeAndVerify({ factorId: status.factorId, code });
    setBezig(false);
    if (error) return setFout("De code klopt niet. Controleer de tijd op je telefoon en probeer het opnieuw.");
    router.replace(volgende);
    router.refresh();
  }

  if (status.soort === "laden") return <p className="text-muted-foreground">Laden…</p>;
  if (status.soort === "fout") return <Alert variant="destructive">{status.melding}</Alert>;

  return (
    <form action={verstuur} className="grid gap-4">
      {status.soort === "instellen" ? (
        <>
          <p className="text-sm">
            Beheerders loggen in met een tweede stap. Scan de QR-code met een authenticator-app (bijv. Microsoft
            Authenticator, Google Authenticator of 1Password) en vul de code van 6 cijfers in.
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={status.qr} alt="QR-code voor de authenticator-app" className="mx-auto size-48 bg-white p-2" />
          <p className="text-xs text-muted-foreground">
            Kun je niet scannen? Voer deze sleutel handmatig in:{" "}
            <code data-testid="totp-geheim" className="break-all font-mono">
              {status.geheim}
            </code>
          </p>
        </>
      ) : (
        <p className="text-sm">Vul de code van 6 cijfers uit je authenticator-app in.</p>
      )}
      <div className="grid gap-2">
        <Label htmlFor="code">Code</Label>
        <Input
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={6}
          required
          autoFocus
          className="h-14 text-center text-2xl tracking-[0.5em]"
        />
      </div>
      {fout && <Alert variant="destructive">{fout}</Alert>}
      <Button type="submit" size="lg" disabled={bezig}>
        {bezig ? "Controleren…" : status.soort === "instellen" ? "Activeren" : "Bevestigen"}
      </Button>
    </form>
  );
}
