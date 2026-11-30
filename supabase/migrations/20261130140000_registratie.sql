-- =====================================================================
-- Fase 2 – Registraties (aanleg + onderhoud), meer-/minderwerk,
-- oplevering, onderhoudscontract/gebieden/werkzaamheden, inspecties,
-- foto's (+ Storage), goedkeuringsflow.
-- =====================================================================

create type public.registratie_status as enum ('concept', 'ingediend', 'goedgekeurd', 'vergrendeld');
create type public.mmw_status as enum ('aangevraagd', 'akkoord', 'afgewezen');
create type public.mmw_soort as enum ('meerwerk', 'minderwerk');
create type public.opleverpunt_status as enum ('open', 'in_behandeling', 'gereed');
create type public.beeldkwaliteit as enum ('A+', 'A', 'B', 'C', 'D');

-- Instelling: null = hovenier mag wijzigen tot goedkeuring; anders uiterlijk tot dit tijdstip op de dag van aanmaken.
alter table public.app_instellingen alter column wijzigen_tot_tijd drop not null;

-- ---------------------------------------------------------------------
-- Onderhoud
-- ---------------------------------------------------------------------
create table public.onderhoud_contracten (
  project_id uuid primary key references public.projecten on delete cascade,
  contractnummer text,
  startdatum date not null,
  einddatum date not null,
  omschrijving text,
  gewijzigd_op timestamptz not null default now(),
  check (einddatum >= startdatum)
);

create table public.onderhoud_gebieden (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projecten on delete cascade,
  code text not null,
  naam text not null,
  beeldkwaliteit public.beeldkwaliteit not null default 'B',
  oppervlakte_m2 numeric(12, 2),
  geometrie extensions.geometry(Geometry, 28992),
  volgorde integer not null default 0,
  aangemaakt_op timestamptz not null default now(),
  gewijzigd_op timestamptz not null default now(),
  unique (project_id, code)
);
create index on public.onderhoud_gebieden (project_id);

create table public.onderhoud_werkzaamheden (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projecten on delete cascade,
  gebied_id uuid references public.onderhoud_gebieden on delete set null,
  code text not null,
  omschrijving text not null,
  eenheid text not null references public.eenheden (code),
  hoeveelheid numeric(14, 3) not null default 0 check (hoeveelheid >= 0),   -- omvang per keer (bijv. 4.200 m² gazon)
  frequentie_per_jaar numeric(6, 2) not null check (frequentie_per_jaar > 0), -- 0,5 = eens per 2 jaar
  maanden smallint[] not null default '{1,2,3,4,5,6,7,8,9,10,11,12}'
    check (maanden <@ '{1,2,3,4,5,6,7,8,9,10,11,12}'::smallint[] and cardinality(maanden) > 0),
  volgorde integer not null default 0,
  actief boolean not null default true,
  aangemaakt_op timestamptz not null default now(),
  gewijzigd_op timestamptz not null default now(),
  unique (project_id, code)
);
create index on public.onderhoud_werkzaamheden (project_id);

