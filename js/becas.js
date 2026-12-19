// AcademyX · Becas: becas de mensualidad y anualidad (nunca uniforme), autorizacion y vigencias
(function (ACX) {
  'use strict';
  const U = ACX.ui, F = ACX.finanzas;
  const hoyISO = () => U.hoyISO();

  function autorizado(nombre) {
    const lista = F.cfgBecas().autorizadores;
    return lista.some((a) => U.normalizar(a) === U.normalizar(nombre || ''));
  }

  function costoEstimado(cubreMensualidad, cubreAnualidad, cuotas) {
    const c = cuotas || F.cfgCobros();
    const m = F.num(c.mensualidad);
    const q = F.num(c.quincena);
    const a = F.num(c.anualidad);
    let val = 0;
    if (cubreMensualidad) val += m !== null ? m * 12 : (q !== null ? q * 24 : 0);
    if (cubreAnualidad) val += a || 0;
    return val;
  }

  function iniciar() {
    const raiz = U.qs('#becas-contenido');
    if (!ACX.permisos.esAdmin()) { raiz.innerHTML = '<div class="vacio"><h3>Solo administradores</h3></div>'; return; }
    const filtro = { q: '', estado: 'todas' };

    function pintar() {
      const cont = U.qs('#bec-cont') || raiz;
      const becas = ACX.store.tabla('becas').slice().sort((a, b) => String(b.fecha_autorizacion || b.creado_el || '').localeCompare(String(a.fecha_autorizacion || a.creado_el || '')));
      const atletas = ACX.store.tabla('atletas');
      const nombreDe = (b) => { const a = atletas.find((x) => String(x.id) === String(b.atleta_id)); return a ? F.nombreAtleta(a) : (b.atleta_nombre || '\u2014'); };
      const q = U.normalizar(filtro.q);
      const filtradas = becas.filter((b) => {
        const est = F.estadoBeca(b);
        if (filtro.estado === 'vigentes' && est !== 'Vigente') return false;
        if (filtro.estado === 'revision' && b.estado !== 'en_revision') return false;
        if (filtro.estado === 'retiradas' && b.estado !== 'retirada') return false;
        if (filtro.estado === 'vencidas' && est !== 'Vencida') return false;
        if (q && !U.normalizar([nombreDe(b), b.atleta_codigo, b.autorizo, b.observaciones].join(' ')).includes(q)) return false;
        return true;
      });
      const cobros = F.cfgCobros();
      const vigentes = becas.filter((b) => F.estadoBeca(b) === 'Vigente');
      const valorVigente = vigentes.reduce((s, b) => s + costoEstimado(b.cubre_mensualidad, b.cubre_anualidad, cobros), 0);
      const autorizadores = F.cfgBecas().autorizadores;

      let html = '<div class="rejilla rejilla-4 mb-2">' +
        '<div class="tarjeta"><div class="etiqueta">Becas vigentes</div><div class="valor">' + vigentes.length + '</div><small>' + becas.length + ' en total</small></div>' +
        '<div class="tarjeta"><div class="etiqueta">Valor anual estimado</div><div class="valor" style="font-size:1.45rem">' + U.esc(U.dinero(valorVigente)) + '</div><small>Solo mensualidad y anualidad</small></div>' +
        '<div class="tarjeta"><div class="etiqueta">En revisi\u00F3n</div><div class="valor">' + becas.filter((b) => b.estado === 'en_revision').length + '</div></div>' +
        '<div class="tarjeta"><div class="etiqueta">Retiradas</div><div class="valor">' + becas.filter((b) => b.estado === 'retirada').length + '</div></div></div>' +
        '<div class="alerta alerta-info mb-2">Las becas <strong>nunca cubren uniforme</strong>. Solo autorizan: <strong>' + U.esc(autorizadores.join(' o ')) + '</strong>.</div>' +
        '<div class="tarjeta mb-2"><div class="fila envuelve" style="gap:10px;align-items:flex-end">' +
        '<div class="campo-grupo crece" style="margin:0;min-width:190px"><label for="bec-q">Buscar</label><input class="campo" id="bec-q" placeholder="Atleta, autorizador, observaciones\u2026" value="' + U.esc(filtro.q) + '"></div>' +
        '<div class="campo-grupo" style="margin:0"><label for="bec-estado">Estado</label><select class="campo" id="bec-estado"><option value="todas"' + (filtro.estado === 'todas' ? ' selected' : '') + '>Todas</option><option value="vigentes"' + (filtro.estado === 'vigentes' ? ' selected' : '') + '>Vigentes</option><option value="revision"' + (filtro.estado === 'revision' ? ' selected' : '') + '>En revisi\u00F3n</option><option value="vencidas"' + (filtro.estado === 'vencidas' ? ' selected' : '') + '>Vencidas</option><option value="retiradas"' + (filtro.estado === 'retiradas' ? ' selected' : '') + '>Retiradas</option></select></div>' +
        '<button class="btn btn-primario" id="bec-nueva">Nueva beca</button></div></div>';
      if (!filtradas.length) html += '<div class="vacio"><div class="icono">\u2606</div><h3>' + (becas.length ? 'Sin becas con ese filtro' : 'A\u00FAn no hay becas') + '</h3><p>' + (becas.length ? 'Cambia el filtro.' : 'Crea una beca con "Nueva beca" o desde la ficha de la atleta.') + '</p></div>';
      else {
        html += '<div class="tarjeta"><div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Atleta</th><th>Cubre</th><th>Vigencia</th><th>Autoriz\u00F3</th><th>Estado</th><th class="texto-derecha">Valor anual est.</th><th></th></tr></thead><tbody>' +
          filtradas.map((b) => {
            const est = F.estadoBeca(b);
            const cubre = [b.cubre_mensualidad ? 'Mensualidad' : '', b.cubre_anualidad ? 'Anualidad' : ''].filter(Boolean).join(' + ') || '\u2014';
            const badge = est === 'Vigente' ? 'exito' : (est === 'En revision' ? 'aviso' : (est === 'Vencida' ? 'aviso' : 'neutro'));
            return '<tr><td><strong>' + U.esc(nombreDe(b)) + '</strong><br><small class="sec">' + U.esc(b.atleta_codigo || '') + '</small></td><td>' + U.esc(cubre) + '</td><td>' + U.esc(U.fecha(b.inicio)) + ' \u2192 ' + U.esc(b.vencimiento ? U.fecha(b.vencimiento) : 'sin vencimiento') + '</td><td>' + U.esc(b.autorizo || '\u2014') + '<br><small class="sec">' + U.esc(b.fecha_autorizacion ? U.fecha(b.fecha_autorizacion) : '') + '</small></td><td>' + U.badge(est, badge) + (b.estado === 'retirada' && b.motivo_retiro ? '<br><small class="sec">' + U.esc(b.motivo_retiro) + '</small>' : '') + '</td><td class="texto-derecha">' + U.esc(U.dinero(costoEstimado(b.cubre_mensualidad, b.cubre_anualidad, cobros))) + '</td><td><div class="fila" style="gap:4px"><button class="btn btn-secundario btn-pequeno" data-editar="' + b.id + '">Ver / Editar</button>' + (b.estado !== 'retirada' ? '<button class="btn btn-secundario btn-pequeno" data-renovar="' + b.id + '">Renovar</button><button class="btn btn-secundario btn-pequeno" data-retirar="' + b.id + '">Retirar</button>' : '') + '</div></td></tr>';
          }).join('') + '</tbody></table></div></div>';
      }
      cont.innerHTML = html; activar(cont);
    }

    function activar(cont) {
      const q = U.qs('#bec-q', cont); if (q) q.addEventListener('input', U.debounce((e) => { filtro.q = e.target.value; pintar(); const n = U.qs('#bec-q'); if (n) n.focus(); }, 180));
      const es = U.qs('#bec-estado', cont); if (es) es.addEventListener('change', (e) => { filtro.estado = e.target.value; pintar(); });
      U.qs('#bec-nueva', cont).addEventListener('click', () => abrirFormulario({ onDone: pintar }));
      U.qsa('[data-editar]', cont).forEach((b) => b.addEventListener('click', () => abrirFormulario({ id: b.dataset.editar, onDone: pintar })));
      U.qsa('[data-renovar]', cont).forEach((b) => b.addEventListener('click', () => abrirFormulario({ renuevaDe: b.dataset.renovar, onDone: pintar })));
      U.qsa('[data-retirar]', cont).forEach((b) => b.addEventListener('click', () => retirar(ACX.store.get('becas', b.dataset.retirar), pintar)));
    }

    raiz.innerHTML = '<div class="pagina-cabecera"><div><h1>Becas</h1><p>Becas de mensualidad y/o anualidad. El uniforme nunca se beca. Solo autoriza un autorizador designado.</p></div></div><div id="bec-cont"></div>';
    window.addEventListener('acx:sync', U.debounce(pintar, 500));
    window.addEventListener('acx:becas-cambio', pintar);
    pintar();
  }

  function abrirFormulario(opts) {
    opts = opts || {};
    const atletas = ACX.store.tabla('atletas').filter((a) => a.estado !== 'Retirada').slice().sort((x, y) => U.normalizar(F.nombreAtleta(x)).localeCompare(U.normalizar(F.nombreAtleta(y))));
    if (!atletas.length) { U.toast('Primero registra atletas', 'aviso'); return; }
    const actual = opts.id ? ACX.store.get('becas', opts.id) : null;
    const base = actual || (opts.renuevaDe ? ACX.store.get('becas', opts.renuevaDe) : null) || (opts.copiar ? ACX.store.get('becas', opts.copiar) : null);
    const autorizadores = F.cfgBecas().autorizadores;
    const perfil = ACX.auth.perfil() || {};
    const puedeAuto = autorizado(perfil.nombre);
    const anio = F.anioActual();
    const d = { cubre_mensualidad: true, cubre_anualidad: false, estado: 'vigente', inicio: hoyISO(), vencimiento: anio + '-12-31', autorizo: base ? base.autorizo : '', observaciones: '' };
    if (base && opts.renuevaDe) {
      d.inicio = hoyISO();
      const v = new Date(); v.setFullYear(v.getFullYear() + 1);
      d.vencimiento = v.getFullYear() + '-' + String(v.getMonth() + 1).padStart(2, '0') + '-' + String(v.getDate()).padStart(2, '0');
      d.cubre_mensualidad = !!base.cubre_mensualidad; d.cubre_anualidad = !!base.cubre_anualidad;
    } else if (base) {
      Object.assign(d, { cubre_mensualidad: !!base.cubre_mensualidad, cubre_anualidad: !!base.cubre_anualidad, estado: base.estado === 'retirada' ? 'vigente' : base.estado, inicio: base.inicio || d.inicio, vencimiento: base.vencimiento || '', autorizo: base.autorizo || '', observaciones: base.observaciones || '' });
    }
    const atletaSel = actual ? actual.atleta_id : (opts.atletaId || (base ? base.atleta_id : ''));
    const html =
      '<div class="campo-grupo"><label for="bc_atleta">Atleta *</label><select class="campo" id="bc_atleta"' + (actual ? ' disabled' : '') + '>' + atletas.map((a) => '<option value="' + a.id + '"' + (String(a.id) === String(atletaSel) ? ' selected' : '') + '>' + U.esc(a.codigo + ' \u00B7 ' + F.nombreAtleta(a)) + '</option>').join('') + '</select></div>' +
      '<div class="campo-grupo"><label>\u00BFQu\u00E9 cubre la beca? *</label><div class="fila envuelve" style="gap:14px"><label class="check"><input type="checkbox" id="bc_mens"' + (d.cubre_mensualidad ? ' checked' : '') + '> Mensualidad / quincenas</label><label class="check"><input type="checkbox" id="bc_anual"' + (d.cubre_anualidad ? ' checked' : '') + '> Anualidad</label></div><span class="ayuda">El uniforme nunca se cubre con beca.</span></div>' +
      '<div class="rejilla-campos"><div class="campo-grupo"><label for="bc_inicio">Inicio</label><input class="campo" id="bc_inicio" type="date" value="' + U.esc(d.inicio || '') + '"></div>' +
      '<div class="campo-grupo"><label for="bc_vence">Vencimiento</label><input class="campo" id="bc_vence" type="date" value="' + U.esc(d.vencimiento || '') + '"></div>' +
      '<div class="campo-grupo"><label for="bc_estado">Estado</label><select class="campo" id="bc_estado"><option value="vigente"' + (d.estado === 'vigente' ? ' selected' : '') + '>Vigente</option><option value="en_revision"' + (d.estado === 'en_revision' ? ' selected' : '') + '>En revisi\u00F3n</option></select></div>' +
      '<div class="campo-grupo"><label for="bc_autorizo">Autorizado por *</label>' + (autorizadores.length ? '<input class="campo" id="bc_autorizo" list="bc_autores" value="' + U.esc(d.autorizo || '') + '" placeholder="Nombre del autorizador"><datalist id="bc_autores">' + autorizadores.map((a) => '<option value="' + U.esc(a) + '">').join('') + '</datalist>' : '') + '<span class="ayuda">Solo autorizan: ' + U.esc(autorizadores.join(' o ')) + (puedeAuto ? ' \u00B7 T\u00FA puedes autorizar.' : ' \u00B7 Otra persona debe autorizar y firmar.') + '</span></div></div>' +
      '<div class="campo-grupo"><label for="bc_fecha_aut">Fecha de autorizaci\u00F3n</label><input class="campo" id="bc_fecha_aut" type="date" value="' + hoyISO() + '"></div>' +
      (actual ? '' : '<div class="campo-grupo"><label class="check"><input type="checkbox" id="bc_auto"' + (puedeAuto ? '' : ' disabled') + '> Yo autorizo esta beca (solo ' + U.esc(autorizadores.join(' o ')) + ')</label></div>') +
      '<div class="campo-grupo"><label for="bc_obs">Observaciones</label><input class="campo" id="bc_obs" value="' + U.esc(d.observaciones || '') + '" placeholder="Opcional: motivo, condiciones, documentaci\u00F3n\u2026"></div>' +
      (actual && actual.renueva_de ? '<p class="ayuda">Esta beca renueva a otra anterior.</p>' : '');

    U.modal({
      titulo: actual ? 'Beca de ' + (actual.atleta_nombre || '') : (opts.renuevaDe ? 'Renovar beca' : 'Nueva beca'), ancha: true, html,
      pie: [{ texto: 'Cancelar', clase: 'btn-secundario' }, { texto: actual ? 'Guardar cambios' : 'Crear beca', clase: 'btn-primario', onClick: (fondo) => {
        const g = (id) => { const el = U.qs('#' + id, fondo); return el ? el.value.trim() : ''; };
        const chk = (id) => { const el = U.qs('#' + id, fondo); return !!(el && el.checked); };
        const atId = actual ? actual.atleta_id : g('bc_atleta');
        const at = ACX.store.get('atletas', atId);
        if (!at) { U.toast('Elige la atleta', 'error'); return false; }
        const mens = chk('bc_mens'), anual = chk('bc_anual');
        if (!mens && !anual) { U.toast('Marca al menos mensualidad o anualidad', 'error'); return false; }
        const inicio = g('bc_inicio'), vence = g('bc_vence'), est = g('bc_estado') || 'vigente';
        if (inicio && vence && vence < inicio) { U.toast('El vencimiento no puede ser antes del inicio', 'error'); return false; }
        let autorizo = g('bc_autorizo') || (base ? base.autorizo : '');
        if (actual && autorizo && !autorizado(autorizo) && autorizo !== actual.autorizo) { U.toast('Solo autorizan: ' + autorizadores.join(' o '), 'error'); return false; }
        if (!actual) {
          const auto = chk('bc_auto');
          if (auto) { if (!puedeAuto) { U.toast('Tu usuario no est\u00E1 entre los autorizadores', 'error'); return false; } autorizo = perfil.nombre; }
          if (!autorizo) { U.toast('Indica qui\u00E9n autoriza la beca', 'error'); return false; }
          if (!autorizado(autorizo)) { U.toast('Solo pueden autorizar becas: ' + autorizadores.join(' o '), 'error'); return false; }
        }
        const fila = Object.assign({}, actual || {}, {
          id: actual ? actual.id : U.uuid(), atleta_id: at.id, atleta_codigo: at.codigo || null, atleta_nombre: F.nombreAtleta(at),
          temporada: anio, cubre_mensualidad: mens, cubre_anualidad: anual,
          inicio: inicio || null, vencimiento: vence || null, estado: actual && actual.estado === 'retirada' ? 'vigente' : est,
          autorizo: actual ? (autorizo || actual.autorizo) : autorizo,
          fecha_autorizacion: actual ? (actual.fecha_autorizacion || g('bc_fecha_aut') || hoyISO()) : (g('bc_fecha_aut') || hoyISO()),
          renueva_de: actual ? (actual.renueva_de || null) : (opts.renuevaDe || (opts.copiar ? null : null)),
          observaciones: g('bc_obs') || null,
          creado_por: actual ? actual.creado_por : (perfil.id || null), creado_por_nombre: actual ? actual.creado_por_nombre : (perfil.nombre || null)
        });
        if (actual && actual.estado === 'retirada') { fila.motivo_retiro = null; }
        ACX.store.put('becas', fila);
        if (opts.renuevaDe) {
          const prev = ACX.store.get('becas', opts.renuevaDe);
          if (prev && prev.estado !== 'retirada') {
            const finPrev = F.sumarDias(inicio || hoyISO(), -1);
            ACX.store.put('becas', Object.assign({}, prev, { vencimiento: prev.vencimiento && prev.vencimiento < finPrev ? prev.vencimiento : finPrev, observaciones: (prev.observaciones ? prev.observaciones + ' \u00B7 ' : '') + 'Renovada el ' + (inicio || hoyISO()) }));
          }
        }
        ACX.auditoria.registrar({ modulo: 'becas', registro_id: fila.id, accion: actual ? 'editar' : 'crear', detalle: (actual ? 'Beca actualizada' : 'Beca creada') + ' para ' + fila.atleta_nombre + ': ' + (mens ? 'mensualidad' : '') + (mens && anual ? ' y ' : '') + (anual ? 'anualidad' : '') + ' \u00B7 autoriz\u00F3 ' + fila.autorizo + ' \u00B7 vigencia ' + (fila.inicio || '?') + ' a ' + (fila.vencimiento || 'sin vencimiento') });
        U.toast(actual ? 'Beca actualizada' : 'Beca creada');
        window.dispatchEvent(new CustomEvent('acx:becas-cambio'));
        if (opts.onDone) { try { opts.onDone(fila); } catch (e) { /* no critico */ } }
        return true;
      } }]
    });
  }

  function retirar(b, onDone) {
    if (!b || b.estado === 'retirada') return;
    U.modal({
      titulo: 'Retirar beca',
      html: '<p class="sec">La beca de <strong>' + U.esc(b.atleta_nombre || '') + '</strong> quedar\u00E1 como <strong>Retirada</strong>. Los per\u00EDodos siguientes ya no quedar\u00E1n cubiertos.</p>' +
        '<div class="campo-grupo"><label>Motivo del retiro *</label><input class="campo" id="br-m"></div>',
      pie: [{ texto: 'Cancelar', clase: 'btn-secundario' }, { texto: 'Retirar beca', clase: 'btn-peligro', onClick: (fondo) => {
        const motivo = U.qs('#br-m', fondo).value.trim();
        if (!motivo) { U.toast('Escribe el motivo del retiro', 'error'); return false; }
        ACX.store.put('becas', Object.assign({}, b, { estado: 'retirada', motivo_retiro: motivo }));
        ACX.auditoria.registrar({ modulo: 'becas', registro_id: b.id, accion: 'retirar', detalle: 'Beca retirada para ' + (b.atleta_nombre || ''), motivo });
        U.toast('Beca retirada');
        window.dispatchEvent(new CustomEvent('acx:becas-cambio'));
        if (onDone) onDone();
        return true;
      } }]
    });
  }

  ACX.becas = { iniciar, abrirFormulario, retirar, costoEstimado, autorizado };
})(window.ACX);
