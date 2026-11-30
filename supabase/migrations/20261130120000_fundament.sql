-- =====================================================================
-- Fase 1 – Fundament: organisaties, gebruikers/rollen, projecten,
-- projectleden, eenheden, aanleg-posten (+ prijzen), auditlog, RLS.
-- =====================================================================

create extension if not exists postgis with schema extensions;
create extension if not exists citext with schema extensions;

-- Interne helpers: niet via PostgREST ontsloten.
create schema if not exists app;
grant usage on schema app to authenticated, anon, service_role, supabase_auth_admin;

-- ---------------------------------------------------------------------
-- Typen
-- ---------------------------------------------------------------------
create type public.app_rol as enum ('beheerder', 'hovenier', 'opdrachtgever');
create type public.organisatie_type as enum ('eigen', 'opdrachtgever', 'onderaannemer');
create type public.project_type as enum ('aanleg', 'onderhoud');
create type public.project_status as enum ('voorbereiding', 'in_uitvoering', 'opgeleverd', 'in_onderhoud', 'afgesloten');

-- ---------------------------------------------------------------------
-- Generieke triggers
-- ---------------------------------------------------------------------
create function app.zet_gewijzigd_op() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.gewijzigd_op := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Tabellen
-- ---------------------------------------------------------------------
create table public.app_instellingen (
  id smallint primary key default 1 check (id = 1),
  bedrijfsnaam text not null default 'Eijkelboom',
  mfa_verplicht_beheer boolean not null default true,
  wijzigen_tot_tijd time not null default '23:59',
  max_licenties jsonb not null default '{}'::jsonb,   -- bijv. {"hovenier": 25, "opdrachtgever": 50}
  gewijzigd_op timestamptz not null default now()
);
insert into public.app_instellingen default values;

create table public.organisaties (
  id uuid primary key default gen_random_uuid(),
  naam text not null check (length(trim(naam)) > 0),
  type public.organisatie_type not null,
  kvk_nummer text,
  adres text,
  postcode text,
  plaats text,
  telefoon text,
  email extensions.citext,
  actief boolean not null default true,
  aangemaakt_op timestamptz not null default now(),
  gewijzigd_op timestamptz not null default now()
);
-- Er is precies één eigen organisatie.
create unique index organisaties_een_eigen on public.organisaties ((true)) where type = 'eigen';

create table public.contactpersonen (
  id uuid primary key default gen_random_uuid(),
  organisatie_id uuid not null references public.organisaties on delete cascade,
  naam text not null,
  functie text,
  email extensions.citext,
  telefoon text,
  ontvangt_rapporten boolean not null default true,
  aangemaakt_op timestamptz not null default now(),
  gewijzigd_op timestamptz not null default now()
);
create index on public.contactpersonen (organisatie_id);

-- id = auth.users.id. Bewust geen FK: na anonimiseren wordt de Auth-gebruiker
-- verwijderd maar blijft deze rij (en alle historie) bestaan.
create table public.gebruikers (
  id uuid primary key,
  email extensions.citext unique,
  naam text not null,
  telefoon text,
  rol public.app_rol not null,
  organisatie_id uuid not null references public.organisaties,
  actief boolean not null default true,
  gedeactiveerd_op timestamptz,
  geanonimiseerd_op timestamptz,
  laatst_ingelogd_op timestamptz,
  aangemaakt_op timestamptz not null default now(),
  gewijzigd_op timestamptz not null default now()
);
create index on public.gebruikers (organisatie_id);
create index on public.gebruikers (rol) where actief;

create table public.projecten (
  id uuid primary key default gen_random_uuid(),
  nummer text not null unique check (length(trim(nummer)) > 0),
  naam text not null check (length(trim(naam)) > 0),
  type public.project_type not null,
  status public.project_status not null default 'voorbereiding',
  opdrachtgever_id uuid references public.organisaties,
  projectleider_id uuid references public.gebruikers,
  adres text,
  postcode text,
  plaats text,
  locatie extensions.geometry(Geometry, 28992),
  startdatum date,
  einddatum date,
  omschrijving text,
  portaal_zichtbaar boolean not null default true,
  portaal_toon_uren boolean not null default false,
  portaal_toon_prijzen boolean not null default false,
  portaal_toon_kaart boolean not null default true,
  aangemaakt_op timestamptz not null default now(),
  gewijzigd_op timestamptz not null default now(),
  constraint projecten_periode check (einddatum is null or startdatum is null or einddatum >= startdatum)
);
create index on public.projecten (opdrachtgever_id);
create index on public.projecten using gist (locatie);

