/**
 * StyleCut by Scissors - Gooey Navigation Engine
 * Liquid active pill that breaks into gooey droplets and flows over to newly picked items.
 * Strict Monochrome Black-and-White Design
 */

class GooeyNav {
  constructor(navElement, options = {}) {
    this.nav = typeof navElement === 'string' ? document.querySelector(navElement) : navElement;
    if (!this.nav) return;

    this.options = {
      activeClass: options.activeClass || 'active',
      ...options
    };

    this.items = Array.from(this.nav.querySelectorAll('a, .gooey-item'));
    if (this.items.length === 0) return;

    this.activeItem = this.findActiveItem();
    this.currentPosition = null;
    this.isFlowing = false;

    this.initFilter();
    this.initDOM();
    this.bindEvents();

    // Position immediately without animation on initial load
    this.positionPill(this.activeItem, false);
    this.nav.classList.add('gooey-ready');
  }

  findActiveItem() {
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';
    
    // First, find by matching exact href to the current file path
    let matched = this.items.find(item => {
      const href = item.getAttribute('href');
      if (!href) return false;
      const cleanHref = href.split('#')[0].split('?')[0];
      return cleanHref === currentPath || (currentPath === '' && cleanHref === 'index.html');
    });

    // Second, find by class .active
    if (!matched) {
      matched = this.nav.querySelector('.' + this.options.activeClass) || this.items[0];
    }
    return matched;
  }

