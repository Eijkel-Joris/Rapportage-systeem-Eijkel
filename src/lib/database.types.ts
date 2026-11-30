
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
                    "bedrijfsnaam": string,"gewijzigd_op": string,"id": number,"max_licenties": NonNullable<Json>,"mfa_verplicht_beheer": boolean,"wijzigen_tot_tijd": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bedrijfsnaam"?: string,"gewijzigd_op"?: string,"id"?: number,"max_licenties"?: NonNullable<Json>,"mfa_verplicht_beheer"?: boolean,"wijzigen_tot_tijd"?: string
                  }
                  Update: {
                    "bedrijfsnaam"?: string,"gewijzigd_op"?: string,"id"?: number,"max_licenties"?: NonNullable<Json>,"mfa_verplicht_beheer"?: boolean,"wijzigen_tot_tijd"?: string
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
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "anonimiseer_gebruiker":
{ Args: { "p_gebruiker": string }; Returns: undefined
                           }
          }
          Enums: {
            "app_rol": "beheerder"|"hovenier"|"opdrachtgever","organisatie_type": "eigen"|"opdrachtgever"|"onderaannemer","project_status": "voorbereiding"|"in_uitvoering"|"opgeleverd"|"in_onderhoud"|"afgesloten","project_type": "aanleg"|"onderhoud"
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
            "app_rol": ["beheerder", "hovenier", "opdrachtgever"],"organisatie_type": ["eigen", "opdrachtgever", "onderaannemer"],"project_status": ["voorbereiding", "in_uitvoering", "opgeleverd", "in_onderhoud", "afgesloten"],"project_type": ["aanleg", "onderhoud"]
          }
        }
} as const
