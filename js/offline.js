// AcademyX · Funcionar sin internet, guardar local y sincronizar con la nube
(function (ACX) {
  'use strict';

  const CFG = window.ACX_CONFIG;
  const U = ACX.ui;

  const TABLAS = ['perfiles', 'academia', 'configuracion', 'categorias', 'metodos_pago', 'conceptos_pago', 'temas',
    'atletas', 'atletas_salud', 'atletas_pausas', 'atletas_duplicados', 'auditoria', 'copias',
    'pagos', 'becas', 'recordatorios', 'gastos', 'otros_ingresos', 'presupuestos', 'cierres_mensuales',
    'temporadas', 'temporada_fases', 'horarios_entrenamiento', 'entrenamientos', 'asistencias', 'evaluaciones', 'partidos', 'partido_atletas',
    'fondo_movimientos', 'eventos', 'patrocinadores', 'viajes', 'summer_camp', 'personal', 'implementos'];
  const PK = { configuracion: 'clave', atletas_salud: 'atleta_id' };
  const OP_DEFECTO = { perfiles: 'patch', auditoria: 'insert' };

  const CLAVE_DATOS = 'acx_data';
  const CLAVE_COLA = 'acx_cola';
  const CLAVE_SYNC = 'acx_sync';

  function leerJSON(clave, def) {
    try { const r = localStorage.getItem(clave); return r ? JSON.parse(r) : def; } catch (e) { return def; }
  }
  function guardarJSON(clave, valor) {
    try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) { console.warn('Sin espacio local', e); }
  }

  let datos = leerJSON(CLAVE_DATOS, null);
  let cola = leerJSON(CLAVE_COLA, []);
  let estadoSync = leerJSON(CLAVE_SYNC, { ultima: null, estado: 'ok' });

  function datosVacios() {
    const o = {};
    TABLAS.forEach((t) => { o[t] = []; });
    return o;
  }
  function asegurarDatos() {
    if (!datos) datos = datosVacios();
    TABLAS.forEach((t) => { if (!Array.isArray(datos[t])) datos[t] = []; });
    return datos;
  }
  asegurarDatos();

  function guardarDatos() { guardarJSON(CLAVE_DATOS, datos); }
  function guardarCola() { guardarJSON(CLAVE_COLA, cola); }

  const pk = (tabla) => PK[tabla] || 'id';
  const claveFila = (tabla, row) => String(row[pk(tabla)]);

  function emitir() {
    window.dispatchEvent(new CustomEvent('acx:sync', { detail: info() }));
  }

  function enLinea() { return navigator.onLine !== false; }

  function info() {
    return {
      pendientes: cola.length,
      online: enLinea(),
      ultima: estadoSync.ultima,
      estado: !enLinea() ? 'offline' : (estadoSync.estado === 'sync' ? 'sync' : cola.length > 0 ? 'pendiente' : estadoSync.estado === 'error' ? 'error' : 'ok')
    };
  }

  function limpiarDatos() {
    datos = datosVacios(); cola = []; estadoSync = { ultima: null, estado: 'ok' };
    guardarDatos(); guardarCola(); guardarJSON(CLAVE_SYNC, estadoSync);
  }

  function reiniciarMemoria() {
    datos = leerJSON(CLAVE_DATOS, null) || datosVacios();
    cola = leerJSON(CLAVE_COLA, []) || [];
    estadoSync = leerJSON(CLAVE_SYNC, { ultima: null, estado: 'ok' }) || { ultima: null, estado: 'ok' };
    asegurarDatos();
  }

  // ---------- Almacén local ----------
  const store = {
    TABLAS,
    pk,
    enLinea,
    limpiarDatos,
    reiniciarMemoria,
    tabla(nombre) { return asegurarDatos()[nombre] || []; },
    get(nombre, id) {
      const k = pk(nombre);
      return store.tabla(nombre).find((r) => String(r[k]) === String(id)) || null;
    },
    // Guarda local y programa el envío a la nube
    put(nombre, row, op) {
      asegurarDatos();
      const ahora = new Date().toISOString();
      if (!row.creado_el && nombre !== 'configuracion') row.creado_el = ahora;
      if (nombre !== 'auditoria') row.actualizado_el = ahora;
      const k = pk(nombre);
      if (!row[k]) row[k] = U.uuid();
      const lista = datos[nombre];
      const i = lista.findIndex((r) => String(r[k]) === String(row[k]));
      if (i >= 0) lista[i] = Object.assign({}, lista[i], row); else lista.push(row);
      guardarDatos();
      encolar(nombre, op || OP_DEFECTO[nombre] || 'upsert', row);
      emitir();
      programarSync();
      return row;
    },
    putLocal(nombre, row) { // solo local (datos traídos de la nube)
      asegurarDatos();
      const k = pk(nombre);
      const lista = datos[nombre];
      const i = lista.findIndex((r) => String(r[k]) === String(row[k]));
      if (i >= 0) lista[i] = row; else lista.push(row);
      guardarDatos();
    },
    del(nombre, id) {
      asegurarDatos();
      const k = pk(nombre);
      datos[nombre] = datos[nombre].filter((r) => String(r[k]) !== String(id));
      guardarDatos();
      encolar(nombre, 'delete', { [k]: id });
      emitir();
      programarSync();
    },
    reemplazarTodo(nuevos) {
      asegurarDatos();
      const antes = {};
      TABLAS.forEach((t) => { antes[t] = datos[t]; });
      const out = datosVacios();
      TABLAS.forEach((t) => { out[t] = Array.isArray(nuevos[t]) ? nuevos[t] : []; });
      datos = out; guardarDatos();
      // Encolar todo para la nube: altas y borrados
      cola = [];
      TABLAS.forEach((t) => {
        const antesIds = new Set((antes[t] || []).map((r) => claveFila(t, r)));
        const ahoraIds = new Set((datos[t] || []).map((r) => claveFila(t, r)));
        (datos[t] || []).forEach((r) => cola.push({ id: U.uuid(), tabla: t, op: OP_DEFECTO[t] || 'upsert', row: r, ts: Date.now() }));
        antesIds.forEach((id) => { if (!ahoraIds.has(id)) cola.push({ id: U.uuid(), tabla: t, op: 'delete', row: { [pk(t)]: id }, ts: Date.now() }); });
      });
      guardarCola(); emitir();
    },
    // Configuración clave -> valor
    config(clave, def) {
      const r = store.get('configuracion', clave);
      if (!r) return def === undefined ? null : def;
      return r.valor === undefined ? def : r.valor;
    },
    setConfig(clave, valor) {
      const anterior = store.get('configuracion', clave);
      return store.put('configuracion', {
        clave, valor,
        actualizado_por: ACX.auth && ACX.auth.perfil() ? ACX.auth.perfil().id : null,
        actualizado_el: new Date().toISOString()
      }, 'upsert');
    },
    academia() { return store.tabla('academia')[0] || null; },
    guardarAcademia(obj) {
      const actual = store.academia() || { id: 1 };
      return store.put('academia', Object.assign({}, actual, obj, { id: 1 }), 'upsert');
    }
  };

  function encolar(tabla, op, row) {
    cola.push({ id: U.uuid(), tabla, op, row: JSON.parse(JSON.stringify(row)), ts: Date.now() });
    guardarCola();
  }

  // ---------- REST con Supabase ----------
  async function rest(path, opts) {
    opts = opts || {};
    const ses = ACX.auth ? ACX.auth.sesion() : null;
    if (ses && ACX.auth) { try { await ACX.auth.ensureFresh(); } catch (e) { /* se intenta igual */ } }
    const ses2 = ACX.auth ? ACX.auth.sesion() : null;
    const headers = Object.assign({ apikey: CFG.SUPABASE_ANON_KEY, 'Content-Type': 'application/json', Accept: 'application/json' }, opts.headers || {});
    if (ses2 && ses2.access_token && !opts.sinAuth) headers.Authorization = 'Bearer ' + ses2.access_token;
    if (opts.prefer) headers.Prefer = opts.prefer;
    const r = await fetch(CFG.SUPABASE_URL + path, {
      method: opts.method || 'GET', headers, body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined
    });
    const texto = await r.text();
    let json = null; try { json = texto ? JSON.parse(texto) : null; } catch (e) { json = null; }
    if (!r.ok) {
      const msg = (json && (json.message || json.error_description || json.msg || json.error || json.hint)) || ('Error ' + r.status);
      const err = new Error(msg); err.status = r.status; err.code = json && json.code; err.body = json;
      throw err;
    }
    return json;
  }
  const rpc = (nombre, args) => rest('/rest/v1/rpc/' + nombre, { method: 'POST', body: args || {} });

  // ---------- Sincronización ----------
  let programado = null;
  function programarSync() {
    if (programado) clearTimeout(programado);
    programado = setTimeout(() => { programado = null; sync.ahora(true); }, 1300);
  }

  let sincronizando = false;
  const sync = {
    info,
    async ahora(silencioso) {
      if (sincronizando) return false;
      if (!ACX.auth || !ACX.auth.sesion()) return false;
      if (!enLinea()) { if (!silencioso) U.toast('Sin conexión. Los cambios se guardarán en este dispositivo.', 'aviso'); emitir(); return false; }
      sincronizando = true;
      // Recargar cola por si cambió en otra pestaña
      reiniciarMemoria();
      estadoSync.estado = 'sync'; emitir();
      let huboError = false;
      try {
        // 1) Enviar cambios pendientes
        while (cola.length) {
          const item = cola[0];
          await enviar(item);
          cola.shift(); guardarCola();
          emitir();
        }
        // 2) Traer datos de la nube
        await traer();
        estadoSync.ultima = new Date().toISOString(); estadoSync.estado = 'ok';
        guardarJSON(CLAVE_SYNC, estadoSync);
        if (!silencioso) U.toast('Sincronizado con la nube');
        return true;
      } catch (err) {
        huboError = true;
        estadoSync.estado = 'error'; guardarJSON(CLAVE_SYNC, estadoSync);
        console.warn('Error de sincronización', err);
        if (!silencioso) U.toast('No se pudo sincronizar: ' + (err.message || 'error de conexión'), 'error');
        return false;
      } finally {
        sincronizando = false;
        if (huboError && estadoSync.estado === 'error' && enLinea() && cola.length === 0) {
          // sin cola: un error de red deja el estado pendiente de reintento
        }
        emitir();
      }
    },
    estado: info
  };

  // Columnas reales de cada tabla (evita enviar columnas que no existen)
  const COLUMNAS = {
    perfiles: ['id', 'nombre', 'correo', 'usuario', 'rol', 'categorias', 'activo', 'telefono', 'foto', 'tema_personal', 'ultimo_acceso', 'creado_el', 'actualizado_el'],
    academia: ['id', 'nombre', 'logo_url', 'ubicacion', 'telefono', 'correo', 'moneda', 'idioma', 'zona_horaria', 'creado_el', 'actualizado_el'],
    configuracion: ['clave', 'valor', 'actualizado_por', 'actualizado_el'],
    categorias: ['id', 'nombre', 'edad_min', 'edad_max', 'orden', 'activo', 'creado_el', 'actualizado_el'],
    metodos_pago: ['id', 'nombre', 'orden', 'activo', 'creado_el', 'actualizado_el'],
    conceptos_pago: ['id', 'nombre', 'monto', 'orden', 'activo', 'creado_el', 'actualizado_el'],
    temas: ['id', 'nombre', 'colores', 'alcance', 'creado_por', 'creado_por_nombre', 'creado_el', 'actualizado_el'],
    atletas: ['id', 'codigo', 'nombres', 'apellidos', 'genero', 'fecha_nacimiento', 'telefono', 'residencia', 'fecha_ingreso', 'estado', 'categoria_id', 'categoria_manual', 'categoria_automatica', 'categoria_motivo', 'categoria_autorizo', 'categoria_fecha', 'tipo_cuota', 'nombre_padre', 'telefono_padre', 'nombre_madre', 'telefono_madre', 'nombre_tutor', 'telefono_tutor', 'contacto_cobro', 'contacto_cobro_nombre', 'contacto_cobro_telefono', 'sueter_nombre', 'talla', 'dorsal', 'sueter_pagado', 'sueter_precio', 'restriccion_lesion', 'observaciones', 'foto', 'creado_por', 'creado_por_nombre', 'actualizado_por', 'actualizado_por_nombre', 'creado_el', 'actualizado_el'],
    atletas_salud: ['atleta_id', 'cedula', 'tipo_sangre', 'enfermedad', 'operacion', 'seguro_vida', 'talla', 'notas', 'actualizado_por_nombre', 'actualizado_el'],
    atletas_pausas: ['id', 'atleta_id', 'atleta_codigo', 'atleta_nombre', 'tipo', 'desde', 'hasta', 'motivo', 'autorizo', 'revisado', 'creado_por', 'creado_por_nombre', 'creado_el', 'actualizado_el'],
    atletas_duplicados: ['id', 'atleta_a', 'atleta_b', 'estado', 'nota', 'decidido_por_nombre', 'creado_el', 'actualizado_el'],
    auditoria: ['id', 'fecha', 'usuario_id', 'usuario_nombre', 'modulo', 'registro_id', 'accion', 'detalle', 'valor_anterior', 'valor_nuevo', 'motivo', 'autorizo', 'sensible'],
    copias: ['id', 'fecha', 'tipo', 'formato', 'tamanio', 'quien', 'notas', 'creado_el'],
    pagos: ['id', 'numero', 'serie', 'es_personalizado', 'atleta_id', 'atleta_codigo', 'atleta_nombre', 'concepto', 'periodo', 'anio', 'mes', 'monto', 'metodo', 'fecha', 'recibido_por', 'observaciones', 'estado', 'anulado_motivo', 'anulado_por', 'anulado_el', 'titulo', 'nombre_paga', 'firma', 'creado_por', 'creado_por_nombre', 'creado_el', 'actualizado_el'],
    becas: ['id', 'atleta_id', 'atleta_codigo', 'atleta_nombre', 'temporada', 'cubre_mensualidad', 'cubre_anualidad', 'fecha_autorizacion', 'autorizo', 'inicio', 'vencimiento', 'estado', 'motivo_retiro', 'renueva_de', 'observaciones', 'creado_por', 'creado_por_nombre', 'creado_el', 'actualizado_el'],
    recordatorios: ['id', 'atleta_id', 'atleta_codigo', 'atleta_nombre', 'tipo', 'periodo', 'concepto', 'monto', 'telefono', 'mensaje', 'enviado_el', 'usuario_nombre', 'creado_el', 'actualizado_el'],
    gastos: ['id', 'fecha', 'categoria', 'descripcion', 'monto', 'metodo', 'nota', 'estado', 'anulado_motivo', 'anulado_por', 'anulado_el', 'creado_por', 'creado_por_nombre', 'creado_el', 'actualizado_el'],
    otros_ingresos: ['id', 'fecha', 'tipo', 'descripcion', 'monto', 'metodo', 'recibido_por', 'nota', 'estado', 'anulado_motivo', 'anulado_por', 'anulado_el', 'creado_por', 'creado_por_nombre', 'creado_el', 'actualizado_el'],
    presupuestos: ['id', 'anio', 'tipo', 'categoria', 'monto_mensual', 'creado_por', 'creado_por_nombre', 'creado_el', 'actualizado_el'],
    cierres_mensuales: ['id', 'periodo', 'estado', 'total_cuotas', 'total_otros_ingresos', 'total_ingresos', 'total_gastos', 'resultado', 'presupuesto_gastos', 'presupuesto_ingresos', 'detalle', 'cerrado_por', 'cerrado_por_nombre', 'cerrado_el', 'reabierto_motivo', 'reabierto_por', 'reabierto_el', 'creado_el', 'actualizado_el'],
    temporadas: ['id', 'anio', 'nombre', 'inicio', 'fin', 'estado', 'objetivo', 'creado_por', 'creado_por_nombre', 'creado_el', 'actualizado_el'],
    temporada_fases: ['id', 'temporada_id', 'nombre', 'desde', 'hasta', 'nota', 'orden', 'creado_el', 'actualizado_el'],
    horarios_entrenamiento: ['id', 'temporada_id', 'categoria_id', 'dia_semana', 'hora_inicio', 'hora_fin', 'lugar', 'activo', 'creado_el', 'actualizado_el'],
    entrenamientos: ['id', 'temporada_id', 'categoria_id', 'fecha', 'hora_inicio', 'hora_fin', 'lugar', 'fase', 'contenido', 'entrenador_id', 'entrenador_nombre', 'estado', 'motivo_cancelacion', 'notas', 'creado_por', 'creado_por_nombre', 'creado_el', 'actualizado_el'],
    asistencias: ['id', 'entrenamiento_id', 'atleta_id', 'atleta_codigo', 'atleta_nombre', 'categoria_id', 'fecha', 'estado', 'motivo', 'registrado_por', 'registrado_por_nombre', 'creado_el', 'actualizado_el'],
    evaluaciones: ['id', 'temporada_id', 'atleta_id', 'atleta_codigo', 'atleta_nombre', 'categoria_id', 'fecha', 'posicion', 'nivel', 'fundamentos', 'pruebas', 'comentario', 'fortalezas', 'plan', 'evaluador_id', 'evaluador_nombre', 'creado_el', 'actualizado_el'],
    partidos: ['id', 'temporada_id', 'categoria_id', 'fecha', 'hora', 'rival', 'torneo', 'condicion', 'lugar', 'estado', 'sets_favor', 'sets_contra', 'parciales', 'motivo_suspension', 'notas', 'creado_por', 'creado_por_nombre', 'creado_el', 'actualizado_el'],
    partido_atletas: ['id', 'partido_id', 'atleta_id', 'atleta_codigo', 'atleta_nombre', 'categoria_id', 'convocada', 'puntos', 'saques', 'aces', 'ataques', 'bloqueos', 'defensas', 'errores', 'creado_el', 'actualizado_el'],
    fondo_movimientos: ['id', 'fecha', 'tipo', 'monto', 'motivo', 'nota', 'creado_por', 'creado_por_nombre', 'creado_el', 'actualizado_el'],
    eventos: ['id', 'nombre', 'tipo', 'fecha', 'fecha_fin', 'lugar', 'categoria_id', 'descripcion', 'presupuesto', 'responsable', 'estado', 'creado_por', 'creado_por_nombre', 'creado_el', 'actualizado_el'],
    patrocinadores: ['id', 'nombre', 'contacto', 'telefono', 'correo', 'tipo_aporte', 'monto', 'descripcion', 'inicio', 'vencimiento', 'estado', 'notas', 'creado_por', 'creado_por_nombre', 'creado_el', 'actualizado_el'],
    viajes: ['id', 'nombre', 'destino', 'fecha_salida', 'fecha_regreso', 'categoria_id', 'transporte', 'costo_por_atleta', 'descripcion', 'estado', 'notas', 'creado_por', 'creado_por_nombre', 'creado_el', 'actualizado_el'],
    summer_camp: ['id', 'nombre', 'edad', 'contacto', 'telefono', 'periodo', 'monto', 'pagado', 'estado', 'notas', 'creado_por', 'creado_por_nombre', 'creado_el', 'actualizado_el'],
    personal: ['id', 'nombre', 'cedula', 'cargo', 'telefono', 'correo', 'fecha_ingreso', 'honorario', 'estado', 'notas', 'creado_por', 'creado_por_nombre', 'creado_el', 'actualizado_el'],
    implementos: ['id', 'nombre', 'tipo', 'cantidad', 'estado', 'ubicacion', 'fecha_compra', 'costo', 'notas', 'creado_por', 'creado_por_nombre', 'creado_el', 'actualizado_el']
  };
  function limpiarFila(tabla, row) {
    const cols = COLUMNAS[tabla];
    if (!cols) return row;
    const out = {};
    cols.forEach((c) => { if (Object.prototype.hasOwnProperty.call(row, c)) out[c] = row[c]; });
    return out;
  }

  async function enviar(item) {
    const { tabla, op } = item;
    const row = limpiarFila(tabla, item.row);
    const k = pk(tabla);
    if (op === 'delete') {
      const val = row[k];
      const filtro = tabla === 'configuracion' ? '?clave=eq.' + encodeURIComponent(val) : '?id=eq.' + encodeURIComponent(val);
      await rest('/rest/v1/' + tabla + filtro, { method: 'DELETE', prefer: 'return=minimal' });
      return;
    }
    if (op === 'insert') {
      try {
        await rest('/rest/v1/' + tabla, { method: 'POST', body: row, prefer: 'return=minimal' });
      } catch (err) { if (err.status !== 409) throw err; }
      return;
    }
    if (op === 'patch') {
      const filtro = tabla === 'configuracion' ? '?clave=eq.' + encodeURIComponent(row[k]) : '?id=eq.' + encodeURIComponent(row[k]);
      const copia = Object.assign({}, row);
      // No enviar la llave primaria en el cuerpo
      if (tabla === 'perfiles' && copia.id) copia.id = copia.id;
      await rest('/rest/v1/' + tabla + filtro, { method: 'PATCH', body: copia, prefer: 'return=minimal' });
      return;
    }
    // upsert
    const onConflict = k;
    const copia = Object.assign({}, row);
    await rest('/rest/v1/' + tabla + '?on_conflict=' + encodeURIComponent(onConflict), {
      method: 'POST', body: copia, prefer: 'resolution=merge-duplicates,return=minimal'
    });
  }

  async function traer() {
    const esAdmin = ACX.permisos ? ACX.permisos.esAdmin() : false;
    const plan = [
      ['perfiles', 'select=*'],
      ['academia', 'select=*'],
      ['configuracion', 'select=*'],
      ['categorias', 'select=*&order=orden.asc'],
      ['metodos_pago', 'select=*&order=orden.asc'],
      ['conceptos_pago', 'select=*&order=orden.asc'],
      ['temas', 'select=*&order=creado_el.desc'],
      ['atletas', 'select=*&order=codigo.asc'],
      ['atletas_pausas', 'select=*&order=creado_el.desc'],
      ['temporadas', 'select=*&order=anio.desc'],
      ['temporada_fases', 'select=*&order=orden.asc'],
      ['horarios_entrenamiento', 'select=*'],
      ['entrenamientos', 'select=*&order=fecha.desc&limit=3000'],
      ['asistencias', 'select=*&order=fecha.desc&limit=12000'],
      ['evaluaciones', 'select=*&order=fecha.desc&limit=3000'],
      ['partidos', 'select=*&order=fecha.desc&limit=1500'],
      ['partido_atletas', 'select=*&limit=12000']
    ];
    if (esAdmin) {
      plan.push(['atletas_salud', 'select=*']);
      plan.push(['atletas_duplicados', 'select=*']);
      plan.push(['auditoria', 'select=*&order=fecha.desc&limit=800']);
      plan.push(['copias', 'select=*&order=fecha.desc&limit=200']);
      plan.push(['pagos', 'select=*&order=fecha.desc&limit=3000']);
      plan.push(['becas', 'select=*&order=creado_el.desc&limit=1000']);
      plan.push(['recordatorios', 'select=*&order=enviado_el.desc&limit=1000']);
      plan.push(['gastos', 'select=*&order=fecha.desc&limit=3000']);
      plan.push(['otros_ingresos', 'select=*&order=fecha.desc&limit=3000']);
      plan.push(['presupuestos', 'select=*']);
      plan.push(['cierres_mensuales', 'select=*&order=periodo.desc&limit=240']);
      plan.push(['fondo_movimientos', 'select=*&order=fecha.desc&limit=3000']);
      plan.push(['eventos', 'select=*&order=fecha.desc&limit=1000']);
      plan.push(['patrocinadores', 'select=*&order=creado_el.desc&limit=1000']);
      plan.push(['viajes', 'select=*&order=fecha_salida.desc&limit=1000']);
      plan.push(['summer_camp', 'select=*&order=creado_el.desc&limit=3000']);
      plan.push(['personal', 'select=*&order=creado_el.desc&limit=1000']);
      plan.push(['implementos', 'select=*&order=creado_el.desc&limit=2000']);
    }
    const pendientesPorTabla = {};
    cola.forEach((q) => { (pendientesPorTabla[q.tabla] = pendientesPorTabla[q.tabla] || new Set()).add(claveFila(q.tabla, q.row)); });

    for (const [tabla, query] of plan) {
      let filas;
      try { filas = await rest('/rest/v1/' + tabla + '?' + query); }
      catch (err) { if (err.status === 401 || err.status === 403) continue; throw err; }
      if (!Array.isArray(filas)) continue;
      const pend = pendientesPorTabla[tabla];
      if (!pend || pend.size === 0) {
        datos[tabla] = filas;
      } else {
        const localesPend = datos[tabla].filter((r) => pend.has(claveFila(tabla, r)));
        datos[tabla] = filas.filter((r) => !pend.has(claveFila(tabla, r))).concat(localesPend);
      }
    }
    guardarDatos();
    // Mantener el perfil propio actualizado
    if (ACX.auth && ACX.auth.perfil) ACX.auth.refrescarPerfilLocal();
  }

  // Estado del indicador de sincronización
  ACX.indSync = {
    pintar(el) {
      if (!el) return;
      const i = info();
      const mapa = {
        ok: ['ok', 'Sincronizado', '●'], pendiente: ['pendiente', i.pendientes + ' pendiente' + (i.pendientes === 1 ? '' : 's'), '●'],
        offline: ['offline', 'Sin conexión', '●'], sync: ['sync', 'Sincronizando…', '●'], error: ['error', 'Error al sincronizar', '●']
      };
      const m = mapa[i.estado] || mapa.ok;
      el.className = 'estado-sync ' + m[0];
      el.innerHTML = '<span class="punto"></span><span class="txt">' + U.esc(m[1]) + '</span>';
      el.title = 'Toca para sincronizar ahora' + (i.ultima ? ' · Última: ' + U.fechaHora(i.ultima) : '');
    }
  };

  ACX.rest = rest;
  ACX.rpc = rpc;
  ACX.store = store;
  ACX.sync = sync;

  window.addEventListener('online', () => { emitir(); sync.ahora(true); });
  window.addEventListener('offline', () => { emitir(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && enLinea()) { emitir(); } });
  setInterval(() => { if (enLinea() && ACX.auth && ACX.auth.sesion() && (cola.length > 0 || estadoSync.estado === 'error')) sync.ahora(true); }, 45000);
})(window.ACX);
