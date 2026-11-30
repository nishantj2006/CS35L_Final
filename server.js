require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const pool = require('./db');
const { startSession, endSession, requireAuth } = require('./middleware/auth');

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
  await pool.query('INSERT INTO users (email, password, email_verified) VALUES ($1, $2, $3)', [email, hash, false]);
  res.status(201).json({ message: 'Account created! You can now log in.' });    
  } catch(err){
    console.error('Registration error:', err);
    res.status(500).json({ message: 'Internal server error.'});   
  }
});

app.post('/login', async (req, res) => {
 try{
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';

  const result = await pool.query('SELECT id, password FROM users WHERE email = $1', [email]);
  if (result.rows.length === 0 || !(await bcrypt.compare(password, result.rows[0].password))) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }
  startSession(res, { id: result.rows[0].id });
  res.json({ message: 'Logged in!' });
 } catch (err){
   console.error('Login error:', err);
   res.status(500).json({ message: 'Internal server error.' });
 }
});

app.post('/logout', (req, res) => {
  endSession(res);
  res.json({ message: 'Logged out.' });
});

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
      code_hash VARCHAR(64) NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      attempts INT NOT NULL DEFAULT 0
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
