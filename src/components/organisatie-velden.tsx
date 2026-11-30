import { Input } from "@/components/ui/input";
import { Veld } from "@/components/actie-formulier";

type Org = {
  naam?: string | null;
  kvk_nummer?: string | null;
  adres?: string | null;
  postcode?: string | null;
  plaats?: string | null;
  telefoon?: string | null;
  email?: string | null;
};

export function OrganisatieVelden({ org = {} }: { org?: Org }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Veld label="Naam" htmlFor="org-naam" className="md:col-span-2">
        <Input id="org-naam" name="naam" defaultValue={org.naam ?? ""} required />
      </Veld>
      <Veld label="Adres" htmlFor="org-adres">
        <Input id="org-adres" name="adres" defaultValue={org.adres ?? ""} />
      </Veld>
      <div className="grid grid-cols-[8rem_1fr] gap-2">
        <Veld label="Postcode" htmlFor="org-pc">
          <Input id="org-pc" name="postcode" defaultValue={org.postcode ?? ""} placeholder="1234 AB" />
        </Veld>
        <Veld label="Plaats" htmlFor="org-plaats">
          <Input id="org-plaats" name="plaats" defaultValue={org.plaats ?? ""} />
        </Veld>
      </div>
      <Veld label="Telefoon" htmlFor="org-tel">
        <Input id="org-tel" name="telefoon" defaultValue={org.telefoon ?? ""} />
      </Veld>
      <Veld label="Algemeen e-mailadres" htmlFor="org-email">
        <Input id="org-email" name="email" type="email" defaultValue={org.email ?? ""} />
      </Veld>
      <Veld label="KvK-nummer" htmlFor="org-kvk">
        <Input id="org-kvk" name="kvk_nummer" defaultValue={org.kvk_nummer ?? ""} inputMode="numeric" />
      </Veld>
    </div>
  );
}
