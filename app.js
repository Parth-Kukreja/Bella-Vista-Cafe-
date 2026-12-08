import { SKYBAR_SPACES } from './data.js';
import {
  validateReservationInput,
  generateBookingRef,
  validateNewsletterInput,
  computeManifestoLitCount,
} from './logic.js';

const RESERVATIONS_KEY = 'bellavista_reservations_v1';
const NEWSLETTER_KEY = 'bellavista_newsletter_v1';

export function loadReservations() {
  try {
    const raw = localStorage.getItem(RESERVATIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveReservation(record) {
  const list = loadReservations();
  list.unshift(record);
  try {
    localStorage.setItem(RESERVATIONS_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors in private browsing
  }
  return list;
}

export function removeReservation(refCode) {
  const list = loadReservations().filter((r) => r.ref !== refCode);
  try {
    localStorage.setItem(RESERVATIONS_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage errors
  }
  return list;
}

function initHeaderScroll() {
  const header = document.querySelector('[data-site-header]');
  if (!header || header.classList.contains('site-header--solid')) return;

  const update = () => {
    const scrolled = window.scrollY > 72;
    header.classList.toggle('is-scrolled', scrolled);
  };
  update();
  window.addEventListener('scroll', update, { passive: true });
}

function initMobileDrawer() {
  const openBtn = document.querySelector('[data-mobile-menu-open]');
  const drawer = document.querySelector('[data-mobile-drawer]');
  const closeBtn = document.querySelector('[data-mobile-menu-close]');
  if (!openBtn || !drawer || !closeBtn) return;

  const open = () => {
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    openBtn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('modal-open');
    closeBtn.focus();
  };

  const close = () => {
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    openBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('modal-open');
    openBtn.focus();
  };

  openBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  drawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      drawer.classList.remove('is-open');
      document.body.classList.remove('modal-open');
    });
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
      close();
    }
  });
}

function initBookingModal() {
  const modal = document.querySelector('[data-booking-modal]');
  if (!modal) return;

  const triggers = document.querySelectorAll('[data-open-booking]');
  const closeBtns = modal.querySelectorAll('[data-close-booking]');
  const form = modal.querySelector('[data-quick-booking-form]');
  const confirmBox = modal.querySelector('[data-quick-booking-confirm]');
  const resetBtn = modal.querySelector('[data-quick-booking-reset]');
  const dateInput = form?.querySelector('input[name="date"]');

  if (dateInput && !dateInput.value) {
    const today = new Date();
    dateInput.value = today.toISOString().slice(0, 10);
    dateInput.min = dateInput.value;
  }

  let lastTrigger = null;

  const openModal = (trigger) => {
    lastTrigger = trigger || null;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    const firstInput = modal.querySelector('input, select, button');
    if (firstInput) firstInput.focus();
  };

  const closeModal = () => {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  };

  triggers.forEach((btn) => {
    btn.addEventListener('click', () => openModal(btn));
  });

  closeBtns.forEach((btn) => btn.addEventListener('click', closeModal));

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) {
      closeModal();
    }
  });

  if (form && confirmBox) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const payload = {
        name: fd.get('name'),
        phone: fd.get('phone'),
        email: fd.get('email'),
        date: fd.get('date'),
        time: fd.get('time'),
        guests: Number(fd.get('guests')),
        zone: fd.get('zone'),
      };

      const { valid, errors } = validateReservationInput(payload);
      form.querySelectorAll('[data-error-for]').forEach((el) => {
        const key = el.getAttribute('data-error-for');
        el.textContent = errors[key] || '';
        const field = form.querySelector(`[name="${key}"]`);
        if (field) {
          field.setAttribute('aria-invalid', errors[key] ? 'true' : 'false');
        }
      });

      if (!valid) return;

      const ref = generateBookingRef(payload.date, Date.now());
      const record = {
        ref,
        ...payload,
        createdAt: new Date().toISOString(),
      };
      saveReservation(record);

      const codeEl = confirmBox.querySelector('[data-confirm-ref]');
      const summaryEl = confirmBox.querySelector('[data-confirm-summary]');
      if (codeEl) codeEl.textContent = `Reservation Confirmed · ${ref}`;
      if (summaryEl) {
        summaryEl.textContent = `${record.name} · Party of ${record.guests} in the ${record.zone} on ${record.date} at ${record.time}.`;
      }

      form.hidden = true;
      confirmBox.hidden = false;
      window.dispatchEvent(new CustomEvent('bellavista:reservation-updated'));
    });
  }

  if (resetBtn && form && confirmBox) {
    resetBtn.addEventListener('click', () => {
      form.reset();
      if (dateInput) dateInput.value = new Date().toISOString().slice(0, 10);
      form.hidden = false;
      confirmBox.hidden = true;
    });
  }
}

function initScrollReveals() {
  const elements = document.querySelectorAll('.reveal');
  if (!elements.length) return;

  if (!('IntersectionObserver' in window)) {
    elements.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  elements.forEach((el) => observer.observe(el));
}

function initManifestoScroll() {
  const container = document.querySelector('[data-manifesto]');
  if (!container) return;

  const text = container.textContent.trim();
  const words = text.split(/\s+/);
  container.textContent = '';

  const spans = words.map((word, index) => {
    const span = document.createElement('span');
    span.className = 'manifesto-word';
    span.textContent = index === words.length - 1 ? word : `${word} `;
    container.appendChild(span);
    return span;
  });

  const update = () => {
    const rect = container.getBoundingClientRect();
    const litCount = computeManifestoLitCount(rect.top, window.innerHeight, spans.length);
    spans.forEach((span, idx) => {
      span.classList.toggle('is-lit', idx < litCount);
    });
  };

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      update();
      ticking = false;
    });
  };

  update();
  window.addEventListener('scroll', onScroll, { passive: true });
}

