begin;
select plan(47);

\ir hulp.inc

-- =====================================================================
-- Hovenier 1
-- =====================================================================
select pg_temp.als('22222222-0000-0000-0000-000000000001');

select results_eq($$ select nummer from public.projecten order by nummer $$, array['T-001'],
  'hovenier ziet alleen toegewezen project');
select is_empty($$ select * from public.project_intern $$, 'hovenier ziet geen interne notities/budget');
select is_empty($$ select * from public.aanleg_post_prijzen $$, 'hovenier ziet geen eenheidsprijzen');
select results_eq($$ select code from public.aanleg_posten $$, array['22.01'],
  'hovenier ziet posten van eigen project');
select is((select count(*)::int from public.aanleg_posten where project_id = '44444444-0000-0000-0000-000000000002'), 0,
  'hovenier ziet geen posten van ander project');

-- Posten wijzigen/toevoegen/verwijderen: RLS filtert stil (0 rijen) of weigert.
update public.aanleg_posten set begrote_hoeveelheid = 999 where id = '55555555-0000-0000-0000-000000000001';
delete from public.aanleg_posten where id = '55555555-0000-0000-0000-000000000001';
select throws_ok($$ insert into public.aanleg_posten (project_id, code, omschrijving, eenheid)
                    values ('44444444-0000-0000-0000-000000000001', 'X', 'nieuw', 'st') $$,
  '42501', null, 'hovenier kan geen post toevoegen');
select throws_ok($$ insert into public.aanleg_post_prijzen (post_id, eenheidsprijs)
                    values ('55555555-0000-0000-0000-000000000001', 1) $$,
  '42501', null, 'hovenier kan geen prijs toevoegen');
update public.aanleg_post_prijzen set eenheidsprijs = 1;
update public.project_intern set budget_totaal = 1;
select throws_ok($$ insert into public.project_intern (project_id, budget_totaal)
                    values ('44444444-0000-0000-0000-000000000001', 1) $$,
  '42501', null, 'hovenier kan geen budget aanmaken');
update public.projecten set naam = 'gekaapt' where id = '44444444-0000-0000-0000-000000000001';
select throws_ok($$ insert into public.projecten (nummer, naam, type) values ('X', 'X', 'aanleg') $$,
  '42501', null, 'hovenier kan geen project aanmaken');
select throws_ok($$ insert into public.projectleden (project_id, gebruiker_id)
                    values ('44444444-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000001') $$,
  '42501', null, 'hovenier kan zichzelf niet aan een project toevoegen');
update public.gebruikers set rol = 'beheerder' where id = '22222222-0000-0000-0000-000000000001';
select is_empty($$ select * from public.audit_log $$, 'hovenier ziet het auditlog niet');
select throws_ok($$ insert into public.audit_log (tabel, actie) values ('x', 'INSERT') $$,
  '42501', null, 'niemand kan direct in het auditlog schrijven');
select results_eq($$ select naam from public.gebruikers order by naam $$, array['Beheerder', 'Hovenier 1'],
  'hovenier ziet zichzelf en de projectleider, niet anderen');

select pg_temp.als_postgres();
select is((select begrote_hoeveelheid from public.aanleg_posten where id = '55555555-0000-0000-0000-000000000001'), 100.000::numeric,
  'post is niet gewijzigd door hovenier');
select is((select count(*)::int from public.aanleg_posten), 2, 'post is niet verwijderd door hovenier');
select is((select eenheidsprijs from public.aanleg_post_prijzen where post_id = '55555555-0000-0000-0000-000000000001'), 42.50::numeric,
  'prijs is niet gewijzigd door hovenier');
select is((select budget_totaal from public.project_intern where project_id = '44444444-0000-0000-0000-000000000001'), 100000::numeric,
  'budget is niet gewijzigd door hovenier');
select is((select naam from public.projecten where id = '44444444-0000-0000-0000-000000000001'), 'Project A',
  'projectnaam is niet gewijzigd door hovenier');
select is((select rol::text from public.gebruikers where id = '22222222-0000-0000-0000-000000000001'), 'hovenier',
  'hovenier kan eigen rol niet ophogen');

-- =====================================================================
-- Opdrachtgever A
-- =====================================================================
select pg_temp.als('33333333-0000-0000-0000-00000000000a', 'aal1');

select results_eq($$ select nummer from public.projecten $$, array['T-001'],
  'opdrachtgever A ziet alleen eigen project');
select is_empty($$ select * from public.projecten where id = '44444444-0000-0000-0000-000000000002' $$,
  'opdrachtgever A kan project van B niet lezen');
select is_empty($$ select * from public.aanleg_posten where project_id = '44444444-0000-0000-0000-000000000002' $$,
  'opdrachtgever A kan posten van B niet lezen');
select is_empty($$ select * from public.project_intern $$, 'opdrachtgever ziet geen interne notities');
select is_empty($$ select * from public.aanleg_post_prijzen $$, 'opdrachtgever ziet standaard geen prijzen');
select results_eq($$ select naam from public.organisaties $$, array['Gemeente A'],
  'opdrachtgever ziet alleen eigen organisatie');
select is_empty($$ select * from public.gebruikers where rol = 'hovenier' $$,
  'opdrachtgever ziet geen hoveniers');
