// AcademyX · Cobrar: registro rapido de pagos y recibos
(function (ACX) {
  'use strict';
  const U = ACX.ui, F = ACX.finanzas;

  function iniciar() {
    const raiz = U.qs('#cobrar-contenido');
    if (!ACX.permisos.esAdmin()) { raiz.innerHTML = '<div class="vacio"><h3>Solo administradores</h3><p>Los cobros y recibos son solo para administradores.</p></div>'; return; }
    let qAt = '', qRec = '', estado = 'todos', vet = false, verAnio = F.anioActual();

    function pintar() {
      const cont = U.qs('#cob-cont') || raiz;
      const res = F.resumenGeneral(verAnio);
      const norm = (s) => U.normalizar(s || '');
      const busq = norm(qAt);
      const ats = res.detalle.filter((d) => !busq || norm([d.atleta.codigo, d.atleta.nombres, d.atleta.apellidos].join(' ')).includes(busq));
      let html = '<div class="rejilla rejilla-3 mb-2">' +
        '<div class="tarjeta"><div class="etiqueta">Cobrado en ' + F.MESES[new Date().getMonth()] + '</div><div class="valor" style="font-size:1.45rem">' + U.esc(U.dinero(F.cobradoEnMes(new Date().getFullYear(), new Date().getMonth() + 1))) + '</div></div>' +
        '<div class="tarjeta"><div class="etiqueta">Total atrasado ' + verAnio + '</div><div class="valor" style="font-size:1.45rem">' + U.esc(U.dinero(res.atrasado)) + '</div><small>' + res.atrasadas + ' atleta(s) con atraso</small></div>' +
        '<div class="tarjeta"><div class="etiqueta">Atletas</div><div class="valor">' + res.detalle.length + '</div><small>' + res.bloqueadas + ' bloqueada(s)</small></div></div>';
      html += '<div class="tarjeta mb-2"><div class="fila envuelve" style="gap:10px;align-items:flex-end">' +
        '<div class="campo-grupo crece" style="margin:0;min-width:220px"><label for="cob-q">Buscar atleta para cobrar</label><input class="campo" id="cob-q" placeholder="Nombre, apellido o c\u00F3digo" value="' + U.esc(qAt) + '"></div>' +
        '<button class="btn btn-primario" id="cob-nuevo">Registrar pago</button></div>';
      if (!ats.length) html += '<p class="sec mt-2">' + (res.detalle.length ? 'Sin resultados para "' + U.esc(qAt) + '".' : 'A\u00FAn no hay atletas registradas.') + '</p>';
      else html += '<div class="rejilla rejilla-2 mt-2">' + ats.map((d) => {
        const a = d.atleta;
        const una = d.atrasadas[0];
        return '<div class="tarjeta tarjeta-mini"><div class="fila" style="justify-content:space-between;gap:8px"><strong>' + U.esc(F.nombreAtleta(a)) + '</strong>' + (d.puedeAsistir ? U.badge('Al d\u00EDa', 'exito') : U.badge('Bloqueada', 'peligro')) + '</div>' +
          '<small class="sec">' + U.esc(a.codigo + ' \u00B7 ' + (a.tipo_cuota || 'Sin tipo de cuota')) + '</small><br>' +
          (d.atrasadas.length ? '<small class="peligro">' + d.atrasadas.length + ' atraso(s) \u00B7 ' + U.esc(U.dinero(d.montoAtrasado)) + '</small>' : (d.proximo ? '<small class="sec">Pr\u00F3ximo: ' + U.esc(F.periodoLabel(d.proximo.periodo)) + ' \u00B7 ' + U.esc(U.fecha(d.proximo.vence)) + '</small>' : '<small class="sec">Sin cuotas pendientes</small>')) +
          (una ? '<div class="fila envuelve mt-1" style="gap:6px"><button class="btn btn-primario btn-pequeno" data-uno="' + a.id + '">Cobrar ' + U.esc(F.periodoLabel(una.periodo)) + '</button><button class="btn btn-secundario btn-pequeno" data-cobrar="' + a.id + '">Otro</button></div>' : '<div class="fila envuelve mt-1" style="gap:6px"><button class="btn btn-secundario btn-pequeno" data-cobrar="' + a.id + '">Registrar pago</button></div>') + '</div>';
      }).join('') + '</div>';
      html += '</div>';

      const pagos = ACX.store.tabla('pagos').slice().sort((x, y) => String(y.fecha || '').localeCompare(String(x.fecha || '')) || String(y.numero || '').localeCompare(String(x.numero || '')));
      const qr = norm(qRec);
      const filtrados = pagos.filter((p) => {
        if (estado !== 'todos' && p.estado !== estado) return false;
        if (qr && !norm([p.numero, p.atleta_nombre, p.atleta_codigo, p.concepto, p.nombre_paga, p.titulo, p.metodo].join(' ')).includes(qr)) return false;
        return true;
      });
      html += '<div class="tarjeta"><div class="fila envuelve mb-2" style="justify-content:space-between;gap:10px"><div><h3 style="margin:0">Recibos y pagos</h3><small class="sec">Numeraci\u00F3n autom\u00E1tica \u00B7 ' + U.esc(F.cfgRecibos().prefijo) + '</small></div>' +
        '<div class="fila envuelve" style="gap:8px"><input class="campo" id="cob-qr" placeholder="Buscar recibo, atleta, concepto\u2026" value="' + U.esc(qRec) + '" style="min-width:190px"><select class="campo" id="cob-estado" style="width:auto"><option value="todos"' + (estado === 'todos' ? ' selected' : '') + '>Todos</option><option value="valido"' + (estado === 'valido' ? ' selected' : '') + '>V\u00E1lidos</option><option value="anulado"' + (estado === 'anulado' ? ' selected' : '') + '>Anulados</option></select></div></div>';
      if (!filtrados.length) html += '<p class="sec">' + (pagos.length ? 'Sin recibos con ese filtro.' : 'A\u00FAn no hay pagos registrados. Usa "Registrar pago" arriba.') + '</p>';
      else {
        html += '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Recibo</th><th>Fecha</th><th>Atleta / nombre</th><th>Concepto</th><th class="texto-derecha">Monto</th><th>M\u00E9todo</th><th>Estado</th><th></th></tr></thead><tbody>' +
          filtrados.slice(0, 200).map((p) => '<tr' + (p.estado === 'anulado' ? ' style="opacity:.6"' : '') + '><td>' + U.esc(p.numero) + (p.es_personalizado ? ' <small class="sec">(personalizado)</small>' : '') + '</td><td>' + U.esc(U.fecha(p.fecha)) + '</td><td>' + U.esc(p.es_personalizado ? (p.nombre_paga || '\u2014') : (p.atleta_nombre || '\u2014')) + (p.atleta_codigo && !p.es_personalizado ? '<br><small class="sec">' + U.esc(p.atleta_codigo) + '</small>' : '') + '</td><td>' + U.esc(p.concepto || '\u2014') + (p.periodo ? '<br><small class="sec">' + U.esc(F.periodoLabel(p.periodo)) + '</small>' : '') + '</td><td class="texto-derecha">' + U.esc(U.dinero(p.monto)) + '</td><td>' + U.esc(p.metodo || '\u2014') + '</td><td>' + (p.estado === 'anulado' ? U.badge('Anulado', 'peligro') : U.badge('V\u00E1lido', 'exito')) + (p.estado === 'anulado' && p.anulado_motivo ? '<br><small class="sec">' + U.esc(p.anulado_motivo) + '</small>' : '') + '</td><td><div class="fila" style="gap:4px"><button class="btn btn-secundario btn-pequeno" data-ver="' + p.id + '">Ver</button>' + (p.estado === 'valido' ? '<button class="btn btn-secundario btn-pequeno" data-anular="' + p.id + '">Anular</button>' : '') + '</div></td></tr>').join('') + '</tbody></table></div>' +
          (filtrados.length > 200 ? '<p class="ayuda">Mostrando 200 de ' + filtrados.length + '. Usa el buscador o el m\u00F3dulo Recibos para ver m\u00E1s.</p>' : '');
      }
      html += '</div>';
      cont.innerHTML = html; activar(cont);
    }

    function activar(cont) {
      const q = U.qs('#cob-q', cont); if (q) q.addEventListener('input', U.debounce((e) => { qAt = e.target.value; pintar(); const n = U.qs('#cob-q'); if (n) { n.focus(); } }, 200));
      const qr = U.qs('#cob-qr', cont); if (qr) qr.addEventListener('input', U.debounce((e) => { qRec = e.target.value; pintar(); }, 200));
      const es = U.qs('#cob-estado', cont); if (es) es.addEventListener('change', (e) => { estado = e.target.value; pintar(); });
      U.qs('#cob-nuevo', cont).addEventListener('click', () => F.abrirRegistroPago({ onDone: () => pintar() }));
      U.qsa('[data-uno]', cont).forEach((b) => b.addEventListener('click', () => {
        const d = F.estadoAtleta(ACX.store.get('atletas', b.dataset.uno), verAnio);
        const una = d.atrasadas[0]; if (!una) return;
        F.abrirRegistroPago({ atletaId: d.atleta.id, concepto: una.concepto, periodo: una.periodo, onDone: () => pintar() });
      }));
      U.qsa('[data-cobrar]', cont).forEach((b) => b.addEventListener('click', () => F.abrirRegistroPago({ atletaId: b.dataset.cobrar, onDone: () => pintar() })));
      U.qsa('[data-ver]', cont).forEach((b) => b.addEventListener('click', () => { const p = ACX.store.get('pagos', b.dataset.ver); if (p) F.verRecibo(p); }));
      U.qsa('[data-anular]', cont).forEach((b) => b.addEventListener('click', () => { const p = ACX.store.get('pagos', b.dataset.anular); if (p) F.anularPago(p, () => pintar()); }));
    }

    raiz.innerHTML = '<div class="pagina-cabecera"><div><h1>Cobrar</h1><p>Registra pagos en segundos y emite recibos numerados. Solo administradores.</p></div>' +
      '<div class="barra-acciones"><a class="btn btn-secundario" href="recibos.html">Recibos</a><a class="btn btn-secundario" href="cuotas.html">Ver cuotas</a></div></div><div id="cob-cont"></div>';
    pintar();

    // Parametros: ?registrar=1&atleta=ID
    const params = new URLSearchParams(location.search);
    if (params.get('registrar') === '1') {
      const atletaId = params.get('atleta');
      setTimeout(() => F.abrirRegistroPago({ atletaId: atletaId || undefined, onDone: () => pintar() }), 200);
    }
    window.addEventListener('acx:sync', U.debounce(pintar, 500));
  }

  ACX.cobrar = { iniciar };
})(window.ACX);
