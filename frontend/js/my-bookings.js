/**
 * StyleCut by Scissors - Customer My Bookings Script
 * Loads customer appointments, status badges, details modal, cancellation & rescheduling
 */

let myBookings = [];

document.addEventListener('DOMContentLoaded', () => {
  const user = API.getCurrentUser();
  if (!user) {
    if (typeof window.navigateSoft === 'function') {
      window.navigateSoft('login.html?redirect=my-bookings.html');
    } else {
      window.location.href = 'login.html?redirect=my-bookings.html';
    }
    return;
  }

  loadCustomerBookings();
});

async function loadCustomerBookings() {
  const listContainer = document.getElementById('bookingsList');
  if (!listContainer) return;

  listContainer.innerHTML = '<div style="text-align:center; padding:40px;">Fetching your appointments...</div>';

  try {
    const data = await API.get('/customer/bookings');
    myBookings = data || [];
  } catch (err) {
    console.warn('Backend unavailable, loading synced local bookings');
    myBookings = [];
  }

  // Merge any customer bookings stored locally in browser from booking.html
  try {
    const user = API.getCurrentUser();
    const userEmail = user && user.email ? user.email.toLowerCase() : '';
    const savedRaw = localStorage.getItem('stylecut_admin_bookings');
    if (savedRaw) {
      const savedList = JSON.parse(savedRaw);
      if (Array.isArray(savedList)) {
        savedList.forEach(sb => {
          const sbEmail = (sb.customerEmail || '').toLowerCase();
          const matchesUser = !sb.isOffline && !sb.isWalkin && (!sbEmail || !userEmail || sbEmail === userEmail);
          const exists = myBookings.some(b =>
            (sb.bookingReference && b.bookingReference === sb.bookingReference) ||
            (sb.id && b.id === sb.id)
          );
          if (matchesUser && !exists) {
            myBookings.unshift(sb);
          }
        });
      }
    }
  } catch (e) {}

  if (myBookings.length === 0) {
    myBookings = [
      {
        id: 101,
        bookingReference: 'SC-839201',
        serviceName: 'Premium Haircut',
        hairstyleName: 'Mid Fade',
        barberName: 'Arjun Sharma',
        appointmentDate: '2026-10-18',
        startTime: '10:30',
        endTime: '11:15',
        totalAmount: 250,
        amountPaid: 250,
        balanceDue: 0,
        bookingStatus: 'CONFIRMED',
        paymentStatus: 'PAID',
        transactionReference: 'pay_rzp_demo_8392'
      }
    ];
  }
  renderBookingsList();
}

