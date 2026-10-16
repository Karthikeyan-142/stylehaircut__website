/**
 * React Bits Stepper Engine
 * https://reactbits.dev/components/stepper
 * Smooth glider spring navigation, pane slide transitions, and dynamic step indicators
 */
(function () {
  'use strict';

  class StepperInstance {
    constructor(element, options = {}) {
      this.root = typeof element === 'string' ? document.querySelector(element) : element;
      if (!this.root) return;

      this.options = Object.assign({
        totalSteps: 8,
        initialStep: 1,
        onStepChange: () => {},
        stepLabels: [
          { title: 'Style', desc: 'Hairstyle' },
          { title: 'Service', desc: 'Salon tier' },
          { title: 'Barber', desc: 'Stylist' },
          { title: 'Date', desc: 'Schedule' },
          { title: 'Time', desc: 'Slot' },
          { title: 'Details', desc: 'Customer' },
          { title: 'Review', desc: 'Summary' },
          { title: 'Payment', desc: 'Confirm' }
        ],
        nextLabels: [
          'Continue to Services →',
          'Continue to Barber →',
          'Continue to Date →',
          'Load Available Slots →',
          'Customer Details →',
          'Review Summary →',
          'Payment Options →',
          'Confirm & Proceed →'
        ]
      }, options);

      this.currentStep = this.options.initialStep;
      this.previousStep = null;
      this.maxReachedStep = this.options.initialStep;

      this.track = this.root.querySelector('.stepper__track');
      this.glider = this.root.querySelector('.stepper__glider');
      this.viewport = this.root.querySelector('.stepper__viewport');
      this.panes = Array.from(this.root.querySelectorAll('.stepper__pane'));
      this.backBtn = this.root.querySelector('#stepperBackBtn');
      this.nextBtn = this.root.querySelector('#stepperNextBtn');
      this.nextBtnLabel = this.root.querySelector('#stepperNextBtnLabel');
      this.footerWrap = this.root.querySelector('#stepperFooterWrap');

      this.init();
    }

    init() {
      this.renderTrackSegments();
      this.bindEvents();

      // Initial placement
      requestAnimationFrame(() => {
        this.updateGlider(false);
        this.updatePanes(1, 1);
        this.updateFooter();
      });

      if (window.ResizeObserver && this.track) {
        new ResizeObserver(() => this.updateGlider(false)).observe(this.track);
      }
    }

    renderTrackSegments() {
      if (!this.track) return;
      this.track.innerHTML = '';

      // Recreate glider inside track
      this.glider = document.createElement('span');
      this.glider.className = 'stepper__glider';
      this.glider.setAttribute('aria-hidden', 'true');
      this.track.appendChild(this.glider);

      // Create segments
      this.segments = [];
      for (let i = 1; i <= this.options.totalSteps; i++) {
        const meta = this.options.stepLabels[i - 1] || { title: `Step ${i}`, desc: '' };
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'stepper__segment';
        btn.dataset.step = i;
        btn.dataset.status = i === 1 ? 'active' : 'upcoming';
        btn.setAttribute('aria-label', `Step ${i}: ${meta.title}`);

        btn.innerHTML = `
          <span class="stepper__badge" data-status="${i === 1 ? 'active' : 'upcoming'}">
            <span class="stepper__badge-text">${i}</span>
          </span>
          <span class="stepper__text">
            <span class="stepper__title">${meta.title}</span>
            <span class="stepper__description">${meta.desc}</span>
          </span>
        `;

        btn.addEventListener('click', () => {
          // Allow clicking previously completed steps or current step
          if (i <= this.maxReachedStep) {
            if (typeof window.goToStep === 'function') {
              window.goToStep(i);
            } else {
              this.goTo(i);
            }
          }
        });

        this.track.appendChild(btn);
        this.segments.push(btn);
      }
    }

    updateGlider(animate = true) {
      if (!this.glider || !this.segments || !this.segments[this.currentStep - 1]) return;
      const target = this.segments[this.currentStep - 1];

      if (!animate) {
        this.glider.style.transition = 'none';
      } else {
        this.glider.style.transition = '';
      }

      const left = target.offsetLeft;
      const top = target.offsetTop;
      const width = target.offsetWidth;
      const height = target.offsetHeight;

      this.glider.style.transform = `translate3d(${left}px, ${top}px, 0)`;
      this.glider.style.width = `${width}px`;
      this.glider.style.height = `${height}px`;
      this.glider.style.opacity = '1';

      // Auto scroll track into view on mobile
      if (this.track && (this.track.scrollWidth > this.track.clientWidth)) {
        const scrollTarget = left - (this.track.clientWidth / 2) + (width / 2);
        this.track.scrollTo({ left: Math.max(0, scrollTarget), behavior: 'smooth' });
      }
    }

    updateSegments() {
      if (!this.segments) return;

      this.segments.forEach((seg, idx) => {
        const stepNum = idx + 1;
        const badge = seg.querySelector('.stepper__badge');
        const badgeText = seg.querySelector('.stepper__badge-text');

        if (stepNum < this.currentStep) {
          seg.dataset.status = 'complete';
          badge.dataset.status = 'complete';
          badge.innerHTML = `
            <svg class="stepper__check-icon" viewBox="0 0 24 24">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          `;
          seg.disabled = false;
        } else if (stepNum === this.currentStep) {
          seg.dataset.status = 'active';
          badge.dataset.status = 'active';
          badge.innerHTML = `<span class="stepper__badge-text">${stepNum}</span>`;
          seg.disabled = false;
        } else {
          seg.dataset.status = 'upcoming';
          badge.dataset.status = 'upcoming';
          badge.innerHTML = `<span class="stepper__badge-text">${stepNum}</span>`;
          seg.disabled = stepNum > this.maxReachedStep;
        }
      });
    }

    updatePanes(newStep, oldStep) {
      const direction = newStep >= oldStep ? 'right' : 'left';
      const animClass = direction === 'right' ? 'stepper__pane--slide-in-right' : 'stepper__pane--slide-in-left';

      this.panes.forEach((pane, idx) => {
        const stepNum = idx + 1;
        pane.classList.remove('active', 'stepper__pane--slide-in-right', 'stepper__pane--slide-in-left');

        if (stepNum === newStep || (newStep > this.options.totalSteps && idx === this.panes.length - 1)) {
          pane.classList.add('active', animClass);
        }
      });

      // Synchronize height smoothly
      if (this.viewport) {
        requestAnimationFrame(() => {
          const activePane = (newStep > this.options.totalSteps)
            ? this.panes[this.panes.length - 1]
            : this.panes[newStep - 1];
          if (activePane) {
            this.viewport.style.height = `${activePane.offsetHeight + 10}px`;
            setTimeout(() => {
              if (activePane) {
                this.viewport.style.height = `${activePane.offsetHeight + 10}px`;
              }
            }, 300);
          }
        });
      }
    }

    updateFooter() {
      if (!this.footerWrap) return;

      // Completed / Confirmation screen hides footer
      if (this.currentStep > this.options.totalSteps) {
        this.footerWrap.setAttribute('data-hidden', 'true');
        if (this.glider) this.glider.style.opacity = '0';
        return;
      }

      this.footerWrap.removeAttribute('data-hidden');

      // Back button visibility
      if (this.backBtn) {
        if (this.currentStep <= 1) {
          this.backBtn.setAttribute('data-hidden', 'true');
        } else {
          this.backBtn.removeAttribute('data-hidden');
        }
      }

      // Next button label
      if (this.nextBtnLabel) {
        const label = this.options.nextLabels[this.currentStep - 1] || 'Continue →';
        this.nextBtnLabel.textContent = label;
      }
    }

    goTo(stepNumber) {
      if (stepNumber < 1) return;
      const oldStep = this.currentStep;
      this.previousStep = oldStep;
      this.currentStep = stepNumber;

      if (this.currentStep > this.maxReachedStep) {
        this.maxReachedStep = this.currentStep;
      }

      this.updateSegments();
      this.updateGlider(true);
      this.updatePanes(this.currentStep, oldStep);
      this.updateFooter();

      this.options.onStepChange(this.currentStep, oldStep);
    }

    bindEvents() {
      // Re-adjust height on window resize
      window.addEventListener('resize', () => {
        const activePane = this.panes[this.currentStep - 1];
        if (activePane && this.viewport) {
          this.viewport.style.height = `${activePane.offsetHeight + 10}px`;
        }
      }, { passive: true });
    }
  }

  window.StepperInstance = StepperInstance;
})();
