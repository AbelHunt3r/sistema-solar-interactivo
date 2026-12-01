# Sistema Solar Interactivo 3D

Simulación 3D interactiva del Sistema Solar, renderizada en tiempo real directamente en el navegador con **WebGL2 puro** (sin motores ni bibliotecas de terceros). El Sol y los ocho planetas orbitan y rotan sobre sus propios ejes con velocidades relativas basadas en datos astronómicos reales, con texturizado procedural, iluminación Blinn-Phong, anillo de Saturno, campo de estrellas (sistema de partículas) y una cámara orbital controlada por el usuario.

Proyecto final de la materia **Graficación por Computadora** — Semestre Agosto-Diciembre 2026.

## Integrante

- Reyes Castellanos José Abel — Grupo 6CV3

## Descripción general

La aplicación modela el Sol y los ocho planetas como esferas generadas proceduralmente, cada una con su propia textura sintetizada en tiempo de carga (sin imágenes externas ni conexión a internet), iluminadas por una fuente de luz puntual ubicada en el Sol. Cada planeta se traslada alrededor del Sol y rota sobre su propio eje aplicando matrices de transformación geométrica (traslación, rotación, escalado) construidas desde cero. El usuario puede rotar la cámara, acercar/alejar la vista, pausar la simulación, ajustar la velocidad del tiempo, mostrar u ocultar las trayectorias orbitales y las etiquetas, y hacer clic sobre cualquier planeta para consultar sus datos orbitales.

## Técnicas de Graficación por Computadora aplicadas

| Concepto | Dónde se aplica |
|---|---|
| Modelado 3D | Generación procedural de esferas UV, anillo de Saturno y trayectorias orbitales (`js/geometry.js`) |
| Transformaciones geométricas | Traslación orbital, rotación axial, inclinación y escalado de cada cuerpo (`js/main.js`, `js/mat4.js`) |
| Iluminación | Modelo Blinn-Phong (ambiental + difusa + especular) con luz puntual en el Sol, más una luz de relleno (`js/shaders.js`) |
| Texturizado | Texturas procedurales (ruido de valor/fBm) para superficies planetarias, nubes, anillo y Sol (`js/textures.js`) |
| Cámaras y proyecciones | Cámara orbital con proyección en perspectiva y controles de usuario (`js/camera.js`) |
| Animación | Órbitas y rotación axial actualizadas en tiempo real cuadro a cuadro |
| Interacción con el usuario | Arrastre para rotar, rueda para zoom, panel de control, selección de planetas por clic |
| Sistemas de partículas | Campo de estrellas de fondo (`js/starfield.js`) |
| Renderizado en tiempo real | Bucle de render con `requestAnimationFrame` sobre WebGL2 |

## Tecnologías utilizadas

- JavaScript (ES2020), HTML5, CSS3
- WebGL2 (API gráfica de bajo nivel, sin frameworks de terceros)
- GLSL ES 3.00 (vertex/fragment shaders escritos a mano)
- Canvas 2D (únicamente para la síntesis procedural de texturas, no para el renderizado 3D)

No se requiere ningún paso de compilación, `npm install`, ni conexión a internet: todo el código es JavaScript estándar cargado directamente por el navegador.

## Instrucciones de instalación

1. Clona o descarga este repositorio.
2. No se requiere instalar dependencias (no usa paquetes de npm ni CDNs externos).

## Instrucciones de ejecución

Por las políticas de seguridad de los navegadores (CORS) para `fetch`/texturas, se recomienda servir la carpeta con un servidor local en lugar de abrir `index.html` directamente con doble clic:

```bash
# Dentro de la carpeta del proyecto
python3 -m http.server 8080
# Luego abre http://localhost:8080 en Chrome, Edge o Firefox
```

Alternativamente, con Node.js instalado:

```bash
npx serve .
```

### Controles

- **Arrastrar con el mouse**: rotar la cámara alrededor del sistema.
- **Rueda del mouse**: acercar / alejar (zoom).
- **Clic sobre un planeta o su etiqueta**: muestra su información orbital.
- **Panel inferior izquierdo**: pausar/reanudar, ajustar velocidad, mostrar u ocultar órbitas y etiquetas.

## Evidencias visuales del funcionamiento

| Vista general | Panel de información |
|---|---|
| ![Vista general](docs/evidencias/fig01_vista_general.png) | ![Panel de información](docs/evidencias/fig03_panel_informacion_tierra.png) |

Más capturas disponibles en [`docs/evidencias/`](docs/evidencias).

## Estructura del proyecto

```
sistema-solar-3d/
├── index.html              Punto de entrada, UI y canvas
├── css/style.css           Estilos de la interfaz
├── js/
│   ├── mat4.js             Álgebra matricial (proyección, vista, transformaciones)
│   ├── geometry.js         Generación procedural de geometría (esfera, anillo, órbitas)
│   ├── textures.js         Texturas procedurales (ruido, bandas, cráteres, nubes)
│   ├── shaders.js          Shaders GLSL y utilidades de WebGL
│   ├── planets-data.js     Parámetros orbitales/físicos relativos de cada planeta
│   ├── camera.js           Cámara orbital controlada por el usuario
│   ├── starfield.js        Sistema de partículas (campo estelar)
│   └── main.js             Inicialización de WebGL2 y bucle de renderizado
└── docs/evidencias/        Capturas de pantalla del funcionamiento
```

## Calidad de código

- Nombres descriptivos de variables, funciones y archivos.
- Organización modular por responsabilidad (geometría, texturas, shaders, cámara, datos, partículas, orquestación).
- Comentarios explicativos en los bloques no triviales (álgebra matricial, iluminación, generación procedural).
- Sin dependencias externas ni código muerto.
