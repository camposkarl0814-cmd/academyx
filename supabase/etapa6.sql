-- AcademyX · Etapa 6 · Programas, administración y fondo
-- Tablas nuevas: fondo de emergencia, eventos, patrocinadores, viajes, Summer Camp, personal e implementos.
-- Todas son solo para administradores (RLS activo). El entrenador no las ve ni las cambia.

-- Fondo de emergencia (aportes y retiros)
create table if not exists public.fondo_movimientos (
  id uuid primary key default gen_random_uuid(),
  fecha date not null default current_date,
  tipo text not null default 'ingreso' check (tipo in ('ingreso','retiro')),
  monto numeric not null default 0,
  motivo text not null default '',
  nota text,
  creado_por uuid,
  creado_por_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);
create index if not exists idx_fondo_fecha on public.fondo_movimientos(fecha);

-- Eventos de la academia
create table if not exists public.eventos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null default '',
  tipo text not null default 'Torneo',
  fecha date,
  fecha_fin date,
  lugar text,
  categoria_id text,
  descripcion text,
  presupuesto numeric not null default 0,
  responsable text,
  estado text not null default 'planificado' check (estado in ('planificado','en_curso','realizado','cancelado')),
  creado_por uuid,
  creado_por_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);

-- Patrocinadores
create table if not exists public.patrocinadores (
  id uuid primary key default gen_random_uuid(),
  nombre text not null default '',
  contacto text,
  telefono text,
  correo text,
  tipo_aporte text not null default 'dinero' check (tipo_aporte in ('dinero','especie','mixto')),
  monto numeric not null default 0,
  descripcion text,
  inicio date,
  vencimiento date,
  estado text not null default 'activo' check (estado in ('activo','vencido','pausado')),
  notas text,
  creado_por uuid,
  creado_por_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);

-- Viajes
create table if not exists public.viajes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null default '',
  destino text,
  fecha_salida date,
  fecha_regreso date,
  categoria_id text,
  transporte text,
  costo_por_atleta numeric not null default 0,
  descripcion text,
  estado text not null default 'planificado' check (estado in ('planificado','confirmado','realizado','cancelado')),
  notas text,
  creado_por uuid,
  creado_por_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);

-- Summer Camp: inscripciones y pagos de participantes
create table if not exists public.summer_camp (
  id uuid primary key default gen_random_uuid(),
  nombre text not null default '',
  edad integer,
  contacto text,
  telefono text,
  periodo text,
  monto numeric not null default 0,
  pagado numeric not null default 0,
  estado text not null default 'inscrito' check (estado in ('inscrito','pagado','retirado')),
  notas text,
  creado_por uuid,
  creado_por_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);

-- Personal de la academia
create table if not exists public.personal (
  id uuid primary key default gen_random_uuid(),
  nombre text not null default '',
  cedula text,
  cargo text not null default 'Entrenador',
  telefono text,
  correo text,
  fecha_ingreso date,
  honorario numeric not null default 0,
  estado text not null default 'activo' check (estado in ('activo','inactivo')),
  notas text,
  creado_por uuid,
  creado_por_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);

-- Implementos deportivos
create table if not exists public.implementos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null default '',
  tipo text not null default 'Balón',
  cantidad integer not null default 0,
  estado text not null default 'bueno' check (estado in ('bueno','regular','malo','baja')),
  ubicacion text,
  fecha_compra date,
  costo numeric not null default 0,
  notas text,
  creado_por uuid,
  creado_por_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);

-- RLS y permisos: solo administradores
do $$
declare t text;
begin
  foreach t in array array['fondo_movimientos','eventos','patrocinadores','viajes','summer_camp','personal','implementos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists "%s_admin" on public.%I', t, t);
    execute format('create policy "%s_admin" on public.%I for all to authenticated using (public.es_admin()) with check (public.es_admin())', t, t);
  end loop;
end $$;
