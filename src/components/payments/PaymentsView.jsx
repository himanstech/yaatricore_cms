'use client';

import './PaymentsView.css';

import { useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import AdminShell from '@/components/layout/AdminShell';
import KpiCard from '@/components/ui/KpiCard';
import StatusBadge from '@/components/ui/StatusBadge';
import Pagination from '@/components/ui/Pagination';
import ConfirmModal from '@/components/ui/ConfirmModal';
import ReceiptModal from './ReceiptModal';
import { useAdmin } from '@/context/AdminContext';
import { inr } from '@/utils/formatters';

const PER_PAGE = 5;

export default function PaymentsView() {
  const { bookings, events, meta, processRefund, cancelPendingBooking, exportBookingsCsv } = useAdmin();
  const paymentStatuses = meta?.paymentFilterStatuses || ['All'];
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [receipt, setReceipt] = useState(null);
  const [refundTarget, setRefundTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);

  const collected = bookings
    .filter((b) => b.status === 'Paid')
    .reduce((s, b) => s + b.totalAmount, 0);
  const pending = bookings
    .filter((b) => b.status === 'Pending')
    .reduce((s, b) => s + b.totalAmount, 0);
  const refunded = bookings
    .filter((b) => b.status === 'Refunded')
    .reduce((s, b) => s + b.totalAmount, 0);

  const getEventTitle = (eventId) => {
    const ev = events.find((e) => e.id === eventId);
    return ev ? ev.title : 'Deleted Event';
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      const evTitle = getEventTitle(b.eventId);
      const matchStatus = statusFilter === 'All' || b.status === statusFilter;
      const matchSearch =
        !q || `${b.id} ${b.customer} ${evTitle} ${b.paymentId}`.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookings, events, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  return (
    <AdminShell title="Payment Records" subtitle="Full payment ledger, receipts, and CSV export">
      <div className="kpi-grid">
        <KpiCard label="Total Collected" value={inr(collected)} sub="Paid full amounts" tone="emerald" />
        <KpiCard label="Pending Amount" value={inr(pending)} sub="Awaiting full payment" tone="amber" />
        <KpiCard label="Refunded Amount" value={inr(refunded)} sub="Returned to customers" tone="rose" />
        <KpiCard
          label="Total Transactions"
          value={bookings.length}
          sub="All payment records"
          tone="pink"
        />
      </div>

      <div className="toolbar">
        <div className="search-wrap">
          <Search size={16} className="search-wrap__icon" />
          <input
            type="text"
            className="input search-wrap__input"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search Transaction/Booking ID, Customer, or Event..."
          />
        </div>
        <div className="toolbar__controls">
          <select
            aria-label="Filter payments"
            className="select toolbar__select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            {paymentStatuses.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn--primary" onClick={exportBookingsCsv}>
            Export CSV
          </button>
        </div>
      </div>

      <div className="table-card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Transaction / Booking ID</th>
              <th>Customer</th>
              <th>Event</th>
              <th>Method</th>
              <th>Amount (Base + 5% GST)</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginated.map((b) => (
              <tr key={b.id}>
                <td>
                  <div className="mono-chip" style={{ color: 'var(--color-pink-soft)' }}>
                    {b.id}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--color-slate-500)', marginTop: 4 }}>
                    {b.paymentId}
                  </div>
                </td>
                <td>
                  <div style={{ fontWeight: 800, color: 'var(--color-white)' }}>{b.customer}</div>
                  <div style={{ fontSize: 11, color: 'var(--color-slate-400)' }}>{b.pax} pax</div>
                </td>
                <td>{getEventTitle(b.eventId)}</td>
                <td>{b.method}</td>
                <td className="tabular-nums" style={{ fontWeight: 800, color: 'var(--color-white)' }}>
                  {inr(b.totalAmount)}
                </td>
                <td>
                  <StatusBadge status={b.status} />
                </td>
                <td className="data-table__actions">
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => setReceipt(b)}
                  >
                    Receipt
                  </button>
                </td>
              </tr>
            ))}
            {paginated.length === 0 && (
              <tr>
                <td colSpan={7} className="empty-state">
                  No payment records match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mobile-card-list">
        {paginated.map((b) => (
          <div
            key={b.id}
            className="card card--padded"
            style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}
          >
            <div className="detail-bar" style={{ alignItems: 'flex-start' }}>
              <div>
                <div className="mono-chip" style={{ color: 'var(--color-pink-soft)' }}>
                  {b.id} · {b.paymentId}
                </div>
                <div className="list-row__title" style={{ marginTop: 6 }}>
                  {b.customer}
                </div>
              </div>
              <StatusBadge status={b.status} />
            </div>
            <div style={{ color: 'var(--color-slate-400)' }}>
              {getEventTitle(b.eventId)} · {b.pax} pax · {b.method}
            </div>
            <div className="detail-bar" style={{ paddingTop: 10, borderTop: '1px solid var(--color-border)' }}>
              <strong style={{ fontSize: 15, color: 'var(--color-white)' }}>
                {inr(b.totalAmount)}
              </strong>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setReceipt(b)}
              >
                Receipt
              </button>
            </div>
          </div>
        ))}
      </div>

      <Pagination
        currentPage={safePage}
        totalItems={filtered.length}
        perPage={PER_PAGE}
        itemLabel="transactions"
        onPageChange={setPage}
        standalone
      />

      <ReceiptModal
        booking={receipt}
        eventTitle={receipt ? getEventTitle(receipt.eventId) : ''}
        onClose={() => setReceipt(null)}
        onRequestRefund={(b) => {
          setReceipt(null);
          setRefundTarget(b);
        }}
        onRequestCancelPending={(b) => {
          setReceipt(null);
          setCancelTarget(b);
        }}
      />

      <ConfirmModal
        isOpen={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        onConfirm={() => {
          processRefund(refundTarget.id);
          setRefundTarget(null);
        }}
        eyebrow="Refund Review"
        title="Issue Full Refund?"
        message={
          refundTarget ? (
            <>
              Review booking details below before refunding{' '}
              <strong>{inr(refundTarget.totalAmount)}</strong> to{' '}
              <strong>{refundTarget.customer}</strong>.
            </>
          ) : null
        }
        details={
          refundTarget ? (
            <>
              <div className="confirm-detail-card">
                <div className="confirm-detail-card__title">Booking &amp; Customer</div>
                <div className="confirm-detail-row">
                  <span>Booking ID</span>
                  <strong>{refundTarget.id}</strong>
                </div>
                {refundTarget.paymentId && (
                  <div className="confirm-detail-row">
                    <span>Payment ID</span>
                    <strong>{refundTarget.paymentId}</strong>
                  </div>
                )}
                <div className="confirm-detail-row">
                  <span>Customer</span>
                  <strong>{refundTarget.customer}</strong>
                </div>
                {refundTarget.email && (
                  <div className="confirm-detail-row">
                    <span>Email</span>
                    <span>{refundTarget.email}</span>
                  </div>
                )}
                <div className="confirm-detail-row">
                  <span>Seats to Free</span>
                  <strong>{refundTarget.pax} pax</strong>
                </div>
              </div>
              <div className="confirm-detail-card">
                <div className="confirm-detail-card__title">Refund Breakdown</div>
                <div className="confirm-detail-row">
                  <span>Base Amount ({refundTarget.pax} pax)</span>
                  <span>{inr(refundTarget.baseAmount)}</span>
                </div>
                <div className="confirm-detail-row">
                  <span>GST (5%)</span>
                  <span>{inr(refundTarget.gstAmount)}</span>
                </div>
                <div className="confirm-detail-total">
                  <span>Total Refund</span>
                  <span className="confirm-detail-total__val">
                    {inr(refundTarget.totalAmount)}
                  </span>
                </div>
              </div>
              <div className="callout callout--danger">
                This will mark the payment as <strong>Refunded</strong> and free up{' '}
                <strong>{refundTarget.pax}</strong> seat(s).
              </div>
            </>
          ) : null
        }
        confirmLabel="Yes, Issue Refund"
        tone="danger"
        icon={<RotateCcw size={18} strokeWidth={2.2} />}
      />

      <ConfirmModal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => {
          cancelPendingBooking(cancelTarget.id);
          setCancelTarget(null);
        }}
        title="Cancel Pending Booking?"
        message={
          cancelTarget ? (
            <>
              Remove unpaid pending booking <strong>{cancelTarget.id}</strong> for{' '}
              <strong>{cancelTarget.customer}</strong>? This will free up {cancelTarget.pax} seat(s).
            </>
          ) : null
        }
        cancelLabel="Keep"
        confirmLabel="Yes, Cancel Booking"
        tone="amber"
        icon="!"
      />
    </AdminShell>
  );
}