create table public.onderhoud_werkzaamheid_prijzen (
  werkzaamheid_id uuid primary key references public.onderhoud_werkzaamheden on delete cascade,
  prijs_per_keer numeric(12, 2) not null check (prijs_per_keer >= 0),
  gewijzigd_op timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Aanleg: meer-/minderwerk en oplevering
-- ---------------------------------------------------------------------
create table public.meerminderwerk (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projecten on delete cascade,
  nummer integer not null,
  soort public.mmw_soort not null default 'meerwerk',
  omschrijving text not null,
  hoeveelheid numeric(14, 3),
  eenheid text references public.eenheden (code),
  bedrag numeric(12, 2),
  status public.mmw_status not null default 'aangevraagd',
  toelichting text,
  besloten_op date,
  aangemaakt_op timestamptz not null default now(),
  gewijzigd_op timestamptz not null default now(),
  unique (project_id, nummer)
);

create table public.opleverpunten (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projecten on delete cascade,
  nummer integer not null,
  omschrijving text not null,
  locatie_omschrijving text,
  locatie extensions.geometry(Point, 28992),
  status public.opleverpunt_status not null default 'open',
  gereed_op timestamptz,
  aangemaakt_op timestamptz not null default now(),
  gewijzigd_op timestamptz not null default now(),
  unique (project_id, nummer)
);

-- ---------------------------------------------------------------------
-- Registraties (dagrapport/werkbon)
-- ---------------------------------------------------------------------
create table public.registraties (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null unique,             -- door de veld-app gegenereerd: maakt offline-sync idempotent
  project_id uuid not null references public.projecten on delete cascade,
  datum date not null,
  gebruiker_id uuid not null references public.gebruikers,
  ploeg text,
  weer text,
  notitie text,
  status public.registratie_status not null default 'ingediend',
  ingediend_op timestamptz,
  goedgekeurd_door uuid references public.gebruikers,
  goedgekeurd_op timestamptz,
  vergrendeld_op timestamptz,
  aangemaakt_op timestamptz not null default now(),
  gewijzigd_op timestamptz not null default now(),
  check (datum <= (now() at time zone 'Europe/Amsterdam')::date + 1)
);
create index on public.registraties (project_id, datum desc);
create index on public.registraties (status);
create index on public.registraties (gebruiker_id);

create table public.registratie_uren (
  registratie_id uuid not null references public.registraties on delete cascade,
  gebruiker_id uuid not null references public.gebruikers,
  uren numeric(5, 2) not null check (uren > 0 and uren <= 24),
  primary key (registratie_id, gebruiker_id)
);

create table public.registratie_materieel (
  id uuid primary key default gen_random_uuid(),
  registratie_id uuid not null references public.registraties on delete cascade,
  omschrijving text not null,
  uren numeric(5, 2) check (uren is null or (uren > 0 and uren <= 24))
);
create index on public.registratie_materieel (registratie_id);

create table public.registratie_materialen (
  id uuid primary key default gen_random_uuid(),
  registratie_id uuid not null references public.registraties on delete cascade,
  omschrijving text not null,
  hoeveelheid numeric(14, 3) not null check (hoeveelheid > 0),
  eenheid text not null references public.eenheden (code)
);
create index on public.registratie_materialen (registratie_id);

create table public.registratie_hoeveelheden (
  id uuid primary key default gen_random_uuid(),
  registratie_id uuid not null references public.registraties on delete cascade,
  post_id uuid not null references public.aanleg_posten on delete restrict,
  hoeveelheid numeric(14, 3) not null check (hoeveelheid <> 0),
  eenheid text not null references public.eenheden (code),
  opmerking text,
  unique (registratie_id, post_id)
);
create index on public.registratie_hoeveelheden (post_id);

create table public.uitvoeringen (
  id uuid primary key default gen_random_uuid(),
  registratie_id uuid not null references public.registraties on delete cascade,
  werkzaamheid_id uuid not null references public.onderhoud_werkzaamheden on delete restrict,
  aantal_keer numeric(6, 2) not null default 1 check (aantal_keer > 0),
  hoeveelheid numeric(14, 3) check (hoeveelheid is null or hoeveelheid > 0),
  opmerking text,
  unique (registratie_id, werkzaamheid_id)
);
create index on public.uitvoeringen (werkzaamheid_id);

-- ---------------------------------------------------------------------
-- Inspecties (onderhoud, CROW-beeldkwaliteit)
-- ---------------------------------------------------------------------
create table public.inspecties (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projecten on delete cascade,
  datum date not null,
  inspecteur_id uuid references public.gebruikers,
  omschrijving text,
  aangemaakt_op timestamptz not null default now(),
  gewijzigd_op timestamptz not null default now()
);
create index on public.inspecties (project_id, datum desc);

create table public.inspectie_scores (
  id uuid primary key default gen_random_uuid(),
  inspectie_id uuid not null references public.inspecties on delete cascade,
  gebied_id uuid not null references public.onderhoud_gebieden on delete cascade,
  gemeten public.beeldkwaliteit not null,
  afwijking text,
  herstelactie text,
  hersteld_op date,
  unique (inspectie_id, gebied_id)
);

-- ---------------------------------------------------------------------
-- Foto's
-- ---------------------------------------------------------------------
create table public.fotos (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null unique,
  project_id uuid not null references public.projecten on delete cascade,
  registratie_id uuid references public.registraties on delete cascade,
  post_id uuid references public.aanleg_posten on delete set null,
  werkzaamheid_id uuid references public.onderhoud_werkzaamheden on delete set null,
  opleverpunt_id uuid references public.opleverpunten on delete set null,
  meerminderwerk_id uuid references public.meerminderwerk on delete set null,
  inspectie_score_id uuid references public.inspectie_scores on delete set null,
  pad text not null unique,                    -- Storage: fotos/<project_id>/<client_id>.jpg
  thumb_pad text not null unique,
  breedte integer,
  hoogte integer,
  bytes integer,
  genomen_op timestamptz,                      -- EXIF DateTimeOriginal
  locatie extensions.geometry(Point, 28992),   -- EXIF-GPS omgezet naar RD, of handmatig op kaart
  bijschrift text,
  zichtbaar_opdrachtgever boolean not null default true,
  gebruiker_id uuid not null references public.gebruikers,
  aangemaakt_op timestamptz not null default now(),
  gewijzigd_op timestamptz not null default now()
);
create index on public.fotos (project_id, genomen_op desc);
create index on public.fotos (registratie_id);

-- gewijzigd_op
create trigger zet_gewijzigd_op before update on public.onderhoud_contracten for each row execute function app.zet_gewijzigd_op();
create trigger zet_gewijzigd_op before update on public.onderhoud_gebieden for each row execute function app.zet_gewijzigd_op();
create trigger zet_gewijzigd_op before update on public.onderhoud_werkzaamheden for each row execute function app.zet_gewijzigd_op();
create trigger zet_gewijzigd_op before update on public.onderhoud_werkzaamheid_prijzen for each row execute function app.zet_gewijzigd_op();
create trigger zet_gewijzigd_op before update on public.meerminderwerk for each row execute function app.zet_gewijzigd_op();
create trigger zet_gewijzigd_op before update on public.opleverpunten for each row execute function app.zet_gewijzigd_op();
create trigger zet_gewijzigd_op before update on public.registraties for each row execute function app.zet_gewijzigd_op();
create trigger zet_gewijzigd_op before update on public.inspecties for each row execute function app.zet_gewijzigd_op();
create trigger zet_gewijzigd_op before update on public.fotos for each row execute function app.zet_gewijzigd_op();

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------
create function app.project_type(p_project uuid) returns public.project_type
language sql stable security definer set search_path = '' as $$
  select type from public.projecten where id = p_project
$$;

-- Mag de hovenier zijn eigen registratie nog wijzigen? (termijn uit app_instellingen)
create function app.binnen_wijzigtermijn(p_aangemaakt_op timestamptz) returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    when i.wijzigen_tot_tijd is null then true
    else (now() at time zone 'Europe/Amsterdam')
         < ((p_aangemaakt_op at time zone 'Europe/Amsterdam')::date + i.wijzigen_tot_tijd)
  end
  from public.app_instellingen i where i.id = 1
$$;

create function app.mag_registratie_lezen(p_registratie uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.registraties r
     where r.id = p_registratie
       and (app.is_beheerder()
            or app.is_projectlid(r.project_id)
            or (app.is_opdrachtgever_van(r.project_id) and r.status in ('goedgekeurd', 'vergrendeld')))
  )
$$;

create function app.mag_registratie_bewerken(p_registratie uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.registraties r
     where r.id = p_registratie
       and ((app.is_beheerder() and r.status <> 'vergrendeld')
            or (r.gebruiker_id = auth.uid()
                and app.is_projectlid(r.project_id)
                and r.status in ('concept', 'ingediend')
                and app.binnen_wijzigtermijn(r.aangemaakt_op)))
  )
$$;

create function app.portaal_toont_uren(p_project uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select app.is_opdrachtgever_van(p_project)
     and coalesce((select p.portaal_toon_uren from public.projecten p where p.id = p_project), false)
$$;

grant execute on all functions in schema app to authenticated;

-- ---------------------------------------------------------------------
-- Integriteitsregels
-- ---------------------------------------------------------------------
create function app.controleer_registratie() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_beheer boolean := app.is_beheerder();
begin
  if tg_op = 'UPDATE' then
    if new.project_id <> old.project_id or new.gebruiker_id <> old.gebruiker_id or new.client_id <> old.client_id then
      raise exception 'Project, maker en client_id van een registratie zijn vast' using errcode = '23514';
    end if;
    if old.status = 'vergrendeld' and new.status = 'vergrendeld' then
      raise exception 'Deze registratie is vergrendeld' using errcode = '23514';
    end if;
  end if;

  if not v_beheer and coalesce(auth.role(), '') <> 'service_role' then
    if new.status not in ('concept', 'ingediend') then
      raise exception 'Alleen een beheerder kan registraties goedkeuren of vergrendelen' using errcode = '42501';
    end if;
    new.goedgekeurd_door := null; new.goedgekeurd_op := null; new.vergrendeld_op := null;
  end if;

  if new.status = 'ingediend' and new.ingediend_op is null then new.ingediend_op := now(); end if;
  if new.status = 'goedgekeurd' and (tg_op = 'INSERT' or old.status <> 'goedgekeurd') then
    new.goedgekeurd_door := auth.uid(); new.goedgekeurd_op := now();
  end if;
  if new.status = 'vergrendeld' and (tg_op = 'INSERT' or old.status <> 'vergrendeld') then
    new.vergrendeld_op := now();
    if new.goedgekeurd_op is null then new.goedgekeurd_door := auth.uid(); new.goedgekeurd_op := now(); end if;
  end if;
  if new.status in ('concept', 'ingediend') then
    new.goedgekeurd_door := null; new.goedgekeurd_op := null; new.vergrendeld_op := null;
  end if;
  return new;
end $$;
create trigger controleer_registratie before insert or update on public.registraties
  for each row execute function app.controleer_registratie();

-- Kind-regels moeten bij hetzelfde project horen.
create function app.controleer_registratie_regel() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_project uuid;
begin
  select project_id into v_project from public.registraties where id = new.registratie_id;
  if tg_table_name = 'registratie_hoeveelheden' then
    if not exists (select 1 from public.aanleg_posten where id = new.post_id and project_id = v_project) then
      raise exception 'Deze post hoort niet bij het project van de registratie' using errcode = '23514';
    end if;
    if new.eenheid is null then
      select eenheid into new.eenheid from public.aanleg_posten where id = new.post_id;
    end if;
  elsif tg_table_name = 'uitvoeringen' then
    if not exists (select 1 from public.onderhoud_werkzaamheden where id = new.werkzaamheid_id and project_id = v_project) then
      raise exception 'Deze werkzaamheid hoort niet bij het project van de registratie' using errcode = '23514';
    end if;
  elsif tg_table_name = 'registratie_uren' then
    if not exists (select 1 from public.gebruikers g where g.id = new.gebruiker_id and g.rol in ('hovenier', 'beheerder')) then
      raise exception 'Uren kunnen alleen voor eigen medewerkers worden geschreven' using errcode = '23514';
    end if;
  end if;
  return new;
end $$;
create trigger controleer_regel before insert or update on public.registratie_hoeveelheden
  for each row execute function app.controleer_registratie_regel();
create trigger controleer_regel before insert or update on public.uitvoeringen
  for each row execute function app.controleer_registratie_regel();
create trigger controleer_regel before insert or update on public.registratie_uren
  for each row execute function app.controleer_registratie_regel();

-- Eenheid bij hoeveelheden: standaard die van de post (kan null binnenkomen).
alter table public.registratie_hoeveelheden alter column eenheid drop not null;

create function app.controleer_projecttype_kind() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_table_name in ('onderhoud_contracten', 'onderhoud_gebieden', 'onderhoud_werkzaamheden', 'inspecties')
     and app.project_type(new.project_id) <> 'onderhoud' then
    raise exception 'Dit hoort alleen bij een onderhoudsproject' using errcode = '23514';
  end if;
  if tg_table_name in ('meerminderwerk', 'opleverpunten') and app.project_type(new.project_id) <> 'aanleg' then
    raise exception 'Dit hoort alleen bij een aanlegproject' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger controleer_type before insert on public.onderhoud_contracten for each row execute function app.controleer_projecttype_kind();
create trigger controleer_type before insert on public.onderhoud_gebieden for each row execute function app.controleer_projecttype_kind();
create trigger controleer_type before insert on public.onderhoud_werkzaamheden for each row execute function app.controleer_projecttype_kind();
create trigger controleer_type before insert on public.inspecties for each row execute function app.controleer_projecttype_kind();
create trigger controleer_type before insert on public.meerminderwerk for each row execute function app.controleer_projecttype_kind();
create trigger controleer_type before insert on public.opleverpunten for each row execute function app.controleer_projecttype_kind();

-- Hovenier mag bij opleverpunten alleen de status wijzigen.
create function app.controleer_opleverpunt() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not app.is_beheerder() and coalesce(auth.role(), '') <> 'service_role' then
    if (to_jsonb(new) - 'status' - 'gereed_op' - 'gewijzigd_op') <> (to_jsonb(old) - 'status' - 'gereed_op' - 'gewijzigd_op') then
      raise exception 'Je kunt alleen de status van een opleverpunt wijzigen' using errcode = '42501';
    end if;
  end if;
  if new.status = 'gereed' and old.status <> 'gereed' then new.gereed_op := now(); end if;
  if new.status <> 'gereed' then new.gereed_op := null; end if;
  return new;
end $$;
create trigger controleer_opleverpunt before update on public.opleverpunten
  for each row execute function app.controleer_opleverpunt();

-- Volgnummers voor meer-/minderwerk en opleverpunten.
create function app.zet_volgnummer() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.nummer is null then
    execute format('select coalesce(max(nummer), 0) + 1 from public.%I where project_id = $1', tg_table_name)
      into new.nummer using new.project_id;
  end if;
  return new;
end $$;
alter table public.meerminderwerk alter column nummer drop not null;
alter table public.opleverpunten alter column nummer drop not null;
create trigger zet_volgnummer before insert on public.meerminderwerk for each row execute function app.zet_volgnummer();
create trigger zet_volgnummer before insert on public.opleverpunten for each row execute function app.zet_volgnummer();

-- Foto hoort bij hetzelfde project als zijn koppelingen; pad begint met project_id.
create function app.controleer_foto() returns trigger
language plpgsql set search_path = '' as $$
begin
  if split_part(new.pad, '/', 1) <> new.project_id::text or split_part(new.thumb_pad, '/', 1) <> new.project_id::text then
    raise exception 'Fotopad hoort bij een ander project' using errcode = '23514';
  end if;
  if new.registratie_id is not null
     and not exists (select 1 from public.registraties where id = new.registratie_id and project_id = new.project_id) then
    raise exception 'Registratie hoort bij een ander project' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and not app.is_beheerder() and coalesce(auth.role(), '') <> 'service_role'
     and (new.project_id <> old.project_id or new.gebruiker_id <> old.gebruiker_id or new.pad <> old.pad) then
    raise exception 'Deze velden van een foto zijn vast' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger controleer_foto before insert or update on public.fotos
  for each row execute function app.controleer_foto();

-- ---------------------------------------------------------------------
-- Voortgang (security_invoker: RLS van de lezer geldt)
-- ---------------------------------------------------------------------
create view public.aanleg_post_voortgang with (security_invoker = true) as
select
  p.id as post_id,
  p.project_id,
  p.code,
  p.omschrijving,
  p.eenheid,
  p.fase,
  p.deelgebied,
  p.volgorde,
  p.begrote_hoeveelheid,
  coalesce(sum(h.hoeveelheid) filter (where r.status in ('goedgekeurd', 'vergrendeld')), 0)::numeric(14, 3) as goedgekeurd,
  coalesce(sum(h.hoeveelheid) filter (where r.status = 'ingediend'), 0)::numeric(14, 3) as ingediend
from public.aanleg_posten p
left join public.registratie_hoeveelheden h on h.post_id = p.id
left join public.registraties r on r.id = h.registratie_id
group by p.id;

-- Uitvoeringen per werkzaamheid per maand (voor planning vs. uitgevoerd).
create view public.onderhoud_uitvoering_per_maand with (security_invoker = true) as
select
  u.werkzaamheid_id,
  w.project_id,
  date_trunc('month', r.datum)::date as maand,
  sum(u.aantal_keer) filter (where r.status in ('goedgekeurd', 'vergrendeld'))::numeric(8, 2) as goedgekeurd_keer,
  sum(u.aantal_keer) filter (where r.status = 'ingediend')::numeric(8, 2) as ingediend_keer
from public.uitvoeringen u
join public.registraties r on r.id = u.registratie_id
join public.onderhoud_werkzaamheden w on w.id = u.werkzaamheid_id
group by u.werkzaamheid_id, w.project_id, date_trunc('month', r.datum);

-- ---------------------------------------------------------------------
-- Registratie opslaan (veld-app, offline-sync): idempotent op client_id.
-- security invoker → alle RLS-regels gelden gewoon.
-- ---------------------------------------------------------------------
create function public.registratie_opslaan(p jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid;
  v_client uuid := (p ->> 'client_id')::uuid;
  v_status public.registratie_status := coalesce(p ->> 'status', 'ingediend')::public.registratie_status;
begin
  if v_client is null then raise exception 'client_id ontbreekt' using errcode = '22023'; end if;

  select id into v_id from public.registraties where client_id = v_client;

  if v_id is null then
    insert into public.registraties (client_id, project_id, datum, gebruiker_id, ploeg, weer, notitie, status)
    values (v_client, (p ->> 'project_id')::uuid, (p ->> 'datum')::date, auth.uid(),
            nullif(p ->> 'ploeg', ''), nullif(p ->> 'weer', ''), nullif(p ->> 'notitie', ''), v_status)
    returning id into v_id;
  else
    if not app.mag_registratie_bewerken(v_id) then
      raise exception 'Deze registratie kan niet meer worden gewijzigd' using errcode = '42501';
    end if;
    update public.registraties
       set datum = (p ->> 'datum')::date, ploeg = nullif(p ->> 'ploeg', ''), weer = nullif(p ->> 'weer', ''),
           notitie = nullif(p ->> 'notitie', ''),
           status = case when status in ('concept', 'ingediend') then v_status else status end
     where id = v_id;
    delete from public.registratie_uren where registratie_id = v_id;
    delete from public.registratie_materieel where registratie_id = v_id;
    delete from public.registratie_materialen where registratie_id = v_id;
    delete from public.registratie_hoeveelheden where registratie_id = v_id;
    delete from public.uitvoeringen where registratie_id = v_id;
  end if;

  insert into public.registratie_uren (registratie_id, gebruiker_id, uren)
  select v_id, (e ->> 'gebruiker_id')::uuid, (e ->> 'uren')::numeric
    from jsonb_array_elements(coalesce(p -> 'uren', '[]')) e
   where (e ->> 'uren')::numeric > 0;

  insert into public.registratie_materieel (registratie_id, omschrijving, uren)
  select v_id, e ->> 'omschrijving', nullif(e ->> 'uren', '')::numeric
    from jsonb_array_elements(coalesce(p -> 'materieel', '[]')) e
   where coalesce(e ->> 'omschrijving', '') <> '';

  insert into public.registratie_materialen (registratie_id, omschrijving, hoeveelheid, eenheid)
  select v_id, e ->> 'omschrijving', (e ->> 'hoeveelheid')::numeric, e ->> 'eenheid'
    from jsonb_array_elements(coalesce(p -> 'materialen', '[]')) e
   where coalesce(e ->> 'omschrijving', '') <> '';

  insert into public.registratie_hoeveelheden (registratie_id, post_id, hoeveelheid, opmerking)
  select v_id, (e ->> 'post_id')::uuid, (e ->> 'hoeveelheid')::numeric, nullif(e ->> 'opmerking', '')
    from jsonb_array_elements(coalesce(p -> 'hoeveelheden', '[]')) e
   where (e ->> 'hoeveelheid')::numeric <> 0;

  insert into public.uitvoeringen (registratie_id, werkzaamheid_id, aantal_keer, hoeveelheid, opmerking)
  select v_id, (e ->> 'werkzaamheid_id')::uuid, coalesce((e ->> 'aantal_keer')::numeric, 1),
         nullif(e ->> 'hoeveelheid', '')::numeric, nullif(e ->> 'opmerking', '')
    from jsonb_array_elements(coalesce(p -> 'uitvoeringen', '[]')) e;

  return v_id;
end $$;
revoke execute on function public.registratie_opslaan(jsonb) from public, anon;
grant execute on function public.registratie_opslaan(jsonb) to authenticated;

-- Beheerder: alle goedgekeurde registraties van een ISO-week vergrendelen.
create function public.vergrendel_week(p_project uuid, p_maandag date) returns integer
language plpgsql security invoker set search_path = '' as $$
declare
  v_aantal integer;
begin
  if not app.is_beheerder() then raise exception 'Geen rechten' using errcode = '42501'; end if;
  if extract(isodow from p_maandag) <> 1 then raise exception 'Geef de maandag van de week op' using errcode = '22023'; end if;
  update public.registraties set status = 'vergrendeld'
   where project_id = p_project and status = 'goedgekeurd'
     and datum between p_maandag and p_maandag + 6;
  get diagnostics v_aantal = row_count;
  return v_aantal;
end $$;
revoke execute on function public.vergrendel_week(uuid, date) from public, anon;
grant execute on function public.vergrendel_week(uuid, date) to authenticated;

-- ---------------------------------------------------------------------
-- Audit
-- ---------------------------------------------------------------------
select app.audit_aan('public.onderhoud_contracten', 'project_id');
select app.audit_aan('public.onderhoud_gebieden');
select app.audit_aan('public.onderhoud_werkzaamheden');
select app.audit_aan('public.onderhoud_werkzaamheid_prijzen', 'werkzaamheid_id');
select app.audit_aan('public.meerminderwerk');
select app.audit_aan('public.opleverpunten');
select app.audit_aan('public.registraties');
select app.audit_aan('public.registratie_uren', 'registratie_id,gebruiker_id');
select app.audit_aan('public.registratie_materieel');
select app.audit_aan('public.registratie_materialen');
select app.audit_aan('public.registratie_hoeveelheden');
select app.audit_aan('public.uitvoeringen');
select app.audit_aan('public.inspecties');
select app.audit_aan('public.inspectie_scores');
select app.audit_aan('public.fotos');

-- Kindregels hebben geen project_id: zoek die op via de registratie (voor filteren in het auditlog).
create or replace function app.audit_trigger() returns trigger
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
  elsif v_rij ? 'registratie_id' then
    select project_id into v_project from public.registraties where id = (v_rij ->> 'registratie_id')::uuid;
  elsif v_rij ? 'post_id' then
    select project_id into v_project from public.aanleg_posten where id = (v_rij ->> 'post_id')::uuid;
  elsif v_rij ? 'werkzaamheid_id' then
    select project_id into v_project from public.onderhoud_werkzaamheden where id = (v_rij ->> 'werkzaamheid_id')::uuid;
  elsif v_rij ? 'inspectie_id' then
    select project_id into v_project from public.inspecties where id = (v_rij ->> 'inspectie_id')::uuid;
  end if;

  insert into public.audit_log (gebruiker_id, tabel, rij_id, actie, oud, nieuw, gewijzigde_velden, project_id)
  values (auth.uid(), tg_table_name, v_id, tg_op, v_oud, v_nieuw, v_velden, v_project);
  return coalesce(new, old);
end $$;

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table public.onderhoud_contracten enable row level security;
alter table public.onderhoud_gebieden enable row level security;
alter table public.onderhoud_werkzaamheden enable row level security;
alter table public.onderhoud_werkzaamheid_prijzen enable row level security;
alter table public.meerminderwerk enable row level security;
alter table public.opleverpunten enable row level security;
alter table public.registraties enable row level security;
alter table public.registratie_uren enable row level security;
alter table public.registratie_materieel enable row level security;
alter table public.registratie_materialen enable row level security;
alter table public.registratie_hoeveelheden enable row level security;
alter table public.uitvoeringen enable row level security;
alter table public.inspecties enable row level security;
alter table public.inspectie_scores enable row level security;
alter table public.fotos enable row level security;

-- Projectgebonden stamgegevens: lezen voor wie het project mag zien, schrijven alleen beheer.
do $$
declare t text;
begin
  foreach t in array array['onderhoud_contracten', 'onderhoud_gebieden', 'onderhoud_werkzaamheden', 'inspecties'] loop
    execute format('create policy "lezen" on public.%I for select to authenticated using (app.mag_project_lezen(project_id))', t);
    execute format('create policy "toevoegen: beheerder" on public.%I for insert to authenticated with check ((select app.is_beheerder()))', t);
    execute format('create policy "wijzigen: beheerder" on public.%I for update to authenticated using ((select app.is_beheerder())) with check ((select app.is_beheerder()))', t);
    execute format('create policy "verwijderen: beheerder" on public.%I for delete to authenticated using ((select app.is_beheerder()))', t);
  end loop;
end $$;

-- Prijzen werkzaamheden: zoals aanleg_post_prijzen.
create policy "lezen" on public.onderhoud_werkzaamheid_prijzen for select to authenticated using (
  (select app.is_beheerder())
  or app.portaal_toont_prijzen((select w.project_id from public.onderhoud_werkzaamheden w where w.id = werkzaamheid_id))
);
create policy "alles: beheerder" on public.onderhoud_werkzaamheid_prijzen for all to authenticated
  using ((select app.is_beheerder())) with check ((select app.is_beheerder()));

-- Inspectiescores
create policy "lezen" on public.inspectie_scores for select to authenticated using (
  app.mag_project_lezen((select i.project_id from public.inspecties i where i.id = inspectie_id))
);
create policy "alles: beheerder" on public.inspectie_scores for all to authenticated
  using ((select app.is_beheerder())) with check ((select app.is_beheerder()));

-- Meer-/minderwerk: beheer + opdrachtgever (moet akkoord kunnen geven op basis van bedrag); hovenier niet.
create policy "lezen" on public.meerminderwerk for select to authenticated using (
  (select app.is_beheerder()) or app.is_opdrachtgever_van(project_id)
);
create policy "alles: beheerder" on public.meerminderwerk for all to authenticated
  using ((select app.is_beheerder())) with check ((select app.is_beheerder()));

-- Opleverpunten: lezen voor iedereen op het project; hovenier mag status bijwerken.
create policy "lezen" on public.opleverpunten for select to authenticated using (app.mag_project_lezen(project_id));
create policy "toevoegen: beheerder" on public.opleverpunten for insert to authenticated with check ((select app.is_beheerder()));
create policy "wijzigen: beheerder of hovenier op project" on public.opleverpunten for update to authenticated
  using ((select app.is_beheerder()) or app.is_projectlid(project_id))
  with check ((select app.is_beheerder()) or app.is_projectlid(project_id));
create policy "verwijderen: beheerder" on public.opleverpunten for delete to authenticated using ((select app.is_beheerder()));

-- Registraties
create policy "lezen" on public.registraties for select to authenticated using (
  (select app.is_beheerder())
  or app.is_projectlid(project_id)
  or (status in ('goedgekeurd', 'vergrendeld') and app.is_opdrachtgever_van(project_id))
);
create policy "toevoegen: hovenier op project of beheerder" on public.registraties for insert to authenticated with check (
  (select app.is_beheerder())
  or (gebruiker_id = (select auth.uid()) and app.is_projectlid(project_id) and status in ('concept', 'ingediend'))
);
create policy "wijzigen" on public.registraties for update to authenticated
  using (app.mag_registratie_bewerken(id) or ((select app.is_beheerder()) and status = 'vergrendeld'))
  with check ((select app.is_beheerder()) or (gebruiker_id = (select auth.uid()) and status in ('concept', 'ingediend')));
create policy "verwijderen" on public.registraties for delete to authenticated using (app.mag_registratie_bewerken(id));

-- Regels van een registratie
do $$
declare t text;
begin
  foreach t in array array['registratie_materieel', 'registratie_materialen', 'registratie_hoeveelheden', 'uitvoeringen'] loop
    execute format('create policy "lezen" on public.%I for select to authenticated using (app.mag_registratie_lezen(registratie_id))', t);
    execute format('create policy "toevoegen" on public.%I for insert to authenticated with check (app.mag_registratie_bewerken(registratie_id))', t);
    execute format('create policy "wijzigen" on public.%I for update to authenticated using (app.mag_registratie_bewerken(registratie_id)) with check (app.mag_registratie_bewerken(registratie_id))', t);
    execute format('create policy "verwijderen" on public.%I for delete to authenticated using (app.mag_registratie_bewerken(registratie_id))', t);
  end loop;
end $$;

-- Uren: opdrachtgever alleen als het per project aanstaat.
create policy "lezen" on public.registratie_uren for select to authenticated using (
  exists (select 1 from public.registraties r
           where r.id = registratie_id
             and ((select app.is_beheerder())
                  or app.is_projectlid(r.project_id)
                  or (r.status in ('goedgekeurd', 'vergrendeld') and app.portaal_toont_uren(r.project_id))))
);
create policy "toevoegen" on public.registratie_uren for insert to authenticated with check (app.mag_registratie_bewerken(registratie_id));
create policy "wijzigen" on public.registratie_uren for update to authenticated
  using (app.mag_registratie_bewerken(registratie_id)) with check (app.mag_registratie_bewerken(registratie_id));
create policy "verwijderen" on public.registratie_uren for delete to authenticated using (app.mag_registratie_bewerken(registratie_id));

-- Foto's
create policy "lezen" on public.fotos for select to authenticated using (
  (select app.is_beheerder())
  or app.is_projectlid(project_id)
  or (zichtbaar_opdrachtgever and app.is_opdrachtgever_van(project_id)
      and (registratie_id is null or exists (select 1 from public.registraties r
                                              where r.id = registratie_id and r.status in ('goedgekeurd', 'vergrendeld'))))
);
create policy "toevoegen" on public.fotos for insert to authenticated with check (
  (select app.is_beheerder())
  or (gebruiker_id = (select auth.uid()) and app.is_projectlid(project_id)
      and (registratie_id is null or app.mag_registratie_bewerken(registratie_id)))
);
create policy "wijzigen" on public.fotos for update to authenticated
  using ((select app.is_beheerder()) or (gebruiker_id = (select auth.uid()) and app.is_projectlid(project_id)
         and (registratie_id is null or app.mag_registratie_bewerken(registratie_id))))
  with check ((select app.is_beheerder()) or (gebruiker_id = (select auth.uid()) and app.is_projectlid(project_id)));
create policy "verwijderen" on public.fotos for delete to authenticated
  using ((select app.is_beheerder()) or (gebruiker_id = (select auth.uid())
         and (registratie_id is null or app.mag_registratie_bewerken(registratie_id))));

revoke all on all tables in schema public from anon;

-- ---------------------------------------------------------------------
-- Storage: privé bucket "fotos" (alleen signed URL's), pad <project_id>/<bestand>
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 10485760, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do nothing;

create policy "fotos uploaden" on storage.objects for insert to authenticated with check (
  bucket_id = 'fotos'
  and ((select app.is_beheerder())
       or app.is_projectlid(((storage.foldername(name))[1])::uuid))
);
-- Lezen volgt de RLS van public.fotos (subquery draait als de gebruiker).
create policy "fotos lezen" on storage.objects for select to authenticated using (
  bucket_id = 'fotos'
  and exists (select 1 from public.fotos f where f.pad = storage.objects.name or f.thumb_pad = storage.objects.name)
);
create policy "fotos verwijderen" on storage.objects for delete to authenticated using (
  bucket_id = 'fotos'
  and ((select app.is_beheerder()) or (owner_id = (select auth.uid())::text))
);
