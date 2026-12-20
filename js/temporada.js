// AcademyX · Temporada: año deportivo, fases del plan anual y horarios habituales
(function (ACX) {
  'use strict';
  const U = ACX.ui, D = ACX.deportivo;

  function iniciar() {
    const cont = U.qs('#temporada-contenido');
    const admin = D.esAdmin();
    const hoy = U.hoyISO();
    let selId = null;

    function pintar() {
      const lista = D.temporadas();
      if (!selId || !lista.some((t) => t.id === selId)) { const def = D.temporadaPorDefecto(); selId = def ? def.id : null; }
      let html = '<div class="pagina-cabecera"><div><h1>Temporada</h1><p>El año deportivo, sus fases y los días habituales de entrenamiento.</p></div>' +
        (admin ? '<div class="barra-acciones"><button class="btn btn-primario" id="tp-nueva">+ Nueva temporada</button></div>' : '') + '</div>';

      if (!lista.length) {
        html += '<div class="vacio"><div class="icono">◈</div><h3>Sin temporadas</h3><p>' + (admin ? 'Crea la primera temporada para empezar a programar entrenamientos.' : 'El administrador todavía no ha creado una temporada.') + '</p>' + (admin ? '<button class="btn btn-primario" id="tp-nueva2">+ Nueva temporada</button>' : '') + '</div>';
        cont.innerHTML = html;
        const bn2 = U.qs('#tp-nueva2', cont); if (bn2) bn2.addEventListener('click', () => abrirFormulario(null));
        return;
      }

      const t = D.temporada(selId);
      html += '<div class="tarjeta mb-2"><div class="campo-grupo" style="margin:0;max-width:360px"><label for="tp-sel">Temporada</label><select class="campo" id="tp-sel">' +
        lista.map((x) => '<option value="' + x.id + '"' + (x.id === selId ? ' selected' : '') + '>' + U.esc(x.nombre + ' (' + x.anio + ')') + ' · ' + U.esc((D.ESTADOS_TEMPORADA[x.estado] || {}).label || x.estado) + '</option>').join('') + '</select></div></div>';

      const fases = D.fasesDe(t.id), horarios = D.horariosDe(t.id);
      const cerrada = t.estado === 'cerrada';
      html += '<div class="tarjeta mb-2"><div class="fila entre envuelve mb-2" style="gap:10px"><div><h2 style="margin:0">' + U.esc(t.nombre) + ' · ' + U.esc(t.anio) + '</h2><small>' + U.esc(U.fecha(t.inicio)) + ' → ' + U.esc(U.fecha(t.fin)) + '</small></div>' +
        '<div class="fila" style="gap:8px;align-items:center">' + D.badgeDe(t.estado, D.ESTADOS_TEMPORADA) + (admin && !cerrada ? '<button class="btn btn-secundario btn-pequeno" id="tp-editar">✎ Editar</button>' : '') + '</div></div>' +
        '<div class="dato"><span class="k">Objetivo general</span><span>' + (t.objetivo ? U.esc(t.objetivo) : '<span class="sec">Por definir</span>') + '</span></div>' +
        (admin ? '<div class="barra-acciones mt-2">' + (t.estado === 'planificada' ? '<button class="btn btn-primario btn-pequeno" id="tp-activar">Activar temporada</button>' : '') + (!cerrada ? '<button class="btn btn-peligro btn-pequeno" id="tp-cerrar">Cerrar temporada</button>' : '') + '</div>' : '') +
        (cerrada ? '<div class="alerta alerta-info mt-2">Esta temporada está cerrada: sus datos deportivos quedan en solo lectura.</div>' : '') + '</div>';

      html += '<div class="tarjeta mb-2"><div class="fila entre envuelve mb-2"><h2 style="margin:0">Fases del plan anual</h2>' + (admin && !cerrada ? '<button class="btn btn-secundario btn-pequeno" id="tp-fase-nueva">+ Agregar fase</button>' : '') + '</div>';
      html += fases.length
        ? '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Fase</th><th>Desde</th><th>Hasta</th><th>Nota</th><th></th></tr></thead><tbody>' + fases.map((f) => '<tr><td><strong>' + U.esc(f.nombre) + '</strong></td><td>' + U.esc(U.fecha(f.desde)) + '</td><td>' + U.esc(U.fecha(f.hasta)) + '</td><td>' + U.esc(f.nota || '—') + '</td><td>' + (admin && !cerrada ? '<div class="fila" style="gap:6px"><button class="btn btn-secundario btn-pequeno" data-fase-edit="' + f.id + '">Editar</button><button class="btn btn-peligro btn-pequeno" data-fase-del="' + f.id + '">Quitar</button></div>' : '') + '</td></tr>').join('') + '</tbody></table></div>'
        : '<p class="sec">Sin fases. Agrega las etapas del plan anual (pretemporada, competición…).</p>';
      html += '</div>';

      html += '<div class="tarjeta"><div class="fila entre envuelve mb-2"><h2 style="margin:0">Días habituales de entrenamiento</h2>' + (admin && !cerrada ? '<button class="btn btn-secundario btn-pequeno" id="tp-hor-nuevo">+ Agregar horario</button>' : '') + '</div>';
      html += horarios.length
        ? '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Día</th><th>Hora</th><th>Categoría</th><th>Lugar</th><th></th></tr></thead><tbody>' + horarios.map((h) => '<tr><td><strong>' + U.esc(D.DIAS[h.dia_semana] || '—') + '</strong></td><td>' + U.esc((h.hora_inicio || '—') + (h.hora_fin ? ' a ' + h.hora_fin : '')) + '</td><td>' + U.esc(D.nombreCat(h.categoria_id)) + '</td><td>' + U.esc(h.lugar || '—') + '</td><td>' + (admin && !cerrada ? '<div class="fila" style="gap:6px"><button class="btn btn-secundario btn-pequeno" data-hor-edit="' + h.id + '">Editar</button><button class="btn btn-peligro btn-pequeno" data-hor-del="' + h.id + '">Quitar</button></div>' : '') + '</td></tr>').join('') + '</tbody></table></div>'
        : '<p class="sec">Sin horarios habituales. Sirven de guía para programar los entrenamientos.</p>';
      html += '</div>';

      cont.innerHTML = html;

      const sel = U.qs('#tp-sel', cont); if (sel) sel.addEventListener('change', (e) => { selId = e.target.value; pintar(); });
      const bn = U.qs('#tp-nueva', cont); if (bn) bn.addEventListener('click', () => abrirFormulario(null));
      const be = U.qs('#tp-editar', cont); if (be) be.addEventListener('click', () => abrirFormulario(t));
      const ba = U.qs('#tp-activar', cont); if (ba) ba.addEventListener('click', async () => {
        const ok = await U.confirmar({ titulo: 'Activar temporada', mensaje: 'La temporada ' + t.nombre + ' (' + t.anio + ') quedará como la temporada activa. Si hay otra activa, pasará a planificada.', textoSi: 'Activar' });
        if (!ok) return;
        D.activarTemporada(t); U.toast('Temporada activada'); pintar();
      });
      const bc = U.qs('#tp-cerrar', cont); if (bc) bc.addEventListener('click', async () => {
        const ok = await U.confirmar({ titulo: 'Cerrar temporada', mensaje: 'Al cerrar ' + t.nombre + ' (' + t.anio + '), sus entrenamientos, evaluaciones y partidos quedan en solo lectura. ¿Cerrar la temporada?', textoSi: 'Cerrar temporada', peligro: true });
        if (!ok) return;
        D.cerrarTemporada(t); U.toast('Temporada cerrada'); pintar();
      });
      const bf = U.qs('#tp-fase-nueva', cont); if (bf) bf.addEventListener('click', () => abrirFase(t, null));
      const bh = U.qs('#tp-hor-nuevo', cont); if (bh) bh.addEventListener('click', () => abrirHorario(t, null));
      U.qsa('[data-fase-edit]', cont).forEach((b) => b.addEventListener('click', () => { const f = ACX.store.get('temporada_fases', b.dataset.faseEdit); if (f) abrirFase(t, f); }));
      U.qsa('[data-fase-del]', cont).forEach((b) => b.addEventListener('click', async () => {
        const f = ACX.store.get('temporada_fases', b.dataset.faseDel); if (!f) return;
        const ok = await U.confirmar({ titulo: 'Quitar fase', mensaje: '¿Quitar la fase ' + f.nombre + '?', textoSi: 'Quitar', peligro: true });
        if (!ok) return;
        D.borrarFase(f); U.toast('Fase eliminada'); pintar();
      }));
      U.qsa('[data-hor-edit]', cont).forEach((b) => b.addEventListener('click', () => { const h = ACX.store.get('horarios_entrenamiento', b.dataset.horEdit); if (h) abrirHorario(t, h); }));
      U.qsa('[data-hor-del]', cont).forEach((b) => b.addEventListener('click', async () => {
        const h = ACX.store.get('horarios_entrenamiento', b.dataset.horDel); if (!h) return;
        const ok = await U.confirmar({ titulo: 'Quitar horario', mensaje: '¿Quitar el horario de ' + D.DIAS[h.dia_semana] + ' (' + D.nombreCat(h.categoria_id) + ')?', textoSi: 'Quitar', peligro: true });
        if (!ok) return;
        D.borrarHorario(h); U.toast('Horario eliminado'); pintar();
      }));
    }

    function abrirFormulario(t) {
      const edit = !!t;
      const anioDef = new Date().getFullYear();
      const a = t || { anio: anioDef, nombre: 'Temporada ' + anioDef, inicio: hoy, fin: anioDef + '-12-31', objetivo: '' };
      const html =
        '<div class="rejilla-campos">' +
        '<div class="campo-grupo"><label for="tf_anio">Año *</label><input class="campo" id="tf_anio" type="number" min="2000" max="2100" value="' + U.esc(a.anio) + '"></div>' +
        '<div class="campo-grupo"><label for="tf_nombre">Nombre *</label><input class="campo" id="tf_nombre" value="' + U.esc(a.nombre || '') + '"></div>' +
        '<div class="campo-grupo"><label for="tf_inicio">Fecha de inicio</label><input class="campo" id="tf_inicio" type="date" value="' + U.esc(a.inicio || '') + '"></div>' +
        '<div class="campo-grupo"><label for="tf_fin">Fecha de fin</label><input class="campo" id="tf_fin" type="date" value="' + U.esc(a.fin || '') + '"></div>' +
        '</div>' +
        '<div class="campo-grupo"><label for="tf_objetivo">Objetivo general</label><textarea class="campo" id="tf_objetivo" placeholder="Ej.: Formar el equipo competitivo y clasificar al torneo nacional">' + U.esc(a.objetivo || '') + '</textarea></div>';
      U.modal({
        titulo: edit ? 'Editar temporada' : 'Nueva temporada', ancha: true, html,
        pie: [{ texto: 'Cancelar', clase: 'btn-secundario' }, { texto: edit ? 'Guardar cambios' : 'Crear temporada', clase: 'btn-primario', onClick: (fondo) => {
          const g = (id) => { const el = U.qs('#' + id, fondo); return el ? el.value.trim() : ''; };
          const anio = D.num(g('tf_anio')), nombre = g('tf_nombre'), inicio = g('tf_inicio'), fin = g('tf_fin');
          if (anio === null || anio < 2000 || anio > 2100) { U.toast('Escribe un año válido', 'error'); return false; }
          if (!nombre) { U.toast('Escribe el nombre de la temporada', 'error'); return false; }
          if (inicio && fin && fin < inicio) { U.toast('La fecha de fin no puede ser antes del inicio', 'error'); return false; }
          if (edit && t.estado === 'cerrada') { U.toast('La temporada está cerrada. No se puede cambiar.', 'error'); return false; }
          const fila = D.guardarTemporada({ anio, nombre, inicio: inicio || null, fin: fin || null, objetivo: g('tf_objetivo') || null }, t);
          if (!fila) return false;
          selId = fila.id;
          U.toast(edit ? 'Temporada actualizada' : 'Temporada creada');
          pintar();
          return true;
        } }]
      });
    }

    function abrirFase(t, f) {
      const edit = !!f;
      const fases = D.fases();
      const nombre = f ? f.nombre : fases[0];
      const html =
        '<div class="campo-grupo"><label for="ff_nombre">Fase *</label><select class="campo" id="ff_nombre">' + fases.map((x) => '<option' + (nombre === x ? ' selected' : '') + '>' + U.esc(x) + '</option>').join('') + '</select></div>' +
        '<div class="rejilla-campos"><div class="campo-grupo"><label for="ff_desde">Desde</label><input class="campo" id="ff_desde" type="date" value="' + U.esc(f ? f.desde || '' : '') + '"></div>' +
        '<div class="campo-grupo"><label for="ff_hasta">Hasta</label><input class="campo" id="ff_hasta" type="date" value="' + U.esc(f ? f.hasta || '' : '') + '"></div></div>' +
        '<div class="campo-grupo"><label for="ff_nota">Nota</label><input class="campo" id="ff_nota" value="' + U.esc(f ? f.nota || '' : '') + '" placeholder="Opcional"></div>' +
        '<p class="ayuda mt-1">Las fases se editan en Configuración → Listas editables.</p>';
      U.modal({
        titulo: edit ? 'Editar fase' : 'Agregar fase', html,
        pie: [{ texto: 'Cancelar', clase: 'btn-secundario' }, { texto: edit ? 'Guardar cambios' : 'Agregar fase', clase: 'btn-primario', onClick: (fondo) => {
          const g = (id) => { const el = U.qs('#' + id, fondo); return el ? el.value.trim() : ''; };
          const n = g('ff_nombre'), desde = g('ff_desde'), hasta = g('ff_hasta');
          if (!n) { U.toast('Elige la fase', 'error'); return false; }
          if (desde && hasta && hasta < desde) { U.toast('La fecha hasta no puede ser antes de desde', 'error'); return false; }
          const fila = D.guardarFase(t.id, { nombre: n, desde: desde || null, hasta: hasta || null, nota: g('ff_nota') || null }, f);
          if (!fila) return false;
          U.toast(edit ? 'Fase actualizada' : 'Fase agregada');
          pintar();
          return true;
        } }]
      });
    }

    function abrirHorario(t, h) {
      const edit = !!h;
      const cats = D.categorias();
      const html =
        '<div class="rejilla-campos">' +
        '<div class="campo-grupo"><label for="hf_cat">Categoría *</label><select class="campo" id="hf_cat">' + cats.map((c) => '<option value="' + c.id + '"' + (h && String(h.categoria_id) === String(c.id) ? ' selected' : '') + '>' + U.esc(c.nombre) + '</option>').join('') + '</select></div>' +
        '<div class="campo-grupo"><label for="hf_dia">Día *</label><select class="campo" id="hf_dia">' + [1, 2, 3, 4, 5, 6, 7].map((d) => '<option value="' + d + '"' + (h && Number(h.dia_semana) === d ? ' selected' : '') + '>' + D.DIAS[d] + '</option>').join('') + '</select></div>' +
        '<div class="campo-grupo"><label for="hf_ini">Hora de inicio</label><input class="campo" id="hf_ini" type="time" value="' + U.esc(h ? h.hora_inicio || '' : '') + '"></div>' +
        '<div class="campo-grupo"><label for="hf_fin">Hora de fin</label><input class="campo" id="hf_fin" type="time" value="' + U.esc(h ? h.hora_fin || '' : '') + '"></div>' +
        '</div>' +
        '<div class="campo-grupo"><label for="hf_lugar">Lugar</label><input class="campo" id="hf_lugar" value="' + U.esc(h ? h.lugar || '' : '') + '" placeholder="Ej.: Cancha principal"></div>';
      U.modal({
        titulo: edit ? 'Editar horario' : 'Agregar horario', html,
        pie: [{ texto: 'Cancelar', clase: 'btn-secundario' }, { texto: edit ? 'Guardar cambios' : 'Agregar horario', clase: 'btn-primario', onClick: (fondo) => {
          const g = (id) => { const el = U.qs('#' + id, fondo); return el ? el.value.trim() : ''; };
          const cat = g('hf_cat'), dia = D.num(g('hf_dia')), ini = g('hf_ini'), fin = g('hf_fin');
          if (!cat) { U.toast('Elige la categoría', 'error'); return false; }
          if (!(dia >= 1 && dia <= 7)) { U.toast('Elige el día', 'error'); return false; }
          if (ini && fin && fin < ini) { U.toast('La hora de fin no puede ser antes del inicio', 'error'); return false; }
          const fila = D.guardarHorario(t.id, { categoria_id: cat, dia_semana: dia, hora_inicio: ini || null, hora_fin: fin || null, lugar: g('hf_lugar') || null }, h);
          if (!fila) return false;
          U.toast(edit ? 'Horario actualizado' : 'Horario agregado');
          pintar();
          return true;
        } }]
      });
    }

    pintar();
    window.addEventListener('acx:sync', U.debounce(pintar, 600));
  }

  ACX.temporada = { iniciar };
})(window.ACX);
