'use client';

import './ConfirmModal.css';

import Modal from './Modal';

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  eyebrow,
  title,
  message,
  details,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  icon = '!',
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      eyebrow={eyebrow || (tone === 'amber' ? 'Action Required' : 'Confirm Action')}
      title={title}
      size="sm"
    >
      <div className="modal-body confirm-drawer-body">
        <div className="confirm-hero">
          <div className={`confirm-icon ${tone === 'amber' ? 'confirm-icon--amber' : 'confirm-icon--danger'}`}>
            {icon}
          </div>
          <div className="confirm-desc">{message}</div>
        </div>
        {details && <div className="confirm-details">{details}</div>}
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn--secondary" onClick={onClose}>
          {cancelLabel}
        </button>
        <button
          type="button"
          className={`btn ${tone === 'amber' ? 'btn--amber' : 'btn--danger'}`}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
