/**
 * StyleCut by Scissors - Shared Application Utilities & UI Logic
 */

const PAGE_CACHE = new Map();
const LOADED_INLINE_HASHES = new Set();
const SHARED_CSS_FILES = new Set([
  'base.css',
  'layout.css',
  'components.css',
  'pages.css',
  'account-dropdown.css',
  'gooey-nav.css'
]);

function getCleanFileName(pathname) {
  return (pathname || 'index.html').split('?')[0].split('#')[0].split('/').pop().toLowerCase() || 'index.html';
}

function resolveInternalPageUrl(anchor) {
  if (!anchor) return null;
  if (anchor.target && anchor.target !== '_self') return null;
  if (anchor.hasAttribute('download')) return null;

  const rawHref = anchor.getAttribute('href');
  if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:') || rawHref.startsWith('javascript:')) {
    return null;
  }

  let url;
  try {
    url = new URL(anchor.href, window.location.href);
  } catch (_) {
    return null;
  }
  if (url.origin !== window.location.origin) return null;
  const isSameDocument = url.pathname === window.location.pathname && url.search === window.location.search;
  if (isSameDocument && url.hash) return null;
  if (!getCleanFileName(url.pathname).endsWith('.html')) return null;
  return url;
}

function prefetchPageHtml(url) {
  if (!url) return;
  const cacheKey = url.pathname;
  if (PAGE_CACHE.has(cacheKey)) return;
  if (getCleanFileName(url.pathname) === 'admin.html') return;
  if (navigator.connection && navigator.connection.saveData) return;

  PAGE_CACHE.set(cacheKey, fetch(url.pathname, { credentials: 'same-origin' })
    .then(res => (res.ok ? res.text() : null))
    .catch(() => {
      PAGE_CACHE.delete(cacheKey);
      return null;
    }));
}

async function fetchPageHtml(url) {
  const cacheKey = url.pathname;
  if (PAGE_CACHE.has(cacheKey)) {
    const cached = await PAGE_CACHE.get(cacheKey);
    if (cached) return cached;
    PAGE_CACHE.delete(cacheKey);
  }
  const res = await fetch(url.href, { credentials: 'same-origin' });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const text = await res.text();
  PAGE_CACHE.set(cacheKey, Promise.resolve(text));
  return text;
}

function syncPageStylesheets(targetDoc) {
  const targetLinks = Array.from(targetDoc.querySelectorAll('link[rel="stylesheet"]'));
  const targetPathMap = new Map();

  targetLinks.forEach((lnk) => {
    const hrefAttr = lnk.getAttribute('href');
    if (!hrefAttr) return;
    const absPath = new URL(hrefAttr, window.location.href).pathname;
    targetPathMap.set(absPath, hrefAttr);
  });

  // Disable previous page-specific stylesheets, re-enable target ones
  document.querySelectorAll('head link[rel="stylesheet"]').forEach((lnk) => {
    const hrefAttr = lnk.getAttribute('href');
    if (!hrefAttr) return;
    const absPath = new URL(hrefAttr, window.location.href).pathname;
    const file = getCleanFileName(absPath);
    if (SHARED_CSS_FILES.has(file)) {
      lnk.disabled = false;
      return;
    }
    lnk.disabled = !targetPathMap.has(absPath);
  });

  // Load any missing stylesheet cleanly and await completion before revealing page
  const loadPromises = [];
  targetPathMap.forEach((rawHref, absPath) => {
    const existing = Array.from(document.querySelectorAll('head link[rel="stylesheet"]')).find((l) => {
      const h = l.getAttribute('href');
      return h && new URL(h, window.location.href).pathname === absPath;
    });
    if (!existing) {
      loadPromises.push(new Promise((resolve) => {
        const newLink = document.createElement('link');
        newLink.rel = 'stylesheet';
        newLink.href = rawHref;
        const done = () => resolve();
        newLink.addEventListener('load', done, { once: true });
        newLink.addEventListener('error', done, { once: true });
        setTimeout(done, 1500);
        document.head.appendChild(newLink);
      }));
    }
  });

  return Promise.all(loadPromises);
}

function hashInlineCode(code) {
  let hash = 0;
  for (let i = 0; i < code.length; i++) {
    hash = ((hash << 5) - hash) + code.charCodeAt(i);
    hash |= 0;
  }
  return String(hash);
}

function seedLoadedInitialScripts() {
  if (!window.__scLoadedScriptPaths) {
    window.__scLoadedScriptPaths = new Set();
  }
  document.querySelectorAll('script[src]').forEach((s) => {
    try {
      const absUrl = new URL(s.src, window.location.href);
      window.__scLoadedScriptPaths.add(absUrl.pathname);
    } catch (_) {}
  });
  document.querySelectorAll('script:not([src])').forEach((s) => {
    const code = (s.textContent || '').trim();
    if (code) LOADED_INLINE_HASHES.add(hashInlineCode(code));
  });
}

