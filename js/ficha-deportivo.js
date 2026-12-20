// AcademyX · Ficha de atleta: pestaña Deportivo (asistencia, evaluaciones, partidos y estadísticas)
(function (ACX) {
  'use strict';
  const U = ACX.ui;

  function iniciar() {
    const cont = U.qs('#ficha-contenido');
    if (!cont || !ACX.deportivo) return;
    const id = new URLSearchParams(location.search).get('id');
    let ultimo = '';

    function activar() {
      const a = ACX.store.get('atletas', id);
      if (!a) return;
      const activa = U.qs('.pestana.activa', cont);
      const tab = U.qs('#ficha-tab', cont);
      if (!activa || !tab) return;
      if (activa.dataset.tab !== 'deportivo') return;
      if (!/Etapa 4 \(Deportivo\)/.test(tab.textContent)) return;
      pintarTab(a, tab);
    }

    function pintarTab(a, tab) {
      const D = ACX.deportivo;

      // Asistencia
      const res = D.resumenAsistencia({ atletaId: a.id })[0] || null;
      const mini = (k, v, nota) => '<div class="dato"><span class="k">' + U.esc(k) + '</span><strong>' + U.esc(v) + '</strong>' + (nota ? ' <small class="sec">' + U.esc(nota) + '</small>' : '') + '</div>';
      let html = '<h3 class="mb-1">Asistencia</h3>';
      if (res && res.registradas) {
        const pct = res.pct === null ? '—' : Math.round(res.pct) + ' %';
        html += '<div class="rejilla rejilla-2 mb-2">' +
          mini('Asistencia', pct, res.pct === null ? '' : (res.pct >= 85 ? 'Muy buena' : res.pct >= 70 ? 'Aceptable' : 'Baja')) +
          mini('Sesiones registradas', String(res.registradas), 'Presentes ' + res.presentes + ' · Tarde ' + res.tarde) +
          mini('Ausencias', String(res.justificadas + res.ausentes), 'Justificadas ' + res.justificadas + ' · Sin avisar ' + res.ausentes) +
          mini('Pausas', String(res.pausas), 'No cuentan en el porcentaje') +
          '</div>';
      } else {
        html += '<p class="sec mb-2">Sin asistencias registradas.</p>';
      }

      // Evaluaciones
      const evs = D.evaluaciones({ atletaId: a.id });
      html += '<h3 class="mb-1 mt-2">Evaluaciones</h3>';
      if (evs.length) {
        html += '<div class="lista-filas mb-2">' + evs.slice(0, 8).map((e) => '<div class="fila-item"><div class="crece"><strong>' + U.esc(U.fecha(e.fecha)) + '</strong> · ' + U.esc(e.nivel || 'Sin nivel') + (e.posicion ? ' · ' + U.esc(e.posicion) : '') + '<br><small class="sec">' + U.esc(e.evaluador_nombre || '') + (e.comentario ? ' · ' + U.esc(e.comentario) : '') + '</small></div></div>').join('') + '</div>';
      } else {
        html += '<p class="sec mb-2">Sin evaluaciones registradas.</p>';
      }
      html += '<div class="barra-acciones mb-2"><a class="btn btn-primario btn-pequeno" href="evaluaciones.html?atleta=' + encodeURIComponent(a.id) + '&nueva=1">+ Nueva evaluación</a><a class="btn btn-secundario btn-pequeno" href="evaluaciones.html?atleta=' + encodeURIComponent(a.id) + '">Ver todas</a></div>';

      // Partidos y estadísticas
      html += '<h3 class="mb-1 mt-2">Partidos y estadísticas</h3>';
      const filas = ACX.store.tabla('partido_atletas').filter((x) => String(x.atleta_id) === String(a.id) && (x.convocada !== false || D.STATS.some((s) => Number(x[s[0]] || 0) > 0)));
      const jugados = D.partidos({ estado: 'jugado' });
      const mios = filas.map((x) => ({ row: x, partido: jugados.find((p) => String(p.id) === String(x.partido_id)) })).filter((x) => x.partido)
        .sort((x, y) => String(y.partido.fecha).localeCompare(String(x.partido.fecha)));
      if (mios.length) {
        const tot = {};
        D.STATS.forEach((s) => { tot[s[0]] = mios.reduce((sum, x) => sum + Number(x.row[s[0]] || 0), 0); });
        html += '<div class="rejilla rejilla-4 mb-2">' +
          mini('Partidos jugados', String(mios.length)) +
          mini('Puntos', String(tot.puntos), 'Promedio ' + (tot.puntos / mios.length).toFixed(1)) +
          D.STATS.filter((s) => s[0] !== 'puntos').map((s) => mini(s[1], String(tot[s[0]]))).join('') +
          '</div>';
        html += '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Fecha</th><th>Rival</th><th>Resultado</th><th class="texto-derecha">Puntos</th><th class="texto-derecha">Aces</th><th class="texto-derecha">Bloqueos</th></tr></thead><tbody>' +
          mios.slice(0, 10).map((x) => '<tr><td style="white-space:nowrap">' + U.esc(U.fecha(x.partido.fecha)) + '</td><td>' + U.esc(x.partido.rival || '—') + '</td><td>' + U.esc(D.resultadoTexto(x.partido) || '—') + '</td><td class="texto-derecha">' + Number(x.row.puntos || 0) + '</td><td class="texto-derecha">' + Number(x.row.aces || 0) + '</td><td class="texto-derecha">' + Number(x.row.bloqueos || 0) + '</td></tr>').join('') +
          '</tbody></table></div>';
      } else {
        html += '<p class="sec mb-2">Sin estadísticas de partidos.</p>';
      }
      html += '<div class="barra-acciones mt-2"><a class="btn btn-secundario btn-pequeno" href="partidos.html">Ver partidos</a><a class="btn btn-secundario btn-pequeno" href="estadisticas.html">Ver estadísticas</a></div>';

      tab.innerHTML = html;
    }

    const obs = new MutationObserver(U.debounce(() => {
      const activa = U.qs('.pestana.activa', cont);
      const tab = U.qs('#ficha-tab', cont);
      const firma = (activa ? activa.dataset.tab : '') + '|' + (tab ? tab.textContent.length : 0);
      if (firma === ultimo) return;
      ultimo = firma;
      activar();
      const tab2 = U.qs('#ficha-tab', cont);
      if (tab2) ultimo = (U.qs('.pestana.activa', cont) ? U.qs('.pestana.activa', cont).dataset.tab : '') + '|' + tab2.textContent.length;
    }, 40));
    obs.observe(cont, { childList: true, subtree: true });
    activar();
  }

  ACX.fichaDeportivo = { iniciar };
})(window.ACX);
