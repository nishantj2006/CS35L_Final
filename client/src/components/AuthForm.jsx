import { useState } from 'react';
import TextInput from './TextInput';
import Message from './Message';
import { apiFetch } from '../api';
import { useHoops } from '../context/HoopsContext';

function AuthForm({ mode }) {
  const { login, verifyEmail } = useHoops();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [needsCode, setNeedsCode] = useState(false);
  const [code, setCode] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      if (mode === 'register') {
        const data = await apiFetch('/register', { method: 'POST', body: { email, password } });
        setMessage(data.message);
        setSuccess(true);
        setNeedsCode(true);
      } else {
        await login(email, password);
      }
    } catch (err) {
      if (err.status === 403) {
        setMessage(err.message);
        setSuccess(true);
        setNeedsCode(true);
      } else {
        setMessage(
          err.status ? err.message : 'Could not reach the server. Make sure the backend is running.'
        );
        setSuccess(false);
      }
    } finally {
      setLoading(false);
    }
  }
  async function handleVerify(e) {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      await verifyEmail(email, code); 
    } catch (err) {
      console.error('Verify failed:', err);
      setMessage(
        err.status ? err.message : 'Could not reach the server. Make sure the backend is running.'
      );
      setSuccess(false);
    } finally {
      setLoading(false);
    }
  }
  if (needsCode) {
    return (
      <form className="form" onSubmit={handleVerify}>
        <h2>Verify your email</h2>
        <p className="hint">We sent a 6-digit code to {email}. It expires in 10 minutes.</p>
        <TextInput
          label="Verification Code"
          type="text"
          value={code}
          onChange={setCode}
          placeholder="123456"
        />
        <button className="submit-button" type="submit" disabled={loading}>
          {loading ? 'Please wait...' : 'Verify'}
        </button>
        <Message text={message} success={success} />
      </form>
    );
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
    </form>
  );
}


export default AuthForm;