async function runTargetPageScripts(targetDoc, targetUrl) {
  const targetScripts = Array.from(targetDoc.querySelectorAll('script[src]'));
  const targetScriptPaths = new Set();
  const skipAutoReinit = new Set(['/js/api.js', '/js/app.js', '/js/gooey-nav.js', '/js/three.min.js', '/js/spectral-drape.js']);
  const readyBeforeCount = (window.__scReadyHandlers || []).length;

  for (const s of targetScripts) {
    const rawSrc = s.getAttribute('src');
    if (!rawSrc) continue;
    let absUrl;
    try {
      absUrl = new URL(rawSrc, targetUrl.href);
    } catch (_) {
      continue;
    }

    // Load remote vendor scripts async without blocking soft fade-in
    if (absUrl.origin !== window.location.origin) {
      if (!window.__scLoadedScriptPaths.has(absUrl.href)) {
        window.__scLoadedScriptPaths.add(absUrl.href);
        const extScript = document.createElement('script');
        extScript.src = absUrl.href;
        extScript.defer = true;
        document.body.appendChild(extScript);
      }
      continue;
    }

    targetScriptPaths.add(absUrl.pathname);

    if (!window.__scLoadedScriptPaths.has(absUrl.pathname)) {
      await new Promise((resolve) => {
        const sc = document.createElement('script');
        sc.src = absUrl.pathname + absUrl.search;
        const finish = () => {
          window.__scLoadedScriptPaths.add(absUrl.pathname);
          resolve();
        };
        sc.addEventListener('load', finish, { once: true });
        sc.addEventListener('error', finish, { once: true });
        setTimeout(finish, 3000);
        document.body.appendChild(sc);
      });
    }
  }

  // Evaluate target inline script blocks once cleanly (and tag newly pushed handlers to targetUrl.pathname)
  const inlineScripts = Array.from(targetDoc.querySelectorAll('script:not([src])'));
  for (const s of inlineScripts) {
    const code = (s.textContent || '').trim();
    if (!code) continue;
    const h = hashInlineCode(code);
    if (!LOADED_INLINE_HASHES.has(h)) {
      LOADED_INLINE_HASHES.add(h);
      const countBefore = (window.__scReadyHandlers || []).length;
      try {
        const sc = document.createElement('script');
        sc.textContent = code;
        document.body.appendChild(sc);
        sc.remove();
      } catch (err) {
        console.warn('Soft router inline script warning:', err);
      }
      const handlers = window.__scReadyHandlers || [];
      for (let i = countBefore; i < handlers.length; i++) {
        handlers[i].page = targetUrl.pathname;
      }
    }
  }

  // Run all ready handlers matching target page external scripts OR target inline scripts
  const allHandlers = window.__scReadyHandlers || [];
  const invoked = new Set();

  // 1) Run handlers belonging to newly fetched scripts first
  for (let i = readyBeforeCount; i < allHandlers.length; i++) {
    const entry = allHandlers[i];
    if (invoked.has(entry)) continue;
    invoked.add(entry);
    try {
      entry.fn();
    } catch (err) {
      console.warn('Soft router init error:', err);
    }
  }

  // 2) Run existing loaded page-module handlers needed by the target page
  for (const entry of allHandlers) {
    if (invoked.has(entry)) continue;
    const matchesExternal = entry.key !== '__inline__' && targetScriptPaths.has(entry.key) && !skipAutoReinit.has(entry.key);
    const matchesInline = entry.key === '__inline__' && entry.page === targetUrl.pathname;
    if (matchesExternal || matchesInline) {
      invoked.add(entry);
      try {
        entry.fn();
      } catch (err) {
        console.warn('Soft router re-init error:', err);
      }
    }
  }
}

function syncDynamicOverlays(targetDoc) {
  let slot = document.getElementById('spaOverlaySlot');
  if (!slot) {
    slot = document.createElement('div');
    slot.id = 'spaOverlaySlot';
    document.body.appendChild(slot);
  }
  slot.innerHTML = '';

  // Remove any previously injected page-level modals left in document.body
  document.querySelectorAll('body > #forgotPasswordModal, body > #hairstyleModal, body > #bookingDetailModal').forEach((el) => el.remove());

  // Copy page-specific modal overlays from target body (excluding persistent shared chrome)
  if (targetDoc && targetDoc.body) {
    Array.from(targetDoc.body.children).forEach((child) => {
      const tag = child.tagName;
      if (tag === 'HEADER' || tag === 'MAIN' || tag === 'FOOTER' || tag === 'SCRIPT') return;
      if (child.classList.contains('mobile-menu') || child.id === 'mobileBottomNav' || child.id === 'toastContainer' || child.id === 'globalProfileModal' || child.id === 'spaOverlaySlot') return;
      slot.appendChild(document.importNode(child, true));
    });
  }
}

function syncChromeForRoute(targetPathname) {
  const currentFile = getCleanFileName(targetPathname);

  // 1. Desktop header links
  document.querySelectorAll('.header .nav-menu .nav-link').forEach((link) => {
    const href = getCleanFileName(link.getAttribute('href'));
    link.classList.toggle('active', href === currentFile);
  });

  if (window.mainGooeyNav && typeof window.mainGooeyNav.syncActiveRoute === 'function') {
    window.mainGooeyNav.syncActiveRoute();
  }

  // 2. Mobile drawer links + close drawer
  const mobileMenu = document.querySelector('.mobile-menu');
  const hamburger = document.querySelector('.hamburger');
  if (mobileMenu) {
    mobileMenu.classList.remove('open');
    mobileMenu.querySelectorAll('.nav-link').forEach((link) => {
      const href = getCleanFileName(link.getAttribute('href'));
      link.classList.toggle('active', href === currentFile);
    });
  }
  document.body.classList.remove('mobile-menu-open');
  if (hamburger) hamburger.setAttribute('aria-expanded', 'false');

  // 3. Account dropdowns + profile modal
  closeAllAccountMenus();
  closeProfileDetailsModal();
  renderAuthState();

  // 4. Bottom mobile navigation bar
  const bottomNav = document.getElementById('mobileBottomNav');
  if (bottomNav) {
    bottomNav.querySelectorAll('a.mobile-bottom-item').forEach((item) => {
      const href = getCleanFileName(item.getAttribute('href'));
      item.classList.toggle('active', href === currentFile);
    });
  }
}

let activeSoftNavSeq = 0;

