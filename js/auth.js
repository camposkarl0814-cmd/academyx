// AcademyX · Inicio de sesión, registro, sesión y recuperación de contraseña
(function (ACX) {
  'use strict';
  const CFG = window.ACX_CONFIG;
  const U = ACX.ui;
  const CLAVE_SESION = 'acx_sesion';

  function sesion() {
    try { const r = localStorage.getItem(CLAVE_SESION); return r ? JSON.parse(r) : null; } catch (e) { return null; }
  }
  function guardarSesion(s) {
    if (!s) { localStorage.removeItem(CLAVE_SESION); return; }
    localStorage.setItem(CLAVE_SESION, JSON.stringify(s));
  }

  function errorDe(json, resp, fallback) {
    let m = (json && (json.error_description || json.msg || json.message || json.error || json.hint)) || fallback || ('Error ' + (resp ? resp.status : ''));
    const t = {
      'Invalid login credentials': 'Correo o contraseña incorrectos.',
      'Email not confirmed': 'El correo aún no está confirmado.',
      'User already registered': 'Ese correo ya tiene una cuenta.',
      'Email rate limit exceeded': 'Demasiados intentos. Espera unos minutos.'
    };
    return t[m] || m;
  }

  async function authFetch(path, opts) {
    opts = opts || {};
    const headers = Object.assign({ apikey: CFG.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' }, opts.headers || {});
    if (opts.token) headers.Authorization = 'Bearer ' + opts.token;
    let resp;
    try {
      resp = await fetch(CFG.SUPABASE_URL + path, { method: opts.method || 'POST', headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
    } catch (e) {
      const err = new Error('Sin conexión con la nube. Revisa tu internet e inténtalo otra vez.');
      err.sinRed = true; throw err;
    }
    const texto = await resp.text();
    let json = null; try { json = texto ? JSON.parse(texto) : null; } catch (e) { json = null; }
    if (!resp.ok) { const err = new Error(errorDe(json, resp, opts.fallback)); err.status = resp.status; err.code = json && (json.error_code || json.code); throw err; }
    return json;
  }

  function crearSesion(data) {
    const s = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Date.now() + (data.expires_in || 3600) * 1000,
      user: data.user || (data.session && data.session.user) || null
    };
    guardarSesion(s); return s;
  }

  let refrescando = null;
  async function ensureFresh(forzar) {
    const s = sesion();
    if (!s) return null;
    if (!forzar && s.expires_at && s.expires_at - Date.now() > 90000) return s;
    if (navigator.onLine === false) {
      if (!forzar) return s;
      throw new Error('Sin conexión');
    }
    if (refrescando) return refrescando;
    refrescando = (async () => {
      try {
        if (!s.refresh_token) throw new Error('Sesión vencida');
        const d = await authFetch('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: s.refresh_token } });
        return crearSesion(d);
      } catch (e) {
        if (e.status === 400 || e.status === 401 || !navigator.onLine) { if (e.status === 400 || e.status === 401) { guardarSesion(null); } }
        throw e;
      } finally { refrescando = null; }
    })();
    return refrescando;
  }

  function perfil() {
    const s = sesion();
    if (!s || !s.user) return null;
    const local = ACX.store.get('perfiles', s.user.id);
    return local || {
      id: s.user.id,
      nombre: (s.user.user_metadata && s.user.user_metadata.nombre) || (s.user.email || '').split('@')[0],
      correo: s.user.email, rol: null, activo: true, categorias: []
    };
  }
  function refrescarPerfilLocal() { /* el perfil se lee directo del almacén local */ }

  async function traerPerfil() {
    const s = sesion(); if (!s) return null;
    try {
      const p = await ACX.rest('/rest/v1/perfiles?id=eq.' + encodeURIComponent(s.user.id) + '&select=*');
      if (p && p[0]) { ACX.store.putLocal('perfiles', p[0]); return p[0]; }
    } catch (e) { /* sin red: usamos el perfil local */ }
    return perfil();
  }

  async function login(identificador, password) {
    let correo = String(identificador || '').trim();
    if (!correo.includes('@')) {
      const res = await ACX.rpc('correo_por_usuario', { p_usuario: correo });
      if (!res) throw new Error('No existe un usuario con ese nombre.');
      correo = res;
    }
    const d = await authFetch('/auth/v1/token?grant_type=password', { body: { email: correo, password } });
    const s = crearSesion(d);
    // Empezar con datos limpios y traer de la nube
    ACX.store.limpiarDatos();
    let p = null;
    try { p = await traerPerfil(); } catch (e) { p = null; }
    if (p && p.activo === false) {
      guardarSesion(null); ACX.store.limpiarDatos();
      throw new Error('Tu cuenta está desactivada. Habla con un administrador.');
    }
    // Registrar último acceso (se envía al sincronizar)
    if (p) {
      try { ACX.store.put('perfiles', { id: p.id, ultimo_acceso: new Date().toISOString() }, 'patch'); } catch (e) { /* no crítico */ }
    }
    try { await ACX.sync.ahora(true); } catch (e) { /* continuar aunque falle */ }
    return p || perfil();
  }

  async function hayAdmin() {
    if (navigator.onLine === false) { try { return ACX.store.tabla('perfiles').some((p) => p.rol === 'admin'); } catch (e) { return true; } }
    try { return await ACX.rpc('hay_admin', {}); } catch (e) { return true; }
  }

  async function registrarPrimerAdmin(datos) {
    // 1) Crear la cuenta de acceso
    let d = null;
    try {
      d = await authFetch('/auth/v1/signup', { body: { email: datos.correo, password: datos.password, data: { nombre: datos.nombre } } });
    } catch (err) {
      if (err.code === 'user_already_exists' || /already/i.test(err.message)) {
        // La cuenta de acceso ya existía (por ejemplo, se creó pero faltó el perfil): intentar entrar
        d = await authFetch('/auth/v1/token?grant_type=password', { body: { email: datos.correo, password: datos.password } });
      } else throw err;
    }
    // 2) Si Supabase pide confirmar el correo, lo confirmamos (solo primer uso)
    if (!d.access_token) {
      try { await ACX.rpc('confirmar_primer_admin', { p_correo: datos.correo }); } catch (e) { /* se intenta igual */ }
      d = await authFetch('/auth/v1/token?grant_type=password', { body: { email: datos.correo, password: datos.password } });
    }
    crearSesion(d);
    // 3) Crear el perfil de administrador
    await ACX.rpc('crear_primer_admin', { p_nombre: datos.nombre, p_usuario: datos.usuario, p_correo: datos.correo });
    ACX.store.limpiarDatos();
    await traerPerfil();
    try { await ACX.sync.ahora(true); } catch (e) { /* continuar */ }
    return perfil();
  }

  async function logout() {
    try { await ACX.sync.ahora(true); } catch (e) { /* no crítico */ }
    guardarSesion(null);
    ACX.store.limpiarDatos();
    location.href = 'index.html';
  }

  async function recuperar(correo) {
    const redir = location.origin + '/recuperar.html';
    await authFetch('/auth/v1/recover?redirect_to=' + encodeURIComponent(redir), { body: { email: correo } });
    return true;
  }

  async function cambiarPasswordConActual(correo, actual, nueva) {
    // Verificar la contraseña actual iniciando sesión de nuevo
    const d = await authFetch('/auth/v1/token?grant_type=password', { body: { email: correo, password: actual } });
    const tok = d.access_token;
    await authFetch('/auth/v1/user', { method: 'PUT', token: tok, body: { password: nueva } });
    crearSesion(d);
    return true;
  }

  async function ponerNuevaPassword(token, nueva) {
    await authFetch('/auth/v1/user', { method: 'PUT', token, body: { password: nueva } });
  }

  async function cambiarMiPerfil(cambios) {
    const p = perfil(); if (!p) throw new Error('Sin sesión');
    const fila = Object.assign({ id: p.id }, cambios);
    ACX.store.put('perfiles', fila, 'patch');
    return true;
  }

  // Atajos de administración de usuarios (por RPC)
  async function crearUsuario(u) {
    try { await ensureFresh(); } catch (e) { /* intentar igual */ }
    return ACX.rpc('crear_usuario', {
      p_nombre: u.nombre, p_correo: u.correo, p_usuario: u.usuario, p_password: u.password,
      p_rol: u.rol, p_categorias: u.categorias || [], p_telefono: u.telefono || ''
    });
  }
  async function actualizarUsuario(u) {
    await ACX.rpc('actualizar_usuario', {
      p_id: u.id, p_nombre: u.nombre, p_correo: u.correo, p_usuario: u.usuario, p_rol: u.rol,
      p_categorias: u.categorias || [], p_activo: !!u.activo, p_telefono: u.telefono || ''
    });
  }
  async function restablecerPassword(id, password) {
    await ACX.rpc('restablecer_password', { p_id: id, p_password: password });
  }

  ACX.auth = {
    sesion, guardarSesion, ensureFresh, perfil, traerPerfil, refrescarPerfilLocal, login, logout,
    hayAdmin, registrarPrimerAdmin, recuperar, cambiarPasswordConActual, ponerNuevaPassword,
    cambiarMiPerfil, crearUsuario, actualizarUsuario, restablecerPassword, authFetch
  };
})(window.ACX);
