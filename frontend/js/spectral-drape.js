/**
 * Spectral Drape Background Component
 * Faithful implementation of React Bits Pro "Spectral Drape"
 * A glowing drape of dots folding in 3D using Three.js & GLSL Shaders.
 *
 * Reference: https://pro.reactbits.dev/docs/components/spectral-drape
 */

(function (global) {
  'use strict';

  // Helper functions
  const clamp = (val, min, max) => Math.min(max, Math.max(min, val));
  const degToRad = (deg) => (deg * Math.PI) / 180;

  // Convert Hex string to RGB Color
  function parseColor(colorObj, hexStr, fallbackHex) {
    const trimmed = (hexStr || fallbackHex).trim();
    try {
      if (/^#[0-9a-f]{8}$/i.test(trimmed)) {
        colorObj.set(trimmed.slice(0, 7));
      } else {
        colorObj.set(trimmed);
      }
    } catch (e) {
      colorObj.set(fallbackHex);
    }
    return colorObj;
  }

  // Convert Linear RGB to Oklab coordinates
  function rgbToOklab(targetVec3, color) {
    const l1 = Math.cbrt(0.4122214708 * color.r + 0.5363325363 * color.g + 0.0514459929 * color.b);
    const m1 = Math.cbrt(0.2119034982 * color.r + 0.6806995451 * color.g + 0.1073969566 * color.b);
    const s1 = Math.cbrt(0.0883024619 * color.r + 0.2817188376 * color.g + 0.6299787005 * color.b);

    targetVec3.set(
      0.2104542553 * l1 + 0.793617785 * m1 - 0.0040720468 * s1,
      1.9779984951 * l1 - 2.428592205 * m1 + 0.4505937099 * s1,
      0.0259040371 * l1 + 0.7827717662 * m1 - 0.808675766 * s1
    );
    return targetVec3;
  }

  const VERTEX_SHADER = `
    #define MAX_STRANDS 12
    #define MAX_RIPPLES 4

    attribute vec2 aGrid;

    uniform float uTime;
    uniform float uClock;
    uniform float uSeed;
    uniform float uStrands;
    uniform float uAmplitude;
    uniform float uFrequency;
    uniform float uThickness;
    uniform float uDepth;
    uniform float uSpacing;
    uniform float uSize;
    uniform float uViewHeight;
    uniform float uIntensity;
    uniform float uShift;
    uniform vec3 uBodyLab;
    uniform vec3 uGlowLab;
    uniform vec3 uWake;
    uniform vec3 uWakeVector;
    uniform float uWakeRadius;
    uniform float uAspect;
    uniform vec4 uRipple[MAX_RIPPLES];

    varying vec3 vColor;
    varying float vGlow;

    float hash(float n) {
      return fract(sin(n * 127.1 + uSeed * 311.7) * 43758.5453);
    }

    vec3 labToLinear(vec3 lab) {
      float l = lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z;
      float m = lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z;
      float s = lab.x - 0.0894841775 * lab.y - 1.2914855480 * lab.z;
      l = l * l * l;
      m = m * m * m;
      s = s * s * s;
      return vec3(
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
      );
    }

    vec3 toSrgb(vec3 c) {
      c = clamp(c, 0.0, 1.0);
      return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    }

    float strands(vec2 g, float t) {
      float sum = 0.0;
      for (int k = 0; k < MAX_STRANDS; k++) {
        float index = float(k);
        if (index >= uStrands) break;
        float a = hash(index + 1.0);
        float b = hash(index + 17.0);
        float c = hash(index + 43.0);
        float frequency = uFrequency * (0.55 + 0.9 * a);
        float phase = b * 6.2831853;
        float along = g.x * 6.2831853 * frequency;
        float wave =
          sin(along + phase + t * (0.35 + 0.45 * a)) * 0.62 +
          sin(along * 2.07 - phase * 1.31 - t * (0.27 + 0.36 * b)) * 0.26 +
          sin(along * 0.47 + phase * 0.7 + t * (0.19 + 0.2 * c)) * 0.3;
        float line = 0.5 + (c - 0.5) * 0.8 + uAmplitude * 0.16 * wave;
        float width = uThickness * (0.022 + 0.05 * c) * (0.75 + 0.5 * sin(along * 0.5 + t * 0.4 + phase));
        float d = (g.y - line) / max(width, 0.004);
        sum += exp(-d * d);
      }
      float edge = smoothstep(0.0, 0.12, g.y) * (1.0 - smoothstep(0.88, 1.0, g.y)) *
        smoothstep(0.0, 0.05, g.x) * (1.0 - smoothstep(0.95, 1.0, g.x));
      return (1.0 - exp(-sum * 1.1)) * edge;
    }

    void main() {
      float field = strands(aGrid, uTime);
      vec3 local = vec3((aGrid.x - 0.5) * 11.0, (aGrid.y - 0.5) * 11.0, field * uDepth);

      float reveal = 0.0;
      for (int k = 0; k < MAX_RIPPLES; k++) {
        vec4 ripple = uRipple[k];
        float age = uClock - ripple.z;
        if (ripple.w <= 0.0 || age < 0.0 || age > 6.0) continue;
        float radius = length((aGrid - ripple.xy) * 11.0);
        float front = radius - age * 3.4;
        float envelope = exp(-front * front * 3.0) * exp(-age * 0.5) * ripple.w;
        local.z += sin(front * 3.2) * 0.3 * envelope;
        reveal += envelope;
      }

      vec4 world = modelMatrix * vec4(local, 1.0);
      vec4 clip = projectionMatrix * viewMatrix * world;
      vec2 ndc = clip.xy / clip.w;
      vec2 offset = (ndc - uWake.xy) * vec2(uAspect, 1.0);
      float touch = exp(-dot(offset, offset) / max(uWakeRadius * uWakeRadius, 1e-4)) * uWake.z;
      world.xyz += uWakeVector * touch;

      vec4 view = viewMatrix * world;
      gl_Position = projectionMatrix * view;

      float eye = -view.z;
      float size = uSpacing * uSize * projectionMatrix[1][1] * uViewHeight * 0.5 / max(eye, 0.1);
      float nearness = clamp(9.0 / max(eye, 0.1), 0.35, 1.8);
      float shade = mix(0.35, 1.0, smoothstep(0.55, 1.2, nearness));

      float lift = smoothstep(0.06, 0.95, field);
      float glow = (pow(lift, 1.35) * 1.3 + reveal * 1.1) * shade * uIntensity;
      float shown = max(size, 1.35);
      vGlow = glow * min(size * size / (shown * shown), 1.0);
      gl_PointSize = shown * (1.0 + touch * 0.35);

      float tone = clamp(lift * 0.9 + (aGrid.x - 0.5) * uShift + reveal * 0.25, 0.0, 1.0);
      vec3 lab = mix(uBodyLab, uGlowLab, tone);
      vColor = toSrgb(max(labToLinear(lab), vec3(0.0)));
    }
  `;

  const FRAGMENT_SHADER = `
    precision highp float;

    uniform float uSoftness;
    uniform float uInk;

    varying vec3 vColor;
    varying float vGlow;

    void main() {
      vec2 c = gl_PointCoord - 0.5;
      float r = length(c) * 2.0;
      float disc = 1.0 - smoothstep(mix(0.55, 0.0, uSoftness), 1.0, r);
      float amount = disc * vGlow;
      if (amount < 0.003) discard;
      if (uInk > 0.5) {
        float alpha = clamp(amount, 0.0, 1.0);
        gl_FragColor = vec4(vColor * alpha, alpha);
      } else {
        gl_FragColor = vec4(vColor * amount, clamp(amount, 0.0, 1.0));
      }
    }
  `;

  const PRESETS = {
    violet: { colors: ['#6A4BFF', '#E4DBFF'], background: '#0a0a0a' },
    digital: { colors: ['#1B3A8C', '#4FD8FF'], background: '#020B18' },
    mono: { colors: ['#6B6B78', '#FFFFFF'], background: '#0a0a0a' },
    rose: { colors: ['#C2185B', '#FFC1DA'], background: '#0a0a0a' },
    aurora: { colors: ['#0E7C66', '#9BFFE0'], background: '#03100D' },
    atelier: { colors: ['#4E3BA8', '#D6C8FF'], background: '#08080A' }
  };

  class SpectralDrape {
    constructor(container, options = {}) {
      if (!window.THREE) {
        console.error('SpectralDrape: THREE.js must be loaded before initializing.');
        return;
      }

      this.container = typeof container === 'string' ? document.querySelector(container) : container;
      if (!this.container) {
        console.error('SpectralDrape: Container element not found.');
        return;
      }

      // Merge defaults with options
      const preset = PRESETS[options.preset] || PRESETS.violet;
      this.opts = Object.assign(
        {
          colors: preset.colors,
          backgroundColor: preset.background,
          density: 1.0,
          dotSize: 1.0,
          strands: 8,
          amplitude: 1.0,
          frequency: 1.0,
          thickness: 0.7,
          depth: 1.0,
          softness: 0.6,
          intensity: 1.15,
          colorShift: 0.3,
          tilt: -40,
          turn: -45,
          roll: 110,
          zoom: 1.0,
          flow: 1.0,
          speed: 1.0,
          interactive: true,
          brush: 1.0,
          brushRadius: 0.22,
          parallax: 1.0,
          clickRipples: true,
          seed: 0,
          paused: false,
          dpr: Math.min(window.devicePixelRatio || 1, 2)
        },
        options
      );

      this.init();
    }

    init() {
      const THREE = window.THREE;
      const width = this.container.clientWidth || window.innerWidth;
      const height = this.container.clientHeight || window.innerHeight;

      // 1. Scene & Camera (FOV 38, near 0.1, far 100, position [0, 0, 9])
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(38, width / Math.max(height, 1), 0.1, 100);
      this.camera.position.set(0, 0, 9);

      // 2. WebGL Renderer
      this.renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: true,
        premultipliedAlpha: true,
        powerPreference: 'high-performance'
      });
      this.renderer.setSize(width, height);
      this.renderer.setPixelRatio(this.opts.dpr);

      // Canvas element
      this.canvas = this.renderer.domElement;
      this.canvas.className = 'spectral-drape-canvas';
      Object.assign(this.canvas.style, {
        position: 'absolute',
        top: '0',
        left: '0',
        width: '100%',
        height: '100%',
        display: 'block',
        pointerEvents: 'none',
        zIndex: '0'
      });
      this.container.appendChild(this.canvas);

      // Set container style if relative/isolate needed
      const currentPos = window.getComputedStyle(this.container).position;
      if (currentPos === 'static') {
        this.container.style.position = 'relative';
      }

      // 3. Geometry (Grid of dots based on density)
      const t = Math.sqrt(clamp(this.opts.density, 0.2, 2.5));
      const cols = Math.max(24, Math.round(260 * t));
      const rows = Math.max(16, Math.round(170 * t));
      const gridArray = new Float32Array(cols * rows * 2);
      let r = 0;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          gridArray[r++] = x / (cols - 1);
          gridArray[r++] = y / (rows - 1);
        }
      }

      this.geometry = new THREE.BufferGeometry();
      this.geometry.setAttribute('aGrid', new THREE.BufferAttribute(gridArray, 2));
      this.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cols * rows * 3), 3));
      this.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 22);
      this.spacing = 11 / (cols - 1);

      // 4. Uniforms
      this.uniforms = {
        uTime: { value: 0 },
        uClock: { value: 0 },
        uSeed: { value: 0.137 * this.opts.seed },
        uStrands: { value: Math.round(clamp(this.opts.strands, 1, 12)) },
        uAmplitude: { value: clamp(this.opts.amplitude, 0, 3) },
        uFrequency: { value: 0.6 * clamp(this.opts.frequency, 0.05, 4) },
        uThickness: { value: clamp(this.opts.thickness, 0.2, 4) },
        uDepth: { value: 1.6 * clamp(this.opts.depth, 0, 3) },
        uSpacing: { value: this.spacing },
        uSize: { value: 0.5 * clamp(this.opts.dotSize, 0.1, 4) },
        uViewHeight: { value: height * this.opts.dpr },
        uIntensity: { value: clamp(this.opts.intensity, 0, 4) },
        uShift: { value: clamp(this.opts.colorShift, -1, 1) },
        uBodyLab: { value: new THREE.Vector3() },
        uGlowLab: { value: new THREE.Vector3() },
        uWake: { value: new THREE.Vector3(9, 9, 0) },
        uWakeVector: { value: new THREE.Vector3() },
        uWakeRadius: { value: clamp(this.opts.brushRadius, 0.03, 1) },
        uAspect: { value: width / Math.max(height, 1) },
        uRipple: {
          value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, -99, 0))
        },
        uSoftness: { value: clamp(this.opts.softness, 0, 1) },
        uInk: { value: 0 }
      };

      // Set Oklab Colors
      const tempColor = new THREE.Color();
      parseColor(tempColor, this.opts.colors[0], '#6A4BFF');
      rgbToOklab(this.uniforms.uBodyLab.value, tempColor);
      parseColor(tempColor, this.opts.colors[1] || this.opts.colors[0], '#E4DBFF');
      rgbToOklab(this.uniforms.uGlowLab.value, tempColor);

      // 5. Shader Material & Points Group
      this.material = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: this.uniforms,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.NormalBlending
      });

      this.group = new THREE.Group();
      this.points = new THREE.Points(this.geometry, this.material);
      this.points.frustumCulled = false;
      this.group.add(this.points);
      this.scene.add(this.group);

      // 6. Interactive Physics & State Tracker
      this.state = {
        time: 0,
        clock: 0,
        leanX: 0,
        leanY: 0,
        wakeX: 9,
        wakeY: 9,
        lastX: 0.5,
        lastY: 0.5,
        hasLast: false,
        velocityX: 0,
        velocityY: 0,
        strength: 0,
        presses: 0,
        nextRipple: 0,
        ripples: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, -99, 0)),
        isHovered: false,
        pointerX: 0.5,
        pointerY: 0.5
      };

      this.mathUtils = {
        right: new THREE.Vector3(),
        up: new THREE.Vector3(),
        raycaster: new THREE.Raycaster(),
        ndc: new THREE.Vector2(),
        plane: new THREE.Plane(),
        normal: new THREE.Vector3(),
        point: new THREE.Vector3(),
        inverse: new THREE.Matrix4(),
        euler: new THREE.Euler()
      };

      // 7. Event Listeners
      this.setupInteraction();

      // 8. Animation Loop
      this.lastTimestamp = performance.now();
      this.isRunning = true;
      this.animate = this.animate.bind(this);
      requestAnimationFrame(this.animate);
    }

    setupInteraction() {
      const el = this.container;

      const onPointerMove = (e) => {
        const rect = el.getBoundingClientRect();
        this.state.pointerX = (e.clientX - rect.left) / Math.max(rect.width, 1);
        this.state.pointerY = 1 - (e.clientY - rect.top) / Math.max(rect.height, 1);
        this.state.isHovered = true;
      };

      const onPointerDown = (e) => {
        onPointerMove(e);
        if (!this.opts.clickRipples || !this.opts.interactive) return;

        const THREE = window.THREE;
        const w = this.mathUtils;
        const ndcX = 2 * this.state.pointerX - 1;
        const ndcY = 2 * this.state.pointerY - 1;

        w.ndc.set(ndcX, ndcY);
        w.raycaster.setFromCamera(w.ndc, this.camera);
        w.normal.set(0, 0, 1).transformDirection(this.group.matrixWorld);
        w.point.setFromMatrixPosition(this.group.matrixWorld);
        w.plane.setFromNormalAndCoplanarPoint(w.normal, w.point);

        if (w.raycaster.ray.intersectPlane(w.plane, w.point)) {
          w.inverse.copy(this.group.matrixWorld).invert();
          w.point.applyMatrix4(w.inverse);

          const idx = this.state.nextRipple;
          this.state.nextRipple = (idx + 1) % 4;
          this.state.ripples[idx].set(
            clamp(w.point.x / 11 + 0.5, -0.5, 1.5),
            clamp(w.point.y / 11 + 0.5, -0.5, 1.5),
            this.state.clock,
            1.0
          );
        }
      };

      const onPointerLeave = () => {
        this.state.isHovered = false;
      };

      el.addEventListener('pointermove', onPointerMove, { passive: true });
      el.addEventListener('pointerdown', onPointerDown, { passive: true });
      el.addEventListener('pointerleave', onPointerLeave, { passive: true });
      el.addEventListener('pointercancel', onPointerLeave, { passive: true });

      // Handle Resize
      this.resizeObserver = new ResizeObserver(() => {
        this.onResize();
      });
      this.resizeObserver.observe(this.container);

      // Handle Page Visibility
      this.onVisibilityChange = () => {
        if (document.hidden) {
          this.isPaused = true;
        } else {
          this.isPaused = false;
          this.lastTimestamp = performance.now();
        }
      };
      document.addEventListener('visibilitychange', this.onVisibilityChange);
    }

    onResize() {
      const width = this.container.clientWidth || window.innerWidth;
      const height = this.container.clientHeight || window.innerHeight;

      this.camera.aspect = width / Math.max(height, 1);
      this.camera.updateProjectionMatrix();

      this.renderer.setSize(width, height);
      this.uniforms.uAspect.value = width / Math.max(height, 1);
      this.uniforms.uViewHeight.value = height * this.opts.dpr;
    }

    animate(now) {
      if (!this.isRunning) return;

      requestAnimationFrame(this.animate);

      if (this.isPaused || this.opts.paused) return;

      const dt = clamp((now - this.lastTimestamp) / 1000, 0, 0.05);
      this.lastTimestamp = now;

      const p = this.state;
      const w = this.mathUtils;
      const opts = this.opts;

      // Advance physics time and clock
      p.time += dt * clamp(opts.speed, 0, 4) * clamp(opts.flow, 0, 4) * 0.3;
      p.clock += dt;

      const aspect = this.camera.aspect;
      const isHover = opts.interactive && p.isHovered;
      const parallax = clamp(opts.parallax, 0, 3);
      const targetLeanX = isHover ? (p.pointerX - 0.5) * 2 : 0;
      const targetLeanY = isHover ? (p.pointerY - 0.5) * 2 : 0;

      // Parallax smooth interpolation
      const leanDamp = 1 - Math.exp(-2.2 * dt);
      p.leanX += (targetLeanX - p.leanX) * leanDamp;
      p.leanY += (targetLeanY - p.leanY) * leanDamp;

      w.euler.set(
        degToRad(clamp(opts.tilt, -180, 180)) - 0.06 * p.leanY * parallax,
        degToRad(clamp(opts.turn, -180, 180)) + 0.08 * p.leanX * parallax,
        degToRad(clamp(opts.roll, -180, 180)),
        'XYZ'
      );
      this.group.rotation.copy(w.euler);
      this.group.scale.setScalar(clamp(opts.zoom, 0.3, 3));
      this.group.updateMatrixWorld();

      // Mouse velocity & wake calculations
      let vx = 0;
      let vy = 0;
      if (isHover) {
        if (!p.hasLast) {
          p.lastX = p.pointerX;
          p.lastY = p.pointerY;
          p.wakeX = p.pointerX;
          p.wakeY = p.pointerY;
          p.hasLast = true;
        }
        if (dt > 0) {
          vx = (p.pointerX - p.lastX) / dt;
          vy = (p.pointerY - p.lastY) / dt;
        }
        p.lastX = p.pointerX;
        p.lastY = p.pointerY;
      } else {
        p.hasLast = false;
      }

      const velDamp = 1 - Math.exp(-6 * dt);
      p.velocityX += (clamp(vx, -5, 5) - p.velocityX) * velDamp;
      p.velocityY += (clamp(vy, -5, 5) - p.velocityY) * velDamp;

      const wakeDamp = 1 - Math.exp(-7 * dt);
      if (isHover) {
        p.wakeX += (p.pointerX - p.wakeX) * wakeDamp;
        p.wakeY += (p.pointerY - p.wakeY) * wakeDamp;
      }

      const speedMagnitude = Math.hypot(p.velocityX * aspect, p.velocityY);
      const targetStrength = isHover ? clamp(0.9 * speedMagnitude, 0, 1.4) : 0;
      p.strength += (targetStrength - p.strength) * (1 - Math.exp(-4 * dt));

      this.camera.updateMatrixWorld();
      w.right.setFromMatrixColumn(this.camera.matrixWorld, 0);
      w.up.setFromMatrixColumn(this.camera.matrixWorld, 1);

      const fovFactor = 9 * Math.tan(degToRad(38) / 2);
      const brush = clamp(opts.brush, 0, 3);
      const normVx = p.velocityX / Math.max(speedMagnitude, 1e-4);
      const normVy = p.velocityY / Math.max(speedMagnitude, 1e-4);

      this.uniforms.uWake.value.set(2 * p.wakeX - 1, 2 * p.wakeY - 1, p.strength * brush);
      this.uniforms.uWakeVector.value
        .copy(w.right)
        .multiplyScalar(normVx * aspect * fovFactor * 0.16)
        .addScaledVector(w.up, normVy * fovFactor * 0.16);

      // Ripple propagation update
      for (let i = 0; i < 4; i++) {
        this.uniforms.uRipple.value[i].copy(p.ripples[i]);
      }

      // Update basic uniforms
      this.uniforms.uTime.value = p.time;
      this.uniforms.uClock.value = p.clock;

      // Render
      this.renderer.render(this.scene, this.camera);
    }

    destroy() {
      this.isRunning = false;
      if (this.resizeObserver) {
        this.resizeObserver.disconnect();
      }
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
      if (this.geometry) {
        this.geometry.dispose();
      }
      if (this.material) {
        this.material.dispose();
      }
      if (this.renderer) {
        this.renderer.dispose();
        if (this.canvas && this.canvas.parentNode) {
          this.canvas.parentNode.removeChild(this.canvas);
        }
      }
    }
  }

  // Expose global initializer
  global.SpectralDrape = SpectralDrape;
  global.initSpectralDrape = function (container, options) {
    return new SpectralDrape(container, options);
  };
})(window);
