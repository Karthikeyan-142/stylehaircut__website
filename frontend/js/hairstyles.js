/**
 * StyleCut by Scissors - Hairstyles Gallery Management
 * Chroma Grid Spotlight Color Reveal Engine with Zero Grey Backdrop
 */

const FALLBACK_HAIRSTYLES = [
  { id: 1, name: "Low Fade", category: "Fade Styles", description: "Subtle taper starting just above the ears and neckline.", suitableFor: "All hair types, oval/round faces" },
  { id: 2, name: "Mid Fade", category: "Fade Styles", description: "Balanced fade blending midway up the back and sides.", suitableFor: "Straight or wavy hair, all face shapes" },
  { id: 3, name: "High Fade", category: "Fade Styles", description: "Bold contrast starting high near the crown of the head.", suitableFor: "Coarse or thick hair, square faces" },
  { id: 4, name: "Skin Fade", category: "Fade Styles", description: "Razor precision cut down to the bare skin on temples.", suitableFor: "Athletic/modern profile, versatile" },
  { id: 5, name: "Textured Crop", category: "Short Hair", description: "Short layered top with natural movement and blunt fringe.", suitableFor: "Straight or wavy hair, high forehead" },
  { id: 6, name: "Crew Cut", category: "Classic Styles", description: "Timeless military-inspired cut with slightly longer front.", suitableFor: "Low maintenance, active lifestyle" },
  { id: 7, name: "Undercut", category: "Short Hair", description: "High-contrast disconnection between short sides and long top.", suitableFor: "Medium to long hair top, angular faces" },
  { id: 8, name: "Modern Quiff", category: "Medium Hair", description: "Dynamic volume brushed upward and swept gently back.", suitableFor: "Thick/wavy hair, round or square faces" },
  { id: 9, name: "Pompadour", category: "Medium Hair", description: "High-volume vintage classic styled high over forehead.", suitableFor: "Medium hair, refined gentleman style" },
  { id: 10, name: "Buzz Cut", category: "Short Hair", description: "Ultra-clean, uniform length clipped short all around.", suitableFor: "All face shapes, minimal maintenance" },
  { id: 11, name: "Classic Side Part", category: "Classic Styles", description: "Refined executive gentleman's parted taper style.", suitableFor: "Straight/wavy hair, professional setting" },
  { id: 12, name: "Slick Back", category: "Medium Hair", description: "Smooth high-shine pomade finish swept straight back.", suitableFor: "Straight/wavy hair, evening and formal wear" },
  { id: 13, name: "Curly Top Fade", category: "Fade Styles", description: "Natural defined curls on top with clean skin taper.", suitableFor: "Curly or coiled hair textures" },
  { id: 14, name: "Taper Fade", category: "Fade Styles", description: "Gradual gradient at sideburns and nape leaving edges soft.", suitableFor: "Classic gentlemen, corporate/versatile" },
  { id: 15, name: "French Crop", category: "Short Hair", description: "Textured top with forward fringe and tight faded sides.", suitableFor: "Receding hairline or sharp modern aesthetic" }
];

let allHairstyles = [];
let currentCategory = 'ALL';
let searchQuery = '';

document.addEventListener('DOMContentLoaded', () => {
  loadHairstyles();
  initFilters();
});

