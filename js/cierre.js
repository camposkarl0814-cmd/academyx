// AcademyX · Cierre mensual: resumen del mes, cierre con bloqueo y reapertura con motivo
(function (ACX) {
  'use strict';
  const U = ACX.ui, F3 = ACX.finanzas3;

  function iniciar() {
    const cont = U.qs('#cierre-contenido');
    if (!ACX.permisos.esAdmin()) { cont.innerHTML = '<div class="vacio"><h3>Solo administradores</h3><p>El cierre mensual es información de dinero.</p></div>'; return; }
    let periodo = U.hoyISO().slice(0, 7);

    cont.innerHTML =
      '<div class="pagina-cabecera"><div><h1>Cierre mensual</h1><p>Revisa los totales del mes, ciérralo para protegerlo y compáralo con el presupuesto.</p></div></div>' +
      '<div class="tarjeta mb-2"><div class="fila entre envuelve" style="gap:12px;align-items:center">' +
      '<div class="campo-grupo" style="margin:0;min-width:200px"><label for="ci-mes">Mes</label><input class="campo" id="ci-mes" type="month" value="' + periodo + '"></div>' +
      '<div class="fila" style="gap:10px;align-items:center"><span id="ci-estado"></span><span id="ci-accion"></span></div></div></div>' +
      '<div id="ci-cont"></div>';

    function pintar() {
      const anio = Number(periodo.slice(0, 4)), mes = Number(periodo.slice(5, 7));
      if (!anio || !mes) { U.qs('#ci-cont').innerHTML = '<p class="sec">Elige un mes.</p>'; return; }
      const r = F3.resumenMes(anio, mes);
      U.qs('#ci-estado').innerHTML = r.cerrado ? U.badge('Cerrado', 'exito') : U.badge('Abierto', 'neutro');
      U.qs('#ci-accion').innerHTML = r.cerrado
        ? '<button class="btn btn-secundario" id="ci-reabrir">Reabrir mes</button>'
        : '<button class="btn btn-primario" id="ci-cerrar">Cerrar mes</button>';

      const tarjeta = (et, val, nota, color) => '<div class="tarjeta"><div class="etiqueta">' + U.esc(et) + '</div><div class="valor" style="font-size:1.45rem' + (color ? ';color:' + color : '') + '">' + U.esc(U.dinero(val)) + '</div><small>' + U.esc(nota || '') + '</small></div>';
      let html = '';
      if (r.cerrado && r.cierre) {
        html += '<div class="alerta alerta-exito mb-2">✓ Mes cerrado el ' + U.esc(U.fechaHora(r.cierre.cerrado_el)) + ' por ' + U.esc(r.cierre.cerrado_por_nombre || '—') + '. Los totales son la foto guardada al cerrar. No se pueden crear, editar ni anular gastos ni otros ingresos de este mes.</div>';
      } else {
        if (r.cierre && r.cierre.estado === 'abierto' && r.cierre.reabierto_el) {
          html += '<div class="alerta alerta-aviso mb-2">↺ Este mes se reabrió el ' + U.esc(U.fechaHora(r.cierre.reabierto_el)) + ' por ' + U.esc(r.cierre.reabierto_por || '—') + '. Motivo: ' + U.esc(r.cierre.reabierto_motivo || '—') + '.</div>';
        }
        html += '<div class="alerta alerta-info mb-2">El mes está abierto. Al cerrarlo se guarda una foto de los totales y se bloquean los gastos y otros ingresos con fecha de este mes.</div>';
      }
      const difPresu = r.presupuestoGastos - r.totalGastos;
      html += '<div class="rejilla rejilla-3 mb-2">' +
        tarjeta('Cuotas cobradas', r.cuotas, 'Pagos de atletas con fecha del mes') +
        tarjeta('Otros ingresos', r.otrosIngresos, 'Eventos, inscripciones, aportes') +
        tarjeta('Total ingresos', r.totalIngresos, 'Cuotas + otros ingresos') +
        tarjeta('Total gastos', r.totalGastos, 'Gastos válidos del mes') +
        tarjeta('Resultado', r.resultado, 'Ingresos menos gastos', r.resultado < 0 ? 'var(--peligro)' : 'var(--exito)') +
        tarjeta('Presupuesto de gastos', r.presupuestoGastos, 'Real: ' + U.dinero(r.totalGastos) + ' · ' + (difPresu >= 0 ? 'A favor: ' : 'Excedido: ') + U.dinero(Math.abs(difPresu))) +
        '</div>';

      const tablaDet = (titulo, filas, total, vacio) => '<div class="tarjeta mb-2"><h2>' + U.esc(titulo) + '</h2>' +
        (filas.length
          ? '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Concepto</th><th class="texto-derecha">Monto</th></tr></thead><tbody>' +
            filas.map((f) => '<tr><td>' + U.esc(f.categoria) + '</td><td class="texto-derecha">' + U.esc(U.dinero(f.monto)) + '</td></tr>').join('') +
            '<tr><td><strong>Total</strong></td><td class="texto-derecha"><strong>' + U.esc(U.dinero(total)) + '</strong></td></tr></tbody></table></div>'
          : '<p class="sec">' + U.esc(vacio) + '</p>') + '</div>';
      html += '<div class="rejilla rejilla-2">' +
        tablaDet('Gastos del mes por categoría', r.gastosPorCategoria, r.totalGastos, 'No hay gastos registrados en este mes.') +
        tablaDet('Ingresos del mes', r.ingresosPorTipo, r.totalIngresos, 'No hay ingresos registrados en este mes.') +
        '</div>';
      html += '<div class="barra-acciones mt-2"><a class="btn btn-secundario" href="gastos.html">Ver gastos</a><a class="btn btn-secundario" href="otros-ingresos.html">Ver otros ingresos</a><a class="btn btn-secundario" href="presupuesto.html">Ver presupuesto</a></div>';

      U.qs('#ci-cont').innerHTML = html;
      const bC = U.qs('#ci-cerrar', cont); if (bC) bC.addEventListener('click', confirmarCierre);
      const bR = U.qs('#ci-reabrir', cont); if (bR) bR.addEventListener('click', abrirReabrir);
    }

    function confirmarCierre() {
      const anio = Number(periodo.slice(0, 4)), mes = Number(periodo.slice(5, 7));
      const r = F3.resumenMes(anio, mes);
      U.modal({
        titulo: 'Cerrar ' + F3.periodoLabel(periodo),
        html: '<p>Se guardará una foto de los totales del mes:</p>' +
          '<div class="dato"><span class="k">Total ingresos</span><strong>' + U.esc(U.dinero(r.totalIngresos)) + '</strong></div>' +
          '<div class="dato"><span class="k">Total gastos</span><strong>' + U.esc(U.dinero(r.totalGastos)) + '</strong></div>' +
          '<div class="dato"><span class="k">Resultado</span><strong>' + U.esc(U.dinero(r.resultado)) + '</strong></div>' +
          '<div class="alerta alerta-aviso mt-2">Después de cerrar, no podrás crear, editar ni anular gastos ni otros ingresos con fecha de este mes hasta que lo reabras.</div>',
        pie: [{ texto: 'Cancelar', clase: 'btn-secundario' }, { texto: 'Cerrar mes', clase: 'btn-primario', onClick: () => {
          const c = F3.cerrarMes(anio, mes);
          if (c) { U.toast('Mes de ' + F3.periodoLabel(periodo) + ' cerrado'); pintar(); }
          return true;
        } }]
      });
    }

    function abrirReabrir() {
      const c = F3.cierreDe(periodo);
      if (!c) return;
      U.modal({
        titulo: 'Reabrir ' + F3.periodoLabel(periodo),
        html: '<p class="sec">Al reabrir el mes se podrán crear, editar y anular gastos y otros ingresos con fecha de ese mes. La reapertura queda en auditoría.</p>' +
          '<div class="campo-grupo"><label for="cr_motivo">Motivo de la reapertura *</label><input class="campo" id="cr_motivo"></div>',
        pie: [{ texto: 'Cancelar', clase: 'btn-secundario' }, { texto: 'Reabrir mes', clase: 'btn-peligro', onClick: (fondo) => {
          const motivo = U.qs('#cr_motivo', fondo).value.trim();
          if (!motivo) { U.toast('Escribe el motivo de la reapertura', 'error'); return false; }
          F3.reabrirMes(c, motivo);
          U.toast('Mes reabierto');
          pintar();
          return true;
        } }]
      });
    }

    U.qs('#ci-mes').addEventListener('change', (e) => { if (/^\d{4}-\d{2}$/.test(e.target.value)) { periodo = e.target.value; pintar(); } });
    pintar();
    window.addEventListener('acx:sync', U.debounce(pintar, 500));
  }

  ACX.cierre = { iniciar };
})(window.ACX);
