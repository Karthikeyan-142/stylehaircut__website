/**
 * StyleCut by Scissors - Bento Grid All-in-One Booking Studio Logic
 */

let bookingState = {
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
  { id: 1, name: "Arjun Sharma", experienceYears: 12, rating: 4.9, specialties: "Master Barber • Precision Fades", imageUrl: "assets/images/barber-arjun-profile.jpg" },
  { id: 2, name: "Marcus Ray", experienceYears: 8, rating: 4.8, specialties: "Senior Stylist • Modern Quiffs", imageUrl: "assets/images/barber-marcus-profile.jpg" },
  { id: 3, name: "Dev Patel", experienceYears: 6, rating: 4.9, specialties: "Fade Specialist • Skin Fades", imageUrl: "assets/images/barber-dev-profile.jpg" },
  { id: 4, name: "Vikram Singh", experienceYears: 10, rating: 4.9, specialties: "Classic Groomer • Scissor Cuts", imageUrl: "assets/images/barber-vikram-profile.jpg" }
];

document.addEventListener('DOMContentLoaded', async () => {
  initDateCarousel();
  prefillCustomerInfo();
  checkUrlParams();
  await loadServices();
  await loadBarbers();
  updateReceiptAndRibbon();
});

/* ==========================================================================
   1. Services & Style Logic
   ========================================================================== */
async function loadServices() {
  const container = document.getElementById('bentoServicesList');
  if (!container) return;
  try {
    const data = await API.get('/services');
    bookingState.allServices = (data && data.length > 0) ? data : FALLBACK_SERVICES;
  } catch (err) {
    bookingState.allServices = FALLBACK_SERVICES;
  }

  // Default select first service
  if (!bookingState.service && bookingState.allServices.length > 0) {
    const s = bookingState.allServices[0];
    bookingState.service = { id: s.id, name: s.name, price: s.price, durationMinutes: s.durationMinutes || 30 };
  }

  renderFilteredServices();
}

function filterServices(category) {
  bookingState.activeCategory = category;
  document.querySelectorAll('#bentoCatChips .bento-cat-chip').forEach(chip => {
    chip.classList.toggle('active', chip.getAttribute('onclick').includes(`'${category}'`));
  });
  renderFilteredServices();
}

function renderFilteredServices() {
  const container = document.getElementById('bentoServicesList');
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
      <div class="bento-service-item ${isSelected ? 'selected' : ''}" onclick="selectService(${s.id}, '${escapeHtml(s.name)}', ${s.price}, ${s.durationMinutes || 30})">
        <div>
          <div class="bento-service-top">
            <h4 class="bento-service-name">${escapeHtml(s.name)}</h4>
            <span class="bento-service-price">₹${s.price}</span>
          </div>
          <div class="bento-service-meta">⏱ ${s.durationMinutes || 30} mins</div>
          <p class="bento-service-desc">${escapeHtml(s.description || 'Master cut & styling.')}</p>
        </div>
      </div>
    `;
  }).join('');
}

function selectService(id, name, price, durationMinutes) {
  bookingState.service = { id, name, price, durationMinutes };
  const tag = document.getElementById('bentoServiceTag');
  if (tag) tag.innerText = `${name} (₹${price})`;
  renderFilteredServices();
  updateReceiptAndRibbon();
}

function onHairstyleChanged() {
  const select = document.getElementById('hairstyleSelect');
  if (select) {
    const id = parseInt(select.value);
    const name = select.options[select.selectedIndex].text;
    bookingState.hairstyle = { id, name };
    updateReceiptAndRibbon();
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
   2. Master Stylist Logic
   ========================================================================== */
async function loadBarbers() {
  const container = document.getElementById('bentoBarbersGrid');
  if (!container) return;
  try {
    const data = await API.get('/barbers');
    renderBarbers((data && data.length > 0) ? [{ id: 0, name: "Any Available Barber", experienceYears: 10, specialties: "Earliest Opening", imageUrl: "assets/images/scissors.svg" }, ...data] : FALLBACK_BARBERS);
  } catch (err) {
    renderBarbers(FALLBACK_BARBERS);
  }
}

function renderBarbers(barbers) {
  const container = document.getElementById('bentoBarbersGrid');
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
      <div class="bento-barber-card ${isSelected ? 'selected' : ''}" onclick="selectBarber(${b.id}, '${escapeHtml(b.name)}', '${imgUrl}')">
        <div class="bento-barber-avatar">
          <img src="${imgUrl}" alt="${escapeHtml(b.name)}">
        </div>
        <h4 class="bento-barber-name">${escapeHtml(b.name)}</h4>
        <span class="bento-barber-sub">${b.experienceYears || '8'} yrs exp</span>
        <span class="bento-barber-pill">${isSelected ? '✓ Chosen' : 'Select'}</span>
      </div>
    `;
  }).join('');
}

