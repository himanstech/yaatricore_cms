'use client';

import './FaqModal.css';

import { useEffect, useState } from 'react';
import Modal from '@/components/ui/Modal';

export default function FaqModal({ isOpen, onClose, tabs, existing, defaultTab, onSave }) {
  const [tab, setTab] = useState(defaultTab || tabs[0] || '');
  const [q, setQ] = useState('');
  const [a, setA] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTab(existing?.tab || defaultTab || tabs[0] || '');
      setQ(existing?.q || '');
      setA(existing?.a || '');
    }
  }, [isOpen, existing, defaultTab, tabs]);

  const hasChanges =
    !existing ||
    tab !== (existing.tab || defaultTab || tabs[0] || '') ||
    q.trim() !== (existing.q || '').trim() ||
    a.trim() !== (existing.a || '').trim();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!q.trim() || !a.trim() || !hasChanges) return;
    onSave(existing?.id || null, { tab, q: q.trim(), a: a.trim() });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={existing ? 'Edit FAQ' : 'Add Question & Answer'}
    >
      <form onSubmit={handleSubmit}>
        <div className="modal-body">
          <div className="field">
            <label className="field__label">FAQ Tab *</label>
            <select className="select" value={tab} onChange={(e) => setTab(e.target.value)}>
              {tabs.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field__label">Question *</label>
            <input
              type="text"
              className="input"
              required
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="e.g. Is luggage storage available before check-in?"
            />
          </div>
          <div className="field">
            <label className="field__label">Answer *</label>
            <textarea
              rows={4}
              className="textarea"
              required
              value={a}
              onChange={(e) => setA(e.target.value)}
              placeholder="Write a clear, helpful answer..."
            />
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn--primary"
            disabled={Boolean(existing) && !hasChanges}
            title={existing && !hasChanges ? 'No changes to save' : undefined}
          >
            {existing ? 'Save Changes' : 'Add FAQ'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
