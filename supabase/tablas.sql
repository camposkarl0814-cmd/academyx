-- AcademyX · Etapa 1 · Tablas (la app arranca VACÍA: no se precargan datos)
-- Ejecutar en el SQL Editor de Supabase.

create extension if not exists pgcrypto;

-- Perfiles de usuario (enlazados a auth.users)
create table if not exists public.perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null default '',
  correo text,
  usuario text unique,
  rol text not null default 'entrenador' check (rol in ('admin','entrenador','padre')),
  categorias text[] not null default '{}',
  activo boolean not null default true,
  telefono text,
  foto text,
  tema_personal jsonb,
  ultimo_acceso timestamptz,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);

-- Datos generales de la academia (una fila, id = 1). Vacía al inicio.
create table if not exists public.academia (
  id integer primary key default 1 check (id = 1),
  nombre text default '',
  logo_url text,
  ubicacion text default '',
  telefono text default '',
  correo text default '',
  moneda text default 'USD',
  idioma text default 'es',
  zona_horaria text default 'America/Panama',
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);

-- Parámetros configurables (clave -> valor JSON). Todo editable y vacío al inicio.
create table if not exists public.configuracion (
  clave text primary key,
  valor jsonb not null default '{}'::jsonb,
  actualizado_por uuid,
  actualizado_el timestamptz not null default now()
);

-- Categorías deportivas y rangos de edad
create table if not exists public.categorias (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  edad_min integer,
  edad_max integer,
  orden integer not null default 0,
  activo boolean not null default true,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);

-- Métodos de pago
create table if not exists public.metodos_pago (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  orden integer not null default 0,
  activo boolean not null default true,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);

-- Conceptos de pago y precios
create table if not exists public.conceptos_pago (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  monto numeric,
  orden integer not null default 0,
  activo boolean not null default true,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);

-- Temas de colores guardados
create table if not exists public.temas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  colores jsonb not null default '{}'::jsonb,
  alcance text not null default 'academia' check (alcance in ('academia','cuenta')),
  creado_por uuid,
  creado_por_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);

-- Atletas (datos no sensibles). La app asigna el código PAL único.
create table if not exists public.atletas (
  id uuid primary key default gen_random_uuid(),
  codigo text unique not null,
  nombres text not null default '',
  apellidos text default '',
  genero text,
  fecha_nacimiento date,
  telefono text,
  residencia text,
  fecha_ingreso date,
  estado text not null default 'En proceso de inscripción',
  categoria_id uuid references public.categorias(id) on delete set null,
  categoria_manual boolean not null default false,
  categoria_automatica text,
  categoria_motivo text,
  categoria_autorizo text,
  categoria_fecha date,
  tipo_cuota text,
  nombre_padre text,
  telefono_padre text,
  nombre_madre text,
  telefono_madre text,
  nombre_tutor text,
  telefono_tutor text,
  contacto_cobro text,
  contacto_cobro_nombre text,
  contacto_cobro_telefono text,
  sueter_nombre text,
  talla text,
  dorsal text,
  sueter_pagado boolean not null default false,
  sueter_precio numeric,
  restriccion_lesion text,
  observaciones text,
  foto text,
  creado_por uuid,
  creado_por_nombre text,
  actualizado_por uuid,
  actualizado_por_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);

-- Datos sensibles de la atleta (solo administradores)
create table if not exists public.atletas_salud (
  atleta_id uuid primary key references public.atletas(id) on delete cascade,
  cedula text,
  tipo_sangre text,
  enfermedad text,
  operacion text,
  seguro_vida text,
  talla text,
  notas text,
  actualizado_por_nombre text,
  actualizado_el timestamptz not null default now()
);

-- Pausas y bajas
create table if not exists public.atletas_pausas (
  id uuid primary key default gen_random_uuid(),
  atleta_id uuid not null references public.atletas(id) on delete cascade,
  atleta_codigo text,
  atleta_nombre text,
  tipo text not null,
  desde date not null,
  hasta date,
  motivo text,
  autorizo text,
  revisado boolean not null default false,
  creado_por uuid,
  creado_por_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now()
);

-- Posibles duplicadas (decisiones del administrador)
create table if not exists public.atletas_duplicados (
  id uuid primary key default gen_random_uuid(),
  atleta_a uuid not null references public.atletas(id) on delete cascade,
  atleta_b uuid not null references public.atletas(id) on delete cascade,
  estado text not null default 'pendiente' check (estado in ('pendiente','distintas','unificada')),
  nota text,
  decidido_por_nombre text,
  creado_el timestamptz not null default now(),
  actualizado_el timestamptz not null default now(),
  unique (atleta_a, atleta_b)
);

-- Auditoría automática
create table if not exists public.auditoria (
  id uuid primary key default gen_random_uuid(),
  fecha timestamptz not null default now(),
  usuario_id uuid,
  usuario_nombre text,
  modulo text not null,
  registro_id text,
  accion text not null,
  detalle text,
  valor_anterior jsonb,
  valor_nuevo jsonb,
  motivo text,
  autorizo text,
  sensible boolean not null default false
);

-- Historial de copias de seguridad
create table if not exists public.copias (
  id uuid primary key default gen_random_uuid(),
  fecha timestamptz not null default now(),
  tipo text not null,
  formato text,
  tamanio integer,
  quien text,
  notas text,
  creado_el timestamptz not null default now()
);

-- Contador de códigos PAL (empieza en 0: la app arranca vacía)
create table if not exists public.contadores (
  nombre text primary key,
  valor bigint not null default 0
);
insert into public.contadores (nombre, valor) values ('pal', 0) on conflict (nombre) do nothing;

-- Fila única de academia vacía
insert into public.academia (id) values (1) on conflict (id) do nothing;
