'use client';

import './ChangePasswordModal.css';

import { useState } from 'react';
import Modal from '@/components/ui/Modal';
import { useAdmin } from '@/context/AdminContext';

export default function ChangePasswordModal({ isOpen, onClose }) {
  const { changePassword } = useAdmin();
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleClose = () => {
    setCur('');
    setNext('');
    setConfirm('');
    setError('');
    setBusy(false);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const res = await changePassword(cur, next, confirm);
    setBusy(false);
    if (!res.ok) setError(res.error);
    else handleClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} eyebrow="Account Security" title="Change Password" size="sm">
      <form onSubmit={handleSubmit} className="change-pw-form">
        <div className="modal-body">
          {error && <div className="callout callout--danger">{error}</div>}
          <div className="field">
            <label htmlFor="cp-current" className="field__label">
              Current Password *
            </label>
            <input
              id="cp-current"
              type="password"
              className="input"
              required
              value={cur}
              onChange={(e) => setCur(e.target.value)}
              placeholder="Enter current password"
            />
          </div>
          <div className="field">
            <label htmlFor="cp-new" className="field__label">
              New Password *
            </label>
            <input
              id="cp-new"
              type="password"
              minLength={6}
              className="input"
              required
              value={next}
              onChange={(e) => setNext(e.target.value)}
              placeholder="At least 6 characters"
            />
          </div>
          <div className="field">
            <label htmlFor="cp-confirm" className="field__label">
              Confirm New Password *
            </label>
            <input
              id="cp-confirm"
              type="password"
              minLength={6}
              className="input"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Re-enter new password"
            />
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn--secondary" onClick={handleClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
