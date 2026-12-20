// AcademyX · Asistencia: pase de lista por sesión y resumen por atleta
(function (ACX) {
  'use strict';
  const U = ACX.ui, D = ACX.deportivo;

  function iniciar() {
    const cont = U.qs('#asistencia-contenido');
    if (!D.esAdmin() && !ACX.permisos.esEntrenador()) { cont.innerHTML = '<div class="vacio"><h3>Sin acceso</h3></div>'; return; }
    const hoy = U.hoyISO();
    const qp = new URLSearchParams(location.search);
    let entId = qp.get('entrenamiento') || null;
    let vista = qp.get('vista') === 'resumen' ? 'resumen' : 'lista';
    const filtroS = { categoriaId: '', mes: hoy.slice(0, 7) };
    const filtroR = { categoriaId: '', desde: '', hasta: '' };

    function catOptions(sel) {
      return '<option value="">Todas</option>' + D.categoriasVisibles(false).map((c) => '<option value="' + c.id + '"' + (String(sel || '') === String(c.id) ? ' selected' : '') + '>' + U.esc(c.nombre) + '</option>').join('');
    }

    function pintar() {
      let html = '<div class="pagina-cabecera"><div><h1>Asistencia</h1><p>Pasa lista en cada entrenamiento y revisa la asistencia por atleta.</p></div></div>' +
        '<div class="pestanas mb-2"><button class="pestana' + (vista === 'lista' ? ' activa' : '') + '" data-asist-tab="lista">Pasar lista</button><button class="pestana' + (vista === 'resumen' ? ' activa' : '') + '" data-asist-tab="resumen">Resumen por atleta</button></div>' +
        '<div id="as-cont"></div>';
      cont.innerHTML = html;
      U.qsa('[data-asist-tab]', cont).forEach((b) => b.addEventListener('click', () => { vista = b.dataset.asistTab; pintar(); }));
      if (vista === 'resumen') pintarResumen(); else { if (entId) pintarRoster(); else pintarSesiones(); }
    }

    // ---------- Lista de sesiones ----------
    function pintarSesiones() {
      const c = U.qs('#as-cont', cont);
      c.innerHTML = '<div class="tarjeta mb-2"><div class="rejilla-campos">' +
        '<div class="campo-grupo"><label for="as-fcat">Categoría</label><select class="campo" id="as-fcat">' + catOptions(filtroS.categoriaId) + '</select></div>' +
        '<div class="campo-grupo"><label for="as-fmes">Mes</label><input class="campo" id="as-fmes" type="month" value="' + U.esc(filtroS.mes) + '"></div>' +
        '</div><p class="ayuda mt-1">Solo se puede pasar lista el día de la sesión o después. Las sesiones futuras aparecen como "Aún no".</p></div>' +
        '<div class="tarjeta"><div id="as-sesiones"></div></div>';
      U.qs('#as-fcat', c).addEventListener('change', (ev) => { filtroS.categoriaId = ev.target.value; pintarSesiones(); });
      U.qs('#as-fmes', c).addEventListener('change', (ev) => { filtroS.mes = ev.target.value; pintarSesiones(); });
      const filas = D.entrenamientos({ categoriaId: filtroS.categoriaId, mes: filtroS.mes });
      const box = U.qs('#as-sesiones', c);
      if (!filas.length) {
        box.innerHTML = '<div class="vacio"><div class="icono">✓</div><h3>Sin sesiones</h3><p>No hay entrenamientos en ese mes' + (D.categoriasVisibles(false).length ? '.' : ' o no tienes categorías asignadas.') + '</p></div>';
        return;
      }
      box.innerHTML = '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Fecha</th><th>Hora</th><th>Categoría</th><th>Lugar</th><th>Estado</th><th></th></tr></thead><tbody>' +
        filas.slice(0, 200).map((e) => {
          const futura = String(e.fecha || '') > hoy;
          let acc;
          if (e.estado === 'cancelado') acc = '<span class="pequeno sec">Cancelada</span>';
          else if (futura) acc = '<span class="pequeno sec">Aún no</span>';
          else acc = '<button class="btn btn-primario btn-pequeno" data-lista="' + e.id + '">' + (e.estado === 'realizado' ? 'Ver lista' : 'Pasar lista') + '</button>';
          return '<tr><td style="white-space:nowrap">' + U.esc(U.fecha(e.fecha)) + '</td><td>' + U.esc(e.hora_inicio || '—') + '</td><td>' + U.esc(D.nombreCat(e.categoria_id)) + '</td><td>' + U.esc(e.lugar || '—') + '</td><td>' + D.badgeDe(e.estado, D.ESTADOS_SESION) + '</td><td><div class="fila" style="gap:6px">' + acc + '</div></td></tr>';
        }).join('') + '</tbody></table></div>';
      U.qsa('[data-lista]', box).forEach((b) => b.addEventListener('click', () => { entId = b.dataset.lista; pintarRoster(); }));
    }

    // ---------- Lista de asistencia de una sesión ----------
    function pintarRoster() {
      const c = U.qs('#as-cont', cont);
      const ses = ACX.store.get('entrenamientos', entId);
      if (!ses || !D.puedeVerCat(ses.categoria_id)) {
        entId = null; U.toast('No se encontró la sesión', 'aviso'); pintarSesiones(); return;
      }
      const cerrada = D.cerrada(ses.temporada_id);
      const futura = String(ses.fecha || '') > hoy;
      let html = '<div class="tarjeta mb-2"><div class="fila entre envuelve mb-2" style="gap:10px"><div><h2 style="margin:0">' + U.esc(D.nombreCat(ses.categoria_id)) + ' · ' + U.esc(U.fecha(ses.fecha)) + '</h2>' +
        '<small>' + U.esc((ses.hora_inicio || '—') + (ses.hora_fin ? ' a ' + ses.hora_fin : '')) + (ses.lugar ? ' · ' + U.esc(ses.lugar) : '') + (ses.contenido ? ' · ' + U.esc(ses.contenido) : '') + '</small></div>' +
        '<div class="fila" style="gap:8px;align-items:center">' + D.badgeDe(ses.estado, D.ESTADOS_SESION) + '<button class="btn btn-secundario btn-pequeno" id="as-volver">← Volver a sesiones</button></div></div></div>';
      c.innerHTML = html + '<div id="as-roster"></div>';
      U.qs('#as-volver', c).addEventListener('click', () => { entId = null; pintarSesiones(); });
      const box = U.qs('#as-roster', c);
      if (futura) { box.innerHTML = '<div class="alerta alerta-aviso">Aún no se puede pasar lista: la sesión es el ' + U.esc(U.fecha(ses.fecha)) + '.</div>'; return; }
      if (ses.estado === 'cancelado') { box.innerHTML = '<div class="alerta alerta-aviso">La sesión está cancelada' + (ses.motivo_cancelacion ? ': ' + U.esc(ses.motivo_cancelacion) : '') + '.</div>'; return; }
      const soloLectura = cerrada;
      const existentes = {};
      D.asistenciasDe(ses.id).forEach((a) => { existentes[String(a.atleta_id)] = a; });
      const atletas = D.atletasDeCat(ses.categoria_id, false);
      const extras = D.asistenciasDe(ses.id).filter((a) => !atletas.some((x) => String(x.id) === String(a.atleta_id))).map((a) => ({ id: a.atleta_id, nombres: a.atleta_nombre || '', apellidos: '', codigo: a.atleta_codigo, esExtra: true }));
      const todos = atletas.concat(extras);
      if (!todos.length) { box.innerHTML = '<div class="tarjeta"><div class="vacio"><div class="icono">✓</div><h3>Sin atletas</h3><p>No hay atletas activas en esta categoría.</p></div></div>'; return; }
      html = '<div class="tarjeta">' + (soloLectura ? '<div class="alerta alerta-info mb-2">La temporada está cerrada: la lista es de solo lectura.</div>' : '') +
        '<div class="fila entre envuelve mb-2"><span class="pequeno sec" id="as-resumen"></span>' + (soloLectura ? '' : '<div class="barra-acciones"><button class="btn btn-secundario btn-pequeno" id="as-todos">Todos presentes</button><button class="btn btn-primario" id="as-guardar">Guardar asistencia</button></div>') + '</div>' +
        '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Atleta</th><th>Estado</th><th>Motivo (si está ausente)</th></tr></thead><tbody>' +
        todos.map((a) => {
          const ex = existentes[String(a.id)];
          const pausa = D.enPausa(a.id, ses.fecha);
          const estado = ex ? ex.estado : (pausa ? 'pausa' : 'presente');
          const nombre = D.nombreAtleta(a) || a.nombres || '—';
          return '<tr data-atleta="' + a.id + '" data-codigo="' + U.esc(a.codigo || '') + '" data-nombre="' + U.esc(nombre) + '"' + (pausa ? ' data-pausa="1"' : '') + '>' +
            '<td><strong>' + U.esc(nombre) + '</strong>' + (a.codigo ? '<br><small class="sec">' + U.esc(a.codigo) + '</small>' : '') + (pausa ? ' ' + U.badge('En pausa', 'neutro') : '') + '</td>' +
            '<td><select class="campo as-est' + (soloLectura ? ' as-ro' : '') + '"' + (soloLectura ? ' disabled' : '') + '>' + Object.keys(D.ESTADOS_ASISTENCIA).map((k) => '<option value="' + k + '"' + (estado === k ? ' selected' : '') + '>' + U.esc(D.ESTADOS_ASISTENCIA[k].label) + '</option>').join('') + '</select></td>' +
            '<td><input class="campo as-mot" value="' + U.esc(ex ? ex.motivo || '' : '') + '" placeholder="Ej.: avisó por lesión"' + (soloLectura ? ' disabled' : '') + '></td></tr>';
        }).join('') + '</tbody></table></div></div>';
      box.innerHTML = html;

      function contar() {
        const m = {};
        U.qsa('tr[data-atleta]', box).forEach((tr) => { const v = U.qs('.as-est', tr).value; m[v] = (m[v] || 0) + 1; });
        U.qs('#as-resumen', box).textContent = Object.keys(m).sort().map((k) => (D.ESTADOS_ASISTENCIA[k] || { label: k }).label + ': ' + m[k]).join(' · ');
      }
      contar();
      U.qsa('.as-est', box).forEach((s) => s.addEventListener('change', contar));
      const bt = U.qs('#as-todos', box);
      if (bt) bt.addEventListener('click', () => {
        U.qsa('tr[data-atleta]', box).forEach((tr) => { if (tr.dataset.pausa !== '1') U.qs('.as-est', tr).value = 'presente'; });
        contar();
      });
      const bg = U.qs('#as-guardar', box);
      if (bg) bg.addEventListener('click', () => {
        const filas = U.qsa('tr[data-atleta]', box).map((tr) => {
          const aid = tr.dataset.atleta;
          const ex = existentes[String(aid)];
          const estado = U.qs('.as-est', tr).value;
          const motivo = U.qs('.as-mot', tr).value.trim();
          return Object.assign({}, ex || { id: U.uuid(), atleta_id: aid, atleta_codigo: tr.dataset.codigo || null, atleta_nombre: tr.dataset.nombre || null }, { estado, motivo: motivo || null });
        });
        const ses2 = D.guardarAsistencia(ses, filas);
        if (!ses2) return;
        U.toast('Asistencia guardada');
        pintarRoster();
      });
    }

    // ---------- Resumen por atleta ----------
    function pintarResumen() {
      const c = U.qs('#as-cont', cont);
      c.innerHTML = '<div class="tarjeta mb-2"><div class="rejilla-campos">' +
        '<div class="campo-grupo"><label for="ar-cat">Categoría</label><select class="campo" id="ar-cat">' + catOptions(filtroR.categoriaId) + '</select></div>' +
        '<div class="campo-grupo"><label for="ar-desde">Desde</label><input class="campo" id="ar-desde" type="date" value="' + U.esc(filtroR.desde) + '"></div>' +
        '<div class="campo-grupo"><label for="ar-hasta">Hasta</label><input class="campo" id="ar-hasta" type="date" value="' + U.esc(filtroR.hasta) + '"></div>' +
        '</div><p class="ayuda mt-1">El porcentaje cuenta presentes y llegadas tarde sobre las sesiones registradas, sin contar las pausas.</p></div>' +
        '<div class="tarjeta"><div id="ar-lista"></div></div>';
      U.qs('#ar-cat', c).addEventListener('change', (ev) => { filtroR.categoriaId = ev.target.value; pintarResumen(); });
      U.qs('#ar-desde', c).addEventListener('change', (ev) => { filtroR.desde = ev.target.value; pintarResumen(); });
      U.qs('#ar-hasta', c).addEventListener('change', (ev) => { filtroR.hasta = ev.target.value; pintarResumen(); });
      const filas = D.resumenAsistencia({ categoriaId: filtroR.categoriaId, desde: filtroR.desde, hasta: filtroR.hasta });
      const box = U.qs('#ar-lista', c);
      if (!filas.length) { box.innerHTML = '<div class="vacio"><div class="icono">✓</div><h3>Sin asistencia registrada</h3><p>Cuando guardes una lista aparecerá aquí el resumen por atleta.</p></div>'; return; }
      const pctBadge = (p) => p === null ? '<span class="sec">—</span>' : U.badge(Math.round(p) + ' %', p >= 85 ? 'exito' : p >= 70 ? 'aviso' : 'peligro');
      box.innerHTML = '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Atleta</th><th>Categoría</th><th class="texto-derecha">Registradas</th><th class="texto-derecha">Presentes</th><th class="texto-derecha">Tardes</th><th class="texto-derecha">Aus. justificadas</th><th class="texto-derecha">Aus. sin avisar</th><th class="texto-derecha">Pausas</th><th class="texto-derecha">% asistencia</th></tr></thead><tbody>' +
        filas.map((r) => '<tr><td><strong>' + U.esc(r.atleta_nombre) + '</strong>' + (r.atleta_codigo ? '<br><small class="sec">' + U.esc(r.atleta_codigo) + '</small>' : '') + '</td><td>' + U.esc(D.nombreCat(r.categoria_id)) + '</td>' +
          '<td class="texto-derecha">' + r.registradas + '</td><td class="texto-derecha">' + r.presentes + '</td><td class="texto-derecha">' + r.tarde + '</td><td class="texto-derecha">' + r.justificadas + '</td><td class="texto-derecha">' + r.ausentes + '</td><td class="texto-derecha">' + r.pausas + '</td><td class="texto-derecha">' + pctBadge(r.pct) + '</td></tr>').join('') +
        '</tbody></table></div>';
    }

    pintar();
    window.addEventListener('acx:sync', U.debounce(() => { if (vista === 'lista' && entId) pintarRoster(); else pintar(); }, 700));
  }

  ACX.asistenciaPag = { iniciar };
})(window.ACX);
