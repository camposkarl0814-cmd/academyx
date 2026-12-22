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
    // nombre: { admin: true, entrenador: true/false }
    panel: { admin: true, entrenador: true },
    atletas: { admin: true, entrenador: true },
    cobrar: { admin: true, entrenador: false },
    cuotas: { admin: true, entrenador: false },
    recibos: { admin: true, entrenador: false },
    becas: { admin: true, entrenador: false },
    recordatorios: { admin: true, entrenador: false },
    gastos: { admin: true, entrenador: false },
    'otros-ingresos': { admin: true, entrenador: false },
    presupuesto: { admin: true, entrenador: false },
    'cierre-mensual': { admin: true, entrenador: false },
    fondo: { admin: true, entrenador: false },
    eventos: { admin: true, entrenador: false },
    patrocinadores: { admin: true, entrenador: false },
    viajes: { admin: true, entrenador: false },
    'summer-camp': { admin: true, entrenador: false },
    personal: { admin: true, entrenador: false },
    implementos: { admin: true, entrenador: false },
    temporada: { admin: true, entrenador: true },
    entrenamientos: { admin: true, entrenador: true },
    asistencia: { admin: true, entrenador: true },
    evaluaciones: { admin: true, entrenador: true },
    partidos: { admin: true, entrenador: true },
    estadisticas: { admin: true, entrenador: true },
    deportivo: { admin: true, entrenador: true },
    revision: { admin: true, entrenador: true },
    mas: { admin: true, entrenador: true },
    usuarios: { admin: true, entrenador: false },
    configuracion: { admin: true, entrenador: false },
    apariencia: { admin: true, entrenador: true }, // el entrenador solo puede cambiar su propia cuenta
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
    return false; // Padre/Tutor: preparado, no activo
  }

  // Datos sensibles: solo administradores
  function puedeVerSensibles() { return esAdmin(); }
  function puedeVerDinero() { return esAdmin(); }

  // Redirige si el rol no tiene acceso a la pantalla actual
  function exigir(modulo) {
    if (!puede(modulo)) {
      const destino = esEntrenador() ? 'panel.html' : 'entrar.html';
      location.replace(destino);
      return false;
    }
    return true;
  }

  // ¿Puede este usuario ver los datos de esta atleta?
  function puedeVerAtleta(atleta) {
    if (esAdmin()) return true;
    if (!esEntrenador() || !atleta) return false;
    return categoriasAsignadas().includes(String(atleta.categoria_id || ''));
  }

  ACX.permisos = { rol, esAdmin, esEntrenador, activo, categoriasAsignadas, puede, puedeVerSensibles, puedeVerDinero, exigir, puedeVerAtleta, MODULOS };
})(window.ACX);
