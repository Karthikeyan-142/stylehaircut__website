/**
 * StyleCut by Scissors - Spotlight Card, Border Glow & Star Border Engine
 * - Spotlight Card: Lit by soft spotlight that follows pointer and reaches nearby cards
 * - Border Glow: Glowing mesh-gradient border that follows cursor & intensifies near edges
 * - Star Border: Twinkling star travelling exact outline of button trailing light & stardust
 * Strict Monochrome Black-and-White Design
 */

(function () {
  'use strict';

  /* ==========================================================================
     1. SPOTLIGHT CARD & BORDER GLOW ENGINE
     ========================================================================== */
  class SpotlightGlowManager {
    constructor() {
      this.cards = [];
      this.ticking = false;
      this.mouse = { x: -9999, y: -9999 };
      this.init();
    }

    init() {
      this.refreshCards();
      window.addEventListener('pointermove', (e) => {
        this.mouse.x = e.clientX;
        this.mouse.y = e.clientY;
        if (!this.ticking) {
          requestAnimationFrame(() => {
            this.update();
            this.ticking = false;
          });
          this.ticking = true;
        }
      }, { passive: true });

      window.addEventListener('resize', () => this.refreshCards(), { passive: true });
    }

    refreshCards() {
      this.cards = Array.from(document.querySelectorAll(
        '.spotlight-card, .border-glow-card, .service-card, .carousel-service-card, .barber-card, .review-card, .hairstyle-card, .offer-banner-vip'
      ));
    }

    update() {
      const radius = 460; // Spotlight reach radius to illuminate neighboring cards

      for (let i = 0; i < this.cards.length; i++) {
        const card = this.cards[i];
        const rect = card.getBoundingClientRect();

        // Check if card is on screen
        if (rect.bottom < 0 || rect.top > window.innerHeight) continue;

        // Relative coordinates to card top-left
        const x = this.mouse.x - rect.left;
        const y = this.mouse.y - rect.top;

        // Distance from cursor to card bounding box
        const dx = Math.max(0, -x, x - rect.width);
        const dy = Math.max(0, -y, y - rect.height);
        const distance = Math.hypot(dx, dy);

        if (distance < radius) {
          const intensity = Math.pow(1 - (distance / radius), 1.6);
          card.style.setProperty('--mouse-x', `${x}px`);
          card.style.setProperty('--mouse-y', `${y}px`);
          card.style.setProperty('--spotlight-opacity', `${Math.min(1, intensity * 0.95)}`);
          card.style.setProperty('--border-glow-opacity', `${Math.min(1, intensity * 1.15)}`);
          card.classList.add('is-spotlit');
        } else if (card.classList.contains('is-spotlit')) {
          card.classList.remove('is-spotlit');
          card.style.setProperty('--spotlight-opacity', '0');
          card.style.setProperty('--border-glow-opacity', '0');
        }
      }
    }
  }

  /* ==========================================================================
     2. STAR BORDER ENGINE
     Twinkling star that travels the exact outline of any button, pill or card,
     trailing light and stardust.
     ========================================================================== */
  class StarBorderEngine {
    constructor() {
      this.buttons = [];
      this.init();
    }

    init() {
      const btnElements = document.querySelectorAll('.star-border-btn, .service-btn');
      btnElements.forEach(btn => this.registerButton(btn));

      if (this.buttons.length > 0) {
        this.startLoop();
      }
    }

    registerButton(btn) {
      if (btn.dataset.starBorderInit) return;
      btn.dataset.starBorderInit = 'true';

      // Ensure button surface text has .star-border-label wrapper
      if (!btn.querySelector('.star-border-label')) {
        const originalContent = btn.innerHTML;
        btn.innerHTML = `<span class="star-border-label">${originalContent}</span>`;
      }

      // Create track container
      const track = document.createElement('div');
      track.className = 'star-border-track';

      // Create traveling star head (twinkling star)
      const starHead = document.createElement('div');
      starHead.className = 'star-comet-head';
      starHead.innerHTML = '<span class="star-comet-glyph">✦</span>';
      track.appendChild(starHead);

      // Create trailing stardust particles
      const dustParticles = [];
      for (let i = 1; i <= 4; i++) {
        const dust = document.createElement('div');
        dust.className = `star-dust-particle star-dust-${i}`;
        track.appendChild(dust);
        dustParticles.push(dust);
      }

      btn.appendChild(track);

      this.buttons.push({
        el: btn,
        head: starHead,
        dust: dustParticles,
        progress: Math.random() * 500, // Stagger initial start
        speed: 1.35
      });
    }

    getPerimeterCoord(w, h, r, distance, perimeter) {
      let d = distance % perimeter;
      if (d < 0) d += perimeter;

      const topLen = w - 2 * r;
      const rightLen = h - 2 * r;
      const bottomLen = topLen;
      const leftLen = rightLen;
      const arcLen = 0.5 * Math.PI * r;

      // 1. Top Edge
      if (d < topLen) {
        return { x: r + d, y: 0 };
      }
      d -= topLen;

      // 2. Top-Right Corner
      if (d < arcLen) {
        const angle = (d / arcLen) * (Math.PI / 2);
        return {
          x: w - r + Math.sin(angle) * r,
          y: r - Math.cos(angle) * r
        };
      }
      d -= arcLen;

      // 3. Right Edge
      if (d < rightLen) {
        return { x: w, y: r + d };
      }
      d -= rightLen;

      // 4. Bottom-Right Corner
      if (d < arcLen) {
        const angle = (d / arcLen) * (Math.PI / 2);
        return {
          x: w - r + Math.sin(angle) * r,
          y: h - r + Math.sin(angle) * r
        };
      }
      d -= arcLen;

      // 5. Bottom Edge
      if (d < bottomLen) {
        return { x: w - r - d, y: h };
      }
      d -= bottomLen;

      // 6. Bottom-Left Corner
      if (d < arcLen) {
        const angle = (d / arcLen) * (Math.PI / 2);
        return {
          x: r - Math.sin(angle) * r,
          y: h - r + Math.cos(angle) * r
        };
      }
      d -= arcLen;

      // 7. Left Edge
      if (d < leftLen) {
        return { x: 0, y: h - r - d };
      }
      d -= leftLen;

      // 8. Top-Left Corner
      const angle = (d / arcLen) * (Math.PI / 2);
      return {
        x: r - Math.cos(angle) * r,
        y: r - Math.sin(angle) * r
      };
    }

    startLoop() {
      const render = () => {
        for (let i = 0; i < this.buttons.length; i++) {
          const item = this.buttons[i];
          const btn = item.el;

          const w = btn.offsetWidth;
          const h = btn.offsetHeight;
          if (w === 0 || h === 0) continue;

          const r = Math.min(6, Math.min(w, h) / 4);
          const perimeter = 2 * (w - 2 * r) + 2 * (h - 2 * r) + 2 * Math.PI * r;

          // Advance star position along the perimeter
          item.progress += item.speed;

          // Compute exact position for star head
          const headPos = this.getPerimeterCoord(w, h, r, item.progress, perimeter);
          item.head.style.transform = `translate3d(${headPos.x}px, ${headPos.y}px, 0)`;

          // Compute trailing stardust positions
          const tailGaps = [9, 18, 27, 36];
          for (let p = 0; p < item.dust.length; p++) {
            const dustPos = this.getPerimeterCoord(w, h, r, item.progress - tailGaps[p], perimeter);
            item.dust[p].style.transform = `translate3d(${dustPos.x}px, ${dustPos.y}px, 0)`;
          }
        }
        requestAnimationFrame(render);
      };
      requestAnimationFrame(render);
    }
  }

  /* ==========================================================================
     3. MULTIPLE OFFER ROTATOR ENGINE (ONE AFTER ANOTHER)
     Cycles through multiple offers with progress bar, indicators & pause on hover
     ========================================================================== */
  class MultipleOfferRotator {
    constructor() {
      this.wrapper = document.querySelector('.offer-slider-wrapper');
      if (!this.wrapper) return;

      this.slides = Array.from(this.wrapper.querySelectorAll('.offer-slide-item'));
      if (this.slides.length <= 1) return;

      this.dots = Array.from(document.querySelectorAll('.offer-dot-indicator'));
      this.counter = document.querySelector('.offer-counter-pill');
      this.progressBar = document.querySelector('.offer-progress-bar');
      this.prevBtn = document.querySelector('.offer-arrow-prev');
      this.nextBtn = document.querySelector('.offer-arrow-next');

      this.currentIndex = 0;
      this.duration = 5000; // 5 seconds per offer
      this.progressInterval = null;
      this.progress = 0;
      this.isPaused = false;

      this.init();
    }

    init() {
      // Set initial slide
      this.goToSlide(0);

      // Bind controls
      if (this.prevBtn) {
        this.prevBtn.addEventListener('click', (e) => {
          e.preventDefault();
          this.prev();
        });
      }

      if (this.nextBtn) {
        this.nextBtn.addEventListener('click', (e) => {
          e.preventDefault();
          this.next();
        });
      }

      this.dots.forEach((dot, idx) => {
        dot.addEventListener('click', (e) => {
          e.preventDefault();
          this.goToSlide(idx);
        });
      });

      // Pause on hover
      const banner = this.wrapper.closest('.offer-banner-vip') || this.wrapper;
      banner.addEventListener('mouseenter', () => {
        this.isPaused = true;
      });

      banner.addEventListener('mouseleave', () => {
        this.isPaused = false;
      });

      this.startTimer();
    }

    startTimer() {
      this.clearTimers();
      this.progress = 0;
      const step = 50; // update progress every 50ms
      const increment = (step / this.duration) * 100;

      this.progressInterval = setInterval(() => {
        if (!this.isPaused) {
          this.progress += increment;
          if (this.progressBar) {
            this.progressBar.style.width = `${Math.min(100, this.progress)}%`;
          }

          if (this.progress >= 100) {
            this.next();
          }
        }
      }, step);
    }

    clearTimers() {
      if (this.progressInterval) {
        clearInterval(this.progressInterval);
        this.progressInterval = null;
      }
    }

    goToSlide(index) {
      if (index < 0) index = this.slides.length - 1;
      if (index >= this.slides.length) index = 0;

      this.currentIndex = index;

      // Update slides
      this.slides.forEach((slide, idx) => {
        if (idx === index) {
          slide.classList.add('active');
        } else {
          slide.classList.remove('active');
        }
      });

      // Update dots
      this.dots.forEach((dot, idx) => {
        if (idx === index) {
          dot.classList.add('active');
          dot.setAttribute('aria-current', 'true');
        } else {
          dot.classList.remove('active');
          dot.removeAttribute('aria-current');
        }
      });

      // Update counter
      if (this.counter) {
        const currentStr = String(index + 1).padStart(2, '0');
        const totalStr = String(this.slides.length).padStart(2, '0');
        this.counter.textContent = `${currentStr} / ${totalStr}`;
      }

      // Re-register button with StarBorderEngine
      if (window.starBorderEngine) {
        const activeBtn = this.slides[index].querySelector('.star-border-btn');
        if (activeBtn) {
          window.starBorderEngine.registerButton(activeBtn);
        }
      }

      this.startTimer();
    }

    next() {
      this.goToSlide(this.currentIndex + 1);
    }

    prev() {
      this.goToSlide(this.currentIndex - 1);
    }
  }

  // Initialize on DOM Ready
  document.addEventListener('DOMContentLoaded', () => {
    window.spotlightManager = new SpotlightGlowManager();
    window.starBorderEngine = new StarBorderEngine();
    window.offerRotator = new MultipleOfferRotator();
  });
})();
