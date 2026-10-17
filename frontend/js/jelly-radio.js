/**
 * JellyRadio Engine - React Bits Micro-Interaction Component
 * https://reactbits.dev/micro/jelly-radio
 * 
 * High-performance, GPU-accelerated micro-interaction where the chosen
 * chip swells and barges its neighbours outward with fluid spring dynamics.
 */
(function () {
  'use strict';

  class JellyRadioInstance {
    constructor(element) {
      this.group = element;
      this.chips = Array.from(this.group.querySelectorAll('.jelly-radio__chip'));
      this.selectedIndex = 0;

      // Find initial active index
      const activeIdx = this.chips.findIndex(c => c.getAttribute('data-on') === 'true' || c.classList.contains('active'));
      this.selectedIndex = activeIdx >= 0 ? activeIdx : 0;

      this.init();
    }

    init() {
      this.bindEvents();
      // Apply initial positioning with zero delay
      this.apply(this.selectedIndex, true);
    }

    apply(selIndex, instant = false) {
      const rtl = getComputedStyle(this.group).direction === 'rtl';
      const push = 18; // Barging distance in pixels

      for (let i = 0; i < this.chips.length; i++) {
        const chip = this.chips[i];
        const on = (i === selIndex);
        const far = Math.abs(i - selIndex);
        const dir = Math.sign(i - selIndex) * (rtl ? -1 : 1);

        chip.setAttribute('data-on', on ? 'true' : 'false');
        chip.setAttribute('aria-checked', on ? 'true' : 'false');
        chip.tabIndex = on ? 0 : -1;

        if (on) {
          chip.classList.add('active');
          if (instant) {
            chip.style.transition = 'none';
          } else {
            // Spring overshoot curve for the swelling chip
            chip.style.transition = 'transform 360ms cubic-bezier(0.34, 1.56, 0.64, 1)';
          }
          chip.style.transitionDelay = '0ms';
          chip.style.transform = 'translate3d(0px, 0px, 0px) scale(1.16, 1.16)';
        } else {
          chip.classList.remove('active');
          const targetX = dir * push;
          if (instant) {
            chip.style.transition = 'none';
            chip.style.transitionDelay = '0ms';
          } else {
            // Smooth barge out of the way with stagger
            chip.style.transition = 'transform 320ms cubic-bezier(0.25, 1, 0.5, 1)';
            chip.style.transitionDelay = `${far * 20}ms`;
          }
          chip.style.transform = `translate3d(${targetX}px, 0px, 0px) scale(0.96, 0.96)`;
        }
      }
    }

    select(index, instant = false) {
      if (index === this.selectedIndex || index < 0 || index >= this.chips.length) return;
      this.selectedIndex = index;
      this.apply(index, instant);

      const chosenChip = this.chips[index];
      const category = chosenChip.getAttribute('data-category');
      const val = chosenChip.getAttribute('data-value') || category || index;

      // Dispatch custom event for decoupled listeners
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
        inst.apply(inst.selectedIndex, true);
      }
    });
    return window.jellyRadioInstances;
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.initJellyRadios);
  } else {
    window.initJellyRadios();
  }
})();
