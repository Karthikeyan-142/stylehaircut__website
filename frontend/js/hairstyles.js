/**
 * StyleCut by Scissors - Hairstyles Gallery Management
 * Handles fetching, category filtering, live searching, and style selection
 */

const FALLBACK_HAIRSTYLES = [
  { id: 1, name: "Low Fade", category: "Fade Styles", description: "Subtle taper starting just above the ears and neckline.", suitableFor: "All hair types, oval/round faces", imageUrl: "assets/images/low-fade.svg" },
  { id: 2, name: "Mid Fade", category: "Fade Styles", description: "Balanced fade blending midway up the back and sides.", suitableFor: "Straight or wavy hair, all face shapes", imageUrl: "assets/images/mid-fade.svg" },
  { id: 3, name: "High Fade", category: "Fade Styles", description: "Bold contrast starting high near the crown of the head.", suitableFor: "Coarse or thick hair, square faces", imageUrl: "assets/images/high-fade.svg" },
  { id: 4, name: "Skin Fade", category: "Fade Styles", description: "Razor precision cut down to the bare skin on temples.", suitableFor: "Athletic/modern profile, versatile", imageUrl: "assets/images/skin-fade.svg" },
  { id: 5, name: "Textured Crop", category: "Short Hair", description: "Short layered top with natural movement and blunt fringe.", suitableFor: "Straight or wavy hair, high forehead", imageUrl: "assets/images/textured-crop.svg" },
  { id: 6, name: "Crew Cut", category: "Classic Styles", description: "Timeless military-inspired cut with slightly longer front.", suitableFor: "Low maintenance, active lifestyle", imageUrl: "assets/images/crew-cut.svg" },
  { id: 7, name: "Undercut", category: "Short Hair", description: "High-contrast disconnection between short sides and long top.", suitableFor: "Medium to long hair top, angular faces", imageUrl: "assets/images/undercut.svg" },
  { id: 8, name: "Modern Quiff", category: "Medium Hair", description: "Dynamic volume brushed upward and swept gently back.", suitableFor: "Thick/wavy hair, round or square faces", imageUrl: "assets/images/modern-quiff.svg" },
  { id: 9, name: "Pompadour", category: "Medium Hair", description: "High-volume vintage classic styled high over forehead.", suitableFor: "Medium hair, refined gentleman style", imageUrl: "assets/images/pompadour.svg" },
  { id: 10, name: "Buzz Cut", category: "Short Hair", description: "Ultra-clean, uniform length clipped short all around.", suitableFor: "All face shapes, minimal maintenance", imageUrl: "assets/images/buzz-cut.svg" },
  { id: 11, name: "Classic Side Part", category: "Classic Styles", description: "Refined executive gentleman's parted taper style.", suitableFor: "Straight/wavy hair, professional setting", imageUrl: "assets/images/classic-side-part.svg" },
  { id: 12, name: "Slick Back", category: "Medium Hair", description: "Smooth high-shine pomade finish swept straight back.", suitableFor: "Straight/wavy hair, evening and formal wear", imageUrl: "assets/images/slick-back.svg" },
  { id: 13, name: "Curly Top Fade", category: "Fade Styles", description: "Natural defined curls on top with clean skin taper.", suitableFor: "Curly or coiled hair textures", imageUrl: "assets/images/curly-top-fade.svg" },
  { id: 14, name: "Taper Fade", category: "Fade Styles", description: "Gradual gradient at sideburns and nape leaving edges soft.", suitableFor: "Classic gentlemen, corporate/versatile", imageUrl: "assets/images/taper-fade.svg" },
  { id: 15, name: "French Crop", category: "Short Hair", description: "Textured top with forward fringe and tight faded sides.", suitableFor: "Receding hairline or sharp modern aesthetic", imageUrl: "assets/images/french-crop.svg" }
];

let allHairstyles = [];
let currentCategory = 'ALL';
let searchQuery = '';

document.addEventListener('DOMContentLoaded', () => {
  loadHairstyles();
  initFilters();
});

async function loadHairstyles() {
  const grid = document.getElementById('hairstylesGrid');
  if (!grid) return;

  grid.innerHTML = '<div style="text-align:center; grid-column:1/-1; padding:40px;">Loading hairstyles...</div>';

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
      <div style="grid-column: 1/-1; text-align: center; padding: 60px 20px; border: 1px dashed var(--color-border);">
        <h3>No hairstyles match your search</h3>
        <p style="margin-top: 8px;">Try clearing your search query or selecting a different category.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered.map(item => `
    <div class="hairstyle-card">
      <div class="hairstyle-img-wrap">
        <img class="hairstyle-img" src="${item.imageUrl || 'assets/images/low-fade.svg'}" alt="${escapeHtml(item.name)}" loading="lazy">
        <span class="hairstyle-tag">${escapeHtml(item.category)}</span>
      </div>
      <div class="hairstyle-body">
        <h3 class="hairstyle-title">${escapeHtml(item.name)}</h3>
        <p class="hairstyle-desc">${escapeHtml(item.description)}</p>
        <div class="hairstyle-meta">
          <span>Length: ${escapeHtml(item.suitableFor ? item.suitableFor.split(',')[0] : 'Versatile')}</span>
        </div>
        <div class="hairstyle-actions">
          <button class="btn btn-outline btn-sm" onclick="openDetailsModal(${item.id})">Details</button>
          <button class="btn btn-primary btn-sm" onclick="selectStyle(${item.id}, '${escapeHtml(item.name)}')">Select Style</button>
        </div>
      </div>
    </div>
  `).join('');
}

function openDetailsModal(id) {
  const item = allHairstyles.find(h => h.id == id);
  if (!item) return;

  const modal = document.getElementById('detailsModal');
  const modalContent = document.getElementById('modalContent');
  if (!modal || !modalContent) return;

  modalContent.innerHTML = `
    <div style="text-align:center; margin-bottom: 20px;">
      <div style="max-width: 280px; margin: 0 auto 16px; border: 1px solid var(--color-border);">
        <img src="${item.imageUrl || 'assets/images/low-fade.svg'}" alt="${escapeHtml(item.name)}" style="width:100%; filter:grayscale(100%);">
      </div>
      <span class="badge badge-confirmed">${escapeHtml(item.category)}</span>
      <h2 style="margin-top: 12px;">${escapeHtml(item.name)}</h2>
    </div>
    <p style="font-size: 1.05rem; line-height: 1.6; margin-bottom: 16px;">${escapeHtml(item.description)}</p>
    <div style="border-top: 1px dashed var(--color-border); padding-top: 12px; margin-bottom: 24px;">
      <p><strong>Suitable For:</strong> ${escapeHtml(item.suitableFor || 'All facial shapes and hair textures.')}</p>
      <p style="margin-top: 6px;"><strong>Maintenance Level:</strong> Moderate regular barber visits (every 2-3 weeks recommended).</p>
    </div>
    <div style="display:flex; justify-content: flex-end; gap: 12px;">
      <button class="btn btn-outline" onclick="closeModal()">Close</button>
      <button class="btn btn-primary" onclick="selectStyle(${item.id}, '${escapeHtml(item.name)}')">Book This Hairstyle</button>
    </div>
  `;

  modal.classList.add('active');
}

function closeModal() {
  const modal = document.getElementById('detailsModal');
  if (modal) modal.classList.remove('active');
}

function selectStyle(id, name) {
  // Store selected style in sessionStorage and redirect to booking wizard
  sessionStorage.setItem('selectedHairstyleId', id);
  sessionStorage.setItem('selectedHairstyleName', name);
  window.location.href = `booking.html?hairstyleId=${id}`;
}
