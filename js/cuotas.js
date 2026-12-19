// AcademyX · Cuotas: control anual de cuotas por atleta (24 quincenas o 12 meses + anualidad)
(function (ACX) {
  'use strict';
  const U = ACX.ui, F = ACX.finanzas;

  function iniciar() {
    const raiz = U.qs('#cuotas-contenido');
    if (!ACX.permisos.esAdmin()) { raiz.innerHTML = '<div class="vacio"><h3>Solo administradores</h3></div>'; return; }
    let verAnio = F.anioActual();
    const filtro = { q: '', atrasadas: false, bloqueadas: false, sinTipo: false };

    function pintar() {
      const cont = U.qs('#cuo-tabla') || raiz;
      const res = F.resumenGeneral(verAnio);
      const q = U.normalizar(filtro.q);
      const det = res.detalle.filter((d) => {
        const a = d.atleta;
        if (q && !U.normalizar([a.codigo, a.nombres, a.apellidos].join(' ')).includes(q)) return false;
        if (filtro.atrasadas && !d.atrasadas.length) return false;
        if (filtro.bloqueadas && d.puedeAsistir) return false;
        if (filtro.sinTipo && !d.sinTipo) return false;
        return true;
      });
      const semaforo = (d) => {
        if (!d.puedeAsistir) return U.badge('Bloqueada', 'peligro');
        if (d.atrasadas.length) return U.badge('Atrasada', 'aviso');
        if (d.proximo && d.proximo.vence <= F.sumarDias(U.hoyISO(), 5)) return U.badge('Por vencer', 'aviso');
        return U.badge('Al d\u00EDa', 'exito');
      };
      let html = '<div class="rejilla rejilla-4 mb-2">' +
        tarjeta('Esperado del a\u00F1o', U.dinero(res.esperado), 'Cuotas no cubiertas por beca') +
        tarjeta('Cobrado', U.dinero(res.cobrado), 'Pagado de las cuotas del a\u00F1o') +
        tarjeta('Atrasado', U.dinero(res.atrasado), res.atrasadas + ' atleta' + (res.atrasadas === 1 ? '' : 's') + ' con atraso') +
        tarjeta('Bloqueadas', res.bloqueadas, 'No pueden asistir por atraso') + '</div>';
      if (res.sinTipo) html += '<div class="alerta alerta-aviso mb-2">' + res.sinTipo + ' atleta' + (res.sinTipo === 1 ? '' : 's') + ' sin tipo de cuota definido. <a href="atletas.html">Revisar atletas \u2192</a></div>';
      if (!det.length) {
        html += '<div class="vacio"><div class="icono">\u25A4</div><h3>' + (res.detalle.length ? 'Sin resultados con ese filtro' : 'A\u00FAn no hay atletas') + '</h3><p>' + (res.detalle.length ? 'Prueba con otro filtro.' : 'Cuando registres atletas con su tipo de cuota y los precios en Configuraci\u00F3n \u2192 Cobros, ver\u00E1s aqu\u00ED la tabla anual.') + '</p></div>';
        cont.innerHTML = html; activar(cont); return;
      }
      html += '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>C\u00F3digo</th><th>Atleta</th><th>Tipo</th><th>\u00BFPuede asistir?</th><th>Atrasos</th><th class="texto-derecha">Monto atrasado</th><th>Anualidad</th><th>Uniforme</th><th>Pr\u00F3ximo vencimiento</th><th></th></tr></thead><tbody>' +
        det.map((d) => {
          const a = d.atleta;
          const anualTxt = d.anual ? U.esc(F.estadoInfo(d.anual.estado).label) + ' \u00B7 ' + U.esc(U.dinero(d.anual.pagado)) + ' / ' + U.esc(U.dinero(d.anual.monto)) : '<span class="sec">Por definir</span>';
          const unif = d.uniforme;
          const unifTxt = unif.estado === 'definir' ? '<span class="sec">Por definir</span>' : U.badge(unif.estado === 'pagado' ? 'Pagado' : (unif.estado === 'parcial' ? 'Abono' : 'Pendiente'), unif.estado === 'pagado' ? 'exito' : (unif.estado === 'parcial' ? 'aviso' : 'neutro')) + (unif.saldo !== null ? '<br><small>' + U.esc(U.dinero(unif.saldo)) + ' saldo</small>' : '');
          return '<tr data-id="' + a.id + '"><td>' + U.esc(a.codigo) + '</td><td><strong>' + U.esc(F.nombreAtleta(a)) + '</strong><br>' + semaforo(d) + '</td><td>' + U.esc(a.tipo_cuota || 'Por definir') + '</td><td>' + (d.puedeAsistir ? U.badge('S\u00ED', 'exito') : U.badge('No', 'peligro') + '<br><small class="peligro">' + U.esc(d.motivoBloqueo) + '</small>') + '</td>' +
            '<td>' + d.atrasadas.length + '</td><td class="texto-derecha">' + U.esc(U.dinero(d.montoAtrasado)) + '</td><td>' + anualTxt + '</td><td>' + unifTxt + '</td><td>' + (d.proximo ? U.esc(F.periodoLabel(d.proximo.periodo)) + '<br><small>' + U.esc(U.fecha(d.proximo.vence)) + '</small>' : '<span class="sec">\u2014</span>') + '</td>' +
            '<td><div class="fila" style="gap:6px"><button class="btn btn-secundario btn-pequeno" data-detalle="' + a.id + '">Ver</button><button class="btn btn-primario btn-pequeno" data-cobrar="' + a.id + '">Cobrar</button></div></td></tr>';
        }).join('') + '</tbody></table></div>';
      cont.innerHTML = html; activar(cont);
    }

    function tarjeta(etq, valor, nota) {
      return '<div class="tarjeta"><div class="etiqueta">' + U.esc(etq) + '</div><div class="valor" style="font-size:1.45rem">' + U.esc(valor) + '</div><small>' + U.esc(nota) + '</small></div>';
    }

    function activar(cont) {
      U.qsa('[data-detalle]', cont).forEach((b) => b.addEventListener('click', () => detalle(b.dataset.detalle)));
      U.qsa('[data-cobrar]', cont).forEach((b) => b.addEventListener('click', () => {
        const a = ACX.store.get('atletas', b.dataset.cobrar);
        F.abrirRegistroPago({ atletaId: a.id, onDone: () => pintar() });
      }));
    }

    function celdaEstado(p) {
      const info = F.estadoInfo(p.estado);
      const estilos = {
        pagada: 'background:color-mix(in srgb, var(--exito) 28%, transparent);color:var(--exito)',
        atrasada: 'background:color-mix(in srgb, var(--peligro) 28%, transparent);color:var(--peligro)',
        pendiente: 'color:var(--secundario)', parcial: 'background:color-mix(in srgb, var(--aviso) 25%, transparent);color:var(--aviso)',
        beca: 'background:color-mix(in srgb, var(--principal) 22%, transparent);color:var(--principal)',
        pausa: 'color:var(--secundario)', antes: 'color:var(--secundario)'
      };
      return '<td style="text-align:center;border:1px solid color-mix(in srgb, var(--secundario) 35%, transparent);padding:4px;font-weight:700;' + (estilos[p.estado] || '') + '" title="' + U.esc(p.etiqueta + ' \u00B7 ' + info.label + ' \u00B7 ' + U.dinero(p.monto)) + '">' + U.esc(info.corto) + '</td>';
    }

    function detalle(id) {
      const a = ACX.store.get('atletas', id); if (!a) return;
      const d = F.estadoAtleta(a, verAnio);
      let h = '<div class="fila envuelve mb-2" style="gap:8px"><strong>' + U.esc(F.nombreAtleta(a)) + '</strong>' + U.badge(a.codigo, 'principal') + U.badge(a.tipo_cuota || 'Sin tipo de cuota', 'neutro') +
        (d.puedeAsistir ? U.badge('Puede asistir', 'exito') : U.badge('Bloqueada: ' + d.motivoBloqueo, 'peligro')) + '</div>';
      h += '<div class="rejilla rejilla-3 mb-2"><div class="dato"><span class="k">Esperado</span><strong>' + U.esc(U.dinero(d.totalEsperado)) + '</strong></div><div class="dato"><span class="k">Pagado</span><strong>' + U.esc(U.dinero(d.totalCobrado)) + '</strong></div><div class="dato"><span class="k">Atrasado</span><strong>' + U.esc(U.dinero(d.montoAtrasado)) + '</strong></div></div>';
      if (d.periodos.length) {
        const filas = d.periodos.filter((p) => p.tipo !== 'anualidad');
        if (filas.length) {
          const esQuincenal = filas[0].tipo === 'quincena';
          const meses = [];
          for (let m = 1; m <= 12; m++) { meses.push(filas.filter((p) => p.mes === m)); }
          h += '<h3>Cuadr\u00EDcula ' + verAnio + ' \u00B7 ' + (esQuincenal ? '24 quincenas' : '12 meses') + '</h3>';
          h += '<div class="tabla-envoltura"><table class="tabla" style="min-width:640px"><thead><tr><th>Per\u00EDodo</th>' + F.MESES.map((m) => '<th style="text-align:center;padding:4px">' + U.esc(m.slice(0, 3)) + '</th>').join('') + '</tr></thead><tbody>';
          const nFilas = esQuincenal ? 2 : 1;
          for (let i = 0; i < nFilas; i++) {
            h += '<tr><td style="white-space:nowrap;font-weight:600">' + (esQuincenal ? (i === 0 ? 'Quincena 1 (d\u00EDa 15)' : 'Quincena 2 (d\u00EDa 30)') : 'Mensualidad') + '</td>' +
              meses.map((delMes) => delMes[i] ? celdaEstado(delMes[i]) : '<td></td>').join('') + '</tr>';
          }
          h += '<tr><td style="white-space:nowrap;font-weight:600">Esperado del mes</td>' + meses.map((delMes) => '<td style="text-align:center;font-size:.78rem" class="sec">' + U.esc(U.dinero(delMes.reduce((s, p) => s + (['pausa', 'antes', 'beca'].includes(p.estado) ? 0 : p.monto), 0))) + '</td>').join('') + '</tr>';
          h += '</tbody></table></div><p class="ayuda mt-1">\u2714 pagada \u00B7 \u2716 atrasada \u00B7 \u2026 a\u00FAn no vence \u00B7 \u25D0 abono \u00B7 B beca \u00B7 \u2014 pausa \u00B7 \u00B7 antes del control</p>';
        }
        const anual = d.periodos.find((p) => p.tipo === 'anualidad');
        if (anual) h += '<p class="mt-2">Anualidad ' + verAnio + ': ' + U.badge(F.estadoInfo(anual.estado).label, F.estadoInfo(anual.estado).badge) + ' \u00B7 Esperado ' + U.esc(U.dinero(anual.monto)) + ' \u00B7 Pagado ' + U.esc(U.dinero(anual.pagado)) + ' \u00B7 Vence ' + U.esc(U.fecha(anual.vence)) + '</p>';
        h += '<h3 class="mt-2">Detalle de per\u00EDodos</h3><div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Per\u00EDodo</th><th>Vence</th><th class="texto-derecha">Esperado</th><th class="texto-derecha">Pagado</th><th>Estado</th><th></th></tr></thead><tbody>' +
          d.periodos.map((p) => '<tr><td>' + U.esc(p.etiqueta) + '</td><td>' + U.esc(U.fecha(p.vence)) + '</td><td class="texto-derecha">' + U.esc(U.dinero(p.monto)) + '</td><td class="texto-derecha">' + U.esc(U.dinero(p.pagado)) + '</td><td>' + U.badge(F.estadoInfo(p.estado).label, F.estadoInfo(p.estado).badge) + '</td><td>' +
            ((p.estado === 'atrasada' || p.estado === 'pendiente') && p.tipo !== 'anualidad' ? '<button class="btn btn-secundario btn-pequeno" data-pagar="' + p.periodo + '" data-concepto="' + U.esc(p.concepto) + '">Cobrar</button>' : '') + '</td></tr>').join('') + '</tbody></table></div>';
      } else {
        h += '<div class="alerta alerta-aviso">' + (d.sinTipo ? 'La atleta no tiene tipo de cuota definido. Edita su ficha o define los precios en Configuraci\u00F3n \u2192 Cobros.' : 'Sin cuotas para ' + verAnio + '. Revisa los precios en Configuraci\u00F3n \u2192 Cobros.') + '</div>';
      }
      const m = U.modal({
        titulo: 'Cuotas de ' + F.nombreAtleta(a), ancha: true, html: h,
        pie: [
          { texto: 'Cerrar', clase: 'btn-secundario' },
          { texto: 'Estado de cuenta', clase: 'btn-secundario', onClick: () => { F.abrirEstadoCuenta(a, verAnio, () => pintar()); return false; } },
          { texto: 'Registrar pago', clase: 'btn-primario', onClick: (fondo, cerrar) => { cerrar(); setTimeout(() => F.abrirRegistroPago({ atletaId: a.id, onDone: () => pintar() }), 100); return false; } }
        ]
      });
      U.qsa('[data-pagar]', m.el).forEach((b) => b.addEventListener('click', () => {
        m.cerrar();
        setTimeout(() => F.abrirRegistroPago({ atletaId: a.id, concepto: b.dataset.concepto, periodo: b.dataset.pagar, onDone: () => pintar() }), 100);
      }));
    }

    function imprimir() {
      const res = F.resumenGeneral(verAnio);
      const ac = ACX.store.academia() || {};
      let h = '<h2>' + U.esc((ac.nombre || 'AcademyX') + ' \u00B7 Control de cuotas ' + verAnio) + '</h2>' +
        '<p>Esperado: ' + U.esc(U.dinero(res.esperado)) + ' \u00B7 Cobrado: ' + U.esc(U.dinero(res.cobrado)) + ' \u00B7 Atrasado: ' + U.esc(U.dinero(res.atrasado)) + ' \u00B7 Atletas con atraso: ' + res.atrasadas + ' \u00B7 Bloqueadas: ' + res.bloqueadas + '</p>' +
        '<table><tr><th>C\u00F3digo</th><th>Atleta</th><th>Tipo</th><th>Puede asistir</th><th>Atrasos</th><th>Monto atrasado</th><th>Anualidad</th><th>Pr\u00F3ximo vencimiento</th></tr>' +
        res.detalle.map((d) => '<tr><td>' + U.esc(d.atleta.codigo) + '</td><td>' + U.esc(F.nombreAtleta(d.atleta)) + '</td><td>' + U.esc(d.atleta.tipo_cuota || 'Por definir') + '</td><td>' + (d.puedeAsistir ? 'S\u00ED' : 'No') + '</td><td>' + d.atrasadas.length + '</td><td>' + U.esc(U.dinero(d.montoAtrasado)) + '</td><td>' + (d.anual ? U.esc(F.estadoInfo(d.anual.estado).label) + ' ' + U.esc(U.dinero(d.anual.pagado)) + '/' + U.esc(U.dinero(d.anual.monto)) : 'Por definir') + '</td><td>' + (d.proximo ? U.esc(F.periodoLabel(d.proximo.periodo) + ' \u00B7 ' + U.fecha(d.proximo.vence)) : '\u2014') + '</td></tr>').join('') + '</table>';
      ACX.reportes.imprimirHTML('Control de cuotas ' + verAnio, h);
    }

    raiz.innerHTML = '<div class="pagina-cabecera"><div><h1>Cuotas</h1><p>Control anual de cuotas por atleta. Vencimientos los d\u00EDas 15 y 30.</p></div>' +
      '<div class="barra-acciones"><button class="btn btn-secundario" id="cuo-imprimir">Imprimir / PDF</button></div></div>' +
      '<div class="tarjeta mb-2"><div class="fila envuelve" style="gap:12px">' +
      '<div class="campo-grupo" style="margin:0;min-width:130px"><label for="cuo-anio">A\u00F1o de control</label><input class="campo" id="cuo-anio" type="number" value="' + verAnio + '"></div>' +
      '<div class="campo-grupo crece" style="margin:0;min-width:170px"><label for="cuo-q">Buscar</label><input class="campo" id="cuo-q" placeholder="Nombre, apellido o c\u00F3digo PAL"></div>' +
      '<div class="fila envuelve" style="gap:10px;align-self:flex-end"><label class="check"><input type="checkbox" id="cuo-atr"> Solo con atraso</label><label class="check"><input type="checkbox" id="cuo-blo"> Solo bloqueadas</label><label class="check"><input type="checkbox" id="cuo-sin"> Sin tipo de cuota</label></div>' +
      '</div></div><div id="cuo-tabla"></div>';
    U.qs('#cuo-anio').addEventListener('change', (e) => { verAnio = Number(e.target.value) || F.anioActual(); pintar(); });
    U.qs('#cuo-q').addEventListener('input', U.debounce((e) => { filtro.q = e.target.value; pintar(); }, 180));
    U.qs('#cuo-atr').addEventListener('change', (e) => { filtro.atrasadas = e.target.checked; pintar(); });
    U.qs('#cuo-blo').addEventListener('change', (e) => { filtro.bloqueadas = e.target.checked; pintar(); });
    U.qs('#cuo-sin').addEventListener('change', (e) => { filtro.sinTipo = e.target.checked; pintar(); });
    U.qs('#cuo-imprimir').addEventListener('click', imprimir);
    window.addEventListener('acx:sync', U.debounce(pintar, 500));
    pintar();
  }

  ACX.cuotas = { iniciar };
})(window.ACX);
