// AcademyX · Configuración de conexión con Supabase
// La llave pública (anon) es segura para el navegador: los permisos reales los aplica la base de datos (RLS).
window.ACX_CONFIG = {
  SUPABASE_URL: 'https://jqbunlodenvcfbeaspvq.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpxYnVubG9kZW52Y2ZiZWFzcHZxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2NDMwMTgsImV4cCI6MjExMzIxOTAxOH0.9vVjIKXgBt1TucJaSs01tAHF5vOyBQ8QjOP-RYG5FQo',
  // Llave pública de Cloudflare Turnstile (verificación anti-robots). La llave secreta está solo en Supabase.
  TURNSTILE_SITE_KEY: '0x4AAAAAAG7q-D8WwHjSYVVy',
  APP_NOMBRE: 'AcademyX',
  APP_ACADEMIA: 'Palmira Volleyball Academy',
  VERSION: '1.0.0 · Etapa 1'
};
