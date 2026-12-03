import { createServer } from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { once } from 'node:events';

const scope = 'https://www.googleapis.com/auth/gmail.send';

async function authorize(client, sender) {
  const state = randomBytes(32).toString('base64url');
  const verifier = randomBytes(32).toString('base64url');
  let complete, stop;
  const callback = new Promise((resolve, reject) => { complete = resolve; stop = reject; });
  const server = createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    if (req.method !== 'GET' || req.headers.host !== '127.0.0.1:' + server.address().port ||
        !req.url.startsWith('/oauth2callback?')) {
      res.writeHead(400); res.end('Unrecognized callback. Return to the setup terminal.'); return;
    }
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.searchParams.get('state') !== state) {
      res.writeHead(400); res.end('Unrecognized callback. Return to the setup terminal.'); return;
    }
    const code = url.searchParams.get('code');
    if (!code || url.searchParams.has('error')) {
      res.end('Authorization declined. Return to the terminal.');
      stop(new Error('Permission was not granted.')); return;
    }
    res.end('Return to the Haven setup terminal to finish.');
    complete(code);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const redirect = 'http://127.0.0.1:' + server.address().port + '/oauth2callback';
  const timeout = setTimeout(() => stop(new Error('Setup timed out. Run the command again.')), 300000);
  try {
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.search = new URLSearchParams({
      client_id: client.client_id, redirect_uri: redirect, response_type: 'code',
      scope, state, access_type: 'offline', prompt: 'consent select_account', login_hint: sender,
      code_challenge_method: 'S256', code_challenge: createHash('sha256').update(verifier).digest('base64url')
    });
    console.log('Open this URL on this computer and approve sending with your Haven Gmail account:\n' + url);
    const code = await callback;
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
      body: new URLSearchParams({ client_id: client.client_id, client_secret: client.client_secret,
        code, redirect_uri: redirect, code_verifier: verifier, grant_type: 'authorization_code' })
    });
    if (!response.ok) throw new Error('Google declined the token exchange. Run setup again with your Desktop client.');
    const grant = await response.json();
    if (!grant.refresh_token || !grant.scope?.split(' ').includes(scope)) {
      throw new Error('Google did not grant offline sending permission. Run setup again and approve sending.');
    }
    return { sender, client_id: client.client_id, client_secret: client.client_secret, refresh_token: grant.refresh_token };
  } finally {
    clearTimeout(timeout);
    server.close();
    server.closeIdleConnections();
  }
}

async function main() {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  let file, sender;
  try {
    file = process.argv[2] || await terminal.question('Path to your downloaded Desktop client JSON file: ');
    sender = process.argv[3] || await terminal.question('Your Haven sender Gmail address: ');
  } finally { terminal.close(); }
  file = file.trim().replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
  sender = sender.trim().toLowerCase();
  if (!/^[a-z0-9.]+@gmail\.com$/.test(sender)) throw new Error('Enter your dedicated @gmail.com address.');
  let client;
  try { client = JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, '')).installed; }
  catch { throw new Error('Cannot read that JSON file. Use its full path (Copy as path in File Explorer).'); }
  if (!client?.client_id || !client.client_secret) throw new Error('Choose the JSON downloaded for a Desktop app OAuth client.');
  const settings = await authorize(client, sender);
  const folder = await mkdtemp(join(homedir(), 'haven-mail-'));
  const output = join(folder, 'render-gmail.json');
  await writeFile(output, JSON.stringify(settings), { flag: 'wx', mode: 0o600 });
  console.log('Open this private file and copy its entire single line into the Render variable GMAIL_RESET_CREDENTIALS:\n' + output);
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
