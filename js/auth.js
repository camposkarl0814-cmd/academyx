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
      'Email rate limit exceeded': 'Demasiados intentos. Espera unos minutos.',
      'Password should be at least 8 characters.': 'La contraseña debe tener al menos 8 caracteres.',
      'Password should be at least 6 characters.': 'La contraseña debe tener al menos 8 caracteres.',
      'New password should be different from the old password.': 'La contraseña nueva debe ser diferente a la actual.',
      'Weak password': 'La contraseña es demasiado débil. Usa al menos 8 caracteres.'
    };
    if (json && json.error_code === 'insufficient_aal') return 'Por seguridad, vuelve a iniciar sesión e inténtalo otra vez.';
    if (json && json.error_code === 'captcha_failed') return 'No se pudo verificar que no eres un robot. Completa la verificación e inténtalo otra vez.';
    return t[m] || fallback || 'No se pudo completar la solicitud. Inténtalo otra vez.';
  }

  // Límite de intentos fallidos en este dispositivo: 8 fallos bloquean 15 minutos
  const CLAVE_INTENTOS = 'acx_login_intentos';
  const MAX_INTENTOS = 8, BLOQUEO_MS = 15 * 60 * 1000;
  function intentosRecientes() {
    try {
      const lista = JSON.parse(localStorage.getItem(CLAVE_INTENTOS) || '[]');
      const ahora = Date.now();
      return (Array.isArray(lista) ? lista : []).filter((t) => typeof t === 'number' && ahora - t < BLOQUEO_MS);
    } catch (e) { return []; }
  }
  function bloqueoRestante() {
    const l = intentosRecientes();
    return l.length >= MAX_INTENTOS ? Math.max(0, l[0] + BLOQUEO_MS - Date.now()) : 0;
  }
  function registrarIntentoFallido() {
    const l = intentosRecientes(); l.push(Date.now());
    try { localStorage.setItem(CLAVE_INTENTOS, JSON.stringify(l.slice(-MAX_INTENTOS))); } catch (e) { /* sin espacio */ }
  }
  function limpiarIntentos() { try { localStorage.removeItem(CLAVE_INTENTOS); } catch (e) { /* nada */ } }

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

  let mfaPendiente = null;

  function factorVerificado(factores) {
    return (Array.isArray(factores) ? factores : []).find((f) => f && f.factor_type === 'totp' && f.status === 'verified') || null;
  }

  async function listarFactores(token) {
    // El usuario autenticado incluye sus factores MFA en la propiedad factors
    const u = await authFetch('/auth/v1/user', { method: 'GET', token });
    return (u && Array.isArray(u.factors)) ? u.factors : [];
  }

  async function finalizarSesion(d) {
    crearSesion(d);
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

  // ---- Verificación anti-robots (Cloudflare Turnstile) ----
  let tsCargando = null;
  const tsWidgets = {};
  function errorCaptcha(texto) { const e = new Error(texto); e.captcha = true; return e; }
  function tsOpciones() { return { sitekey: CFG.TURNSTILE_SITE_KEY, language: 'es', theme: 'dark' }; }
  function cargarTurnstile() {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (tsCargando) return tsCargando;
    tsCargando = new Promise((ok, falla) => {
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true; s.defer = true;
      s.onload = () => (window.turnstile ? ok(window.turnstile) : falla(errorCaptcha('No se pudo cargar la verificación anti-robots. Inténtalo otra vez.')));
      s.onerror = () => { tsCargando = null; falla(errorCaptcha('No se pudo cargar la verificación anti-robots. Revisa tu conexión e inténtalo otra vez.')); };
      document.head.appendChild(s);
    });
    return tsCargando;
  }
  function tsElemento(contenedor) {
    if (!contenedor) return null;
    if (typeof contenedor === 'string') return document.getElementById(contenedor);
    return contenedor;
  }
  async function captchaPreparar(contenedor) {
    if (!CFG.TURNSTILE_SITE_KEY) return;
    const el = tsElemento(contenedor);
    if (!el) return;
    if (tsWidgets[el.id] && tsWidgets[el.id].el === el) return;
    try {
      const t = await cargarTurnstile();
      tsWidgets[el.id] = { widget: t.render(el, tsOpciones()), el: el };
    } catch (e) { /* el error se muestra al enviar el formulario */ }
  }
  function captchaReset(contenedor) {
    const el = tsElemento(contenedor);
    if (!el || !tsWidgets[el.id] || !window.turnstile) return;
    try { window.turnstile.reset(tsWidgets[el.id].widget); } catch (e) { /* nada */ }
  }
  async function captchaToken(contenedor) {
    if (!CFG.TURNSTILE_SITE_KEY) return null;
    const el = tsElemento(contenedor);
    if (!el) return null;
    const t = await cargarTurnstile();
    if (!tsWidgets[el.id] || tsWidgets[el.id].el !== el) {
      tsWidgets[el.id] = { widget: t.render(el, tsOpciones()), el: el };
    }
    // Espera a que el visitante complete la verificación (máximo 30 segundos)
    const limite = Date.now() + 30000;
    while (Date.now() < limite) {
      const tok = t.getResponse(tsWidgets[el.id].widget);
      if (tok) return tok;
      await new Promise((r) => setTimeout(r, 250));
    }
    throw errorCaptcha('Completa la verificación "No soy un robot" e inténtalo otra vez.');
  }
  function metaCaptcha(token) {
    return token ? { gotrue_meta_security: { captcha_token: token } } : {};
  }

  // Devuelve el perfil, o lanza un error con mfaRequerido = true cuando la cuenta pide código 2FA
  async function login(identificador, password, captchaId) {
    mfaPendiente = null;
    const espera = bloqueoRestante();
    if (espera > 0) throw new Error('Demasiados intentos fallidos. Espera ' + Math.max(1, Math.ceil(espera / 60000)) + ' minutos antes de intentar otra vez.');
    let correo = String(identificador || '').trim();
    if (!correo.includes('@')) {
      let res;
      try {
        // La base solo devuelve el correo si el usuario y la contraseña son correctos
        res = await ACX.rpc('login_usuario', { p_usuario: correo, p_password: password });
      } catch (e) {
        if (navigator.onLine === false) throw new Error('Sin conexión con la nube. Revisa tu internet e inténtalo otra vez.');
        throw e;
      }
      if (!res) {
        registrarIntentoFallido();
        captchaReset(captchaId);
        throw new Error('Correo o contraseña incorrectos.');
      }
      correo = res;
    }
    let d = null;
    let tokenCaptcha = null;
    try {
      tokenCaptcha = await captchaToken(captchaId);
      d = await authFetch('/auth/v1/token?grant_type=password', { body: Object.assign({ email: correo, password }, metaCaptcha(tokenCaptcha)) });
    } catch (e) {
      if (e && e.sinRed) throw e;
      if (e && e.captcha) throw e;
      if (e && /Demasiados intentos/.test(e.message || '')) throw e;
      if (e && e.status && e.status !== 400 && e.status !== 401 && e.status !== 422) throw e;
      registrarIntentoFallido();
      throw new Error('Correo o contraseña incorrectos.');
    } finally { captchaReset(captchaId); }
    limpiarIntentos();
    // ¿La cuenta tiene verificación en dos pasos (TOTP) activa?
    let factor = null;
    try { factor = factorVerificado(await listarFactores(d.access_token)); } catch (e) { factor = null; }
    if (factor) {
      mfaPendiente = { token: d.access_token, factorId: factor.id };
      const err = new Error('Escribe el código de 6 dígitos de tu aplicación de autenticación.');
      err.mfaRequerido = true;
      throw err;
    }
    return finalizarSesion(d);
  }

  async function completarMFA(codigo) {
    if (!mfaPendiente) throw new Error('La verificación ya no está activa. Inicia sesión otra vez.');
    const code = String(codigo || '').replace(/\s+/g, '');
    if (!/^\d{6}$/.test(code)) throw new Error('El código debe tener 6 dígitos.');
    let d;
    try {
      const ch = await authFetch('/auth/v1/factors/' + encodeURIComponent(mfaPendiente.factorId) + '/challenge', { token: mfaPendiente.token, body: {} });
      d = await authFetch('/auth/v1/factors/' + encodeURIComponent(mfaPendiente.factorId) + '/verify', { token: mfaPendiente.token, body: { challenge_id: ch.id, code } });
    } catch (e) {
      if (e && e.sinRed) throw e;
      throw new Error('Código incorrecto o vencido. Revisa tu aplicación de autenticación e inténtalo otra vez.');
    }
    if (!d || !d.access_token) throw new Error('No se pudo completar la verificación. Inicia sesión otra vez.');
    mfaPendiente = null;
    return finalizarSesion(d);
  }

  function cancelarMFA() { mfaPendiente = null; }

  async function tokenActual() {
    try { await ensureFresh(); } catch (e) { /* usar la sesión que haya */ }
    const s = sesion();
    if (!s || !s.access_token) throw new Error('Sin sesión');
    return s.access_token;
  }

  async function mfaEstado() {
    const token = await tokenActual();
    const factores = await listarFactores(token);
    return factores.filter((f) => f && f.factor_type === 'totp');
  }

  async function mfaInscribir(nombre) {
    const token = await tokenActual();
    // Limpiar intentos de inscripción anteriores que no se verificaron
    try {
      const factores = await listarFactores(token);
      for (const f of factores) {
        if (f && f.factor_type === 'totp' && f.status !== 'verified') {
          try { await authFetch('/auth/v1/factors/' + encodeURIComponent(f.id), { method: 'DELETE', token }); } catch (e) { /* seguir */ }
        }
      }
    } catch (e) { /* seguir */ }
    return authFetch('/auth/v1/factors', { token, body: { factor_type: 'totp', friendly_name: String(nombre || 'AcademyX').slice(0, 40) } });
  }

  async function elevarConCodigo(token, factorId, codigo) {
    const code = String(codigo || '').replace(/\s+/g, '');
    if (!/^\d{6}$/.test(code)) throw new Error('El código debe tener 6 dígitos.');
    const ch = await authFetch('/auth/v1/factors/' + encodeURIComponent(factorId) + '/challenge', { token, body: {} });
    return authFetch('/auth/v1/factors/' + encodeURIComponent(factorId) + '/verify', { token, body: { challenge_id: ch.id, code } });
  }

  async function mfaActivar(factorId, codigo) {
    const token = await tokenActual();
    let d;
    try { d = await elevarConCodigo(token, factorId, codigo); }
    catch (e) {
      if (e && e.sinRed) throw e;
      throw new Error('Código incorrecto o vencido. Revisa tu aplicación de autenticación e inténtalo otra vez.');
    }
    if (d && d.access_token) crearSesion(d);
    return true;
  }

  async function mfaDesactivar(factorId, codigo) {
    const token = await tokenActual();
    let d;
    try { d = await elevarConCodigo(token, factorId, codigo); }
    catch (e) {
      if (e && e.sinRed) throw e;
      throw new Error('Código incorrecto o vencido. Revisa tu aplicación de autenticación e inténtalo otra vez.');
    }
    if (d && d.access_token) crearSesion(d);
    await authFetch('/auth/v1/factors/' + encodeURIComponent(factorId), { method: 'DELETE', token: (d && d.access_token) || token });
    return true;
  }

  async function hayAdmin() {
    if (navigator.onLine === false) { try { return ACX.store.tabla('perfiles').some((p) => p.rol === 'admin'); } catch (e) { return true; } }
    try { return await ACX.rpc('hay_admin', {}); } catch (e) { return true; }
  }

  async function registrarPrimerAdmin(datos, captchaId) {
    // 1) Crear la cuenta de acceso
    let d = null;
    let tokenCaptcha = await captchaToken(captchaId);
    try {
      d = await authFetch('/auth/v1/signup', { body: Object.assign({ email: datos.correo, password: datos.password, data: { nombre: datos.nombre } }, metaCaptcha(tokenCaptcha)) });
    } catch (err) {
      if (err.code === 'user_already_exists' || /already/i.test(err.message)) {
        // La cuenta de acceso ya existía (por ejemplo, se creó pero faltó el perfil): intentar entrar
        captchaReset(captchaId);
        tokenCaptcha = await captchaToken(captchaId);
        d = await authFetch('/auth/v1/token?grant_type=password', { body: Object.assign({ email: datos.correo, password: datos.password }, metaCaptcha(tokenCaptcha)) });
      } else { captchaReset(captchaId); throw err; }
    }
    captchaReset(captchaId);
    // 2) Si Supabase pide confirmar el correo, lo confirmamos (solo primer uso)
    if (!d.access_token) {
      try { await ACX.rpc('confirmar_primer_admin', { p_correo: datos.correo }); } catch (e) { /* se intenta igual */ }
      tokenCaptcha = await captchaToken(captchaId);
      try {
        d = await authFetch('/auth/v1/token?grant_type=password', { body: Object.assign({ email: datos.correo, password: datos.password }, metaCaptcha(tokenCaptcha)) });
      } finally { captchaReset(captchaId); }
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

  async function recuperar(correo, captchaId) {
    const redir = location.origin + '/recuperar.html';
    const tokenCaptcha = await captchaToken(captchaId);
    try {
      await authFetch('/auth/v1/recover?redirect_to=' + encodeURIComponent(redir), { body: Object.assign({ email: correo }, metaCaptcha(tokenCaptcha)) });
    } finally { captchaReset(captchaId); }
    return true;
  }

  async function cambiarPasswordConActual(correo, actual, nueva, captchaId) {
    // Verificar la contraseña actual iniciando sesión de nuevo
    let d;
    let tokenCaptcha = null;
    try {
      tokenCaptcha = await captchaToken(captchaId);
      d = await authFetch('/auth/v1/token?grant_type=password', { body: Object.assign({ email: correo, password: actual }, metaCaptcha(tokenCaptcha)) });
    } catch (e) {
      if (e && e.captcha) throw e;
      if (e && (e.status === 400 || e.status === 401)) throw new Error('La contraseña actual no es correcta.');
      throw e;
    } finally { captchaReset(captchaId); }
    // Con 2FA activo, cambiar la contraseña exige una sesión verificada (aal2):
    // se usa la sesión actual del dispositivo si pertenece al mismo usuario.
    let tokenCambio = d.access_token;
    try {
      await ensureFresh();
      const s = sesion();
      if (s && s.access_token && s.user && d.user && s.user.id === d.user.id) tokenCambio = s.access_token;
    } catch (e) { /* usar la sesión del re-login */ }
    await authFetch('/auth/v1/user', { method: 'PUT', token: tokenCambio, body: { password: nueva } });
    // Cerrar las sesiones abiertas en otros dispositivos; esta sigue activa
    try { await authFetch('/rest/v1/rpc/revocar_otras_sesiones', { token: tokenCambio, body: {} }); } catch (e) { /* no bloquear el cambio */ }
    if (tokenCambio === d.access_token) crearSesion(d);
    return true;
  }

  // Devuelve el factor TOTP verificado del usuario dueño del token de recuperación (o null)
  async function factorRecuperacion(token) {
    return factorVerificado(await listarFactores(token));
  }

  async function ponerNuevaPassword(token, nueva, verificacion) {
    let t = token;
    const factorId = verificacion && verificacion.factorId;
    const codigo = String((verificacion && verificacion.codigo) || '').replace(/\s+/g, '');
    if (factorId) {
      // Con 2FA activo, Supabase exige una sesión verificada (aal2) para cambiar la contraseña
      if (!/^\d{6}$/.test(codigo)) throw new Error('El código debe tener 6 dígitos.');
      let d;
      try { d = await elevarConCodigo(token, factorId, codigo); }
      catch (e) {
        if (e && e.sinRed) throw e;
        throw new Error('Código incorrecto o vencido. Revisa tu aplicación de autenticación e inténtalo otra vez.');
      }
      if (!d || !d.access_token) throw new Error('No se pudo verificar el código. Pide un enlace nuevo.');
      t = d.access_token;
    }
    await authFetch('/auth/v1/user', { method: 'PUT', token: t, body: { password: nueva } });
    // Cerrar todas las sesiones abiertas (incluida la de recuperación)
    try { await authFetch('/rest/v1/rpc/revocar_mis_sesiones', { token: t, body: {} }); } catch (e) { /* la contraseña ya cambió */ }
    guardarSesion(null);
  }

  async function cambiarMiPerfil(cambios) {
    const p = perfil(); if (!p) throw new Error('Sin sesión');
    // Solo se aceptan campos personales; el rol, estado y categorías los protege la base de datos
    const permitidos = ['nombre', 'telefono', 'foto', 'tema_personal'];
    const fila = { id: p.id };
    permitidos.forEach((k) => {
      if (cambios && Object.prototype.hasOwnProperty.call(cambios, k)) fila[k] = cambios[k];
    });
    if (Object.prototype.hasOwnProperty.call(fila, 'foto')) fila.foto = ACX.ui.fotoSegura(fila.foto) || null;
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
    hayAdmin, registrarPrimerAdmin, recuperar, cambiarPasswordConActual, ponerNuevaPassword, factorRecuperacion,
    completarMFA, cancelarMFA, mfaEstado, mfaInscribir, mfaActivar, mfaDesactivar, listarFactores,
    captchaPreparar, captchaReset,
    cambiarMiPerfil, crearUsuario, actualizarUsuario, restablecerPassword, authFetch
  };
})(window.ACX);
