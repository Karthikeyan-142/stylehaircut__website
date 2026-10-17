/**
 * StyleCut by Scissors - Hairstyles Gallery Management
 * 15 Completely Unique Hairstyle Images (Zero Repetition)
 * Pill Nav Interactive Category Navigation with Sliding Active Dot
 * Clean Black-and-White Theme
 */

const FALLBACK_HAIRSTYLES = [
  { id: 1, name: "Low Fade", category: "Fade Styles", description: "Subtle temple taper starting softly above ears and neckline with clean razor graduation.", suitableFor: "All hair types, oval/round faces" },
  { id: 2, name: "Mid Fade", category: "Fade Styles", description: "Balanced fade blending midway up the back and sides for a versatile, sharp silhouette.", suitableFor: "Straight or wavy hair, all face shapes" },
  { id: 3, name: "High Fade", category: "Fade Styles", description: "Bold contrast starting high near crown of the head with crisp angular profile.", suitableFor: "Coarse or thick hair, square faces" },
  { id: 4, name: "Skin Fade", category: "Fade Styles", description: "Razor precision cut down to the bare skin on temples and nape with zero-gap foil.", suitableFor: "Athletic/modern profile, versatile" },
  { id: 5, name: "Textured Crop", category: "Short Hair", description: "Short layered point-cut top with natural textured movement and matte clay definition.", suitableFor: "Straight or wavy hair, high forehead" },
  { id: 6, name: "Crew Cut", category: "Classic Styles", description: "Timeless military-inspired cut with slightly longer front and graduated short sides.", suitableFor: "Low maintenance, active lifestyle" },
  { id: 7, name: "Undercut", category: "Short Hair", description: "High-contrast sharp disconnection between clipped sides and longer textured top.", suitableFor: "Medium to long hair top, angular faces" },
  { id: 8, name: "Modern Quiff", category: "Medium Hair", description: "Dynamic volumetric scissor top brushed upward and swept back with natural flow.", suitableFor: "Thick/wavy hair, round or square faces" },
  { id: 9, name: "Pompadour", category: "Medium Hair", description: "High-volume vintage classic styled high over forehead with smooth tapered temples.", suitableFor: "Medium hair, refined gentleman style" },
  { id: 10, name: "Buzz Cut", category: "Short Hair", description: "Ultra-clean uniform length clipped short all around with razor-sharp hairline edges.", suitableFor: "All face shapes, minimal maintenance" },
  { id: 11, name: "Classic Side Part", category: "Classic Styles", description: "Refined executive gentleman's parted taper style with razor-carved side parting.", suitableFor: "Straight/wavy hair, professional setting" },
  { id: 12, name: "Slick Back", category: "Medium Hair", description: "Smooth high-shine pomade finish swept straight back over tapered clean neckline.", suitableFor: "Straight/wavy hair, evening and formal wear" },
  { id: 13, name: "Curly Top Fade", category: "Fade Styles", description: "Natural defined curls on top accented with a tight skin taper and crisp edge.", suitableFor: "Curly or coiled hair textures" },
  { id: 14, name: "Taper Fade", category: "Fade Styles", description: "Artisanal gradient at sideburns and nape leaving ear perimeters naturally soft.", suitableFor: "Classic gentlemen, corporate/versatile" },
  { id: 15, name: "French Crop", category: "Short Hair", description: "Structured textured top with blunt horizontal forward fringe and high faded sides.", suitableFor: "Receding hairline or sharp modern aesthetic" }
];

// Dedicated unique images map - NEVER repeated across any hairstyle
const HAIRSTYLE_IMAGE_MAP = {
  "Skin Fade": {
    image: "assets/images/chroma-skin-fade.jpg",
    displayName: "Skin Fade & Taper",
    subtitle: "Zero-Gap Razor Craft"
  },
  "Low Fade": {
    image: "assets/images/chroma-low-fade.jpg",
    displayName: "Low Temple Fade",
    subtitle: "Subtle Neckline Graduation"
  },
  "Mid Fade": {
    image: "assets/images/chroma-mid-fade.jpg",
    displayName: "Mid Silhouette Fade",
    subtitle: "Balanced Scissor & Clipper Blend"
  },
  "High Fade": {
    image: "assets/images/chroma-high-fade.jpg",
    displayName: "High Crown Fade",
    subtitle: "High-Contrast Edge Definition"
  },
  "Taper Fade": {
    image: "assets/images/chroma-taper-fade.jpg",
    displayName: "Artisanal Taper Fade",
    subtitle: "Soft Nape & Sideburn Graduation"
  },
  "Textured Crop": {
    image: "assets/images/chroma-textured-crop.jpg",
    displayName: "Textured Crop",
    subtitle: "Matte Clay Point-Cut Top"
  },
  "French Crop": {
    image: "assets/images/chroma-french-crop.jpg",
    displayName: "Textured French Crop",
    subtitle: "Blunt Forward Fringe & Taper"
  },
  "Modern Quiff": {
    image: "assets/images/chroma-modern-quiff.jpg",
    displayName: "Modern Volumetric Quiff",
    subtitle: "Textured Scissor Top & Volume"
  },
  "Pompadour": {
    image: "assets/images/chroma-pompadour.jpg",
    displayName: "Classic Pompadour",
    subtitle: "High-Volume Vintage Sweep"
  },
  "Buzz Cut": {
    image: "assets/images/chroma-buzz-cut.jpg",
    displayName: "Ultra Buzz Cut & Edge",
    subtitle: "Uniform Zero-Line Clipper Cut"
  },
  "Crew Cut": {
    image: "assets/images/chroma-crew-cut.jpg",
    displayName: "Executive Crew Cut",
    subtitle: "Precision Military Graduation"
  },
  "Undercut": {
    image: "assets/images/chroma-undercut.jpg",
    displayName: "Disconnected Undercut",
    subtitle: "Sharp Disconnected Side Profile"
  },
  "Curly Top Fade": {
    image: "assets/images/chroma-curly-fade.jpg",
    displayName: "Curly High Top Fade",
    subtitle: "Defined Natural Textured Coils"
  },
  "Classic Side Part": {
    image: "assets/images/chroma-classic-side-part.jpg",
    displayName: "Classic Executive Side Part",
    subtitle: "Razor-Parted Gentleman Silhouette"
  },
  "Slick Back": {
    image: "assets/images/chroma-slick-back.jpg",
    displayName: "High-Gloss Slick Back",
    subtitle: "Polished Pomade Finish"
  }
};