async function navigateSoft(inputUrl, pushHistory = true) {
  const targetUrl = inputUrl instanceof URL ? inputUrl : new URL(inputUrl, window.location.href);
  const currentFile = getCleanFileName(window.location.pathname);
  const targetFile = getCleanFileName(targetUrl.pathname);

  // Admin Console stays an isolated full page with its synchronous guard
  if (currentFile === 'admin.html' || targetFile === 'admin.html') {
    document.documentElement.classList.add('sc-full-fade-out');
    setTimeout(() => {
      window.location.href = targetUrl.href;
    }, 130);
    return;
  }

  const navSeq = ++activeSoftNavSeq;
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mainEl = document.querySelector('main');
  const footerEl = document.querySelector('footer.footer');

  // Stop background loops cleanly before detaching home carousel if active
  if (window.serviceCarousel && typeof window.serviceCarousel.destroy === 'function') {
    window.serviceCarousel.destroy();
  }
  if (window.starBorderEngine && typeof window.starBorderEngine.destroy === 'function') {
    window.starBorderEngine.destroy();
  }
  if (window.bbdCarousel && window.bbdCarousel.autoScrollTimer) {
    clearInterval(window.bbdCarousel.autoScrollTimer);
  }

  if (!prefersReduced) {
    if (mainEl) mainEl.classList.add('sc-soft-fading-out');
    if (footerEl) footerEl.classList.add('sc-soft-fading-out');
  }

  try {
    const waitFade = prefersReduced ? Promise.resolve() : new Promise(r => setTimeout(r, 130));
    const [html] = await Promise.all([fetchPageHtml(targetUrl), waitFade]);
    if (navSeq !== activeSoftNavSeq) return;

    const parser = new DOMParser();
    const targetDoc = parser.parseFromString(html, 'text/html');
    const targetMain = targetDoc.querySelector('main');
    if (!targetMain || !mainEl) {
      window.location.href = targetUrl.href;
      return;
    }

    await syncPageStylesheets(targetDoc);
    if (navSeq !== activeSoftNavSeq) return;

    document.title = targetDoc.title || document.title;

    // Swap <main> cleanly
    const importedMain = document.importNode(targetMain, true);
    mainEl.replaceWith(importedMain);

    // Swap <footer> cleanly so login/booking simplified footers & full home footer match seamlessly
    const targetFooter = targetDoc.querySelector('footer.footer');
    let activeFooter = null;
    if (footerEl && targetFooter) {
      const importedFooter = document.importNode(targetFooter, true);
      footerEl.replaceWith(importedFooter);
      activeFooter = importedFooter;
    }

    syncDynamicOverlays(targetDoc);

    if (pushHistory) {
      history.pushState({ url: targetUrl.href }, '', targetUrl.href);
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
    syncChromeForRoute(targetUrl.pathname);

    if (!prefersReduced) {
      importedMain.classList.add('sc-soft-fade-in');
      if (activeFooter) activeFooter.classList.add('sc-soft-fade-in');
      setTimeout(() => {
        importedMain.classList.remove('sc-soft-fade-in');
        if (activeFooter) activeFooter.classList.remove('sc-soft-fade-in');
      }, 360);
    }

    await runTargetPageScripts(targetDoc, targetUrl);
    if (typeof syncBarberProfileStatuses === 'function') {
      syncBarberProfileStatuses();
    }
    if (typeof initFullWebsiteContentFadeIn === 'function') {
      initFullWebsiteContentFadeIn();
    }
  } catch (err) {
    console.warn('Soft navigation fallback to standard navigation:', err);
    window.location.href = targetUrl.href;
  }
}

window.navigateSoft = navigateSoft;

const FADE_CONTENT_SELECTOR = [
  '.hero-visual',
  '.hero-content',
  '.hero-showcase-pill',
  '.hero-card',
  '.section-header',
  '.filter-bar',
  '.pill-nav-container',
  '.jelly-radio-container',
  '.bbd-offers-section',
  '.circular-carousel-section',
  '.profile-card',
  '.review-card',
  '.hairstyle-card',
  '.chroma-card',
  '#hairstylesGrid > *',
  '.service-card',
  '.sc-hero',
  '.sc-stat-badge',
  '.sc-pillar-box',
  '.sc-section-header',
  '.sc-card',
  '.sc-service-card',
  '.sc-stat-card',
  '.sc-guarantee-card',
  '.sc-faq-item',
  '.ac-hero',
  '.ac-card',
  '.ac-info-card',
  '.ac-form-card',
  '.ac-guarantees-card',
  '.ac-section-header',
  '.ac-faq-item',
  '.stepbox-card',
  '.booking-summary-card',
  '.booking-card',
  '#bookingsList > *',
  '.login-atelier-card',
  '.pane-header-card',
  '.overview-kpi-card',
  '.overview-chart-card',
  '.magic-bento-card',
  '.profit-kpi-card',
  '.profit-hero-card',
  '.admin-data-card',
  '.mgmt-table-card',
  '.mgmt-stat-pill',
  '.report-export-box',
  '.barber-perf-card',
  '.footer-grid > *',
  '.footer-bottom'
].join(', ');

let activeContentObserver = null;
let activeContentMutation = null;

function revealFadeElement(el, delayMs = 0) {
  if (!el || el.dataset.scFadeDone === '1') return;
  el.dataset.scFadeDone = '1';
  if (el._scClearTimer) {
    clearTimeout(el._scClearTimer);
    el._scClearTimer = null;
  }

  el.classList.add('sc-fade-ready');
  if (delayMs > 0) {
    el.style.setProperty('--sc-fade-delay', `${delayMs}ms`);
  } else {
    el.style.removeProperty('--sc-fade-delay');
  }

  requestAnimationFrame(() => {
    el.classList.remove('sc-fade-pending');
    el.classList.add('sc-fade-active');
  });

  const clearClasses = () => {
    el.classList.remove('sc-fade-active', 'sc-fade-ready', 'sc-fade-pending');
    el.style.removeProperty('--sc-fade-delay');
  };
  el._scClearTimer = setTimeout(clearClasses, 920 + delayMs);
}

function resetFadeElementOffscreen(el) {
  if (!el) return;
  const vh = window.innerHeight || 800;
  // Do not hide tall wrapper sections (>85% viewport height) to prevent layout blink
  if (el.offsetHeight > vh * 0.85) return;
  if (el._scClearTimer) {
    clearTimeout(el._scClearTimer);
    el._scClearTimer = null;
  }
  el.dataset.scFadeDone = '0';
  el.classList.remove('sc-fade-active', 'sc-fade-ready');
  el.style.removeProperty('--sc-fade-delay');
  el.classList.add('sc-fade-pending');
}

function scanAndObserveFadeElements(root = document) {
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  const vh = window.innerHeight || 800;
  const candidates = Array.from(root.querySelectorAll(FADE_CONTENT_SELECTOR));
  let aboveFoldIdx = 0;

  candidates.forEach((el) => {
    if (el.dataset.scFadeBound === '1') return;
    if (el.closest('[data-carousel-clone="true"], .mobile-menu, .admin-modal-overlay, .forgot-modal-overlay, .admin-section-pane:not(.active), [style*="display: none"]')) {
      return;
    }

    el.dataset.scFadeBound = '1';
    const rect = el.getBoundingClientRect();

    // Only elements initially within the viewport reveal on load; everything below waits until scrolled
    if (rect.top < vh * 0.92 && rect.bottom > 0) {
      const delay = Math.min((aboveFoldIdx % 6) * 70, 320);
      aboveFoldIdx++;
      el.classList.add('sc-fade-pending');
      requestAnimationFrame(() => revealFadeElement(el, delay));
    } else if (activeContentObserver) {
      el.classList.add('sc-fade-pending');
    } else {
      revealFadeElement(el, 0);
    }

    if (activeContentObserver) {
      activeContentObserver.observe(el);
    }
  });
}

function initFullWebsiteContentFadeIn() {
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  if (activeContentObserver) {
    activeContentObserver.disconnect();
    activeContentObserver = null;
  }
  if (activeContentMutation) {
    activeContentMutation.disconnect();
    activeContentMutation = null;
  }

  if (typeof IntersectionObserver === 'function') {
    activeContentObserver = new IntersectionObserver((entries) => {
      const vh = window.innerHeight || 800;
      let batchIdx = 0;
      entries.forEach((entry) => {
        const el = entry.target;
        if (entry.isIntersecting) {
          if (el.dataset.scFadeDone !== '1') {
            const delay = Math.min(batchIdx * 75, 300);
            batchIdx++;
            revealFadeElement(el, delay);
          }
        } else {
          const rect = entry.boundingClientRect;
          if (rect.bottom < -20 || rect.top > vh + 20) {
            resetFadeElementOffscreen(el);
          }
        }
      });
    }, { threshold: 0.04, rootMargin: '0px 0px -12px 0px' });
  }

  scanAndObserveFadeElements(document);

  // Observe dynamic grids cleanly without triggering DOM scans on hover/class mutations
  const observeRoot = document.querySelector('main') || document.querySelector('.admin-workspace-layout') || document.body;
  if (observeRoot && typeof MutationObserver === 'function') {
    let mutTimer = null;
    activeContentMutation = new MutationObserver(() => {
      clearTimeout(mutTimer);
      mutTimer = setTimeout(() => scanAndObserveFadeElements(document), 60);
    });
    activeContentMutation.observe(observeRoot, { childList: true, subtree: true });
  }

  // When switching Admin Console tabs, reveal newly visible tab cards smoothly
  const adminSidebar = document.querySelector('.admin-sidebar');
  if (adminSidebar && !adminSidebar.dataset.scFadeHooked) {
    adminSidebar.dataset.scFadeHooked = '1';
    adminSidebar.addEventListener('click', (e) => {
      if (e.target.closest('.admin-nav-item')) {
        requestAnimationFrame(() => scanAndObserveFadeElements(document));
      }
    });
  }
}

function initSoftNavigationAndFade() {
  seedLoadedInitialScripts();

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!prefersReduced) {
    document.documentElement.classList.add('sc-initial-fade');
    setTimeout(() => document.documentElement.classList.remove('sc-initial-fade'), 380);
  }

  // Record initial history entry state
  if (!history.state || !history.state.url) {
    try {
      history.replaceState({ url: window.location.href }, '', window.location.href);
    } catch (_) {}
  }

  // Prefetch internal HTML routes on hover/touch for instant 0ms swaps
  const onWarmLink = (e) => {
    const anchor = e.target.closest ? e.target.closest('a[href]') : null;
    const url = resolveInternalPageUrl(anchor);
    if (url) prefetchPageHtml(url);
  };
  document.addEventListener('pointerenter', onWarmLink, true);
  document.addEventListener('touchstart', onWarmLink, { passive: true, capture: true });

  // Intercept internal link clicks for zero-reload soft routing
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const anchor = e.target.closest ? e.target.closest('a[href]') : null;
    const url = resolveInternalPageUrl(anchor);
    if (!url) return;

    e.preventDefault();
    navigateSoft(url, true);
  });

  // Handle browser Back / Forward buttons cleanly without reload
  window.addEventListener('popstate', (e) => {
    const dest = (e.state && e.state.url) ? e.state.url : window.location.href;
    navigateSoft(dest, false);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initSoftNavigationAndFade();
  initNavbar();
  renderAuthState();
  initStickyHeader();
  initMobileBottomNav();
  syncBarberProfileStatuses();
  initFullWebsiteContentFadeIn();
});

