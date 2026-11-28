'use strict';
// The browser enhances usability. Every security decision is enforced on the server.
document.querySelectorAll('[data-toggle-password]').forEach(button => {
  button.addEventListener('click', () => {
    const field = document.getElementById(button.dataset.togglePassword);
    if (!field) return;
    const show = field.type === 'password';
    field.type = show ? 'text' : 'password';
    button.textContent = show ? 'Hide' : 'Show';
    button.setAttribute('aria-label', `${show ? 'Hide' : 'Show'} password`);
    button.setAttribute('aria-pressed', String(show));
  });
});
const password = document.getElementById('password');
const confirmation = document.getElementById('confirm-password');
if (password && confirmation) {
  const match = () => confirmation.setCustomValidity(confirmation.value && password.value !== confirmation.value ? 'Your passwords do not match.' : '');
  password.addEventListener('input', match); confirmation.addEventListener('input', match);
}
document.querySelectorAll('[data-copy]').forEach(button => {
  const target = document.getElementById(button.dataset.copy);
  if (!target || !target.textContent.trim()) { button.hidden = true; return; }
  button.addEventListener('click', async () => {
    const content = target.matches('ul') ? [...target.querySelectorAll('code')].map(code => code.textContent).join('\n') : target.textContent.trim();
    const announcement = document.getElementById('announcement');
    try {
      await navigator.clipboard.writeText(content);
      announcement.textContent = 'Copied. Store it somewhere private.';
      button.textContent = 'Copied ✓';
    } catch {
      announcement.textContent = 'Copy was unavailable. Select the text and copy it manually.';
      button.textContent = 'Select and copy the text above';
    }
  });
});
document.querySelectorAll('form[data-submit-label]').forEach(form => {
  form.addEventListener('submit', () => {
    const button = form.querySelector('[type="submit"]');
    if (!button || button.disabled) return;
    button.disabled = true;
    const label = button.querySelector('span');
    if (label) { label.dataset.originalLabel = label.textContent; label.textContent = form.dataset.submitLabel; }
    form.setAttribute('aria-busy', 'true');
  });
});
document.querySelectorAll('[data-local-time]').forEach(element => {
  const date = new Date(element.dateTime);
  if (!Number.isNaN(date.getTime())) element.textContent = date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
});
window.addEventListener('pageshow', event => {
  // A page restored from memory must re-check its server-side session.
  if (event.persisted) { window.location.reload(); return; }
  document.querySelectorAll('form[aria-busy]').forEach(form => {
    form.removeAttribute('aria-busy');
    const button = form.querySelector('[type="submit"]');
    if (button) button.disabled = false;
    const label = button?.querySelector('[data-original-label]');
    if (label) label.textContent = label.dataset.originalLabel;
  });
});
const notice = document.querySelector('.notice-error');
if (notice) notice.focus({ preventScroll: true });


