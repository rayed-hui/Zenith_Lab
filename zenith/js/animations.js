(() => {
  const DURATION = 0.75;
  const EASE = 'power2.out';

  function hasGsap() {
    return typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  }

  function splitToWords(element, className) {
    if (!element || element.dataset.wordsSplit === 'true') return [];
    if (element.children.length > 0) return [];
    const text = element.textContent ? element.textContent.trim() : '';
    if (!text) return [];
    const words = text.split(/\s+/);
    element.dataset.wordsSplit = 'true';
    element.innerHTML = words.map((word) => `<span class="${className}">${word}</span>`).join(' ');
    return Array.from(element.querySelectorAll(`.${className}`));
  }

  function initHeroScene() {
    // Three.js hero is now handled by three-hero.js module
  }

  function initHeroHeadline() {
    const headline = document.getElementById('hero-headline');
    if (!headline || !hasGsap()) return;

    if (headline.dataset.heroPrepared !== 'true') {
      headline.dataset.heroPrepared = 'true';
      headline.querySelectorAll('.hero-word').forEach((word) => {
        word.style.opacity = '0';
        word.style.transform = 'translateY(24px)';
        word.style.clipPath = 'inset(0 0 100% 0)';
      });
    }

    const words = headline.querySelectorAll('.hero-word');
    if (!words.length) return;

    gsap.to(words, {
      clipPath: 'inset(0 0 0% 0)',
      y: 0,
      opacity: 1,
      duration: DURATION,
      ease: EASE,
      stagger: 0.1,
      clearProps: 'transform,opacity,clipPath'
    });
  }

  window.initHeroAnimations = () => {
    initHeroScene();
    initHeroHeadline();
  };

  /* ── Section heading word-by-word reveal ── */
  function initSectionHeadings() {
    if (!hasGsap()) return;
    document.querySelectorAll('section h2').forEach((heading) => {
      const words = splitToWords(heading, 'heading-word');
      if (!words.length) return;
      gsap.from(words, {
        scrollTrigger: { trigger: heading, start: 'top 88%', once: true },
        clipPath: 'inset(0 0 100% 0)',
        y: 24,
        opacity: 0,
        duration: 0.65,
        ease: 'power3.out',
        stagger: 0.07,
        clearProps: 'all'
      });
    });
  }

  /* ── ScrollTrigger reveal on every section ── */
  function initSectionReveals() {
    if (!hasGsap()) return;
    gsap.utils.toArray('section').forEach((section) => {
      const reveals = section.querySelectorAll('.reveal-up');
      if (reveals.length) {
        gsap.from(reveals, {
          scrollTrigger: { trigger: section, start: 'top 85%', once: true },
          y: 48,
          opacity: 0,
          duration: DURATION,
          ease: EASE,
          stagger: 0.08,
          clearProps: 'all'
        });
      }
    });
  }

  /* ── Service cards — stagger on scroll ── */
  function initServiceCards() {
    if (!hasGsap()) return;
    const servicesSection = document.getElementById('services');
    if (!servicesSection) return;
    const serviceCards = servicesSection.querySelectorAll('.glass-card');
    if (!serviceCards.length) return;
    gsap.from(serviceCards, {
      scrollTrigger: { trigger: servicesSection, start: 'top 80%', once: true },
      y: 60,
      opacity: 0,
      scale: 0.96,
      duration: 0.7,
      ease: 'back.out(1.4)',
      stagger: 0.1,
      clearProps: 'all'
    });
  }

  /* ── Stats counter — count up on scroll ── */
  function initStatsCounters() {
    if (!hasGsap()) return;

    // Find section containing stat counters or [data-count] elements
    const statCounters = document.querySelectorAll('.stat-counter');
    const dataCountEls = document.querySelectorAll('[data-count]');
    const allCounters = [...statCounters, ...dataCountEls];
    if (!allCounters.length) return;

    // Find parent stats section
    const statsSection = allCounters[0]?.closest('section');
    if (!statsSection) {
      // Animate individually
      allCounters.forEach((el) => animateCounter(el));
      return;
    }

    ScrollTrigger.create({
      trigger: statsSection,
      start: 'top 80%',
      once: true,
      onEnter: () => {
        allCounters.forEach((el) => animateCounter(el));
      }
    });
  }

  function animateCounter(el) {
    const target = +(el.dataset.count || el.dataset.value || el.getAttribute('data-value') || 0);
    if (!target) return;
    const suffix = el.dataset.suffix || '';
    const hasPlus = el.hasAttribute('data-plus');
    const hasPercent = el.hasAttribute('data-percent');

    gsap.to({ val: 0 }, {
      val: target,
      duration: 1.8,
      ease: 'power2.out',
      onUpdate() {
        const rounded = Math.round(this.targets()[0].val);
        let display = String(rounded);
        if (hasPlus) display += '+';
        if (hasPercent) display += '%';
        if (suffix) display += suffix;
        el.textContent = display;
      }
    });
  }

  /* ── Portfolio cards — scale in on scroll with hover lift ── */
  function initPortfolioCards() {
    if (!hasGsap()) return;
    const cards = document.querySelectorAll('.portfolio-card');
    cards.forEach((card, i) => {
      gsap.from(card, {
        scrollTrigger: { trigger: card, start: 'top 90%', once: true },
        y: 60,
        opacity: 0,
        scale: 0.92,
        duration: 0.7,
        ease: 'power2.out',
        delay: i * 0.08,
        clearProps: 'all'
      });
    });
  }

  /* ── Testimonials — fade + slide from alternating sides ── */
  function initTestimonials() {
    if (!hasGsap()) return;
    const testimonialCards = document.querySelectorAll('.hide-scrollbar > div');
    testimonialCards.forEach((card, i) => {
      gsap.from(card, {
        scrollTrigger: { trigger: card, start: 'top 90%', once: true },
        x: i % 2 === 0 ? -40 : 40,
        opacity: 0,
        duration: 0.7,
        ease: 'power2.out',
        delay: i * 0.1,
        clearProps: 'all'
      });
    });
  }

  /* ── Card stagger groups ── */
  function initCardAnimations() {
    if (!hasGsap()) return;
    const groups = document.querySelectorAll('[data-stagger]');
    groups.forEach((group) => {
      const cards = Array.from(group.children).filter((node) => node.nodeType === 1);
      if (!cards.length) return;
      gsap.from(cards, {
        y: 42,
        opacity: 0,
        duration: DURATION,
        ease: EASE,
        stagger: 0.12,
        clearProps: 'all',
        scrollTrigger: { trigger: group, start: 'top 90%', once: true }
      });
    });

    // Individual cards not in stagger groups
    const singleCards = document.querySelectorAll('.glass-card, .product-card, .team-card, .testimonial-card, [data-card]');
    singleCards.forEach((card) => {
      if (card.closest('[data-stagger]')) return;
      if (card.closest('#services')) return; // handled by initServiceCards
      gsap.from(card, {
        y: 40,
        opacity: 0,
        duration: DURATION,
        ease: EASE,
        clearProps: 'all',
        scrollTrigger: { trigger: card, start: 'top 86%', once: true }
      });
    });
  }

  /* ── FAQ Accordion ── */
  function initFaqAccordion() {
    const faqItems = Array.from(document.querySelectorAll('details')).filter((detail) => detail.querySelector('summary'));
    if (!faqItems.length) return;

    faqItems.forEach((item) => {
      const summary = item.querySelector('summary');
      const icon = summary ? summary.querySelector('i') : null;
      const answer = Array.from(item.children).find((child) => child.tagName !== 'SUMMARY');
      if (!summary || !answer) return;

      const startsOpen = item.hasAttribute('open');
      item.classList.toggle('is-open', startsOpen);
      answer.classList.add('faq-answer');
      answer.style.maxHeight = startsOpen ? `${answer.scrollHeight}px` : '0px';

      if (icon) {
        icon.classList.add('faq-chevron');
        icon.style.transform = startsOpen ? 'rotate(180deg)' : 'rotate(0deg)';
      }

      item.removeAttribute('open');

      summary.addEventListener('click', (event) => {
        event.preventDefault();
        const willOpen = !item.classList.contains('is-open');

        faqItems.forEach((other) => {
          const otherIcon = other.querySelector('summary i');
          const otherAnswer = Array.from(other.children).find((child) => child.tagName !== 'SUMMARY');
          if (!otherAnswer) return;

          if (other === item && willOpen) {
            other.classList.add('is-open');
            otherAnswer.style.maxHeight = `${otherAnswer.scrollHeight}px`;
            if (otherIcon) otherIcon.style.transform = 'rotate(180deg)';
          } else {
            other.classList.remove('is-open');
            otherAnswer.style.maxHeight = '0px';
            if (otherIcon) otherIcon.style.transform = 'rotate(0deg)';
          }
        });
      });
    });
  }

  /* ── Testimonial Drag Scroll ── */
  function initTestimonialDrag() {
    const scrollers = document.querySelectorAll('.hide-scrollbar');
    if (!scrollers.length) return;

    scrollers.forEach((scroller) => {
      let pressed = false;
      let startX = 0;
      let startLeft = 0;

      scroller.addEventListener('pointerdown', (e) => { pressed = true; startX = e.clientX; startLeft = scroller.scrollLeft; scroller.classList.add('cursor-grabbing'); });
      scroller.addEventListener('pointermove', (e) => { if (!pressed) return; scroller.scrollLeft = startLeft - (e.clientX - startX); });
      const end = () => { pressed = false; scroller.classList.remove('cursor-grabbing'); };
      scroller.addEventListener('pointerup', end);
      scroller.addEventListener('pointerleave', end);
      scroller.addEventListener('pointercancel', end);
    });
  }

  /* ── Init ── */
  document.addEventListener('DOMContentLoaded', () => {
    if (hasGsap()) {
      gsap.registerPlugin(ScrollTrigger);
    }

    initSectionReveals();
    initSectionHeadings();
    initServiceCards();
    initStatsCounters();
    initPortfolioCards();
    initTestimonials();
    initCardAnimations();
    initFaqAccordion();
    initTestimonialDrag();

    if (!document.getElementById('intro-overlay')) {
      window.initHeroAnimations();
    }

    // Refresh ScrollTrigger after setup
    if (hasGsap()) {
      ScrollTrigger.refresh();
    }

    // Failsafe: force all animated elements visible after 3s
    setTimeout(() => {
      document.querySelectorAll('.reveal-up, [data-stagger] > *, .glass-card, .portfolio-card, .heading-word, .hero-word, .reveal-card').forEach(el => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
    }, 3000);
  });

  // Also refresh ScrollTrigger on full page load
  window.addEventListener('load', () => {
    if (hasGsap()) {
      ScrollTrigger.refresh();
    }
  });
})();