async function syncBarberProfileStatuses() {
  const grid = document.querySelector('.profile-cards-grid');
  const cards = document.querySelectorAll('.profile-card[data-barber-id]');
  if (!cards.length || typeof API === 'undefined' || typeof API.get !== 'function') return;
  try {
    const barbers = await API.get('/barbers?includeAll=true');
    if (!Array.isArray(barbers) || !barbers.length) return;
    const byId = new Map(barbers.map((b) => [String(b.id), b]));

    // Append newly added barbers on barbers.html dynamically
    if (grid && getCleanFileName(window.location.pathname) === 'barbers.html') {
      const existingIds = new Set(Array.from(cards).map(c => String(c.getAttribute('data-barber-id'))));
      barbers.forEach((b) => {
        if (existingIds.has(String(b.id))) return;
        const handle = '@' + (b.name || 'stylist').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
        const imgUrl = b.imageUrl || 'assets/images/barber-arjun-profile.jpg';
        const isOff = b.active === false;
        const card = document.createElement('div');
        card.className = 'profile-card';
        card.setAttribute('data-barber-id', b.id);
        card.innerHTML = `
          <div class="profile-card__body">
            <div class="profile-card__tile">
              <img class="profile-card__photo" src="${escapeHtml(imgUrl)}" alt="${escapeHtml(b.name)}" decoding="async">
              <span class="profile-card__sheen"></span>
              <span class="profile-card__holo">
                <span class="profile-card__holo-glow"></span>
                <span class="profile-card__holo-shift"></span>
              </span>
              <span class="profile-card__scrim"></span>
              <div class="profile-card__info">
                <h3 class="profile-card__name">${escapeHtml(b.name)}</h3>
                <p class="profile-card__title">${escapeHtml(b.specialties || 'Master Barber')} • ${b.experienceYears || 3} Years Exp</p>
              </div>
              <span class="profile-card__tile-rim"></span>
            </div>
            <div class="profile-card__footer">
              <div class="profile-card__meta">
                <span class="profile-card__handle">${escapeHtml(handle)}</span>
                <span class="profile-card__status ${isOff ? 'off-duty' : ''}">${isOff ? 'Off Duty' : 'On Duty'}</span>
              </div>
              <a href="${isOff ? 'booking.html' : `booking.html?barberId=${b.id}`}" class="profile-card__contact ${isOff ? 'off-duty' : ''}" aria-label="Book with ${escapeHtml(b.name)}">
                <svg viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                <span>${isOff ? 'Off Duty' : 'Contact'}</span>
              </a>
            </div>
            <span class="profile-card__glare"></span>
            <span class="profile-card__shade"></span>
            <span class="profile-card__rim"></span>
          </div>
        `;
        grid.appendChild(card);
        if (window.ProfileCard && typeof window.ProfileCard === 'function') {
          try { new window.ProfileCard(card); } catch (_) {}
        }
      });
    }

    document.querySelectorAll('.profile-card[data-barber-id]').forEach((card) => {
      const id = card.getAttribute('data-barber-id');
      const b = byId.get(String(id));
      if (!b) return;
      const statusEl = card.querySelector('.profile-card__status');
      const ctaEl = card.querySelector('.profile-card__contact');
      const isOff = b.active === false;
      if (statusEl) {
        statusEl.textContent = isOff ? 'Off Duty' : 'On Duty';
        statusEl.classList.toggle('off-duty', isOff);
      }
      if (ctaEl) {
        ctaEl.classList.toggle('off-duty', isOff);
        const span = ctaEl.querySelector('span');
        if (isOff) {
          if (span) span.textContent = 'Off Duty';
          ctaEl.setAttribute('aria-disabled', 'true');
          ctaEl.dataset.originalHref = ctaEl.getAttribute('href') || '';
          ctaEl.setAttribute('href', 'booking.html');
          ctaEl.title = `${b.name} is currently Off Duty — pick another available stylist`;
        } else {
          if (span) span.textContent = 'Contact';
          ctaEl.removeAttribute('aria-disabled');
          if (ctaEl.dataset.originalHref) {
            ctaEl.setAttribute('href', ctaEl.dataset.originalHref);
          }
        }
      }
    });
  } catch (_) {}
}

