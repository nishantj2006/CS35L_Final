const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const pool = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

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
  await pool.query('INSERT INTO users (email, password) VALUES ($1, $2)', [email, hash]);
  res.status(201).json({ message: 'Account created! You can now log in.' });
  } catch(err){
    console.error('Regstration error:', err);
    res.status(500).json({ message: 'Internal server error.'});
  }
});

app.post('/login', async (req, res) => {
 try{
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';

  const result = await pool.query('SELECT password FROM users WHERE email = $1', [email]);
  if (result.rows.length === 0 || !(await bcrypt.compare(password, result.rows[0].password))) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }
  res.json({ message: 'Logged in!' });
 } catch (err){
   console.error('Login error:', err);
   res.status(500).json({ message: 'Internal server error.' });
 }
});

const hoopsRoutes = require('./routes/hoopsRoutes');
app.use('/api', hoopsRoutes);

app.listen(5001, () => console.log('Server running on http://localhost:5001'));
