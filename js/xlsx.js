// AcademyX · Lector y escritor mínimo de Excel (.xlsx) sin librerías externas
// Escribe archivos .xlsx válidos (un libro con varias hojas) y lee de vuelta los archivos exportados por la app.
(function (ACX) {
  'use strict';

  const enc = new TextEncoder();
  const dec = new TextDecoder('utf-8');

  // ----- CRC32 -----
  let TABLA_CRC = null;
  function crc32(u8) {
    if (!TABLA_CRC) {
      TABLA_CRC = new Uint32Array(256);
      for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); TABLA_CRC[n] = c >>> 0; }
    }
    let c = 0xFFFFFFFF;
    for (let i = 0; i < u8.length; i++) c = TABLA_CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  // ----- ZIP (método store = sin compresión) -----
  function crearZip(archivos) {
    const locales = [], centrales = [];
    let offset = 0;
    archivos.forEach((a) => {
      const nombre = enc.encode(a.nombre);
      const datos = typeof a.datos === 'string' ? enc.encode(a.datos) : a.datos;
      const crc = crc32(datos);
      const loc = new Uint8Array(30 + nombre.length);
      const lv = new DataView(loc.buffer);
      lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true); lv.setUint16(8, 0, true);
      lv.setUint16(10, 0, true); lv.setUint16(12, 0, true); lv.setUint32(14, crc, true);
      lv.setUint32(18, datos.length, true); lv.setUint32(22, datos.length, true);
      lv.setUint16(26, nombre.length, true); lv.setUint16(28, 0, true);
      loc.set(nombre, 30);
      locales.push(loc, datos);
      const cen = new Uint8Array(46 + nombre.length);
      const cv = new DataView(cen.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true); cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true); cv.setUint16(14, 0, true); cv.setUint32(16, crc, true);
      cv.setUint32(20, datos.length, true); cv.setUint32(24, datos.length, true);
      cv.setUint16(28, nombre.length, true); cv.setUint16(30, 0, true); cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true); cv.setUint16(36, 0, true); cv.setUint32(38, 0, true); cv.setUint32(42, offset, true);
      cen.set(nombre, 46);
      centrales.push(cen);
      offset += loc.length + datos.length;
    });
    const tamCentral = centrales.reduce((s, c) => s + c.length, 0);
    const fin = new Uint8Array(22);
    const fv = new DataView(fin.buffer);
    fv.setUint32(0, 0x06054b50, true); fv.setUint16(4, 0, true); fv.setUint16(6, 0, true);
    fv.setUint16(8, archivos.length, true); fv.setUint16(10, archivos.length, true);
    fv.setUint32(12, tamCentral, true); fv.setUint32(16, offset, true); fv.setUint16(20, 0, true);
    const total = offset + tamCentral + 22;
    const salida = new Uint8Array(total);
    let p = 0;
    locales.forEach((x) => { salida.set(x, p); p += x.length; });
    centrales.forEach((x) => { salida.set(x, p); p += x.length; });
    salida.set(fin, p);
    return salida;
  }

  async function leerZip(u8) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    let eocd = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) { if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
    if (eocd < 0) throw new Error('El archivo no es un Excel (.xlsx) válido.');
    const total = dv.getUint16(eocd + 10, true);
    let pos = dv.getUint32(eocd + 16, true);
    const salida = {};
    for (let n = 0; n < total; n++) {
      if (dv.getUint32(pos, true) !== 0x02014b50) throw new Error('Excel dañado.');
      const metodo = dv.getUint16(pos + 10, true);
      const csize = dv.getUint32(pos + 20, true);
      const nlen = dv.getUint16(pos + 28, true), elen = dv.getUint16(pos + 30, true), clen = dv.getUint16(pos + 32, true);
      const off = dv.getUint32(pos + 42, true);
      const nombre = dec.decode(u8.subarray(pos + 46, pos + 46 + nlen));
      pos += 46 + nlen + elen + clen;
      const lnlen = dv.getUint16(off + 26, true), lelen = dv.getUint16(off + 28, true);
      const inicio = off + 30 + lnlen + lelen;
      const comp = u8.subarray(inicio, inicio + csize);
      if (metodo === 0) salida[nombre] = comp;
      else if (metodo === 8) {
        if (typeof DecompressionStream === 'undefined') throw new Error('Este Excel está comprimido. Exporta de nuevo la copia desde la app.');
        const ds = new DecompressionStream('deflate-raw');
        const w = ds.writable.getWriter(); w.write(comp); w.close();
        const ab = await new Response(ds.readable).arrayBuffer();
        salida[nombre] = new Uint8Array(ab);
      } else throw new Error('Método de compresión no soportado.');
    }
    return salida;
  }

  // ----- Escritura XLSX -----
  const colLetras = (i) => { let s = ''; i += 1; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const xmlEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');

  function hojaXML(filas) {
    let x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>';
    filas.forEach((fila, r) => {
      x += '<row r="' + (r + 1) + '">';
      (fila || []).forEach((v, c) => {
        if (v === null || v === undefined || v === '') return;
        const ref = colLetras(c) + (r + 1);
        if (typeof v === 'number' && isFinite(v)) x += '<c r="' + ref + '"><v>' + v + '</v></c>';
        else x += '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">' + xmlEsc(String(v)) + '</t></is></c>';
      });
      x += '</row>';
    });
    return x + '</sheetData></worksheet>';
  }

  function crearLibro(hojas) {
    // hojas: [{ nombre, filas: [[...]] }]
    const usados = new Set();
    hojas.forEach((h) => {
      let n = String(h.nombre || 'Hoja').replace(/[\\\/\?\*\[\]:]/g, ' ').slice(0, 31) || 'Hoja';
      let base = n, i = 2; while (usados.has(n.toLowerCase())) { n = (base.slice(0, 28) + ' ' + i++).slice(0, 31); }
      usados.add(n.toLowerCase()); h.nombre = n;
    });
    const contentTypes = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      hojas.map((h, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '</Types>';
    const rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
    const workbook = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
      hojas.map((h, i) => '<sheet name="' + xmlEsc(h.nombre) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>';
    const wbRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      hojas.map((h, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') +
      '<Relationship Id="rId' + (hojas.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
    const styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="1"><fill><patternFill patternType="none"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="1"><xf xfId="0"/></cellXfs></styleSheet>';
    const archivos = [
      { nombre: '[Content_Types].xml', datos: contentTypes },
      { nombre: '_rels/.rels', datos: rels },
      { nombre: 'xl/workbook.xml', datos: workbook },
      { nombre: 'xl/_rels/workbook.xml.rels', datos: wbRels },
      { nombre: 'xl/styles.xml', datos: styles }
    ];
    hojas.forEach((h, i) => archivos.push({ nombre: 'xl/worksheets/sheet' + (i + 1) + '.xml', datos: hojaXML(h.filas) }));
    return crearZip(archivos);
  }

  async function leerLibro(u8) {
    const zip = await leerZip(u8);
    const parser = new DOMParser();
    const wb = parser.parseFromString(dec.decode(zip['xl/workbook.xml']), 'application/xml');
    const hojasXML = wb.getElementsByTagName('sheet');
    const resultado = {};
    for (let i = 0; i < hojasXML.length; i++) {
      const nombre = hojasXML[i].getAttribute('name');
      const relId = hojasXML[i].getAttribute('r:id') || hojasXML[i].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      const relsDoc = parser.parseFromString(dec.decode(zip['xl/_rels/workbook.xml.rels']), 'application/xml');
      const rels = Array.from(relsDoc.getElementsByTagName('Relationship'));
      const rel = rels.find((r) => r.getAttribute('Id') === relId);
      if (!rel) continue;
      let target = rel.getAttribute('Target').replace(/^\//, '').replace(/^xl\//, '');
      const xml = zip['xl/' + target];
      if (!xml) continue;
      const doc = parser.parseFromString(dec.decode(xml), 'application/xml');
      const filas = [];
      Array.from(doc.getElementsByTagName('row')).forEach((row) => {
        const fila = [];
        Array.from(row.getElementsByTagName('c')).forEach((c) => {
          const ref = c.getAttribute('r') || '';
          const letras = (ref.match(/^[A-Z]+/) || ['A'])[0];
          let col = 0; for (let k = 0; k < letras.length; k++) col = col * 26 + (letras.charCodeAt(k) - 64);
          col -= 1;
          let valor = '';
          const t = c.getAttribute('t');
          if (t === 'inlineStr') { const tn = c.getElementsByTagName('t'); valor = tn.length ? tn[0].textContent : ''; }
          else if (t === 's') { valor = ''; }
          else { const v = c.getElementsByTagName('v'); valor = v.length ? v[0].textContent : ''; if (t === 'b') valor = valor === '1' ? 'TRUE' : 'FALSE'; else if (valor !== '' && !isNaN(Number(valor))) valor = Number(valor); }
          fila[col] = valor;
        });
        filas.push(fila);
      });
      resultado[nombre] = filas;
    }
    return resultado;
  }

  ACX.xlsx = { crearLibro, leerLibro };
})(window.ACX);
