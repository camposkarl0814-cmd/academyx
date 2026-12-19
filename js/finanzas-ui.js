// AcademyX · Finanzas (interfaz): registro de pago y anulacion
(function (ACX) {
  'use strict';
  const U = ACX.ui;
  const pad = (n) => String(n).padStart(2, '0');
  const hoyISO = () => U.hoyISO();
  const { MESES, num, cfgCobros, cfgUniforme, uniformeDe, pagadoEn, estadoAtleta, anioActual, periodoLabel, nombreAtleta, generarNumero } = ACX.finanzas;

  function registrarPago(datos) {
    const p = ACX.auth.perfil() || {};
    const at = datos.atleta;
    const numRec = generarNumero(false);
    const fila = {
      id: U.uuid(), numero: numRec.numero, serie: numRec.serie, es_personalizado: false,
      atleta_id: at.id, atleta_codigo: at.codigo || null, atleta_nombre: nombreAtleta(at),
      concepto: datos.concepto, periodo: datos.periodo || null, anio: datos.anio || null, mes: datos.mes || null,
      monto: Number(datos.monto), metodo: datos.metodo || null, fecha: datos.fecha || hoyISO(),
      recibido_por: datos.recibido_por || p.nombre || null, observaciones: datos.observaciones || null,
      estado: 'valido', creado_por: p.id || null, creado_por_nombre: p.nombre || null
    };
    ACX.store.put('pagos', fila);
    ACX.auditoria.registrar({ modulo: 'pagos', registro_id: fila.id, accion: 'crear', detalle: 'Pago ' + fila.numero + ': ' + fila.atleta_nombre + ' \u00B7 ' + fila.concepto + (fila.periodo ? ' (' + periodoLabel(fila.periodo) + ')' : '') + ' \u00B7 ' + U.dinero(fila.monto) + ' \u00B7 ' + (fila.metodo || '') });
    return fila;
  }

  function abrirRegistroPago(opts) {
    opts = opts || {};
    const atletas = ACX.store.tabla('atletas').filter((a) => a.estado !== 'Retirada').slice().sort((x, y) => U.normalizar((x.nombres || '') + ' ' + (x.apellidos || '')).localeCompare(U.normalizar((y.nombres || '') + ' ' + (y.apellidos || ''))));
    if (!atletas.length) { U.toast('Primero registra al menos una atleta', 'aviso'); return; }
    const anioAct = anioActual();
    const cobros = cfgCobros();
    const metodosCfg = ACX.store.tabla('metodos_pago').filter((m) => m.activo !== false).slice().sort((a, b) => (a.orden || 0) - (b.orden || 0)).map((m) => m.nombre);
    const metodos = metodosCfg.length ? metodosCfg : ['Efectivo', 'Yappy personal', 'ACH'];
    const extra = ACX.store.tabla('conceptos_pago').filter((c) => c.activo !== false).slice().sort((a, b) => (a.orden || 0) - (b.orden || 0));
    const conceptos = [];
    if (num(cobros.mensualidad) !== null) conceptos.push('Mensualidad');
    if (num(cobros.quincena) !== null) conceptos.push('Quincena 1', 'Quincena 2');
    if (num(cobros.anualidad) !== null) conceptos.push('Anualidad');
    conceptos.push('Uniforme', 'Inscripci\u00F3n');
    extra.forEach((c) => { if (!conceptos.includes(c.nombre)) conceptos.push(c.nombre); });
    const p = ACX.auth.perfil() || {};

    const html =
      '<div class="campo-grupo"><label for="pg_atleta">Atleta *</label><select class="campo" id="pg_atleta"><option value="">Elige una atleta\u2026</option>' +
      atletas.map((a) => '<option value="' + a.id + '">' + U.esc(a.codigo + ' \u00B7 ' + nombreAtleta(a)) + '</option>').join('') + '</select></div>' +
      '<div class="alerta alerta-info mb-2 oculto" id="pg_deuda"></div>' +
      '<div class="rejilla-campos">' +
      '<div class="campo-grupo"><label for="pg_concepto">Concepto *</label><select class="campo" id="pg_concepto">' + conceptos.map((c) => '<option>' + U.esc(c) + '</option>').join('') + '</select></div>' +
      '<div class="campo-grupo" id="pg_mes-wrap"><label for="pg_mes">Mes que cubre</label><select class="campo" id="pg_mes">' + MESES.map((m, i) => '<option value="' + pad(i + 1) + '">' + m + '</option>').join('') + '</select></div>' +
      '<div class="campo-grupo"><label for="pg_anio">A\u00F1o</label><input class="campo" id="pg_anio" type="number" value="' + anioAct + '"></div>' +
      '<div class="campo-grupo"><label for="pg_monto">Monto (USD) *</label><input class="campo" id="pg_monto" type="number" step="0.01" min="0"><span class="ayuda" id="pg_monto_ayuda"></span></div>' +
      '<div class="campo-grupo"><label for="pg_metodo">M\u00E9todo de pago *</label><select class="campo" id="pg_metodo">' + metodos.map((m) => '<option>' + U.esc(m) + '</option>').join('') + '</select></div>' +
      '<div class="campo-grupo"><label for="pg_fecha">Fecha</label><input class="campo" id="pg_fecha" type="date" value="' + hoyISO() + '"></div>' +
      '<div class="campo-grupo"><label for="pg_recibido">Recibido por</label><input class="campo" id="pg_recibido" value="' + U.esc(p.nombre || '') + '"></div>' +
      '</div>' +
      '<div class="campo-grupo"><label for="pg_obs">Observaciones</label><input class="campo" id="pg_obs" placeholder="Opcional"></div>';

    const m = U.modal({
      titulo: 'Registrar pago', ancha: true, html,
      pie: [
        { texto: 'Cancelar', clase: 'btn-secundario' },
        { texto: 'Guardar y ver recibo', clase: 'btn-primario', onClick: (fondo) => {
          const g = (id) => { const el = U.qs('#' + id, fondo); return el ? el.value.trim() : ''; };
          const at = ACX.store.get('atletas', g('pg_atleta'));
          if (!at) { U.toast('Elige la atleta', 'error'); return false; }
          const concepto = g('pg_concepto');
          const monto = num(g('pg_monto'));
          if (monto === null || monto <= 0) { U.toast('Escribe un monto v\u00E1lido', 'error'); return false; }
          const anio = num(g('pg_anio')) || anioAct;
          const mes = g('pg_mes');
          let periodo = null, anioGuard = anio, mesGuard = Number(mes);
          if (concepto === 'Mensualidad') { periodo = anio + '-' + mes; }
          else if (concepto === 'Quincena 1') { periodo = anio + '-' + mes + '-Q1'; }
          else if (concepto === 'Quincena 2') { periodo = anio + '-' + mes + '-Q2'; }
          else if (concepto === 'Anualidad') { periodo = String(anio); mesGuard = 1; }
          else { anioGuard = anio; mesGuard = null; }

          const completo = (concepto === 'Mensualidad' || concepto === 'Quincena 1' || concepto === 'Quincena 2');
          let esperado = null;
          if (concepto === 'Mensualidad') esperado = num(cobros.mensualidad);
          else if (concepto === 'Quincena 1' || concepto === 'Quincena 2') esperado = num(cobros.quincena);
          else if (concepto === 'Anualidad') esperado = num(cobros.anualidad);
          else if (concepto === 'Uniforme') esperado = uniformeDe(at).precio;

          if (completo) {
            if (esperado === null) { U.toast('Define el precio en Configuraci\u00F3n \u2192 Cobros', 'error'); return false; }
            if (Math.abs(monto - esperado) > 0.001) { U.toast('La ' + (concepto === 'Mensualidad' ? 'mensualidad' : 'quincena') + ' se cobra completa (' + U.dinero(esperado) + ')', 'error'); return false; }
            if (pagadoEn(at.id, concepto, periodo) >= esperado - 0.001) { U.toast('Ese per\u00EDodo ya est\u00E1 pagado', 'error'); return false; }
          } else if (concepto === 'Anualidad' || concepto === 'Uniforme') {
            if (esperado === null) { U.toast('Define el precio en Configuraci\u00F3n', 'error'); return false; }
            const pagado = concepto === 'Uniforme' ? (uniformeDe(at).pagado || 0) : pagadoEn(at.id, 'Anualidad', periodo);
            const saldo = Math.max(0, esperado - pagado);
            if (saldo <= 0) { U.toast('Ese concepto ya est\u00E1 pagado', 'error'); return false; }
            const permite = concepto === 'Uniforme' ? cobros.permitir_abonos_uniforme !== false : cobros.permitir_abonos_anualidad !== false;
            if (!permite && Math.abs(monto - saldo) > 0.001) { U.toast('Los abonos est\u00E1n desactivados. Cobra el saldo completo (' + U.dinero(saldo) + ')', 'error'); return false; }
            if (monto - saldo > 0.001) { U.toast('El monto supera el saldo pendiente (' + U.dinero(saldo) + ')', 'error'); return false; }
          }
          const fila = registrarPago({ atleta: at, concepto, periodo, anio: anioGuard, mes: mesGuard, monto, metodo: g('pg_metodo'), fecha: g('pg_fecha') || hoyISO(), recibido_por: g('pg_recibido'), observaciones: g('pg_obs') || null });
          U.toast('Pago registrado \u00B7 ' + fila.numero);
          if (opts.onDone) { try { opts.onDone(fila); } catch (e) { /* no critico */ } }
          setTimeout(() => ACX.finanzas.verRecibo(fila), 250);
          return true;
        } }
      ]
    });
    const fondo = m.el;
    const selAt = U.qs('#pg_atleta', fondo), selCon = U.qs('#pg_concepto', fondo), inpMes = U.qs('#pg_mes', fondo), inpAnio = U.qs('#pg_anio', fondo), inpMonto = U.qs('#pg_monto', fondo), wrapMes = U.qs('#pg_mes-wrap', fondo), deuda = U.qs('#pg_deuda', fondo), ayuda = U.qs('#pg_monto_ayuda', fondo);

    function atletaSel() { return ACX.store.get('atletas', selAt.value); }
    function esperadoDe(at, concepto, periodo) {
      if (concepto === 'Mensualidad') return num(cobros.mensualidad);
      if (concepto === 'Quincena 1' || concepto === 'Quincena 2') return num(cobros.quincena);
      if (concepto === 'Anualidad') { const e = num(cobros.anualidad); return e === null ? null : Math.max(0, e - pagadoEn(at.id, 'Anualidad', periodo)); }
      if (concepto === 'Uniforme') { const u = uniformeDe(at); return u.saldo; }
      const ex = extra.find((c) => c.nombre === concepto); return ex ? num(ex.monto) : null;
    }
    function recalcular(ponerMonto) {
      const at = atletaSel();
      if (!at) { deuda.classList.add('oculto'); inpMonto.readOnly = false; return; }
      const concepto = selCon.value;
      const anual = concepto === 'Anualidad';
      const conMes = concepto === 'Mensualidad' || concepto === 'Quincena 1' || concepto === 'Quincena 2';
      wrapMes.classList.toggle('oculto', !conMes);
      inpAnio.parentNode.classList.toggle('oculto', !(conMes || anual));
      const anio = num(inpAnio.value) || anioAct;
      let periodo = null;
      if (concepto === 'Mensualidad') periodo = anio + '-' + inpMes.value;
      else if (concepto === 'Quincena 1') periodo = anio + '-' + inpMes.value + '-Q1';
      else if (concepto === 'Quincena 2') periodo = anio + '-' + inpMes.value + '-Q2';
      else if (anual) periodo = String(anio);
      const exp = esperadoDe(at, concepto, periodo);
      inpMonto.readOnly = conMes;
      const unif = uniformeDe(at);
      const pagadoU = concepto === 'Uniforme' ? ' \u00B7 Pagado: ' + U.dinero(unif.pagado) + ' \u00B7 Saldo: ' + (unif.saldo === null ? 'Por definir' : U.dinero(unif.saldo)) : '';
      ayuda.textContent = conMes ? 'Monto completo obligatorio' : ((concepto === 'Anualidad' || concepto === 'Uniforme') ? 'Puedes abonar' + pagadoU : 'Monto editable');
      if (ponerMonto && exp !== null) inpMonto.value = exp;
      const est = estadoAtleta(at, anioAct);
      let txt = '<strong>' + U.esc(nombreAtleta(at)) + '</strong> \u00B7 ' + U.esc(at.tipo_cuota || 'Sin tipo de cuota') + ' \u00B7 ' + (est.puedeAsistir ? U.badge('Puede asistir', 'exito') : U.badge('Bloqueada: ' + est.motivoBloqueo, 'peligro')) + '<br>';
      txt += 'Atrasos: ' + est.atrasadas.length + ' \u00B7 Monto atrasado: ' + U.dinero(est.montoAtrasado) + (est.proximo ? ' \u00B7 Pr\u00F3ximo vencimiento: ' + U.esc(periodoLabel(est.proximo.periodo)) + ' (' + U.esc(U.fecha(est.proximo.vence)) + ')' : ' \u00B7 Sin cuotas pendientes');
      deuda.innerHTML = txt; deuda.classList.remove('oculto');
    }
    function aplicarPeriodo(concepto, periodoStr) {
      if (!concepto || !conceptos.includes(concepto)) return;
      selCon.value = concepto;
      const s = String(periodoStr || '');
      let m1;
      if ((m1 = /^(\d{4})-(\d{2})/.exec(s))) { inpMes.value = m1[2]; inpAnio.value = m1[1]; }
      else if (/^\d{4}$/.test(s)) { inpAnio.value = s; }
    }
    function sugerir() {
      const at = atletaSel(); if (!at) return;
      const est = estadoAtleta(at, anioAct);
      const pend = est.atrasadas.slice().sort((x, y) => String(x.vence).localeCompare(String(y.vence)))[0] || est.proximo;
      if (pend) { selCon.value = pend.concepto; inpMes.value = pad(pend.mes || 1); inpAnio.value = pend.anio || anioAct; }
      recalcular(true);
    }
    selAt.addEventListener('change', () => {
      if (opts.concepto) { aplicarPeriodo(opts.concepto, opts.periodo); if (opts.monto != null) { recalcular(false); inpMonto.value = opts.monto; } else recalcular(true); }
      else sugerir();
    });
    selCon.addEventListener('change', () => recalcular(true));
    inpMes.addEventListener('change', () => recalcular(true));
    inpAnio.addEventListener('change', () => recalcular(true));
    if (opts.atletaId && ACX.store.get('atletas', opts.atletaId)) selAt.value = opts.atletaId;
    if (selAt.value) selAt.dispatchEvent(new Event('change'));
    else recalcular(true);
  }

  function anularPago(p, onDone) {
    if (!ACX.permisos.esAdmin()) { U.toast('Solo un administrador puede anular pagos', 'error'); return; }
    if (p.estado === 'anulado') { U.toast('Este recibo ya est\u00E1 anulado', 'aviso'); return; }
    U.modal({
      titulo: 'Anular recibo ' + p.numero,
      html: '<p class="sec">El recibo no se borra: queda marcado como <strong>Anulado</strong> con su motivo y se registra en auditor\u00EDa.</p>' +
        '<div class="campo-grupo"><label>Motivo de anulaci\u00F3n *</label><input class="campo" id="an-motivo"></div>' +
        '<div class="campo-grupo"><label>Qui\u00E9n autoriza *</label><input class="campo" id="an-autorizo" value="' + U.esc((ACX.auth.perfil() || {}).nombre || '') + '"></div>',
      pie: [{ texto: 'Cancelar', clase: 'btn-secundario' }, { texto: 'Anular recibo', clase: 'btn-peligro', onClick: (fondo) => {
        const motivo = U.qs('#an-motivo', fondo).value.trim(), autorizo = U.qs('#an-autorizo', fondo).value.trim();
        if (!motivo) { U.toast('Escribe el motivo de la anulaci\u00F3n', 'error'); return false; }
        if (!autorizo) { U.toast('Escribe qui\u00E9n autoriza', 'error'); return false; }
        const p2 = ACX.auth.perfil() || {};
        const cambios = { estado: 'anulado', anulado_motivo: motivo, anulado_por: autorizo, anulado_el: new Date().toISOString() };
        ACX.store.put('pagos', Object.assign({}, p, cambios, { actualizado_por_nombre: p2.nombre || null }));
        ACX.auditoria.registrar({ modulo: 'pagos', registro_id: p.id, accion: 'anular', detalle: 'Se anul\u00F3 el recibo ' + p.numero + ' (' + (p.atleta_nombre || p.nombre_paga || '') + ' \u00B7 ' + U.dinero(p.monto) + ')', motivo, autorizo, anterior: { estado: 'valido' }, nuevo: { estado: 'anulado' } });
        U.toast('Recibo ' + p.numero + ' anulado');
        if (onDone) onDone();
        return true;
      } }]
    });
  }

  Object.assign(ACX.finanzas, { registrarPago, abrirRegistroPago, anularPago });
})(window.ACX);