function initParallax() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const items = Array.from(document.querySelectorAll('[data-parallax]'));
  if (!items.length) return;

  let rafId = null;
  const apply = () => {
    rafId = null;
    const vh = window.innerHeight;
    for (const el of items) {
      const rect = el.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > vh) continue;
      const speed = Number(el.getAttribute('data-parallax')) || 18;
      const progress = (rect.top + rect.height / 2 - vh / 2) / vh;
      el.style.transform = `translate3d(0, ${(progress * speed).toFixed(1)}px, 0)`;
    }
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!rafId) rafId = requestAnimationFrame(apply);
    },
    { passive: true }
  );
}

function initAmbientAudio() {
  const btn = document.querySelector('[data-listen-btn]');
  if (!btn) return;

  let ctx = null;
  let gain = null;
  let playing = false;

  const stop = () => {
    if (gain && ctx) {
      gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
      setTimeout(() => {
        if (!playing && ctx && ctx.state === 'running') {
          ctx.suspend().catch(() => {});
        }
      }, 380);
    }
    playing = false;
    btn.setAttribute('aria-pressed', 'false');
    const label = btn.querySelector('[data-listen-label]');
    if (label) label.textContent = 'Listen in';
  };

  const start = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!ctx) {
        ctx = new AudioCtx();
        gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.connect(ctx.destination);

        // Gentle warm lounge chord pad (Dmaj7 airy ambient drone)
        [146.83, 220.0, 277.18, 369.99].forEach((freq) => {
          const osc = ctx.createOscillator();
          const oscGain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          oscGain.gain.value = 0.012;
          osc.connect(oscGain);
          oscGain.connect(gain);
          osc.start();
        });
      }
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      gain.gain.linearRampToValueAtTime(0.75, ctx.currentTime + 0.6);
      playing = true;
      btn.setAttribute('aria-pressed', 'true');
      const label = btn.querySelector('[data-listen-label]');
      if (label) label.textContent = 'Lounge on';
    } catch {
      stop();
    }
  };

  btn.addEventListener('click', () => {
    if (playing) stop();
    else start();
  });
}

function initSpacesShowcase() {
  const list = document.querySelector('[data-spaces-list]');
  const caption = document.querySelector('[data-space-caption]');
  const bgImg = document.querySelector('[data-space-bg]');
  if (!list || !caption) return;

  const buttons = list.querySelectorAll('[data-space-id]');
  buttons.forEach((btn) => {
    const activate = () => {
      const id = btn.getAttribute('data-space-id');
      const space = SKYBAR_SPACES.find((s) => s.id === id);
      if (!space) return;
      buttons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      caption.textContent = `${space.description} (${space.capacity} · ${space.bestFor})`;
      if (bgImg && space.image && bgImg.getAttribute('src') !== space.image) {
        bgImg.setAttribute('src', space.image);
      }
    };
    btn.addEventListener('click', activate);
    btn.addEventListener('mouseenter', activate);
  });
}

function initCarousel() {
  const track = document.querySelector('[data-carousel-track]');
  const prevBtn = document.querySelector('[data-carousel-prev]');
  const nextBtn = document.querySelector('[data-carousel-next]');
  if (!track || !prevBtn || !nextBtn) return;

  const scrollStep = () => Math.max(290, track.clientWidth * 0.65);

  prevBtn.addEventListener('click', () => {
    track.scrollBy({ left: -scrollStep(), behavior: 'smooth' });
  });
  nextBtn.addEventListener('click', () => {
    track.scrollBy({ left: scrollStep(), behavior: 'smooth' });
  });
}

function initNewsletterForm() {
  const form = document.querySelector('[data-newsletter-form]');
  const confirm = document.querySelector('[data-newsletter-confirm]');
  if (!form || !confirm) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const payload = {
      firstName: fd.get('firstName'),
      email: fd.get('email'),
      seating: fd.get('seating'),
      consent: fd.get('consent') === 'on',
    };

    const { valid, errors } = validateNewsletterInput(payload);
    form.querySelectorAll('[data-error-for]').forEach((el) => {
      const key = el.getAttribute('data-error-for');
      el.textContent = errors[key] || '';
      const input = form.querySelector(`[name="${key}"]`);
      if (input) input.setAttribute('aria-invalid', errors[key] ? 'true' : 'false');
    });

    if (!valid) return;

    try {
      localStorage.setItem(NEWSLETTER_KEY, JSON.stringify({ ...payload, subscribedAt: new Date().toISOString() }));
    } catch {
      // Ignore storage errors
    }

    const msg = confirm.querySelector('[data-newsletter-msg]');
    if (msg) {
      msg.textContent = `Thank you, ${String(payload.firstName).trim()}. Invitations for seasonal menus and Civil Lines twilight evenings will arrive at ${String(payload.email).trim()}.`;
    }
    form.hidden = true;
    confirm.hidden = false;
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initHeaderScroll();
  initMobileDrawer();
  initBookingModal();
  initScrollReveals();
  initManifestoScroll();
  initParallax();
  initAmbientAudio();
  initSpacesShowcase();
  initCarousel();
  initNewsletterForm();
});
