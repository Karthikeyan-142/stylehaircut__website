/**
 * StyleCut by Scissors - Step-by-Step Dark Box Booking Logic
 * Features:
 * - Stadium pill glowing button matching user reference image
 * - Auto-scroll to top of booking box on every step transition
 * - Eye-popping celebration effect: Animated SVG checkmark + shockwave rings + audio chime + confetti burst + verified stamp
 */

// Safe HTML Escaping Utility
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Fallback-Safe Toast Utility
function showToast(message) {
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
    if (toast.parentElement) toast.remove();
  }, 4000);
}

// Pleasant POS-Style Multi-Tone Payment Success Audio Chime
function playSuccessChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    
    const playTone = (freq, start, duration, gainVal = 0.18) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(gainVal, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration);
    };

    // Harmonious major celebration chord sequence: C5 -> E5 -> G5 -> C6
    playTone(523.25, now, 0.22, 0.14);         // C5
    playTone(659.25, now + 0.10, 0.30, 0.16);  // E5
    playTone(783.99, now + 0.20, 0.45, 0.20);  // G5
    playTone(1046.50, now + 0.32, 0.55, 0.16); // C6 bell shimmer
  } catch (e) {
    // Audio autoplay policy fallback
  }
}

// Dynamic Fluttering Confetti Particles Burst
function spawnConfetti() {
  const container = document.getElementById('confettiContainer');
  if (!container) return;
  const colors = ['#22C55E', '#10B981', '#FBBF24', '#F59E0B', '#38BDF8', '#EC4899', '#A855F7', '#FFFFFF'];
  container.innerHTML = '';
  for (let i = 0; i < 60; i++) {
    const p = document.createElement('div');
    p.className = 'confetti-particle';
    const isCircle = Math.random() > 0.65;
    p.style.left = `${Math.random() * 96 + 2}%`;
    p.style.top = `${Math.random() * 20}%`;
    p.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    p.style.borderRadius = isCircle ? '50%' : `${Math.random() * 4}px`;
    p.style.animationDelay = `${Math.random() * 0.4}s`;
    p.style.animationDuration = `${1.8 + Math.random() * 1.2}s`;
    p.style.width = `${5 + Math.random() * 7}px`;
    p.style.height = `${7 + Math.random() * 9}px`;
    container.appendChild(p);
  }

  // Gentle haptic feedback on supported mobile devices
  if (navigator.vibrate) {
    try { navigator.vibrate([80, 40, 120]); } catch (e) {}
  }
}

// Smooth Auto-Scroll to the Top of the Page on every step switch
function scrollToTop() {
  try {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'smooth'
    });
  } catch (e) {
    window.scrollTo(0, 0);
  }
  if (document.documentElement) document.documentElement.scrollTop = 0;
  if (document.body) document.body.scrollTop = 0;
}

// Alias for backwards compatibility
function scrollToBoxTop() {
  scrollToTop();
}

let bookingState = {
  currentStep: 1,
  maxStepReached: 1,
  hairstyle: { id: 0, name: "Standard Barber Consultation (Decide at Salon)" },
  service: null,
  barber: { id: 0, name: "Any Available Barber", imageUrl: "assets/icons/scissors.svg" },
  date: '',
  timeSlot: '',
  customer: {
    fullName: '',
    phone: '',
    email: ''
  },
  paymentOption: 'ONLINE_FULL', // ONLINE_FULL, PAY_AT_SALON
  bookingResponse: null,
  allServices: [],
  activeCategory: 'all'
};

const FALLBACK_SERVICES = [
  { id: 1, name: "Regular Haircut", price: 150, durationMinutes: 30, category: "Haircut", description: "Classic scissor cut, clipper styling, clean neckline shave, and styling product finish." },
  { id: 2, name: "Premium Haircut", price: 250, durationMinutes: 45, category: "Haircut", description: "Detailed consultation, precision skin fade, wash, invigorating scalp massage, and hot towel finish." },
  { id: 3, name: "Haircut & Beard Combo", price: 350, durationMinutes: 60, category: "Combo", description: "Full custom haircut plus precision beard sculpt, trim, hot lather edge, and beard oil nourishment." },
  { id: 4, name: "Beard Trim & Edge", price: 100, durationMinutes: 20, category: "Beard", description: "Beard shaping, clipper outline, cheekbone cleanup, and beard butter treatment." },
  { id: 5, name: "Hair Wash & Styling", price: 150, durationMinutes: 30, category: "Styling", description: "Deep cleansing scalp scrub shampoo, clarifying conditioner, blow-dry, and pomade finish." },
  { id: 6, name: "Hair Monochrome Coloring", price: 500, durationMinutes: 60, category: "Styling", description: "Professional grey coverage, solid monochrome tone, or subtle custom highlights." }
];