-- Alleen beheerder: interne notities en budget.
create table public.project_intern (
  project_id uuid primary key references public.projecten on delete cascade,
  interne_notities text,
  budget_totaal numeric(14, 2) check (budget_totaal is null or budget_totaal >= 0),
  gewijzigd_op timestamptz not null default now()
);

create table public.projectleden (
  project_id uuid not null references public.projecten on delete cascade,
  gebruiker_id uuid not null references public.gebruikers on delete cascade,
  functie text not null default 'uitvoerder',   -- uitvoerder | voorman
  toegevoegd_op timestamptz not null default now(),
  primary key (project_id, gebruiker_id)
);
create index on public.projectleden (gebruiker_id);

create table public.eenheden (
  code text primary key,
  symbool text not null,
  omschrijving text not null,
  decimalen smallint not null default 2 check (decimalen between 0 and 3),
  volgorde smallint not null default 0,
  actief boolean not null default true
);
insert into public.eenheden (code, symbool, omschrijving, decimalen, volgorde) values
  ('m2',   'm²',   'vierkante meter', 2, 10),
  ('m1',   'm¹',   'strekkende meter', 2, 20),
  ('m3',   'm³',   'kubieke meter', 2, 30),
  ('st',   'st',   'stuks', 0, 40),
  ('uur',  'uur',  'uur', 2, 50),
  ('ton',  'ton',  'ton', 3, 60),
  ('kg',   'kg',   'kilogram', 1, 70),
  ('keer', 'keer', 'keer', 0, 80),
  ('post', 'post', 'post (stelpost/lumpsum)', 0, 90);

create table public.aanleg_posten (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projecten on delete cascade,
  code text not null,
  omschrijving text not null,
  eenheid text not null references public.eenheden (code),
  begrote_hoeveelheid numeric(14, 3) not null default 0 check (begrote_hoeveelheid >= 0),
  fase text,
  deelgebied text,
  volgorde integer not null default 0,
  actief boolean not null default true,
  aangemaakt_op timestamptz not null default now(),
  gewijzigd_op timestamptz not null default now(),
  unique (project_id, code)
);
create index on public.aanleg_posten (project_id);

-- Alleen beheerder (of opdrachtgever als per project aangezet).
create table public.aanleg_post_prijzen (
  post_id uuid primary key references public.aanleg_posten on delete cascade,
  eenheidsprijs numeric(12, 2) not null check (eenheidsprijs >= 0),
  gewijzigd_op timestamptz not null default now()
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  tijdstip timestamptz not null default now(),
  gebruiker_id uuid references public.gebruikers,   -- null = systeem/service role
  tabel text not null,
  rij_id text,
  actie text not null check (actie in ('INSERT', 'UPDATE', 'DELETE')),
  oud jsonb,
  nieuw jsonb,
  gewijzigde_velden text[],
  project_id uuid
);
create index on public.audit_log (tijdstip desc);
create index on public.audit_log (tabel, rij_id);
create index on public.audit_log (project_id);
create index on public.audit_log (gebruiker_id);

-- gewijzigd_op-triggers
create trigger zet_gewijzigd_op before update on public.app_instellingen for each row execute function app.zet_gewijzigd_op();
create trigger zet_gewijzigd_op before update on public.organisaties for each row execute function app.zet_gewijzigd_op();
create trigger zet_gewijzigd_op before update on public.contactpersonen for each row execute function app.zet_gewijzigd_op();
create trigger zet_gewijzigd_op before update on public.gebruikers for each row execute function app.zet_gewijzigd_op();
create trigger zet_gewijzigd_op before update on public.projecten for each row execute function app.zet_gewijzigd_op();
create trigger zet_gewijzigd_op before update on public.project_intern for each row execute function app.zet_gewijzigd_op();
create trigger zet_gewijzigd_op before update on public.aanleg_posten for each row execute function app.zet_gewijzigd_op();
create trigger zet_gewijzigd_op before update on public.aanleg_post_prijzen for each row execute function app.zet_gewijzigd_op();

