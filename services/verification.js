const pool = require('../db');

function generateCode() {
  let code = Math.floor(Math.random() * 1000000);   
  code = String(code).padStart(6, '0');             
  return code;
}
async function createVerificationCode(userId) {
  const code = generateCode();
  await pool.query(
    `INSERT INTO email_verification_codes (user_id, code, expires_at)
     VALUES ($1, $2, NOW() + INTERVAL '10 minutes')
     ON CONFLICT (user_id) DO UPDATE SET code = $2, expires_at = NOW() + INTERVAL '10 minutes'`,
    [userId, code]
  );

  return code;
}
async function checkVerificationCode(userId, typedCode) {
  const result = await pool.query(
    'SELECT code, expires_at FROM email_verification_codes WHERE user_id = $1',
    [userId]
  );

  const saved = result.rows[0];

  if (!saved || saved.code !== typedCode) {
    return { ok: false, message: 'Incorrect code. Please try again.' };
  }

  if (new Date(saved.expires_at) < new Date()) {
    return { ok: false, message: 'This code has expired. Please request a new one.' };
  }

  await pool.query('DELETE FROM email_verification_codes WHERE user_id = $1', [userId]);

  await pool.query('UPDATE users SET email_verified = TRUE WHERE id = $1', [userId]);

  return { ok: true };
}

module.exports = { createVerificationCode, checkVerificationCode };
