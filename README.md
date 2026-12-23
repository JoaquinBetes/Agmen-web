# Agmen

Sitio de Agmen, fábrica de software e inteligencia artificial. Vite + Three.js + GSAP, sin framework.

```bash
npm install
npm run dev      # desarrollo
npm run build    # genera dist/
```

El nombre de la empresa se cambia en `.env`. El correo real va en un archivo `.env.local` (no se sube al repositorio) con la línea `VITE_CORREO=tu@correo`; si falta, la página muestra el de ejemplo.

## Publicación

Cada cambio en `main` se publica solo en GitHub Pages (`.github/workflows/pages.yml`).

1. En *Settings > Pages*, elegí *GitHub Actions* como origen.
2. En *Settings > Secrets and variables > Actions > Variables*, creá `VITE_CORREO` con el correo de contacto.

La dirección pública está en `.env` (`VITE_URL`).

## La idea

Toda la página está dibujada por **una sola multitud de puntos**. Son siempre los mismos: en cada sección toman otro orden, y entre un orden y otro vuelven a ser ruido. Un único **punto rojo** va adelante y la multitud lo sigue: es quien decide.

| Sección | Figura |
| --- | --- |
| Portada | Una torre sin terminar que tiene adentro una escalera sin fin |
| Diccionario | Esfera, cinta de una cara, esfera de esferas, puerta dentro de puerta, anfiteatro |
| Enjambre | Una columna en marcha que se bifurca |
| Etapas | Ruido, detrás de marcos que se contienen |
| Notas y contacto | Un rostro. Sobre rosa la tinta dibuja la sombra; sobre bordó, la luz |
| Pie | El nombre |

## Dónde está cada cosa

- `src/gl/forms.js`: las figuras. Cada función dice dónde va cada punto.
- `src/gl/crowd.js`: el motor (posición, luz, puntillismo, transiciones).
- `src/main.js`: relación entre scroll y figura, punto rojo, demo, notas y formulario.
- El recorrido de cámara de la portada es la línea de tiempo `crane` (GSAP), en `src/main.js`.
- `src/style.css`: todo el diseño. El rojo es `--red`.
- `lab.html`: banco de pruebas de una figura (`/lab.html?s=3`; `s=2.5` muestra una transición).

Para que las transiciones vayan más lentas o más rápidas, cambiá `PACE` en `src/main.js` (más bajo, más lento).

Cantidad de puntos: 360.000 en computadora y 150.000 en teléfono (`N` en `main.js`). Si el equipo no llega, baja la definición y después la cantidad.

Busto: *Marble Bust 01*, Poly Haven, CC0. Tipografías: Libre Caslon y Alegreya Sans, licencia OFL.