-- ---------------------------------------------------------------------
-- Integriteitsregels
-- ---------------------------------------------------------------------
create function app.controleer_gebruiker() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_type public.organisatie_type;
begin
  select type into v_type from public.organisaties where id = new.organisatie_id;
  if new.rol in ('beheerder', 'hovenier') and v_type <> 'eigen' then
    raise exception 'Beheerders en hoveniers horen bij de eigen organisatie' using errcode = '23514';
  end if;
  if new.rol = 'opdrachtgever' and v_type <> 'opdrachtgever' then
    raise exception 'Een opdrachtgever-account hoort bij een opdrachtgever-organisatie' using errcode = '23514';
  end if;
  if not new.actief and new.gedeactiveerd_op is null then
    new.gedeactiveerd_op := now();
  elsif new.actief then
    new.gedeactiveerd_op := null;
  end if;
  -- Laat nooit nul actieve beheerders over.
  if tg_op = 'UPDATE' and old.rol = 'beheerder' and old.actief
     and (not new.actief or new.rol <> 'beheerder')
     and not exists (select 1 from public.gebruikers g
                     where g.rol = 'beheerder' and g.actief and g.id <> old.id) then
    raise exception 'Er moet minimaal één actieve beheerder blijven' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger controleer_gebruiker before insert or update on public.gebruikers
  for each row execute function app.controleer_gebruiker();

create function app.controleer_projectlid() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from public.gebruikers where id = new.gebruiker_id and rol in ('hovenier', 'beheerder')) then
    raise exception 'Alleen hoveniers (of beheerders) kunnen aan een project worden toegewezen' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger controleer_projectlid before insert or update on public.projectleden
  for each row execute function app.controleer_projectlid();

create function app.controleer_aanleg_post() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select type from public.projecten where id = new.project_id) <> 'aanleg' then
    raise exception 'Posten kunnen alleen aan een aanlegproject worden toegevoegd' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger controleer_aanleg_post before insert or update of project_id on public.aanleg_posten
  for each row execute function app.controleer_aanleg_post();

create function app.controleer_projecttype() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.type <> old.type and exists (select 1 from public.aanleg_posten where project_id = new.id) then
    raise exception 'Projecttype kan niet worden gewijzigd zolang er posten zijn' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger controleer_projecttype before update of type on public.projecten
  for each row execute function app.controleer_projecttype();

create function app.controleer_opdrachtgever() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.opdrachtgever_id is not null
     and (select type from public.organisaties where id = new.opdrachtgever_id) <> 'opdrachtgever' then
    raise exception 'De opdrachtgever moet een organisatie van het type opdrachtgever zijn' using errcode = '23514';
  end if;
  if new.projectleider_id is not null
     and (select rol from public.gebruikers where id = new.projectleider_id) <> 'beheerder' then
    raise exception 'De projectleider moet een beheerder zijn' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger controleer_opdrachtgever before insert or update of opdrachtgever_id, projectleider_id on public.projecten
  for each row execute function app.controleer_opdrachtgever();

-- ---------------------------------------------------------------------
-- Auth-koppeling
-- ---------------------------------------------------------------------
-- Nieuwe Auth-gebruiker met app_metadata.rol → rij in gebruikers.
-- app_metadata is alleen door de service role te zetten.
create function app.nieuwe_auth_gebruiker() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_app_meta_data ? 'rol' then
    insert into public.gebruikers (id, email, naam, telefoon, rol, organisatie_id)
    values (
      new.id,
      new.email,
      coalesce(nullif(new.raw_app_meta_data ->> 'naam', ''), new.email),
      new.raw_app_meta_data ->> 'telefoon',
      (new.raw_app_meta_data ->> 'rol')::public.app_rol,
      (new.raw_app_meta_data ->> 'organisatie_id')::uuid
    )
    on conflict (id) do nothing;
  end if;
  return new;
end $$;
-- GoTrue schrijft app_metadata soms pas in een update direct na de insert.
create trigger nieuwe_auth_gebruiker after insert or update of raw_app_meta_data on auth.users
  for each row execute function app.nieuwe_auth_gebruiker();

create function app.auth_gebruiker_ingelogd() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.gebruikers set laatst_ingelogd_op = new.last_sign_in_at where id = new.id;
  return new;
