/**
 * StyleCut by Scissors - Customer My Bookings Script
 * Loads customer appointments, status badges, details modal, cancellation & rescheduling
 */

let myBookings = [];

document.addEventListener('DOMContentLoaded', () => {
  const user = API.getCurrentUser();
  if (!user) {
    window.location.href = 'login.html?redirect=my-bookings.html';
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
    renderBookingsList();
  } catch (err) {
    console.warn('Backend unavailable, showing demo bookings');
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
    renderBookingsList();
  }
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
        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom: 12px; border-bottom: 1px solid var(--color-border); padding-bottom: 12px;">
          <div>
            <span style="font-size:0.75rem; color:var(--color-text-muted); font-weight:700;">BOOKING REFERENCE</span>
            <h3 style="font-size:1.25rem;">#${escapeHtml(b.bookingReference)}</h3>
          </div>
          <div style="display:flex; gap:8px;">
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
