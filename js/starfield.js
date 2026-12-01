/* ============================================================
   starfield.js
   Sistema de partículas: genera un campo de estrellas de fondo
   como una nube de puntos distribuidos sobre una esfera de gran
   radio alrededor de toda la escena. Cada partícula tiene tamaño
   y brillo aleatorios para dar variedad visual (parpadeo sutil).
   ============================================================ */

const Starfield = {
  generate(count = 2200, minRadius = 120, maxRadius = 220, seed = 11) {
    const rand = Textures._mulberry32(seed);
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const brightness = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Distribución uniforme sobre una esfera (Marsaglia)
      let x, y, z, s;
      do {
        x = rand() * 2 - 1;
        y = rand() * 2 - 1;
        s = x * x + y * y;
      } while (s >= 1);
      const factor = 2 * Math.sqrt(1 - s);
      const sx = x * factor;
      const sy = y * factor;
      const sz = 1 - 2 * s;

      const r = minRadius + rand() * (maxRadius - minRadius);
      positions[i * 3] = sx * r;
      positions[i * 3 + 1] = sy * r;
      positions[i * 3 + 2] = sz * r;

      sizes[i] = 1 + rand() * 2.2;
      brightness[i] = 0.35 + rand() * 0.65;
    }

    return { positions, sizes, brightness, count };
  },
};
