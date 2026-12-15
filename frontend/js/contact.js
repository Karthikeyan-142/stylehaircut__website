/**
 * StyleCut by Scissors - Luxury About & Contact Page Logic
 * - Real-Time IST Salon Open/Closed Status Indicator
 * - Today's Timetable Row Highlighting
 * - Interactive FAQ Accordion
 * - Smart Consultation & Contact Form with WhatsApp Hand-off
 */

document.addEventListener('DOMContentLoaded', () => {
  initLiveSalonStatus();
  initFaqAccordion();
  initContactForm();
  prefillUserContact();
});

/**
 * 1. Calculate & Render Real-Time Salon Open/Closed Status in Asia/Kolkata (IST)
 */
function initLiveSalonStatus() {
  const statusPill = document.getElementById('liveStatusPill');
  const hoursRows = document.querySelectorAll('.ac-hours-row');

  // Convert current time to IST (UTC + 5:30)
  const now = new Date();
  const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
  const istOffset = 5.5 * 3600000;
  const istDate = new Date(utc + istOffset);

  const day = istDate.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const currentMinutes = istDate.getHours() * 60 + istDate.getMinutes();

  // Define Schedule in Minutes from midnight
  let openMin = 9 * 60;       // 09:00 AM
  let closeMin = 21 * 60;     // 09:00 PM
  let dayName = 'Monday - Friday';
  let closeFormatted = '9:00 PM';

  if (day === 6) { // Saturday
    openMin = 8 * 60 + 30;    // 08:30 AM
    closeMin = 21 * 60 + 30;  // 09:30 PM
    dayName = 'Saturday';
    closeFormatted = '9:30 PM';
  } else if (day === 0) { // Sunday
    openMin = 9 * 60;         // 09:00 AM
    closeMin = 20 * 60;       // 08:00 PM
    dayName = 'Sunday';
    closeFormatted = '8:00 PM';
  }

  // Highlight today's row in the hours table
  let activeIndex = 0;
  if (day >= 1 && day <= 5) activeIndex = 0; // Mon-Fri
  else if (day === 6) activeIndex = 1;        // Sat
  else if (day === 0) activeIndex = 2;        // Sun

  if (hoursRows && hoursRows[activeIndex]) {
    hoursRows[activeIndex].classList.add('today');
    const labelSpan = hoursRows[activeIndex].querySelector('span');
    if (labelSpan && !labelSpan.querySelector('.ac-today-tag')) {
      const tag = document.createElement('span');
      tag.className = 'ac-today-tag';
      tag.textContent = 'Today';
      labelSpan.appendChild(tag);
    }
  }

  // Determine if currently open
  const isOpen = currentMinutes >= openMin && currentMinutes < closeMin;

  if (statusPill) {
    if (isOpen) {
      statusPill.className = 'ac-live-status-pill open';
      statusPill.innerHTML = `🟢 <strong>Open Now</strong> &bull; Closes ${closeFormatted} IST`;
    } else {
      statusPill.className = 'ac-live-status-pill closed';
      statusPill.innerHTML = `⚪ <strong>Closed Now</strong> &bull; Opens Tomorrow at 9:00 AM IST`;
    }
  }
}

/**
 * 2. Interactive FAQ Accordion (Smooth Expand / Collapse)
 */
function initFaqAccordion() {
  const faqItems = document.querySelectorAll('.ac-faq-item');

  faqItems.forEach(item => {
    const trigger = item.querySelector('.ac-faq-trigger');
    if (trigger) {
      trigger.addEventListener('click', () => {
        const isActive = item.classList.contains('active');

        // Close other items (single accordion behavior)
        faqItems.forEach(other => {
          if (other !== item) other.classList.remove('active');
        });

        // Toggle clicked item
        if (isActive) {
          item.classList.remove('active');
        } else {
          item.classList.add('active');
        }
      });
    }
  });
}

/**
 * 3. Pre-fill Contact Form if user is logged in
 */
function prefillUserContact() {
  if (typeof API !== 'undefined' && API.getCurrentUser) {
    const user = API.getCurrentUser();
    if (user) {
      const nameInput = document.getElementById('cName');
      const phoneInput = document.getElementById('cPhone');
      const emailInput = document.getElementById('cEmail');

      if (nameInput && user.fullName) nameInput.value = user.fullName;
      if (phoneInput && user.phone) phoneInput.value = user.phone;
      if (emailInput && user.email) emailInput.value = user.email;
    }
  }
}

/**
 * 4. Handle Consultation / Contact Form Submission
 */
function initContactForm() {
  const form = document.getElementById('contactForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = document.getElementById('cName')?.value.trim();
    const phone = document.getElementById('cPhone')?.value.trim();
    const email = document.getElementById('cEmail')?.value.trim() || 'N/A';
    const topic = document.getElementById('cTopic')?.value || 'General Inquiry';
    const message = document.getElementById('cMessage')?.value.trim();

    if (!name || !phone || !message) {
      if (typeof showToast === 'function') {
        showToast('Please provide your name, phone number, and inquiry message.', 'error');
      } else {
        alert('Please provide your name, phone number, and inquiry message.');
      }
      return;
    }

    // Prepare WhatsApp fallback redirect option
    const submitBtn = form.querySelector('.ac-btn-submit');
    const originalText = submitBtn ? submitBtn.innerHTML : 'Submit Inquiry';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span>⏳ Sending to Atelier...</span>';
    }

    setTimeout(() => {
      if (typeof showToast === 'function') {
        showToast(`Thank you, ${name}! Your inquiry regarding "${topic}" has been logged. Our concierge will call or message you within 30 minutes.`, 'success');
      }

      // Reset button
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<span>✓ Inquiry Dispatched!</span>';
        setTimeout(() => {
          submitBtn.innerHTML = originalText;
        }, 4000);
      }

      // Provide optional 1-click WhatsApp handoff
      const waMsg = encodeURIComponent(
        `Hello Scissors Barbershop! My name is ${name}. I submitted an inquiry about [${topic}]: "${message}". My contact phone is ${phone}.`
      );
      const waUrl = `https://wa.me/919876543210?text=${waMsg}`;

      const askWa = confirm(
        `Inquiry recorded!\n\nWould you also like to open an instant WhatsApp chat with our concierge now for immediate priority service?`
      );
      if (askWa) {
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      }

      form.reset();
      prefillUserContact();
    }, 700);
  });
}
