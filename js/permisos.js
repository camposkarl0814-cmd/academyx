// AcademyX · Permisos por rol: administrador (todo), entrenador (solo lo deportivo de sus categorías)
(function (ACX) {
  'use strict';

  function perfil() { return ACX.auth ? ACX.auth.perfil() : null; }
  function rol() { const p = perfil(); return p ? p.rol : null; }
  function esAdmin() { return rol() === 'admin'; }
  function esEntrenador() { return rol() === 'entrenador'; }
  function activo() { const p = perfil(); return !!(p && p.activo !== false); }
  function categoriasAsignadas() { const p = perfil(); return (p && p.categorias) ? p.categorias : []; }

  // Módulos visibles según el rol
  const MODULOS = {
    panel: { admin: true, entrenador: true },
    atletas: { admin: true, entrenador: true },
    cobrar: { admin: true, entrenador: false },
    cuotas: { admin: true, entrenador: false },
    recibos: { admin: true, entrenador: false },
    becas: { admin: true, entrenador: false },
    recordatorios: { admin: true, entrenador: false },
    deportivo: { admin: true, entrenador: true },
    mas: { admin: true, entrenador: true },
    usuarios: { admin: true, entrenador: false },
    configuracion: { admin: true, entrenador: false },
    apariencia: { admin: true, entrenador: true },
    auditoria: { admin: true, entrenador: false },
    copias: { admin: true, entrenador: false },
    miCuenta: { admin: true, entrenador: true }
  };

  function puede(modulo) {
    if (!activo()) return false;
    const m = MODULOS[modulo];
    if (!m) return esAdmin();
    if (esAdmin()) return !!m.admin;
    if (esEntrenador()) return !!m.entrenador;
    return false;
  }

  function puedeVerSensibles() { return esAdmin(); }
  function puedeVerDinero() { return esAdmin(); }

  function exigir(modulo) {
    if (!puede(modulo)) {
      const destino = esEntrenador() ? 'panel.html' : 'entrar.html';
      location.replace(destino);
      return false;
    }
    return true;
  }

  function puedeVerAtleta(atleta) {
    if (esAdmin()) return true;
    if (!esEntrenador() || !atleta) return false;
    return categoriasAsignadas().includes(String(atleta.categoria_id || ''));
  }

  ACX.permisos = { rol, esAdmin, esEntrenador, activo, categoriasAsignadas, puede, puedeVerSensibles, puedeVerDinero, exigir, puedeVerAtleta, MODULOS };
})(window.ACX);
