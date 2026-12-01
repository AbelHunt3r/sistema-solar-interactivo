/* ============================================================
   shaders.js
   Código fuente GLSL (ES 3.00, WebGL2) de los distintos programas
   de shading utilizados en la escena:
     - planetVert/planetFrag: iluminación Blinn-Phong + texturizado
       + nubes translúcidas opcionales, para el Sol y los planetas.
     - ringVert/ringFrag: anillo de Saturno con textura radial y
       transparencia.
     - particleVert/particleFrag: sistema de partículas (campo
       estelar de fondo).
     - lineVert/lineFrag: líneas simples (trayectorias orbitales).
   ============================================================ */

const Shaders = {
  planetVert: `#version 300 es
    layout(location = 0) in vec3 aPosition;
    layout(location = 1) in vec3 aNormal;
    layout(location = 2) in vec2 aUV;

    uniform mat4 uModel;
    uniform mat4 uView;
    uniform mat4 uProjection;
    uniform mat3 uNormalMatrix;

    out vec3 vNormalWorld;
    out vec3 vPositionWorld;
    out vec2 vUV;

    void main() {
      vec4 worldPos = uModel * vec4(aPosition, 1.0);
      vPositionWorld = worldPos.xyz;
      vNormalWorld = normalize(uNormalMatrix * aNormal);
      vUV = aUV;
      gl_Position = uProjection * uView * worldPos;
    }
  `,

  planetFrag: `#version 300 es
    precision highp float;

    in vec3 vNormalWorld;
    in vec3 vPositionWorld;
    in vec2 vUV;

    uniform sampler2D uTexture;
    uniform sampler2D uCloudsTexture;
    uniform bool uHasClouds;

    uniform vec3 uLightPosition;   // posición del Sol (fuente puntual)
    uniform vec3 uViewPosition;    // posición de la cámara
    uniform vec3 uAmbientColor;
    uniform bool uIsEmissive;      // true solo para el Sol
    uniform float uShininess;

    out vec4 fragColor;

    void main() {
      vec3 baseColor = texture(uTexture, vUV).rgb;

      if (uIsEmissive) {
        // El Sol no recibe iluminación: emite su propio color.
        fragColor = vec4(baseColor * 1.35, 1.0);
        return;
      }

      vec3 N = normalize(vNormalWorld);
      vec3 L = normalize(uLightPosition - vPositionWorld);
      vec3 V = normalize(uViewPosition - vPositionWorld);
      vec3 H = normalize(L + V);

      float diff = max(dot(N, L), 0.0);
      float spec = pow(max(dot(N, H), 0.0), uShininess) * step(0.0, diff);

      // Luz de relleno (fill light) suave desde la cámara: técnica de
      // iluminación de tres puntos que evita que el hemisferio no
      // iluminado por el Sol se vea completamente negro, sin eliminar
      // el modelado del terminador día/noche que aporta la luz clave.
      float fill = max(dot(N, V), 0.0) * 0.22;

      vec3 ambient = uAmbientColor * baseColor;
      vec3 diffuse = (diff + fill) * baseColor;
      vec3 specular = vec3(spec) * 0.35;

      vec3 color = ambient + diffuse + specular;

      if (uHasClouds) {
        vec3 cloud = texture(uCloudsTexture, vUV + vec2(0.02, 0.0)).rgb;
        float cloudAlpha = texture(uCloudsTexture, vUV + vec2(0.02, 0.0)).a;
        color = mix(color, cloud * (ambient + diffuse + 0.2), cloudAlpha * max(diff, 0.15));
      }

      fragColor = vec4(color, 1.0);
    }
  `,

  ringVert: `#version 300 es
    layout(location = 0) in vec3 aPosition;
    layout(location = 1) in vec3 aNormal;
    layout(location = 2) in vec2 aUV;

    uniform mat4 uModel;
    uniform mat4 uView;
    uniform mat4 uProjection;

    out vec2 vUV;
    out vec3 vPositionWorld;

    void main() {
      vec4 worldPos = uModel * vec4(aPosition, 1.0);
      vPositionWorld = worldPos.xyz;
      vUV = aUV;
      gl_Position = uProjection * uView * worldPos;
    }
  `,

  ringFrag: `#version 300 es
    precision highp float;
    in vec2 vUV;
    in vec3 vPositionWorld;

    uniform sampler2D uTexture;
    uniform vec3 uLightPosition;

    out vec4 fragColor;

    void main() {
      vec4 tex = texture(uTexture, vUV);
      vec3 toLight = normalize(uLightPosition - vPositionWorld);
      float shade = 0.55 + 0.45 * max(toLight.y, 0.0);
      fragColor = vec4(tex.rgb * shade, tex.a);
      if (fragColor.a < 0.03) discard;
    }
  `,

  particleVert: `#version 300 es
    layout(location = 0) in vec3 aPosition;
    layout(location = 1) in float aSize;
    layout(location = 2) in float aBrightness;

    uniform mat4 uView;
    uniform mat4 uProjection;

    out float vBrightness;

    void main() {
      vBrightness = aBrightness;
      vec4 viewPos = uView * vec4(aPosition, 1.0);
      gl_Position = uProjection * viewPos;
      gl_PointSize = aSize;
    }
  `,

  particleFrag: `#version 300 es
    precision mediump float;
    in float vBrightness;
    out vec4 fragColor;

    void main() {
      vec2 c = gl_PointCoord - vec2(0.5);
      float d = length(c);
      float alpha = smoothstep(0.5, 0.0, d);
      fragColor = vec4(vec3(1.0), alpha * vBrightness);
    }
  `,

  lineVert: `#version 300 es
    layout(location = 0) in vec3 aPosition;
    uniform mat4 uModel;
    uniform mat4 uView;
    uniform mat4 uProjection;
    void main() {
      gl_Position = uProjection * uView * uModel * vec4(aPosition, 1.0);
    }
  `,

  lineFrag: `#version 300 es
    precision mediump float;
    uniform vec4 uColor;
    out vec4 fragColor;
    void main() {
      fragColor = uColor;
    }
  `,
};

const GLUtil = {
  compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const info = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error("Error al compilar shader: " + info);
    }
    return shader;
  },

  createProgram(gl, vertSrc, fragSrc) {
    const vert = this.compileShader(gl, gl.VERTEX_SHADER, vertSrc);
    const frag = this.compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
    const program = gl.createProgram();
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const info = gl.getProgramInfoLog(program);
      throw new Error("Error al enlazar programa: " + info);
    }
    return program;
  },

  createTextureFromCanvas(gl, canvas) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  },

  createBuffer(gl, data, target = gl.ARRAY_BUFFER, usage = gl.STATIC_DRAW) {
    const buffer = gl.createBuffer();
    gl.bindBuffer(target, buffer);
    gl.bufferData(target, data, usage);
    return buffer;
  },
};