let allHairstyles = [];
let currentCategory = 'ALL';
let searchQuery = '';

document.addEventListener('DOMContentLoaded', () => {
  loadHairstyles();
  initFilters();
});

function getHairstyleMeta(item) {
  const exact = HAIRSTYLE_IMAGE_MAP[item.name];
  if (exact) {
    return {
      displayName: exact.displayName,
      subtitle: exact.subtitle,
      image: exact.image,
      accent: '#FFFFFF'
    };
  }

  // Fallback fuzzy search if name is slightly modified
  const name = (item.name || '').toLowerCase();
  for (const key of Object.keys(HAIRSTYLE_IMAGE_MAP)) {
    if (name.includes(key.toLowerCase()) || key.toLowerCase().includes(name)) {
      return {
        displayName: HAIRSTYLE_IMAGE_MAP[key].displayName,
        subtitle: HAIRSTYLE_IMAGE_MAP[key].subtitle,
        image: HAIRSTYLE_IMAGE_MAP[key].image,
        accent: '#FFFFFF'
      };
    }
  }

  return {
    displayName: item.name,
    subtitle: item.description ? item.description.slice(0, 32) : 'Handcrafted Signature Cut',
    image: 'assets/images/chroma-skin-fade.jpg',
    accent: '#FFFFFF'
  };
}

async function loadHairstyles() {
  const grid = document.getElementById('hairstylesGrid');
  if (!grid) return;

  grid.innerHTML = '<div style="text-align:center; grid-column:1/-1; padding:40px; color:#A1A1AA;">Loading signature cuts...</div>';

  try {
    const data = await API.get('/hairstyles');
    allHairstyles = (data && data.length > 0) ? data : FALLBACK_HAIRSTYLES;
  } catch (err) {
    console.log('Using local catalog for hairstyles gallery');
    allHairstyles = FALLBACK_HAIRSTYLES;
  }

  renderHairstyles();
}

function initFilters() {
  const filterBtns = document.querySelectorAll('.filter-btn');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      currentCategory = btn.getAttribute('data-category');
      renderHairstyles();
    });
  });

  const jellyRadio = document.getElementById('categoryJellyRadio');
  if (jellyRadio) {
    jellyRadio.addEventListener('jellychange', (e) => {
      currentCategory = e.detail.value || 'ALL';
      renderHairstyles();
    });
  }

  const searchInput = document.getElementById('searchHairstyle');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.toLowerCase().trim();
      renderHairstyles();
    });
  }
}

