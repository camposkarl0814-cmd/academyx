// AcademyX · Entrenamientos: sesiones programadas, repetición semanal y cancelación
(function (ACX) {
  'use strict';
  const U = ACX.ui, D = ACX.deportivo;

  function iniciar() {
    const cont = U.qs('#entrenamientos-contenido');
    if (!D.esAdmin() && !ACX.permisos.esEntrenador()) { cont.innerHTML = '<div class="vacio"><h3>Sin acceso</h3></div>'; return; }
    const hoy = U.hoyISO();
    const filtro = { categoriaId: '', mes: '', estado: '' };

    cont.innerHTML =
      '<div class="pagina-cabecera"><div><h1>Entrenamientos</h1><p>Programa las sesiones por categoría y pasa lista el día del entrenamiento.</p></div>' +
      '<div class="barra-acciones"><button class="btn btn-secundario" id="en-repetir">Crear repetición semanal</button><button class="btn btn-primario" id="en-nuevo">+ Nuevo entrenamiento</button></div></div>' +
      '<div class="tarjeta mb-2"><div class="rejilla-campos">' +
      '<div class="campo-grupo"><label for="en-fcat">Categoría</label><select class="campo" id="en-fcat"></select></div>' +
      '<div class="campo-grupo"><label for="en-fmes">Mes</label><input class="campo" id="en-fmes" type="month"></div>' +
      '<div class="campo-grupo"><label for="en-fest">Estado</label><select class="campo" id="en-fest"><option value="">Todos</option><option value="programado">Programados</option><option value="realizado">Realizados</option><option value="cancelado">Cancelados</option></select></div>' +
      '</div></div>' +
      '<div class="tarjeta"><div class="fila entre envuelve mb-2"><h2 style="margin:0">Sesiones</h2><span class="pequeno sec" id="en-totales"></span></div><div id="en-lista"></div></div>';

    const lista = U.qs('#en-lista');

    function opcionesCat(sel, incluirTodas) {
      const cats = D.categoriasVisibles(false);
      return (incluirTodas ? '<option value="">Todas</option>' : '') + cats.map((c) => '<option value="' + c.id + '"' + (String(sel || '') === String(c.id) ? ' selected' : '') + '>' + U.esc(c.nombre) + '</option>').join('');
    }

    function pintar() {
      U.qs('#en-fcat').innerHTML = opcionesCat(filtro.categoriaId, true);
      U.qs('#en-fest').value = filtro.estado;
      const filas = D.entrenamientos({ categoriaId: filtro.categoriaId, mes: filtro.mes, estado: filtro.estado });
      const proximos = filas.filter((e) => e.estado === 'programado' && String(e.fecha) >= hoy).length;
      const realizados = filas.filter((e) => e.estado === 'realizado').length;
      U.qs('#en-totales').textContent = filas.length + (filas.length === 1 ? ' sesión' : ' sesiones') + ' · ' + proximos + ' próxima' + (proximos === 1 ? '' : 's') + ' · ' + realizados + ' realizada' + (realizados === 1 ? '' : 's');
      if (!filas.length) {
        lista.innerHTML = '<div class="vacio"><div class="icono">▦</div><h3>Sin entrenamientos</h3><p>' + (ACX.store.tabla('entrenamientos').length ? 'Prueba con otro filtro.' : 'Programa la primera sesión o usa la repetición semanal.') + '</p></div>';
        return;
      }
      lista.innerHTML = '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Fecha</th><th>Hora</th><th>Categoría</th><th>Lugar / contenido</th><th>Entrenador</th><th>Estado</th><th></th></tr></thead><tbody>' +
        filas.slice(0, 250).map((e) => {
          const cerrada = D.cerrada(e.temporada_id);
          const futura = String(e.fecha || '') > hoy;
          const puedeLista = e.estado !== 'cancelado' && !futura;
          let acc = '';
          if (puedeLista) acc += '<a class="btn btn-primario btn-pequeno" href="asistencia.html?entrenamiento=' + e.id + '">' + (e.estado === 'realizado' ? 'Ver lista' : 'Pasar lista') + '</a>';
          else if (e.estado === 'programado' && futura) acc += '<span class="pequeno sec">Lista el día de la sesión</span>';
          if (!cerrada) {
            acc += '<button class="btn btn-secundario btn-pequeno" data-editar="' + e.id + '">Editar</button>';
            if (e.estado === 'programado') acc += '<button class="btn btn-peligro btn-pequeno" data-cancelar="' + e.id + '">Cancelar</button>';
          }
          return '<tr><td style="white-space:nowrap">' + U.esc(U.fecha(e.fecha)) + '</td><td>' + U.esc((e.hora_inicio || '—') + (e.hora_fin ? '–' + e.hora_fin : '')) + '</td><td>' + U.esc(D.nombreCat(e.categoria_id)) + '</td>' +
            '<td>' + U.esc(e.lugar || '—') + (e.contenido ? '<br><small class="sec">' + U.esc(e.contenido) + '</small>' : '') + '</td><td>' + U.esc(e.entrenador_nombre || '—') + '</td>' +
            '<td>' + D.badgeDe(e.estado, D.ESTADOS_SESION) + (e.estado === 'cancelado' && e.motivo_cancelacion ? '<br><small>' + U.esc(e.motivo_cancelacion) + '</small>' : '') + '</td>' +
            '<td><div class="fila" style="gap:6px">' + acc + '</div></td></tr>';
        }).join('') + '</tbody></table></div>' + (filas.length > 250 ? '<p class="pequeno mt-1">Se muestran las 250 sesiones más recientes de ' + filas.length + '.</p>' : '');
      U.qsa('[data-editar]', lista).forEach((b) => b.addEventListener('click', () => { const e = ACX.store.get('entrenamientos', b.dataset.editar); if (e) abrirFormulario(e); }));
      U.qsa('[data-cancelar]', lista).forEach((b) => b.addEventListener('click', () => { const e = ACX.store.get('entrenamientos', b.dataset.cancelar); if (e) abrirCancelar(e); }));
    }

    function temporadasEditables() { return D.temporadas().filter((t) => t.estado !== 'cerrada'); }

    function abrirFormulario(e) {
      const edit = !!e;
      if (edit && D.cerrada(e.temporada_id)) { U.toast('La temporada está cerrada. No se puede cambiar.', 'error'); return; }
      const temps = temporadasEditables();
      if (!temps.length) { U.toast('Primero crea y activa una temporada', 'aviso'); return; }
      const tDef = e ? e.temporada_id : ((D.temporadaActiva() || temps[0]).id);
      const cats = D.categoriasVisibles(false).concat(e && !D.puedeVerCat(e.categoria_id) ? [] : []);
      const fases = D.fases();
      const html =
        '<div class="rejilla-campos">' +
        '<div class="campo-grupo"><label for="ef_temp">Temporada *</label><select class="campo" id="ef_temp">' + temps.map((t) => '<option value="' + t.id + '"' + (String(tDef) === String(t.id) ? ' selected' : '') + '>' + U.esc(t.nombre + ' (' + t.anio + ')') + '</option>').join('') + '</select></div>' +
        '<div class="campo-grupo"><label for="ef_cat">Categoría *</label><select class="campo" id="ef_cat">' + cats.map((c) => '<option value="' + c.id + '"' + (e && String(e.categoria_id) === String(c.id) ? ' selected' : '') + '>' + U.esc(c.nombre) + '</option>').join('') + '</select></div>' +
        '<div class="campo-grupo"><label for="ef_fecha">Fecha *</label><input class="campo" id="ef_fecha" type="date" value="' + U.esc(e ? e.fecha : hoy) + '"></div>' +
        '<div class="campo-grupo"><label for="ef_fase">Fase</label><select class="campo" id="ef_fase"><option value="">Sin fase</option>' + fases.map((f) => '<option' + (e && e.fase === f ? ' selected' : '') + '>' + U.esc(f) + '</option>').join('') + '</select></div>' +
        '<div class="campo-grupo"><label for="ef_ini">Hora de inicio</label><input class="campo" id="ef_ini" type="time" value="' + U.esc(e ? e.hora_inicio || '' : '') + '"></div>' +
        '<div class="campo-grupo"><label for="ef_fin">Hora de fin</label><input class="campo" id="ef_fin" type="time" value="' + U.esc(e ? e.hora_fin || '' : '') + '"></div>' +
        '<div class="campo-grupo"><label for="ef_lugar">Lugar</label><input class="campo" id="ef_lugar" value="' + U.esc(e ? e.lugar || '' : '') + '" placeholder="Ej.: Cancha principal"></div>' +
        '<div class="campo-grupo"><label for="ef_ent">Entrenador responsable</label><input class="campo" id="ef_ent" value="' + U.esc(e ? e.entrenador_nombre || '' : D.nombrePerfil()) + '"></div>' +
        '</div>' +
        '<div class="campo-grupo"><label for="ef_contenido">Contenido u objetivo</label><textarea class="campo" id="ef_contenido" placeholder="Ej.: Técnica de saque y recepción">' + U.esc(e ? e.contenido || '' : '') + '</textarea></div>';
      U.modal({
        titulo: edit ? 'Editar entrenamiento' : 'Nuevo entrenamiento', ancha: true, html,
        pie: [{ texto: 'Cancelar', clase: 'btn-secundario' }, { texto: edit ? 'Guardar cambios' : 'Programar entrenamiento', clase: 'btn-primario', onClick: (fondo) => {
          const g = (id) => { const el = U.qs('#' + id, fondo); return el ? el.value.trim() : ''; };
          const temporada_id = g('ef_temp'), categoria_id = g('ef_cat'), fecha = g('ef_fecha'), ini = g('ef_ini'), fin = g('ef_fin');
          if (!temporada_id) { U.toast('Elige la temporada', 'error'); return false; }
          if (!categoria_id) { U.toast('Elige la categoría', 'error'); return false; }
          if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) { U.toast('Elige la fecha', 'error'); return false; }
          if (ini && fin && fin < ini) { U.toast('La hora de fin no puede ser antes del inicio', 'error'); return false; }
          const fila = D.guardarEntrenamiento({ temporada_id, categoria_id, fecha, hora_inicio: ini || null, hora_fin: fin || null, lugar: g('ef_lugar') || null, fase: g('ef_fase') || null, contenido: g('ef_contenido') || null, entrenador_nombre: g('ef_ent') || null }, e);
          if (!fila) return false;
          U.toast(edit ? 'Entrenamiento actualizado' : 'Entrenamiento programado');
          pintar();
          return true;
        } }]
      });
    }

    function abrirRepeticion() {
      const temps = temporadasEditables();
      if (!temps.length) { U.toast('Primero crea y activa una temporada', 'aviso'); return; }
      const tDef = (D.temporadaActiva() || temps[0]).id;
      const cats = D.categoriasVisibles(false);
      if (!cats.length) { U.toast('No tienes categorías asignadas', 'aviso'); return; }
      const fases = D.fases();
      const finDef = (D.temporada(tDef) && D.temporada(tDef).fin) || '';
      const html =
        '<p class="sec">Se crearán sesiones en cada semana, en el día y la hora que elijas, entre las dos fechas. No se duplican sesiones que ya existan.</p>' +
        '<div class="rejilla-campos">' +
        '<div class="campo-grupo"><label for="rp_temp">Temporada *</label><select class="campo" id="rp_temp">' + temps.map((t) => '<option value="' + t.id + '"' + (String(tDef) === String(t.id) ? ' selected' : '') + '>' + U.esc(t.nombre + ' (' + t.anio + ')') + '</option>').join('') + '</select></div>' +
        '<div class="campo-grupo"><label for="rp_cat">Categoría *</label><select class="campo" id="rp_cat">' + cats.map((c) => '<option value="' + c.id + '">' + U.esc(c.nombre) + '</option>').join('') + '</select></div>' +
        '<div class="campo-grupo"><label for="rp_dia">Día de la semana *</label><select class="campo" id="rp_dia">' + [1, 2, 3, 4, 5, 6, 7].map((d) => '<option value="' + d + '"' + (d === 1 ? ' selected' : '') + '>' + D.DIAS[d] + '</option>').join('') + '</select></div>' +
        '<div class="campo-grupo"><label for="rp_fase">Fase</label><select class="campo" id="rp_fase"><option value="">Sin fase</option>' + fases.map((f) => '<option>' + U.esc(f) + '</option>').join('') + '</select></div>' +
        '<div class="campo-grupo"><label for="rp_ini">Hora de inicio</label><input class="campo" id="rp_ini" type="time" value="16:00"></div>' +
        '<div class="campo-grupo"><label for="rp_fin">Hora de fin</label><input class="campo" id="rp_fin" type="time" value="18:00"></div>' +
        '<div class="campo-grupo"><label for="rp_desde">Desde *</label><input class="campo" id="rp_desde" type="date" value="' + hoy + '"></div>' +
        '<div class="campo-grupo"><label for="rp_hasta">Hasta *</label><input class="campo" id="rp_hasta" type="date" value="' + U.esc(finDef) + '"></div>' +
        '<div class="campo-grupo"><label for="rp_lugar">Lugar</label><input class="campo" id="rp_lugar" placeholder="Ej.: Cancha principal"></div>' +
        '<div class="campo-grupo"><label for="rp_ent">Entrenador responsable</label><input class="campo" id="rp_ent" value="' + U.esc(D.nombrePerfil()) + '"></div>' +
        '</div>' +
        '<div class="campo-grupo"><label for="rp_contenido">Contenido u objetivo</label><input class="campo" id="rp_contenido" placeholder="Opcional"></div>';
      U.modal({
        titulo: 'Crear repetición semanal', ancha: true, html,
        pie: [{ texto: 'Cancelar', clase: 'btn-secundario' }, { texto: 'Crear sesiones', clase: 'btn-primario', onClick: (fondo) => {
          const g = (id) => { const el = U.qs('#' + id, fondo); return el ? el.value.trim() : ''; };
          const r = D.generarRepeticion({ temporadaId: g('rp_temp'), categoriaId: g('rp_cat'), dia_semana: D.num(g('rp_dia')), hora_inicio: g('rp_ini') || null, hora_fin: g('rp_fin') || null, lugar: g('rp_lugar') || null, fase: g('rp_fase') || null, contenido: g('rp_contenido') || null, entrenador_nombre: g('rp_ent') || D.nombrePerfil(), desde: g('rp_desde'), hasta: g('rp_hasta') });
          if (r.error) { U.toast(r.error, 'error'); return false; }
          if (r.n > 0) {
            ACX.auditoria.registrar({ modulo: 'entrenamientos', accion: 'crear', detalle: 'Se crearon ' + r.n + ' sesiones por repetición semanal (' + D.DIAS[D.num(g('rp_dia'))] + ' · ' + D.nombreCat(g('rp_cat')) + ')' });
            U.toast('Se crearon ' + r.n + ' sesiones');
          } else U.toast('No se crearon sesiones nuevas (ya existían o no hay fechas en ese día)', 'aviso');
          pintar();
          return true;
        } }]
      });
    }

    function abrirCancelar(e) {
      U.modal({
        titulo: 'Cancelar entrenamiento',
        html: '<p class="sec">Sesión del <strong>' + U.esc(U.fecha(e.fecha)) + '</strong> · ' + U.esc(D.nombreCat(e.categoria_id)) + '. La sesión no se borra: queda cancelada con su motivo.</p>' +
          '<div class="campo-grupo"><label for="ec_motivo">Motivo de la cancelación *</label><input class="campo" id="ec_motivo"></div>',
        pie: [{ texto: 'Volver', clase: 'btn-secundario' }, { texto: 'Cancelar entrenamiento', clase: 'btn-peligro', onClick: (fondo) => {
          const motivo = U.qs('#ec_motivo', fondo).value.trim();
          if (!D.cancelarEntrenamiento(e, motivo)) return false;
          U.toast('Entrenamiento cancelado');
          pintar();
          return true;
        } }]
      });
    }

    U.qs('#en-nuevo').addEventListener('click', () => abrirFormulario(null));
    U.qs('#en-repetir').addEventListener('click', abrirRepeticion);
    U.qs('#en-fcat').addEventListener('change', (ev) => { filtro.categoriaId = ev.target.value; pintar(); });
    U.qs('#en-fmes').addEventListener('change', (ev) => { filtro.mes = ev.target.value; pintar(); });
    U.qs('#en-fest').addEventListener('change', (ev) => { filtro.estado = ev.target.value; pintar(); });
    pintar();
    window.addEventListener('acx:sync', U.debounce(pintar, 600));
  }

  ACX.entrenamientosPag = { iniciar };
})(window.ACX);
