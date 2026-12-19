// AcademyX · Apariencia: colores RGB editables, vista previa, contraste y temas
(function (ACX) {
  'use strict';
  const U = ACX.ui;

  const CAMPOS = [
    ['fondo', 'Color de fondo', 'Fondo general de la app'],
    ['principal', 'Color principal', 'Botones, resaltados y acentos'],
    ['secundario', 'Color secundario', 'Bordes, detalles y textos de apoyo'],
    ['tarjeta', 'Color de las tarjetas', 'Fondo de tarjetas y paneles'],
    ['texto', 'Color del texto', 'Títulos y texto principal'],
    ['exito', 'Éxito (verde)', 'Estados correctos y pagados'],
    ['aviso', 'Aviso (amarillo)', 'Alertas y pendientes'],
    ['peligro', 'Peligro (rojo)', 'Atrasos, errores y anulaciones']
  ];

  let colores = null;
  let guardado = null;

  function iniciar() {
    colores = Object.assign({}, ACX.temaActual());
    guardado = Object.assign({}, colores);
    const admin = ACX.permisos.esAdmin();
    const cont = U.qs('#ap-editor');
    cont.innerHTML = CAMPOS.map(([k, titulo, ayuda]) => {
      const rgb = ACX.val.hexARgb(colores[k]);
      return '<div class="tarjeta plana mb-1" data-campo="' + k + '">' +
        '<div class="fila envuelve entre"><div class="fila" style="gap:12px"><span class="muestra-color" id="muestra_' + k + '" style="background:' + colores[k] + '"></span>' +
        '<div><strong>' + U.esc(titulo) + '</strong><br><small class="sec">' + U.esc(ayuda) + '</small></div></div>' +
        '<div class="fila envuelve" style="gap:6px">' +
        '<input type="color" class="campo" style="width:52px;padding:4px;min-height:42px" data-color="' + k + '" value="' + colores[k] + '" title="Selector visual">' +
        '<label class="pequeno sec">R</label><input type="number" class="campo input-rgb" min="0" max="255" data-rgb="r" data-k="' + k + '" value="' + rgb.r + '">' +
        '<label class="pequeno sec">G</label><input type="number" class="campo input-rgb" min="0" max="255" data-rgb="g" data-k="' + k + '" value="' + rgb.g + '">' +
        '<label class="pequeno sec">B</label><input type="number" class="campo input-rgb" min="0" max="255" data-rgb="b" data-k="' + k + '" value="' + rgb.b + '">' +
        '<span class="pequeno sec" id="hex_' + k + '" style="width:66px">' + colores[k].toUpperCase() + '</span>' +
        '</div></div></div>';
    }).join('');

    cont.addEventListener('input', (e) => {
      const t = e.target;
      if (t.dataset.color) {
        colores[t.dataset.color] = t.value.toUpperCase();
      } else if (t.dataset.rgb) {
        const k = t.dataset.k; const rgb = ACX.val.hexARgb(colores[k]);
        rgb[t.dataset.rgb] = Math.max(0, Math.min(255, Number(t.value) || 0));
        colores[k] = ACX.val.rgbAHex(rgb.r, rgb.g, rgb.b);
      } else return;
      sincronizarUI(t.dataset.color || t.dataset.k);
      ACX.aplicarTema(colores);
      revisarContraste();
    });

    U.qs('#btn-academia').classList.toggle('oculto', !admin);
    U.qs('#btn-guardar').addEventListener('click', guardarTema);
    U.qs('#btn-mi-cuenta').addEventListener('click', aplicarMiCuenta);
    U.qs('#btn-academia').addEventListener('click', aplicarAcademia);
    U.qs('#btn-restablecer').addEventListener('click', restablecer);
    pintarTemas();
    revisarContraste();
    window.addEventListener('acx:sync', U.debounce(pintarTemas, 500));
  }

  function sincronizarUI(k) {
    if (!k) return;
    const c = colores[k];
    const rgb = ACX.val.hexARgb(c);
    const sel = U.qs('[data-color="' + k + '"]'); if (sel && sel.value.toUpperCase() !== c) sel.value = c;
    ['r', 'g', 'b'].forEach((ch) => { const el = U.qs('[data-rgb="' + ch + '"][data-k="' + k + '"]'); if (el && Number(el.value) !== rgb[ch]) el.value = rgb[ch]; });
    const hex = U.qs('#hex_' + k); if (hex) hex.textContent = c.toUpperCase();
    const m = U.qs('#muestra_' + k); if (m) m.style.background = c;
    const campo = U.qs('[data-campo="' + k + '"]'); if (campo) campo.style.borderColor = c;
  }

  function revisarContraste() {
    const avisos = [];
    const c = colores;
    if (ACX.val.contraste(c.texto, c.fondo) < 4.5) avisos.push('Texto sobre fondo: contraste bajo (' + ACX.val.contraste(c.texto, c.fondo).toFixed(1) + ':1, se recomienda 4.5:1).');
    if (ACX.val.contraste(c.texto, c.tarjeta) < 4.5) avisos.push('Texto sobre tarjetas: contraste bajo (' + ACX.val.contraste(c.texto, c.tarjeta).toFixed(1) + ':1).');
    if (ACX.val.contraste(c.fondo, c.principal) < 3) avisos.push('Botones principales: el texto del botón usa el color de fondo. Contraste bajo (' + ACX.val.contraste(c.fondo, c.principal).toFixed(1) + ':1).');
    if (ACX.val.contraste(c.texto, c.tarjeta) >= 4.5 && ACX.val.contraste(c.secundario, c.tarjeta) < 3) avisos.push('Texto secundario sobre tarjetas: contraste bajo.');
    const el = U.qs('#ap-contraste');
    if (!avisos.length) { el.innerHTML = '<div class="alerta alerta-exito" style="margin:0">✓ Contraste correcto entre texto, fondo y tarjetas.</div>'; }
    else { el.innerHTML = '<div class="alerta alerta-aviso" style="margin:0"><strong>Aviso de contraste bajo</strong><br>' + avisos.map((a) => '• ' + U.esc(a)).join('<br>') + '</div>'; }
  }

  function validarCambios() {
    const dif = JSON.stringify(colores) !== JSON.stringify(guardado);
    if (dif) {
      // Si el usuario navega sin guardar, se queda la vista previa hasta recargar
      ACX.aplicarTema(colores);
    }
    return dif;
  }

  async function guardarTema() {
    const nombre = await U.pedirTexto({ titulo: 'Guardar tema', etiqueta: 'Nombre del tema', valor: '', requerido: true, placeHolder: 'Ej.: Tema oscuro principal' });
    if (!nombre) return;
    const p = ACX.auth.perfil() || {};
    const admin = ACX.permisos.esAdmin();
    ACX.store.put('temas', {
      id: U.uuid(), nombre, colores: Object.assign({}, colores), alcance: admin ? 'academia' : 'cuenta',
      creado_por: p.id, creado_por_nombre: p.nombre
    }, 'upsert');
    ACX.auditoria.registrar({ modulo: 'apariencia', accion: 'guardar_tema', detalle: 'Se guardó el tema "' + nombre + '"' });
    U.toast('Tema guardado: ' + nombre);
    pintarTemas();
  }

  async function aplicarMiCuenta() {
    const p = ACX.auth.perfil(); if (!p) return;
    ACX.store.put('perfiles', { id: p.id, tema_personal: Object.assign({}, colores) }, 'patch');
    guardado = Object.assign({}, colores);
    ACX.guardarTemaAplicado(colores);
    ACX.auditoria.registrar({ modulo: 'apariencia', accion: 'aplicar_tema', detalle: 'Se aplicó un tema solo a la cuenta ' + (p.usuario || p.nombre) });
    U.toast('Tema aplicado solo a tu cuenta');
  }

  async function aplicarAcademia() {
    if (!ACX.permisos.esAdmin()) return;
    const ok = await U.confirmar({ titulo: 'Aplicar a toda la academia', mensaje: 'Los colores se aplicarán a todos los usuarios y se restablecerá el tema personal de cada cuenta.' });
    if (!ok) return;
    ACX.store.setConfig('tema_academia', Object.assign({}, colores));
    const p = ACX.auth.perfil();
    if (p) ACX.store.put('perfiles', { id: p.id, tema_personal: null }, 'patch');
    guardado = Object.assign({}, colores);
    ACX.guardarTemaAplicado(colores);
    ACX.auditoria.registrar({ modulo: 'apariencia', accion: 'aplicar_tema', detalle: 'Se aplicó el tema a toda la academia' });
    U.toast('Tema aplicado a toda la academia');
  }

  async function restablecer() {
    const ok = await U.confirmar({ titulo: 'Restablecer colores', mensaje: 'Se vuelve al tema original: fondo #000000 y blanco #FFFFFF.' });
    if (!ok) return;
    colores = Object.assign({}, ACX.TEMA_DEFECTO);
    guardado = Object.assign({}, colores);
    CAMPOS.forEach(([k]) => sincronizarUI(k));
    ACX.aplicarTema(colores);
    ACX.guardarTemaAplicado(colores);
    const p = ACX.auth.perfil();
    if (ACX.permisos.esAdmin()) ACX.store.setConfig('tema_academia', Object.assign({}, ACX.TEMA_DEFECTO));
    if (p) ACX.store.put('perfiles', { id: p.id, tema_personal: Object.assign({}, ACX.TEMA_DEFECTO) }, 'patch');
    ACX.auditoria.registrar({ modulo: 'apariencia', accion: 'aplicar_tema', detalle: 'Se restablecieron los colores originales (#000000 / #FFFFFF)' });
    revisarContraste();
    U.toast('Colores originales restablecidos');
  }

  function pintarTemas() {
    const cont = U.qs('#ap-temas'); if (!cont) return;
    const temas = ACX.store.tabla('temas').slice().sort((a, b) => String(b.creado_el).localeCompare(String(a.creado_el)));
    if (!temas.length) { cont.innerHTML = '<p class="sec">Aún no hay temas guardados. Ajusta los colores y pulsa "Guardar tema".</p>'; return; }
    cont.innerHTML = '<div class="rejilla rejilla-2">' + temas.map((t) => {
      const c = Object.assign({}, ACX.TEMA_DEFECTO, t.colores || {});
      return '<div class="tarjeta plana"><div class="fila entre"><div><strong>' + U.esc(t.nombre) + '</strong><br><small class="sec">' + (t.alcance === 'academia' ? 'Academia' : 'Cuenta') + ' · ' + U.esc(t.creado_por_nombre || '') + ' · ' + U.esc(U.fecha(t.creado_el)) + '</small></div>' +
        '<div class="fila" style="gap:4px">' + ['fondo', 'principal', 'tarjeta', 'secundario'].map((k) => '<span class="muestra-color" style="width:22px;height:22px;border-radius:50%;background:' + c[k] + '"></span>').join('') + '</div></div>' +
        '<div class="barra-acciones mt-1"><button class="btn btn-secundario btn-pequeno" data-usar="' + t.id + '">Usar tema</button></div></div>';
    }).join('') + '</div>';
    U.qsa('[data-usar]', cont).forEach((b) => b.addEventListener('click', () => {
      const t = ACX.store.get('temas', b.dataset.usar); if (!t) return;
      colores = Object.assign({}, ACX.TEMA_DEFECTO, t.colores || {});
      CAMPOS.forEach(([k]) => sincronizarUI(k));
      ACX.aplicarTema(colores);
      revisarContraste();
      U.toast('Tema cargado. Pulsa "Aplicar solo a mi cuenta" o "Aplicar a toda la academia" para guardarlo.');
    }));
  }

  // Aplica el tema que corresponde al usuario (tema personal > tema de academia > original)
  ACX.temaSegunDatos = function () {
    try {
      if (!ACX.auth || !ACX.auth.sesion()) return;
      const p = ACX.auth.perfil() || {};
      const academia = ACX.store.config('tema_academia', null);
      const t = p.tema_personal || academia;
      if (t) ACX.guardarTemaAplicado(t);
    } catch (e) { /* se queda el tema local */ }
  };

  ACX.apariencia = { iniciar, CAMPOS };
})(window.ACX);
