'use client';

import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { bookingsApi } from '@/lib/api';
import { inr } from '@/utils/formatters';

export default function RefundModal({
  booking,
  eventTitle,
  onClose,
  onConfirmRefund,
  onRejectCancel,
}) {
  const [preview, setPreview] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [mode, setMode] = useState('policy'); // 'policy' | 'full' | 'custom'
  const [customAmount, setCustomAmount] = useState('');
  const [speed, setSpeed] = useState('normal'); // 'normal' | 'optimum'
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!booking) return;
    setPreview(null);
    setMode('policy');
    setCustomAmount(String(booking.totalAmount || 0));
    setSpeed('normal');
    setNote('');
    setSubmitting(false);
    setLoadingPreview(true);

    let active = true;
    bookingsApi
      .getRefundPreview(booking.id)
      .then((res) => {
        if (!active || !res?.data) return;
        setPreview(res.data);
        setCustomAmount(String(res.data.refundAmount ?? booking.totalAmount ?? 0));
      })
      .catch(() => {
        if (active) setMode('full');
      })
      .finally(() => {
        if (active) setLoadingPreview(false);
      });

    return () => {
      active = false;
    };
  }, [booking]);

  if (!booking) return null;

  const totalPaid = Number(booking.totalAmount || 0);
  const policyAmount =
    preview !== null ? Number(preview.refundAmount ?? totalPaid) : totalPaid;
  const computedAmount =
    mode === 'policy'
      ? policyAmount
      : mode === 'full'
        ? totalPaid
        : Math.max(0, Math.min(totalPaid, Number(customAmount || 0)));
  const isRazorpay = Boolean(booking.razorpayOrderId && booking.paymentId);
  const computedPct =
    totalPaid > 0 ? Math.round((computedAmount / totalPaid) * 100) : 0;
  const hasPendingCancelRequest =
    !['Refunded', 'Cancelled'].includes(booking.status) &&
    (booking.status === 'Cancellation Requested' ||
      booking.cancelRequest?.status === 'Pending Review');

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await onConfirmRefund(booking.id, {
        amount: computedAmount,
        mode,
        usePolicy: mode === 'policy',
        speed,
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
      eyebrow="Razorpay Refund Review"
      title={computedAmount > 0 ? 'Issue Refund?' : 'Cancel (Non-Refundable)?'}
      size="sm"
    >
      <div className="modal-body confirm-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="confirm-hero">
          <div className="confirm-icon confirm-icon--danger">
            <RotateCcw size={18} strokeWidth={2.2} />
          </div>
          <div className="confirm-desc">
            Review booking details &amp; refund policy before processing{' '}
            <strong>{inr(computedAmount)}</strong> ({computedPct}%) for{' '}
            <strong>{booking.customer}</strong>.
          </div>
        </div>

        <div className="confirm-detail-card">
          <div className="confirm-detail-card__title">Booking &amp; Payment</div>
          <div className="confirm-detail-row">
            <span>Booking ID</span>
            <strong>{booking.id}</strong>
          </div>
          {booking.paymentId && (
            <div className="confirm-detail-row">
              <span>Razorpay Payment ID</span>
              <strong style={{ fontSize: 11 }}>{booking.paymentId}</strong>
            </div>
          )}
          {booking.razorpayOrderId && (
            <div className="confirm-detail-row">
              <span>Razorpay Order ID</span>
              <strong style={{ fontSize: 11 }}>{booking.razorpayOrderId}</strong>
            </div>
          )}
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
            <span>Seats to Free</span>
            <strong>{booking.pax} pax</strong>
          </div>
          <div className="confirm-detail-row">
            <span>Total Paid</span>
            <strong>{inr(totalPaid)}</strong>
          </div>
        </div>

        {booking.cancelRequest && (
          <div className="callout callout--amber" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <strong style={{ color: 'var(--color-white)' }}>
              Cancellation Request ({booking.cancelRequest.requestId || 'Pending'})
            </strong>
            <span>
              <strong>Reason:</strong> {booking.cancelRequest.reason || 'Not specified'}
            </span>
            {booking.cancelRequest.note && (
              <span>
                <strong>Note:</strong> {booking.cancelRequest.note}
              </span>
            )}
          </div>
        )}

        <div className="confirm-detail-card">
          <div className="confirm-detail-card__title">Refund Policy Calculation</div>
          {loadingPreview ? (
            <div style={{ fontSize: 12, color: 'var(--color-slate-400)' }}>
              Checking policy window...
            </div>
          ) : preview ? (
            <>
              <div className="confirm-detail-row">
                <span>Policy Tier</span>
                <strong>{preview.policyTier}</strong>
              </div>
              <div className="confirm-detail-row">
                <span>Days Until Event</span>
                <strong>
                  {preview.daysUntilEvent !== null
                    ? `${Math.max(0, preview.daysUntilEvent)} day(s)`
                    : 'Not set'}
                </strong>
              </div>
              <div className="confirm-detail-row">
                <span>Policy Eligible Amount</span>
                <strong>
                  {inr(preview.refundAmount)} ({preview.percentage}%)
                </strong>
              </div>
            </>
          ) : (
            <div style={{ fontSize: 12, color: 'var(--color-slate-400)' }}>
              Could not load preview; defaulting to full refund option.
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginTop: 10 }}>
            {[
              { id: 'policy', label: 'Policy' },
              { id: 'full', label: 'Full 100%' },
              { id: 'custom', label: 'Custom' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`btn btn--sm ${mode === opt.id ? 'btn--primary' : 'btn--secondary'}`}
                onClick={() => setMode(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {mode === 'custom' && (
            <div style={{ marginTop: 10 }}>
              <label style={{ fontSize: 11, color: 'var(--color-slate-400)', display: 'block', marginBottom: 4 }}>
                Refund Amount (INR, max {inr(totalPaid)})
              </label>
              <input
                type="number"
                className="input"
                min={0}
                max={totalPaid}
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
              />
            </div>
          )}

          {isRazorpay && computedAmount > 0 && (
            <div style={{ marginTop: 10 }}>
              <label style={{ fontSize: 11, color: 'var(--color-slate-400)', display: 'block', marginBottom: 4 }}>
                Razorpay Refund Speed
              </label>
              <select
                className="select"
                value={speed}
                onChange={(e) => setSpeed(e.target.value)}
              >
                <option value="normal">Standard (5–7 business days)</option>
                <option value="optimum">Instant / Optimum (if eligible)</option>
              </select>
            </div>
          )}

          <div style={{ marginTop: 10 }}>
            <label style={{ fontSize: 11, color: 'var(--color-slate-400)', display: 'block', marginBottom: 4 }}>
              Admin Note (optional)
            </label>
            <input
              type="text"
              className="input"
              placeholder="e.g. Approved under weather/event policy"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <div className="confirm-detail-total" style={{ marginTop: 10 }}>
            <span>Final Refund</span>
            <span className="confirm-detail-total__val">{inr(computedAmount)}</span>
          </div>
        </div>

        <div className={`callout ${isRazorpay ? 'callout--emerald' : 'callout--danger'}`}>
          {isRazorpay && computedAmount > 0 ? (
            <>
              Executes a <strong>live Razorpay API refund</strong> on{' '}
              <code>{booking.paymentId}</code> and frees <strong>{booking.pax}</strong> seat(s).
            </>
          ) : computedAmount === 0 ? (
            <>
              Cancels booking with <strong>₹0 refund</strong> (no Razorpay payout) and releases{' '}
              <strong>{booking.pax}</strong> seat(s).
            </>
          ) : (
            <>
              Records a manual refund of <strong>{inr(computedAmount)}</strong> (payment was not
              captured via Razorpay order) and releases <strong>{booking.pax}</strong> seat(s).
            </>
          )}
        </div>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn--secondary" disabled={submitting} onClick={onClose}>
          Cancel
        </button>
        {hasPendingCancelRequest && onRejectCancel && (
          <button
            type="button"
            className="btn btn--soft-amber"
            disabled={submitting}
            onClick={() => onRejectCancel(booking)}
          >
            Reject Request
          </button>
        )}
        <button
          type="button"
          className="btn btn--danger"
          disabled={submitting || loadingPreview}
          onClick={handleConfirm}
        >
          {submitting
            ? 'Processing...'
            : computedAmount > 0
              ? `Refund ${inr(computedAmount)}`
              : 'Cancel Booking'}
        </button>
      </div>
    </Modal>
  );
}
