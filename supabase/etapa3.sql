-- AcademyX · Etapa 3 · Gastos, otros ingresos, presupuesto y cierre mensual
-- Solo administradores ven y cambian datos de dinero. RLS activo.

-- Gastos
create table if not exists public.gastos (
  id uuid primary key default gen_random_uuid(),
  fecha date not null default current_date,
  categoria text not null default '',
  descripcion text not null default '',
  monto numeric not null default 0,
  metodo text,
  nota text,
  estado text not null default 'valido' check (estado in ('valido','anulado')),
  anulado_motivo text,
  anulado_por text,
  anulado_el timestamptz,
  creado_por uuid,
  creado_por_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);
create index if not exists idx_gastos_fecha on public.gastos(fecha);

-- Otros ingresos (distintos de las cuotas de atletas)
create table if not exists public.otros_ingresos (
  id uuid primary key default gen_random_uuid(),
  fecha date not null default current_date,
  tipo text not null default '',
  descripcion text not null default '',
  monto numeric not null default 0,
  metodo text,
  recibido_por text,
  nota text,
  estado text not null default 'valido' check (estado in ('valido','anulado')),
  anulado_motivo text,
  anulado_por text,
  anulado_el timestamptz,
  creado_por uuid,
  creado_por_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);
create index if not exists idx_otros_ingresos_fecha on public.otros_ingresos(fecha);

-- Presupuesto mensual por año, tipo y categoría
create table if not exists public.presupuestos (
  id uuid primary key default gen_random_uuid(),
  anio integer not null,
  tipo text not null check (tipo in ('gasto','ingreso')),
  categoria text not null,
  monto_mensual numeric not null default 0,
  creado_por uuid,
  creado_por_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now(),
  unique (anio, tipo, categoria)
);

-- Cierre mensual: foto de totales y bloqueo del mes
create table if not exists public.cierres_mensuales (
  id uuid primary key default gen_random_uuid(),
  periodo text unique not null,
  estado text not null default 'cerrado' check (estado in ('cerrado','abierto')),
  total_cuotas numeric not null default 0,
  total_otros_ingresos numeric not null default 0,
  total_ingresos numeric not null default 0,
  total_gastos numeric not null default 0,
  resultado numeric not null default 0,
  presupuesto_gastos numeric not null default 0,
  presupuesto_ingresos numeric not null default 0,
  detalle jsonb,
  cerrado_por uuid,
  cerrado_por_nombre text,
  cerrado_el timestamptz,
  reabierto_motivo text,
  reabierto_por text,
  reabierto_el timestamptz,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);

-- RLS y permisos: solo administradores
alter table public.gastos enable row level security;
alter table public.otros_ingresos enable row level security;
alter table public.presupuestos enable row level security;
alter table public.cierres_mensuales enable row level security;

grant select, insert, update, delete on public.gastos to authenticated;
grant select, insert, update, delete on public.otros_ingresos to authenticated;
grant select, insert, update, delete on public.presupuestos to authenticated;
grant select, insert, update, delete on public.cierres_mensuales to authenticated;

do $$
declare t text;
begin
  foreach t in array array['gastos','otros_ingresos','presupuestos','cierres_mensuales'] loop
    execute format('drop policy if exists "%s_admin" on public.%I', t, t);
    execute format('create policy "%s_admin" on public.%I for all to authenticated using (public.es_admin()) with check (public.es_admin())', t, t);
  end loop;
end $$;
