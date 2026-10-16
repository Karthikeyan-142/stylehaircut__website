/**
 * ProfileCard Engine - 3D Cursor Tilt & Holographic Foil Reflection
 * Implements physics-based spring dampening, light sheen tracking,
 * and holographic pattern shifting matching React Bits Profile Card.
 */
(function () {
  'use strict';

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  class ProfileCardInstance {
    constructor(root, options = {}) {
      this.root = root;
      this.options = Object.assign(
        {
          tiltStrength: 14,
          parallax: 10,
          intro: true,
          statusColor: '#22c55e'
        },
        options
      );

      this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.size = { width: root.offsetWidth, height: root.offsetHeight };
      this.x = { p: 0, v: 0, target: 0 };
      this.y = { p: 0, v: 0, target: 0 };
      this.light = { p: 0, target: 0 };
      this.raf = 0;
      this.last = 0;
      this.slowUntil = 0;
      this.touchId = null;

      this.init();
    }

    init() {
      this.bindEvents();

      // Subtle intro tilt highlight
      if (this.options.intro && !this.reduced) {
        this.x.p = 0.55;
        this.y.p = -0.45;
        this.light.p = 0.9;
        this.slowUntil = performance.now() + 1200;
        this.write();
        this.wake();
      } else {
        this.write();
      }
    }

    write() {
      const angle = !this.reduced ? this.options.tiltStrength : 0;
      const depth = !this.reduced ? this.options.parallax : 0;
      const tilt = Math.min(1, Math.hypot(this.x.p, this.y.p));
      const style = this.root.style;

      style.setProperty('--pc-light-x', `${((this.x.p + 1) * 0.5 * this.size.width).toFixed(1)}px`);
      style.setProperty('--pc-light-y', `${((this.y.p + 1) * 0.5 * this.size.height).toFixed(1)}px`);
      style.setProperty('--pc-pointer-x', `${((this.x.p + 1) * 50).toFixed(2)}%`);
      style.setProperty('--pc-pointer-y', `${((this.y.p + 1) * 50).toFixed(2)}%`);
      style.setProperty('--pc-band-x', `${(50 + this.x.p * 18).toFixed(2)}%`);
      style.setProperty('--pc-band-y', `${(50 + this.y.p * 18).toFixed(2)}%`);
      style.setProperty('--pc-rotate-x', `${(this.y.p * angle).toFixed(3)}deg`);
      style.setProperty('--pc-rotate-y', `${(-this.x.p * angle).toFixed(3)}deg`);
      style.setProperty('--pc-shift-x', `${(this.x.p * depth).toFixed(2)}px`);
      style.setProperty('--pc-shift-y', `${(this.y.p * depth).toFixed(2)}px`);
      style.setProperty('--pc-reach', tilt.toFixed(4));
      style.setProperty('--pc-tilt', (tilt * this.light.p).toFixed(4));
      style.setProperty('--pc-active', this.light.p.toFixed(4));
    }

    frame(now) {
      const dt = Math.min(0.05, (now - this.last) / 1000 || 0);
      this.last = now;
      const slow = now < this.slowUntil;
      const stiffness = slow ? 26 : 130;
      const damping = slow ? 10 : 18;
      const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
      const h = dt / steps;

      for (let i = 0; i < steps; i++) {
        for (const axis of [this.x, this.y]) {
          axis.v += (stiffness * (axis.target - axis.p) - damping * axis.v) * h;
          axis.p += axis.v * h;
        }
      }

      const tau = this.light.target > this.light.p ? 0.18 : slow ? 0.85 : 0.42;
      this.light.p += (this.light.target - this.light.p) * (1 - Math.exp(-dt / tau));

      this.write();

      const moving =
        Math.abs(this.x.target - this.x.p) > 0.0005 ||
        Math.abs(this.y.target - this.y.p) > 0.0005 ||
        Math.abs(this.x.v) > 0.0005 ||
        Math.abs(this.y.v) > 0.0005 ||
        Math.abs(this.light.target - this.light.p) > 0.002;

      if (moving) {
        this.raf = requestAnimationFrame(this.frame.bind(this));
      } else {
        this.x.p = this.x.target;
        this.y.p = this.y.target;
        this.light.p = this.light.target;
        this.write();
        this.raf = 0;
      }
    }

    wake() {
      if (this.raf) return;
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.frame.bind(this));
    }

    aim(nx, ny, on = true) {
      this.x.target = clamp(nx, -1, 1);
      this.y.target = clamp(ny, -1, 1);
      this.light.target = on ? 1 : 0;
      this.slowUntil = 0;
      this.wake();
    }

    aimAt(event) {
      const rect = this.root.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      this.aim(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        ((event.clientY - rect.top) / rect.height) * 2 - 1,
        true
      );
    }

    release() {
      this.aim(0, 0, false);
    }

    bindEvents() {
      const onEnter = event => {
        if (event.pointerType === 'mouse') this.aimAt(event);
      };
      const onMove = event => {
        if (event.pointerType === 'mouse' || event.pointerId === this.touchId) this.aimAt(event);
      };
      const onLeave = event => {
        if (event.pointerType === 'mouse') this.release();
      };
      const onDown = event => {
        if (event.pointerType === 'mouse') return;
        this.touchId = event.pointerId;
        this.aimAt(event);
      };
      const onUp = event => {
        if (event.pointerId !== this.touchId) return;
        this.touchId = null;
        this.release();
      };

      this.root.addEventListener('pointerenter', onEnter);
      this.root.addEventListener('pointermove', onMove);
      this.root.addEventListener('pointerleave', onLeave);
      this.root.addEventListener('pointerdown', onDown);
      this.root.addEventListener('pointerup', onUp);
      this.root.addEventListener('pointercancel', onUp);

      const observer = new ResizeObserver(() => {
        this.size.width = this.root.offsetWidth;
        this.size.height = this.root.offsetHeight;
        this.write();
      });
      observer.observe(this.root);
    }
  }

  // Auto-initialize all profile cards
  window.ProfileCardInstance = ProfileCardInstance;
  window.initProfileCards = function () {
    const cards = document.querySelectorAll('.profile-card');
    if (!window.profileCardInstances) window.profileCardInstances = [];
    cards.forEach(card => {
      let existing = window.profileCardInstances.find(inst => inst.root === card);
      if (!existing) {
        window.profileCardInstances.push(new ProfileCardInstance(card));
      }
    });
    return window.profileCardInstances;
  };

  document.addEventListener('DOMContentLoaded', () => {
    window.initProfileCards();
  });
})();
