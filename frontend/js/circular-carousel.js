/**
 * StyleCut by Scissors - Right & Left Scroll Carousel Engine
 * Smooth right and left horizontal scrolling, momentum drag, snapping, and arrow controls
 * Strict Monochrome Black-and-White Design
 */

class ServiceScrollCarousel {
  constructor(viewportSelector = '.carousel-scroll-viewport, .carousel-3d-viewport') {
    this.viewport = document.querySelector(viewportSelector);
    if (!this.viewport) return;

    this.track = this.viewport.querySelector('.carousel-scroll-track, .carousel-3d-ring');
    this.cards = Array.from(this.viewport.querySelectorAll('.carousel-service-card, .carousel-3d-card'));
    if (this.cards.length === 0) return;

    // Controls
    this.prevBtn = document.querySelector('.carousel-btn-prev');
    this.nextBtn = document.querySelector('.carousel-btn-next');
    this.dotsContainer = document.getElementById('carousel-dots') || document.querySelector('.carousel-dots-indicator');

    // Drag state
    this.isPointerDown = false;
    this.isDragging = false;
    this.startX = 0;
    this.scrollLeftStart = 0;
    this.lastX = 0;
    this.lastTime = 0;
    this.velocity = 0;
    this.dragThreshold = 6; // px to consider a drag rather than a click

    this.initDots();
    this.bindEvents();
    this.updateControls();
  }

  getStepSize() {
    if (this.cards.length === 0) return 360;
    const firstCard = this.cards[0];
    const cardRect = firstCard.getBoundingClientRect();
    const style = window.getComputedStyle(this.track || this.viewport);
    const gap = parseFloat(style.gap) || 24;
    return cardRect.width + gap;
  }

  initDots() {
    if (!this.dotsContainer) return;
    this.dotsContainer.innerHTML = '';

    this.cards.forEach((card, index) => {
      const dot = document.createElement('button');
      dot.className = `carousel-dot ${index === 0 ? 'active' : ''}`;
      dot.setAttribute('aria-label', `Go to service ${index + 1}`);
      dot.dataset.index = index;

      dot.addEventListener('click', () => {
        this.scrollToIndex(index);
      });

      this.dotsContainer.appendChild(dot);
    });
  }

  scrollToIndex(index) {
    if (index < 0 || index >= this.cards.length) return;
    const targetCard = this.cards[index];
    const viewportRect = this.viewport.getBoundingClientRect();
    const targetRect = targetCard.getBoundingClientRect();
    const currentScroll = this.viewport.scrollLeft;

    const offset = targetRect.left - viewportRect.left;
    this.viewport.scrollTo({
      left: currentScroll + offset - 8,
      behavior: 'smooth'
    });
  }

  scrollByStep(direction = 1) {
    const step = this.getStepSize();
    this.viewport.scrollBy({
      left: direction * step,
      behavior: 'smooth'
    });
  }

  updateControls() {
    const maxScroll = this.viewport.scrollWidth - this.viewport.clientWidth;
    const current = this.viewport.scrollLeft;

    // Prev / Next button states
    if (this.prevBtn) {
      this.prevBtn.disabled = current <= 5;
    }
    if (this.nextBtn) {
      this.nextBtn.disabled = current >= maxScroll - 5;
    }

    // Active card and dots detection
    const step = this.getStepSize();
    const activeIndex = Math.max(0, Math.min(this.cards.length - 1, Math.round(current / step)));

    this.cards.forEach((card, idx) => {
      if (idx === activeIndex) {
        card.classList.add('card-active');
      } else {
        card.classList.remove('card-active');
      }
    });

    if (this.dotsContainer) {
      const dots = this.dotsContainer.querySelectorAll('.carousel-dot');
      dots.forEach((dot, idx) => {
        if (idx === activeIndex) {
          dot.classList.add('active');
        } else {
          dot.classList.remove('active');
        }
      });
    }
  }

  bindEvents() {
    // 1. Navigation Button Clicks
    if (this.prevBtn) {
      this.prevBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.scrollByStep(-1);
      });
    }

    if (this.nextBtn) {
      this.nextBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.scrollByStep(1);
      });
    }

    // 2. Scroll Listener
    let scrollTimeout;
    this.viewport.addEventListener('scroll', () => {
      this.updateControls();
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => this.updateControls(), 60);
    }, { passive: true });

    // 3. Pointer Drag Events (Mouse & Touch)
    this.viewport.addEventListener('pointerdown', (e) => {
      // Allow clicking on button without preventing interaction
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
          this.velocity = (e.clientX - this.lastX) / dt;
        }
        this.lastX = e.clientX;
        this.lastTime = now;
      }
    });

    const finishDrag = (e) => {
      if (!this.isPointerDown) return;
      this.isPointerDown = false;

      if (this.isDragging) {
        this.viewport.classList.remove('is-dragging');

        // Apply momentum scroll
        if (Math.abs(this.velocity) > 0.3) {
          const flingDistance = -this.velocity * 220;
          this.viewport.scrollBy({
            left: flingDistance,
            behavior: 'smooth'
          });
        }

        // Prevent click trigger if dragged
        setTimeout(() => {
          this.isDragging = false;
        }, 50);
      }
    };

    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);

    // Suppress links/buttons if user was dragging
    this.viewport.addEventListener('click', (e) => {
      if (this.isDragging) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    // 4. Mouse Wheel Horizontal Scroll
    this.viewport.addEventListener('wheel', (e) => {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) > 5) {
        e.preventDefault();
        this.viewport.scrollBy({
          left: delta > 0 ? 120 : -120,
          behavior: 'smooth'
        });
      }
    }, { passive: false });

    // 5. Keyboard Navigation (Left / Right Arrow Keys)
    this.viewport.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.scrollByStep(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.scrollByStep(1);
      }
    });

    // Make viewport focusable via tab
    this.viewport.setAttribute('tabindex', '0');

    // 6. Window Resize
    window.addEventListener('resize', () => {
      this.updateControls();
    });
  }
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  window.serviceCarousel = new ServiceScrollCarousel();
});
