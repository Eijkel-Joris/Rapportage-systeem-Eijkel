"use client";

import { useState } from "react";
import { ActieFormulier, Veld } from "@/components/actie-formulier";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { ROLLEN, ROL_LABEL, type Rol } from "@/lib/rollen";
import { maakGebruiker } from "./acties";

export function NieuweGebruiker({ organisaties }: { organisaties: { id: string; naam: string }[] }) {
  const [rol, setRol] = useState<Rol>("hovenier");
  return (
    <ActieFormulier actie={maakGebruiker} knop="Account aanmaken" resetBijSucces>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Veld label="Naam" htmlFor="ng-naam">
          <Input id="ng-naam" name="naam" required />
        </Veld>
        <Veld label="E-mailadres" htmlFor="ng-email">
          <Input id="ng-email" name="email" type="email" required />
        </Veld>
        <Veld label="Telefoon" htmlFor="ng-tel">
          <Input id="ng-tel" name="telefoon" type="tel" />
        </Veld>
        <Veld label="Rol" htmlFor="ng-rol">
          <NativeSelect id="ng-rol" name="rol" value={rol} onChange={(e) => setRol(e.target.value as Rol)}>
            {ROLLEN.map((r) => (
              <option key={r} value={r}>
                {ROL_LABEL[r]}
              </option>
            ))}
          </NativeSelect>
        </Veld>
        {rol === "opdrachtgever" && (
          <Veld label="Organisatie" htmlFor="ng-org">
            <NativeSelect id="ng-org" name="organisatie_id" required defaultValue="">
              <option value="" disabled>
                Kies een opdrachtgever…
              </option>
              {organisaties.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.naam}
                </option>
              ))}
            </NativeSelect>
          </Veld>
        )}
      </div>
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" name="stuur_uitnodiging" defaultChecked className="size-5" />
        Stuur direct een inloglink per e-mail
      </label>
    </ActieFormulier>
  );
}