function renderHairstyles() {
  const grid = document.getElementById('hairstylesGrid');
  if (!grid) return;

  // Build DOM once on initial load (Zero reconstruction overhead on filters)
  if (!grid.dataset.rendered || grid.querySelectorAll('.chroma-card').length === 0) {
    grid.innerHTML = allHairstyles.map(item => {
      const meta = getHairstyleMeta(item);
      const searchData = (item.name + ' ' + (item.description || '')).toLowerCase();
      return `
        <div class="chroma-card" data-chroma-area="" data-category="${escapeHtml(item.category)}" data-search="${escapeHtml(searchData)}" style="--chroma-accent: ${meta.accent};" onclick="selectStyle(${item.id}, '${escapeHtml(meta.displayName)}')">
          <span class="chroma-wash" aria-hidden="true"></span>
          <div class="chroma-media" data-chroma-area="">
            <img class="chroma-mono" src="${meta.image}" alt="${escapeHtml(meta.displayName)}" loading="lazy" decoding="async">
            <img class="chroma-color" src="${meta.image}" alt="" aria-hidden="true" loading="lazy" decoding="async">
            <span class="chroma-media-rim" aria-hidden="true"></span>
          </div>
          <div class="chroma-info">
            <div class="chroma-header-row">
              <span class="chroma-title">${escapeHtml(meta.displayName)}</span>
              <span class="chroma-pill-tag">${escapeHtml(item.category)}</span>
            </div>
            <span class="chroma-subtitle">${escapeHtml(meta.subtitle)}</span>
          </div>
          <div class="chroma-actions-row">
            <button type="button" class="chroma-action-btn chroma-btn-secondary" onclick="event.stopPropagation(); openDetailsModal(${item.id})">Details</button>
            <button type="button" class="chroma-action-btn chroma-btn-primary" onclick="event.stopPropagation(); selectStyle(${item.id}, '${escapeHtml(meta.displayName)}')">Book Style →</button>
          </div>
          <span class="chroma-card-rim" aria-hidden="true"></span>
          <span class="chroma-card-glow" aria-hidden="true"></span>
        </div>
      `;
    }).join('');
    grid.dataset.rendered = "true";

    if (window.initChromaGrids) {
      window.initChromaGrids();
    }
  }

  // Fast Zero-Lag Filter Toggle: only toggles display, 0 DOM writes, 0 image re-decoding
  const cards = grid.querySelectorAll('.chroma-card');
  let visibleCount = 0;

  cards.forEach(card => {
    const cardCat = card.getAttribute('data-category');
    const cardSearch = card.getAttribute('data-search') || '';

    const matchesCat = currentCategory === 'ALL' || cardCat === currentCategory;
    const matchesSearch = !searchQuery || cardSearch.includes(searchQuery);

    if (matchesCat && matchesSearch) {
      card.style.display = '';
      visibleCount++;
    } else {
      card.style.display = 'none';
    }
  });

  let emptyMsg = document.getElementById('chromaEmptyMsg');
  if (visibleCount === 0) {
    if (!emptyMsg) {
      emptyMsg = document.createElement('div');
      emptyMsg.id = 'chromaEmptyMsg';
      emptyMsg.className = 'chroma-empty-state';
      emptyMsg.innerHTML = `
        <h3>No hairstyles match your search</h3>
        <p>Try clearing your search query or selecting a different category filter.</p>
      `;
      grid.appendChild(emptyMsg);
    }
    emptyMsg.style.display = '';
  } else if (emptyMsg) {
    emptyMsg.style.display = 'none';
  }
}

function openDetailsModal(id) {
  const item = allHairstyles.find(h => h.id == id);
  if (!item) return;
  const meta = getHairstyleMeta(item);

  const modal = document.getElementById('detailsModal');
  const modalContent = document.getElementById('modalContent');
  if (!modal || !modalContent) return;

  modalContent.innerHTML = `
    <div style="text-align:center; margin-bottom: 20px;">
      <div style="max-width: 340px; margin: 0 auto 16px; border: 1.5px solid #27272A; border-radius: 14px; overflow: hidden; background: #000000;">
        <img src="${meta.image}" alt="${escapeHtml(meta.displayName)}" style="width:100%; aspect-ratio: 16/10; object-fit: cover; display:block;">
      </div>
      <span class="badge badge-confirmed" style="background: #000000; color: #FFFFFF; border: 1px solid #3F3F46;">${escapeHtml(item.category)}</span>
      <h2 style="margin-top: 12px; font-size: 1.6rem; color: #000000;">${escapeHtml(meta.displayName)}</h2>
      <p style="color: #666666; font-weight: 500; margin-top: 4px;">${escapeHtml(meta.subtitle)}</p>
    </div>
    <p style="font-size: 1.05rem; line-height: 1.6; margin-bottom: 16px; color: #333333;">${escapeHtml(item.description || 'Mastercrafted styling executed by our senior barbers with razor-sharp edges.')}</p>
    <div style="border-top: 1px dashed var(--color-border); padding-top: 12px; margin-bottom: 24px; color: #444444;">
      <p><strong>Suitable For:</strong> ${escapeHtml(item.suitableFor || 'All facial shapes and hair textures.')}</p>
      <p style="margin-top: 6px;"><strong>Recommended Maintenance:</strong> Regular barber visits every 2-3 weeks for zero-gap edge retention.</p>
    </div>
    <div style="display:flex; justify-content: flex-end; gap: 12px;">
      <button class="btn btn-outline" onclick="closeModal()">Close</button>
      <button class="btn btn-primary" onclick="selectStyle(${item.id}, '${escapeHtml(meta.displayName)}')">Book This Hairstyle</button>
    </div>
  `;

  modal.classList.add('active');
}

function closeModal() {
  const modal = document.getElementById('detailsModal');
  if (modal) modal.classList.remove('active');
}

function selectStyle(id, name) {
  sessionStorage.setItem('selectedHairstyleId', id);
  sessionStorage.setItem('selectedHairstyleName', name);
  window.location.href = `booking.html?hairstyleId=${id}`;
}
