begin;
select plan(39);

\ir hulp.inc

-- Extra: onderhoudsproject P3 voor opdrachtgever A, hovenier 1 is lid.
insert into public.projecten (id, nummer, naam, type, opdrachtgever_id) values
  ('44444444-0000-0000-0000-000000000003', 'T-O01', 'Onderhoud A', 'onderhoud', '00000000-0000-0000-0000-0000000000a1');
insert into public.projectleden (project_id, gebruiker_id) values
  ('44444444-0000-0000-0000-000000000003', '22222222-0000-0000-0000-000000000001');
insert into public.onderhoud_gebieden (id, project_id, code, naam, beeldkwaliteit) values
  ('66666666-0000-0000-0000-000000000001', '44444444-0000-0000-0000-000000000003', 'G1', 'Centrum', 'A');
insert into public.onderhoud_werkzaamheden (id, project_id, gebied_id, code, omschrijving, eenheid, hoeveelheid, frequentie_per_jaar, maanden) values
  ('77777777-0000-0000-0000-000000000001', '44444444-0000-0000-0000-000000000003', '66666666-0000-0000-0000-000000000001',
   'M01', 'Maaien gazon', 'm2', 4200, 20, '{3,4,5,6,7,8,9,10}');
insert into public.meerminderwerk (project_id, omschrijving, bedrag) values
  ('44444444-0000-0000-0000-000000000001', 'Extra boomkrat', 850);
insert into public.opleverpunten (id, project_id, omschrijving) values
  ('88888888-0000-0000-0000-000000000001', '44444444-0000-0000-0000-000000000001', 'Voeg bijvegen bij bank 3');
update public.app_instellingen set wijzigen_tot_tijd = null;   -- termijn apart getest

-- =====================================================================
-- Hovenier 1 registreert
-- =====================================================================
select pg_temp.als('22222222-0000-0000-0000-000000000001');

select lives_ok($$ select public.registratie_opslaan(jsonb_build_object(
    'client_id', 'aaaaaaaa-0000-0000-0000-000000000001',
    'project_id', '44444444-0000-0000-0000-000000000001',
    'datum', current_date, 'notitie', 'Klinkers gelegd',
    'uren', jsonb_build_array(jsonb_build_object('gebruiker_id', '22222222-0000-0000-0000-000000000001', 'uren', 8)),
    'materieel', jsonb_build_array(jsonb_build_object('omschrijving', 'Minigraver 1,8 t', 'uren', 4)),
    'hoeveelheden', jsonb_build_array(jsonb_build_object('post_id', '55555555-0000-0000-0000-000000000001', 'hoeveelheid', 40)))) $$,
  'hovenier registreert op eigen project');
