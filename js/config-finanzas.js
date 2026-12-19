// AcademyX · Configuración (ampliación Etapa 2): numeración de recibos, plantilla del recibo y autorizadores de becas
(function (ACX) {
  'use strict';
  const U = ACX.ui;

  function inp(id, etiqueta, valor, tipo, ph) {
    return '<div class="campo-grupo"><label for="' + id + '">' + U.esc(etiqueta) + '</label><input class="campo" id="' + id + '" type="' + (tipo || 'text') + '" value="' + U.esc(valor === null || valor === undefined ? '' : valor) + '" placeholder="' + U.esc(ph || 'Por definir') + '"></div>';
  }

  async function guardar(claves, detalle) {
    Object.keys(claves).forEach((k) => ACX.store.setConfig(k, claves[k]));
    ACX.auditoria.registrar({ modulo: 'configuracion', accion: 'configurar', detalle });
  }

  function ampliarPagos(sec) {
    if (!sec || U.qs('#rn-guardar', sec)) return;
    const rc = Object.assign({ prefijo: 'REC-', prefijo_personalizado: 'RECP-', serie_aparte: false }, ACX.store.config('recibos', {}) || {});
    const pl = Object.assign({ titulo: 'RECIBO DE PAGO', nombre: 'Recibido de', descripcion: 'Concepto', monto: 'Monto', metodo: 'Método de pago', fecha: 'Fecha', notas: 'Notas', firma: 'Recibido por' }, ACX.store.config('recibo_personalizado', {}) || {});
    const campos = Object.assign({ nombre: true, concepto: true, monto: true, metodo: true, fecha: true, notas: true, firma: true }, rc.campos || {});
    const be = ACX.store.config('becas', {}) || {};
    const autores = Array.isArray(be.autorizadores) && be.autorizadores.length ? be.autorizadores : ['Karl Campos', 'Mia Escobar'];
    const div = document.createElement('div');
    div.id = 'cfg-finanzas-extra';
    div.innerHTML = '<div class="tarjeta mb-2"><h2>Recibos y numeración</h2><div class="rejilla-campos">' +
      inp('rn_prefijo', 'Prefijo de los recibos de pago', rc.prefijo || 'REC-', 'text', 'REC-') +
      inp('rn_prefijo_pers', 'Prefijo de recibos personalizados', rc.prefijo_personalizado || 'RECP-', 'text', 'RECP-') + '</div>' +
      '<label class="check mb-2"><input type="checkbox" id="rn_aparte"' + (rc.serie_aparte ? ' checked' : '') + '> Los recibos personalizados usan una serie aparte</label><br>' +
      '<button class="btn btn-primario" id="rn-guardar">Guardar numeración</button></div>' +
      '<div class="tarjeta mb-2"><h2>Plantilla del recibo personalizado</h2><p class="sec">Textos y campos del recibo libre; no cambia el recibo normal de pagos.</p><div class="rejilla-campos">' +
      inp('pl_titulo', 'Título', pl.titulo) + inp('pl_nombre', 'Etiqueta: quién paga', pl.nombre) + inp('pl_desc', 'Etiqueta: concepto', pl.descripcion) + inp('pl_monto', 'Etiqueta: monto', pl.monto) +
      inp('pl_metodo', 'Etiqueta: método', pl.metodo) + inp('pl_fecha', 'Etiqueta: fecha', pl.fecha) + inp('pl_notas', 'Etiqueta: notas', pl.notas) + inp('pl_firma', 'Etiqueta: firma', pl.firma) + '</div>' +
      '<div class="fila envuelve mb-2" style="gap:12px">' +
      '<label class="check"><input type="checkbox" id="pl_c_nombre"' + (campos.nombre !== false ? ' checked' : '') + '> Mostrar quién paga</label>' +
      '<label class="check"><input type="checkbox" id="pl_c_concepto"' + (campos.concepto !== false ? ' checked' : '') + '> Mostrar concepto</label>' +
      '<label class="check"><input type="checkbox" id="pl_c_monto"' + (campos.monto !== false ? ' checked' : '') + '> Mostrar monto</label>' +
      '<label class="check"><input type="checkbox" id="pl_c_metodo"' + (campos.metodo !== false ? ' checked' : '') + '> Mostrar método</label>' +
      '<label class="check"><input type="checkbox" id="pl_c_fecha"' + (campos.fecha !== false ? ' checked' : '') + '> Mostrar fecha</label>' +
      '<label class="check"><input type="checkbox" id="pl_c_notas"' + (campos.notas !== false ? ' checked' : '') + '> Mostrar notas</label>' +
      '<label class="check"><input type="checkbox" id="pl_c_firma"' + (campos.firma !== false ? ' checked' : '') + '> Mostrar firma</label></div>' +
      '<button class="btn btn-primario" id="pl-guardar">Guardar plantilla</button></div>' +
      '<div class="tarjeta"><h2>Autorizadores de becas</h2><p class="sec">Solo estas personas pueden autorizar una beca. Sepáralas con coma.</p>' +
      inp('be_autores', 'Autorizadores', autores.join(', ')) + '<button class="btn btn-primario" id="be-guardar">Guardar autorizadores</button></div>';
    sec.appendChild(div);
    const camposActuales = () => ({ nombre: U.qs('#pl_c_nombre', div).checked, concepto: U.qs('#pl_c_concepto', div).checked, monto: U.qs('#pl_c_monto', div).checked, metodo: U.qs('#pl_c_metodo', div).checked, fecha: U.qs('#pl_c_fecha', div).checked, notas: U.qs('#pl_c_notas', div).checked, firma: U.qs('#pl_c_firma', div).checked });
    U.qs('#rn-guardar', div).addEventListener('click', async () => {
      await guardar({ recibos: { prefijo: U.qs('#rn_prefijo', div).value.trim() || 'REC-', prefijo_personalizado: U.qs('#rn_prefijo_pers', div).value.trim() || 'RECP-', serie_aparte: U.qs('#rn_aparte', div).checked, campos: camposActuales() } }, 'Se actualizó la numeración de recibos');
      U.toast('Numeración guardada');
    });
    U.qs('#pl-guardar', div).addEventListener('click', async () => {
      await guardar({ recibo_personalizado: { titulo: U.qs('#pl_titulo', div).value.trim() || 'RECIBO DE PAGO', nombre: U.qs('#pl_nombre', div).value.trim() || 'Recibido de', descripcion: U.qs('#pl_desc', div).value.trim() || 'Concepto', monto: U.qs('#pl_monto', div).value.trim() || 'Monto', metodo: U.qs('#pl_metodo', div).value.trim() || 'Método de pago', fecha: U.qs('#pl_fecha', div).value.trim() || 'Fecha', notas: U.qs('#pl_notas', div).value.trim() || 'Notas', firma: U.qs('#pl_firma', div).value.trim() || 'Recibido por' } }, 'Se actualizó la plantilla del recibo personalizado');
      U.toast('Plantilla guardada');
    });
    U.qs('#be-guardar', div).addEventListener('click', async () => {
      const arr = U.qs('#be_autores', div).value.split(',').map((x) => x.trim()).filter(Boolean);
      if (!arr.length) { U.toast('Escribe al menos un autorizador', 'error'); return; }
      await guardar({ becas: { autorizadores: arr } }, 'Se actualizaron los autorizadores de becas');
      U.toast('Autorizadores guardados');
    });
  }

  function iniciar() {
    const cont = U.qs('#config-contenido');
    if (!cont || !ACX.permisos.esAdmin()) return;
    const revisar = () => {
      const activa = U.qs('[data-cfg].activa', cont);
      if (activa && activa.dataset.cfg === 'pagos') ampliarPagos(U.qs('#cfg-seccion', cont));
    };
    cont.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-cfg]'); if (b && b.dataset.cfg === 'pagos') setTimeout(revisar, 40); });
    new MutationObserver(U.debounce(revisar, 30)).observe(cont, { childList: true, subtree: true });
    const seccion = new URLSearchParams(location.search).get('seccion');
    if (seccion && seccion !== 'academia') {
      const b = U.qs('[data-cfg="' + seccion + '"]', cont);
      if (b) b.click();
    }
    revisar();
  }

  ACX.configFinanzas = { iniciar };
})(window.ACX);
