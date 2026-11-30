import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

function filesAt(path) {
  return readdirSync(path, { withFileTypes: true }).flatMap(entry => {
    if (['data', 'certs', 'node_modules', '.git'].includes(entry.name)) return [];
    const pathName = join(path, entry.name);
    return entry.isDirectory() ? filesAt(pathName) : [pathName];
  });
}

let failures = 0;
for (const file of filesAt('.').filter(file => /\.(mjs|js)$/.test(file))) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) { console.error(result.stderr); failures++; }
}

const layout = readFileSync('templates/layout.html', 'utf8');
const app = readFileSync('lib/app.mjs', 'utf8');
const styles = readFileSync('public/css/style.css', 'utf8');
const browserScript = readFileSync('public/js/main.js', 'utf8');
if (!layout.includes('/css/style.css') || !styles.length) {
  console.error('The shared stylesheet reference or stylesheet file is missing.'); failures++;
}
if (!layout.includes('<script src="/js/main.js" defer></script>') || !browserScript.length || !app.includes("'/js/main.js'")) {
  console.error('The deferred browser enhancement script is not correctly wired.'); failures++;
}
if (!/\.main-content\s*\{[^}]*display:\s*flex;[^}]*align-items:\s*center;[^}]*justify-content:\s*center/s.test(styles)) {
  console.error('The shared main content must center the authentication card.'); failures++;
}
if (!/input\[type=["']hidden["']\]\s*\{[^}]*display:\s*none/s.test(styles)) {
  console.error('Hidden CSRF fields must not be visible.'); failures++;
}
if (/animation\s*:|@keyframes/i.test(styles) || /data-(?:motion-toggle|hud-terrain)/i.test(layout)) {
  console.error('Decorative animations and motion controls must be absent.'); failures++;
}
if (!app.includes("script-src 'self'") || /script-src[^;]*unsafe-inline/.test(app)) {
  console.error('CSP must allow only same-origin external scripts, not inline scripts.'); failures++;
}
if (/<script\b(?![^>]*\bsrc=)[^>]*>|\bon[a-z]+\s*=/i.test(layout)) {
  console.error('The shared layout must not contain inline scripts or event handlers.'); failures++;
}
if (/\beval\s*\(|new Function|localStorage|sessionStorage|document\.cookie/i.test(browserScript)) {
  console.error('The browser enhancement must not use dynamic code or browser storage for security data.'); failures++;
}
for (const file of filesAt('templates').filter(file => file.endsWith('.html'))) {
  const html = readFileSync(file, 'utf8');
  if (/<script\b(?![^>]*\bsrc=)[^>]*>|\bon[a-z]+\s*=/i.test(html)) {
    console.error(`Inline script or event handler found in ${file}`); failures++;
  }
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  if (new Set(ids).size !== ids.length) { console.error(`Duplicate ID in ${file}`); failures++; }
  for (const match of html.matchAll(/<form\b[^>]*method="post"[^>]*>([\s\S]*?)<\/form>/g)) {
    if (!match[1].includes('name="csrf"')) { console.error(`Missing CSRF field in ${file}`); failures++; }
  }
}
if (failures) { console.error(`${failures} check(s) failed.`); process.exitCode = 1; }
else console.log('JavaScript syntax, centered layout, local CSS/JS assets, CSP, no-animation policy, template IDs, and POST CSRF fields passed.');
