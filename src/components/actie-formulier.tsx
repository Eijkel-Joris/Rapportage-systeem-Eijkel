"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import type { ActieResultaat } from "@/lib/auth";

type Actie = (vorige: ActieResultaat | null, formData: FormData) => Promise<ActieResultaat>;

/** Formulier rond een server action: toont fouten inline en succes als toast. */
export function ActieFormulier({
  actie,
  children,
  knop = "Opslaan",
  resetBijSucces = false,
  className,
}: {
  actie: Actie;
  children: React.ReactNode;
  knop?: string;
  resetBijSucces?: boolean;
  className?: string;
}) {
  const [resultaat, verstuur, bezig] = useActionState<ActieResultaat | null, FormData>(actie, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resultaat?.ok) {
      if (resultaat.melding) toast.success(resultaat.melding);
      if (resetBijSucces) formRef.current?.reset();
    }
  }, [resultaat, resetBijSucces]);

  return (
    <form ref={formRef} action={verstuur} className={cn("grid gap-4", className)}>
      {children}
      {resultaat && !resultaat.ok && <Alert variant="destructive">{resultaat.fout}</Alert>}
      <div>
        <Button type="submit" disabled={bezig}>
          {bezig ? "Bezig…" : knop}
        </Button>
      </div>
    </form>
  );
}

/** Knop die direct een server action uitvoert (met optionele bevestiging). */
export function ActieKnop({
  actie,
  children,
  bevestiging,
  variant = "outline",
  size = "sm",
}: {
  actie: () => Promise<ActieResultaat>;
  children: React.ReactNode;
  bevestiging?: string;
  variant?: "outline" | "destructive" | "ghost" | "default" | "secondary";
  size?: "sm" | "default";
}) {
  const [, verstuur, bezig] = useActionState<null, FormData>(async () => {
    const r = await actie();
    if (r.ok) toast.success(r.melding ?? "Gelukt");
    else toast.error(r.fout);
    return null;
  }, null);
  return (
    <form
      action={verstuur}
      onSubmit={(e) => {
        if (bevestiging && !window.confirm(bevestiging)) e.preventDefault();
      }}
    >
      <Button type="submit" variant={variant} size={size} disabled={bezig}>
        {children}
      </Button>
    </form>
  );
}

export function Veld({
  label,
  htmlFor,
  children,
  hint,
  className,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-2", className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
