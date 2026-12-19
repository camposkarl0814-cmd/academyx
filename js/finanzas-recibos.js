// AcademyX · Finanzas (documentos): recibo, estado de cuenta e impresion
(function (ACX) {
  'use strict';
  const U = ACX.ui;
  const { MESES, cfgRecibos, cfgPlantilla, becasDe, estadoBeca, estadoAtleta, estadoInfo, periodoLabel, nombreAtleta, abrirWhatsApp } = ACX.finanzas;

  function estiloRecibo() {
    return '<style>' +
      '.recibo{font-family:"Segoe UI",Arial,sans-serif;color:#000;background:#fff;border:1px solid #ccc;border-radius:12px;padding:22px;max-width:720px;margin:0 auto}' +
      '.recibo .cab{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:2px solid #000;padding-bottom:10px;margin-bottom:12px}' +
      '.recibo .cab img{height:42px;max-width:200px}.recibo h2{margin:0;font-size:1.15rem}.recibo .num{font-weight:700;font-size:.95rem;text-align:right}' +
      '.recibo .sub{font-size:.82rem;color:#555;margin:0 0 8px}.recibo table{width:100%;border-collapse:collapse;font-size:.9rem;margin:10px 0}' +
      '.recibo th,.recibo td{border-bottom:1px solid #ddd;padding:7px 4px;text-align:left;vertical-align:top}.recibo th{width:38%;color:#444;font-weight:600}' +
      '.recibo .monto{font-size:1.35rem;font-weight:800;margin:10px 0}.recibo .anulado{display:inline-block;border:2px solid #b00;color:#b00;font-weight:800;padding:2px 8px;border-radius:6px;margin:6px 0}' +
      '.recibo .pie{margin-top:14px;font-size:.78rem;color:#555;border-top:1px solid #ccc;padding-top:8px}.recibo .firma{margin-top:26px;border-top:1px solid #000;width:220px;padding-top:4px;font-size:.8rem}' +
      '</style>';
  }

  function reciboHTML(p) {
    const ac = ACX.store.academia() || {};
    const logo = new URL('img/logos/horizontal-negro.svg', location.href).href;
    const cfg = cfgRecibos();
    const campos = cfg.campos || {};
    const plantilla = cfgPlantilla();
    const anulado = p.estado === 'anulado' ? '<div class="anulado">ANULADO' + (p.anulado_motivo ? ' \u00B7 ' + U.esc(p.anulado_motivo) : '') + '</div>' : '';
    let cuerpo = '';
    if (p.es_personalizado) {
      cuerpo = '<div class="sub">' + U.esc(ac.nombre || 'AcademyX') + (ac.telefono ? ' \u00B7 ' + U.esc(ac.telefono) : '') + '</div>' +
        '<h2>' + U.esc(p.titulo || plantilla.titulo) + '</h2>' + anulado +
        '<table>' +
        (campos.nombre !== false ? '<tr><th>' + U.esc(plantilla.nombre) + '</th><td>' + U.esc(p.nombre_paga || '\u2014') + '</td></tr>' : '') +
        (campos.concepto !== false ? '<tr><th>' + U.esc(plantilla.descripcion) + '</th><td>' + U.esc(p.concepto || '\u2014') + '</td></tr>' : '') +
        (campos.metodo !== false ? '<tr><th>' + U.esc(plantilla.metodo) + '</th><td>' + U.esc(p.metodo || '\u2014') + '</td></tr>' : '') +
        '</table>' +
        (campos.monto !== false ? '<div class="monto">' + U.esc(plantilla.monto) + ': ' + U.esc(U.dinero(p.monto, (ac.moneda || 'USD'))) + '</div>' : '') +
        '<table>' +
        (campos.fecha !== false ? '<tr><th>' + U.esc(plantilla.fecha) + '</th><td>' + U.esc(U.fecha(p.fecha)) + '</td></tr>' : '') +
        (campos.notas !== false && p.observaciones ? '<tr><th>' + U.esc(plantilla.notas) + '</th><td>' + U.esc(p.observaciones) + '</td></tr>' : '') +
        '</table>' +
        (campos.firma !== false ? '<div class="firma">' + U.esc(p.firma || p.recibido_por || '') + '<br>' + U.esc(plantilla.firma) + '</div>' : '');
    } else {
      cuerpo = '<table>' +
        '<tr><th>Atleta</th><td>' + U.esc(p.atleta_nombre || '\u2014') + (p.atleta_codigo ? ' (' + U.esc(p.atleta_codigo) + ')' : '') + '</td></tr>' +
        '<tr><th>Concepto</th><td>' + U.esc(p.concepto || '\u2014') + '</td></tr>' +
        (p.periodo ? '<tr><th>Per\u00EDodo</th><td>' + U.esc(periodoLabel(p.periodo)) + '</td></tr>' : '') +
        '<tr><th>M\u00E9todo de pago</th><td>' + U.esc(p.metodo || '\u2014') + '</td></tr>' +
        '<tr><th>Fecha</th><td>' + U.esc(U.fecha(p.fecha)) + '</td></tr>' +
        '<tr><th>Recibido por</th><td>' + U.esc(p.recibido_por || '\u2014') + '</td></tr>' +
        (p.observaciones ? '<tr><th>Notas</th><td>' + U.esc(p.observaciones) + '</td></tr>' : '') +
        '</table>' +
        '<div class="monto">Monto: ' + U.esc(U.dinero(p.monto, (ac.moneda || 'USD'))) + '</div>' + anulado;
    }
    return estiloRecibo() + '<div class="recibo"><div class="cab"><img src="' + logo + '" alt="AcademyX"><div class="num">Recibo N.\u00BA<br>' + U.esc(p.numero || '') + '</div></div>' + cuerpo +
      '<div class="pie">' + U.esc(ac.nombre || 'AcademyX') + (ac.ubicacion ? ' \u00B7 ' + U.esc(ac.ubicacion) : '') + (ac.telefono ? ' \u00B7 ' + U.esc(ac.telefono) : '') + '<br>Gracias por su pago. Conserve este recibo.</div></div>';
  }

  function textoRecibo(p) {
    const ac = ACX.store.academia() || {};
    const base = '*Recibo ' + p.numero + '*' + (p.estado === 'anulado' ? ' (ANULADO)' : '') + '\n' + (ac.nombre || 'AcademyX') + '\n';
    if (p.es_personalizado) return base + (p.titulo || 'Recibo') + '\nRecibido de: ' + (p.nombre_paga || '\u2014') + '\nConcepto: ' + (p.concepto || '\u2014') + '\nMonto: ' + U.dinero(p.monto, ac.moneda || 'USD') + '\nM\u00E9todo: ' + (p.metodo || '\u2014') + '\nFecha: ' + U.fecha(p.fecha) + (p.observaciones ? '\nNotas: ' + p.observaciones : '');
    return base + 'Atleta: ' + (p.atleta_nombre || '\u2014') + (p.atleta_codigo ? ' (' + p.atleta_codigo + ')' : '') + '\nConcepto: ' + (p.concepto || '\u2014') + (p.periodo ? ' \u00B7 ' + periodoLabel(p.periodo) : '') + '\nMonto: ' + U.dinero(p.monto, ac.moneda || 'USD') + '\nM\u00E9todo: ' + (p.metodo || '\u2014') + '\nFecha: ' + U.fecha(p.fecha) + (p.observaciones ? '\nNotas: ' + p.observaciones : '');
  }

  function verRecibo(p) {
    U.modal({
      titulo: 'Recibo ' + p.numero, ancha: true, html: reciboHTML(p),
      pie: [
        { texto: 'Cerrar', clase: 'btn-secundario' },
        { texto: 'WhatsApp', clase: 'btn-secundario', onClick: () => { abrirWhatsApp('', textoRecibo(p)); return false; } },
        { texto: 'Imprimir / PDF', clase: 'btn-primario', onClick: () => { ACX.reportes.imprimirHTML('Recibo ' + p.numero, reciboHTML(p), { sinEncabezado: true }); ACX.auditoria.registrar({ modulo: 'recibos', registro_id: p.id, accion: 'imprimir', detalle: 'Se imprimi\u00F3 el recibo ' + p.numero }); return false; } }
      ]
    });
  }

  function estadoCuentaHTML(a, anio) {
    const est = estadoAtleta(a, anio);
    const cats = ACX.store.tabla('categorias');
    const cat = (cats.find((c) => String(c.id) === String(a.categoria_id)) || {}).nombre || 'Sin categor\u00EDa';
    const becas = becasDe(a.id).filter((b) => b.estado !== 'retirada').map((b) => (b.cubre_mensualidad ? 'Mensualidad' : '') + (b.cubre_mensualidad && b.cubre_anualidad ? ' y ' : '') + (b.cubre_anualidad ? 'Anualidad' : '') + ' (' + estadoBeca(b) + ')').join('; ');
    const filaPer = (k, v) => '<tr><th>' + U.esc(k) + '</th><td>' + v + '</td></tr>';
    let h = '<table>' + filaPer('Atleta', U.esc(nombreAtleta(a))) + filaPer('C\u00F3digo', U.esc(a.codigo)) + filaPer('Categor\u00EDa', U.esc(cat)) + filaPer('Estado', U.esc(a.estado)) +
      filaPer('Tipo de cuota', U.esc(a.tipo_cuota || 'Por definir')) + filaPer('\u00BFPuede asistir?', est.puedeAsistir ? 'S\u00ED' : 'No \u00B7 ' + U.esc(est.motivoBloqueo)) +
      filaPer('Per\u00EDodos atrasados', est.atrasadas.length + (est.atrasadas.length ? ': ' + est.atrasadas.map((p) => U.esc(periodoLabel(p.periodo))).join(', ') : '')) +
      filaPer('Anualidad ' + anio, est.anual ? U.esc(estadoInfo(est.anual.estado).label) + ' \u00B7 Pagado ' + U.esc(U.dinero(est.anual.pagado)) + ' / ' + U.esc(U.dinero(est.anual.monto)) : 'Por definir') +
      filaPer('Uniforme', est.uniforme.estado === 'definir' ? 'Por definir' : U.esc(estadoInfo(est.uniforme.estado === 'pagado' ? 'pagada' : (est.uniforme.estado === 'parcial' ? 'parcial' : 'pendiente')).label) + ' \u00B7 Pagado ' + U.esc(U.dinero(est.uniforme.pagado)) + ' / ' + U.esc(U.dinero(est.uniforme.precio))) +
      filaPer('Beca', becas ? U.esc(becas) : 'Sin beca') +
      filaPer('Total del a\u00F1o', 'Esperado ' + U.esc(U.dinero(est.totalEsperado)) + ' \u00B7 Pagado ' + U.esc(U.dinero(est.totalCobrado)) + ' \u00B7 Saldo de cuotas ' + U.esc(U.dinero(est.totalEsperado - est.totalCobrado))) + '</table>';
    if (est.periodos.length) {
      h += '<h3 class="mt-2">Cuotas de ' + anio + '</h3><div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Per\u00EDodo</th><th>Vence</th><th class="texto-derecha">Esperado</th><th class="texto-derecha">Pagado</th><th>Estado</th></tr></thead><tbody>' +
        est.periodos.map((p) => '<tr><td>' + U.esc(p.etiqueta) + '</td><td>' + U.esc(U.fecha(p.vence)) + '</td><td class="texto-derecha">' + U.esc(U.dinero(p.monto)) + '</td><td class="texto-derecha">' + U.esc(U.dinero(p.pagado)) + '</td><td>' + U.badge(estadoInfo(p.estado).label, estadoInfo(p.estado).badge) + '</td></tr>').join('') +
        '</tbody></table></div>';
    } else h += '<p class="sec mt-2">' + (est.sinTipo ? 'La atleta no tiene tipo de cuota definido, o faltan precios en Configuraci\u00F3n \u2192 Cobros.' : 'Sin cuotas configuradas para ' + anio + '.') + '</p>';
    if (est.pagos.length) {
      h += '<h3 class="mt-2">Historial de pagos</h3><div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Recibo</th><th>Fecha</th><th>Concepto</th><th class="texto-derecha">Monto</th><th>Estado</th></tr></thead><tbody>' +
        est.pagos.map((p) => '<tr><td>' + U.esc(p.numero) + '</td><td>' + U.esc(U.fecha(p.fecha)) + '</td><td>' + U.esc(p.concepto) + (p.periodo ? ' \u00B7 ' + U.esc(periodoLabel(p.periodo)) : '') + '</td><td class="texto-derecha">' + U.esc(U.dinero(p.monto)) + '</td><td>' + (p.estado === 'anulado' ? U.badge('Anulado', 'peligro') : U.badge('V\u00E1lido', 'exito')) + '</td></tr>').join('') +
        '</tbody></table></div>';
    }
    return h;
  }

  function estadoCuentaTexto(a, anio) {
    const est = estadoAtleta(a, anio);
    const ac = ACX.store.academia() || {};
    let t = '*' + (ac.nombre || 'AcademyX') + '*\nEstado de cuenta ' + anio + '\nAtleta: ' + nombreAtleta(a) + ' (' + a.codigo + ')\n';
    t += 'Tipo de cuota: ' + (a.tipo_cuota || 'Por definir') + '\n';
    est.periodos.filter((p) => p.estado === 'atrasada').forEach((p) => { t += 'Atrasado: ' + periodoLabel(p.periodo) + ' venci\u00F3 ' + U.fecha(p.vence) + ' \u00B7 saldo ' + U.dinero(p.monto - p.pagado) + '\n'; });
    if (est.proximo) t += 'Pr\u00F3ximo vencimiento: ' + periodoLabel(est.proximo.periodo) + ' \u00B7 ' + U.fecha(est.proximo.vence) + ' \u00B7 ' + U.dinero(est.proximo.monto) + '\n';
    t += 'Total atrasado: ' + U.dinero(est.montoAtrasado) + '\n\u00BFPuede asistir? ' + (est.puedeAsistir ? 'S\u00ED' : 'No (' + est.motivoBloqueo + ')') + '\nGracias.';
    return t;
  }

  function abrirEstadoCuenta(a, anio, onPago) {
    anio = anio || ACX.finanzas.anioActual();
    U.modal({
      titulo: 'Estado de cuenta \u00B7 ' + nombreAtleta(a), ancha: true, html: estadoCuentaHTML(a, anio),
      pie: [
        { texto: 'Cerrar', clase: 'btn-secundario' },
        { texto: 'WhatsApp', clase: 'btn-secundario', onClick: () => { const tel = a.contacto_cobro_telefono || a.telefono || a.telefono_padre || a.telefono_madre || ''; abrirWhatsApp(tel, estadoCuentaTexto(a, anio)); return false; } },
        { texto: 'Imprimir / PDF', clase: 'btn-secundario', onClick: () => { ACX.reportes.imprimirHTML('Estado de cuenta \u00B7 ' + nombreAtleta(a), estadoCuentaHTML(a, anio)); return false; } },
        { texto: 'Registrar pago', clase: 'btn-primario', onClick: (fondo, cerrar) => { cerrar(); setTimeout(() => ACX.finanzas.abrirRegistroPago({ atletaId: a.id, onDone: onPago }), 120); return false; } }
      ]
    });
  }

  Object.assign(ACX.finanzas, { reciboHTML, textoRecibo, verRecibo, estadoCuentaHTML, estadoCuentaTexto, abrirEstadoCuenta });
})(window.ACX);
