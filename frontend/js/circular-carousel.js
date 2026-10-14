/**
 * StyleCut by Scissors - Smooth Horizontal Scroll Engine
 * Ultra-smooth linear interpolation (Lerp), momentum drag, and fluid wheel scrolling
 * Strict Monochrome Black-and-White Design
 */

class ServiceScrollCarousel {
  constructor(viewportSelector = '.carousel-scroll-viewport, .carousel-3d-viewport') {
    this.viewport = document.querySelector(viewportSelector);
    if (!this.viewport) return;

    this.cards = Array.from(this.viewport.querySelectorAll('.carousel-service-card, .carousel-3d-card'));
    if (this.cards.length === 0) return;

    // Smooth Lerp Physics State
    this.currentX = this.viewport.scrollLeft;
    this.targetX = this.viewport.scrollLeft;
    this.rafId = null;
    this.lerpSpeed = 0.12; // Buttery smooth easing factor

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
  }

  getMaxScroll() {
    return Math.max(0, this.viewport.scrollWidth - this.viewport.clientWidth);
  }

  startLerpLoop() {
    if (this.rafId) return;

    const tick = () => {
      const maxScroll = this.getMaxScroll();
      this.targetX = Math.max(0, Math.min(maxScroll, this.targetX));
      const diff = this.targetX - this.currentX;

      if (Math.abs(diff) > 0.25) {
        this.currentX += diff * this.lerpSpeed;
        this.viewport.scrollLeft = this.currentX;
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.currentX = this.targetX;
        this.viewport.scrollLeft = this.currentX;
        this.rafId = null;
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
    // 1. Silky Smooth Mouse Wheel & Trackpad Horizontal Scrolling
    this.viewport.addEventListener('wheel', (e) => {
      e.preventDefault();
      // Support vertical wheel and horizontal trackpad swipe
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const maxScroll = this.getMaxScroll();

      // Accumulate target scroll smoothly without cancellation
      this.targetX = Math.max(0, Math.min(maxScroll, this.targetX + delta * 1.35));
      this.startLerpLoop();
    }, { passive: false });

    // 2. Mouse & Touch Drag (Kinetic Momentum)
    this.viewport.addEventListener('pointerdown', (e) => {
      this.stopLerpLoop();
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

        const maxScroll = this.getMaxScroll();
        this.targetX = Math.max(0, Math.min(maxScroll, this.startScroll - dx));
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

        // Apply smooth kinetic inertia fling
        const fling = this.velocity * 320;
        const maxScroll = this.getMaxScroll();
        this.targetX = Math.max(0, Math.min(maxScroll, this.targetX + fling));
        this.startLerpLoop();

        setTimeout(() => {
          this.isDragging = false;
        }, 50);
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
      const maxScroll = this.getMaxScroll();

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.targetX = Math.max(0, this.targetX - cardWidth);
        this.startLerpLoop();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.targetX = Math.min(maxScroll, this.targetX + cardWidth);
        this.startLerpLoop();
      }
    });

    // Sync state on external native scroll (e.g. trackpad touch fling)
    this.viewport.addEventListener('scroll', () => {
      if (!this.rafId && !this.isPointerDown) {
        this.currentX = this.viewport.scrollLeft;
        this.targetX = this.viewport.scrollLeft;
      }
    }, { passive: true });
  }
}

// Auto-initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  window.serviceCarousel = new ServiceScrollCarousel();
});
