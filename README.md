# AnimaTX

Editor web local para crear subtítulos animados y miniaturas para videos cortos.

## Funciones

- Transcripción automática, edición de palabras y sincronización con el audio.
- Plantillas de subtítulos, estilos personalizados y palabras destacadas.
- Miniaturas con imágenes locales o fotogramas del video y títulos sugeridos con Gemini.
- Historial de proyectos, guardado automático y deshacer/rehacer.
- Exportación de video MP4, miniaturas PNG y subtítulos SRT/VTT.
- Modo claro y oscuro.

## Inicio

Necesitas **Node.js 22 o superior** y npm. En Windows, abre **iniciar.cmd** o ejecuta:

```powershell
npm.cmd install
npm.cmd run build
npm.cmd start
```

Abre [AnimaTX](http://127.0.0.1:4310). Mantén la consola abierta mientras lo usas.

La primera instalación y descarga de modelos necesita internet. Gemini es opcional y requiere conexión y una API key.

## Uso

1. En **Mis videos**, pulsa **Nuevo video**. Límite: 3 minutos y 500 MB.
2. Transcribe el audio y personaliza los subtítulos desde **Subtítulos** y **Estilos**.
3. Abre **Miniatura** para elegir la imagen, la plantilla y el título.
4. Exporta el video o descarga la miniatura desde la barra superior.

La transcripción y la exportación se procesan en tu computadora. Gemini recibe los textos seleccionados, no el video ni el audio.

## Datos locales

Los proyectos se guardan en `data/`. Al importar se conserva una copia del original y se genera un video de trabajo a 30 FPS y hasta 1080 píxeles de ancho. El archivo seleccionado no se modifica.

Las plantillas personales están en `.local/templates.json` y la configuración de Gemini en `.local/gemini.json`. Estas carpetas y los modelos descargados están excluidos de Git. Respalda tus proyectos y plantillas antes de trasladar el sistema.

## Desarrollo

```powershell
npm.cmd run dev
```

Abre [el entorno de desarrollo](http://127.0.0.1:5173). Reinicia el servidor si cambias archivos de `server/`.

Para verificar cambios:

```powershell
npm.cmd test
npx.cmd tsc --noEmit
npm.cmd run build
```

## Licencia

[MIT](LICENSE) · Copyright © 2026 Smith Corvacho A.

Las dependencias y los modelos utilizados mantienen sus propias licencias y condiciones de uso.
