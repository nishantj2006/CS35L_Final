require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const pool = require('./db');
const { startSession, endSession, requireAuth } = require('./middleware/auth');
const { createVerificationCode, checkVerificationCode } = require('./services/verification');
const { sendVerificationCode, getLatestCode } = require('./services/email');

const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const app = express();
// credentials: true lets the browser send the session cookie from the React app
app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use(cookieParser());

function isUclaEmail(email) {
  return /^[^@\s]+@(g\.)?ucla\.edu$/.test(email);
}

function isStrongPassword(password) {
  return password.length >= 8 && /[A-Z]/.test(password) && /[a-z]/.test(password) && /[^A-Za-z]/.test(password);
}

app.post('/register', async (req, res) => {
 try {
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';

  if (!isUclaEmail(email)) {
    return res.status(400).json({ message: 'Please use your @g.ucla.edu or @ucla.edu email.' });
  }
  if (!isStrongPassword(password)) {
    return res.status(400).json({ message: 'Password must be at least 8 characters with 1 uppercase letter, 1 lowercase letter, and 1 number or special character.' });
  }

  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    return res.status(409).json({ message: 'An account with this UCLA email already exists.' });
  }
  const hash = await bcrypt.hash(password, 10);
  const newUser = await pool.query(
    'INSERT INTO users (email, password) VALUES ($1, $2) RETURNING id',
    [email, hash]
  );
  const userId = newUser.rows[0].id;
  const code = await createVerificationCode(userId);
  await sendVerificationCode(email, code);
  res.status(201).json({
    message: 'Account created! We sent a 6-digit code to your UCLA email.',
    needsVerification: true,
  });
  } catch(err){
    console.error('Registration error:', err);
    res.status(500).json({ message: 'Internal server error.'});   
  }
});

app.post('/login', async (req, res) => {
 try {
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';

  const result = await pool.query('SELECT id, password, email_verified FROM users WHERE email = $1', [email]);
  const user = result.rows[0];

  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  if (!user.email_verified) {
    const code = await createVerificationCode(user.id);
    await sendVerificationCode(email, code);
    return res.status(403).json({ message: 'Please verify your UCLA email first. We sent you a new code.', needsVerification: true });
  }

  startSession(res, { id: user.id });
  res.json({ message: 'Logged in!' });
 } catch (err) {
   console.error('Login error:', err);
   res.status(500).json({ message: 'Internal server error.' });
 }
});

app.post('/logout', (req, res) => {
  endSession(res);
  res.json({ message: 'Logged out.' });
});

app.post('/verify-email', async (req, res) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    const code = (req.body.code || '').trim();

    const result = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    const user = result.rows[0];
    if (!user) {
      return res.status(400).json({ message: 'Incorrect code. Please try again.' });
    }

    const check = await checkVerificationCode(user.id, code);
    if (!check.ok) {
      return res.status(400).json({ message: check.message });
    }

    startSession(res, { id: user.id });
    res.json({ message: 'Email verified! You are now logged in.' });
  } catch (err) {
    console.error('Verify email error:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});
if (process.env.NODE_ENV !== 'production') {
  app.get('/dev/latest-code', (req, res) => {
    const email = (req.query.email || '').trim().toLowerCase();
    res.json({ code: getLatestCode(email) || null });
  });
}



const hoopsRoutes = require('./routes/hoopsRoutes');
// /api/health stays public; every other /api route requires a logged-in user
app.use('/api', hoopsRoutes.publicRouter);
app.use('/api', requireAuth, hoopsRoutes.router);

// schema.sql only creates missing tables, so databases set up before a column
// was added need it added here. Each statement is safe to run on every start.
async function upgradeSchema() {
  await pool.query(`
    ALTER TABLE IF EXISTS user_profiles ADD COLUMN IF NOT EXISTS position VARCHAR(50) NOT NULL DEFAULT '';
    ALTER TABLE IF EXISTS user_profiles ALTER COLUMN avatar TYPE TEXT;
    ALTER TABLE IF EXISTS users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE IF EXISTS users ALTER COLUMN email_verified SET DEFAULT FALSE;
    CREATE TABLE IF NOT EXISTS email_verification_codes (
      user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      code VARCHAR(6) NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL
    );
  `);
}

upgradeSchema()
  .then(() => {
    app.listen(5001, () => console.log('Server running on http://localhost:5001'));
  })
  .catch((err) => {
    console.error('Failed to upgrade database schema:', err.message);
    process.exit(1);
  });