update public.projecten set naam = 'x';
select throws_ok($$ insert into public.organisaties (naam, type) values ('X', 'opdrachtgever') $$,
  '42501', null, 'opdrachtgever kan geen organisatie aanmaken');

-- Prijzen tonen aanzetten voor project A → opdrachtgever A ziet dan wél die prijs.
select pg_temp.als_postgres();
select is((select naam from public.projecten where id = '44444444-0000-0000-0000-000000000001'), 'Project A',
  'opdrachtgever kan project niet wijzigen');
update public.projecten set portaal_toon_prijzen = true;
select pg_temp.als('33333333-0000-0000-0000-00000000000a', 'aal1');
select results_eq($$ select eenheidsprijs from public.aanleg_post_prijzen $$, array[42.50::numeric],
  'met portaal_toon_prijzen ziet opdrachtgever alleen prijzen van eigen project');

-- Portaal uitgezet → project verdwijnt.
select pg_temp.als_postgres();
update public.projecten set portaal_zichtbaar = false where id = '44444444-0000-0000-0000-000000000001';
select pg_temp.als('33333333-0000-0000-0000-00000000000a', 'aal1');
select is_empty($$ select * from public.projecten $$, 'project met portaal_zichtbaar=false is onzichtbaar');
select pg_temp.als_postgres();
update public.projecten set portaal_zichtbaar = true;

-- =====================================================================
-- Beheerder
-- =====================================================================
select pg_temp.als('11111111-0000-0000-0000-000000000001', 'aal1');
select is_empty($$ select * from public.project_intern $$, 'beheerder zonder 2FA (aal1) heeft geen beheerrechten');
select throws_ok($$ insert into public.projecten (nummer, naam, type) values ('X', 'X', 'aanleg') $$,
  '42501', null, 'beheerder zonder 2FA kan geen project aanmaken');

select pg_temp.als('11111111-0000-0000-0000-000000000001', 'aal2');
select is((select count(*)::int from public.projecten), 2, 'beheerder (aal2) ziet alle projecten');
select is((select count(*)::int from public.aanleg_post_prijzen), 2, 'beheerder ziet alle prijzen');
select lives_ok($$ update public.aanleg_posten set begrote_hoeveelheid = 120 where id = '55555555-0000-0000-0000-000000000001' $$,
  'beheerder kan post wijzigen');
select lives_ok($$ insert into public.projecten (nummer, naam, type, opdrachtgever_id)
                   values ('T-003', 'Nieuw', 'onderhoud', '00000000-0000-0000-0000-0000000000a1') $$,
  'beheerder kan project aanmaken');
select ok((select count(*) from public.audit_log where tabel = 'aanleg_posten' and actie = 'UPDATE'
            and gewijzigde_velden = array['begrote_hoeveelheid']
            and gebruiker_id = '11111111-0000-0000-0000-000000000001') = 1,
  'auditlog legt wie/wat vast met gewijzigde velden');
select is((select (oud ->> 'begrote_hoeveelheid')::numeric from public.audit_log
            where tabel = 'aanleg_posten' and actie = 'UPDATE'), 100.000::numeric,
  'auditlog bewaart de oude waarde');
select throws_ok($$ insert into public.aanleg_posten (project_id, code, omschrijving, eenheid)
                    select id, 'O1', 'x', 'st' from public.projecten where nummer = 'T-003' $$,
  '23514', null, 'posten alleen bij aanlegprojecten');
select throws_ok($$ update public.gebruikers set actief = false where id = '11111111-0000-0000-0000-000000000001' $$,
  '23514', null, 'laatste actieve beheerder kan niet gedeactiveerd worden');
select throws_ok($$ insert into public.gebruikers (id, naam, rol, organisatie_id)
                    values (gen_random_uuid(), 'fout', 'hovenier', '00000000-0000-0000-0000-0000000000a1') $$,
  '23514', null, 'hovenier moet bij eigen organisatie horen');

-- Deactiveren: hovenier 2 verliest direct toegang.
select lives_ok($$ update public.gebruikers set actief = false where id = '22222222-0000-0000-0000-000000000002' $$,
  'beheerder kan hovenier deactiveren');
select pg_temp.als('22222222-0000-0000-0000-000000000002');
select is_empty($$ select * from public.projecten $$, 'gedeactiveerde hovenier ziet niets meer');

-- Anonimiseren
select pg_temp.als('11111111-0000-0000-0000-000000000001', 'aal2');
select lives_ok($$ select public.anonimiseer_gebruiker('22222222-0000-0000-0000-000000000002') $$,
  'beheerder kan gebruiker anonimiseren');
select is((select email::text from public.gebruikers where id = '22222222-0000-0000-0000-000000000002'), null,
  'e-mail is verwijderd na anonimiseren');
select ok(not exists (select 1 from public.audit_log where tabel = 'gebruikers'
                       and rij_id = '22222222-0000-0000-0000-000000000002'
                       and (nieuw ? 'email' or oud ? 'email')),
  'auditlog bevat geen e-mail meer van geanonimiseerde gebruiker');

select pg_temp.als('22222222-0000-0000-0000-000000000001');
select throws_ok($$ select public.anonimiseer_gebruiker('22222222-0000-0000-0000-000000000002') $$,
  '42501', null, 'hovenier kan niet anonimiseren');

select * from finish();
rollback;
