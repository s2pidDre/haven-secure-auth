# Validation record

## Email password reset update

Node.js 24.22.3 passed the project's static checks and all 45 automated tests. The email cases cover existing and unknown accounts, wrong and expired codes, resubmission quotas, concurrent claims, replay, session revocation, and MFA after a password change. The provider adapter was exercised with controlled HTTP responses. Live Resend inbox delivery and a hosted Render/Turso deployment require the owner's settings. The new forms reuse the existing responsive card and input styles. Browser viewport rendering was not verified.

## Earlier login and recovery feature revision — 3 December 2026

This revision adds the requested login and registration conveniences while retaining the existing Node.js security backend and the existing Turso schema. The login page now includes Remember me and Forgot password. Password fields on login, registration, and password reset have progressive show/hide controls. Registration and password reset include password requirements and a client-side strength hint; this hint is advisory only, and the server continues to enforce the actual password policy.

Password recovery does not use email delivery. The user enters the account email, then must prove possession of the account's already-enrolled TOTP authenticator or an unused recovery code. The request flow uses a generic verification screen for known, unknown, and ineligible accounts. A successful factor check creates a five-minute, single-use reset authorization. A successful password change updates the Argon2id hash and revokes every session for that account. This feature does not recover accounts when both the authenticator and all recovery codes are lost.

Remember me is implemented server-side without a schema migration: selected sessions receive a 30-day absolute lifetime, a seven-day idle limit, and a persistent Secure/HttpOnly/SameSite cookie. Without the option, the authenticated cookie is a browser-session cookie and the server session retains the original 15-minute idle and eight-hour absolute limits. Both paths still require MFA. The implementation derives the timeout class from existing session timestamps; no new database field or SQL migration is required.

- `node scripts/check.mjs`: **passed** in the available Node.js 22.16.0 environment. It checks JavaScript syntax, asset wiring, centered layout rules, no-animation policy, template IDs, CSRF fields, password controls, and recovery routes.
- Source inspection confirms `render.yaml`, `.github/workflows/security-checks.yml`, `package.json`, `package-lock.json`, `sql/001-auth.sql`, and the Turso database adapter were not changed for this feature. No new environment variable, email provider, or database migration is introduced.
- The six new integration tests are included for Remember me persistence/expiry, default browser-session behavior, factor-protected password reset and session revocation, generic handling of unknown email addresses, and single-use reset authorization. The complete 40-test Node 24 suite was **not rerun** here because the available runtime is Node.js 22.16.0 and the project requires Node.js 24.12+ with the built-in `node:crypto` Argon2 API. Do not treat the new integration tests as passed until the existing GitHub Actions/Node 24 workflow runs them.
- Browser rendering and click testing were not completed in a real browser in this environment. The CSS, HTML, JavaScript syntax, route wiring, and test coverage were inspected, but this report does not claim live-browser interaction testing, live Render testing, or a hosted Turso test.

The complete project ZIP preserves the original project structure and deployment configuration. Private `.env`, generated certificates/private keys, runtime databases, `node_modules`, and Git metadata are excluded. Keep your existing private deployment secrets and Turso data. The new password-reset flow uses existing tables and columns only.

## Previous full-system validation — 25 November 2026

Performed using Node.js 24.22.3 on Linux.

## Executed checks

- `npm run setup`: passed. Generated a fresh application key and localhost certificate pair; no real user credentials were supplied.
- `npm run ci`: **34 passed, 0 failed**. Tests use isolated temporary SQLite/libSQL databases and a temporary test certificate; they do not need a real Turso token.
- `npm run check`: passed JavaScript syntax checks, stylesheet/script references, template ID uniqueness, and CSRF form fields.
- Independent HTML parsing: all label `for` values and password-toggle targets matched existing element IDs; all form methods were POST with local actions.
- Actual `server.mjs` startup and certificate-verified HTTPS request: passed, negotiated **TLS 1.3**, returned the login page.
- Plaintext HTTP request to the direct HTTPS listener: rejected.

## Automated security cases

The test files contain the complete executable checks:

