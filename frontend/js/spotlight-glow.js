/**
 * StyleCut by Scissors - Magic Bento, Spotlight Card, Border Glow & Laser Button Engine
 * - Magic Bento Grid: Real-time edge light following cursor & click wave
 * - Laser Border Button: Exact match to uploaded reference (media_1791972215291.png)
 *   Obsidian pill button with travelling luminous white laser bead and seamless trailing beam
 * - All Box Border Make Different: 5 distinct architectural borders
 * - Live Artwork: Interactive shears calibration, real-time clock, slot matrix, 3D card tilt
 * Strict Monochrome Luxury Palette
 */

(function () {
  'use strict';

  /* ==========================================================================
     1. SPOTLIGHT CARD & BORDER GLOW & EDGE LIGHT ENGINE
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
        '.spotlight-card, .magic-bento-card, .service-card, .carousel-service-card, .barber-card, .review-card, .hairstyle-card, .offer-banner-vip'
      ));
    }

    update() {
      const radius = 480; // Reach radius to illuminate neighboring cards

      for (let i = 0; i < this.cards.length; i++) {
        const card = this.cards[i];
        const rect = card.getBoundingClientRect();

        // Check if card is within viewport vertically
        if (rect.bottom < -100 || rect.top > window.innerHeight + 100) continue;

        // Relative coordinates to card top-left
        const x = this.mouse.x - rect.left;
        const y = this.mouse.y - rect.top;

        // Distance from cursor to card bounding box
        const dx = Math.max(0, -x, x - rect.width);
        const dy = Math.max(0, -y, y - rect.height);
        const distance = Math.hypot(dx, dy);

        if (distance < radius) {
          const intensity = Math.pow(1 - (distance / radius), 1.5);
          card.style.setProperty('--mouse-x', `${x}px`);
          card.style.setProperty('--mouse-y', `${y}px`);
          card.style.setProperty('--spotlight-opacity', `${Math.min(1, intensity * 0.95)}`);
          card.style.setProperty('--border-glow-opacity', `${Math.min(1, intensity * 1.2)}`);
          card.style.setProperty('--edge-light-opacity', `${Math.min(1, intensity * 1.35)}`);
          card.classList.add('is-spotlit');
        } else if (card.classList.contains('is-spotlit')) {
          card.classList.remove('is-spotlit');
          card.style.setProperty('--spotlight-opacity', '0');
          card.style.setProperty('--border-glow-opacity', '0');
          card.style.setProperty('--edge-light-opacity', '0');
        }
      }
    }
  }

  /* ==========================================================================
     2. CLICK WAVE (LIQUID SHOCKWAVE EXPANSION)
     ========================================================================== */
  class ClickWaveEngine {
    constructor() {
      this.init();
    }

    init() {
      document.addEventListener('pointerdown', (e) => {
        const target = e.target.closest('.magic-bento-card, .spotlight-card, .laser-border-btn, .star-border-btn, .service-btn, .btn');
        if (!target) return;

        this.triggerWave(e, target);
      }, { passive: true });
    }

    triggerWave(e, target) {
      const rect = target.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Calculate max radius to ensure wave reaches all corners
      const maxDistance = Math.hypot(
        Math.max(x, rect.width - x),
        Math.max(y, rect.height - y)
      );

      const wave = document.createElement('span');
      wave.className = 'magic-click-wave';
      wave.style.left = `${x}px`;
      wave.style.top = `${y}px`;
      wave.style.setProperty('--wave-target-scale', `${Math.max(15, (maxDistance / 10) * 2.3)}`);

      target.appendChild(wave);

      setTimeout(() => {
        if (wave && wave.parentNode) {
          wave.parentNode.removeChild(wave);
        }
      }, 750);
    }
  }

  /* ==========================================================================
     3. LASER BORDER BUTTON ENGINE (EXACT MATCH TO media_1791972215291.png)
     Obsidian pill button with travelling luminous white laser bead and
     seamless trailing streak orbiting along the perimeter.
     ========================================================================== */
  class LaserBorderEngine {
    constructor() {
      this.buttons = [];
      this.init();
    }

    init() {
      const btnElements = document.querySelectorAll('.laser-border-btn, .star-border-btn, .service-btn');
      btnElements.forEach(btn => this.registerButton(btn));

      if (this.buttons.length > 0) {
        this.startLoop();
      }
    }

    registerButton(btn) {
      if (btn.dataset.laserBorderInit) return;
      btn.dataset.laserBorderInit = 'true';

      // Ensure button surface text has .laser-border-label wrapper
      if (!btn.querySelector('.laser-border-label') && !btn.querySelector('.star-border-label')) {
        const originalContent = btn.innerHTML;
        // Check if there is already an arrow, if not add sleek arrow
        const hasArrow = originalContent.includes('→') || originalContent.includes('&rarr;');
        const arrowHtml = hasArrow ? '' : ' <span class="laser-btn-arrow">→</span>';
        btn.innerHTML = `<span class="laser-border-label">${originalContent}${arrowHtml}</span>`;
      }

      // Create track container
      const track = document.createElement('div');
      track.className = 'laser-border-track';

      // Create luminous laser bead head (matching reference image)
      const laserHead = document.createElement('div');
      laserHead.className = 'laser-comet-head';
      track.appendChild(laserHead);

      // Create seamless trailing streak particles (12 micro-nodes creating continuous light beam)
      const tailGaps = [2.5, 5, 8, 12, 16, 21, 27, 34, 42, 51, 61, 72];
      const streakParticles = [];

      for (let i = 0; i < tailGaps.length; i++) {
        const particle = document.createElement('div');
        particle.className = 'laser-streak-particle';

        // Diminish size and opacity down the trail
        const progressFrac = i / tailGaps.length;
        const size = Math.max(1.8, 5 - progressFrac * 3.2);
        const opacity = Math.max(0.04, 0.92 - Math.pow(progressFrac, 0.8) * 0.88);

        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        particle.style.marginTop = `${-size / 2}px`;
        particle.style.marginLeft = `${-size / 2}px`;
        particle.style.opacity = `${opacity}`;
        particle.style.boxShadow = `0 0 ${Math.max(2, 6 - progressFrac * 4)}px rgba(255, 255, 255, ${opacity * 0.9})`;

        track.appendChild(particle);
        streakParticles.push({
          el: particle,
          gap: tailGaps[i]
        });
      }

      btn.appendChild(track);

      this.buttons.push({
        el: btn,
        head: laserHead,
        streak: streakParticles,
        progress: Math.random() * 600, // Stagger initial starts
        speed: 1.45
      });
    }

    getPerimeterCoord(w, h, r, distance, perimeter) {
      let d = distance % perimeter;
      if (d < 0) d += perimeter;

      const topLen = Math.max(0, w - 2 * r);
      const rightLen = Math.max(0, h - 2 * r);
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
          x: w - r + Math.cos(angle) * r,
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

          // Corner radius - pills use h/2, rounded rect uses min(12, h/2)
          const computedRadius = parseFloat(getComputedStyle(btn).borderRadius) || (h / 2);
          const r = Math.min(computedRadius, Math.min(w, h) / 2);
          const perimeter = 2 * (w - 2 * r) + 2 * (h - 2 * r) + 2 * Math.PI * r;
          if (perimeter <= 0) continue;

          // Advance laser runner position along perimeter
          item.progress += item.speed;

          // Compute exact position for laser bead head
          const headPos = this.getPerimeterCoord(w, h, r, item.progress, perimeter);
          item.head.style.transform = `translate3d(${headPos.x}px, ${headPos.y}px, 0)`;

          // Compute trailing laser streak positions
          for (let p = 0; p < item.streak.length; p++) {
            const streakItem = item.streak[p];
            const streakPos = this.getPerimeterCoord(w, h, r, item.progress - streakItem.gap, perimeter);
            streakItem.el.style.transform = `translate3d(${streakPos.x}px, ${streakPos.y}px, 0)`;
          }

          // Update rotating conic gradient angle for high-definition perimeter aura
          const laserAngle = (item.progress / perimeter) * 360;
          btn.style.setProperty('--laser-angle', `${laserAngle.toFixed(1)}deg`);
        }
        requestAnimationFrame(render);
      };
      requestAnimationFrame(render);
    }
  }

  /* ==========================================================================
     4. MAGIC BENTO LIVE ARTWORK CONTROLLERS
     Interactive live features for each bento card:
     - Card 1: Precision Blade Calibrator & Interactive Shears
     - Card 2: Real-time Salon Clock & Barber Radar
     - Card 3: Therapeutic Hot Towel Steamer
     - Card 4: Instant 1-Tap Slot Matrix
     - Card 5: 3D Holographic VIP Pass Tilt
     ========================================================================== */
  class MagicBentoLiveController {
    constructor() {
      this.init();
    }

    init() {
      this.initBladeCalibrator();
      this.initLiveSalonClock();
      this.initSlotMatrix();
      this.initVipCardTilt();
    }

    // Card 1: Blade Calibration Switcher & Interactive Shears
    initBladeCalibrator() {
      const bladeButtons = document.querySelectorAll('.blade-btn');
      const depthVal = document.getElementById('blade-depth-val');
      const rpmVal = document.getElementById('blade-rpm-val');
      const pitchVal = document.getElementById('blade-pitch-val');
      const shearsSvg = document.querySelector('.animated-shears-svg');

      if (bladeButtons.length > 0) {
        bladeButtons.forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            bladeButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const depth = btn.dataset.depth || '0.5mm';
            const rpm = btn.dataset.rpm || '8,400 RPM';
            const pitch = btn.dataset.pitch || '45° Laser Bevel';

            if (depthVal) depthVal.textContent = depth;
            if (rpmVal) rpmVal.textContent = rpm;
            if (pitchVal) pitchVal.textContent = pitch;

            // Trigger shears energetic snip
            if (shearsSvg) {
              shearsSvg.style.transform = 'scale(1.25) rotate(-12deg)';
              setTimeout(() => {
                shearsSvg.style.transform = '';
              }, 250);
            }
          });
        });
      }

      if (shearsSvg) {
        shearsSvg.addEventListener('click', (e) => {
          e.stopPropagation();
          shearsSvg.style.transform = 'scale(1.3) rotate(15deg)';
          setTimeout(() => {
            shearsSvg.style.transform = '';
          }, 300);
        });
      }
    }

    // Card 2: Real-time Digital Salon Clock
    initLiveSalonClock() {
      const clockEl = document.getElementById('bento-live-clock');
      if (!clockEl) return;

      const updateClock = () => {
        const now = new Date();
        let hours = now.getHours();
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12 || 12;
        const hoursStr = String(hours).padStart(2, '0');
        clockEl.textContent = `${hoursStr}:${minutes}:${seconds} ${ampm}`;
      };

      updateClock();
      setInterval(updateClock, 1000);
    }

    // Card 4: Instant 1-Tap Slot Matrix
    initSlotMatrix() {
      const slotButtons = document.querySelectorAll('.bento-slot-pill');
      const timeVal = document.getElementById('locked-time-val');
      const barberVal = document.getElementById('locked-barber-val');

      if (slotButtons.length > 0) {
        slotButtons.forEach(slot => {
          slot.addEventListener('click', (e) => {
            e.stopPropagation();
            slotButtons.forEach(s => s.classList.remove('active'));
            slot.classList.add('active');

            const time = slot.dataset.time || '11:30 AM';
            const barber = slot.dataset.barber || 'Arjun Sharma';

            if (timeVal) timeVal.textContent = time;
            if (barberVal) barberVal.textContent = barber;

            // Update CTA button href dynamically
            const lockBtn = document.querySelector('.bento-lock-btn');
            if (lockBtn) {
              lockBtn.href = `booking.html?time=${encodeURIComponent(time)}`;
            }
          });
        });
      }
    }

    // Card 5: 3D Holographic VIP Pass Tilt
    initVipCardTilt() {
      const cardContainer = document.querySelector('.vip-pass-3d-stage');
      const card = document.querySelector('.vip-black-pass');
      if (!cardContainer || !card) return;

      cardContainer.addEventListener('mousemove', (e) => {
        const rect = cardContainer.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const rotateX = ((y - centerY) / centerY) * -12;
        const rotateY = ((x - centerX) / centerX) * 14;

        card.style.transform = `perspective(800px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.03, 1.03, 1.03)`;
      });

      cardContainer.addEventListener('mouseleave', () => {
        card.style.transform = 'perspective(800px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
      });
    }
  }

  // Initialize on DOM Ready
  document.addEventListener('DOMContentLoaded', () => {
    window.spotlightManager = new SpotlightGlowManager();
    window.clickWaveEngine = new ClickWaveEngine();
    window.laserBorderEngine = new LaserBorderEngine();
    window.magicBentoController = new MagicBentoLiveController();
  });
})();
