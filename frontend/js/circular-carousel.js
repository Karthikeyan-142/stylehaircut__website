/**
 * StyleCut by Scissors - Smooth Right & Left Horizontal Scroll Engine
 * Pure butter-smooth horizontal scrolling with momentum drag, inertia deceleration, wheel scroll, and snapping
 * Strict Monochrome Black-and-White Design
 */

class ServiceScrollCarousel {
  constructor(viewportSelector = '.carousel-scroll-viewport, .carousel-3d-viewport') {
    this.viewport = document.querySelector(viewportSelector);
    if (!this.viewport) return;

    this.track = this.viewport.querySelector('.carousel-scroll-track, .carousel-3d-ring');
    this.cards = Array.from(this.viewport.querySelectorAll('.carousel-service-card, .carousel-3d-card'));
    if (this.cards.length === 0) return;

    // Drag & Physics State
    this.isPointerDown = false;
    this.isDragging = false;
    this.startX = 0;
    this.scrollLeftStart = 0;
    this.lastX = 0;
    this.lastTime = 0;
    this.velocity = 0;
    this.dragThreshold = 5; // px to distinguish click from drag
    this.momentumId = null;

    this.bindEvents();
  }

  getStepSize() {
    if (this.cards.length === 0) return 364;
    const cardRect = this.cards[0].getBoundingClientRect();
    const style = window.getComputedStyle(this.track || this.viewport);
    const gap = parseFloat(style.gap) || 24;
    return cardRect.width + gap;
  }

  bindEvents() {
    // 1. Mouse & Touch Drag (Pointer Events)
    this.viewport.addEventListener('pointerdown', (e) => {
      // Don't drag if clicking directly on a button or link with intent to click
      if (this.momentumId) {
        cancelAnimationFrame(this.momentumId);
        this.momentumId = null;
      }

      this.isPointerDown = true;
      this.isDragging = false;
      this.startX = e.clientX;
      this.scrollLeftStart = this.viewport.scrollLeft;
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

        this.viewport.scrollLeft = this.scrollLeftStart - dx;

        const now = performance.now();
        const dt = now - this.lastTime;
        if (dt > 0) {
          // Instantaneous velocity (px/ms)
          const instantVel = (this.lastX - e.clientX) / dt;
          this.velocity = this.velocity * 0.6 + instantVel * 0.4;
        }
        this.lastX = e.clientX;
        this.lastTime = now;
      }
    });

    const finishDrag = () => {
      if (!this.isPointerDown) return;
      this.isPointerDown = false;

      if (this.isDragging) {
        this.viewport.classList.remove('is-dragging');

        // Apply smooth inertia fling deceleration
        this.applyMomentum();

        // Release drag flag after small delay to suppress accidental click
        setTimeout(() => {
          this.isDragging = false;
        }, 60);
      }
    };

    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);

    // Suppress clicks on child elements if user dragged
    this.viewport.addEventListener('click', (e) => {
      if (this.isDragging) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    // 2. Mouse Wheel & Trackpad Horizontal Smooth Scroll
    this.viewport.addEventListener('wheel', (e) => {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) > 3) {
        e.preventDefault();
        // Smooth scroll step proportional to wheel delta
        this.viewport.scrollBy({
          left: delta * 1.5,
          behavior: 'smooth'
        });
      }
    }, { passive: false });

    // 3. Keyboard Left & Right Arrows
    this.viewport.addEventListener('keydown', (e) => {
      const step = this.getStepSize();
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.viewport.scrollBy({ left: -step, behavior: 'smooth' });
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.viewport.scrollBy({ left: step, behavior: 'smooth' });
      }
    });
  }

  applyMomentum() {
    let vel = this.velocity * 16; // Convert to px per frame (~60fps)
    const friction = 0.92;

    const flingStep = () => {
      if (Math.abs(vel) > 0.5) {
        this.viewport.scrollLeft += vel;
        vel *= friction;
        this.momentumId = requestAnimationFrame(flingStep);
      } else {
        this.momentumId = null;
        // Snap to nearest card
        this.snapToNearestCard();
      }
    };

    if (Math.abs(vel) > 1.5) {
      this.momentumId = requestAnimationFrame(flingStep);
    } else {
      this.snapToNearestCard();
    }
  }

  snapToNearestCard() {
    const step = this.getStepSize();
    const current = this.viewport.scrollLeft;
    const target = Math.round(current / step) * step;
    this.viewport.scrollTo({
      left: target,
      behavior: 'smooth'
    });
  }
}

// Auto-initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.serviceCarousel = new ServiceScrollCarousel();
});
