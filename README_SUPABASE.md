# EduSex Villa Victoria — conexión Supabase

## Proyecto configurado
- Project URL: `https://jsjvqxvcvsdbyxiubtxo.supabase.co`
- Cliente web: Supabase JS v2.
- Clave: Publishable key en `supabase-config.js` (clave pública; nunca usar `service_role` en el navegador).
- Sesión: `sessionStorage` del navegador; contraseñas gestionadas por Supabase Auth.

## Antes de probar
1. En Supabase abre SQL Editor.
2. Ejecuta el archivo `supabase_comunidad_y_herramientas.sql` completo. Está diseñado para complementar las tablas `public.roles` y `public.perfiles` que ya se crearon en este proyecto.
3. En Authentication > URL Configuration agrega la URL donde alojes EduSex a Site URL y Redirect URLs. Para pruebas locales puedes agregar la URL de tu servidor local.
4. En Authentication > Providers confirma que Email esté habilitado. Si la confirmación por correo está activa, el usuario debe confirmar su correo antes de iniciar sesión.
5. Sirve los HTML mediante Live Server o un servidor web; no abras las páginas con `file://`. Esto es indispensable para que Auth, Storage y las peticiones a Supabase funcionen de forma consistente.

## Módulos que consultan/escriben Supabase desde el frontend
- Registro e inicio de sesión: Supabase Auth.
- Perfil: `perfiles`.
- Comunidad: `publicaciones`, `comentarios`, `reacciones`, `reportes` y Storage bucket `publicaciones-imagenes`.
- Ciclo: `registros_ciclo`.
- Test: `intentos_cuestionario`.
- Progreso: consulta el historial de `intentos_cuestionario`.

## Límites que no deben ocultarse
- El contenido educativo editorial (artículos, explicaciones y recursos estáticos) permanece en HTML; no es información ficticia ni necesita una tabla.
- El Orientador virtual todavía no es un chatbot de IA. Supabase es la base de datos y no genera respuestas inteligentes por sí solo. Para habilitar IA se necesita un backend/Edge Function que proteja la clave del proveedor y un diseño de privacidad/moderación.
- Las estadísticas públicas/INEGI no se deben inventar. Deben cargarse con fuentes verificadas antes de presentarse como cifras oficiales.
- El panel visual de moderación de reportes y las funciones administrativas de interfaz requieren una siguiente etapa; las políticas SQL ya preparan permisos de administrador.
- La cuenta inicial de administrador debe asignarse manualmente desde un entorno confiable después de crear y verificar la cuenta. Nunca se permite que el formulario público elija ese rol.

## Seguridad
RLS debe permanecer habilitado. No publicar claves secretas. Las fotos del bucket son privadas y se muestran mediante URL firmada. Los registros del ciclo son datos sensibles y solo el usuario dueño puede consultarlos.


## Estado de integración revisado (1 de diciembre de 2026)
- La URL y la clave pública del proyecto actual están configuradas en `supabase-config.js`.
- La clave pública puede estar en el frontend; nunca agregues `sb_secret_` ni `service_role`.
- Antes de probar Comunidad, Ciclo y Progreso, hay que alinear las consultas de `script.js` con los nombres reales de columnas del esquema inicial (`creado_en`, `usuario_id`, `imagen_path`, `fecha_inicio`, `cuestionario_id`, etc.). El ZIP original tenía referencias a columnas de una versión anterior.
- La integración no se considera verificada hasta probar registro, confirmación de correo, inicio de sesión, carga de perfil y escritura/lectura de cada módulo en el proyecto actual.


## Compatibilidad con el esquema que ya existe
La aplicación fue ajustada a los nombres reales de columnas del archivo `EduSex_Base_Datos_Supabase.sql`. Si ya ejecutaste ese esquema, ejecuta únicamente `MIGRACION_COMPATIBILIDAD_SUPABASE.sql` para añadir los dos campos que necesita el formulario de ciclo, registrar el cuestionario usado por el test y crear el bucket privado de imágenes. No ejecutes el SQL antiguo `supabase_comunidad_y_herramientas.sql`.

La comunidad usa `publicaciones.usuario_id/imagen_path/creado_en`, `comentarios.usuario_id/creado_en`, `reacciones.tipo` y el bucket `comunidad-imagenes`. Para no exponer perfiles ajenos, el muro muestra el alias genérico “Usuario de EduSex”. El ciclo usa `fecha_inicio`, `menstruacion`, `estado_animo`, `sintomas` y `notas`. Los intentos usan `cuestionario_id`, `puntuacion`, `total_preguntas`, `respuestas` y `completado_en`.

