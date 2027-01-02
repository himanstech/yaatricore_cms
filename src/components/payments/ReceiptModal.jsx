'use client';

import './ReceiptModal.css';

import Modal from '@/components/ui/Modal';
import StatusBadge from '@/components/ui/StatusBadge';
import { fmtDate, inr } from '@/utils/formatters';

export default function ReceiptModal({
  booking,
  eventTitle,
  onClose,
  onRequestRefund,
  onRequestCancelPending,
}) {
  if (!booking) return null;

  return (
    <Modal
      isOpen={Boolean(booking)}
      onClose={onClose}
      eyebrow={booking.id}
      title="Payment Receipt"
      size="sm"
    >
      <div className="modal-body">
        <div className="callout" style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <div>
            <strong>Customer:</strong> {booking.customer}
          </div>
          <div>
            <strong>Email:</strong> {booking.email}
          </div>
          <div>
            <strong>Event:</strong> {eventTitle}
          </div>
          <div>
            <strong>Payment ID:</strong> <span className="mono-chip">{booking.paymentId || '—'}</span>
          </div>
          {booking.razorpayOrderId && (
            <div>
              <strong>Order ID:</strong> <span className="mono-chip">{booking.razorpayOrderId}</span>
            </div>
          )}
          <div>
            <strong>Method:</strong> {booking.method} · {fmtDate(booking.date)}
          </div>
          {booking.razorpayPaymentStatus && (
            <div>
              <strong>Gateway Status:</strong> {booking.razorpayPaymentStatus}
            </div>
          )}
        </div>

        {booking.refundDetails && (
          <div className="callout callout--amber" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <strong style={{ color: 'var(--color-white)' }}>Refund Details</strong>
            {booking.refundDetails.refundId && (
              <div>
                <strong>Refund ID:</strong>{' '}
                <span className="mono-chip">{booking.refundDetails.refundId}</span>
              </div>
            )}
            <div>
              <strong>Refunded:</strong> {inr(booking.refundDetails.amount || 0)} (
              {booking.refundDetails.percentage ?? 100}%)
            </div>
            {booking.refundDetails.policyTier && (
              <div>
                <strong>Policy Tier:</strong> {booking.refundDetails.policyTier}
              </div>
            )}
            {booking.refundDetails.status && (
              <div>
                <strong>Status:</strong> {booking.refundDetails.status}
              </div>
            )}
            {booking.refundDetails.note && (
              <div>
                <strong>Note:</strong> {booking.refundDetails.note}
              </div>
            )}
          </div>
        )}

        <div className="callout" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="price-box__row">
            <span>Base Amount ({booking.pax} pax)</span>
            <span>{inr(booking.baseAmount)}</span>
          </div>
          <div className="price-box__row">
            <span>GST (5%)</span>
            <span>{inr(booking.gstAmount)}</span>
          </div>
          <div className="price-box__total" style={{ fontSize: 14 }}>
            <span>Total</span>
            <span className="price-box__total-value">{inr(booking.totalAmount)}</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <StatusBadge status={booking.status} />
        </div>
      </div>
      <div className="modal-footer">
        {['Paid', 'Confirmed', 'Cancellation Requested'].includes(booking.status) && (
          <button
            type="button"
            className="btn btn--soft-danger"
            onClick={() => onRequestRefund(booking)}
          >
            Issue Refund
          </button>
        )}
        {booking.status === 'Pending' && (
          <button
            type="button"
            className="btn btn--soft-amber"
            onClick={() => onRequestCancelPending(booking)}
          >
            Cancel Booking
          </button>
        )}
        <button type="button" className="btn btn--secondary" onClick={onClose}>
          Close Receipt
        </button>
      </div>
    </Modal>
  );
}
