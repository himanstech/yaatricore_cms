'use client';

import './RejectCancelModal.css';

import { useEffect, useState } from 'react';
import { XCircle } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { inr } from '@/utils/formatters';

const PRESET_REASONS = [
  'Outside cancellation window',
  'Vendor & logistics finalized',
  'Non-refundable booking terms',
  'Duplicate / mistaken request',
];

export default function RejectCancelModal({ booking, eventTitle, onClose, onConfirmReject }) {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!booking) return;
    setReason('');
    setNote('');
    setSubmitting(false);
  }, [booking]);

  if (!booking) return null;

  const req = booking.cancelRequest || {};
  const canSubmit = reason.trim().length > 0 && !submitting;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const res = await onConfirmReject(booking.id, {
        reason: reason.trim(),
        note: note.trim(),
      });
      if (res?.ok !== false) {
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(booking)}
      onClose={submitting ? () => {} : onClose}
      eyebrow="Cancellation Review"
      title="Reject Cancellation Request?"
      size="sm"
    >
      <form onSubmit={handleSubmit} className="reject-cancel-form">
        <div className="modal-body confirm-drawer-body reject-cancel-body">
          <div className="confirm-hero">
            <div className="confirm-icon confirm-icon--danger">
              <XCircle size={18} strokeWidth={2.2} />
            </div>
            <div className="confirm-desc">
              Decline cancellation request <strong>{req.requestId || '—'}</strong> from{' '}
              <strong>{booking.customer}</strong>. This booking will remain{' '}
              <strong>active</strong> and the rejection will be permanently recorded.
            </div>
          </div>

          <div className="confirm-detail-card">
            <div className="confirm-detail-card__title">Booking &amp; Request</div>
            <div className="confirm-detail-row">
              <span>Booking ID</span>
              <strong>{booking.id}</strong>
            </div>
            <div className="confirm-detail-row">
              <span>Customer</span>
              <strong>{booking.customer}</strong>
            </div>
            {eventTitle && (
              <div className="confirm-detail-row">
                <span>Event</span>
                <span>{eventTitle}</span>
              </div>
            )}
            <div className="confirm-detail-row">
              <span>Seats &amp; Paid</span>
              <strong>
                {booking.pax} pax · {inr(booking.totalAmount)}
              </strong>
            </div>
            {req.reason && (
              <div className="confirm-detail-row">
                <span>Customer Reason</span>
                <strong>{req.reason}</strong>
              </div>
            )}
            {(req.details || req.note) && (
              <div className="reject-cancel-customer-note">
                <strong>Customer Note:</strong> {req.details || req.note}
              </div>
            )}
          </div>

          <div className="reject-cancel-field">
            <label className="reject-cancel-label" htmlFor="reject-reason-input">
              Rejection Reason *
            </label>
            <div className="reject-cancel-presets">
              {PRESET_REASONS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`reject-cancel-chip ${
                    reason === preset ? 'reject-cancel-chip--active' : ''
                  }`}
                  onClick={() => setReason(preset)}
                >
                  {preset}
                </button>
              ))}
            </div>
            <textarea
              id="reject-reason-input"
              className="input reject-cancel-textarea"
              rows={3}
              required
              placeholder="Explain why this cancellation request is being rejected..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>

          <div className="reject-cancel-field">
            <label className="reject-cancel-label" htmlFor="reject-admin-note">
              Additional Admin Note (optional)
            </label>
            <input
              id="reject-admin-note"
              type="text"
              className="input"
              placeholder="e.g. Informed customer via WhatsApp / phone call"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <div className="callout callout--amber">
            No refund will be issued and no seats will be released. A permanent audit record with
            your reason, timestamp, and reviewer will remain saved on this booking and event.
          </div>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn--secondary"
            disabled={submitting}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn--danger"
            disabled={!canSubmit}
          >
            {submitting ? 'Rejecting...' : 'Reject Cancellation'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
