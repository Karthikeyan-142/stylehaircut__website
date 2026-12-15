/**
 * StyleCut by Scissors - Smooth Auto-Running Horizontal Carousel
 * Endless seamless auto-scroll + momentum drag + mouse wheel + keyboard arrows
 * Strict Monochrome Black-and-White Design
 */

class ServiceScrollCarousel {
  constructor(viewportSelector = '.carousel-scroll-viewport, .carousel-3d-viewport') {
    this.viewport = document.querySelector(viewportSelector);
    if (!this.viewport) return;

    this.track = this.viewport.querySelector('.carousel-scroll-track, .carousel-3d-ring');
    this.originalCards = Array.from(this.viewport.querySelectorAll('.carousel-service-card, .carousel-3d-card'));
    if (this.originalCards.length === 0) return;

    // Duplicate cards once inside track for seamless endless auto-run wrapping
    this.loopWidth = 0;
    if (this.track && !this.track.dataset.infiniteCloned) {
      this.track.dataset.infiniteCloned = 'true';
      const fragment = document.createDocumentFragment();
      this.originalCards.forEach((card) => {
        const clone = card.cloneNode(true);
        clone.setAttribute('data-carousel-clone', 'true');
        clone.setAttribute('aria-hidden', 'true');
        fragment.appendChild(clone);
      });
      this.track.appendChild(fragment);
    }

    this.cards = Array.from(this.viewport.querySelectorAll('.carousel-service-card, .carousel-3d-card'));
    this.updateLoopWidth();

    // Smooth Physics & Auto-Run State
    this.currentX = this.viewport.scrollLeft;
    this.targetX = this.viewport.scrollLeft;
    this.rafId = null;
    this.autoRafId = null;
    this.lastAutoTime = null;
    this.lerpSpeed = 0.12;
    this.autoSpeedPxPerSec = 42; // Crisp, comfortable automatic run speed
    this.isPausedByHover = false;
    this.isPausedByFocus = false;
    this.isVisibleInViewport = true;
    this.viewportObserver = null;
    this.resumeAutoTimer = null;

    // Drag State
    this.isPointerDown = false;
    this.isDragging = false;
    this.startX = 0;
    this.startScroll = 0;
    this.lastX = 0;
    this.lastTime = 0;
    this.velocity = 0;
    this.dragThreshold = 5;

    this.bindEvents();
    this.startAutoRun();
    requestAnimationFrame(() => {
      this.updateLoopWidth();
      if (!this.autoRafId) this.startAutoRun();
    });
  }

  updateLoopWidth() {
    if (!this.track) return;
    const firstClone = this.track.querySelector('[data-carousel-clone="true"]');
    const firstOriginal = this.originalCards[0];
    if (firstClone && firstOriginal) {
      this.loopWidth = firstClone.offsetLeft - firstOriginal.offsetLeft;
    } else {
      this.loopWidth = 0;
    }
  }

  normalizePosition(x) {
    if (this.loopWidth > 0) {
      let wrapped = x % this.loopWidth;
      if (wrapped < 0) wrapped += this.loopWidth;
      return wrapped;
    }
    return Math.max(0, Math.min(this.getMaxScroll(), x));
  }

  getMaxScroll() {
    return Math.max(0, this.viewport.scrollWidth - this.viewport.clientWidth);
  }

  pauseAutoTemporarily(delayMs = 1800) {
    clearTimeout(this.resumeAutoTimer);
    this.stopAutoRun();
    this.resumeAutoTimer = setTimeout(() => {
      if (!this.isPointerDown && !this.isPausedByHover && !this.isPausedByFocus) {
        this.startAutoRun();
      }
    }, delayMs);
  }

  startAutoRun() {
    if (this.autoRafId) return;
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || this.loopWidth <= 0 || !this.isVisibleInViewport) return;