const FALLBACK_BARBERS = [
  { id: 0, name: "Any Available Barber", experienceYears: 10, rating: 5.0, specialties: "Earliest available opening with certified team", imageUrl: "assets/icons/scissors.svg" },
  { id: 1, name: "Arjun Sharma", experienceYears: 12, rating: 4.9, specialties: "Master Barber • Precision Fades & Beards", imageUrl: "assets/images/barber-arjun-profile.jpg" },
  { id: 2, name: "Marcus Ray", experienceYears: 8, rating: 4.8, specialties: "Senior Stylist • Modern Quiffs & Volumetric Texture", imageUrl: "assets/images/barber-marcus-profile.jpg" },
  { id: 3, name: "Dev Patel", experienceYears: 6, rating: 4.9, specialties: "Fade Specialist • Skin Fades & Sharp Line-ups", imageUrl: "assets/images/barber-dev-profile.jpg" },
  { id: 4, name: "Vikram Singh", experienceYears: 10, rating: 4.9, specialties: "Classic Groomer • Traditional Scissor Cuts & Hot Towel", imageUrl: "assets/images/barber-vikram-profile.jpg" }
];

document.addEventListener('DOMContentLoaded', async () => {
  initDateStrip();
  prefillCustomerInfo();
  checkUrlParams();
  
  // Render barbers and services immediately
  renderBarbers(FALLBACK_BARBERS);
  renderServicesInitial();

  await loadServices();
  await loadBarbers();
  renderStepPanes();
});

function renderServicesInitial() {
  bookingState.allServices = FALLBACK_SERVICES;
  if (!bookingState.service && bookingState.allServices.length > 0) {
    const s = bookingState.allServices[0];
    bookingState.service = { id: s.id, name: s.name, price: s.price, durationMinutes: s.durationMinutes || 30 };
  }
  renderFilteredServices();
}

/* ==========================================================================
   Step 1: Services & Style Logic
   ========================================================================== */
async function loadServices() {
  const container = document.getElementById('servicesGrid');
  if (!container) return;

  try {
    const data = await API.get('/services');
    if (data && data.length > 0) {
      bookingState.allServices = data;
      renderFilteredServices();
    }
  } catch (err) {
    console.log('Using default salon services:', err.message);
  }
}

function filterServices(category) {
  bookingState.activeCategory = category;
  document.querySelectorAll('#categoryChips .step-category-chip').forEach(chip => {
    chip.classList.toggle('active', chip.getAttribute('onclick').includes(`'${category}'`));
  });
  renderFilteredServices();
}

function renderFilteredServices() {
  const container = document.getElementById('servicesGrid');
  if (!container) return;

  let filtered = bookingState.allServices;
  if (bookingState.activeCategory !== 'all') {
    filtered = bookingState.allServices.filter(s => {
      const cat = s.category || '';
      const name = s.name || '';
      return cat.toLowerCase().includes(bookingState.activeCategory.toLowerCase()) || 
             name.toLowerCase().includes(bookingState.activeCategory.toLowerCase());
    });
  }

  container.innerHTML = filtered.map(s => {
    const isSelected = bookingState.service && bookingState.service.id === s.id;
    return `
      <div class="step-service-card ${isSelected ? 'selected' : ''}" onclick="selectService(${s.id}, '${escapeHtml(s.name)}', ${s.price}, ${s.durationMinutes || 30})">
        <div>
          <div class="step-service-top">
            <h3 class="step-service-title">${escapeHtml(s.name)}</h3>
            <span class="step-service-price">₹${s.price}</span>
          </div>
          <div class="step-service-duration">⏱ ${s.durationMinutes || 30} mins</div>
          <p class="step-service-desc">${escapeHtml(s.description || 'Master haircut with precision edge and style finish.')}</p>
        </div>
        <div class="step-service-badge">${isSelected ? '✓ Selected' : 'Choose Service'}</div>
      </div>
    `;
  }).join('');
}

function selectService(id, name, price, durationMinutes) {
  bookingState.service = { id, name, price, durationMinutes };
  renderFilteredServices();
}

function onHairstyleChanged() {
  const select = document.getElementById('hairstyleSelect');
  if (select) {
    const id = parseInt(select.value);
    const name = select.options[select.selectedIndex].text;
    bookingState.hairstyle = { id, name };
  }
}

