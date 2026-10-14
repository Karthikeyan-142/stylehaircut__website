/**
 * StyleCut by Scissors - 3D Circular Carousel Engine
 * 3D ring of images with bendable cards, momentum drag, snapping and click to focus.
 * Strict Monochrome Black-and-White Design
 */

class CircularCarousel {
  constructor(container, options = {}) {
    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    if (!this.container) return;

    this.options = {
      cardWidth: 260,
      cardHeight: 360,
      radius: options.radius || 440,
      friction: 0.92,
      snapSpring: 0.12,
      dragSensitivity: 0.28,
      ...options
    };

    this.ring = this.container.querySelector('.carousel-3d-ring');
    this.cards = Array.from(this.container.querySelectorAll('.carousel-3d-card'));
    this.count = this.cards.length;
    if (this.count === 0) return;

    this.angleStep = 360 / this.count;
    this.currentRotation = 0;
    this.targetRotation = 0;
    this.velocity = 0;
    this.isDragging = false;
    this.dragStartX = 0;
    this.dragStartRotation = 0;
    this.lastX = 0;
    this.lastTime = 0;
    this.cardBend = 0;
    this.activeIndex = 0;

    // UI elements
    this.prevBtn = document.querySelector('.carousel-btn-prev');
    this.nextBtn = document.querySelector('.carousel-btn-next');
    this.inspectorTitle = document.querySelector('.focus-inspector-title');
    this.inspectorDesc = document.querySelector('.focus-inspector-desc');
    this.inspectorBadge = document.querySelector('.focus-inspector-badge');
    this.inspectorBtn = document.querySelector('.focus-inspector-btn');

    this.initCards();
    this.bindEvents();
    this.startPhysicsLoop();
    this.updateActiveCard(true);
  }

  initCards() {
    // Adapt radius responsively for mobile screens
    if (window.innerWidth < 768) {
      this.options.radius = 320;
    }

    this.cards.forEach((card, index) => {
      card.dataset.index = index;
      const baseAngle = index * this.angleStep;
      card.dataset.baseAngle = baseAngle;
    });

    this.render();
  }

  render() {
    const ringAngle = this.currentRotation;
    this.ring.style.transform = `translate(-50%, -50%) rotateY(${ringAngle}deg)`;

    // Calculate facing angle for each card to determine active state, bend, and depth dimming
    let minDistance = Infinity;
    let closestIndex = 0;

    this.cards.forEach((card, index) => {
      const baseAngle = parseFloat(card.dataset.baseAngle);
      // Normalized angle relative to viewer front (0 deg)
      let relativeAngle = ((baseAngle + ringAngle) % 360);
      if (relativeAngle > 180) relativeAngle -= 360;
      if (relativeAngle < -180) relativeAngle += 360;

      const absAngle = Math.abs(relativeAngle);
      if (absAngle < minDistance) {
        minDistance = absAngle;
        closestIndex = index;
      }

      // Bendable Cards: curvature proportional to velocity and position in ring
      const dynamicBend = this.cardBend * (1 - (absAngle / 180));
      const velocitySkew = this.velocity * 0.35;

      // Depth scaling and opacity: front card is crisp, rear cards fade smoothly
      const depthFactor = Math.cos((relativeAngle * Math.PI) / 180); // 1 at front, -1 at back
      const opacity = Math.max(0.35, (depthFactor + 1.2) / 2.2);
      const scale = Math.max(0.82, (depthFactor + 2) / 3);

      card.style.transform = `
        rotateY(${baseAngle}deg) 
        translateZ(${this.options.radius}px) 
        rotateY(${dynamicBend}deg) 
        skewY(${velocitySkew}deg) 
        scale(${scale})
      `;
      card.style.opacity = opacity;

      // Adjust specular sheen overlay
      const sheen = card.querySelector('.carousel-card-sheen');
      if (sheen) {
        sheen.style.opacity = Math.max(0.1, (1 - absAngle / 90) * 0.7);
      }
    });

    if (closestIndex !== this.activeIndex && !this.isDragging) {
      this.activeIndex = closestIndex;
      this.updateActiveCard(false);
    }
  }

