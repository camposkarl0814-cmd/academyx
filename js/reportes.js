// AcademyX · Impresión y PDF (abre la impresión del navegador: Guardar como PDF o Imprimir)
(function (ACX) {
  'use strict';

  function estilosImpresion() {
    return '<style>' +
      '*{box-sizing:border-box}body{font-family:"Segoe UI",Arial,sans-serif;color:#000;background:#fff;margin:0;padding:24px}' +
      '.encabezado{display:flex;align-items:center;gap:14px;border-bottom:2px solid #000;padding-bottom:10px;margin-bottom:16px}' +
      '.encabezado img{height:46px}.encabezado h1{margin:0;font-size:20px}.encabezado p{margin:2px 0 0;font-size:12px;color:#444}' +
      'h2{font-size:15px;margin:18px 0 8px;border-bottom:1px solid #ccc;padding-bottom:4px}' +
      'table{width:100%;border-collapse:collapse;margin-bottom:12px;font-size:12px}' +
      'th,td{border:1px solid #bbb;padding:6px 8px;text-align:left;vertical-align:top}' +
      'th{background:#f0f0f0;width:32%}' +
      '.pie{margin-top:22px;font-size:10px;color:#666;border-top:1px solid #ccc;padding-top:8px}' +
      '@page{margin:14mm}' +
      '</style>';
  }

  function imprimirHTML(titulo, cuerpoHTML, opts) {
    opts = opts || {};
    const ac = (ACX.store && ACX.store.academia && ACX.store.academia()) || {};
    const nombreAc = (ac && ac.nombre) || 'AcademyX';
    const encabezado = opts.sinEncabezado ? '' :
      '<div class="encabezado"><img src="' + new URL('img/logos/horizontal-negro.svg', location.href).href + '" alt="AcademyX"><div><h1>' + ACX.ui.esc(titulo) + '</h1><p>' + ACX.ui.esc(nombreAc) + ' · ' + ACX.ui.esc(new Date().toLocaleDateString('es-PA', { day: '2-digit', month: 'long', year: 'numeric' })) + '</p></div></div>';
    const doc = '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>' + ACX.ui.esc(titulo) + '</title>' + estilosImpresion() + '</head><body>' +
      encabezado +
      cuerpoHTML + '<div class="pie">Generado por AcademyX · ' + ACX.ui.esc(ACX.auth && ACX.auth.perfil() ? ACX.auth.perfil().nombre : '') + '</div></body></html>';
    const marco = document.createElement('iframe');
    marco.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    document.body.appendChild(marco);
    const d = marco.contentWindow.document;
    d.open(); d.write(doc); d.close();
    const lanzar = () => {
      try { marco.contentWindow.focus(); marco.contentWindow.print(); } catch (e) { ACX.ui.toast('No se pudo abrir la impresión', 'error'); }
      setTimeout(() => marco.remove(), 60000);
    };
    setTimeout(lanzar, 450);
  }

  ACX.reportes = { imprimirHTML };
})(window.ACX);
