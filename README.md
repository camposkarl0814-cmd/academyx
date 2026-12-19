# AcademyX · Palmira Volleyball Academy

App web instalable (PWA) para administrar la academia. **Etapa 1: base.**
La app arranca **vacía**: no trae atletas, precios, becas ni personal. Todo lo llena el usuario.

## Qué incluye la Etapa 1

- Bienvenida, iniciar sesión, recuperar contraseña y crear la cuenta del primer administrador.
- Asistente de configuración inicial (se puede omitir) y Configuración completa: academia, control, precios y reglas de cobro, categorías, métodos y conceptos de pago, uniforme, Summer Camp, fondo, evaluaciones, listas, recordatorios y seguridad.
- Usuarios y roles: administrador (todo) y entrenador (solo lo deportivo de sus categorías; unidad Padre/Tutor preparada pero inactiva). Auditoría automática.
- Apariencia: colores RGB editables, vista previa en vivo, aviso de contraste, guardar tema, aplicar a la academia o a mi cuenta y restablecer (#000000 / #FFFFFF).
- Atletas: listado con búsqueda, filtros y contadores; ficha con pestañas; código PAL único; detección de posibles duplicadas; pausas y bajas; cambio manual de categoría con motivo y autorizador; datos sensibles solo para administradores; impresión/PDF de la ficha.
- Sin internet: guardado local en el dispositivo y cola de cambios pendientes que se envía a la nube al volver la conexión. Botón de sincronizar y estado visible.
- Copias de seguridad: exportar e importar en Excel (.xlsx) con vista previa y confirmación; copia local (.json) con contraseña opcional; historial y aviso a los 30 días.

Las etapas 2 (Finanzas), 3 (Programas) y 4 (Deportivo) aparecen como "pronto" en el menú.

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
