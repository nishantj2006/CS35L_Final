import { useState } from 'react';
import TextInput from './TextInput';
import Message from './Message';

function AuthForm({ mode }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const res = await fetch(`http://localhost:5001/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      setMessage(data.message);
      setSuccess(res.ok);
    } catch {
      setMessage('Something went wrong. Please try again.');
      setSuccess(false);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <h2>{mode === 'register' ? 'Create an account' : 'Log in'}</h2>
      <TextInput label="UCLA Email" type="email" value={email} onChange={setEmail} placeholder="joebruin@g.ucla.edu" />
      <TextInput label="Password" type="password" value={password} onChange={setPassword} placeholder="Password" />
      {mode === 'register' && (
        <p className="hint">At least 8 characters with an uppercase letter, a lowercase letter, and a number or special character.</p>
      )}
      <button className="submit-button" type="submit">{mode === 'register' ? 'Register' : 'Log In'}</button>
      <Message text={message} success={success} />
    </form>
  );
}

export default AuthForm;
