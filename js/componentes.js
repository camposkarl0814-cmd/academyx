// AcademyX · Componentes reutilizables (avisos, ventanas, ayudas de formato)
window.ACX = window.ACX || {};

(function (ACX) {
  'use strict';

  const esc = (v) => String(v === null || v === undefined ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const qs = (sel, raiz) => (raiz || document).querySelector(sel);
  const qsa = (sel, raiz) => Array.from((raiz || document).querySelectorAll(sel));

  const uuid = () => {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0; const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  };

  const iniciales = (nombre) => {
    const p = String(nombre || '').trim().split(/\s+/).filter(Boolean);
    if (!p.length) return '?';
    return (p[0][0] + (p[1] ? p[1][0] : '')).toUpperCase();
  };

  const fecha = (iso) => {
    if (!iso) return '—';
    const d = new Date(String(iso).length <= 10 ? iso + 'T12:00:00' : iso);
    if (isNaN(d)) return String(iso);
    return d.toLocaleDateString('es-PA', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };
  const fechaHora = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d)) return String(iso);
    return d.toLocaleDateString('es-PA', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' ' +
      d.toLocaleTimeString('es-PA', { hour: '2-digit', minute: '2-digit' });
  };
  const dinero = (n, moneda) => {
    const num = Number(n);
    if (n === null || n === undefined || n === '' || isNaN(num)) return 'Por definir';
    try {
      return new Intl.NumberFormat('es-PA', { style: 'currency', currency: moneda || 'USD' }).format(num);
    } catch (e) { return '$ ' + num.toFixed(2); }
  };
  const hoyISO = () => { const d = new Date(); const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 10); };
  const debounce = (fn, ms) => { let t; return function () { clearTimeout(t); const a = arguments, c = this; t = setTimeout(() => fn.apply(c, a), ms || 250); }; };
  const normalizar = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

  // Avisos flotantes
  function toast(msg, tipo) {
    let cont = qs('.toasts');
    if (!cont) { cont = document.createElement('div'); cont.className = 'toasts'; document.body.appendChild(cont); }
    const t = document.createElement('div');
    t.className = 'toast' + (tipo === 'error' ? ' error' : tipo === 'aviso' ? ' aviso-t' : '');
    t.textContent = msg;
    cont.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 320); }, tipo === 'error' ? 4200 : 2600);
  }

  // Ventana (modal)
  function modal(opts) {
    const fondo = document.createElement('div');
    fondo.className = 'modal-fondo';
    const titulo = opts.titulo ? '<div class="modal-cabecera"><h3>' + esc(opts.titulo) + '</h3><button class="btn-icono" data-cerrar aria-label="Cerrar">✕</button></div>' : '';
    let pieHTML = '';
    if (opts.pie && opts.pie.length) {
      pieHTML = '<div class="modal-pie">' + opts.pie.map((b, i) =>
        '<button class="btn ' + (b.clase || 'btn-secundario') + '" data-pie="' + i + '"' + (b.id ? ' id="' + b.id + '"' : '') + '>' + esc(b.texto) + '</button>').join('') + '</div>';
    }
    fondo.innerHTML = '<div class="modal ' + (opts.ancha ? 'ancha' : '') + '" role="dialog" aria-modal="true">' + titulo +
      '<div class="modal-cuerpo">' + (opts.html || '') + '</div>' + pieHTML + '</div>';
    const cerrar = () => { fondo.remove(); document.removeEventListener('keydown', onKey); if (opts.alCerrar) opts.alCerrar(); };
    const onKey = (e) => { if (e.key === 'Escape' && !opts.bloquearCierre) { e.stopPropagation(); cerrar(); } };
    document.addEventListener('keydown', onKey);
    fondo.addEventListener('mousedown', (e) => { if (e.target === fondo && !opts.bloquearCierre) cerrar(); });
    const btnC = qs('[data-cerrar]', fondo); if (btnC) btnC.addEventListener('click', cerrar);
    (opts.pie || []).forEach((b, i) => {
      const el = qs('[data-pie="' + i + '"]', fondo);
      if (el) el.addEventListener('click', async () => {
        if (!b.onClick) return cerrar();
        el.disabled = true;
        try { const r = await b.onClick(fondo, cerrar); if (r !== false && b.cerrar !== false) cerrar(); }
        catch (err) { toast(err.message || 'Ocurrió un error', 'error'); }
        finally { el.disabled = false; }
      });
    });
    document.body.appendChild(fondo);
    const primero = qs('input:not([type=hidden]), select, textarea', fondo); if (primero) setTimeout(() => primero.focus(), 60);
    if (opts.alAbrir) opts.alAbrir(fondo, cerrar);
    return { el: fondo, cerrar };
  }

  function confirmar(opts) {
    return new Promise((resolve) => {
      let listo = false;
      const m = modal({
        titulo: opts.titulo || 'Confirmar',
        html: '<p>' + esc(opts.mensaje || '') + '</p>',
        pie: [
          { texto: opts.textoNo || 'Cancelar', clase: 'btn-secundario', onClick: () => { listo = true; resolve(false); } },
          { texto: opts.textoSi || 'Confirmar', clase: opts.peligro ? 'btn-peligro' : 'btn-primario', onClick: () => { listo = true; resolve(true); } }
        ],
        alCerrar: () => { if (!listo) resolve(false); }
      });
      return m;
    });
  }

  function pedirTexto(opts) {
    return new Promise((resolve) => {
      let listo = false;
      const campo = opts.textarea
        ? '<textarea class="campo" id="pt_valor" placeholder="' + esc(opts.placeHolder || '') + '">' + esc(opts.valor || '') + '</textarea>'
        : '<input class="campo" id="pt_valor" type="' + (opts.tipo || 'text') + '" value="' + esc(opts.valor || '') + '" placeholder="' + esc(opts.placeHolder || '') + '">';
      modal({
        titulo: opts.titulo || 'Escribir',
        html: (opts.mensaje ? '<p class="sec">' + esc(opts.mensaje) + '</p>' : '') + '<div class="campo-grupo"><label>' + esc(opts.etiqueta || '') + '</label>' + campo + '</div>',
        pie: [
          { texto: 'Cancelar', clase: 'btn-secundario', onClick: () => { listo = true; resolve(null); } },
          { texto: opts.textoSi || 'Aceptar', clase: 'btn-primario', onClick: (fondo) => {
            const v = qs('#pt_valor', fondo).value.trim();
            if (opts.requerido && !v) { toast('Este dato es obligatorio', 'error'); return false; }
            listo = true; resolve(v);
          } }
        ],
        alCerrar: () => { if (!listo) resolve(null); }
      });
    });
  }

  const badge = (texto, tipo) => '<span class="badge badge-' + (tipo || 'neutro') + '">' + esc(texto) + '</span>';

  // Solo acepta fotos guardadas como imagen incrustada (data URL de imagen). Evita enlaces externos y código.
  const fotoSegura = (v) => {
    const s = String(v === null || v === undefined ? '' : v);
    return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s) && s.length <= 500000 ? s : '';
  };

  ACX.ui = { esc, qs, qsa, uuid, iniciales, fecha, fechaHora, dinero, hoyISO, debounce, normalizar, toast, modal, confirmar, pedirTexto, badge, fotoSegura };
})(window.ACX);
