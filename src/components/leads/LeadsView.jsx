'use client';

import './LeadsView.css';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import AdminShell from '@/components/layout/AdminShell';
import StatusBadge from '@/components/ui/StatusBadge';
import ViewToggle from '@/components/ui/ViewToggle';
import EmailComposerModal from '@/components/messaging/EmailComposerModal';
import WhatsappComposerModal from '@/components/messaging/WhatsappComposerModal';
import { useAdmin } from '@/context/AdminContext';
import { fmtDateRange } from '@/utils/formatters';

export default function LeadsView() {
  const { leads, messageLead } = useAdmin();
  const [search, setSearch] = useState('');
  const [view, setView] = useState('list');
  const [waLead, setWaLead] = useState(null);
  const [emailLead, setEmailLead] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter(
      (l) =>
        !q ||
        `${l.id} ${l.fullName} ${l.email} ${l.mobile} ${l.departureCity} ${l.destination} ${(
          l.styles || []
        ).join(' ')}`
          .toLowerCase()
          .includes(q)
    );
  }, [leads, search]);

  return (
    <AdminShell title="Leads" subtitle="Incoming custom trip requests from frontend">
      <div className="toolbar">
        <div className="search-wrap">
          <Search size={16} className="search-wrap__icon" />
          <input
            type="text"
            className="input search-wrap__input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lead ID, name, destination, or style..."
          />
        </div>
        <div className="toolbar__controls">
          <ViewToggle
            value={view}
            onChange={setView}
            options={[
              { value: 'list', label: 'List' },
              { value: 'card', label: 'Card' },
            ]}
          />
        </div>
      </div>

      {view === 'card' ? (
        <div className="grid-3-cards">
          {filtered.map((l) => (
            <div
              key={l.id}
              className="card card--padded"
              style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12 }}>
                <div className="detail-bar" style={{ alignItems: 'flex-start' }}>
                  <div>
                    <div className="mono-chip" style={{ color: 'var(--color-pink-soft)' }}>
                      {l.id} · {l.createdAt}
                    </div>
                    <div className="list-row__title" style={{ marginTop: 6 }}>
                      {l.fullName}
                    </div>
                  </div>
                  <StatusBadge status={l.status} />
                </div>
                <div style={{ color: 'var(--color-slate-200)', fontWeight: 600 }}>
                  {l.departureCity} → <strong>{l.destination}</strong>
                </div>
                <div style={{ color: 'var(--color-slate-400)' }}>
                  {fmtDateRange(l.startDate, l.endDate)} · <strong>{l.travellers} pax</strong> ·{' '}
                  {l.budget}
                </div>
                <div style={{ color: 'var(--color-slate-400)' }}>
                  {l.email} · {l.mobile}
                </div>
                {l.styles?.length > 0 && (
                  <div className="tag-list">
                    {l.styles.map((st) => (
                      <span key={st} className="badge badge--sm badge--pink">
                        {st}
                      </span>
                    ))}
                  </div>
                )}
                {l.specialRequests && (
                  <div style={{ fontSize: 11, color: 'var(--color-slate-300)', fontStyle: 'italic' }}>
                    &ldquo;{l.specialRequests}&rdquo;
                  </div>
                )}
              </div>
              <div className="row-actions" style={{ paddingTop: 12, borderTop: '1px solid var(--color-border)' }}>
                <button
                  type="button"
                  className="btn btn--soft-emerald flex-1"
                  onClick={() => setWaLead(l)}
                >
                  WhatsApp
                </button>
                <button
                  type="button"
                  className="btn btn--soft-blue flex-1"
                  onClick={() => setEmailLead(l)}
                >
                  Email
                </button>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="card empty-state" style={{ gridColumn: '1 / -1' }}>
              No leads match your search.
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="table-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Lead ID</th>
                  <th>Full Name &amp; Contact</th>
                  <th>Route &amp; Dates</th>
                  <th>Travellers &amp; Budget</th>
                  <th>Trip Style</th>
                  <th>Special Requests</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div className="mono-chip" style={{ color: 'var(--color-pink-soft)' }}>
                        {l.id}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--color-slate-500)', marginTop: 4 }}>
                        {l.createdAt}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 800, color: 'var(--color-white)' }}>{l.fullName}</div>
                      <div style={{ fontSize: 11, color: 'var(--color-slate-400)' }}>{l.email}</div>
                      <div style={{ fontSize: 11, color: 'var(--color-slate-400)' }}>{l.mobile}</div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div style={{ fontWeight: 700, color: 'var(--color-white)' }}>
                        {l.departureCity} → {l.destination}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--color-slate-400)', marginTop: 2 }}>
                        {fmtDateRange(l.startDate, l.endDate)}
                      </div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div style={{ fontWeight: 700, color: 'var(--color-white)' }}>
                        {l.travellers} pax
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--color-slate-400)' }}>{l.budget}</div>
                    </td>
                    <td>
                      <div className="tag-list" style={{ maxWidth: 160 }}>
                        {l.styles?.length ? (
                          l.styles.map((st) => (
                            <span key={st} className="badge badge--sm badge--pink">
                              {st}
                            </span>
                          ))
                        ) : (
                          <span style={{ color: 'var(--color-slate-500)' }}>—</span>
                        )}
                      </div>
                    </td>
                    <td style={{ maxWidth: 220, fontSize: 11, color: 'var(--color-slate-300)' }}>
                      {l.specialRequests || '—'}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <StatusBadge status={l.status} />
                    </td>
                    <td className="data-table__actions">
                      <div className="row-actions" style={{ justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="btn btn--soft-emerald btn--sm"
                          onClick={() => setWaLead(l)}
                        >
                          WhatsApp
                        </button>
                        <button
                          type="button"
                          className="btn btn--soft-blue btn--sm"
                          onClick={() => setEmailLead(l)}
                        >
                          Email
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="empty-state">
                      No leads match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mobile-card-list">
            {filtered.map((l) => (
              <div
                key={l.id}
                className="card card--padded"
                style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}
              >
                <div className="detail-bar" style={{ alignItems: 'flex-start' }}>
                  <div>
                    <div className="mono-chip" style={{ color: 'var(--color-pink-soft)' }}>
                      {l.id} · {l.createdAt}
                    </div>
                    <div className="list-row__title" style={{ marginTop: 6 }}>
                      {l.fullName}
                    </div>
                  </div>
                  <StatusBadge status={l.status} />
                </div>
                <div style={{ color: 'var(--color-slate-200)' }}>
                  {l.departureCity} → <strong>{l.destination}</strong> · {l.travellers} pax
                </div>
                <div style={{ color: 'var(--color-slate-400)' }}>
                  {fmtDateRange(l.startDate, l.endDate)} · {l.budget}
                </div>
                <div style={{ color: 'var(--color-slate-400)' }}>
                  {l.email} · {l.mobile}
                </div>
                {l.styles?.length > 0 && (
                  <div className="tag-list">
                    {l.styles.map((st) => (
                      <span key={st} className="badge badge--sm badge--pink">
                        {st}
                      </span>
                    ))}
                  </div>
                )}
                <div className="row-actions" style={{ paddingTop: 10, borderTop: '1px solid var(--color-border)' }}>
                  <button
                    type="button"
                    className="btn btn--soft-emerald flex-1"
                    onClick={() => setWaLead(l)}
                  >
                    WhatsApp
                  </button>
                  <button
                    type="button"
                    className="btn btn--soft-blue flex-1"
                    onClick={() => setEmailLead(l)}
                  >
                    Email
                  </button>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="card empty-state">No leads match your search.</div>
            )}
          </div>
        </>
      )}

      <WhatsappComposerModal
        isOpen={Boolean(waLead)}
        onClose={() => setWaLead(null)}
        title={waLead?.fullName || ''}
        recipientText={waLead ? `${waLead.fullName} (${waLead.mobile})` : ''}
        initialBody={
          waLead
            ? `Hi ${waLead.fullName}! Thank you for your custom trip request to ${waLead.destination} (${waLead.travellers} pax). Our team is preparing a tailored itinerary for you. — YatraCore`
            : ''
        }
        onSend={({ body }) =>
          waLead && messageLead(waLead.id, { channel: 'whatsapp', message: body })
        }
      />

      <EmailComposerModal
        isOpen={Boolean(emailLead)}
        onClose={() => setEmailLead(null)}
        title={emailLead?.fullName || ''}
        recipientText={emailLead ? `${emailLead.fullName} <${emailLead.email}>` : ''}
        initialSubject={emailLead ? `Your Custom Trip Request: ${emailLead.destination}` : ''}
        initialBody={
          emailLead
            ? `Hi ${emailLead.fullName},\n\nThank you for reaching out regarding your custom trip from ${emailLead.departureCity} to ${emailLead.destination} for ${emailLead.travellers} traveller(s).\n\nWe will share a personalized itinerary and quote shortly.\n\nWarm regards,\nYatraCore`
            : ''
        }
        onSend={({ subject, body }) =>
          emailLead && messageLead(emailLead.id, { channel: 'email', subject, message: body })
        }
      />
    </AdminShell>
  );
}
