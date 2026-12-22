// AcademyX · Copias de seguridad: copia local (JSON con contraseña), exportar e importar Excel
(function (ACX) {
  'use strict';
  const U = ACX.ui;

  // Definición de hojas/tablas para la copia en Excel
  const TABLAS_EXCEL = [
    { tabla: 'academia', hoja: 'Academia', cols: ['id', 'nombre', 'logo_url', 'ubicacion', 'telefono', 'correo', 'moneda', 'idioma', 'zona_horaria'] },
    { tabla: 'configuracion', hoja: 'Configuracion', cols: ['clave', 'valor'], json: ['valor'] },
    { tabla: 'categorias', hoja: 'Categorias', cols: ['id', 'nombre', 'edad_min', 'edad_max', 'orden', 'activo'], num: ['edad_min', 'edad_max', 'orden'], bool: ['activo'] },
    { tabla: 'metodos_pago', hoja: 'MetodosPago', cols: ['id', 'nombre', 'orden', 'activo'], num: ['orden'], bool: ['activo'] },
    { tabla: 'conceptos_pago', hoja: 'ConceptosPago', cols: ['id', 'nombre', 'monto', 'orden', 'activo'], num: ['monto', 'orden'], bool: ['activo'] },
    { tabla: 'temas', hoja: 'Temas', cols: ['id', 'nombre', 'colores', 'alcance', 'creado_por', 'creado_por_nombre'], json: ['colores'] },
    { tabla: 'perfiles', hoja: 'Usuarios', cols: ['id', 'nombre', 'correo', 'usuario', 'rol', 'categorias', 'activo', 'telefono', 'tema_personal', 'ultimo_acceso'], json: ['categorias', 'tema_personal'], bool: ['activo'] },
    { tabla: 'atletas', hoja: 'Atletas', cols: ['id', 'codigo', 'nombres', 'apellidos', 'genero', 'fecha_nacimiento', 'telefono', 'residencia', 'fecha_ingreso', 'estado', 'categoria_id', 'categoria_manual', 'categoria_automatica', 'categoria_motivo', 'categoria_autorizo', 'categoria_fecha', 'tipo_cuota', 'nombre_padre', 'telefono_padre', 'nombre_madre', 'telefono_madre', 'nombre_tutor', 'telefono_tutor', 'contacto_cobro', 'contacto_cobro_nombre', 'contacto_cobro_telefono', 'sueter_nombre', 'talla', 'dorsal', 'sueter_pagado', 'sueter_precio', 'restriccion_lesion', 'observaciones', 'creado_por', 'creado_por_nombre', 'actualizado_por', 'actualizado_por_nombre', 'creado_el', 'actualizado_el'], num: ['sueter_precio'], bool: ['categoria_manual', 'sueter_pagado'] },
    { tabla: 'atletas_salud', hoja: 'Salud', cols: ['atleta_id', 'cedula', 'tipo_sangre', 'enfermedad', 'operacion', 'seguro_vida', 'talla', 'notas', 'actualizado_por_nombre'] },
    { tabla: 'atletas_pausas', hoja: 'Pausas', cols: ['id', 'atleta_id', 'atleta_codigo', 'atleta_nombre', 'tipo', 'desde', 'hasta', 'motivo', 'autorizo', 'revisado', 'creado_por', 'creado_por_nombre'], bool: ['revisado'] },
    { tabla: 'atletas_duplicados', hoja: 'Duplicados', cols: ['id', 'atleta_a', 'atleta_b', 'estado', 'nota', 'decidido_por_nombre'] },
    { tabla: 'auditoria', hoja: 'Auditoria', cols: ['id', 'fecha', 'usuario_id', 'usuario_nombre', 'modulo', 'registro_id', 'accion', 'detalle', 'valor_anterior', 'valor_nuevo', 'motivo', 'autorizo', 'sensible'], json: ['valor_anterior', 'valor_nuevo'], bool: ['sensible'] },
    { tabla: 'copias', hoja: 'Copias', cols: ['id', 'fecha', 'tipo', 'formato', 'tamanio', 'quien', 'notas'], num: ['tamanio'] },
    { tabla: 'pagos', hoja: 'Pagos', cols: ['id', 'numero', 'serie', 'es_personalizado', 'atleta_id', 'atleta_codigo', 'atleta_nombre', 'concepto', 'periodo', 'anio', 'mes', 'monto', 'metodo', 'fecha', 'recibido_por', 'observaciones', 'estado', 'anulado_motivo', 'anulado_por', 'anulado_el', 'titulo', 'nombre_paga', 'firma', 'creado_por', 'creado_por_nombre'], num: ['anio', 'mes', 'monto'], bool: ['es_personalizado'] },
    { tabla: 'becas', hoja: 'Becas', cols: ['id', 'atleta_id', 'atleta_codigo', 'atleta_nombre', 'temporada', 'cubre_mensualidad', 'cubre_anualidad', 'fecha_autorizacion', 'autorizo', 'inicio', 'vencimiento', 'estado', 'motivo_retiro', 'renueva_de', 'observaciones', 'creado_por', 'creado_por_nombre'], num: ['temporada'], bool: ['cubre_mensualidad', 'cubre_anualidad'] },
    { tabla: 'recordatorios', hoja: 'Recordatorios', cols: ['id', 'atleta_id', 'atleta_codigo', 'atleta_nombre', 'tipo', 'periodo', 'concepto', 'monto', 'telefono', 'mensaje', 'enviado_el', 'usuario_nombre'], num: ['monto'] },
    { tabla: 'gastos', hoja: 'Gastos', cols: ['id', 'fecha', 'categoria', 'descripcion', 'monto', 'metodo', 'nota', 'estado', 'anulado_motivo', 'anulado_por', 'anulado_el', 'creado_por', 'creado_por_nombre'], num: ['monto'] },
    { tabla: 'otros_ingresos', hoja: 'OtrosIngresos', cols: ['id', 'fecha', 'tipo', 'descripcion', 'monto', 'metodo', 'recibido_por', 'nota', 'estado', 'anulado_motivo', 'anulado_por', 'anulado_el', 'creado_por', 'creado_por_nombre'], num: ['monto'] },
    { tabla: 'presupuestos', hoja: 'Presupuestos', cols: ['id', 'anio', 'tipo', 'categoria', 'monto_mensual', 'creado_por', 'creado_por_nombre'], num: ['anio', 'monto_mensual'] },
    { tabla: 'cierres_mensuales', hoja: 'CierresMensuales', cols: ['id', 'periodo', 'estado', 'total_cuotas', 'total_otros_ingresos', 'total_ingresos', 'total_gastos', 'resultado', 'presupuesto_gastos', 'presupuesto_ingresos', 'detalle', 'cerrado_por', 'cerrado_por_nombre', 'cerrado_el', 'reabierto_motivo', 'reabierto_por', 'reabierto_el'], num: ['total_cuotas', 'total_otros_ingresos', 'total_ingresos', 'total_gastos', 'resultado', 'presupuesto_gastos', 'presupuesto_ingresos'], json: ['detalle'] },
    { tabla: 'temporadas', hoja: 'Temporadas', cols: ['id', 'anio', 'nombre', 'inicio', 'fin', 'estado', 'objetivo', 'creado_por', 'creado_por_nombre'], num: ['anio'] },
    { tabla: 'temporada_fases', hoja: 'TemporadaFases', cols: ['id', 'temporada_id', 'nombre', 'desde', 'hasta', 'nota', 'orden'], num: ['orden'] },
    { tabla: 'horarios_entrenamiento', hoja: 'HorariosEntrenamiento', cols: ['id', 'temporada_id', 'categoria_id', 'dia_semana', 'hora_inicio', 'hora_fin', 'lugar', 'activo'], num: ['dia_semana'], bool: ['activo'] },
    { tabla: 'entrenamientos', hoja: 'Entrenamientos', cols: ['id', 'temporada_id', 'categoria_id', 'fecha', 'hora_inicio', 'hora_fin', 'lugar', 'fase', 'contenido', 'entrenador_nombre', 'estado', 'motivo_cancelacion', 'notas', 'creado_por_nombre'] },
    { tabla: 'asistencias', hoja: 'Asistencias', cols: ['id', 'entrenamiento_id', 'atleta_id', 'atleta_codigo', 'atleta_nombre', 'categoria_id', 'fecha', 'estado', 'motivo', 'registrado_por_nombre'] },
    { tabla: 'evaluaciones', hoja: 'Evaluaciones', cols: ['id', 'temporada_id', 'atleta_id', 'atleta_codigo', 'atleta_nombre', 'categoria_id', 'fecha', 'posicion', 'nivel', 'fundamentos', 'pruebas', 'comentario', 'fortalezas', 'plan', 'evaluador_nombre'], json: ['fundamentos', 'pruebas'] },
    { tabla: 'partidos', hoja: 'Partidos', cols: ['id', 'temporada_id', 'categoria_id', 'fecha', 'hora', 'rival', 'torneo', 'condicion', 'lugar', 'estado', 'sets_favor', 'sets_contra', 'parciales', 'motivo_suspension', 'notas', 'creado_por_nombre'], num: ['sets_favor', 'sets_contra'] },
    { tabla: 'partido_atletas', hoja: 'PartidoAtletas', cols: ['id', 'partido_id', 'atleta_id', 'atleta_codigo', 'atleta_nombre', 'categoria_id', 'convocada', 'puntos', 'saques', 'aces', 'ataques', 'bloqueos', 'defensas', 'errores'], num: ['puntos', 'saques', 'aces', 'ataques', 'bloqueos', 'defensas', 'errores'], bool: ['convocada'] },
    { tabla: 'fondo_movimientos', hoja: 'FondoEmergencia', cols: ['id', 'fecha', 'tipo', 'monto', 'motivo', 'nota', 'creado_por_nombre'], num: ['monto'] },
    { tabla: 'eventos', hoja: 'Eventos', cols: ['id', 'nombre', 'tipo', 'fecha', 'fecha_fin', 'lugar', 'categoria_id', 'descripcion', 'presupuesto', 'responsable', 'estado', 'creado_por_nombre'], num: ['presupuesto'] },
    { tabla: 'patrocinadores', hoja: 'Patrocinadores', cols: ['id', 'nombre', 'contacto', 'telefono', 'correo', 'tipo_aporte', 'monto', 'descripcion', 'inicio', 'vencimiento', 'estado', 'notas', 'creado_por_nombre'], num: ['monto'] },
    { tabla: 'viajes', hoja: 'Viajes', cols: ['id', 'nombre', 'destino', 'fecha_salida', 'fecha_regreso', 'categoria_id', 'transporte', 'costo_por_atleta', 'descripcion', 'estado', 'notas', 'creado_por_nombre'], num: ['costo_por_atleta'] },
    { tabla: 'summer_camp', hoja: 'SummerCamp', cols: ['id', 'nombre', 'edad', 'contacto', 'telefono', 'periodo', 'monto', 'pagado', 'estado', 'notas', 'creado_por_nombre'], num: ['edad', 'monto', 'pagado'] },
    { tabla: 'personal', hoja: 'Personal', cols: ['id', 'nombre', 'cedula', 'cargo', 'telefono', 'correo', 'fecha_ingreso', 'honorario', 'estado', 'notas', 'creado_por_nombre'], num: ['honorario'] },
    { tabla: 'implementos', hoja: 'Implementos', cols: ['id', 'nombre', 'tipo', 'cantidad', 'estado', 'ubicacion', 'fecha_compra', 'costo', 'notas', 'creado_por_nombre'], num: ['cantidad', 'costo'] }
  ];

  function nombreArchivo(prefijo, ext) {
    const d = new Date(); const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16).replace(/[-:T]/g, '');
    return prefijo + '_' + z + '.' + ext;
  }

  function descargar(nombre, contenido, tipoMime) {
    const blob = contenido instanceof Uint8Array ? new Blob([contenido], { type: tipoMime }) : new Blob([contenido], { type: tipoMime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 800);
    return blob.size;
  }

  function registrarCopia(tipo, formato, tamanio, notas) {
    const p = ACX.auth.perfil() || {};
    const ahora = new Date().toISOString();
    try { localStorage.setItem('acx_ultima_copia', ahora); } catch (e) { /* sin espacio */ }
    ACX.store.put('copias', { id: U.uuid(), fecha: ahora, tipo, formato, tamanio: Math.round(tamanio || 0), quien: p.nombre || '', notas: notas || null }, 'upsert');
    ACX.auditoria.registrar({ modulo: 'copias', accion: 'copia', detalle: 'Se creó copia de seguridad (' + formato + ')', motivo: notas || null });
  }

  // ---------- Cifrado (contraseña) ----------
  const b64 = (buf) => btoa(String.fromCharCode.apply(null, new Uint8Array(buf)));
  const deb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function derivar(pass, salt) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function cifrar(texto, pass) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await derivar(pass, salt);
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(texto));
    return JSON.stringify({ formato: 'acx-cifrado', v: 1, salt: b64(salt), iv: b64(iv), data: b64(data) });
  }
  async function descifrar(env, pass) {
    const key = await derivar(pass, deb64(env.salt));
    const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deb64(env.iv) }, key, deb64(env.data));
    return new TextDecoder().decode(data);
  }

  // ---------- Datos completos (JSON) ----------
  function datosCompletos() {
    const o = {};
    ACX.store.TABLAS.forEach((t) => { o[t] = ACX.store.tabla(t); });
    return o;
  }

  async function exportarJSON() {
    const paquete = { meta: { app: 'AcademyX', version: ACX_CONFIG.VERSION, fecha: new Date().toISOString(), tipo: 'copia_completa', academia: (ACX.store.academia() || {}).nombre || '' }, datos: datosCompletos() };
    let texto = JSON.stringify(paquete);
    const pass = ACX.store.config('seguridad.password_copias', null);
    let nombre = nombreArchivo('AcademyX_copia', 'json');
    if (pass) { texto = await cifrar(texto, pass); nombre = nombreArchivo('AcademyX_copia-protegida', 'json'); }
    const tam = descargar(nombre, texto, 'application/json');
    registrarCopia(pass ? 'Copia local (con contraseña)' : 'Copia local', 'json', tam);
    U.toast('Copia guardada en tu dispositivo');
    pintarHistorial();
  }

  function exportarExcel() {
    const hojas = [];
    hojas.push({ nombre: 'Informacion', filas: [['App', 'AcademyX'], ['Versión', ACX_CONFIG.VERSION], ['Fecha', new Date().toLocaleString('es-PA')], ['Tipo', 'Copia de seguridad'], ['Nota', 'Solo para respaldo. El uso diario es en la app.']] });
    TABLAS_EXCEL.forEach((def) => {
      const filas = [def.cols.slice()];
      ACX.store.tabla(def.tabla).forEach((r) => {
        filas.push(def.cols.map((c) => {
          let v = r[c];
          if (v === null || v === undefined) return '';
          if ((def.json || []).includes(c)) return JSON.stringify(v);
          if ((def.bool || []).includes(c)) return v ? 'TRUE' : 'FALSE';
          if (v instanceof Date) return v.toISOString();
          return v;
        }));
      });
      hojas.push({ nombre: def.hoja, filas });
    });
    const libro = ACX.xlsx.crearLibro(hojas);
    const nombre = nombreArchivo('AcademyX_copia', 'xlsx');
    const tam = descargar(nombre, libro, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    registrarCopia('Copia en Excel', 'xlsx', tam);
    U.toast('Copia en Excel guardada en tu dispositivo');
    pintarHistorial();
  }

  // ---------- Importar (vista previa y confirmación) ----------
  async function importarArchivo(file) {
    if (!file) return;
    const nombre = (file.name || '').toLowerCase();
    let datosImport = null, origen = '';
    try {
      if (nombre.endsWith('.json')) {
        let texto = await file.text();
        let obj;
        try { obj = JSON.parse(texto); } catch (e) { throw new Error('El archivo JSON no es válido.'); }
        if (obj && obj.formato === 'acx-cifrado') {
          const pass = await U.pedirTexto({ titulo: 'Copia protegida', etiqueta: 'Escribe la contraseña de la copia', tipo: 'password', requerido: true });
          if (pass === null) return;
          try { texto = await descifrar(obj, pass); } catch (e) { throw new Error('Contraseña incorrecta o archivo dañado.'); }
          obj = JSON.parse(texto);
        }
        if (!obj || !obj.datos || typeof obj.datos !== 'object') throw new Error('El archivo no es una copia de AcademyX.');
        datosImport = {};
        ACX.store.TABLAS.forEach((t) => { if (Array.isArray(obj.datos[t])) datosImport[t] = obj.datos[t]; });
        origen = 'Copia local (JSON)';
      } else if (nombre.endsWith('.xlsx')) {
        const buffer = new Uint8Array(await file.arrayBuffer());
        const libro = await ACX.xlsx.leerLibro(buffer);
        datosImport = {};
        TABLAS_EXCEL.forEach((def) => {
          const hoja = libro[def.hoja]; if (!hoja || !hoja.length) return;
          const cab = (hoja[0] || []).map((x) => String(x || '').trim());
          const filas = [];
          for (let i = 1; i < hoja.length; i++) {
            const f = hoja[i]; if (!f || !f.length) continue;
            const row = {};
            def.cols.forEach((c) => {
              const idx = cab.indexOf(c); if (idx < 0) return;
              let v = f[idx];
              if (v === undefined || v === null || v === '') { row[c] = null; return; }
              if ((def.json || []).includes(c)) { try { row[c] = JSON.parse(v); } catch (e) { row[c] = null; } return; }
              if ((def.bool || []).includes(c)) { row[c] = (v === 'TRUE' || v === true || v === 1); return; }
              if ((def.num || []).includes(c)) { const n = Number(v); row[c] = isNaN(n) ? null : n; return; }
              row[c] = v;
            });
            if (row[ACX.store.pk(def.tabla)]) filas.push(row);
          }
          datosImport[def.tabla] = filas;
        });
        origen = 'Copia en Excel';
      } else {
        throw new Error('Solo se puede importar una copia en Excel (.xlsx) o una copia local (.json) hecha por la app.');
      }
    } catch (err) {
      U.toast(err.message || 'No se pudo leer el archivo', 'error');
      return;
    }

    const tablas = Object.keys(datosImport);
    const totalFilas = tablas.reduce((s, t) => s + (datosImport[t] || []).length, 0);
    if (!totalFilas && !tablas.includes('academia')) { U.toast('La copia no tiene datos para restaurar', 'error'); return; }
    const nombreTabla = { academia: 'Academia', configuracion: 'Configuración', categorias: 'Categorías', metodos_pago: 'Métodos de pago', conceptos_pago: 'Conceptos de pago', temas: 'Temas', perfiles: 'Usuarios', atletas: 'Atletas', atletas_salud: 'Salud', atletas_pausas: 'Pausas y bajas', atletas_duplicados: 'Duplicadas', auditoria: 'Auditoría', copias: 'Historial de copias', pagos: 'Pagos y recibos', becas: 'Becas', recordatorios: 'Recordatorios', gastos: 'Gastos', otros_ingresos: 'Otros ingresos', presupuestos: 'Presupuesto', cierres_mensuales: 'Cierres mensuales', temporadas: 'Temporadas', temporada_fases: 'Fases de temporada', horarios_entrenamiento: 'Horarios de entrenamiento', entrenamientos: 'Entrenamientos', asistencias: 'Asistencia', evaluaciones: 'Evaluaciones', partidos: 'Partidos', partido_atletas: 'Convocatoria y estadísticas', fondo_movimientos: 'Fondo de emergencia', eventos: 'Eventos', patrocinadores: 'Patrocinadores', viajes: 'Viajes', summer_camp: 'Summer Camp', personal: 'Personal', implementos: 'Implementos' };
    const resumen = '<div class="alerta alerta-aviso"><strong>Vista previa.</strong> Esto es lo que se va a restaurar desde ' + U.esc(origen) + ':</div>' +
      '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Datos</th><th class="texto-derecha">Registros</th></tr></thead><tbody>' +
      tablas.map((t) => '<tr><td>' + U.esc(nombreTabla[t] || t) + '</td><td class="texto-derecha">' + (datosImport[t] || []).length + '</td></tr>').join('') + '</tbody></table></div>' +
      '<p class="ayuda mt-1">Al confirmar, los datos actuales de esas secciones se reemplazarán por los de la copia. Las cuentas y contraseñas de acceso no cambian.</p>';
    U.modal({
      titulo: 'Restaurar copia de seguridad', html: resumen, ancha: true,
      pie: [{ texto: 'Cancelar' }, { texto: 'Restaurar y reemplazar', clase: 'btn-peligro', onClick: async () => {
        // Combinar: lo importado reemplaza solo las tablas presentes; las demás se conservan
        const combinado = {};
        ACX.store.TABLAS.forEach((t) => { combinado[t] = Object.prototype.hasOwnProperty.call(datosImport, t) ? datosImport[t] : ACX.store.tabla(t); });
        // Nunca reemplazar perfiles por datos parciales sin rol
        if (combinado.perfiles && combinado.perfiles.length && !combinado.perfiles.some((p) => p.rol === 'admin')) combinado.perfiles = ACX.store.tabla('perfiles');
        ACX.store.reemplazarTodo(combinado);
        ACX.auditoria.registrar({ modulo: 'copias', accion: 'restaurar', detalle: 'Se restauró una copia (' + origen + ') con ' + totalFilas + ' registros' });
        U.toast('Copia restaurada. Sincronizando…');
        ACX.sync.ahora(true);
        pintarHistorial();
      } }]
    });
  }

  // ---------- Historial ----------
  function pintarHistorial() {
    const cont = U.qs('#copias-historial');
    if (!cont) return;
    const filas = ACX.store.tabla('copias').slice().sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))).slice(0, 30);
    const ultima = (() => { try { return localStorage.getItem('acx_ultima_copia'); } catch (e) { return null; } })();
    const aviso = U.qs('#copias-aviso');
    if (aviso) {
      if (!ultima) aviso.innerHTML = '<div class="alerta alerta-aviso">Todavía no se ha hecho ninguna copia en este dispositivo. Se recomienda una copia cada 30 días.</div>';
      else {
        const dias = Math.floor((Date.now() - new Date(ultima).getTime()) / 86400000);
        aviso.innerHTML = dias > 30 ? '<div class="alerta alerta-aviso">Han pasado ' + dias + ' días desde tu última copia. Haz una copia pronto.</div>' : '<div class="alerta alerta-exito">✓ Última copia: hace ' + (dias === 0 ? 'menos de 1 día' : dias + ' día' + (dias === 1 ? '' : 's')) + '.</div>';
      }
    }
    if (!filas.length) { cont.innerHTML = '<div class="vacio"><p>Aún no hay copias registradas.</p></div>'; return; }
    cont.innerHTML = '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Fecha</th><th>Tipo</th><th>Formato</th><th>Quién</th><th>Tamaño</th></tr></thead><tbody>' +
      filas.map((c) => '<tr><td style="white-space:nowrap">' + U.esc(U.fechaHora(c.fecha)) + '</td><td>' + U.esc(c.tipo || '') + '</td><td>' + U.esc(String(c.formato || '').toUpperCase()) + '</td><td>' + U.esc(c.quien || '') + '</td><td>' + (c.tamanio ? Math.max(1, Math.round(c.tamanio / 1024)) + ' KB' : '—') + '</td></tr>').join('') + '</tbody></table></div>';
  }

  function iniciar() {
    U.qs('#btn-exportar-json').addEventListener('click', exportarJSON);
    U.qs('#btn-exportar-excel').addEventListener('click', exportarExcel);
    const input = U.qs('#archivo-importar');
    U.qs('#btn-importar').addEventListener('click', () => input.click());
    input.addEventListener('change', async () => { const f = input.files[0]; input.value = ''; await importarArchivo(f); pintarHistorial(); });
    const pass = ACX.store.config('seguridad.password_copias', null);
    U.qs('#copias-contrasena').textContent = pass ? 'Las copias locales (JSON) se guardarán protegidas con la contraseña que definiste en Configuración → Seguridad.' : 'Puedes definir una contraseña para las copias en Configuración → Seguridad.';
    pintarHistorial();
    window.addEventListener('acx:sync', U.debounce(pintarHistorial, 500));
  }

  ACX.respaldo = { iniciar, exportarJSON, exportarExcel, importarArchivo, TABLAS_EXCEL };
})(window.ACX);
