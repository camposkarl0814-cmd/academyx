// AcademyX · Service Worker: guarda la app en el dispositivo para usarla sin internet
const CACHE = 'academix-etapa6-v1';

const PRECACHE = [
  'index.html', 'entrar.html', 'crear-cuenta.html', 'recuperar.html', 'configurar-perfil.html',
  'panel.html', 'mas.html', 'atletas.html', 'ficha-atleta.html', 'usuarios.html', 'configuracion.html',
  'apariencia.html', 'auditoria.html', 'copias.html', 'mi-cuenta.html', 'cobrar.html',
  'cuotas.html', 'recibos.html', 'becas.html', 'recordatorios.html',
  'gastos.html', 'otros-ingresos.html', 'presupuesto.html', 'cierre-mensual.html',
  'temporada.html', 'entrenamientos.html', 'asistencia.html', 'evaluaciones.html', 'partidos.html', 'estadisticas.html', 'revision.html',
  'fondo.html', 'eventos.html', 'patrocinadores.html', 'viajes.html', 'summer-camp.html', 'personal.html', 'implementos.html',
  'manifest.json',
  'css/estilos.css', 'css/componentes.css', 'css/panel.css', 'css/impresion.css',
  'js/config.js', 'js/componentes.js', 'js/offline.js', 'js/auth.js', 'js/permisos.js', 'js/validaciones.js',
  'js/busqueda.js', 'js/auditoria.js', 'js/reportes.js', 'js/dashboard.js', 'js/atletas.js', 'js/usuarios.js',
  'js/configuracion.js', 'js/apariencia.js', 'js/xlsx.js', 'js/respaldo.js', 'js/app.js',
  'js/finanzas.js', 'js/finanzas-ui.js', 'js/finanzas-recibos.js', 'js/cuotas.js', 'js/cobrar.js', 'js/recibos.js',
  'js/becas.js', 'js/recordatorios.js', 'js/ficha-finanzas.js', 'js/config-finanzas.js',
  'js/finanzas3.js', 'js/gastos.js', 'js/otros-ingresos.js', 'js/presupuesto.js', 'js/cierre.js',
  'js/deportivo.js', 'js/temporada.js', 'js/entrenamientos.js', 'js/asistencia.js', 'js/evaluaciones.js', 'js/partidos.js', 'js/estadisticas.js', 'js/ficha-deportivo.js',
  'js/programas.js', 'js/revision.js',
  'icons/favicon.ico', 'icons/favicon.svg', 'icons/favicon-48.png', 'icons/icon-180.png', 'icons/icon-192.png',
  'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'img/logos/horizontal-blanco.svg', 'img/logos/horizontal-negro.svg',
  'img/logos/vertical-blanco.svg', 'img/logos/simbolo-blanco.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Solo cachear archivos propios de la app; la nube (Supabase) siempre va a la red
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((cacheado) => {
      const red = fetch(req).then((resp) => {
        if (resp && resp.ok && resp.type === 'basic') {
          const copia = resp.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copia));
        }
        return resp;
      }).catch(() => {
        if (cacheado) return cacheado;
        if (req.mode === 'navigate') return caches.match('index.html');
        return new Response('Sin conexión', { status: 503, statusText: 'Sin conexión' });
      });
      if (cacheado) { event.waitUntil(red.catch(() => {})); return cacheado; }
      return red;
    })
  );
});
