import { Suspense } from "react";
import { redirect } from "next/navigation";
import { huidigeGebruiker } from "@/lib/auth";
import { INGANG } from "@/lib/rollen";

async function Doorsturen() {
  const gebruiker = await huidigeGebruiker();
  redirect(gebruiker?.actief ? INGANG[gebruiker.rol] : "/inloggen");
  return null;
}

// De proxy stuurt "/" al door naar de juiste ingang; dit is een vangnet.
export default function Start() {
  return (
    <Suspense>
      <Doorsturen />
    </Suspense>
  );
}
