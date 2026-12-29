'use client';

import './ForgotPasswordModal.css';

import { useState } from 'react';
import Modal from '@/components/ui/Modal';
import { useAdmin } from '@/context/AdminContext';

export default function ForgotPasswordModal({ isOpen, onClose }) {
  const { userEmail, resetOtp, resetEmail, startPasswordReset, completePasswordReset } =
    useAdmin();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState(resetEmail || userEmail || '');
  const [otp, setOtp] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [error, setError] = useState('');

  const handleClose = () => {
    setStep(1);
    setOtp('');
    setNewPw('');
    setConfirmPw('');
    setError('');
    onClose();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (step === 1) {
      if (!email.trim()) return;
      startPasswordReset(email.trim());
      setStep(2);
    } else if (step === 2) {
      if (otp.trim() !== resetOtp) {
        setError('Invalid verification code. Please check the 6-digit OTP and try again.');
        return;
      }
      setStep(3);
    } else {
      if (newPw.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }
      if (newPw !== confirmPw) {
        setError('Passwords do not match. Please re-enter.');
        return;
      }
      completePasswordReset(newPw);
      setStep(1);
      setOtp('');
      setNewPw('');
      setConfirmPw('');
    }
  };

  const title =
    step === 1 ? 'Reset Password' : step === 2 ? 'Verify Reset Code' : 'Create New Password';

  return (
    <Modal isOpen={isOpen} onClose={handleClose} eyebrow={`Step ${step} of 3`} title={title} size="sm">
      <div className="step-strip">
        <div className={step >= 1 ? 'step-strip__bar--active' : ''} />
        <div className={step >= 2 ? 'step-strip__bar--active' : ''} />
        <div className={step >= 3 ? 'step-strip__bar--active' : ''} />
      </div>
      <form onSubmit={handleSubmit}>
        <div className="modal-body">
          {error && <div className="callout callout--danger">{error}</div>}

          {step === 1 && (
            <>
              <p style={{ color: 'var(--color-slate-300)', lineHeight: 1.55 }}>
                Enter your registered admin email address and we will send you a 6-digit verification
                code.
              </p>
              <div className="field">
                <label htmlFor="fp-email" className="field__label">
                  Admin Email *
                </label>
                <input
                  id="fp-email"
                  type="email"
                  className="input"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@himalayantrails.in"
                />
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="callout callout--blue">
                <div>
                  Code sent to <strong style={{ color: 'var(--color-white)' }}>{resetEmail}</strong>
                </div>
                <div style={{ marginTop: 6, fontSize: 11 }}>
                  Demo OTP:{' '}
                  <span className="mono-chip" style={{ fontSize: 13, letterSpacing: '0.12em' }}>
                    {resetOtp}
                  </span>
                </div>
              </div>
              <div className="field">
                <label htmlFor="fp-otp" className="field__label">
                  6-Digit Verification Code *
                </label>
                <input
                  id="fp-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className="input"
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="Enter 6-digit code"
                  style={{ letterSpacing: '0.25em', fontWeight: 700, textAlign: 'center' }}
                />
              </div>
              <div className="login-card__row">
                <span style={{ color: 'var(--color-slate-400)' }}>Didn&apos;t receive the code?</span>
                <button
                  type="button"
                  className="text-link"
                  onClick={() => startPasswordReset(resetEmail || email)}
                >
                  Resend code
                </button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <p style={{ color: 'var(--color-slate-300)', lineHeight: 1.55 }}>
                Choose a strong new password for{' '}
                <strong style={{ color: 'var(--color-white)' }}>{resetEmail}</strong>.
              </p>
              <div className="field">
                <label htmlFor="fp-new" className="field__label">
                  New Password *
                </label>
                <input
                  id="fp-new"
                  type="password"
                  minLength={6}
                  className="input"
                  required
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder="At least 6 characters"
                />
              </div>
              <div className="field">
                <label htmlFor="fp-confirm" className="field__label">
                  Confirm New Password *
                </label>
                <input
                  id="fp-confirm"
                  type="password"
                  minLength={6}
                  className="input"
                  required
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  placeholder="Re-enter new password"
                />
              </div>
            </>
          )}
        </div>
        <div className="modal-footer">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => (step > 1 ? setStep((s) => s - 1) : handleClose())}
          >
            {step > 1 ? '← Back' : 'Cancel'}
          </button>
          <button type="submit" className="btn btn--primary">
            {step === 1 ? 'Send Code' : step === 2 ? 'Verify Code' : 'Save Password'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