    this.lastAutoTime = performance.now();
    const step = (now) => {
      if (this.isPointerDown || this.isPausedByHover || this.isPausedByFocus || !this.isVisibleInViewport || this.rafId) {
        this.autoRafId = null;
        return;
      }
      const dtSec = Math.min(0.05, Math.max(0, (now - this.lastAutoTime) / 1000));
      this.lastAutoTime = now;

      this.currentX = this.normalizePosition(this.currentX + this.autoSpeedPxPerSec * dtSec);
      this.targetX = this.currentX;
      this.viewport.scrollLeft = this.currentX;
      this.autoRafId = requestAnimationFrame(step);
    };
    this.autoRafId = requestAnimationFrame(step);
  }

  stopAutoRun() {
    if (this.autoRafId) {
      cancelAnimationFrame(this.autoRafId);
      this.autoRafId = null;
    }
  }

  startLerpLoop() {
    this.stopAutoRun();
    if (this.rafId) return;

    const tick = () => {
      const diff = this.targetX - this.currentX;

      if (Math.abs(diff) > 0.25) {
        this.currentX += diff * this.lerpSpeed;
        if (this.loopWidth > 0) {
          if (this.currentX >= this.loopWidth) {
            this.currentX -= this.loopWidth;
            this.targetX -= this.loopWidth;
          } else if (this.currentX < 0) {
            this.currentX += this.loopWidth;
            this.targetX += this.loopWidth;
          }
        } else {
          this.currentX = Math.max(0, Math.min(this.getMaxScroll(), this.currentX));
        }
        this.viewport.scrollLeft = this.currentX;
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.currentX = this.normalizePosition(this.targetX);
        this.targetX = this.currentX;
        this.viewport.scrollLeft = this.currentX;
        this.rafId = null;
        this.pauseAutoTemporarily(1400);
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  stopLerpLoop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  bindEvents() {
    window.addEventListener('resize', () => this.updateLoopWidth());

    // Yield carousel scrollLeft updates during active vertical scroll for locked 60/120fps scroll
    window.addEventListener('scroll', () => {
      if (!this.isVisibleInViewport || this.isPointerDown) return;
      this.pauseAutoTemporarily(140);
    }, { passive: true });

    if (typeof IntersectionObserver === 'function') {
      this.viewportObserver = new IntersectionObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        this.isVisibleInViewport = entry.isIntersecting;
        if (entry.isIntersecting) {
          this.startAutoRun();
        } else {
          this.stopAutoRun();
        }
      }, { rootMargin: '80px 0px' });
      this.viewportObserver.observe(this.viewport);
    }

    // Pause cleanly on mouse hover so clicking "BOOK SERVICE" stays effortless
    this.viewport.addEventListener('mouseenter', () => {
      this.isPausedByHover = true;
      clearTimeout(this.resumeAutoTimer);
      this.stopAutoRun();
    });
    this.viewport.addEventListener('mouseleave', () => {
      this.isPausedByHover = false;
      this.pauseAutoTemporarily(450);
    });

    this.viewport.addEventListener('focusin', () => {
      this.isPausedByFocus = true;
      this.stopAutoRun();
    });
    this.viewport.addEventListener('focusout', () => {
      this.isPausedByFocus = false;
      this.pauseAutoTemporarily(900);
    });

    // 1. Silky Smooth Mouse Wheel & Trackpad Horizontal Scrolling
    this.viewport.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      this.targetX = this.loopWidth > 0
        ? this.targetX + delta * 1.35
        : Math.max(0, Math.min(this.getMaxScroll(), this.targetX + delta * 1.35));
      this.startLerpLoop();
    }, { passive: false });

    // 2. Mouse & Touch Drag (Kinetic Momentum)
    this.viewport.addEventListener('pointerdown', (e) => {
      this.stopLerpLoop();
      this.stopAutoRun();
      clearTimeout(this.resumeAutoTimer);
      this.isPointerDown = true;
      this.isDragging = false;
      this.startX = e.clientX;
      this.startScroll = this.viewport.scrollLeft;
      this.targetX = this.startScroll;
      this.currentX = this.startScroll;
      this.lastX = e.clientX;
      this.lastTime = performance.now();
      this.velocity = 0;
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.isPointerDown) return;
      const dx = e.clientX - this.startX;

      if (Math.abs(dx) > this.dragThreshold) {
        if (!this.isDragging) {
          this.isDragging = true;
          this.viewport.classList.add('is-dragging');
        }

        this.targetX = this.normalizePosition(this.startScroll - dx);
        this.currentX = this.targetX;
        this.viewport.scrollLeft = this.currentX;

        const now = performance.now();
        const dt = now - this.lastTime;
        if (dt > 0) {
          const instantVel = (this.lastX - e.clientX) / dt;
          this.velocity = this.velocity * 0.5 + instantVel * 0.5;
        }
        this.lastX = e.clientX;
        this.lastTime = now;
      }
    });

    const endDrag = () => {
      if (!this.isPointerDown) return;
      this.isPointerDown = false;

      if (this.isDragging) {
        this.viewport.classList.remove('is-dragging');
        const fling = this.velocity * 320;
        this.targetX = this.loopWidth > 0
          ? this.currentX + fling
          : Math.max(0, Math.min(this.getMaxScroll(), this.targetX + fling));
        this.startLerpLoop();

        setTimeout(() => {
          this.isDragging = false;
        }, 50);
      } else {
        this.pauseAutoTemporarily(1000);
      }
    };

    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    // Suppress booking click only if user actually dragged
    this.viewport.addEventListener('click', (e) => {
      if (this.isDragging) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    // 3. Keyboard Left / Right Navigation
    this.viewport.addEventListener('keydown', (e) => {
      const cardWidth = this.cards[0] ? this.cards[0].offsetWidth + 24 : 364;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.targetX -= cardWidth;
        this.startLerpLoop();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.targetX += cardWidth;
        this.startLerpLoop();
      }
    });

    // Sync state on external native scroll (e.g. touch swipe)
    this.viewport.addEventListener('scroll', () => {
      if (!this.rafId && !this.isPointerDown && !this.autoRafId) {
        this.currentX = this.viewport.scrollLeft;
        this.targetX = this.viewport.scrollLeft;
      }
    }, { passive: true });
  }

  destroy() {
    this.stopAutoRun();
    this.stopLerpLoop();
    clearTimeout(this.resumeAutoTimer);
    if (this.viewportObserver) {
      this.viewportObserver.disconnect();
      this.viewportObserver = null;
    }
  }
}

// Auto-initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  if (window.serviceCarousel && typeof window.serviceCarousel.destroy === 'function') {
    window.serviceCarousel.destroy();
  }
  window.serviceCarousel = new ServiceScrollCarousel();
});
