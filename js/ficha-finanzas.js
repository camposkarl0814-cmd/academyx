// AcademyX · Ficha de atleta: pestañas de Finanzas (Cuotas y pagos, Becas) para la Etapa 2
(function (ACX) {
  'use strict';
  const U = ACX.ui;

  function iniciar() {
    const cont = U.qs('#ficha-contenido');
    if (!cont || !ACX.finanzas) return;
    const id = new URLSearchParams(location.search).get('id');
    let ultimo = '';

    function activar() {
      const a = ACX.store.get('atletas', id);
      if (!a || !ACX.permisos.esAdmin()) return;
      // Botón Cobrar en la cabecera
      const barra = U.qs('.barra-acciones', cont);
      if (barra && !U.qs('#fb-cobrar', barra)) {
        const b = document.createElement('button');
        b.className = 'btn btn-secundario btn-pequeno'; b.id = 'fb-cobrar'; b.textContent = '\uFF04 Cobrar';
        barra.insertBefore(b, barra.children[1] || null);
        b.addEventListener('click', () => ACX.finanzas.abrirRegistroPago({ atletaId: a.id, onDone: () => setTimeout(activar, 500) }));
      }
      const activa = U.qs('.pestana.activa', cont);
      const tab = U.qs('#ficha-tab', cont);
      if (!activa || !tab) return;
      const cual = activa.dataset.tab;
      if ((cual === 'cuotas' || cual === 'becas') && /Etapa 2 \(Finanzas\)/.test(tab.textContent)) {
        pintarTab(a, cual, tab);
      }
    }

    function dosCol(pares) {
      return '<div class="rejilla rejilla-2">' + pares.map(([k, v]) => '<div class="dato"><span class="k">' + U.esc(k) + '</span><span>' + (v === '' || v === null || v === undefined ? '<span class="sec">Por definir</span>' : v) + '</span></div>').join('') + '</div>';
    }

    function pintarTab(a, cual, tab) {
      const F = ACX.finanzas;
      if (cual === 'cuotas') {
        const anio = F.anioActual();
        const est = F.estadoAtleta(a, anio);
        let html = dosCol([
          ['Tipo de cuota', U.esc(a.tipo_cuota || '')],
          ['¿Puede asistir?', est.puedeAsistir ? U.badge('Sí', 'exito') : U.badge('No', 'peligro') + ' · ' + U.esc(est.motivoBloqueo)],
          ['Períodos atrasados', est.atrasadas.length ? est.atrasadas.length + ' · ' + U.esc(U.dinero(est.montoAtrasado)) : 'Ninguno'],
          ['Anualidad ' + anio, est.anual ? U.esc(F.estadoInfo(est.anual.estado).label) + ' · Pagado ' + U.esc(U.dinero(est.anual.pagado)) + ' / ' + U.esc(U.dinero(est.anual.monto)) : 'Por definir'],
          ['Uniforme', est.uniforme.estado === 'definir' ? 'Por definir' : U.esc(U.dinero(est.uniforme.pagado)) + ' / ' + U.esc(U.dinero(est.uniforme.precio)) + (est.uniforme.saldo !== null ? ' · Saldo ' + U.esc(U.dinero(est.uniforme.saldo)) : '')],
          ['Próximo vencimiento', est.proximo ? U.esc(F.periodoLabel(est.proximo.periodo)) + ' · ' + U.esc(U.fecha(est.proximo.vence)) + ' · ' + U.esc(U.dinero(est.proximo.monto)) : 'Sin cuotas pendientes']
        ]);
        html += '<div class="barra-acciones mt-2"><button class="btn btn-primario btn-pequeno" id="fb-pago">+ Registrar pago</button><button class="btn btn-secundario btn-pequeno" id="fb-estado">Ver estado de cuenta completo</button></div>';
        tab.innerHTML = html;
        U.qs('#fb-pago', tab).addEventListener('click', () => F.abrirRegistroPago({ atletaId: a.id, onDone: () => setTimeout(activar, 500) }));
        U.qs('#fb-estado', tab).addEventListener('click', () => F.abrirEstadoCuenta(a, anio, () => setTimeout(activar, 500)));
      }
      if (cual === 'becas') {
        const becas = F.becasDe(a.id);
        let html = becas.length ? '<div class="lista-filas">' + becas.map((b) => '<div class="fila-item"><div class="crece"><strong>' + U.esc(F.estadoBeca(b)) + '</strong> · ' + U.esc([b.cubre_mensualidad ? 'Mensualidad' : '', b.cubre_anualidad ? 'Anualidad' : ''].filter(Boolean).join(' y ') || 'Sin cobertura') + '<br><small>' + U.esc(U.fecha(b.inicio)) + ' → ' + U.esc(U.fecha(b.vencimiento)) + ' · autorizó: ' + U.esc(b.autorizo || '—') + ' · temporada ' + U.esc(b.temporada || '—') + (b.observaciones ? ' · ' + U.esc(b.observaciones) : '') + '</small></div><a class="btn btn-secundario btn-pequeno" href="becas.html">Ver</a></div>').join('') + '</div>' : '<p class="sec mb-2">Sin becas registradas.</p>';
        html += '<div class="barra-acciones mt-2"><button class="btn btn-primario btn-pequeno" id="fb-beca-nueva">+ Nueva beca</button><a class="btn btn-secundario btn-pequeno" href="becas.html">Gestionar becas</a></div>';
        tab.innerHTML = html;
        const bn = U.qs('#fb-beca-nueva', tab);
        if (bn && ACX.becas) bn.addEventListener('click', () => ACX.becas.abrirFormulario({ atletaId: a.id, onDone: () => setTimeout(() => { tab.querySelector('#fb-beca-nueva'); activar(); }, 600) }));
      }
    }

    const obs = new MutationObserver(U.debounce(() => {
      const activa = U.qs('.pestana.activa', cont);
      const tab = U.qs('#ficha-tab', cont);
      const firma = (activa ? activa.dataset.tab : '') + '|' + (tab ? tab.textContent.length : 0);
      if (firma === ultimo) return;
      ultimo = firma;
      activar();
      const tab2 = U.qs('#ficha-tab', cont);
      if (tab2) ultimo = (U.qs('.pestana.activa', cont) ? U.qs('.pestana.activa', cont).dataset.tab : '') + '|' + tab2.textContent.length;
    }, 40));
    obs.observe(cont, { childList: true, subtree: true });
    activar();
  }

  ACX.fichaFinanzas = { iniciar };
})(window.ACX);
