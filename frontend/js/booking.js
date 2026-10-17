/**
 * StyleCut by Scissors - Modern Luxury Split-View Booking Logic & Razorpay Integration
 */

let bookingState = {
  currentStep: 1,
  maxStepReached: 1,
  hairstyle: { id: 0, name: "Standard Barber Consultation (Decide at Salon)" },
  service: null,
  barber: { id: 0, name: "Any Available Barber", imageUrl: "assets/images/scissors.svg" },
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
  { id: 1, name: "Regular Haircut", price: 150, durationMinutes: 30, category: "Haircut", description: "Classic scissor cut, clipper styling, neckline shave, and styling product finish." },
  { id: 2, name: "Premium Haircut", price: 250, durationMinutes: 45, category: "Haircut", description: "Detailed consultation, precision skin fade, wash, scalp massage, and hot towel finish." },
  { id: 3, name: "Haircut & Beard Combo", price: 350, durationMinutes: 60, category: "Combo", description: "Full custom haircut plus precision beard sculpt, trim, hot lather edge, and conditioning." },
  { id: 4, name: "Beard Trim & Edge", price: 100, durationMinutes: 20, category: "Beard", description: "Beard shaping, clipper outline, cheekbone cleanup, and beard butter treatment." },
  { id: 5, name: "Hair Wash & Styling", price: 150, durationMinutes: 30, category: "Styling", description: "Deep cleansing scalp shampoo, clarifying conditioner, blow-dry, and pomade styling." },
  { id: 6, name: "Hair Monochrome Coloring", price: 500, durationMinutes: 60, category: "Styling", description: "Professional grey coverage, highlight accents, or full solid monochrome tone." }
];

const FALLBACK_BARBERS = [
  { id: 0, name: "Any Available Barber", experienceYears: 10, specialties: "Earliest available opening with certified team", imageUrl: "assets/images/scissors.svg" },
  { id: 1, name: "Arjun Sharma", experienceYears: 12, rating: 4.9, reviewsCount: 210, specialties: "Master Barber • Precision Fades & Scissor Sculpting", imageUrl: "assets/images/barber-arjun-profile.jpg" },
  { id: 2, name: "Marcus Ray", experienceYears: 8, rating: 4.8, reviewsCount: 175, specialties: "Senior Stylist • Modern Quiffs & Volumetric Texture", imageUrl: "assets/images/barber-marcus-profile.jpg" },
  { id: 3, name: "Dev Patel", experienceYears: 6, rating: 4.9, reviewsCount: 140, specialties: "Fade Specialist • Skin Fades & Sharp Line-ups", imageUrl: "assets/images/barber-dev-profile.jpg" },
  { id: 4, name: "Vikram Singh", experienceYears: 10, rating: 4.9, reviewsCount: 195, specialties: "Classic Groomer • Traditional Scissor Cuts & Beard Edge", imageUrl: "assets/images/barber-vikram-profile.jpg" }
];

document.addEventListener('DOMContentLoaded', async () => {
  initDateCarousel();
  prefillCustomerInfo();
  checkUrlParams();
  await loadServices();
  await loadBarbers();
  updateLiveTicket();
  renderStepUI();
});

/* ==========================================================================
   Step 1: Hairstyle & Service Selection
   ========================================================================== */
async function loadServices() {
  const container = document.getElementById('modernServicesGrid');
  if (!container) return;
  try {
    const data = await API.get('/services');
    bookingState.allServices = (data && data.length > 0) ? data : FALLBACK_SERVICES;
  } catch (err) {
    bookingState.allServices = FALLBACK_SERVICES;
  }
  
  // Default select first service if not already chosen
  if (!bookingState.service && bookingState.allServices.length > 0) {
    const s = bookingState.allServices[0];
    bookingState.service = { id: s.id, name: s.name, price: s.price, durationMinutes: s.durationMinutes || 30 };
  }

  renderFilteredServices();
}

