'use client';

import './EventDetailView.css';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, RotateCcw, Star } from 'lucide-react';
import AdminShell from '@/components/layout/AdminShell';
import { ArticleContent } from '@/components/blog/BlogDetailView';
import StatusBadge from '@/components/ui/StatusBadge';
import ConfirmModal from '@/components/ui/ConfirmModal';
import EmailComposerModal from '@/components/messaging/EmailComposerModal';
import WhatsappComposerModal from '@/components/messaging/WhatsappComposerModal';
import { useAdmin } from '@/context/AdminContext';
import {
  calcGst,
  calcTotal,
  fmtDate,
  fmtDateRange,
  fmtTimeAMPM,
  getCategoryLabel,
  getEventDurationLabel,
  getFeaturedScopeCount,
  inr,
  isSingleDayCategory,
  MAX_FEATURED_LIMIT,
} from '@/utils/formatters';

export default function EventDetailView({ eventId }) {
  const router = useRouter();
  const {
    events,
    bookings,
    meta,
    changeEventStatus,
    toggleEventFeatured,
    deleteEvent,
    markBookingsMessaged,
    processRefund,
  } = useAdmin();
  const eventStatuses = meta?.eventStatuses || [];

  const ev = events.find((e) => e.id === eventId);
  const [selectedIds, setSelectedIds] = useState([]);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [refundTarget, setRefundTarget] = useState(null);
  const [emailModal, setEmailModal] = useState(null); // { targets, label }
  const [waModal, setWaModal] = useState(null); // { targets, label }

  if (!ev) {
    return (
      <AdminShell hideTopbar>
        <div className="card card--padded empty-state">
          Event not found.{' '}
          <Link href="/events" className="text-link">
            Return to Events List
          </Link>
        </div>
      </AdminShell>
    );
  }

  const customers = bookings.filter((b) => b.eventId === ev.id);
  const cancelRequests = customers.filter((b) => b.cancelRequest);
  const isSingleDay = isSingleDayCategory(ev.category);
  const validSelected = selectedIds.filter((id) => customers.some((c) => c.id === id));
  const allSelected = customers.length > 0 && validSelected.length === customers.length;

  const toggleAll = (checked) => {
    setSelectedIds(checked ? customers.map((c) => c.id) : []);
  };

  const toggleOne = (id, checked) => {
    setSelectedIds((prev) =>
      checked ? [...new Set([...prev, id])] : prev.filter((x) => x !== id)
    );
  };

  const openEmail = (singleBooking, useSelected = false) => {
    const targets = singleBooking
      ? [singleBooking]
      : useSelected
      ? customers.filter((c) => validSelected.includes(c.id))
      : customers;
    const label = singleBooking
      ? `${singleBooking.customer} <${singleBooking.email}>`
      : useSelected
      ? `Selected Customers (${targets.length}): ${targets.map((r) => r.customer).join(', ')}`
      : `All Booked Customers (${targets.length} recipients)`;
    setEmailModal({
      eyebrow: singleBooking
        ? 'Send Email'
        : useSelected
        ? 'Email Selected Customers'
        : 'Bulk Email Composer',
      targets,
      label,
      clearSelection: useSelected,
    });
  };

  const openWhatsapp = (singleBooking, useSelected = false) => {
    const targets = singleBooking
      ? [singleBooking]
      : useSelected
      ? customers.filter((c) => validSelected.includes(c.id))
      : customers;
    const label = singleBooking
      ? `${singleBooking.customer} (${singleBooking.phone})`
      : useSelected
      ? `Selected Customers (${targets.length}): ${targets.map((r) => r.customer).join(', ')}`
      : `All Booked Customers (${targets.length} recipients)`;
    setWaModal({
      eyebrow: singleBooking
        ? 'Send WhatsApp'
        : useSelected
        ? 'WhatsApp Selected Customers'
        : 'Bulk WhatsApp Composer',
      targets,
      label,
      clearSelection: useSelected,
    });
  };

  const emailTemplates = [
    {
      id: 'reminder',
      label: 'Event / Trip Reminder',
      subject: `Reminder: ${ev.title} on ${fmtDate(ev.startDate)}`,
      body: `Hello,\n\nThis is a friendly reminder that "${ev.title}" takes place on ${fmtDate(
        ev.startDate
      )} in ${ev.city}. Please arrive 30 minutes early with a valid photo ID.\n\nWarm regards,\nYatraCore`,
    },
    {
      id: 'pickup',
      label: 'Pickup / Venue Info',
      subject: `Venue & Arrival Info — ${ev.title}`,
      body: `Hello,\n\nConfirmed location for "${ev.title}" is in ${ev.city}. Our coordinator will share the live pin 2 hours prior.\n\nRegards,\nYatraCore`,
    },
    {
      id: 'weather',
      label: 'Weather Update',
      subject: `Weather Update — ${ev.title}`,
      body: `Hello,\n\nHere is the latest weather update for "${ev.title}": Please dress comfortably for the weather.\n\nSee you soon,\nYatraCore`,
    },
  ];

  const waTemplates = [
    {
      id: 'reminder',
      label: 'Event / Trip Reminder',
      body: `Hi! Friendly reminder that *${ev.title}* is scheduled for *${fmtDate(
        ev.startDate
      )}* in ${ev.city}. Please reach 30 mins early with a valid photo ID. — YatraCore`,
    },
    {
      id: 'pickup',
      label: 'Pickup / Venue Pin',
      body: `Hi! Confirmed location for *${ev.title}* is in ${ev.city}. We will share the live pin 2 hours before start time. — YatraCore`,
    },
    {
      id: 'weather',
      label: 'Weather Update',
      body: `Hi! Weather update for *${ev.title}* (${fmtDate(
        ev.startDate
      )}): Please dress comfortably and carry essentials. See you soon! — YatraCore`,
    },
  ];

  return (
    <AdminShell hideTopbar>
      <div className="detail-bar">
        <Link href="/events" className="btn btn--secondary">
          ← Back to Events List
        </Link>
        <div className="detail-bar__actions">
          <button
            type="button"
            className={`btn ${ev.featured ? 'featured-detail-btn--active' : 'btn--secondary'}`}
            onClick={() => toggleEventFeatured(ev.id, !ev.featured)}
            title={
              isSingleDayCategory(ev.category)
                ? `Maximum ${MAX_FEATURED_LIMIT} featured events in ${getCategoryLabel(ev.category)} · ${ev.city}`
                : `Maximum ${MAX_FEATURED_LIMIT} featured events in ${getCategoryLabel(ev.category)}`
            }
          >
            <Star size={14} fill={ev.featured ? 'currentColor' : 'none'} />
            <span>
              {ev.featured ? 'Featured' : 'Mark Featured'} (
              {getFeaturedScopeCount(events, ev.category, ev.city || ev.departureCity)}/{MAX_FEATURED_LIMIT})
            </span>
          </button>
          {ev.status === 'Closed' ? (
            <span
              className="status-pill-select status-pill-select--locked"
              title="Closed events are locked and their status cannot be changed"
            >
              <Lock size={13} />
              <span>Status:</span>
              <strong>Closed</strong>
            </span>
          ) : (
            <label className="status-pill-select">
              <span>Status:</span>
              <select
                aria-label="Event status"
                value={ev.status}
                onChange={(e) => changeEventStatus(ev.id, e.target.value)}
              >
                {eventStatuses.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>
          )}
          <Link href={`/events/${ev.id}/edit`} className="btn btn--secondary">
            Edit Event
          </Link>
          <button type="button" className="btn btn--soft-danger" onClick={() => setDeleteOpen(true)}>
            Delete Event
          </button>
        </div>
      </div>

      <section className="card card--padded" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {ev.coverImage && (
          <div className="detail-cover">
            <img src={ev.coverImage} alt={ev.title} />
          </div>
        )}

        <div className="detail-hero-row">
          <div className="detail-hero__info">
            <div className="row-actions">
              <span className="badge badge--neutral">{getCategoryLabel(ev.category)}</span>
              {ev.subcategory && <span className="badge badge--pink">{ev.subcategory}</span>}
              <StatusBadge status={ev.status} />
              {ev.featured && (
                <span className="badge badge--warning" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Star size={11} fill="currentColor" />
                  Featured
                </span>
              )}
            </div>
            <h1 className="detail-hero__title">{ev.title}</h1>
            {ev.description && (
              <div className="detail-hero__desc">
                <ArticleContent content={ev.description} />
              </div>
            )}
            <p className="detail-hero__meta">
              {isSingleDay ? 'Venue' : 'Departure'}:{' '}
              <strong>{ev.departureCity || ev.city}</strong> ·{' '}
              {fmtDateRange(ev.startDate, ev.endDate)}
              {(isSingleDay ? ev.startTime : ev.departureTime || ev.startTime) && (
                <>
                  {' '}
                  ·{' '}
                  <strong style={{ color: 'var(--color-pink-soft)' }}>
                    {fmtTimeAMPM(isSingleDay ? ev.startTime : ev.departureTime || ev.startTime)}
                  </strong>
                </>
              )}
              {getEventDurationLabel(ev) ? ` · ${getEventDurationLabel(ev)}` : ''} · {ev.capacity} seats
              {ev.hostName && (
                <>
                  {' '}
                  · Hosted by <strong>{ev.hostName}</strong>
                </>
              )}
            </p>
          </div>

          <div className="price-box">
            <div className="price-box__label">Full Payment Pricing</div>
            <div className="price-box__row">
              <span>Base Price</span>
              <span>{inr(ev.price)}</span>
            </div>
            <div className="price-box__row">
              <span>GST (5%)</span>
              <span>{inr(calcGst(ev.price))}</span>
            </div>
            <div className="price-box__total">
              <span>Total / Pax</span>
              <span className="price-box__total-value">{inr(calcTotal(ev.price))}</span>
            </div>
          </div>
        </div>

        <div className="detail-section-grid">
          <div className="detail-block">
            {!isSingleDay && ev.dayList?.length > 0 && (
              <div className="detail-block">
                <h3 className="detail-block__title">Itinerary ({ev.dayList.length} Days)</h3>
                {ev.dayList.map((d, idx) => {
                  const lines = String(d.desc || '')
                    .split('\n')
                    .map((l) => l.trim())
                    .filter(Boolean);
                  const isBullets =
                    lines.length > 1 || lines.some((l) => /^[•\-*]\s+/.test(l));
                  return (
                    <div key={idx} className="itinerary-item">
                      <div className="itinerary-item__title">
                        Day {idx + 1}: {d.title}
                      </div>
                      {lines.length > 0 &&
                        (isBullets ? (
                          <ul className="itinerary-item__bullets">
                            {lines.map((line, lIdx) => (
                              <li key={lIdx}>{line.replace(/^[•\-*]\s*/, '')}</li>
                            ))}
                          </ul>
                        ) : (
                          <div className="itinerary-item__desc">{lines[0]}</div>
                        ))}
                    </div>
                  );
                })}
              </div>
            )}

            {ev.inclusions?.length > 0 && (
              <div className="detail-block">
                <h3 className="detail-block__title">Inclusions</h3>
                <div className="tag-list">
                  {ev.inclusions.map((x, idx) => (
                    <span key={idx} className="badge badge--success">
                      {x}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {ev.exclusions?.length > 0 && (
              <div className="detail-block">
                <h3 className="detail-block__title">Exclusions</h3>
                <div className="tag-list">
                  {ev.exclusions.map((x, idx) => (
                    <span key={idx} className="badge badge--danger">
                      {x}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="detail-block">
            {Array.isArray(ev.otherInfoList) && ev.otherInfoList.length > 0 ? (
              <div className="detail-block">
                <h3 className="detail-block__title">Other Info</h3>
                {ev.otherInfoList.map((item, idx) => {
                  const lines = String(item.desc || '')
                    .split('\n')
                    .map((l) => l.trim())
                    .filter(Boolean);
                  const isBullets =
                    lines.length > 1 || lines.some((l) => /^[•\-*]\s+/.test(l));
                  return (
                    <div key={idx} className="itinerary-item">
                      {item.title && (
                        <div className="itinerary-item__title">{item.title}</div>
                      )}
                      {lines.length > 0 &&
                        (isBullets ? (
                          <ul className="itinerary-item__bullets">
                            {lines.map((line, lIdx) => (
                              <li key={lIdx}>{line.replace(/^[•\-*]\s*/, '')}</li>
                            ))}
                          </ul>
                        ) : (
                          <div className="itinerary-item__desc">{lines[0]}</div>
                        ))}
                    </div>
                  );
                })}
              </div>
            ) : (
              ev.otherInfo && (
                <div className="callout callout--blue">
                  <strong>Other Info:</strong> {ev.otherInfo}
                </div>
              )
            )}
            {ev.policy && (() => {
              const lines = String(ev.policy)
                .split('\n')
                .map((l) => l.trim())
                .filter(Boolean);
              const isBullets =
                lines.length > 1 || lines.some((l) => /^[•\-*]\s+/.test(l));
              return (
                <div className="callout callout--amber">
                  <strong>Policy:</strong>
                  {isBullets ? (
                    <ul className="itinerary-item__bullets">
                      {lines.map((line, lIdx) => (
                        <li key={lIdx}>{line.replace(/^[•\-*]\s*/, '')}</li>
                      ))}
                    </ul>
                  ) : (
                    <> {lines[0]}</>
                  )}
                </div>
              );
            })()}
            {ev.faqs?.length > 0 && (
              <div className="detail-block">
                <h3 className="detail-block__title">FAQs</h3>
                {ev.faqs.map((f, idx) => (
                  <div key={idx} className="itinerary-item">
                    <div className="itinerary-item__title">{f.q}</div>
                    <div className="itinerary-item__desc">{f.a}</div>
                  </div>
                ))}
              </div>
            )}
            <div className="seo-preview">
              <div className="seo-preview__eyebrow">SEO Snippet Preview</div>
              <div className="seo-preview__title">{ev.seoTitle || ev.title}</div>
              <div className="seo-preview__desc">
                {ev.seoDesc ||
                  ev.description ||
                  'Curated event with verified hosts & seamless booking.'}
              </div>
            </div>
          </div>
        </div>

        {ev.galleryImages?.length > 0 && (
          <div
            style={{
              paddingTop: 16,
              borderTop: '1px solid var(--color-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div className="detail-bar">
              <h3 className="detail-block__title">
                Gallery Images ({ev.galleryImages.length})
              </h3>
              <span style={{ fontSize: 11, color: 'var(--color-slate-400)' }}>
                Additional event photos
              </span>
            </div>
            <div className="gallery-grid">
              {ev.galleryImages.map((item, idx) => {
                const url = typeof item === 'string' ? item : item?.url || '';
                if (!url) return null;
                return (
                  <div key={idx} className="gallery-thumb">
                    <img src={url} alt={`Gallery photo ${idx + 1}`} />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {cancelRequests.length > 0 && (
        <section className="card card--amber">
          <div className="card__header card__header--amber">
            <div>
              <h3 className="card__title">Cancellation Requests ({cancelRequests.length})</h3>
              <p className="card__subtitle">
                Review user cancellation requests for this {isSingleDay ? 'event' : 'trip'}. Issuing
                a refund automatically marks their booking as Cancelled.
              </p>
            </div>
          </div>
          <div className="card__divider-list">
            {cancelRequests.map((b) => {
              const req = b.cancelRequest;
              const isCancelled =
                b.eventCancelled || b.status === 'Refunded' || b.status === 'Cancelled';
              return (
                <div key={b.id} className="list-row">
                  <div className="list-row__main">
                    <div className="list-row__title-row">
                      <span className="list-row__title">{b.customer}</span>
                      <span className="mono-chip">{req.requestId}</span>
                      <span className="mono-chip" style={{ color: 'var(--color-pink-soft)' }}>
                        {b.id}
                      </span>
                      <StatusBadge status={isCancelled ? 'Cancelled' : 'Cancel Requested'} />
                    </div>
                    <div className="list-row__meta" style={{ color: 'var(--color-slate-200)' }}>
                      <strong>Reason:</strong> {req.reason}
                      {req.details ? ` · ${req.details}` : ''}
                    </div>
                    <div className="list-row__meta">
                      Requested on {req.requestedAt || 'Recently'} · Amount:{' '}
                      <strong>{inr(b.totalAmount)}</strong> ({b.pax} pax)
                    </div>
                  </div>
                  {isCancelled ? (
                    <span className="tone-rose" style={{ fontSize: 12, fontWeight: 700 }}>
                      Refunded &amp; Cancelled
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="btn btn--danger"
                      onClick={() => setRefundTarget(b)}
                    >
                      Review &amp; Refund
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="card">
        <div className="card__header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {customers.length > 0 && (
              <input
                type="checkbox"
                className="checkbox"
                checked={allSelected}
                onChange={(e) => toggleAll(e.target.checked)}
                aria-label="Select all booked customers"
              />
            )}
            <div>
              <h3 className="card__title">Booked Customers ({customers.length})</h3>
              <p className="card__subtitle">
                {validSelected.length > 0
                  ? `${validSelected.length} selected for message`
                  : 'Select checkboxes to message specific customers'}
              </p>
            </div>
          </div>

          {customers.length > 0 && (
            <div className="row-actions">
              {validSelected.length > 0 ? (
                <>
                  <button
                    type="button"
                    className="btn btn--emerald"
                    onClick={() => openWhatsapp(null, true)}
                  >
                    Send WhatsApp to Selected ({validSelected.length})
                  </button>
                  <button
                    type="button"
                    className="btn btn--blue"
                    onClick={() => openEmail(null, true)}
                  >
                    Send Email to Selected ({validSelected.length})
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn--emerald"
                    onClick={() => openWhatsapp(null, false)}
                  >
                    Send Bulk WhatsApp
                  </button>
                  <button
                    type="button"
                    className="btn btn--blue"
                    onClick={() => openEmail(null, false)}
                  >
                    Send Bulk Email
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <div className="card__divider-list">
          {customers.map((c) => {
            const isChecked = validSelected.includes(c.id);
            const isCancelled =
              c.eventCancelled || c.status === 'Refunded' || c.status === 'Cancelled';
            return (
              <div
                key={c.id}
                className={`list-row ${isChecked ? 'list-row--selected' : ''}`}
              >
                <div className="customer-row__left">
                  <input
                    type="checkbox"
                    className="checkbox"
                    style={{ marginTop: 3 }}
                    checked={isChecked}
                    onChange={(e) => toggleOne(c.id, e.target.checked)}
                    aria-label={`Select ${c.customer}`}
                  />
                  <div className="list-row__main">
                    <div className="list-row__title-row">
                      <span className="list-row__title">{c.customer}</span>
                      <span className="mono-chip">{c.id}</span>
                      <StatusBadge status={isCancelled ? 'Cancelled' : c.status} />
                    </div>
                    <div className="list-row__meta">
                      {c.phone} · {c.email} · <strong>{c.pax} pax</strong> · Booked{' '}
                      {fmtDate(c.date)}
                    </div>
                    {c.lastWhatsappSent && (
                      <div className="tone-emerald" style={{ fontSize: 11, fontWeight: 600 }}>
                        Last WhatsApp sent: {c.lastWhatsappSent}
                      </div>
                    )}
                    {c.lastEmailSent && (
                      <div className="tone-blue" style={{ fontSize: 11, fontWeight: 600 }}>
                        Last email sent: {c.lastEmailSent}
                      </div>
                    )}
                  </div>
                </div>

                <div className="customer-row__right">
                  <div className="customer-row__amount">
                    <div className="customer-row__price tabular-nums">{inr(c.totalAmount)}</div>
                    <div className="customer-row__sub">
                      {isCancelled
                        ? 'Cancelled & Refunded'
                        : c.status === 'Paid'
                        ? 'Paid in full'
                        : 'Amount pending'}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn--soft-emerald btn--sm"
                    onClick={() => openWhatsapp(c)}
                  >
                    WhatsApp
                  </button>
                  <button
                    type="button"
                    className="btn btn--soft-blue btn--sm"
                    onClick={() => openEmail(c)}
                  >
                    Email
                  </button>
                </div>
              </div>
            );
          })}

          {customers.length === 0 && (
            <div className="empty-state">No customers have booked this event yet.</div>
          )}
        </div>
      </section>

      <ConfirmModal
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => {
          deleteEvent(ev.id);
          setDeleteOpen(false);
          router.push('/events');
        }}
        title="Delete Event?"
        message={
          <>
            Are you sure you want to permanently delete <strong>&ldquo;{ev.title}&rdquo;</strong>?
            This action cannot be undone.
          </>
        }
        confirmLabel="Yes, Delete Event"
        tone="danger"
        icon="!"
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
              Review booking and cancellation details below before refunding{' '}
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
                {refundTarget.phone && (
                  <div className="confirm-detail-row">
                    <span>Phone</span>
                    <span>{refundTarget.phone}</span>
                  </div>
                )}
                <div className="confirm-detail-row">
                  <span>Event</span>
                  <span>{ev.title}</span>
                </div>
                <div className="confirm-detail-row">
                  <span>Seats to Free</span>
                  <strong>{refundTarget.pax} pax</strong>
                </div>
                <div className="confirm-detail-row">
                  <span>Booked On</span>
                  <span>{refundTarget.date || '—'}</span>
                </div>
              </div>

              {refundTarget.cancelRequest && (
                <div className="callout callout--amber" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <strong style={{ color: 'var(--color-white)' }}>
                    Cancellation Request ({refundTarget.cancelRequest.id || 'Pending'})
                  </strong>
                  <span>
                    <strong>Reason:</strong> {refundTarget.cancelRequest.reason || 'Not specified'}
                  </span>
                  {refundTarget.cancelRequest.note && (
                    <span>
                      <strong>Note:</strong> {refundTarget.cancelRequest.note}
                    </span>
                  )}
                  {refundTarget.cancelRequest.requestedAt && (
                    <span style={{ fontSize: 11, opacity: 0.85 }}>
                      Requested on {refundTarget.cancelRequest.requestedAt}
                    </span>
                  )}
                </div>
              )}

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
                {refundTarget.method && (
                  <div className="confirm-detail-row">
                    <span>Payment Method</span>
                    <span>{refundTarget.method}</span>
                  </div>
                )}
                <div className="confirm-detail-total">
                  <span>Total Refund</span>
                  <span className="confirm-detail-total__val">
                    {inr(refundTarget.totalAmount)}
                  </span>
                </div>
              </div>

              <div className="callout callout--danger">
                Issuing this refund will mark the payment as <strong>Refunded</strong>, cancel the
                booking, and immediately release <strong>{refundTarget.pax}</strong> seat(s).
              </div>
            </>
          ) : null
        }
        confirmLabel="Yes, Issue Refund"
        tone="danger"
        icon={<RotateCcw size={18} strokeWidth={2.2} />}
      />

      <EmailComposerModal
        isOpen={Boolean(emailModal)}
        onClose={() => setEmailModal(null)}
        eyebrow={emailModal?.eyebrow}
        title={ev.title}
        recipientText={emailModal?.label || ''}
        initialSubject={`Update regarding ${ev.title}`}
        templates={emailTemplates}
        onSend={({ subject, body }) => {
          if (!emailModal) return;
          markBookingsMessaged(
            emailModal.targets.map((t) => t.id),
            'email',
            { subject, message: body }
          );
          if (emailModal.clearSelection) setSelectedIds([]);
        }}
      />

      <WhatsappComposerModal
        isOpen={Boolean(waModal)}
        onClose={() => setWaModal(null)}
        eyebrow={waModal?.eyebrow}
        title={ev.title}
        recipientText={waModal?.label || ''}
        initialBody={`Hi! Here is a quick update regarding ${ev.title} on ${fmtDate(ev.startDate)}.`}
        templates={waTemplates}
        onSend={({ body }) => {
          if (!waModal) return;
          markBookingsMessaged(
            waModal.targets.map((t) => t.id),
            'whatsapp',
            { message: body }
          );
          if (waModal.clearSelection) setSelectedIds([]);
        }}
      />
    </AdminShell>
  );
}
