-- AcademyX · Etapa 1 · Permisos (RLS)
-- Reglas: administrador ve y hace todo; entrenador solo lo deportivo de sus categorías;
-- Padre/Tutor queda preparado pero sin acceso activo.

-- Funciones auxiliares
create or replace function public.es_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.perfiles
    where id = auth.uid() and rol = 'admin' and activo = true
  );
$$;

create or replace function public.esta_activo()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.perfiles
    where id = auth.uid() and activo = true
  );
$$;

create or replace function public.mis_categorias()
returns text[] language sql stable security definer set search_path = public as $$
  select coalesce(categorias, '{}') from public.perfiles
  where id = auth.uid() and activo = true and rol = 'entrenador';
$$;

grant execute on function public.es_admin() to authenticated, anon;
grant execute on function public.esta_activo() to authenticated, anon;
grant execute on function public.mis_categorias() to authenticated, anon;

-- Activar RLS en todas las tablas
alter table public.perfiles enable row level security;
alter table public.academia enable row level security;
alter table public.configuracion enable row level security;
alter table public.categorias enable row level security;
alter table public.metodos_pago enable row level security;
alter table public.conceptos_pago enable row level security;
alter table public.temas enable row level security;
alter table public.atletas enable row level security;
alter table public.atletas_salud enable row level security;
alter table public.atletas_pausas enable row level security;
alter table public.atletas_duplicados enable row level security;
alter table public.auditoria enable row level security;
alter table public.copias enable row level security;
alter table public.contadores enable row level security;

-- Permisos de tabla (RLS decide las filas)
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on public.academia to anon;

-- perfiles
drop policy if exists "perfil_ver" on public.perfiles;
create policy "perfil_ver" on public.perfiles for select to authenticated
  using (id = auth.uid() or public.es_admin());

drop policy if exists "perfil_editar" on public.perfiles;
create policy "perfil_editar" on public.perfiles for update to authenticated
  using (id = auth.uid() or public.es_admin())
  with check (id = auth.uid() or public.es_admin());

-- academia
drop policy if exists "academia_ver" on public.academia;
create policy "academia_ver" on public.academia for select to anon, authenticated using (true);
drop policy if exists "academia_admin" on public.academia;
create policy "academia_admin" on public.academia for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

-- configuracion
drop policy if exists "config_ver" on public.configuracion;
create policy "config_ver" on public.configuracion for select to authenticated using (public.esta_activo());
drop policy if exists "config_admin" on public.configuracion;
create policy "config_admin" on public.configuracion for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

-- categorias, metodos, conceptos, temas
do $$
declare t text;
begin
  foreach t in array array['categorias','metodos_pago','conceptos_pago','temas'] loop
    execute format('drop policy if exists "%s_ver" on public.%I', t, t);
    execute format('create policy "%s_ver" on public.%I for select to authenticated using (public.esta_activo())', t, t);
    execute format('drop policy if exists "%s_admin" on public.%I', t, t);
    execute format('create policy "%s_admin" on public.%I for all to authenticated using (public.es_admin()) with check (public.es_admin())', t, t);
  end loop;
end $$;

-- atletas: admin todo; entrenador solo lee atletas de sus categorías
drop policy if exists "atletas_ver" on public.atletas;
create policy "atletas_ver" on public.atletas for select to authenticated
  using (public.es_admin() or (public.esta_activo() and categoria_id::text = any(public.mis_categorias())));
drop policy if exists "atletas_admin" on public.atletas;
create policy "atletas_admin" on public.atletas for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

-- salud: solo admin
drop policy if exists "salud_admin" on public.atletas_salud;
create policy "salud_admin" on public.atletas_salud for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

-- pausas: admin todo; entrenador lee de sus categorías
drop policy if exists "pausas_ver" on public.atletas_pausas;
create policy "pausas_ver" on public.atletas_pausas for select to authenticated
  using (public.es_admin() or (public.esta_activo() and exists (
    select 1 from public.atletas a where a.id = atleta_id and a.categoria_id::text = any(public.mis_categorias())
  )));
drop policy if exists "pausas_admin" on public.atletas_pausas;
create policy "pausas_admin" on public.atletas_pausas for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

-- duplicados: solo admin
drop policy if exists "duplicados_admin" on public.atletas_duplicados;
create policy "duplicados_admin" on public.atletas_duplicados for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

-- auditoria: admin lee; cualquier usuario activo registra
drop policy if exists "auditoria_ver" on public.auditoria;
create policy "auditoria_ver" on public.auditoria for select to authenticated using (public.es_admin());
drop policy if exists "auditoria_insertar" on public.auditoria;
create policy "auditoria_insertar" on public.auditoria for insert to authenticated
  with check (public.esta_activo());

-- copias: solo admin
drop policy if exists "copias_admin" on public.copias;
create policy "copias_admin" on public.copias for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

-- contadores: sin acceso directo (solo funciones)
-- (RLS activo y sin políticas = nadie entra)

-- El perfil propio no puede cambiar su propio rol, estado ni categorías
create or replace function public.proteger_perfil()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.es_admin() then
    new.rol := old.rol;
    new.activo := old.activo;
    new.categorias := old.categorias;
    new.usuario := old.usuario;
    new.correo := old.correo;
    new.id := old.id;
  end if;
  new.actualizado_el := now();
  return new;
end;
$$;

drop trigger if exists trg_proteger_perfil on public.perfiles;
create trigger trg_proteger_perfil before update on public.perfiles
  for each row execute function public.proteger_perfil();
