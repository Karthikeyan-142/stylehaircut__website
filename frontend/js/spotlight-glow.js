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
      const vh = window.innerHeight || 800;

      // Batch all getBoundingClientRect() reads BEFORE writing CSS variables (no read/write thrashing)
      const rects = new Array(this.cards.length);
      for (let i = 0; i < this.cards.length; i++) {
        rects[i] = this.cards[i].getBoundingClientRect();
      }

      for (let i = 0; i < this.cards.length; i++) {
        const card = this.cards[i];
        const rect = rects[i];

        if (rect.bottom < 0 || rect.top > vh) {
          if (card.classList.contains('is-spotlit')) {
            card.classList.remove('is-spotlit');
            card.style.setProperty('--spotlight-opacity', '0');
            card.style.setProperty('--border-glow-opacity', '0');
          }
          continue;
        }

        const x = this.mouse.x - rect.left;
        const y = this.mouse.y - rect.top;

        const dx = Math.max(0, -x, x - rect.width);
        const dy = Math.max(0, -y, y - rect.height);
        const distance = Math.hypot(dx, dy);

        if (distance < radius) {
          const intensity = Math.pow(1 - (distance / radius), 1.6);
          card.style.setProperty('--mouse-x', `${x.toFixed(1)}px`);
          card.style.setProperty('--mouse-y', `${y.toFixed(1)}px`);
          card.style.setProperty('--spotlight-opacity', `${Math.min(1, intensity * 0.95).toFixed(3)}`);
          card.style.setProperty('--border-glow-opacity', `${Math.min(1, intensity * 1.15).toFixed(3)}`);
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
     trailing light and stardust. (Zero per-frame layout reads!)
     ========================================================================== */
  class StarBorderEngine {
    constructor() {
      this.buttons = [];
      this.rafId = null;
      this.resizeObserver = null;
      this.io = null;
      this.scrollPaused = false;
      this.scrollResumeTimer = null;
      this.onScrollYieldBound = null;
      this.init();
    }

    init() {
      if (typeof IntersectionObserver === 'function') {
        this.io = new IntersectionObserver((entries) => {
          for (let i = 0; i < entries.length; i++) {
            const target = entries[i].target;
            const item = this.buttons.find(b => b.el === target);
            if (item) item.visible = entries[i].isIntersecting;
          }
        }, { rootMargin: '60px 0px' });
      }

      if (typeof ResizeObserver === 'function') {
        this.resizeObserver = new ResizeObserver((entries) => {
          for (let i = 0; i < entries.length; i++) {
            const target = entries[i].target;
            const item = this.buttons.find(b => b.el === target);
            if (item) this.measureButton(item);
          }
        });
      }

      // Yield 80-node star animation during active page scroll so scrolling stays locked 60/120fps
      this.onScrollYieldBound = () => {
        this.scrollPaused = true;
        if (this.rafId) {
          cancelAnimationFrame(this.rafId);
          this.rafId = null;
        }
        clearTimeout(this.scrollResumeTimer);
        this.scrollResumeTimer = setTimeout(() => {
          this.scrollPaused = false;
          if (!this.rafId && this.buttons.length > 0) {
            this.startLoop();
          }
        }, 140);
      };
      window.addEventListener('scroll', this.onScrollYieldBound, { passive: true });

      const btnElements = document.querySelectorAll('.star-border-btn, .service-btn');
      btnElements.forEach(btn => this.registerButton(btn));

      if (this.buttons.length > 0) {
        this.startLoop();
      }
    }

    measureButton(item) {
      const w = item.el.offsetWidth;
      const h = item.el.offsetHeight;
      item.w = w;
      item.h = h;
      item.r = Math.min(6, Math.min(w, h) / 4);
      item.perimeter = w > 0 && h > 0 ? 2 * (w - 2 * item.r) + 2 * (h - 2 * item.r) + 2 * Math.PI * item.r : 0;
    }

    destroy() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      clearTimeout(this.scrollResumeTimer);
      if (this.onScrollYieldBound) {
        window.removeEventListener('scroll', this.onScrollYieldBound);
        this.onScrollYieldBound = null;
      }
      if (this.io) {
        this.io.disconnect();
        this.io = null;
      }
      if (this.resizeObserver) {
        this.resizeObserver.disconnect();
        this.resizeObserver = null;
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

      const item = {
        el: btn,
        head: starHead,
        dust: dustParticles,
        progress: Math.random() * 500, // Stagger initial start
        speed: 1.35,
        w: 0,
        h: 0,
        r: 4,
        perimeter: 0,
        visible: true
      };
      this.measureButton(item);
      if (this.io) this.io.observe(btn);
      if (this.resizeObserver) this.resizeObserver.observe(btn);
      this.buttons.push(item);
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
      if (this.rafId || this.scrollPaused) return;
      const tailGaps = [9, 18, 27, 36];
      const render = () => {
        if (this.scrollPaused) {
          this.rafId = null;
          return;
        }
        for (let i = 0; i < this.buttons.length; i++) {
          const item = this.buttons[i];
          if (!item.visible || item.w === 0 || item.h === 0 || item.perimeter === 0) continue;

          item.progress += item.speed;

          const headPos = this.getPerimeterCoord(item.w, item.h, item.r, item.progress, item.perimeter);
          item.head.style.transform = `translate3d(${headPos.x.toFixed(1)}px, ${headPos.y.toFixed(1)}px, 0)`;

          for (let p = 0; p < item.dust.length; p++) {
            const dustPos = this.getPerimeterCoord(item.w, item.h, item.r, item.progress - tailGaps[p], item.perimeter);
            item.dust[p].style.transform = `translate3d(${dustPos.x.toFixed(1)}px, ${dustPos.y.toFixed(1)}px, 0)`;
          }
        }
        this.rafId = requestAnimationFrame(render);
      };
      this.rafId = requestAnimationFrame(render);
    }
  }

  /* ==========================================================================
     3. BBD BILLBOARD CAROUSEL ENGINE (Exact match to media_1791975134448.png)
     Horizontal scrolling card track, category filter, snap tracking,
     auto-scroll, and pagination dots
     ========================================================================== */
  class BbdBillboardCarouselEngine {
    constructor() {
      this.viewport = document.querySelector('.bbd-cards-viewport');
      if (!this.viewport) return;

      this.cards = Array.from(this.viewport.querySelectorAll('.bbd-billboard-card'));
      if (this.cards.length === 0) return;

      this.prevBtn = document.querySelector('.bbd-prev');
      this.nextBtn = document.querySelector('.bbd-next');
      this.dots = Array.from(document.querySelectorAll('.bbd-dot'));

      this.currentIndex = 0;
      this.autoScrollTimer = null;
      this.isPaused = false;

      this.init();
    }

    init() {
      // Prev / Next button listeners
      if (this.prevBtn) {
        this.prevBtn.addEventListener('click', (e) => {
          e.preventDefault();
          this.scrollPrev();
        });
      }

      if (this.nextBtn) {
        this.nextBtn.addEventListener('click', (e) => {
          e.preventDefault();
          this.scrollNext();
        });
      }

      // Pagination dots click
      this.dots.forEach((dot, idx) => {
        dot.addEventListener('click', () => {
          this.scrollToIndex(idx);
        });
      });

      // Track scroll position to update dots
      this.viewport.addEventListener('scroll', () => {
        this.updateActiveDotOnScroll();
      }, { passive: true });

      // Pause on hover
      const stage = this.viewport.closest('.bbd-offers-section') || this.viewport;
      stage.addEventListener('mouseenter', () => {
        this.isPaused = true;
      });
      stage.addEventListener('mouseleave', () => {
        this.isPaused = false;
      });

      // Auto scroll every 4.5 seconds
      this.startAutoScroll();
    }

    startAutoScroll() {
      this.autoScrollTimer = setInterval(() => {
        if (!this.isPaused) {
          this.scrollNext();
        }
      }, 4500);
    }

    updateActiveDotOnScroll() {
      const scrollLeft = this.viewport.scrollLeft;
      const cardWidth = this.cards[0] ? this.cards[0].offsetWidth + 20 : 470;
      const activeIdx = Math.round(scrollLeft / cardWidth);
      const boundedIdx = Math.max(0, Math.min(this.cards.length - 1, activeIdx));

      this.currentIndex = boundedIdx;
      this.dots.forEach((dot, idx) => {
        if (idx === boundedIdx) {
          dot.classList.add('active');
        } else {
          dot.classList.remove('active');
        }
      });
    }

    scrollToIndex(idx) {
      if (idx < 0) idx = 0;
      if (idx >= this.cards.length) idx = this.cards.length - 1;

      this.currentIndex = idx;
      const card = this.cards[idx];
      if (card) {
        this.viewport.scrollTo({
          left: card.offsetLeft - this.viewport.offsetLeft,
          behavior: 'smooth'
        });
      }
    }

    scrollNext() {
      if (this.currentIndex >= this.cards.length - 1) {
        this.scrollToIndex(0);
      } else {
        this.scrollToIndex(this.currentIndex + 1);
      }
    }

    scrollPrev() {
      if (this.currentIndex <= 0) {
        this.scrollToIndex(this.cards.length - 1);
      } else {
        this.scrollToIndex(this.currentIndex - 1);
      }
    }
  }

  // Initialize on DOM Ready (safely re-entrant for soft zero-reload page switches)
  document.addEventListener('DOMContentLoaded', () => {
    if (window.spotlightManager && typeof window.spotlightManager.refreshCards === 'function') {
      window.spotlightManager.refreshCards();
    } else {
      window.spotlightManager = new SpotlightGlowManager();
    }
    if (window.starBorderEngine && typeof window.starBorderEngine.destroy === 'function') {
      window.starBorderEngine.destroy();
    }
    if (window.bbdCarousel && window.bbdCarousel.autoScrollTimer) {
      clearInterval(window.bbdCarousel.autoScrollTimer);
    }
    window.starBorderEngine = new StarBorderEngine();
    window.bbdCarousel = new BbdBillboardCarouselEngine();
  });
})();
