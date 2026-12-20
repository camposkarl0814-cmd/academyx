// AcademyX · Evaluaciones: notas por fundamento y pruebas físicas, con comparación e impresión
(function (ACX) {
  'use strict';
  const U = ACX.ui, D = ACX.deportivo;

  function iniciar() {
    const cont = U.qs('#evaluaciones-contenido');
    if (!D.esAdmin() && !ACX.permisos.esEntrenador()) { cont.innerHTML = '<div class="vacio"><h3>Sin acceso</h3></div>'; return; }
    const hoy = U.hoyISO();
    const qp = new URLSearchParams(location.search);
    const qAtleta = qp.get('atleta') || '';
    let autoNueva = qp.get('nueva') === '1';
    const filtro = { temporadaId: '', categoriaId: '', q: '' };
    const def = D.temporadaPorDefecto();
    if (def && !qAtleta) filtro.temporadaId = def.id;

    cont.innerHTML =
      '<div class="pagina-cabecera"><div><h1>Evaluaciones</h1><p>Notas por fundamento y pruebas físicas por atleta, con comparación con la evaluación anterior.</p></div>' +
      '<div class="barra-acciones"><button class="btn btn-primario" id="ev-nueva">+ Nueva evaluación</button></div></div>' +
      (qAtleta ? '<div class="alerta alerta-info mb-2">Mostrando las evaluaciones de una sola atleta. <a href="evaluaciones.html">Ver todas</a></div>' : '') +
      '<div class="tarjeta mb-2"' + (qAtleta ? ' style="display:none"' : '') + '><div class="rejilla-campos">' +
      '<div class="campo-grupo"><label for="ev-ftemp">Temporada</label><select class="campo" id="ev-ftemp"></select></div>' +
      '<div class="campo-grupo"><label for="ev-fcat">Categoría</label><select class="campo" id="ev-fcat"></select></div>' +
      '<div class="campo-grupo"><label for="ev-fq">Buscar</label><input class="campo" id="ev-fq" placeholder="Atleta, nivel, posición…"></div>' +
      '</div></div>' +
      '<div class="tarjeta"><div class="fila entre envuelve mb-2"><h2 style="margin:0">Evaluaciones registradas</h2><span class="pequeno sec" id="ev-totales"></span></div><div id="ev-lista"></div></div>';

    const lista = U.qs('#ev-lista');

    function pintar() {
      U.qs('#ev-ftemp').innerHTML = '<option value="">Todas</option>' + D.temporadas().map((t) => '<option value="' + t.id + '"' + (filtro.temporadaId === t.id ? ' selected' : '') + '>' + U.esc(t.nombre + ' (' + t.anio + ')') + '</option>').join('');
      U.qs('#ev-fcat').innerHTML = '<option value="">Todas</option>' + D.categoriasVisibles(false).map((c) => '<option value="' + c.id + '"' + (filtro.categoriaId === c.id ? ' selected' : '') + '>' + U.esc(c.nombre) + '</option>').join('');
      const filas = D.evaluaciones({ temporadaId: filtro.temporadaId, categoriaId: filtro.categoriaId, q: filtro.q, atletaId: qAtleta });
      U.qs('#ev-totales').textContent = filas.length + (filas.length === 1 ? ' evaluación' : ' evaluaciones');
      if (!filas.length) {
        lista.innerHTML = '<div class="vacio"><div class="icono">✎</div><h3>Sin evaluaciones</h3><p>' + (D.temporadaPorDefecto() ? 'Registra la primera evaluación de una atleta.' : 'Primero crea una temporada en Temporada.') + '</p></div>';
        return;
      }
      lista.innerHTML = '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Fecha</th><th>Atleta</th><th>Categoría</th><th>Posición</th><th>Nivel</th><th>Evaluador</th><th></th></tr></thead><tbody>' +
        filas.slice(0, 300).map((e) => {
          const cerrada = D.cerrada(e.temporada_id);
          return '<tr><td style="white-space:nowrap">' + U.esc(U.fecha(e.fecha)) + '</td><td><strong>' + U.esc(e.atleta_nombre || '—') + '</strong>' + (e.atleta_codigo ? '<br><small class="sec">' + U.esc(e.atleta_codigo) + '</small>' : '') + '</td><td>' + U.esc(D.nombreCat(e.categoria_id)) + '</td>' +
            '<td>' + U.esc(e.posicion || '—') + '</td><td>' + U.esc(e.nivel || '—') + '</td><td>' + U.esc(e.evaluador_nombre || '—') + '</td>' +
            '<td><div class="fila" style="gap:6px"><button class="btn btn-secundario btn-pequeno" data-ver="' + e.id + '">Ver</button>' + (cerrada ? '' : '<button class="btn btn-secundario btn-pequeno" data-editar="' + e.id + '">Editar</button>') + '<button class="btn btn-secundario btn-pequeno" data-pdf="' + e.id + '">PDF</button></div></td></tr>';
        }).join('') + '</tbody></table></div>' + (filas.length > 300 ? '<p class="pequeno mt-1">Se muestran las 300 evaluaciones más recientes de ' + filas.length + '.</p>' : '');
      U.qsa('[data-ver]', lista).forEach((b) => b.addEventListener('click', () => { const e = ACX.store.get('evaluaciones', b.dataset.ver); if (e) ver(e); }));
      U.qsa('[data-editar]', lista).forEach((b) => b.addEventListener('click', () => { const e = ACX.store.get('evaluaciones', b.dataset.editar); if (e) abrirFormulario(e); }));
      U.qsa('[data-pdf]', lista).forEach((b) => b.addEventListener('click', () => { const e = ACX.store.get('evaluaciones', b.dataset.pdf); if (e) imprimir(e); }));
    }

    function htmlDetalle(ev, paraImprimir) {
      const ant = D.evaluacionAnterior(ev.atleta_id, ev.fecha, ev.id);
      const comp = D.comparar(ev, ant);
      const txt = (v) => v === '' || v === null || v === undefined ? '<span class="sec">—</span>' : U.esc(v);
      let h = '';
      h += '<div class="rejilla rejilla-2">' +
        '<div class="dato"><span class="k">Atleta</span><strong>' + U.esc(ev.atleta_nombre || '') + '</strong></div>' +
        '<div class="dato"><span class="k">Categoría</span><span>' + U.esc(D.nombreCat(ev.categoria_id)) + '</span></div>' +
        '<div class="dato"><span class="k">Fecha</span><span>' + U.esc(U.fecha(ev.fecha)) + '</span></div>' +
        '<div class="dato"><span class="k">Posición</span><span>' + txt(ev.posicion) + '</span></div>' +
        '<div class="dato"><span class="k">Nivel</span><span>' + txt(ev.nivel) + '</span></div>' +
        '<div class="dato"><span class="k">Evaluador</span><span>' + txt(ev.evaluador_nombre) + '</span></div>' +
        '</div>';
      const hayFund = comp.fundamentos.some((f) => f.actual !== null || f.anterior !== null || f.comentario);
      h += '<h3 class="mt-2">Fundamentos <small>(nota de 1 a 5)</small></h3>';
      h += hayFund
        ? '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Fundamento</th><th class="texto-derecha">Anterior' + (ant ? ' (' + U.esc(U.fecha(ant.fecha)) + ')' : '') + '</th><th class="texto-derecha">Actual</th><th class="texto-derecha">Diferencia</th></tr></thead><tbody>' +
          comp.fundamentos.filter((f) => f.actual !== null || f.anterior !== null || f.comentario).map((f) => '<tr><td><strong>' + U.esc(f.fundamento) + '</strong>' + (f.comentario ? '<br><small class="sec">' + U.esc(f.comentario) + '</small>' : '') + '</td>' +
            '<td class="texto-derecha">' + (f.anterior === null ? '<span class="sec">—</span>' : f.anterior) + '</td><td class="texto-derecha"><strong>' + (f.actual === null ? '<span class="sec">—</span>' : f.actual) + '</strong></td>' +
            '<td class="texto-derecha">' + deltaHTML(f.delta, true) + '</td></tr>').join('') + '</tbody></table></div>'
        : '<p class="sec">Sin notas de fundamentos.</p>';
      const hayPruebas = comp.pruebas.some((p) => p.actual !== null || p.anterior !== null);
      h += '<h3 class="mt-2">Pruebas físicas</h3>';
      h += hayPruebas
        ? '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Prueba</th><th class="texto-derecha">Anterior</th><th class="texto-derecha">Actual</th><th class="texto-derecha">Diferencia</th><th>Unidad</th></tr></thead><tbody>' +
          comp.pruebas.filter((p) => p.actual !== null || p.anterior !== null).map((p) => '<tr><td><strong>' + U.esc(p.nombre) + '</strong></td><td class="texto-derecha">' + (p.anterior === null ? '<span class="sec">—</span>' : p.anterior) + '</td><td class="texto-derecha"><strong>' + (p.actual === null ? '<span class="sec">—</span>' : p.actual) + '</strong></td><td class="texto-derecha">' + deltaHTML(p.delta, false) + '</td><td>' + U.esc(p.unidad) + '</td></tr>').join('') + '</tbody></table></div>'
        : '<p class="sec">Sin pruebas físicas registradas.</p>';
      if (!ant) h += '<p class="ayuda mt-1">No hay una evaluación anterior de esta atleta para comparar.</p>';
      h += '<h3 class="mt-2">Comentario general</h3><p>' + (ev.comentario ? U.esc(ev.comentario) : '<span class="sec">Sin comentario.</span>') + '</p>';
      h += '<h3 class="mt-2">Fortalezas</h3><p>' + (ev.fortalezas ? U.esc(ev.fortalezas) : '<span class="sec">Por definir.</span>') + '</p>';
      h += '<h3 class="mt-2">Plan a seguir</h3><p>' + (ev.plan ? U.esc(ev.plan) : '<span class="sec">Por definir.</span>') + '</p>';
      return h;
    }

    function deltaHTML(d, mayorMejor) {
      if (d === null || d === undefined) return '<span class="sec">—</span>';
      if (Math.abs(d) < 0.0001) return U.badge('0', 'neutro');
      const signo = d > 0 ? '+' : '';
      const valor = (Math.round(d * 100) / 100).toString().replace('.', ',');
      if (mayorMejor === null) return U.badge(signo + valor, 'neutro');
      return U.badge(signo + valor, d > 0 ? 'exito' : 'peligro');
    }

    function ver(ev) {
      const cerrada = D.cerrada(ev.temporada_id);
      U.modal({
        titulo: 'Evaluación · ' + (ev.atleta_nombre || ''), ancha: true, html: htmlDetalle(ev),
        pie: [{ texto: 'Cerrar', clase: 'btn-secundario' }, { texto: 'Imprimir / PDF', clase: 'btn-secundario', cerrar: false, onClick: () => { imprimir(ev); } }, cerrada ? null : { texto: 'Editar', clase: 'btn-primario', onClick: () => { setTimeout(() => abrirFormulario(ev), 200); } }].filter(Boolean)
      });
    }

    function imprimir(ev) {
      const cuerpo = '<h2>' + U.esc(ev.atleta_nombre || 'Atleta') + ' · ' + U.esc(U.fecha(ev.fecha)) + '</h2>' +
        '<table><tr><th>Atleta</th><td>' + U.esc(ev.atleta_nombre || '') + ' (' + U.esc(ev.atleta_codigo || '') + ')</td><th>Categoría</th><td>' + U.esc(D.nombreCat(ev.categoria_id)) + '</td></tr>' +
        '<tr><th>Posición</th><td>' + U.esc(ev.posicion || 'Por definir') + '</td><th>Nivel</th><td>' + U.esc(ev.nivel || 'Por definir') + '</td></tr>' +
        '<tr><th>Evaluador</th><td>' + U.esc(ev.evaluador_nombre || '') + '</td><th>Fecha</th><td>' + U.esc(U.fecha(ev.fecha)) + '</td></tr></table>' +
        htmlDetalle(ev, true);
      ACX.reportes.imprimirHTML('Evaluación · ' + (ev.atleta_nombre || ''), cuerpo);
      ACX.auditoria.registrar({ modulo: 'evaluaciones', registro_id: ev.id, accion: 'imprimir', detalle: 'Se imprimió o guardó en PDF la evaluación de ' + (ev.atleta_nombre || '') + ' del ' + U.fecha(ev.fecha) });
    }

    function abrirFormulario(ev, atletaPre) {
      const edit = !!ev;
      if (edit && D.cerrada(ev.temporada_id)) { U.toast('La temporada está cerrada. No se puede cambiar.', 'error'); return; }
      const temps = D.temporadas().filter((t) => t.estado !== 'cerrada');
      if (!temps.length) { U.toast('Primero crea y activa una temporada', 'aviso'); return; }
      const cats = D.categoriasVisibles(false);
      let atletas = [];
      cats.forEach((c) => { D.atletasDeCat(c.id, false).forEach((a) => atletas.push({ id: a.id, nombre: D.nombreAtleta(a), codigo: a.codigo || '', categoria_id: c.id, cat: c.nombre })); });
      if (edit) {
        const a = ACX.store.get('atletas', ev.atleta_id);
        if (a && !atletas.some((x) => String(x.id) === String(a.id))) atletas.push({ id: a.id, nombre: D.nombreAtleta(a), codigo: a.codigo || '', categoria_id: a.categoria_id, cat: D.nombreCat(a.categoria_id) });
      }
      if (atletaPre) {
        const a = ACX.store.get('atletas', atletaPre);
        if (a && !atletas.some((x) => String(x.id) === String(a.id))) atletas.push({ id: a.id, nombre: D.nombreAtleta(a), codigo: a.codigo || '', categoria_id: a.categoria_id, cat: D.nombreCat(a.categoria_id) });
      }
      if (!atletas.length) { U.toast('No hay atletas activas en tus categorías', 'aviso'); return; }
      const tDef = edit ? ev.temporada_id : ((D.temporadaActiva() || temps[0]).id);
      const atDef = edit ? ev.atleta_id : (atletaPre || '');
      const mf = D.mapaFundamentos(ev);
      const fund = D.fundamentos();
      const unidades = D.pruebasUnidades();
      const pruebasV = (ev && ev.pruebas) || {};
      const opt = (lista, val) => '<option value="">—</option>' + lista.map((x) => '<option' + (String(val || '') === String(x) ? ' selected' : '') + '>' + U.esc(x) + '</option>').join('');
      const notasOpt = (val) => '<option value="">—</option>' + [1, 2, 3, 4, 5].map((n) => '<option value="' + n + '"' + (Number(val) === n ? ' selected' : '') + '>' + n + '</option>').join('');
      const html =
        '<div class="rejilla-campos">' +
        '<div class="campo-grupo"><label for="v_fecha">Fecha *</label><input class="campo" id="v_fecha" type="date" value="' + U.esc(ev ? ev.fecha : hoy) + '"></div>' +
        '<div class="campo-grupo"><label for="v_temp">Temporada *</label><select class="campo" id="v_temp">' + temps.map((t) => '<option value="' + t.id + '"' + (String(tDef) === String(t.id) ? ' selected' : '') + '>' + U.esc(t.nombre + ' (' + t.anio + ')') + '</option>').join('') + '</select></div>' +
        '<div class="campo-grupo"><label for="v_atleta">Atleta *</label><select class="campo" id="v_atleta"><option value="">Elige una atleta…</option>' + atletas.sort((a, b) => U.normalizar(a.nombre).localeCompare(U.normalizar(b.nombre))).map((a) => '<option value="' + a.id + '"' + (String(atDef) === String(a.id) ? ' selected' : '') + '>' + U.esc(a.codigo + ' · ' + a.nombre + ' · ' + a.cat) + '</option>').join('') + '</select></div>' +
        '<div class="campo-grupo"><label for="v_pos">Posición</label><select class="campo" id="v_pos">' + opt(D.posiciones(), ev ? ev.posicion : '') + '</select></div>' +
        '<div class="campo-grupo"><label for="v_nivel">Nivel</label><select class="campo" id="v_nivel">' + opt(D.niveles(), ev ? ev.nivel : '') + '</select></div>' +
        '</div>' +
        '<div class="alerta alerta-info oculto mb-2" id="v_anterior"></div>' +
        '<h3 class="mb-1">Fundamentos <small>(nota de 1 a 5 y comentario opcional)</small></h3>' +
        '<div class="tabla-envoltura mb-2"><table class="tabla"><thead><tr><th>Fundamento</th><th>Nota</th><th>Comentario</th></tr></thead><tbody>' +
        fund.map((f, i) => '<tr><td><strong>' + U.esc(f) + '</strong></td><td><select class="campo v-nota" data-f="' + U.esc(f) + '" style="max-width:90px">' + notasOpt(mf[f] ? mf[f].nota : '') + '</select></td><td><input class="campo v-com" data-f="' + U.esc(f) + '" value="' + U.esc(mf[f] ? mf[f].comentario || '' : '') + '" placeholder="Opcional"></td></tr>').join('') +
        '</tbody></table></div>' +
        '<h3 class="mb-1">Pruebas físicas</h3>' +
        '<div class="rejilla-campos mb-2">' +
        Object.keys(unidades).map((k) => '<div class="campo-grupo"><label for="vp_' + k + '">' + U.esc(D.nombrePrueba(k)) + ' <small>(' + U.esc(unidades[k]) + ')</small></label><input class="campo v-prueba" id="vp_' + k + '" data-p="' + k + '" type="number" step="0.01" value="' + U.esc(pruebasV[k] !== undefined && pruebasV[k] !== null ? pruebasV[k] : '') + '"></div>').join('') +
        '</div>' +
        '<div class="campo-grupo"><label for="v_com">Comentario general</label><textarea class="campo" id="v_com">' + U.esc(ev ? ev.comentario || '' : '') + '</textarea></div>' +
        '<div class="rejilla-campos">' +
        '<div class="campo-grupo"><label for="v_fort">Fortalezas</label><textarea class="campo" id="v_fort">' + U.esc(ev ? ev.fortalezas || '' : '') + '</textarea></div>' +
        '<div class="campo-grupo"><label for="v_plan">Plan a seguir</label><textarea class="campo" id="v_plan">' + U.esc(ev ? ev.plan || '' : '') + '</textarea></div>' +
        '</div>';

      U.modal({
        titulo: edit ? 'Editar evaluación' : 'Nueva evaluación', ancha: true, html,
        pie: [{ texto: 'Cancelar', clase: 'btn-secundario' }, { texto: edit ? 'Guardar cambios' : 'Guardar evaluación', clase: 'btn-primario', onClick: (fondo) => {
          const g = (id) => { const el = U.qs('#' + id, fondo); return el ? el.value.trim() : ''; };
          const atleta = ACX.store.get('atletas', g('v_atleta'));
          const fecha = g('v_fecha'), temporada_id = g('v_temp');
          if (!atleta) { U.toast('Elige la atleta', 'error'); return false; }
          if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) { U.toast('Elige la fecha de la evaluación', 'error'); return false; }
          if (!temporada_id) { U.toast('Elige la temporada', 'error'); return false; }
          const fundamentos = [];
          U.qsa('.v-nota', fondo).forEach((sel) => {
            const nombre = sel.dataset.f, nota = D.num(sel.value);
            const com = U.qs('.v-com[data-f="' + nombre.replace(/"/g, '\\"') + '"]', fondo);
            const comentario = com ? com.value.trim() : '';
            if (nota !== null || comentario) fundamentos.push({ fundamento: nombre, nota: nota !== null ? nota : null, comentario: comentario || null });
          });
          const pruebas = {};
          U.qsa('.v-prueba', fondo).forEach((inp) => { const v = D.num(inp.value); if (v !== null) pruebas[inp.dataset.p] = v; });
          const fila = D.guardarEvaluacion({
            temporada_id, atleta_id: atleta.id, atleta_codigo: atleta.codigo || null, atleta_nombre: D.nombreAtleta(atleta), categoria_id: atleta.categoria_id,
            fecha, posicion: g('v_pos') || null, nivel: g('v_nivel') || null, fundamentos, pruebas,
            comentario: g('v_com') || null, fortalezas: g('v_fort') || null, plan: g('v_plan') || null
          }, ev);
          if (!fila) return false;
          U.toast(edit ? 'Evaluación actualizada' : 'Evaluación registrada');
          pintar();
          return true;
        } }]
      });

      const fondo = document.querySelector('.modal-fondo');
      function mostrarAnterior() {
        const box = U.qs('#v_anterior', fondo);
        if (!box) return;
        const aid = U.qs('#v_atleta', fondo).value, fecha = U.qs('#v_fecha', fondo).value;
        const ant = aid && /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? D.evaluacionAnterior(aid, fecha, edit ? ev.id : null) : null;
        if (!ant) { box.classList.add('oculto'); return; }
        const notas = D.mapaFundamentos(ant);
        const resumen = D.fundamentos().map((f) => f + ': ' + (notas[f] && D.num(notas[f].nota) !== null ? notas[f].nota : '—')).join(' · ');
        box.innerHTML = '<strong>Evaluación anterior:</strong> ' + U.esc(U.fecha(ant.fecha)) + (ant.nivel ? ' · Nivel: ' + U.esc(ant.nivel) : '') + (ant.posicion ? ' · Posición: ' + U.esc(ant.posicion) : '') + '<br><small>' + U.esc(resumen) + '</small>';
        box.classList.remove('oculto');
      }
      U.qs('#v_atleta', fondo).addEventListener('change', mostrarAnterior);
      U.qs('#v_fecha', fondo).addEventListener('change', mostrarAnterior);
      mostrarAnterior();
    }

    U.qs('#ev-nueva').addEventListener('click', () => abrirFormulario(null, qAtleta || null));
    U.qs('#ev-ftemp').addEventListener('change', (e) => { filtro.temporadaId = e.target.value; pintar(); });
    U.qs('#ev-fcat').addEventListener('change', (e) => { filtro.categoriaId = e.target.value; pintar(); });
    U.qs('#ev-fq').addEventListener('input', U.debounce((e) => { filtro.q = e.target.value; pintar(); }, 180));
    pintar();
    if (autoNueva) { autoNueva = false; setTimeout(() => abrirFormulario(null, qAtleta || null), 300); }
    window.addEventListener('acx:sync', U.debounce(pintar, 600));
  }

  ACX.evaluacionesPag = { iniciar };
})(window.ACX);