function selectBarber(id, name, imgUrl) {
  bookingState.barber = { id, name, imageUrl: imgUrl };
  const tag = document.getElementById('bentoBarberTag');
  if (tag) tag.innerText = name;

  document.querySelectorAll('#bentoBarbersGrid .bento-barber-card').forEach(c => {
    c.classList.remove('selected');
    const pill = c.querySelector('.bento-barber-pill');
    if (pill) pill.innerText = 'Select';
  });

  if (event && event.currentTarget) {
    event.currentTarget.classList.add('selected');
    const pill = event.currentTarget.querySelector('.bento-barber-pill');
    if (pill) pill.innerText = '✓ Chosen';
  }

  updateReceiptAndRibbon();
  if (bookingState.date) loadAvailableSlots();
}

/* ==========================================================================
   3. Schedule & Slots Logic
   ========================================================================== */
function initDateCarousel() {
  const carousel = document.getElementById('bentoDateStrip');
  const customPicker = document.getElementById('customDatePicker');
  if (!carousel) return;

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

  carousel.innerHTML = days.map(day => `
    <div class="bento-date-card ${bookingState.date === day.isoDate ? 'selected' : ''}" 
         data-date="${day.isoDate}" 
         onclick="selectCarouselDate('${day.isoDate}')">
      <div class="bento-date-day">${day.dayLabel}</div>
      <div class="bento-date-num">${day.dateNumber}</div>
    </div>
  `).join('');

  loadAvailableSlots();
}

function selectCarouselDate(isoDate) {
  bookingState.date = isoDate;
  const picker = document.getElementById('customDatePicker');
  if (picker) picker.value = isoDate;

  document.querySelectorAll('#bentoDateStrip .bento-date-card').forEach(item => {
    item.classList.toggle('selected', item.getAttribute('data-date') === isoDate);
  });

  updateReceiptAndRibbon();
  loadAvailableSlots();
}

function onCustomDateSelected(isoDate) {
  if (!isoDate) return;
  bookingState.date = isoDate;
  document.querySelectorAll('#bentoDateStrip .bento-date-card').forEach(item => {
    item.classList.toggle('selected', item.getAttribute('data-date') === isoDate);
  });
  updateReceiptAndRibbon();
  loadAvailableSlots();
}

async function loadAvailableSlots() {
  const container = document.getElementById('slotsContainer');
  if (!container) return;

  const date = bookingState.date;
  const barberId = bookingState.barber ? bookingState.barber.id : 0;
  const serviceId = bookingState.service ? bookingState.service.id : 1;

  container.innerHTML = '<div style="padding:16px; text-align:center; color:#71717A; font-size:0.85rem;">Checking availability...</div>';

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

  container.innerHTML = `
    <div class="bento-slots-grid">
      ${slots.map(s => `
        <button type="button" 
          class="bento-slot-btn ${bookingState.timeSlot === s.time ? 'selected' : ''}" 
          ${s.available ? '' : 'disabled title="Slot booked"'} 
          onclick="selectSlot('${s.time}')">
          ${s.time}
        </button>
      `).join('')}
    </div>
  `;
}

function selectSlot(time) {
  bookingState.timeSlot = time;
  document.querySelectorAll('.bento-slot-btn').forEach(btn => {
    btn.classList.toggle('selected', btn.innerText.trim() === time);
  });
  updateReceiptAndRibbon();
}

