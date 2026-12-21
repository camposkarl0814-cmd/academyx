-- AcademyX · Funciones base (Etapa 1)
--
-- Seguridad de acceso y validación de categoría: ver supabase/etapa5.sql.
-- Allí están las versiones vigentes de:
--   login_usuario, revocar_otras_sesiones, revocar_mis_sesiones,
--   crear_usuario, actualizar_usuario, restablecer_password
--   y validar_categoria_atleta (con sus triggers).
-- correo_por_usuario fue eliminada en etapa5.sql.
--
-- Este archivo conserva solo las funciones base que etapa5.sql no reemplaza.

-- ¿Ya existe un administrador? (para saber si es primer uso)
create or replace function public.hay_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfiles where rol = 'admin');
$$;
grant execute on function public.hay_admin() to anon, authenticated;

-- Confirmar el correo del primer administrador recién creado (primer uso)
create or replace function public.confirmar_primer_admin(p_correo text)
returns boolean language plpgsql security definer set search_path = public, auth as $$
declare v_id uuid;
begin
  if exists (select 1 from public.perfiles where rol = 'admin') then
    return false;
  end if;
  update auth.users
     set email_confirmed_at = coalesce(email_confirmed_at, now())
   where lower(email) = lower(trim(p_correo))
     and email_confirmed_at is null
   returning id into v_id;
  return v_id is not null;
end;
$$;
grant execute on function public.confirmar_primer_admin(text) to anon, authenticated;

-- Crear el perfil del primer administrador (solo si no hay administradores)
create or replace function public.crear_primer_admin(p_nombre text, p_usuario text, p_correo text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión primero';
  end if;
  if exists (select 1 from public.perfiles where rol = 'admin') then
    raise exception 'Ya existe un administrador';
  end if;
  insert into public.perfiles (id, nombre, correo, usuario, rol, activo)
  values (auth.uid(), trim(p_nombre), lower(trim(p_correo)), lower(trim(p_usuario)), 'admin', true)
  on conflict (id) do update set nombre = excluded.nombre, correo = excluded.correo,
    usuario = excluded.usuario, rol = 'admin', activo = true;
  insert into public.auditoria (usuario_id, usuario_nombre, modulo, accion, detalle)
  values (auth.uid(), trim(p_nombre), 'acceso', 'primer_administrador', 'Se creó la cuenta del primer administrador');
end;
$$;
grant execute on function public.crear_primer_admin(text, text, text) to authenticated;

-- Registrar auditoría (cualquier usuario activo)
create or replace function public.registrar_auditoria(
  p_modulo text, p_registro_id text, p_accion text, p_detalle text,
  p_anterior jsonb default null, p_nuevo jsonb default null,
  p_motivo text default null, p_autorizo text default null, p_sensible boolean default false
) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.esta_activo() then
    raise exception 'Acceso no autorizado';
  end if;
  insert into public.auditoria (usuario_id, usuario_nombre, modulo, registro_id, accion, detalle,
    valor_anterior, valor_nuevo, motivo, autorizo, sensible)
  values (auth.uid(), (select nombre from public.perfiles where id = auth.uid()),
    p_modulo, p_registro_id, p_accion, p_detalle, p_anterior, p_nuevo, p_motivo, p_autorizo, coalesce(p_sensible, false));
end;
$$;
grant execute on function public.registrar_auditoria(text, text, text, text, jsonb, jsonb, text, text, boolean) to authenticated;
