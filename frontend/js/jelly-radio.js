/**
 * JellyRadio Engine - React Bits Micro-Interaction Component
 * https://reactbits.dev/micro/jelly-radio
 * 
 * Physics-based interactive radio group where the chosen chip swells
 * and barges its neighbours outward with fluid spring dynamics.
 */
(function () {
  'use strict';

  class JellyRadioInstance {
    constructor(element, options = {}) {
      this.group = element;
      this.chips = Array.from(this.group.querySelectorAll('.jelly-radio__chip'));
      this.options = Object.assign({
        swell: 0.20,      // How much the chosen chip swells
        barge: 6,         // Extra pixels neighbors are shoved outward
        shrink: 0.05,     // How much unchosen chips compress
        jelly: 1.0,       // Wide-before-tall jelly split factor
        bounce: 0.28,     // Spring bounciness (1 - damping ratio)
        stagger: 22,      // Stagger delay per distance step (ms)
        stiffness: 580,   // Base spring stiffness
        mass: 0.9,        // Base mass
        onChange: null
      }, options);

      this.widths = [];
      this.states = [];
      this.animating = false;
      this.rafId = null;
      this.lastTime = 0;

      // Find initial active index
      const activeIdx = this.chips.findIndex(c => c.getAttribute('data-on') === 'true' || c.classList.contains('active'));
      this.selectedIndex = activeIdx >= 0 ? activeIdx : 0;

      this.init();
    }

    init() {
      // Initialize physics states for each chip
      this.states = this.chips.map(() => ({
        // Current values
        x: 0,
        sx: 1,
        sy: 1,
        // Current velocities
        vx: 0,
        vsx: 0,
        vsy: 0,
        // Target values
        tx: 0,
        tsx: 1,
        tsy: 1,
        // Spring parameters
        kx: this.options.stiffness,
        ksx: this.options.stiffness,
        ksy: this.options.stiffness,
        cx: 0,
        csx: 0,
        csy: 0,
        mx: this.options.mass,
        msx: this.options.mass,
        msy: this.options.mass,
        // Delays
        delayX: 0,
        delaySx: 0,
        delaySy: 0,
        elapsed: 0
      }));

      this.measure();
      this.bindEvents();

      // Apply initial state without spring animation
      this.apply(this.selectedIndex, true);

      // Recalculate on fonts ready and window resize
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          this.measure();
          this.apply(this.selectedIndex, true);
        }).catch(() => {});
      }

      if (window.ResizeObserver) {
        this.ro = new ResizeObserver(() => {
          this.measure();
          this.apply(this.selectedIndex, true);
        });
        this.ro.observe(this.group);
      }
    }

    measure() {
      this.widths = this.chips.map(el => el.offsetWidth || 80);
      const chipH = this.chips[0] ? (this.chips[0].offsetHeight || 38) : 38;
      const maxW = Math.max(0, ...this.widths);

      const padX = Math.ceil((maxW * this.options.swell * 1.3) / 2 + this.options.barge) + 4;
      const padY = Math.ceil((chipH * this.options.swell) / 2) + 3;

      this.group.style.setProperty('--jr-pad-x', `${padX}px`);
      this.group.style.setProperty('--jr-pad-y', `${padY}px`);
    }

    apply(selIndex, instant = false) {
      const C = this.options;
      const rtl = getComputedStyle(this.group).direction === 'rtl';
      const selWidth = this.widths[selIndex] || 80;
      const push = (selWidth * C.swell) / 2 + C.barge;

      for (let i = 0; i < this.chips.length; i++) {
        const chip = this.chips[i];
        const state = this.states[i];
        const on = (i === selIndex);
        const far = Math.abs(i - selIndex);
        const dir = Math.sign(i - selIndex) * (rtl ? -1 : 1);

        const targetX = dir * push;
        const targetS = on ? (1 + C.swell) : (1 - C.shrink);

        chip.setAttribute('data-on', on ? 'true' : 'false');
        chip.setAttribute('aria-checked', on ? 'true' : 'false');
        chip.tabIndex = on ? 0 : -1;
        if (on) {
          chip.classList.add('active');
        } else {
          chip.classList.remove('active');
        }

        if (instant) {
          state.x = targetX;
          state.sx = targetS;
          state.sy = targetS;
          state.tx = targetX;
          state.tsx = targetS;
          state.tsy = targetS;
          state.vx = 0;
          state.vsx = 0;
          state.vsy = 0;
          chip.style.transform = `translateX(${targetX.toFixed(2)}px) scale(${targetS.toFixed(3)}, ${targetS.toFixed(3)})`;
          continue;
        }

        // Set targets
        state.tx = targetX;
        state.tsx = targetS;
        state.tsy = targetS;

        // Spring stiffness and damping calculation
        const k = C.stiffness * (1 - 0.12 * Math.min(far, 3));
        const mx = C.mass;
        const j = C.jelly;

        state.kx = k;
        state.mx = mx;
        state.cx = 2 * Math.sqrt(k * mx) * (1 - C.bounce);

        const ksx = k * (1 + 0.24 * j);
        const msx = mx - 0.1 * j;
        const bounceSx = Math.min(0.85, C.bounce + 0.3 * j);
        state.ksx = ksx;
        state.msx = msx;
        state.csx = 2 * Math.sqrt(ksx * msx) * (1 - bounceSx);

        const ksy = k * (1 - 0.14 * j);
        const msy = mx + 0.05 * j;
        state.ksy = ksy;
        state.msy = msy;
        state.csy = 2 * Math.sqrt(ksy * msy) * (1 - C.bounce);

        // Stagger delays
        const baseDelay = this.animating ? 0 : (far * C.stagger) / 1000;
        state.delayX = baseDelay;
        state.delaySx = baseDelay;
        state.delaySy = baseDelay + 0.05 * j;
        state.elapsed = 0;
      }

      if (!instant && !this.animating) {
        this.startLoop();
      }
    }

    startLoop() {
      this.animating = true;
      this.lastTime = performance.now();
      const tick = (now) => {
        let dt = (now - this.lastTime) / 1000;
        this.lastTime = now;
        // Cap dt to prevent physics explosion on tab change
        if (dt > 0.05) dt = 0.05;

        let activeCount = 0;

        for (let i = 0; i < this.chips.length; i++) {
          const s = this.states[i];
          s.elapsed += dt;

          // X position spring
          if (s.elapsed >= s.delayX) {
            const fx = -s.kx * (s.x - s.tx) - s.cx * s.vx;
            const ax = fx / s.mx;
            s.vx += ax * dt;
            s.x += s.vx * dt;
          }

          // Scale X spring
          if (s.elapsed >= s.delaySx) {
            const fsx = -s.ksx * (s.sx - s.tsx) - s.csx * s.vsx;
            const asx = fsx / s.msx;
            s.vsx += asx * dt;
            s.sx += s.vsx * dt;
          }

          // Scale Y spring
          if (s.elapsed >= s.delaySy) {
            const fsy = -s.ksy * (s.sy - s.tsy) - s.csy * s.vsy;
            const asy = fsy / s.msy;
            s.vsy += asy * dt;
            s.sy += s.vsy * dt;
          }

          // Check if settling
          const settledX = Math.abs(s.x - s.tx) < 0.08 && Math.abs(s.vx) < 0.08;
          const settledSx = Math.abs(s.sx - s.tsx) < 0.003 && Math.abs(s.vsx) < 0.003;
          const settledSy = Math.abs(s.sy - s.tsy) < 0.003 && Math.abs(s.vsy) < 0.003;

          if (settledX && settledSx && settledSy) {
            s.x = s.tx;
            s.sx = s.tsx;
            s.sy = s.tsy;
            s.vx = 0;
            s.vsx = 0;
            s.vsy = 0;
          } else {
            activeCount++;
          }

          this.chips[i].style.transform = `translateX(${s.x.toFixed(2)}px) scale(${s.sx.toFixed(3)}, ${s.sy.toFixed(3)})`;
        }

        if (activeCount > 0) {
          this.rafId = requestAnimationFrame(tick);
        } else {
          this.animating = false;
        }
      };

      this.rafId = requestAnimationFrame(tick);
    }

    select(index, instant = false) {
      if (index === this.selectedIndex || index < 0 || index >= this.chips.length) return;
      this.selectedIndex = index;
      this.measure();
      this.apply(index, instant);

      const chosenChip = this.chips[index];
      const category = chosenChip.getAttribute('data-category');
      const val = chosenChip.getAttribute('data-value') || category || index;

      if (typeof this.options.onChange === 'function') {
        this.options.onChange(val, index, chosenChip);
      }

      // Dispatch custom event
      this.group.dispatchEvent(new CustomEvent('jellychange', {
        detail: { index, value: val, chip: chosenChip },
        bubbles: true
      }));
    }

    bindEvents() {
      this.chips.forEach((chip, i) => {
        chip.addEventListener('click', () => {
          this.select(i);
        });

        chip.addEventListener('keydown', (e) => {
          let nextIndex = null;
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            nextIndex = (i + 1) % this.chips.length;
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            nextIndex = (i - 1 + this.chips.length) % this.chips.length;
          } else if (e.key === 'Home') {
            nextIndex = 0;
          } else if (e.key === 'End') {
            nextIndex = this.chips.length - 1;
          } else if (e.key === ' ' || e.key === 'Enter') {
            nextIndex = i;
          }

          if (nextIndex !== null) {
            e.preventDefault();
            this.select(nextIndex);
            this.chips[nextIndex].focus();
          }
        });
      });
    }

    destroy() {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      if (this.ro) this.ro.disconnect();
    }
  }

  window.JellyRadioInstance = JellyRadioInstance;
  window.initJellyRadios = function () {
    const groups = document.querySelectorAll('.jelly-radio');
    if (!window.jellyRadioInstances) window.jellyRadioInstances = [];
    groups.forEach(group => {
      let inst = window.jellyRadioInstances.find(it => it.group === group);
      if (!inst) {
        window.jellyRadioInstances.push(new JellyRadioInstance(group));
      } else {
        inst.measure();
      }
    });
    return window.jellyRadioInstances;
  };

  document.addEventListener('DOMContentLoaded', () => {
    window.initJellyRadios();
  });
})();
