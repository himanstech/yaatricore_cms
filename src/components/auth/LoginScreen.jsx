'use client';

import './LoginScreen.css';

import { useState } from 'react';
import { Globe } from 'lucide-react';
import { useAdmin } from '@/context/AdminContext';

export default function LoginScreen() {
  const { login, userEmail, password, setActiveModal } = useAdmin();
  const [email, setEmail] = useState(userEmail || 'admin@himalayantrails.in');
  const [pw, setPw] = useState(password || 'admin123');
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim() || !pw) {
      setError('Please enter both email address and password.');
      return;
    }
    const res = login(email.trim(), pw);
    if (!res.ok) setError(res.error);
    else setError('');
  };

  return (
    <div className="login-screen">
      <div className="login-card fade-in">
        <div className="login-card__hero">
          <div className="login-card__icon">
            <Globe size={26} />
          </div>
          <div>
            <h1 className="login-card__title">
              Yatra<span className="login-card__title-accent">Core</span> Admin
            </h1>
            <p className="login-card__subtitle">
              Sign in to manage events, bookings, blog &amp; payments
            </p>
          </div>
        </div>

        <form className="login-card__form" onSubmit={handleSubmit}>
          {error && <div className="callout callout--danger">{error}</div>}

          <div className="field">
            <label htmlFor="login-email" className="field__label">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              className="input"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
            />
          </div>

          <div className="field">
            <label htmlFor="login-password" className="field__label">
              Password
            </label>
            <div className="pw-wrap">
              <input
                id="login-password"
                type={showPw ? 'text' : 'password'}
                className="input input--pw"
                required
                value={pw}
                onChange={(e) => setPw(e.target.value)}
                placeholder="Enter your password"
              />
              <button
                type="button"
                className="pw-toggle"
                onClick={() => setShowPw((v) => !v)}
                aria-label="Toggle password visibility"
              >
                {showPw ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <div className="login-card__row">
            <label className="login-card__remember">
              <input
                type="checkbox"
                className="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              <span>Remember me</span>
            </label>
            <button
              type="button"
              className="text-link"
              onClick={() => setActiveModal('forgot-password')}
            >
              Forgot password?
            </button>
          </div>

          <button type="submit" className="btn btn--primary btn--lg btn--block">
            Sign In to Console
          </button>

          <div className="login-card__demo">
            Demo: <span className="login-card__mono">admin@himalayantrails.in</span> /{' '}
            <span className="login-card__mono">{password}</span>
          </div>
        </form>
      </div>
    </div>
  );
}
