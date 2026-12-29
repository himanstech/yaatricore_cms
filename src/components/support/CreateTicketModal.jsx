'use client';

import './CreateTicketModal.css';

import { useState } from 'react';
import Modal from '@/components/ui/Modal';

export default function CreateTicketModal({ isOpen, onClose, onCreate }) {
  const [type, setType] = useState('Complaint');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');

  const isComplaint = type === 'Complaint';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!subject.trim() || !details.trim()) return;
    onCreate({ type, subject: subject.trim(), details: details.trim() });
    setSubject('');
    setDetails('');
    setType('Complaint');
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} eyebrow="Help & Support" title="Create Support Ticket">
      <form onSubmit={handleSubmit}>
        <div className="modal-body" style={{ gap: 16 }}>
          <div className="segmented">
            <button
              type="button"
              className={`segmented__btn ${isComplaint ? 'segmented__btn--active' : ''}`}
              onClick={() => setType('Complaint')}
            >
              Raise a Complaint
            </button>
            <button
              type="button"
              className={`segmented__btn ${!isComplaint ? 'segmented__btn--active' : ''}`}
              onClick={() => setType('Suggestion')}
            >
              Suggestion
            </button>
          </div>

          <div className="upload-panel">
            <div className="field">
              <label className="field__label">
                {isComplaint ? 'Issue Subject' : 'Suggestion Title'}
              </label>
              <input
                type="text"
                className="input"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={
                  isComplaint ? 'e.g. Booking confirmation delayed' : 'e.g. Add more weekend treks'
                }
              />
            </div>
            <div className="field">
              <label className="field__label">Details</label>
              <textarea
                rows={4}
                className="textarea"
                required
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder={
                  isComplaint
                    ? 'Describe the issue you faced...'
                    : 'Share your idea to help us improve...'
                }
              />
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary">
            {isComplaint ? 'Submit Complaint' : 'Send Suggestion'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
