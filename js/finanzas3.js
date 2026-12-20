// AcademyX · Finanzas Etapa 3: gastos, otros ingresos, presupuesto y cierre mensual
(function (ACX) {
  'use strict';
  const U = ACX.ui;

  const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const pad = (n) => String(n).padStart(2, '0');
  const num = (v) => { if (v === '' || v === null || v === undefined) return null; const n = Number(v); return isNaN(n) ? null : n; };
  const CATS_GASTO_DEF = ['Cancha', 'Entrenadores', 'Transporte', 'Equipamiento', 'Torneos', 'Uniformes', 'Administración'];
  const TIPOS_ING_DEF = ['Evento', 'Inscripción', 'Aporte o contribución', 'Otro autorizado'];
  const CUOTAS = 'Cuotas de atletas';

  function categoriasGasto() { const v = ACX.store.config('listas.categorias_gasto', null); return Array.isArray(v) && v.length ? v : CATS_GASTO_DEF.slice(); }
  function tiposIngreso() { const v = ACX.store.config('listas.tipos_ingreso', null); return Array.isArray(v) && v.length ? v : TIPOS_ING_DEF.slice(); }
  function categoriasIngreso() { return [CUOTAS].concat(tiposIngreso()); }
  function metodos() {
    const m = ACX.store.tabla('metodos_pago').filter((x) => x.activo !== false).slice().sort((a, b) => (a.orden || 0) - (b.orden || 0)).map((x) => x.nombre).filter(Boolean);
    return m.length ? m : ['Efectivo', 'Yappy personal', 'ACH'];
  }
  function periodoDe(anio, mes) { return anio + '-' + pad(mes); }
  function periodoLabel(periodo) {
    const m = /^(\d{4})-(\d{2})$/.exec(String(periodo || ''));
    return m ? MESES[Number(m[2]) - 1] + ' ' + m[1] : String(periodo || '—');
  }
  function uniq(arr) { const out = []; arr.forEach((x) => { if (x !== null && x !== undefined && x !== '' && !out.includes(x)) out.push(x); }); return out; }
  const esValido = (r) => r && r.estado !== 'anulado';

  // ---------- Gastos ----------
  function gastosDe(anio, mes) {
    const pre = anio + '-' + pad(mes);
    return ACX.store.tabla('gastos').filter((g) => String(g.fecha || '').startsWith(pre));
  }
  function totalGastos(anio, mes) { return gastosDe(anio, mes).filter(esValido).reduce((s, g) => s + Number(g.monto || 0), 0); }
  function gastosPorCategoria(anio, mes) {
    const m = {};
    gastosDe(anio, mes).filter(esValido).forEach((g) => { const c = g.categoria || 'Sin categoría'; m[c] = (m[c] || 0) + Number(g.monto || 0); });
    return Object.keys(m).sort((a, b) => U.normalizar(a).localeCompare(U.normalizar(b))).map((c) => ({ categoria: c, monto: m[c] }));
  }

  // ---------- Otros ingresos ----------
  function otrosIngresosDe(anio, mes) {
    const pre = anio + '-' + pad(mes);
    return ACX.store.tabla('otros_ingresos').filter((g) => String(g.fecha || '').startsWith(pre));
  }
  function totalOtrosIngresos(anio, mes) { return otrosIngresosDe(anio, mes).filter(esValido).reduce((s, g) => s + Number(g.monto || 0), 0); }
  function otrosIngresosPorTipo(anio, mes) {
    const m = {};
    otrosIngresosDe(anio, mes).filter(esValido).forEach((g) => { const t = g.tipo || 'Otro'; m[t] = (m[t] || 0) + Number(g.monto || 0); });
    return Object.keys(m).sort((a, b) => U.normalizar(a).localeCompare(U.normalizar(b))).map((t) => ({ categoria: t, monto: m[t] }));
  }

  // ---------- Cuotas cobradas (pagos válidos) ----------
  function totalCuotas(anio, mes) {
    const pre = anio + '-' + pad(mes);
    return ACX.store.tabla('pagos').filter((p) => p.estado === 'valido' && String(p.fecha || '').startsWith(pre)).reduce((s, p) => s + Number(p.monto || 0), 0);
  }

  // ---------- Presupuesto ----------
  function presupuestosDe(anio) { return ACX.store.tabla('presupuestos').filter((p) => Number(p.anio) === Number(anio)); }
  function presupuestoMensual(anio, tipo, categoria) {
    const r = presupuestosDe(anio).find((p) => p.tipo === tipo && p.categoria === categoria);
    return r ? Number(r.monto_mensual || 0) : 0;
  }
  function categoriasPresupuesto(anio, tipo) {
    return uniq(presupuestosDe(anio).filter((p) => p.tipo === tipo).map((p) => p.categoria));
  }
  function totalPresupuestoGastos(anio) {
    return uniq(categoriasGasto().concat(categoriasPresupuesto(anio, 'gasto'))).reduce((s, c) => s + presupuestoMensual(anio, 'gasto', c), 0);
  }
  function totalPresupuestoIngresos(anio) {
    return uniq(categoriasIngreso().concat(categoriasPresupuesto(anio, 'ingreso'))).reduce((s, c) => s + presupuestoMensual(anio, 'ingreso', c), 0);
  }
  function comparacionGastos(anio, mes) {
    const reales = gastosPorCategoria(anio, mes);
    const cats = uniq(categoriasGasto().concat(categoriasPresupuesto(anio, 'gasto')).concat(reales.map((x) => x.categoria)));
    return cats.map((c) => {
      const presupuesto = presupuestoMensual(anio, 'gasto', c);
      const real = (reales.find((x) => x.categoria === c) || {}).monto || 0;
      return { categoria: c, presupuesto, real, diferencia: presupuesto - real, pct: presupuesto > 0 ? (real / presupuesto) * 100 : null };
    });
  }
  function comparacionIngresos(anio, mes) {
    const cuotas = totalCuotas(anio, mes);
    const reales = otrosIngresosPorTipo(anio, mes);
    const cats = uniq(categoriasIngreso().concat(categoriasPresupuesto(anio, 'ingreso')).concat(reales.map((x) => x.categoria)));
    return cats.map((c) => {
      const presupuesto = presupuestoMensual(anio, 'ingreso', c);
      const real = c === CUOTAS ? cuotas : ((reales.find((x) => x.categoria === c) || {}).monto || 0);
      return { categoria: c, presupuesto, real, diferencia: real - presupuesto, pct: presupuesto > 0 ? (real / presupuesto) * 100 : null };
    });
  }
  function guardarPresupuesto(anio, tipo, categoria, monto) {
    const prev = presupuestosDe(anio).find((p) => p.tipo === tipo && p.categoria === categoria) || null;
    const p = ACX.auth.perfil() || {};
    const fila = {
      id: prev ? prev.id : U.uuid(), anio: Number(anio), tipo, categoria, monto_mensual: Number(monto) || 0,
      creado_por: prev ? prev.creado_por : (p.id || null), creado_por_nombre: prev ? prev.creado_por_nombre : (p.nombre || null)
    };
    ACX.store.put('presupuestos', fila);
    return fila;
  }
  function copiarPresupuesto(origen, destino) {
    const fuente = presupuestosDe(origen), actual = presupuestosDe(destino);
    let n = 0;
    fuente.forEach((r) => {
      if (actual.some((p) => p.tipo === r.tipo && p.categoria === r.categoria)) return;
      guardarPresupuesto(destino, r.tipo, r.categoria, r.monto_mensual); n++;
    });
    return n;
  }

  // ---------- Cierre mensual ----------
  function cierreDe(periodo) { return ACX.store.tabla('cierres_mensuales').find((c) => c.periodo === String(periodo)) || null; }
  function estaCerrado(periodo) { const c = cierreDe(periodo); return !!(c && c.estado === 'cerrado'); }
  function motivoBloqueo(fechaISO) {
    const per = String(fechaISO || '').slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(per)) return '';
    return estaCerrado(per) ? 'El mes de ' + periodoLabel(per) + ' está cerrado. Reábrelo en Cierre mensual para hacer cambios.' : '';
  }
  function resumenMes(anio, mes) {
    const periodo = periodoDe(anio, mes);
    const cuotas = totalCuotas(anio, mes), otros = totalOtrosIngresos(anio, mes), gastos = totalGastos(anio, mes);
    const c = cierreDe(periodo);
    const cerrado = !!(c && c.estado === 'cerrado');
    const detalle = (c && c.detalle) || {};
    const out = {
      periodo, anio, mes, cerrado, cierre: c,
      cuotas, otrosIngresos: otros, totalIngresos: cuotas + otros, totalGastos: gastos, resultado: cuotas + otros - gastos,
      presupuestoGastos: totalPresupuestoGastos(anio), presupuestoIngresos: totalPresupuestoIngresos(anio),
      gastosPorCategoria: gastosPorCategoria(anio, mes),
      ingresosPorTipo: [{ categoria: CUOTAS, monto: cuotas }].concat(otrosIngresosPorTipo(anio, mes)).filter((x) => x.monto > 0)
    };
    if (cerrado) {
      out.cuotas = Number(c.total_cuotas || 0); out.otrosIngresos = Number(c.total_otros_ingresos || 0);
      out.totalIngresos = Number(c.total_ingresos || 0); out.totalGastos = Number(c.total_gastos || 0);
      out.resultado = Number(c.resultado || 0);
      out.presupuestoGastos = Number(c.presupuesto_gastos || 0); out.presupuestoIngresos = Number(c.presupuesto_ingresos || 0);
      out.gastosPorCategoria = Array.isArray(detalle.gastos) ? detalle.gastos : out.gastosPorCategoria;
      out.ingresosPorTipo = Array.isArray(detalle.ingresos) ? detalle.ingresos : out.ingresosPorTipo;
    }
    return out;
  }
  function cerrarMes(anio, mes) {
    const periodo = periodoDe(anio, mes);
    if (estaCerrado(periodo)) { U.toast('El mes de ' + periodoLabel(periodo) + ' ya está cerrado', 'aviso'); return null; }
    const r = resumenMes(anio, mes);
    const p = ACX.auth.perfil() || {};
    const prev = cierreDe(periodo);
    const fila = {
      id: prev ? prev.id : U.uuid(), periodo, estado: 'cerrado',
      total_cuotas: r.cuotas, total_otros_ingresos: r.otrosIngresos, total_ingresos: r.totalIngresos,
      total_gastos: r.totalGastos, resultado: r.resultado,
      presupuesto_gastos: r.presupuestoGastos, presupuesto_ingresos: r.presupuestoIngresos,
      detalle: { gastos: r.gastosPorCategoria, ingresos: r.ingresosPorTipo },
      cerrado_por: p.id || null, cerrado_por_nombre: p.nombre || null, cerrado_el: new Date().toISOString(),
      reabierto_motivo: null, reabierto_por: null, reabierto_el: null
    };
    ACX.store.put('cierres_mensuales', fila);
    ACX.auditoria.registrar({ modulo: 'cierres', registro_id: fila.id, accion: 'cerrar', detalle: 'Se cerró el mes de ' + periodoLabel(periodo) + ' · Ingresos ' + U.dinero(fila.total_ingresos) + ' · Gastos ' + U.dinero(fila.total_gastos) + ' · Resultado ' + U.dinero(fila.resultado) });
    return fila;
  }
  function reabrirMes(cierre, motivo) {
    if (!cierre) return null;
    if (!motivo || !String(motivo).trim()) { U.toast('Escribe el motivo de la reapertura', 'error'); return null; }
    const p = ACX.auth.perfil() || {};
    const fila = Object.assign({}, cierre, { estado: 'abierto', reabierto_motivo: String(motivo).trim(), reabierto_por: p.nombre || null, reabierto_el: new Date().toISOString() });
    ACX.store.put('cierres_mensuales', fila);
    ACX.auditoria.registrar({ modulo: 'cierres', registro_id: cierre.id, accion: 'reabrir', detalle: 'Se reabrió el mes de ' + periodoLabel(cierre.periodo), motivo: fila.reabierto_motivo });
    return fila;
  }

  ACX.finanzas3 = {
    MESES, CUOTAS, num, categoriasGasto, tiposIngreso, categoriasIngreso, metodos, periodoDe, periodoLabel,
    gastosDe, totalGastos, gastosPorCategoria, otrosIngresosDe, totalOtrosIngresos, otrosIngresosPorTipo, totalCuotas,
    presupuestosDe, presupuestoMensual, categoriasPresupuesto, totalPresupuestoGastos, totalPresupuestoIngresos,
    comparacionGastos, comparacionIngresos, guardarPresupuesto, copiarPresupuesto,
    cierreDe, estaCerrado, motivoBloqueo, resumenMes, cerrarMes, reabrirMes
  };
})(window.ACX);
