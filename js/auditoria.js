// AcademyX · Auditoría automática: quién cambió qué y cuándo
(function (ACX) {
  'use strict';
  const U = ACX.ui;

  function registrar(opts) {
    try {
      if (!ACX.auth || !ACX.auth.sesion()) return;
      const p = ACX.auth.perfil() || {};
      ACX.store.put('auditoria', {
        id: U.uuid(),
        fecha: new Date().toISOString(),
        usuario_id: p.id || null,
        usuario_nombre: p.nombre || 'Sistema',
        modulo: opts.modulo || 'general',
        registro_id: opts.registro_id !== undefined && opts.registro_id !== null ? String(opts.registro_id) : null,
        accion: opts.accion || 'cambio',
        detalle: opts.detalle || '',
        valor_anterior: opts.anterior || null,
        valor_nuevo: opts.nuevo || null,
        motivo: opts.motivo || null,
        autorizo: opts.autorizo || null,
        sensible: !!opts.sensible
      }, 'insert');
    } catch (e) { console.warn('No se pudo registrar auditoría', e); }
  }

  const NOMBRE_MODULO = {
    acceso: 'Acceso', atletas: 'Atletas', salud: 'Salud (sensible)', usuarios: 'Usuarios',
    configuracion: 'Configuración', apariencia: 'Apariencia', copias: 'Copias', academia: 'Academia', pausas: 'Pausas y bajas',
    pagos: 'Pagos y recibos', recibos: 'Recibos', becas: 'Becas', recordatorios: 'Recordatorios',
    gastos: 'Gastos', otros_ingresos: 'Otros ingresos', presupuesto: 'Presupuesto', cierres: 'Cierre mensual',
    temporada: 'Temporada', entrenamientos: 'Entrenamientos', asistencia: 'Asistencia', evaluaciones: 'Evaluaciones', partidos: 'Partidos'
  };

  async function iniciar() {
    const cont = U.qs('#auditoria-lista');
    const fMod = U.qs('#f-modulo'), fAcc = U.qs('#f-accion'), fBuscar = U.qs('#f-buscar');
    const sel = ['<option value="">Todos</option>'].concat(Object.keys(NOMBRE_MODULO).map((k) => '<option value="' + k + '">' + U.esc(NOMBRE_MODULO[k]) + '</option>')).join('');
    fMod.innerHTML = sel;
    const acciones = ['crear', 'modificar', 'anular', 'retirar', 'avisar', 'abrir_whatsapp', 'imprimir', 'cambiar_estado', 'pausa_baja', 'cambio_categoria', 'ver_sensible', 'configurar', 'aplicar_tema', 'copia', 'restaurar', 'primer_administrador', 'restablecer_password', 'editar_usuario', 'cerrar', 'reabrir', 'tomar_asistencia', 'cancelar', 'suspender'];
    fAcc.innerHTML = '<option value="">Todas</option>' + acciones.map((a) => '<option value="' + a + '">' + a.replace(/_/g, ' ') + '</option>').join('');

    function pintar() {
      const filas = ACX.store.tabla('auditoria').slice().sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
      const m = fMod.value, a = fAcc.value, q = U.normalizar(fBuscar.value);
      const filtradas = filas.filter((f) => (!m || f.modulo === m) && (!a || f.accion === a) &&
        (!q || U.normalizar([f.usuario_nombre, f.detalle, f.modulo, f.registro_id].join(' ')).includes(q)));
      if (!filtradas.length) {
        cont.innerHTML = '<div class="vacio"><div class="icono">≡</div><h3>Sin movimientos</h3><p>Aquí se registran solo los cambios: quién, qué y cuándo.</p></div>';
        return;
      }
      cont.innerHTML = '<div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Fecha</th><th>Usuario</th><th>Módulo</th><th>Acción</th><th>Detalle</th></tr></thead><tbody>' +
        filtradas.slice(0, 400).map((f) => '<tr><td style="white-space:nowrap">' + U.esc(U.fechaHora(f.fecha)) + '</td><td>' + U.esc(f.usuario_nombre || '—') + '</td><td>' + U.esc(NOMBRE_MODULO[f.modulo] || f.modulo) +
          (f.sensible ? ' ' + U.badge('sensible', 'peligro') : '') + '</td><td>' + U.esc(String(f.accion || '').replace(/_/g, ' ')) + '</td><td>' + U.esc(f.detalle || '') +
          (f.motivo ? '<br><small>Motivo: ' + U.esc(f.motivo) + '</small>' : '') + '</td></tr>').join('') +
        '</tbody></table></div>' + (filtradas.length > 400 ? '<p class="pequeno mt-1">Se muestran los 400 movimientos más recientes de ' + filtradas.length + '.</p>' : '');
    }
    [fMod, fAcc].forEach((s) => s.addEventListener('change', pintar));
    fBuscar.addEventListener('input', U.debounce(pintar, 200));
    pintar();
    window.addEventListener('acx:sync', U.debounce(pintar, 300));
  }

  ACX.auditoria = { registrar, iniciar };
})(window.ACX);