select is((select status::text from public.registraties where client_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 'ingediend',
  'registratie staat standaard op ingediend');
select is((select eenheid from public.registratie_hoeveelheden), 'm2', 'eenheid wordt van de post overgenomen');

select lives_ok($$ select public.registratie_opslaan(jsonb_build_object(
    'client_id', 'aaaaaaaa-0000-0000-0000-000000000001',
    'project_id', '44444444-0000-0000-0000-000000000001', 'datum', current_date,
    'uren', jsonb_build_array(jsonb_build_object('gebruiker_id', '22222222-0000-0000-0000-000000000001', 'uren', 7.5)),
    'hoeveelheden', jsonb_build_array(jsonb_build_object('post_id', '55555555-0000-0000-0000-000000000001', 'hoeveelheid', 45)))) $$,
  'opnieuw syncen met dezelfde client_id werkt de registratie bij (idempotent)');
select is((select count(*)::int from public.registraties), 1, 'geen dubbele registratie na herhaalde sync');
select is((select hoeveelheid from public.registratie_hoeveelheden), 45.000::numeric, 'hoeveelheid is bijgewerkt');

select throws_ok($$ select public.registratie_opslaan(jsonb_build_object(
    'client_id', 'aaaaaaaa-0000-0000-0000-000000000002',
    'project_id', '44444444-0000-0000-0000-000000000002', 'datum', current_date)) $$,
  '42501', null, 'hovenier kan niet registreren op een project waar hij niet op zit');
select throws_ok($$ select public.registratie_opslaan(jsonb_build_object(
    'client_id', 'aaaaaaaa-0000-0000-0000-000000000003',
    'project_id', '44444444-0000-0000-0000-000000000001', 'datum', current_date,
    'hoeveelheden', jsonb_build_array(jsonb_build_object('post_id', '55555555-0000-0000-0000-000000000002', 'hoeveelheid', 1)))) $$,
  '23514', null, 'hovenier kan geen hoeveelheid boeken op een post van een ander project');
select throws_ok($$ select public.registratie_opslaan(jsonb_build_object(
    'client_id', 'aaaaaaaa-0000-0000-0000-000000000004', 'status', 'goedgekeurd',
    'project_id', '44444444-0000-0000-0000-000000000001', 'datum', current_date)) $$,
  '42501', null, 'hovenier kan zijn registratie niet zelf goedkeuren');
select throws_ok($$ insert into public.aanleg_posten (project_id, code, omschrijving, eenheid)
                    values ('44444444-0000-0000-0000-000000000001', 'NIEUW', 'x', 'st') $$,
  '42501', null, 'hovenier kan geen nieuwe post aanmaken (alleen bestaande kiezen)');

-- Onderhoud: uitvoering
select lives_ok($$ select public.registratie_opslaan(jsonb_build_object(
    'client_id', 'aaaaaaaa-0000-0000-0000-000000000005',
    'project_id', '44444444-0000-0000-0000-000000000003', 'datum', current_date,
    'uitvoeringen', jsonb_build_array(jsonb_build_object('werkzaamheid_id', '77777777-0000-0000-0000-000000000001', 'aantal_keer', 1)))) $$,
  'hovenier registreert uitvoering van onderhoudswerkzaamheid');
select throws_ok($$ insert into public.onderhoud_werkzaamheden (project_id, code, omschrijving, eenheid, frequentie_per_jaar)
                    values ('44444444-0000-0000-0000-000000000003', 'X', 'x', 'm2', 1) $$,
  '42501', null, 'hovenier kan geen werkzaamheden aanmaken');
update public.onderhoud_werkzaamheden set frequentie_per_jaar = 1;

select is_empty($$ select * from public.meerminderwerk $$, 'hovenier ziet geen meer-/minderwerk (bedragen)');
select lives_ok($$ update public.opleverpunten set status = 'gereed' where id = '88888888-0000-0000-0000-000000000001' $$,
  'hovenier kan opleverpunt gereedmelden');
select throws_ok($$ update public.opleverpunten set omschrijving = 'anders' where id = '88888888-0000-0000-0000-000000000001' $$,
  '42501', null, 'hovenier kan omschrijving van opleverpunt niet wijzigen');

-- Foto's
select throws_ok($$ insert into public.fotos (client_id, project_id, pad, thumb_pad, gebruiker_id)
                    values (gen_random_uuid(), '44444444-0000-0000-0000-000000000001',
                            '44444444-0000-0000-0000-000000000002/x.jpg', '44444444-0000-0000-0000-000000000002/x_t.jpg',
                            '22222222-0000-0000-0000-000000000001') $$,
  '23514', null, 'fotopad moet bij het project horen');
select lives_ok($$ insert into public.fotos (client_id, project_id, registratie_id, pad, thumb_pad, gebruiker_id, zichtbaar_opdrachtgever)
                   select gen_random_uuid(), r.project_id, r.id, r.project_id || '/a.jpg', r.project_id || '/a_t.jpg', r.gebruiker_id, v
                     from public.registraties r, (values (true), (false)) z(v)
                    where r.client_id = 'aaaaaaaa-0000-0000-0000-000000000001'
                    limit 1 $$,
  'hovenier voegt foto toe aan eigen registratie');
select lives_ok($$ insert into public.fotos (client_id, project_id, registratie_id, pad, thumb_pad, gebruiker_id, zichtbaar_opdrachtgever)
                   select gen_random_uuid(), r.project_id, r.id, r.project_id || '/b.jpg', r.project_id || '/b_t.jpg', r.gebruiker_id, false
                     from public.registraties r where r.client_id = 'aaaaaaaa-0000-0000-0000-000000000001' $$,
  'hovenier voegt interne foto toe');

-- =====================================================================
-- Hovenier 2 ziet niets van P1
-- =====================================================================
select pg_temp.als('22222222-0000-0000-0000-000000000002');
select is_empty($$ select * from public.registraties $$, 'hovenier 2 ziet registraties van een ander project niet');
select is_empty($$ select * from public.fotos $$, 'hovenier 2 ziet foto''s van een ander project niet');
select is((select count(*)::int from public.registraties where client_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 0,
  'ook niet via client_id');

-- =====================================================================
-- Opdrachtgever A vóór goedkeuring
-- =====================================================================
select pg_temp.als('33333333-0000-0000-0000-00000000000a', 'aal1');
select is_empty($$ select * from public.registraties $$, 'opdrachtgever ziet ingediende (niet goedgekeurde) registraties niet');
select is_empty($$ select * from public.fotos $$, 'opdrachtgever ziet foto''s van niet-goedgekeurde registraties niet');
select is((select count(*)::int from public.meerminderwerk), 1, 'opdrachtgever ziet meer-/minderwerk van eigen project');

-- =====================================================================
-- Beheerder keurt goed
-- =====================================================================
select pg_temp.als('11111111-0000-0000-0000-000000000001', 'aal2');
select lives_ok($$ update public.registraties set status = 'goedgekeurd' where client_id = 'aaaaaaaa-0000-0000-0000-000000000001' $$,
  'beheerder keurt goed');
select is((select goedgekeurd_door from public.registraties where client_id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  '11111111-0000-0000-0000-000000000001'::uuid, 'goedgekeurd_door wordt automatisch gezet');
select lives_ok($$ update public.registratie_hoeveelheden set hoeveelheid = 44 $$, 'beheerder corrigeert hoeveelheid');
select ok(exists (select 1 from public.audit_log where tabel = 'registratie_hoeveelheden' and actie = 'UPDATE'
                   and project_id = '44444444-0000-0000-0000-000000000001'
                   and gebruiker_id = '11111111-0000-0000-0000-000000000001'),
  'correctie staat in auditlog met project');
select is((select goedgekeurd from public.aanleg_post_voortgang where post_id = '55555555-0000-0000-0000-000000000001'), 44.000::numeric,
  'voortgang telt goedgekeurde hoeveelheid');

-- =====================================================================
-- Na goedkeuring
-- =====================================================================
select pg_temp.als('22222222-0000-0000-0000-000000000001');
select throws_ok($$ select public.registratie_opslaan(jsonb_build_object(
    'client_id', 'aaaaaaaa-0000-0000-0000-000000000001',
    'project_id', '44444444-0000-0000-0000-000000000001', 'datum', current_date)) $$,
  '42501', null, 'hovenier kan goedgekeurde registratie niet meer wijzigen');
select is((select count(*)::int from public.aanleg_post_voortgang), 1, 'hovenier ziet voortgang van eigen project');

select pg_temp.als('33333333-0000-0000-0000-00000000000a', 'aal1');
select is((select count(*)::int from public.registraties), 1, 'opdrachtgever ziet goedgekeurde registratie');
select is((select count(*)::int from public.fotos), 1, 'opdrachtgever ziet alleen de foto die zichtbaar is gemaakt');
select is_empty($$ select * from public.registratie_uren $$, 'opdrachtgever ziet geen uren per persoon (standaard uit)');
select pg_temp.als_postgres();
update public.projecten set portaal_toon_uren = true where id = '44444444-0000-0000-0000-000000000001';
select pg_temp.als('33333333-0000-0000-0000-00000000000a', 'aal1');
select is((select count(*)::int from public.registratie_uren), 1, 'met portaal_toon_uren ziet opdrachtgever de uren');

-- =====================================================================
-- Vergrendelen per week
-- =====================================================================
select pg_temp.als('11111111-0000-0000-0000-000000000001', 'aal2');
select is(public.vergrendel_week('44444444-0000-0000-0000-000000000001', date_trunc('week', current_date)::date), 1,
  'beheerder vergrendelt de week');
select throws_ok($$ update public.registraties set notitie = 'x' where client_id = 'aaaaaaaa-0000-0000-0000-000000000001' $$,
  '23514', null, 'vergrendelde registratie kan niet worden gewijzigd');
select pg_temp.als('22222222-0000-0000-0000-000000000001');
select throws_ok($$ select public.vergrendel_week('44444444-0000-0000-0000-000000000001', date_trunc('week', current_date)::date) $$,
  '42501', null, 'hovenier kan niet vergrendelen');

-- =====================================================================
-- Wijzigtermijn
-- =====================================================================
select pg_temp.als_postgres();
update public.app_instellingen set wijzigen_tot_tijd = '23:59';
update public.registraties set aangemaakt_op = now() - interval '2 days' where client_id = 'aaaaaaaa-0000-0000-0000-000000000005';
select pg_temp.als('22222222-0000-0000-0000-000000000001');
select throws_ok($$ select public.registratie_opslaan(jsonb_build_object(
    'client_id', 'aaaaaaaa-0000-0000-0000-000000000005',
    'project_id', '44444444-0000-0000-0000-000000000003', 'datum', current_date)) $$,
  '42501', null, 'na de wijzigtermijn kan de hovenier niet meer wijzigen');

select * from finish();
rollback;
