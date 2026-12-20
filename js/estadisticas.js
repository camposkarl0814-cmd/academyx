// AcademyX · Estadísticas: resumen por atleta, por categoría y líderes
(function (ACX) {
  'use strict';
  const U = ACX.ui, D = ACX.deportivo;

  function iniciar() {
    const cont = U.qs('#estadisticas-contenido');
    if (!D.esAdmin() && !ACX.permisos.esEntrenador()) { cont.innerHTML = '<div class="vacio"><h3>Sin acceso</h3></div>'; return; }
    const hoy = U.hoyISO();
    const filtro = { temporadaId: '', categoriaId: '', desde: '', hasta: '' };
    let orden = { campo: 'puntos', dir: -1 };

    cont.innerHTML =
      '<div class="pagina-cabecera"><div><h1>Estadísticas</h1><p>Resumen de partidos y asistencia por atleta y por categoría.</p></div></div>' +
      '<div class="tarjeta mb-2"><div class="rejilla-campos">' +
      '<div class="campo-grupo"><label for="es-ftemp">Temporada</label><select class="campo" id="es-ftemp"></select></div>' +
      '<div class="campo-grupo"><label for="es-fcat">Categoría</label><select class="campo" id="es-fcat"></select></div>' +
      '<div class="campo-grupo"><label for="es-desde">Desde</label><input class="campo" id="es-desde" type="date"></div>' +
      '<div class="campo-grupo"><label for="es-hasta">Hasta</label><input class="campo" id="es-hasta" type="date"></div>' +
      '</div><p class="ayuda mt-1">Si eliges una temporada sin fechas, se usan las fechas de esa temporada. Toca el título de una columna para ordenar.</p></div>' +
      '<div id="es-cont"></div>';

    function filtroEfectivo() {
      const t = filtro.temporadaId ? D.temporada(filtro.temporadaId) : null;
      return {
        temporadaId: filtro.temporadaId || '',
        categoriaId: filtro.categoriaId || '',
        desde: filtro.desde || (t && t.inicio) || '',
        hasta: filtro.hasta || (t && t.fin) || ''
      };
    }

    function pintar() {
      U.qs('#es-ftemp').innerHTML = '<option value="">Todas</option>' + D.temporadas().map((t) => '<option value="' + t.id + '"' + (filtro.temporadaId === t.id ? ' selected' : '') + '>' + U.esc(t.nombre + ' (' + t.anio + ')') + '</option>').join('');
      U.qs('#es-fcat').innerHTML = '<option value="">Todas</option>' + D.categoriasVisibles(false).map((c) => '<option value="' + c.id + '"' + (filtro.categoriaId === c.id ? ' selected' : '') + '>' + U.esc(c.nombre) + '</option>').join('');
      const f = filtroEfectivo();
      const filas = D.estadisticasAtletas(f);
      const cats = D.resumenCategorias(f);
      const box = U.qs('#es-cont', cont);
      const pct = (p) => p === null || p === undefined ? '<span class="sec">—</span>' : U.badge(Math.round(p) + ' %', p >= 85 ? 'exito' : p >= 70 ? 'aviso' : 'peligro');

      let html = '';
      // Líderes
      const conPartidos = filas.filter((r) => r.partidos > 0);
      const lider = (titulo, lista, campo, fmt) => '<div class="tarjeta"><h2>' + U.esc(titulo) + '</h2>' + (lista.length
        ? '<div class="lista-filas">' + lista.map((r, i) => '<div class="fila-item"><span class="avatar pequeña">' + (i + 1) + '</span><div class="crece"><strong>' + U.esc(r.atleta_nombre || '—') + '</strong><br><small class="sec">' + U.esc(D.nombreCat(r.categoria_id)) + '</small></div><strong>' + U.esc(fmt(r[campo])) + '</strong></div>').join('') + '</div>'
        : '<p class="sec">Sin datos todavía.</p>') + '</div>';
      const topPuntos = conPartidos.slice().sort((a, b) => b.puntos - a.puntos).slice(0, 5);
      const topAces = conPartidos.slice().sort((a, b) => b.aces - a.aces).slice(0, 5);
      const topAsist = filas.filter((r) => r.asistencia !== null).sort((a, b) => b.asistencia - a.asistencia).slice(0, 5);
      html += '<div class="rejilla rejilla-3 mb-2">' +
        lider('Más puntos', topPuntos, 'puntos', (v) => String(v)) +
        lider('Más aces', topAces, 'aces', (v) => String(v)) +
        lider('Mejor asistencia', topAsist, 'asistencia', (v) => Math.round(v) + ' %') +
        '</div>';

      // Por atleta
      const cols = [
        ['atleta_nombre', 'Atleta', false], ['categoria', 'Categoría', false], ['partidos', 'Partidos', true], ['puntos', 'Puntos', true], ['promedio', 'Promedio', true],
        ['saques', 'Saques', true], ['aces', 'Aces', true], ['ataques', 'Ataques', true], ['bloqueos', 'Bloqueos', true], ['defensas', 'Defensas', true], ['errores', 'Errores', true], ['asistencia', 'Asistencia', true]
      ];
      const valor = (r, c) => c === 'atleta_nombre' ? r.atleta_nombre : c === 'categoria' ? D.nombreCat(r.categoria_id) : r[c];
      filas.sort((a, b) => {
        const va = valor(a, orden.campo), vb = valor(b, orden.campo);
        if (orden.campo === 'atleta_nombre' || orden.campo === 'categoria') return orden.dir * U.normalizar(va || '').localeCompare(U.normalizar(vb || ''));
        const na = va === null || va === undefined ? -1 : Number(va), nb = vb === null || vb === undefined ? -1 : Number(vb);
        return orden.dir * (na - nb);
      });
      html += '<div class="tarjeta mb-2"><div class="fila entre envuelve mb-2"><h2 style="margin:0">Por atleta</h2><span class="pequeno sec">' + filas.length + ' atleta' + (filas.length === 1 ? '' : 's') + '</span></div>';
      if (!filas.length) html += '<div class="vacio"><div class="icono">▥</div><h3>Sin datos</h3><p>Cuando registres asistencias o actas de partidos, aquí verás las estadísticas.</p></div>';
      else {
        html += '<div class="tabla-envoltura"><table class="tabla"><thead><tr>' + cols.map(([c, t, num]) => '<th class="' + (num ? 'texto-derecha' : '') + '" style="cursor:pointer" data-orden="' + c + '">' + U.esc(t) + (orden.campo === c ? (orden.dir < 0 ? ' ▼' : ' ▲') : '') + '</th>').join('') + '</tr></thead><tbody>' +
          filas.map((r) => '<tr><td><strong>' + U.esc(r.atleta_nombre || '—') + '</strong>' + (r.atleta_codigo ? '<br><small class="sec">' + U.esc(r.atleta_codigo) + '</small>' : '') + '</td><td>' + U.esc(D.nombreCat(r.categoria_id)) + '</td>' +
            '<td class="texto-derecha">' + r.partidos + '</td><td class="texto-derecha">' + r.puntos + '</td><td class="texto-derecha">' + r.promedio.toFixed(1) + '</td>' +
            '<td class="texto-derecha">' + r.saques + '</td><td class="texto-derecha">' + r.aces + '</td><td class="texto-derecha">' + r.ataques + '</td><td class="texto-derecha">' + r.bloqueos + '</td><td class="texto-derecha">' + r.defensas + '</td><td class="texto-derecha">' + r.errores + '</td><td class="texto-derecha">' + pct(r.asistencia) + '</td></tr>').join('') +
          '</tbody></table></div>';
      }
      html += '</div>';

      // Por categoría
      html += '<div class="tarjeta"><h2>Por categoría</h2>';
      const jugadas = cats.filter((c) => c.jugados > 0);
      if (!jugadas.length) html += '<p class="sec">Sin partidos jugados en el rango elegido.</p>';
      else html += '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Categoría</th><th class="texto-derecha">Jugados</th><th class="texto-derecha">Ganados</th><th class="texto-derecha">Perdidos</th><th class="texto-derecha">Sets a favor</th><th class="texto-derecha">Sets en contra</th></tr></thead><tbody>' +
        jugadas.map((c) => '<tr><td><strong>' + U.esc(c.nombre) + '</strong></td><td class="texto-derecha">' + c.jugados + '</td><td class="texto-derecha">' + U.badge(String(c.ganados), c.ganados ? 'exito' : 'neutro') + '</td><td class="texto-derecha">' + U.badge(String(c.perdidos), c.perdidos ? 'peligro' : 'neutro') + '</td><td class="texto-derecha">' + c.sets_favor + '</td><td class="texto-derecha">' + c.sets_contra + '</td></tr>').join('') +
        '</tbody></table></div>';
      html += '</div>';

      box.innerHTML = html;
      U.qsa('[data-orden]', box).forEach((th) => th.addEventListener('click', () => {
        const c = th.dataset.orden;
        if (orden.campo === c) orden.dir = -orden.dir; else { orden.campo = c; orden.dir = (c === 'atleta_nombre' || c === 'categoria') ? 1 : -1; }
        pintar();
      }));
    }

    U.qs('#es-ftemp').addEventListener('change', (e) => { filtro.temporadaId = e.target.value; pintar(); });
    U.qs('#es-fcat').addEventListener('change', (e) => { filtro.categoriaId = e.target.value; pintar(); });
    U.qs('#es-desde').addEventListener('change', (e) => { filtro.desde = e.target.value; pintar(); });
    U.qs('#es-hasta').addEventListener('change', (e) => { filtro.hasta = e.target.value; pintar(); });
    pintar();
    window.addEventListener('acx:sync', U.debounce(pintar, 600));
  }

  ACX.estadisticasPag = { iniciar };
})(window.ACX);
