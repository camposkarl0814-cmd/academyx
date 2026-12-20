// AcademyX · Otros ingresos: registro, edición y anulación de ingresos que no son cuotas
(function (ACX) {
  'use strict';
  const U = ACX.ui, F3 = ACX.finanzas3;

  function iniciar() {
    const cont = U.qs('#otros-ingresos-contenido');
    if (!ACX.permisos.esAdmin()) { cont.innerHTML = '<div class="vacio"><h3>Solo administradores</h3><p>Los ingresos son información de dinero.</p></div>'; return; }
    const hoy = U.hoyISO();
    const filtro = { mes: hoy.slice(0, 7), tipo: '', estado: '', q: '' };

    cont.innerHTML =
      '<div class="pagina-cabecera"><div><h1>Otros ingresos</h1><p>Registra el dinero que entra y no es cuota: eventos, inscripciones y aportes.</p></div>' +
      '<div class="barra-acciones"><button class="btn btn-primario" id="oi-nuevo">+ Nuevo ingreso</button></div></div>' +
      '<div class="rejilla rejilla-3 mb-2">' +
      '<div class="tarjeta"><div class="etiqueta">Otros ingresos del mes</div><div class="valor" id="oi-total-mes" style="font-size:1.6rem"></div><small id="oi-mes-lbl"></small></div>' +
      '<div class="tarjeta"><div class="etiqueta">Otros ingresos del año</div><div class="valor" id="oi-total-anio" style="font-size:1.6rem"></div><small id="oi-anio-lbl"></small></div>' +
      '<div class="tarjeta"><div class="etiqueta">Movimientos</div><div class="valor" id="oi-count" style="font-size:1.6rem"></div><small>Con los filtros aplicados</small></div>' +
      '</div>' +
      '<div class="tarjeta"><div class="fila entre envuelve mb-2"><h2 style="margin:0">Listado de otros ingresos</h2><span class="pequeno sec" id="oi-totales"></span></div>' +
      '<div class="rejilla-campos mb-2">' +
      '<div class="campo-grupo"><label for="oi-fmes">Mes</label><input class="campo" id="oi-fmes" type="month" value="' + filtro.mes + '"></div>' +
      '<div class="campo-grupo"><label for="oi-ftipo">Tipo</label><select class="campo" id="oi-ftipo"></select></div>' +
      '<div class="campo-grupo"><label for="oi-fest">Estado</label><select class="campo" id="oi-fest"><option value="">Todos</option><option value="valido">Válidos</option><option value="anulado">Anulados</option></select></div>' +
      '<div class="campo-grupo"><label for="oi-fq">Buscar</label><input class="campo" id="oi-fq" placeholder="Descripción, tipo, método…"></div>' +
      '</div><div id="oi-lista"></div></div>';

    const lista = U.qs('#oi-lista');

    function pintar() {
      const tipos = Array.from(new Set(F3.tiposIngreso().concat(ACX.store.tabla('otros_ingresos').map((g) => g.tipo).filter(Boolean)))).sort((a, b) => U.normalizar(a).localeCompare(U.normalizar(b)));
      U.qs('#oi-ftipo').innerHTML = '<option value="">Todos</option>' + tipos.map((t) => '<option' + (filtro.tipo === t ? ' selected' : '') + '>' + U.esc(t) + '</option>').join('');
      U.qs('#oi-fest').value = filtro.estado;

      const q = U.normalizar(filtro.q);
      const filas = ACX.store.tabla('otros_ingresos').slice()
        .sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')) || String(b.creado_el || '').localeCompare(String(a.creado_el || '')))
        .filter((g) => {
          if (filtro.mes && !String(g.fecha || '').startsWith(filtro.mes)) return false;
          if (filtro.tipo && g.tipo !== filtro.tipo) return false;
          if (filtro.estado && g.estado !== filtro.estado) return false;
          if (q && !U.normalizar([g.tipo, g.descripcion, g.metodo, g.recibido_por, g.nota, g.monto, g.fecha].join(' ')).includes(q)) return false;
          return true;
        });
      const total = filas.filter((g) => g.estado !== 'anulado').reduce((s, g) => s + Number(g.monto || 0), 0);
      U.qs('#oi-totales').textContent = filas.length + ' ingreso' + (filas.length === 1 ? '' : 's') + ' · Total válido: ' + U.dinero(total);

      const perMes = filtro.mes || hoy.slice(0, 7);
      const anio = Number(perMes.slice(0, 4)), mes = Number(perMes.slice(5, 7));
      U.qs('#oi-total-mes').textContent = U.dinero(F3.totalOtrosIngresos(anio, mes));
      U.qs('#oi-mes-lbl').textContent = F3.periodoLabel(perMes) + (F3.estaCerrado(perMes) ? ' · Mes cerrado' : '');
      let anioTotal = 0, anioCount = 0;
      ACX.store.tabla('otros_ingresos').forEach((g) => {
        if (String(g.fecha || '').startsWith(anio + '-') && g.estado !== 'anulado') { anioTotal += Number(g.monto || 0); anioCount++; }
      });
      U.qs('#oi-total-anio').textContent = U.dinero(anioTotal);
      U.qs('#oi-anio-lbl').textContent = anio + ' · ' + anioCount + ' ingreso' + (anioCount === 1 ? '' : 's') + ' válido' + (anioCount === 1 ? '' : 's');
      U.qs('#oi-count').textContent = String(filas.length);

      if (!filas.length) {
        lista.innerHTML = '<div class="vacio"><div class="icono">△</div><h3>Sin otros ingresos</h3><p>' + (ACX.store.tabla('otros_ingresos').length ? 'Prueba con otro filtro.' : 'Cuando registres el primer ingreso aparecerá aquí.') + '</p></div>';
        return;
      }
      lista.innerHTML = '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Fecha</th><th>Tipo</th><th>Descripción</th><th>Método</th><th>Recibido por</th><th class="texto-derecha">Monto</th><th>Estado</th><th></th></tr></thead><tbody>' +
        filas.slice(0, 300).map((g) => '<tr><td style="white-space:nowrap">' + U.esc(U.fecha(g.fecha)) + '</td><td>' + U.esc(g.tipo || '—') + '</td><td>' + U.esc(g.descripcion || '—') + (g.nota ? '<br><small class="sec">' + U.esc(g.nota) + '</small>' : '') + '</td><td>' + U.esc(g.metodo || '—') + '</td><td>' + U.esc(g.recibido_por || '—') + '</td>' +
          '<td class="texto-derecha">' + U.esc(U.dinero(g.monto)) + '</td><td>' + (g.estado === 'anulado' ? U.badge('Anulado', 'peligro') + (g.anulado_motivo ? '<br><small>' + U.esc(g.anulado_motivo) + '</small>' : '') : U.badge('Válido', 'exito')) + '</td>' +
          '<td><div class="fila" style="gap:6px"><button class="btn btn-secundario btn-pequeno" data-editar="' + g.id + '">Editar</button>' + (g.estado !== 'anulado' ? '<button class="btn btn-peligro btn-pequeno" data-anular="' + g.id + '">Anular</button>' : '') + '</div></td></tr>').join('') +
        '</tbody></table></div>' + (filas.length > 300 ? '<p class="pequeno mt-1">Se muestran los 300 ingresos más recientes de ' + filas.length + '.</p>' : '');
      U.qsa('[data-editar]', lista).forEach((b) => b.addEventListener('click', () => { const g = ACX.store.get('otros_ingresos', b.dataset.editar); if (g) abrirFormulario(g); }));
      U.qsa('[data-anular]', lista).forEach((b) => b.addEventListener('click', () => { const g = ACX.store.get('otros_ingresos', b.dataset.anular); if (g) anular(g); }));
    }

    function abrirFormulario(g) {
      const edit = !!g;
      const p = ACX.auth.perfil() || {};
      const tipos = Array.from(new Set(F3.tiposIngreso().concat(g && g.tipo ? [g.tipo] : [])));
      const mets = Array.from(new Set(F3.metodos().concat(g && g.metodo ? [g.metodo] : [])));
      const html =
        '<div class="rejilla-campos">' +
        '<div class="campo-grupo"><label for="of_fecha">Fecha *</label><input class="campo" id="of_fecha" type="date" value="' + U.esc(g ? g.fecha : hoy) + '"></div>' +
        '<div class="campo-grupo"><label for="of_tipo">Tipo *</label><select class="campo" id="of_tipo">' + tipos.map((t) => '<option' + (g && g.tipo === t ? ' selected' : '') + '>' + U.esc(t) + '</option>').join('') + '</select></div>' +
        '<div class="campo-grupo"><label for="of_monto">Monto (USD) *</label><input class="campo" id="of_monto" type="number" step="0.01" min="0" value="' + U.esc(g ? g.monto : '') + '"></div>' +
        '<div class="campo-grupo"><label for="of_metodo">Método de pago</label><select class="campo" id="of_metodo">' + mets.map((m) => '<option' + (g && g.metodo === m ? ' selected' : '') + '>' + U.esc(m) + '</option>').join('') + '</select></div>' +
        '</div>' +
        '<div class="campo-grupo"><label for="of_desc">Descripción *</label><input class="campo" id="of_desc" value="' + U.esc(g ? g.descripcion || '' : '') + '" placeholder="Ej.: Inscripción torneo de verano"></div>' +
        '<div class="campo-grupo"><label for="of_recibido">Quién lo recibió</label><input class="campo" id="of_recibido" value="' + U.esc(g ? g.recibido_por || '' : p.nombre || '') + '"></div>' +
        '<div class="campo-grupo"><label for="of_nota">Nota</label><input class="campo" id="of_nota" value="' + U.esc(g ? g.nota || '' : '') + '" placeholder="Opcional"></div>' +
        '<p class="ayuda mt-1">Los tipos se editan en Configuración → Listas editables. Las cuotas de atletas se registran en Cobrar.</p>';
      U.modal({
        titulo: edit ? 'Editar otro ingreso' : 'Nuevo otro ingreso', ancha: true, html,
        pie: [{ texto: 'Cancelar', clase: 'btn-secundario' }, { texto: edit ? 'Guardar cambios' : 'Guardar ingreso', clase: 'btn-primario', onClick: (fondo) => {
          const gv = (id) => { const el = U.qs('#' + id, fondo); return el ? el.value.trim() : ''; };
          const fecha = gv('of_fecha'), tipo = gv('of_tipo'), descripcion = gv('of_desc');
          const monto = F3.num(gv('of_monto'));
          if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) { U.toast('Elige la fecha del ingreso', 'error'); return false; }
          if (!tipo) { U.toast('Elige el tipo de ingreso', 'error'); return false; }
          if (!descripcion) { U.toast('Escribe la descripción del ingreso', 'error'); return false; }
          if (monto === null || monto <= 0) { U.toast('Escribe un monto válido', 'error'); return false; }
          if (edit) { const b = F3.motivoBloqueo(g.fecha); if (b) { U.toast(b, 'error'); return false; } }
          const b2 = F3.motivoBloqueo(fecha); if (b2) { U.toast(b2, 'error'); return false; }
          const fila = edit
            ? Object.assign({}, g, { fecha, tipo, descripcion, monto, metodo: gv('of_metodo') || null, recibido_por: gv('of_recibido') || null, nota: gv('of_nota') || null })
            : { id: U.uuid(), fecha, tipo, descripcion, monto, metodo: gv('of_metodo') || null, recibido_por: gv('of_recibido') || null, nota: gv('of_nota') || null, estado: 'valido', creado_por: p.id || null, creado_por_nombre: p.nombre || null };
          ACX.store.put('otros_ingresos', fila);
          ACX.auditoria.registrar({ modulo: 'otros_ingresos', registro_id: fila.id, accion: edit ? 'modificar' : 'crear', detalle: (edit ? 'Se editó otro ingreso: ' : 'Se registró otro ingreso: ') + tipo + ' · ' + descripcion + ' · ' + U.dinero(monto) + (fila.metodo ? ' · ' + fila.metodo : ''), anterior: edit ? { monto: g.monto, tipo: g.tipo, descripcion: g.descripcion, fecha: g.fecha } : null, nuevo: { monto: fila.monto, tipo: fila.tipo, descripcion: fila.descripcion, fecha: fila.fecha } });
          U.toast(edit ? 'Ingreso actualizado' : 'Ingreso registrado');
          pintar();
          return true;
        } }]
      });
    }

    function anular(g) {
      U.modal({
        titulo: 'Anular otro ingreso',
        html: '<p class="sec">El ingreso no se borra: queda marcado como <strong>Anulado</strong> con su motivo y no cuenta en los totales.</p>' +
          '<div class="dato"><span class="k">' + U.esc(g.tipo) + ' · ' + U.esc(U.fecha(g.fecha)) + ' · ' + U.esc(g.descripcion || '') + '</span><strong>' + U.esc(U.dinero(g.monto)) + '</strong></div>' +
          '<div class="campo-grupo mt-2"><label for="oa_motivo">Motivo de anulación *</label><input class="campo" id="oa_motivo"></div>',
        pie: [{ texto: 'Cancelar', clase: 'btn-secundario' }, { texto: 'Anular ingreso', clase: 'btn-peligro', onClick: (fondo) => {
          const motivo = U.qs('#oa_motivo', fondo).value.trim();
          if (!motivo) { U.toast('Escribe el motivo de la anulación', 'error'); return false; }
          const b = F3.motivoBloqueo(g.fecha); if (b) { U.toast(b, 'error'); return false; }
          const p = ACX.auth.perfil() || {};
          ACX.store.put('otros_ingresos', Object.assign({}, g, { estado: 'anulado', anulado_motivo: motivo, anulado_por: p.nombre || null, anulado_el: new Date().toISOString() }));
          ACX.auditoria.registrar({ modulo: 'otros_ingresos', registro_id: g.id, accion: 'anular', detalle: 'Se anuló otro ingreso: ' + g.tipo + ' · ' + (g.descripcion || '') + ' · ' + U.dinero(g.monto), motivo, anterior: { estado: 'valido' }, nuevo: { estado: 'anulado' } });
          U.toast('Ingreso anulado');
          pintar();
          return true;
        } }]
      });
    }

    U.qs('#oi-nuevo').addEventListener('click', () => abrirFormulario(null));
    U.qs('#oi-fmes').addEventListener('change', (e) => { filtro.mes = e.target.value; pintar(); });
    U.qs('#oi-ftipo').addEventListener('change', (e) => { filtro.tipo = e.target.value; pintar(); });
    U.qs('#oi-fest').addEventListener('change', (e) => { filtro.estado = e.target.value; pintar(); });
    U.qs('#oi-fq').addEventListener('input', U.debounce((e) => { filtro.q = e.target.value; pintar(); }, 180));
    pintar();
    window.addEventListener('acx:sync', U.debounce(pintar, 500));
  }

  ACX.otrosIngresos = { iniciar };
})(window.ACX);
