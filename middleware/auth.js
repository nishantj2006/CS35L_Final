const jwt = require('jsonwebtoken');
const pool = require('../db');

const SESSION_COOKIE = 'session';
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not set. Add it to your .env file (see .env.example).');
}

// The session token lives in an httpOnly cookie so page JavaScript can't read
// or steal it; sameSite=lax keeps other sites from sending it with their requests.
const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
};

function startSession(res, user) {
  const token = jwt.sign({ sub: String(user.id) }, JWT_SECRET, {
    expiresIn: SESSION_DURATION_MS / 1000,
  });
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_DURATION_MS });
}

function endSession(res) {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}

// Reads and validates the session cookie. Returns { user } or { error, status }.
async function verifySessionCookie(req, res) {
  const token = req.cookies?.[SESSION_COOKIE];
  if (!token) {
    return { error: 'Please log in to continue.', status: 401 };
  }

  let userId;
  try {
    userId = Number(jwt.verify(token, JWT_SECRET).sub);
  } catch {
    endSession(res);
    return { error: 'Your session has expired. Please log in again.', status: 401 };
  }

  const result = await pool.query('SELECT id, email FROM users WHERE id = $1', [userId]);
  if (result.rows.length === 0) {
    endSession(res);
    return { error: 'Account not found. Please log in again.', status: 401 };
  }
  return { user: result.rows[0] };
}

// Rejects the request with 401 unless it carries a valid session cookie for an
// existing user. On success, sets req.user = { id, email }.
async function requireAuth(req, res, next) {
  try {
    const outcome = await verifySessionCookie(req, res);
    if (outcome.error) {
      return res.status(outcome.status).json({ message: outcome.error });
    }
    req.user = outcome.user;
    next();
  } catch (err) {
    console.error('Session lookup failed:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
}

module.exports = { startSession, endSession, requireAuth, verifySessionCookie };
