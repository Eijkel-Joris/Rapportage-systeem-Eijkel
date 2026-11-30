-- Gedeelde testdata en hulpfuncties voor de RLS-tests.
-- Wordt door elk testbestand via \ir ingeladen binnen de transactie.

create or replace function pg_temp.als(p_gebruiker uuid, p_aal text default 'aal2') returns void
language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_gebruiker, 'role', 'authenticated', 'aal', p_aal)::text, true);
end $$;

create or replace function pg_temp.als_postgres() returns void
language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end $$;

-- Schone lei binnen de testtransactie (wordt teruggedraaid): seed-data telt niet mee.
truncate public.audit_log, public.organisaties, public.gebruikers, public.projecten,
         public.projectleden, public.project_intern, public.aanleg_posten, public.aanleg_post_prijzen,
         public.contactpersonen, public.registraties, public.fotos, public.meerminderwerk, public.opleverpunten cascade;

-- Organisaties
insert into public.organisaties (id, naam, type) values
  ('00000000-0000-0000-0000-0000000000e1', 'Eijkelboom (test)', 'eigen'),
  ('00000000-0000-0000-0000-0000000000a1', 'Gemeente A', 'opdrachtgever'),
  ('00000000-0000-0000-0000-0000000000b1', 'Corporatie B', 'opdrachtgever');

-- Gebruikers
insert into public.gebruikers (id, email, naam, rol, organisatie_id) values
  ('11111111-0000-0000-0000-000000000001', 'beheer@t.test',   'Beheerder', 'beheerder', '00000000-0000-0000-0000-0000000000e1'),
  ('22222222-0000-0000-0000-000000000001', 'hov1@t.test',     'Hovenier 1', 'hovenier', '00000000-0000-0000-0000-0000000000e1'),
  ('22222222-0000-0000-0000-000000000002', 'hov2@t.test',     'Hovenier 2', 'hovenier', '00000000-0000-0000-0000-0000000000e1'),
  ('33333333-0000-0000-0000-00000000000a', 'og-a@t.test',     'Opdrachtgever A', 'opdrachtgever', '00000000-0000-0000-0000-0000000000a1'),
  ('33333333-0000-0000-0000-00000000000b', 'og-b@t.test',     'Opdrachtgever B', 'opdrachtgever', '00000000-0000-0000-0000-0000000000b1');

-- Projecten: P1 (A, hovenier 1), P2 (B, hovenier 2)
insert into public.projecten (id, nummer, naam, type, opdrachtgever_id, projectleider_id) values
  ('44444444-0000-0000-0000-000000000001', 'T-001', 'Project A', 'aanleg', '00000000-0000-0000-0000-0000000000a1', '11111111-0000-0000-0000-000000000001'),
  ('44444444-0000-0000-0000-000000000002', 'T-002', 'Project B', 'aanleg', '00000000-0000-0000-0000-0000000000b1', '11111111-0000-0000-0000-000000000001');
insert into public.project_intern (project_id, interne_notities, budget_totaal) values
  ('44444444-0000-0000-0000-000000000001', 'geheim A', 100000),
  ('44444444-0000-0000-0000-000000000002', 'geheim B', 50000);
insert into public.projectleden (project_id, gebruiker_id) values
  ('44444444-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000001'),
  ('44444444-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000002');
insert into public.aanleg_posten (id, project_id, code, omschrijving, eenheid, begrote_hoeveelheid) values
  ('55555555-0000-0000-0000-000000000001', '44444444-0000-0000-0000-000000000001', '22.01', 'Bestrating', 'm2', 100),
  ('55555555-0000-0000-0000-000000000002', '44444444-0000-0000-0000-000000000002', '22.01', 'Bestrating', 'm2', 200);
insert into public.aanleg_post_prijzen (post_id, eenheidsprijs) values
  ('55555555-0000-0000-0000-000000000001', 42.50),
  ('55555555-0000-0000-0000-000000000002', 39.00);