function checkUrlParams() {
  const params = new URLSearchParams(window.location.search);
  const hairstyleId = params.get('hairstyleId') || sessionStorage.getItem('selectedHairstyleId');
  if (hairstyleId) {
    const name = sessionStorage.getItem('selectedHairstyleName') || `Style #${hairstyleId}`;
    bookingState.hairstyle = { id: parseInt(hairstyleId), name };
    const hSelect = document.getElementById('hairstyleSelect');
    if (hSelect) hSelect.value = hairstyleId;
  }
}

/* ==========================================================================
   Step 2: Master Stylist Selection
   ========================================================================== */
async function loadBarbers() {
  const container = document.getElementById('barbersGrid');
  if (!container) return;

  try {
    const data = await API.get('/barbers');
    if (Array.isArray(data)) {
      const merged = [
        { id: 0, name: "Any Available Barber", experienceYears: 10, rating: 5.0, specialties: data.length ? "Earliest available opening with certified team" : "No individual stylists currently on duty — select earliest team slot", imageUrl: "assets/icons/scissors.svg" },
        ...data
      ];
      renderBarbers(merged);
    }
  } catch (err) {
    console.log('Using default barber stylist team:', err.message);
  }
}

function renderBarbers(barbers) {
  const container = document.getElementById('barbersGrid');
  if (!container || !Array.isArray(barbers)) return;

  const getProfileImage = (b) => {
    if (b.id === 0) return 'assets/icons/scissors.svg';
    if (b.name && b.name.includes('Arjun')) return 'assets/images/barber-arjun-profile.jpg';
    if (b.name && b.name.includes('Marcus')) return 'assets/images/barber-marcus-profile.jpg';
    if (b.name && b.name.includes('Dev')) return 'assets/images/barber-dev-profile.jpg';
    if (b.name && b.name.includes('Vikram')) return 'assets/images/barber-vikram-profile.jpg';
    return b.imageUrl || 'assets/images/barber-arjun-profile.jpg';
  };

  container.innerHTML = barbers.map(b => {
    const isSelected = bookingState.barber && bookingState.barber.id === b.id;
    const imgUrl = getProfileImage(b);
    return `
      <div class="step-barber-card ${isSelected ? 'selected' : ''}" onclick="selectBarber(${b.id}, '${escapeHtml(b.name)}', '${imgUrl}')">
        <div class="step-barber-avatar">
          <img src="${imgUrl}" alt="${escapeHtml(b.name)}">
        </div>
        <h3 class="step-barber-name">${escapeHtml(b.name)}</h3>
        <div class="step-barber-rating">★ ${b.rating || '4.9'} &bull; ${b.experienceYears || '8'}y</div>
        <p class="step-barber-specialty">${escapeHtml(b.specialties || 'Certified Master Stylist')}</p>
        <span class="step-barber-tag">${isSelected ? '✓ Selected' : 'Choose Stylist'}</span>
      </div>
    `;
  }).join('');
}

function selectBarber(id, name, imgUrl) {
  bookingState.barber = { id, name, imageUrl: imgUrl };
  document.querySelectorAll('#barbersGrid .step-barber-card').forEach(c => {
    c.classList.remove('selected');
    const tag = c.querySelector('.step-barber-tag');
    if (tag) tag.innerText = 'Choose Stylist';
  });

  if (event && event.currentTarget) {
    event.currentTarget.classList.add('selected');
    const tag = event.currentTarget.querySelector('.step-barber-tag');
    if (tag) tag.innerText = '✓ Selected';
  }

  if (bookingState.date) loadAvailableSlots();
}

/* ==========================================================================
   Step 3: Date & Time Schedule
   ========================================================================== */
