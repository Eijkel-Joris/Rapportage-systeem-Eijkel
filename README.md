# Eijkelboom – projectregistratie en rapportage

Webapp voor groenaanleg en -onderhoud: registratie van uren, hoeveelheden, materiaal, notities en foto's per project,
met automatische PDF-rapporten. Zie [`CLAUDE.md`](CLAUDE.md) voor architectuur, conventies en aannames.

## Snel starten (lokaal)

Vereist: Node 22+, pnpm, Docker.

```bash
pnpm install
pnpm sb:start
cp .env.example .env.local   # vul de sleutels in uit: pnpm supabase status -o env
pnpm db:reset                # migraties + testdata
pnpm dev
```

Open http://localhost:3000. Inlogmails komen binnen in Mailpit: http://127.0.0.1:54324.

## Status per fase

| Fase | Inhoud | Status |
|---|---|---|
| 1 | Fundament: auth (magic link + TOTP), rollen, RLS, auditlog, drie ingangen, gebruikersbeheer, seed | ✅ |
| 2 | Projecten en registratie, posten-import, veld-app offline, goedkeuring | ✅ |
| 3 | Rapportage (PDF), mailen, portaal, geplande verzending | – |
| 4 | Kaart (PDOK, RD), DXF, georeferentie | – |
| 5 | DWG-worker, kaartuitsneden in rapporten | – |
| 6 | Dashboard-signalen, exports, PWA-polish, deploy-documentatie | – |

## Demo fase 1

| Rol | Account | Ingang |
|---|---|---|
| Beheerder | `beheerder@eijkelboom.test` (Marieke van Dijk) | `/beheer` – stelt bij eerste login TOTP in |
| Beheerder | `erik@eijkelboom.test` (Erik Jansen) | `/beheer` |
| Hovenier | `hovenier@eijkelboom.test` (Sander Bos) – Park Lindehof + Onderhoud Noord | `/veld` |
| Hovenier | `fleur@eijkelboom.test` (Fleur de Wit) – Park Lindehof + Schoolplein | `/veld` |
| Opdrachtgever | `opdrachtgever@lindewaard.test` (Petra Smit, Gemeente Lindewaard) | `/portaal` |
| Opdrachtgever | `a.elamrani@delinde.test` (Ahmed El Amrani, Woonstichting De Linde) | `/portaal` |
| Gedeactiveerd | `tim@eijkelboom.test` | – (krijgt geen inlogmail) |

Doorklikken:
1. **Hovenier** – log in op http://localhost:3000 met `hovenier@eijkelboom.test`, open de mail in Mailpit en klik op
   *Inloggen* → je komt op `/veld` met alleen je twee projecten. Open http://localhost:3000/beheer → **403**.
2. **Opdrachtgever** – log in met `opdrachtgever@lindewaard.test`, maar vul dit keer de **6-cijferige code** uit de
   mail in → `/portaal` toont alleen de projecten van Gemeente Lindewaard (niet het schoolplein van De Linde).
3. **Beheerder** – log in met `beheerder@eijkelboom.test` → je wordt naar `/mfa` gestuurd. Scan de QR-code met een
   authenticator-app (of voer de sleutel handmatig in) en vul de code in → `/beheer`.
   - *Gebruikers & licenties*: tellers per rol (hoveniers 3/15), nieuwe hovenier aanmaken (inloglink gaat naar Mailpit),
     deactiveren/activeren, en via de naam → *Verwijderen en anonimiseren*.
   - *Projecten* → *Herinrichting Park Lindehof*: hoveniers toewijzen/verwijderen, interne notities/budget (alleen
     beheer), portaal-zichtbaarheid.
   - *Opdrachtgevers*: organisatie en contactpersonen beheren.
   - *Auditlog*: elke wijziging met wie/wanneer en oude → nieuwe waarde.
4. Wijs in beheer de nieuwe hovenier toe aan een project en log met dat account in: het project verschijnt direct in `/veld`.

## Demo fase 2

Zelfde accounts als fase 1 (eerst `pnpm db:reset` voor verse testdata). Voor het offline-gedrag: `pnpm build && pnpm start`
(de service worker draait alleen in productie). Open de veld-app op je telefoon via het IP-adres van je computer, of in
Chrome DevTools met apparaatemulatie.

1. **Hovenier registreert** – log in als `fleur@eijkelboom.test` → *Herinrichting Park Lindehof* → **Nieuwe registratie**.
   Vul uren in (+/- knoppen of typen), zoek een post (bijv. "klinkers") en vul een hoeveelheid in, voeg een foto toe
   (wordt op de telefoon verkleind; GPS wordt omgerekend naar RD) en tik **Indienen**.
2. **Offline** – zet in DevTools *Network → Offline* (of vliegtuigmodus) en maak nog een registratie. Je ziet
   "Opgeslagen op je telefoon" en bovenin de balk "1 registratie wacht … op verbinding". Zet de verbinding terug: de balk
   verdwijnt en de registratie staat onder *Mijn registraties* als **Ingediend**. Je kunt hem wijzigen tot goedkeuring
   (of uiterlijk 23:59 op de dag van invoeren).
3. **Onderhoud** – als `hovenier@eijkelboom.test` → *Onderhoud openbaar groen wijk Noord*: tik werkzaamheden aan
   (gesorteerd op wat deze maand gepland staat) en zie de planning van deze maand op de projectpagina.
4. **Beheerder keurt goed** – log in als `beheerder@eijkelboom.test` (2FA). Dashboard toont *Wacht op goedkeuring*.
   *Registraties*: selecteer en keur in bulk goed, of open er één: corrigeer een hoeveelheid (zie *Geschiedenis*: oud → nieuw),
   bekijk de foto (signed URL) en kies of de opdrachtgever hem mag zien. Daarna kan de hovenier hem niet meer wijzigen.
5. **Project → Posten & voortgang** – begroot/goedgekeurd/ingediend per post, % met rood signaal bij >10 % overschrijding
   (in de testdata: post 22.01.01), waarde, voortgang per fase. **Importeren**: kies `tests/e2e/bestanden/posten.csv`,
   controleer de kolomkoppeling en foutmeldingen per rij, importeer.
6. **Project → Registraties → Week vergrendelen**, **Meer-/minderwerk** (akkoord/afwijzen, saldo), **Oplevering**
   (restpunten; de hovenier kan ze in de veld-app gereedmelden).
7. **Onderhoudsproject → Gebieden & werkzaamheden** (CROW-niveau per gebied, frequentie, maanden, gepland t/m vandaag vs.
   uitgevoerd met status) en **Inspecties** (schouw per gebied; onder niveau = rood, herstel melden).

## Tests

```bash
pnpm test        # unit (Vitest): routering, validatie, voortgang, planning, import, RD-conversie
pnpm test:rls    # pgTAP: 86 RLS-tests per rol
pnpm test:e2e    # Playwright (productiebuild): rollen/403/2FA, offline registreren met foto → sync → corrigeren → goedkeuren, import
```