// Decorative motion never reads or transmits form values.
(() => {
  const control = document.querySelector('[data-motion-toggle]');
  const controlLabel = document.querySelector('[data-motion-label]');
  const canvas = document.querySelector('[data-hud-terrain]');
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let userPaused = false;
  try { userPaused = window.localStorage.getItem('haven-motion') === 'paused'; } catch {}
  let refreshTerrain = () => {};
  const paused = () => userPaused || preference.matches;
  function updateMotion() {
    const isPaused = paused();
    document.documentElement.classList.toggle('motion-paused', isPaused);
    if (control && controlLabel) {
      control.hidden = false;
      control.disabled = preference.matches;
      control.setAttribute('aria-pressed', String(isPaused));
      controlLabel.textContent = preference.matches ? 'Reduced motion' : userPaused ? 'Resume motion' : 'Pause motion';
      control.setAttribute('aria-label', preference.matches ? 'Animations follow your reduced motion preference' : userPaused ? 'Resume decorative animations' : 'Pause decorative animations');
    }
    refreshTerrain();
  }
  control?.addEventListener('click', () => {
    userPaused = !userPaused;
    try { window.localStorage.setItem('haven-motion', userPaused ? 'paused' : 'playing'); } catch {}
    updateMotion();
  });
  preference.addEventListener('change', updateMotion);
  updateMotion();
  if (!canvas) return;
  let context;
  try { context = canvas.getContext('2d', { alpha: true }); } catch { return; }
  if (!context) return;
  let width = 0, height = 0, ratio = 1, phase = 0;
  let frameId = null, previous = null, lastPaint = 0;
  const columns = 40;
  const rows = 24;
  const points = Array.from({ length: rows }, () => Array.from({ length: columns }, () => ({ x: 0, y: 0 })));

  function draw() {
    if (!width || !height) return;
    context.clearRect(0, 0, width, height);
    for (let row = 0; row < rows; row++) {
      const depth = row / (rows - 1);
      const perspective = 0.25 + Math.pow(depth, 1.08);
      for (let column = 0; column < columns; column++) {
        const u = column / (columns - 1);
        const hill = Math.exp(-Math.pow((u - .34) / .26, 2) - Math.pow((depth - .47) / .36, 2));
        const wave = Math.sin(u * 6.5 + depth * 4 + phase * .28) * .48
          + Math.cos(u * 10 - depth * 5.5 - phase * .19) * .25 + hill * .86;
        const elevation = wave * height * .25 * (.4 + perspective * .5);
        points[row][column].x = width * .5 + (u - .5) * width * 1.1 * perspective;
        points[row][column].y = height * .35 + depth * height * .54 - elevation;
      }
    }
    context.lineWidth = .65;
    for (let row = 0; row < rows; row++) {
      context.beginPath();
      for (let column = 0; column < columns; column++) {
        const point = points[row][column];
        if (column === 0) context.moveTo(point.x, point.y);
        else context.lineTo(point.x, point.y);
      }
      context.strokeStyle = 'rgba(143, 172, 255, ' + (.14 + row / rows * .30) + ')';
      context.stroke();
    }
    context.strokeStyle = 'rgba(139, 170, 253, .26)';
    for (let column = 0; column < columns; column++) {
      context.beginPath();
      for (let row = 0; row < rows; row++) {
        const point = points[row][column];
        if (row === 0) context.moveTo(point.x, point.y);
        else context.lineTo(point.x, point.y);
      }
      context.stroke();
    }
    context.beginPath();
    for (let column = 0; column < columns; column++) {
      const point = points[11][column];
      if (column === 0) context.moveTo(point.x, point.y);
      else context.lineTo(point.x, point.y);
    }
    context.lineWidth = 1;
    context.strokeStyle = 'rgba(194, 211, 255, .72)';
    context.shadowColor = '#93b1ff';
    context.shadowBlur = 9;
    context.stroke();
    context.shadowBlur = 0;
    context.fillStyle = 'rgba(191, 210, 255, .75)';
    for (let row = 2; row < rows; row += 4) {
      for (let column = 2; column < columns; column += 6) {
        const point = points[row][column];
        context.beginPath();
        context.arc(point.x, point.y, .95, 0, Math.PI * 2);
        context.fill();
      }
    }
    canvas.parentElement.classList.add('terrain-ready');
  }
  function resize() {
    const bounds = canvas.getBoundingClientRect();
    width = Math.max(0, bounds.width);
    height = Math.max(0, bounds.height);
    ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  }
  function frame(now) {
    frameId = null;
    if (paused() || document.hidden) { previous = null; return; }
    if (previous !== null) phase += Math.min(now - previous, 100) / 1000;
    previous = now;
    if (now - lastPaint >= 1000 / 30) { draw(); lastPaint = now; }
    frameId = window.requestAnimationFrame(frame);
  }
  refreshTerrain = () => {
    if (frameId !== null) window.cancelAnimationFrame(frameId);
    frameId = null;
    previous = null;
    draw();
    if (!paused() && !document.hidden) frameId = window.requestAnimationFrame(frame);
  };
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', refreshTerrain);
  window.addEventListener('pagehide', () => {
    if (frameId !== null) window.cancelAnimationFrame(frameId);
    frameId = null;
  });
  window.addEventListener('pageshow', refreshTerrain);
  resize();
  refreshTerrain();
})();
