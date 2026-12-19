// AcademyX · Reglas antes de guardar (validaciones, edad, categoría y contraste)
(function (ACX) {
  'use strict';

  const esCorreo = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim());
  const esTelefono = (v) => /^[0-9+()\-\s.]{6,25}$/.test(String(v || '').trim());
  const noVacio = (v) => String(v === null || v === undefined ? '' : v).trim().length > 0;
  const esFecha = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !isNaN(new Date(v + 'T12:00:00'));

  function edad(fechaNacimiento, corte) {
    if (!esFecha(fechaNacimiento)) return null;
    const n = new Date(fechaNacimiento + 'T12:00:00');
    const h = esFecha(corte) ? new Date(corte + 'T12:00:00') : new Date();
    let a = h.getFullYear() - n.getFullYear();
    const m = h.getMonth() - n.getMonth();
    if (m < 0 || (m === 0 && h.getDate() < n.getDate())) a--;
    return a >= 0 && a < 130 ? a : null;
  }

  function categoriaPorEdad(fechaNacimiento, categorias, corte) {
    const e = edad(fechaNacimiento, corte);
    if (e === null || !Array.isArray(categorias)) return { edad: e, categoria: null };
    const activas = categorias.filter((c) => c.activo !== false && c.edad_min !== null && c.edad_min !== undefined && c.edad_max !== null && c.edad_max !== undefined)
      .slice().sort((a, b) => (a.orden || 0) - (b.orden || 0));
    const cat = activas.find((c) => e >= Number(c.edad_min) && e <= Number(c.edad_max));
    return { edad: e, categoria: cat || null };
  }

  // Detección de posibles duplicadas
  function similares(a, b) {
    const U = ACX.ui; const n = U.normalizar;
    const nomA = n((a.nombres || '') + ' ' + (a.apellidos || ''));
    const nomB = n((b.nombres || '') + ' ' + (b.apellidos || ''));
    if (!nomA || !nomB) return false;
    if (nomA === nomB) return true;
    // Mismo primer nombre y apellido parecido
    const pa = nomA.split(/\s+/), pb = nomB.split(/\s+/);
    if (pa[0] === pb[0] && pa[0].length >= 3) return true;
    if (a.fecha_nacimiento && b.fecha_nacimiento && a.fecha_nacimiento === b.fecha_nacimiento && pa[0] === pb[0]) return true;
    return false;
  }

  // Contraste WCAG entre dos colores hex
  function luminancia(hex) {
    const h = String(hex || '').replace('#', '');
    if (h.length !== 6) return 0;
    const c = [0, 2, 4].map((i) => {
      const v = parseInt(h.substr(i, 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contraste(hex1, hex2) {
    const l1 = luminancia(hex1), l2 = luminancia(hex2);
    const a = Math.max(l1, l2), b = Math.min(l1, l2);
    return (a + 0.05) / (b + 0.05);
  }

  function hexARgb(hex) {
    const h = String(hex || '').replace('#', '');
    if (h.length !== 6) return { r: 0, g: 0, b: 0 };
    return { r: parseInt(h.substr(0, 2), 16), g: parseInt(h.substr(2, 2), 16), b: parseInt(h.substr(4, 2), 16) };
  }
  function rgbAHex(r, g, b) {
    const c = (x) => Math.max(0, Math.min(255, Math.round(Number(x) || 0))).toString(16).padStart(2, '0');
    return '#' + c(r) + c(g) + c(b);
  }

  function validarAtleta(a) {
    const errores = {};
    if (!noVacio(a.nombres)) errores.nombres = 'Escribe al menos el nombre.';
    if (a.fecha_nacimiento && !esFecha(a.fecha_nacimiento)) errores.fecha_nacimiento = 'Fecha no válida.';
    if (a.telefono && !esTelefono(a.telefono)) errores.telefono = 'Teléfono no válido.';
    if (a.telefono_padre && !esTelefono(a.telefono_padre)) errores.telefono_padre = 'Teléfono no válido.';
    if (a.telefono_madre && !esTelefono(a.telefono_madre)) errores.telefono_madre = 'Teléfono no válido.';
    if (a.telefono_tutor && !esTelefono(a.telefono_tutor)) errores.telefono_tutor = 'Teléfono no válido.';
    if (a.fecha_ingreso && !esFecha(a.fecha_ingreso)) errores.fecha_ingreso = 'Fecha no válida.';
    return errores;
  }

  ACX.val = { esCorreo, esTelefono, noVacio, esFecha, edad, categoriaPorEdad, similares, contraste, hexARgb, rgbAHex, validarAtleta };
})(window.ACX);
