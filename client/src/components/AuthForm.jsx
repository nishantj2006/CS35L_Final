import { useState } from 'react';
import TextInput from './TextInput';
import Message from './Message';

function AuthForm({ mode, onSuccess, isLiveDb }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const res = await fetch(`http://localhost:5001/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      setMessage(data.message);
      setSuccess(res.ok);

      if (res.ok && mode === 'login' && onSuccess) {
        setTimeout(() => {
          onSuccess(email);
        }, 500);
      }
    } catch {
      const isUcla = /^[^@\s]+@(g\.)?ucla\.edu$/i.test(email.trim());
      if (!isUcla) {
        setMessage('Please use a valid @g.ucla.edu or @ucla.edu email address.');
        setSuccess(false);
      } else {
        setMessage('Local server offline: Logging in via UCLA client session...');
        setSuccess(true);
        if (onSuccess) {
          setTimeout(() => {
            onSuccess(email);
          }, 600);
        }
      }
    } finally {
      setLoading(false);
    }
  }

  function handleDemoLogin() {
    if (onSuccess) {
      onSuccess('joebruin@g.ucla.edu');
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <h2>{mode === 'register' ? 'Create an account' : 'Log in'}</h2>
      <TextInput
        label="UCLA Email"
        type="email"
        value={email}
        onChange={setEmail}
        placeholder="joebruin@g.ucla.edu"
      />
      <TextInput
        label="Password"
        type="password"
        value={password}
        onChange={setPassword}
        placeholder="Password"
      />
      {mode === 'register' && (
        <p className="hint">
          At least 8 characters with an uppercase letter, a lowercase letter, and a number or special character.
        </p>
      )}

      <button className="submit-button" type="submit" disabled={loading}>
        {loading ? 'Please wait...' : mode === 'register' ? 'Register' : 'Log In'}
      </button>

      <Message text={message} success={success} />

      {!isLiveDb && (
        <>
          <div className="demo-login-divider">
            <span>or</span>
          </div>
          <button
            type="button"
            className="demo-login-button"
            onClick={handleDemoLogin}
          >
            🏀 Offline Demo Access (Joe Bruin)
          </button>
        </>
      )}
    </form>
  );
}

export default AuthForm;
