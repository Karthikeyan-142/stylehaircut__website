/**
 * StyleCut by Scissors - SplitText Typography Engine
 * Splits text into lines, words, and characters with staggered kinetic reveals.
 */

class SplitText {
  constructor(element, options = {}) {
    this.element = typeof element === 'string' ? document.querySelector(element) : element;
    if (!this.element) return;

    this.options = {
      type: options.type || 'lines,words,chars', // 'chars', 'words', 'lines'
      autoReveal: options.autoReveal !== false,
      delay: options.delay || 100,
      stagger: options.stagger || 0.03,
      ...options
    };

    this.originalHTML = this.element.innerHTML;
    this.originalText = this.element.textContent.trim();
    this.init();
  }

  init() {
    // Preserve screen-reader accessibility
    this.element.setAttribute('aria-label', this.originalText);
    this.element.classList.add('split-text-container');

    // Split by <br> or lines
    const rawLines = this.originalHTML.split(/<br\s*\/?>/i);
    let totalCharIndex = 0;
    let totalWordIndex = 0;

    const fragment = document.createDocumentFragment();

    rawLines.forEach((lineText, lineIdx) => {
      const lineSpan = document.createElement('span');
      lineSpan.className = 'split-line';
      lineSpan.setAttribute('aria-hidden', 'true');

      // Extract words
      const words = lineText.trim().split(/\s+/);
      words.forEach((wordText, wordIdx) => {
        if (!wordText) return;

        const wordSpan = document.createElement('span');
        wordSpan.className = 'split-word';

        if (this.options.type.includes('chars')) {
          // Split into characters
          const chars = Array.from(wordText);
          chars.forEach(char => {
            const charSpan = document.createElement('span');
            charSpan.className = 'split-char';
            charSpan.style.setProperty('--char-index', totalCharIndex);
            charSpan.textContent = char;
            wordSpan.appendChild(charSpan);
            totalCharIndex++;
          });
        } else {
          // Word only reveal
          const wordInner = document.createElement('span');
          wordInner.className = 'split-word-inner';
          wordInner.style.setProperty('--word-index', totalWordIndex);
          wordInner.textContent = wordText;
          wordSpan.appendChild(wordInner);
        }

        lineSpan.appendChild(wordSpan);

        // Add trailing space between words (except last in line)
        if (wordIdx < words.length - 1) {
          lineSpan.appendChild(document.createTextNode(' '));
        }

        totalWordIndex++;
      });

      fragment.appendChild(lineSpan);
    });

    this.element.innerHTML = '';
    this.element.appendChild(fragment);

    if (this.options.autoReveal) {
      this.observeAndAnimate();
    }
  }

  observeAndAnimate() {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          setTimeout(() => {
            this.animate();
          }, this.options.delay);
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });

    observer.observe(this.element);
  }

  animate() {
    this.element.classList.add('split-text-animated');

    // If part of hero-content, reveal siblings (description and CTA buttons)
    const parentHero = this.element.closest('.hero-content');
    if (parentHero) {
      parentHero.classList.add('revealed');
    }
  }

  reset() {
    this.element.classList.remove('split-text-animated');
    const parentHero = this.element.closest('.hero-content');
    if (parentHero) {
      parentHero.classList.remove('revealed');
    }
  }

  replay() {
    this.reset();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        this.animate();
      });
    });
  }
}

// Auto-initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  initSplitTextHero();
});

function initSplitTextHero() {
  // 1. Hero Tagline word-reveal
  const tagline = document.querySelector('.hero-tagline');
  if (tagline) {
    tagline.classList.add('split-word-reveal');
    new SplitText(tagline, { type: 'words', delay: 100 });
  }

  // 2. Hero Main Heading character-by-character reveal
  const heroTitle = document.querySelector('.hero-title');
  if (heroTitle) {
    window.heroSplitText = new SplitText(heroTitle, {
      type: 'lines,words,chars',
      delay: 250,
      stagger: 0.03
    });

    // Replay on click for interactive delight
    heroTitle.style.cursor = 'pointer';
    heroTitle.title = 'Click to replay SplitText animation';
    heroTitle.addEventListener('click', () => {
      if (window.heroSplitText) {
        window.heroSplitText.replay();
      }
    });
  }

  // 3. Section Titles on scroll
  document.querySelectorAll('.section-title').forEach((el, index) => {
    new SplitText(el, {
      type: 'lines,words,chars',
      delay: 50 + (index * 40)
    });
  });
}
