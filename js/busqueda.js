// AcademyX · Búsqueda rápida global (Ctrl+K o lupa)
(function (ACX) {
  'use strict';
  const U = ACX.ui;

  let abierto = null;

  function abrir() {
    if (abierto) return;
    if (!ACX.auth.sesion()) return;
    const fondo = document.createElement('div');
    fondo.className = 'busqueda-fondo';
    fondo.innerHTML = '<div class="busqueda-caja"><input class="campo" id="bg-buscar" placeholder="Buscar atleta por nombre o código PAL…" autocomplete="off"><div class="busqueda-resultados" id="bg-res"></div></div>';
    document.body.appendChild(fondo);
    abierto = fondo;
    const input = U.qs('#bg-buscar', fondo), res = U.qs('#bg-res', fondo);
    const cerrar = () => { fondo.remove(); document.removeEventListener('keydown', onKey, true); abierto = null; };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); cerrar(); } };
    document.addEventListener('keydown', onKey, true);
    fondo.addEventListener('mousedown', (e) => { if (e.target === fondo) cerrar(); });

    function pintar() {
      const q = U.normalizar(input.value);
      const atletas = ACX.store.tabla('atletas').filter((a) => ACX.permisos.puedeVerAtleta(a));
      const cats = ACX.store.tabla('categorias');
      const nombreCat = (id) => (cats.find((c) => String(c.id) === String(id)) || {}).nombre || '';
      let html = '';
      if (q) {
        const enc = atletas.filter((a) => U.normalizar([a.nombres, a.apellidos, a.codigo].join(' ')).includes(q)).slice(0, 8);
        html += '<div class="nav-titulo" style="padding:8px 12px 4px;font-size:.68rem;letter-spacing:.08em;color:var(--secundario);text-transform:uppercase">Atletas</div>';
        html += enc.length ? enc.map((a) => '<a class="busqueda-item" href="ficha-atleta.html?id=' + encodeURIComponent(a.id) + '"><span class="avatar pequeña">' + U.esc(U.iniciales(a.nombres + ' ' + (a.apellidos || ''))) + '</span><span class="crece"><strong>' + U.esc((a.nombres || '') + ' ' + (a.apellidos || '')) + '</strong><br><small>' + U.esc(a.codigo) + ' · ' + U.esc(nombreCat(a.categoria_id) || 'Sin categoría') + '</small></span></a>').join('')
          : '<p class="pequeno" style="padding:8px 12px">Sin resultados.</p>';
      } else {
        html = '<p class="pequeno" style="padding:12px">Escribe el nombre o el código PAL de la atleta.</p>';
      }
      res.innerHTML = html;
      U.qsa('a', res).forEach((a) => a.addEventListener('click', cerrar));
    }
    input.addEventListener('input', U.debounce(pintar, 120));
    setTimeout(() => input.focus(), 50);
  }

  ACX.busqueda = { abrir };
})(window.ACX);
