// AcademyX · Configuración: academia, reglas, categorías, precios y listas (la app arranca vacía)
(function (ACX) {
  'use strict';
  const U = ACX.ui;

  const RECORDATORIOS_DEF = {
    antes: 'Hola, le recordamos que la cuota de {nombre} en Palmira Volleyball ($ {monto}) vence el {fecha}. ¡Gracias por su apoyo!',
    hoy: 'Hola, hoy vence la cuota de {nombre} en Palmira Volleyball ($ {monto}). ¡Gracias por su apoyo!',
    despues: 'Hola, la cuota de {nombre} en Palmira Volleyball tiene un saldo pendiente de $ {monto}. Si ya pagó, por favor envíenos el comprobante. ¡Gracias!'
  };
  const LISTAS_DEF = {
    tipos_pausa: ['Retiro o baja', 'Suspensión temporal', 'Pausa por lesión', 'Pausa por estudios o viaje', 'Otra'],
    categorias_gasto: ['Cancha', 'Entrenadores', 'Transporte', 'Equipamiento', 'Torneos', 'Uniformes', 'Administración'],
    tipos_ingreso: ['Evento', 'Inscripción', 'Aporte o contribución', 'Otro autorizado'],
    posiciones: ['Colocadora', 'Atacante', 'Central', 'Opuesta', 'Líbero'],
    niveles: ['Principiante', 'Intermedio', 'Avanzado', 'Competitivo'],
    fases: ['Pretemporada', 'Preparación física', 'Preparación técnica', 'Competición', 'Recuperación'],
    fundamentos: ['Saque', 'Recepción', 'Colocación', 'Ataque', 'Bloqueo', 'Defensa', 'Preparación física', 'Táctica']
  };
  const UNIDADES_DEF = { velocidad: 'segundos', salto_vertical: 'cm', resistencia: 'pts', agilidad: 'segundos', fuerza: 'lbs', coordinacion: 'pts' };

  const num = (v) => (v === '' || v === null || v === undefined ? null : Number(v));
  const val = (id, def) => (ACX.store.config(id, def) === undefined || ACX.store.config(id, def) === null ? def : ACX.store.config(id, def));

  // ---------- Secciones de Configuración ----------
  function iniciar() {
    const cont = U.qs('#config-contenido');
    pintar(cont);
  }

  async function guardarConfig(claves, detalle) {
    Object.keys(claves).forEach((k) => ACX.store.setConfig(k, claves[k]));
    ACX.auditoria.registrar({ modulo: 'configuracion', accion: 'configurar', detalle: detalle });
  }

  function pintar(cont) {
    const admin = ACX.permisos.esAdmin();
    if (!admin) { cont.innerHTML = '<div class="vacio"><h3>Solo administradores</h3></div>'; return; }
    const ac = ACX.store.academia() || {};
    const control = ACX.store.config('control', {}) || {};
    const cobros = ACX.store.config('cobros', {}) || {};
    const uniforme = ACX.store.config('uniforme', {}) || {};
    const sum = ACX.store.config('summer_camp', {}) || {};
    const fondo = ACX.store.config('fondo', {}) || {};
    const evalC = ACX.store.config('evaluaciones', {}) || {};
    const unidades = Object.assign({}, UNIDADES_DEF, ACX.store.config('pruebas_unidades', {}) || {});
    const pagos = ACX.store.config('pagos', {}) || {};
    const rec = Object.assign({}, RECORDATORIOS_DEF, ACX.store.config('recordatorios', {}) || {});
    const seg = ACX.store.config('seguridad', {}) || {};
    const listas = {};
    Object.keys(LISTAS_DEF).forEach((k) => { const v = ACX.store.config('listas.' + k, null); listas[k] = Array.isArray(v) ? v : LISTAS_DEF[k]; });

    const inp = (id, etiqueta, valor, tipo, ph) => '<div class="campo-grupo"><label for="' + id + '">' + U.esc(etiqueta) + '</label><input class="campo" id="' + id + '" type="' + (tipo || 'text') + '" value="' + U.esc(valor === null || valor === undefined ? '' : valor) + '" placeholder="' + U.esc(ph || 'Por definir') + '"></div>';

    cont.innerHTML =
      '<div class="pestanas" id="cfg-tabs">' +
      [['academia', 'Academia'], ['control', 'Control'], ['cobros', 'Cobros'], ['categorias', 'Categorías'], ['pagos', 'Pagos y conceptos'], ['uniformes', 'Uniforme y otros'], ['listas', 'Listas'], ['recordatorios', 'Recordatorios'], ['seguridad', 'Seguridad']]
        .map(([k, t], i) => '<button class="pestana' + (i === 0 ? ' activa' : '') + '" data-cfg="' + k + '">' + t + '</button>').join('') + '</div>' +
      '<div id="cfg-seccion"></div>';

    const sec = U.qs('#cfg-seccion');
    function abrir(k) {
      U.qsa('[data-cfg]', cont).forEach((b) => b.classList.toggle('activa', b.dataset.cfg === k));
      if (k === 'academia') {
        sec.innerHTML = '<div class="tarjeta"><h2>Datos de la academia</h2>' +
          '<div class="rejilla-campos">' + inp('ac_nombre', 'Nombre de la academia', ac.nombre) + inp('ac_ubicacion', 'Ubicación', ac.ubicacion) +
          inp('ac_telefono', 'Teléfono', ac.telefono, 'tel') + inp('ac_correo', 'Correo', ac.correo, 'email') +
          inp('ac_moneda', 'Moneda', ac.moneda || 'USD') + inp('ac_idioma', 'Idioma', ac.idioma || 'es') + inp('ac_zona', 'Zona horaria', ac.zona_horaria || 'America/Panama') +
          '</div><button class="btn btn-primario" id="ac-guardar">Guardar academia</button></div>';
        U.qs('#ac-guardar', sec).addEventListener('click', async () => {
          const datos = { nombre: U.qs('#ac_nombre').value.trim(), ubicacion: U.qs('#ac_ubicacion').value.trim(), telefono: U.qs('#ac_telefono').value.trim(), correo: U.qs('#ac_correo').value.trim(), moneda: (U.qs('#ac_moneda').value.trim() || 'USD').toUpperCase(), idioma: U.qs('#ac_idioma').value.trim() || 'es', zona_horaria: U.qs('#ac_zona').value.trim() || 'America/Panama' };
          ACX.store.guardarAcademia(datos);
          ACX.auditoria.registrar({ modulo: 'academia', accion: 'configurar', detalle: 'Se actualizaron los datos de la academia' });
          U.toast('Academia guardada');
        });
      }
      if (k === 'control') {
        sec.innerHTML = '<div class="tarjeta"><h2>Control de fechas</h2><p class="sec">Todo es editable. Lo que no definas queda como "Por definir".</p>' +
          '<div class="rejilla-campos">' + inp('ct_anio', 'Año de control', control.anio_control, 'number', 'Ej.: 2026') +
          inp('ct_corte', 'Fecha de corte para calcular la edad', control.fecha_corte_edad, 'date', 'Si está vacía se usa la fecha de hoy') +
          inp('ct_desde', 'Control de pagos desde', control.control_pagos_desde, 'date', 'Los períodos anteriores no cuentan como atraso') +
          '</div><button class="btn btn-primario" id="ct-guardar">Guardar control</button></div>';
        U.qs('#ct-guardar', sec).addEventListener('click', async () => {
          await guardarConfig({ control: { anio_control: num(U.qs('#ct_anio').value), fecha_corte_edad: U.qs('#ct_corte').value || null, control_pagos_desde: U.qs('#ct_desde').value || null } }, 'Se actualizó el control de fechas');
          U.toast('Control guardado');
        });
      }
      if (k === 'cobros') {
        sec.innerHTML = '<div class="tarjeta"><h2>Precios y reglas de cobro</h2>' +
          '<div class="rejilla-campos">' + inp('co_mens', 'Mensualidad (USD)', cobros.mensualidad, 'number') + inp('co_quin', 'Quincena (USD)', cobros.quincena, 'number') + inp('co_anual', 'Anualidad (USD)', cobros.anualidad, 'number') +
          inp('co_dias', 'Días de vencimiento (separados por coma)', (cobros.dias_vencimiento || [15, 30]).join(', '), 'text', '15, 30') +
          inp('co_tol', 'Tolerancia en días antes de contar atraso', cobros.tolerancia_dias, 'number') + inp('co_gracia', 'Días de gracia de la anualidad', cobros.gracia_anualidad_dias, 'number') +
          inp('co_bloq', 'Períodos atrasados que bloquean la asistencia', cobros.periodos_bloqueo, 'number') + inp('co_rec', 'Días antes para recordar', cobros.dias_antes_recordatorio, 'number') +
          '</div><div class="fila envuelve mb-2" style="gap:14px"><label class="check"><input type="checkbox" id="co_ab_anual"' + (cobros.permitir_abonos_anualidad !== false ? ' checked' : '') + '> Permitir abonos en anualidad</label>' +
          '<label class="check"><input type="checkbox" id="co_ab_unif"' + (cobros.permitir_abonos_uniforme !== false ? ' checked' : '') + '> Permitir abonos en uniforme</label></div>' +
          '<button class="btn btn-primario" id="co-guardar">Guardar cobros</button></div>';
        U.qs('#co-guardar', sec).addEventListener('click', async () => {
          const dias = U.qs('#co_dias').value.split(',').map((x) => Number(x.trim())).filter((x) => x >= 1 && x <= 31);
          await guardarConfig({ cobros: {
            mensualidad: num(U.qs('#co_mens').value), quincena: num(U.qs('#co_quin').value), anualidad: num(U.qs('#co_anual').value),
            dias_vencimiento: dias.length ? dias : [15, 30], tolerancia_dias: num(U.qs('#co_tol').value), gracia_anualidad_dias: num(U.qs('#co_gracia').value),
            periodos_bloqueo: num(U.qs('#co_bloq').value), dias_antes_recordatorio: num(U.qs('#co_rec').value),
            permitir_abonos_anualidad: U.qs('#co_ab_anual').checked, permitir_abonos_uniforme: U.qs('#co_ab_unif').checked
          } }, 'Se actualizaron los precios y reglas de cobro');
          U.toast('Cobros guardados');
        });
      }
      if (k === 'categorias') { pintarCategorias(sec); }
      if (k === 'pagos') {
        sec.innerHTML = '<div class="tarjeta mb-2"><h2>Métodos de pago</h2><p class="sec">Ej.: Efectivo, Yappy personal, ACH. La app no precarga ninguno.</p><div id="cfg-metodos"></div></div>' +
          '<div class="tarjeta"><h2>Conceptos de pago y precios</h2><p class="sec">Ej.: Mensualidad, Quincena 1, Quincena 2, Anualidad, Uniforme, Inscripción. El precio lo defines tú.</p><div id="cfg-conceptos"></div></div>';
        pintarListaSimple(U.qs('#cfg-metodos', sec), 'metodos_pago', ['nombre'], 'nombre', 'método de pago');
        pintarConceptos(U.qs('#cfg-conceptos', sec));
      }
      if (k === 'uniformes') {
        const unid = ['velocidad', 'salto_vertical', 'resistencia', 'agilidad', 'fuerza', 'coordinacion'];
        sec.innerHTML = '<div class="tarjeta mb-2"><h2>Uniforme</h2><div class="rejilla-campos">' + inp('un_precio', 'Precio del uniforme (USD)', uniforme.precio, 'number') + inp('un_tallas', 'Tallas (separadas por coma)', (uniforme.tallas || []).join(', '), 'text', 'Ej.: XS, S, M, L') + '</div><label class="check mb-2"><input type="checkbox" id="un_dorsal"' + (uniforme.controlar_dorsal_repetido !== false ? ' checked' : '') + '> Avisar dorsal repetido en la misma categoría</label><br><button class="btn btn-primario" id="un-guardar">Guardar uniforme</button></div>' +
          '<div class="tarjeta mb-2"><h2>Summer Camp</h2><div class="rejilla-campos">' + inp('sc_monto', 'Monto por participante (USD)', sum.monto, 'number') + inp('sc_meses', 'Meses incluidos', sum.meses_incluidos, 'number') + '</div><button class="btn btn-primario" id="sc-guardar">Guardar Summer Camp</button></div>' +
          '<div class="tarjeta mb-2"><h2>Fondo de emergencia</h2><div class="rejilla-campos">' + inp('fo_meta', 'Meta (USD)', fondo.meta, 'number') + inp('fo_regla', 'Regla de autorización de retiros', fondo.regla_retiros) + '</div><button class="btn btn-primario" id="fo-guardar">Guardar fondo</button></div>' +
          '<div class="tarjeta mb-2"><h2>Evaluaciones y pruebas físicas</h2><div class="rejilla-campos">' + inp('ev_meses', 'Meses entre evaluaciones', evalC.meses_entre_evaluaciones, 'number') + inp('ev_freq', 'Frecuencia de la evaluación física (meses)', evalC.frecuencia_prueba_fisica, 'number') + '</div>' +
          '<div class="rejilla-campos">' + unid.map((u) => inp('ud_' + u, 'Unidad: ' + u.replace('_', ' '), unidades[u])).join('') + '</div><button class="btn btn-primario" id="ev-guardar">Guardar evaluaciones</button></div>';
        U.qs('#un-guardar', sec).addEventListener('click', async () => {
          await guardarConfig({ uniforme: { precio: num(U.qs('#un_precio').value), tallas: U.qs('#un_tallas').value.split(',').map((x) => x.trim()).filter(Boolean), controlar_dorsal_repetido: U.qs('#un_dorsal').checked } }, 'Se actualizó la configuración del uniforme'); U.toast('Uniforme guardado');
        });
        U.qs('#sc-guardar', sec).addEventListener('click', async () => {
          await guardarConfig({ summer_camp: { monto: num(U.qs('#sc_monto').value), meses_incluidos: num(U.qs('#sc_meses').value) } }, 'Se actualizó Summer Camp'); U.toast('Summer Camp guardado');
        });
        U.qs('#fo-guardar', sec).addEventListener('click', async () => {
          await guardarConfig({ fondo: { meta: num(U.qs('#fo_meta').value), regla_retiros: U.qs('#fo_regla').value.trim() || null } }, 'Se actualizó el fondo de emergencia'); U.toast('Fondo guardado');
        });
        U.qs('#ev-guardar', sec).addEventListener('click', async () => {
          const ud = {}; unid.forEach((u) => { ud[u] = U.qs('#ud_' + u).value.trim() || UNIDADES_DEF[u]; });
          await guardarConfig({ evaluaciones: { meses_entre_evaluaciones: num(U.qs('#ev_meses').value), frecuencia_prueba_fisica: num(U.qs('#ev_freq').value) }, pruebas_unidades: ud }, 'Se actualizaron evaluaciones y unidades de pruebas físicas'); U.toast('Evaluaciones guardadas');
        });
      }
      if (k === 'listas') {
        sec.innerHTML = '<div class="tarjeta"><h2>Listas editables</h2><p class="sec">Escribe un elemento por línea. Se usarán en formularios y filtros.</p>' +
          Object.keys(LISTAS_DEF).map((lk) => '<div class="campo-grupo"><label>' + U.esc({ tipos_pausa: 'Tipos de pausa o baja', categorias_gasto: 'Categorías de gasto', tipos_ingreso: 'Tipos de otros ingresos', posiciones: 'Posiciones', niveles: 'Niveles de evaluación', fases: 'Fases del plan anual', fundamentos: 'Fundamentos (ejercicios)' }[lk]) + '</label><textarea class="campo" id="ls_' + lk + '">' + U.esc(listas[lk].join('\n')) + '</textarea></div>').join('') +
          '<button class="btn btn-primario" id="ls-guardar">Guardar listas</button></div>';
        U.qs('#ls-guardar', sec).addEventListener('click', async () => {
          const cfg = {};
          Object.keys(LISTAS_DEF).forEach((lk) => { const arr = U.qs('#ls_' + lk).value.split('\n').map((x) => x.trim()).filter(Boolean); if (arr.length) cfg['listas.' + lk] = arr; });
          await guardarConfig(cfg, 'Se actualizaron las listas editables'); U.toast('Listas guardadas');
        });
      }
      if (k === 'recordatorios') {
        sec.innerHTML = '<div class="tarjeta"><h2>Plantillas de recordatorio (WhatsApp)</h2><p class="sec">Variables disponibles: {nombre}, {monto}, {fecha}.</p>' +
          '<div class="campo-grupo"><label>ANTES del vencimiento</label><textarea class="campo" id="rc_antes">' + U.esc(rec.antes) + '</textarea></div>' +
          '<div class="campo-grupo"><label>HOY (día del vencimiento)</label><textarea class="campo" id="rc_hoy">' + U.esc(rec.hoy) + '</textarea></div>' +
          '<div class="campo-grupo"><label>DESPUÉS (con saldo pendiente)</label><textarea class="campo" id="rc_despues">' + U.esc(rec.despues) + '</textarea></div>' +
          '<button class="btn btn-primario" id="rc-guardar">Guardar plantillas</button></div>';
        U.qs('#rc-guardar', sec).addEventListener('click', async () => {
          await guardarConfig({ recordatorios: { antes: U.qs('#rc_antes').value.trim() || RECORDATORIOS_DEF.antes, hoy: U.qs('#rc_hoy').value.trim() || RECORDATORIOS_DEF.hoy, despues: U.qs('#rc_despues').value.trim() || RECORDATORIOS_DEF.despues } }, 'Se actualizaron las plantillas de recordatorio'); U.toast('Plantillas guardadas');
        });
      }
      if (k === 'seguridad') {
        sec.innerHTML = '<div class="tarjeta"><h2>Seguridad</h2><div class="rejilla-campos">' +
          inp('sg_sesion', 'Cerrar sesión por inactividad (minutos, 0 = desactivado)', seg.tiempo_sesion, 'number', '0') +
          inp('sg_copias', 'Contraseña para copias de seguridad (opcional)', seg.password_copias, 'text', 'Sin contraseña') +
          '</div><p class="ayuda mb-2">Los datos de menores (cédula, salud, contactos) siempre son visibles solo para administradores y se registran en auditoría.</p>' +
          '<button class="btn btn-primario" id="sg-guardar">Guardar seguridad</button></div>';
        U.qs('#sg-guardar', sec).addEventListener('click', async () => {
          await guardarConfig({ seguridad: { tiempo_sesion: num(U.qs('#sg_sesion').value), password_copias: U.qs('#sg_copias').value.trim() || null } }, 'Se actualizó la configuración de seguridad'); U.toast('Seguridad guardada');
        });
      }
    }
    U.qsa('[data-cfg]', cont).forEach((b) => b.addEventListener('click', () => abrir(b.dataset.cfg)));
    abrir('academia');
  }

  // ---------- Categorías ----------
  function pintarCategorias(sec) {
    function lista() {
      const cats = ACX.store.tabla('categorias').slice().sort((a, b) => (a.orden || 0) - (b.orden || 0));
      return cats.length ? '<div class="lista-filas">' + cats.map((c) => '<div class="fila-item"><div class="crece"><strong>' + U.esc(c.nombre) + '</strong><br><small>' + (c.edad_min != null ? c.edad_min + ' a ' + c.edad_max + ' años' : 'Rango por definir') + '</small></div>' +
        '<button class="btn btn-secundario btn-pequeno" data-ecat="' + c.id + '">Editar</button><button class="btn btn-peligro btn-pequeno" data-bcat="' + c.id + '">Quitar</button></div>').join('') + '</div>'
        : '<p class="sec mb-2">Aún no hay categorías. Crea las que usen (por ejemplo Pre Mini, Mini, Juvenil, Mayor) con su rango de edad.</p>';
    }
    sec.innerHTML = '<div class="tarjeta"><h2>Categorías y rangos de edad</h2><p class="sec">La app avisa si dos rangos se traslapan. Sin datos precargados.</p>' +
      '<div id="cat-lista" class="mb-2"></div><button class="btn btn-primario" id="cat-nueva">+ Nueva categoría</button></div>';

    function pintar() {
      const el = U.qs('#cat-lista', sec); el.innerHTML = lista();
      U.qsa('[data-ecat]', el).forEach((b) => b.addEventListener('click', () => editar(b.dataset.ecat)));
      U.qsa('[data-bcat]', el).forEach((b) => b.addEventListener('click', () => quitar(b.dataset.bcat)));
    }
    function editar(id) {
      const c = id ? ACX.store.get('categorias', id) : null;
      U.modal({
        titulo: c ? 'Editar categoría' : 'Nueva categoría',
        html: '<div class="campo-grupo"><label>Nombre *</label><input class="campo" id="ct_nombre" value="' + U.esc(c ? c.nombre : '') + '"></div>' +
          '<div class="rejilla-campos"><div class="campo-grupo"><label>Edad mínima</label><input class="campo" id="ct_min" type="number" value="' + (c && c.edad_min != null ? c.edad_min : '') + '"></div>' +
          '<div class="campo-grupo"><label>Edad máxima</label><input class="campo" id="ct_max" type="number" value="' + (c && c.edad_max != null ? c.edad_max : '') + '"></div>' +
          '<div class="campo-grupo"><label>Orden</label><input class="campo" id="ct_orden" type="number" value="' + (c && c.orden != null ? c.orden : (ACX.store.tabla('categorias').length + 1)) + '"></div></div>',
        pie: [{ texto: 'Cancelar' }, { texto: 'Guardar', clase: 'btn-primario', onClick: (fondo) => {
          const nombre = U.qs('#ct_nombre', fondo).value.trim(); if (!nombre) { U.toast('Escribe el nombre', 'error'); return false; }
          const min = num(U.qs('#ct_min', fondo).value), max = num(U.qs('#ct_max', fondo).value);
          if (min !== null && max !== null && min > max) { U.toast('La edad mínima no puede ser mayor que la máxima', 'error'); return false; }
          const otras = ACX.store.tabla('categorias').filter((x) => x.id !== (c && c.id));
          const traslape = otras.find((x) => min !== null && max !== null && x.edad_min != null && x.edad_max != null && min <= x.edad_max && max >= x.edad_min);
          if (traslape) { U.toast('El rango se traslapa con ' + traslape.nombre + '. Ajusta los rangos.', 'error'); return false; }
          const fila = { id: c ? c.id : U.uuid(), nombre, edad_min: min, edad_max: max, orden: num(U.qs('#ct_orden', fondo).value) || 0, activo: true };
          ACX.store.put('categorias', fila);
          ACX.auditoria.registrar({ modulo: 'configuracion', registro_id: fila.id, accion: c ? 'modificar' : 'crear', detalle: (c ? 'Se editó la categoría ' : 'Se creó la categoría ') + nombre + (min !== null ? ' (' + min + '–' + max + ' años)' : '') });
          U.toast('Categoría guardada'); pintar();
        } }]
      });
    }
    async function quitar(id) {
      const c = ACX.store.get('categorias', id); if (!c) return;
      const enUso = ACX.store.tabla('atletas').filter((a) => String(a.categoria_id) === String(id)).length;
      if (enUso) { U.toast('No se puede quitar: hay ' + enUso + ' atleta(s) en esa categoría', 'error'); return; }
      if (!(await U.confirmar({ titulo: 'Quitar categoría', mensaje: '¿Quitar la categoría "' + c.nombre + '"?', textoSi: 'Quitar', peligro: true }))) return;
      ACX.store.del('categorias', id);
      ACX.auditoria.registrar({ modulo: 'configuracion', registro_id: id, accion: 'eliminar', detalle: 'Se quitó la categoría ' + c.nombre });
      U.toast('Categoría quitada'); pintar();
    }
    U.qs('#cat-nueva', sec).addEventListener('click', () => editar(null));
    pintar();
  }

  // Lista simple (métodos de pago)
  function pintarListaSimple(cont, tabla, _c, _t, singular) {
    function pintar() {
      const filas = ACX.store.tabla(tabla).slice().sort((a, b) => (a.orden || 0) - (b.orden || 0));
      cont.innerHTML = (filas.length ? '<div class="lista-filas mb-2">' + filas.map((f) => '<div class="fila-item"><div class="crece"><strong>' + U.esc(f.nombre) + '</strong></div><button class="btn btn-peligro btn-pequeno" data-quitar="' + f.id + '">Quitar</button></div>').join('') + '</div>' : '<p class="sec mb-2">Aún no hay ' + singular + 's.</p>') +
        '<div class="fila envuelve"><input class="campo crece" id="ls-nuevo-' + tabla + '" placeholder="Nuevo ' + singular + '"><button class="btn btn-primario" id="ls-add-' + tabla + '">Agregar</button></div>';
      U.qs('#ls-add-' + tabla, cont).addEventListener('click', agregar);
      U.qsa('[data-quitar]', cont).forEach((b) => b.addEventListener('click', async () => {
        const f = ACX.store.get(tabla, b.dataset.quitar); if (!f) return;
        if (!(await U.confirmar({ titulo: 'Quitar', mensaje: '¿Quitar "' + f.nombre + '"?', textoSi: 'Quitar', peligro: true }))) return;
        ACX.store.del(tabla, b.dataset.quitar);
        ACX.auditoria.registrar({ modulo: 'configuracion', registro_id: b.dataset.quitar, accion: 'eliminar', detalle: 'Se quitó ' + singular + ' ' + f.nombre });
        pintar();
      }));
    }
    async function agregar() {
      const inp = U.qs('#ls-nuevo-' + tabla, cont); const nombre = inp.value.trim();
      if (!nombre) { U.toast('Escribe el nombre', 'error'); return; }
      if (ACX.store.tabla(tabla).some((x) => U.normalizar(x.nombre) === U.normalizar(nombre))) { U.toast('Ya existe', 'error'); return; }
      const fila = { id: U.uuid(), nombre, orden: ACX.store.tabla(tabla).length + 1, activo: true };
      ACX.store.put(tabla, fila);
      ACX.auditoria.registrar({ modulo: 'configuracion', registro_id: fila.id, accion: 'crear', detalle: 'Se agregó ' + singular + ' ' + nombre });
      inp.value = ''; pintar();
    }
    pintar();
  }

  // Conceptos de pago (con precio)
  function pintarConceptos(cont) {
    function pintar() {
      const filas = ACX.store.tabla('conceptos_pago').slice().sort((a, b) => (a.orden || 0) - (b.orden || 0));
      cont.innerHTML = (filas.length ? '<div class="lista-filas mb-2">' + filas.map((f) => '<div class="fila-item"><div class="crece"><strong>' + U.esc(f.nombre) + '</strong><br><small>' + U.dinero(f.monto) + '</small></div><button class="btn btn-peligro btn-pequeno" data-quitar="' + f.id + '">Quitar</button></div>').join('') + '</div>' : '<p class="sec mb-2">Aún no hay conceptos de pago.</p>') +
        '<div class="fila envuelve"><input class="campo crece" id="cp-nombre" placeholder="Concepto (ej.: Mensualidad)"><input class="campo" id="cp-monto" type="number" placeholder="Precio (USD)" style="max-width:150px"><button class="btn btn-primario" id="cp-add">Agregar</button></div>';
      U.qs('#cp-add', cont).addEventListener('click', async () => {
        const nombre = U.qs('#cp-nombre', cont).value.trim(); if (!nombre) { U.toast('Escribe el concepto', 'error'); return; }
        const fila = { id: U.uuid(), nombre, monto: num(U.qs('#cp-monto', cont).value), orden: ACX.store.tabla('conceptos_pago').length + 1, activo: true };
        ACX.store.put('conceptos_pago', fila);
        ACX.auditoria.registrar({ modulo: 'configuracion', registro_id: fila.id, accion: 'crear', detalle: 'Se agregó el concepto ' + nombre });
        pintar();
      });
      U.qsa('[data-quitar]', cont).forEach((b) => b.addEventListener('click', async () => {
        const f = ACX.store.get('conceptos_pago', b.dataset.quitar); if (!f) return;
        if (!(await U.confirmar({ titulo: 'Quitar', mensaje: '¿Quitar el concepto "' + f.nombre + '"?', textoSi: 'Quitar', peligro: true }))) return;
        ACX.store.del('conceptos_pago', b.dataset.quitar);
        ACX.auditoria.registrar({ modulo: 'configuracion', registro_id: b.dataset.quitar, accion: 'eliminar', detalle: 'Se quitó el concepto ' + f.nombre });
        pintar();
      }));
    }
    pintar();
  }

  // ---------- Asistente de configuración inicial (configurar-perfil.html) ----------
  function iniciarWizard() {
    const cont = U.qs('#wizard-contenido');
    let paso = 1; const TOTAL = 8;
    const estado = { nombre: '', ubicacion: '', telefono: '' };

    function cabecera() {
      return '<div class="fila entre mb-2"><span class="pequeno sec">Paso ' + paso + ' de ' + TOTAL + '</span><div class="progreso crece" style="max-width:220px"><i style="width:' + Math.round(paso / TOTAL * 100) + '%"></i></div></div>';
    }
    function pintar() {
      const ac = ACX.store.academia() || {};
      const cobros = ACX.store.config('cobros', {}) || {};
      let html = cabecera();
      if (paso === 1) {
        html += '<h2>1. Datos de la academia</h2><p class="sec">Puedes omitir y completar después en Configuración.</p><div class="rejilla-campos">' +
          '<div class="campo-grupo ancho"><label>Nombre de la academia</label><input class="campo" id="wz_nombre" value="' + U.esc(ac.nombre || '') + '" placeholder="Ej.: Palmira Volleyball Academy"></div>' +
          '<div class="campo-grupo"><label>Ubicación</label><input class="campo" id="wz_ubicacion" value="' + U.esc(ac.ubicacion || '') + '" placeholder="Ciudad, país"></div>' +
          '<div class="campo-grupo"><label>Teléfono</label><input class="campo" id="wz_telefono" type="tel" value="' + U.esc(ac.telefono || '') + '"></div>' +
          '<div class="campo-grupo"><label>Moneda</label><input class="campo" id="wz_moneda" value="' + U.esc(ac.moneda || 'USD') + '"></div></div>';
      }
      if (paso === 2) {
        html += '<h2>2. Precios</h2><p class="sec">Escribe tus precios. Si los dejas vacíos quedan como "Por definir".</p><div class="rejilla-campos">' +
          '<div class="campo-grupo"><label>Mensualidad (USD)</label><input class="campo" id="wz_mens" type="number" value="' + (cobros.mensualidad != null ? cobros.mensualidad : '') + '"></div>' +
          '<div class="campo-grupo"><label>Quincena (USD)</label><input class="campo" id="wz_quin" type="number" value="' + (cobros.quincena != null ? cobros.quincena : '') + '"></div>' +
          '<div class="campo-grupo"><label>Anualidad (USD)</label><input class="campo" id="wz_anual" type="number" value="' + (cobros.anualidad != null ? cobros.anualidad : '') + '"></div></div>';
      }
      if (paso === 3) { html += '<h2>3. Categorías y rangos de edad</h2><p class="sec">Agrega tus categorías con su rango de edad. Ej.: Pre Mini, Mini, Juvenil, Mayor.</p><div id="wz-cats"></div>'; }
      if (paso === 4) { html += '<h2>4. Métodos de pago</h2><p class="sec">Ej.: Efectivo, Yappy personal, ACH.</p><div id="wz-metodos"></div>'; }
      if (paso === 5) {
        const control = ACX.store.config('control', {}) || {};
        html += '<h2>5. Control</h2><div class="rejilla-campos">' +
          '<div class="campo-grupo"><label>Año de control</label><input class="campo" id="wz_anio" type="number" value="' + (control.anio_control != null ? control.anio_control : '') + '" placeholder="Ej.: 2026"></div>' +
          '<div class="campo-grupo"><label>Fecha de corte para la edad</label><input class="campo" id="wz_corte" type="date" value="' + U.esc(control.fecha_corte_edad || '') + '"></div>' +
          '<div class="campo-grupo"><label>Control de pagos desde</label><input class="campo" id="wz_desde" type="date" value="' + U.esc(control.control_pagos_desde || '') + '"></div></div>';
      }
      if (paso === 6) {
        html += '<h2>6. Tolerancia y bloqueo</h2><div class="rejilla-campos">' +
          '<div class="campo-grupo"><label>Días de tolerancia</label><input class="campo" id="wz_tol" type="number" value="' + (cobros.tolerancia_dias != null ? cobros.tolerancia_dias : '') + '"></div>' +
          '<div class="campo-grupo"><label>Días de gracia de la anualidad</label><input class="campo" id="wz_gracia" type="number" value="' + (cobros.gracia_anualidad_dias != null ? cobros.gracia_anualidad_dias : '') + '"></div>' +
          '<div class="campo-grupo"><label>Períodos atrasados que bloquean</label><input class="campo" id="wz_bloq" type="number" value="' + (cobros.periodos_bloqueo != null ? cobros.periodos_bloqueo : '') + '"></div></div>';
      }
      if (paso === 7) {
        html += '<h2>7. Usuarios</h2><p class="sec">Tu cuenta ya es Administrador. Aquí puedes crear las cuentas de otros administradores y entrenadores.</p>' +
          '<p>¿Quieres crear usuarios ahora? <a href="usuarios.html">Ir a Usuarios →</a> (puedes volver después; no se pierde nada).</p>';
      }
      if (paso === 8) {
        html += '<h2>8. Primera copia de seguridad</h2><p class="sec">Te recomendamos hacer tu primera copia de seguridad al terminar.</p><p><a href="copias.html">Ir a Copias de seguridad →</a></p><p class="sec">Al terminar el asistente irás al panel de inicio.</p>';
      }
      html += '<div class="fila entre mt-3"><button class="btn btn-texto" id="wz-omitir">' + (paso === TOTAL ? 'Terminar sin copia' : 'Omitir por ahora') + '</button><button class="btn btn-primario" id="wz-siguiente">' + (paso === TOTAL ? 'Finalizar' : 'Guardar y continuar') + '</button></div>';
      cont.innerHTML = html;

      if (paso === 3) pintarCategorias(U.qs('#wz-cats', cont));
      if (paso === 4) pintarListaSimple(U.qs('#wz-metodos', cont), 'metodos_pago', null, null, 'método de pago');

      U.qs('#wz-omitir', cont).addEventListener('click', () => { if (paso === TOTAL) finalizar(); else { paso++; pintar(); } });
      U.qs('#wz-siguiente', cont).addEventListener('click', async () => { await guardarPaso(); if (paso === TOTAL) finalizar(); else { paso++; pintar(); } });
    }

    async function guardarPaso() {
      if (paso === 1) {
        const nombre = U.qs('#wz_nombre').value.trim(), ubic = U.qs('#wz_ubicacion').value.trim(), tel = U.qs('#wz_telefono').value.trim(), mon = U.qs('#wz_moneda').value.trim() || 'USD';
        if (nombre) { ACX.store.guardarAcademia({ nombre, ubicacion: ubic, telefono: tel, moneda: mon.toUpperCase() }); ACX.auditoria.registrar({ modulo: 'academia', accion: 'configurar', detalle: 'Asistente inicial: datos de la academia' }); }
      }
      if (paso === 2) {
        const cobros = ACX.store.config('cobros', {}) || {};
        ACX.store.setConfig('cobros', Object.assign({}, cobros, { mensualidad: num(U.qs('#wz_mens').value), quincena: num(U.qs('#wz_quin').value), anualidad: num(U.qs('#wz_anual').value) }));
        ACX.auditoria.registrar({ modulo: 'configuracion', accion: 'configurar', detalle: 'Asistente inicial: precios' });
      }
      if (paso === 5) {
        ACX.store.setConfig('control', { anio_control: num(U.qs('#wz_anio').value), fecha_corte_edad: U.qs('#wz_corte').value || null, control_pagos_desde: U.qs('#wz_desde').value || null });
        ACX.auditoria.registrar({ modulo: 'configuracion', accion: 'configurar', detalle: 'Asistente inicial: control de fechas' });
      }
      if (paso === 6) {
        const cobros = ACX.store.config('cobros', {}) || {};
        ACX.store.setConfig('cobros', Object.assign({}, cobros, { tolerancia_dias: num(U.qs('#wz_tol').value), gracia_anualidad_dias: num(U.qs('#wz_gracia').value), periodos_bloqueo: num(U.qs('#wz_bloq').value) }));
        ACX.auditoria.registrar({ modulo: 'configuracion', accion: 'configurar', detalle: 'Asistente inicial: tolerancia y bloqueo' });
      }
      try { await ACX.sync.ahora(true); } catch (e) { /* se guarda local */ }
    }

    function finalizar() {
      ACX.store.setConfig('wizard_completado', true);
      ACX.auditoria.registrar({ modulo: 'configuracion', accion: 'configurar', detalle: 'Se terminó el asistente de configuración inicial' });
      ACX.sync.ahora(true).finally(() => { location.href = 'panel.html'; });
    }

    pintar();
  }

  ACX.configuracion = { iniciar, iniciarWizard, RECORDATORIOS_DEF, LISTAS_DEF };
})(window.ACX);
