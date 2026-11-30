"use client";

import { LogOut } from "lucide-react";
import { wachtrijOverzicht, wisLokaleGegevens } from "@/lib/veld/wachtrij";

/** Uitloggen in de veld-app: waarschuwt bij niet-verzonden werk en wist daarna lokale gegevens. */
export function VeldUitlogKnop() {
  async function opVersturen(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const { registraties, fotos } = await wachtrijOverzicht();
    const open = registraties.length + fotos.length;
    if (open > 0 && !window.confirm(`Er ${open === 1 ? "is" : "zijn"} nog ${open} item(s) niet verzonden. Als je uitlogt gaan die verloren. Toch uitloggen?`)) {
      return;
    }
    await wisLokaleGegevens();
    form.submit();
  }
  return (
    <form action="/auth/uitloggen" method="post" onSubmit={opVersturen}>
      <button type="submit" aria-label="Uitloggen" className="flex size-11 items-center justify-center rounded-md hover:bg-white/10">
        <LogOut className="size-5" aria-hidden />
      </button>
    </form>
  );
}
