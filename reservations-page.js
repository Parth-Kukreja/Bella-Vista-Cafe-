import { SKYBAR_SPACES, MENU_ITEMS } from './data.js';
import { validateReservationInput, generateBookingRef, calculateShortlistSummary, formatINR } from './logic.js';
import { loadReservations, saveReservation, removeReservation } from './app.js';

const SHORTLIST_KEY = 'bellavista_shortlist_v1';

function getShortlistNote() {
  try {
    const raw = localStorage.getItem(SHORTLIST_KEY);
    if (!raw) return '';
    const counts = JSON.parse(raw);
    const summary = calculateShortlistSummary(MENU_ITEMS, counts);
    if (!summary.lines.length) return '';
    const names = summary.lines.map((l) => `${l.name} ×${l.qty}`).join(', ');
    return `Table shortlist (${formatINR(summary.subtotal)}): ${names}`;
  } catch {
    return '';
  }
}

function renderLedger() {
  const container = document.querySelector('[data-reservations-ledger]');
  const emptyEl = document.querySelector('[data-reservations-empty]');
  if (!container) return;

  const items = loadReservations();
  container.innerHTML = '';
  if (emptyEl) emptyEl.hidden = items.length > 0;

  for (const item of items) {
    const card = document.createElement('article');
    card.className = 'ledger-card';
    card.innerHTML = `
      <div class="ledger-card__head">
        <span class="ledger-card__ref">${item.ref}</span>
        <button type="button" class="ledger-card__cancel" data-cancel-ref="${item.ref}" aria-label="Cancel reservation ${item.ref}">Cancel booking</button>
      </div>
      <h3 class="ledger-card__title">${item.name} · ${item.zone}</h3>
      <p class="tabular-nums ledger-card__meta">
        ${item.date} at ${item.time} · Party of ${item.guests}
      </p>
      ${item.notes ? `<p class="ledger-card__note">Note: ${item.notes}</p>` : ''}
    `;

    card.querySelector('[data-cancel-ref]').addEventListener('click', () => {
      removeReservation(item.ref);
      renderLedger();
    });

    container.appendChild(card);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const zoneContainer = document.querySelector('[data-zone-selector]');
  const zoneInput = document.querySelector('input[name="zone"][data-page-zone]');
  const form = document.querySelector('[data-page-booking-form]');
  const confirmBox = document.querySelector('[data-page-booking-confirm]');
  const newBtn = document.querySelector('[data-page-booking-new]');
  const dateInput = form?.querySelector('input[name="date"]');
  const notesInput = form?.querySelector('textarea[name="notes"]');

  if (dateInput && !dateInput.value) {
    const today = new Date().toISOString().slice(0, 10);
    dateInput.value = today;
    dateInput.min = today;
  }

  if (notesInput && !notesInput.value) {
    const shortlistNote = getShortlistNote();
    if (shortlistNote) notesInput.value = shortlistNote;
  }

  if (zoneContainer && zoneInput) {
    zoneContainer.innerHTML = '';
    SKYBAR_SPACES.forEach((space, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'zone-option';
      btn.setAttribute('aria-pressed', idx === 0 ? 'true' : 'false');
      btn.innerHTML = `
        <span class="zone-option__name">${space.name}</span>
        <span class="zone-option__meta">${space.capacity} · ${space.bestFor}</span>
      `;
      btn.addEventListener('click', () => {
        zoneInput.value = space.name;
        zoneContainer.querySelectorAll('.zone-option').forEach((other) => {
          other.setAttribute('aria-pressed', other === btn ? 'true' : 'false');
        });
      });
      zoneContainer.appendChild(btn);
    });
    zoneInput.value = SKYBAR_SPACES[0].name;
  }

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
        notes: String(fd.get('notes') || '').trim(),
      };

      const { valid, errors } = validateReservationInput(payload);
      form.querySelectorAll('[data-error-for]').forEach((el) => {
        const key = el.getAttribute('data-error-for');
        el.textContent = errors[key] || '';
        const field = form.querySelector(`[name="${key}"]`);
        if (field) field.setAttribute('aria-invalid', errors[key] ? 'true' : 'false');
      });

      if (!valid) return;

      const ref = generateBookingRef(payload.date, Date.now());
      const record = { ref, ...payload, createdAt: new Date().toISOString() };
      saveReservation(record);
      renderLedger();

      const refEl = confirmBox.querySelector('[data-page-confirm-ref]');
      const detailsEl = confirmBox.querySelector('[data-page-confirm-details]');
      if (refEl) refEl.textContent = `Booking Confirmed · ${ref}`;
      if (detailsEl) {
        detailsEl.textContent = `We look forward to welcoming ${record.name} (party of ${record.guests}) to the ${record.zone} on ${record.date} at ${record.time}.`;
      }

      form.hidden = true;
      confirmBox.hidden = false;
    });
  }

  if (newBtn && form && confirmBox) {
    newBtn.addEventListener('click', () => {
      form.reset();
      if (dateInput) dateInput.value = new Date().toISOString().slice(0, 10);
      if (zoneInput) zoneInput.value = SKYBAR_SPACES[0].name;
      form.hidden = false;
      confirmBox.hidden = true;
    });
  }

  window.addEventListener('bellavista:reservation-updated', renderLedger);
  renderLedger();
});
