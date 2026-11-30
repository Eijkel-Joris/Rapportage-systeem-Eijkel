"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { controleerCode, vraagInloglinkAan, type InlogStatus } from "./acties";

export function InlogFormulier({ volgende }: { volgende?: string }) {
  const [status, actie, bezig] = useActionState<InlogStatus, FormData>(
    async (vorige, formData) =>
      formData.get("_stap") === "code" ? controleerCode(vorige, formData) : vraagInloglinkAan(vorige, formData),
    { stap: "email" },
  );

  if (status.stap === "code") {
    return (
      <form action={actie} className="grid gap-4">
        <input type="hidden" name="_stap" value="code" />
        <input type="hidden" name="volgende" value={volgende ?? ""} />
        {status.melding && <Alert variant="succes">{status.melding}</Alert>}
        <p className="text-sm text-muted-foreground">
          Klik op de link in de e-mail, of vul hieronder de 6-cijferige code in die naar <strong>{status.email}</strong>{" "}
          is gestuurd.
        </p>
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
            className="h-14 text-center text-2xl tracking-[0.5em]"
            aria-invalid={Boolean(status.fout)}
          />
        </div>
        {status.fout && <Alert variant="destructive">{status.fout}</Alert>}
        <Button type="submit" size="lg" disabled={bezig}>
          {bezig ? "Bezig…" : "Inloggen met code"}
        </Button>
        <Button type="button" variant="link" onClick={() => window.location.reload()}>
          Ander e-mailadres gebruiken
        </Button>
      </form>
    );
  }

  return (
    <form action={actie} className="grid gap-4">
      <input type="hidden" name="_stap" value="email" />
      <div className="grid gap-2">
        <Label htmlFor="email">E-mailadres</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          className="h-12 text-base"
          aria-invalid={Boolean(status.fout)}
        />
      </div>
      {status.fout && <Alert variant="destructive">{status.fout}</Alert>}
      <Button type="submit" size="lg" disabled={bezig}>
        {bezig ? "Bezig…" : "Stuur inloglink"}
      </Button>
      <p className="text-xs text-muted-foreground">
        Je ontvangt een e-mail met een inloglink en een code. Er is geen wachtwoord nodig. Accounts worden aangemaakt
        door kantoor.
      </p>
    </form>
  );
}