function getHairstyleMeta(item) {
  const name = (item.name || '').toLowerCase();
  
  if (name.includes('skin fade')) {
    return {
      displayName: 'Skin Fade & Taper',
      subtitle: 'Zero-Gap Razor Craft',
      image: 'assets/images/chroma-skin-fade.jpg',
      accent: '#EAB308'
    };
  }
  if (name.includes('textured crop') || name.includes('french crop')) {
    return {
      displayName: item.name === 'French Crop' ? 'French Crop Taper' : 'Textured French Crop',
      subtitle: 'Matte Clay Definition',
      image: 'assets/images/chroma-textured-crop.jpg',
      accent: '#38BDF8'
    };
  }
  if (name.includes('modern quiff') || name.includes('quiff')) {
    return {
      displayName: 'Modern Volumetric Quiff',
      subtitle: 'Textured Scissor Top',
      image: 'assets/images/chroma-modern-quiff.jpg',
      accent: '#F43F5E'
    };
  }
  if (name.includes('pompadour')) {
    return {
      displayName: 'Classic Executive Pompadour',
      subtitle: 'High-Volume Vintage Sweep',
      image: 'assets/images/chroma-pompadour.jpg',
      accent: '#F59E0B'
    };
  }
  if (name.includes('undercut')) {
    return {
      displayName: 'Disconnected Sharp Undercut',
      subtitle: 'High-Contrast Side Profile',
      image: 'assets/images/chroma-undercut.jpg',
      accent: '#EC4899'
    };
  }
  if (name.includes('buzz cut') || name.includes('crew cut')) {
    return {
      displayName: item.name === 'Crew Cut' ? 'Precision Crew Cut' : 'Ultra Buzz Cut & Edge',
      subtitle: item.name === 'Crew Cut' ? 'Military Taper Graduation' : 'Ultra-Clean Uniform Clip',
      image: 'assets/images/chroma-buzz-cut.jpg',
      accent: '#06B6D4'
    };
  }
  if (name.includes('curly')) {
    return {
      displayName: 'Curly High Top Fade',
      subtitle: 'Defined Natural Coils',
      image: 'assets/images/chroma-curly-fade.jpg',
      accent: '#A855F7'
    };
  }
  if (name.includes('taper fade') || name.includes('low fade')) {
    return {
      displayName: item.name === 'Low Fade' ? 'Low Temple Taper' : 'Precision Taper Fade',
      subtitle: 'Soft Nape & Sideburn Edge',
      image: 'assets/images/chroma-taper-fade.jpg',
      accent: '#10B981'
    };
  }
  if (name.includes('mid fade') || name.includes('high fade')) {
    return {
      displayName: item.name === 'High Fade' ? 'High Crown Fade' : 'Mid Silhouette Fade',
      subtitle: 'Zero-Line Graduated Taper',
      image: 'assets/images/chroma-skin-fade.jpg',
      accent: '#EAB308'
    };
  }
  if (name.includes('side part') || name.includes('slick back')) {
    return {
      displayName: item.name === 'Slick Back' ? 'High-Gloss Slick Back' : 'Executive Razor Side Part',
      subtitle: 'Tailored Gentlemen Silhouette',
      image: 'assets/images/chroma-pompadour.jpg',
      accent: '#D97706'
    };
  }
  
  // Default fallback
  return {
    displayName: item.name,
    subtitle: item.description ? item.description.slice(0, 32) : 'Handcrafted Barber Style',
    image: item.imageUrl && !item.imageUrl.endsWith('.svg') ? item.imageUrl : 'assets/images/chroma-beard-sculpt.jpg',
    accent: '#38BDF8'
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
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentCategory = btn.getAttribute('data-category');
      renderHairstyles();
    });
  });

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

  const filtered = allHairstyles.filter(item => {
    const matchesCat = currentCategory === 'ALL' || item.category === currentCategory;
    const matchesSearch = !searchQuery || 
      item.name.toLowerCase().includes(searchQuery) || 
      (item.description && item.description.toLowerCase().includes(searchQuery));
    return matchesCat && matchesSearch;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="chroma-empty-state">
        <h3>No hairstyles match your search</h3>
        <p>Try clearing your search query or selecting a different category filter.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered.map(item => {
    const meta = getHairstyleMeta(item);
    return `
      <div class="chroma-card" data-chroma-area="" style="--chroma-accent: ${meta.accent};" onclick="selectStyle(${item.id}, '${escapeHtml(meta.displayName)}')">
        <span class="chroma-wash" aria-hidden="true"></span>
        <div class="chroma-media" data-chroma-area="">
          <img class="chroma-mono" src="${meta.image}" alt="${escapeHtml(meta.displayName)}" loading="lazy">
          <img class="chroma-color" src="${meta.image}" alt="" aria-hidden="true" loading="lazy">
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

  // Re-synchronize spotlight coordinates after DOM injection
  if (window.initChromaGrids) {
    window.initChromaGrids();
  }
  if (window.chromaGrids && Array.isArray(window.chromaGrids)) {
    window.chromaGrids.forEach(g => {
      if (typeof g.place === 'function') g.place();
    });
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
      <div style="max-width: 320px; margin: 0 auto 16px; border: 1.5px solid #27272A; border-radius: 12px; overflow: hidden; background: #000000;">
        <img src="${meta.image}" alt="${escapeHtml(meta.displayName)}" style="width:100%; aspect-ratio: 16/10; object-fit: cover; display:block;">
      </div>
      <span class="badge badge-confirmed" style="background: #000000; color: #FFFFFF; border: 1px solid #3F3F46;">${escapeHtml(item.category)}</span>
      <h2 style="margin-top: 12px; font-size: 1.6rem;">${escapeHtml(meta.displayName)}</h2>
      <p style="color: #A1A1AA; font-weight: 500; margin-top: 4px;">${escapeHtml(meta.subtitle)}</p>
    </div>
    <p style="font-size: 1.05rem; line-height: 1.6; margin-bottom: 16px;">${escapeHtml(item.description || 'Mastercrafted styling executed by our senior barbers with razor-sharp edges.')}</p>
    <div style="border-top: 1px dashed var(--color-border); padding-top: 12px; margin-bottom: 24px;">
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
