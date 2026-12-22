# AcademyX · Palmira Volleyball Academy

App web instalable (PWA) para administrar la academia. **Etapas 1 (base), 2 (Finanzas), 3 (Gastos y cierre), 4 (Deportivo), 5 (Seguridad) y 6 (Programas y administración)** completas.
La app arranca **vacía**: no trae atletas, precios, becas ni personal. Todo lo llena el usuario.

## Qué incluye la Etapa 1

- Bienvenida, iniciar sesión, recuperar contraseña y crear la cuenta del primer administrador.
- Asistente de configuración inicial (se puede omitir) y Configuración completa: academia, control, precios y reglas de cobro, categorías, métodos y conceptos de pago, uniforme, Summer Camp, fondo, evaluaciones, listas, recordatorios y seguridad.
- Usuarios y roles: administrador (todo) y entrenador (solo lo deportivo de sus categorías; unidad Padre/Tutor preparada pero inactiva). Auditoría automática.
- Apariencia: colores RGB editables, vista previa en vivo, aviso de contraste, guardar tema, aplicar a la academia o a mi cuenta y restablecer (#000000 / #FFFFFF).
- Atletas: listado con búsqueda, filtros y contadores; ficha con pestañas; código PAL único; detección de posibles duplicadas; pausas y bajas; cambio manual de categoría con motivo y autorizador; datos sensibles solo para administradores; impresión/PDF de la ficha.
- Sin internet: guardado local en el dispositivo y cola de cambios pendientes que se envía a la nube al volver la conexión. Botón de sincronizar y estado visible.
- Copias de seguridad: exportar e importar en Excel (.xlsx) con vista previa y confirmación; copia local (.json) con contraseña opcional; historial y aviso a los 30 días.

## Qué incluye la Etapa 2 · Finanzas

- **Cuotas**: tabla anual por atleta con las 24 quincenas o 12 meses, anualidad y uniforme; vencimientos 15 y 30, tolerancia, días de gracia, becas, bloqueo por atrasos y PDF.
- **Cobrar**: registro rápido con deuda sugerida; monto completo en mensualidad y quincena, abonos en anualidad y uniforme; recibo numerado para imprimir o PDF y WhatsApp.
- **Recibos**: historial de recibos de pagos y recibos personalizados libres (plantilla editable y serie configurable), anulación con motivo sin borrar y aviso de saltos en la numeración.
- **Estado de cuenta** por atleta con impresión y envío por WhatsApp.
- **Recordatorios**: bandeja de avisos antes, el día y después del vencimiento, plantillas editables, botón de WhatsApp, marcar avisado e historial.
- **Becas**: cubren mensualidad y/o anualidad (nunca uniforme), autorizan solo Karl o Mia, renovar, retirar y resumen de costo cubierto.
- **Panel** con cobros del mes, atrasos y bloqueos, y accesos rápidos de Finanzas.
- Las tablas nuevas están en `supabase/etapa2.sql` (solo administradores; RLS activo).

## Qué incluye la Etapa 3 · Gastos, otros ingresos, presupuesto y cierre mensual

- **Gastos** y **otros ingresos** (distintos de las cuotas): registro con fecha, categoría o tipo, descripción, monto, método, nota y anulación con motivo (no se borran).
- **Presupuesto** mensual por año, tipo y categoría, con comparación contra lo real.
- **Cierre mensual**: foto de totales, bloqueo del mes y reapertura con motivo.
- Las tablas nuevas están en `supabase/etapa3.sql` (solo administradores; RLS activo).

## Qué incluye la Etapa 4 · Deportivo

- **Temporada** con fases del plan anual y horarios habituales por categoría (solo el administrador los cambia).
- **Entrenamientos** por categoría, con estado, contenido y notas.
- **Asistencia** por sesión y atleta (presente, tarde, ausente justificada, ausente, pausa).
- **Evaluaciones** técnicas y pruebas físicas con fortalezas y plan.
- **Partidos** con convocatoria y estadísticas por atleta; **estadísticas** y vista **deportivo**.
- El administrador ve y cambia todo; el entrenador solo lo deportivo de sus categorías asignadas.
- Las tablas nuevas están en `supabase/etapa4.sql`.

## Qué incluye la Etapa 5 · Seguridad

- **Contraseña mínima de 8 caracteres** al crear usuarios y al restablecer contraseñas.
- **Verificación anti-robots (CAPTCHA)** con Cloudflare Turnstile en entrar, recuperar contraseña, crear cuenta y mi cuenta. El widget usa el tema oscuro, idioma español y los dominios de producción y localhost.
- **Verificación en dos pasos (2FA)** con aplicación de autenticación (TOTP), opcional por ahora, desde Mi cuenta.
- **Recuperar contraseña con 2FA activo**: después del enlace, la app pide el código de 6 dígitos antes de guardar la contraseña nueva.
- **Revocar sesiones**: al restablecer o cambiar la contraseña se cierran las sesiones abiertas; al desactivar un usuario se cierran todas.
- **Entrar con usuario** sin revelar el correo a anónimos: la base solo devuelve el correo si el usuario y la contraseña son correctos. Se eliminó la función que exponía el correo por usuario.
- **Validación de categoría en la base**: la asistencia, las evaluaciones y la convocatoria de un entrenador solo aceptan atletas de sus categorías.
- **Límite de intentos en el dispositivo**: 8 fallos bloquean el inicio de sesión por 15 minutos.
- El SQL de seguridad está en `supabase/etapa5.sql` y el ajuste de permisos del entrenador en `supabase/etapa5-permisos-entrenador.sql`.

## Qué incluye la Etapa 6 · Programas y administración

- **Fondo de emergencia**: aportes y retiros con saldo disponible.
- **Eventos**: torneos, clínicas, actividades y recaudaciones con fecha, lugar, categoría, presupuesto y estado.
- **Patrocinadores**: contactos, tipo de aporte, monto, vencimiento y avisos de los que vencen en 30 días.
- **Viajes**: salidas con destino, fechas, categoría, transporte y costo por atleta.
- **Summer Camp**: inscripciones, pagos y saldo de cada participante; la tarifa base se toma de Configuración → Summer Camp.
- **Personal**: entrenadores, asistentes y administración con cargo, contacto, honorario mensual y estado.
- **Implementos**: balones, redes, conos y uniformes con cantidad, estado, ubicación y costo.
- **Revisión** (deportivo): pendientes de tus categorías: entrenamientos realizados sin asistencia, partidos jugados sin acta y atletas activas sin evaluación. El administrador ve todo y el entrenador solo sus categorías.
- Las tablas nuevas están en `supabase/etapa6.sql` (solo administradores; RLS activo). Todas las secciones anteriores del menú ya están construidas: no queda ninguna marcada "pronto".

## Tecnología (gratuita)

- **Supabase** (proyecto `jqbunlodenvcfbeaspvq`): inicio de sesión y base de datos (tablas vacías, permisos RLS).
- **Vercel**: publica la web (archivos estáticos, sin compilación).
- **GitHub**: guarda el código.
- El navegador habla con Supabase por su API REST; la llave pública está en `js/config.js` y la seguridad real la aplica la base de datos con RLS.

## Base de datos

Los archivos SQL están en `supabase/`:

1. `tablas.sql` — crea las tablas (vacías) y la fila de academia vacía.
2. `permisos.sql` — activa RLS y define quién ve y cambia qué.
3. `funciones.sql` — primer administrador, alta/edición de usuarios y búsqueda de correo por usuario.
4. `etapa2.sql` — tablas de Finanzas: pagos y recibos, becas y recordatorios (solo administradores).
5. `etapa3.sql` — gastos, otros ingresos, presupuestos y cierres mensuales (solo administradores).
6. `etapa4.sql` — deportivo: temporadas, fases, horarios, entrenamientos, asistencias, evaluaciones, partidos y convocatoria.
7. `etapa5.sql` — seguridad de acceso: login por usuario sin revelar correo, contraseña mínima, revocación de sesiones y validación de categoría del entrenador.
8. `etapa5-permisos-entrenador.sql` — quita al entrenador la lectura de métodos y conceptos de pago y limita el registro de auditoría a su propio usuario.
9. `etapa6.sql` — fondo de emergencia, eventos, patrocinadores, viajes, Summer Camp, personal e implementos (solo administradores).

## Publicar y actualizar

1. Subir el código a GitHub.
2. En Vercel: importar el repositorio (o desplegar con `vercel`). No hay paso de compilación; la carpeta raíz es la web.
3. Para actualizar: subir los cambios a GitHub; Vercel publica solo. Si se agregan archivos nuevos, añadirlos también a la lista `PRECACHE` de `service-worker.js` y subir su versión.

## Instalar la app (PWA)

- **Android / Windows (Chrome o Edge):** botón "Instalar app" en la portada, o menú del navegador → Instalar app.
- **iPhone (Safari):** Añadir a pantalla de inicio.

## Uso sin conexión

El primer inicio de sesión necesita internet. Después, la app abre sin conexión con los datos guardados en el dispositivo. Los cambios se guardan localmente y se sincronizan solos al volver la conexión (o con el botón de estado en la barra superior).

## Notas

- Los 6 Excel originales de la academia no se tocan ni se importan. Excel se usa solo para copias de seguridad.
- Restablecer la contraseña de un usuario: en **Usuarios → Contraseña** (solo administrador).
- Los datos de salud de menores solo los ve el administrador, y al mostrarlos queda registro en auditoría.
- CAPTCHA: la llave pública de Turnstile está en `js/config.js` (`TURNSTILE_SITE_KEY`) y la llave secreta solo se guarda en Supabase (Authentication → Attack Protection). La política CSP de `vercel.json` permite `challenges.cloudflare.com`.
- No dejar datos de prueba en la base: las pruebas de seguridad usan usuarios temporales que se borran al terminar.
