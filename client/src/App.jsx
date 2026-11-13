import { useState } from 'react';

function App() {
  const [mode, setMode] = useState('register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    const res = await fetch(`http://localhost:5001/${mode}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    setMessage(data.message);
  }

  return (
    <div style={{ maxWidth: 400, margin: '50px auto', fontFamily: 'sans-serif' }}>
      <h1>{mode === 'register' ? 'Register' : 'Log In'}</h1>
      <form onSubmit={handleSubmit}>
        <input type="email" placeholder="UCLA email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <br />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <br />
        <button type="submit">{mode === 'register' ? 'Register' : 'Log In'}</button>
      </form>
      <p>{message}</p>
      <button onClick={() => { setMode(mode === 'register' ? 'login' : 'register'); setMessage(''); }}>
        {mode === 'register' ? 'Already have an account? Log in' : 'Need an account? Register'}
      </button>
    </div>
  );
}

export default App;
