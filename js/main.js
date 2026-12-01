/* ============================================================
   main.js
   Punto de entrada de la aplicación. Inicializa el contexto
   WebGL2, construye la geometría y las texturas procedurales de
   cada cuerpo celeste, configura la cámara orbital y ejecuta el
   bucle de renderizado en tiempo real, aplicando transformaciones
   geométricas (traslación orbital, rotación axial, escalado),
   iluminación Blinn-Phong con una fuente puntual en el Sol, y
   controles de interacción (pausa, velocidad, trayectorias,
   etiquetas, selección de planeta).
   ============================================================ */

(function () {
  const canvas = document.getElementById("glcanvas");
  const gl = canvas.getContext("webgl2", { antialias: true });
  if (!gl) {
    document.getElementById("webgl-error").style.display = "flex";
    throw new Error("WebGL2 no está disponible en este navegador.");
  }

  // ---------------------------------------------------------------------
  // Estado de la interfaz / simulación
  // ---------------------------------------------------------------------
  const state = {
    paused: false,
    timeScale: 1.0,
    showOrbits: true,
    showLabels: true,
    simulatedDays: 0, // "días terrestres" simulados acumulados
    selectedPlanet: null,
  };

  // ---------------------------------------------------------------------
  // Programas de shaders
  // ---------------------------------------------------------------------
  const planetProgram = GLUtil.createProgram(gl, Shaders.planetVert, Shaders.planetFrag);
  const ringProgram = GLUtil.createProgram(gl, Shaders.ringVert, Shaders.ringFrag);
  const particleProgram = GLUtil.createProgram(gl, Shaders.particleVert, Shaders.particleFrag);
  const lineProgram = GLUtil.createProgram(gl, Shaders.lineVert, Shaders.lineFrag);

  const planetLoc = {
    position: 0, normal: 1, uv: 2,
    uModel: gl.getUniformLocation(planetProgram, "uModel"),
    uView: gl.getUniformLocation(planetProgram, "uView"),
    uProjection: gl.getUniformLocation(planetProgram, "uProjection"),
    uNormalMatrix: gl.getUniformLocation(planetProgram, "uNormalMatrix"),
    uTexture: gl.getUniformLocation(planetProgram, "uTexture"),
    uCloudsTexture: gl.getUniformLocation(planetProgram, "uCloudsTexture"),
    uHasClouds: gl.getUniformLocation(planetProgram, "uHasClouds"),
    uLightPosition: gl.getUniformLocation(planetProgram, "uLightPosition"),
    uViewPosition: gl.getUniformLocation(planetProgram, "uViewPosition"),
    uAmbientColor: gl.getUniformLocation(planetProgram, "uAmbientColor"),
    uIsEmissive: gl.getUniformLocation(planetProgram, "uIsEmissive"),
    uShininess: gl.getUniformLocation(planetProgram, "uShininess"),
  };

  const ringLoc = {
    position: 0, normal: 1, uv: 2,
    uModel: gl.getUniformLocation(ringProgram, "uModel"),
    uView: gl.getUniformLocation(ringProgram, "uView"),
    uProjection: gl.getUniformLocation(ringProgram, "uProjection"),
    uTexture: gl.getUniformLocation(ringProgram, "uTexture"),
    uLightPosition: gl.getUniformLocation(ringProgram, "uLightPosition"),
  };

  const particleLoc = {
    position: 0, size: 1, brightness: 2,
    uView: gl.getUniformLocation(particleProgram, "uView"),
    uProjection: gl.getUniformLocation(particleProgram, "uProjection"),
  };

  const lineLoc = {
    position: 0,
    uModel: gl.getUniformLocation(lineProgram, "uModel"),
    uView: gl.getUniformLocation(lineProgram, "uView"),
    uProjection: gl.getUniformLocation(lineProgram, "uProjection"),
    uColor: gl.getUniformLocation(lineProgram, "uColor"),
  };

  // ---------------------------------------------------------------------
  // Geometría compartida (una esfera unitaria sirve para el Sol y todos
  // los planetas; solo cambia la matriz de modelo y la textura)
  // ---------------------------------------------------------------------
  const sphereGeo = Geometry.sphere(40, 40);
  const sphereVAO = gl.createVertexArray();
  gl.bindVertexArray(sphereVAO);
  GLUtil.createBuffer(gl, sphereGeo.positions);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  GLUtil.createBuffer(gl, sphereGeo.normals);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
  GLUtil.createBuffer(gl, sphereGeo.uvs);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
  const sphereIndexBuffer = GLUtil.createBuffer(gl, sphereGeo.indices, gl.ELEMENT_ARRAY_BUFFER);
  const sphereIndexCount = sphereGeo.indices.length;
  gl.bindVertexArray(null);

  const ringGeo = Geometry.ring(0.62, 1.05, 80);
  const ringVAO = gl.createVertexArray();
  gl.bindVertexArray(ringVAO);
  GLUtil.createBuffer(gl, ringGeo.positions);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  GLUtil.createBuffer(gl, ringGeo.normals);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
  GLUtil.createBuffer(gl, ringGeo.uvs);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
  const ringIndexBuffer = GLUtil.createBuffer(gl, ringGeo.indices, gl.ELEMENT_ARRAY_BUFFER);
  const ringIndexCount = ringGeo.indices.length;
  gl.bindVertexArray(null);

  const orbitCircle = Geometry.orbitCircle(160);
  const orbitVAO = gl.createVertexArray();
  gl.bindVertexArray(orbitVAO);
  GLUtil.createBuffer(gl, orbitCircle);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  const orbitVertexCount = orbitCircle.length / 3;

  // ---------------------------------------------------------------------
  // Campo de estrellas (sistema de partículas)
  // ---------------------------------------------------------------------
  const stars = Starfield.generate(2400);
  const starVAO = gl.createVertexArray();
  gl.bindVertexArray(starVAO);
  GLUtil.createBuffer(gl, stars.positions);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  GLUtil.createBuffer(gl, stars.sizes);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 0, 0);
  GLUtil.createBuffer(gl, stars.brightness);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  // ---------------------------------------------------------------------
  // Texturas procedurales
  // ---------------------------------------------------------------------
  const TEX_SIZE = 256;
  const sunTexture = GLUtil.createTextureFromCanvas(gl, Textures.sunTexture(TEX_SIZE, 7));
  const ringTextureImg = Textures.ringTexture(256, 42);
  const ringTex = GLUtil.createTextureFromCanvas(gl, ringTextureImg);

  const planets = PLANETS_DATA.map((data, i) => {
    const texCanvas = Textures.planetTexture(TEX_SIZE, {
      baseColors: data.colors,
      bands: !!data.bands,
      seed: i * 13 + 5,
      craters: !!data.craters,
    });
    const texture = GLUtil.createTextureFromCanvas(gl, texCanvas);
    let cloudsTexture = null;
    if (data.clouds) {
      cloudsTexture = GLUtil.createTextureFromCanvas(gl, Textures.cloudsTexture(TEX_SIZE, i * 7 + 3));
    }
    return {
      ...data,
      texture,
      cloudsTexture,
      orbitAngle: Math.random() * Math.PI * 2, // fase inicial aleatoria
      spinAngle: Math.random() * Math.PI * 2,
    };
  });

  // ---------------------------------------------------------------------
  // Cámara y matriz de proyección
  // ---------------------------------------------------------------------
  const camera = new OrbitCamera(canvas, { radius: 46, azimuth: 0.9, elevation: 1.1 });
  let projectionMatrix = Mat4.identity();

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const displayWidth = Math.floor(canvas.clientWidth * dpr);
    const displayHeight = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
      canvas.width = displayWidth;
      canvas.height = displayHeight;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    projectionMatrix = Mat4.perspective(
      (50 * Math.PI) / 180,
      canvas.width / canvas.height,
      0.1,
      500
    );
  }
  window.addEventListener("resize", resize);
  resize();

  // ---------------------------------------------------------------------
  // Interfaz de usuario
  // ---------------------------------------------------------------------
  const playPauseBtn = document.getElementById("btn-play-pause");
  const speedSlider = document.getElementById("speed-slider");
  const speedLabel = document.getElementById("speed-label");
  const orbitsCheckbox = document.getElementById("chk-orbits");
  const labelsCheckbox = document.getElementById("chk-labels");
  const infoPanel = document.getElementById("info-panel");
  const infoTitle = document.getElementById("info-title");
  const infoBody = document.getElementById("info-body");
  const infoClose = document.getElementById("info-close");
  const labelsLayer = document.getElementById("labels-layer");

  playPauseBtn.addEventListener("click", () => {
    state.paused = !state.paused;
    playPauseBtn.textContent = state.paused ? "▶ Reanudar" : "⏸ Pausar";
    playPauseBtn.setAttribute("aria-pressed", String(state.paused));
  });

  speedSlider.addEventListener("input", () => {
    state.timeScale = parseFloat(speedSlider.value);
    speedLabel.textContent = `${state.timeScale.toFixed(1)}x`;
  });

  orbitsCheckbox.addEventListener("change", () => {
    state.showOrbits = orbitsCheckbox.checked;
  });
  labelsCheckbox.addEventListener("change", () => {
    state.showLabels = labelsCheckbox.checked;
    labelsLayer.style.display = state.showLabels ? "block" : "none";
  });
  infoClose.addEventListener("click", () => {
    infoPanel.classList.remove("visible");
    state.selectedPlanet = null;
  });

  function showInfo(planet) {
    state.selectedPlanet = planet.name;
    infoTitle.textContent = planet.name;
    const rotation = planet.rotationPeriodDays < 0
      ? `${Math.abs(planet.rotationPeriodDays).toFixed(2)} días (retrógrada)`
      : `${planet.rotationPeriodDays.toFixed(2)} días`;
    infoBody.innerHTML = `
      <p><strong>Periodo orbital:</strong> ${planet.orbitalPeriodYears.toFixed(2)} años terrestres</p>
      <p><strong>Periodo de rotación:</strong> ${rotation}</p>
      <p><strong>Radio visual relativo:</strong> ${planet.radius.toFixed(2)}</p>
      <p><strong>Distancia orbital visual:</strong> ${planet.orbitRadius.toFixed(1)}</p>
    `;
    infoPanel.classList.add("visible");
  }

  // Etiquetas HTML flotantes (una por planeta) que se reposicionan cada
  // cuadro proyectando su posición 3D a coordenadas de pantalla (2D).
  const labelElements = planets.map((p) => {
    const el = document.createElement("div");
    el.className = "planet-label";
    el.textContent = p.name;
    el.addEventListener("click", () => showInfo(p));
    labelsLayer.appendChild(el);
    return el;
  });

  // Picking simple por clic sobre el canvas: proyecta cada planeta a
  // pantalla y selecciona el más cercano al punto de clic dentro de un
  // radio de tolerancia (alternativa ligera a un color-picking buffer).
  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    let closest = null;
    let closestDist = 26; // px de tolerancia
    for (const p of planets) {
      if (!p._screen) continue;
      const dx = p._screen.x - mx;
      const dy = p._screen.y - my;
      const dist = Math.hypot(dx, dy);
      if (dist < closestDist) {
        closestDist = dist;
        closest = p;
      }
    }
    if (closest) showInfo(closest);
  });

  function project(point, viewMatrix) {
    // Multiplica proyección * vista * punto y convierte a coordenadas
    // de pantalla en CSS pixels (coherente con el tamaño del canvas).
    const v = [point[0], point[1], point[2], 1];
    const vm = viewMatrix;
    const viewed = [
      vm[0] * v[0] + vm[4] * v[1] + vm[8] * v[2] + vm[12] * v[3],
      vm[1] * v[0] + vm[5] * v[1] + vm[9] * v[2] + vm[13] * v[3],
      vm[2] * v[0] + vm[6] * v[1] + vm[10] * v[2] + vm[14] * v[3],
      vm[3] * v[0] + vm[7] * v[1] + vm[11] * v[2] + vm[15] * v[3],
    ];
    const pm = projectionMatrix;
    const clip = [
      pm[0] * viewed[0] + pm[4] * viewed[1] + pm[8] * viewed[2] + pm[12] * viewed[3],
      pm[1] * viewed[0] + pm[5] * viewed[1] + pm[9] * viewed[2] + pm[13] * viewed[3],
      pm[2] * viewed[0] + pm[6] * viewed[1] + pm[10] * viewed[2] + pm[14] * viewed[3],
      pm[3] * viewed[0] + pm[7] * viewed[1] + pm[11] * viewed[2] + pm[15] * viewed[3],
    ];
    if (clip[3] <= 0.0001) return null;
    const ndcX = clip[0] / clip[3];
    const ndcY = clip[1] / clip[3];
    const rect = canvas.getBoundingClientRect();
    return {
      x: (ndcX * 0.5 + 0.5) * rect.width,
      y: (1 - (ndcY * 0.5 + 0.5)) * rect.height,
      behind: clip[3] <= 0,
    };
  }

  // ---------------------------------------------------------------------
  // Bucle de renderizado
  // ---------------------------------------------------------------------
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0.015, 0.018, 0.03, 1);

  let lastTime = performance.now();
  const FPS_SMOOTHING = 0.9;
  let smoothedFps = 60;
  const fpsLabel = document.getElementById("fps-label");

  function render(now) {
    resize();
    const dtMs = now - lastTime;
    lastTime = now;
    const dt = Math.min(dtMs, 100) / 1000; // segundos, con clamp anti salto

    const instFps = 1 / Math.max(dt, 0.0001);
    smoothedFps = smoothedFps * FPS_SMOOTHING + instFps * (1 - FPS_SMOOTHING);
    fpsLabel.textContent = `${Math.round(smoothedFps)} FPS`;

    if (!state.paused) {
      // 1 "día terrestre" simulado = 1.4 segundos reales a velocidad 1x
      state.simulatedDays += (dt / 1.4) * state.timeScale * 10;
    }

    const viewMatrix = camera.getViewMatrix();
    const eye = camera.getEye();

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // ---- Trayectorias orbitales -----------------------------------
    if (state.showOrbits) {
      gl.useProgram(lineProgram);
      gl.uniformMatrix4fv(lineLoc.uView, false, viewMatrix);
      gl.uniformMatrix4fv(lineLoc.uProjection, false, projectionMatrix);
      gl.uniform4f(lineLoc.uColor, 0.4, 0.45, 0.55, 0.35);
      gl.bindVertexArray(orbitVAO);
      for (const p of planets) {
        const model = Mat4.scaling(p.orbitRadius, 1, p.orbitRadius);
        gl.uniformMatrix4fv(lineLoc.uModel, false, model);
        gl.drawArrays(gl.LINE_LOOP, 0, orbitVertexCount);
      }
      gl.bindVertexArray(null);
    }

    // ---- Sol ---------------------------------------------------------
    gl.useProgram(planetProgram);
    gl.uniformMatrix4fv(planetLoc.uView, false, viewMatrix);
    gl.uniformMatrix4fv(planetLoc.uProjection, false, projectionMatrix);
    gl.uniform3f(planetLoc.uLightPosition, 0, 0, 0);
    gl.uniform3f(planetLoc.uViewPosition, eye[0], eye[1], eye[2]);
    gl.uniform3f(planetLoc.uAmbientColor, 0.09, 0.09, 0.11);
    gl.uniform1f(planetLoc.uShininess, 24.0);
    gl.uniform1i(planetLoc.uHasClouds, 0);

    gl.bindVertexArray(sphereVAO);

    const sunSpin = (state.simulatedDays / SUN_DATA.rotationPeriodDays) * Math.PI * 2;
    const sunModel = Mat4.multiplyAll(
      Mat4.rotationY(sunSpin),
      Mat4.scaling(SUN_DATA.radius, SUN_DATA.radius, SUN_DATA.radius)
    );
    gl.uniformMatrix4fv(planetLoc.uModel, false, sunModel);
    gl.uniformMatrix3fv(planetLoc.uNormalMatrix, false, Mat4.mat3FromMat4(sunModel));
    gl.uniform1i(planetLoc.uIsEmissive, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, sunTexture);
    gl.uniform1i(planetLoc.uTexture, 0);
    gl.drawElements(gl.TRIANGLES, sphereIndexCount, gl.UNSIGNED_SHORT, 0);

    // ---- Planetas ------------------------------------------------------
    gl.uniform1i(planetLoc.uIsEmissive, 0);

    for (const p of planets) {
      if (!state.paused) {
        p.orbitAngle += (dt * state.timeScale) * (Math.PI * 2) / (p.orbitalPeriodYears * 9);
        const rotSpeedFactor = SUN_DATA.rotationPeriodDays / Math.max(Math.abs(p.rotationPeriodDays), 0.05);
        const dir = p.rotationPeriodDays < 0 ? -1 : 1;
        p.spinAngle += dir * dt * state.timeScale * rotSpeedFactor * 1.4;
      }

      const orbitRot = Mat4.rotationY(p.orbitAngle);
      const orbitTrans = Mat4.translation(p.orbitRadius, 0, 0);
      const tilt = Mat4.rotationZ(p.axialTilt);
      const spin = Mat4.rotationY(p.spinAngle);
      const scale = Mat4.scaling(p.radius, p.radius, p.radius);

      const model = Mat4.multiplyAll(orbitRot, orbitTrans, tilt, spin, scale);
      const worldPos = [model[12], model[13], model[14]];

      gl.uniformMatrix4fv(planetLoc.uModel, false, model);
      gl.uniformMatrix3fv(planetLoc.uNormalMatrix, false, Mat4.mat3FromMat4(model));
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, p.texture);
      gl.uniform1i(planetLoc.uTexture, 0);

      if (p.cloudsTexture) {
        gl.uniform1i(planetLoc.uHasClouds, 1);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, p.cloudsTexture);
        gl.uniform1i(planetLoc.uCloudsTexture, 1);
      } else {
        gl.uniform1i(planetLoc.uHasClouds, 0);
      }

      gl.drawElements(gl.TRIANGLES, sphereIndexCount, gl.UNSIGNED_SHORT, 0);

      // Guarda posición en pantalla para las etiquetas HTML y el picking
      const screen = project(worldPos, viewMatrix);
      p._screen = screen;

      // Anillo de Saturno: se dibuja justo después del planeta
      if (p.hasRing) {
        gl.useProgram(ringProgram);
        gl.uniformMatrix4fv(ringLoc.uView, false, viewMatrix);
        gl.uniformMatrix4fv(ringLoc.uProjection, false, projectionMatrix);
        gl.uniform3f(ringLoc.uLightPosition, 0, 0, 0);
        const ringModel = Mat4.multiplyAll(
          orbitRot, orbitTrans, tilt,
          Mat4.scaling(p.radius * 2.2, 1, p.radius * 2.2)
        );
        gl.uniformMatrix4fv(ringLoc.uModel, false, ringModel);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, ringTex);
        gl.uniform1i(ringLoc.uTexture, 0);

        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindVertexArray(ringVAO);
        gl.drawElements(gl.TRIANGLES, ringIndexCount, gl.UNSIGNED_SHORT, 0);
        gl.disable(gl.BLEND);

        gl.useProgram(planetProgram);
        gl.bindVertexArray(sphereVAO);
      }
    }
    gl.bindVertexArray(null);

    // ---- Campo de estrellas (partículas) --------------------------------
    gl.useProgram(particleProgram);
    gl.uniformMatrix4fv(particleLoc.uView, false, viewMatrix);
    gl.uniformMatrix4fv(particleLoc.uProjection, false, projectionMatrix);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.bindVertexArray(starVAO);
    gl.drawArrays(gl.POINTS, 0, stars.count);
    gl.bindVertexArray(null);
    gl.disable(gl.BLEND);

    // ---- Actualiza posición de etiquetas HTML ---------------------------
    if (state.showLabels) {
      planets.forEach((p, i) => {
        const el = labelElements[i];
        const s = p._screen;
        if (!s || s.behind) {
          el.style.display = "none";
        } else {
          el.style.display = "block";
          el.style.transform = `translate(${s.x}px, ${s.y - 14}px)`;
        }
      });
    }

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
