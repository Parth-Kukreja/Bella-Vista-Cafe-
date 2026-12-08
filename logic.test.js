import test from 'node:test';
import assert from 'node:assert/strict';
import { MENU_ITEMS } from './data.js';
import {
  filterMenuItems,
  groupMenuByCategory,
  calculateShortlistSummary,
  formatINR,
  validateReservationInput,
  generateBookingRef,
  validateNewsletterInput,
  validateContactInput,
  getNagpurOpenStatus,
  computeManifestoLitCount,
} from './logic.js';

test('filterMenuItems filters by category, dietary preference, and search query', () => {
  const drinks = filterMenuItems(MENU_ITEMS, { category: 'skybar-drinks' });
  assert.equal(drinks.length, 3);
  assert.ok(drinks.every((d) => d.category === 'skybar-drinks'));

  const vegTandoor = filterMenuItems(MENU_ITEMS, { category: 'north-indian', diet: 'veg' });
  assert.equal(vegTandoor.length, 2);
  assert.ok(vegTandoor.every((d) => d.diet === 'veg'));

  const dimSumSearch = filterMenuItems(MENU_ITEMS, { query: 'dim sum' });
  assert.equal(dimSumSearch.length, 2);
});

test('groupMenuByCategory preserves category labels and counts', () => {
  const groups = groupMenuByCategory(MENU_ITEMS);
  assert.equal(groups.length, 5);
  assert.equal(groups[0].id, 'small-plates');
  assert.equal(groups[0].items.length, 4);
});

test('calculateShortlistSummary computes exact line totals and subtotal', () => {
  const summary = calculateShortlistSummary(MENU_ITEMS, {
    'butter-chicken': 2,
    'nagpur-orange-negroni': 1,
    'non-existent': 5,
    'bbq-chicken-pizza': 0,
  });
  assert.equal(summary.totalItems, 3);
  assert.equal(summary.subtotal, 625 * 2 + 695);
  assert.equal(formatINR(summary.subtotal), '₹1,945');
});

test('validateReservationInput rejects missing required fields and accepts valid input', () => {
  const bad = validateReservationInput({ name: 'A', phone: '123', date: '', time: '', guests: 0, zone: '' });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.phone);
  assert.ok(bad.errors.date);
  assert.ok(bad.errors.time);
  assert.ok(bad.errors.guests);
  assert.ok(bad.errors.zone);

  const good = validateReservationInput({
    name: 'Aarav Deshmukh',
    phone: '+91 98230 11223',
    email: 'aarav@example.com',
    date: '2026-12-18',
    time: '20:00',
    guests: 4,
    zone: 'Rooftop Skybar',
  });
  assert.equal(good.valid, true);
  assert.deepEqual(good.errors, {});
  assert.match(generateBookingRef('2026-12-18', 42), /^BV-1218-\d{4}$/);
});

test('validateNewsletterInput and validateContactInput enforce required consent and fields', () => {
  const noConsent = validateNewsletterInput({ firstName: 'Meera', email: 'meera@nagpur.in', consent: false });
  assert.equal(noConsent.valid, false);
  assert.ok(noConsent.errors.consent);

  const okNews = validateNewsletterInput({ firstName: 'Meera', email: 'meera@nagpur.in', consent: true });
  assert.equal(okNews.valid, true);

  const shortMsg = validateContactInput({ name: 'Kabir', email: 'kabir@example.com', message: 'Hi' });
  assert.equal(shortMsg.valid, false);
  assert.ok(shortMsg.errors.message);
});

test('getNagpurOpenStatus distinguishes closed morning, daytime cafe, and evening skybar in IST', () => {
  // 04:00 UTC = 09:30 IST -> Closed
  const morning = getNagpurOpenStatus(new Date('2026-12-08T04:00:00Z'));
  assert.equal(morning.isOpen, false);

  // 09:00 UTC = 14:30 IST -> Open daytime cafe
  const afternoon = getNagpurOpenStatus(new Date('2026-12-08T09:00:00Z'));
  assert.equal(afternoon.isOpen, true);
  assert.match(afternoon.label, /All-Day Cafe/);

  // 15:30 UTC = 21:00 IST -> Open skybar
  const evening = getNagpurOpenStatus(new Date('2026-12-08T15:30:00Z'));
  assert.equal(evening.isOpen, true);
  assert.match(evening.label, /Skybar/);

  // 19:00 UTC = 00:30 IST -> Still open before 1:00 AM
  const lateNight = getNagpurOpenStatus(new Date('2026-12-08T19:00:00Z'));
  assert.equal(lateNight.isOpen, true);
});

test('computeManifestoLitCount clamps smoothly between minimum and total words', () => {
  assert.equal(computeManifestoLitCount(900, 900, 20), 2);
  assert.equal(computeManifestoLitCount(100, 900, 20), 20);
});
