/* ============================================================
   NOVARA SYSTEMS — script.js
   Vanilla JS — starfield, scroll reveals, nav tracking, forms
   ============================================================ */

(function () {
  'use strict';

  // Respect reduced motion
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ===========================================================
     1. STARFIELD (Canvas-based, layered parallax)
     =========================================================== */
  const initStarfield = () => {
    const canvas = document.getElementById('starfield');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let width = 0, height = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    let stars = [];
    let rafId = null;
    let scrollY = 0;

    const STAR_COUNT_DESKTOP = 180;
    const STAR_COUNT_MOBILE = 90;

    const resize = () => {
      width = canvas.offsetWidth;
      height = canvas.offsetHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
      createStars();
    };

    const createStars = () => {
      const count = width < 768 ? STAR_COUNT_MOBILE : STAR_COUNT_DESKTOP;
      stars = [];
      for (let i = 0; i < count; i++) {
        // 3 layers: far (slow), mid, near (fast)
        const layer = Math.random() < 0.6 ? 0 : (Math.random() < 0.7 ? 1 : 2);
        const size = layer === 0 ? Math.random() * 0.8 + 0.3 :
                     layer === 1 ? Math.random() * 1.1 + 0.6 :
                                   Math.random() * 1.6 + 1;
        stars.push({
          x: Math.random() * width,
          y: Math.random() * height,
          size,
          baseOpacity: layer === 0 ? Math.random() * 0.4 + 0.2 :
                       layer === 1 ? Math.random() * 0.5 + 0.3 :
                                     Math.random() * 0.6 + 0.4,
          twinkleSpeed: Math.random() * 0.003 + 0.001,
          twinkleOffset: Math.random() * Math.PI * 2,
          layer,
          hue: Math.random() < 0.85 ? 190 : 270, // cyan or violet tint
        });
      }
    };

    const draw = (time) => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        // Parallax: deeper layers move less with scroll
        const parallaxFactor = s.layer === 0 ? 0.05 : s.layer === 1 ? 0.15 : 0.3;
        const y = (s.y - scrollY * parallaxFactor) % height;
        const adjustedY = y < 0 ? y + height : y;

        // Twinkle
        const twinkle = 0.6 + Math.sin(time * s.twinkleSpeed + s.twinkleOffset) * 0.4;
        const alpha = s.baseOpacity * twinkle;

        const color = s.hue === 190
          ? `rgba(94, 231, 255, ${alpha})`
          : `rgba(192, 132, 252, ${alpha})`;

        ctx.beginPath();
        ctx.arc(s.x, adjustedY, s.size, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();

        // Glow for larger stars
        if (s.size > 1.2) {
          ctx.beginPath();
          ctx.arc(s.x, adjustedY, s.size * 3, 0, Math.PI * 2);
          const glowColor = s.hue === 190
            ? `rgba(94, 231, 255, ${alpha * 0.15})`
            : `rgba(192, 132, 252, ${alpha * 0.15})`;
          ctx.fillStyle = glowColor;
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    const onScroll = () => { scrollY = window.scrollY; };

    if (prefersReducedMotion) {
      // Static starfield — draw once
      resize();
      draw(0);
      cancelAnimationFrame(rafId);
    } else {
      resize();
      rafId = requestAnimationFrame(draw);
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 150);
    });
  };

  /* ===========================================================
     2. SCROLL REVEAL (IntersectionObserver)
     =========================================================== */
  const initScrollReveal = () => {
    const els = document.querySelectorAll('.reveal');
    if (!els.length) return;

    if (prefersReducedMotion) {
      els.forEach(el => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

    els.forEach(el => observer.observe(el));
  };

  /* ===========================================================
     3. NAVIGATION — scroll state + active link tracking
     =========================================================== */
  const initNav = () => {
    const nav = document.getElementById('nav');
    const navLinks = document.querySelectorAll('[data-nav]');
    const sections = ['home', 'about', 'vision', 'contact']
      .map(id => document.getElementById(id))
      .filter(Boolean);

    // Scroll state (opaque bg after scrolling)
    const onScroll = () => {
      if (window.scrollY > 40) nav.classList.add('is-scrolled');
      else nav.classList.remove('is-scrolled');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Active section tracking via IntersectionObserver
    const setActive = (id) => {
      navLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href === '#' + id) link.classList.add('is-active');
        else link.classList.remove('is-active');
      });
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, {
      rootMargin: '-40% 0px -55% 0px',
      threshold: 0,
    });

    sections.forEach(s => observer.observe(s));

    // Smooth scroll with offset for fixed nav
    document.querySelectorAll('a[href^="#"]').forEach(link => {
      link.addEventListener('click', (e) => {
        const href = link.getAttribute('href');
        if (!href || href === '#') return;
        const target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        const offset = 80;
        const top = target.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      });
    });
  };

  /* ===========================================================
     4. MOBILE MENU
     =========================================================== */
  const initMobileMenu = () => {
    const toggle = document.getElementById('navToggle');
    const menu = document.getElementById('mobileMenu');
    const mobileLinks = document.querySelectorAll('[data-mobile-nav]');
    if (!toggle || !menu) return;

    const open = () => {
      toggle.classList.add('is-open');
      menu.classList.add('is-open');
      menu.setAttribute('aria-hidden', 'false');
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Close menu');
      document.body.style.overflow = 'hidden';
    };
    const close = () => {
      toggle.classList.remove('is-open');
      menu.classList.remove('is-open');
      menu.setAttribute('aria-hidden', 'true');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open menu');
      document.body.style.overflow = '';
    };

    toggle.addEventListener('click', () => {
      if (menu.classList.contains('is-open')) close();
      else open();
    });

    mobileLinks.forEach(link => link.addEventListener('click', close));

    // Close on escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) close();
    });
  };

  /* ===========================================================
     5. EMAIL FORMS — client-side validation + success state
     =========================================================== */
  const initForms = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    const handleSubmit = (form, inputSel, msgSel) => {
      const input = form.querySelector(inputSel);
      const msg = form.querySelector(msgSel);
      if (!input || !msg) return;

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const value = input.value.trim();

        msg.classList.remove('is-success', 'is-error');

        if (!value) {
          msg.textContent = 'Please enter your email address.';
          msg.classList.add('is-error');
          input.focus();
          return;
        }
        if (!emailRegex.test(value)) {
          msg.textContent = 'That doesn\'t look like a valid email.';
          msg.classList.add('is-error');
          input.focus();
          return;
        }

        // Success state (no backend — just UI feedback)
        msg.textContent = '✓ You\'re on the list. We\'ll be in touch.';
        msg.classList.add('is-success');
        input.value = '';
        input.blur();

        // Subtle button feedback
        const btn = form.querySelector('button[type="submit"]');
        if (btn) {
          btn.style.pointerEvents = 'none';
          setTimeout(() => { btn.style.pointerEvents = ''; }, 2000);
        }
      });
    };

    const heroForm = document.getElementById('heroForm');
    const notifyForm = document.getElementById('notifyForm');

    if (heroForm) handleSubmit(heroForm, '#heroEmail', '#heroFormMsg');
    if (notifyForm) handleSubmit(notifyForm, '#notifyEmail', '#notifyFormMsg');
  };

  /* ===========================================================
     6. CARD TILT (subtle, desktop only)
     =========================================================== */
  const initCardTilt = () => {
    if (prefersReducedMotion || window.matchMedia('(hover: none)').matches) return;

    const cards = document.querySelectorAll('.card');
    cards.forEach(card => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const cx = rect.width / 2;
        const cy = rect.height / 2;
        const rotateX = ((y - cy) / cy) * -2.5;
        const rotateY = ((x - cx) / cx) * 2.5;
        card.style.transform = `translateY(-4px) perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  };

  /* ===========================================================
     INIT
     =========================================================== */
  const init = () => {
    initStarfield();
    initScrollReveal();
    initNav();
    initMobileMenu();
    initForms();
    initCardTilt();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();