function initNavbar() {
  const hamburger = document.querySelector('.hamburger');
  let mobileMenu = document.querySelector('.mobile-menu');
  const currentFile = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const isAdmin = typeof API !== 'undefined' && typeof API.isAuthorizedAdmin === 'function' && API.isAuthorizedAdmin();

  // Ensure every page with a hamburger has a consistent mobile drawer
  if (hamburger && !mobileMenu) {
    mobileMenu = document.createElement('div');
    mobileMenu.className = 'mobile-menu';
    mobileMenu.setAttribute('role', 'dialog');
    mobileMenu.setAttribute('aria-modal', 'true');
    mobileMenu.setAttribute('aria-label', 'Mobile Navigation');
    mobileMenu.innerHTML = `
      <a href="index.html" class="nav-link${currentFile === 'index.html' || currentFile === '' ? ' active' : ''}">HOME</a>
      <a href="hairstyles.html" class="nav-link${currentFile === 'hairstyles.html' ? ' active' : ''}">HAIRSTYLES</a>
      <a href="services.html" class="nav-link${currentFile === 'services.html' ? ' active' : ''}">SERVICES</a>
      <a href="barbers.html" class="nav-link${currentFile === 'barbers.html' ? ' active' : ''}">BARBERS</a>
      <a href="contact.html" class="nav-link${currentFile === 'contact.html' ? ' active' : ''}">ABOUT &amp; CONTACT</a>
      <a href="my-bookings.html" class="nav-link${currentFile === 'my-bookings.html' ? ' active' : ''}">My Bookings</a>
      ${isAdmin ? `<a href="admin.html" class="nav-link${currentFile === 'admin.html' ? ' active' : ''}">ADMIN CONSOLE</a>` : ''}
      <a href="booking.html" class="btn btn-primary">Book Appointment</a>
    `;
    const header = document.querySelector('.header');
    if (header && header.parentNode) {
      header.parentNode.insertBefore(mobileMenu, header.nextSibling);
    } else {
      document.body.prepend(mobileMenu);
    }
  } else if (mobileMenu) {
    // Keep admin link hidden in mobile drawer unless authorized admin
    const adminLink = mobileMenu.querySelector('a[href="admin.html"]');
    if (adminLink && !isAdmin) {
      adminLink.remove();
    }
  }

  if (hamburger && mobileMenu) {
    const closeDrawer = () => {
      mobileMenu.classList.remove('open');
      document.body.classList.remove('mobile-menu-open');
      hamburger.setAttribute('aria-expanded', 'false');
    };

    hamburger.setAttribute('aria-expanded', 'false');
    hamburger.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !mobileMenu.classList.contains('open');
      if (willOpen) {
        closeAllAccountMenus();
        mobileMenu.classList.add('open');
        document.body.classList.add('mobile-menu-open');
        hamburger.setAttribute('aria-expanded', 'true');
      } else {
        closeDrawer();
      }
    });

    // Close on navigation click inside drawer
    mobileMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', closeDrawer);
    });

    // Close on outside click or Escape key
    document.addEventListener('click', (e) => {
      if (!hamburger.contains(e.target) && !mobileMenu.contains(e.target) && mobileMenu.classList.contains('open')) {
        closeDrawer();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileMenu.classList.contains('open')) {
        closeDrawer();
      }
    });
  }
}