/* ==========================================================================
   4. Receipt & Floating Ribbon Sync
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

function updateReceiptAndRibbon() {
  const serviceName = bookingState.service ? bookingState.service.name : 'Regular Haircut';
  const price = bookingState.service ? bookingState.service.price : 150;
  const duration = bookingState.service ? bookingState.service.durationMinutes : 30;
  const barberName = bookingState.barber ? bookingState.barber.name : 'Any Available Barber';

  // Receipt
  const receiptServiceLabel = document.getElementById('receiptServiceLabel');
  const receiptServicePrice = document.getElementById('receiptServicePrice');
  const receiptBarberLabel = document.getElementById('receiptBarberLabel');
  const receiptDuration = document.getElementById('receiptDuration');
  const receiptScheduleLabel = document.getElementById('receiptScheduleLabel');
  const receiptTotalAmount = document.getElementById('receiptTotalAmount');

  if (receiptServiceLabel) receiptServiceLabel.innerText = serviceName;
  if (receiptServicePrice) receiptServicePrice.innerText = `₹${price}`;
  if (receiptBarberLabel) receiptBarberLabel.innerText = `Stylist: ${barberName}`;
  if (receiptDuration) receiptDuration.innerText = `${duration} mins`;
  if (receiptTotalAmount) receiptTotalAmount.innerText = `₹${price}`;

  const formattedDate = formatDisplayDate(bookingState.date);
  if (receiptScheduleLabel) {
    receiptScheduleLabel.innerText = bookingState.timeSlot 
      ? `${formattedDate} at ${bookingState.timeSlot}` 
      : `${formattedDate} (Pick slot)`;
  }

  // Floating Ribbon
  const ribbonService = document.getElementById('ribbonService');
  const ribbonStylist = document.getElementById('ribbonStylist');
  const ribbonTime = document.getElementById('ribbonTime');

  if (ribbonService) ribbonService.innerText = `${serviceName} (₹${price})`;
  if (ribbonStylist) ribbonStylist.innerText = barberName;
  if (ribbonTime) {
    ribbonTime.innerText = bookingState.timeSlot 
      ? `${formattedDate} @ ${bookingState.timeSlot}` 
      : 'Select Slot Above';
  }
}

function formatDisplayDate(isoString) {
  if (!isoString) return '';
  const [yyyy, mm, dd] = isoString.split('-');
  const dateObj = new Date(parseInt(yyyy), parseInt(mm) - 1, parseInt(dd));
  return dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function scrollToCheckout() {
  const card = document.getElementById('bentoCardCheckout');
  if (card) {
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const nameInput = document.getElementById('custName');
    if (nameInput && !nameInput.value) nameInput.focus();
  }
}

/* ==========================================================================
   5. Booking & Payment Execution
   ========================================================================== */
async function initiatePaymentAndBooking() {
  const name = document.getElementById('custName').value.trim();
  const phone = document.getElementById('custPhone').value.trim();
  const email = document.getElementById('custEmail').value.trim();

  if (!bookingState.service) {
    showToast('Please select a salon service from Card 01.');
    return;
  }
  if (!bookingState.date) {
    showToast('Please select an appointment date from Card 03.');
    return;
  }
  if (!bookingState.timeSlot) {
    showToast('Please select an available time slot from Card 03.');
    return;
  }
  if (!name) {
    showToast('Please enter your full name in Card 04.');
    document.getElementById('custName').focus();
    return;
  }
  if (!phone || phone.length < 10) {
    showToast('Please enter a valid 10-digit mobile number for WhatsApp updates.');
    document.getElementById('custPhone').focus();
    return;
  }
  if (!email || !email.includes('@')) {
    showToast('Please enter a valid email address.');
    document.getElementById('custEmail').focus();
    return;
  }

  bookingState.customer = { fullName: name, phone, email };

  const submitBtn = document.getElementById('confirmBookingBtn');
  const btnText = document.getElementById('bentoBtnText');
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

    // Razorpay Online Payment Flow
    const orderRes = await API.post('/payments/create-order', {
      bookingId: bookingRes.id,
      amount: bookingRes.amountToPay || bookingRes.totalAmount
    });

    launchRazorpayCheckout(orderRes, bookingRes);

  } catch (err) {
    showToast(err.message || 'Failed to complete booking. Please try another slot.');
    if (submitBtn) submitBtn.disabled = false;
    if (btnText) btnText.innerText = 'Confirm & Book Appointment';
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
        showToast('Payment dismissed. You can retry anytime to confirm your chair.');
        const submitBtn = document.getElementById('confirmBookingBtn');
        const btnText = document.getElementById('bentoBtnText');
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
    showConfirmationScreen(verificationResult.booking || bookingState.bookingResponse, verificationResult.payment);
  } catch (err) {
    showToast('Payment verification pending: ' + err.message);
    showConfirmationScreen(bookingState.bookingResponse);
  }
}

