const fs = require('fs');
const f = 'js/atletas.js';
let t = fs.readFileSync(f, 'utf8');
if (t.includes('fotoSegura')) { console.log('YA_APLICADO'); process.exit(0); }
const eol = t.includes('\r\n') ? '\r\n' : '\n';
const o1 = `        return '<div class="fila-item clic" data-id="' + a.id + '"><span class="avatar">' + (a.foto ? '<img src="' + a.foto + '" alt="">' : U.esc(U.iniciales(nombre))) + '</span>' +`;
const n1 = `        const fotoFila = U.fotoSegura(a.foto);${eol}        return '<div class="fila-item clic" data-id="' + a.id + '"><span class="avatar">' + (fotoFila ? '<img src="' + U.esc(fotoFila) + '" alt="">' : U.esc(U.iniciales(nombre))) + '</span>' +`;
const o2 = `        (a.foto ? '<img class="foto-atleta" src="' + a.foto + '" alt="Foto">' : '<span class="avatar grande">' + U.esc(U.iniciales(nombre)) + '</span>') +`;
const n2 = `        (U.fotoSegura(a.foto) ? '<img class="foto-atleta" src="' + U.esc(U.fotoSegura(a.foto)) + '" alt="Foto">' : '<span class="avatar grande">' + U.esc(U.iniciales(nombre)) + '</span>') +`;
if (!t.includes(o1) || !t.includes(o2)) { console.log('NO_ENCONTRADO', t.includes(o1), t.includes(o2)); process.exit(1); }
t = t.split(o1).join(n1).split(o2).join(n2);
fs.writeFileSync(f, t);
console.log('PATCHED');
