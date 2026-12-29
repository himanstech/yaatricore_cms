'use client';

import './FaqTabModal.css';

import { useState } from 'react';
import Modal from '@/components/ui/Modal';

export default function FaqTabModal({ isOpen, onClose, onAdd }) {
  const [name, setName] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd(name.trim());
    setName('');
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add FAQ Tab" size="sm">
      <form onSubmit={handleSubmit}>
        <div className="modal-body">
          <div className="field">
            <label htmlFor="faq-tab-name" className="field__label">
              Tab Name *
            </label>
            <input
              id="faq-tab-name"
              type="text"
              className="input"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Solo Travellers, Visa & Permits"
            />
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary">
            Add Tab
          </button>
        </div>
      </form>
    </Modal>
  );
}
