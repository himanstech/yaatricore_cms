'use client';

import './SupportView.css';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import AdminShell from '@/components/layout/AdminShell';
import StatusBadge, { SupportTypeBadge } from '@/components/ui/StatusBadge';
import ViewToggle from '@/components/ui/ViewToggle';
import { PageSkeleton } from '@/components/ui/MuiLoaders';
import EmailComposerModal from '@/components/messaging/EmailComposerModal';
import WhatsappComposerModal from '@/components/messaging/WhatsappComposerModal';
import CreateTicketModal from './CreateTicketModal';
import { useAdmin } from '@/context/AdminContext';

function getStatusSelectClass(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'resolved') return 'support-status-select support-status-select--resolved';
  if (s === 'in progress') return 'support-status-select support-status-select--in-progress';
  return 'support-status-select support-status-select--open';
}

export default function SupportView() {
  const { supportTickets, meta, changeSupportStatus, createSupportTicket, showToast, isLoadingData } = useAdmin();
  const supportStatuses = meta?.supportStatuses || [];
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [view, setView] = useState('list');
  const [createOpen, setCreateOpen] = useState(false);
  const [waTicket, setWaTicket] = useState(null);
  const [emailTicket, setEmailTicket] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return supportTickets.filter((t) => {
      const matchType = typeFilter === 'All' || t.type === typeFilter;
      const matchStatus = statusFilter === 'All' || t.status === statusFilter;
      const matchSearch =
        !q ||
        `${t.id} ${t.customerName} ${t.email} ${t.mobile} ${t.subject} ${t.details}`
          .toLowerCase()
          .includes(q);
      return matchType && matchStatus && matchSearch;
    });
  }, [supportTickets, search, typeFilter, statusFilter]);

  if (isLoadingData && supportTickets.length === 0) {
    return (
      <AdminShell
        title="Help & Support"
        subtitle="Manage raised complaints and customer suggestions"
      >
        <PageSkeleton variant="table" rows={5} />
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title="Help & Support"
      subtitle="Manage raised complaints and customer suggestions"
      actions={
        <button type="button" className="btn btn--primary" onClick={() => setCreateOpen(true)}>
          + New Ticket
        </button>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="toolbar">
          <div className="search-wrap">
            <Search size={16} className="search-wrap__icon" />
            <input
              type="text"
              className="input search-wrap__input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ticket ID, name, email, phone, subject, or details..."
            />
          </div>
          <div className="toolbar__controls">
            <select
              aria-label="Filter support status"
              className="select toolbar__select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              {supportStatuses.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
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

        <div className="tab-pills no-scrollbar">
          {['All', 'Complaint', 'Suggestion'].map((tp) => {
            const count =
              tp === 'All'
                ? supportTickets.length
                : supportTickets.filter((t) => t.type === tp).length;
            const active = typeFilter === tp;
            return (
              <div key={tp} className={`tab-pill ${active ? 'tab-pill--active' : ''}`}>
                <button
                  type="button"
                  className="tab-pill__btn"
                  style={{ height: 32 }}
                  onClick={() => setTypeFilter(tp)}
                >
                  <span>{tp === 'All' ? 'All Tickets' : `${tp}s`}</span>
                  <span className="tab-pill__count">{count}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {view === 'card' ? (
        <div className="grid-3-cards">
          {filtered.map((t) => (
            <div
              key={t.id}
              className="card card--padded"
              style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12, fontSize: 12 }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="detail-bar" style={{ alignItems: 'flex-start' }}>
                  <div>
                    <div className="mono-chip" style={{ color: 'var(--color-pink-soft)' }}>
                      {t.id} · {t.createdAt}
                    </div>
                    <div className="list-row__title" style={{ marginTop: 6 }}>
                      {t.customerName}
                    </div>
                  </div>
                  <SupportTypeBadge type={t.type} />
                </div>
                <div style={{ fontWeight: 700, color: 'var(--color-white)' }}>{t.subject}</div>
                <div style={{ color: 'var(--color-slate-300)', lineHeight: 1.5 }}>{t.details}</div>
                <div style={{ color: 'var(--color-slate-400)' }}>
                  {t.email} · {t.mobile}
                </div>
                <div className="detail-bar">
                  <StatusBadge status={t.status} />
                  <select
                    aria-label="Change ticket status"
                    className={`select select--sm ${getStatusSelectClass(t.status)}`}
                    style={{ width: 130 }}
                    value={t.status}
                    onChange={(e) => changeSupportStatus(t.id, e.target.value)}
                  >
                    {supportStatuses.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="row-actions" style={{ paddingTop: 10, borderTop: '1px solid var(--color-border)' }}>
                <button
                  type="button"
                  className="btn btn--soft-emerald flex-1"
                  onClick={() => setWaTicket(t)}
                >
                  WhatsApp
                </button>
                <button
                  type="button"
                  className="btn btn--soft-blue flex-1"
                  onClick={() => setEmailTicket(t)}
                >
                  Email
                </button>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="card empty-state" style={{ gridColumn: '1 / -1' }}>
              No support tickets match your filters.
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="table-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ticket ID</th>
                  <th>Customer &amp; Contact</th>
                  <th>Type</th>
                  <th>Subject / Title</th>
                  <th>Details</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div className="mono-chip" style={{ color: 'var(--color-pink-soft)' }}>
                        {t.id}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--color-slate-500)', marginTop: 4 }}>
                        {t.createdAt}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 800, color: 'var(--color-white)' }}>
                        {t.customerName}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--color-slate-400)' }}>{t.email}</div>
                      <div style={{ fontSize: 11, color: 'var(--color-slate-400)' }}>{t.mobile}</div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <SupportTypeBadge type={t.type} />
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--color-white)', maxWidth: 190 }}>
                      {t.subject}
                    </td>
                    <td style={{ maxWidth: 240, fontSize: 11, color: 'var(--color-slate-300)', lineHeight: 1.5 }}>
                      {t.details}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <select
                        aria-label={`Status for ${t.id}`}
                        className={`select select--sm ${getStatusSelectClass(t.status)}`}
                        style={{ width: 130 }}
                        value={t.status}
                        onChange={(e) => changeSupportStatus(t.id, e.target.value)}
                      >
                        {supportStatuses.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="data-table__actions">
                      <div className="row-actions" style={{ justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="btn btn--soft-emerald btn--sm"
                          onClick={() => setWaTicket(t)}
                        >
                          WhatsApp
                        </button>
                        <button
                          type="button"
                          className="btn btn--soft-blue btn--sm"
                          onClick={() => setEmailTicket(t)}
                        >
                          Email
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="empty-state">
                      No support tickets match your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mobile-card-list">
            {filtered.map((t) => (
              <div
                key={t.id}
                className="card card--padded"
                style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}
              >
                <div className="detail-bar" style={{ alignItems: 'flex-start' }}>
                  <div>
                    <div className="mono-chip" style={{ color: 'var(--color-pink-soft)' }}>
                      {t.id} · {t.createdAt}
                    </div>
                    <div className="list-row__title" style={{ marginTop: 6 }}>
                      {t.customerName}
                    </div>
                  </div>
                  <SupportTypeBadge type={t.type} />
                </div>
                <div style={{ fontWeight: 700, color: 'var(--color-white)' }}>{t.subject}</div>
                <div style={{ color: 'var(--color-slate-300)', lineHeight: 1.5 }}>{t.details}</div>
                <div style={{ color: 'var(--color-slate-400)' }}>
                  {t.email} · {t.mobile}
                </div>
                <div className="detail-bar">
                  <StatusBadge status={t.status} />
                  <select
                    aria-label="Change ticket status"
                    className={`select select--sm ${getStatusSelectClass(t.status)}`}
                    style={{ width: 130 }}
                    value={t.status}
                    onChange={(e) => changeSupportStatus(t.id, e.target.value)}
                  >
                    {supportStatuses.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="row-actions" style={{ paddingTop: 10, borderTop: '1px solid var(--color-border)' }}>
                  <button
                    type="button"
                    className="btn btn--soft-emerald flex-1"
                    onClick={() => setWaTicket(t)}
                  >
                    WhatsApp
                  </button>
                  <button
                    type="button"
                    className="btn btn--soft-blue flex-1"
                    onClick={() => setEmailTicket(t)}
                  >
                    Email
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <CreateTicketModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={createSupportTicket}
      />

      <WhatsappComposerModal
        isOpen={Boolean(waTicket)}
        onClose={() => setWaTicket(null)}
        eyebrow={waTicket ? `Send WhatsApp · ${waTicket.id}` : 'Send WhatsApp'}
        title={waTicket?.customerName || ''}
        recipientText={waTicket ? `${waTicket.customerName} (${waTicket.mobile})` : ''}
        initialBody={
          waTicket
            ? `Hi ${waTicket.customerName}! Regarding your ${waTicket.type.toLowerCase()} ticket ${waTicket.id} ("${waTicket.subject}"), our support team is looking into it and will update you shortly. — YatraCore Support`
            : ''
        }
        onSend={() => showToast('WhatsApp Sent!', `Message sent to ${waTicket?.customerName}.`, 'success')}
      />

      <EmailComposerModal
        isOpen={Boolean(emailTicket)}
        onClose={() => setEmailTicket(null)}
        eyebrow={emailTicket ? `Send Email · ${emailTicket.id}` : 'Send Email'}
        title={emailTicket?.customerName || ''}
        recipientText={emailTicket ? `${emailTicket.customerName} <${emailTicket.email}>` : ''}
        initialSubject={emailTicket ? `Re: [${emailTicket.id}] ${emailTicket.subject}` : ''}
        initialBody={
          emailTicket
            ? `Hi ${emailTicket.customerName},\n\nThank you for contacting YatraCore Support regarding your ${emailTicket.type.toLowerCase()} "${emailTicket.subject}" (Ticket ID: ${emailTicket.id}).\n\nOur team has reviewed your ticket and is working on it.\n\nWarm regards,\nYatraCore Support Team`
            : ''
        }
        onSend={() => showToast('Email Sent!', `Email sent to ${emailTicket?.customerName}.`, 'success')}
      />
    </AdminShell>
  );
}
