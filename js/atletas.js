// AcademyX · Atletas: listado, búsqueda, ficha, pausas, duplicados y categoría
(function (ACX) {
  'use strict';
  const U = ACX.ui;

  const ESTADOS_DEF = ['Activa', 'Inactiva', 'Retirada', 'Suspendida temporalmente', 'En proceso de inscripción'];

  function estados() { const c = ACX.store.config('listas.estados_atleta', null); return Array.isArray(c) && c.length ? c : ESTADOS_DEF; }
  function tiposCuota() { const c = ACX.store.config('listas.tipos_cuota', null); return Array.isArray(c) && c.length ? c : ['Mensual', 'Quincenal']; }
  function categorias(activas) {
    return ACX.store.tabla('categorias').filter((c) => activas ? c.activo !== false : true).slice().sort((a, b) => (a.orden || 0) - (b.orden || 0));
  }
  function nombreCat(id) { const c = ACX.store.tabla('categorias').find((x) => String(x.id) === String(id)); return c ? c.nombre : ''; }

  function generarCodigo() {
    let max = 0;
    ACX.store.tabla('atletas').forEach((a) => {
      const m = /^PAL_(\d+)$/.exec(String(a.codigo || ''));
      if (m) max = Math.max(max, Number(m[1]));
    });
    return 'PAL_' + String(max + 1).padStart(5, '0');
  }

  function fechaCorte() { return ACX.store.config('control.fecha_corte_edad', null); }

  function categoriaSugerida(fechaNac) {
    return ACX.val.categoriaPorEdad(fechaNac, categorias(true), fechaCorte());
  }

  function duplicadosDe(atleta, lista) {
    return (lista || ACX.store.tabla('atletas')).filter((b) => String(b.id) !== String(atleta.id) && ACX.val.similares(atleta, b));
  }

  // ---------- Formulario (nueva / editar) ----------
  function abrirFormulario(atletaId, alGuardar) {
    const existente = atletaId ? ACX.store.get('atletas', atletaId) : null;
    const salud = atletaId ? (ACX.store.get('atletas_salud', atletaId) || {}) : {};
    const esAdmin = ACX.permisos.esAdmin();
    if (!esAdmin) { U.toast('Solo un administrador puede crear o editar atletas', 'error'); return; }
    const a = existente || { estado: 'En proceso de inscripción', fecha_ingreso: U.hoyISO() };
    const opt = (lista, val) => lista.map((x) => '<option value="' + U.esc(x) + '"' + (String(val || '') === String(x) ? ' selected' : '') + '>' + U.esc(x) + '</option>').join('');
    const catOpciones = '<option value="">Automática por edad</option>' + categorias(false).map((c) => '<option value="' + c.id + '"' + (String(a.categoria_id || '') === String(c.id) ? ' selected' : '') + '>' + U.esc(c.nombre) + (c.edad_min != null ? ' (' + c.edad_min + '–' + c.edad_max + ')' : '') + '</option>').join('');
    const html =
      '<div id="form-atleta">' +
      '<div class="alerta alerta-aviso oculto" id="aviso-dup"></div>' +
      '<h3 class="mb-1">Datos personales</h3><div class="rejilla-campos">' +
      campo('nombres', 'Nombres *', a.nombres) + campo('apellidos', 'Apellidos', a.apellidos) +
      campoSel('genero', 'Género', ['', 'Femenino', 'Masculino', 'Otro'], a.genero) +
      campo('fecha_nacimiento', 'Fecha de nacimiento', a.fecha_nacimiento, 'date') +
      campo('telefono', 'Teléfono', a.telefono, 'tel') + campo('residencia', 'Residencia / dirección', a.residencia) +
      campo('fecha_ingreso', 'Fecha de ingreso', a.fecha_ingreso, 'date') +
      campoSel('estado', 'Estado', estados(), a.estado) +
      campoSel('tipo_cuota', 'Tipo de cuota', ['', 'Por definir', 'Mensual', 'Quincenal'], a.tipo_cuota) +
      campoSel('categoria_id', 'Categoría', [], null, catOpciones) +
      '<div class="campo-grupo ancho"><label>Observaciones</label><textarea class="campo" id="f_observaciones">' + U.esc(a.observaciones || '') + '</textarea></div>' +
      '</div>' +
      '<h3 class="mb-1 mt-2">Familia y contactos</h3><div class="rejilla-campos">' +
      campo('nombre_padre', 'Nombre del padre', a.nombre_padre) + campo('telefono_padre', 'Teléfono del padre', a.telefono_padre, 'tel') +
      campo('nombre_madre', 'Nombre de la madre', a.nombre_madre) + campo('telefono_madre', 'Teléfono de la madre', a.telefono_madre, 'tel') +
      campo('nombre_tutor', 'Nombre del tutor', a.nombre_tutor) + campo('telefono_tutor', 'Teléfono del tutor', a.telefono_tutor, 'tel') +
      campoSel('contacto_cobro', 'Contacto de cobro', ['', 'Padre', 'Madre', 'Abuela', 'Abuelo', 'Él/Ella', 'Otro responsable'], a.contacto_cobro) +
      campo('contacto_cobro_nombre', 'Nombre del contacto de cobro', a.contacto_cobro_nombre) + campo('contacto_cobro_telefono', 'Teléfono del contacto de cobro', a.contacto_cobro_telefono, 'tel') +
      '</div>' +
      '<h3 class="mb-1 mt-2">Uniforme y deportivo</h3><div class="rejilla-campos">' +
      campo('sueter_nombre', 'Nombre en el suéter', a.sueter_nombre) + campo('talla', 'Talla', a.talla) +
      campo('dorsal', 'Número de dorsal', a.dorsal) + campo('sueter_precio', 'Precio del suéter', a.sueter_precio, 'number') +
      '<div class="campo-grupo"><label class="check"><input type="checkbox" id="f_sueter_pagado"' + (a.sueter_pagado ? ' checked' : '') + '> Suéter pagado</label></div>' +
      campo('restriccion_lesion', 'Restricción deportiva o lesión', a.restriccion_lesion) +
      '</div>' +
      '<h3 class="mb-1 mt-2">Salud <small>(solo administradores)</small></h3><div class="rejilla-campos">' +
      campo('cedula', 'Cédula', salud.cedula) + campo('tipo_sangre', 'Tipo de sangre', salud.tipo_sangre) + campo('talla_salud', 'Talla (salud)', salud.talla) +
      campo('enfermedad', 'Enfermedad / condición', salud.enfermedad) + campo('operacion', 'Operación', salud.operacion) +
      campo('seguro_vida', 'Seguro de vida', salud.seguro_vida) +
      '<div class="campo-grupo ancho"><label>Notas de salud</label><textarea class="campo" id="f_salud_notas">' + U.esc(salud.notas || '') + '</textarea></div>' +
      '</div></div>';

    const m = U.modal({
      titulo: existente ? 'Editar atleta' : 'Nueva atleta', html, ancha: true,
      pie: [
        { texto: 'Cancelar', clase: 'btn-secundario' },
        { texto: existente ? 'Guardar cambios' : 'Guardar atleta', clase: 'btn-primario', onClick: async (fondo) => {
          const g = (id) => { const el = U.qs('#f_' + id, fondo); return el ? el.value.trim() : ''; };
          const datos = {
            nombres: g('nombres'), apellidos: g('apellidos'), genero: g('genero') || null,
            fecha_nacimiento: g('fecha_nacimiento') || null, telefono: g('telefono') || null, residencia: g('residencia') || null,
            fecha_ingreso: g('fecha_ingreso') || null, estado: g('estado') || 'En proceso de inscripción',
            tipo_cuota: g('tipo_cuota') || null, observaciones: g('observaciones') || null,
            nombre_padre: g('nombre_padre') || null, telefono_padre: g('telefono_padre') || null,
            nombre_madre: g('nombre_madre') || null, telefono_madre: g('telefono_madre') || null,
            nombre_tutor: g('nombre_tutor') || null, telefono_tutor: g('telefono_tutor') || null,
            contacto_cobro: g('contacto_cobro') || null, contacto_cobro_nombre: g('contacto_cobro_nombre') || null,
            contacto_cobro_telefono: g('contacto_cobro_telefono') || null,
            sueter_nombre: g('sueter_nombre') || null, talla: g('talla') || null, dorsal: g('dorsal') || null,
            sueter_precio: g('sueter_precio') ? Number(g('sueter_precio')) : null,
            sueter_pagado: U.qs('#f_sueter_pagado', fondo).checked,
            restriccion_lesion: g('restriccion_lesion') || null
          };
          const errores = ACX.val.validarAtleta(datos);
          if (Object.keys(errores).length) { U.toast(Object.values(errores)[0], 'error'); return false; }
          // Categoría
          const catElegida = g('categoria_id');
          const sug = categoriaSugerida(datos.fecha_nacimiento);
          datos.categoria_automatica = sug.categoria ? sug.categoria.nombre : null;
          if (catElegida) { datos.categoria_id = catElegida; datos.categoria_manual = true; }
          else { datos.categoria_id = sug.categoria ? sug.categoria.id : null; datos.categoria_manual = false; }
          const p = ACX.auth.perfil();
          datos.actualizado_por = p.id; datos.actualizado_por_nombre = p.nombre;

          const saludDatos = {
            atleta_id: null,
            cedula: g('cedula') || null, tipo_sangre: g('tipo_sangre') || null, talla: g('talla_salud') || null,
            enfermedad: g('enfermedad') || null, operacion: g('operacion') || null, seguro_vida: g('seguro_vida') || null,
            notas: g('salud_notas') || null, actualizado_por_nombre: p.nombre
          };
          const tieneSalud = ['cedula', 'tipo_sangre', 'talla', 'enfermedad', 'operacion', 'seguro_vida', 'notas'].some((k) => saludDatos[k]);

          // Aviso de duplicado si de verdad se parece
          const dup = duplicadosDe(Object.assign({ id: existente ? existente.id : 'nuevo', nombres: datos.nombres, apellidos: datos.apellidos, fecha_nacimiento: datos.fecha_nacimiento }, atletaId ? { id: atletaId } : {}));
          if (!existente && dup.length) {
            const ok = await U.confirmar({ titulo: 'Posible duplicada', mensaje: 'Ya existe ' + dup.map((d) => d.nombres + ' ' + (d.apellidos || '') + ' (' + d.codigo + ')').join(', ') + '. ¿Deseas guardar de todos modos?', textoSi: 'Guardar igual', textoNo: 'Revisar' });
            if (!ok) return false;
          }

          let fila, anterior = null;
          if (existente) {
            anterior = Object.assign({}, existente);
            fila = Object.assign({}, existente, datos, { id: existente.id, codigo: existente.codigo });
          } else {
            fila = Object.assign({ codigo: generarCodigo(), creado_por: p.id, creado_por_nombre: p.nombre }, datos);
          }
          ACX.store.put('atletas', fila);
          if (tieneSalud) { saludDatos.atleta_id = fila.id; ACX.store.put('atletas_salud', saludDatos); }
          ACX.auditoria.registrar({ modulo: 'atletas', registro_id: fila.id, accion: existente ? 'modificar' : 'crear', detalle: (existente ? 'Se editó la ficha de ' : 'Se creó la atleta ') + fila.nombres + ' ' + (fila.apellidos || '') + ' (' + fila.codigo + ')', anterior: anterior ? { nombres: anterior.nombres, estado: anterior.estado, categoria_id: anterior.categoria_id } : null, nuevo: { nombres: fila.nombres, estado: fila.estado, categoria_id: fila.categoria_id } });
          if (tieneSalud) ACX.auditoria.registrar({ modulo: 'salud', registro_id: fila.id, accion: existente ? 'modificar' : 'crear', detalle: 'Datos de salud de ' + fila.codigo, sensible: true });
          U.toast(existente ? 'Atleta actualizada' : 'Atleta creada: ' + fila.codigo);
          if (alGuardar) alGuardar(fila);
          return true;
        } }
      ]
    });
    const fondo = m.el;
    const inpNom = U.qs('#f_nombres', fondo), inpApe = U.qs('#f_apellidos', fondo), inpNac = U.qs('#f_fecha_nacimiento', fondo), inpTele = U.qs('#f_telefono', fondo);
    const aviso = U.qs('#aviso-dup', fondo);
    const revisar = () => {
      const tmp = { id: existente ? existente.id : 'nuevo', nombres: inpNom.value, apellidos: inpApe.value, fecha_nacimiento: inpNac.value };
      if (inpNom.value.trim().length < 2) { aviso.classList.add('oculto'); return; }
      const d = duplicadosDe(tmp);
      if (d.length) { aviso.innerHTML = '⚠ Posible atleta existente: ' + U.esc(d.map((x) => x.nombres + ' ' + (x.apellidos || '') + ' (' + x.codigo + ')').join(', ')); aviso.classList.remove('oculto'); }
      else aviso.classList.add('oculto');
    };
    inpNom.addEventListener('input', U.debounce(revisar, 250));
    inpApe.addEventListener('input', U.debounce(revisar, 250));
    // Sugerencia de categoría al elegir fecha de nacimiento
    inpNac.addEventListener('change', () => {
      const sug = categoriaSugerida(inpNac.value);
      const selCat = U.qs('#f_categoria_id', fondo);
      if (sug.categoria && selCat && !selCat.value) U.toast('Edad: ' + sug.edad + ' años → categoría ' + sug.categoria.nombre);
    });
  }

  function campo(id, etiqueta, valor, tipo) {
    return '<div class="campo-grupo"><label for="f_' + id + '">' + U.esc(etiqueta) + '</label><input class="campo" id="f_' + id + '" type="' + (tipo || 'text') + '" value="' + U.esc(valor === null || valor === undefined ? '' : valor) + '"></div>';
  }
  function campoSel(id, etiqueta, opciones, valor, htmlCustom) {
    const inner = htmlCustom !== undefined ? htmlCustom : opciones.map((x) => '<option value="' + U.esc(x) + '"' + (String(valor || '') === String(x) ? ' selected' : '') + '>' + U.esc(x || 'Por definir') + '</option>').join('');
    return '<div class="campo-grupo"><label for="f_' + id + '">' + U.esc(etiqueta) + '</label><select class="campo" id="f_' + id + '">' + inner + '</select></div>';
  }

  // ---------- Listado ----------
  function iniciarLista() {
    const cont = U.qs('#atletas-lista');
    const resumen = U.qs('#atletas-resumen');
    const q = U.qs('#f-buscar'), fCat = U.qs('#f-categoria'), fEst = U.qs('#f-estado'), fOrden = U.qs('#f-orden');
    fCat.innerHTML = '<option value="">Todas las categorías</option>' + categorias(false).map((c) => '<option value="' + c.id + '">' + U.esc(c.nombre) + '</option>').join('');
    fEst.innerHTML = '<option value="">Todos los estados</option>' + estados().map((e) => '<option value="' + U.esc(e) + '">' + U.esc(e) + '</option>').join('');
    const btnNueva = U.qs('#btn-nueva');
    if (!ACX.permisos.esAdmin()) btnNueva.classList.add('oculto');
    btnNueva.addEventListener('click', () => abrirFormulario(null, () => pintar()));

    let soloDup = false, soloInc = false;
    const chipDup = U.qs('#chip-dup'), chipInc = U.qs('#chip-inc');
    chipDup.addEventListener('click', () => { soloDup = !soloDup; chipDup.classList.toggle('btn-primario', soloDup); chipDup.classList.toggle('btn-secundario', !soloDup); pintar(); });
    chipInc.addEventListener('click', () => { soloInc = !soloInc; chipInc.classList.toggle('btn-primario', soloInc); chipInc.classList.toggle('btn-secundario', !soloInc); pintar(); });

    function todos() {
      return ACX.store.tabla('atletas').filter((a) => ACX.permisos.puedeVerAtleta(a));
    }
    function pintar() {
      const lista = todos();
      const cats = categorias(false);
      const catNom = (id) => (cats.find((c) => String(c.id) === String(id)) || {}).nombre || 'Sin categoría';
      const conteo = {};
      estados().forEach((e) => conteo[e] = 0);
      lista.forEach((a) => { conteo[a.estado] = (conteo[a.estado] || 0) + 1; });
      resumen.innerHTML = '<div class="tarjeta plana"><div class="etiqueta">Total</div><div class="valor">' + lista.length + '</div></div>' +
        '<div class="tarjeta plana"><div class="etiqueta">Activas</div><div class="valor">' + (conteo['Activa'] || 0) + '</div></div>' +
        '<div class="tarjeta plana"><div class="etiqueta">Inactivas / retiradas</div><div class="valor">' + ((conteo['Inactiva'] || 0) + (conteo['Retirada'] || 0)) + '</div></div>' +
        '<div class="tarjeta plana"><div class="etiqueta">En inscripción / suspendidas</div><div class="valor">' + ((conteo['En proceso de inscripción'] || 0) + (conteo['Suspendida temporalmente'] || 0)) + '</div></div>';

      const texto = U.normalizar(q.value);
      let filtradas = lista.filter((a) => {
        if (texto && !U.normalizar([a.nombres, a.apellidos, a.codigo].join(' ')).includes(texto)) return false;
        if (fCat.value && String(a.categoria_id) !== fCat.value) return false;
        if (fEst.value && a.estado !== fEst.value) return false;
        return true;
      });
      if (soloInc) filtradas = filtradas.filter((a) => !a.fecha_nacimiento || !a.telefono || !a.categoria_id);
      // Posibles duplicadas pendientes
      const dupPend = ACX.store.tabla('atletas_duplicados').filter((d) => d.estado === 'pendiente');
      if (soloDup) {
        const ids = new Set();
        dupPend.forEach((d) => { ids.add(String(d.atleta_a)); ids.add(String(d.atleta_b)); });
        // Además, detectar al vuelo entre atletas sin decisión
        const descartadas = new Set(ACX.store.tabla('atletas_duplicados').filter((d) => d.estado === 'distintas').map((d) => [d.atleta_a, d.atleta_b].sort().join('|')));
        const act = lista.filter((a) => ACX.permisos.puedeVerAtleta(a));
        const pares = [];
        for (let i = 0; i < act.length; i++) for (let j = i + 1; j < act.length; j++) {
          if (ACX.val.similares(act[i], act[j]) && !descartadas.has([act[i].id, act[j].id].sort().join('|'))) { ids.add(String(act[i].id)); ids.add(String(act[j].id)); }
        }
        filtradas = filtradas.filter((a) => ids.has(String(a.id)));
      }
      const ord = fOrden.value;
      filtradas.sort((a, b) => {
        if (ord === 'codigo') return String(a.codigo).localeCompare(String(b.codigo));
        if (ord === 'categoria') return catNom(a.categoria_id).localeCompare(catNom(b.categoria_id)) || String(a.nombres).localeCompare(String(b.nombres));
        if (ord === 'ingreso') return String(b.fecha_ingreso || '').localeCompare(String(a.fecha_ingreso || ''));
        return U.normalizar((a.nombres || '') + ' ' + (a.apellidos || '')).localeCompare(U.normalizar((b.nombres || '') + ' ' + (b.apellidos || '')));
      });

      const dupCount = (() => {
        const descartadas = new Set(ACX.store.tabla('atletas_duplicados').filter((d) => d.estado === 'distintas').map((d) => [d.atleta_a, d.atleta_b].sort().join('|')));
        const act = todos(); const ids = new Set();
        for (let i = 0; i < act.length; i++) for (let j = i + 1; j < act.length; j++) if (ACX.val.similares(act[i], act[j]) && !descartadas.has([act[i].id, act[j].id].sort().join('|'))) { ids.add(act[i].id); ids.add(act[j].id); }
        return ids.size;
      })();
      chipDup.textContent = 'Posibles duplicadas' + (dupCount ? ' (' + dupCount + ')' : '');
      chipDup.classList.toggle('oculto', !ACX.permisos.esAdmin());

      if (!filtradas.length) {
        cont.innerHTML = '<div class="vacio"><div class="icono">◎</div><h3>' + (lista.length ? 'Sin resultados con ese filtro' : 'Aún no hay atletas') + '</h3><p>' + (lista.length ? 'Prueba con otro texto o quita filtros.' : 'Cuando registres la primera atleta verás aquí su ficha y su código PAL.') + '</p>' + (!lista.length && ACX.permisos.esAdmin() ? '<button class="btn btn-primario" onclick="ACX.atletas.abrirFormulario()">+ Nueva atleta</button>' : '') + '</div>';
        return;
      }
      cont.innerHTML = '<div class="lista-filas">' + filtradas.map((a) => {
        const nombre = (a.nombres || '') + ' ' + (a.apellidos || '');
        const incompleto = !a.fecha_nacimiento || !a.telefono || !a.categoria_id;
        const badgeEst = a.estado === 'Activa' ? 'exito' : (a.estado === 'Inactiva' ? 'neutro' : (a.estado === 'Retirada' ? 'peligro' : 'aviso'));
        const fotoFila = U.fotoSegura(a.foto);
        return '<div class="fila-item clic" data-id="' + a.id + '"><span class="avatar">' + (fotoFila ? '<img src="' + U.esc(fotoFila) + '" alt="">' : U.esc(U.iniciales(nombre))) + '</span>' +
          '<div class="crece"><strong>' + U.esc(nombre.trim() || 'Sin nombre') + '</strong>' + (incompleto ? ' ' + U.badge('datos incompletos', 'aviso') : '') +
          '<br><small>' + U.esc(a.codigo) + ' · ' + U.esc(catNom(a.categoria_id)) + (a.dorsal ? ' · #' + U.esc(a.dorsal) : '') + (a.telefono ? ' · ' + U.esc(a.telefono) : '') + '</small></div>' +
          '<div class="texto-derecha">' + U.badge(a.estado, badgeEst) + (a.tipo_cuota ? '<br><small>' + U.esc(a.tipo_cuota) + '</small>' : '') + '</div>' +
          '<button class="btn-icono" data-menu="' + a.id + '" title="Acciones" aria-label="Acciones">⋯</button></div>';
      }).join('') + '</div>';

      U.qsa('.fila-item', cont).forEach((el) => el.addEventListener('click', (e) => {
        if (e.target.closest('[data-menu]')) return;
        location.href = 'ficha-atleta.html?id=' + encodeURIComponent(el.dataset.id);
      }));
      U.qsa('[data-menu]', cont).forEach((btn) => btn.addEventListener('click', (e) => { e.stopPropagation(); menuRapido(btn.dataset.menu); }));
    }

    function menuRapido(id) {
      const a = ACX.store.get('atletas', id); if (!a) return;
      const nombre = a.nombres + ' ' + (a.apellidos || '');
      const tel = a.contacto_cobro_telefono || a.telefono || a.telefono_padre || a.telefono_madre || '';
      U.modal({
        titulo: nombre, html:
          '<div class="lista-filas">' +
          '<a class="fila-item clic" href="ficha-atleta.html?id=' + a.id + '"><span>◎</span><strong>Ver ficha</strong></a>' +
          (tel ? '<a class="fila-item clic" href="https://wa.me/' + U.esc(String(tel).replace(/[^0-9]/g, '')) + '" target="_blank" rel="noopener"><span>✆</span><strong>WhatsApp</strong></a>' : '') +
          (ACX.permisos.esAdmin() ? '<button class="fila-item clic" id="mr-editar"><span>✎</span><strong>Editar datos</strong></button>' : '') +
          '</div>'
      });
      const ed = U.qs('#mr-editar'); if (ed) ed.addEventListener('click', () => { U.qsa('.modal-fondo').forEach((m) => m.remove()); abrirFormulario(id, () => pintar()); });
    }

    [q, fCat, fEst, fOrden].forEach((el) => { el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', U.debounce(pintar, el.tagName === 'INPUT' ? 150 : 0)); });
    window.addEventListener('acx:sync', U.debounce(pintar, 350));
    pintar();
    if (new URLSearchParams(location.search).get('nueva') === '1' && ACX.permisos.esAdmin()) abrirFormulario(null, () => pintar());
  }

  // ---------- Ficha ----------
  function iniciarFicha() {
    const id = new URLSearchParams(location.search).get('id');
    const cont = U.qs('#ficha-contenido');
    if (!id) { cont.innerHTML = '<div class="vacio"><h3>Atleta no indicada</h3><a class="btn btn-primario" href="atletas.html">Volver a Atletas</a></div>'; return; }
    let tab = 'datos', sensiblesVisibles = false;

    function pintar() {
      const a = ACX.store.get('atletas', id);
      if (!a) { cont.innerHTML = '<div class="vacio"><h3>No se encontró la atleta</h3><p>Puede que se haya borrado o que no tengas acceso a su categoría.</p><a class="btn btn-primario" href="atletas.html">Volver a Atletas</a></div>'; return; }
      if (!ACX.permisos.puedeVerAtleta(a)) { location.replace('atletas.html'); return; }
      const admin = ACX.permisos.esAdmin();
      const salud = ACX.store.get('atletas_salud', id) || {};
      const cats = categorias(false);
      const cat = cats.find((c) => String(c.id) === String(a.categoria_id));
      const nombre = (a.nombres || '') + ' ' + (a.apellidos || '');
      const edad = ACX.val.edad(a.fecha_nacimiento, fechaCorte());
      const sug = categoriaSugerida(a.fecha_nacimiento);
      const pausas = ACX.store.tabla('atletas_pausas').filter((x) => String(x.atleta_id) === String(a.id));
      const audit = ACX.store.tabla('auditoria').filter((x) => String(x.registro_id) === String(a.id)).sort((x, y) => String(y.fecha).localeCompare(String(x.fecha))).slice(0, 30);
      const badgeEst = a.estado === 'Activa' ? 'exito' : (a.estado === 'Retirada' ? 'peligro' : 'aviso');
      const dorsalRepetido = a.dorsal && ACX.store.tabla('atletas').some((x) => x.id !== a.id && String(x.dorsal) === String(a.dorsal) && String(x.categoria_id) === String(a.categoria_id) && x.estado !== 'Retirada');

      const dosCol = (pares) => '<div class="rejilla rejilla-2">' + pares.map(([k, v]) => '<div class="dato"><span class="k">' + U.esc(k) + '</span><span>' + (v === '' || v === null || v === undefined ? '<span class="sec">Por definir</span>' : v) + '</span></div>').join('') + '</div>';

      let html = '<div class="tarjeta mb-2"><div class="fila envuelve" style="gap:16px">' +
        (U.fotoSegura(a.foto) ? '<img class="foto-atleta" src="' + U.esc(U.fotoSegura(a.foto)) + '" alt="Foto">' : '<span class="avatar grande">' + U.esc(U.iniciales(nombre)) + '</span>') +
        '<div class="crece"><h1 style="font-size:1.45rem">' + U.esc(nombre.trim()) + '</h1>' +
        '<div class="fila envuelve" style="gap:8px"><span class="badge badge-principal">' + U.esc(a.codigo) + '</span>' + U.badge(cat ? cat.nombre : 'Sin categoría', 'neutro') + U.badge(a.estado, badgeEst) +
        (a.categoria_manual ? U.badge('categoría manual', 'aviso') : '') + (dorsalRepetido ? U.badge('dorsal repetido', 'peligro') : '') + '</div>' +
        (edad !== null ? '<small class="mt-1" style="display:block">' + edad + ' años' + (sug.categoria ? ' · categoría por edad: ' + U.esc(sug.categoria.nombre) : '') + '</small>' : '') +
        '</div>' +
        '<div class="barra-acciones">' +
        (admin ? '<button class="btn btn-primario btn-pequeno" id="fb-editar">✎ Editar</button>' : '') +
        (admin ? '<button class="btn btn-secundario btn-pequeno" id="fb-estado">Estado</button>' : '') +
        '<button class="btn btn-secundario btn-pequeno" id="fb-imprimir">⎙ PDF</button>' +
        '<a class="btn btn-secundario btn-pequeno" href="atletas.html">← Atletas</a>' +
        '</div></div></div>';

      const tabs = [['datos', 'Datos personales'], ['salud', 'Salud'], ['familia', 'Familia y contactos'], ['uniforme', 'Uniforme'], ['cuotas', 'Cuotas y pagos'], ['becas', 'Becas'], ['deportivo', 'Deportivo'], ['historial', 'Historial']];
      html += '<div class="pestanas">' + tabs.map(([k, t]) => '<button class="pestana' + (tab === k ? ' activa' : '') + '" data-tab="' + k + '">' + U.esc(t) + '</button>').join('') + '</div><div id="ficha-tab" class="tarjeta">';

      if (tab === 'datos') {
        html += dosCol([
          ['Nombres', U.esc(a.nombres || '')], ['Apellidos', U.esc(a.apellidos || '')],
          ['Género', U.esc(a.genero || '')], ['Fecha de nacimiento', U.esc(U.fecha(a.fecha_nacimiento))],
          ['Edad', edad !== null ? edad + ' años' : ''], ['Categoría actual', U.esc(cat ? cat.nombre : '')],
          ['Categoría automática por edad', U.esc(a.categoria_automatica || (sug.categoria ? sug.categoria.nombre : ''))],
          ['Cambio manual de categoría', a.categoria_manual ? 'Sí' + (a.categoria_motivo ? ' · Motivo: ' + U.esc(a.categoria_motivo) : '') + (a.categoria_autorizo ? ' · Autorizó: ' + U.esc(a.categoria_autorizo) : '') + (a.categoria_fecha ? ' · ' + U.esc(U.fecha(a.categoria_fecha)) : '') : 'No'],
          ['Teléfono', U.esc(a.telefono || '')], ['Residencia', U.esc(a.residencia || '')],
          ['Fecha de ingreso', U.esc(U.fecha(a.fecha_ingreso))], ['Tipo de cuota', U.esc(a.tipo_cuota || '')],
          ['Estado', U.esc(a.estado || '')], ['Restricción o lesión', U.esc(a.restriccion_lesion || '')],
          ['Observaciones', U.esc(a.observaciones || '')], ['Foto', admin ? '<button class="btn btn-secundario btn-pequeno" id="fb-foto">Subir foto</button>' : '']
        ]);
        if (admin) html += '<div class="barra-acciones mt-2"><button class="btn btn-secundario btn-pequeno" id="fb-categoria">Cambiar categoría (manual)</button><button class="btn btn-secundario btn-pequeno" id="fb-pausa">Registrar pausa o baja</button></div><input type="file" id="fb-foto-input" accept="image/*" class="oculto">';
      }
      if (tab === 'salud') {
        if (!admin) { html += '<p class="sec">Solo los administradores pueden ver los datos de salud.</p>'; }
        else if (!sensiblesVisibles) {
          html += '<div class="vacio"><div class="icono">🔒</div><h3>Datos sensibles protegidos</h3><p>Cédula, tipo de sangre, enfermedades y operaciones se muestran solo cuando lo pides. Queda registro en auditoría.</p><button class="btn btn-primario" id="fb-mostrar">Mostrar datos sensibles</button></div>';
        } else {
          html += dosCol([
            ['Cédula', U.esc(salud.cedula || '')], ['Tipo de sangre', U.esc(salud.tipo_sangre || '')],
            ['Enfermedad o condición', U.esc(salud.enfermedad || '')], ['Operación', U.esc(salud.operacion || '')],
            ['Seguro de vida', U.esc(salud.seguro_vida || '')], ['Talla (salud)', U.esc(salud.talla || '')],
            ['Notas', U.esc(salud.notas || '')], ['Actualizado por', U.esc(salud.actualizado_por_nombre || '')]
          ]);
        }
      }
      if (tab === 'familia') {
        html += dosCol([
          ['Padre', U.esc([a.nombre_padre, a.telefono_padre].filter(Boolean).join(' · '))],
          ['Madre', U.esc([a.nombre_madre, a.telefono_madre].filter(Boolean).join(' · '))],
          ['Tutor', U.esc([a.nombre_tutor, a.telefono_tutor].filter(Boolean).join(' · '))],
          ['Contacto de cobro', U.esc(a.contacto_cobro || '')],
          ['Nombre del contacto de cobro', U.esc(a.contacto_cobro_nombre || '')],
          ['Teléfono del contacto de cobro', U.esc(a.contacto_cobro_telefono || '')]
        ]);
        const wa = a.contacto_cobro_telefono || a.telefono || a.telefono_padre || a.telefono_madre || '';
        if (wa) html += '<div class="mt-2"><a class="btn btn-secundario btn-pequeno" target="_blank" rel="noopener" href="https://wa.me/' + U.esc(String(wa).replace(/[^0-9]/g, '')) + '">✆ Abrir WhatsApp</a></div>';
      }
      if (tab === 'uniforme') {
        html += dosCol([
          ['Nombre en el suéter', U.esc(a.sueter_nombre || '')], ['Talla', U.esc(a.talla || '')],
          ['Número de dorsal', U.esc(a.dorsal || '') + (dorsalRepetido ? ' ' + U.badge('repetido en la categoría', 'peligro') : '')],
          ['Suéter pagado', a.sueter_pagado ? U.badge('Pagado', 'exito') : U.badge('Pendiente', 'aviso')],
          ['Precio del suéter', admin ? U.dinero(a.sueter_precio) : '']
        ]);
      }
      if (tab === 'cuotas' || tab === 'becas' || tab === 'deportivo') {
        const titulo = { cuotas: 'Cuotas y pagos', becas: 'Becas', deportivo: 'Deportivo' }[tab];
        html += '<div class="vacio"><div class="icono">◈</div><h3>' + titulo + '</h3><p>El detalle completo de ' + titulo.toLowerCase() + ' llega en ' + (tab === 'deportivo' ? 'la Etapa 4 (Deportivo)' : 'la Etapa 2 (Finanzas)') + '. La ficha ya guarda los datos base de la atleta.</p></div>';
      }
      if (tab === 'historial') {
        html += '<h3>Pausas y bajas</h3>';
        html += pausas.length ? '<div class="lista-filas mb-2">' + pausas.map((x) => '<div class="fila-item"><div class="crece"><strong>' + U.esc(x.tipo) + '</strong><br><small>' + U.esc(U.fecha(x.desde)) + ' → ' + U.esc(x.hasta ? U.fecha(x.hasta) : 'sin fin') + ' · ' + U.esc(x.motivo || '') + ' · autorizó: ' + U.esc(x.autorizo || '—') + '</small></div>' + U.badge(x.revisado ? 'Revisada' : 'Por revisar', x.revisado ? 'exito' : 'aviso') + '</div>').join('') + '</div>' : '<p class="sec mb-2">Sin pausas ni bajas registradas.</p>';
        html += '<h3 class="mt-2">Cambios de la ficha (auditoría)</h3>';
        html += audit.length ? '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Detalle</th></tr></thead><tbody>' + audit.map((m) => '<tr><td style="white-space:nowrap">' + U.esc(U.fechaHora(m.fecha)) + '</td><td>' + U.esc(m.usuario_nombre || '—') + '</td><td>' + U.esc(String(m.accion).replace(/_/g, ' ')) + '</td><td>' + U.esc(m.detalle || '') + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="sec">Sin cambios registrados.</p>';
      }
      html += '</div>';
      cont.innerHTML = html;

      // Eventos
      U.qsa('[data-tab]', cont).forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; pintar(); }));
      const ed = U.qs('#fb-editar', cont); if (ed) ed.addEventListener('click', () => abrirFormulario(id, () => pintar()));
      const be = U.qs('#fb-estado', cont); if (be) be.addEventListener('click', () => cambiarEstado(a));
      const bp = U.qs('#fb-pausa', cont); if (bp) bp.addEventListener('click', () => registrarPausa(a));
      const bc = U.qs('#fb-categoria', cont); if (bc) bc.addEventListener('click', () => cambiarCategoriaManual(a));
      const bf = U.qs('#fb-foto', cont); const fi = U.qs('#fb-foto-input', cont);
      if (bf && fi) { bf.addEventListener('click', () => fi.click()); fi.addEventListener('change', () => subirFoto(a, fi.files[0], () => pintar())); }
      const bm = U.qs('#fb-mostrar', cont); if (bm) bm.addEventListener('click', () => {
        sensiblesVisibles = true;
        ACX.auditoria.registrar({ modulo: 'salud', registro_id: a.id, accion: 'ver_sensible', detalle: 'Se mostraron los datos sensibles de ' + a.codigo, sensible: true });
        pintar();
      });
      U.qs('#fb-imprimir', cont) && U.qs('#fb-imprimir', cont).addEventListener('click', () => imprimirFicha(a, salud, admin));
    }

    function cambiarEstado(a) {
      const op = estados().map((e) => '<option' + (e === a.estado ? ' selected' : '') + '>' + U.esc(e) + '</option>').join('');
      U.modal({
        titulo: 'Cambiar estado', html: '<div class="campo-grupo"><label>Estado</label><select class="campo" id="ce-estado">' + op + '</select></div><div class="campo-grupo"><label>Motivo (opcional)</label><input class="campo" id="ce-motivo"></div>',
        pie: [{ texto: 'Cancelar' }, { texto: 'Guardar', clase: 'btn-primario', onClick: (fondo) => {
          const nuevo = U.qs('#ce-estado', fondo).value, motivo = U.qs('#ce-motivo', fondo).value.trim();
          const antes = a.estado;
          ACX.store.put('atletas', Object.assign({}, a, { estado: nuevo, actualizado_por_nombre: (ACX.auth.perfil() || {}).nombre }));
          ACX.auditoria.registrar({ modulo: 'atletas', registro_id: a.id, accion: 'cambiar_estado', detalle: 'Estado de ' + a.codigo + ': ' + antes + ' → ' + nuevo, anterior: { estado: antes }, nuevo: { estado: nuevo }, motivo: motivo || null });
          U.toast('Estado actualizado'); pintar();
        } }]
      });
    }

    function registrarPausa(a) {
      const tipos = ACX.store.config('listas.tipos_pausa', null) || ['Retiro o baja', 'Suspensión temporal', 'Pausa por lesión', 'Pausa por estudios o viaje', 'Otra'];
      U.modal({
        titulo: 'Registrar pausa o baja',
        html: '<div class="campo-grupo"><label>Tipo</label><select class="campo" id="pb-tipo">' + tipos.map((t) => '<option>' + U.esc(t) + '</option>').join('') + '</select></div>' +
          '<div class="rejilla-campos"><div class="campo-grupo"><label>Desde</label><input type="date" class="campo" id="pb-desde" value="' + U.hoyISO() + '"></div>' +
          '<div class="campo-grupo"><label>Hasta (vacío = sin fin)</label><input type="date" class="campo" id="pb-hasta"></div></div>' +
          '<div class="campo-grupo"><label>Motivo</label><input class="campo" id="pb-motivo"></div>' +
          '<div class="campo-grupo"><label>Autorizó</label><input class="campo" id="pb-autorizo" value="' + U.esc((ACX.auth.perfil() || {}).nombre || '') + '"></div>',
        pie: [{ texto: 'Cancelar' }, { texto: 'Guardar', clase: 'btn-primario', onClick: (fondo) => {
          const desde = U.qs('#pb-desde', fondo).value, hasta = U.qs('#pb-hasta', fondo).value;
          if (!desde) { U.toast('Indica la fecha de inicio', 'error'); return false; }
          if (hasta && hasta < desde) { U.toast('La fecha final no puede ser antes del inicio', 'error'); return false; }
          const p = ACX.auth.perfil() || {};
          const fila = {
            id: U.uuid(), atleta_id: a.id, atleta_codigo: a.codigo, atleta_nombre: a.nombres + ' ' + (a.apellidos || ''),
            tipo: U.qs('#pb-tipo', fondo).value, desde, hasta: hasta || null, motivo: U.qs('#pb-motivo', fondo).value.trim() || null,
            autorizo: U.qs('#pb-autorizo', fondo).value.trim() || null, revisado: false, creado_por: p.id, creado_por_nombre: p.nombre
          };
          ACX.store.put('atletas_pausas', fila);
          ACX.auditoria.registrar({ modulo: 'pausas', registro_id: a.id, accion: 'pausa_baja', detalle: fila.tipo + ' para ' + a.codigo + ' desde ' + desde + (hasta ? ' hasta ' + hasta : ''), motivo: fila.motivo, autorizo: fila.autorizo });
          U.toast('Pausa o baja registrada'); tab = 'historial'; pintar();
        } }]
      });
    }

    function cambiarCategoriaManual(a) {
      const cats = categorias(false);
      const sug = categoriaSugerida(a.fecha_nacimiento);
      U.modal({
        titulo: 'Cambio manual de categoría',
        html: '<p class="sec">Categoría automática por edad: <strong>' + U.esc(sug.categoria ? sug.categoria.nombre : 'sin categoría') + '</strong>' + (sug.edad !== null ? ' (' + sug.edad + ' años)' : '') + '.</p>' +
          '<div class="campo-grupo"><label>Categoría nueva</label><select class="campo" id="cm-cat">' + cats.map((c) => '<option value="' + c.id + '"' + (c.id === a.categoria_id ? ' selected' : '') + '>' + U.esc(c.nombre) + '</option>').join('') + '</select></div>' +
          '<div class="campo-grupo"><label>Motivo (obligatorio)</label><input class="campo" id="cm-motivo"></div>' +
          '<div class="campo-grupo"><label>Autorizó</label><input class="campo" id="cm-autorizo" value="' + U.esc((ACX.auth.perfil() || {}).nombre || '') + '"></div>',
        pie: [{ texto: 'Cancelar' }, { texto: 'Aplicar cambio', clase: 'btn-primario', onClick: (fondo) => {
          const nueva = U.qs('#cm-cat', fondo).value, motivo = U.qs('#cm-motivo', fondo).value.trim(), autorizo = U.qs('#cm-autorizo', fondo).value.trim();
          if (!motivo) { U.toast('El motivo es obligatorio para un cambio manual', 'error'); return false; }
          const antes = nombreCat(a.categoria_id);
          const cambios = { categoria_id: nueva, categoria_manual: true, categoria_automatica: sug.categoria ? sug.categoria.nombre : null, categoria_motivo: motivo, categoria_autorizo: autorizo || null, categoria_fecha: U.hoyISO() };
          ACX.store.put('atletas', Object.assign({}, a, cambios, { actualizado_por_nombre: (ACX.auth.perfil() || {}).nombre }));
          ACX.auditoria.registrar({ modulo: 'atletas', registro_id: a.id, accion: 'cambio_categoria', detalle: 'Categoría de ' + a.codigo + ': ' + (antes || 'sin categoría') + ' → ' + nombreCat(nueva) + ' (manual)', anterior: { categoria: antes }, nuevo: { categoria: nombreCat(nueva) }, motivo, autorizo });
          U.toast('Categoría actualizada'); pintar();
        } }]
      });
    }

    function subirFoto(a, file, listo) {
      if (!file) return;
      if (file.size > 4 * 1024 * 1024) { U.toast('La imagen es muy grande (máx. 4 MB)', 'error'); return; }
      const lector = new FileReader();
      lector.onload = () => {
        const img = new Image();
        img.onload = () => {
          const lado = 240; const canvas = document.createElement('canvas');
          const r = Math.min(lado / img.width, lado / img.height, 1);
          canvas.width = Math.round(img.width * r); canvas.height = Math.round(img.height * r);
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          const data = canvas.toDataURL('image/jpeg', 0.82);
          ACX.store.put('atletas', Object.assign({}, a, { foto: data }));
          ACX.auditoria.registrar({ modulo: 'atletas', registro_id: a.id, accion: 'modificar', detalle: 'Se cambió la foto de ' + a.codigo });
          U.toast('Foto actualizada'); listo();
        };
        img.src = lector.result;
      };
      lector.readAsDataURL(file);
    }

    function imprimirFicha(a, salud, admin) {
      const cat = nombreCat(a.categoria_id);
      const fila = (k, v) => '<tr><th>' + U.esc(k) + '</th><td>' + U.esc(v || 'Por definir') + '</td></tr>';
      let tbl = '<h2>Datos personales</h2><table>' + fila('Nombre', (a.nombres || '') + ' ' + (a.apellidos || '')) + fila('Código', a.codigo) + fila('Categoría', cat) + fila('Estado', a.estado) +
        fila('Fecha de nacimiento', U.fecha(a.fecha_nacimiento)) + fila('Edad', ACX.val.edad(a.fecha_nacimiento, fechaCorte())) + fila('Teléfono', a.telefono) + fila('Residencia', a.residencia) +
        fila('Fecha de ingreso', U.fecha(a.fecha_ingreso)) + fila('Tipo de cuota', a.tipo_cuota) + fila('Observaciones', a.observaciones) + '</table>';
      tbl += '<h2>Familia y contactos</h2><table>' + fila('Padre', [a.nombre_padre, a.telefono_padre].filter(Boolean).join(' · ')) + fila('Madre', [a.nombre_madre, a.telefono_madre].filter(Boolean).join(' · ')) + fila('Tutor', [a.nombre_tutor, a.telefono_tutor].filter(Boolean).join(' · ')) + fila('Contacto de cobro', [a.contacto_cobro, a.contacto_cobro_nombre, a.contacto_cobro_telefono].filter(Boolean).join(' · ')) + '</table>';
      tbl += '<h2>Uniforme</h2><table>' + fila('Nombre en el suéter', a.sueter_nombre) + fila('Talla', a.talla) + fila('Dorsal', a.dorsal) + fila('Suéter pagado', a.sueter_pagado ? 'Sí' : 'No') + '</table>';
      if (admin && (salud.cedula || salud.tipo_sangre || salud.enfermedad || salud.operacion || salud.seguro_vida || salud.notas)) {
        tbl += '<h2>Salud (confidencial)</h2><table>' + fila('Cédula', salud.cedula) + fila('Tipo de sangre', salud.tipo_sangre) + fila('Enfermedad', salud.enfermedad) + fila('Operación', salud.operacion) + fila('Seguro de vida', salud.seguro_vida) + fila('Notas', salud.notas) + '</table>';
      }
      ACX.reportes.imprimirHTML('Ficha de atleta · ' + (a.nombres || '') + ' ' + (a.apellidos || ''), tbl);
      ACX.auditoria.registrar({ modulo: 'atletas', registro_id: a.id, accion: 'imprimir', detalle: 'Se imprimió la ficha de ' + a.codigo });
    }

    window.addEventListener('acx:sync', U.debounce(() => { const a = ACX.store.get('atletas', id); if (a) pintar(); }, 600));
    pintar();
  }

  ACX.atletas = { iniciarLista, iniciarFicha, abrirFormulario, categorias, nombreCat, estados, generarCodigo, categoriaSugerida };
})(window.ACX);
