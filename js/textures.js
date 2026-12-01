/* ============================================================
   textures.js
   Generación PROCEDURAL de texturas (sin depender de imágenes
   externas ni de conexión a internet). Cada función dibuja en un
   <canvas> 2D fuera de pantalla y el resultado se sube como
   textura de WebGL con gl.texImage2D. Se usa ruido por valores
   (value noise) simple para dar variación orgánica a las
   superficies planetarias.
   ============================================================ */

const Textures = {
  // ---- utilidades de ruido / color -------------------------------------
  _mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },

  _lerp(a, b, t) { return a + (b - a) * t; },

  _mixColor(c1, c2, t) {
    return [
      Math.round(this._lerp(c1[0], c2[0], t)),
      Math.round(this._lerp(c1[1], c2[1], t)),
      Math.round(this._lerp(c1[2], c2[2], t)),
    ];
  },

  // Ruido de valor 2D suavizado por interpolación bilineal, en una
  // rejilla "gridSize x gridSize" con semilla determinista.
  _valueNoiseField(gridSize, seed) {
    const rand = this._mulberry32(seed);
    const field = new Float32Array(gridSize * gridSize);
    for (let i = 0; i < field.length; i++) field[i] = rand();
    return (u, v) => {
      // u,v en [0,1)
      const x = u * gridSize;
      const y = v * gridSize;
      const x0 = Math.floor(x) % gridSize;
      const y0 = Math.floor(y) % gridSize;
      const x1 = (x0 + 1) % gridSize;
      const y1 = (y0 + 1) % gridSize;
      const tx = x - Math.floor(x);
      const ty = y - Math.floor(y);
      const v00 = field[y0 * gridSize + x0];
      const v10 = field[y0 * gridSize + x1];
      const v01 = field[y1 * gridSize + x0];
      const v11 = field[y1 * gridSize + x1];
      const a = this._lerp(v00, v10, tx);
      const b = this._lerp(v01, v11, tx);
      return this._lerp(a, b, ty);
    };
  },

  // Suma de varias octavas de ruido de valor (fBm simplificado)
  _fbm(noiseFns, u, v) {
    let sum = 0, amp = 1, total = 0;
    for (const n of noiseFns) {
      sum += n(u, v) * amp;
      total += amp;
      amp *= 0.5;
    }
    return sum / total;
  },

  _makeCanvas(size) {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    return canvas;
  },

  /**
   * Textura genérica tipo "roca/gas" con bandas de color y ruido,
   * parametrizable por cada planeta.
   *
   * options:
   *  - baseColors: arreglo de colores [r,g,b] que se mezclan según
   *    el ruido (de más oscuro/bajo a más claro/alto).
   *  - bands: si true, aplica bandas horizontales (estilo Júpiter/
   *    Saturno) moduladas también por ruido.
   *  - seed: entero para reproducibilidad.
   *  - craters: si true, agrega manchas circulares oscuras (cráteres).
   */
  planetTexture(size, options) {
    const { baseColors, bands = false, seed = 1, craters = false } = options;
    const canvas = this._makeCanvas(size);
    const ctx = canvas.getContext("2d");
    const img = ctx.createImageData(size, size);

    const noiseFns = [
      this._valueNoiseField(4, seed),
      this._valueNoiseField(8, seed + 17),
      this._valueNoiseField(16, seed + 31),
      this._valueNoiseField(32, seed + 53),
    ];

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        let n = this._fbm(noiseFns, u, v);

        if (bands) {
          const bandFreq = 10;
          const bandNoise = this._fbm(noiseFns, u * 0.3, v * 0.3);
          const wobble = (bandNoise - 0.5) * 0.15;
          const bandVal = Math.sin((v + wobble) * Math.PI * bandFreq) * 0.5 + 0.5;
          n = this._lerp(n, bandVal, 0.65);
        }

        n = Math.min(1, Math.max(0, n));

        // Interpola a través de la paleta de colores según n
        const segments = baseColors.length - 1;
        const scaled = n * segments;
        const idx = Math.min(segments - 1, Math.floor(scaled));
        const localT = scaled - idx;
        const [r, g, b] = this._mixColor(baseColors[idx], baseColors[idx + 1], localT);

        const i = (y * size + x) * 4;
        img.data[i] = r;
        img.data[i + 1] = g;
        img.data[i + 2] = b;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    if (craters) {
      const rand = this._mulberry32(seed + 99);
      const craterCount = Math.floor(size * size * 0.00035);
      for (let i = 0; i < craterCount; i++) {
        const cx = rand() * size;
        const cy = rand() * size;
        const r = 1 + rand() * (size * 0.012);
        const shade = 0.55 + rand() * 0.25;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0,0,0,${1 - shade})`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx - r * 0.25, cy - r * 0.25, r * 0.55, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,0.08)`;
        ctx.fill();
      }
    }

    return canvas;
  },

  /** Textura emisiva del Sol: núcleo brillante + manchas/llamaradas. */
  sunTexture(size, seed = 7) {
    const canvas = this._makeCanvas(size);
    const ctx = canvas.getContext("2d");
    const img = ctx.createImageData(size, size);
    const noiseFns = [
      this._valueNoiseField(6, seed),
      this._valueNoiseField(12, seed + 5),
      this._valueNoiseField(24, seed + 9),
    ];
    const colors = [
      [120, 20, 0],
      [230, 90, 10],
      [255, 170, 40],
      [255, 230, 120],
    ];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const n = this._fbm(noiseFns, u, v);
        const segments = colors.length - 1;
        const scaled = Math.min(1, n) * segments;
        const idx = Math.min(segments - 1, Math.floor(scaled));
        const localT = scaled - idx;
        const [r, g, b] = this._mixColor(colors[idx], colors[idx + 1], localT);
        const i = (y * size + x) * 4;
        img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas;
  },

  /** Textura radial para el anillo de Saturno (bandas concéntricas). */
  ringTexture(size = 256, seed = 42) {
    // Se genera primero una franja de 1 píxel de alto que codifica el
    // patrón de bandas a lo largo del radio (eje X = radio 0..1), y
    // luego se estira verticalmente para llenar una textura cuadrada,
    // de forma que el patrón se repita igual sin importar el ángulo.
    const stripCanvas = document.createElement("canvas");
    stripCanvas.width = size;
    stripCanvas.height = 1;
    const ctx = stripCanvas.getContext("2d");
    const imgWidth = size;
    const img = ctx.createImageData(imgWidth, 1);
    for (let x = 0; x < imgWidth; x++) {
      const t = x / imgWidth; // 0 = radio interior, 1 = radio exterior
      const n = Math.sin(t * 40) * 0.5 + 0.5;
      const gap = (Math.sin(t * 13 + 2) * 0.5 + 0.5) > 0.88 ? 0.15 : 1;
      const base = 170 + n * 55;
      const alpha = Math.min(255, Math.max(40, (0.55 + 0.45 * n) * gap * 255));
      const i = x * 4;
      img.data[i] = base;
      img.data[i + 1] = base * 0.92;
      img.data[i + 2] = base * 0.78;
      img.data[i + 3] = alpha;
    }
    ctx.putImageData(img, 0, 0);

    const final = this._makeCanvas(size);
    const fctx = final.getContext("2d");
    fctx.drawImage(stripCanvas, 0, 0, size, 1, 0, 0, size, size);
    return final;
  },

  /** Textura de "humo"/nubes translúcidas (usada en Venus y la Tierra). */
  cloudsTexture(size, seed = 3) {
    const canvas = this._makeCanvas(size);
    const ctx = canvas.getContext("2d");
    const img = ctx.createImageData(size, size);
    const noiseFns = [
      this._valueNoiseField(5, seed),
      this._valueNoiseField(10, seed + 1),
      this._valueNoiseField(20, seed + 2),
      this._valueNoiseField(40, seed + 3),
    ];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const n = this._fbm(noiseFns, u, v);
        const alpha = n > 0.55 ? (n - 0.55) / 0.45 : 0;
        const i = (y * size + x) * 4;
        img.data[i] = 255; img.data[i + 1] = 255; img.data[i + 2] = 255;
        img.data[i + 3] = Math.round(alpha * 255 * 0.8);
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas;
  },

  /** Campo estelar (textura simple, aunque las estrellas usan un sistema
   *  de partículas aparte; esta textura se usa como punto suave). */
  starSpriteTexture(size = 32) {
    const canvas = this._makeCanvas(size);
    const ctx = canvas.getContext("2d");
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.3, "rgba(255,255,255,0.8)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    return canvas;
  },
};
