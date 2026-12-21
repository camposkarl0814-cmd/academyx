// AcademyX · Usuarios y permisos (solo administradores)
(function (ACX) {
  'use strict';
  const U = ACX.ui;

  function iniciar() {
    const cont = U.qs('#usuarios-lista');
    const btn = U.qs('#btn-nuevo-usuario');
    btn.addEventListener('click', () => abrirFormulario(null));

    function pintar() {
      const perfiles = ACX.store.tabla('perfiles').slice().sort((a, b) => String(a.nombre || '').localeCompare(String(b.nombre || '')));
      const cats = ACX.store.tabla('categorias').slice().sort((a, b) => (a.orden || 0) - (b.orden || 0));
      const catNom = (id) => (cats.find((c) => String(c.id) === String(id)) || {}).nombre || '';
      if (!perfiles.length) {
        cont.innerHTML = '<div class="vacio"><div class="icono">⚇</div><h3>Sin usuarios</h3><p>Crea las cuentas de administradores y entrenadores.</p></div>';
        return;
      }
      cont.innerHTML = '<div class="lista-filas">' + perfiles.map((p) => {
        const rolTxt = p.rol === 'admin' ? 'Administrador' : p.rol === 'entrenador' ? 'Entrenador' : 'Padre/Tutor (no activo)';
        const foto = U.fotoSegura(p.foto);
        return '<div class="fila-item"><span class="avatar">' + (foto ? '<img src="' + U.esc(foto) + '" alt="">' : U.esc(U.iniciales(p.nombre))) + '</span>' +
          '<div class="crece"><strong>' + U.esc(p.nombre || 'Sin nombre') + '</strong> ' + (p.activo === false ? U.badge('Inactivo', 'peligro') : U.badge('Activo', 'exito')) +
          '<br><small>@' + U.esc(p.usuario || '—') + ' · ' + U.esc(p.correo || 'sin correo') + ' · ' + U.esc(rolTxt) +
          (p.rol === 'entrenador' ? ' · Categorías: ' + U.esc((p.categorias || []).map(catNom).filter(Boolean).join(', ') || 'ninguna') : '') +
          (p.ultimo_acceso ? ' · Último acceso: ' + U.esc(U.fechaHora(p.ultimo_acceso)) : '') + '</small></div>' +
          '<div class="barra-acciones"><button class="btn btn-secundario btn-pequeno" data-editar="' + p.id + '">Editar</button>' +
          '<button class="btn btn-secundario btn-pequeno" data-pass="' + p.id + '">Contraseña</button></div></div>';
      }).join('') + '</div>';
      U.qsa('[data-editar]', cont).forEach((b) => b.addEventListener('click', () => abrirFormulario(b.dataset.editar)));
      U.qsa('[data-pass]', cont).forEach((b) => b.addEventListener('click', () => restablecer(b.dataset.pass)));
    }

    async function recargar() {
      try { await ACX.sync.ahora(true); } catch (e) { /* se pinta con lo local */ }
      pintar();
    }

    async function restablecer(id) {
      const p = ACX.store.get('perfiles', id); if (!p) return;
      U.modal({
        titulo: 'Restablecer contraseña', html: '<p class="sec">Nueva contraseña temporal para <strong>' + U.esc(p.nombre) + '</strong>. Compártela y pídele que la cambie al entrar. Se cerrarán sus sesiones abiertas.</p>' +
          '<div class="campo-grupo"><label>Contraseña nueva (mínimo 8 caracteres)</label><input type="text" class="campo" id="rp-pass"></div>',
        pie: [{ texto: 'Cancelar' }, { texto: 'Restablecer', clase: 'btn-primario', onClick: async (fondo) => {
          const pass = U.qs('#rp-pass', fondo).value;
          if (pass.length < 8) { U.toast('Mínimo 8 caracteres', 'error'); return false; }
          await ACX.auth.restablecerPassword(id, pass);
          U.toast('Contraseña restablecida');
          recargar();
        } }]
      });
    }

    function abrirFormulario(id) {
      const p = id ? ACX.store.get('perfiles', id) : null;
      const cats = ACX.store.tabla('categorias').slice().sort((a, b) => (a.orden || 0) - (b.orden || 0));
      const misCat = (p && p.categorias) || [];
      const catHTML = cats.length ? cats.map((c) => '<label class="check"><input type="checkbox" class="u-cat" value="' + c.id + '"' + (misCat.includes(String(c.id)) ? ' checked' : '') + '> ' + U.esc(c.nombre) + '</label>').join('')
        : '<p class="pequeño sec">Aún no hay categorías. Créalas en Configuración → Categorías.</p>';
      const html =
        '<div class="rejilla-campos">' +
        '<div class="campo-grupo ancho"><label>Nombre completo *</label><input class="campo" id="u_nombre" value="' + U.esc(p ? p.nombre : '') + '"></div>' +
        '<div class="campo-grupo"><label>Correo *</label><input class="campo" id="u_correo" type="email" value="' + U.esc(p ? p.correo : '') + '"></div>' +
        '<div class="campo-grupo"><label>Usuario *</label><input class="campo" id="u_usuario" value="' + U.esc(p ? p.usuario : '') + '" autocomplete="off"></div>' +
        '<div class="campo-grupo"><label>Teléfono</label><input class="campo" id="u_telefono" type="tel" value="' + U.esc(p ? p.telefono || '' : '') + '"></div>' +
        '<div class="campo-grupo"><label>Rol *</label><select class="campo" id="u_rol"><option value="entrenador"' + (p && p.rol === 'entrenador' ? ' selected' : '') + '>Entrenador</option><option value="admin"' + (p && p.rol === 'admin' ? ' selected' : '') + '>Administrador</option><option value="padre" disabled' + (p && p.rol === 'padre' ? ' selected' : '') + '>Padre/Tutor (no activo todavía)</option></select></div>' +
        (!p ? '<div class="campo-grupo"><label>Contraseña temporal (mín. 8) *</label><input class="campo" id="u_pass" type="text" autocomplete="off"></div>' : '') +
        '</div>' +
        '<div class="campo-grupo" id="u-cats-grupo"><label>Categorías asignadas (para entrenadores)</label><div class="fila envuelve" style="gap:12px">' + catHTML + '</div></div>' +
        (p ? '<div class="campo-grupo"><label class="check"><input type="checkbox" id="u_activo"' + (p.activo !== false ? ' checked' : '') + '> Usuario activo (puede iniciar sesión)</label></div>' : '') +
        '<p class="ayuda">El entrenador solo verá lo deportivo de las categorías asignadas. Nunca verá dinero, becas ni datos sensibles.</p>';
      U.modal({
        titulo: p ? 'Editar usuario' : 'Nuevo usuario', html, ancha: true,
        pie: [{ texto: 'Cancelar' }, { texto: p ? 'Guardar cambios' : 'Crear usuario', clase: 'btn-primario', onClick: async (fondo) => {
          const datos = {
            nombre: U.qs('#u_nombre', fondo).value.trim(), correo: U.qs('#u_correo', fondo).value.trim().toLowerCase(),
            usuario: U.qs('#u_usuario', fondo).value.trim().toLowerCase(), telefono: U.qs('#u_telefono', fondo).value.trim(),
            rol: U.qs('#u_rol', fondo).value, categorias: U.qsa('.u-cat:checked', fondo).map((c) => c.value)
          };
          if (!datos.nombre || !datos.correo || !datos.usuario) { U.toast('Completa nombre, correo y usuario', 'error'); return false; }
          if (!ACX.val.esCorreo(datos.correo)) { U.toast('El correo no es válido', 'error'); return false; }
          if (!/^[a-z0-9._-]{3,}$/.test(datos.usuario)) { U.toast('Usuario: mínimo 3 caracteres, sin espacios (letras, números, punto, guion)', 'error'); return false; }
          try {
            if (p) {
              datos.id = p.id; datos.activo = U.qs('#u_activo', fondo).checked;
              await ACX.auth.actualizarUsuario(datos);
              U.toast('Usuario actualizado');
            } else {
              datos.password = U.qs('#u_pass', fondo).value;
              if (datos.password.length < 8) { U.toast('La contraseña debe tener al menos 8 caracteres', 'error'); return false; }
              await ACX.auth.crearUsuario(datos);
              U.toast('Usuario creado: ' + datos.usuario);
            }
          } catch (err) { U.toast(err.message || 'No se pudo guardar', 'error'); return false; }
          await recargar();
        } }]
      });
    }

    window.addEventListener('acx:sync', U.debounce(pintar, 500));
    pintar();
  }

  ACX.usuarios = { iniciar };
})(window.ACX);
