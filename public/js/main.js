'use strict';

// Progressive enhancement only. Authentication and validation remain server-side.
(() => {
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

  const errorNotice = document.querySelector('.notice-error');
  if (errorNotice) errorNotice.focus({ preventScroll: true });
})();
