
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "aanleg_post_prijzen": {
                  Row: {
                    "eenheidsprijs": number,"gewijzigd_op": string,"post_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "eenheidsprijs": number,"gewijzigd_op"?: string,"post_id": string
                  }
                  Update: {
                    "eenheidsprijs"?: number,"gewijzigd_op"?: string,"post_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "aanleg_post_prijzen_post_id_fkey"
      columns: ["post_id"]
isOneToOne: true
      referencedRelation: "aanleg_post_voortgang"
      referencedColumns: ["post_id"]
    },{
      foreignKeyName: "aanleg_post_prijzen_post_id_fkey"
      columns: ["post_id"]
isOneToOne: true
      referencedRelation: "aanleg_posten"
      referencedColumns: ["id"]
    }
                  ]
                },"aanleg_posten": {
                  Row: {
                    "aangemaakt_op": string,"actief": boolean,"begrote_hoeveelheid": number,"code": string,"deelgebied": string | null,"eenheid": string,"fase": string | null,"gewijzigd_op": string,"id": string,"omschrijving": string,"project_id": string,"volgorde": number
                  }
                  ComputedFields: never
                  Insert: {
                    "aangemaakt_op"?: string,"actief"?: boolean,"begrote_hoeveelheid"?: number,"code": string,"deelgebied"?: string | null,"eenheid": string,"fase"?: string | null,"gewijzigd_op"?: string,"id"?: string,"omschrijving": string,"project_id": string,"volgorde"?: number
                  }
                  Update: {
                    "aangemaakt_op"?: string,"actief"?: boolean,"begrote_hoeveelheid"?: number,"code"?: string,"deelgebied"?: string | null,"eenheid"?: string,"fase"?: string | null,"gewijzigd_op"?: string,"id"?: string,"omschrijving"?: string,"project_id"?: string,"volgorde"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "aanleg_posten_eenheid_fkey"
      columns: ["eenheid"]
isOneToOne: false
      referencedRelation: "eenheden"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "aanleg_posten_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projecten"
      referencedColumns: ["id"]
    }
                  ]
                },"app_instellingen": {
                  Row: {
                    "bedrijfsnaam": string,"gewijzigd_op": string,"id": number,"max_licenties": NonNullable<Json>,"mfa_verplicht_beheer": boolean,"wijzigen_tot_tijd": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "bedrijfsnaam"?: string,"gewijzigd_op"?: string,"id"?: number,"max_licenties"?: NonNullable<Json>,"mfa_verplicht_beheer"?: boolean,"wijzigen_tot_tijd"?: string | null
                  }
                  Update: {
                    "bedrijfsnaam"?: string,"gewijzigd_op"?: string,"id"?: number,"max_licenties"?: NonNullable<Json>,"mfa_verplicht_beheer"?: boolean,"wijzigen_tot_tijd"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"audit_log": {
                  Row: {
                    "actie": string,"gebruiker_id": string | null,"gewijzigde_velden": (string)[] | null,"id": number,"nieuw": Json | null,"oud": Json | null,"project_id": string | null,"rij_id": string | null,"tabel": string,"tijdstip": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actie": string,"gebruiker_id"?: string | null,"gewijzigde_velden"?: (string)[] | null,"id"?: never,"nieuw"?: Json | null,"oud"?: Json | null,"project_id"?: string | null,"rij_id"?: string | null,"tabel": string,"tijdstip"?: string
                  }
                  Update: {
                    "actie"?: string,"gebruiker_id"?: string | null,"gewijzigde_velden"?: (string)[] | null,"id"?: never,"nieuw"?: Json | null,"oud"?: Json | null,"project_id"?: string | null,"rij_id"?: string | null,"tabel"?: string,"tijdstip"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_log_gebruiker_id_fkey"
      columns: ["gebruiker_id"]
isOneToOne: false
      referencedRelation: "gebruikers"
      referencedColumns: ["id"]
    }
                  ]
                },"contactpersonen": {
                  Row: {
                    "aangemaakt_op": string,"email": string | null,"functie": string | null,"gewijzigd_op": string,"id": string,"naam": string,"ontvangt_rapporten": boolean,"organisatie_id": string,"telefoon": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "aangemaakt_op"?: string,"email"?: string | null,"functie"?: string | null,"gewijzigd_op"?: string,"id"?: string,"naam": string,"ontvangt_rapporten"?: boolean,"organisatie_id": string,"telefoon"?: string | null
                  }
                  Update: {
                    "aangemaakt_op"?: string,"email"?: string | null,"functie"?: string | null,"gewijzigd_op"?: string,"id"?: string,"naam"?: string,"ontvangt_rapporten"?: boolean,"organisatie_id"?: string,"telefoon"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "contactpersonen_organisatie_id_fkey"
      columns: ["organisatie_id"]
isOneToOne: false
      referencedRelation: "organisaties"
      referencedColumns: ["id"]
    }
                  ]
                },"eenheden": {
                  Row: {
                    "actief": boolean,"code": string,"decimalen": number,"omschrijving": string,"symbool": string,"volgorde": number
                  }
                  ComputedFields: never
                  Insert: {
                    "actief"?: boolean,"code": string,"decimalen"?: number,"omschrijving": string,"symbool": string,"volgorde"?: number
                  }
                  Update: {
                    "actief"?: boolean,"code"?: string,"decimalen"?: number,"omschrijving"?: string,"symbool"?: string,"volgorde"?: number
                  }
                  Relationships: [
                    
                  ]
                },"fotos": {
                  Row: {
                    "aangemaakt_op": string,"bijschrift": string | null,"breedte": number | null,"bytes": number | null,"client_id": string,"gebruiker_id": string,"genomen_op": string | null,"gewijzigd_op": string,"hoogte": number | null,"id": string,"inspectie_score_id": string | null,"locatie": unknown,"meerminderwerk_id": string | null,"opleverpunt_id": string | null,"pad": string,"post_id": string | null,"project_id": string,"registratie_id": string | null,"thumb_pad": string,"werkzaamheid_id": string | null,"zichtbaar_opdrachtgever": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "aangemaakt_op"?: string,"bijschrift"?: string | null,"breedte"?: number | null,"bytes"?: number | null,"client_id": string,"gebruiker_id": string,"genomen_op"?: string | null,"gewijzigd_op"?: string,"hoogte"?: number | null,"id"?: string,"inspectie_score_id"?: string | null,"locatie"?: unknown,"meerminderwerk_id"?: string | null,"opleverpunt_id"?: string | null,"pad": string,"post_id"?: string | null,"project_id": string,"registratie_id"?: string | null,"thumb_pad": string,"werkzaamheid_id"?: string | null,"zichtbaar_opdrachtgever"?: boolean
                  }
                  Update: {
                    "aangemaakt_op"?: string,"bijschrift"?: string | null,"breedte"?: number | null,"bytes"?: number | null,"client_id"?: string,"gebruiker_id"?: string,"genomen_op"?: string | null,"gewijzigd_op"?: string,"hoogte"?: number | null,"id"?: string,"inspectie_score_id"?: string | null,"locatie"?: unknown,"meerminderwerk_id"?: string | null,"opleverpunt_id"?: string | null,"pad"?: string,"post_id"?: string | null,"project_id"?: string,"registratie_id"?: string | null,"thumb_pad"?: string,"werkzaamheid_id"?: string | null,"zichtbaar_opdrachtgever"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "fotos_gebruiker_id_fkey"
      columns: ["gebruiker_id"]
isOneToOne: false
      referencedRelation: "gebruikers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fotos_inspectie_score_id_fkey"
      columns: ["inspectie_score_id"]
isOneToOne: false
      referencedRelation: "inspectie_scores"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fotos_meerminderwerk_id_fkey"
      columns: ["meerminderwerk_id"]
isOneToOne: false
      referencedRelation: "meerminderwerk"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fotos_opleverpunt_id_fkey"
      columns: ["opleverpunt_id"]
isOneToOne: false
      referencedRelation: "opleverpunten"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fotos_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "aanleg_post_voortgang"
      referencedColumns: ["post_id"]
    },{
      foreignKeyName: "fotos_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "aanleg_posten"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fotos_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projecten"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fotos_registratie_id_fkey"
      columns: ["registratie_id"]
isOneToOne: false
      referencedRelation: "registraties"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fotos_werkzaamheid_id_fkey"
      columns: ["werkzaamheid_id"]
isOneToOne: false
      referencedRelation: "onderhoud_werkzaamheden"
      referencedColumns: ["id"]
    }
                  ]
                },"gebruikers": {
                  Row: {
                    "aangemaakt_op": string,"actief": boolean,"email": string | null,"geanonimiseerd_op": string | null,"gedeactiveerd_op": string | null,"gewijzigd_op": string,"id": string,"laatst_ingelogd_op": string | null,"naam": string,"organisatie_id": string,"rol": Database["public"]['Enums']["app_rol"],"telefoon": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "aangemaakt_op"?: string,"actief"?: boolean,"email"?: string | null,"geanonimiseerd_op"?: string | null,"gedeactiveerd_op"?: string | null,"gewijzigd_op"?: string,"id": string,"laatst_ingelogd_op"?: string | null,"naam": string,"organisatie_id": string,"rol": Database["public"]['Enums']["app_rol"],"telefoon"?: string | null
                  }
                  Update: {
                    "aangemaakt_op"?: string,"actief"?: boolean,"email"?: string | null,"geanonimiseerd_op"?: string | null,"gedeactiveerd_op"?: string | null,"gewijzigd_op"?: string,"id"?: string,"laatst_ingelogd_op"?: string | null,"naam"?: string,"organisatie_id"?: string,"rol"?: Database["public"]['Enums']["app_rol"],"telefoon"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "gebruikers_organisatie_id_fkey"
      columns: ["organisatie_id"]
isOneToOne: false
      referencedRelation: "organisaties"
      referencedColumns: ["id"]
    }
                  ]
                },"inspectie_scores": {
                  Row: {
                    "afwijking": string | null,"gebied_id": string,"gemeten": Database["public"]['Enums']["beeldkwaliteit"],"herstelactie": string | null,"hersteld_op": string | null,"id": string,"inspectie_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "afwijking"?: string | null,"gebied_id": string,"gemeten": Database["public"]['Enums']["beeldkwaliteit"],"herstelactie"?: string | null,"hersteld_op"?: string | null,"id"?: string,"inspectie_id": string
                  }
                  Update: {
                    "afwijking"?: string | null,"gebied_id"?: string,"gemeten"?: Database["public"]['Enums']["beeldkwaliteit"],"herstelactie"?: string | null,"hersteld_op"?: string | null,"id"?: string,"inspectie_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "inspectie_scores_gebied_id_fkey"
      columns: ["gebied_id"]
isOneToOne: false
      referencedRelation: "onderhoud_gebieden"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inspectie_scores_inspectie_id_fkey"
      columns: ["inspectie_id"]
isOneToOne: false
      referencedRelation: "inspecties"
      referencedColumns: ["id"]
    }
                  ]
                },"inspecties": {
                  Row: {
                    "aangemaakt_op": string,"datum": string,"gewijzigd_op": string,"id": string,"inspecteur_id": string | null,"omschrijving": string | null,"project_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aangemaakt_op"?: string,"datum": string,"gewijzigd_op"?: string,"id"?: string,"inspecteur_id"?: string | null,"omschrijving"?: string | null,"project_id": string
                  }
                  Update: {
                    "aangemaakt_op"?: string,"datum"?: string,"gewijzigd_op"?: string,"id"?: string,"inspecteur_id"?: string | null,"omschrijving"?: string | null,"project_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "inspecties_inspecteur_id_fkey"
      columns: ["inspecteur_id"]
isOneToOne: false
      referencedRelation: "gebruikers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inspecties_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projecten"
      referencedColumns: ["id"]
    }
                  ]
                },"meerminderwerk": {
                  Row: {
                    "aangemaakt_op": string,"bedrag": number | null,"besloten_op": string | null,"eenheid": string | null,"gewijzigd_op": string,"hoeveelheid": number | null,"id": string,"nummer": number | null,"omschrijving": string,"project_id": string,"soort": Database["public"]['Enums']["mmw_soort"],"status": Database["public"]['Enums']["mmw_status"],"toelichting": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "aangemaakt_op"?: string,"bedrag"?: number | null,"besloten_op"?: string | null,"eenheid"?: string | null,"gewijzigd_op"?: string,"hoeveelheid"?: number | null,"id"?: string,"nummer"?: number | null,"omschrijving": string,"project_id": string,"soort"?: Database["public"]['Enums']["mmw_soort"],"status"?: Database["public"]['Enums']["mmw_status"],"toelichting"?: string | null
                  }
                  Update: {
                    "aangemaakt_op"?: string,"bedrag"?: number | null,"besloten_op"?: string | null,"eenheid"?: string | null,"gewijzigd_op"?: string,"hoeveelheid"?: number | null,"id"?: string,"nummer"?: number | null,"omschrijving"?: string,"project_id"?: string,"soort"?: Database["public"]['Enums']["mmw_soort"],"status"?: Database["public"]['Enums']["mmw_status"],"toelichting"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "meerminderwerk_eenheid_fkey"
      columns: ["eenheid"]
isOneToOne: false
      referencedRelation: "eenheden"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "meerminderwerk_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projecten"
      referencedColumns: ["id"]
    }
                  ]
                },"onderhoud_contracten": {
                  Row: {
                    "contractnummer": string | null,"einddatum": string,"gewijzigd_op": string,"omschrijving": string | null,"project_id": string,"startdatum": string
                  }
                  ComputedFields: never
                  Insert: {
                    "contractnummer"?: string | null,"einddatum": string,"gewijzigd_op"?: string,"omschrijving"?: string | null,"project_id": string,"startdatum": string
                  }
                  Update: {
                    "contractnummer"?: string | null,"einddatum"?: string,"gewijzigd_op"?: string,"omschrijving"?: string | null,"project_id"?: string,"startdatum"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "onderhoud_contracten_project_id_fkey"
      columns: ["project_id"]
isOneToOne: true
      referencedRelation: "projecten"
      referencedColumns: ["id"]
    }
                  ]
                },"onderhoud_gebieden": {
                  Row: {
                    "aangemaakt_op": string,"beeldkwaliteit": Database["public"]['Enums']["beeldkwaliteit"],"code": string,"geometrie": unknown,"gewijzigd_op": string,"id": string,"naam": string,"oppervlakte_m2": number | null,"project_id": string,"volgorde": number
                  }
                  ComputedFields: never
                  Insert: {
                    "aangemaakt_op"?: string,"beeldkwaliteit"?: Database["public"]['Enums']["beeldkwaliteit"],"code": string,"geometrie"?: unknown,"gewijzigd_op"?: string,"id"?: string,"naam": string,"oppervlakte_m2"?: number | null,"project_id": string,"volgorde"?: number
                  }
                  Update: {
                    "aangemaakt_op"?: string,"beeldkwaliteit"?: Database["public"]['Enums']["beeldkwaliteit"],"code"?: string,"geometrie"?: unknown,"gewijzigd_op"?: string,"id"?: string,"naam"?: string,"oppervlakte_m2"?: number | null,"project_id"?: string,"volgorde"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "onderhoud_gebieden_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projecten"
      referencedColumns: ["id"]
    }
                  ]
                },"onderhoud_werkzaamheden": {
                  Row: {
                    "aangemaakt_op": string,"actief": boolean,"code": string,"eenheid": string,"frequentie_per_jaar": number,"gebied_id": string | null,"gewijzigd_op": string,"hoeveelheid": number,"id": string,"maanden": (number)[],"omschrijving": string,"project_id": string,"volgorde": number
                  }
                  ComputedFields: never
                  Insert: {
                    "aangemaakt_op"?: string,"actief"?: boolean,"code": string,"eenheid": string,"frequentie_per_jaar": number,"gebied_id"?: string | null,"gewijzigd_op"?: string,"hoeveelheid"?: number,"id"?: string,"maanden"?: (number)[],"omschrijving": string,"project_id": string,"volgorde"?: number
                  }
                  Update: {
                    "aangemaakt_op"?: string,"actief"?: boolean,"code"?: string,"eenheid"?: string,"frequentie_per_jaar"?: number,"gebied_id"?: string | null,"gewijzigd_op"?: string,"hoeveelheid"?: number,"id"?: string,"maanden"?: (number)[],"omschrijving"?: string,"project_id"?: string,"volgorde"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "onderhoud_werkzaamheden_eenheid_fkey"
      columns: ["eenheid"]
isOneToOne: false
      referencedRelation: "eenheden"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "onderhoud_werkzaamheden_gebied_id_fkey"
      columns: ["gebied_id"]
isOneToOne: false
      referencedRelation: "onderhoud_gebieden"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "onderhoud_werkzaamheden_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projecten"
      referencedColumns: ["id"]
    }
                  ]
                },"onderhoud_werkzaamheid_prijzen": {
                  Row: {
                    "gewijzigd_op": string,"prijs_per_keer": number,"werkzaamheid_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "gewijzigd_op"?: string,"prijs_per_keer": number,"werkzaamheid_id": string
                  }
                  Update: {
                    "gewijzigd_op"?: string,"prijs_per_keer"?: number,"werkzaamheid_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "onderhoud_werkzaamheid_prijzen_werkzaamheid_id_fkey"
      columns: ["werkzaamheid_id"]
isOneToOne: true
      referencedRelation: "onderhoud_werkzaamheden"
      referencedColumns: ["id"]
    }
                  ]
                },"opleverpunten": {
                  Row: {
                    "aangemaakt_op": string,"gereed_op": string | null,"gewijzigd_op": string,"id": string,"locatie": unknown,"locatie_omschrijving": string | null,"nummer": number | null,"omschrijving": string,"project_id": string,"status": Database["public"]['Enums']["opleverpunt_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "aangemaakt_op"?: string,"gereed_op"?: string | null,"gewijzigd_op"?: string,"id"?: string,"locatie"?: unknown,"locatie_omschrijving"?: string | null,"nummer"?: number | null,"omschrijving": string,"project_id": string,"status"?: Database["public"]['Enums']["opleverpunt_status"]
                  }
                  Update: {
                    "aangemaakt_op"?: string,"gereed_op"?: string | null,"gewijzigd_op"?: string,"id"?: string,"locatie"?: unknown,"locatie_omschrijving"?: string | null,"nummer"?: number | null,"omschrijving"?: string,"project_id"?: string,"status"?: Database["public"]['Enums']["opleverpunt_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "opleverpunten_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projecten"
      referencedColumns: ["id"]
    }
                  ]
                },"organisaties": {
                  Row: {
                    "aangemaakt_op": string,"actief": boolean,"adres": string | null,"email": string | null,"gewijzigd_op": string,"id": string,"kvk_nummer": string | null,"naam": string,"plaats": string | null,"postcode": string | null,"telefoon": string | null,"type": Database["public"]['Enums']["organisatie_type"]
                  }
                  ComputedFields: never
                  Insert: {
                    "aangemaakt_op"?: string,"actief"?: boolean,"adres"?: string | null,"email"?: string | null,"gewijzigd_op"?: string,"id"?: string,"kvk_nummer"?: string | null,"naam": string,"plaats"?: string | null,"postcode"?: string | null,"telefoon"?: string | null,"type": Database["public"]['Enums']["organisatie_type"]
                  }
                  Update: {
                    "aangemaakt_op"?: string,"actief"?: boolean,"adres"?: string | null,"email"?: string | null,"gewijzigd_op"?: string,"id"?: string,"kvk_nummer"?: string | null,"naam"?: string,"plaats"?: string | null,"postcode"?: string | null,"telefoon"?: string | null,"type"?: Database["public"]['Enums']["organisatie_type"]
                  }
                  Relationships: [
                    
                  ]
                },"project_intern": {
                  Row: {
                    "budget_totaal": number | null,"gewijzigd_op": string,"interne_notities": string | null,"project_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "budget_totaal"?: number | null,"gewijzigd_op"?: string,"interne_notities"?: string | null,"project_id": string
                  }
                  Update: {
                    "budget_totaal"?: number | null,"gewijzigd_op"?: string,"interne_notities"?: string | null,"project_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_intern_project_id_fkey"
      columns: ["project_id"]
isOneToOne: true
      referencedRelation: "projecten"
      referencedColumns: ["id"]
    }
                  ]
                },"projecten": {
                  Row: {
                    "aangemaakt_op": string,"adres": string | null,"einddatum": string | null,"gewijzigd_op": string,"id": string,"locatie": unknown,"naam": string,"nummer": string,"omschrijving": string | null,"opdrachtgever_id": string | null,"plaats": string | null,"portaal_toon_kaart": boolean,"portaal_toon_prijzen": boolean,"portaal_toon_uren": boolean,"portaal_zichtbaar": boolean,"postcode": string | null,"projectleider_id": string | null,"startdatum": string | null,"status": Database["public"]['Enums']["project_status"],"type": Database["public"]['Enums']["project_type"]
                  }
                  ComputedFields: never
                  Insert: {
                    "aangemaakt_op"?: string,"adres"?: string | null,"einddatum"?: string | null,"gewijzigd_op"?: string,"id"?: string,"locatie"?: unknown,"naam": string,"nummer": string,"omschrijving"?: string | null,"opdrachtgever_id"?: string | null,"plaats"?: string | null,"portaal_toon_kaart"?: boolean,"portaal_toon_prijzen"?: boolean,"portaal_toon_uren"?: boolean,"portaal_zichtbaar"?: boolean,"postcode"?: string | null,"projectleider_id"?: string | null,"startdatum"?: string | null,"status"?: Database["public"]['Enums']["project_status"],"type": Database["public"]['Enums']["project_type"]
                  }
                  Update: {
                    "aangemaakt_op"?: string,"adres"?: string | null,"einddatum"?: string | null,"gewijzigd_op"?: string,"id"?: string,"locatie"?: unknown,"naam"?: string,"nummer"?: string,"omschrijving"?: string | null,"opdrachtgever_id"?: string | null,"plaats"?: string | null,"portaal_toon_kaart"?: boolean,"portaal_toon_prijzen"?: boolean,"portaal_toon_uren"?: boolean,"portaal_zichtbaar"?: boolean,"postcode"?: string | null,"projectleider_id"?: string | null,"startdatum"?: string | null,"status"?: Database["public"]['Enums']["project_status"],"type"?: Database["public"]['Enums']["project_type"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "projecten_opdrachtgever_id_fkey"
      columns: ["opdrachtgever_id"]
isOneToOne: false
      referencedRelation: "organisaties"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "projecten_projectleider_id_fkey"
      columns: ["projectleider_id"]
isOneToOne: false
      referencedRelation: "gebruikers"
      referencedColumns: ["id"]
    }
                  ]
                },"projectleden": {
                  Row: {
                    "functie": string,"gebruiker_id": string,"project_id": string,"toegevoegd_op": string
                  }
                  ComputedFields: never
                  Insert: {
                    "functie"?: string,"gebruiker_id": string,"project_id": string,"toegevoegd_op"?: string
                  }
                  Update: {
                    "functie"?: string,"gebruiker_id"?: string,"project_id"?: string,"toegevoegd_op"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "projectleden_gebruiker_id_fkey"
      columns: ["gebruiker_id"]
isOneToOne: false
      referencedRelation: "gebruikers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "projectleden_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projecten"
      referencedColumns: ["id"]
    }
                  ]
                },"registratie_hoeveelheden": {
                  Row: {
                    "eenheid": string | null,"hoeveelheid": number,"id": string,"opmerking": string | null,"post_id": string,"registratie_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "eenheid"?: string | null,"hoeveelheid": number,"id"?: string,"opmerking"?: string | null,"post_id": string,"registratie_id": string
                  }
                  Update: {
                    "eenheid"?: string | null,"hoeveelheid"?: number,"id"?: string,"opmerking"?: string | null,"post_id"?: string,"registratie_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "registratie_hoeveelheden_eenheid_fkey"
      columns: ["eenheid"]
isOneToOne: false
      referencedRelation: "eenheden"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "registratie_hoeveelheden_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "aanleg_post_voortgang"
      referencedColumns: ["post_id"]
    },{
      foreignKeyName: "registratie_hoeveelheden_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "aanleg_posten"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "registratie_hoeveelheden_registratie_id_fkey"
      columns: ["registratie_id"]
isOneToOne: false
      referencedRelation: "registraties"
      referencedColumns: ["id"]
    }
                  ]
                },"registratie_materialen": {
                  Row: {
                    "eenheid": string,"hoeveelheid": number,"id": string,"omschrijving": string,"registratie_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "eenheid": string,"hoeveelheid": number,"id"?: string,"omschrijving": string,"registratie_id": string
                  }
                  Update: {
                    "eenheid"?: string,"hoeveelheid"?: number,"id"?: string,"omschrijving"?: string,"registratie_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "registratie_materialen_eenheid_fkey"
      columns: ["eenheid"]
isOneToOne: false
      referencedRelation: "eenheden"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "registratie_materialen_registratie_id_fkey"
      columns: ["registratie_id"]
isOneToOne: false
      referencedRelation: "registraties"
      referencedColumns: ["id"]
    }
                  ]
                },"registratie_materieel": {
                  Row: {
                    "id": string,"omschrijving": string,"registratie_id": string,"uren": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"omschrijving": string,"registratie_id": string,"uren"?: number | null
                  }
                  Update: {
                    "id"?: string,"omschrijving"?: string,"registratie_id"?: string,"uren"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "registratie_materieel_registratie_id_fkey"
      columns: ["registratie_id"]
isOneToOne: false
      referencedRelation: "registraties"
      referencedColumns: ["id"]
    }
                  ]
                },"registratie_uren": {
                  Row: {
                    "gebruiker_id": string,"registratie_id": string,"uren": number
                  }
                  ComputedFields: never
                  Insert: {
                    "gebruiker_id": string,"registratie_id": string,"uren": number
                  }
                  Update: {
                    "gebruiker_id"?: string,"registratie_id"?: string,"uren"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "registratie_uren_gebruiker_id_fkey"
      columns: ["gebruiker_id"]
isOneToOne: false
      referencedRelation: "gebruikers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "registratie_uren_registratie_id_fkey"
      columns: ["registratie_id"]
isOneToOne: false
      referencedRelation: "registraties"
      referencedColumns: ["id"]
    }
                  ]
                },"registraties": {
                  Row: {
                    "aangemaakt_op": string,"client_id": string,"datum": string,"gebruiker_id": string,"gewijzigd_op": string,"goedgekeurd_door": string | null,"goedgekeurd_op": string | null,"id": string,"ingediend_op": string | null,"notitie": string | null,"ploeg": string | null,"project_id": string,"status": Database["public"]['Enums']["registratie_status"],"vergrendeld_op": string | null,"weer": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "aangemaakt_op"?: string,"client_id": string,"datum": string,"gebruiker_id": string,"gewijzigd_op"?: string,"goedgekeurd_door"?: string | null,"goedgekeurd_op"?: string | null,"id"?: string,"ingediend_op"?: string | null,"notitie"?: string | null,"ploeg"?: string | null,"project_id": string,"status"?: Database["public"]['Enums']["registratie_status"],"vergrendeld_op"?: string | null,"weer"?: string | null
                  }
                  Update: {
                    "aangemaakt_op"?: string,"client_id"?: string,"datum"?: string,"gebruiker_id"?: string,"gewijzigd_op"?: string,"goedgekeurd_door"?: string | null,"goedgekeurd_op"?: string | null,"id"?: string,"ingediend_op"?: string | null,"notitie"?: string | null,"ploeg"?: string | null,"project_id"?: string,"status"?: Database["public"]['Enums']["registratie_status"],"vergrendeld_op"?: string | null,"weer"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "registraties_gebruiker_id_fkey"
      columns: ["gebruiker_id"]
isOneToOne: false
      referencedRelation: "gebruikers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "registraties_goedgekeurd_door_fkey"
      columns: ["goedgekeurd_door"]
isOneToOne: false
      referencedRelation: "gebruikers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "registraties_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projecten"
      referencedColumns: ["id"]
    }
                  ]
                },"uitvoeringen": {
                  Row: {
                    "aantal_keer": number,"hoeveelheid": number | null,"id": string,"opmerking": string | null,"registratie_id": string,"werkzaamheid_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aantal_keer"?: number,"hoeveelheid"?: number | null,"id"?: string,"opmerking"?: string | null,"registratie_id": string,"werkzaamheid_id": string
                  }
                  Update: {
                    "aantal_keer"?: number,"hoeveelheid"?: number | null,"id"?: string,"opmerking"?: string | null,"registratie_id"?: string,"werkzaamheid_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "uitvoeringen_registratie_id_fkey"
      columns: ["registratie_id"]
isOneToOne: false
      referencedRelation: "registraties"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "uitvoeringen_werkzaamheid_id_fkey"
      columns: ["werkzaamheid_id"]
isOneToOne: false
      referencedRelation: "onderhoud_werkzaamheden"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "aanleg_post_voortgang": {
                  Row: {
                    "begrote_hoeveelheid": number,"code": string,"deelgebied": string | null,"eenheid": string,"fase": string | null,"goedgekeurd": number | null,"ingediend": number | null,"omschrijving": string,"post_id": string,"project_id": string,"volgorde": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "aanleg_posten_eenheid_fkey"
      columns: ["eenheid"]
isOneToOne: false
      referencedRelation: "eenheden"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "aanleg_posten_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projecten"
      referencedColumns: ["id"]
    }
                  ]
                },"onderhoud_uitvoering_per_maand": {
                  Row: {
                    "goedgekeurd_keer": number | null,"ingediend_keer": number | null,"maand": string | null,"project_id": string,"werkzaamheid_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "onderhoud_werkzaamheden_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projecten"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "uitvoeringen_werkzaamheid_id_fkey"
      columns: ["werkzaamheid_id"]
isOneToOne: false
      referencedRelation: "onderhoud_werkzaamheden"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "anonimiseer_gebruiker":
{ Args: { "p_gebruiker": string }; Returns: undefined
                           },
"registratie_opslaan":
{ Args: { "p": Json }; Returns: string
                           },
"vergrendel_week":
{ Args: { "p_maandag": string,"p_project": string }; Returns: number
                           }
          }
          Enums: {
            "app_rol": "beheerder"|"hovenier"|"opdrachtgever","beeldkwaliteit": "A+"|"A"|"B"|"C"|"D","mmw_soort": "meerwerk"|"minderwerk","mmw_status": "aangevraagd"|"akkoord"|"afgewezen","opleverpunt_status": "open"|"in_behandeling"|"gereed","organisatie_type": "eigen"|"opdrachtgever"|"onderaannemer","project_status": "voorbereiding"|"in_uitvoering"|"opgeleverd"|"in_onderhoud"|"afgesloten","project_type": "aanleg"|"onderhoud","registratie_status": "concept"|"ingediend"|"goedgekeurd"|"vergrendeld"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "app_rol": ["beheerder", "hovenier", "opdrachtgever"],"beeldkwaliteit": ["A+", "A", "B", "C", "D"],"mmw_soort": ["meerwerk", "minderwerk"],"mmw_status": ["aangevraagd", "akkoord", "afgewezen"],"opleverpunt_status": ["open", "in_behandeling", "gereed"],"organisatie_type": ["eigen", "opdrachtgever", "onderaannemer"],"project_status": ["voorbereiding", "in_uitvoering", "opgeleverd", "in_onderhoud", "afgesloten"],"project_type": ["aanleg", "onderhoud"],"registratie_status": ["concept", "ingediend", "goedgekeurd", "vergrendeld"]
          }
        }
} as const