La sesión de autenticación se conserva en `sessionStorage`. No se usa `localStorage` para cuentas, publicaciones, registros ni progreso. El contenido educativo editorial que está escrito directamente en HTML no es un dato de usuario ficticio: es contenido estático del sitio.


## Corrección visual del registro
Se corrigió un `</div>` sobrante en `registro.html` que cerraba `.auth-card` después del campo de correo. Ahora contraseña, confirmación, términos y botón permanecen dentro de la tarjeta. Se añadió ajuste responsive para pantallas estrechas y altura variable.


## Ajuste del flujo de registro (1 de diciembre de 2026)
- Se evitó que el registro se interrumpa si el selector del botón de envío no encuentra el botón.
- El registro ahora captura errores de red/Supabase y restablece el botón en `finally`.
- Se distingue entre cuenta creada con confirmación pendiente y cuenta creada con sesión activa.
- El inicio de sesión también maneja de forma segura la ausencia del botón y errores de conexión.

### Prueba posterior
1. Reemplaza los archivos del sitio por esta versión completa.
2. Ejecuta con Live Server y recarga forzada (Ctrl+F5).
3. Registra una dirección de correo nueva.
4. Debe aparecer un mensaje de confirmación; después revisa Authentication > Users.
5. Si Auth crea el usuario pero `public.perfiles` sigue vacía, el problema restante está en el trigger de creación de perfil, no en el formulario.

\n## Nombres reales en Comunidad y foto de perfil
- Comunidad consulta `perfiles.id,nombre_completo` para mostrar el nombre real del autor y de quien comenta.
- Mi perfil permite seleccionar una imagen PNG/JPG/WEBP de hasta 5 MB.
- La imagen se guarda en el bucket `comunidad-imagenes`, dentro de la carpeta con el UUID del usuario, y su ruta se guarda en `perfiles.avatar_url`.
- La imagen se muestra mediante URL firmada temporal de Supabase Storage.

Requisitos: `public.perfiles.avatar_url` debe ser `text`; el bucket `comunidad-imagenes` debe existir y las políticas de Storage deben permitir a usuarios autenticados subir y leer archivos de su propia carpeta `<uid>/...`. Si la subida devuelve error de permisos, revisa las políticas de Storage.


## Calendario menstrual y Hikaru (actualización)
- El calendario lee `registros_ciclo` de Supabase y colorea días con `menstruacion='Sí'` en rojo y `menstruacion='Manchado'` en rosa. Los días sin registro no se colorean. El registro por día continúa guardándose en la tabla privada `registros_ciclo`.
- Ejecuta `MIGRACION_COMPATIBILIDAD_SUPABASE.sql` si todavía no agregaste `menstruacion` y `estado_animo` a `registros_ciclo`.
- Hikaru muestra un chat educativo guiado con respuestas predefinidas por temas (consentimiento, anticoncepción, ITS, menstruación y seguridad). Guarda mensajes e historial en `public.mensajes_chat`.
- Ejecuta `MIGRACION_HIKARU_CHAT.sql` una sola vez para crear la tabla, índice y políticas RLS. Cada usuario solo puede leer e insertar sus propios mensajes.
- Hikaru todavía no usa un modelo de IA ni un servicio generativo externo. Para convertirlo en un asistente de IA real se necesita una Edge Function/backend seguro, moderación y una clave privada guardada en secretos del servidor. No coloques claves secretas en HTML o JavaScript.
- La foto de Hikaru está en `hikaru-avatar.webp`.


## Corrección del guardado del calendario
Esta versión actualiza el envío del formulario: lee los campos seleccionados, inserta el registro en `registros_ciclo`, solicita confirmación de la fila guardada y actualiza el calendario y el historial inmediatamente. Si Supabase rechaza la operación, muestra el error real en pantalla.

Si la tabla todavía no tiene las columnas o políticas necesarias, ejecuta `FIX_GUARDADO_CALENDARIO.sql` desde Supabase > SQL Editor. Después abre `ciclo.html` mediante Live Server, inicia sesión y prueba un registro. El SQL mantiene los datos existentes y limita lectura/escritura a la cuenta propietaria.
