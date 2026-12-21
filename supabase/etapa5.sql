-- AcademyX · Etapa 5 · Seguridad de acceso y validación de categoría
-- 1) Entrar con usuario sin revelar el correo a anónimos (solo devuelve el correo si la contraseña es correcta)
-- 2) Contraseña mínima de 8 caracteres
-- 3) Revocar sesiones al restablecer/cambiar contraseña o desactivar un usuario
-- 4) Validar en la base que la atleta pertenece a la categoría del entrenador

-- 1) Login con usuario o correo: devuelve el correo solo si usuario + contraseña son correctos
create or replace function public.login_usuario(p_usuario text, p_password text)
returns text language sql stable security definer set search_path = public, auth, extensions as $$
  select u.email
  from public.perfiles p
  join auth.users u on u.id = p.id
  where lower(p.usuario) = lower(trim(p_usuario))
    and p.activo = true
    and u.encrypted_password is not null
    and length(coalesce(p_password, '')) > 0
    and u.encrypted_password = extensions.crypt(p_password, u.encrypted_password)
  limit 1;
$$;
grant execute on function public.login_usuario(text, text) to anon, authenticated;

-- Ya no se expone el correo por usuario a anónimos
drop function if exists public.correo_por_usuario(text);

-- Revocar las sesiones de otros dispositivos, conservando la sesión actual
create or replace function public.revocar_otras_sesiones()
returns void language plpgsql security definer set search_path = public, auth as $$
declare v_uid uuid := auth.uid(); v_sid uuid;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión';
  end if;
  begin
    v_sid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
  exception when others then
    v_sid := null;
  end;
  delete from auth.refresh_tokens
   where user_id = v_uid::text and (v_sid is null or session_id is distinct from v_sid);
  delete from auth.sessions
   where user_id = v_uid and (v_sid is null or id <> v_sid);
end;
$$;
grant execute on function public.revocar_otras_sesiones() to authenticated;

-- Revocar todas las sesiones del usuario actual (para recuperación de contraseña)
create or replace function public.revocar_mis_sesiones()
returns void language plpgsql security definer set search_path = public, auth as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión';
  end if;
  delete from auth.refresh_tokens where user_id = v_uid::text;
  delete from auth.sessions where user_id = v_uid;
end;
$$;
grant execute on function public.revocar_mis_sesiones() to authenticated;

-- 2) Crear usuario (solo administrador). Contraseña mínima de 8 caracteres.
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
  if length(coalesce(p_password,'')) < 8 then
    raise exception 'La contraseña debe tener al menos 8 caracteres';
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

-- Editar usuario (solo administrador). Si se desactiva, se cierran sus sesiones.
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
  if p_activo = false then
    delete from auth.refresh_tokens where user_id = p_id::text;
    delete from auth.sessions where user_id = p_id;
  end if;
  insert into public.auditoria (usuario_id, usuario_nombre, modulo, registro_id, accion, detalle, valor_nuevo)
  select auth.uid(), coalesce((select nombre from public.perfiles where id = auth.uid()), 'Sistema'),
    'usuarios', p_id::text, 'modificar', 'Se editó el usuario ' || v_usuario,
    jsonb_build_object('nombre', trim(p_nombre), 'usuario', v_usuario, 'correo', v_correo, 'rol', p_rol, 'activo', p_activo);
end;
$$;
grant execute on function public.actualizar_usuario(uuid, text, text, text, text, text[], boolean, text) to authenticated;

-- Restablecer contraseña de un usuario (solo administrador).
-- Mínimo 8 caracteres y se revocan todas sus sesiones abiertas.
create or replace function public.restablecer_password(p_id uuid, p_password text)
returns void language plpgsql security definer set search_path = public, auth, extensions as $$
begin
  if not public.es_admin() then
    raise exception 'Solo un administrador puede restablecer contraseñas';
  end if;
  if length(coalesce(p_password,'')) < 8 then
    raise exception 'La contraseña debe tener al menos 8 caracteres';
  end if;
  update auth.users set encrypted_password = crypt(p_password, gen_salt('bf')), updated_at = now()
  where id = p_id;
  if not found then
    raise exception 'Usuario no encontrado';
  end if;
  delete from auth.refresh_tokens where user_id = p_id::text;
  delete from auth.sessions where user_id = p_id;
  insert into public.auditoria (usuario_id, usuario_nombre, modulo, registro_id, accion, detalle)
  select auth.uid(), coalesce((select nombre from public.perfiles where id = auth.uid()), 'Sistema'),
    'usuarios', p_id::text, 'restablecer_password', 'Se restableció la contraseña de un usuario';
end;
$$;
grant execute on function public.restablecer_password(uuid, text) to authenticated;

-- 4) Validar que la atleta sea de la categoría del entrenador en asistencia, evaluación y convocatoria
create or replace function public.validar_categoria_atleta()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_cat text; v_padre text; v_padre_id uuid;
begin
  if new.atleta_id is null then
    return new;
  end if;
  select a.categoria_id::text into v_cat from public.atletas a where a.id = new.atleta_id;
  if not public.es_admin() then
    if v_cat is null or not public.esta_activo() or not (v_cat = any(public.mis_categorias())) then
      raise exception 'La atleta no pertenece a tus categorías';
    end if;
    if coalesce(new.categoria_id::text, '') <> v_cat then
      raise exception 'La atleta no pertenece a la categoría seleccionada';
    end if;
    if tg_table_name = 'asistencias' then
      v_padre_id := nullif(to_jsonb(new) ->> 'entrenamiento_id', '')::uuid;
      if v_padre_id is not null then
        select e.categoria_id::text into v_padre from public.entrenamientos e where e.id = v_padre_id;
        if coalesce(v_padre, '') <> v_cat then
          raise exception 'El entrenamiento no pertenece a la categoría de la atleta';
        end if;
      end if;
    elsif tg_table_name = 'partido_atletas' then
      v_padre_id := nullif(to_jsonb(new) ->> 'partido_id', '')::uuid;
      if v_padre_id is not null then
        select p.categoria_id::text into v_padre from public.partidos p where p.id = v_padre_id;
        if coalesce(v_padre, '') <> v_cat then
          raise exception 'El partido no pertenece a la categoría de la atleta';
        end if;
      end if;
    end if;
    new.categoria_id := v_cat;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_validar_categoria_asistencias on public.asistencias;
create trigger trg_validar_categoria_asistencias before insert or update on public.asistencias
  for each row execute function public.validar_categoria_atleta();

drop trigger if exists trg_validar_categoria_evaluaciones on public.evaluaciones;
create trigger trg_validar_categoria_evaluaciones before insert or update on public.evaluaciones
  for each row execute function public.validar_categoria_atleta();

drop trigger if exists trg_validar_categoria_partido_atletas on public.partido_atletas;
create trigger trg_validar_categoria_partido_atletas before insert or update on public.partido_atletas
  for each row execute function public.validar_categoria_atleta();
