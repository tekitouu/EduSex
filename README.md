# EduSex Villa Victoria

Aplicación web educativa orientada a adolescentes y jóvenes de Villa
Victoria, Estado de México. Su propósito es ofrecer información clara
sobre salud sexual y reproductiva, consentimiento, métodos
anticonceptivos, ciclo menstrual y redes de atención, mediante una
interfaz accesible y recursos interactivos.

## Acceso al proyecto

-   **Aplicación publicada:**
    https://tekitouu.github.io/EduSex/inicio.html
-   **Repositorio de GitHub:** https://github.com/tekitouu/EduSex

## Funcionalidades

-   **Aprende:** contenidos educativos sobre salud sexual y
    reproductiva.
-   **Mitos y realidades:** actividad interactiva para identificar
    creencias incorrectas.
-   **Métodos anticonceptivos:** información sobre alternativas
    anticonceptivas.
-   **Consentimiento y límites:** contenidos para comprender el
    consentimiento y las relaciones respetuosas.
-   **Mi ciclo menstrual:** calendario y registro de información del
    ciclo.
-   **Centros de salud:** consulta de información sobre servicios de
    atención.
-   **Orientador virtual Hikaru:** chat educativo guiado con respuestas
    predefinidas y conservación del historial de conversación.
-   **Comunidad:** publicaciones, comentarios, reacciones y reportes.
-   **Mi perfil:** consulta y edición de información del perfil y
    fotografía.
-   **Test de conocimientos y Mi progreso:** evaluación interactiva y
    consulta del historial de resultados.
-   **Preguntas frecuentes, recursos confiables, accesibilidad y
    preparación de consultas:** materiales complementarios para orientar
    a las personas usuarias.

## Tecnologías

-   HTML5 para la estructura de las páginas.
-   CSS3 y Bootstrap para el diseño adaptable.
-   JavaScript para la interacción, validaciones y operaciones del lado
    del cliente.
-   Supabase Auth para registro, inicio de sesión y recuperación de
    acceso.
-   Supabase Database (PostgreSQL) para almacenar los datos de la
    aplicación.
-   Supabase Storage para las imágenes.
-   GitHub Pages para publicar el sitio web.

## Estructura del proyecto

``` text
EduSex/
├── index.html
├── inicio.html
├── registro.html
├── recuperar.html
├── aprende.html
├── mitos.html
├── anticonceptivos.html
├── consentimiento.html
├── chicos.html
├── ciclo.html
├── centros.html
├── chatbot.html
├── comunidad.html
├── perfil.html
├── progreso.html
├── test.html
├── preguntas.html
├── recursos.html
├── consulta.html
├── accesibilidad.html
├── styles.css
├── script.js
├── supabase-config.js
├── logo-edusex-cecytem.png
├── hikaru-avatar.webp
├── EduSex_Base_Datos_Supabase.sql
├── MIGRACION_COMPATIBILIDAD_SUPABASE.sql
├── MIGRACION_HIKARU_CHAT.sql
└── FIX_GUARDADO_CALENDARIO.sql
```

## Configuración de Supabase

La aplicación utiliza el cliente JavaScript de Supabase. La
configuración del proyecto se encuentra en `supabase-config.js`, donde
se definen la URL del proyecto y la clave publicable.

1.  Crea o utiliza el proyecto de Supabase correspondiente a EduSex.
2.  Configura la URL del proyecto y la clave publicable en
    `supabase-config.js`.
3.  En Supabase, abre **SQL Editor** y ejecuta
    `EduSex_Base_Datos_Supabase.sql` para crear el esquema inicial.
4.  Ejecuta `MIGRACION_COMPATIBILIDAD_SUPABASE.sql` para agregar los
    campos y recursos adicionales que requiere la aplicación.
5.  Ejecuta `MIGRACION_HIKARU_CHAT.sql` para crear la tabla y las
    políticas del historial de Hikaru.
6.  Ejecuta `FIX_GUARDADO_CALENDARIO.sql` si necesitas aplicar la
    corrección de columnas y políticas del calendario. El script está
    preparado para agregar columnas si no existen y recrear las
    políticas de acceso del propietario.