end $$;
create trigger auth_gebruiker_ingelogd after update of last_sign_in_at on auth.users
  for each row when (new.last_sign_in_at is distinct from old.last_sign_in_at)
  execute function app.auth_gebruiker_ingelogd();

-- Custom access token hook: zet app_rol in de JWT (voor routering in proxy.ts).
create function app.custom_access_token_hook(event jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_rol public.app_rol;
  v_claims jsonb := coalesce(event -> 'claims', '{}'::jsonb);
begin
  select rol into v_rol from public.gebruikers
   where id = (event ->> 'user_id')::uuid and actief;
  if v_rol is null then
    v_claims := v_claims - 'app_rol';
  else
    v_claims := jsonb_set(v_claims, '{app_rol}', to_jsonb(v_rol::text));
  end if;
  return jsonb_set(event, '{claims}', v_claims);
end $$;
revoke execute on function app.custom_access_token_hook(jsonb) from public, anon, authenticated;
grant execute on function app.custom_access_token_hook(jsonb) to supabase_auth_admin;

-- ---------------------------------------------------------------------
-- RLS-helpers
-- ---------------------------------------------------------------------
create function app.rol() returns public.app_rol
language sql stable security definer set search_path = '' as $$
  select g.rol from public.gebruikers g where g.id = auth.uid() and g.actief
$$;

create function app.organisatie_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select g.organisatie_id from public.gebruikers g where g.id = auth.uid() and g.actief
$$;

create function app.is_beheerder() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.gebruikers g
                  where g.id = auth.uid() and g.actief and g.rol = 'beheerder')
     and (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
          or not (select i.mfa_verplicht_beheer from public.app_instellingen i where i.id = 1))
$$;

create function app.is_projectlid(p_project uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.projectleden pl
                   join public.gebruikers g on g.id = pl.gebruiker_id
                  where pl.project_id = p_project and pl.gebruiker_id = auth.uid() and g.actief)
$$;

create function app.is_opdrachtgever_van(p_project uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.projecten p
                   join public.gebruikers g on g.organisatie_id = p.opdrachtgever_id
                  where p.id = p_project and p.portaal_zichtbaar
                    and g.id = auth.uid() and g.actief and g.rol = 'opdrachtgever')
$$;

