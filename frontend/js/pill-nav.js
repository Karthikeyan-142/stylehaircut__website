/**
 * PillNav Engine - React Bits Pill Navigation Component
 * Smooth rising fill animation on hover, rolling text labels, and sliding active dot
 */
(function () {
  'use strict';

  class PillNavInstance {
    constructor(container) {
      this.container = container;
      this.dot = null;
      this.items = [];
      this.activeItem = null;

      this.init();
    }

    init() {
      // Find or create sliding dot
      this.dot = this.container.querySelector('.pill-nav-dot');
      if (!this.dot) {
        this.dot = document.createElement('span');
        this.dot.className = 'pill-nav-dot';
        this.dot.setAttribute('aria-hidden', 'true');
        this.container.appendChild(this.dot);
      }

      this.updateItems();
      this.bindEvents();

      // Initial placement with slight delay for font loading / layout computation
      requestAnimationFrame(() => {
        this.updateActiveDot();
        setTimeout(() => this.updateActiveDot(), 80);
      });
    }

    updateItems() {
      this.items = Array.from(this.container.querySelectorAll('.pill-nav-item'));
      this.activeItem = this.container.querySelector('.pill-nav-item.active') || this.items[0];
    }

    positionDot(target) {
      if (!target || !this.dot) return;
      const targetRect = target.getBoundingClientRect();
      const containerRect = this.container.getBoundingClientRect();
      const x = (targetRect.left - containerRect.left) + (targetRect.width / 2) - (this.dot.offsetWidth / 2);
      this.dot.style.transform = `translateX(${x.toFixed(1)}px)`;
      this.dot.classList.add('visible');
    }

    updateActiveDot() {
      this.updateItems();
      if (this.activeItem) {
        this.positionDot(this.activeItem);
      }
    }

    bindEvents() {
      this.items.forEach(item => {
        // Slide dot on hover
        item.addEventListener('mouseenter', () => {
          this.positionDot(item);
        });

        // Click selection (for filter buttons or in-page navigation)
        item.addEventListener('click', () => {
          this.items.forEach(i => i.classList.remove('active'));
          item.classList.add('active');
          this.activeItem = item;
          this.positionDot(item);
        });
      });

      // Return dot to active item when cursor leaves container
      this.container.addEventListener('mouseleave', () => {
        this.updateActiveDot();
      });

      // Recalculate on resize and scroll
      if (window.ResizeObserver) {
        const ro = new ResizeObserver(() => {
          this.updateActiveDot();
        });
        ro.observe(this.container);
      } else {
        window.addEventListener('resize', () => this.updateActiveDot(), { passive: true });
      }
      this.container.addEventListener('scroll', () => this.updateActiveDot(), { passive: true });
    }
  }

  window.PillNavInstance = PillNavInstance;
  window.initPillNavs = function () {
    const containers = document.querySelectorAll('.pill-nav-container');
    if (!window.pillNavInstances) window.pillNavInstances = [];
    containers.forEach(container => {
      let existing = window.pillNavInstances.find(inst => inst.container === container);
      if (!existing) {
        window.pillNavInstances.push(new PillNavInstance(container));
      } else {
        existing.updateActiveDot();
      }
    });
    return window.pillNavInstances;
  };

  document.addEventListener('DOMContentLoaded', () => {
    window.initPillNavs();
  });
})();
