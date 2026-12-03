const tokenUrl = 'https://oauth2.googleapis.com/token';
const sendUrl = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';

async function sendWithGmail(settings, email, text, request) {
  if (/[\s<>,;:]/u.test(email) || !email.includes('@')) throw new Error('Invalid recipient.');
  const tokenResponse = await request(tokenUrl, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000),
    body: new URLSearchParams({ grant_type: 'refresh_token', client_id: settings.client_id,
      client_secret: settings.client_secret, refresh_token: settings.refresh_token })
  });
  if (!tokenResponse.ok) throw new Error('Gmail authorization failed.');
  const { access_token } = await tokenResponse.json();
  if (!access_token) throw new Error('Missing Gmail authorization.');
  const message = [
    'From: Haven Accounts <' + settings.sender + '>', 'To: <' + email + '>',
    'Subject: Your Haven password reset code', 'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8', '', text.replaceAll('\n', '\r\n')
  ].join('\r\n');
  return request(sendUrl, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000),
    headers: { Authorization: 'Bearer ' + access_token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw: Buffer.from(message).toString('base64url') })
  });
}

export async function sendResetCode(config, email, code, request = fetch) {
  const text = [
    'Enter this code in the Haven tab where you requested a password reset:',
    code, 'It expires in 10 minutes. Keep it private.',
    'If you did not request this code, you can ignore this email.'
  ].join('\n\n');
  const response = config.gmail ? await sendWithGmail(config.gmail, email, text, request)
    : await request('https://api.resend.com/emails', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000),
      headers: { Authorization: 'Bearer ' + config.resendKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: config.resetFrom, to: [email], subject: 'Your Haven password reset code', text })
    });
  await response.body?.cancel();
  if (!response.ok) throw new Error('Mail service rejected the request.');
}
