/**
 * Pure, decoupled business logic for BellaVista Cafe & Skybar.
 * Kept DOM-free so every calculation and validation rule is unit-tested via node:test.
 */

export function filterMenuItems(items, { category = 'all', diet = 'all', query = '' } = {}) {
  const normalizedQuery = String(query || '').trim().toLowerCase();
  return items.filter((item) => {
    const matchCategory = category === 'all' || item.category === category;
    const matchDiet = diet === 'all' || item.diet === diet;
    const matchQuery =
      normalizedQuery === '' ||
      item.name.toLowerCase().includes(normalizedQuery) ||
      item.description.toLowerCase().includes(normalizedQuery);
    return matchCategory && matchDiet && matchQuery;
  });
}

export function groupMenuByCategory(items) {
  const map = new Map();
  for (const item of items) {
    if (!map.has(item.category)) {
      map.set(item.category, {
        id: item.category,
        label: item.categoryLabel,
        items: [],
      });
    }
    map.get(item.category).items.push(item);
  }
  return Array.from(map.values());
}

export function calculateShortlistSummary(menuItems, quantities) {
  const byId = new Map(menuItems.map((item) => [item.id, item]));
  const lines = [];
  let totalItems = 0;
  let subtotal = 0;

  for (const [id, rawQty] of Object.entries(quantities || {})) {
    const qty = Number(rawQty);
    if (!Number.isFinite(qty) || qty <= 0) continue;
    const dish = byId.get(id);
    if (!dish) continue;
    const lineTotal = dish.price * qty;
    lines.push({
      id: dish.id,
      name: dish.name,
      price: dish.price,
      qty,
      lineTotal,
    });
    totalItems += qty;
    subtotal += lineTotal;
  }

  return { lines, totalItems, subtotal };
}

export function formatINR(amount) {
  const value = Math.round(Number(amount) || 0);
  return `₹${value.toLocaleString('en-IN')}`;
}

export function validateReservationInput(input = {}) {
  const errors = {};
  const name = String(input.name || '').trim();
  const phone = String(input.phone || '').trim();
  const email = String(input.email || '').trim();
  const date = String(input.date || '').trim();
  const time = String(input.time || '').trim();
  const guests = Number(input.guests);
  const zone = String(input.zone || '').trim();

  if (name.length < 2) {
    errors.name = 'Please enter your full name.';
  }

  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 13) {
    errors.phone = 'Enter a valid 10-digit phone number.';
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    errors.date = 'Choose a reservation date.';
  }

  if (!time) {
    errors.time = 'Choose a preferred seating time.';
  }

  if (!Number.isInteger(guests) || guests < 1 || guests > 24) {
    errors.guests = 'Party size must be between 1 and 24 guests.';
  }

  if (!zone) {
    errors.zone = 'Select a seating space.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function generateBookingRef(dateStr = '2026-12-08', seed = Date.now()) {
  const compactDate = String(dateStr).replace(/\D/g, '').slice(-4) || '0000';
  const code = Math.abs(Number(seed) || 1000) % 9000 + 1000;
  return `BV-${compactDate}-${code}`;
}

export function validateNewsletterInput(input = {}) {
  const errors = {};
  const firstName = String(input.firstName || '').trim();
  const email = String(input.email || '').trim();

  if (firstName.length < 2) {
    errors.firstName = 'Please enter your first name.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!input.consent) {
    errors.consent = 'Please confirm email consent to subscribe.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateContactInput(input = {}) {
  const errors = {};
  const name = String(input.name || '').trim();
  const email = String(input.email || '').trim();
  const message = String(input.message || '').trim();

  if (name.length < 2) {
    errors.name = 'Please share your name.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (message.length < 10) {
    errors.message = 'Please write a short note (at least 10 characters).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Evaluates BellaVista Nagpur open status (12:00 PM to 1:00 AM IST, UTC+5:30).
 */
export function getNagpurOpenStatus(date = new Date()) {
  const utcMinutes = date.getUTCHours() * 60 + date.getUTCMinutes();
  const istMinutes = (utcMinutes + 330) % 1440;
  const istHour = Math.floor(istMinutes / 60);
  const isOpen = istHour >= 12 || istHour < 1;

  if (isOpen) {
    const label = istHour >= 18 || istHour < 1
      ? 'Open now · Skybar & Rooftop Service until 1:00 AM'
      : 'Open now · All-Day Cafe Service until 1:00 AM';
    return { isOpen: true, label, istHour };
  }

  return {
    isOpen: false,
    label: 'Opening today at 12:00 PM IST · Civil Lines, Nagpur',
    istHour,
  };
}

export function computeManifestoLitCount(rectTop, viewportHeight, wordCount) {
  if (!wordCount || wordCount <= 0) return 0;
  const start = viewportHeight * 0.88;
  const end = viewportHeight * 0.22;
  const rawProgress = (start - rectTop) / Math.max(1, start - end);
  const clamped = Math.max(0, Math.min(1, rawProgress));
  return Math.max(2, Math.round(clamped * wordCount));
}
