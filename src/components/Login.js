import React, { useState } from 'react';

export default function Login({ setUser }) {
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    team: '' // new field
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    const { name, email, password, team } = form;

    // Validation
    if (!email || !password) {
      setError('Email and password are required');
      return;
    }
    if (!isLogin && (!name || !team)) {
      setError('Name and team are required for registration');
      return;
    }

    setLoading(true);
    setError('');

    const endpoint = isLogin ? '/api/login' : '/api/register';
    const body = isLogin
      ? { email, password }
      : { name, email, password, team: team.trim() };

    try {
      const response = await fetch(`https://task-be-5o1i.onrender.com${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (data.success) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        setUser(data.user);
      } else {
        setError(data.message || 'Authentication failed');
      }
    } catch (err) {
      setError('Network error. Is the backend running on https://task-be-5o1i.onrender.com?');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = () => {
    setIsLogin(!isLogin);
    setError('');
    setForm({ name: '', email: '', password: '', team: '' });
  };

  return (
    <div style={{
      maxWidth: 460,
      margin: '80px auto',
      padding: 44,
      boxShadow: '0 12px 40px rgba(0,0,0,0.12)',
      borderRadius: 20,
      background: 'white',
      fontFamily: 'system-ui, sans-serif'
    }}>
      <h2 style={{ textAlign: 'center', marginBottom: 32, color: '#1a1a1a', fontSize: 28 }}>
        {isLogin ? 'Welcome Back' : 'Join TaskFlow'}
      </h2>

      {/* Name - only on register */}
      {!isLogin && (
        <input
          type="text"
          placeholder="Full Name"
          value={form.name}
          onChange={e => setForm({ ...form, name: e.target.value })}
          style={inputStyle}
          disabled={loading}
        />
      )}

      {/* Team - only on register */}
      {!isLogin && (
        <input
          type="text"
          placeholder="Team (e.g. Frontend, Marketing, DevOps)"
          value={form.team}
          onChange={e => setForm({ ...form, team: e.target.value })}
          style={inputStyle}
          disabled={loading}
        />
      )}

      {/* Email */}
      <input
        type="email"
        placeholder="Email Address"
        value={form.email}
        onChange={e => setForm({ ...form, email: e.target.value })}
        style={inputStyle}
        disabled={loading}
      />

      {/* Password */}
      <input
        type="password"
        placeholder="Password"
        value={form.password}
        onChange={e => setForm({ ...form, password: e.target.value })}
        style={inputStyle}
        disabled={loading}
      />

      {/* Error Message */}
      {error && (
        <p style={{ color: '#d32f2f', textAlign: 'center', margin: '16px 0', fontSize: 15 }}>
          {error}
        </p>
      )}

      {/* Submit Button */}
      <button
        onClick={submit}
        disabled={loading}
        style={{
          ...buttonStyle,
          opacity: loading ? 0.65 : 1,
          cursor: loading ? 'not-allowed' : 'pointer',
          marginTop: 20
        }}
      >
        {loading ? 'Please wait...' : (isLogin ? 'Sign In' : 'Create Account')}
      </button>

      {/* Toggle Link */}
      <p style={{ textAlign: 'center', marginTop: 28, color: '#555', fontSize: 15 }}>
        <span style={{ color: '#888' }}>
          {isLogin ? "Don't have an account? " : "Already have an account? "}
        </span>
        <span
          onClick={handleToggle}
          style={{
            color: '#1976d2',
            cursor: 'pointer',
            fontWeight: 'bold',
            textDecoration: 'underline'
          }}
        >
          {isLogin ? 'Register here' : 'Login here'}
        </span>
      </p>
    </div>
  );
}

// Reusable styles
const inputStyle = {
  width: '100%',
  padding: '16px 18px',
  margin: '12px 0',
  borderRadius: 14,
  border: '1px solid #ccc',
  fontSize: 16,
  outline: 'none',
  transition: 'all 0.3s',
  boxSizing: 'border-box',
  backgroundColor: '#fafafa'
};

const buttonStyle = {
  width: '100%',
  padding: '16px',
  background: 'linear-gradient(90deg, #1976d2, #42a5f5)',
  color: 'white',
  border: 'none',
  borderRadius: 14,
  fontSize: 17,
  fontWeight: 'bold',
  cursor: 'pointer',
  boxShadow: '0 4px 12px rgba(25, 118, 210, 0.3)',
  transition: 'all 0.2s'
};