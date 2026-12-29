'use client';

import './EventsListView.css';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import AdminShell from '@/components/layout/AdminShell';
import StatusBadge from '@/components/ui/StatusBadge';
import ViewToggle from '@/components/ui/ViewToggle';
import Pagination from '@/components/ui/Pagination';
import { useAdmin } from '@/context/AdminContext';
import { fmtDateRange, fmtTimeAMPM, isSingleDayCategory } from '@/utils/formatters';

const PER_PAGE = 6;

export default function EventsListView() {
  const { events, bookings, meta } = useAdmin();
  const eventStatuses = meta?.eventStatuses || [];
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [view, setView] = useState('list');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      const matchStatus = statusFilter === 'All' || ev.status === statusFilter;
      const matchSearch =
        !q ||
        `${ev.title} ${ev.category} ${ev.subcategory || ''} ${ev.city}`.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [events, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PER_PAGE;

  const listItems = filtered.slice(startIdx, startIdx + PER_PAGE);
  const calendarItems = useMemo(
    () =>
      [...filtered]
        .sort((a, b) => (a.startDate || '').localeCompare(b.startDate || ''))
        .slice(startIdx, startIdx + PER_PAGE),
    [filtered, startIdx]
  );

  const getSeatsBooked = (eventId) =>
    bookings
      .filter(
        (b) =>
          b.eventId === eventId &&
          b.status !== 'Refunded' &&
          b.status !== 'Cancelled' &&
          !b.eventCancelled
      )
      .reduce((s, b) => s + b.pax, 0);

  return (
    <AdminShell
      title="Events List"
      subtitle="Manage events, status, edits, and deletions"
      actions={
        <Link href="/events/create" className="btn btn--primary">
          + Create Event
        </Link>
      }
    >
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
            placeholder="Search event title, category, subcategory, or city..."
          />
        </div>
        <div className="toolbar__controls">
          <select
            aria-label="Filter by status"
            className="select toolbar__select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="All">All Statuses</option>
            {eventStatuses.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <ViewToggle
            value={view}
            onChange={(v) => {
              setView(v);
              setPage(1);
            }}
            options={[
              { value: 'list', label: 'List' },
              { value: 'calendar', label: 'Calendar' },
            ]}
          />
        </div>
      </div>

      {view === 'list' ? (
        <section className="card">
          <div className="card__header">
            <div>
              <h2 className="card__title">All Events ({filtered.length})</h2>
              <p className="card__subtitle">Click View Event to edit, delete, or change status</p>
            </div>
          </div>
          <div className="card__divider-list">
            {listItems.map((ev) => (
              <div key={ev.id} className="list-row">
                <div className="list-row__main">
                  <div className="list-row__title-row">
                    <span className="list-row__title">{ev.title}</span>
                    <StatusBadge status={ev.status} />
                  </div>
                  <div className="list-row__meta">
                    {ev.category}
                    {ev.subcategory ? ` · ${ev.subcategory}` : ''} · {ev.city} ·{' '}
                    {fmtDateRange(ev.startDate, ev.endDate)}
                    {isSingleDayCategory(ev.category) && ev.startTime
                      ? ` · ${fmtTimeAMPM(ev.startTime)}`
                      : ''}{' '}
                    · <strong>{getSeatsBooked(ev.id)}/{ev.capacity}</strong> seats
                  </div>
                </div>
                <Link href={`/events/${ev.id}`} className="btn btn--primary">
                  View Event
                </Link>
              </div>
            ))}
            {listItems.length === 0 && (
              <div className="empty-state">No events match your search or status filter.</div>
            )}
          </div>
          <Pagination
            currentPage={safePage}
            totalItems={filtered.length}
            perPage={PER_PAGE}
            itemLabel="events"
            onPageChange={setPage}
          />
        </section>
      ) : (
        <section className="card">
          <div className="card__header">
            <div>
              <h2 className="card__title">Events Calendar ({filtered.length})</h2>
              <p className="card__subtitle">Click View Event to edit, delete, or change status</p>
            </div>
          </div>
          <div style={{ padding: 20 }}>
            {calendarItems.length > 0 ? (
              <div className="grid-3-cards">
                {calendarItems.map((ev) => (
                  <div key={ev.id} className="calendar-card">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div className="calendar-card__top">
                        <span className="calendar-card__date">
                          {fmtDateRange(ev.startDate, ev.endDate)}
                          {isSingleDayCategory(ev.category) && ev.startTime
                            ? ` · ${fmtTimeAMPM(ev.startTime)}`
                            : ''}
                        </span>
                        <StatusBadge status={ev.status} />
                      </div>
                      <div className="calendar-card__title">{ev.title}</div>
                      <div className="calendar-card__meta">
                        {ev.category} · {ev.city} · {getSeatsBooked(ev.id)}/{ev.capacity} seats
                      </div>
                    </div>
                    <Link href={`/events/${ev.id}`} className="btn btn--primary btn--block">
                      View Event
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">No events match your search or status filter.</div>
            )}
          </div>
          <Pagination
            currentPage={safePage}
            totalItems={filtered.length}
            perPage={PER_PAGE}
            itemLabel="events"
            onPageChange={setPage}
          />
        </section>
      )}
    </AdminShell>
  );
}
