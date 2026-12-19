-- AcademyX · Etapa 2 · Finanzas (pagos/recibos, becas, recordatorios)
-- Solo administradores ven y cambian datos de dinero. RLS activo.

create table if not exists public.pagos (
  id uuid primary key default gen_random_uuid(),
  numero text unique not null,
  serie text not null default 'normal' check (serie in ('normal','personalizado')),
  atleta_id uuid references public.atletas(id) on delete set null,
  atleta_codigo text,
  atleta_nombre text,
  concepto text not null default '',
  periodo text,
  anio integer,
  mes integer,
  monto numeric not null default 0,
  metodo text,
  fecha date not null default current_date,
  recibido_por text,
  observaciones text,
  estado text not null default 'valido' check (estado in ('valido','anulado')),
  anulado_motivo text,
  anulado_por text,
  anulado_el timestamptz,
  es_personalizado boolean not null default false,
  titulo text,
  nombre_paga text,
  firma text,
  creado_por uuid,
  creado_por_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);
create index if not exists idx_pagos_atleta on public.pagos(atleta_id);
create index if not exists idx_pagos_fecha on public.pagos(fecha);

create table if not exists public.becas (
  id uuid primary key default gen_random_uuid(),
  atleta_id uuid references public.atletas(id) on delete cascade,
  atleta_codigo text,
  atleta_nombre text,
  temporada integer,
  cubre_mensualidad boolean not null default false,
  cubre_anualidad boolean not null default false,
  fecha_autorizacion date,
  autorizo text,
  inicio date,
  vencimiento date,
  estado text not null default 'vigente' check (estado in ('vigente','en_revision','retirada')),
  motivo_retiro text,
  renueva_de uuid,
  observaciones text,
  creado_por uuid,
  creado_por_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);
create index if not exists idx_becas_atleta on public.becas(atleta_id);

create table if not exists public.recordatorios (
  id uuid primary key default gen_random_uuid(),
  atleta_id uuid references public.atletas(id) on delete cascade,
  atleta_codigo text,
  atleta_nombre text,
  tipo text not null default 'despues' check (tipo in ('antes','hoy','despues')),
  periodo text,
  concepto text,
  monto numeric,
  telefono text,
  mensaje text,
  enviado_el timestamptz not null default now(),
  usuario_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);
create index if not exists idx_recordatorios_atleta on public.recordatorios(atleta_id);

alter table public.pagos enable row level security;
alter table public.becas enable row level security;
alter table public.recordatorios enable row level security;

grant select, insert, update, delete on public.pagos to authenticated;
grant select, insert, update, delete on public.becas to authenticated;
grant select, insert, update, delete on public.recordatorios to authenticated;

do $$
declare t text;
begin
  foreach t in array array['pagos','becas','recordatorios'] loop
    execute format('drop policy if exists "%s_admin" on public.%I', t, t);
    execute format('create policy "%s_admin" on public.%I for all to authenticated using (public.es_admin()) with check (public.es_admin())', t, t);
  end loop;
end $$;