create function app.mag_project_lezen(p_project uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select app.is_beheerder() or app.is_projectlid(p_project) or app.is_opdrachtgever_van(p_project)
$$;

-- Hovenier die met deze gebruiker een project deelt.
create function app.deelt_project_met(p_gebruiker uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.projectleden a
                   join public.projectleden b on a.project_id = b.project_id
                  where a.gebruiker_id = auth.uid() and b.gebruiker_id = p_gebruiker)
$$;

create function app.portaal_toont_prijzen(p_project uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select app.is_opdrachtgever_van(p_project)
     and coalesce((select p.portaal_toon_prijzen from public.projecten p where p.id = p_project), false)
$$;

grant execute on all functions in schema app to authenticated;

-- ---------------------------------------------------------------------
-- Auditlog
-- ---------------------------------------------------------------------
-- tg_argv[0] = kommagescheiden sleutelkolommen (standaard 'id').
create function app.audit_trigger() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_oud jsonb;
  v_nieuw jsonb;
  v_rij jsonb;
  v_velden text[];
  v_sleutels text[] := string_to_array(coalesce(tg_argv[0], 'id'), ',');
  v_id text;
  v_project uuid;
  v_negeer text[] := array['gewijzigd_op', 'laatst_ingelogd_op'];
begin
  if tg_op in ('UPDATE', 'DELETE') then v_oud := to_jsonb(old); end if;
  if tg_op in ('INSERT', 'UPDATE') then v_nieuw := to_jsonb(new); end if;

  if tg_op = 'UPDATE' then
    select array_agg(k order by k) into v_velden
      from jsonb_object_keys(v_nieuw) k
     where v_nieuw -> k is distinct from v_oud -> k and not (k = any (v_negeer));
    if v_velden is null then return new; end if;
  end if;

  v_rij := coalesce(v_nieuw, v_oud);
  select string_agg(v_rij ->> s, ':') into v_id from unnest(v_sleutels) s;
  if tg_table_name = 'projecten' then
    v_project := (v_rij ->> 'id')::uuid;
  elsif v_rij ? 'project_id' then
    v_project := (v_rij ->> 'project_id')::uuid;
  end if;

  insert into public.audit_log (gebruiker_id, tabel, rij_id, actie, oud, nieuw, gewijzigde_velden, project_id)
  values (auth.uid(), tg_table_name, v_id, tg_op, v_oud, v_nieuw, v_velden, v_project);
  return coalesce(new, old);
end $$;

-- Hulpfunctie voor migraties: audit aanzetten op een tabel.
create function app.audit_aan(p_tabel regclass, p_sleutels text default 'id') returns void
language plpgsql set search_path = '' as $$
begin
  execute format(
    'create trigger audit after insert or update or delete on %s for each row execute function app.audit_trigger(%L)',
    p_tabel, p_sleutels);
end $$;
revoke execute on function app.audit_aan(regclass, text) from public, authenticated, anon;

select app.audit_aan('public.app_instellingen');
select app.audit_aan('public.organisaties');
select app.audit_aan('public.contactpersonen');
select app.audit_aan('public.gebruikers');
select app.audit_aan('public.projecten');
select app.audit_aan('public.project_intern', 'project_id');
select app.audit_aan('public.projectleden', 'project_id,gebruiker_id');
select app.audit_aan('public.eenheden', 'code');
select app.audit_aan('public.aanleg_posten');
select app.audit_aan('public.aanleg_post_prijzen', 'post_id');

-- ---------------------------------------------------------------------
-- Anonimiseren (AVG): persoonsgegevens weg, historie blijft.
-- De Auth-gebruiker wordt daarna door de server action verwijderd.
-- ---------------------------------------------------------------------
create function public.anonimiseer_gebruiker(p_gebruiker uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_kort text := left(p_gebruiker::text, 8);
begin
  if not app.is_beheerder() and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Geen rechten' using errcode = '42501';
  end if;
  if p_gebruiker = auth.uid() then
    raise exception 'Je kunt jezelf niet anonimiseren' using errcode = '23514';
  end if;
  update public.gebruikers
     set naam = 'Voormalig gebruiker ' || v_kort,
         email = null,
         telefoon = null,
         actief = false,
         geanonimiseerd_op = now()
   where id = p_gebruiker;
  delete from public.projectleden where gebruiker_id = p_gebruiker;
  update public.audit_log
     set oud = oud - 'email' - 'naam' - 'telefoon',
         nieuw = nieuw - 'email' - 'naam' - 'telefoon'
   where tabel = 'gebruikers' and rij_id = p_gebruiker::text;
end $$;
revoke execute on function public.anonimiseer_gebruiker(uuid) from public, anon;
grant execute on function public.anonimiseer_gebruiker(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table public.app_instellingen enable row level security;
alter table public.organisaties enable row level security;
alter table public.contactpersonen enable row level security;
alter table public.gebruikers enable row level security;
alter table public.projecten enable row level security;
alter table public.project_intern enable row level security;
alter table public.projectleden enable row level security;
alter table public.eenheden enable row level security;
alter table public.aanleg_posten enable row level security;
alter table public.aanleg_post_prijzen enable row level security;
alter table public.audit_log enable row level security;

-- app_instellingen
create policy "lezen: ingelogd" on public.app_instellingen for select to authenticated using (true);
create policy "wijzigen: beheerder" on public.app_instellingen for update to authenticated
  using ((select app.is_beheerder())) with check ((select app.is_beheerder()));

-- organisaties
create policy "lezen" on public.organisaties for select to authenticated using (
  (select app.is_beheerder())
  or id = (select app.organisatie_id())
  or exists (select 1 from public.projecten p where p.opdrachtgever_id = organisaties.id)
);
create policy "toevoegen: beheerder" on public.organisaties for insert to authenticated with check ((select app.is_beheerder()));
create policy "wijzigen: beheerder" on public.organisaties for update to authenticated
  using ((select app.is_beheerder())) with check ((select app.is_beheerder()));
create policy "verwijderen: beheerder" on public.organisaties for delete to authenticated using ((select app.is_beheerder()));

-- contactpersonen
create policy "lezen" on public.contactpersonen for select to authenticated using (
  (select app.is_beheerder())
  or (organisatie_id = (select app.organisatie_id()) and (select app.rol()) = 'opdrachtgever')
);
create policy "toevoegen: beheerder" on public.contactpersonen for insert to authenticated with check ((select app.is_beheerder()));
create policy "wijzigen: beheerder" on public.contactpersonen for update to authenticated
  using ((select app.is_beheerder())) with check ((select app.is_beheerder()));
create policy "verwijderen: beheerder" on public.contactpersonen for delete to authenticated using ((select app.is_beheerder()));

-- gebruikers (geen delete-policy: verwijderen = anonimiseren)
create policy "lezen" on public.gebruikers for select to authenticated using (
  id = (select auth.uid())
  or (select app.is_beheerder())
  or app.deelt_project_met(id)
  or exists (select 1 from public.projecten p where p.projectleider_id = gebruikers.id)
);
create policy "toevoegen: beheerder" on public.gebruikers for insert to authenticated with check ((select app.is_beheerder()));
create policy "wijzigen: beheerder" on public.gebruikers for update to authenticated
  using ((select app.is_beheerder())) with check ((select app.is_beheerder()));

-- projecten
create policy "lezen" on public.projecten for select to authenticated using (app.mag_project_lezen(id));
create policy "toevoegen: beheerder" on public.projecten for insert to authenticated with check ((select app.is_beheerder()));
create policy "wijzigen: beheerder" on public.projecten for update to authenticated
  using ((select app.is_beheerder())) with check ((select app.is_beheerder()));
create policy "verwijderen: beheerder" on public.projecten for delete to authenticated using ((select app.is_beheerder()));

-- project_intern: alleen beheerder
create policy "alles: beheerder" on public.project_intern for all to authenticated
  using ((select app.is_beheerder())) with check ((select app.is_beheerder()));

-- projectleden
create policy "lezen" on public.projectleden for select to authenticated using (
  (select app.is_beheerder()) or gebruiker_id = (select auth.uid()) or app.is_projectlid(project_id)
);
create policy "toevoegen: beheerder" on public.projectleden for insert to authenticated with check ((select app.is_beheerder()));
create policy "wijzigen: beheerder" on public.projectleden for update to authenticated
  using ((select app.is_beheerder())) with check ((select app.is_beheerder()));
create policy "verwijderen: beheerder" on public.projectleden for delete to authenticated using ((select app.is_beheerder()));

-- eenheden
create policy "lezen: ingelogd" on public.eenheden for select to authenticated using (true);
create policy "toevoegen: beheerder" on public.eenheden for insert to authenticated with check ((select app.is_beheerder()));
create policy "wijzigen: beheerder" on public.eenheden for update to authenticated
  using ((select app.is_beheerder())) with check ((select app.is_beheerder()));
create policy "verwijderen: beheerder" on public.eenheden for delete to authenticated using ((select app.is_beheerder()));

-- aanleg_posten
create policy "lezen" on public.aanleg_posten for select to authenticated using (app.mag_project_lezen(project_id));
create policy "toevoegen: beheerder" on public.aanleg_posten for insert to authenticated with check ((select app.is_beheerder()));
create policy "wijzigen: beheerder" on public.aanleg_posten for update to authenticated
  using ((select app.is_beheerder())) with check ((select app.is_beheerder()));
create policy "verwijderen: beheerder" on public.aanleg_posten for delete to authenticated using ((select app.is_beheerder()));

-- aanleg_post_prijzen
create policy "lezen" on public.aanleg_post_prijzen for select to authenticated using (
  (select app.is_beheerder())
  or app.portaal_toont_prijzen((select ap.project_id from public.aanleg_posten ap where ap.id = post_id))
);
create policy "toevoegen: beheerder" on public.aanleg_post_prijzen for insert to authenticated with check ((select app.is_beheerder()));
create policy "wijzigen: beheerder" on public.aanleg_post_prijzen for update to authenticated
  using ((select app.is_beheerder())) with check ((select app.is_beheerder()));
create policy "verwijderen: beheerder" on public.aanleg_post_prijzen for delete to authenticated using ((select app.is_beheerder()));

-- audit_log: alleen lezen door beheerder; schrijven uitsluitend via trigger
create policy "lezen: beheerder" on public.audit_log for select to authenticated using ((select app.is_beheerder()));
revoke insert, update, delete, truncate on public.audit_log from authenticated, anon;

-- anon krijgt niets in public (deellinks lopen server-side).
revoke all on all tables in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
