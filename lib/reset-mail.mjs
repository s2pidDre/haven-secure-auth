export async function sendResetCode(config, email, code, request = fetch) {
  const response = await request('https://api.resend.com/emails', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
    headers: {
      Authorization: 'Bearer ' + config.resendKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: config.resetFrom,
      to: [email],
      subject: 'Your Haven password reset code',
      text: [
        'Enter this code in the Haven tab where you requested a password reset:',
        code,
        'It expires in 10 minutes. Keep it private.',
        'If you did not request this code, you can ignore this email.'
      ].join('\n\n')
    })
  });
  await response.body?.cancel();
  if (!response.ok) throw new Error('Mail service rejected the request.');
}
