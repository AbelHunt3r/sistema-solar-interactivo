/* ============================================================
   geometry.js
   Generación procedural de geometría: esfera UV (para el Sol y
   los planetas), anillo plano (para Saturno) y círculo de línea
   (para dibujar la trayectoria orbital de cada planeta).
   Cada función regresa posiciones, normales, coordenadas UV
   (cuando aplica) e índices, listos para subir a buffers de WebGL.
   ============================================================ */

const Geometry = {
  /**
   * Esfera UV centrada en el origen, radio 1 (se escala con la
   * matriz de modelo). latBands/lonBands controlan la resolución.
   */
  sphere(latBands = 32, lonBands = 32) {
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    for (let lat = 0; lat <= latBands; lat++) {
      const theta = (lat * Math.PI) / latBands; // 0..PI
      const sinTheta = Math.sin(theta);
      const cosTheta = Math.cos(theta);

      for (let lon = 0; lon <= lonBands; lon++) {
        const phi = (lon * 2 * Math.PI) / lonBands; // 0..2PI
        const sinPhi = Math.sin(phi);
        const cosPhi = Math.cos(phi);

        const x = cosPhi * sinTheta;
        const y = cosTheta;
        const z = sinPhi * sinTheta;

        positions.push(x, y, z);
        normals.push(x, y, z); // esfera unitaria: normal == posición
        uvs.push(1 - lon / lonBands, 1 - lat / latBands);
      }
    }

    for (let lat = 0; lat < latBands; lat++) {
      for (let lon = 0; lon < lonBands; lon++) {
        const first = lat * (lonBands + 1) + lon;
        const second = first + lonBands + 1;

        indices.push(first, second, first + 1);
        indices.push(second, second + 1, first + 1);
      }
    }

    return {
      positions: new Float32Array(positions),
      normals: new Float32Array(normals),
      uvs: new Float32Array(uvs),
      indices: new Uint16Array(indices),
    };
  },

  /**
   * Anillo plano (disco con hueco interior) en el plano XZ, usado
   * para representar los anillos de Saturno. innerR/outerR son
   * radios relativos (0..1) que luego se escalan.
   */
  ring(innerR = 0.6, outerR = 1.0, segments = 64) {
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      positions.push(cosA * innerR, 0, sinA * innerR);
      normals.push(0, 1, 0);
      uvs.push(0, i / segments);

      positions.push(cosA * outerR, 0, sinA * outerR);
      normals.push(0, 1, 0);
      uvs.push(1, i / segments);
    }

    for (let i = 0; i < segments; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }

    return {
      positions: new Float32Array(positions),
      normals: new Float32Array(normals),
      uvs: new Float32Array(uvs),
      indices: new Uint16Array(indices),
    };
  },

  /**
   * Círculo (line loop) en el plano XZ de radio 1, usado para
   * dibujar la trayectoria orbital de cada planeta como referencia
   * visual.
   */
  orbitCircle(segments = 128) {
    const positions = [];
    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      positions.push(Math.cos(angle), 0, Math.sin(angle));
    }
    return new Float32Array(positions);
  },
};