7.  En **Authentication → URL Configuration**, registra el dominio
    publicado en **Site URL** y **Redirect URLs**. Comprueba también que
    el proveedor **Email** esté habilitado.

**Importante:** si el esquema y las migraciones ya están aplicados en el
proyecto de Supabase, no es necesario ejecutarlos otra vez sin revisar
antes su contenido y el estado actual de la base de datos. Las
migraciones deben aplicarse en el orden indicado y únicamente en el
proyecto correcto.

## Publicación y ejecución

El sitio está publicado en GitHub Pages y se puede utilizar desde el
enlace de acceso indicado arriba. Para trabajar en una copia de
desarrollo:

1.  Clona el repositorio.
2.  Abre la carpeta del proyecto en tu editor.
3.  Revisa la configuración de `supabase-config.js`.
4.  Ejecuta las páginas mediante un servidor web local, por ejemplo, la
    extensión **Live Server** de Visual Studio Code. Evita abrir los
    archivos directamente con `file://`.
5.  Prueba el registro, inicio de sesión, navegación y operaciones de
    cada módulo con una cuenta de prueba.

Para publicar cambios, realiza los commits y súbelos a la rama
configurada para GitHub Pages. Después verifica la versión publicada en
el navegador.

## Datos y seguridad

-   La autenticación de cuentas se gestiona mediante Supabase Auth.
-   Los datos de perfiles, publicaciones, comentarios, reacciones,
    reportes, registros del ciclo, intentos de cuestionarios y mensajes
    de Hikaru se gestionan mediante las tablas de Supabase
    correspondientes.
-   La sesión se conserva mediante el mecanismo de almacenamiento del
    cliente de Supabase configurado en `supabase-config.js`.
-   Las tablas deben mantener habilitada la seguridad por filas (**Row
    Level Security, RLS**) y sus políticas deben limitar el acceso a los
    registros de cada usuario según corresponda.
-   La clave publicable puede utilizarse en el frontend; nunca se debe
    incluir una clave `service_role`, una clave secreta ni contraseñas
    en archivos públicos.
-   Las imágenes de la comunidad se almacenan en Supabase Storage, en el
    bucket `comunidad-imagenes`, de acuerdo con las políticas
    configuradas.
-   Los registros del ciclo menstrual son información personal sensible.
    Las políticas deben impedir que otros usuarios consulten o
    modifiquen los registros que no les pertenecen.

## Alcance del orientador virtual

Hikaru funciona como un orientador educativo guiado con respuestas
predefinidas por temas. El historial de mensajes se guarda en Supabase.
No debe describirse como un chatbot de inteligencia artificial
generativa: para incorporar un modelo de IA sería necesario implementar
un backend o Edge Function que proteja las credenciales del proveedor y
añadir controles de privacidad y moderación.

## Pruebas recomendadas

-   Crear una cuenta con un correo de prueba y completar el proceso de
    confirmación si está habilitado.
-   Iniciar y cerrar sesión.
-   Recuperar el acceso mediante el flujo de correo configurado.
-   Consultar y actualizar el perfil.
-   Registrar y consultar información del ciclo.
-   Completar el test y revisar el progreso.
-   Crear una publicación, comentar y reaccionar en la comunidad.
-   Enviar un reporte y comprobar el comportamiento de los permisos.
-   Enviar mensajes a Hikaru y comprobar que el historial se conserva.
-   Revisar la aplicación en pantallas de escritorio y dispositivos
    móviles.

## Equipo del proyecto

**Plantel:** Colegio de Estudios Científicos y Tecnológicos del Estado
de México, Plantel Villa Victoria\
**Grupo:** 502\
**Asignatura:** Implementa Aplicaciones Web\
**Docente:** Gregorio Marín Colín

**Integrantes:** - Danny Alexa Paulino García - Sara Daniela Peña
Marín - Zoe Neftali Reyna Castillo - Yuri Damara Rico Florencio - Xavier
Alexander Solís Solís

## Licencia

Proyecto académico. No se especifica una licencia de distribución.
Consulta con el equipo antes de reutilizar o redistribuir sus
materiales.