function initMobileBottomNav() {
  if (document.getElementById('mobileBottomNav')) return;
  const currentFile = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const isAdminPage = currentFile === 'admin.html';
  const user = typeof API !== 'undefined' && typeof API.getCurrentUser === 'function' ? API.getCurrentUser() : null;
  const isAuthorizedAdmin = typeof API !== 'undefined' && typeof API.isAuthorizedAdmin === 'function' && API.isAuthorizedAdmin();

  const nav = document.createElement('nav');
  nav.id = 'mobileBottomNav';
  nav.className = 'mobile-bottom-nav';
  nav.setAttribute('aria-label', 'Mobile App Navigation');

  if (isAdminPage) {
    nav.innerHTML = `
      <button type="button" class="mobile-bottom-item active" data-admin-bottom="viewOverview" onclick="adminBottomAction('viewOverview', this)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
        <span>Overview</span>
      </button>
      <button type="button" class="mobile-bottom-item" data-admin-bottom="viewCustomers" onclick="adminBottomAction('viewCustomers', this)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle></svg>
        <span>Customers</span>
      </button>
      <button type="button" class="mobile-bottom-item primary-cta" onclick="if (typeof openWalkinCustomerModal === 'function') openWalkinCustomerModal();">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
        <span>Walk-In</span>
      </button>
      <button type="button" class="mobile-bottom-item" data-admin-bottom="viewDailyIncome" onclick="adminBottomAction('viewDailyIncome', this)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
        <span>Income</span>
      </button>
      <button type="button" class="mobile-bottom-item" onclick="const sb = document.querySelector('.admin-sidebar'); if (sb) { sb.classList.remove('collapsed'); sb.scrollIntoView({ behavior: 'smooth' }); }">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
        <span>Sections</span>
      </button>
    `;
  } else {
    const accountHref = isAuthorizedAdmin ? 'admin.html' : (user ? 'my-bookings.html' : 'login.html');
    const accountLabel = isAuthorizedAdmin ? 'Admin' : (user ? 'Bookings' : 'Sign In');
    nav.innerHTML = `
      <a href="index.html" class="mobile-bottom-item${currentFile === 'index.html' || currentFile === '' ? ' active' : ''}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
        <span>Home</span>
      </a>
      <a href="hairstyles.html" class="mobile-bottom-item${currentFile === 'hairstyles.html' ? ' active' : ''}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="6" cy="6" r="3"></circle><circle cx="6" cy="18" r="3"></circle><line x1="20" y1="4" x2="8.12" y2="15.88"></line><line x1="14.47" y1="14.48" x2="20" y2="20"></line><line x1="8.12" y1="8.12" x2="12" y2="12"></line></svg>
        <span>Styles</span>
      </a>
      <a href="booking.html" class="mobile-bottom-item primary-cta${currentFile === 'booking.html' ? ' active' : ''}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
        <span>Book</span>
      </a>
      <a href="services.html" class="mobile-bottom-item${currentFile === 'services.html' ? ' active' : ''}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
        <span>Services</span>
      </a>
      <a href="${accountHref}" class="mobile-bottom-item${currentFile === accountHref ? ' active' : ''}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
        <span>${accountLabel}</span>
      </a>
    `;
  }

  document.body.appendChild(nav);
}

function adminBottomAction(targetId, btnEl) {
  if (typeof switchAdminTab === 'function') {
    switchAdminTab(targetId);
  } else {
    const navBtn = document.querySelector(`.admin-nav-item[data-target="${targetId}"]`);
    if (navBtn) navBtn.click();
  }
  document.querySelectorAll('#mobileBottomNav .mobile-bottom-item').forEach(b => b.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function initStickyHeader() {
  const header = document.querySelector('.header');
  if (!header) return;
  let wasScrolled = window.scrollY > 20;
  header.classList.toggle('scrolled', wasScrolled);

  let rafPending = false;
  window.addEventListener('scroll', () => {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      const isScrolled = (window.scrollY || window.pageYOffset || 0) > 20;
      if (isScrolled !== wasScrolled) {
        wasScrolled = isScrolled;
        header.classList.toggle('scrolled', isScrolled);
      }
    });
  }, { passive: true });
}

