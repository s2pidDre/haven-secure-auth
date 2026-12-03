'use strict';

// Progressive enhancements only. Password policy, identity checks, and authentication
// remain authoritative on the server; this file never stores credentials or tokens.
(() => {
  document.documentElement.classList.add('js-enabled');

  document.querySelectorAll('[data-password-toggle]').forEach(button => {
    button.addEventListener('click', () => {
      const input = document.getElementById(button.dataset.passwordToggle);
      if (!input) return;
      const visible = input.type === 'password';
      input.type = visible ? 'text' : 'password';
      button.textContent = visible ? 'Hide' : 'Show';
      button.setAttribute('aria-pressed', String(visible));
      const label = input.id === 'confirm-password' ? 'confirmation password' : input.id === 'password' ? 'password' : 'new password';
      button.setAttribute('aria-label', `${visible ? 'Hide' : 'Show'} ${label}`);
    });
  });

  const password = document.getElementById('password');
  const confirmation = document.getElementById('confirm-password');
  if (password && confirmation) {
    const validateConfirmation = () => {
      const mismatch = confirmation.value.length > 0 && password.value !== confirmation.value;
      confirmation.setCustomValidity(mismatch ? 'Your passwords do not match.' : '');
    };
    password.addEventListener('input', validateConfirmation);
    confirmation.addEventListener('input', validateConfirmation);
  }

  const strengthInput = document.querySelector('[data-password-strength-input]');
  const guidance = document.querySelector('[data-password-guidance]');
  if (strengthInput && guidance) {
    const label = guidance.querySelector('[data-strength-label]');
    const lengthRule = guidance.querySelector('[data-password-length]');
    const printableRule = guidance.querySelector('[data-password-printable]');
    const updateStrength = () => {
      const value = strengthInput.value;
      const length = Array.from(value).length;
      const lengthOk = length >= 15 && length <= 128;
      const printable = !/[\u0000-\u001f\u007f]/u.test(value);
      const repeated = value.length > 0 && /^(.)\1+$/u.test(value);
      const distinct = new Set(Array.from(value)).size;
      let level = 0;
      let message = 'Not entered';
      if (value) {
        if (!lengthOk) { level = 1; message = 'Too short or too long'; }
        else if (!printable || repeated) { level = 1; message = 'Needs improvement'; }
        else if (length < 20) { level = 2; message = 'Meets the minimum'; }
        else if (length < 26 || distinct < 8) { level = 3; message = 'Long passphrase'; }
        else { level = 4; message = 'Long, varied passphrase'; }
      }
      guidance.dataset.level = String(level);
      if (label) label.textContent = message;
      if (lengthRule) lengthRule.classList.toggle('is-met', lengthOk);
      if (printableRule) printableRule.classList.toggle('is-met', printable && value.length > 0);
    };
    strengthInput.addEventListener('input', updateStrength);
    updateStrength();
  }

  const errorNotice = document.querySelector('.notice-error');
  if (errorNotice) errorNotice.focus({ preventScroll: true });
})();
