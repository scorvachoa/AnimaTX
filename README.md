# AnimaTX

Editor web local para crear subtítulos animados en shorts y reels. Para uso personal, sin cuentas ni base de datos. La transcripción y la exportación se ejecutan en tu computadora; Gemini es opcional y utiliza una sola API key.

## Requisitos e inicio

- Node.js 22 o superior y npm.
- Conexión para instalar dependencias y descargar los modelos y el navegador de exportación por primera vez.
- Espacio para videos, exportaciones y modelos locales.

En Windows puedes abrir `iniciar.cmd`: instala las dependencias si faltan, compila y arranca el servidor. También puedes ejecutar:

```powershell
npm.cmd install
npm.cmd run build
npm.cmd start
```

Abre [AnimaTX](http://127.0.0.1:4310). Mantén abierta la consola; `Ctrl + C` detiene el servidor. En PowerShell, `npm.cmd` evita el bloqueo de ejecución de `npm.ps1`.

Para desarrollo:

```powershell
npm.cmd run dev
```

Abre [el editor de desarrollo](http://127.0.0.1:5173). Este comando inicia Vite y el servidor local. Reinícialo después de cambiar archivos del servidor. En otros sistemas puedes usar `npm` en lugar de `npm.cmd`.

## Historial de videos

Al iniciar se abre **Mis videos**, con los proyectos ordenados por última apertura (o por modificación si todavía no se han abierto). Al entrar a Subtítulos o Miniatura desde el historial, el proyecto pasa al primer lugar aunque no edites nada; este orden se conserva al reiniciar. Cada tarjeta muestra la miniatura guardada o un fotograma del video, su duración y las etiquetas **Con subtítulos / Sin subtítulos** y **Con miniatura / Sin miniatura**. Estas etiquetas indican los ajustes guardados del proyecto; **MP4 listo** identifica una exportación terminada disponible para descargar.

Puedes buscar por nombre o título, filtrar por subtítulos, miniatura o exportación y abrir directamente cada editor. **Mis videos** permite volver al historial guardando los cambios y conservando el estado del editor durante la sesión. **Nuevo video** abre el selector de archivos.

## Navegación y espacios de trabajo

La barra superior permite cambiar entre **Subtítulos** y **Miniatura**, y volver al historial con **Mis videos**. El menú lateral muestra únicamente las herramientas del espacio abierto.

| Espacio    | Herramienta     | Opciones                                                                                  |
| ---------- | --------------- | ----------------------------------------------------------------------------------------- |
| Subtítulos | **Subtítulos**  | Texto y tiempos, transcripción, sincronización, frases e importación/exportación SRT/VTT. |
| Subtítulos | **Estilos**     | Plantillas, palabras destacadas y personalización por Diseño, Texto y Posición.           |
| Subtítulos | **Guion**       | Comparar, adaptar y alinear el guion con el audio.                                        |
| Subtítulos | **Revisión IA** | Configurar Gemini y revisar correcciones.                                                 |
| Miniatura  | **Imagen**      | Imagen local o fotograma del video, zoom y desplazamiento del recorte.                    |
| Miniatura  | **Plantillas**  | Diseños de una, dos o tres líneas.                                                        |
| Miniatura  | **Título**      | Sugerencias con IA, edición por texto y posición del bloque completo.                     |

En **Estilos → Personalizar**, usa **Superior / Inferior** para editar cada línea por separado. La sincronización está en **Subtítulos → Texto y tiempos**. Las pestañas se recuerdan por proyecto durante la sesión del navegador, incluso al cambiar de menú o recargar. Las flechas recorren las pestañas; Inicio/Fin seleccionan la primera/última. Esta preferencia de interfaz no cambia los diseños ni sus valores guardados.

## Flujo de trabajo

1. Sube un video de hasta **3 minutos y 500 MB** desde **Nuevo video**, en el historial.
2. En **Subtítulos → Texto y tiempos**, elige español, inglés o portugués y pulsa **Transcribir**. Whisper procesa el audio en CPU y descarga el modelo en su primer uso.
3. Aplica una plantilla desde **Estilos → Plantillas**. Personaliza una o dos líneas en **Estilos → Personalizar**, con opciones independientes para la línea superior e inferior.
4. Revisa las palabras, frases y tiempos desde **Subtítulos** y la línea de tiempo.
5. Pulsa **Exportar video** para generar un MP4 con los subtítulos integrados en la imagen.

### Importación y copias del video

La importación actual siempre realiza estos pasos:

1. Recibe el archivo seleccionado y guarda una copia completa en `data/<uuid>/source`.
2. Lee sus metadatos: resolución orientada, FPS, bitrate y audio.
3. Genera `data/<uuid>/video.mp4` en H.264/AAC, a **30 FPS y hasta 1080 píxeles de ancho**, para la edición, la vista previa y el procesamiento local.

El archivo seleccionado en tu carpeta permanece intacto. Por tanto, además de ese original, el proyecto guarda **una copia del original y una versión normalizada**, a las que se suman los recursos auxiliares y las exportaciones. La conversión con FFmpeg requiere tiempo incluso si el archivo ya es compatible. Actualmente no existe un modo de referencia directa al archivo externo ni una opción para omitir automáticamente la normalización.

En **Mis videos**, **Eliminar** elimina el proyecto tras confirmar: borra su video de trabajo, la copia del original guardada en el proyecto, subtítulos, miniaturas y exportaciones. No elimina el archivo original seleccionado ni las plantillas personales. Es irreversible y se bloquea mientras haya un trabajo pesado o se estén generando miniaturas del proyecto.

## Miniaturas para shorts

La vista previa de Miniatura incluye la misma barra vertical que el video: **Guía**, **Grilla**, **Pantalla completa** y **Ajustar**, con controles independientes de visibilidad, color y opacidad. **Ctrl + rueda** amplía la vista; puedes mover el título sobre la imagen y desplazar la vista ampliada arrastrando el fondo. **Ajustar** restaura el 100%; **Esc** sale de pantalla completa. El zoom de vista previa, la guía y la grilla no se incluyen en el PNG ni cambian su resolución.

En **Miniatura**, selecciona el fotograma directamente en la línea de tiempo. La vista previa se actualiza al recorrer o reproducir el video, sin un botón de captura. Al volver al menú se recupera el instante guardado. El editor utiliza el video normalizado sin subtítulos integrados. Las nueve plantillas combinan de una a tres líneas. Selecciona un texto directamente en el preview para abrir **Título** con un único campo y sus ajustes. También puedes seleccionarlo desde la lista compacta de textos. Usa **Ctrl + clic** en el preview o en la lista para añadir o quitar textos de la selección. Al seleccionar varios, puedes arrastrarlos juntos y aplicarles cambios de estilo desde un único panel; cada uno conserva su contenido. El panel muestra los valores del último texto seleccionado. Arrastra para mover solo esa línea; haz clic fuera o pulsa Escape con el preview enfocado para deseleccionar. El borde de selección no se incluye en el PNG. Los ajustes de **Bloque completo** mantienen la alineación conjunta. Cada texto permite personalizar fuente, tamaño, color, negrita, cursiva, subrayado, mayúsculas, espaciado, contorno y sombra con interruptores. El texto se conserva al cambiar de plantilla y se redistribuye según sus líneas. La miniatura es una imagen PNG estática; no incluye animación ni resaltado de palabra activa.

Elige una de las nueve plantillas en la grilla 3×3 (**Impacto**, **Editorial**, **Contraste**, **Neón**, **Cine**, **Manuscrito**, **Cómic**, **Minimal** y **Marco**), escribe un título de hasta 160 caracteres y ajusta fuente, tamaño, colores, borde y fondo. Arrastra sobre la portada para mover el título, o usa las posiciones horizontal y vertical. El encuadre incluye zoom y desplazamientos de la imagen, con recorte proporcional a 9:16.

**Descargar miniatura** genera una imagen independiente de **1080 × 1920**, sin guías ni grilla. El diseño se guarda con el proyecto y admite deshacer/rehacer; no modifica los estilos, palabras ni tiempos de los subtítulos, ni se incorpora al MP4. No publica la portada automáticamente en ninguna plataforma.

Los controles de **Título → Bloque completo** desplazan todas las líneas conservando su separación, incluidos los desplazamientos hechos por arrastre. Sus valores reflejan el centro del título visible; los límites de los deslizadores se ajustan al tamaño real del bloque. Los controles se habilitan cuando la vista previa ha medido el título. Miniatura incluye botones para alinear el título por sus bordes a izquierda/centro/derecha y arriba/centro/abajo. Las posiciones muestran **Horizontal: 0 · Vertical: 0** en el centro visible del título, con derecha/arriba positivas e izquierda/abajo negativas, y los deslizadores y el arrastre se imantan al centro. Cuando la guía 9:16 está activa, se respetan sus zonas reservadas. La guía visible se superpone solo al preview; el PNG contiene únicamente la composición de la miniatura.

## Preview y línea de tiempo

En móvil, la barra del preview es horizontal para mantener accesibles Guía, Grilla, Pantalla completa y Ajustar. El botón de tema permanece visible. La línea de tiempo permite **Compactar / Expandir** sin quitar pistas ni deformar las miniaturas.

La barra vertical del preview incluye **Guía**, **Grilla**, **Pantalla completa** y **Ajustar**. Guía y Grilla abren paneles con interruptor de visibilidad, color y opacidad de 0% a 100%. La guía de zona segura usa la plantilla visual proporcionada para videos 9:16; la grilla 3×3 se adapta a cualquier proporción. Ambas acompañan el zoom y el desplazamiento sin bloquear la edición y no se incluyen en el MP4 ni en SRT/VTT. **Pantalla completa** activa la pantalla completa del navegador; usa **Salir** o Esc para volver. **Ajustar** restablece el zoom al 100% y centra la vista. La guía es una referencia visual y no garantiza coincidir con todas las variantes de TikTok.

- **Espacio:** reproducir o pausar, sin interferir al escribir en los campos.
- **Ctrl + rueda sobre el preview:** zoom de 25% a 400%. Al ampliar, arrastra el fondo para desplazarte. Solo modifica la vista, no la exportación.
- **Texto sobre el preview:** arrastra el recuadro para moverlo y su esquina para cambiar el tamaño. Los cambios sí se aplican a la exportación. En pantallas estrechas usa los controles del panel.
- La línea de tiempo permanece abajo y conserva tres pistas: **subtítulos, video con miniaturas y audio**. Durante la reproducción se desplaza para mantener el cursor centrado.
- Arrastra la regla o el cursor vertical, o pulsa las pistas de video y audio para buscar un instante.
- Usa el deslizador o **Ctrl + rueda sobre la línea de tiempo** para ampliar de 100% a 2000%.
- **Alt + rueda sobre la línea de tiempo:** desplaza horizontalmente las pistas. Si el video está reproduciéndose, lo pausa para que el seguimiento del cursor no revierta el desplazamiento manual.
- Arrastra una palabra para moverla y sus bordes para ajustar su duración; se respetan las palabras vecinas y los límites del video.
- Haz doble clic en una palabra para abrirla y resaltarla en **Subtítulos**. Con el foco sobre un clip o borde, las flechas ajustan un fotograma; `Shift + flechas`, diez.

Se generan entre 12 y 120 miniaturas proporcionales y una forma de onda del audio. El puntero sobre la pista de video muestra un fotograma ampliado. El ajuste de sincronización adelanta inicialmente los subtítulos **150 ms**, sin modificar los tiempos del audio o video.

## Frases y estilos

En **Subtítulos → Texto y tiempos → Palabras**, cada fila tiene un botón **＋** para insertar una palabra justo debajo, además de eliminarla. **Agregar al final** conserva la inserción al final de la lista. Se utiliza un hueco temporal si existe; de lo contrario se reparte el tiempo de una palabra vecina y se muestra un aviso. Si no hay espacio suficiente se solicita ajustar los tiempos. La nueva palabra queda seleccionada para editarla; los cambios admiten deshacer y guardado automático. Los bloques fijados conservan su agrupación.

En **Estilos → Personalizar → Texto**, cada línea tiene tipografía, negrita, cursiva, subrayado, tamaño, colores y animación independientes. Contorno y sombra permiten ajustar color, opacidad y tamaño. Los botones de mayúsculas, minúsculas, texto original y primera letra mayúscula cambian la presentación sin modificar la transcripción.

En esa misma sección, **Ocultar puntuación (. , ; :)** elimina visualmente esos cuatro signos en ambas líneas del preview y del MP4. Es reversible y conserva el texto original para edición, guion, Gemini, agrupación y SRT/VTT. No cambia palabras ni tiempos; la máquina de escribir conserva los instantes de los caracteres originales. No afecta a los títulos de Miniatura.

En **Estilos → Personalizar → Posición**, las posiciones muestran **0 en el centro del video**, con derecha/arriba positivas e izquierda/abajo negativas. Los botones alinean a izquierda/centro/derecha y arriba/centro/abajo. Los deslizadores se imantan al centro dentro de un punto; las flechas permiten ajustar sin quedar atrapado en el imán. Con la guía 9:16 habilitada, los controles de posición y el arrastre respetan sus límites considerando el tamaño del texto visible. Si no hay texto visible se usa la última medida o una estimación inicial; conviene pausar sobre la frase que quieres alinear. Un bloque demasiado grande muestra un aviso para reducir el tamaño. Las posiciones internas siguen guardadas en porcentajes para conservar proyectos y plantillas anteriores.

La agrupación automática considera puntuación, pausas y conectores frecuentes en español. La cantidad de palabras por bloque es orientativa: admite hasta dos palabras adicionales y considera límites de cuatro segundos y 64 caracteres, salvo una palabra individual que ya los exceda. El modo de una palabra por bloque conserva ese comportamiento. Son reglas locales, no un análisis semántico completo.

En **Subtítulos → Frases**, puedes editar directamente el texto de cada bloque; se sincroniza en ambas direcciones con **Texto y tiempos** y el preview. Al corregir palabras se conservan sus tiempos cuando es posible; al añadir o quitar palabras, sus tiempos se estiman dentro del intervalo de esa frase sin desplazar las vecinas. Cada frase usa un campo de una sola línea: pulsa **Enter** para dividir en la posición del cursor y continuar en la segunda frase. El inicio o final del campo no crea frases vacías. Si vacías una frase, se elimina al salir del campo o pulsar Enter; también desaparece de Texto y tiempos y admite deshacer. También puedes unir con la siguiente. La primera modificación fija los cortes actuales, que se conservan al cambiar de plantilla. **Restablecer agrupación automática** elimina esos cortes, incluidos los importados. No cambia las palabras ni sus tiempos.

En dos líneas, la separación automática considera la longitud del texto y evita dejar conectores al final. Una cantidad explícita de palabras para la línea superior conserva tu elección. Preview, MP4 y SRT/VTT comparten la agrupación.

En **Estilos → Plantillas → Resaltar una palabra**, configura color, fuente, tamaño, mayúsculas o animación individual. Restablecer la palabra recupera los valores de la línea. Las animaciones del bloque siguen afectando al conjunto.

En **Estilos → Plantillas → Mis plantillas**, guarda el estilo actual, aplícalo, renómbralo, duplícalo o elimínalo. Se guarda en `.local/templates.json`; los tamaños y espaciados se escalan al ancho del proyecto de destino. Las plantillas no reemplazan el texto, los tiempos ni los estilos individuales de palabras.

## Exportación de video

La exportación MP4 usa automáticamente el original como referencia: resolución orientada, FPS y bitrate de video. Los subtítulos mantienen la proporción del preview. Se conserva H.264 o H.265; otros códecs se convierten a H.264 por compatibilidad. El audio AAC/MP3 se copia sin recodificar; otros formatos pasan a AAC usando los parámetros compatibles de referencia. Las dimensiones impares se ajustan a pares y el video con FPS variables se exporta a FPS constantes de referencia. El tamaño final puede variar: el bitrate es un objetivo, no un límite exacto.

Los proyectos anteriores usan su video de trabajo como referencia porque ya no conservan el original. Para recuperar sus parámetros originales, importa el archivo de nuevo. La exportación usa un solo render en paralelo y 128 MB de caché de video. La importación limita FFmpeg a dos hilos.

## Guion original

Pega el texto definitivo en **Guion** y elige:

- **Comparar texto:** compara el texto localmente sin aplicar cambios.
- **Usar guion como texto:** conserva tiempos en sustituciones uno a uno y estima los fragmentos con inserciones o eliminaciones, sin volver a analizar el audio.
- **Sincronizar con audio:** calcula tiempos por palabra mediante alineación acústica CTC con MMS-300M. Descarga unos 317 MB la primera vez; después reutiliza la caché. No requiere Python.

Para la alineación acústica, usa español, inglés o portugués y un guion que corresponda a lo que se escucha. Los números se convierten internamente a su pronunciación para analizar el audio, conservando los dígitos originales en los subtítulos. Se admiten enteros, años, separadores de miles, decimales, porcentajes, horas e importes como S/25, $10 y €1. Separadores seguidos de grupos de tres cifras se interpretan como miles. Si un número se pronuncia de otra forma (por ejemplo, un identificador leído dígito a dígito), puedes escribir esa pronunciación con letras. Revisa los resultados con confianza baja. La operación regenera los subtítulos y admite deshacer durante la sesión.

## SRT y VTT

En **Subtítulos → ⋯ Archivos SRT / VTT**, importa archivos de hasta **2 MB y 10 000 palabras**. Se muestra la cantidad de subtítulos antes de reemplazar el texto. Los tiempos por palabra se estiman dentro de cada bloque; no se admiten bloques superpuestos o fuera del video.

Al aplicar la importación, el adelanto se restablece a **0 ms** para respetar los tiempos del archivo y evitar aplicarlo dos veces. Deshacer restaura las palabras y la sincronización anteriores.

La exportación SRT/VTT incluye el ajuste de sincronización, texto y tiempos, sin colores ni animaciones. El MP4 conserva el diseño visual.

## Gemini opcional

El campo **Modelo** es un desplegable. **Cargar modelos disponibles** consulta el catálogo de Google con la clave escrita o, si se deja vacía, con la guardada; no guarda la nueva clave ni envía el guion o los subtítulos. Filtra modelos de generación de texto y conserva el modelo actual aunque no aparezca en la lista. Gemini 2.5 Flash es el valor inicial para configuraciones nuevas y la alternativa si no se puede cargar el catálogo. La disponibilidad no garantiza cuota ni compatibilidad de todos los modelos con la revisión estructurada: usa **Probar Gemini** antes de guardar.

En **Revisión IA → Configuración de Gemini → Configurar**, introduce una clave y el modelo. Puedes probar la conexión desde el formulario o desde **Probar conexión**. Las pruebas envían un saludo sintético y consumen una solicitud.

**Revisar texto** envía el texto a Google. Si activas **Incluir guion original en Gemini**, también envía el guion. El video y el audio no se envían. Revisa las tarjetas **Original / Propuesta**, acepta individualmente o todas, rechaza y deshaz la última aplicación. Las correcciones conservan los identificadores y tiempos; no insertan ni eliminan palabras. Las propuestas se conservan al cambiar de panel en la sesión del proyecto.

La clave se guarda en texto plano en `.local/gemini.json`, excluida de Git y fuera de la carpeta pública; no se devuelve al navegador. Se admiten `GEMINI_API_KEY` y `GEMINI_MODEL` como variables del proceso si no existe la configuración guardada. No uses variables `VITE_*` para claves. No hay carga automática de archivos `.env`.

El estado **Configurado** indica que hay una clave guardada, no que la conexión se haya comprobado. Usa **Probar conexión** para verificarla.

Gemini necesita conexión y está sujeto a cuotas y costos del proveedor. Las demás herramientas procesan los datos localmente.

## Guardado, apariencia y datos

Los cambios válidos se guardan tras **1,5 segundos de inactividad**. También puedes guardar manualmente. Antes de subir otro video se guardan los cambios pendientes; si falla, se cancela la subida. Al cambiar de proyecto con cambios pendientes, un modal permite guardar y abrir, descartar y abrir o cancelar. Volver a transcribir también requiere confirmar en un modal del editor. El cierre de la página avisa si quedan cambios sin guardar.

**Ctrl + Z** deshace; **Ctrl + Y** o **Ctrl + Shift + Z** rehacen. El historial conserva hasta 50 acciones durante la sesión y se reinicia al cambiar de proyecto o recargar. Las escrituras del navegador se serializan y el servidor reemplaza el JSON de forma atómica.

El botón de **sol/luna** alterna entre claro y oscuro y guarda tu preferencia en el navegador. Sin preferencia previa toma inicialmente el tema del dispositivo. No modifica el video exportado.

| Ruta                    | Contenido                                                                                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data/<uuid>/`          | Copia original `source`, video normalizado `video.mp4`, `project.json`, última apertura en `access.json`, imágenes de portada, recursos auxiliares y exportaciones. |
| `.local/templates.json` | Plantillas personales.                                                                                                                                              |
| `.local/gemini.json`    | Configuración y clave de Gemini.                                                                                                                                    |
| `.cache/`               | Modelos locales descargados.                                                                                                                                        |
| `dist/`                 | Interfaz compilada.                                                                                                                                                 |

Respalda `data/` y `.local/templates.json` para conservar tus proyectos y plantillas. Estos datos, las claves y los recursos generados no se incluyen en Git. Remotion descarga su navegador en la primera exportación; tras las descargas iniciales puedes trabajar sin conexión, excepto con Gemini.

El servidor escucha en `127.0.0.1:4310` y está diseñado para uso personal. Transcripción, alineación y exportación se ejecutan de uno en uno. No cierres el servidor durante un trabajo: los trabajos en curso no se recuperan al reiniciar.

## Interfaz

La interfaz comparte superficies neutras, acciones violetas, iconos y controles consistentes en ambos temas. Las pestañas y paneles priorizan etiquetas breves; los estados de carga, errores y confirmaciones siguen visibles. Los colores y fuentes de los templates se conservan como parte del contenido del video o la miniatura.

Los selectores de color muestran una muestra y su código hexadecimal. Los deslizadores de estilo muestran el valor y su recorrido. El diseño se adapta a escritorio, tablet y móvil, con controles táctiles y navegación por teclado.

## Estado de la aplicación

AnimaTX es actualmente una **aplicación web local**. No incluye un instalador de escritorio ni integración con Electron o Tauri. La conversión a desktop y el acceso directo al video original se han evaluado como posibilidades, pero no están implementados.

## Desarrollo y verificación

Stack: React 19, TypeScript, Vite, Node.js/Express, Remotion, FFmpeg y Transformers.js. FFmpeg se incluye mediante `ffmpeg-static`.

```powershell
npm.cmd test
npx.cmd tsc --noEmit
npm.cmd run build
```

Las pruebas cubren agrupación, sincronización, edición temporal, CTC, formatos, historial de videos, última apertura, plantillas, títulos e imágenes de portada, posición y alineación, imanes, encuadre, validación y bloqueo de trabajos concurrentes. Las pruebas de Gemini utilizan respuestas simuladas. Los scripts `*-smoke.mjs` de `tests/` son verificaciones manuales adicionales; algunos necesitan un servidor iniciado, descargas o archivos sintéticos en `data/test-fixtures/` y no forman parte de `npm test`.

## Licencias

El proyecto declara licencia ISC en `package.json`. Los modelos y dependencias conservan sus propias condiciones. El [modelo de alineación MMS-300M](https://huggingface.co/onnx-community/mms-300m-1130-forced-aligner-ONNX) declara CC-BY-NC-4.0; tenlo en cuenta antes de ampliar el uso personal. Consulta también los [términos de Remotion](https://www.remotion.dev/pricing).

## Uso de recursos

AnimaTX usa una cola común para importación, miniaturas, transcripción, sincronización y exportación: solo procesa una tarea pesada a la vez. La IA y FFmpeg usan hasta dos hilos; los filtros de FFmpeg usan uno. El proceso del servidor y sus comandos FFmpeg solicitan prioridad inferior a la normal cuando el sistema lo permite. La exportación conserva los parámetros del original y usa un render en paralelo con 128 MB de caché. Estos límites reducen la presión de recursos; no equivalen a un porcentaje fijo de CPU o RAM.

Antes de iniciar se comprueba la memoria disponible: 1,25 GiB para IA, 768 MiB para exportación y 384 MiB para importación o miniaturas. Si no hay margen, se muestra un mensaje para liberar memoria. El alineador almacena las decisiones en dos bits (cuatro veces menos memoria), reutiliza sus filas y libera el modelo antes del cálculo final. Los modelos siguen en formato cuantizado q8.

El botón **Cancelar**, junto al estado del trabajo, detiene transcripción, sincronización o exportación, incluida su espera en la cola. El siguiente trabajo empieza después de liberar el anterior. Una llamada nativa de IA puede tardar en devolver el control. Los resultados incompletos no reemplazan los subtítulos y los archivos temporales del trabajo se limpian. Procesar con menos hilos puede tardar más. Reinicia el servidor después de actualizar.

## Herramientas de edición

### Palabras destacadas

En **Estilos → Plantillas → Palabras destacadas**, pulsa **Proponer destacados** para revisar una selección local de cifras, posibles nombres propios y términos relevantes de todo el video. Es una heurística, no un análisis semántico de IA: revisa las palabras y pulsa **Aplicar selección**. Puedes alternar palabras individuales o marcar todas las coincidencias de una expresión, como «Huayna Picchu». Cancelar una propuesta no cambia el proyecto.

Cada template incluye un tratamiento de destacado. Puedes cambiar color, fuente, tamaño relativo y fondo; los destacados mantienen su identidad durante la frase y el karaoke continúa sobre las demás palabras. Los ajustes manuales de color, fuente y tamaño de una palabra tienen prioridad. **Quitar destacados** elimina las marcas y conserva esos ajustes manuales. Se guardan con el proyecto, admiten deshacer y se incluyen en el MP4. SRT/VTT conservan el texto sin estos efectos visuales. Las tarjetas de las nueve plantillas utilizan el mismo renderizador de texto del video.

### Títulos de miniatura con IA

En **Miniatura → Título**, pulsa **Sugerir 3 títulos con IA**. Usa la clave y el modelo de Gemini existentes y permite elegir guion, transcripción o ambos; si solo uno tiene contenido, la opción automática usa ese. No envía el video ni el audio al proveedor: solo los textos elegidos. Revisa las tres ideas y pulsa **Usar título**. El título se distribuye entre las líneas del diseño actual sin perder sus fuentes, colores, posiciones ni el fotograma o encuadre. Admite edición posterior, guardado y deshacer. Las sugerencias no cambian el proyecto hasta que eliges una y se descartan al cambiar el texto de referencia.

Las nueve plantillas de miniatura incluyen composiciones renovadas. Las tarjetas muestran un paisaje de ejemplo renderizado con el mismo motor del PNG de 1080 × 1920; el diseño se aplica al fotograma de tu video al seleccionarlo.

### Imagen local o fotograma para la miniatura

En **Miniatura → Imagen**, usa **Fotograma del video** para elegir la imagen desde la línea de tiempo, o **Subir imagen local** para seleccionar un JPG, PNG o WebP de hasta 20 MB. La imagen se prepara como PNG con un máximo de 2560 píxeles en su lado mayor, se copia a la carpeta del proyecto y se conserva al recargar. El archivo original no se modifica.

Puedes alternar entre la imagen local guardada y el fotograma del video. Mientras está activa la imagen local, recorrer la línea de tiempo no cambia su fondo. **Imagen** permite ajustar zoom y desplazamientos de la fuente seleccionada. Cambiar de plantilla o aplicar un título de IA conserva la fuente; **Descargar miniatura** genera el mismo PNG de 1080 × 1920 con sus textos y estilos. El guardado y deshacer incluyen la elección de fuente. Las imágenes anteriores se conservan dentro del proyecto para permitir deshacer; se eliminan al borrar el proyecto.

### Encuadre directo en la vista previa

El encuadre está activo por defecto en la miniatura, sin botones de activación. Arrastra el fondo para mover el recorte y arrastra un texto para mover solo ese texto. La rueda amplía la imagen entre 100% y 400%, conservando el punto bajo el cursor cuando los límites lo permiten. Ctrl + rueda sigue ampliando solo la vista previa.

En **Imagen** puedes ajustar zoom y desplazamientos o restablecer el recorte. Con el lienzo enfocado, las flechas mueven los textos seleccionados o el fondo si no hay selección; Shift aumenta el paso y +/− ajusta el zoom de imagen. Escape cancela el arrastre y deselecciona los textos. El recorte no deja espacios vacíos, se guarda con el proyecto, admite deshacer y se aplica al PNG. Funciona con imágenes locales y fotogramas del video.

### Espacios de trabajo separados

Con un proyecto abierto, la navegación superior permite alternar entre **Subtítulos** y **Miniatura**. Cada espacio tiene una ruta propia (`#/projects/ID/subtitles` y `#/projects/ID/thumbnail`), admite recarga y los botones Atrás/Adelante del navegador. Ambos comparten el proyecto y su guardado automático. **Mis videos** abre la biblioteca de proyectos.

**Subtítulos** conserva su editor, estilos, guion, revisión IA y línea de tiempo completa. **Miniatura** reúne imagen local o fotograma, templates, títulos con IA, edición de textos, encuadre directo y descarga PNG. Su línea de tiempo solo muestra fotogramas y reproducción: tiene cursor y zoom independientes del editor de subtítulos. Con una imagen local queda contraída; **Ver fotogramas del video** permite explorar y **Usar este fotograma** cambia explícitamente la fuente.

Cambiar de espacio pausa la reproducción y mantiene el cursor, zoom de timeline, selección y controles abiertos de cada uno durante la sesión. Las sugerencias de IA pendientes se conservan mientras no cambie el contenido de referencia. Cada espacio tiene su propio historial de deshacer/rehacer: deshacer una miniatura no revierte subtítulos y viceversa. Los historiales se reinician al abrir otro proyecto o recargar; los cambios de diseño, textos y fotograma guardados permanecen en el proyecto. En móvil, la miniatura muestra el preview y la línea de tiempo primero y las herramientas debajo, con desplazamiento vertical.

### Distribución de Miniatura

Miniatura utiliza la misma estructura visual del editor de subtítulos: barra lateral de herramientas (**Imagen**, **Plantillas** y **Título**), panel de opciones y preview con guías. **Descargar miniatura** está en la barra superior, en el lugar que ocupa **Exportar video** en Subtítulos. El preview queda libre de botones de descarga; el encuadre directo está activo por defecto y los ajustes numéricos están en **Imagen**, junto con zoom y desplazamientos.

### Guías de alineación e imanes

Al arrastrar la imagen o un texto aparecen ejes centrales de referencia. Las líneas violetas continuas indican que un imán está activo. La imagen se alinea al centro o a los límites del recorte; los textos se alinean al centro, a los márgenes o a otros textos. La tolerancia equivale a unos seis píxeles de pantalla y se adapta al zoom del preview. Mantén **Alt** durante el arrastre para mover sin imanes. Las selecciones múltiples conservan la separación entre sus textos y los imanes respetan la zona segura. Las guías desaparecen al soltar y nunca se incluyen en el PNG.

El menú lateral de Miniatura tiene **Imagen**, **Plantillas** y **Título**. Los ajustes de zoom y desplazamiento están en **Imagen**, sin botón de encuadre. Las preferencias antiguas que abrían Encuadre se migran a Imagen.

### Guías en Subtítulos y zona segura inicial

La zona segura empieza **desactivada** en Subtítulos y Miniatura. Puedes activarla manualmente desde **Guía** en cada preview; cada espacio conserva su interruptor durante la sesión. Los imanes y las líneas de alineación funcionan independientemente de esa zona segura.

Al mover el bloque de subtítulos aparecen las mismas líneas de referencia e imanes que en Miniatura: centro horizontal/vertical y márgenes del video. El texto sigue el movimiento en tiempo real. **Alt** desactiva temporalmente los imanes; la tolerancia se adapta al zoom del preview. Las guías desaparecen al soltar, cancelar o pulsar Escape y son exclusivas de la vista previa: no se incluyen en MP4, PNG ni archivos de subtítulos.

## Archivos excluidos de Git

El `.gitignore` excluye dependencias, compilación, datos de proyectos, modelos descargados, configuración privada, pruebas visuales locales, registros y temporales. Los scripts y capturas de revisión de interfaz se guardan en `.local/`. Los archivos de ejemplo `.env.example` y `.env.sample` pueden versionarse sin credenciales reales; AnimaTX no carga archivos `.env` automáticamente.

Se versionan el código, las pruebas, `package-lock.json` y las configuraciones del proyecto. Para trasladar proyectos a otra computadora, copia también `data/` y tus plantillas de `.local/templates.json`; un clon del repositorio no contiene esos datos.