function filterServices(category) {
  bookingState.activeCategory = category;
  
  // Update chip styles
  document.querySelectorAll('#categoryFilterBar .category-chip').forEach(chip => {
    chip.classList.toggle('active', chip.getAttribute('onclick').includes(`'${category}'`));
  });

  renderFilteredServices();
}

function renderFilteredServices() {
  const container = document.getElementById('modernServicesGrid');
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
      <div class="modern-service-card ${isSelected ? 'selected' : ''}" onclick="selectService(${s.id}, '${escapeHtml(s.name)}', ${s.price}, ${s.durationMinutes || 30})">
        <div>
          <div class="service-card-top">
            <h3 class="service-card-title">${escapeHtml(s.name)}</h3>
            <span class="service-card-price">₹${s.price}</span>
          </div>
          <div class="service-card-meta">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
            <span>${s.durationMinutes || 30} minutes</span>
          </div>
          <p class="service-card-desc">${escapeHtml(s.description || 'Professional styling by certified master barber.')}</p>
        </div>
        <div class="service-card-check">
          <div class="service-check-indicator">
            ${isSelected ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function selectService(id, name, price, durationMinutes) {
  bookingState.service = { id, name, price, durationMinutes };
  renderFilteredServices();
  updateLiveTicket();
}

function onHairstyleChanged() {
  const select = document.getElementById('hairstyleSelect');
  if (select) {
    const id = parseInt(select.value);
    const name = select.options[select.selectedIndex].text;
    bookingState.hairstyle = { id, name };
    updateLiveTicket();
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
  const container = document.getElementById('modernBarbersGrid');
  if (!container) return;
  try {
    const data = await API.get('/barbers');
    renderBarbers((data && data.length > 0) ? [{ id: 0, name: "Any Available Barber", experienceYears: 10, specialties: "Earliest available opening with certified team", imageUrl: "assets/images/scissors.svg" }, ...data] : FALLBACK_BARBERS);
  } catch (err) {
    renderBarbers(FALLBACK_BARBERS);
  }
}

function renderBarbers(barbers) {
  const container = document.getElementById('modernBarbersGrid');
  if (!container) return;

  const getProfileImage = (b) => {
    if (b.id === 0) return 'assets/images/scissors.svg';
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
      <div class="modern-barber-card ${isSelected ? 'selected' : ''}" onclick="selectBarber(${b.id}, '${escapeHtml(b.name)}', '${imgUrl}')">
        <div class="barber-avatar-wrap">
          <img src="${imgUrl}" alt="${escapeHtml(b.name)}" class="barber-avatar-img">
        </div>
        <h3 class="barber-card-name">${escapeHtml(b.name)}</h3>
        <div class="barber-rating-badge">
          ★ ${b.rating || '4.9'} &bull; ${b.experienceYears || '8'} yrs exp
        </div>
        <p class="barber-specialties-text">${escapeHtml(b.specialties || 'Certified stylist')}</p>
        <span class="barber-select-tag">${isSelected ? '✓ Selected' : 'Choose Stylist'}</span>
      </div>
    `;
  }).join('');
}

function selectBarber(id, name, imgUrl) {
  bookingState.barber = { id, name, imageUrl: imgUrl };
  const cards = document.querySelectorAll('#modernBarbersGrid .modern-barber-card');
  cards.forEach(c => c.classList.remove('selected'));
  if (event && event.currentTarget) {
    event.currentTarget.classList.add('selected');
    const tag = event.currentTarget.querySelector('.barber-select-tag');
    if (tag) tag.innerText = '✓ Selected';
  }
  updateLiveTicket();
  if (bookingState.date) loadAvailableSlots();
}

/* ==========================================================================
   Step 3: Date Strip & Slot Selector
   ========================================================================== */
function initDateCarousel() {
  const carousel = document.getElementById('dateCarouselStrip');
  const customPicker = document.getElementById('customDatePicker');
  if (!carousel) return;

  const today = new Date();
  const days = [];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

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
      dateNumber: d.getDate(),
      monthLabel: monthNames[d.getMonth()]
    });
  }

  // Set default date to today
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

  carousel.innerHTML = days.map((day, idx) => `
    <div class="date-card-item ${bookingState.date === day.isoDate ? 'selected' : ''}" 
         data-date="${day.isoDate}" 
         onclick="selectCarouselDate('${day.isoDate}')">
      <div class="date-day-label">${day.dayLabel}</div>
      <div class="date-number">${day.dateNumber}</div>
      <div class="date-month-label">${day.monthLabel}</div>
    </div>
  `).join('');

  loadAvailableSlots();
}

function selectCarouselDate(isoDate) {
  bookingState.date = isoDate;
  const picker = document.getElementById('customDatePicker');
  if (picker) picker.value = isoDate;

  document.querySelectorAll('#dateCarouselStrip .date-card-item').forEach(item => {
    item.classList.toggle('selected', item.getAttribute('data-date') === isoDate);
  });

  updateLiveTicket();
  loadAvailableSlots();
}

function onCustomDateSelected(isoDate) {
  if (!isoDate) return;
  bookingState.date = isoDate;
  
  document.querySelectorAll('#dateCarouselStrip .date-card-item').forEach(item => {
    item.classList.toggle('selected', item.getAttribute('data-date') === isoDate);
  });

  updateLiveTicket();
  loadAvailableSlots();
}

async function loadAvailableSlots() {
  const container = document.getElementById('slotsContainer');
  if (!container) return;

  const date = bookingState.date;
  const barberId = bookingState.barber ? bookingState.barber.id : 0;
  const serviceId = bookingState.service ? bookingState.service.id : 1;

  container.innerHTML = '<div style="padding:24px; text-align:center; color:#71717A; font-weight:600;">Checking schedule and opening slots...</div>';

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
    <div class="slot-section-group">
      <div class="slot-group-title">
        ${icon}
        <span>${title}</span>
      </div>
      <div class="modern-slots-grid">
        ${groupSlots.map(s => `
          <button type="button" 
            class="modern-slot-btn ${bookingState.timeSlot === s.time ? 'selected' : ''}" 
            ${s.available ? '' : 'disabled title="Slot already booked"'} 
            onclick="selectSlot('${s.time}')">
            ${s.time}
          </button>
        `).join('')}
      </div>
    </div>
  `;

  container.innerHTML = `
    ${renderGroup('Morning (09:00 - 12:00)', '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>', morning)}
    ${renderGroup('Afternoon (12:00 - 17:00)', '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 14 14"></polyline></svg>', afternoon)}
    ${renderGroup('Evening (17:00 - 20:00)', '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>', evening)}
  `;
}

function selectSlot(time) {
  bookingState.timeSlot = time;
  document.querySelectorAll('.modern-slot-btn').forEach(btn => {
    btn.classList.toggle('selected', btn.innerText.trim() === time);
  });
  updateLiveTicket();
}

/* ==========================================================================
   Step 4: Customer Details & Payment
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

function setPaymentOption(option) {
  bookingState.paymentOption = option;
  const onlineCard = document.getElementById('payMethodOnline');
  const salonCard = document.getElementById('payMethodSalon');
  if (onlineCard && salonCard) {
    onlineCard.classList.toggle('selected', option === 'ONLINE_FULL');
    salonCard.classList.toggle('selected', option === 'PAY_AT_SALON');
  }
}

/* ==========================================================================
   Live Ticket Sidebar Sync
   ========================================================================== */
function updateLiveTicket() {
  const nameEl = document.getElementById('ticketServiceName');
  const durationEl = document.getElementById('ticketServiceDuration');
  const priceEl = document.getElementById('ticketServicePrice');
  const hairstyleEl = document.getElementById('ticketHairstyleName');
  const barberNameEl = document.getElementById('ticketBarberName');
  const barberAvatarEl = document.getElementById('ticketBarberAvatar');
  const dateTimeEl = document.getElementById('ticketDateTime');
  const subtotalEl = document.getElementById('ticketSubtotal');
  const totalAmountEl = document.getElementById('ticketTotalAmount');
  const stepBadgeEl = document.getElementById('ticketStepBadge');
  const sidebarActionText = document.getElementById('sidebarActionText');

  const price = bookingState.service ? bookingState.service.price : 150;
  const duration = bookingState.service ? bookingState.service.durationMinutes : 30;

  if (nameEl) nameEl.innerText = bookingState.service ? bookingState.service.name : 'Regular Haircut';
  if (durationEl) durationEl.innerText = `${duration} minutes`;
  if (priceEl) priceEl.innerText = `₹${price}`;
  if (hairstyleEl) hairstyleEl.innerText = bookingState.hairstyle ? bookingState.hairstyle.name : 'Standard Consultation';
  if (barberNameEl) barberNameEl.innerText = bookingState.barber ? bookingState.barber.name : 'Any Available Barber';
  if (barberAvatarEl) barberAvatarEl.src = bookingState.barber ? (bookingState.barber.imageUrl || 'assets/images/scissors.svg') : 'assets/images/scissors.svg';

  if (dateTimeEl) {
    if (bookingState.date && bookingState.timeSlot) {
      dateTimeEl.innerText = `${formatDisplayDate(bookingState.date)} at ${bookingState.timeSlot}`;
    } else if (bookingState.date) {
      dateTimeEl.innerText = `${formatDisplayDate(bookingState.date)} (Pick slot)`;
    } else {
      dateTimeEl.innerText = 'Please select slot';
    }
  }

  if (subtotalEl) subtotalEl.innerText = `₹${price}`;
  if (totalAmountEl) totalAmountEl.innerText = `₹${price}`;

  if (stepBadgeEl) stepBadgeEl.innerText = `Step ${bookingState.currentStep} of 4`;

  if (sidebarActionText) {
    switch (bookingState.currentStep) {
      case 1:
        sidebarActionText.innerText = 'Continue to Stylist';
        break;
      case 2:
        sidebarActionText.innerText = 'Continue to Schedule';
        break;
      case 3:
        sidebarActionText.innerText = 'Continue to Details';
        break;
      case 4:
        sidebarActionText.innerText = `Confirm & Pay ₹${price}`;
        break;
      default:
        sidebarActionText.innerText = 'Continue';
    }
  }
}

function formatDisplayDate(isoString) {
  if (!isoString) return '';
  const [yyyy, mm, dd] = isoString.split('-');
  const dateObj = new Date(parseInt(yyyy), parseInt(mm) - 1, parseInt(dd));
  return dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function handleSidebarAction() {
  if (bookingState.currentStep === 4) {
    initiatePaymentAndBooking();
  } else {
    nextStep();
  }
}

/* ==========================================================================
   Step Transitions & Navigation
   ========================================================================== */
function goToStep(step) {
  if (step === bookingState.currentStep) return;
  if (step > bookingState.currentStep && !validateCurrentStep()) return;
  
  bookingState.currentStep = step;
  if (step > bookingState.maxStepReached) {
    bookingState.maxStepReached = step;
  }
  
  renderStepUI();
  updateLiveTicket();
  scrollToStepTop();
}

function nextStep() {
  if (!validateCurrentStep()) return;
  bookingState.currentStep++;
  if (bookingState.currentStep > bookingState.maxStepReached) {
    bookingState.maxStepReached = bookingState.currentStep;
  }
  renderStepUI();
  updateLiveTicket();
  scrollToStepTop();
}

function prevStep() {
  if (bookingState.currentStep > 1) {
    bookingState.currentStep--;
    renderStepUI();
    updateLiveTicket();
    scrollToStepTop();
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
        bookingState.barber = { id: 0, name: "Any Available Barber", imageUrl: "assets/images/scissors.svg" };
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
        return false;
      }
      if (!phone || phone.length < 10) {
        showToast('Please enter a valid 10-digit mobile number for WhatsApp verification.');
        return false;
      }
      if (!email || !email.includes('@')) {
        showToast('Please enter a valid email address.');
        return false;
      }

      bookingState.customer = { fullName: name, phone, email };
      return true;

    default:
      return true;
  }
}

function renderStepUI() {
  for (let i = 1; i <= 5; i++) {
    const panel = document.getElementById(`stepPanel${i}`);
    if (panel) {
      panel.style.display = (i === bookingState.currentStep) ? 'block' : 'none';
    }
  }

  // Update Navigation Pills
  for (let i = 1; i <= 4; i++) {
    const pill = document.getElementById(`stepPill${i}`);
    const circle = document.getElementById(`stepCircle${i}`);
    if (pill && circle) {
      pill.classList.toggle('active', i === bookingState.currentStep);
      pill.classList.toggle('completed', i < bookingState.currentStep);
      
      if (i < bookingState.currentStep) {
        circle.innerHTML = '✓';
      } else {
        circle.innerText = i;
      }
    }
  }

  // Hide steps bar and ticket sidebar on final confirmation
  if (bookingState.currentStep === 5) {
    const nav = document.getElementById('bookingStepsNav');
    if (nav) nav.style.display = 'none';
    const sidebar = document.getElementById('stickyTicketSidebar');
    if (sidebar) sidebar.style.display = 'none';
    const workflow = document.getElementById('workflowPanel');
    if (workflow) {
      workflow.style.gridColumn = '1 / -1';
      workflow.style.minHeight = 'auto';
    }
  }
}

function scrollToStepTop() {
  const panel = document.getElementById('workflowPanel');
  if (panel) {
    const rect = panel.getBoundingClientRect();
    if (rect.top < 80) {
      window.scrollTo({ top: panel.offsetTop - 80, behavior: 'smooth' });
    }
  }
}

/* ==========================================================================
   Payment & Booking Integration
   ========================================================================== */
async function initiatePaymentAndBooking() {
  if (!validateCurrentStep()) return;

  const submitBtn = document.getElementById('confirmBookingBtn');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span>Securing Appointment...</span>`;
  }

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
    showToast(err.message || 'Failed to complete booking. Please try another slot.');
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<span>Confirm &amp; Book Appointment</span>`;
    }
  }
}

function launchRazorpayCheckout(orderData, bookingData) {
  if (typeof Razorpay === 'undefined') {
    console.warn('Razorpay SDK offline or blocked. Executing simulated verification.');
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
      color: "#09090B"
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
        showToast('Payment window closed. You can retry payment to confirm your slot.');
        const submitBtn = document.getElementById('confirmBookingBtn');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = `<span>Retry Payment</span>`;
        }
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
    showConfirmationScreen(verificationResult.booking || bookingState.bookingResponse, verificationResult.payment);
  } catch (err) {
    showToast('Payment verification pending: ' + err.message);
    showConfirmationScreen(bookingState.bookingResponse);
  }
}

/* ==========================================================================
   Step 5: Booking Confirmation Celebration Screen
   ========================================================================== */
function showConfirmationScreen(booking, payment) {
  bookingState.currentStep = 5;
  renderStepUI();

  const ref = booking ? booking.bookingReference : ('SC-' + Math.floor(100000 + Math.random() * 900000));
  const amount = booking ? (booking.totalAmount || bookingState.service.price) : bookingState.service.price;
  const isPaid = (payment && payment.status === 'PAID') || (booking && booking.paymentStatus === 'PAID');

  const confBox = document.getElementById('confirmationBox');
  if (!confBox) return;

  const whatsappText = encodeURIComponent(
`STYLECUT APPOINTMENT CONFIRMATION
Shop: Scissors Barbershop
Booking Ref: #${ref}
Customer: ${bookingState.customer.fullName}
Service: ${bookingState.service ? bookingState.service.name : 'Regular Haircut'}
Hairstyle: ${bookingState.hairstyle ? bookingState.hairstyle.name : 'Standard'}
Barber: ${bookingState.barber ? bookingState.barber.name : 'Any Available'}
Date: ${bookingState.date}
Time: ${bookingState.timeSlot}
Total: ₹${amount}
Payment: ${isPaid ? 'PAID ONLINE (Razorpay)' : 'PAY AT SALON'}`
  );

  confBox.innerHTML = `
    <div class="confirmation-badge-icon">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
    </div>
    <h1 class="confirmation-title">Appointment Confirmed!</h1>
    <p class="confirmation-subtitle">Your chair has been reserved. A confirmation receipt has been generated.</p>

    <div class="booking-ref-box">
      <span class="booking-ref-label">Booking Reference</span>
      <span class="booking-ref-code">#${escapeHtml(ref)}</span>
    </div>

    <div class="confirmation-details-card">
      <div style="display:flex; justify-content:space-between; margin-bottom:12px;">
        <span style="color:#71717A; font-size:0.88rem;">Status</span>
        <span style="font-weight:800; font-size:0.85rem; padding:4px 10px; border-radius:9999px; background:${isPaid ? '#09090B' : '#F4F4F5'}; color:${isPaid ? '#FFFFFF' : '#09090B'};">
          ${isPaid ? 'PAID &amp; CONFIRMED' : 'CONFIRMED (PAY AT SALON)'}
        </span>
      </div>
      <div style="display:flex; justify-content:space-between; margin-bottom:12px;">
        <span style="color:#71717A; font-size:0.88rem;">Service &amp; Style</span>
        <strong style="color:#09090B; font-size:0.92rem;">${escapeHtml(bookingState.service ? bookingState.service.name : '')} &bull; ${escapeHtml(bookingState.hairstyle ? bookingState.hairstyle.name : '')}</strong>
      </div>
      <div style="display:flex; justify-content:space-between; margin-bottom:12px;">
        <span style="color:#71717A; font-size:0.88rem;">Date &amp; Time</span>
        <strong style="color:#09090B; font-size:0.92rem;">${formatDisplayDate(bookingState.date)} at ${escapeHtml(bookingState.timeSlot)}</strong>
      </div>
      <div style="display:flex; justify-content:space-between; margin-bottom:12px;">
        <span style="color:#71717A; font-size:0.88rem;">Master Stylist</span>
        <strong style="color:#09090B; font-size:0.92rem;">${escapeHtml(bookingState.barber ? bookingState.barber.name : 'Any Available')}</strong>
      </div>
      <div style="display:flex; justify-content:space-between; padding-top:12px; border-top:1.5px dashed #E4E4E7;">
        <span style="font-weight:700; color:#09090B;">Total Amount</span>
        <strong style="font-size:1.15rem; color:#09090B;">₹${amount}</strong>
      </div>
    </div>

    <div class="confirm-action-btns">
      <a href="https://wa.me/919876543210?text=${whatsappText}" target="_blank" rel="noopener noreferrer" class="btn-whatsapp-confirm">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
        <span>Open / Share in WhatsApp</span>
      </a>

      <div style="display:flex; gap:12px; margin-top:6px;">
        <a href="my-bookings.html" class="btn btn-outline" style="flex:1; border-radius:12px; font-weight:700; text-align:center;">View My Bookings</a>
        <a href="index.html" class="btn btn-primary" style="flex:1; border-radius:12px; font-weight:700; text-align:center;">Return to Home</a>
      </div>
    </div>
  `;
}