  initFilter() {
    if (!document.getElementById('gooey-svg-filter')) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.id = 'gooey-svg-filter';
      // Use fixed offscreen container with explicit width/height to guarantee Chromium GPU filter compilation
      svg.setAttribute('style', 'position: fixed; top: -9999px; left: -9999px; width: 100px; height: 100px; pointer-events: none;');
      svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = `
        <defs>
          <filter id="gooey-nav-filter" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="
              1 0 0 0 0  
              0 1 0 0 0  
              0 0 1 0 0  
              0 0 0 28 -11" result="goo" />
          </filter>
        </defs>
      `;
      document.body.prepend(svg);
    }
  }

  initDOM() {
    this.nav.style.position = 'relative';

    this.track = document.createElement('div');
    this.track.className = 'gooey-filter-layer';

    // The primary liquid morphing pill
    this.pill = document.createElement('div');
    this.pill.className = 'gooey-pill';
    this.track.appendChild(this.pill);

    // Satellites / breakaway droplets
    this.leadDrop = document.createElement('div');
    this.leadDrop.className = 'gooey-droplet gooey-droplet-lead';
    this.track.appendChild(this.leadDrop);

    this.midDrop = document.createElement('div');
    this.midDrop.className = 'gooey-droplet gooey-droplet-mid';
    this.track.appendChild(this.midDrop);

    this.tailDrop = document.createElement('div');
    this.tailDrop.className = 'gooey-droplet gooey-droplet-tail';
    this.track.appendChild(this.tailDrop);

    this.nav.prepend(this.track);
  }

  positionPill(targetItem, animate = true) {
    if (!targetItem) return;

    const navRect = this.nav.getBoundingClientRect();
    const itemRect = targetItem.getBoundingClientRect();

    const targetX = itemRect.left - navRect.left;
    const targetY = itemRect.top - navRect.top;
    const targetW = itemRect.width;
    const targetH = itemRect.height;

    const currentX = this.currentPosition ? this.currentPosition.x : targetX;
    const currentW = this.currentPosition ? this.currentPosition.w : targetW;
    const distance = targetX - currentX;

    // Immediately update active text contrast
    this.items.forEach(item => {
      if (item === targetItem) {
        item.classList.add('goo-active-text');
      } else {
        item.classList.remove('goo-active-text');
      }
    });

    if (!animate) {
      this.pill.style.transition = 'none';
      this.pill.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
      this.pill.style.width = `${targetW}px`;
      this.pill.style.height = `${targetH}px`;
      this.currentPosition = { x: targetX, y: targetY, w: targetW, h: targetH };
      return;
    }

    const isMovingRight = distance > 0;
    const absDist = Math.abs(distance);

    if (absDist > 25) {
      // 1. STAGGERED BREAK-OFF: Shoot the lead droplet out FIRST
      const centerY = targetY + (targetH / 2);
      this.fireBreakawayDroplet(this.leadDrop, 12, currentX, currentW, targetX, targetW, centerY, isMovingRight, 0, 320);
      this.fireBreakawayDroplet(this.midDrop, 8, currentX, currentW, targetX, targetW, centerY + 3, isMovingRight, 40, 340);
      this.fireBreakawayDroplet(this.tailDrop, 6, currentX, currentW, targetX, targetW, centerY - 2, isMovingRight, 80, 300);

      // 2. Pill stretches elastically at origin first, creating a pulling neck towards the droplet
      const stretchScale = Math.min(1.35, 1 + (absDist / 300));
      const origin = isMovingRight ? 'left center' : 'right center';
      this.pill.style.transformOrigin = origin;
      this.pill.style.transition = 'transform 0.14s ease-out, width 0.14s ease-out';
      this.pill.style.transform = `translate3d(${currentX}px, ${targetY}px, 0) scaleX(${stretchScale})`;

      // 3. Pill glides rapidly over to target after the droplets break away
      setTimeout(() => {
        this.pill.style.transition = 'transform 0.32s cubic-bezier(0.2, 0.9, 0.3, 1.2), width 0.3s cubic-bezier(0.2, 0.9, 0.3, 1.15)';
        this.pill.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) scaleX(1)`;
        this.pill.style.width = `${targetW}px`;
        this.pill.style.height = `${targetH}px`;

        // 4. Liquid squash and wobble on arrival
        setTimeout(() => {
          this.pill.classList.add('is-settling');
          setTimeout(() => this.pill.classList.remove('is-settling'), 360);
        }, 220);
      }, 70);
    } else {
      // Small shift
      this.pill.style.transition = 'transform 0.25s ease-out, width 0.25s ease-out';
      this.pill.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
      this.pill.style.width = `${targetW}px`;
      this.pill.style.height = `${targetH}px`;
    }

    this.currentPosition = { x: targetX, y: targetY, w: targetW, h: targetH };
  }

  fireBreakawayDroplet(drop, radius, startX, startW, targetX, targetW, centerY, isMovingRight, delay, duration) {
    setTimeout(() => {
      drop.style.transition = 'none';
      drop.style.opacity = '1';

      // Start position: INSIDE the leading edge of the origin pill
      // (This guarantees the SVG filter fuses them together into a liquid neck)
      const spawnX = isMovingRight ? (startX + startW - radius * 1.5) : (startX + (radius * 0.5));
      const spawnY = centerY - radius;
      drop.style.transform = `translate3d(${spawnX}px, ${spawnY}px, 0) scale(1)`;

      void drop.offsetWidth; // Force synchronous reflow

      // Detach, break surface tension neck, snap off and shoot across
      drop.style.transition = `transform ${duration}ms cubic-bezier(0.15, 0.85, 0.25, 1), opacity ${duration}ms ease-out`;

      const destX = targetX + (targetW / 2) - radius;
      drop.style.transform = `translate3d(${destX}px, ${spawnY}px, 0) scale(0.9)`;

      // Absorb into landing pill
      setTimeout(() => {
        drop.style.opacity = '0';
      }, duration - 80);
    }, delay);
  }

  bindEvents() {
    this.items.forEach(item => {
      // Hover preview
      item.addEventListener('mouseenter', () => {
        this.positionPill(item, true);
      });

      // Click to pick item with visible liquid flow before navigation
      item.addEventListener('click', (e) => {
        const href = item.getAttribute('href');
        const currentPath = window.location.pathname.split('/').pop() || 'index.html';

        this.activeItem = item;
        this.items.forEach(i => i.classList.remove(this.options.activeClass));
        item.classList.add(this.options.activeClass);
        this.positionPill(item, true);

        // If link navigates to another page, delay navigation so user SEES the liquid flow!
        if (href && !href.startsWith('#') && href !== currentPath) {
          e.preventDefault();
          setTimeout(() => {
            window.location.href = href;
          }, 260);
        }
      });
    });

    // On mouse leave, flow liquid back to permanent active page item
    this.nav.addEventListener('mouseleave', () => {
      this.positionPill(this.activeItem, true);
    });

    window.addEventListener('resize', () => {
      this.positionPill(this.activeItem, false);
    });
  }
}

// Auto-initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  const headerNav = document.querySelector('.header .nav-menu');
  if (headerNav) {
    window.mainGooeyNav = new GooeyNav(headerNav);
  }
});
