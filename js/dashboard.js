// AcademyX · Panel de inicio (administrador y entrenador)
(function (ACX) {
  'use strict';
  const U = ACX.ui;

  function iniciar() {
    const cont = U.qs('#panel-contenido');
    pintar(cont);
    window.addEventListener('acx:sync', U.debounce(() => pintar(cont), 300));
  }

  function pintar(cont) {
    const p = ACX.auth.perfil();
    const admin = ACX.permisos.esAdmin();
    const atletas = ACX.store.tabla('atletas').filter((a) => ACX.permisos.puedeVerAtleta(a));
    const cats = ACX.store.tabla('categorias');
    const nombreCat = (id) => (cats.find((c) => String(c.id) === String(id)) || {}).nombre || 'Sin categoría';
    const mes = new Date().toISOString().slice(0, 7);
    const activas = atletas.filter((a) => a.estado === 'Activa');
    const altasMes = atletas.filter((a) => String(a.fecha_ingreso || a.creado_el || '').slice(0, 7) === mes);
    const incompletos = atletas.filter((a) => !a.fecha_nacimiento || !a.telefono || !a.categoria_id);
    const hoy = new Date().toLocaleDateString('es-PA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const saludo = 'Hola, ' + (String(p.nombre || '').trim().split(/\s+/)[0] || 'bienvenido');

    let html = '<div class="pagina-cabecera"><div><h1>' + U.esc(saludo) + '</h1><p>' + U.esc(hoy.charAt(0).toUpperCase() + hoy.slice(1)) + (p.rol === 'admin' ? ' · Administrador' : ' · Entrenador') + '</p></div>' +
      '<div class="barra-acciones">' + (admin ? '<a class="btn btn-primario" href="atletas.html?nueva=1">+ Nueva atleta</a>' : '') + '</div></div>';

    if (!admin) {
      // Panel del entrenador: solo lo deportivo de sus categorías
      const mias = atletas.filter((a) => ACX.permisos.puedeVerAtleta(a));
      html += '<div class="alerta alerta-info">Ves solo lo deportivo de tus categorías asignadas. No se muestran pagos, deudas, becas ni datos sensibles.</div>';
      html += '<div class="rejilla rejilla-3">' +
        tarjeta('Mis atletas', mias.length, 'En tus categorías') +
        tarjeta('Activas', mias.filter((a) => a.estado === 'Activa').length, 'Estado Activa') +
        tarjeta('Mis categorías', ACX.permisos.categoriasAsignadas().map((id) => nombreCat(id)).filter((n) => n !== 'Sin categoría').join(', ') || 'Sin asignar', 'Asignadas por el administrador', true) +
        '</div>';
      html += bloqueDeportivo();
      html += '<div class="titulo-seccion"><h2>Accesos rápidos</h2></div><div class="rejilla rejilla-3">' +
        '<a class="tarjeta clic" href="atletas.html"><strong>◎ Ver mis atletas</strong><br><small>Listado y búsqueda</small></a>' +
        '<a class="tarjeta clic" href="entrenamientos.html"><strong>▦ Entrenamientos</strong><br><small>Programar sesiones</small></a>' +
        '<a class="tarjeta clic" href="asistencia.html"><strong>✓ Asistencia</strong><br><small>Pasar lista</small></a>' +
        '<a class="tarjeta clic" href="evaluaciones.html"><strong>✎ Evaluaciones</strong><br><small>Notas y pruebas físicas</small></a>' +
        '<a class="tarjeta clic" href="partidos.html"><strong>⚑ Partidos</strong><br><small>Calendario y actas</small></a>' +
        '<a class="tarjeta clic" href="mi-cuenta.html"><strong>⚇ Mi cuenta</strong><br><small>Perfil y contraseña</small></a>' +
        '</div>';
      cont.innerHTML = html;
      return;
    }

    const duplicadosPend = ACX.store.tabla('atletas_duplicados').filter((d) => d.estado === 'pendiente').length;
    const ultimaCopia = leerUltimaCopia();
    const diasCopia = ultimaCopia ? Math.floor((Date.now() - new Date(ultimaCopia).getTime()) / 86400000) : null;
    const sinCopia = diasCopia === null || diasCopia > 30;

    const porCat = {};
    activas.forEach((a) => { const n = nombreCat(a.categoria_id); porCat[n] = (porCat[n] || 0) + 1; });
    const catTexto = Object.keys(porCat).length ? Object.keys(porCat).map((k) => '<div class="dato"><span class="k">' + U.esc(k) + '</span><strong>' + porCat[k] + '</strong></div>').join('') : '<p class="sec">Aún no hay atletas activas.</p>';

    html += '<div class="rejilla rejilla-4">' +
      tarjeta('Atletas activas', activas.length, altasMes.length + ' alta' + (altasMes.length === 1 ? '' : 's') + ' este mes') +
      tarjeta('Datos incompletos', incompletos.length, incompletos.length ? 'Revisa teléfono, nacimiento o categoría' : 'Todas al día') +
      tarjeta('Posibles duplicadas', duplicadosPend, duplicadosPend ? 'Revisa en Atletas' : 'Ninguna pendiente') +
      tarjeta('Copia de seguridad', sinCopia ? 'Pendiente' : 'Al día', sinCopia ? 'Haz una copia pronto' : 'Última hace ' + diasCopia + ' día' + (diasCopia === 1 ? '' : 's')) +
      '</div>';

    const F = ACX.finanzas;
    let finHTML = '';
    if (F) {
      const anioF = F.anioActual();
      const hoyD = new Date();
      const cobMes = F.cobradoEnMes(hoyD.getFullYear(), hoyD.getMonth() + 1);
      const rf = F.resumenGeneral(anioF);
      const F3 = ACX.finanzas3;
      const gastoMes = F3 ? F3.totalGastos(hoyD.getFullYear(), hoyD.getMonth() + 1) : 0;
      const otrosMes = F3 ? F3.totalOtrosIngresos(hoyD.getFullYear(), hoyD.getMonth() + 1) : 0;
      const resMes = cobMes + otrosMes - gastoMes;
      finHTML = '<div class="tarjeta"><div class="fila entre envuelve" style="gap:10px"><div><div class="etiqueta">Cobrado este mes</div><h3 class="mt-1">' + U.esc(U.dinero(cobMes)) + '</h3></div><a class="btn btn-primario btn-pequeno" href="cobrar.html?registrar=1">+ Registrar pago</a></div>' +
        '<div class="mt-2">' +
        '<div class="dato"><span class="k">Atletas con atraso</span><strong>' + rf.atrasadas + (rf.atrasado > 0 ? ' · ' + U.esc(U.dinero(rf.atrasado)) : '') + '</strong></div>' +
        '<div class="dato"><span class="k">Bloqueadas por atraso</span><strong>' + rf.bloqueadas + '</strong></div>' +
        '<div class="dato"><span class="k">Gastos este mes</span><strong>' + U.esc(U.dinero(gastoMes)) + '</strong></div>' +
        '<div class="dato"><span class="k">Otros ingresos este mes</span><strong>' + U.esc(U.dinero(otrosMes)) + '</strong></div>' +
        '<div class="dato"><span class="k">Resultado este mes</span><strong>' + U.esc(U.dinero(resMes)) + '</strong></div>' +
        '<div class="dato"><span class="k">Año ' + anioF + ' · Esperado</span><strong>' + U.esc(U.dinero(rf.esperado)) + ' · Cobrado ' + U.esc(U.dinero(rf.cobrado)) + '</strong></div>' +
        '</div><div class="barra-acciones mt-2"><a class="btn btn-secundario btn-pequeno" href="cuotas.html">Ver cuotas</a><a class="btn btn-secundario btn-pequeno" href="gastos.html">Gastos</a><a class="btn btn-secundario btn-pequeno" href="presupuesto.html">Presupuesto</a><a class="btn btn-secundario btn-pequeno" href="cierre-mensual.html">Cierre mensual</a><a class="btn btn-secundario btn-pequeno" href="recordatorios.html">Recordatorios</a><a class="btn btn-secundario btn-pequeno" href="becas.html">Becas</a></div></div>';
    }
    html += '<div class="rejilla rejilla-2 mt-2">' +
      '<div class="tarjeta"><div class="fila entre"><div><div class="etiqueta">Por categoría</div><h3 class="mt-1">Atletas activas</h3></div><a class="btn btn-secundario btn-pequeno" href="atletas.html">Ver atletas</a></div><div class="mt-2">' + catTexto + '</div></div>' +
      finHTML +
      '</div>';

    if (sinCopia) {
      html += '<div class="alerta alerta-aviso mt-2">⎙ <strong>Haz tu copia de seguridad.</strong> ' + (ultimaCopia ? 'Han pasado más de 30 días desde la última.' : 'Todavía no se ha hecho ninguna copia.') + ' <a href="copias.html">Ir a Copias de seguridad →</a></div>';
    }

    html += bloqueDeportivo();
    html += '<div class="titulo-seccion"><h2>Acciones rápidas</h2></div><div class="rejilla rejilla-4">' +
      '<a class="tarjeta clic plana" href="atletas.html?nueva=1"><strong>+ Nueva atleta</strong></a>' +
      '<a class="tarjeta clic plana" href="cobrar.html?registrar=1"><strong>＄ Registrar pago</strong></a>' +
      '<a class="tarjeta clic plana" href="cuotas.html"><strong>▤ Cuotas</strong></a>' +
      '<a class="tarjeta clic plana" href="recordatorios.html"><strong>✉ Recordatorios</strong></a>' +
      '<a class="tarjeta clic plana" href="recibos.html"><strong>▧ Recibos</strong></a>' +
      '<a class="tarjeta clic plana" href="gastos.html"><strong>▽ Gastos</strong></a>' +
      '<a class="tarjeta clic plana" href="otros-ingresos.html"><strong>△ Otros ingresos</strong></a>' +
      '<a class="tarjeta clic plana" href="cierre-mensual.html"><strong>✓ Cierre mensual</strong></a>' +
      '<a class="tarjeta clic plana" href="usuarios.html"><strong>⚇ Usuarios</strong></a>' +
      '<a class="tarjeta clic plana" href="configuracion.html"><strong>⚙ Configuración</strong></a>' +
      '<a class="tarjeta clic plana" href="copias.html"><strong>⎙ Copia de seguridad</strong></a>' +
      '</div>';

    // Últimos movimientos de auditoría
    const movs = ACX.store.tabla('auditoria').slice().sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))).slice(0, 6);
    html += '<div class="titulo-seccion"><h2>Últimos movimientos</h2><a href="auditoria.html" class="pequeno">Ver auditoría completa →</a></div>';
    html += movs.length ? '<div class="lista-filas">' + movs.map((m) => '<div class="fila-item"><span class="avatar pequeña">' + U.esc(U.iniciales(m.usuario_nombre || '?')) + '</span><div class="crece"><strong>' + U.esc(m.detalle || (m.modulo + ' · ' + m.accion)) + '</strong><br><small>' + U.esc(m.usuario_nombre || '—') + ' · ' + U.esc(U.fechaHora(m.fecha)) + '</small></div><span class="badge badge-neutro">' + U.esc(String(m.modulo || '').replace(/_/g, ' ')) + '</span></div>').join('') + '</div>'
      : '<div class="vacio"><p>Aún no hay movimientos registrados.</p></div>';

    cont.innerHTML = html;
  }

  function bloqueDeportivo() {
    const D = ACX.deportivo;
    if (!D) return '';
    const proxE = D.proximoEntrenamiento();
    const proxP = D.proximoPartido();
    const sesHoy = D.entrenamientos({ desde: U.hoyISO(), hasta: U.hoyISO() }).filter((e) => e.estado !== 'cancelado');
    const pendientesHoy = sesHoy.filter((e) => e.estado === 'programado').length;
    return '<div class="rejilla rejilla-2 mt-2">' +
      '<div class="tarjeta"><div class="fila entre envuelve"><div><div class="etiqueta">Próximo entrenamiento</div><h3 class="mt-1">' + (proxE ? U.esc(U.fecha(proxE.fecha) + (proxE.hora_inicio ? ' · ' + proxE.hora_inicio : '')) : 'Sin programar') + '</h3><small>' + (proxE ? U.esc(D.nombreCat(proxE.categoria_id) + (proxE.lugar ? ' · ' + proxE.lugar : '')) : 'Programa sesiones en Entrenamientos') + '</small></div><a class="btn btn-secundario btn-pequeno" href="entrenamientos.html">Ver</a></div>' +
      (pendientesHoy ? '<div class="mt-1">' + U.badge('Hoy hay ' + pendientesHoy + (pendientesHoy === 1 ? ' sesión' : ' sesiones') + ' por pasar lista', 'aviso') + '</div>' : '') + '</div>' +
      '<div class="tarjeta"><div class="fila entre envuelve"><div><div class="etiqueta">Próximo partido</div><h3 class="mt-1">' + (proxP ? U.esc('vs ' + (proxP.rival || '')) : 'Sin programar') + '</h3><small>' + (proxP ? U.esc(U.fecha(proxP.fecha) + ' · ' + D.nombreCat(proxP.categoria_id)) : 'Programa partidos en Partidos') + '</small></div><a class="btn btn-secundario btn-pequeno" href="partidos.html">Ver</a></div></div>' +
      '</div>';
  }

  function tarjeta(etiqueta, valor, nota, textoValor) {
    return '<div class="tarjeta"><div class="etiqueta">' + U.esc(etiqueta) + '</div><div class="valor" style="font-size:' + (textoValor ? '1.05rem' : '1.7rem') + '">' + U.esc(valor) + '</div><small>' + U.esc(nota || '') + '</small></div>';
  }

  function leerUltimaCopia() {
    try { return localStorage.getItem('acx_ultima_copia') || null; } catch (e) { return null; }
  }

  ACX.dashboard = { iniciar };
})(window.ACX);
