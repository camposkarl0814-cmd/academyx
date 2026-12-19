// AcademyX · Recibos: lista de recibos, recibos personalizados y control de numeracion
(function (ACX) {
  'use strict';
  const U = ACX.ui, F = ACX.finanzas;
  const hoyISO = () => U.hoyISO();

  function iniciar() {
    const raiz = U.qs('#recibos-contenido');
    if (!ACX.permisos.esAdmin()) { raiz.innerHTML = '<div class="vacio"><h3>Solo administradores</h3><p>Los recibos son solo para administradores.</p></div>'; return; }
    const filtro = { q: '', estado: 'todos', serie: 'todas' };

    function pintar() {
      const cont = U.qs('#rec-cont') || raiz;
      const cfg = F.cfgRecibos();
      const todos = ACX.store.tabla('pagos').slice().sort((x, y) => String(y.fecha || '').localeCompare(String(x.fecha || '')) || String(y.numero || '').localeCompare(String(x.numero || '')));
      const q = U.normalizar(filtro.q);
      const filtrados = todos.filter((p) => {
        if (filtro.estado !== 'todos' && p.estado !== filtro.estado) return false;
        if (filtro.serie === 'normal' && p.es_personalizado) return false;
        if (filtro.serie === 'personalizado' && !p.es_personalizado) return false;
        if (q && !U.normalizar([p.numero, p.atleta_nombre, p.atleta_codigo, p.concepto, p.nombre_paga, p.titulo, p.metodo, p.recibido_por].join(' ')).includes(q)) return false;
        return true;
      });
      const validos = todos.filter((p) => p.estado === 'valido');
      const totalValido = validos.reduce((s, p) => s + Number(p.monto || 0), 0);
      const anulados = todos.filter((p) => p.estado === 'anulado').length;

      const gapsNormal = F.saltosNumeracion(false);
      const gapsPers = cfg.serie_aparte ? F.saltosNumeracion(true) : [];
      let aviso = '';
      if (gapsNormal.length || gapsPers.length) {
        aviso += '<div class="alerta alerta-aviso mb-2"><strong>Numeraci\u00F3n con saltos:</strong> ';
        if (gapsNormal.length) aviso += 'serie normal: ' + U.esc(gapsNormal.slice(0, 12).join(', ')) + (gapsNormal.length > 12 ? '\u2026' : '') + '. ';
        if (gapsPers.length) aviso += 'serie personalizada: ' + U.esc(gapsPers.slice(0, 12).join(', ')) + (gapsPers.length > 12 ? '\u2026' : '') + '. ';
        aviso += 'Revisa si falta un recibo f\u00EDsico. No se reutilizan n\u00FAmeros.</div>';
      }

      let html = '<div class="rejilla rejilla-4 mb-2">' +
        '<div class="tarjeta"><div class="etiqueta">Recibos v\u00E1lidos</div><div class="valor">' + validos.length + '</div></div>' +
        '<div class="tarjeta"><div class="etiqueta">Total cobrado</div><div class="valor" style="font-size:1.45rem">' + U.esc(U.dinero(totalValido)) + '</div></div>' +
        '<div class="tarjeta"><div class="etiqueta">Anulados</div><div class="valor">' + anulados + '</div></div>' +
        '<div class="tarjeta"><div class="etiqueta">Serie normal</div><div class="valor" style="font-size:1.2rem">' + U.esc(cfg.prefijo) + '</div><small>Personalizado: ' + U.esc(cfg.prefijo_personalizado) + (cfg.serie_aparte ? ' (serie aparte)' : ' (misma serie)') + '</small></div>' +
        '</div>' + aviso +
        '<div class="tarjeta mb-2"><div class="fila envuelve" style="gap:10px;align-items:flex-end">' +
        '<div class="campo-grupo crece" style="margin:0;min-width:190px"><label for="rec-q">Buscar</label><input class="campo" id="rec-q" placeholder="Recibo, atleta, nombre, concepto\u2026" value="' + U.esc(filtro.q) + '"></div>' +
        '<div class="campo-grupo" style="margin:0"><label for="rec-estado">Estado</label><select class="campo" id="rec-estado"><option value="todos"' + (filtro.estado === 'todos' ? ' selected' : '') + '>Todos</option><option value="valido"' + (filtro.estado === 'valido' ? ' selected' : '') + '>V\u00E1lidos</option><option value="anulado"' + (filtro.estado === 'anulado' ? ' selected' : '') + '>Anulados</option></select></div>' +
        '<div class="campo-grupo" style="margin:0"><label for="rec-serie">Tipo</label><select class="campo" id="rec-serie"><option value="todas"' + (filtro.serie === 'todas' ? ' selected' : '') + '>Todos</option><option value="normal"' + (filtro.serie === 'normal' ? ' selected' : '') + '>De atletas</option><option value="personalizado"' + (filtro.serie === 'personalizado' ? ' selected' : '') + '>Personalizados</option></select></div>' +
        '<div class="fila envuelve" style="gap:8px"><a class="btn btn-secundario" href="configuracion.html?seccion=pagos">Numeraci\u00F3n y plantilla</a><button class="btn btn-primario" id="rec-nuevo">Nuevo recibo personalizado</button></div>' +
        '</div></div>';
      if (!filtrados.length) html += '<div class="vacio"><div class="icono">\u25A4</div><h3>' + (todos.length ? 'Sin recibos con ese filtro' : 'A\u00FAn no hay recibos') + '</h3><p>' + (todos.length ? 'Cambia el buscador o los filtros.' : 'Los recibos se crean al registrar pagos en Cobrar, o con "Nuevo recibo personalizado".') + '</p></div>';
      else {
        html += '<div class="tarjeta"><div class="tabla-envoltura"><table class="tabla"><thead><tr><th>N\u00BA</th><th>Fecha</th><th>Atleta / nombre</th><th>Concepto</th><th class="texto-derecha">Monto</th><th>M\u00E9todo</th><th>Estado</th><th></th></tr></thead><tbody>' +
          filtrados.slice(0, 300).map((p) => '<tr' + (p.estado === 'anulado' ? ' style="opacity:.6"' : '') + '><td><strong>' + U.esc(p.numero) + '</strong>' + (p.es_personalizado ? '<br><small class="sec">Personalizado</small>' : '') + '</td><td>' + U.esc(U.fecha(p.fecha)) + '</td><td>' + U.esc(p.es_personalizado ? (p.nombre_paga || '\u2014') : (p.atleta_nombre || '\u2014')) + (p.atleta_codigo && !p.es_personalizado ? '<br><small class="sec">' + U.esc(p.atleta_codigo) + '</small>' : '') + '</td><td>' + U.esc(p.es_personalizado ? (p.titulo || '') + (p.concepto ? ' \u00B7 ' + p.concepto : '') : (p.concepto || '\u2014')) + (p.periodo ? '<br><small class="sec">' + U.esc(F.periodoLabel(p.periodo)) + '</small>' : '') + '</td><td class="texto-derecha">' + U.esc(U.dinero(p.monto)) + '</td><td>' + U.esc(p.metodo || '\u2014') + '</td><td>' + (p.estado === 'anulado' ? U.badge('Anulado', 'peligro') : U.badge('V\u00E1lido', 'exito')) + (p.estado === 'anulado' && p.anulado_motivo ? '<br><small class="sec">' + U.esc(p.anulado_motivo) + '</small>' : '') + '</td><td><div class="fila" style="gap:4px"><button class="btn btn-secundario btn-pequeno" data-ver="' + p.id + '">Ver</button>' + (p.estado === 'valido' ? '<button class="btn btn-secundario btn-pequeno" data-anular="' + p.id + '">Anular</button>' : '') + '</div></td></tr>').join('') + '</tbody></table></div>' +
          (filtrados.length > 300 ? '<p class="ayuda">Mostrando 300 de ' + filtrados.length + '. Usa el buscador para acotar.</p>' : '') + '</div>';
      }
      cont.innerHTML = html; activar(cont);
    }

    function activar(cont) {
      const q = U.qs('#rec-q', cont); if (q) {
        let cursor = q.selectionStart;
        q.addEventListener('input', U.debounce((e) => { filtro.q = e.target.value; pintar(); const n = U.qs('#rec-q'); if (n) { n.focus(); try { n.setSelectionRange(cursor, cursor); } catch (err) { /* ok */ } } }, 180));
      }
      const es = U.qs('#rec-estado', cont); if (es) es.addEventListener('change', (e) => { filtro.estado = e.target.value; pintar(); });
      const se = U.qs('#rec-serie', cont); if (se) se.addEventListener('change', (e) => { filtro.serie = e.target.value; pintar(); });
      U.qs('#rec-nuevo', cont).addEventListener('click', nuevoPersonalizado);
      U.qsa('[data-ver]', cont).forEach((b) => b.addEventListener('click', () => { const p = ACX.store.get('pagos', b.dataset.ver); if (p) F.verRecibo(p); }));
      U.qsa('[data-anular]', cont).forEach((b) => b.addEventListener('click', () => { const p = ACX.store.get('pagos', b.dataset.anular); if (p) F.anularPago(p, () => pintar()); }));
    }

    function nuevoPersonalizado() {
      const cfg = F.cfgRecibos(), pl = F.cfgPlantilla();
      const metodosCfg = ACX.store.tabla('metodos_pago').filter((m) => m.activo !== false).slice().sort((a, b) => (a.orden || 0) - (b.orden || 0)).map((m) => m.nombre);
      const metodos = metodosCfg.length ? metodosCfg : ['Efectivo', 'Yappy personal', 'ACH'];
      const perfil = ACX.auth.perfil() || {};
      const numPrev = F.generarNumero(true);
      const html =
        '<p class="sec">Recibo para alguien que no es atleta (patrocinador, uniforme, alquiler, donaci\u00F3n\u2026). Se numerar\u00E1 como <strong>' + U.esc(numPrev.numero) + '</strong>.</p>' +
        '<div class="rejilla-campos">' +
        '<div class="campo-grupo"><label for="rp_titulo">T\u00EDtulo del recibo</label><input class="campo" id="rp_titulo" value="' + U.esc(pl.titulo) + '"></div>' +
        '<div class="campo-grupo"><label for="rp_nombre">' + U.esc(pl.nombre) + ' *</label><input class="campo" id="rp_nombre" placeholder="Nombre de quien paga"></div>' +
        '<div class="campo-grupo"><label for="rp_concepto">' + U.esc(pl.descripcion) + ' *</label><input class="campo" id="rp_concepto" placeholder="Ej.: Patrocinio, alquiler de cancha"></div>' +
        '<div class="campo-grupo"><label for="rp_monto">' + U.esc(pl.monto) + ' (USD) *</label><input class="campo" id="rp_monto" type="number" step="0.01" min="0"></div>' +
        '<div class="campo-grupo"><label for="rp_metodo">' + U.esc(pl.metodo) + '</label><select class="campo" id="rp_metodo">' + metodos.map((m) => '<option>' + U.esc(m) + '</option>').join('') + '</select></div>' +
        '<div class="campo-grupo"><label for="rp_fecha">' + U.esc(pl.fecha) + '</label><input class="campo" id="rp_fecha" type="date" value="' + hoyISO() + '"></div>' +
        '<div class="campo-grupo"><label for="rp_firma">Firma (recibido por)</label><input class="campo" id="rp_firma" value="' + U.esc(perfil.nombre || '') + '"></div>' +
        '</div>' +
        '<div class="campo-grupo"><label for="rp_notas">' + U.esc(pl.notas) + '</label><input class="campo" id="rp_notas" placeholder="Opcional"></div>' +
        (cfg.serie_aparte ? '' : '<p class="ayuda">La serie personalizada usa el mismo correlativo que los recibos de atletas (' + U.esc(cfg.prefijo) + '). Puedes cambiarlo en Configuraci\u00F3n.</p>');
      U.modal({
        titulo: 'Nuevo recibo personalizado', ancha: true, html,
        pie: [{ texto: 'Cancelar', clase: 'btn-secundario' }, { texto: 'Guardar y ver recibo', clase: 'btn-primario', onClick: (fondo) => {
          const g = (id) => { const el = U.qs('#' + id, fondo); return el ? el.value.trim() : ''; };
          const nombre = g('rp_nombre'), concepto = g('rp_concepto'), monto = F.num(g('rp_monto'));
          if (!nombre) { U.toast('Escribe el nombre de quien paga', 'error'); return false; }
          if (!concepto) { U.toast('Escribe el concepto', 'error'); return false; }
          if (monto === null || monto <= 0) { U.toast('Escribe un monto v\u00E1lido', 'error'); return false; }
          const fila = {
            id: U.uuid(), numero: numPrev.numero, serie: numPrev.serie, es_personalizado: true,
            atleta_id: null, atleta_codigo: null, atleta_nombre: null,
            titulo: g('rp_titulo') || pl.titulo, nombre_paga: nombre, concepto, periodo: null, anio: null, mes: null,
            monto, metodo: g('rp_metodo') || null, fecha: g('rp_fecha') || hoyISO(),
            recibido_por: perfil.nombre || null, firma: g('rp_firma') || perfil.nombre || null,
            observaciones: g('rp_notas') || null, estado: 'valido', creado_por: perfil.id || null, creado_por_nombre: perfil.nombre || null
          };
          ACX.store.put('pagos', fila);
          ACX.auditoria.registrar({ modulo: 'recibos', registro_id: fila.id, accion: 'crear', detalle: 'Recibo personalizado ' + fila.numero + ': ' + nombre + ' \u00B7 ' + concepto + ' \u00B7 ' + U.dinero(monto) });
          U.toast('Recibo ' + fila.numero + ' creado');
          pintar();
          setTimeout(() => F.verRecibo(fila), 250);
          return true;
        } }]
      });
    }

    raiz.innerHTML = '<div class="pagina-cabecera"><div><h1>Recibos</h1><p>Todos los recibos emitidos: de atletas y personalizados. Numeraci\u00F3n \u00FAnica y control de saltos.</p></div>' +
      '<div class="barra-acciones"><a class="btn btn-secundario" href="cobrar.html">Ir a Cobrar</a></div></div><div id="rec-cont"></div>';
    window.addEventListener('acx:sync', U.debounce(pintar, 500));
    pintar();
  }

  ACX.recibos = { iniciar };
})(window.ACX);