function renderAuthState() {
  const user = API.getCurrentUser();
  const authContainers = document.querySelectorAll('.nav-auth-state');

  authContainers.forEach(container => {
    if (user) {
      const isAdmin = typeof API.isAuthorizedAdmin === 'function'
        ? API.isAuthorizedAdmin()
        : (user.email && user.email.trim().toLowerCase() === 'admin123@gmail.com' &&
            (user.role === 'ROLE_ADMIN' || (user.roles && user.roles.includes('ROLE_ADMIN'))));
      const rawName = user.fullName || user.email || 'Client';
      const nameParts = rawName.trim().split(/\s+/);
      const firstName = nameParts[0] || 'Client';
      let initials = 'C';
      if (nameParts.length >= 2) {
        initials = (nameParts[0][0] + nameParts[1][0]).toUpperCase();
      } else if (nameParts[0]) {
        initials = nameParts[0].slice(0, 2).toUpperCase();
      }
      const roleName = isAdmin ? 'Admin' : 'VIP Member';

      container.innerHTML = `
        <div class="account-menu-wrapper">
          <button type="button" class="account-logo-btn" onclick="toggleAccountMenu(event)" aria-expanded="false" aria-label="Account Menu">
            <span class="account-avatar-circle" title="${escapeHtml(rawName)}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
            </span>
            <span class="account-name-label">${escapeHtml(firstName)}</span>
            <svg class="account-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </button>

          <!-- Account Dropdown Menu -->
          <div class="account-dropdown-menu">
            <div class="account-dropdown-header">
              <div class="account-dropdown-avatar">${escapeHtml(initials)}</div>
              <div class="account-dropdown-user-info">
                <div class="account-user-name">${escapeHtml(rawName)}</div>
                <div class="account-user-email">${escapeHtml(user.email || user.phone || '')}</div>
                <span class="account-role-tag">${escapeHtml(roleName)}</span>
              </div>
            </div>

            <div class="account-dropdown-divider"></div>

            <div class="account-dropdown-links">
              <!-- Profile Detail -->
              <button type="button" class="account-menu-item" onclick="openProfileDetailsModal(event)">
                <span class="account-item-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                </span>
                <span class="account-item-label">
                  <strong>Profile Details</strong>
                  <small>View personal &amp; contact info</small>
                </span>
                <span class="account-item-arrow">&rarr;</span>
              </button>

              <!-- Booking Detail -->
              <a href="my-bookings.html" class="account-menu-item">
                <span class="account-item-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                </span>
                <span class="account-item-label">
                  <strong>Booking Details</strong>
                  <small>Upcoming visits &amp; history</small>
                </span>
                <span class="account-item-arrow">&rarr;</span>
              </a>

              <!-- Book Appointment -->
              <a href="booking.html" class="account-menu-item">
                <span class="account-item-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="6" cy="6" r="3"></circle><circle cx="6" cy="18" r="3"></circle><line x1="20" y1="4" x2="8.12" y2="15.88"></line><line x1="14.47" y1="14.48" x2="20" y2="20"></line><line x1="8.12" y1="8.12" x2="12" y2="12"></line></svg>
                </span>
                <span class="account-item-label">
                  <strong>Book Appointment</strong>
                  <small>Reserve next haircut</small>
                </span>
                <span class="account-item-arrow">&rarr;</span>
              </a>

              ${isAdmin ? `
              <!-- Admin Dashboard -->
              <a href="admin.html" class="account-menu-item">
                <span class="account-item-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                </span>
                <span class="account-item-label">
                  <strong>Admin Dashboard</strong>
                  <small>Manage salon &amp; stylers</small>
                </span>
                <span class="account-item-arrow">&rarr;</span>
              </a>` : ''}
            </div>

            <div class="account-dropdown-divider"></div>

            <!-- Logout -->
            <div class="account-dropdown-footer">
              <button type="button" class="account-logout-btn" onclick="handleLogout()">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                  <polyline points="16 17 21 12 16 7"></polyline>
                  <line x1="21" y1="12" x2="9" y2="12"></line>
                </svg>
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      `;
    } else {
      container.innerHTML = `
        <div class="account-menu-wrapper">
          <button type="button" class="account-logo-btn" onclick="toggleAccountMenu(event)" aria-expanded="false" aria-label="Account Menu">
            <span class="account-avatar-circle guest">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
            </span>
            <span class="account-name-label">Account</span>
            <svg class="account-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </button>

          <!-- Account Dropdown Menu for Guest -->
          <div class="account-dropdown-menu">
            <div class="account-dropdown-header">
              <div class="account-dropdown-avatar" style="background:#141418; border-color:#27272A; color:#A1A1AA;">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
              </div>
              <div class="account-dropdown-user-info">
                <div class="account-user-name">Welcome to StyleCut</div>
                <div class="account-user-email">Atelier Grooming Access</div>
              </div>
            </div>

            <div class="account-dropdown-divider"></div>

            <div class="account-dropdown-links">
              <!-- Login -->
              <a href="login.html" class="account-menu-item">
                <span class="account-item-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path><polyline points="10 17 15 12 10 7"></polyline><line x1="15" y1="12" x2="3" y2="12"></line></svg>
                </span>
                <span class="account-item-label">
                  <strong>Login</strong>
                  <small>Sign in to your account</small>
                </span>
                <span class="account-item-arrow">&rarr;</span>
              </a>

              <!-- Create Account -->
              <a href="register.html" class="account-menu-item">
                <span class="account-item-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="8.5" cy="7" r="4"></circle><line x1="20" y1="8" x2="20" y2="14"></line><line x1="23" y1="11" x2="17" y2="11"></line></svg>
                </span>
                <span class="account-item-label">
                  <strong>Create Account</strong>
                  <small>Join StyleCut Atelier</small>
                </span>
                <span class="account-item-arrow">&rarr;</span>
              </a>

              <!-- Book Appointment -->
              <a href="booking.html" class="account-menu-item">
                <span class="account-item-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                </span>
                <span class="account-item-label">
                  <strong>Book Appointment</strong>
                  <small>Quick appointment reservation</small>
                </span>
                <span class="account-item-arrow">&rarr;</span>
              </a>
            </div>
          </div>
        </div>
      `;
    }
  });
}

