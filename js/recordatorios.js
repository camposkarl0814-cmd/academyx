// AcademyX · Recordatorios de pago (WhatsApp): antes, hoy y despues del vencimiento
(function (ACX) {
  'use strict';
  const U = ACX.ui, F = ACX.finanzas;
  const hoyISO = () => U.hoyISO();

  function cfgPlantillas() {
    const c = ACX.store.config('recordatorios', {}) || {};
    const d = {
      antes: 'Hola {tutor}. Le recordamos que la cuota de {atleta} ({concepto} \u00B7 {periodo}) por {monto} vence el {vence}. Gracias. {academia}',
      hoy: 'Hola {tutor}. Hoy vence la cuota de {atleta} ({concepto} \u00B7 {periodo}) por {monto}. Gracias. {academia}',
      despues: 'Hola {tutor}. La cuota de {atleta} ({concepto} \u00B7 {periodo}) por {monto} venci\u00F3 el {vence} y est\u00E1 pendiente. Le agradecemos ponerse al d\u00EDa. {academia}'
    };
    return { antes: c.antes || d.antes, hoy: c.hoy || d.hoy, despues: c.despues || d.despues };
  }

  function plantillaPorTipo(b, tipo) {
    const p = cfgPlantillas();
    const c = ACX.store.config('recordatorios', {}) || {};
    if (b && b.plantilla) return b.plantilla;
    if (b && b.tipo_texto && c[b.tipo_texto]) return c[b.tipo_texto];
    return p[tipo] || p.despues;
  }

  function telefonosDe(a) {
    const tel = [a.contacto_cobro_telefono, a.telefono, a.telefono_padre, a.telefono_madre].filter((t) => t && String(t).replace(/[^0-9]/g, '').length >= 7);
    return Array.from(new Set(tel));
  }

  function mensajePara(item, plantilla) {
    const ac = ACX.store.academia() || {};
    const a = item.atleta;
    const tutor = a.contacto_cobro_nombre || a.padre_nombre || a.madre_nombre || 'familia';
    const tpl = plantilla || plantillaPorTipo(null, item.tipo);
    const monto = item.saldo !== undefined ? item.saldo : item.monto;
    const base = tpl.replace(/\{tutor\}/g, tutor).replace(/\{atleta\}/g, F.nombreAtleta(a)).replace(/\{concepto\}/g, item.concepto || '').replace(/\{periodo\}/g, F.periodoLabel(item.periodo)).replace(/\{monto\}/g, U.dinero(monto)).replace(/\{vence\}/g, U.fecha(item.vence)).replace(/\{academia\}/g, ac.nombre || 'AcademyX');
    if (item.tipo === 'antes') return base;
    if (item.tipo === 'hoy') return base;
    return base;
  }

  function pendientes() {
    const anio = F.anioActual();
    const res = F.resumenGeneral(anio);
    const hist = ACX.store.tabla('recordatorios');
    const dias = F.diasAntesRecordar();
    const hoy = hoyISO();
    const out = [];
    res.detalle.forEach((d) => {
      if (d.sinTipo) return;
      d.periodos.forEach((p) => {
        if (p.estado === 'pagada' || p.estado === 'beca' || p.estado === 'pausa' || p.estado === 'antes') return;
        if (p.tipo === 'anualidad' && p.estado !== 'atrasada' && p.estado !== 'pendiente') return;
        let tipo = null;
        if (hoy > p.vence) tipo = 'despues';
        else if (hoy === p.vence) tipo = 'hoy';
        else if (p.vence <= F.sumarDias(hoy, dias)) tipo = 'antes';
        if (!tipo) return;
        const reciente = hist.some((h) => String(h.atleta_id) === String(d.atleta.id) && String(h.periodo || '') === String(p.periodo) && String(h.concepto || '') === String(p.concepto) && (tipo === 'despues' ? (h.tipo === 'despues' && String(h.enviado_el || '').slice(0, 10) >= F.sumarDias(hoy, -7)) : (h.tipo === tipo && String(h.enviado_el || '').slice(0, 10) === hoy)));
        if (reciente) return;
        const saldo = p.estado === 'parcial' ? Math.max(0, p.monto - p.pagado) : p.monto;
        out.push({ atleta: d.atleta, concepto: p.concepto, periodo: p.periodo, vence: p.vence, monto: p.monto, saldo, estado: p.estado, tipo, etiqueta: F.periodoLabel(p.periodo), telefono: telefonosDe(d.atleta)[0] || '' });
      });
    });
    const orden = { despues: 0, hoy: 1, antes: 2 };
    out.sort((x, y) => orden[x.tipo] - orden[y.tipo] || String(x.vence).localeCompare(String(y.vence)) || F.byName(x.atleta, y.atleta));
    return out;
  }

  function marcarAvisado(item, plantilla) {
    const perfil = ACX.auth.perfil() || {};
    const fila = {
      id: U.uuid(), atleta_id: item.atleta.id, atleta_codigo: item.atleta.codigo || null, atleta_nombre: F.nombreAtleta(item.atleta),
      tipo: item.tipo, periodo: item.periodo || null, concepto: item.concepto || null, monto: item.saldo !== undefined ? item.saldo : item.monto,
      telefono: item.telefono || null, mensaje: plantilla || mensajePara(item), enviado_el: new Date().toISOString(), usuario_nombre: perfil.nombre || null
    };
    ACX.store.put('recordatorios', fila);
    ACX.auditoria.registrar({ modulo: 'recordatorios', registro_id: fila.id, accion: 'crear', detalle: 'Recordatorio marcado como avisado: ' + fila.atleta_nombre + ' \u00B7 ' + F.periodoLabel(fila.periodo) + ' \u00B7 ' + fila.concepto + ' (' + fila.tipo + ')' });
    return fila;
  }

  const TIPO = {
    antes: { label: 'Antes de vencer', badge: 'aviso' },
    hoy: { label: 'Vence hoy', badge: 'principal' },
    despues: { label: 'Vencida', badge: 'peligro' }
  };

  function iniciar() {
    const raiz = U.qs('#recordatorios-contenido');
    if (!ACX.permisos.esAdmin()) { raiz.innerHTML = '<div class="vacio"><h3>Solo administradores</h3></div>'; return; }
    let tab = 'pendientes';

    function avisar(item, btn) {
      const panel = U.qs('#rm-mensaje');
      const plantilla = plantillaPorTipo(null, item.tipo);
      const texto = mensajePara(item, plantilla);
      U.modal({
        titulo: 'Recordatorio \u00B7 ' + F.nombreAtleta(item.atleta), ancha: true,
        html: '<p class="sec">' + U.badge(TIPO[item.tipo].label, TIPO[item.tipo].badge) + ' \u00B7 <strong>' + U.esc(item.etiqueta) + '</strong> \u00B7 Vence ' + U.esc(U.fecha(item.vence)) + ' \u00B7 Saldo ' + U.esc(U.dinero(item.saldo)) + '</p>' +
          '<div class="campo-grupo"><label for="rm_tel">Tel\u00E9fono (WhatsApp)</label><input class="campo" id="rm_tel" value="' + U.esc(item.telefono || '') + '" placeholder="Ej.: 6000-0000"></div>' +
          '<div class="campo-grupo"><label for="rm_msg">Mensaje (editable)</label><textarea class="campo" id="rm_msg" rows="5">' + U.esc(texto) + '</textarea></div>' +
          '<p class="ayuda">AcademyX no env\u00EDa mensajes autom\u00E1ticos: se abre WhatsApp con el texto listo. La plantilla se edita en Configuraci\u00F3n \u2192 Cobros.</p>',
        pie: [{ texto: 'Cancelar', clase: 'btn-secundario' }, { texto: 'Copiar texto', clase: 'btn-secundario', onClick: (fondo) => { const ta = U.qs('#rm_msg', fondo); const t = ta.value; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => U.toast('Texto copiado')).catch(() => { ta.select(); document.execCommand('copy'); U.toast('Texto copiado'); }); return false; } },
          { texto: 'Abrir WhatsApp', clase: 'btn-secundario', onClick: (fondo) => {
            const tel = U.qs('#rm_tel', fondo).value.trim(); if (!tel) { U.toast('Escribe el tel\u00E9fono', 'error'); return false; }
            const msg = U.qs('#rm_msg', fondo).value.trim();
            F.abrirWhatsApp(tel, msg);
            marcarAvisado(Object.assign({}, item, { telefono: tel }), msg);
            U.toast('Recordatorio marcado como avisado');
            setTimeout(() => pintar(), 150);
            return true;
          } },
          { texto: 'Solo marcar avisado', clase: 'btn-primario', onClick: (fondo) => {
            const tel = U.qs('#rm_tel', fondo).value.trim(); const msg = U.qs('#rm_msg', fondo).value.trim();
            marcarAvisado(Object.assign({}, item, { telefono: tel || item.telefono || null }), msg);
            U.toast('Marcado como avisado');
            setTimeout(() => pintar(), 150);
            return true;
          } }]
      });
    }

    function pintar() {
      const cont = U.qs('#rm-cont') || raiz;
      const pend = pendientes();
      const hist = ACX.store.tabla('recordatorios').slice().sort((x, y) => String(y.enviado_el || '').localeCompare(String(x.enviado_el || '')));
      const nDespues = pend.filter((p) => p.tipo === 'despues').length, nHoy = pend.filter((p) => p.tipo === 'hoy').length, nAntes = pend.filter((p) => p.tipo === 'antes').length;
      let html = '<div class="rejilla rejilla-4 mb-2">' +
        '<div class="tarjeta"><div class="etiqueta">Vencidas por avisar</div><div class="valor">' + nDespues + '</div></div>' +
        '<div class="tarjeta"><div class="etiqueta">Vencen hoy</div><div class="valor">' + nHoy + '</div></div>' +
        '<div class="tarjeta"><div class="etiqueta">Pr\u00F3ximas (' + F.diasAntesRecordar() + ' d\u00EDas)</div><div class="valor">' + nAntes + '</div></div>' +
        '<div class="tarjeta"><div class="etiqueta">Avisados (historial)</div><div class="valor">' + hist.length + '</div></div></div>' +
        '<div class="fila mb-2" style="gap:8px"><button class="btn ' + (tab === 'pendientes' ? 'btn-primario' : 'btn-secundario') + '" id="rm-tab-pend">Pendientes (' + pend.length + ')</button><button class="btn ' + (tab === 'historial' ? 'btn-primario' : 'btn-secundario') + '" id="rm-tab-hist">Historial (' + hist.length + ')</button></div>';
      if (tab === 'pendientes') {
        if (!pend.length) html += '<div class="vacio"><div class="icono">\u2709</div><h3>Sin recordatorios pendientes</h3><p>No hay cuotas vencidas ni por vencer en los pr\u00F3ximos ' + F.diasAntesRecordar() + ' d\u00EDas. Los que avises aparecer\u00E1n en el historial.</p></div>';
        else html += '<div class="rejilla rejilla-2">' + pend.map((p, i) => {
          const t = TIPO[p.tipo];
          return '<div class="tarjeta tarjeta-mini"><div class="fila" style="justify-content:space-between;gap:8px"><strong>' + U.esc(F.nombreAtleta(p.atleta)) + '</strong>' + U.badge(t.label, t.badge) + '</div>' +
            '<small class="sec">' + U.esc(p.atleta.codigo + ' \u00B7 ' + (p.atleta.tipo_cuota || '')) + '</small><br>' +
            '<div class="mt-1"><strong>' + U.esc(p.etiqueta) + '</strong> \u00B7 ' + U.esc(p.concepto) + ' \u00B7 Vence ' + U.esc(U.fecha(p.vence)) + '</div>' +
            '<div>' + U.esc(U.dinero(p.monto)) + (p.estado === 'parcial' ? ' \u00B7 Pagado ' + U.esc(U.dinero(p.monto - p.saldo)) : '') + (p.estado === 'atrasada' ? ' ' + U.badge('Atrasada', 'peligro') : '') + '</div>' +
            '<div class="fila envuelte mt-1" style="gap:6px"><button class="btn btn-primario btn-pequeno" data-avisar="' + i + '">Avisar por WhatsApp</button>' + (p.atleta.contacto_cobro_nombre || p.atleta.telefono || p.atleta.telefono_padre || p.atleta.telefono_madre ? '<small class="sec">' + U.esc(p.atleta.contacto_cobro_nombre || '') + ' ' + U.esc(p.telefono || '') + '</small>' : '<small class="sec">Sin tel\u00E9fono registrado</small>') + '</div></div>';
        }).join('') + '</div>';
      } else {
        if (!hist.length) html += '<div class="vacio"><div class="icono">\u25A4</div><h3>A\u00FAn no hay recordatorios avisados</h3><p>Cuando marques un recordatorio como avisado, quedar\u00E1 registrado aqu\u00ED con fecha y usuario.</p></div>';
        else html += '<div class="tarjeta"><div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Fecha</th><th>Atleta</th><th>Per\u00EDodo</th><th>Concepto</th><th class="texto-derecha">Monto</th><th>Tipo</th><th>Tel\u00E9fono</th><th>Usuario</th></tr></thead><tbody>' +
          hist.slice(0, 200).map((h) => { const t = TIPO[h.tipo] || { label: h.tipo, badge: 'neutro' }; return '<tr><td>' + U.esc(U.fechaHora ? U.fechaHora(h.enviado_el) : U.fecha(String(h.enviado_el || '').slice(0, 10))) + '</td><td>' + U.esc(h.atleta_nombre || '\u2014') + '</td><td>' + U.esc(F.periodoLabel(h.periodo)) + '</td><td>' + U.esc(h.concepto || '\u2014') + '</td><td class="texto-derecha">' + U.esc(U.dinero(h.monto)) + '</td><td>' + U.badge(t.label, t.badge) + '</td><td>' + U.esc(h.telefono || '\u2014') + '</td><td>' + U.esc(h.usuario_nombre || '\u2014') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
      }
      cont.innerHTML = html;
      U.qs('#rm-tab-pend', cont).addEventListener('click', () => { tab = 'pendientes'; pintar(); });
      U.qs('#rm-tab-hist', cont).addEventListener('click', () => { tab = 'historial'; pintar(); });
      U.qsa('[data-avisar]', cont).forEach((b) => b.addEventListener('click', () => avisar(pend[Number(b.dataset.avisar)], b)));
    }

    raiz.innerHTML = '<div class="pagina-cabecera"><div><h1>Recordatorios</h1><p>Avisa por WhatsApp las cuotas vencidas, que vencen hoy o est\u00E1n por vencer. Queda historial de cada aviso.</p></div>' +
      '<div class="barra-acciones"><a class="btn btn-secundario" href="configuracion.html?seccion=pagos">Plantillas / Configurar</a></div></div><div id="rm-cont"></div>';
    const params = new URLSearchParams(location.search);
    if (params.get('tab') === 'historial') tab = 'historial';
    window.addEventListener('acx:sync', U.debounce(pintar, 500));
    pintar();
  }

  ACX.recordatorios = { iniciar, pendientes, mensajePara, marcarAvisado, cfgPlantillas };
})(window.ACX);
