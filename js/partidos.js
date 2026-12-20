// AcademyX · Partidos: calendario, convocatoria, resultado, estadísticas por atleta y acta
(function (ACX) {
  'use strict';
  const U = ACX.ui, D = ACX.deportivo;

  function iniciar() {
    const cont = U.qs('#partidos-contenido');
    if (!D.esAdmin() && !ACX.permisos.esEntrenador()) { cont.innerHTML = '<div class="vacio"><h3>Sin acceso</h3></div>'; return; }
    const hoy = U.hoyISO();
    const filtro = { temporadaId: '', categoriaId: '', estado: '' };

    cont.innerHTML =
      '<div class="pagina-cabecera"><div><h1>Partidos</h1><p>Calendario, convocatoria, resultado y estadísticas por atleta.</p></div>' +
      '<div class="barra-acciones"><button class="btn btn-primario" id="pa-nuevo">+ Nuevo partido</button></div></div>' +
      '<div class="tarjeta mb-2"><div class="rejilla-campos">' +
      '<div class="campo-grupo"><label for="pa-ftemp">Temporada</label><select class="campo" id="pa-ftemp"></select></div>' +
      '<div class="campo-grupo"><label for="pa-fcat">Categoría</label><select class="campo" id="pa-fcat"></select></div>' +
      '<div class="campo-grupo"><label for="pa-fest">Estado</label><select class="campo" id="pa-fest"><option value="">Todos</option><option value="programado">Programados</option><option value="jugado">Jugados</option><option value="suspendido">Suspendidos</option></select></div>' +
      '</div></div>' +
      '<div class="tarjeta"><div class="fila entre envuelve mb-2"><h2 style="margin:0">Calendario</h2><span class="pequeno sec" id="pa-totales"></span></div><div id="pa-lista"></div></div>';

    const lista = U.qs('#pa-lista');

    function pintar() {
      U.qs('#pa-ftemp').innerHTML = '<option value="">Todas</option>' + D.temporadas().map((t) => '<option value="' + t.id + '"' + (filtro.temporadaId === t.id ? ' selected' : '') + '>' + U.esc(t.nombre + ' (' + t.anio + ')') + '</option>').join('');
      U.qs('#pa-fcat').innerHTML = '<option value="">Todas</option>' + D.categoriasVisibles(false).map((c) => '<option value="' + c.id + '"' + (filtro.categoriaId === c.id ? ' selected' : '') + '>' + U.esc(c.nombre) + '</option>').join('');
      U.qs('#pa-fest').value = filtro.estado;
      const filas = D.partidos({ temporadaId: filtro.temporadaId, categoriaId: filtro.categoriaId, estado: filtro.estado });
      const jugados = filas.filter((p) => p.estado === 'jugado').length;
      U.qs('#pa-totales').textContent = filas.length + ' partido' + (filas.length === 1 ? '' : 's') + ' · ' + jugados + ' jugado' + (jugados === 1 ? '' : 's');
      if (!filas.length) {
        lista.innerHTML = '<div class="vacio"><div class="icono">⚑</div><h3>Sin partidos</h3><p>' + (D.temporadaPorDefecto() ? 'Programa el primer partido de la temporada.' : 'Primero crea una temporada en Temporada.') + '</p></div>';
        return;
      }
      lista.innerHTML = '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Fecha</th><th>Hora</th><th>Rival</th><th>Torneo</th><th>Categoría</th><th>Condición</th><th>Resultado</th><th>Estado</th><th></th></tr></thead><tbody>' +
        filas.slice(0, 250).map((p) => {
          const cerrada = D.cerrada(p.temporada_id);
          const res = D.resultadoTexto(p);
          const resHTML = res ? U.badge(res, Number(p.sets_favor) >= Number(p.sets_contra) ? 'exito' : 'peligro') : '<span class="sec">—</span>';
          let acc = '<button class="btn btn-primario btn-pequeno" data-acta="' + p.id + '">' + (p.estado === 'jugado' ? 'Acta' : 'Resultado') + '</button>';
          if (!cerrada) {
            acc += '<button class="btn btn-secundario btn-pequeno" data-editar="' + p.id + '">Editar</button>';
            if (p.estado === 'programado') acc += '<button class="btn btn-peligro btn-pequeno" data-suspender="' + p.id + '">Suspender</button>';
          }
          return '<tr><td style="white-space:nowrap">' + U.esc(U.fecha(p.fecha)) + '</td><td>' + U.esc(p.hora || '—') + '</td><td><strong>' + U.esc(p.rival || '—') + '</strong></td><td>' + U.esc(p.torneo || '—') + '</td><td>' + U.esc(D.nombreCat(p.categoria_id)) + '</td><td>' + U.esc(D.CONDICIONES[p.condicion] || '—') + '</td>' +
            '<td>' + resHTML + '</td><td>' + D.badgeDe(p.estado, D.ESTADOS_PARTIDO) + (p.estado === 'suspendido' && p.motivo_suspension ? '<br><small>' + U.esc(p.motivo_suspension) + '</small>' : '') + '</td><td><div class="fila" style="gap:6px">' + acc + '</div></td></tr>';
        }).join('') + '</tbody></table></div>' + (filas.length > 250 ? '<p class="pequeno mt-1">Se muestran los 250 partidos más recientes de ' + filas.length + '.</p>' : '');
      U.qsa('[data-acta]', lista).forEach((b) => b.addEventListener('click', () => { const p = ACX.store.get('partidos', b.dataset.acta); if (p) abrirActa(p); }));
      U.qsa('[data-editar]', lista).forEach((b) => b.addEventListener('click', () => { const p = ACX.store.get('partidos', b.dataset.editar); if (p) abrirFormulario(p); }));
      U.qsa('[data-suspender]', lista).forEach((b) => b.addEventListener('click', () => { const p = ACX.store.get('partidos', b.dataset.suspender); if (p) abrirSuspender(p); }));
    }

    function abrirFormulario(p) {
      const edit = !!p;
      if (edit && D.cerrada(p.temporada_id)) { U.toast('La temporada está cerrada. No se puede cambiar.', 'error'); return; }
      const temps = D.temporadas().filter((t) => t.estado !== 'cerrada');
      if (!temps.length) { U.toast('Primero crea y activa una temporada', 'aviso'); return; }
      const cats = D.categoriasVisibles(false);
      if (!cats.length) { U.toast('No tienes categorías asignadas', 'aviso'); return; }
      const tDef = edit ? p.temporada_id : ((D.temporadaActiva() || temps[0]).id);
      const cDef = edit ? p.categoria_id : cats[0].id;
      const html =
        '<div class="rejilla-campos">' +
        '<div class="campo-grupo"><label for="pf_temp">Temporada *</label><select class="campo" id="pf_temp">' + temps.map((t) => '<option value="' + t.id + '"' + (String(tDef) === String(t.id) ? ' selected' : '') + '>' + U.esc(t.nombre + ' (' + t.anio + ')') + '</option>').join('') + '</select></div>' +
        '<div class="campo-grupo"><label for="pf_cat">Categoría *</label><select class="campo" id="pf_cat">' + cats.map((c) => '<option value="' + c.id + '"' + (String(cDef) === String(c.id) ? ' selected' : '') + '>' + U.esc(c.nombre) + '</option>').join('') + '</select></div>' +
        '<div class="campo-grupo"><label for="pf_fecha">Fecha *</label><input class="campo" id="pf_fecha" type="date" value="' + U.esc(edit ? p.fecha : hoy) + '"></div>' +
        '<div class="campo-grupo"><label for="pf_hora">Hora</label><input class="campo" id="pf_hora" type="time" value="' + U.esc(edit ? p.hora || '' : '') + '"></div>' +
        '<div class="campo-grupo"><label for="pf_rival">Rival *</label><input class="campo" id="pf_rival" value="' + U.esc(edit ? p.rival || '' : '') + '" placeholder="Nombre del equipo rival"></div>' +
        '<div class="campo-grupo"><label for="pf_torneo">Torneo o evento</label><input class="campo" id="pf_torneo" value="' + U.esc(edit ? p.torneo || '' : '') + '" placeholder="Opcional"></div>' +
        '<div class="campo-grupo"><label for="pf_cond">Condición</label><select class="campo" id="pf_cond">' + Object.keys(D.CONDICIONES).map((k) => '<option value="' + k + '"' + (edit && p.condicion === k ? ' selected' : '') + '>' + D.CONDICIONES[k] + '</option>').join('') + '</select></div>' +
        '<div class="campo-grupo"><label for="pf_lugar">Lugar</label><input class="campo" id="pf_lugar" value="' + U.esc(edit ? p.lugar || '' : '') + '" placeholder="Ej.: Gimnasio Roberto Durán"></div>' +
        '</div>' +
        '<div class="campo-grupo"><label for="pf_notas">Notas</label><input class="campo" id="pf_notas" value="' + U.esc(edit ? p.notas || '' : '') + '" placeholder="Opcional"></div>' +
        (edit && p.estado === 'jugado' ? '<p class="ayuda mt-1">El resultado y las estadísticas se editan con el botón "Acta".</p>' : '');
      U.modal({
        titulo: edit ? 'Editar partido' : 'Nuevo partido', ancha: true, html,
        pie: [{ texto: 'Cancelar', clase: 'btn-secundario' }, { texto: edit ? 'Guardar cambios' : 'Programar partido', clase: 'btn-primario', onClick: (fondo) => {
          const g = (id) => { const el = U.qs('#' + id, fondo); return el ? el.value.trim() : ''; };
          const temporada_id = g('pf_temp'), categoria_id = g('pf_cat'), fecha = g('pf_fecha'), rival = g('pf_rival');
          if (!temporada_id) { U.toast('Elige la temporada', 'error'); return false; }
          if (!categoria_id) { U.toast('Elige la categoría', 'error'); return false; }
          if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) { U.toast('Elige la fecha del partido', 'error'); return false; }
          if (!rival) { U.toast('Escribe el rival', 'error'); return false; }
          const fila = D.guardarPartido({ temporada_id, categoria_id, fecha, hora: g('pf_hora') || null, rival, torneo: g('pf_torneo') || null, condicion: g('pf_cond') || 'casa', lugar: g('pf_lugar') || null, notas: g('pf_notas') || null }, p);
          if (!fila) return false;
          U.toast(edit ? 'Partido actualizado' : 'Partido programado');
          pintar();
          return true;
        } }]
      });
    }

    function abrirSuspender(p) {
      U.modal({
        titulo: 'Suspender partido',
        html: '<p class="sec">Partido contra <strong>' + U.esc(p.rival) + '</strong> del ' + U.esc(U.fecha(p.fecha)) + '. El partido no se borra: queda suspendido con su motivo.</p>' +
          '<div class="campo-grupo"><label for="ps_motivo">Motivo de la suspensión *</label><input class="campo" id="ps_motivo"></div>',
        pie: [{ texto: 'Volver', clase: 'btn-secundario' }, { texto: 'Suspender partido', clase: 'btn-peligro', onClick: (fondo) => {
          const motivo = U.qs('#ps_motivo', fondo).value.trim();
          if (!D.suspenderPartido(p, motivo)) return false;
          U.toast('Partido suspendido');
          pintar();
          return true;
        } }]
      });
    }

    function abrirActa(p) {
      if (p.estado === 'suspendido' || p.estado === 'cancelado') {
        U.modal({ titulo: 'Partido ' + (D.ESTADOS_PARTIDO[p.estado] || {}).label, html: '<p class="sec">Este partido está ' + U.esc((D.ESTADOS_PARTIDO[p.estado] || {}).label || p.estado).toLowerCase() + (p.motivo_suspension ? ': ' + U.esc(p.motivo_suspension) : '') + '. No tiene acta ni resultado.</p>', pie: [{ texto: 'Cerrar', clase: 'btn-secundario' }] });
        return;
      }
      const cerrada = D.cerrada(p.temporada_id);
      const existentes = {};
      D.convocadosDe(p.id).forEach((r) => { existentes[String(r.atleta_id)] = r; });
      const atletas = D.atletasDeCat(p.categoria_id, false);
      const extras = D.convocadosDe(p.id).filter((r) => r.convocada !== false && !atletas.some((a) => String(a.id) === String(r.atleta_id))).map((r) => ({ id: r.atleta_id, nombres: r.atleta_nombre || '', apellidos: '', codigo: r.atleta_codigo || '', esExtra: true }));
      const todos = atletas.concat(extras);
      if (!todos.length) { U.toast('No hay atletas activas en esa categoría', 'aviso'); return; }
      const numVal = (v) => v === null || v === undefined || v === '' ? 0 : Number(v);
      const html =
        '<p class="sec">Partido contra <strong>' + U.esc(p.rival) + '</strong> · ' + U.esc(U.fecha(p.fecha)) + (p.hora ? ' ' + U.esc(p.hora) : '') + ' · ' + U.esc(D.nombreCat(p.categoria_id)) + (p.torneo ? ' · ' + U.esc(p.torneo) : '') + '</p>' +
        (cerrada ? '<div class="alerta alerta-info mb-2">La temporada está cerrada: el acta es de solo lectura.</div>' : '') +
        '<div class="rejilla-campos mb-2">' +
        '<div class="campo-grupo"><label for="ac_fav">Sets a favor (academia) *</label><input class="campo" id="ac_fav" type="number" min="0" max="5" step="1" value="' + U.esc(p.sets_favor !== null && p.sets_favor !== undefined ? p.sets_favor : '') + '"' + (cerrada ? ' disabled' : '') + '></div>' +
        '<div class="campo-grupo"><label for="ac_con">Sets en contra (rival) *</label><input class="campo" id="ac_con" type="number" min="0" max="5" step="1" value="' + U.esc(p.sets_contra !== null && p.sets_contra !== undefined ? p.sets_contra : '') + '"' + (cerrada ? ' disabled' : '') + '></div>' +
        '<div class="campo-grupo"><label for="ac_par">Parciales</label><input class="campo" id="ac_par" value="' + U.esc(p.parciales || '') + '" placeholder="Ej.: 25-20, 22-25, 25-18"' + (cerrada ? ' disabled' : '') + '></div>' +
        '</div>' +
        '<h3 class="mb-1">Convocatoria y estadísticas por atleta</h3>' +
        '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Conv.</th><th>Atleta</th>' + D.STATS.map((s) => '<th class="texto-derecha">' + U.esc(s[1]) + '</th>').join('') + '</tr></thead><tbody>' +
        todos.map((a) => {
          const ex = existentes[String(a.id)] || {};
          const convocada = ex.id ? ex.convocada !== false : false;
          const nombre = D.nombreAtleta(a) || a.nombres || '—';
          return '<tr data-atleta="' + a.id + '" data-codigo="' + U.esc(a.codigo || '') + '" data-nombre="' + U.esc(nombre) + '">' +
            '<td><input type="checkbox" class="ac-conv"' + (convocada ? ' checked' : '') + (cerrada ? ' disabled' : '') + '></td>' +
            '<td><strong>' + U.esc(nombre) + '</strong>' + (a.codigo ? '<br><small class="sec">' + U.esc(a.codigo) + '</small>' : '') + '</td>' +
            D.STATS.map((s) => '<td style="max-width:78px"><input class="campo ac-st" data-s="' + s[0] + '" type="number" min="0" step="1" value="' + numVal(ex[s[0]]) + '" style="text-align:right;padding:6px"' + (cerrada ? ' disabled' : '') + '></td>').join('') + '</tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="ayuda mt-1">Marca "Conv." en las atletas convocadas y anota sus estadísticas. El partido pasará a "Jugado" al guardar el acta.</p>';

      const pie = [{ texto: 'Cerrar', clase: 'btn-secundario' }];
      if (p.estado === 'jugado') pie.push({ texto: 'Imprimir / PDF', clase: 'btn-secundario', cerrar: false, onClick: () => imprimirActa(p) });
      if (!cerrada) pie.push({ texto: 'Guardar acta y resultado', clase: 'btn-primario', onClick: (fondo) => {
        const fav = D.num(U.qs('#ac_fav', fondo).value), con = D.num(U.qs('#ac_con', fondo).value);
        if (fav === null || con === null || fav < 0 || con < 0 || fav > 5 || con > 5 || Math.floor(fav) !== fav || Math.floor(con) !== con) { U.toast('Escribe los sets de 0 a 5', 'error'); return false; }
        let mal = '';
        const filas = U.qsa('tr[data-atleta]', fondo).map((tr) => {
          const ex = existentes[String(tr.dataset.atleta)] || {};
          const fila = Object.assign({}, ex.id ? ex : { id: U.uuid(), atleta_id: tr.dataset.atleta, atleta_codigo: tr.dataset.codigo || null, atleta_nombre: tr.dataset.nombre || null }, { convocada: U.qs('.ac-conv', tr).checked });
          U.qsa('.ac-st', tr).forEach((inp) => {
            const v = inp.value.trim() === '' ? 0 : Number(inp.value);
            if (isNaN(v) || v < 0 || Math.floor(v) !== v) mal = 'Las estadísticas deben ser números enteros de 0 o más';
            fila[inp.dataset.s] = v;
          });
          return fila;
        });
        if (mal) { U.toast(mal, 'error'); return false; }
        if (!filas.some((f) => f.convocada)) { U.toast('Marca al menos una atleta convocada', 'error'); return false; }
        const ok = D.guardarActa(p, { sets_favor: fav, sets_contra: con, parciales: U.qs('#ac_par', fondo).value.trim() || null }, filas);
        if (!ok) return false;
        U.toast('Acta y resultado guardados');
        pintar();
        return true;
      } });
      U.modal({ titulo: 'Acta del partido · ' + (p.rival || ''), ancha: true, html, pie });
    }

    function imprimirActa(p) {
      const rows = D.convocadosDe(p.id).filter((r) => r.convocada !== false || D.STATS.some((s) => Number(r[s[0]] || 0) > 0)).sort((a, b) => U.normalizar(a.atleta_nombre || '').localeCompare(U.normalizar(b.atleta_nombre || '')));
      let h = '<h2>Partido contra ' + U.esc(p.rival || '') + '</h2>' +
        '<table><tr><th>Fecha</th><td>' + U.esc(U.fecha(p.fecha)) + (p.hora ? ' ' + U.esc(p.hora) : '') + '</td><th>Categoría</th><td>' + U.esc(D.nombreCat(p.categoria_id)) + '</td></tr>' +
        '<tr><th>Torneo</th><td>' + U.esc(p.torneo || 'Por definir') + '</td><th>Condición</th><td>' + U.esc(D.CONDICIONES[p.condicion] || '—') + (p.lugar ? ' · ' + U.esc(p.lugar) : '') + '</td></tr>' +
        '<tr><th>Resultado</th><td><strong>' + U.esc(D.resultadoTexto(p) || '—') + ' sets</strong></td><th>Parciales</th><td>' + U.esc(p.parciales || '—') + '</td></tr></table>';
      h += '<h2>Estadísticas por atleta</h2><table><tr><th>Atleta</th>' + D.STATS.map((s) => '<th>' + U.esc(s[1]) + '</th>').join('') + '</tr>' +
        rows.map((r) => '<tr><td>' + U.esc(r.atleta_nombre || '') + '</td>' + D.STATS.map((s) => '<td>' + Number(r[s[0]] || 0) + '</td>').join('') + '</tr>').join('') + '</table>' +
        (p.notas ? '<p><strong>Notas:</strong> ' + U.esc(p.notas) + '</p>' : '');
      ACX.reportes.imprimirHTML('Acta de partido · ' + (p.rival || ''), h);
      ACX.auditoria.registrar({ modulo: 'partidos', registro_id: p.id, accion: 'imprimir', detalle: 'Se imprimió o guardó en PDF el acta del partido contra ' + (p.rival || '') + ' del ' + U.fecha(p.fecha) });
    }

    U.qs('#pa-nuevo').addEventListener('click', () => abrirFormulario(null));
    U.qs('#pa-ftemp').addEventListener('change', (e) => { filtro.temporadaId = e.target.value; pintar(); });
    U.qs('#pa-fcat').addEventListener('change', (e) => { filtro.categoriaId = e.target.value; pintar(); });
    U.qs('#pa-fest').addEventListener('change', (e) => { filtro.estado = e.target.value; pintar(); });
    pintar();
    window.addEventListener('acx:sync', U.debounce(pintar, 600));
  }

  ACX.partidosPag = { iniciar };
})(window.ACX);
