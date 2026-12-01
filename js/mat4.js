/* ============================================================
   mat4.js
   Librería mínima de álgebra matricial para gráficos 3D.
   Todas las matrices 4x4 se almacenan en Float32Array de 16
   elementos en orden "column-major" (igual que WebGL/OpenGL),
   de forma que puedan enviarse directamente con
   gl.uniformMatrix4fv(..., false, m).

   Convención: los vectores son columnas y las transformaciones
   se aplican como M * v. Para componer transformaciones en el
   orden "primero escalar, luego rotar, luego trasladar" se
   multiplica: M = T * R * S.
   ============================================================ */

const Mat4 = {
  identity() {
    return new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1,
    ]);
  },

  // Devuelve a * b (ambas column-major)
  multiply(a, b) {
    const out = new Float32Array(16);
    for (let col = 0; col < 4; col++) {
      for (let row = 0; row < 4; row++) {
        let sum = 0;
        for (let k = 0; k < 4; k++) {
          sum += a[k * 4 + row] * b[col * 4 + k];
        }
        out[col * 4 + row] = sum;
      }
    }
    return out;
  },

  multiplyAll(...mats) {
    return mats.reduce((acc, m) => Mat4.multiply(acc, m));
  },

  translation(x, y, z) {
    const m = Mat4.identity();
    m[12] = x; m[13] = y; m[14] = z;
    return m;
  },

  scaling(sx, sy, sz) {
    const m = Mat4.identity();
    m[0] = sx; m[5] = sy; m[10] = sz;
    return m;
  },

  rotationX(rad) {
    const c = Math.cos(rad), s = Math.sin(rad);
    const m = Mat4.identity();
    m[5] = c;  m[6] = s;
    m[9] = -s; m[10] = c;
    return m;
  },

  rotationY(rad) {
    const c = Math.cos(rad), s = Math.sin(rad);
    const m = Mat4.identity();
    m[0] = c;  m[2] = -s;
    m[8] = s;  m[10] = c;
    return m;
  },

  rotationZ(rad) {
    const c = Math.cos(rad), s = Math.sin(rad);
    const m = Mat4.identity();
    m[0] = c; m[1] = s;
    m[4] = -s; m[5] = c;
    return m;
  },

  // Proyección en perspectiva (frustum simétrico)
  perspective(fovyRad, aspect, near, far) {
    const f = 1.0 / Math.tan(fovyRad / 2);
    const rangeInv = 1 / (near - far);
    const m = new Float32Array(16);
    m[0] = f / aspect; m[1] = 0; m[2] = 0; m[3] = 0;
    m[4] = 0; m[5] = f; m[6] = 0; m[7] = 0;
    m[8] = 0; m[9] = 0; m[10] = (near + far) * rangeInv; m[11] = -1;
    m[12] = 0; m[13] = 0; m[14] = near * far * rangeInv * 2; m[15] = 0;
    return m;
  },

  // Matriz de cámara "lookAt" -> ya invertida (view matrix)
  lookAt(eye, center, up) {
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const norm = (v) => {
      const len = Math.hypot(v[0], v[1], v[2]) || 1;
      return [v[0] / len, v[1] / len, v[2] / len];
    };
    const cross = (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

    const zAxis = norm(sub(eye, center));      // hacia atrás de la cámara
    const xAxis = norm(cross(up, zAxis));      // derecha
    const yAxis = cross(zAxis, xAxis);          // arriba real

    const m = new Float32Array(16);
    m[0] = xAxis[0]; m[1] = yAxis[0]; m[2] = zAxis[0]; m[3] = 0;
    m[4] = xAxis[1]; m[5] = yAxis[1]; m[6] = zAxis[1]; m[7] = 0;
    m[8] = xAxis[2]; m[9] = yAxis[2]; m[10] = zAxis[2]; m[11] = 0;
    m[12] = -dot(xAxis, eye);
    m[13] = -dot(yAxis, eye);
    m[14] = -dot(zAxis, eye);
    m[15] = 1;
    return m;
  },

  // Extrae la submatriz rotacional 3x3 (column-major) de una 4x4.
  // Válido para matrices normales cuando el escalado es uniforme
  // (sin cizalladura), ya que no se requiere invertir-transponer.
  mat3FromMat4(m) {
    return new Float32Array([
      m[0], m[1], m[2],
      m[4], m[5], m[6],
      m[8], m[9], m[10],
    ]);
  },
};
