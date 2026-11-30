import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Veld } from "@/components/actie-formulier";
import { PROJECT_STATUSSEN, PROJECT_STATUS_LABEL } from "@/lib/validatie/beheer";

export interface ProjectWaarden {
  nummer?: string;
  naam?: string;
  type?: "aanleg" | "onderhoud";
  status?: string;
  opdrachtgever_id?: string | null;
  projectleider_id?: string | null;
  adres?: string | null;
  postcode?: string | null;
  plaats?: string | null;
  startdatum?: string | null;
  einddatum?: string | null;
  omschrijving?: string | null;
  portaal_zichtbaar?: boolean;
  portaal_toon_uren?: boolean;
  portaal_toon_prijzen?: boolean;
  portaal_toon_kaart?: boolean;
  interne_notities?: string | null;
  budget_totaal?: number | null;
}

export function ProjectVelden({
  waarden,
  opdrachtgevers,
  projectleiders,
  typeVast = false,
}: {
  waarden: ProjectWaarden;
  opdrachtgevers: { id: string; naam: string }[];
  projectleiders: { id: string; naam: string }[];
  typeVast?: boolean;
}) {
  const vinkjes = [
    ["portaal_zichtbaar", "Zichtbaar in het opdrachtgeversportaal", waarden.portaal_zichtbaar ?? true],
    ["portaal_toon_kaart", "Kaart en tekening tonen in portaal", waarden.portaal_toon_kaart ?? true],
    ["portaal_toon_uren", "Uren per persoon tonen in portaal", waarden.portaal_toon_uren ?? false],
    ["portaal_toon_prijzen", "Prijzen en bedragen tonen in portaal", waarden.portaal_toon_prijzen ?? false],
  ] as const;

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 md:grid-cols-3">
        <Veld label="Projectnummer" htmlFor="p-nummer">
          <Input id="p-nummer" name="nummer" defaultValue={waarden.nummer} required />
        </Veld>
        <Veld label="Projectnaam" htmlFor="p-naam" className="md:col-span-2">
          <Input id="p-naam" name="naam" defaultValue={waarden.naam} required />
        </Veld>
        <Veld label="Type" htmlFor="p-type" hint={typeVast ? "Vast zodra er posten zijn." : undefined}>
          <NativeSelect id="p-type" name="type" defaultValue={waarden.type ?? "aanleg"}>
            <option value="aanleg">Aanleg</option>
            <option value="onderhoud">Onderhoud</option>
          </NativeSelect>
        </Veld>
        <Veld label="Status" htmlFor="p-status">
          <NativeSelect id="p-status" name="status" defaultValue={waarden.status ?? "voorbereiding"}>
            {PROJECT_STATUSSEN.map((s) => (
              <option key={s} value={s}>
                {PROJECT_STATUS_LABEL[s]}
              </option>
            ))}
          </NativeSelect>
        </Veld>
        <Veld label="Opdrachtgever" htmlFor="p-og">
          <NativeSelect id="p-og" name="opdrachtgever_id" defaultValue={waarden.opdrachtgever_id ?? ""}>
            <option value="">– geen –</option>
            {opdrachtgevers.map((o) => (
              <option key={o.id} value={o.id}>
                {o.naam}
              </option>
            ))}
          </NativeSelect>
        </Veld>
        <Veld label="Projectleider" htmlFor="p-pl">
          <NativeSelect id="p-pl" name="projectleider_id" defaultValue={waarden.projectleider_id ?? ""}>
            <option value="">– geen –</option>
            {projectleiders.map((o) => (
              <option key={o.id} value={o.id}>
                {o.naam}
              </option>
            ))}
          </NativeSelect>
        </Veld>
        <Veld label="Startdatum" htmlFor="p-start">
          <Input id="p-start" name="startdatum" type="date" defaultValue={waarden.startdatum ?? ""} />
        </Veld>
        <Veld label="Einddatum" htmlFor="p-eind">
          <Input id="p-eind" name="einddatum" type="date" defaultValue={waarden.einddatum ?? ""} />
        </Veld>
        <Veld label="Adres" htmlFor="p-adres">
          <Input id="p-adres" name="adres" defaultValue={waarden.adres ?? ""} />
        </Veld>
        <Veld label="Postcode" htmlFor="p-pc">
          <Input id="p-pc" name="postcode" defaultValue={waarden.postcode ?? ""} />
        </Veld>
        <Veld label="Plaats" htmlFor="p-plaats">
          <Input id="p-plaats" name="plaats" defaultValue={waarden.plaats ?? ""} />
        </Veld>
        <Veld label="Omschrijving (zichtbaar voor hoveniers en opdrachtgever)" htmlFor="p-oms" className="md:col-span-3">
          <Textarea id="p-oms" name="omschrijving" defaultValue={waarden.omschrijving ?? ""} />
        </Veld>
      </div>

      <fieldset className="grid gap-4 rounded-lg border border-amber-300 bg-amber-50/50 p-4 md:grid-cols-3">
        <legend className="px-1 text-sm font-medium">Intern (alleen beheerders)</legend>
        <Veld label="Interne notities" htmlFor="p-intern" className="md:col-span-2">
          <Textarea id="p-intern" name="interne_notities" defaultValue={waarden.interne_notities ?? ""} />
        </Veld>
        <Veld label="Budget totaal (€)" htmlFor="p-budget">
          <Input
            id="p-budget"
            name="budget_totaal"
            inputMode="decimal"
            defaultValue={waarden.budget_totaal != null ? String(waarden.budget_totaal).replace(".", ",") : ""}
          />
        </Veld>
      </fieldset>

      <fieldset className="grid gap-1 rounded-lg border p-4">
        <legend className="px-1 text-sm font-medium">Opdrachtgeversportaal</legend>
        {vinkjes.map(([naam, label, aan]) => (
          <label key={naam} className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" name={naam} defaultChecked={aan} className="size-5" />
            {label}
          </label>
        ))}
      </fieldset>
    </div>
  );
}
