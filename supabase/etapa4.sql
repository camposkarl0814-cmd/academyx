-- AcademyX · Etapa 4 · Deportivo (temporada, entrenamientos, asistencia, evaluaciones, partidos y estadísticas)
-- Reglas: administrador ve y cambia todo; entrenador solo lo deportivo de sus categorías asignadas.
-- Las tablas de dinero siguen siendo solo para administradores.

-- Temporadas
create table if not exists public.temporadas (
  id uuid primary key default gen_random_uuid(),
  anio integer not null,
  nombre text not null default '',
  inicio date,
  fin date,
  estado text not null default 'planificada' check (estado in ('planificada','activa','cerrada')),
  objetivo text,
  creado_por uuid,
  creado_por_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);

-- Fases del plan anual de cada temporada
create table if not exists public.temporada_fases (
  id uuid primary key default gen_random_uuid(),
  temporada_id uuid references public.temporadas(id) on delete cascade,
  nombre text not null,
  desde date,
  hasta date,
  nota text,
  orden integer not null default 0,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);
create index if not exists idx_temporada_fases_temp on public.temporada_fases(temporada_id);

-- Horarios habituales de entrenamiento por categoría
create table if not exists public.horarios_entrenamiento (
  id uuid primary key default gen_random_uuid(),
  temporada_id uuid references public.temporadas(id) on delete cascade,
  categoria_id text,
  dia_semana integer not null check (dia_semana between 1 and 7),
  hora_inicio text,
  hora_fin text,
  lugar text,
  activo boolean not null default true,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);

-- Entrenamientos (sesiones)
create table if not exists public.entrenamientos (
  id uuid primary key default gen_random_uuid(),
  temporada_id uuid references public.temporadas(id) on delete set null,
  categoria_id text,
  fecha date not null,
  hora_inicio text,
  hora_fin text,
  lugar text,
  fase text,
  contenido text,
  entrenador_id uuid,
  entrenador_nombre text,
  estado text not null default 'programado' check (estado in ('programado','realizado','cancelado')),
  motivo_cancelacion text,
  notas text,
  creado_por uuid,
  creado_por_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);
create index if not exists idx_entrenamientos_fecha on public.entrenamientos(fecha);
create index if not exists idx_entrenamientos_cat on public.entrenamientos(categoria_id);

-- Asistencia por sesión y atleta
create table if not exists public.asistencias (
  id uuid primary key default gen_random_uuid(),
  entrenamiento_id uuid references public.entrenamientos(id) on delete cascade,
  atleta_id uuid references public.atletas(id) on delete cascade,
  atleta_codigo text,
  atleta_nombre text,
  categoria_id text,
  fecha date,
  estado text not null default 'presente' check (estado in ('presente','tarde','ausente_justificada','ausente','pausa')),
  motivo text,
  registrado_por uuid,
  registrado_por_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now(),
  unique (entrenamiento_id, atleta_id)
);
create index if not exists idx_asistencias_fecha on public.asistencias(fecha);
create index if not exists idx_asistencias_atleta on public.asistencias(atleta_id);

-- Evaluaciones técnicas y pruebas físicas
create table if not exists public.evaluaciones (
  id uuid primary key default gen_random_uuid(),
  temporada_id uuid references public.temporadas(id) on delete set null,
  atleta_id uuid references public.atletas(id) on delete cascade,
  atleta_codigo text,
  atleta_nombre text,
  categoria_id text,
  fecha date not null,
  posicion text,
  nivel text,
  fundamentos jsonb not null default '[]'::jsonb,
  pruebas jsonb not null default '{}'::jsonb,
  comentario text,
  fortalezas text,
  plan text,
  evaluador_id uuid,
  evaluador_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);
create index if not exists idx_evaluaciones_atleta on public.evaluaciones(atleta_id);
create index if not exists idx_evaluaciones_fecha on public.evaluaciones(fecha);

