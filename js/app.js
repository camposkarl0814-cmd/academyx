// AcademyX · Arranque general: tema, menú, barra superior, atajos y servicio sin conexión
(function (ACX) {
  'use strict';
  const CFG = window.ACX_CONFIG;
  const U = ACX.ui;

  // ---------- Tema y colores ----------
  const TEMA_DEFECTO = { fondo: '#000000', principal: '#FFFFFF', secundario: '#8A8A8A', tarjeta: '#111111', texto: '#FFFFFF', exito: '#22C55E', aviso: '#FACC15', peligro: '#EF4444' };
  const CLAVE_TEMA = 'acx_tema';
  ACX.TEMA_DEFECTO = TEMA_DEFECTO;

  function temaActual() {
    let guardado = null;
    try { guardado = JSON.parse(localStorage.getItem(CLAVE_TEMA) || 'null'); } catch (e) { guardado = null; }
    return Object.assign({}, TEMA_DEFECTO, guardado || {});
  }
  function aplicarTema(colores) {
    const t = Object.assign({}, TEMA_DEFECTO, colores || {});
    const r = document.documentElement.style;
    r.setProperty('--fondo', t.fondo);
    r.setProperty('--principal', t.principal);
    r.setProperty('--secundario', t.secundario);
    r.setProperty('--tarjeta', t.tarjeta);
    r.setProperty('--texto', t.texto);
    r.setProperty('--exito', t.exito);
    r.setProperty('--aviso', t.aviso);
    r.setProperty('--peligro', t.peligro);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t.fondo);
  }
  function guardarTemaAplicado(colores) {
    const t = Object.assign({}, TEMA_DEFECTO, colores || {});
    try { localStorage.setItem(CLAVE_TEMA, JSON.stringify(t)); } catch (e) { /* sin espacio */ }
    aplicarTema(t);
  }
  ACX.temaActual = temaActual; ACX.aplicarTema = aplicarTema; ACX.guardarTemaAplicado = guardarTemaAplicado;

  // ---------- Menú ----------
  function menu() {
    const P = ACX.permisos;
    const grupos = [
      { titulo: 'Principal', items: [
        { id: 'panel', texto: 'Inicio', ico: '⌂', href: 'panel.html' },
        { id: 'atletas', texto: 'Atletas', ico: '◎', href: 'atletas.html' }
      ]},
      { titulo: 'Finanzas', admin: true, items: [
        { id: 'cobrar', texto: 'Cobrar', ico: '＄', href: 'cobrar.html' },
        { id: 'cuotas', texto: 'Cuotas', ico: '▤', href: 'cuotas.html' },
        { id: 'recibos', texto: 'Recibos', ico: '▧', href: 'recibos.html' },
        { id: 'becas', texto: 'Becas', ico: '✦', href: 'becas.html' },
        { id: 'recordatorios', texto: 'Recordatorios', ico: '✉', href: 'recordatorios.html' },
        { id: 'gastos', texto: 'Gastos', ico: '▽', href: 'gastos.html' },
        { id: 'otros-ingresos', texto: 'Otros ingresos', ico: '△', href: 'otros-ingresos.html' },
        { id: 'presupuesto', texto: 'Presupuesto', ico: '▦', href: 'presupuesto.html' },
        { id: 'fondo', texto: 'Fondo de emergencia', ico: '◈', href: 'fondo.html' },
        { id: 'cierre-mensual', texto: 'Cierre mensual', ico: '✓', href: 'cierre-mensual.html' }
      ]},
      { titulo: 'Programas', admin: true, items: [
        { id: 'eventos', texto: 'Eventos', ico: '✧', href: 'eventos.html' },
        { id: 'patrocinadores', texto: 'Patrocinadores', ico: '❖', href: 'patrocinadores.html' },
        { id: 'viajes', texto: 'Viajes', ico: '➤', href: 'viajes.html' },
        { id: 'summer-camp', texto: 'Summer Camp', ico: '☀', href: 'summer-camp.html' },
        { id: 'personal', texto: 'Personal', ico: '♟', href: 'personal.html' },
        { id: 'implementos', texto: 'Implementos', ico: '⬢', href: 'implementos.html' }
      ]},
      { titulo: 'Deportivo', items: [
        { id: 'temporada', texto: 'Temporada', ico: '◈', href: 'temporada.html' },
        { id: 'entrenamientos', texto: 'Entrenamientos', ico: '▦', href: 'entrenamientos.html' },
        { id: 'asistencia', texto: 'Asistencia', ico: '✓', href: 'asistencia.html' },
        { id: 'evaluaciones', texto: 'Evaluaciones', ico: '✎', href: 'evaluaciones.html' },
        { id: 'partidos', texto: 'Partidos', ico: '⚑', href: 'partidos.html' },
        { id: 'estadisticas', texto: 'Estadísticas', ico: '▥', href: 'estadisticas.html' },
        { id: 'revision', texto: 'Revisión', ico: '≡', href: 'revision.html' }
      ]},
      { titulo: 'Administración', admin: true, items: [
        { id: 'usuarios', texto: 'Usuarios', ico: '⚇', href: 'usuarios.html' },
        { id: 'configuracion', texto: 'Configuración', ico: '⚙', href: 'configuracion.html' },
        { id: 'apariencia', texto: 'Apariencia', ico: '◐', href: 'apariencia.html' },
        { id: 'auditoria', texto: 'Auditoría', ico: '≡', href: 'auditoria.html' },
        { id: 'copias', texto: 'Copias de seguridad', ico: '⎙', href: 'copias.html' }
      ]}
    ];
    return grupos.map((g) => Object.assign({}, g, {
      items: g.items.filter((it) => {
        if (g.admin && !P.esAdmin()) return false;
        return P.puede(it.id) || it.futuro || it.href;
      })
    })).filter((g) => g.items.length);
  }

  const BOTTOM = [
    { id: 'panel', texto: 'Inicio', ico: '⌂', href: 'panel.html' },
    { id: 'atletas', texto: 'Atletas', ico: '◎', href: 'atletas.html' },
    { id: 'cobrar', texto: 'Cobrar', ico: '＄', href: 'cobrar.html' },
    { id: 'deportivo', texto: 'Deportivo', ico: '◈', href: 'mas.html' },
    { id: 'mas', texto: 'Más', ico: '☰', href: 'mas.html' }
  ];

  function layout(opts) {
    const p = ACX.auth.perfil();
    if (!p || !ACX.permisos.activo()) { location.replace('entrar.html'); return false; }
    if (!ACX.permisos.exigir(opts.modulo)) return false;

    const layoutEl = U.qs('#layout');
    if (!layoutEl) return true;
    const contenido = U.qs('#contenido');

    // --- Barra lateral (PC/tablet) ---
    const side = document.createElement('aside');
    side.id = 'sidebar';
    const navHTML = menu().map((g) => '<div class="nav-grupo"><div class="nav-titulo">' + U.esc(g.titulo) + '</div>' +
      g.items.map((it) => {
        const activo = it.id === opts.modulo ? ' activo' : '';
        if (it.futuro || !it.href) {
          return '<span class="nav-enlace deshabilitado" title="Disponible en una etapa siguiente"><span class="ico">' + it.ico + '</span>' + U.esc(it.texto) + '<span class="num">pronto</span></span>';
        }
        return '<a class="nav-enlace' + activo + '" href="' + it.href + '"><span class="ico">' + it.ico + '</span>' + U.esc(it.texto) + '</a>';
      }).join('') + '</div>').join('');
    side.innerHTML = '<a href="panel.html"><img class="logo-h logo-blanco" src="img/logos/horizontal-blanco.svg" alt="AcademyX"></a>' + navHTML +
      '<div class="pie-usuario"><a class="nav-enlace" href="mi-cuenta.html"><span class="avatar pequeña">' + U.esc(U.iniciales(p.nombre)) + '</span><span class="crece recorte">' + U.esc(p.nombre || 'Mi cuenta') + '<br><small>' + (p.rol === 'admin' ? 'Administrador' : 'Entrenador') + '</small></span></a>' +
      '<a class="nav-enlace" href="#" id="btn-salir"><span class="ico">⏻</span>Cerrar sesión</a></div>';
    layoutEl.insertBefore(side, layoutEl.firstChild);

    // --- Barra superior ---
    const top = document.createElement('header');
    top.id = 'topbar';
    top.innerHTML =
      '<div class="marca"><img class="logo-s logo-blanco" src="img/logos/simbolo-blanco.svg" alt="AcademyX"><span class="campo-titulo">' + U.esc(opts.titulo || 'AcademyX') + '</span></div>' +
      '<div class="acciones">' +
      '<button class="btn-icono" id="btn-buscar" title="Buscar (Ctrl+K)" aria-label="Buscar">⌕</button>' +
      '<button class="estado-sync ok" id="btn-sync" aria-label="Sincronizar ahora"><span class="punto"></span><span class="txt">Sincronizado</span></button>' +
      '<a class="btn-icono" href="mi-cuenta.html" title="Mi cuenta" aria-label="Mi cuenta"><span class="avatar pequeña">' + U.esc(U.iniciales(p.nombre)) + '</span></a>' +
      '</div>';
    layoutEl.insertBefore(top, contenido);

    // --- Barra inferior (teléfono) ---
    const bottom = document.createElement('nav');
    bottom.id = 'bottomnav';
    bottom.innerHTML = BOTTOM.map((b) => {
      let activo = b.id === opts.modulo ? ' class="activo"' : '';
      if (opts.modulo === 'mas' && b.id === 'deportivo') activo = '';
      if (opts.modulo === 'mas') activo = b.id === 'mas' ? ' class="activo"' : (b.id === 'cobrar' ? '' : '');
      return '<a' + activo + ' href="' + b.href + '"><span class="ico">' + b.ico + '</span>' + U.esc(b.texto) + '</a>';
    }).join('');
    layoutEl.appendChild(bottom);

    // --- Eventos ---
    const btnSync = U.qs('#btn-sync', top);
    ACX.indSync.pintar(btnSync);
    btnSync.addEventListener('click', async () => { await ACX.sync.ahora(false); });
    window.addEventListener('acx:sync', () => ACX.indSync.pintar(btnSync));
    U.qs('#btn-buscar', top).addEventListener('click', () => ACX.busqueda.abrir());
    U.qs('#btn-salir', side).addEventListener('click', async (e) => { e.preventDefault(); if (await U.confirmar({ titulo: 'Cerrar sesión', mensaje: '¿Quieres cerrar sesión en este dispositivo?', textoSi: 'Cerrar sesión' })) ACX.auth.logout(); });

    // --- Atajos de teclado ---
    document.addEventListener('keydown', (e) => {
      const enCampo = /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '') || (e.target && e.target.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); ACX.busqueda.abrir(); return; }
      if (enCampo) return;
      if (e.key >= '1' && e.key <= '5' && !e.ctrlKey && !e.altKey && !e.metaKey) {
        const dest = BOTTOM[Number(e.key) - 1];
        if (dest && (dest.id !== 'cobrar' || ACX.permisos.esAdmin())) location.href = dest.href;
      }
    });

    document.title = (opts.titulo ? opts.titulo + ' · ' : '') + 'AcademyX';

    // --- Cierre por inactividad ---
    iniciarInactividad();
    return true;
  }

  let vigilanciaInactiva = null;
  function iniciarInactividad() {
    if (vigilanciaInactiva) return;
    const minutos = Number(ACX.store.config('seguridad.tiempo_sesion', 0)) || 0;
    if (minutos <= 0) return;
    let ultima = Date.now();
    const marcar = () => { ultima = Date.now(); };
    ['click', 'keydown', 'touchstart', 'mousemove', 'scroll'].forEach((ev) => document.addEventListener(ev, marcar, { passive: true }));
    vigilanciaInactiva = setInterval(() => {
      if (Date.now() - ultima > minutos * 60000 && ACX.auth.sesion()) {
        U.toast('Sesión cerrada por inactividad', 'aviso');
        ACX.auth.logout();
      }
    }, 30000);
  }

  // ---------- PWA: instalar y guardar sin conexión ----------
  let promptInstalar = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); promptInstalar = e; U.qsa('.btn-instalar').forEach((b) => b.classList.remove('oculto')); });
  ACX.instalarPWA = async function () {
    if (!promptInstalar) { U.toast('Para instalar: menú del navegador → "Instalar app" o "Añadir a pantalla de inicio"', 'aviso'); return; }
    promptInstalar.prompt(); await promptInstalar.userChoice; promptInstalar = null;
  };

  function registrarSW() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
    navigator.serviceWorker.register('service-worker.js').catch((e) => console.warn('SW no registrado', e));
  }
  ACX.registrarSW = registrarSW;

  // ---------- Arranque ----------
  document.addEventListener('DOMContentLoaded', async () => {
    aplicarTema(temaActual());
    // Tema guardado en la nube: personal primero, luego el de la academia
    try {
      if (ACX.auth.sesion && ACX.auth.sesion()) {
        const p = ACX.auth.perfil() || {};
        const t = p.tema_personal || ACX.store.config('tema_academia', null);
        if (t) guardarTemaAplicado(t);
      }
    } catch (e) { /* se queda el tema local */ }
    registrarSW();
    window.addEventListener('online', () => U.toast('Conexión recuperada'));
    window.addEventListener('offline', () => U.toast('Sin conexión · trabajando local', 'aviso'));
    const cfg = window.ACX_PAGINA;
    if (!cfg) return;
    if (cfg.protegida) {
      if (!ACX.auth.sesion()) { location.replace('entrar.html'); return; }
      if (!layout(cfg)) return;
    }
    if (cfg.iniciar) {
      try { await cfg.iniciar(); }
      catch (e) { console.error(e); U.toast(e.message || 'Ocurrió un error al cargar', 'error'); }
    }
  });
})(window.ACX);