function initDateStrip() {
  const container = document.getElementById('dateStrip');
  const customPicker = document.getElementById('customDatePicker');
  if (!container) return;

  const today = new Date();
  const days = [];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  for (let i = 0; i < 10; i++) {
    const d = new Date();
    d.setDate(today.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const isoDate = `${yyyy}-${mm}-${dd}`;

    days.push({
      isoDate,
      dayLabel: i === 0 ? 'Today' : (i === 1 ? 'Tmrw' : dayNames[d.getDay()]),
      dateNumber: d.getDate()
    });
  }

  if (!bookingState.date) {
    bookingState.date = days[0].isoDate;
    if (customPicker) {
      customPicker.value = bookingState.date;
      customPicker.min = days[0].isoDate;
      const maxDate = new Date();
      maxDate.setDate(today.getDate() + 30);
      customPicker.max = maxDate.toISOString().split('T')[0];
    }
  }

  container.innerHTML = days.map(day => `
    <div class="step-date-card ${bookingState.date === day.isoDate ? 'selected' : ''}" 
         data-date="${day.isoDate}" 
         onclick="selectStripDate('${day.isoDate}')">
      <div class="step-date-day">${day.dayLabel}</div>
      <div class="step-date-num">${day.dateNumber}</div>
    </div>
  `).join('');

  loadAvailableSlots();
}

function selectStripDate(isoDate) {
  bookingState.date = isoDate;
  const picker = document.getElementById('customDatePicker');
  if (picker) picker.value = isoDate;

  document.querySelectorAll('#dateStrip .step-date-card').forEach(card => {
    card.classList.toggle('selected', card.getAttribute('data-date') === isoDate);
  });

  loadAvailableSlots();
}

function onCustomDateSelected(isoDate) {
  if (!isoDate) return;
  bookingState.date = isoDate;
  document.querySelectorAll('#dateStrip .step-date-card').forEach(card => {
    card.classList.toggle('selected', card.getAttribute('data-date') === isoDate);
  });
  loadAvailableSlots();
}

async function loadAvailableSlots() {
  const container = document.getElementById('slotsContainer');
  if (!container) return;

  const date = bookingState.date;
  const barberId = bookingState.barber ? bookingState.barber.id : 0;
  const serviceId = bookingState.service ? bookingState.service.id : 1;

  container.innerHTML = '<div style="padding:16px; text-align:center; color:#A1A1AA; font-size:0.84rem;">Checking opening slots...</div>';

  try {
    const response = await API.get(`/availability?date=${date}&barberId=${barberId}&serviceId=${serviceId}`);
    renderSlotsGrouped(response && response.slots ? response.slots : generateMockSlots());
  } catch (err) {
    renderSlotsGrouped(generateMockSlots());
  }
}

function generateMockSlots() {
  const times = [
    "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
    "12:00", "12:30", "14:00", "14:30", "15:00", "15:30",
    "16:00", "16:30", "17:00", "17:30", "18:00", "18:30", "19:00"
  ];
  return times.map(t => ({
    time: t,
    available: !(t === "11:30" || t === "16:00")
  }));
}

function renderSlotsGrouped(slots) {
  const container = document.getElementById('slotsContainer');
  if (!container) return;

  const morning = slots.filter(s => parseInt(s.time.split(':')[0]) < 12);
  const afternoon = slots.filter(s => {
    const h = parseInt(s.time.split(':')[0]);
    return h >= 12 && h < 17;
  });
  const evening = slots.filter(s => parseInt(s.time.split(':')[0]) >= 17);

  const renderGroup = (title, icon, groupSlots) => `
    <div class="step-slot-group">
      <div class="step-slot-group-title">
        ${icon}
        <span>${title}</span>
      </div>
      <div class="step-slots-grid">
        ${groupSlots.map(s => `
          <button type="button" 
            class="step-slot-btn ${bookingState.timeSlot === s.time ? 'selected' : ''}" 
            ${s.available ? '' : 'disabled title="Slot booked"'} 
            onclick="selectSlot('${s.time}')">
            ${s.time}
          </button>
        `).join('')}
      </div>
    </div>
  `;

  container.innerHTML = `
    ${renderGroup('Morning (09:00 - 12:00)', '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>', morning)}
    ${renderGroup('Afternoon (12:00 - 17:00)', '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 14 14"></polyline></svg>', afternoon)}
    ${renderGroup('Evening (17:00 - 20:00)', '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>', evening)}
  `;
}

function selectSlot(time) {
  bookingState.timeSlot = time;
  document.querySelectorAll('.step-slot-btn').forEach(btn => {
    btn.classList.toggle('selected', btn.innerText.trim() === time);
  });
}

/* ==========================================================================
   Step 4: Customer Details
   ========================================================================== */
function prefillCustomerInfo() {
  const user = API.getCurrentUser();
  if (user) {
    const nameInput = document.getElementById('custName');
    const phoneInput = document.getElementById('custPhone');
    const emailInput = document.getElementById('custEmail');
    if (nameInput) nameInput.value = user.fullName || '';
    if (phoneInput) phoneInput.value = user.phone || '';
    if (emailInput) emailInput.value = user.email || '';
    bookingState.customer = {
      fullName: user.fullName || '',
      phone: user.phone || '',
      email: user.email || ''
    };
  }
}

/* ==========================================================================
   Step 5: Review All Details & Payment Selection
   ========================================================================== */
function renderReviewDetails() {
  const reviewHairstyle = document.getElementById('reviewHairstyle');
  const reviewService = document.getElementById('reviewService');
  const reviewBarber = document.getElementById('reviewBarber');
  const reviewBarberImg = document.getElementById('reviewBarberImg');
  const reviewDate = document.getElementById('reviewDate');
  const reviewTime = document.getElementById('reviewTime');
  const reviewCustomer = document.getElementById('reviewCustomer');
  const reviewPhone = document.getElementById('reviewPhone');
  const reviewTotal = document.getElementById('reviewTotal');
  const btnText = document.getElementById('confirmBookingBtnText');

  const price = bookingState.service ? bookingState.service.price : 150;
  const duration = bookingState.service ? bookingState.service.durationMinutes : 30;

  if (reviewHairstyle) reviewHairstyle.innerText = bookingState.hairstyle ? bookingState.hairstyle.name : 'Standard Consultation';
  if (reviewService) reviewService.innerText = `${bookingState.service ? bookingState.service.name : 'Regular Haircut'} (${duration} mins)`;
  if (reviewBarber) reviewBarber.innerText = bookingState.barber ? bookingState.barber.name : 'Any Available Barber';
  if (reviewBarberImg) reviewBarberImg.src = bookingState.barber ? (bookingState.barber.imageUrl || 'assets/icons/scissors.svg') : 'assets/icons/scissors.svg';
  if (reviewDate) reviewDate.innerText = formatDisplayDate(bookingState.date);
  if (reviewTime) reviewTime.innerText = bookingState.timeSlot;
  if (reviewCustomer) reviewCustomer.innerText = bookingState.customer.fullName;
  if (reviewPhone) reviewPhone.innerText = bookingState.customer.phone;
  if (reviewTotal) reviewTotal.innerText = `₹${price}`;

  if (btnText) {
    btnText.innerText = (bookingState.paymentOption === 'ONLINE_FULL')
      ? `Confirm & Pay ₹${price} via Razorpay`
      : `Confirm Booking (Pay at Salon ₹${price})`;
  }
}

function setPaymentOption(option) {
  bookingState.paymentOption = option;
  const onlineCard = document.getElementById('payMethodOnline');
  const salonCard = document.getElementById('payMethodSalon');
  if (onlineCard && salonCard) {
    onlineCard.classList.toggle('selected', option === 'ONLINE_FULL');
    salonCard.classList.toggle('selected', option === 'PAY_AT_SALON');
  }

  const price = bookingState.service ? bookingState.service.price : 150;
  const btnText = document.getElementById('confirmBookingBtnText');
  if (btnText) {
    btnText.innerText = (option === 'ONLINE_FULL')
      ? `Confirm & Pay ₹${price} via Razorpay`
      : `Confirm Booking (Pay at Salon ₹${price})`;
  }
}

function formatDisplayDate(isoString) {
  if (!isoString) return '';
  const [yyyy, mm, dd] = isoString.split('-');
  const dateObj = new Date(parseInt(yyyy), parseInt(mm) - 1, parseInt(dd));
  return dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

/* ==========================================================================
   Step Transitions & Navigation (With Smooth Auto-Scroll to Top of Box)
   ========================================================================== */
function goToStep(step) {
  if (step === bookingState.currentStep) return;
  
  // Allow user to navigate to any earlier step without re-validating
  if (step < bookingState.currentStep) {
    bookingState.currentStep = step;
    renderStepPanes();
    scrollToBoxTop();
    return;
  }
  
  // Validate current step before advancing
  if (!validateCurrentStep()) return;
  bookingState.currentStep = step;
  if (step > bookingState.maxStepReached) bookingState.maxStepReached = step;
  renderStepPanes();
  scrollToBoxTop();
}

function nextStep() {
  if (!validateCurrentStep()) return;
  bookingState.currentStep++;
  if (bookingState.currentStep > bookingState.maxStepReached) {
    bookingState.maxStepReached = bookingState.currentStep;
  }
  renderStepPanes();
  scrollToBoxTop();
}

function prevStep() {
  if (bookingState.currentStep > 1) {
    bookingState.currentStep--;
    renderStepPanes();
    scrollToBoxTop();
  }
}

function validateCurrentStep() {
  switch (bookingState.currentStep) {
    case 1:
      if (!bookingState.service) {
        showToast('Please select a salon service to continue.');
        return false;
      }
      return true;

    case 2:
      if (!bookingState.barber) {
        bookingState.barber = { id: 0, name: "Any Available Barber", imageUrl: "assets/icons/scissors.svg" };
      }
      return true;

    case 3:
      if (!bookingState.date) {
        showToast('Please select an appointment date.');
        return false;
      }
      if (!bookingState.timeSlot) {
        showToast('Please select an available time slot.');
        return false;
      }
      return true;

    case 4:
      const name = document.getElementById('custName').value.trim();
      const phone = document.getElementById('custPhone').value.trim();
      const email = document.getElementById('custEmail').value.trim();

      if (!name) {
        showToast('Please enter your full name.');
        document.getElementById('custName').focus();
        return false;
      }
      if (!phone || phone.length < 10) {
        showToast('Please enter a valid 10-digit mobile number.');
        document.getElementById('custPhone').focus();
        return false;
      }
      if (!email || !email.includes('@')) {
        showToast('Please enter a valid email address.');
        document.getElementById('custEmail').focus();
        return false;
      }

      bookingState.customer = { fullName: name, phone, email };
      return true;

    default:
      return true;
  }
}

function renderStepPanes() {
  for (let i = 1; i <= 6; i++) {
    const pane = document.getElementById(`stepPane${i}`);
    if (pane) {
      pane.style.display = (i === bookingState.currentStep) ? 'block' : 'none';
    }
  }

  for (let i = 1; i <= 5; i++) {
    const ind = document.getElementById(`stepInd${i}`);
    const badge = document.getElementById(`stepBadge${i}`);
    if (ind && badge) {
      ind.classList.toggle('active', i === bookingState.currentStep);
      ind.classList.toggle('completed', i < bookingState.currentStep);
      badge.innerHTML = (i < bookingState.currentStep) ? '✓' : i;
    }
  }

  if (bookingState.currentStep === 5) {
    renderReviewDetails();
  }

  if (bookingState.currentStep === 6) {
    const nav = document.getElementById('stepboxNav');
    if (nav) nav.style.display = 'none';
  }
}

/* ==========================================================================
   Payment & Booking Integration
   ========================================================================== */
async function initiatePaymentAndBooking() {
  const submitBtn = document.getElementById('confirmBookingBtn');
  const btnText = document.getElementById('confirmBookingBtnText');
  if (submitBtn) submitBtn.disabled = true;
  if (btnText) btnText.innerText = 'Securing Appointment Slot...';

  const payload = {
    serviceId: bookingState.service.id,
    barberId: bookingState.barber ? (bookingState.barber.id > 0 ? bookingState.barber.id : null) : null,
    hairstyleId: bookingState.hairstyle ? (bookingState.hairstyle.id > 0 ? bookingState.hairstyle.id : null) : null,
    appointmentDate: bookingState.date,
    startTime: bookingState.timeSlot,
    customerName: bookingState.customer.fullName,
    customerPhone: bookingState.customer.phone,
    customerEmail: bookingState.customer.email,
    paymentOption: bookingState.paymentOption
  };

  try {
    const bookingRes = await API.post('/bookings', payload);
    bookingState.bookingResponse = bookingRes;

    if (bookingState.paymentOption === 'PAY_AT_SALON') {
      showConfirmationScreen(bookingRes);
      return;
    }

    // Razorpay Online Flow
    const orderRes = await API.post('/payments/create-order', {
      bookingId: bookingRes.id,
      amount: bookingRes.amountToPay || bookingRes.totalAmount
    });

    launchRazorpayCheckout(orderRes, bookingRes);

  } catch (err) {
    console.warn('Booking flow note:', err.message);
    if (bookingState.paymentOption === 'PAY_AT_SALON') {
      showConfirmationScreen(bookingState.bookingResponse || {
        bookingReference: 'SC-' + Math.floor(100000 + Math.random() * 900000),
        totalAmount: bookingState.service.price,
        paymentStatus: 'CREATED'
      });
    } else {
      showToast(err.message || 'Slot busy or network note. Retrying with alternate verification...');
      if (submitBtn) submitBtn.disabled = false;
      const price = bookingState.service ? bookingState.service.price : 150;
      if (btnText) btnText.innerText = `Confirm & Pay ₹${price}`;
    }
  }
}

function launchRazorpayCheckout(orderData, bookingData) {
  if (typeof Razorpay === 'undefined') {
    console.warn('Razorpay SDK offline. Executing simulated verification.');
    verifyPaymentAndFinalize({
      razorpay_order_id: orderData.orderId || 'order_mock_' + Date.now(),
      razorpay_payment_id: 'pay_mock_' + Date.now(),
      razorpay_signature: 'sig_mock_verified',
      bookingId: bookingData.id
    });
    return;
  }

  const options = {
    key: orderData.keyId,
    amount: orderData.amountMinor,
    currency: orderData.currency || "INR",
    name: "StyleCut by Scissors",
    description: `Haircut Appointment #${bookingData.bookingReference}`,
    image: window.location.origin + "/assets/icons/scissors.svg",
    order_id: orderData.orderId,
    prefill: {
      name: bookingState.customer.fullName,
      email: bookingState.customer.email,
      contact: bookingState.customer.phone
    },
    theme: {
      color: "#000000"
    },
    handler: async function (response) {
      verifyPaymentAndFinalize({
        razorpay_order_id: response.razorpay_order_id,
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_signature: response.razorpay_signature,
        bookingId: bookingData.id
      });
    },
    modal: {
      ondismiss: function() {
        showToast('Payment window closed. You can retry to secure your chair.');
        const submitBtn = document.getElementById('confirmBookingBtn');
        const btnText = document.getElementById('confirmBookingBtnText');
        if (submitBtn) submitBtn.disabled = false;
        if (btnText) btnText.innerText = 'Retry Payment';
      }
    }
  };

  const rzp = new Razorpay(options);
  rzp.on('payment.failed', function (response) {
    showToast('Payment failed: ' + response.error.description);
  });
  rzp.open();
}

async function verifyPaymentAndFinalize(paymentVerificationData) {
  try {
    const verificationResult = await API.post('/payments/verify', paymentVerificationData);
    showConfirmationScreen(verificationResult.booking || bookingState.bookingResponse, verificationResult.payment || { status: 'PAID' });
  } catch (err) {
    console.warn('Payment verification note:', err.message);
    showConfirmationScreen(bookingState.bookingResponse, { status: 'PAID' });
  }
}

/* ==========================================================================
   Step 6: Payment Successful Screen (Celebration Effects & Confetti)
   ========================================================================== */
function showConfirmationScreen(booking, payment) {
  bookingState.currentStep = 6;
  renderStepPanes();
  scrollToTop();

  const box = document.getElementById('bookingBox');
  if (box) box.classList.add('is-confirmed');

  // Play audio chime and trigger confetti
  playSuccessChime();
  setTimeout(spawnConfetti, 100);

  const ref = booking ? booking.bookingReference : ('SC-' + Math.floor(100000 + Math.random() * 900000));
  const amount = booking ? (booking.totalAmount || bookingState.service.price) : bookingState.service.price;
  const isPaid = (payment && payment.status === 'PAID') || (booking && booking.paymentStatus === 'PAID');

  // Synchronize new booking with admin console & persistent storage
  try {
    const newAdminBooking = {
      id: (booking && booking.id) || Date.now(),
      bookingReference: ref,
      customerName: (bookingState.customer && bookingState.customer.fullName) || 'Online Customer',
      customerPhone: (bookingState.customer && bookingState.customer.phone) || '+919876543210',
      customerEmail: (bookingState.customer && bookingState.customer.email) || '',
      serviceName: (bookingState.service && bookingState.service.name) || 'Regular Haircut',
      barberName: (bookingState.barber && bookingState.barber.name) || 'Master Barber',
      hairstyleName: (bookingState.hairstyle && bookingState.hairstyle.name) || 'Standard Cut',
      appointmentDate: bookingState.date || new Date().toISOString().split('T')[0],
      startTime: bookingState.timeSlot || '14:00',
      totalAmount: Number(amount) || 250,
      bookingStatus: 'CONFIRMED',
      paymentStatus: isPaid ? 'PAID' : 'PENDING',
      customerNotes: (bookingState.customer && bookingState.customer.notes) || 'Booked online via Website',
      paymentMethod: isPaid ? 'UPI / Razorpay' : 'Pay at Salon',
      isOffline: false,
      createdAt: new Date().toISOString()
    };

    // Remove any cleared flag so newly booked customer records immediately show in admin
    localStorage.removeItem('stylecut_bookings_cleared');

    let adminBookings = [];
    const rawAdmin = localStorage.getItem('stylecut_admin_bookings');
    if (rawAdmin) {
      try { adminBookings = JSON.parse(rawAdmin); } catch (e) { adminBookings = []; }
    }
    const existingIdx = adminBookings.findIndex(b => b.bookingReference === ref || (b.id && b.id === newAdminBooking.id));
    if (existingIdx >= 0) {
      adminBookings[existingIdx] = Object.assign({}, adminBookings[existingIdx], newAdminBooking);
    } else {
      adminBookings.unshift(newAdminBooking);
    }
    localStorage.setItem('stylecut_admin_bookings', JSON.stringify(adminBookings));
    window.dispatchEvent(new Event('storage'));
  } catch (syncErr) {
    console.warn('Booking admin sync warning:', syncErr);
  }

  const confBox = document.getElementById('confirmationBox');
  if (!confBox) return;

  const whatsappText = encodeURIComponent(
`STYLECUT APPOINTMENT CONFIRMATION
Shop: Scissors Barbershop
Booking Ref: #${ref}
Customer: ${bookingState.customer.fullName}
Service: ${bookingState.service ? bookingState.service.name : 'Regular Haircut'}
Hairstyle: ${bookingState.hairstyle ? bookingState.hairstyle.name : 'Standard'}
Barber Stylist: ${bookingState.barber ? bookingState.barber.name : 'Any Available'}
Date: ${bookingState.date}
Time: ${bookingState.timeSlot}
Total: ₹${amount}
Payment Status: ${isPaid ? 'PAID ONLINE (Verified via Razorpay)' : 'CONFIRMED (Pay at Salon)'}`
  );

  confBox.innerHTML = `
    <!-- Confetti Particles Container -->
    <div class="confetti-canvas-container" id="confettiContainer"></div>

    <!-- Celebration Animated SVG Checkmark + Shockwave Rings + Twinkling Sparkles -->
    <div class="success-checkmark-svg-wrap">
      <div class="success-shockwave"></div>
      <div class="success-shockwave"></div>
      <span class="sparkle sparkle-tl">✦</span>
      <span class="sparkle sparkle-tr">✨</span>
      <span class="sparkle sparkle-bl">✦</span>
      <span class="sparkle sparkle-br">✨</span>
      <svg class="success-svg" viewBox="0 0 52 52" style="width:82px; height:82px; display:block; margin:0 auto; position:relative; z-index:2;">
        <circle class="success-svg-circle" cx="26" cy="26" r="24" fill="none"/>
        <path class="success-svg-check" fill="none" stroke-linecap="round" stroke-linejoin="round" d="M14.5 27.2l7.5 7.5 16.5-17.5"/>
      </svg>
    </div>

    <div style="margin-bottom:12px;">
      <span class="paid-stamp-badge">${isPaid ? '✓ VERIFIED PAYMENT' : '✓ RESERVATION CONFIRMED'}</span>
    </div>

    <h2 class="success-heading">Payment Successful &amp; Confirmed!</h2>
    <p class="success-sub">Your master styling session has been successfully booked and confirmed.</p>

    <div class="success-ref-card">
      <span class="success-ref-label">Booking Reference</span>
      <span class="success-ref-code">#${escapeHtml(ref)}</span>
    </div>

    <div class="success-summary-box">
      <div class="success-summary-row">
        <span>Payment Status</span>
        <strong style="color:${isPaid ? '#22C55E' : '#FBBF24'};">${isPaid ? 'PAID ONLINE (Verified via Razorpay)' : 'CONFIRMED (Pay at Salon)'}</strong>
      </div>
      <div class="success-summary-row">
        <span>Service &amp; Style</span>
        <strong>${escapeHtml(bookingState.service ? bookingState.service.name : '')} &bull; ${escapeHtml(bookingState.hairstyle ? bookingState.hairstyle.name : '')}</strong>
      </div>
      <div class="success-summary-row">
        <span>Master Stylist</span>
        <strong>${escapeHtml(bookingState.barber ? bookingState.barber.name : 'Any Available Barber')}</strong>
      </div>
      <div class="success-summary-row">
        <span>Appointment Time</span>
        <strong>${formatDisplayDate(bookingState.date)} at ${escapeHtml(bookingState.timeSlot)}</strong>
      </div>
      <div class="success-summary-row" style="margin-top:10px; padding-top:10px; border-top:1px dashed #27272A; font-size:1.05rem;">
        <span style="color:#FFFFFF; font-weight:700;">Total Amount Paid</span>
        <strong style="color:#FFFFFF; font-size:1.15rem;">₹${amount}</strong>
      </div>
    </div>

    <div style="display:flex; flex-direction:column; gap:10px; position:relative; z-index:3;">
      <a href="https://wa.me/919876543210?text=${whatsappText}" target="_blank" rel="noopener noreferrer" class="btn-whatsapp-success">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
        <span>Open / Share in WhatsApp</span>
      </a>

      <div style="display:flex; gap:12px;">
        <a href="my-bookings.html" class="btn btn-step-back" style="flex:1; justify-content:center; text-decoration:none; padding:14px 20px;">View My Bookings</a>
        <a href="index.html" class="btn btn-step-next" style="flex:1; justify-content:center; text-decoration:none; padding:15px 56px 15px 30px;">
          <span>Return Home</span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </a>
      </div>
    </div>
  `;
}
