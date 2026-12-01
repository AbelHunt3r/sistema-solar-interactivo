/* ============================================================
   camera.js
   Cámara orbital controlada por el usuario (equivalente propio,
   sin dependencias externas, a un "OrbitControls"): arrastrar con
   el mouse/touch rota alrededor del origen (el Sol), la rueda del
   mouse o el gesto de pellizco controla el zoom (distancia radial).
   Internamente se usan coordenadas esféricas (radio, azimut,
   elevación) que se convierten a cartesianas en cada cuadro.
   ============================================================ */

class OrbitCamera {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.radius = options.radius ?? 42;
    this.minRadius = options.minRadius ?? 6;
    this.maxRadius = options.maxRadius ?? 90;
    this.azimuth = options.azimuth ?? Math.PI * 0.25;     // ángulo horizontal
    this.elevation = options.elevation ?? Math.PI * 0.28;  // ángulo vertical
    this.minElevation = 0.05;
    this.maxElevation = Math.PI - 0.05;
    this.target = [0, 0, 0];

    this._dragging = false;
    this._lastX = 0;
    this._lastY = 0;

    this._bindEvents();
  }

  _bindEvents() {
    const c = this.canvas;

    c.addEventListener("mousedown", (e) => {
      this._dragging = true;
      this._lastX = e.clientX;
      this._lastY = e.clientY;
    });
    window.addEventListener("mouseup", () => { this._dragging = false; });
    window.addEventListener("mousemove", (e) => {
      if (!this._dragging) return;
      const dx = e.clientX - this._lastX;
      const dy = e.clientY - this._lastY;
      this._lastX = e.clientX;
      this._lastY = e.clientY;
      this._applyDrag(dx, dy);
    });

    c.addEventListener("wheel", (e) => {
      e.preventDefault();
      const delta = e.deltaY * 0.02;
      this.radius = Math.min(this.maxRadius, Math.max(this.minRadius, this.radius + delta));
    }, { passive: false });

    // Soporte táctil básico (un dedo = rotar)
    c.addEventListener("touchstart", (e) => {
      if (e.touches.length === 1) {
        this._dragging = true;
        this._lastX = e.touches[0].clientX;
        this._lastY = e.touches[0].clientY;
      }
    }, { passive: true });
    c.addEventListener("touchend", () => { this._dragging = false; });
    c.addEventListener("touchmove", (e) => {
      if (!this._dragging || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - this._lastX;
      const dy = e.touches[0].clientY - this._lastY;
      this._lastX = e.touches[0].clientX;
      this._lastY = e.touches[0].clientY;
      this._applyDrag(dx, dy);
    }, { passive: true });
  }

  _applyDrag(dx, dy) {
    const sensitivity = 0.006;
    this.azimuth -= dx * sensitivity;
    this.elevation -= dy * sensitivity;
    this.elevation = Math.min(this.maxElevation, Math.max(this.minElevation, this.elevation));
  }

  getEye() {
    const x = this.radius * Math.sin(this.elevation) * Math.sin(this.azimuth);
    const y = this.radius * Math.cos(this.elevation);
    const z = this.radius * Math.sin(this.elevation) * Math.cos(this.azimuth);
    return [x, y, z];
  }

  getViewMatrix() {
    return Mat4.lookAt(this.getEye(), this.target, [0, 1, 0]);
  }
}
