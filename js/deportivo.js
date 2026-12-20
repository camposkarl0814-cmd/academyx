// AcademyX · Deportivo (Etapa 4): temporada, entrenamientos, asistencia, evaluaciones, partidos y estadísticas
(function (ACX) {
  'use strict';
  const U = ACX.ui;

  const DIAS = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  const FASES_DEF = ['Pretemporada', 'Preparación física', 'Preparación técnica', 'Competición', 'Recuperación'];
  const FUNDAMENTOS_DEF = ['Saque', 'Recepción', 'Colocación', 'Ataque', 'Bloqueo', 'Defensa', 'Preparación física', 'Táctica'];
  const POSICIONES_DEF = ['Colocadora', 'Atacante', 'Central', 'Opuesta', 'Líbero'];
  const NIVELES_DEF = ['Principiante', 'Intermedio', 'Avanzado', 'Competitivo'];
  const PRUEBAS_DEF = { velocidad: 'segundos', salto_vertical: 'cm', resistencia: 'pts', agilidad: 'segundos', fuerza: 'lbs', coordinacion: 'pts' };
  const ESTADOS_ASISTENCIA = {
    presente: { label: 'Presente', badge: 'exito' }, tarde: { label: 'Tarde', badge: 'aviso' },
    ausente_justificada: { label: 'Ausente justificada', badge: 'neutro' }, ausente: { label: 'Ausente sin avisar', badge: 'peligro' },
    pausa: { label: 'Pausa', badge: 'neutro' }
  };
  const ESTADOS_PARTIDO = { programado: { label: 'Programado', badge: 'neutro' }, jugado: { label: 'Jugado', badge: 'exito' }, suspendido: { label: 'Suspendido', badge: 'aviso' }, cancelado: { label: 'Cancelado', badge: 'peligro' } };
  const ESTADOS_SESION = { programado: { label: 'Programado', badge: 'neutro' }, realizado: { label: 'Realizado', badge: 'exito' }, cancelado: { label: 'Cancelado', badge: 'aviso' } };
  const ESTADOS_TEMPORADA = { planificada: { label: 'Planificada', badge: 'neutro' }, activa: { label: 'Activa', badge: 'exito' }, cerrada: { label: 'Cerrada', badge: 'neutro' } };
  const CONDICIONES = { casa: 'Casa', visita: 'Visita', neutral: 'Neutral' };
  const STATS = [['puntos', 'Puntos'], ['saques', 'Saques'], ['aces', 'Aces'], ['ataques', 'Ataques'], ['bloqueos', 'Bloqueos'], ['defensas', 'Defensas'], ['errores', 'Errores']];

  const pad = (n) => String(n).padStart(2, '0');
  const num = (v) => { if (v === '' || v === null || v === undefined) return null; const n = Number(v); return isNaN(n) ? null : n; };
  function listaConfig(clave, def) { const v = ACX.store.config(clave, null); return Array.isArray(v) && v.length ? v : def.slice(); }
  function fases() { return listaConfig('listas.fases', FASES_DEF); }
  function fundamentos() { return listaConfig('listas.fundamentos', FUNDAMENTOS_DEF); }
  function posiciones() { return listaConfig('listas.posiciones', POSICIONES_DEF); }
  function niveles() { return listaConfig('listas.niveles', NIVELES_DEF); }
  function pruebasUnidades() { return Object.assign({}, PRUEBAS_DEF, ACX.store.config('pruebas_unidades', {}) || {}); }
  function nombrePrueba(k) { return String(k).replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()); }
  const badgeDe = (estado, mapa) => { const e = mapa[estado] || { label: estado || '—', badge: 'neutro' }; return U.badge(e.label, e.badge); };

  // ---------- Categorías y permisos ----------
  function categorias() { return ACX.store.tabla('categorias').slice().sort((a, b) => (a.orden || 0) - (b.orden || 0)); }
  function nombreCat(id) { const c = categorias().find((x) => String(x.id) === String(id)); return c ? c.nombre : 'Sin categoría'; }
  function esAdmin() { return ACX.permisos.esAdmin(); }
  function misCategorias() { return ACX.permisos.categoriasAsignadas().map(String); }
  function puedeVerCat(catId) { if (esAdmin()) return true; return misCategorias().includes(String(catId || '')); }
  function categoriasVisibles(soloActivas) { return categorias().filter((c) => (soloActivas ? c.activo !== false : true) && puedeVerCat(c.id)); }
  function nombreAtleta(a) { return ((a.nombres || '') + ' ' + (a.apellidos || '')).trim(); }
  function byName(a, b) { return U.normalizar(nombreAtleta(a)).localeCompare(U.normalizar(nombreAtleta(b))); }
  function atletasDeCat(catId, incluirInactivas) { return ACX.store.tabla('atletas').filter((a) => String(a.categoria_id) === String(catId) && (incluirInactivas || a.estado === 'Activa')).slice().sort(byName); }
  function enPausa(atletaId, fecha) { return ACX.store.tabla('atletas_pausas').some((p) => String(p.atleta_id) === String(atletaId) && p.desde && p.desde <= fecha && (!p.hasta || p.hasta >= fecha)); }
  function nombrePerfil() { return (ACX.auth.perfil() || {}).nombre || ''; }

  // ---------- Temporada ----------
  function temporadas() { return ACX.store.tabla('temporadas').slice().sort((a, b) => Number(b.anio || 0) - Number(a.anio || 0) || String(b.creado_el || '').localeCompare(String(a.creado_el || ''))); }
  function temporada(id) { return id ? ACX.store.get('temporadas', id) : null; }
  function temporadaActiva() { return temporadas().find((t) => t.estado === 'activa') || null; }
  function temporadaPorDefecto() { return temporadaActiva() || temporadas()[0] || null; }
  function cerrada(temporadaId) { const t = temporada(temporadaId); return !!(t && t.estado === 'cerrada'); }
  function fasesDe(temporadaId) { return ACX.store.tabla('temporada_fases').filter((f) => String(f.temporada_id) === String(temporadaId)).slice().sort((a, b) => String(a.desde || '').localeCompare(String(b.desde || '')) || (a.orden || 0) - (b.orden || 0)); }
  function horariosDe(temporadaId) { return ACX.store.tabla('horarios_entrenamiento').filter((h) => String(h.temporada_id) === String(temporadaId)).slice().sort((a, b) => (a.dia_semana || 0) - (b.dia_semana || 0) || String(a.hora_inicio || '').localeCompare(String(b.hora_inicio || ''))); }

  function guardarTemporada(datos, existente) {
    if (!esAdmin()) { U.toast('Solo un administrador puede cambiar la temporada', 'error'); return null; }
    const p = ACX.auth.perfil() || {};
    const fila = Object.assign({}, existente || {}, datos, { id: existente ? existente.id : U.uuid(), creado_por: existente ? existente.creado_por : (p.id || null), creado_por_nombre: existente ? existente.creado_por_nombre : (p.nombre || null) });
    if (!existente) fila.estado = 'planificada';
    ACX.store.put('temporadas', fila);
    ACX.auditoria.registrar({ modulo: 'temporada', registro_id: fila.id, accion: existente ? 'modificar' : 'crear', detalle: (existente ? 'Se editó la temporada ' : 'Se creó la temporada ') + fila.nombre + ' (' + fila.anio + ')' });
    return fila;
  }
  function activarTemporada(t) {
    if (!esAdmin() || !t) return;
    if (t.estado === 'cerrada') { U.toast('Una temporada cerrada no se puede activar', 'error'); return; }
    temporadas().forEach((o) => { if (o.id !== t.id && o.estado === 'activa') { ACX.store.put('temporadas', Object.assign({}, o, { estado: 'planificada' })); ACX.auditoria.registrar({ modulo: 'temporada', registro_id: o.id, accion: 'modificar', detalle: 'La temporada ' + o.nombre + ' pasó a planificada' }); } });
    ACX.store.put('temporadas', Object.assign({}, t, { estado: 'activa' }));
    ACX.auditoria.registrar({ modulo: 'temporada', registro_id: t.id, accion: 'modificar', detalle: 'Se activó la temporada ' + t.nombre + ' (' + t.anio + ')' });
  }
  function cerrarTemporada(t) {
    if (!esAdmin() || !t) return;
    ACX.store.put('temporadas', Object.assign({}, t, { estado: 'cerrada' }));
    ACX.auditoria.registrar({ modulo: 'temporada', registro_id: t.id, accion: 'cerrar', detalle: 'Se cerró la temporada ' + t.nombre + ' (' + t.anio + ')' });
  }
  function guardarFase(temporadaId, datos, existente) {
    if (!esAdmin()) { U.toast('Solo un administrador puede cambiar las fases', 'error'); return null; }
    if (cerrada(temporadaId)) { U.toast('La temporada está cerrada. No se puede cambiar.', 'error'); return null; }
    const previas = fasesDe(temporadaId);
    const orden = existente ? (existente.orden || 0) : (previas.reduce((m, f) => Math.max(m, Number(f.orden || 0)), 0) + 1);
    const fila = Object.assign({}, existente || {}, datos, { id: existente ? existente.id : U.uuid(), temporada_id: temporadaId, orden });
    ACX.store.put('temporada_fases', fila);
    ACX.auditoria.registrar({ modulo: 'temporada', registro_id: temporadaId, accion: 'configurar', detalle: (existente ? 'Se editó la fase ' : 'Se agregó la fase ') + fila.nombre + ' (' + (fila.desde || '') + ' → ' + (fila.hasta || '') + ')' });
    return fila;
  }
  function borrarFase(f) {
    if (!esAdmin() || !f) return;
    if (cerrada(f.temporada_id)) { U.toast('La temporada está cerrada. No se puede cambiar.', 'error'); return; }
    ACX.store.del('temporada_fases', f.id);
    ACX.auditoria.registrar({ modulo: 'temporada', registro_id: f.temporada_id, accion: 'configurar', detalle: 'Se eliminó la fase ' + f.nombre });
  }
  function guardarHorario(temporadaId, datos, existente) {
    if (!esAdmin()) { U.toast('Solo un administrador puede cambiar los horarios', 'error'); return null; }
    if (cerrada(temporadaId)) { U.toast('La temporada está cerrada. No se puede cambiar.', 'error'); return null; }
    const fila = Object.assign({}, existente || {}, datos, { id: existente ? existente.id : U.uuid(), temporada_id: temporadaId, activo: existente ? existente.activo !== false : true });
    ACX.store.put('horarios_entrenamiento', fila);
    ACX.auditoria.registrar({ modulo: 'temporada', registro_id: temporadaId, accion: 'configurar', detalle: (existente ? 'Se editó el horario de ' : 'Se agregó el horario de ') + DIAS[fila.dia_semana] + ' ' + (fila.hora_inicio || '') + ' · ' + nombreCat(fila.categoria_id) });
    return fila;
  }
  function borrarHorario(h) {
    if (!esAdmin() || !h) return;
    if (cerrada(h.temporada_id)) { U.toast('La temporada está cerrada. No se puede cambiar.', 'error'); return; }
    ACX.store.del('horarios_entrenamiento', h.id);
    ACX.auditoria.registrar({ modulo: 'temporada', registro_id: h.temporada_id, accion: 'configurar', detalle: 'Se eliminó un horario de entrenamiento (' + DIAS[h.dia_semana] + ' ' + nombreCat(h.categoria_id) + ')' });
  }

  // ---------- Entrenamientos ----------
  function entrenamientos(filtro) {
    filtro = filtro || {};
    return ACX.store.tabla('entrenamientos').filter((e) => {
      if (!puedeVerCat(e.categoria_id)) return false;
      if (filtro.temporadaId && String(e.temporada_id) !== String(filtro.temporadaId)) return false;
      if (filtro.categoriaId && String(e.categoria_id) !== String(filtro.categoriaId)) return false;
      if (filtro.estado && e.estado !== filtro.estado) return false;
      if (filtro.mes && !String(e.fecha || '').startsWith(filtro.mes)) return false;
      if (filtro.desde && String(e.fecha || '') < filtro.desde) return false;
      if (filtro.hasta && String(e.fecha || '') > filtro.hasta) return false;
      return true;
    }).slice().sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')) || String(a.hora_inicio || '').localeCompare(String(b.hora_inicio || '')) || String(b.creado_el || '').localeCompare(String(a.creado_el || '')));
  }
  function proximoEntrenamiento(catFiltro) {
    const hoy = U.hoyISO();
    return ACX.store.tabla('entrenamientos').filter((e) => e.estado === 'programado' && String(e.fecha || '') >= hoy && puedeVerCat(e.categoria_id) && (!catFiltro || String(e.categoria_id) === String(catFiltro)))
      .sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)) || String(a.hora_inicio || '').localeCompare(String(b.hora_inicio || '')))[0] || null;
  }
  function guardarEntrenamiento(datos, existente) {
    const p = ACX.auth.perfil() || {};
    if (!puedeVerCat(datos.categoria_id)) { U.toast('No puedes cambiar sesiones de esa categoría', 'error'); return null; }
    if (existente && !puedeVerCat(existente.categoria_id)) { U.toast('No puedes cambiar esta sesión', 'error'); return null; }
    if (cerrada(datos.temporada_id)) { U.toast('La temporada está cerrada. No se puede cambiar.', 'error'); return null; }
    const fila = Object.assign({}, existente || {}, datos, { id: existente ? existente.id : U.uuid(), creado_por: existente ? existente.creado_por : (p.id || null), creado_por_nombre: existente ? existente.creado_por_nombre : (p.nombre || null) });
    if (!existente) fila.estado = 'programado';
    ACX.store.put('entrenamientos', fila);
    ACX.auditoria.registrar({ modulo: 'entrenamientos', registro_id: fila.id, accion: existente ? 'modificar' : 'crear', detalle: (existente ? 'Se editó el entrenamiento del ' : 'Se programó un entrenamiento del ') + U.fecha(fila.fecha) + ' · ' + nombreCat(fila.categoria_id) + (fila.contenido ? ' · ' + fila.contenido : '') });
    return fila;
  }
  function cancelarEntrenamiento(e, motivo) {
    if (!puedeVerCat(e.categoria_id)) { U.toast('No puedes cambiar esta sesión', 'error'); return false; }
    if (cerrada(e.temporada_id)) { U.toast('La temporada está cerrada. No se puede cambiar.', 'error'); return false; }
    if (!motivo || !String(motivo).trim()) { U.toast('Escribe el motivo de la cancelación', 'error'); return false; }
    ACX.store.put('entrenamientos', Object.assign({}, e, { estado: 'cancelado', motivo_cancelacion: String(motivo).trim() }));
    ACX.auditoria.registrar({ modulo: 'entrenamientos', registro_id: e.id, accion: 'cancelar', detalle: 'Se canceló el entrenamiento del ' + U.fecha(e.fecha) + ' · ' + nombreCat(e.categoria_id), motivo: String(motivo).trim() });
    return true;
  }
  function generarRepeticion(d) {
    const t = temporada(d.temporadaId);
    if (!t) return { n: 0, error: 'Primero crea y activa una temporada' };
    if (t.estado === 'cerrada') return { n: 0, error: 'La temporada está cerrada' };
    if (!puedeVerCat(d.categoriaId)) return { n: 0, error: 'Elige una categoría de tus categorías asignadas' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.desde || '') || !/^\d{4}-\d{2}-\d{2}$/.test(d.hasta || '')) return { n: 0, error: 'Escribe las fechas desde y hasta' };
    if (d.hasta < d.desde) return { n: 0, error: 'La fecha hasta no puede ser antes de la fecha desde' };
    const dia = Number(d.dia_semana);
    if (!(dia >= 1 && dia <= 7)) return { n: 0, error: 'Elige el día de la semana' };
    const objetivoJs = dia % 7;
    const existentes = new Set(ACX.store.tabla('entrenamientos').filter((e) => e.estado !== 'cancelado').map((e) => e.categoria_id + '|' + e.fecha + '|' + (e.hora_inicio || '')));
    let n = 0, guard = 0;
    const cur = new Date(d.desde + 'T12:00:00');
    const fin = new Date(d.hasta + 'T12:00:00');
    while (cur <= fin && guard < 400) {
      guard++;
      if (cur.getDay() === objetivoJs) {
        const fecha = cur.getFullYear() + '-' + pad(cur.getMonth() + 1) + '-' + pad(cur.getDate());
        const clave = d.categoriaId + '|' + fecha + '|' + (d.hora_inicio || '');
        if (!existentes.has(clave)) {
          guardarEntrenamiento({ temporada_id: d.temporadaId, categoria_id: d.categoriaId, fecha, hora_inicio: d.hora_inicio || null, hora_fin: d.hora_fin || null, lugar: d.lugar || null, fase: d.fase || null, contenido: d.contenido || null, entrenador_id: (ACX.auth.perfil() || {}).id || null, entrenador_nombre: d.entrenador_nombre || nombrePerfil(), notas: null }, null);
          existentes.add(clave); n++;
        }
      }
      cur.setDate(cur.getDate() + 1);
    }
    return { n };
  }

  // ---------- Asistencia ----------
  function asistenciasDe(entrenamientoId) { return ACX.store.tabla('asistencias').filter((a) => String(a.entrenamiento_id) === String(entrenamientoId)); }
  function guardarAsistencia(ent, filas) {
    if (!puedeVerCat(ent.categoria_id)) { U.toast('No puedes pasar lista en esa categoría', 'error'); return false; }
    if (cerrada(ent.temporada_id)) { U.toast('La temporada está cerrada. No se puede cambiar.', 'error'); return false; }
    if (ent.estado === 'cancelado') { U.toast('La sesión está cancelada', 'error'); return false; }
    const p = ACX.auth.perfil() || {};
    filas.forEach((f) => {
      ACX.store.put('asistencias', Object.assign({}, f, { entrenamiento_id: ent.id, categoria_id: ent.categoria_id, fecha: ent.fecha, registrado_por: p.id || null, registrado_por_nombre: p.nombre || null }));
    });
    let sesion = ent;
    if (ent.estado !== 'realizado') {
      sesion = Object.assign({}, ent, { estado: 'realizado' });
      ACX.store.put('entrenamientos', sesion);
    }
    const resumen = filas.reduce((m, f) => { m[f.estado] = (m[f.estado] || 0) + 1; return m; }, {});
    ACX.auditoria.registrar({ modulo: 'asistencia', registro_id: ent.id, accion: 'tomar_asistencia', detalle: 'Asistencia del ' + U.fecha(ent.fecha) + ' · ' + nombreCat(ent.categoria_id) + ' · ' + filas.length + ' atletas (presentes ' + (resumen.presente || 0) + ', tarde ' + (resumen.tarde || 0) + ', ausentes ' + ((resumen.ausente_justificada || 0) + (resumen.ausente || 0)) + ', pausa ' + (resumen.pausa || 0) + ')' });
    return sesion;
  }
  function resumenAsistencia(filtro) {
    filtro = filtro || {};
    const map = {};
    ACX.store.tabla('asistencias').forEach((a) => {
      if (!puedeVerCat(a.categoria_id)) return;
      if (filtro.categoriaId && String(a.categoria_id) !== String(filtro.categoriaId)) return;
      if (filtro.atletaId && String(a.atleta_id) !== String(filtro.atletaId)) return;
      if (filtro.desde && String(a.fecha || '') < filtro.desde) return;
      if (filtro.hasta && String(a.fecha || '') > filtro.hasta) return;
      const k = String(a.atleta_id);
      if (!map[k]) map[k] = { atleta_id: a.atleta_id, atleta_nombre: a.atleta_nombre || '', atleta_codigo: a.atleta_codigo || '', categoria_id: a.categoria_id, registradas: 0, presentes: 0, tarde: 0, justificadas: 0, ausentes: 0, pausas: 0, pct: null };
      const r = map[k];
      r.atleta_nombre = a.atleta_nombre || r.atleta_nombre; r.atleta_codigo = a.atleta_codigo || r.atleta_codigo; r.categoria_id = a.categoria_id;
      r.registradas++;
      if (a.estado === 'presente') r.presentes++;
      else if (a.estado === 'tarde') r.tarde++;
      else if (a.estado === 'ausente_justificada') r.justificadas++;
      else if (a.estado === 'ausente') r.ausentes++;
      else if (a.estado === 'pausa') r.pausas++;
    });
    return Object.keys(map).map((k) => {
      const r = map[k];
      const base = r.presentes + r.tarde + r.justificadas + r.ausentes;
      r.pct = base > 0 ? ((r.presentes + r.tarde) / base) * 100 : null;
      return r;
    }).sort((a, b) => U.normalizar(a.atleta_nombre).localeCompare(U.normalizar(b.atleta_nombre)));
  }

  // ---------- Evaluaciones ----------
  function evaluaciones(filtro) {
    filtro = filtro || {};
    const q = U.normalizar(filtro.q || '');
    return ACX.store.tabla('evaluaciones').filter((e) => {
      if (!puedeVerCat(e.categoria_id)) return false;
      if (filtro.temporadaId && String(e.temporada_id) !== String(filtro.temporadaId)) return false;
      if (filtro.categoriaId && String(e.categoria_id) !== String(filtro.categoriaId)) return false;
      if (filtro.atletaId && String(e.atleta_id) !== String(filtro.atletaId)) return false;
      if (q && !U.normalizar([e.atleta_nombre, e.atleta_codigo, e.nivel, e.posicion, nombreCat(e.categoria_id), e.evaluador_nombre].join(' ')).includes(q)) return false;
      return true;
    }).slice().sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')) || String(b.creado_el || '').localeCompare(String(a.creado_el || '')));
  }
  function evaluacionAnterior(atletaId, fecha, excluirId) {
    return ACX.store.tabla('evaluaciones').filter((e) => String(e.atleta_id) === String(atletaId) && e.id !== excluirId && String(e.fecha || '') < String(fecha || '')).sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')))[0] || null;
  }
  function mapaFundamentos(e) {
    const m = {};
    (Array.isArray(e && e.fundamentos) ? e.fundamentos : []).forEach((f) => { if (f && f.fundamento) m[f.fundamento] = f; });
    return m;
  }
  function comparar(actual, anterior) {
    const ma = mapaFundamentos(actual), mp = mapaFundamentos(anterior);
    const nombres = Array.from(new Set(fundamentos().concat(Object.keys(ma), Object.keys(mp))));
    const fund = nombres.map((n) => {
      const a = ma[n] && num(ma[n].nota) !== null ? num(ma[n].nota) : null;
      const b = mp[n] && num(mp[n].nota) !== null ? num(mp[n].nota) : null;
      return { fundamento: n, actual: a, anterior: b, delta: a !== null && b !== null ? a - b : null, comentario: (ma[n] && ma[n].comentario) || '' };
    });
    const unidades = pruebasUnidades();
    const pa = (actual && actual.pruebas) || {}, pp = (anterior && anterior.pruebas) || {};
    const claves = Array.from(new Set(Object.keys(unidades).concat(Object.keys(pa), Object.keys(pp))));
    const pr = claves.map((k) => {
      const a = num(pa[k]), b = num(pp[k]);
      return { prueba: k, nombre: nombrePrueba(k), unidad: unidades[k] || '', actual: a, anterior: b, delta: a !== null && b !== null ? a - b : null };
    });
    return { fundamentos: fund, pruebas: pr };
  }
  function guardarEvaluacion(datos, existente) {
    const p = ACX.auth.perfil() || {};
    if (!puedeVerCat(datos.categoria_id)) { U.toast('No puedes evaluar atletas de esa categoría', 'error'); return null; }
    if (existente && !puedeVerCat(existente.categoria_id)) { U.toast('No puedes cambiar esta evaluación', 'error'); return null; }
    if (cerrada(datos.temporada_id)) { U.toast('La temporada está cerrada. No se puede cambiar.', 'error'); return null; }
    const fila = Object.assign({}, existente || {}, datos, { id: existente ? existente.id : U.uuid(), evaluador_id: existente ? existente.evaluador_id : (p.id || null), evaluador_nombre: existente ? existente.evaluador_nombre : (p.nombre || null) });
    ACX.store.put('evaluaciones', fila);
    ACX.auditoria.registrar({ modulo: 'evaluaciones', registro_id: fila.id, accion: existente ? 'modificar' : 'crear', detalle: (existente ? 'Se editó la evaluación de ' : 'Se registró una evaluación de ') + (fila.atleta_nombre || '') + ' · ' + U.fecha(fila.fecha) + (fila.nivel ? ' · ' + fila.nivel : '') });
    return fila;
  }

  // ---------- Partidos ----------
  function partidos(filtro) {
    filtro = filtro || {};
    return ACX.store.tabla('partidos').filter((p) => {
      if (!puedeVerCat(p.categoria_id)) return false;
      if (filtro.temporadaId && String(p.temporada_id) !== String(filtro.temporadaId)) return false;
      if (filtro.categoriaId && String(p.categoria_id) !== String(filtro.categoriaId)) return false;
      if (filtro.estado && p.estado !== filtro.estado) return false;
      if (filtro.desde && String(p.fecha || '') < filtro.desde) return false;
      if (filtro.hasta && String(p.fecha || '') > filtro.hasta) return false;
      return true;
    }).slice().sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')) || String(a.hora || '').localeCompare(String(b.hora || '')));
  }
  function proximoPartido() {
    const hoy = U.hoyISO();
    return ACX.store.tabla('partidos').filter((p) => p.estado === 'programado' && String(p.fecha || '') >= hoy && puedeVerCat(p.categoria_id))
      .sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)) || String(a.hora || '').localeCompare(String(b.hora || '')))[0] || null;
  }
  function convocadosDe(partidoId) { return ACX.store.tabla('partido_atletas').filter((p) => String(p.partido_id) === String(partidoId)); }
  function resultadoTexto(p) {
    if (!p || p.estado !== 'jugado' || p.sets_favor === null || p.sets_favor === undefined || p.sets_contra === null || p.sets_contra === undefined) return '';
    return Number(p.sets_favor) + ' – ' + Number(p.sets_contra);
  }
  function guardarPartido(datos, existente) {
    const p = ACX.auth.perfil() || {};
    if (!puedeVerCat(datos.categoria_id)) { U.toast('No puedes cambiar partidos de esa categoría', 'error'); return null; }
    if (existente && !puedeVerCat(existente.categoria_id)) { U.toast('No puedes cambiar este partido', 'error'); return null; }
    if (cerrada(datos.temporada_id)) { U.toast('La temporada está cerrada. No se puede cambiar.', 'error'); return null; }
    const fila = Object.assign({}, existente || {}, datos, { id: existente ? existente.id : U.uuid(), creado_por: existente ? existente.creado_por : (p.id || null), creado_por_nombre: existente ? existente.creado_por_nombre : (p.nombre || null) });
    if (!existente) fila.estado = 'programado';
    ACX.store.put('partidos', fila);
    ACX.auditoria.registrar({ modulo: 'partidos', registro_id: fila.id, accion: existente ? 'modificar' : 'crear', detalle: (existente ? 'Se editó el partido contra ' : 'Se programó un partido contra ') + (fila.rival || '') + ' · ' + U.fecha(fila.fecha) + ' · ' + nombreCat(fila.categoria_id) });
    return fila;
  }
  function suspenderPartido(p, motivo) {
    if (!puedeVerCat(p.categoria_id)) { U.toast('No puedes cambiar este partido', 'error'); return false; }
    if (cerrada(p.temporada_id)) { U.toast('La temporada está cerrada. No se puede cambiar.', 'error'); return false; }
    if (!motivo || !String(motivo).trim()) { U.toast('Escribe el motivo de la suspensión', 'error'); return false; }
    ACX.store.put('partidos', Object.assign({}, p, { estado: 'suspendido', motivo_suspension: String(motivo).trim() }));
    ACX.auditoria.registrar({ modulo: 'partidos', registro_id: p.id, accion: 'suspender', detalle: 'Se suspendió el partido contra ' + (p.rival || '') + ' del ' + U.fecha(p.fecha), motivo: String(motivo).trim() });
    return true;
  }
  function guardarActa(partido, resumen, filas) {
    if (!puedeVerCat(partido.categoria_id)) { U.toast('No puedes cambiar este partido', 'error'); return null; }
    if (cerrada(partido.temporada_id)) { U.toast('La temporada está cerrada. No se puede cambiar.', 'error'); return null; }
    const p = ACX.auth.perfil() || {};
    filas.forEach((f) => {
      ACX.store.put('partido_atletas', Object.assign({}, f, { partido_id: partido.id, categoria_id: partido.categoria_id }));
    });
    const fila = Object.assign({}, partido, { estado: 'jugado', sets_favor: resumen.sets_favor, sets_contra: resumen.sets_contra, parciales: resumen.parciales || null });
    ACX.store.put('partidos', fila);
    const res = Number(resumen.sets_favor) > Number(resumen.sets_contra) ? 'ganó' : (Number(resumen.sets_favor) < Number(resumen.sets_contra) ? 'perdió' : 'empató');
    ACX.auditoria.registrar({ modulo: 'partidos', registro_id: partido.id, accion: 'modificar', detalle: 'Resultado del partido contra ' + (partido.rival || '') + ': ' + res + ' ' + resumen.sets_favor + '–' + resumen.sets_contra + ' (' + U.fecha(partido.fecha) + ') · ' + filas.filter((x) => x.convocada).length + ' convocadas' });
    return fila;
  }

  // ---------- Estadísticas ----------
  function partidosJugados(filtro) {
    return partidos(Object.assign({}, filtro || {}, { estado: 'jugado' }));
  }
  function estadisticasAtletas(filtro) {
    filtro = filtro || {};
    const ids = new Set(partidosJugados(filtro).map((p) => String(p.id)));
    const mapa = {};
    if (ids.size) {
      ACX.store.tabla('partido_atletas').forEach((r) => {
        if (!ids.has(String(r.partido_id))) return;
        if (!puedeVerCat(r.categoria_id)) return;
        if (filtro.categoriaId && String(r.categoria_id) !== String(filtro.categoriaId)) return;
        const tieneStats = STATS.some((s) => Number(r[s[0]] || 0) > 0);
        if (r.convocada === false && !tieneStats) return;
        const k = String(r.atleta_id);
        if (!mapa[k]) mapa[k] = { atleta_id: r.atleta_id, atleta_nombre: r.atleta_nombre || '', atleta_codigo: r.atleta_codigo || '', categoria_id: r.categoria_id, partidos: 0, puntos: 0, saques: 0, aces: 0, ataques: 0, bloqueos: 0, defensas: 0, errores: 0, promedio: 0, asistencia: null };
        const m = mapa[k];
        m.partidos++; STATS.forEach((s) => { m[s[0]] += Number(r[s[0]] || 0); });
        m.atleta_nombre = r.atleta_nombre || m.atleta_nombre; m.categoria_id = r.categoria_id;
      });
    }
    // Asistencia en el mismo rango y categoría
    resumenAsistencia({ categoriaId: filtro.categoriaId, desde: filtro.desde, hasta: filtro.hasta }).forEach((a) => {
      const k = String(a.atleta_id);
      if (!mapa[k]) {
        mapa[k] = { atleta_id: a.atleta_id, atleta_nombre: a.atleta_nombre, atleta_codigo: a.atleta_codigo, categoria_id: a.categoria_id, partidos: 0, puntos: 0, saques: 0, aces: 0, ataques: 0, bloqueos: 0, defensas: 0, errores: 0, promedio: 0, asistencia: null };
      }
      mapa[k].asistencia = a.pct;
      if (!mapa[k].atleta_nombre) mapa[k].atleta_nombre = a.atleta_nombre;
    });
    return Object.keys(mapa).map((k) => { const m = mapa[k]; m.promedio = m.partidos > 0 ? m.puntos / m.partidos : 0; return m; });
  }
  function resumenCategorias(filtro) {
    filtro = filtro || {};
    const ps = partidosJugados(filtro);
    const mapa = {};
    categoriasVisibles(false).forEach((c) => { if (!filtro.categoriaId || String(c.id) === String(filtro.categoriaId)) mapa[String(c.id)] = { categoria_id: c.id, nombre: c.nombre, jugados: 0, ganados: 0, perdidos: 0, sets_favor: 0, sets_contra: 0 }; });
    ps.forEach((p) => {
      const k = String(p.categoria_id);
      if (!mapa[k]) mapa[k] = { categoria_id: p.categoria_id, nombre: nombreCat(p.categoria_id), jugados: 0, ganados: 0, perdidos: 0, sets_favor: 0, sets_contra: 0 };
      const m = mapa[k];
      m.jugados++;
      m.sets_favor += Number(p.sets_favor || 0); m.sets_contra += Number(p.sets_contra || 0);
      if (Number(p.sets_favor || 0) > Number(p.sets_contra || 0)) m.ganados++;
      else if (Number(p.sets_favor || 0) < Number(p.sets_contra || 0)) m.perdidos++;
    });
    return Object.keys(mapa).map((k) => mapa[k]).sort((a, b) => U.normalizar(a.nombre).localeCompare(U.normalizar(b.nombre)));
  }

  ACX.deportivo = {
    DIAS, STATS, CONDICIONES, ESTADOS_ASISTENCIA, ESTADOS_PARTIDO, ESTADOS_SESION, ESTADOS_TEMPORADA,
    num, fases, fundamentos, posiciones, niveles, pruebasUnidades, nombrePrueba, badgeDe,
    categorias, nombreCat, esAdmin, misCategorias, puedeVerCat, categoriasVisibles, nombreAtleta, byName, atletasDeCat, enPausa, nombrePerfil,
    temporadas, temporada, temporadaActiva, temporadaPorDefecto, cerrada, fasesDe, horariosDe,
    guardarTemporada, activarTemporada, cerrarTemporada, guardarFase, borrarFase, guardarHorario, borrarHorario,
    entrenamientos, proximoEntrenamiento, guardarEntrenamiento, cancelarEntrenamiento, generarRepeticion,
    asistenciasDe, guardarAsistencia, resumenAsistencia,
    evaluaciones, evaluacionAnterior, mapaFundamentos, comparar, guardarEvaluacion,
    partidos, proximoPartido, convocadosDe, resultadoTexto, guardarPartido, suspenderPartido, guardarActa,
    partidosJugados, estadisticasAtletas, resumenCategorias
  };
})(window.ACX);