/* ==========================================================================
   6. Confirmation Screen
   ========================================================================== */
function showConfirmationScreen(booking, payment) {
  const grid = document.getElementById('bentoGrid');
  const hero = document.getElementById('bentoHero');
  const ribbon = document.getElementById('floatingRibbon');
  const confBox = document.getElementById('confirmationBox');

  if (grid) grid.style.display = 'none';
  if (hero) hero.style.display = 'none';
  if (ribbon) ribbon.style.display = 'none';
  if (!confBox) return;

  confBox.style.display = 'block';

  const ref = booking ? booking.bookingReference : ('SC-' + Math.floor(100000 + Math.random() * 900000));
  const amount = booking ? (booking.totalAmount || bookingState.service.price) : bookingState.service.price;
  const isPaid = (payment && payment.status === 'PAID') || (booking && booking.paymentStatus === 'PAID');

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
    <div style="background:#FFFFFF; border:2px solid #09090B; border-radius:20px; padding:36px; text-align:center; box-shadow:0 8px 30px rgba(0,0,0,0.06);">
      <div style="width:68px; height:68px; border-radius:50%; background:#09090B; color:#FFFFFF; display:flex; align-items:center; justify-content:center; margin:0 auto 18px; font-size:28px;">✓</div>
      <h2 style="font-size:1.8rem; font-weight:900; color:#09090B; margin-bottom:6px;">Appointment Confirmed!</h2>
      <p style="color:#71717A; font-size:1rem; margin-bottom:24px;">Your chair at StyleCut by Scissors is reserved.</p>

      <div style="background:#F8F9FA; border:1.5px solid #E4E4E7; border-radius:12px; padding:14px 20px; margin-bottom:24px; display:flex; justify-content:space-between; align-items:center;">
        <span style="font-size:0.82rem; font-weight:700; text-transform:uppercase; color:#71717A;">Booking Reference</span>
        <strong style="font-size:1.2rem; font-weight:900; color:#09090B;">#${escapeHtml(ref)}</strong>
      </div>

      <div style="text-align:left; border-top:1px dashed #E4E4E7; border-bottom:1px dashed #E4E4E7; padding:16px 0; margin-bottom:24px;">
        <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
          <span style="color:#71717A;">Service</span>
          <strong>${escapeHtml(bookingState.service ? bookingState.service.name : '')}</strong>
        </div>
        <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
          <span style="color:#71717A;">Master Stylist</span>
          <strong>${escapeHtml(bookingState.barber ? bookingState.barber.name : 'Any Available')}</strong>
        </div>
        <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
          <span style="color:#71717A;">Schedule</span>
          <strong>${formatDisplayDate(bookingState.date)} at ${escapeHtml(bookingState.timeSlot)}</strong>
        </div>
        <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
          <span style="color:#71717A;">Payment</span>
          <span style="font-weight:800; font-size:0.8rem; padding:3px 8px; border-radius:9999px; background:${isPaid ? '#09090B' : '#F4F4F5'}; color:${isPaid ? '#FFFFFF' : '#09090B'};">
            ${isPaid ? 'PAID ONLINE (Razorpay)' : 'PAY AT SALON'}
          </span>
        </div>
        <div style="display:flex; justify-content:space-between; margin-top:12px; padding-top:12px; border-top:1px solid #F4F4F5;">
          <span style="font-weight:700; color:#09090B;">Total Amount</span>
          <strong style="font-size:1.2rem; color:#09090B;">₹${amount}</strong>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:10px;">
        <a href="https://wa.me/919876543210?text=${whatsappText}" target="_blank" rel="noopener noreferrer" style="display:flex; align-items:center; justify-content:center; gap:8px; padding:12px; border-radius:10px; background:#25D366; color:#FFFFFF; font-weight:800; text-decoration:none;">
          💬 Open in WhatsApp
        </a>
        <div style="display:flex; gap:10px;">
          <a href="my-bookings.html" class="btn btn-outline" style="flex:1; border-radius:10px; font-weight:700; text-align:center;">View My Bookings</a>
          <a href="index.html" class="btn btn-primary" style="flex:1; border-radius:10px; font-weight:700; text-align:center;">Home</a>
        </div>
      </div>
    </div>
  `;
}
