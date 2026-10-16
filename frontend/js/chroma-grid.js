/**
 * Chroma Grid Engine - Cursor Following Spotlight Color Reveal
 * Recreates React Bits ChromaGrid component:
 * Grayscale photo cards where a spotlight tracks the cursor and brings back color.
 */
(function () {
  'use strict';

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const falloffStops = softness => {
    const core = clamp(1 - softness, 0, 0.95);
    const stops = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const u = clamp((t - core) / Math.max(0.0001, 1 - core), 0, 1);
      const alpha = 1 - u * u * u * (u * (u * 6 - 15) + 10);
      stops.push(`rgba(0, 0, 0, ${alpha.toFixed(3)}) ${(t * 100).toFixed(1)}%`);
    }
    return stops.join(', ');
  };

  class ChromaGridEngine {
    constructor(root, options = {}) {
      this.root = root;
      this.options = Object.assign(
        {
          damping: 0.45,
          fadeOut: 0.6,
          softness: 0.6
        },
        options
      );

      this.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.state = { x: 0, y: 0, tx: 0, ty: 0, power: 0, target: 0, primed: false };
      this.raf = 0;
      this.last = 0;

      this.init();
    }

    init() {
      this.root.style.setProperty('--chroma-stops', falloffStops(this.options.softness));
      this.place();
      this.bindEvents();

      // Subtle intro glint on load so visitors notice the cursor-reactive color reveal
      if (!this.reduce) {
        this.state.tx = this.root.offsetWidth * 0.45;
        this.state.ty = 180;
        this.state.x = this.state.tx;
        this.state.y = this.state.ty;
        this.state.target = 0.85;
        this.wake();
        setTimeout(() => {
          this.state.target = 0;
          this.wake();
        }, 1300);
      }
    }

    place() {
      const box = this.root.getBoundingClientRect();
      this.root.querySelectorAll('[data-chroma-area]').forEach(node => {
        const rect = node.getBoundingClientRect();
        node.style.setProperty('--chroma-ox', `${rect.left - box.left}px`);
        node.style.setProperty('--chroma-oy', `${rect.top - box.top}px`);
      });
    }

    frame(now) {
      this.raf = 0;
      const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60;
      this.last = now;

      const follow = this.reduce ? 1 : 1 - Math.exp(-dt / Math.max(0.01, this.options.damping * 0.32));
      this.state.x += (this.state.tx - this.state.x) * follow;
      this.state.y += (this.state.ty - this.state.y) * follow;

      const span = this.state.target > this.state.power ? 0.1 : Math.max(0.02, this.options.fadeOut * 0.35);
      this.state.power += (this.state.target - this.state.power) * (this.reduce ? 1 : 1 - Math.exp(-dt / span));

      this.root.style.setProperty('--chroma-x', `${this.state.x.toFixed(2)}px`);
      this.root.style.setProperty('--chroma-y', `${this.state.y.toFixed(2)}px`);
      this.root.style.setProperty('--chroma-power', this.state.power.toFixed(4));

      const settled =
        Math.abs(this.state.tx - this.state.x) < 0.1 &&
        Math.abs(this.state.ty - this.state.y) < 0.1 &&
        Math.abs(this.state.target - this.state.power) < 0.002;

      if (settled) {
        this.state.power = this.state.target;
        this.root.style.setProperty('--chroma-power', this.state.power.toFixed(4));
        this.last = 0;
      } else {
        this.raf = requestAnimationFrame(this.frame.bind(this));
      }
    }

    wake() {
      if (!this.raf) {
        this.last = performance.now();
        this.raf = requestAnimationFrame(this.frame.bind(this));
      }
    }

    onMove(event) {
      const box = this.root.getBoundingClientRect();
      this.state.tx = event.clientX - box.left;
      this.state.ty = event.clientY - box.top;
      if (!this.state.primed || this.state.power < 0.02) {
        this.state.x = this.state.tx;
        this.state.y = this.state.ty;
        this.state.primed = true;
      }
      this.state.target = 1;
      this.wake();
    }

    onLeave() {
      this.state.target = 0;
      this.wake();
    }

    bindEvents() {
      const onMoveBound = this.onMove.bind(this);
      const onLeaveBound = this.onLeave.bind(this);

      this.root.addEventListener('pointermove', onMoveBound);
      this.root.addEventListener('pointerdown', onMoveBound);
      this.root.addEventListener('pointerleave', onLeaveBound);
      this.root.addEventListener('pointercancel', onLeaveBound);

      const resizeObserver = new ResizeObserver(() => this.place());
      resizeObserver.observe(this.root);
      window.addEventListener('resize', () => this.place(), { passive: true });
      window.addEventListener('scroll', () => this.place(), { passive: true });
    }
  }

  window.ChromaGridEngine = ChromaGridEngine;
  window.initChromaGrids = function () {
    const grids = document.querySelectorAll('.chroma-grid');
    if (!window.chromaGrids) window.chromaGrids = [];
    grids.forEach(grid => {
      let existing = window.chromaGrids.find(g => g.root === grid);
      if (!existing) {
        window.chromaGrids.push(new ChromaGridEngine(grid));
      } else {
        existing.place();
      }
    });
    return window.chromaGrids;
  };

  document.addEventListener('DOMContentLoaded', () => {
    window.initChromaGrids();
  });
})();
