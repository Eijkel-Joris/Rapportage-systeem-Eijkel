@AGENTS.md

# Eijkelboom – projectregistratie & rapportage (groenaanleg en -onderhoud)

Webapp waarin alles wat op projecten gebeurt wordt vastgelegd (uren, hoeveelheden, materiaal, tekst, foto's),
waarna er PDF-rapporten van worden gemaakt die vanuit de app te mailen zijn. Twee projecttypen (`aanleg`,
`onderhoud`) en drie rollen met elk een eigen ingang. **Alle UI-tekst, e-mails en rapporten zijn Nederlands.**

## Architectuur

| Laag | Keuze |
|---|---|
| App | Next.js 16 (App Router, TypeScript, server actions + route handlers). Let op: `middleware.ts` heet in Next 16 **`src/proxy.ts`** |
| UI | Tailwind CSS v4 + shadcn/ui-componenten in `src/components/ui` (zelf geschreven in shadcn-stijl, zie Aannames) |
| Data/auth/opslag | Supabase (Postgres 17 + PostGIS + RLS + Storage + Auth), productie in regio EU (Frankfurt) |
| Kaart (fase 4) | OpenLayers + proj4, kaartprojectie EPSG:28992 (RD New), PDOK WMTS |
| PDF (fase 3) | `@react-pdf/renderer`, server-side |
| Mail (fase 3) | Resend, eigen afzenderdomein |
| DWG-worker (fase 5) | Losse Docker-service (`worker/`) met LibreDWG `dwg2dxf`, via HTTP aangeroepen |
| Hosting | Vercel (app) + Supabase; worker op Fly.io/Railway (EU) |

### Rollen en ingangen

| Rol | Ingang | Kern |
|---|---|---|
| `beheerder` | `/beheer` | Alles. Verplicht TOTP-2FA (aal2), afgedwongen in de database. |
| `hovenier` | `/veld` | Alleen toegewezen projecten (`projectleden`), alleen toevoegen, ziet geen bedragen. |
| `opdrachtgever` | `/portaal` (ook `portaal.<domein>`) | Alleen-lezen, alleen projecten van de eigen organisatie. |

Routering: `src/proxy.ts` ververst de sessie en stuurt op basis van de JWT-claim `app_rol` (gezet door de
custom access token hook `app.custom_access_token_hook`). Een verkeerde ingang geeft **HTTP 403**
(rewrite naar `/geen-toegang`). De pure routeringslogica staat in `src/lib/rollen.ts` (unit-getest).
Layouts controleren de rol daarna nog eens tegen de database (`src/lib/auth.ts`). **De echte autorisatie zit
in RLS**; de UI-checks zijn alleen voor gebruiksgemak.

### Autorisatie (RLS)

- Elke tabel in `public` heeft RLS aan. Helpers staan in schema `app` (niet via de API ontsloten),
  `security definer`, `search_path = ''`, en worden in policies als `(select app.x())` aangeroepen (initplan-caching).
  - `app.rol()`, `app.organisatie_id()`, `app.is_beheerder()` (rol + actief + aal2 als `app_instellingen.mfa_verplicht_beheer`),
    `app.is_projectlid(project)`, `app.is_opdrachtgever_van(project)`, `app.mag_project_lezen(project)`.
- **Gevoelige kolommen staan in aparte tabellen** in plaats van kolomrechten (alle ingelogde gebruikers delen de Postgres-rol
  `authenticated`): `project_intern` (interne notities, budget), `aanleg_post_prijzen` (eenheidsprijzen).
  Alleen de beheerder leest die; de opdrachtgever alleen als het per project aanstaat (`projecten.portaal_toon_prijzen`).
- `anon` heeft geen rechten op `public`. Deellinks (fase 3) lopen server-side via de service role na tokencontrole.
- Service role (`src/lib/supabase/admin.ts`) **alleen** voor: gebruikers aanmaken/blokkeren/verwijderen in Auth, seed, cron,
  deellinks. Nooit voor gewone CRUD vanuit de UI.

### Registraties en offline (veld-app)

- `registraties` (dagrapport) met regels in `registratie_uren`, `registratie_materieel`, `registratie_materialen`,
  `registratie_hoeveelheden` (aanleg-posten) en `uitvoeringen` (onderhoudswerkzaamheden). Status:
  `concept → ingediend → goedgekeurd → vergrendeld` (trigger `app.controleer_registratie`; alleen beheer keurt goed/vergrendelt).
- De veld-app schrijft **altijd via de RPC `registratie_opslaan(jsonb)`** (security invoker → RLS geldt), idempotent op
  `client_id`. Zo kan dezelfde registratie veilig vaker gesynchroniseerd worden.
- Offline: `src/lib/veld/wachtrij.ts` (IndexedDB via `idb`): stores `registraties`, `fotos` (Blobs) en `pakketten`
  (projectgegevens om offline te registreren). Sync bij laden, bij `online`-event en elke minuut; foto's na hun registratie.
- Service worker `public/sw.js` (alleen productie, of `NEXT_PUBLIC_SW=1`): cache-first voor `/_next/static`, network-first
  met cache-fallback voor `/veld`-pagina's en RSC; `warm`-bericht laadt projectpagina's + hun scripts voor.
  Bij uitloggen in de veld-app worden IndexedDB en caches gewist.
- Foto's: client-side gecomprimeerd (max. 2000 px JPEG + thumbnail 400 px), EXIF-tijd en -GPS → RD
  (`src/lib/geo/rd.ts`, proj4). Privé bucket `fotos`, pad `<project_id>/<client_id>.jpg`; lezen via signed URL's
  (`src/lib/fotos.ts`). Storage-leesrecht volgt de RLS van `public.fotos`.
- Voortgang: views `aanleg_post_voortgang` en `onderhoud_uitvoering_per_maand` (security_invoker). Berekeningen
  (percentages, overschrijding >10 %, planning per frequentie/maand) in `src/lib/berekeningen/*`, unit-getest.

### Auditlog

`public.audit_log` wordt gevuld door de generieke trigger `app.audit_trigger()` (wie = `auth.uid()`, wat, wanneer,
oud/nieuw als jsonb + gewijzigde velden, `project_id` voor filteren). Nieuwe tabellen: voeg altijd
`select app.audit_aan('public.<tabel>')` toe in de migratie. Alleen de beheerder kan lezen; niemand kan schrijven
behalve de trigger. Anonimiseren van een gebruiker schoont ook diens persoonsgegevens in het auditlog op.

### Gebruikers/licenties

Een licentie = rij in `gebruikers` met `actief = true`. Aanmaken gaat via de Auth admin-API met
`app_metadata = {rol, organisatie_id, naam}`; de trigger `app.nieuwe_auth_gebruiker` maakt de `gebruikers`-rij.
Deactiveren = `actief=false` + ban in Auth (historie blijft). Verwijderen = `public.anonimiseer_gebruiker()` +
Auth-gebruiker verwijderen; registraties blijven bestaan met een anonieme naam.

### Inloggen

E-mail + magic link (geen wachtwoorden). De mail bevat zowel een link als een 6-cijferige code, zodat inloggen
ook werkt als de link in een andere browser opent dan de geïnstalleerde PWA. Verificatie via `token_hash`
(`/auth/bevestig`), dus geen PKCE-cookie nodig. Zelfregistratie staat uit (`enable_signup: false`,
`shouldCreateUser: false`). Beheerders: na de magic link verplicht TOTP instellen/invoeren op `/mfa`.

## Mappenstructuur

```
src/proxy.ts                 sessie + rol-routering (Next 16 "proxy", voorheen middleware)
src/app/(publiek)            inloggen, auth-callbacks, 403
src/app/beheer|veld|portaal  de drie ingangen
src/lib/supabase/*           server-, browser-, admin- en proxy-clients
src/lib/auth.ts              huidige gebruiker + rolcontrole voor layouts/acties
src/lib/rollen.ts            pure routeringslogica (getest)
src/lib/validatie/*          Zod-schema's
supabase/migrations          SQL-migraties (bron van waarheid voor schema + RLS)
supabase/tests               pgTAP RLS-tests per rol
supabase/templates           Nederlandse Auth-mailsjablonen
scripts/seed.ts              realistische testdata (via service role)
tests/unit                   Vitest
tests/e2e                    Playwright
docs/                        AVG-verwerkingsregister, herstelprocedure, deploy
```

## Commando's

```bash
pnpm install
pnpm sb:start          # lokale Supabase (Docker). Zie Aannames over SUPABASE_INTERNAL_IMAGE_REGISTRY
pnpm db:reset          # migraties opnieuw + seed (scripts/seed.ts)
pnpm dev               # http://localhost:3000
pnpm test              # Vitest unit tests
pnpm test:rls          # pgTAP RLS-tests (supabase test db)
pnpm test:e2e          # Playwright tegen een productiebuild (service worker actief); vereist lokale Supabase + `pnpm db:reset`
                       # sneller tijdens ontwikkelen: E2E_DEV=1 pnpm test:e2e (zonder offline-tests van de service worker)
                       # eigen Chromium gebruiken: PW_CHROMIUM_PATH=/pad/naar/chrome pnpm test:e2e
pnpm typecheck && pnpm lint
```

Lokale mail (magic links): Mailpit op http://127.0.0.1:54324.

## Conventies

### Next.js 16 / Cache Components (staat aan in `next.config.ts`)
- Alles wat request-data leest (`cookies`, `searchParams`, Supabase-server-client) moet **binnen `<Suspense>`** staan.
  Ingangs-layouts renderen een statische schil en zetten de inhoud in `<Suspense><Bewaakt rol=…>`
  (`src/components/bewaakt.tsx`). Elk route-segment met een `page.tsx` onder `/beheer`, `/veld`, `/portaal` heeft een
  `loading.tsx` (vereist voor directe navigatie). Nieuwe pagina's: voeg ook `loading.tsx` toe.
- `src/lib/supabase/server.ts` roept `await connection()` aan (supabase-js gebruikt `Date.now()`).
- Controleer na wijzigingen `pnpm build` én de dev-log op "encountered runtime/uncached data" – die fouten breken de build.
- Embeds in PostgREST: `projecten → gebruikers` is ambigu (projectleider én projectleden). Gebruik
  `gebruikers!projecten_projectleider_id_fkey(...)`. Laat queryfouten nooit stil een lege lijst opleveren (`if (error) throw error`).

- Nederlandse namen voor domeinbegrippen (tabellen, kolommen, componenten, routes): `projecten`, `registraties`,
  `aanleg_posten`. Technische/generieke code mag Engels (`createClient`, `cn`).
- Tabellen meervoud, snake_case; tijdstempels `aangemaakt_op` / `gewijzigd_op` (trigger `app.zet_gewijzigd_op`).
- Elke migratie: RLS aan + policies + `app.audit_aan(...)` voor nieuwe tabellen + pgTAP-test die de regels bewijst.
- Server actions valideren invoer met Zod (`src/lib/validatie`) en geven `{ ok: true } | { ok: false, fout: string }` terug
  met een Nederlandse foutmelding.
- Bedragen: `numeric(12,2)`; hoeveelheden `numeric(14,3)`; geometrie altijd `geometry(…, 28992)`.
- Datum/tijd tonen in `Europe/Amsterdam`, formaat `dd-mm-jjjj`.
- Toegankelijkheid: tap-targets ≥ 44 px (`min-h-11`), hoog contrast in `/veld`.

## Aannames

1. **shadcn/ui handmatig**: `ui.shadcn.com` was vanuit de bouwomgeving niet bereikbaar. De componenten in
   `src/components/ui` zijn met de hand geschreven volgens de shadcn-broncode (Radix + cva + tailwind-merge).
   Later kan `npx shadcn add` gewoon worden gebruikt; de structuur (`components.json`, `cn()`) is compatibel.
2. **Lokale Supabase-images via Docker Hub**: in de bouwomgeving was AWS ECR geblokkeerd; daarom
   `SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io` in `pnpm sb:start`. Op een normale machine maakt dat niet uit.
3. **Rol in JWT via custom access token hook** (`app_rol`-claim) zodat `proxy.ts` zonder databasequery kan routeren.
   Rolwijzigingen gelden in de proxy pas na tokenverversing (≤ 1 uur); RLS en layouts kijken altijd live naar de database,
   en deactiveren blokkeert direct (ban in Auth + `actief=false` in RLS-helpers).
4. **2FA voor beheerders wordt in de database afgedwongen** (`app.is_beheerder()` eist `aal2`). Uitschakelbaar
   via `app_instellingen.mfa_verplicht_beheer` (alleen voor noodgevallen/lokaal testen).
5. **Gevoelige velden in aparte tabellen** (zie RLS) in plaats van views of kolomrechten.
6. **Hovenier ziet collega's** (naam, e-mail) die op hetzelfde project zitten en de projectleider; opdrachtgever ziet
   alleen de projectleider en de eigen contactpersonen.
7. **Wijzigtermijn hovenier**: eigen registraties zijn bewerkbaar zolang status `concept`/`ingediend` is én het
   vóór `app_instellingen.wijzigen_tot_tijd` (standaard 23:59) op de registratiedag is.
8. **Projectnummer** is vrije tekst, uniek; de app stelt `JJJJ-NNN` voor.
9. **Geen Google Fonts**: systeemlettertype (snel op 4G en geen externe verzoeken – AVG).
10. Testdata gebruikt fictieve organisaties en `.test`-e-maildomeinen.
11. **Strikte ingangen**: ook een beheerder krijgt 403 op `/veld` en `/portaal` (een "bekijk als"-voorbeeldweergave kan
    later als aparte functie). Zo blijft de rol-routering eenduidig.
12. **Inlogmail alleen naar actieve licenties**: de server action controleert `gebruikers.actief` vóór het versturen
    (GoTrue zou anders ook geblokkeerde accounts mailen). De melding is altijd neutraal (geen account-enumeratie).
13. **Mailrate lokaal** opgehoogd (`rate_limit.email_sent = 200`). In productie loopt Auth-mail via eigen SMTP (Resend)
    met een passende limiet – zie `docs/deploy.md` (fase 6).
14. **Next 16 Cache Components blijven aan** (worden in de volgende major standaard); zie Conventies.
15. **403 komt rechtstreeks uit de proxy** (zelfstandige HTML): een rewrite naar een voorgerenderde pagina gaf in productie
    HTTP 200.
16. **Wijzigtermijn** telt vanaf de dag van *aanmaken* (niet de registratiedatum), zodat een offline gemaakte registratie van
    gisteren vandaag nog te corrigeren is. `app_instellingen.wijzigen_tot_tijd = null` → wijzigen tot goedkeuring.
17. **Notitie van een registratie** is na goedkeuring zichtbaar voor de opdrachtgever (de beheerder kan haar bij goedkeuren
    aanpassen). Interne projectnotities blijven in `project_intern`.
18. **Meer-/minderwerk** is zichtbaar voor de opdrachtgever (incl. bedrag: nodig om akkoord te geven), niet voor hoveniers.
19. **Hovenier mag opleverpunten gereedmelden** (alleen de status; trigger bewaakt overige velden).
20. **Onderhoudsplanning**: de jaarfrequentie wordt gelijk verdeeld over de gekozen maanden; gedeeltelijke maanden naar rato.
    "Achter" bij een tekort van meer dan 1 keer of 10 %.
21. **Voortgang per fase** wordt gewogen naar begrote waarde (hoeveelheid × prijs) als alle prijzen bekend zijn, anders het
    gemiddelde van de (op 100 % afgetopte) postpercentages.
22. **Posten-import**: `.xlsx` (read-excel-file) en `.csv` (papaparse, scheidingsteken automatisch). Upsert op
    project + code: opnieuw importeren werkt bestaande posten bij. SheetJS bewust niet gebruikt (npm-versie verouderd).
23. **RD-conversie met proj4 + 7-parameter-transformatie** (±1 m); voor landmeetkundige precisie is RDNAPTRANS™ nodig.
