import { useState } from 'react';
import AuthForm from './components/AuthForm';
import './App.css';

function App() {
  const [mode, setMode] = useState('register');

  return (
    <div className="page">
      <div className="card">
        <h1 className="title">Bruin Hoops</h1>
        <p className="subtitle">Pickup basketball for UCLA students</p>
        <AuthForm key={mode} mode={mode} />
        <button className="link-button" onClick={() => setMode(mode === 'register' ? 'login' : 'register')}>
          {mode === 'register' ? 'Already have an account? Log in' : 'Need an account? Register'}
        </button>
      </div>
    </div>
  );
}

export default App;
