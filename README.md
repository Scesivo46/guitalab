# GuitaLab

Curso personal de guitarra: 52 semanas, 12 canciones y un cancionero de 143 más.
Está hecho con HTML, CSS y JavaScript, sin instalar nada: abre `index.html` en el navegador y funciona.

## Cómo está organizado

| Carpeta | Qué contiene | ¿Lo puedo tocar sin saber programar? |
| --- | --- | --- |
| `datos/` | Lecciones, canciones y acordes | Sí: son textos entre comillas |
| `css/` | Colores, tamaños y colocación | Sí, los colores están al principio |
| `js/estado.js` | Lo que se guarda (progreso y letras) y el calendario | Con cuidado |
| `js/audio.js` | Sonido de las cuerdas y metrónomo | Con cuidado |
| `js/afinador.js` | Reconocer la nota del micrófono | Con cuidado |
| `js/tono.js` | Cambiar el tono de una canción y medir la voz | Con cuidado |
| `js/letra.js` | Entender una letra con acordes | Con cuidado |
| `js/pantallas.js` (lo que se ve) y `js/app.js` | Dibujar las pantallas y responder a los toques | Con cuidado |

## Cómo se publica

Esta carpeta es la web tal cual: GitHub Pages sirve los archivos de la rama `main`. Cada vez que se guarda un cambio en esa rama, la página se actualiza sola al cabo de uno o dos minutos.

- `manifest.webmanifest` le dice al móvil el nombre, el icono y los accesos rápidos de la app.
- `sw.js` guarda una copia para que funcione sin conexión.

## Primer cambio para practicar

Abre `css/estilo.css`, busca `--turquesa` en las primeras líneas, cambia `#0a7378` por otro color, guarda y recarga la página.

## Letras

No subas letras a este repositorio: es público y tienen derechos de autor. Se pegan en la app y se quedan en tu navegador.
