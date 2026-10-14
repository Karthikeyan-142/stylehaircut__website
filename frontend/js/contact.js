/**
 * StyleCut by Scissors - Contact & Inquiries Script
 */

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('contactForm');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('cName').value.trim();
      const phone = document.getElementById('cPhone').value.trim();
      const message = document.getElementById('cMessage').value.trim();

      if (!name || !message) {
        showToast('Please fill in your name and message.');
        return;
      }

      showToast('Thank you! Your message has been sent to Scissors Barbershop.');
      form.reset();
    });
  }
});
