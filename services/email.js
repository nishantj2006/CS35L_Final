const nodemailer = require('nodemailer');

const latestCodes = {};
const canSendRealEmail = process.env.EMAIL_USER && process.env.EMAIL_APP_PASSWORD;

async function sendVerificationCode(email, code) {
  latestCodes[email] = code;

  if (!canSendRealEmail) {
    console.log('[dev email] Verification code for ' + email + ': ' + code);
    return;
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_APP_PASSWORD,
    },
  });

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: email,
    subject: 'Your Bruin Hoops verification code',
    text: 'Your verification code is ' + code + '. It expires in 10 minutes.',
  });
}
function getLatestCode(email) {
  return latestCodes[email];
}

module.exports = { sendVerificationCode, getLatestCode };
