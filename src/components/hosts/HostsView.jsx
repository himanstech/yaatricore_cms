'use client';

import './HostsView.css';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import AdminShell from '@/components/layout/AdminShell';
import AvatarBadge from '@/components/ui/AvatarBadge';
import StatusBadge from '@/components/ui/StatusBadge';
import ViewToggle from '@/components/ui/ViewToggle';
import HostModal from './HostModal';
import { useAdmin } from '@/context/AdminContext';

export default function HostsView() {
  const { hosts, events, saveHost, deleteHost } = useAdmin();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [view, setView] = useState('card');
  const [modal, setModal] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return hosts.filter((h) => {
      const matchStatus = statusFilter === 'All' || h.status === statusFilter;
      const matchSearch =
        !q ||
        `${h.name} ${h.role || ''} ${h.city || ''} ${h.email || ''} ${h.phone || ''}`
          .toLowerCase()
          .includes(q);
      return matchStatus && matchSearch;
    });
  }, [hosts, search, statusFilter]);

  const countEventsForHost = (hostId) =>
    events.filter((e) => e.hostId === hostId).length;

  return (
    <AdminShell
      title="Hosts"
      subtitle="Manage trip captains & event hosts selectable in Create Event"
      actions={
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => setModal({ existing: null })}
        >
          + Add Host
        </button>
      }
    >
      <div className="toolbar">
        <div className="search-wrap">
          <Search size={16} className="search-wrap__icon" />
          <input
            type="text"
            className="input search-wrap__input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search host name, role, city, or email..."
          />
        </div>
        <div className="toolbar__controls">
          <select
            aria-label="Filter by status"
            className="select toolbar__select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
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

      <section className="card card--padded" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div>
          <h2 className="card__title" style={{ fontSize: 17 }}>
            All Hosts ({filtered.length})
          </h2>
          <p className="card__subtitle" style={{ fontSize: 12, marginTop: 4 }}>
            Active hosts appear in the Host dropdown on Create / Edit Event.
          </p>
        </div>

        {view === 'list' ? (
          <div className="card" style={{ backgroundColor: 'var(--color-bg-dark)' }}>
            <div className="card__divider-list">
              {filtered.map((h) => {
                const eventCount = countEventsForHost(h.id);
                return (
                  <div key={h.id} className="list-row">
                    <div className="customer-row__left flex-1">
                      <AvatarBadge name={h.name} avatarUrl={h.avatarUrl} />
                      <div className="list-row__main">
                        <div className="list-row__title-row">
                          <span className="list-row__title">{h.name}</span>
                          {h.role && <span className="badge badge--sm badge--pink">{h.role}</span>}
                          <StatusBadge status={h.status} />
                        </div>
                        <p className="list-row__meta">
                          {[h.city, h.email, h.phone].filter(Boolean).join(' · ') || 'No contact info'}
                          {' · '}
                          <strong>{eventCount}</strong> event{eventCount === 1 ? '' : 's'}
                        </p>
                      </div>
                    </div>
                    <div className="row-actions" style={{ gap: 6, flexShrink: 0 }}>
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => setModal({ existing: h })}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn--soft-danger btn--sm"
                        onClick={() => deleteHost(h.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
              {filtered.length === 0 && (
                <div className="empty-state">No hosts match your filter.</div>
              )}
            </div>
          </div>
        ) : (
          <div className="grid-3-cards">
            {filtered.map((h) => {
              const eventCount = countEventsForHost(h.id);
              return (
                <article key={h.id} className="host-card">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div className="host-card__top">
                      <AvatarBadge name={h.name} avatarUrl={h.avatarUrl} />
                      <div className="min-w-0 flex-1">
                        <div className="host-card__name">{h.name}</div>
                        <div className="host-card__role">{h.role || 'Trip Host'}</div>
                      </div>
                    </div>
                    <div className="host-card__meta">
                      {h.city && <div>Base City: {h.city}</div>}
                      {h.email && <div>{h.email}</div>}
                      {h.phone && <div>{h.phone}</div>}
                      <div>
                        Assigned to <strong>{eventCount}</strong> event{eventCount === 1 ? '' : 's'}
                      </div>
                    </div>
                    {h.bio && <p className="host-card__bio line-clamp-2">{h.bio}</p>}
                  </div>
                  <div className="host-card__footer">
                    <StatusBadge status={h.status} />
                    <div className="row-actions" style={{ gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => setModal({ existing: h })}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn--soft-danger btn--sm"
                        onClick={() => deleteHost(h.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
            {filtered.length === 0 && (
              <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
                No hosts added yet. Click &ldquo;+ Add Host&rdquo; to create your first host.
              </div>
            )}
          </div>
        )}
      </section>

      <HostModal
        isOpen={Boolean(modal)}
        onClose={() => setModal(null)}
        existing={modal?.existing || null}
        onSave={saveHost}
      />
    </AdminShell>
  );
}