function toggleAccountMenu(event) {
  if (event) {
    event.stopPropagation();
  }
  const btn = event ? event.currentTarget : document.querySelector('.account-logo-btn');
  const wrapper = btn ? btn.closest('.account-menu-wrapper') : null;
  if (!wrapper) return;
  const menu = wrapper.querySelector('.account-dropdown-menu');
  if (!menu) return;

  const isOpen = menu.classList.contains('show');
  closeAllAccountMenus();
  if (!isOpen) {
    menu.classList.add('show');
    btn.classList.add('active');
    btn.setAttribute('aria-expanded', 'true');
  }
}

function closeAllAccountMenus() {
  document.querySelectorAll('.account-dropdown-menu.show').forEach(m => m.classList.remove('show'));
  document.querySelectorAll('.account-logo-btn.active').forEach(b => {
    b.classList.remove('active');
    b.setAttribute('aria-expanded', 'false');
  });
}

function handleLogout() {
  API.logout();
}

function openProfileDetailsModal(event) {
  if (event) {
    event.stopPropagation();
    closeAllAccountMenus();
  }

  const user = API.getCurrentUser() || { fullName: 'Valued Client', email: 'client@example.com', phone: '+91 9876543210', role: 'ROLE_CUSTOMER' };
  const rawName = user.fullName || user.email || 'Client';
  const nameParts = rawName.trim().split(/\s+/);
  let initials = 'C';
  if (nameParts.length >= 2) {
    initials = (nameParts[0][0] + nameParts[1][0]).toUpperCase();
  } else if (nameParts[0]) {
    initials = nameParts[0].slice(0, 2).toUpperCase();
  }
  const isAdmin = typeof API.isAuthorizedAdmin === 'function'
    ? API.isAuthorizedAdmin()
    : (user.email && user.email.trim().toLowerCase() === 'admin123@gmail.com' &&
        (user.role === 'ROLE_ADMIN' || (user.roles && user.roles.includes('ROLE_ADMIN'))));
  const tierName = isAdmin ? 'Admin Atelier Manager' : 'VIP Atelier Member';

  let modalOverlay = document.getElementById('globalProfileModal');
  if (!modalOverlay) {
    modalOverlay = document.createElement('div');
    modalOverlay.id = 'globalProfileModal';
    modalOverlay.className = 'profile-modal-overlay';
    document.body.appendChild(modalOverlay);
  }

  modalOverlay.innerHTML = `
    <div class="profile-modal-card" onclick="event.stopPropagation()">
      <button type="button" class="profile-modal-close" onclick="closeProfileDetailsModal()" aria-label="Close Profile">&times;</button>
      
      <div class="profile-modal-hero">
        <div class="profile-modal-avatar-lg">${escapeHtml(initials)}</div>
        <h2 class="profile-modal-name">${escapeHtml(rawName)}</h2>
        <span class="profile-modal-tier-badge">✨ ${escapeHtml(tierName)}</span>
      </div>

      <div class="profile-detail-grid">
        <div class="profile-detail-row">
          <span class="profile-detail-label">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
            Full Name
          </span>
          <span class="profile-detail-val">${escapeHtml(rawName)}</span>
        </div>

        <div class="profile-detail-row">
          <span class="profile-detail-label">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
            Email Address
          </span>
          <span class="profile-detail-val">${escapeHtml(user.email || 'Not provided')}</span>
        </div>

        <div class="profile-detail-row">
          <span class="profile-detail-label">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
            Mobile (WhatsApp)
          </span>
          <span class="profile-detail-val">${escapeHtml(user.phone || '+91 9876543210')}</span>
        </div>

        <div class="profile-detail-row">
          <span class="profile-detail-label">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
            Account Status
          </span>
          <span class="profile-detail-val" style="color:#4ADE80;">Active &bull; Verified</span>
        </div>
      </div>

      <div class="profile-modal-actions">
        <a href="my-bookings.html" class="profile-modal-btn-primary">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
          <span>View Booking Details</span>
        </a>
        <button type="button" class="profile-modal-btn-secondary" onclick="closeProfileDetailsModal()">Close</button>
      </div>
    </div>
  `;

  modalOverlay.onclick = (e) => {
    if (e.target === modalOverlay) closeProfileDetailsModal();
  };

  requestAnimationFrame(() => {
    modalOverlay.classList.add('active');
  });
}

function closeProfileDetailsModal() {
  const modal = document.getElementById('globalProfileModal');
  if (modal) {
    modal.classList.remove('active');
    setTimeout(() => {
      if (!modal.classList.contains('active')) {
        modal.remove();
      }
    }, 250);
  }
}

// Global outside click and ESC key listeners
document.addEventListener('click', (e) => {
  if (!e.target.closest('.account-menu-wrapper')) {
    closeAllAccountMenus();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeAllAccountMenus();
    closeProfileDetailsModal();
  }
});


function showToast(message, type = 'info') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `
    <span>${escapeHtml(message)}</span>
    <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    if (toast.parentElement) {
      toast.remove();
    }
  }, 4000);
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