-- Partidos
create table if not exists public.partidos (
  id uuid primary key default gen_random_uuid(),
  temporada_id uuid references public.temporadas(id) on delete set null,
  categoria_id text,
  fecha date not null,
  hora text,
  rival text not null default '',
  torneo text,
  condicion text not null default 'casa' check (condicion in ('casa','visita','neutral')),
  lugar text,
  estado text not null default 'programado' check (estado in ('programado','jugado','suspendido','cancelado')),
  sets_favor integer,
  sets_contra integer,
  parciales text,
  motivo_suspension text,
  notas text,
  creado_por uuid,
  creado_por_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);
create index if not exists idx_partidos_fecha on public.partidos(fecha);

-- Convocatoria y estadísticas por atleta y partido
create table if not exists public.partido_atletas (
  id uuid primary key default gen_random_uuid(),
  partido_id uuid references public.partidos(id) on delete cascade,
  atleta_id uuid references public.atletas(id) on delete cascade,
  atleta_codigo text,
  atleta_nombre text,
  categoria_id text,
  convocada boolean not null default true,
  puntos integer not null default 0,
  saques integer not null default 0,
  aces integer not null default 0,
  ataques integer not null default 0,
  bloqueos integer not null default 0,
  defensas integer not null default 0,
  errores integer not null default 0,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now(),
  unique (partido_id, atleta_id)
);
create index if not exists idx_partido_atletas_partido on public.partido_atletas(partido_id);
create index if not exists idx_partido_atletas_atleta on public.partido_atletas(atleta_id);

-- RLS y permisos
alter table public.temporadas enable row level security;
alter table public.temporada_fases enable row level security;
alter table public.horarios_entrenamiento enable row level security;
alter table public.entrenamientos enable row level security;
alter table public.asistencias enable row level security;
alter table public.evaluaciones enable row level security;
alter table public.partidos enable row level security;
alter table public.partido_atletas enable row level security;

grant select, insert, update, delete on public.temporadas to authenticated;
grant select, insert, update, delete on public.temporada_fases to authenticated;
grant select, insert, update, delete on public.horarios_entrenamiento to authenticated;
grant select, insert, update, delete on public.entrenamientos to authenticated;
grant select, insert, update, delete on public.asistencias to authenticated;
grant select, insert, update, delete on public.evaluaciones to authenticated;
grant select, insert, update, delete on public.partidos to authenticated;
grant select, insert, update, delete on public.partido_atletas to authenticated;

-- Temporada, fases y horarios: los lee cualquier usuario activo; solo el administrador los cambia
do $$
declare t text;
begin
  foreach t in array array['temporadas','temporada_fases','horarios_entrenamiento'] loop
    execute format('drop policy if exists "%s_ver" on public.%I', t, t);
    execute format('create policy "%s_ver" on public.%I for select to authenticated using (public.esta_activo())', t, t);
    execute format('drop policy if exists "%s_admin" on public.%I', t, t);
    execute format('create policy "%s_admin" on public.%I for all to authenticated using (public.es_admin()) with check (public.es_admin())', t, t);
  end loop;
end $$;

-- Deportivo operativo: administrador todo; entrenador solo filas de sus categorías
do $$
declare t text;
begin
  foreach t in array array['entrenamientos','asistencias','evaluaciones','partidos','partido_atletas'] loop
    execute format('drop policy if exists "%s_ver" on public.%I', t, t);
    execute format('create policy "%s_ver" on public.%I for select to authenticated using (public.es_admin())', t, t);
    execute format('drop policy if exists "%s_deportivo" on public.%I', t, t);
    execute format('create policy "%s_deportivo" on public.%I for all to authenticated using (public.es_admin() or (public.esta_activo() and categoria_id::text = any(public.mis_categorias()))) with check (public.es_admin() or (public.esta_activo() and categoria_id::text = any(public.mis_categorias())))', t, t);
  end loop;
end $$;
