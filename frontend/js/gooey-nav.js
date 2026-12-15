/**
 * StyleCut by Scissors - Smooth Fluid Navigation Engine
 * Liquid active pill that glides smoothly with elastic squash-and-stretch physics
 * Strict Monochrome Black-and-White Design
 */

class FluidGooeyNav {
  constructor(navElement) {
    this.nav = typeof navElement === 'string' ? document.querySelector(navElement) : navElement;
    if (!this.nav) return;

    this.items = Array.from(this.nav.querySelectorAll('.nav-link'));
    if (this.items.length === 0) return;

    this.activeItem = this.findActiveItem();
    this.pill = null;
    this.currentPosition = null;

    this.initDOM();
    this.bindEvents();

    // Initial positioning after layout is stable
    requestAnimationFrame(() => {
      this.positionPill(this.activeItem, false);
      this.nav.classList.add('gooey-ready');
    });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        this.positionPill(this.activeItem, false);
      });
    }
  }

  syncActiveRoute() {
    this.items = Array.from(this.nav.querySelectorAll('.nav-link'));
    this.activeItem = this.findActiveItem();
    if (this.activeItem) {
      this.positionPill(this.activeItem, true);
    } else {
      if (this.pill) this.pill.style.opacity = '0';
      this.items.forEach(i => {
        i.classList.remove('active');
        i.style.color = '';
      });
    }
  }

  findActiveItem() {
    const rawPath = window.location.pathname.split('/').pop() || 'index.html';
    const cleanPath = rawPath.split('?')[0].split('#')[0] || 'index.html';

    // 1. Match exact href
    let matched = this.items.find(item => {
      const href = item.getAttribute('href');
      if (!href) return false;
      const cleanHref = href.split('?')[0].split('#')[0];
      return cleanHref === cleanPath || (cleanPath === '' && cleanHref === 'index.html');
    });

    // 2. Fallback to existing .active class
    if (!matched) {
      matched = this.nav.querySelector('.nav-link.active');
    }

    // 3. Fallback to first item if on homepage
    if (!matched && (cleanPath === '' || cleanPath === 'index.html')) {
      matched = this.items[0];
    }

    return matched;
  }

  initDOM() {
    // Check if pill already exists
    this.pill = this.nav.querySelector('.gooey-pill');
    if (!this.pill) {
      this.pill = document.createElement('div');
      this.pill.className = 'gooey-pill';
      this.nav.appendChild(this.pill);
    }
  }

  positionPill(targetItem, animate = true) {
    if (!targetItem || !this.pill) {
      if (this.pill) this.pill.style.opacity = '0';
      return;
    }

    const navRect = this.nav.getBoundingClientRect();
    const itemRect = targetItem.getBoundingClientRect();

    if (navRect.width === 0 || itemRect.width === 0) return;

    const targetX = itemRect.left - navRect.left;
    const targetW = itemRect.width;

    const currentX = this.currentPosition ? this.currentPosition.x : targetX;
    const distance = targetX - currentX;

    // Update text styling for high contrast
    this.items.forEach(item => {
      if (item === targetItem) {
        item.classList.add('active');
        item.style.color = '#FFFFFF';
      } else {
        item.classList.remove('active');
        item.style.color = '';
      }
    });

    this.pill.style.opacity = '1';

    if (!animate) {
      this.pill.style.transition = 'none';
      this.pill.style.transform = `translate3d(${targetX}px, 0, 0)`;
      this.pill.style.width = `${targetW}px`;
      this.currentPosition = { x: targetX, w: targetW };
      return;
    }

    // Liquid Squash & Stretch
    const isMovingRight = distance > 0;
    const stretchAmount = Math.min(1.25, 1 + (Math.abs(distance) / 380));

    this.pill.classList.remove('stretch-right', 'stretch-left');
    this.pill.classList.add(isMovingRight ? 'stretch-right' : 'stretch-left');

    this.pill.style.transition = 'transform 0.14s ease-out, width 0.14s ease-out';
    this.pill.style.transform = `translate3d(${currentX}px, 0, 0) scaleX(${stretchAmount})`;

    setTimeout(() => {
      this.pill.style.transition = 'transform 0.32s cubic-bezier(0.25, 1, 0.5, 1), width 0.28s cubic-bezier(0.25, 1, 0.5, 1)';
      this.pill.style.transform = `translate3d(${targetX}px, 0, 0) scaleX(1)`;
      this.pill.style.width = `${targetW}px`;
    }, 50);

    this.currentPosition = { x: targetX, w: targetW };
  }

  bindEvents() {
    this.items.forEach(item => {
      // Hover preview smoothly slides the pill over
      item.addEventListener('mouseenter', () => {
        this.positionPill(item, true);
      });

      // Click immediately updates active item and allows native browser navigation
      item.addEventListener('click', () => {
        this.activeItem = item;
        this.positionPill(item, true);
      });
    });

    // When mouse leaves the navbar, smoothly return the pill to active item
    this.nav.addEventListener('mouseleave', () => {
      if (this.activeItem) {
        this.positionPill(this.activeItem, true);
      } else {
        if (this.pill) this.pill.style.opacity = '0';
        this.items.forEach(i => {
          i.classList.remove('active');
          i.style.color = '';
        });
      }
    });

    window.addEventListener('resize', () => {
      if (this.activeItem) {
        this.positionPill(this.activeItem, false);
      }
    });
  }
}

// Auto-initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  const headerNav = document.querySelector('.header .nav-menu');
  if (headerNav) {
    window.mainGooeyNav = new FluidGooeyNav(headerNav);
  }
});
