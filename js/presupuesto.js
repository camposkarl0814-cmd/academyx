// AcademyX · Presupuesto: monto mensual por categoría y comparación con lo real
(function (ACX) {
  'use strict';
  const U = ACX.ui, F3 = ACX.finanzas3;

  function iniciar() {
    const cont = U.qs('#presupuesto-contenido');
    if (!ACX.permisos.esAdmin()) { cont.innerHTML = '<div class="vacio"><h3>Solo administradores</h3><p>El presupuesto es información de dinero.</p></div>'; return; }
    const hoy = U.hoyISO();
    let anio = Number(hoy.slice(0, 4));
    let mesComp = hoy.slice(0, 7);

    cont.innerHTML =
      '<div class="pagina-cabecera"><div><h1>Presupuesto</h1><p>Define cuánto se planea gastar y recibir cada mes, y compáralo con lo real.</p></div></div>' +
      '<div class="tarjeta mb-2"><div class="rejilla-campos">' +
      '<div class="campo-grupo"><label for="pr-anio">Año</label><input class="campo" id="pr-anio" type="number" min="2020" max="2100" value="' + anio + '"></div>' +
      '</div><div class="barra-acciones mt-1"><button class="btn btn-primario" id="pr-guardar">Guardar presupuesto</button><button class="btn btn-secundario" id="pr-copiar">Copiar del año anterior</button></div>' +
      '<p class="ayuda mt-1">El monto mensual se repite igual todos los meses del año. Escribe 0 (o deja vacío) para dejar una categoría sin presupuesto.</p></div>' +
      '<div id="pr-edicion"></div>' +
      '<div class="tarjeta mt-2"><div class="fila entre envuelve mb-2"><h2 style="margin:0">Real contra presupuesto</h2>' +
      '<div class="fila" style="gap:8px;align-items:center"><label class="pequeno sec" for="pr-mes">Mes</label><input class="campo" id="pr-mes" type="month" value="' + mesComp + '" style="width:auto"></div></div>' +
      '<div id="pr-comp"></div></div>';

    function pintarEdicion() {
      const catsG = Array.from(new Set(F3.categoriasGasto().concat(F3.categoriasPresupuesto(anio, 'gasto'))));
      const catsI = Array.from(new Set(F3.categoriasIngreso().concat(F3.categoriasPresupuesto(anio, 'ingreso'))));
      const tabla = (titulo, cats, tipo) => '<div class="tarjeta mb-2"><h2>' + U.esc(titulo) + ' · ' + anio + '</h2>' +
        '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Categoría</th><th class="texto-derecha">Monto mensual (USD)</th></tr></thead><tbody>' +
        cats.map((c) => '<tr><td>' + U.esc(c) + '</td><td class="texto-derecha" style="max-width:190px"><input class="campo pr-monto" type="number" min="0" step="0.01" data-tipo="' + tipo + '" data-cat="' + U.esc(c) + '" value="' + U.esc(F3.presupuestoMensual(anio, tipo, c) || '') + '" placeholder="0" style="text-align:right"></td></tr>').join('') +
        '</tbody></table></div>' +
        '<p class="ayuda mt-1">' + (tipo === 'gasto' ? 'Las categorías de gasto se editan en Configuración → Listas editables.' : 'Los tipos de otros ingresos se editan en Configuración → Listas editables.') + '</p></div>';
      U.qs('#pr-edicion').innerHTML = tabla('Presupuesto mensual de gastos', catsG, 'gasto') + tabla('Presupuesto mensual de ingresos', catsI, 'ingreso');
    }

    function celdaPct(pct) {
      if (pct === null) return U.badge('Sin presupuesto', 'neutro');
      const p = Math.round(pct);
      return U.badge(p + ' %', p > 100 ? 'peligro' : p > 80 ? 'aviso' : 'exito');
    }
    function tablaComp(titulo, filas, esIngreso) {
      const tp = filas.reduce((s, r) => s + Number(r.presupuesto || 0), 0);
      const tr = filas.reduce((s, r) => s + Number(r.real || 0), 0);
      const td = esIngreso ? tr - tp : tp - tr;
      return '<h3 class="mt-2">' + U.esc(titulo) + '</h3>' +
        '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Categoría</th><th class="texto-derecha">Presupuesto</th><th class="texto-derecha">Real</th><th class="texto-derecha">Diferencia</th><th class="texto-derecha">Uso</th></tr></thead><tbody>' +
        filas.map((r) => '<tr><td>' + U.esc(r.categoria) + '</td><td class="texto-derecha">' + U.esc(U.dinero(r.presupuesto)) + '</td><td class="texto-derecha">' + U.esc(U.dinero(r.real)) + '</td><td class="texto-derecha">' + U.esc(U.dinero(r.diferencia)) + '</td><td class="texto-derecha">' + celdaPct(r.pct) + '</td></tr>').join('') +
        '<tr><td><strong>Total</strong></td><td class="texto-derecha"><strong>' + U.esc(U.dinero(tp)) + '</strong></td><td class="texto-derecha"><strong>' + U.esc(U.dinero(tr)) + '</strong></td><td class="texto-derecha"><strong>' + U.esc(U.dinero(td)) + '</strong></td><td class="texto-derecha">' + celdaPct(tp > 0 ? (tr / tp) * 100 : null) + '</td></tr>' +
        '</tbody></table></div>';
    }

    function pintarComp() {
      const anioC = Number(mesComp.slice(0, 4)), mesC = Number(mesComp.slice(5, 7));
      if (!anioC || !mesC) { U.qs('#pr-comp').innerHTML = '<p class="sec">Elige un mes para comparar.</p>'; return; }
      const g = F3.comparacionGastos(anioC, mesC), i = F3.comparacionIngresos(anioC, mesC);
      const realG = g.reduce((s, r) => s + r.real, 0), realI = i.reduce((s, r) => s + r.real, 0);
      const resultado = realI - realG;
      U.qs('#pr-comp').innerHTML =
        '<p class="sec">Mes: <strong>' + U.esc(F3.periodoLabel(mesComp)) + '</strong>' + (F3.estaCerrado(mesComp) ? ' · ' + U.badge('Mes cerrado', 'exito') : '') + '</p>' +
        '<p class="ayuda">En gastos, una diferencia positiva significa que se gastó menos que el presupuesto. En ingresos, una diferencia positiva significa que se recibió más que el presupuesto. El uso se marca en verde hasta 80 %, en amarillo hasta 100 % y en rojo al pasar el 100 %.</p>' +
        tablaComp('Gastos', g, false) + tablaComp('Ingresos', i, true) +
        '<div class="alerta ' + (resultado < 0 ? 'alerta-aviso' : 'alerta-exito') + ' mt-2"><strong>Resultado real del mes:</strong> ingresos ' + U.esc(U.dinero(realI)) + ' − gastos ' + U.esc(U.dinero(realG)) + ' = ' + U.esc(U.dinero(resultado)) + '</div>';
    }

    function pintar() { pintarEdicion(); pintarComp(); }

    function guardar() {
      let cambios = 0;
      U.qsa('.pr-monto', cont).forEach((inp) => {
        const tipo = inp.dataset.tipo, cat = inp.dataset.cat;
        const monto = F3.num(inp.value) || 0;
        const prev = F3.presupuestosDe(anio).find((p) => p.tipo === tipo && p.categoria === cat) || null;
        if (prev && Number(prev.monto_mensual || 0) === monto) return;
        if (!prev && monto <= 0) return;
        F3.guardarPresupuesto(anio, tipo, cat, monto); cambios++;
      });
      if (cambios) {
        ACX.auditoria.registrar({ modulo: 'presupuesto', accion: 'configurar', detalle: 'Se actualizó el presupuesto de ' + anio + ' (' + cambios + ' cambio' + (cambios === 1 ? '' : 's') + ')' });
        U.toast('Presupuesto guardado');
      } else U.toast('No hay cambios que guardar', 'aviso');
      pintar();
    }

    function copiar() {
      const n = F3.copiarPresupuesto(anio - 1, anio);
      if (n) {
        ACX.auditoria.registrar({ modulo: 'presupuesto', accion: 'configurar', detalle: 'Se copió el presupuesto de ' + (anio - 1) + ' a ' + anio + ' (' + n + ' categoría' + (n === 1 ? '' : 's') + ')' });
        U.toast('Presupuesto copiado de ' + (anio - 1) + ' (' + n + ' categoría' + (n === 1 ? '' : 's') + ')');
        pintar();
      } else U.toast('No hay nada que copiar de ' + (anio - 1) + ', o esas categorías ya están en ' + anio, 'aviso');
    }

    U.qs('#pr-guardar').addEventListener('click', guardar);
    U.qs('#pr-copiar').addEventListener('click', copiar);
    U.qs('#pr-anio').addEventListener('change', (e) => {
      const n = F3.num(e.target.value);
      if (n === null || n < 2000 || n > 2100) { U.toast('Escribe un año válido', 'error'); e.target.value = anio; return; }
      anio = n; mesComp = anio + mesComp.slice(4);
      U.qs('#pr-mes').value = mesComp;
      pintar();
    });
    U.qs('#pr-mes').addEventListener('change', (e) => { if (/^\d{4}-\d{2}$/.test(e.target.value)) { mesComp = e.target.value; pintarComp(); } });
    pintar();
    window.addEventListener('acx:sync', U.debounce(pintar, 500));
  }

  ACX.presupuesto = { iniciar };
})(window.ACX);
