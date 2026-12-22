// AcademyX · Revisión: pendientes deportivos por categoría (asistencia, actas y evaluaciones)
(function (ACX) {
  'use strict';
  const U = ACX.ui;

  function iniciar() {
    const cont = U.qs('#revision-contenido');
    if (!cont) return;
    const admin = ACX.permisos.esAdmin();
    const misCats = admin ? null : ACX.permisos.categoriasAsignadas();
    const enMisCats = (catId) => admin || (misCats || []).map(String).includes(String(catId || ''));
    const cats = ACX.store.tabla('categorias');
    const nombreCat = (id) => (cats.find((c) => String(c.id) === String(id)) || {}).nombre || 'Sin categoría';

    function pintar() {
      const entrenamientos = ACX.store.tabla('entrenamientos').filter((e) => enMisCats(e.categoria_id));
      const asistencias = ACX.store.tabla('asistencias');
      const partidos = ACX.store.tabla('partidos').filter((p) => enMisCats(p.categoria_id));
      const partidoAtletas = ACX.store.tabla('partido_atletas');
      const evaluaciones = ACX.store.tabla('evaluaciones');
      const atletas = ACX.store.tabla('atletas').filter((a) => ACX.permisos.puedeVerAtleta(a));

      const sinAsistencia = entrenamientos
        .filter((e) => e.estado === 'realizado' && !asistencias.some((a) => String(a.entrenamiento_id) === String(e.id)))
        .sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')));
      const sinActa = partidos
        .filter((p) => p.estado === 'jugado' && !partidoAtletas.some((a) => String(a.partido_id) === String(p.id)))
        .sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')));
      const sinEvaluacion = atletas
        .filter((a) => a.estado === 'Activa' && !evaluaciones.some((e) => String(e.atleta_id) === String(a.id)))
        .sort((a, b) => String(a.nombres || '').localeCompare(String(b.nombres || '')));

      const total = sinAsistencia.length + sinActa.length + sinEvaluacion.length;
      const tarjeta = (et, val, nota, color) => '<div class="tarjeta"><div class="etiqueta">' + U.esc(et) + '</div><div class="valor" style="font-size:1.6rem' + (color ? ';color:' + color : '') + '">' + U.esc(String(val)) + '</div><small>' + U.esc(nota || '') + '</small></div>';
      const bloque = (titulo, sub, filas, vacio, href, boton) => '<div class="tarjeta mb-2"><div class="fila entre envuelve mb-2"><div><h2 style="margin:0">' + U.esc(titulo) + '</h2><small>' + U.esc(sub) + '</small></div>' + (filas.html.length ? '<a class="btn btn-secundario btn-pequeno" href="' + href + '">' + U.esc(boton) + '</a>' : '') + '</div>' +
        (filas.html.length
          ? '<div class="tabla-envoltura"><table class="tabla"><thead><tr>' + filas.tabla + '</tr></thead><tbody>' + filas.html.join('') + '</tbody></table></div>'
          : '<p class="sec">' + U.esc(vacio) + '</p>') + '</div>';

      const tblAsis = { tabla: '<th>Fecha</th><th>Categoría</th><th>Sesión</th><th></th>', html: sinAsistencia.slice(0, 50).map((e) =>
        '<tr><td style="white-space:nowrap">' + U.esc(U.fecha(e.fecha)) + '</td><td>' + U.esc(nombreCat(e.categoria_id)) + '</td><td>' + U.esc(e.contenido || e.lugar || 'Entrenamiento') + '</td><td><a class="btn btn-secundario btn-pequeno" href="asistencia.html">Pasar lista</a></td></tr>') };
      const tblActa = { tabla: '<th>Fecha</th><th>Categoría</th><th>Partido</th><th></th>', html: sinActa.slice(0, 50).map((p) =>
        '<tr><td style="white-space:nowrap">' + U.esc(U.fecha(p.fecha)) + '</td><td>' + U.esc(nombreCat(p.categoria_id)) + '</td><td>vs ' + U.esc(p.rival || '—') + '</td><td><a class="btn btn-secundario btn-pequeno" href="partidos.html">Ver partido</a></td></tr>') };
      const tblEval = { tabla: '<th>Atleta</th><th>Categoría</th><th>Estado</th><th></th>', html: sinEvaluacion.slice(0, 50).map((a) =>
        '<tr><td>' + U.esc(((a.nombres || '') + ' ' + (a.apellidos || '')).trim() || a.codigo || '—') + '</td><td>' + U.esc(nombreCat(a.categoria_id)) + '</td><td>' + U.esc(a.estado || '—') + '</td><td><a class="btn btn-secundario btn-pequeno" href="evaluaciones.html">Evaluar</a></td></tr>') };

      let html = '<div class="pagina-cabecera"><div><h1>Revisión</h1><p>Lo que falta por completar en el deportivo' + (admin ? '' : ' de tus categorías') + '.</p></div></div>';
      html += '<div class="rejilla rejilla-4 mb-2">' +
        tarjeta('Pendientes', total, 'En total', total ? 'var(--aviso)' : 'var(--exito)') +
        tarjeta('Sesiones sin asistencia', sinAsistencia.length, 'Entrenamientos realizados sin lista') +
        tarjeta('Partidos sin acta', sinActa.length, 'Partidos jugados sin estadísticas') +
        tarjeta('Atletas sin evaluación', sinEvaluacion.length, 'Atletas activas sin evaluación') +
        '</div>';
      if (!total) html += '<div class="alerta alerta-exito mb-2">✓ Todo al día: no hay pendientes deportivos.</div>';
      html += bloque('Entrenamientos realizados sin asistencia', 'Pasa lista a las sesiones ya realizadas.', tblAsis, 'No hay sesiones sin asistencia.', 'asistencia.html', 'Ir a Asistencia');
      html += bloque('Partidos jugados sin acta', 'Registra la convocatoria y las estadísticas del partido.', tblActa, 'No hay partidos sin acta.', 'partidos.html', 'Ir a Partidos');
      html += bloque('Atletas activas sin evaluación', 'Crea la primera evaluación técnica de cada atleta.', tblEval, 'Todas las atletas activas tienen al menos una evaluación.', 'evaluaciones.html', 'Ir a Evaluaciones');
      cont.innerHTML = html;
    }

    pintar();
    window.addEventListener('acx:sync', U.debounce(pintar, 500));
  }

  ACX.revision = { iniciar };
})(window.ACX);
