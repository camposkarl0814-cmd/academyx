// AcademyX · Programas y administración: Fondo, Eventos, Patrocinadores, Viajes, Summer Camp, Personal, Implementos
(function (ACX) {
  'use strict';
  const U = ACX.ui;

  const ESTADOS = {
    evento: { planificado: ['Planificado', 'neutro'], en_curso: ['En curso', 'aviso'], realizado: ['Realizado', 'exito'], cancelado: ['Cancelado', 'peligro'] },
    patrocinador: { activo: ['Activo', 'exito'], vencido: ['Vencido', 'peligro'], pausado: ['Pausado', 'aviso'] },
    viaje: { planificado: ['Planificado', 'neutro'], confirmado: ['Confirmado', 'aviso'], realizado: ['Realizado', 'exito'], cancelado: ['Cancelado', 'peligro'] },
    camp: { inscrito: ['Inscrito', 'aviso'], pagado: ['Pagado', 'exito'], retirado: ['Retirado', 'peligro'] },
    personal: { activo: ['Activo', 'exito'], inactivo: ['Inactivo', 'peligro'] },
    implemento: { bueno: ['Bueno', 'exito'], regular: ['Regular', 'aviso'], malo: ['Malo', 'peligro'], baja: ['De baja', 'neutro'] }
  };
  const ops = (lista) => lista.map((x) => [x, x]);
  const badge = (grupo, r, k) => { const b = (ESTADOS[grupo] || {})[r[k]] || [r[k] || '—', 'neutro']; return U.badge(b[0], b[1]); };
  const catsOps = (vacio) => () => [['', vacio || 'Todas']].concat(
    ACX.store.tabla('categorias').slice().sort((a, b) => (a.orden || 0) - (b.orden || 0)).map((c) => [String(c.id), c.nombre])
  );
  const catNom = (id) => { if (!id) return 'Todas'; const c = ACX.store.tabla('categorias').find((x) => String(x.id) === String(id)); return c ? c.nombre : '—'; };
  const num = (v) => { if (v === '' || v === null || v === undefined) return 0; const n = Number(v); return isNaN(n) ? 0 : n; };
  const sum = (arr, f) => arr.reduce((s, r) => s + num(f ? f(r) : r), 0);
  const hoy = () => U.hoyISO();

  const MODULOS = {
    fondo: {
      tabla: 'fondo_movimientos', titulo: 'Fondo de emergencia', nombre: 'movimiento', plural: 'movimientos', icono: '◈',
      sub: 'Ahorro de la academia para imprevistos: aportes, retiros y saldo disponible.',
      campos: [
        { k: 'fecha', l: 'Fecha', t: 'date', req: true, def: hoy },
        { k: 'tipo', l: 'Tipo', t: 'select', req: true, def: 'ingreso', ops: [['ingreso', 'Aporte al fondo'], ['retiro', 'Retiro del fondo']] },
        { k: 'monto', l: 'Monto (USD)', t: 'number', req: true, positivo: true },
        { k: 'motivo', l: 'Motivo', t: 'text', req: true, ancho: true },
        { k: 'nota', l: 'Nota', t: 'text', ancho: true }
      ],
      filtro: { k: 'tipo', l: 'Tipo', ops: [['', 'Todos'], ['ingreso', 'Aportes'], ['retiro', 'Retiros']] },
      resumen(rows) {
        const aportes = sum(rows.filter((r) => r.tipo === 'ingreso'), (r) => r.monto);
        const retiros = sum(rows.filter((r) => r.tipo === 'retiro'), (r) => r.monto);
        return [
          { e: 'Aportes', v: U.dinero(aportes), n: 'Ingresos al fondo' },
          { e: 'Retiros', v: U.dinero(retiros), n: 'Salidas del fondo' },
          { e: 'Saldo disponible', v: U.dinero(aportes - retiros), n: 'Aportes menos retiros' },
          { e: 'Movimientos', v: String(rows.length), n: 'Registrados' }
        ];
      },
      columnas: [
        { t: 'Fecha', v: (r) => U.fecha(r.fecha) },
        { t: 'Tipo', badge: (r) => [r.tipo === 'ingreso' ? 'Aporte' : 'Retiro', r.tipo === 'ingreso' ? 'exito' : 'aviso'] },
        { t: 'Motivo', v: (r) => r.motivo || '—' },
        { t: 'Monto', der: true, v: (r) => U.dinero(r.monto) }
      ],
      buscar: (r) => [r.tipo, r.motivo, r.nota, r.monto].join(' ')
    },
    eventos: {
      tabla: 'eventos', titulo: 'Eventos', nombre: 'evento', plural: 'eventos', icono: '✧',
      sub: 'Torneos, clínicas, actividades y recaudaciones de la academia.',
      campos: [
        { k: 'nombre', l: 'Nombre del evento', t: 'text', req: true, ancho: true },
        { k: 'tipo', l: 'Tipo', t: 'select', def: 'Torneo', ops: ops(['Torneo', 'Clínica', 'Actividad', 'Recaudación', 'Otro']) },
        { k: 'fecha', l: 'Fecha', t: 'date', req: true, def: hoy },
        { k: 'fecha_fin', l: 'Fecha de fin', t: 'date' },
        { k: 'lugar', l: 'Lugar', t: 'text' },
        { k: 'categoria_id', l: 'Categoría', t: 'select', ops: catsOps('Todas'), def: '' },
        { k: 'presupuesto', l: 'Presupuesto (USD)', t: 'number' },
        { k: 'estado', l: 'Estado', t: 'select', def: 'planificado', ops: [['planificado', 'Planificado'], ['en_curso', 'En curso'], ['realizado', 'Realizado'], ['cancelado', 'Cancelado']] },
        { k: 'responsable', l: 'Responsable', t: 'text' },
        { k: 'descripcion', l: 'Descripción', t: 'textarea', ancho: true }
      ],
      filtro: { k: 'estado', l: 'Estado', ops: [['', 'Todos'], ['planificado', 'Planificados'], ['en_curso', 'En curso'], ['realizado', 'Realizados'], ['cancelado', 'Cancelados']] },
      resumen(rows) {
        const activos = rows.filter((r) => r.estado === 'planificado' || r.estado === 'en_curso').length;
        return [
          { e: 'Eventos', v: String(rows.length), n: 'Registrados' },
          { e: 'Planificados o en curso', v: String(activos), n: 'Por realizar' },
          { e: 'Realizados', v: String(rows.filter((r) => r.estado === 'realizado').length), n: 'Completados' },
          { e: 'Presupuesto total', v: U.dinero(sum(rows.filter((r) => r.estado !== 'cancelado'), (r) => r.presupuesto)), n: 'Eventos no cancelados' }
        ];
      },
      columnas: [
        { t: 'Fecha', v: (r) => U.fecha(r.fecha) + (r.fecha_fin ? ' → ' + U.fecha(r.fecha_fin) : '') },
        { t: 'Evento', v: (r) => r.nombre || '—' },
        { t: 'Tipo', v: (r) => r.tipo || '—' },
        { t: 'Lugar', v: (r) => r.lugar || 'Por definir' },
        { t: 'Categoría', v: (r) => catNom(r.categoria_id) },
        { t: 'Estado', badge: (r) => (ESTADOS.evento[r.estado] || [r.estado, 'neutro']) },
        { t: 'Presupuesto', der: true, v: (r) => U.dinero(r.presupuesto) }
      ],
      buscar: (r) => [r.nombre, r.tipo, r.lugar, r.responsable, r.descripcion].join(' ')
    },
    patrocinadores: {
      tabla: 'patrocinadores', titulo: 'Patrocinadores', nombre: 'patrocinador', plural: 'patrocinadores', icono: '❖',
      sub: 'Empresas y personas que apoyan a la academia: aportes, contactos y vencimientos.',
      campos: [
        { k: 'nombre', l: 'Nombre del patrocinador', t: 'text', req: true, ancho: true },
        { k: 'tipo_aporte', l: 'Tipo de aporte', t: 'select', def: 'dinero', ops: [['dinero', 'Dinero'], ['especie', 'Especie'], ['mixto', 'Mixto']] },
        { k: 'monto', l: 'Monto del aporte (USD)', t: 'number' },
        { k: 'contacto', l: 'Persona de contacto', t: 'text' },
        { k: 'telefono', l: 'Teléfono', t: 'tel' },
        { k: 'correo', l: 'Correo', t: 'email' },
        { k: 'inicio', l: 'Inicio del patrocinio', t: 'date' },
        { k: 'vencimiento', l: 'Vencimiento', t: 'date' },
        { k: 'estado', l: 'Estado', t: 'select', def: 'activo', ops: [['activo', 'Activo'], ['vencido', 'Vencido'], ['pausado', 'Pausado']] },
        { k: 'descripcion', l: 'Descripción del aporte', t: 'text', ancho: true },
        { k: 'notas', l: 'Notas', t: 'textarea', ancho: true }
      ],
      filtro: { k: 'estado', l: 'Estado', ops: [['', 'Todos'], ['activo', 'Activos'], ['vencido', 'Vencidos'], ['pausado', 'Pausados']] },
      resumen(rows) {
        const en30 = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
        const activos = rows.filter((r) => r.estado === 'activo');
        const porVencer = activos.filter((r) => r.vencimiento && r.vencimiento >= hoy() && r.vencimiento <= en30).length;
        return [
          { e: 'Activos', v: String(activos.length), n: 'Patrocinios vigentes' },
          { e: 'Aporte económico', v: U.dinero(sum(activos, (r) => r.monto)), n: 'Patrocinadores activos' },
          { e: 'Por vencer', v: String(porVencer), n: 'En los próximos 30 días' },
          { e: 'Vencidos', v: String(rows.filter((r) => r.estado === 'vencido').length), n: 'Requieren renovación' }
        ];
      },
      columnas: [
        { t: 'Patrocinador', v: (r) => r.nombre || '—' },
        { t: 'Contacto', v: (r) => [r.contacto, r.telefono].filter(Boolean).join(' · ') || 'Por definir' },
        { t: 'Aporte', v: (r) => (r.tipo_aporte === 'dinero' ? 'Dinero' : r.tipo_aporte === 'especie' ? 'Especie' : 'Mixto') },
        { t: 'Monto', der: true, v: (r) => U.dinero(r.monto) },
        { t: 'Vencimiento', v: (r) => r.vencimiento ? U.fecha(r.vencimiento) : 'Por definir' },
        { t: 'Estado', badge: (r) => (ESTADOS.patrocinador[r.estado] || [r.estado, 'neutro']) }
      ],
      buscar: (r) => [r.nombre, r.contacto, r.telefono, r.correo, r.descripcion, r.notas].join(' ')
    },
    viajes: {
      tabla: 'viajes', titulo: 'Viajes', nombre: 'viaje', plural: 'viajes', icono: '➤',
      sub: 'Salidas, torneos fuera de la ciudad y costos por atleta.',
      campos: [
        { k: 'nombre', l: 'Nombre del viaje', t: 'text', req: true, ancho: true },
        { k: 'destino', l: 'Destino', t: 'text' },
        { k: 'fecha_salida', l: 'Fecha de salida', t: 'date', req: true, def: hoy },
        { k: 'fecha_regreso', l: 'Fecha de regreso', t: 'date' },
        { k: 'categoria_id', l: 'Categoría', t: 'select', ops: catsOps('Todas'), def: '' },
        { k: 'transporte', l: 'Transporte', t: 'text' },
        { k: 'costo_por_atleta', l: 'Costo por atleta (USD)', t: 'number' },
        { k: 'estado', l: 'Estado', t: 'select', def: 'planificado', ops: [['planificado', 'Planificado'], ['confirmado', 'Confirmado'], ['realizado', 'Realizado'], ['cancelado', 'Cancelado']] },
        { k: 'descripcion', l: 'Descripción', t: 'textarea', ancho: true },
        { k: 'notas', l: 'Notas', t: 'textarea', ancho: true }
      ],
      filtro: { k: 'estado', l: 'Estado', ops: [['', 'Todos'], ['planificado', 'Planificados'], ['confirmado', 'Confirmados'], ['realizado', 'Realizados'], ['cancelado', 'Cancelados']] },
      resumen(rows) {
        const futuros = rows.filter((r) => (r.estado === 'planificado' || r.estado === 'confirmado') && r.fecha_salida >= hoy()).sort((a, b) => String(a.fecha_salida).localeCompare(String(b.fecha_salida)));
        return [
          { e: 'Viajes', v: String(rows.length), n: 'Registrados' },
          { e: 'Próximo viaje', v: futuros.length ? U.fecha(futuros[0].fecha_salida) : 'Sin programar', n: futuros.length ? futuros[0].nombre : 'Agrega un viaje' },
          { e: 'Confirmados', v: String(rows.filter((r) => r.estado === 'confirmado').length), n: 'Listos para salir' },
          { e: 'Costo promedio por atleta', v: U.dinero(rows.length ? sum(rows, (r) => r.costo_por_atleta) / rows.length : 0), n: 'Entre los viajes registrados' }
        ];
      },
      columnas: [
        { t: 'Salida', v: (r) => U.fecha(r.fecha_salida) + (r.fecha_regreso ? ' → ' + U.fecha(r.fecha_regreso) : '') },
        { t: 'Viaje', v: (r) => r.nombre || '—' },
        { t: 'Destino', v: (r) => r.destino || 'Por definir' },
        { t: 'Categoría', v: (r) => catNom(r.categoria_id) },
        { t: 'Costo por atleta', der: true, v: (r) => U.dinero(r.costo_por_atleta) },
        { t: 'Estado', badge: (r) => (ESTADOS.viaje[r.estado] || [r.estado, 'neutro']) }
      ],
      buscar: (r) => [r.nombre, r.destino, r.transporte, r.descripcion, r.notas].join(' ')
    },
    'summer-camp': {
      tabla: 'summer_camp', titulo: 'Summer Camp', nombre: 'participante', plural: 'participantes', icono: '☀',
      sub: 'Inscripciones, pagos y cupos del campamento de verano.',
      campos: [
        { k: 'nombre', l: 'Nombre del participante', t: 'text', req: true, ancho: true },
        { k: 'edad', l: 'Edad', t: 'number' },
        { k: 'contacto', l: 'Padre, madre o tutor', t: 'text' },
        { k: 'telefono', l: 'Teléfono', t: 'tel' },
        { k: 'periodo', l: 'Periodo o grupo', t: 'text', def: () => { const c = ACX.store.config('summer_camp', {}) || {}; return c.meses_incluidos ? c.meses_incluidos + ' mes' + (Number(c.meses_incluidos) === 1 ? '' : 'es') : ''; } },
        { k: 'monto', l: 'Monto (USD)', t: 'number', def: () => num((ACX.store.config('summer_camp', {}) || {}).monto) },
        { k: 'pagado', l: 'Pagado (USD)', t: 'number' },
        { k: 'estado', l: 'Estado', t: 'select', def: 'inscrito', ops: [['inscrito', 'Inscrito'], ['pagado', 'Pagado'], ['retirado', 'Retirado']] },
        { k: 'notas', l: 'Notas', t: 'textarea', ancho: true }
      ],
      filtro: { k: 'estado', l: 'Estado', ops: [['', 'Todos'], ['inscrito', 'Inscritos'], ['pagado', 'Pagados'], ['retirado', 'Retirados']] },
      resumen(rows) {
        const act = rows.filter((r) => r.estado !== 'retirado');
        const cfg = ACX.store.config('summer_camp', {}) || {};
        const porCobrar = act.reduce((s, r) => s + Math.max(0, num(r.monto) - num(r.pagado)), 0);
        return [
          { e: 'Inscritos', v: String(act.length), n: 'Sin contar retirados' },
          { e: 'Pagado', v: U.dinero(sum(act, (r) => r.pagado)), n: 'Cobrado del campamento' },
          { e: 'Por cobrar', v: U.dinero(porCobrar), n: 'Saldo de inscritos' },
          { e: 'Tarifa base', v: U.dinero(cfg.monto), n: cfg.meses_incluidos ? (cfg.meses_incluidos + ' mes' + (Number(cfg.meses_incluidos) === 1 ? '' : 'es') + ' incluidos') : 'Configúrala en Configuración' }
        ];
      },
      columnas: [
        { t: 'Participante', v: (r) => r.nombre || '—' },
        { t: 'Edad', v: (r) => r.edad !== null && r.edad !== undefined ? String(r.edad) : 'Por definir' },
        { t: 'Periodo', v: (r) => r.periodo || 'Por definir' },
        { t: 'Monto', der: true, v: (r) => U.dinero(r.monto) },
        { t: 'Pagado', der: true, v: (r) => U.dinero(r.pagado) },
        { t: 'Saldo', der: true, v: (r) => U.dinero(Math.max(0, num(r.monto) - num(r.pagado))) },
        { t: 'Estado', badge: (r) => (ESTADOS.camp[r.estado] || [r.estado, 'neutro']) }
      ],
      buscar: (r) => [r.nombre, r.contacto, r.telefono, r.periodo, r.notas].join(' ')
    },
    personal: {
      tabla: 'personal', titulo: 'Personal', nombre: 'persona', plural: 'personas', icono: '♟',
      sub: 'Entrenadores, asistentes y administración de la academia.',
      campos: [
        { k: 'nombre', l: 'Nombre completo', t: 'text', req: true, ancho: true },
        { k: 'cargo', l: 'Cargo', t: 'select', def: 'Entrenador', ops: ops(['Entrenador', 'Asistente', 'Preparador físico', 'Administración', 'Otro']) },
        { k: 'cedula', l: 'Cédula', t: 'text' },
        { k: 'telefono', l: 'Teléfono', t: 'tel' },
        { k: 'correo', l: 'Correo', t: 'email' },
        { k: 'fecha_ingreso', l: 'Fecha de ingreso', t: 'date' },
        { k: 'honorario', l: 'Honorario mensual (USD)', t: 'number' },
        { k: 'estado', l: 'Estado', t: 'select', def: 'activo', ops: [['activo', 'Activo'], ['inactivo', 'Inactivo']] },
        { k: 'notas', l: 'Notas', t: 'textarea', ancho: true }
      ],
      filtro: { k: 'estado', l: 'Estado', ops: [['', 'Todos'], ['activo', 'Activos'], ['inactivo', 'Inactivos']] },
      resumen(rows) {
        const act = rows.filter((r) => r.estado === 'activo');
        return [
          { e: 'Activos', v: String(act.length), n: 'En planilla' },
          { e: 'Inactivos', v: String(rows.filter((r) => r.estado === 'inactivo').length), n: 'Sin actividad' },
          { e: 'Honorarios mensuales', v: U.dinero(sum(act, (r) => r.honorario)), n: 'Solo personal activo' },
          { e: 'Total registrado', v: String(rows.length), n: 'Personas en el listado' }
        ];
      },
      columnas: [
        { t: 'Nombre', v: (r) => r.nombre || '—' },
        { t: 'Cargo', v: (r) => r.cargo || 'Por definir' },
        { t: 'Teléfono', v: (r) => r.telefono || 'Por definir' },
        { t: 'Correo', v: (r) => r.correo || 'Por definir' },
        { t: 'Honorario', der: true, v: (r) => U.dinero(r.honorario) },
        { t: 'Estado', badge: (r) => (ESTADOS.personal[r.estado] || [r.estado, 'neutro']) }
      ],
      buscar: (r) => [r.nombre, r.cargo, r.cedula, r.telefono, r.correo, r.notas].join(' ')
    },
    implementos: {
      tabla: 'implementos', titulo: 'Implementos', nombre: 'implemento', plural: 'implementos', icono: '⬢',
      sub: 'Balones, redes, conos y todo el equipo deportivo de la academia.',
      campos: [
        { k: 'nombre', l: 'Nombre del implemento', t: 'text', req: true, ancho: true },
        { k: 'tipo', l: 'Tipo', t: 'select', def: 'Balón', ops: ops(['Balón', 'Red', 'Conos', 'Uniforme', 'Otro']) },
        { k: 'cantidad', l: 'Cantidad', t: 'number', req: true, def: 1 },
        { k: 'estado', l: 'Estado', t: 'select', def: 'bueno', ops: [['bueno', 'Bueno'], ['regular', 'Regular'], ['malo', 'Malo'], ['baja', 'De baja']] },
        { k: 'ubicacion', l: 'Ubicación', t: 'text' },
        { k: 'fecha_compra', l: 'Fecha de compra', t: 'date' },
        { k: 'costo', l: 'Costo (USD)', t: 'number' },
        { k: 'notas', l: 'Notas', t: 'textarea', ancho: true }
      ],
      filtro: { k: 'estado', l: 'Estado', ops: [['', 'Todos'], ['bueno', 'Buenos'], ['regular', 'Regulares'], ['malo', 'Malos'], ['baja', 'De baja']] },
      resumen(rows) {
        const disp = rows.filter((r) => r.estado !== 'baja');
        return [
          { e: 'Artículos', v: String(rows.length), n: 'Registrados' },
          { e: 'Unidades disponibles', v: String(sum(disp, (r) => r.cantidad)), n: 'Sin contar los de baja' },
          { e: 'En buen estado', v: String(rows.filter((r) => r.estado === 'bueno').length), n: 'Artículos' },
          { e: 'Costo total', v: U.dinero(sum(rows, (r) => r.costo)), n: 'Compra registrada' }
        ];
      },
      columnas: [
        { t: 'Implemento', v: (r) => r.nombre || '—' },
        { t: 'Tipo', v: (r) => r.tipo || '—' },
        { t: 'Cantidad', der: true, v: (r) => String(num(r.cantidad)) },
        { t: 'Ubicación', v: (r) => r.ubicacion || 'Por definir' },
        { t: 'Costo', der: true, v: (r) => U.dinero(r.costo) },
        { t: 'Estado', badge: (r) => (ESTADOS.implemento[r.estado] || [r.estado, 'neutro']) }
      ],
      buscar: (r) => [r.nombre, r.tipo, r.ubicacion, r.notas].join(' ')
    }
  };

  function iniciar(clave) {
    const m = MODULOS[clave];
    const cont = U.qs('#programas-contenido');
    if (!m || !cont) return;
    if (!ACX.permisos.esAdmin()) {
      cont.innerHTML = '<div class="vacio"><h3>Solo administradores</h3><p>Esta sección es información de administración de la academia.</p></div>';
      return;
    }
    const filtro = { q: '', sel: '' };
    const modalSel = m.filtro ? ('<div class="campo-grupo"><label for="pr-fsel">' + U.esc(m.filtro.l) + '</label><select class="campo" id="pr-fsel">' + m.filtro.ops.map((o) => '<option value="' + U.esc(o[0]) + '">' + U.esc(o[1]) + '</option>').join('') + '</select></div>') : '';

    cont.innerHTML =
      '<div class="pagina-cabecera"><div><h1>' + U.esc(m.titulo) + '</h1><p>' + U.esc(m.sub) + '</p></div>' +
      '<div class="barra-acciones"><button class="btn btn-primario" id="pr-nuevo">+ Nuevo ' + U.esc(m.nombre) + '</button></div></div>' +
      '<div class="rejilla rejilla-4 mb-2" id="pr-resumen"></div>' +
      '<div class="tarjeta"><div class="fila entre envuelve mb-2"><h2 style="margin:0">Listado</h2><span class="pequeno sec" id="pr-total"></span></div>' +
      '<div class="rejilla-campos mb-2"><div class="campo-grupo"><label for="pr-fq">Buscar</label><input class="campo" id="pr-fq" placeholder="Buscar…"></div>' + modalSel + '</div>' +
      '<div id="pr-lista"></div></div>';

    const lista = U.qs('#pr-lista', cont);

    function filasFiltradas() {
      const q = U.normalizar(filtro.q);
      const rows = ACX.store.tabla(m.tabla).slice().sort((a, b) => {
        const fa = String(a.fecha || a.fecha_salida || a.creado_el || ''), fb = String(b.fecha || b.fecha_salida || b.creado_el || '');
        return fb.localeCompare(fa);
      });
      return rows.filter((r) => {
        if (m.filtro && filtro.sel && String(r[m.filtro.k] || '') !== filtro.sel) return false;
        if (q && !U.normalizar(m.buscar(r)).includes(q)) return false;
        return true;
      });
    }

    function pintar() {
      const todos = ACX.store.tabla(m.tabla);
      U.qs('#pr-resumen', cont).innerHTML = m.resumen(todos).map((c) =>
        '<div class="tarjeta"><div class="etiqueta">' + U.esc(c.e) + '</div><div class="valor" style="font-size:1.45rem">' + U.esc(c.v) + '</div><small>' + U.esc(c.n || '') + '</small></div>').join('');
      const filas = filasFiltradas();
      U.qs('#pr-total', cont).textContent = filas.length + ' ' + (filas.length === 1 ? m.nombre : m.plural);
      if (!filas.length) {
        lista.innerHTML = '<div class="vacio"><div class="icono">' + m.icono + '</div><h3>Sin registros</h3><p>' + (todos.length ? 'Prueba con otro filtro.' : 'Cuando agregues el primer registro aparecerá aquí.') + '</p></div>';
        return;
      }
      lista.innerHTML = '<div class="tabla-envoltura"><table class="tabla"><thead><tr>' +
        m.columnas.map((c) => '<th' + (c.der ? ' class="texto-derecha"' : '') + '>' + U.esc(c.t) + '</th>').join('') + '<th></th></tr></thead><tbody>' +
        filas.slice(0, 300).map((r) => '<tr>' + m.columnas.map((c) => {
          const cel = c.badge ? U.badge(c.badge(r)[0], c.badge(r)[1]) : U.esc(c.v ? c.v(r) : (r[c.k] || '—'));
          return '<td' + (c.der ? ' class="texto-derecha"' : '') + '>' + cel + '</td>';
        }).join('') + '<td><div class="fila" style="gap:6px"><button class="btn btn-secundario btn-pequeno" data-editar="' + r.id + '">Editar</button><button class="btn btn-peligro btn-pequeno" data-borrar="' + r.id + '">Eliminar</button></div></td></tr>').join('') +
        '</tbody></table></div>' + (filas.length > 300 ? '<p class="pequeno mt-1">Se muestran los 300 registros más recientes de ' + filas.length + '.</p>' : '');
      U.qsa('[data-editar]', lista).forEach((b) => b.addEventListener('click', () => { const r = ACX.store.get(m.tabla, b.dataset.editar); if (r) abrirFormulario(r); }));
      U.qsa('[data-borrar]', lista).forEach((b) => b.addEventListener('click', () => borrar(ACX.store.get(m.tabla, b.dataset.borrar))));
    }

    function campoHTML(c, val) {
      const id = 'pf_' + c.k;
      let ctrl;
      if (c.t === 'select') {
        const opsLista = typeof c.ops === 'function' ? c.ops() : c.ops;
        ctrl = '<select class="campo" id="' + id + '">' + opsLista.map((o) => '<option value="' + U.esc(o[0]) + '"' + (String(val === undefined || val === null ? '' : val) === String(o[0]) ? ' selected' : '') + '>' + U.esc(o[1]) + '</option>').join('') + '</select>';
      } else if (c.t === 'textarea') {
        ctrl = '<textarea class="campo" id="' + id + '">' + U.esc(val === undefined || val === null ? '' : val) + '</textarea>';
      } else {
        ctrl = '<input class="campo" id="' + id + '" type="' + U.esc(c.t || 'text') + '"' + (c.t === 'number' ? ' step="0.01" min="0"' : '') + ' value="' + U.esc(val === undefined || val === null ? '' : val) + '">';
      }
      return '<div class="campo-grupo' + (c.ancho ? ' ancho' : '') + '"><label for="' + id + '">' + U.esc(c.l) + (c.req ? ' *' : '') + '</label>' + ctrl + '</div>';
    }

    function abrirFormulario(r) {
      const edit = !!r;
      const base = edit ? r : {};
      const camposDef = m.campos.map((c) => {
        let v = edit ? base[c.k] : (typeof c.def === 'function' ? c.def() : (c.def !== undefined ? c.def : ''));
        return campoHTML(c, v);
      }).join('');
      U.modal({
        titulo: edit ? 'Editar ' + m.nombre : 'Nuevo ' + m.nombre, ancha: true,
        html: '<div class="rejilla-campos">' + camposDef + '</div>',
        pie: [{ texto: 'Cancelar', clase: 'btn-secundario' }, { texto: edit ? 'Guardar cambios' : 'Guardar', clase: 'btn-primario', onClick: (fondo) => {
          const fila = edit ? Object.assign({}, r) : { id: U.uuid(), creado_por: (ACX.auth.perfil() || {}).id || null, creado_por_nombre: (ACX.auth.perfil() || {}).nombre || null };
          for (const c of m.campos) {
            const el = U.qs('#pf_' + c.k, fondo);
            let raw = el ? String(el.value).trim() : '';
            if (c.t === 'number') {
              if (raw === '') { if (c.req) { U.toast('Completa: ' + c.l.replace(/\s*\*$/, ''), 'error'); return false; } fila[c.k] = 0; continue; }
              const n = Number(raw);
              if (isNaN(n) || n < 0) { U.toast('Valor no válido en ' + c.l.replace(/\s*\*$/, ''), 'error'); return false; }
              if (c.positivo && n <= 0) { U.toast('Escribe un monto mayor que cero en ' + c.l.replace(/\s*\*$/, ''), 'error'); return false; }
              fila[c.k] = n; continue;
            }
            if (c.req && !raw) { U.toast('Completa: ' + c.l.replace(/\s*\*$/, ''), 'error'); return false; }
            if (c.t === 'email' && raw && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(raw)) { U.toast('El correo no es válido', 'error'); return false; }
            fila[c.k] = raw === '' ? (c.k === 'categoria_id' ? '' : null) : raw;
          }
          ACX.store.put(m.tabla, fila);
          ACX.auditoria.registrar({ modulo: clave, registro_id: fila.id, accion: edit ? 'modificar' : 'crear', detalle: (edit ? 'Se editó ' : 'Se creó ') + m.nombre + ' en ' + m.titulo + ': ' + (fila.nombre || fila.motivo || fila.id), anterior: edit ? { nombre: r.nombre, monto: r.monto } : null, nuevo: { nombre: fila.nombre || null, monto: fila.monto || null } });
          U.toast(edit ? 'Cambios guardados' : 'Registro guardado');
          pintar();
          return true;
        } }]
      });
    }

    function borrar(r) {
      if (!r) return;
      U.confirmar({
        titulo: 'Eliminar ' + m.nombre,
        mensaje: '¿Eliminar "' + (r.nombre || r.motivo || 'registro') + '"? Esta acción no se puede deshacer.',
        textoSi: 'Eliminar', peligro: true
      }).then((ok) => {
        if (!ok) return;
        ACX.store.del(m.tabla, r.id);
        ACX.auditoria.registrar({ modulo: clave, registro_id: r.id, accion: 'eliminar', detalle: 'Se eliminó ' + m.nombre + ' en ' + m.titulo + ': ' + (r.nombre || r.motivo || r.id) });
        U.toast('Registro eliminado');
        pintar();
      });
    }

    U.qs('#pr-nuevo', cont).addEventListener('click', () => abrirFormulario(null));
    U.qs('#pr-fq', cont).addEventListener('input', U.debounce((e) => { filtro.q = e.target.value; pintar(); }, 180));
    const fsel = U.qs('#pr-fsel', cont); if (fsel) fsel.addEventListener('change', (e) => { filtro.sel = e.target.value; pintar(); });
    pintar();
    window.addEventListener('acx:sync', U.debounce(pintar, 500));
  }

  ACX.programas = { iniciar, MODULOS };
})(window.ACX);