function renderBookingsList() {
  const container = document.getElementById('bookingsList');
  if (!container) return;

  if (myBookings.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding: 60px 20px; border: 1px dashed var(--color-border);">
        <h3>No Appointments Found</h3>
        <p style="margin: 8px 0 20px;">You have not made any bookings yet.</p>
        <a href="booking.html" class="btn btn-primary">Book Your First Haircut</a>
      </div>
    `;
    return;
  }

  container.innerHTML = myBookings.map(b => {
    const isCancelled = b.bookingStatus === 'CANCELLED';
    const isPaid = b.paymentStatus === 'PAID';
    return `
      <div class="summary-card" style="margin-bottom: 20px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px; margin-bottom: 12px; border-bottom: 1px solid var(--color-border); padding-bottom: 12px;">
          <div>
            <span style="font-size:0.75rem; color:var(--color-text-muted); font-weight:700;">BOOKING REFERENCE</span>
            <h3 style="font-size:1.2rem; word-break:break-word;">#${escapeHtml(b.bookingReference)}</h3>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            <span class="badge ${isPaid ? 'badge-confirmed' : 'badge-pending'}">${escapeHtml(b.paymentStatus)}</span>
            <span class="badge ${b.bookingStatus === 'CONFIRMED' ? 'badge-confirmed' : (isCancelled ? 'badge-cancelled' : 'badge-pending')}">${escapeHtml(b.bookingStatus)}</span>
          </div>
        </div>

        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 16px;">
          <div>
            <span style="font-size:0.8rem; color:var(--color-text-muted);">Service</span>
            <p><strong>${escapeHtml(b.serviceName || 'Haircut')}</strong></p>
          </div>
          <div>
            <span style="font-size:0.8rem; color:var(--color-text-muted);">Hairstyle</span>
            <p><strong>${escapeHtml(b.hairstyleName || 'Style Consultation')}</strong></p>
          </div>
          <div>
            <span style="font-size:0.8rem; color:var(--color-text-muted);">Stylist</span>
            <p><strong>${escapeHtml(b.barberName || 'Any Barber')}</strong></p>
          </div>
          <div>
            <span style="font-size:0.8rem; color:var(--color-text-muted);">Date &amp; Time</span>
            <p><strong>${escapeHtml(b.appointmentDate)} at ${escapeHtml(b.startTime)}</strong></p>
          </div>
          <div>
            <span style="font-size:0.8rem; color:var(--color-text-muted);">Total Price</span>
            <p><strong>₹${b.totalAmount}</strong> (Paid: ₹${b.amountPaid || 0})</p>
          </div>
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:10px; justify-content:flex-end; border-top:1px dashed var(--color-border); padding-top:12px;">
          <button class="btn btn-outline btn-sm" onclick="openReceiptModal(${b.id})">Receipt / WhatsApp</button>
          <button class="btn btn-outline btn-sm" onclick="openCustomerFeedbackModal(${b.id})">⭐ Review / Feedback</button>
          ${!isCancelled ? `
            <button class="btn btn-outline btn-sm" onclick="promptReschedule(${b.id})">Reschedule</button>
            <button class="btn btn-secondary btn-sm" onclick="confirmCancelBooking(${b.id})">Cancel Appointment</button>
          ` : '<span style="font-size:0.85rem; color:var(--color-text-muted); align-self:center;">Appointment has been cancelled</span>'}
        </div>
      </div>
    `;
  }).join('');
}

async function confirmCancelBooking(id) {
  if (!confirm('Are you sure you want to cancel this appointment? This action cannot be undone.')) {
    return;
  }

  try {
    await API.post(`/customer/bookings/${id}/cancel`, { reason: 'Customer requested cancellation' });
    showToast('Appointment cancelled successfully.');
    loadCustomerBookings();
  } catch (err) {
    showToast('Cancellation error: ' + err.message);
  }
}

async function promptReschedule(id) {
  const newDate = prompt('Enter new date (YYYY-MM-DD):');
  if (!newDate) return;
  const newTime = prompt('Enter new time slot (e.g. 11:00, 14:30):');
  if (!newTime) return;

  try {
    await API.post(`/customer/bookings/${id}/reschedule`, {
      newDate,
      newTime
    });
    showToast('Appointment rescheduled successfully.');
    loadCustomerBookings();
  } catch (err) {
    showToast('Rescheduling failed: ' + err.message);
  }
}

function openReceiptModal(id) {
  const b = myBookings.find(item => item.id == id);
  if (!b) return;

  const modal = document.getElementById('receiptModal');
  const modalContent = document.getElementById('receiptModalContent');
  if (!modal || !modalContent) return;

  const whatsappMsg = encodeURIComponent(
`STYLECUT APPOINTMENT RECEIPT
Shop: Scissors Barbershop
Booking Ref: #${b.bookingReference}
Service: ${b.serviceName}
Hairstyle: ${b.hairstyleName}
Barber: ${b.barberName}
Date: ${b.appointmentDate}
Time: ${b.startTime}
Total: ₹${b.totalAmount}
Status: ${b.bookingStatus} (${b.paymentStatus})`
  );

  modalContent.innerHTML = `
    <div style="border: 1px solid var(--color-border); padding: 20px; background:#FFFFFF;">
      <div style="text-align:center; margin-bottom:16px;">
        <h3 style="text-transform:uppercase;">Scissors Barbershop</h3>
        <p style="font-size:0.85rem; color:var(--color-text-muted);">StyleCut Online Booking System</p>
      </div>
      <div style="border-top:1px dashed var(--color-border); border-bottom:1px dashed var(--color-border); padding: 12px 0; margin-bottom:16px; font-size:0.9rem;">
        <p><strong>Ref:</strong> #${escapeHtml(b.bookingReference)}</p>
        <p><strong>Appointment:</strong> ${escapeHtml(b.appointmentDate)} at ${escapeHtml(b.startTime)}</p>
        <p><strong>Service:</strong> ${escapeHtml(b.serviceName)}</p>
        <p><strong>Hairstyle:</strong> ${escapeHtml(b.hairstyleName)}</p>
        <p><strong>Barber:</strong> ${escapeHtml(b.barberName)}</p>
        <p><strong>Total Paid:</strong> ₹${b.amountPaid || 0}</p>
        <p><strong>Gateway Transaction:</strong> ${escapeHtml(b.transactionReference || 'N/A')}</p>
      </div>

      <a href="https://wa.me/919876543210?text=${whatsappMsg}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm" style="width:100%; margin-bottom:12px;">
        💬 Share to WhatsApp
      </a>
      <button class="btn btn-outline btn-sm" style="width:100%;" onclick="closeReceiptModal()">Close</button>
    </div>
  `;

  modal.classList.add('active');
}

function closeReceiptModal() {
  const modal = document.getElementById('receiptModal');
  if (modal) modal.classList.remove('active');
}

function openCustomerFeedbackModal(id) {
  const b = myBookings.find(item => item.id == id);
  if (!b) return;

  const modal = document.getElementById('customerFeedbackModal');
  const modalContent = document.getElementById('customerFeedbackModalContent');
  if (!modal || !modalContent) return;

  modalContent.innerHTML = `
    <div>
      <h3 style="font-size:1.2rem; font-weight:800; margin-bottom:4px;">Atelier Haircut Feedback</h3>
      <p style="font-size:0.85rem; color:var(--color-text-muted); margin-bottom:16px;">
        Ref: <strong>#${escapeHtml(b.bookingReference)}</strong> &bull; Stylist: <strong>${escapeHtml(b.barberName || 'Master Barber')}</strong>
      </p>

      <div style="margin-bottom:14px;">
        <label style="display:block; font-size:0.8rem; font-weight:700; text-transform:uppercase; margin-bottom:6px;">Your Rating</label>
        <select id="custFeedbackRating" class="form-input" style="width:100%; padding:8px 12px; border-radius:6px; border:1px solid #D4D4D8;">
          <option value="5" selected>⭐⭐⭐⭐⭐ 5.0 - Master Craftsmanship / Excellent</option>
          <option value="4">⭐⭐⭐⭐ 4.0 - Very Good</option>
          <option value="3">⭐⭐⭐ 3.0 - Average (Comfort / AC / Minor delay)</option>
          <option value="2">⭐⭐ 2.0 - Poor / Asymmetry / Need Correction</option>
          <option value="1">⭐ 1.0 - Unacceptable</option>
        </select>
      </div>

      <div style="margin-bottom:14px;">
        <label style="display:block; font-size:0.8rem; font-weight:700; text-transform:uppercase; margin-bottom:6px;">Review Category</label>
        <select id="custFeedbackCategory" class="form-input" style="width:100%; padding:8px 12px; border-radius:6px; border:1px solid #D4D4D8;">
          <option value="Master Craftsmanship" selected>Master Craftsmanship &amp; Fade</option>
          <option value="Styling & Ambience">Styling &amp; Lounge Ambience</option>
          <option value="Beard Artistry">Beard Artistry</option>
          <option value="Wait Time Delay">Wait Time Delay</option>
          <option value="Styling / Cut Asymmetry">Styling / Cut Issue</option>
          <option value="Salon Facility & Comfort">Salon Comfort / AC</option>
          <option value="Billing / Payment">Billing / Payment Issue</option>
        </select>
      </div>

      <div style="margin-bottom:18px;">
        <label style="display:block; font-size:0.8rem; font-weight:700; text-transform:uppercase; margin-bottom:6px;">Details &amp; Notes</label>
        <textarea id="custFeedbackNotes" class="form-input" rows="3" placeholder="Tell our master barbers and atelier owner how your cut was..." style="width:100%; padding:10px 12px; border-radius:6px; border:1px solid #D4D4D8; font-family:inherit; font-size:0.85rem; box-sizing:border-box;"></textarea>
      </div>

      <div style="display:flex; justify-content:flex-end; gap:10px;">
        <button type="button" class="btn btn-secondary btn-sm" onclick="closeCustomerFeedbackModal()">Cancel</button>
        <button type="button" class="btn btn-primary btn-sm" onclick="submitCustomerFeedback(${b.id})">Submit Review ✓</button>
      </div>
    </div>
  `;

  modal.style.display = 'flex';
  modal.classList.add('active');
}

function closeCustomerFeedbackModal() {
  const modal = document.getElementById('customerFeedbackModal');
  if (modal) {
    modal.style.display = 'none';
    modal.classList.remove('active');
  }
}

function submitCustomerFeedback(bookingId) {
  const b = myBookings.find(item => item.id == bookingId);
  if (!b) return;

  const ratingEl = document.getElementById('custFeedbackRating');
  const catEl = document.getElementById('custFeedbackCategory');
  const notesEl = document.getElementById('custFeedbackNotes');

  const rating = parseInt(ratingEl ? ratingEl.value : '5') || 5;
  const category = catEl ? catEl.value : 'General Review';
  const notes = notesEl ? notesEl.value.trim() : '';

  const user = API.getCurrentUser() || {};
  const isProblem = rating <= 3;

  const newEntry = {
    id: Date.now(),
    customerName: user.name || user.fullName || 'Verified Client',
    customerPhone: user.phone || '+91 98450 12890',
    bookingReference: b.bookingReference || `SC-${b.id}`,
    barberName: b.barberName || 'Master Barber',
    serviceName: b.serviceName || 'Custom Haircut',
    rating: rating,
    category: category,
    isProblem: isProblem,
    problemDetails: notes || (isProblem ? `Client reported an issue regarding ${category}.` : `Client rated 5-stars for ${category}.`),
    status: isProblem ? 'OPEN' : 'RESOLVED',
    ownerNote: '',
    date: new Date().toISOString().replace('T', ' ').slice(0, 16)
  };

  try {
    let existing = [];
    const saved = localStorage.getItem('stylecut_admin_feedback');
    if (saved) existing = JSON.parse(saved);
    existing.unshift(newEntry);
    localStorage.setItem('stylecut_admin_feedback', JSON.stringify(existing));
    localStorage.removeItem('stylecut_feedback_cleared');
  } catch (e) {
    console.warn('Error saving feedback to localStorage:', e);
  }

  closeCustomerFeedbackModal();
  showToast(isProblem ? '⚠️ Your feedback has been forwarded to the atelier owner for review.' : '⭐ Thank you! Your review has been recorded.');
}
