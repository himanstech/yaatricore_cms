'use client';

import './ConfirmModal.css';

import Modal from './Modal';

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  icon = '!',
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm">
      <div className="confirm-body">
        <div className={`confirm-icon ${tone === 'amber' ? 'confirm-icon--amber' : 'confirm-icon--danger'}`}>
          {icon}
        </div>
        <h3 className="confirm-title">{title}</h3>
        <div className="confirm-desc">{message}</div>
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
