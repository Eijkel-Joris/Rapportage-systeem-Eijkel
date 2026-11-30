/** Gedeelde typen voor de veld-app (offline-pakket en wachtrij). */

export interface RegistratiePayload {
  client_id: string;
  project_id: string;
  datum: string; // JJJJ-MM-DD
  status: "concept" | "ingediend";
  ploeg?: string;
  weer?: string;
  notitie?: string;
  uren: { gebruiker_id: string; uren: number }[];
  materieel: { omschrijving: string; uren: number | null }[];
  materialen: { omschrijving: string; hoeveelheid: number; eenheid: string }[];
  hoeveelheden: { post_id: string; hoeveelheid: number; opmerking?: string }[];
  uitvoeringen: { werkzaamheid_id: string; aantal_keer: number; hoeveelheid?: number | null; opmerking?: string }[];
}

export interface WachtendeRegistratie {
  client_id: string;
  payload: RegistratiePayload;
  status: "wachtend" | "fout";
  fout?: string;
  pogingen: number;
  aangemaakt: string;
}

export interface WachtendeFoto {
  client_id: string;
  project_id: string;
  registratie_client_id: string | null;
  post_id: string | null;
  werkzaamheid_id: string | null;
  opleverpunt_id: string | null;
  blob: Blob;
  thumb: Blob;
  breedte: number;
  hoogte: number;
  bytes: number;
  genomen_op: string | null;
  locatie: [number, number] | null;
  bijschrift: string;
  zichtbaar_opdrachtgever: boolean;
  status: "wachtend" | "fout";
  fout?: string;
  aangemaakt: string;
}

export interface ProjectPakket {
  project_id: string;
  project: { id: string; nummer: string; naam: string; type: "aanleg" | "onderhoud"; adres: string | null; plaats: string | null };
  posten: { id: string; code: string; omschrijving: string; eenheid: string; fase: string | null; begrote_hoeveelheid: number }[];
  werkzaamheden: {
    id: string;
    code: string;
    omschrijving: string;
    eenheid: string;
    hoeveelheid: number;
    frequentie_per_jaar: number;
    maanden: number[];
    gebied: string | null;
  }[];
  collegas: { id: string; naam: string }[];
  eenheden: { code: string; symbool: string }[];
  opgehaald: string;
}
