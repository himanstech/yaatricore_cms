'use client';

import './TestimonialsView.css';

import { useState } from 'react';
import AdminShell from '@/components/layout/AdminShell';
import AvatarBadge from '@/components/ui/AvatarBadge';
import StatusBadge from '@/components/ui/StatusBadge';
import ViewToggle from '@/components/ui/ViewToggle';
import TestimonialModal from './TestimonialModal';
import { useAdmin } from '@/context/AdminContext';

export default function TestimonialsView() {
  const { testimonials, events, saveTestimonial, deleteTestimonial } = useAdmin();
  const [view, setView] = useState('card');
  const [modal, setModal] = useState(null); // { existing }

  const resolveEvent = (t) => {
    const linked = events.find((e) => e.id === t.eventId);
    return {
      title: linked?.title || t.eventTitle || 'Custom Trip',
      location: linked?.city || t.location || 'India',
    };
  };

  return (
    <AdminShell
      title="Testimonials"
      subtitle="Customer reviews linked to tours & events"
      actions={
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => setModal({ existing: null })}
        >
          + Add Testimonial
        </button>
      }
    >
      <section className="card card--padded" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="detail-bar">
          <div>
            <h2 className="card__title" style={{ fontSize: 17 }}>
              Customer Testimonials
            </h2>
            <p className="card__subtitle" style={{ fontSize: 12, marginTop: 4 }}>
              Linked to tours &amp; events — location automatically syncs from the selected event.
            </p>
          </div>
          <ViewToggle
            value={view}
            onChange={setView}
            options={[
              { value: 'list', label: 'List' },
              { value: 'card', label: 'Card' },
            ]}
          />
        </div>

        {view === 'list' ? (
          <div className="card" style={{ backgroundColor: 'var(--color-bg-dark)' }}>
            <div className="card__divider-list">
              {testimonials.map((t) => {
                const { title, location } = resolveEvent(t);
                return (
                  <div key={t.id} className="list-row">
                    <div className="customer-row__left flex-1">
                      <AvatarBadge
                        name={t.customerName}
                        avatarUrl={t.avatarUrl}
                        avatarType={t.avatarType}
                      />
                      <div className="list-row__main">
                        <div className="list-row__title-row">
                          <span className="list-row__title">{t.customerName}</span>
                          <span className="badge badge--sm badge--pink">
                            {title} · {location}
                          </span>
                          <StatusBadge status={t.status} />
                        </div>
                        <p className="list-row__meta line-clamp-2">&ldquo;{t.quote}&rdquo;</p>
                      </div>
                    </div>
                    <div className="row-actions" style={{ gap: 6, flexShrink: 0 }}>
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => setModal({ existing: t })}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn--soft-danger btn--sm"
                        onClick={() => deleteTestimonial(t.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
              {testimonials.length === 0 && (
                <div className="empty-state">No testimonials added yet.</div>
              )}
            </div>
          </div>
        ) : (
          <div className="grid-3-cards">
            {testimonials.map((t) => {
              const { title, location } = resolveEvent(t);
              return (
                <article key={t.id} className="testimonial-card">
                  <p className="testimonial-card__quote">&ldquo;{t.quote}&rdquo;</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div className="testimonial-card__author">
                      <AvatarBadge
                        name={t.customerName}
                        avatarUrl={t.avatarUrl}
                        avatarType={t.avatarType}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="list-row__title" style={{ fontSize: 13 }}>
                          {t.customerName}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--color-slate-400)' }}>
                          {title} · {location}
                        </div>
                      </div>
                    </div>
                    <div className="detail-bar">
                      <StatusBadge status={t.status} />
                      <div className="row-actions" style={{ gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn--secondary btn--sm"
                          onClick={() => setModal({ existing: t })}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn--soft-danger btn--sm"
                          onClick={() => deleteTestimonial(t.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
            {testimonials.length === 0 && (
              <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
                No testimonials added yet.
              </div>
            )}
          </div>
        )}
      </section>

      <TestimonialModal
        isOpen={Boolean(modal)}
        onClose={() => setModal(null)}
        existing={modal?.existing}
        events={events}
        onSave={saveTestimonial}
      />
    </AdminShell>
  );
}
