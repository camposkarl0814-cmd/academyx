// AcademyX · Gastos: registro, edición y anulación de gastos
(function (ACX) {
  'use strict';
  const U = ACX.ui, F3 = ACX.finanzas3;

  function iniciar() {
    const cont = U.qs('#gastos-contenido');
    if (!ACX.permisos.esAdmin()) { cont.innerHTML = '<div class="vacio"><h3>Solo administradores</h3><p>Los gastos son información de dinero.</p></div>'; return; }
    const hoy = U.hoyISO();
    const filtro = { mes: hoy.slice(0, 7), categoria: '', estado: '', q: '' };

    cont.innerHTML =
      '<div class="pagina-cabecera"><div><h1>Gastos</h1><p>Registra lo que sale de la academia y consulta los gastos por mes.</p></div>' +
      '<div class="barra-acciones"><button class="btn btn-primario" id="gas-nuevo">+ Nuevo gasto</button></div></div>' +
      '<div class="rejilla rejilla-3 mb-2">' +
      '<div class="tarjeta"><div class="etiqueta">Gastos del mes</div><div class="valor" id="gas-total-mes" style="font-size:1.6rem"></div><small id="gas-mes-lbl"></small></div>' +
      '<div class="tarjeta"><div class="etiqueta">Gastos del año</div><div class="valor" id="gas-total-anio" style="font-size:1.6rem"></div><small id="gas-anio-lbl"></small></div>' +
      '<div class="tarjeta"><div class="etiqueta">Movimientos</div><div class="valor" id="gas-count" style="font-size:1.6rem"></div><small>Con los filtros aplicados</small></div>' +
      '</div>' +
      '<div class="tarjeta"><div class="fila entre envuelve mb-2"><h2 style="margin:0">Listado de gastos</h2><span class="pequeno sec" id="gas-totales"></span></div>' +
      '<div class="rejilla-campos mb-2">' +
      '<div class="campo-grupo"><label for="gas-fmes">Mes</label><input class="campo" id="gas-fmes" type="month" value="' + filtro.mes + '"></div>' +
      '<div class="campo-grupo"><label for="gas-fcat">Categoría</label><select class="campo" id="gas-fcat"></select></div>' +
      '<div class="campo-grupo"><label for="gas-fest">Estado</label><select class="campo" id="gas-fest"><option value="">Todos</option><option value="valido">Válidos</option><option value="anulado">Anulados</option></select></div>' +
      '<div class="campo-grupo"><label for="gas-fq">Buscar</label><input class="campo" id="gas-fq" placeholder="Descripción, categoría, método…"></div>' +
      '</div><div id="gas-lista"></div></div>';

    const lista = U.qs('#gas-lista');

    function pintar() {
      const cats = Array.from(new Set(F3.categoriasGasto().concat(ACX.store.tabla('gastos').map((g) => g.categoria).filter(Boolean)))).sort((a, b) => U.normalizar(a).localeCompare(U.normalizar(b)));
      const selCat = U.qs('#gas-fcat');
      selCat.innerHTML = '<option value="">Todas</option>' + cats.map((c) => '<option' + (filtro.categoria === c ? ' selected' : '') + '>' + U.esc(c) + '</option>').join('');
      U.qs('#gas-fest').value = filtro.estado;

      const q = U.normalizar(filtro.q);
      const filas = ACX.store.tabla('gastos').slice()
        .sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')) || String(b.creado_el || '').localeCompare(String(a.creado_el || '')))
        .filter((g) => {
          if (filtro.mes && !String(g.fecha || '').startsWith(filtro.mes)) return false;
          if (filtro.categoria && g.categoria !== filtro.categoria) return false;
          if (filtro.estado && g.estado !== filtro.estado) return false;
          if (q && !U.normalizar([g.categoria, g.descripcion, g.metodo, g.nota, g.monto, g.fecha].join(' ')).includes(q)) return false;
          return true;
        });
      const total = filas.filter((g) => g.estado !== 'anulado').reduce((s, g) => s + Number(g.monto || 0), 0);
      U.qs('#gas-totales').textContent = filas.length + ' gasto' + (filas.length === 1 ? '' : 's') + ' · Total válido: ' + U.dinero(total);

      const perMes = filtro.mes || hoy.slice(0, 7);
      const anio = Number(perMes.slice(0, 4)), mes = Number(perMes.slice(5, 7));
      U.qs('#gas-total-mes').textContent = U.dinero(F3.totalGastos(anio, mes));
      U.qs('#gas-mes-lbl').textContent = F3.periodoLabel(perMes) + (F3.estaCerrado(perMes) ? ' · Mes cerrado' : '');
      let anioTotal = 0, anioCount = 0;
      ACX.store.tabla('gastos').forEach((g) => {
        if (String(g.fecha || '').startsWith(anio + '-') && g.estado !== 'anulado') { anioTotal += Number(g.monto || 0); anioCount++; }
      });
      U.qs('#gas-total-anio').textContent = U.dinero(anioTotal);
      U.qs('#gas-anio-lbl').textContent = anio + ' · ' + anioCount + ' gasto' + (anioCount === 1 ? '' : 's') + ' válido' + (anioCount === 1 ? '' : 's');
      U.qs('#gas-count').textContent = String(filas.length);

      if (!filas.length) {
        lista.innerHTML = '<div class="vacio"><div class="icono">▽</div><h3>Sin gastos</h3><p>' + (ACX.store.tabla('gastos').length ? 'Prueba con otro filtro.' : 'Cuando registres el primer gasto aparecerá aquí.') + '</p></div>';
        return;
      }
      lista.innerHTML = '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Fecha</th><th>Categoría</th><th>Descripción</th><th>Método</th><th class="texto-derecha">Monto</th><th>Estado</th><th></th></tr></thead><tbody>' +
        filas.slice(0, 300).map((g) => '<tr><td style="white-space:nowrap">' + U.esc(U.fecha(g.fecha)) + '</td><td>' + U.esc(g.categoria || '—') + '</td><td>' + U.esc(g.descripcion || '—') + (g.nota ? '<br><small class="sec">' + U.esc(g.nota) + '</small>' : '') + '</td><td>' + U.esc(g.metodo || '—') + '</td>' +
          '<td class="texto-derecha">' + U.esc(U.dinero(g.monto)) + '</td><td>' + (g.estado === 'anulado' ? U.badge('Anulado', 'peligro') + (g.anulado_motivo ? '<br><small>' + U.esc(g.anulado_motivo) + '</small>' : '') : U.badge('Válido', 'exito')) + '</td>' +
          '<td><div class="fila" style="gap:6px"><button class="btn btn-secundario btn-pequeno" data-editar="' + g.id + '">Editar</button>' + (g.estado !== 'anulado' ? '<button class="btn btn-peligro btn-pequeno" data-anular="' + g.id + '">Anular</button>' : '') + '</div></td></tr>').join('') +
        '</tbody></table></div>' + (filas.length > 300 ? '<p class="pequeno mt-1">Se muestran los 300 gastos más recientes de ' + filas.length + '.</p>' : '');
      U.qsa('[data-editar]', lista).forEach((b) => b.addEventListener('click', () => { const g = ACX.store.get('gastos', b.dataset.editar); if (g) abrirFormulario(g); }));
      U.qsa('[data-anular]', lista).forEach((b) => b.addEventListener('click', () => { const g = ACX.store.get('gastos', b.dataset.anular); if (g) anular(g); }));
    }

    function abrirFormulario(g) {
      const edit = !!g;
      const cats = Array.from(new Set(F3.categoriasGasto().concat(g && g.categoria ? [g.categoria] : [])));
      const mets = Array.from(new Set(F3.metodos().concat(g && g.metodo ? [g.metodo] : [])));
      const html =
        '<div class="rejilla-campos">' +
        '<div class="campo-grupo"><label for="gf_fecha">Fecha *</label><input class="campo" id="gf_fecha" type="date" value="' + U.esc(g ? g.fecha : hoy) + '"></div>' +
        '<div class="campo-grupo"><label for="gf_categoria">Categoría *</label><select class="campo" id="gf_categoria">' + cats.map((c) => '<option' + (g && g.categoria === c ? ' selected' : '') + '>' + U.esc(c) + '</option>').join('') + '</select></div>' +
        '<div class="campo-grupo"><label for="gf_monto">Monto (USD) *</label><input class="campo" id="gf_monto" type="number" step="0.01" min="0" value="' + U.esc(g ? g.monto : '') + '"></div>' +
        '<div class="campo-grupo"><label for="gf_metodo">Método de pago</label><select class="campo" id="gf_metodo">' + mets.map((m) => '<option' + (g && g.metodo === m ? ' selected' : '') + '>' + U.esc(m) + '</option>').join('') + '</select></div>' +
        '</div>' +
        '<div class="campo-grupo"><label for="gf_desc">Descripción *</label><input class="campo" id="gf_desc" value="' + U.esc(g ? g.descripcion || '' : '') + '" placeholder="Ej.: Pago de cancha de enero"></div>' +
        '<div class="campo-grupo"><label for="gf_nota">Nota</label><input class="campo" id="gf_nota" value="' + U.esc(g ? g.nota || '' : '') + '" placeholder="Opcional"></div>' +
        (edit ? '<p class="ayuda mt-1">Las categorías se editan en Configuración → Listas editables.</p>' : '');
      U.modal({
        titulo: edit ? 'Editar gasto' : 'Nuevo gasto', ancha: true, html,
        pie: [{ texto: 'Cancelar', clase: 'btn-secundario' }, { texto: edit ? 'Guardar cambios' : 'Guardar gasto', clase: 'btn-primario', onClick: (fondo) => {
          const gv = (id) => { const el = U.qs('#' + id, fondo); return el ? el.value.trim() : ''; };
          const fecha = gv('gf_fecha'), categoria = gv('gf_categoria'), descripcion = gv('gf_desc');
          const monto = F3.num(gv('gf_monto'));
          if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) { U.toast('Elige la fecha del gasto', 'error'); return false; }
          if (!categoria) { U.toast('Elige la categoría', 'error'); return false; }
          if (!descripcion) { U.toast('Escribe la descripción del gasto', 'error'); return false; }
          if (monto === null || monto <= 0) { U.toast('Escribe un monto válido', 'error'); return false; }
          if (edit) { const b = F3.motivoBloqueo(g.fecha); if (b) { U.toast(b, 'error'); return false; } }
          const b2 = F3.motivoBloqueo(fecha); if (b2) { U.toast(b2, 'error'); return false; }
          const p = ACX.auth.perfil() || {};
          const fila = edit
            ? Object.assign({}, g, { fecha, categoria, descripcion, monto, metodo: gv('gf_metodo') || null, nota: gv('gf_nota') || null })
            : { id: U.uuid(), fecha, categoria, descripcion, monto, metodo: gv('gf_metodo') || null, nota: gv('gf_nota') || null, estado: 'valido', creado_por: p.id || null, creado_por_nombre: p.nombre || null };
          ACX.store.put('gastos', fila);
          ACX.auditoria.registrar({ modulo: 'gastos', registro_id: fila.id, accion: edit ? 'modificar' : 'crear', detalle: (edit ? 'Se editó el gasto: ' : 'Se registró un gasto: ') + categoria + ' · ' + descripcion + ' · ' + U.dinero(monto) + (fila.metodo ? ' · ' + fila.metodo : ''), anterior: edit ? { monto: g.monto, categoria: g.categoria, descripcion: g.descripcion, fecha: g.fecha } : null, nuevo: { monto: fila.monto, categoria: fila.categoria, descripcion: fila.descripcion, fecha: fila.fecha } });
          U.toast(edit ? 'Gasto actualizado' : 'Gasto registrado');
          pintar();
          return true;
        } }]
      });
    }

    function anular(g) {
      U.modal({
        titulo: 'Anular gasto',
        html: '<p class="sec">El gasto no se borra: queda marcado como <strong>Anulado</strong> con su motivo y no cuenta en los totales.</p>' +
          '<div class="dato"><span class="k">' + U.esc(g.categoria) + ' · ' + U.esc(U.fecha(g.fecha)) + ' · ' + U.esc(g.descripcion || '') + '</span><strong>' + U.esc(U.dinero(g.monto)) + '</strong></div>' +
          '<div class="campo-grupo mt-2"><label for="ga_motivo">Motivo de anulación *</label><input class="campo" id="ga_motivo"></div>',
        pie: [{ texto: 'Cancelar', clase: 'btn-secundario' }, { texto: 'Anular gasto', clase: 'btn-peligro', onClick: (fondo) => {
          const motivo = U.qs('#ga_motivo', fondo).value.trim();
          if (!motivo) { U.toast('Escribe el motivo de la anulación', 'error'); return false; }
          const b = F3.motivoBloqueo(g.fecha); if (b) { U.toast(b, 'error'); return false; }
          const p = ACX.auth.perfil() || {};
          ACX.store.put('gastos', Object.assign({}, g, { estado: 'anulado', anulado_motivo: motivo, anulado_por: p.nombre || null, anulado_el: new Date().toISOString() }));
          ACX.auditoria.registrar({ modulo: 'gastos', registro_id: g.id, accion: 'anular', detalle: 'Se anuló un gasto: ' + g.categoria + ' · ' + (g.descripcion || '') + ' · ' + U.dinero(g.monto), motivo, anterior: { estado: 'valido' }, nuevo: { estado: 'anulado' } });
          U.toast('Gasto anulado');
          pintar();
          return true;
        } }]
      });
    }

    U.qs('#gas-nuevo').addEventListener('click', () => abrirFormulario(null));
    U.qs('#gas-fmes').addEventListener('change', (e) => { filtro.mes = e.target.value; pintar(); });
    U.qs('#gas-fcat').addEventListener('change', (e) => { filtro.categoria = e.target.value; pintar(); });
    U.qs('#gas-fest').addEventListener('change', (e) => { filtro.estado = e.target.value; pintar(); });
    U.qs('#gas-fq').addEventListener('input', U.debounce((e) => { filtro.q = e.target.value; pintar(); }, 180));
    pintar();
    window.addEventListener('acx:sync', U.debounce(pintar, 500));
  }

  ACX.gastos = { iniciar };
})(window.ACX);
