# Back-up en herstelprocedure

## Instellingen (productie)

1. Supabase-project op minimaal het **Pro**-plan en de add-on **Point-in-Time Recovery** (PITR) aanzetten
   (Dashboard → Project Settings → Add-ons). Kies minimaal 7 dagen retentie.
2. Storage (foto's, tekeningen) valt **niet** onder PITR. Draai daarom een nachtelijke kopie van de buckets
   naar een tweede EU-locatie (bijv. via de S3-compatibele Storage-API met `rclone sync`), 30 dagen retentie.
3. Wekelijkse logische dump als extra vangnet: `supabase db dump --linked -f backup-$(date +%F).sql`
   (schema + data, opslaan in een versleutelde EU-bucket).

## Herstellen

**Foutieve wijziging (bijv. per ongeluk verwijderde registraties):**
1. Zoek het tijdstip op in `/beheer/audit` (of `select * from audit_log order by tijdstip desc`).
   Losse rijen zijn vaak terug te zetten uit de `oud`-kolom van het auditlog, zonder volledige restore.
2. Voor grotere schade: PITR-restore naar een **nieuw** project (Dashboard → Database → Backups → Restore to new project)
   op een tijdstip net vóór de fout, haal de benodigde data eruit en zet die terug in productie.

**Volledige uitval/corruptie:**
1. Dashboard → Database → Backups → Point in time → kies tijdstip → Restore (project is tijdens het herstel niet beschikbaar).
2. Controleer na herstel: `pnpm test:rls` tegen een kopie, inloggen per rol, laatste registraties zichtbaar.
3. Storage terugzetten uit de nachtelijke kopie (`rclone sync` in omgekeerde richting).
4. Communiceer aan gebruikers dat registraties ná het hersteltijdstip opnieuw moeten worden gesynchroniseerd;
   de offline-wachtrij in de veld-app (fase 2) bewaart niet-verzonden registraties lokaal.

**Test de procedure** elk halfjaar met een restore naar een tijdelijk project en noteer de duur hier.
