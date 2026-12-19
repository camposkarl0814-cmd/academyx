// AcademyX · Finanzas: cuotas, becas, pagos y numeracion de recibos (nucleo)
(function (ACX) {
  'use strict';
  const U = ACX.ui;

  const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const MESES_C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const pad = (n) => String(n).padStart(2, '0');
  const num = (v) => { if (v === '' || v === null || v === undefined) return null; const n = Number(v); return isNaN(n) ? null : n; };
  const hoyISO = () => U.hoyISO();
  function parse(iso) { return new Date(String(iso).slice(0, 10) + 'T12:00:00'); }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function sumarDias(isoFecha, dias) { const d = parse(isoFecha); d.setDate(d.getDate() + (Number(dias) || 0)); return iso(d); }
  function ultimoDia(anio, mes) { return new Date(anio, mes, 0).getDate(); }
  function byName(a, b) { return U.normalizar((a.nombres || '') + ' ' + (a.apellidos || '')).localeCompare(U.normalizar((b.nombres || '') + ' ' + (b.apellidos || ''))); }
  const nombreAtleta = (a) => ((a.nombres || '') + ' ' + (a.apellidos || '')).trim();

  // Configuracion
  function cfgCobros() { return ACX.store.config('cobros', {}) || {}; }
  function cfgControl() { return ACX.store.config('control', {}) || {}; }
  function cfgUniforme() { return ACX.store.config('uniforme', {}) || {}; }
  function cfgRecibos() {
    return Object.assign({ prefijo: 'REC-', prefijo_personalizado: 'RECP-', serie_aparte: false, campos: { nombre: true, concepto: true, monto: true, metodo: true, fecha: true, notas: true, firma: true } }, ACX.store.config('recibos', {}) || {});
  }
  function cfgPlantilla() {
    return Object.assign({ titulo: 'RECIBO DE PAGO', nombre: 'Recibido de', descripcion: 'Concepto', monto: 'Monto', metodo: 'Metodo de pago', fecha: 'Fecha', notas: 'Notas', firma: 'Recibido por' }, ACX.store.config('recibo_personalizado', {}) || {});
  }
  function cfgBecas() {
    const c = ACX.store.config('becas', {}) || {};
    return { autorizadores: Array.isArray(c.autorizadores) && c.autorizadores.length ? c.autorizadores : ['Karl Campos', 'Mia Escobar'] };
  }
  function anioActual() {
    const c = cfgControl();
    const n = num(c.anio_control);
    return n && n > 2000 && n < 2100 ? n : new Date().getFullYear();
  }
  function diasAntesRecordar() { const n = num(cfgCobros().dias_antes_recordatorio); return n === null ? 2 : n; }

  // Becas y pausas
  function becasDe(atletaId) {
    return ACX.store.tabla('becas').filter((b) => String(b.atleta_id) === String(atletaId));
  }
  function estadoBeca(b) {
    if (!b) return '';
    if (b.estado === 'retirada') return 'Retirada';
    if (b.estado === 'en_revision') return 'En revision';
    if (b.vencimiento && b.vencimiento < hoyISO()) return 'Vencida';
    return 'Vigente';
  }
  function becaActivaEn(b, fechaISO) {
    if (!b || b.estado === 'retirada' || b.estado === 'en_revision') return false;
    if (b.inicio && fechaISO < b.inicio) return false;
    if (b.vencimiento && fechaISO > b.vencimiento) return false;
    return true;
  }
  function becaCubrePeriodo(b, tipo, vence, anio) {
    if (!b || b.estado === 'retirada' || b.estado === 'en_revision') return false;
    if (tipo === 'anualidad') {
      if (!b.cubre_anualidad) return false;
      const ini = b.inicio || '0000-01-01'; const fin = b.vencimiento || '9999-12-31';
      return ini <= anio + '-12-31' && fin >= anio + '-01-01';
    }
    if (!b.cubre_mensualidad) return false;
    return becaActivaEn(b, vence);
  }
  function cubiertaPorBeca(atletaId, tipo, vence, anio) {
    return becasDe(atletaId).some((b) => becaCubrePeriodo(b, tipo, vence, anio));
  }
  function enPausa(atletaId, fechaISO) {
    return ACX.store.tabla('atletas_pausas').some((p) => String(p.atleta_id) === String(atletaId) && p.desde && p.desde <= fechaISO && (!p.hasta || p.hasta >= fechaISO));
  }

  // Pagos
  function pagosDe(atletaId) {
    return ACX.store.tabla('pagos').filter((p) => String(p.atleta_id) === String(atletaId));
  }
  function pagadoEn(atletaId, concepto, periodo) {
    return ACX.store.tabla('pagos').filter((p) => p.estado === 'valido' && String(p.atleta_id) === String(atletaId) && p.concepto === concepto && String(p.periodo || '') === String(periodo || ''))
      .reduce((s, p) => s + Number(p.monto || 0), 0);
  }
  function uniformeDe(a) {
    const cfg = cfgUniforme();
    const precio = num(cfg.precio) !== null ? num(cfg.precio) : num(a.sueter_precio);
    const pagado = ACX.store.tabla('pagos').filter((p) => p.estado === 'valido' && String(p.atleta_id) === String(a.id) && p.concepto === 'Uniforme').reduce((s, p) => s + Number(p.monto || 0), 0);
    if (a.sueter_pagado) return { precio, pagado: Math.max(pagado, precio || 0), saldo: 0, estado: 'pagado', marcado: true };
    if (precio === null) return { precio: null, pagado, saldo: null, estado: 'definir', marcado: false };
    const saldo = Math.max(0, precio - pagado);
    return { precio, pagado, saldo, estado: saldo <= 0 ? 'pagado' : (pagado > 0 ? 'parcial' : 'pendiente'), marcado: false };
  }
  function cobradoEnMes(anio, mes) {
    const pre = anio + '-' + pad(mes);
    return ACX.store.tabla('pagos').filter((p) => p.estado === 'valido' && String(p.fecha || '').startsWith(pre)).reduce((s, p) => s + Number(p.monto || 0), 0);
  }

  // Cuotas
  function periodosAtleta(a, anio) {
    const cobros = cfgCobros();
    const out = [];
    const dias = Array.isArray(cobros.dias_vencimiento) && cobros.dias_vencimiento.length ? cobros.dias_vencimiento : [15, 30];
    const d1 = Number(dias[0]) || 15;
    const d2 = Number(dias[1]) || 30;
    const vence = (m, d) => anio + '-' + pad(m) + '-' + pad(Math.min(d, ultimoDia(anio, m)));
    const tipo = a.tipo_cuota;
    if (tipo === 'Mensual' && num(cobros.mensualidad) !== null) {
      for (let m = 1; m <= 12; m++) {
        out.push({ key: anio + '-' + pad(m), tipo: 'mensual', concepto: 'Mensualidad', anio, mes: m, periodo: anio + '-' + pad(m), vence: vence(m, d2), monto: Number(cobros.mensualidad), etiqueta: MESES[m - 1] + ' ' + anio });
      }
    }
    if (tipo === 'Quincenal' && num(cobros.quincena) !== null) {
      for (let m = 1; m <= 12; m++) {
        out.push({ key: anio + '-' + pad(m) + '-Q1', tipo: 'quincena', concepto: 'Quincena 1', anio, mes: m, periodo: anio + '-' + pad(m) + '-Q1', vence: vence(m, d1), monto: Number(cobros.quincena), etiqueta: 'Q1 ' + MESES_C[m - 1] });
        out.push({ key: anio + '-' + pad(m) + '-Q2', tipo: 'quincena', concepto: 'Quincena 2', anio, mes: m, periodo: anio + '-' + pad(m) + '-Q2', vence: vence(m, d2), monto: Number(cobros.quincena), etiqueta: 'Q2 ' + MESES_C[m - 1] });
      }
    }
    if (num(cobros.anualidad) !== null) {
      out.push({ key: anio + '-ANUAL', tipo: 'anualidad', concepto: 'Anualidad', anio, mes: 1, periodo: String(anio), vence: anio + '-01-01', monto: Number(cobros.anualidad), etiqueta: 'Anualidad ' + anio });
    }
    return out;
  }

  function estadoPeriodo(p, a) {
    const cobros = cfgCobros();
    const control = cfgControl();
    const hoy = hoyISO();
    const pagado = pagadoEn(a.id, p.concepto, p.periodo);
    const esperado = p.monto;
    const saldo = Math.max(0, esperado - pagado);
    let estado;
    if (enPausa(a.id, p.vence)) estado = 'pausa';
    else if (cubiertaPorBeca(a.id, p.tipo, p.vence, p.anio)) estado = 'beca';
    else if (pagado >= esperado && esperado > 0) estado = 'pagada';
    else if (control.control_pagos_desde && p.vence < control.control_pagos_desde) estado = 'antes';
    else {
      const tol = Number(cobros.tolerancia_dias) || 0;
      const gracia = p.tipo === 'anualidad' ? (Number(cobros.gracia_anualidad_dias) || 0) : 0;
      const limite = sumarDias(p.vence, tol + gracia);
      if (hoy > limite) estado = 'atrasada';
      else estado = pagado > 0 ? 'parcial' : 'pendiente';
    }
    return Object.assign({}, p, { pagado, saldo, estado });
  }

  const ESTADOS = {
    pagada: { label: 'Pagada', badge: 'exito', corto: '\u2714' },
    atrasada: { label: 'Atrasada', badge: 'peligro', corto: '\u2716' },
    pendiente: { label: 'Aun no vence', badge: 'neutro', corto: '\u2026' },
    parcial: { label: 'Abono', badge: 'aviso', corto: '\u25D0' },
    beca: { label: 'Cubierta por beca', badge: 'principal', corto: 'B' },
    pausa: { label: 'En pausa', badge: 'neutro', corto: '\u2014' },
    antes: { label: 'Antes del control', badge: 'neutro', corto: '\u00B7' }
  };
  function estadoInfo(e) { return ESTADOS[e] || { label: e, badge: 'neutro', corto: '' }; }

  function estadoAtleta(a, anio) {
    const cobros = cfgCobros();
    const periodos = periodosAtleta(a, anio).map((p) => estadoPeriodo(p, a));
    const atrasadas = periodos.filter((p) => p.estado === 'atrasada');
    const anual = periodos.find((p) => p.tipo === 'anualidad') || null;
    const activos = periodos.filter((p) => p.estado !== 'pausa' && p.estado !== 'antes' && p.estado !== 'beca');
    const totalEsperado = activos.reduce((s, p) => s + p.monto, 0);
    const totalCobrado = activos.reduce((s, p) => s + Math.min(p.pagado, p.monto), 0);
    const montoAtrasado = atrasadas.reduce((s, p) => s + p.saldo, 0);
    const bloq = num(cobros.periodos_bloqueo) !== null ? num(cobros.periodos_bloqueo) : 2;
    const anualVencida = !!(anual && anual.estado === 'atrasada');
    let puedeAsistir = true;
    let motivoBloqueo = '';
    if (bloq > 0 && atrasadas.length >= bloq) { puedeAsistir = false; motivoBloqueo = atrasadas.length + ' periodos atrasados'; }
    if (anualVencida) { puedeAsistir = false; motivoBloqueo = motivoBloqueo ? motivoBloqueo + ' y anualidad vencida' : 'Anualidad vencida'; }
    const ordenPend = periodos.filter((p) => p.estado === 'atrasada' || p.estado === 'pendiente').sort((x, y) => String(x.vence).localeCompare(String(y.vence)));
    const sinTipo = !a.tipo_cuota || a.tipo_cuota === 'Por definir';
    return {
      atleta: a, anio, periodos, atrasadas, anual, uniforme: uniformeDe(a),
      totalEsperado, totalCobrado, montoAtrasado, puedeAsistir, motivoBloqueo,
      proximo: ordenPend[0] || null, sinTipo,
      pagos: pagosDe(a.id).slice().sort((x, y) => String(y.fecha).localeCompare(String(x.fecha)))
    };
  }

  function resumenGeneral(anio) {
    const atletas = ACX.store.tabla('atletas').filter((a) => a.estado !== 'Retirada').slice().sort(byName);
    const detalle = atletas.map((a) => estadoAtleta(a, anio));
    const tot = { esperado: 0, cobrado: 0, atrasado: 0, atrasadas: 0, bloqueadas: 0, sinTipo: 0 };
    detalle.forEach((d) => {
      tot.esperado += d.totalEsperado; tot.cobrado += d.totalCobrado; tot.atrasado += d.montoAtrasado;
      if (d.atrasadas.length) tot.atrasadas++;
      if (!d.puedeAsistir) tot.bloqueadas++;
      if (d.sinTipo) tot.sinTipo++;
    });
    return Object.assign({ anio, detalle }, tot);
  }

  function periodoLabel(p) {
    const s = String(p || '');
    let m;
    if ((m = /^(\d{4})-(\d{2})-Q([12])$/.exec(s))) return 'Quincena ' + m[3] + ' \u00B7 ' + MESES[Number(m[2]) - 1] + ' ' + m[1];
    if ((m = /^(\d{4})-(\d{2})$/.exec(s))) return MESES[Number(m[2]) - 1] + ' ' + m[1];
    if (/^\d{4}$/.test(s)) return 'Anualidad ' + s;
    return s || '\u2014';
  }

  // Recibos: numeracion
  function prefijoSerie(personalizado) {
    const r = cfgRecibos();
    if (personalizado && r.serie_aparte) return { serie: 'personalizado', prefijo: r.prefijo_personalizado || 'RECP-' };
    return { serie: 'normal', prefijo: r.prefijo || 'REC-' };
  }
  function generarNumero(personalizado) {
    const ps = prefijoSerie(personalizado);
    let max = 0;
    ACX.store.tabla('pagos').forEach((p) => {
      const n = String(p.numero || '');
      if (ps.prefijo && !n.startsWith(ps.prefijo)) return;
      const m = /(\d+)$/.exec(n); if (m) max = Math.max(max, Number(m[1]));
    });
    return { serie: ps.serie, numero: ps.prefijo + String(max + 1).padStart(4, '0') };
  }
  function saltosNumeracion(personalizado) {
    const ps = prefijoSerie(personalizado);
    const nums = [];
    ACX.store.tabla('pagos').forEach((p) => {
      const n = String(p.numero || '');
      if (ps.prefijo && !n.startsWith(ps.prefijo)) return;
      const m = /(\d+)$/.exec(n); if (m) nums.push(Number(m[1]));
    });
    if (nums.length < 2) return [];
    const min = Math.min.apply(null, nums), max = Math.max.apply(null, nums);
    const set = new Set(nums); const faltan = [];
    for (let i = min; i <= max; i++) if (!set.has(i)) faltan.push(ps.prefijo + String(i).padStart(4, '0'));
    return faltan;
  }
  function telefonoWA(tel) {
    let d = String(tel || '').replace(/[^0-9]/g, '');
    if (!d) return '';
    if (d.length === 8) d = '507' + d;
    return d;
  }
  function abrirWhatsApp(tel, texto) {
    const d = telefonoWA(tel);
    window.open('https://wa.me/' + d + '?text=' + encodeURIComponent(texto), '_blank', 'noopener');
  }

  ACX.finanzas = {
    MESES, num, parse, iso, sumarDias, ultimoDia, byName, nombreAtleta, anioActual, diasAntesRecordar,
    cfgCobros, cfgControl, cfgUniforme, cfgRecibos, cfgPlantilla, cfgBecas,
    becasDe, estadoBeca, becaActivaEn, becaCubrePeriodo, cubiertaPorBeca, enPausa,
    pagosDe, pagadoEn, uniformeDe, cobradoEnMes, periodosAtleta, estadoPeriodo, estadoAtleta, estadoInfo, resumenGeneral, periodoLabel, ESTADOS,
    prefijoSerie, generarNumero, saltosNumeracion, telefonoWA, abrirWhatsApp
  };
})(window.ACX);