1. Protected route denial, allowed CSS/JavaScript paths, private file denial, query-string rejection, security headers, and cookie flags.
2. CSRF mismatch, missing/cross-site Origin, duplicate form parameters, wrong content type, oversized submission, invalid Host, and unsupported HTTP methods.
3. Duplicate registration produces the same public outcome and preserves the original account.
4. Invalid registration fields do not create an account.
5. Enabled breach screening rejects compromised passwords and blocks registration during a simulated service outage.
6. Wrong, unknown, oversized, and SQL-injection-shaped login inputs produce the generic failure.
7. Full first-login MFA enrollment, session rotation, old-session rejection, encrypted TOTP storage, hashed session IDs, and HTML escaping of a hostile name.
8. Recovery codes display once, work once, and cannot be reused; TOTP replay is rejected.
9. A fresh TOTP signs in an already enrolled account.
10. Account MFA quota denies excess attempts while the session remains unauthorized.
11. A competing enrollment cannot overwrite an existing authenticator.
12. IP login quota applies across different account identifiers.
13. Account login quota persists in SQLite; spoofed forwarding headers do not bypass it in direct mode.
14. Expired and idle sessions cannot access protected routes or submit a valid old form.
15. Audit records omit raw credentials, emails, IP addresses, session tokens, and authenticator secrets.
16. Password hashing uses unique Argon2id salts and verifies the correct password only.
17. AES-GCM detects altered ciphertext and incorrect record binding.
18. TOTP matches all six RFC 6238 SHA-1 test vectors.
19. TOTP rejects replay, old windows, and malformed codes.
20. Password policy checks length, predictable values, and Unicode passphrase support.
21. Recovery-code count, alphabet, and format match the intended 80-bit random secret design.
22. The HIBP protocol sends only a five-character prefix, requests padding, ignores zero-count padding entries, and rejects failed responses.

## Free deployment additions

The additional checks cover:

23. Concurrent password submissions upgrade a session at most once.
24. Simultaneous recovery-page views claim the code display only once.
25. Render Free configuration derives the correct managed HTTPS origin and requires an external database.
26. Hosting refuses a missing database/token, insecure or unexpected database URLs, weak secrets, invalid public origins, incorrect bind addresses, and unsupported platform claims.
27. Existing localhost configuration and hexadecimal keys remain compatible.
28. Render Free ingress uses a single Cloudflare-supplied client address and ignores spoofed forwarding chains; insecure/malformed ingress is rejected.
29. The same-machine Caddy mode remains restricted to loopback.
30. The actual official libSQL client adapter preserves records across reopen, rolls back failed transactions, enforces atomic quotas, and binds hostile input safely. This uses the real libSQL engine locally, not a hosted account.
31. Local async transactions cannot accidentally absorb another request's writes into a rollback.
32. Health probes expose no account data, database details, or session cookie.
33. Deployment and CI definitions select the Free plan, omit paid disks and expiring Render Postgres databases, and keep repository permissions read-only.
34. A complete registration/password/MFA/welcome/logout flow runs through the real libSQL client, and an authenticated session plus account survives closing and reopening the application and database client. Render ingress is simulated in this local test; public edge behavior is not claimed as live-tested.
35. Remember me creates a persistent 30-day cookie/session with a seven-day idle limit, while still requiring MFA.
36. Without Remember me, the authenticated cookie is browser-session-only and the server applies the original eight-hour absolute and 15-minute idle limits.
37. Password reset requires an existing MFA factor, changes the Argon2id password hash, and revokes sessions on other devices.
38. Unknown and ineligible email addresses receive the same password-reset verification flow without account-existence disclosure.
39. An unused recovery code can authorize password reset and is consumed exactly once.
40. Reset authorization is single-use, while invalid new-password submissions leave the short-lived authorization available for a corrected attempt.

Additional verification:

- `render.yaml` validated successfully against Render's live official JSON Schema, using Python jsonschema; the GitHub Actions YAML also parsed successfully.
- `npm audit --omit=dev`: **0 known vulnerabilities reported** at validation time. This is an advisory scan, not proof that dependencies contain no flaws.
- All original CSS/JavaScript assets, seven form/layout templates, and the cryptography module matched the prior ZIP byte for byte (10 retained files).
- The pinned HTTPS libSQL client import and client construction succeeded.
- The complete ZIP includes the new database adapter, initial SQL schema, locked dependency metadata, Free Blueprint, CI workflow, and deployment instructions.

## Layout review and limits

CSS and template source were reviewed for **1366 × 768**, **1024 × 768**, **768 × 1024**, and **390 × 844**. Desktop forms share one layout, tablet/mobile use a single-column layout, fields use border-box sizing and `min-width: 0`, long names/emails/keys wrap, and recovery codes use a compact two-column grid. The desktop illustration height and spacing were reduced during review to keep normal desktop pages within the intended height. Small screens may scroll vertically when necessary to preserve readable controls.

**Live browser rendering and click testing were not completed.** The execution environment did not have a usable local browser binary; its separate cloud browser could not reach the local application. Therefore this report does not claim pixel-level viewport verification, real-browser autofill/clipboard/accessibility testing, or full browser compatibility. JavaScript syntax, selectors, form endpoints, and the server-side flow were validated as described above. Check the four target viewports in your own browser after starting the application.

The public HIBP API was not contacted with a real password. Its request protocol and failure behavior were tested using controlled fake responses. No real public deployment, hosted Turso connection, executed GitHub Actions workflow, Caddy/systemd execution, Windows/macOS run, external penetration test, load test, or statistical timing-equivalence study was performed. Those results are not implied by the automated tests.

The final ZIP was checked for readable archive entries and complete required source files. Generated configuration secrets, certificates/private keys, runtime databases, and test account data are excluded.