  updateActiveCard(immediate = false) {
    this.cards.forEach((card, index) => {
      if (index === this.activeIndex) {
        card.classList.add('card-active');
        if (this.inspectorTitle) {
          const title = card.querySelector('.carousel-card-title, .service-title')?.textContent || 'Selected Item';
          const desc = card.querySelector('.carousel-card-desc, .service-desc')?.textContent || '';
          const tag = card.querySelector('.carousel-card-tag, .service-duration')?.textContent || '';
          const serviceId = card.dataset.serviceId || card.dataset.styleId || (index + 1);

          this.inspectorTitle.textContent = title;
          if (this.inspectorDesc) this.inspectorDesc.textContent = desc;
          if (this.inspectorBadge) this.inspectorBadge.textContent = tag;
          if (this.inspectorBtn) this.inspectorBtn.href = card.dataset.serviceId ? `booking.html?serviceId=${serviceId}` : `booking.html?hairstyleId=${serviceId}`;
        }
      } else {
        card.classList.remove('card-active');
      }
    });
  }

  startPhysicsLoop() {
    const loop = () => {
      if (!this.isDragging) {
        if (Math.abs(this.velocity) > 0.12) {
          // Momentum free-spin deceleration
          this.currentRotation += this.velocity;
          this.velocity *= this.options.friction;
          this.cardBend = this.velocity * 1.8;
        } else {
          // Snapping: smooth spring damping to nearest card facing front
          const nearestStep = Math.round(this.currentRotation / this.angleStep);
          const snapAngle = nearestStep * this.angleStep;
          const diff = snapAngle - this.currentRotation;

          this.currentRotation += diff * this.options.snapSpring;
          this.velocity = 0;
          this.cardBend *= 0.82; // spring back card flex

          if (Math.abs(diff) < 0.05) {
            this.currentRotation = snapAngle;
            this.cardBend = 0;
          }
        }
        this.render();
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  focusCard(index) {
    const baseAngle = parseFloat(this.cards[index].dataset.baseAngle);
    // Find shortest angular path to bring baseAngle + currentRotation to 0 (or multiple of 360)
    const targetRelative = -baseAngle;
    let delta = (targetRelative - (this.currentRotation % 360)) % 360;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;

    this.velocity = delta * 0.16;
  }

  rotateBy(stepCount) {
    this.velocity += (-stepCount * this.angleStep) * 0.18;
  }

  bindEvents() {
    // 1. Momentum Drag Events
    this.container.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      this.container.classList.add('is-dragging');
      this.dragStartX = e.clientX;
      this.dragStartRotation = this.currentRotation;
      this.lastX = e.clientX;
      this.lastTime = performance.now();
      this.velocity = 0;
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const now = performance.now();
      const dt = now - this.lastTime;
      const dx = e.clientX - this.lastX;

      const totalDx = e.clientX - this.dragStartX;
      this.currentRotation = this.dragStartRotation + (totalDx * this.options.dragSensitivity);

      if (dt > 0) {
        // Instantaneous drag velocity
        this.velocity = (dx / dt) * 12;
        this.cardBend = Math.max(-22, Math.min(22, this.velocity * 2));
      }

      this.lastX = e.clientX;
      this.lastTime = now;
      this.render();
    });

    const endDrag = () => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.container.classList.remove('is-dragging');
      // Bound velocity to avoid runaway spinning
      this.velocity = Math.max(-18, Math.min(18, this.velocity));
    };

    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    // 2. Click to Focus on Cards
    this.cards.forEach((card, index) => {
      card.addEventListener('click', (e) => {
        // If clicking the booking CTA button inside the card, allow normal navigation
        if (e.target.closest('.carousel-card-btn, .service-btn, .btn')) return;
        
        // If it was just a tiny click (not a drag), focus that card!
        if (Math.abs(this.velocity) < 1.5) {
          this.focusCard(index);
        }
      });
    });

    // 3. Navigation Controls
    if (this.prevBtn) {
      this.prevBtn.addEventListener('click', () => this.rotateBy(-1));
    }
    if (this.nextBtn) {
      this.nextBtn.addEventListener('click', () => this.rotateBy(1));
    }

    // 4. Keyboard Arrow Navigation when viewport is focused or hovered
    window.addEventListener('keydown', (e) => {
      const rect = this.container.getBoundingClientRect();
      const isVisible = rect.top < window.innerHeight && rect.bottom > 0;
      if (!isVisible) return;

      if (e.key === 'ArrowLeft') {
        this.rotateBy(-1);
      } else if (e.key === 'ArrowRight') {
        this.rotateBy(1);
      }
    });

    // 5. Responsive Resize
    window.addEventListener('resize', () => {
      this.options.radius = window.innerWidth < 768 ? 320 : 440;
      this.render();
    });
  }
}

// Auto-initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  const carouselEl = document.querySelector('.carousel-3d-viewport');
  if (carouselEl) {
    window.mainCircularCarousel = new CircularCarousel(carouselEl);
  }
});
