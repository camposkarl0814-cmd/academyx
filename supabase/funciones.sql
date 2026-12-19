-- AcademyX · Etapa 1 · Funciones (cálculos y altas de usuarios)

-- ¿Ya existe un administrador? (para saber si es primer uso)
create or replace function public.hay_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfiles where rol = 'admin');
$$;
grant execute on function public.hay_admin() to anon, authenticated;

-- Buscar correo por nombre de usuario (para entrar con usuario o correo)
create or replace function public.correo_por_usuario(p_usuario text)
returns text language sql stable security definer set search_path = public as $$
  select correo from public.perfiles
  where lower(usuario) = lower(trim(p_usuario)) and activo = true
  limit 1;
$$;
grant execute on function public.correo_por_usuario(text) to anon, authenticated;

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

-- Crear usuario (solo administrador). Crea la cuenta de acceso y el perfil.
create or replace function public.crear_usuario(
  p_nombre text, p_correo text, p_usuario text, p_password text,
  p_rol text, p_categorias text[] default '{}', p_telefono text default ''
) returns uuid language plpgsql security definer set search_path = public, auth, extensions as $$
declare v_id uuid := gen_random_uuid(); v_correo text := lower(trim(p_correo)); v_usuario text := lower(trim(p_usuario));
begin
  if not public.es_admin() then
    raise exception 'Solo un administrador puede crear usuarios';
  end if;
  if p_rol not in ('admin','entrenador') then
    raise exception 'Rol no válido';
  end if;
  if length(coalesce(p_password,'')) < 6 then
    raise exception 'La contraseña debe tener al menos 6 caracteres';
  end if;
  if exists (select 1 from public.perfiles where lower(usuario) = v_usuario) then
    raise exception 'Ese nombre de usuario ya existe';
  end if;
  if exists (select 1 from auth.users where lower(email) = v_correo) then
    raise exception 'Ese correo ya tiene una cuenta';
  end if;

  insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token,
    email_change_token_new, email_change, is_sso_user, is_anonymous)
  values (v_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', v_correo,
    crypt(p_password, gen_salt('bf')), now(),
    jsonb_build_object('provider','email','providers',array['email']),
    jsonb_build_object('nombre', trim(p_nombre)), now(), now(), '', '', '', '', false, false);

  insert into auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id,
    jsonb_build_object('sub', v_id::text, 'email', v_correo, 'email_verified', true, 'phone_verified', false),
    'email', v_id::text, now(), now(), now());

  insert into public.perfiles (id, nombre, correo, usuario, rol, categorias, telefono, activo)
  values (v_id, trim(p_nombre), v_correo, v_usuario, p_rol, coalesce(p_categorias, '{}'), coalesce(p_telefono,''), true);

  insert into public.auditoria (usuario_id, usuario_nombre, modulo, registro_id, accion, detalle, valor_nuevo)
  select auth.uid(), coalesce((select nombre from public.perfiles where id = auth.uid()), 'Sistema'),
    'usuarios', v_id::text, 'crear', 'Se creó el usuario ' || v_usuario,
    jsonb_build_object('nombre', trim(p_nombre), 'usuario', v_usuario, 'correo', v_correo, 'rol', p_rol);
  return v_id;
end;
$$;
grant execute on function public.crear_usuario(text, text, text, text, text, text[], text) to authenticated;

-- Editar usuario (solo administrador)
create or replace function public.actualizar_usuario(
  p_id uuid, p_nombre text, p_correo text, p_usuario text, p_rol text,
  p_categorias text[], p_activo boolean, p_telefono text default ''
) returns void language plpgsql security definer set search_path = public, auth as $$
declare v_correo text := lower(trim(p_correo)); v_usuario text := lower(trim(p_usuario));
begin
  if not public.es_admin() then
    raise exception 'Solo un administrador puede editar usuarios';
  end if;
  if p_rol not in ('admin','entrenador','padre') then
    raise exception 'Rol no válido';
  end if;
  if exists (select 1 from public.perfiles where lower(usuario) = v_usuario and id <> p_id) then
    raise exception 'Ese nombre de usuario ya existe';
  end if;
  if exists (select 1 from public.perfiles where lower(correo) = v_correo and id <> p_id) then
    raise exception 'Ese correo ya está en uso';
  end if;
  if p_id = auth.uid() and (p_rol <> 'admin' or p_activo = false) then
    raise exception 'No puedes quitarte tu propio acceso de administrador';
  end if;
  update public.perfiles set nombre = trim(p_nombre), correo = v_correo, usuario = v_usuario,
    rol = p_rol, categorias = coalesce(p_categorias,'{}'), activo = p_activo,
    telefono = coalesce(p_telefono,''), actualizado_el = now()
  where id = p_id;
  update auth.users set email = v_correo, raw_user_meta_data = jsonb_build_object('nombre', trim(p_nombre))
  where id = p_id;
  insert into public.auditoria (usuario_id, usuario_nombre, modulo, registro_id, accion, detalle, valor_nuevo)
  select auth.uid(), coalesce((select nombre from public.perfiles where id = auth.uid()), 'Sistema'),
    'usuarios', p_id::text, 'modificar', 'Se editó el usuario ' || v_usuario,
    jsonb_build_object('nombre', trim(p_nombre), 'usuario', v_usuario, 'correo', v_correo, 'rol', p_rol, 'activo', p_activo);
end;
$$;
grant execute on function public.actualizar_usuario(uuid, text, text, text, text, text[], boolean, text) to authenticated;

-- Restablecer contraseña de un usuario (solo administrador)
create or replace function public.restablecer_password(p_id uuid, p_password text)
returns void language plpgsql security definer set search_path = public, auth, extensions as $$
begin
  if not public.es_admin() then
    raise exception 'Solo un administrador puede restablecer contraseñas';
  end if;
  if length(coalesce(p_password,'')) < 6 then
    raise exception 'La contraseña debe tener al menos 6 caracteres';
  end if;
  update auth.users set encrypted_password = crypt(p_password, gen_salt('bf')), updated_at = now()
  where id = p_id;
  if not found then
    raise exception 'Usuario no encontrado';
  end if;
  insert into public.auditoria (usuario_id, usuario_nombre, modulo, registro_id, accion, detalle)
  select auth.uid(), coalesce((select nombre from public.perfiles where id = auth.uid()), 'Sistema'),
    'usuarios', p_id::text, 'restablecer_password', 'Se restableció la contraseña de un usuario';
end;
$$;
grant execute on function public.restablecer_password(uuid, text) to authenticated;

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
