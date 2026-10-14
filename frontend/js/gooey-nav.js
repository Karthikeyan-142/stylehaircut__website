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
      dropletCount: options.dropletCount || 3,
      pillColor: options.pillColor || '#000000',
      activeClass: options.activeClass || 'active',
      ...options
    };

    this.items = Array.from(this.nav.querySelectorAll('a, .gooey-item'));
    if (this.items.length === 0) return;

    this.activeItem = this.findActiveItem();
    this.currentPosition = null;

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
      svg.setAttribute('style', 'position: absolute; width: 0; height: 0; pointer-events: none; overflow: hidden;');
      svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = `
        <defs>
          <filter id="gooey-nav-filter" x="-30%" y="-40%" width="160%" height="180%" color-interpolation-filters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6.5" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="
              1 0 0 0 0  
              0 1 0 0 0  
              0 0 1 0 0  
              0 0 0 24 -9.5" result="goo" />
            <feBlend in="SourceGraphic" in2="goo" />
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

    // Satellites / breakaway droplets that detach during transit
    this.droplets = [];
    for (let i = 0; i < this.options.dropletCount; i++) {
      const drop = document.createElement('div');
      drop.className = `gooey-droplet gooey-droplet-${i + 1}`;
      this.track.appendChild(drop);
      this.droplets.push(drop);
    }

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

    // Update active text highlight immediately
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

    // Trigger Break-off Liquid Droplets if crossing significant distance
    if (Math.abs(distance) > 28) {
      this.releaseGooDroplets(currentX, currentW, targetX, targetW, targetY + (targetH / 2), distance);
    }

    // Morph and stretch pill towards destination
    const stretchRatio = Math.min(1.28, 1 + (Math.abs(distance) / 380));
    const origin = distance > 0 ? 'left center' : 'right center';
    this.pill.style.transformOrigin = origin;

    this.pill.style.transition = 'transform 0.44s cubic-bezier(0.24, 1, 0.36, 1.15), width 0.38s cubic-bezier(0.24, 1, 0.36, 1.12)';
    this.pill.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) scaleX(${stretchRatio})`;
    this.pill.style.width = `${targetW}px`;
    this.pill.style.height = `${targetH}px`;

    // Snap back from stretch to exact dimensions with liquid settle
    setTimeout(() => {
      this.pill.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) scaleX(1)`;
      this.pill.classList.add('is-settling');
      setTimeout(() => this.pill.classList.remove('is-settling'), 350);
    }, 240);

    this.currentPosition = { x: targetX, y: targetY, w: targetW, h: targetH };
  }

  releaseGooDroplets(startX, startW, targetX, targetW, centerY, distance) {
    const isMovingRight = distance > 0;
    const destCenterX = targetX + (targetW / 2);

    this.droplets.forEach((drop, idx) => {
      const dropRadius = [12, 8, 5][idx] || 7;
      const delay = idx * 45;
      const duration = 320 + (idx * 50);

      setTimeout(() => {
        drop.style.transition = 'none';
        drop.style.opacity = '1';

        // Spawn initially inside the leading edge of the active pill
        // (This causes the SVG goo filter to fuse them into a single liquid body)
        const spawnX = isMovingRight ? (startX + startW - dropRadius * 1.5) : (startX + (dropRadius * 0.5));
        const spawnY = centerY - dropRadius;

        drop.style.transform = `translate3d(${spawnX}px, ${spawnY}px, 0) scale(1)`;

        // Force reflow so subsequent transition kicks in smoothly
        void drop.offsetWidth;

        // Break away, stretch liquid bridge, snap, and fly ahead to destination
        drop.style.transition = `transform ${duration}ms cubic-bezier(0.18, 0.85, 0.25, 1), opacity ${duration}ms ease-out`;

        // Small vertical arc/wobble for fluid realism
        const arcY = spawnY + ((idx % 2 === 0 ? -1 : 1) * (4 + idx * 2));
        const finalX = destCenterX - dropRadius + ((idx - 1) * 6);

        drop.style.transform = `translate3d(${finalX}px, ${arcY}px, 0) scale(${0.9 - idx * 0.15})`;

        // Fade droplet as it merges cleanly into the landing pill
        setTimeout(() => {
          drop.style.opacity = '0';
        }, duration - 70);
      }, delay);
    });
  }

  bindEvents() {
    this.items.forEach(item => {
      item.addEventListener('mouseenter', () => {
        this.positionPill(item, true);
      });

      item.addEventListener('click', () => {
        this.activeItem = item;
        this.items.forEach(i => i.classList.remove(this.options.activeClass));
        item.classList.add(this.options.activeClass);
        this.positionPill(item, true);
      });
    });

    this.nav.addEventListener('mouseleave', () => {
      // Liquid flows back to the permanent active page item
      this.positionPill(this.activeItem, true);
    });

    window.addEventListener('resize', () => {
      this.positionPill(this.activeItem, false);
    });
  }
}

// Auto-initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize on main header navigation menu
  const headerNav = document.querySelector('.header .nav-menu');
  if (headerNav) {
    window.mainGooeyNav = new GooeyNav(headerNav, {
      dropletCount: 3
    });
  }

  // 2. Initialize on all standalone .gooey-bar components
  document.querySelectorAll('.gooey-bar, [data-gooey-nav]').forEach(el => {
    // Avoid double initializing header nav if it also had the attribute
    if (el === headerNav) return;
    new GooeyNav(el, {
      dropletCount: 3
    });
  });
});
