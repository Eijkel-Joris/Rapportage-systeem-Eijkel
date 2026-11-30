# Verwerkingsregister (AVG art. 30) – Eijkelboom projectregistratie

> Concept, op te nemen in het verwerkingsregister van Eijkelboom Groen B.V. Laat dit toetsen door de
> privacyverantwoordelijke; dit document is geen juridisch advies.

| Onderdeel | Invulling |
|---|---|
| Verwerkingsverantwoordelijke | Eijkelboom Groen B.V. |
| Doel | Vastleggen van uitgevoerd werk (uren, hoeveelheden, foto's) voor projectbeheersing, facturatie, nacalculatie en verantwoording aan opdrachtgevers. |
| Grondslag | Uitvoering overeenkomst (opdrachtgevers), gerechtvaardigd belang / arbeidsovereenkomst (medewerkers). |
| Betrokkenen | Medewerkers (beheerders, hoveniers), contactpersonen van opdrachtgevers. Op foto's kunnen incidenteel omstanders herkenbaar zijn. |
| Persoonsgegevens | Naam, zakelijk e-mailadres, telefoonnummer, rol, inlogtijdstippen, gewerkte uren per project, foto's met tijd en GPS-locatie (van de werklocatie), auditlog van wijzigingen. Geen BSN of bijzondere persoonsgegevens. |
| Ontvangers | Opdrachtgever (alleen eigen projecten; uren per persoon alleen als per project aangezet). |
| Verwerkers | Supabase Inc. (database, opslag, auth – regio EU Frankfurt, DPA afsluiten), Vercel Inc. (hosting – functies in regio `fra1`, DPA), Resend (e-mail, DPA), hostingpartij DWG-worker (EU-regio). |
| Doorgifte buiten EER | Data-opslag in de EU. Verwerkers zijn VS-bedrijven: DPA + EU-U.S. Data Privacy Framework / SCC's vastleggen. |
| Bewaartermijn | Projectdossier: 7 jaar na afsluiten (fiscale bewaarplicht). Auditlog: 7 jaar. Accounts: direct deactiveren bij uit dienst; anonimiseren uiterlijk 3 maanden later. |
| Beveiliging | RLS per rol in de database, 2FA voor beheerders, magic link (geen wachtwoorden), foto's in een privé bucket en alleen via signed URL's (1 uur geldig), TLS, auditlog, point-in-time recovery. |
| Lokale opslag (telefoon) | De veld-app bewaart niet-verzonden registraties en foto's tijdelijk in de browser (IndexedDB) en cachet projectpagina's. Na verzending worden ze lokaal verwijderd; bij uitloggen wordt alle lokale data gewist. |
| Foto's | Locatie (GPS) wordt opgeslagen als RD-coördinaat van de werklocatie. Medewerkers kiezen per foto of de opdrachtgever hem mag zien; de beheerder kan dat aanpassen. Vermijd herkenbare personen op foto's. |
| Rechten betrokkenen | Inzage/correctie via beheerder. Verwijderen = anonimiseren (`/beheer/gebruikers/<id>` → "Verwijderen en anonimiseren"): naam, e-mail en telefoon worden gewist, ook uit het auditlog; het Auth-account wordt verwijderd; registraties blijven onder een anonieme naam. |

## Technische uitwerking anonimiseren

`public.anonimiseer_gebruiker(uuid)` + verwijderen van de Auth-gebruiker in `src/app/beheer/gebruikers/acties.ts`.
Getest in `supabase/tests/01_rls_fundament_test.sql`.
