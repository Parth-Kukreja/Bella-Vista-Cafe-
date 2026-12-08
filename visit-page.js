import { VISIT_FAQS } from './data.js';
import { getNagpurOpenStatus, validateContactInput } from './logic.js';

document.addEventListener('DOMContentLoaded', () => {
  const statusEl = document.querySelector('[data-nagpur-status]');
  if (statusEl) {
    const status = getNagpurOpenStatus(new Date());
    statusEl.textContent = status.label;
  }

  const faqList = document.querySelector('[data-faq-list]');
  if (faqList) {
    faqList.innerHTML = '';
    VISIT_FAQS.forEach((faq, idx) => {
      const item = document.createElement('div');
      item.className = 'faq-item';
      const panelId = `faq-panel-${idx}`;
      item.innerHTML = `
        <button type="button" class="faq-trigger" aria-expanded="${idx === 0 ? 'true' : 'false'}" aria-controls="${panelId}">
          <span>${faq.question}</span>
          <span class="faq-trigger__icon" aria-hidden="true">+</span>
        </button>
        <div id="${panelId}" class="faq-panel" ${idx === 0 ? '' : 'hidden'}>
          <p>${faq.answer}</p>
        </div>
      `;

      const trigger = item.querySelector('.faq-trigger');
      const panel = item.querySelector('.faq-panel');
      trigger.addEventListener('click', () => {
        const expanded = trigger.getAttribute('aria-expanded') === 'true';
        trigger.setAttribute('aria-expanded', expanded ? 'false' : 'true');
        panel.hidden = expanded;
      });

      faqList.appendChild(item);
    });
  }

  const contactForm = document.querySelector('[data-contact-form]');
  const contactConfirm = document.querySelector('[data-contact-confirm]');
  if (contactForm && contactConfirm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(contactForm);
      const payload = {
        name: fd.get('name'),
        email: fd.get('email'),
        topic: fd.get('topic'),
        message: fd.get('message'),
      };

      const { valid, errors } = validateContactInput(payload);
      contactForm.querySelectorAll('[data-error-for]').forEach((el) => {
        const key = el.getAttribute('data-error-for');
        el.textContent = errors[key] || '';
        const field = contactForm.querySelector(`[name="${key}"]`);
        if (field) field.setAttribute('aria-invalid', errors[key] ? 'true' : 'false');
      });

      if (!valid) return;

      const msgEl = contactConfirm.querySelector('[data-contact-confirm-msg]');
      if (msgEl) {
        msgEl.textContent = `Thank you, ${String(payload.name).trim()}. Our Civil Lines host desk has received your note regarding ${payload.topic} and will reply to ${String(payload.email).trim()}.`;
      }
      contactForm.hidden = true;
      contactConfirm.hidden = false;
    });
  }
});
