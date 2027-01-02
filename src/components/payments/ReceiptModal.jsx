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
  onRequestRejectCancel,
  onRequestCancelPending,
}) {
  if (!booking) return null;

  const cancelHistory = (() => {
    const map = new Map();
    if (Array.isArray(booking.cancelRequestHistory)) {
      booking.cancelRequestHistory.forEach((item) => {
        if (item?.requestId) map.set(item.requestId, item);
      });
    }
    if (booking.cancelRequest?.requestId) {
      map.set(booking.cancelRequest.requestId, {
        ...map.get(booking.cancelRequest.requestId),
        ...booking.cancelRequest,
      });
    }
    return Array.from(map.values());
  })();
  const hasPendingCancelRequest =
    !['Refunded', 'Cancelled'].includes(booking.status) &&
    (booking.status === 'Cancellation Requested' ||
      booking.cancelRequest?.status === 'Pending Review');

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

        {cancelHistory.length > 0 && (
          <div className="callout" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <strong style={{ color: 'var(--color-white)' }}>
              Cancellation Request History ({cancelHistory.length})
            </strong>
            {cancelHistory.map((item) => (
              <div
                key={item.requestId}
                style={{
                  paddingTop: 6,
                  borderTop: '1px solid var(--color-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3,
                  fontSize: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                  <span className="mono-chip">{item.requestId}</span>
                  <StatusBadge status={item.status || 'Pending Review'} />
                </div>
                {item.reason && (
                  <div>
                    <strong>Customer Reason:</strong> {item.reason}
                  </div>
                )}
                {item.rejectionReason && (
                  <div style={{ color: 'var(--color-rose-soft)' }}>
                    <strong>Rejection Reason:</strong> {item.rejectionReason}
                  </div>
                )}
                {item.adminNote && (
                  <div>
                    <strong>Admin Note:</strong> {item.adminNote}
                  </div>
                )}
                <div style={{ fontSize: 11, color: 'var(--color-slate-400)' }}>
                  Requested: {item.requestedAt || '—'}
                  {item.reviewedAt ? ` · Reviewed: ${item.reviewedAt}` : ''}
                  {item.reviewedBy ? ` · By: ${item.reviewedBy}` : ''}
                </div>
              </div>
            ))}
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
        {hasPendingCancelRequest && onRequestRejectCancel && (
          <button
            type="button"
            className="btn btn--soft-amber"
            onClick={() => onRequestRejectCancel(booking)}
          >
            Reject Request
          </button>
        )}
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
