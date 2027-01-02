'use client';

import './DashboardView.css';

import Link from 'next/link';
import { ClipboardList, FileText, LifeBuoy, AlertTriangle } from 'lucide-react';
import AdminShell from '@/components/layout/AdminShell';
import KpiCard from '@/components/ui/KpiCard';
import StatusBadge from '@/components/ui/StatusBadge';
import { PageSkeleton } from '@/components/ui/MuiLoaders';
import { useAdmin } from '@/context/AdminContext';
import { fmtDateRange, fmtTimeAMPM, getCategoryLabel, inr, isSingleDayCategory } from '@/utils/formatters';

export default function DashboardView() {
  const { events, bookings, leads, blogs, supportTickets, isLoadingData } = useAdmin();

  const totalEvents = events.length;
  const liveEvents = events.filter((e) => e.status === 'Live').length;
  const activeBookings = bookings.filter(
    (b) => b.status !== 'Refunded' && b.status !== 'Cancelled' && !b.eventCancelled
  );
  const totalRevenue = bookings
    .filter((b) => b.status === 'Paid')
    .reduce((sum, b) => sum + b.totalAmount, 0);
  const draftEvents = events.filter((e) => e.status === 'Draft').length;
  const cancelRequestsCount = bookings.filter(
    (b) =>
      !b.eventCancelled &&
      !['Refunded', 'Cancelled'].includes(b.status) &&
      (b.status === 'Cancellation Requested' ||
        b.cancelRequest?.status === 'Pending Review')
  ).length;
  const newLeadsCount = leads.filter((l) => l.status === 'New').length;
  const openTicketsCount = supportTickets.filter((t) => t.status === 'Open').length;
  const publishedBlogsCount = blogs.filter((b) => b.status === 'Published').length;

  return (
    <AdminShell
      title="Dashboard"
      subtitle="Overview of your events, bookings, and revenue"
      actions={
        <Link href="/events/create" className="btn btn--primary">
          + Create Event
        </Link>
      }
    >
      {isLoadingData && events.length === 0 ? (
        <PageSkeleton variant="dashboard" />
      ) : (
        <>
      <div className="kpi-grid">
        <KpiCard
          label="Total Events"
          value={totalEvents}
          sub={`${liveEvents} currently live`}
          tone="pink"
        />
        <KpiCard
          label="Active Bookings"
          value={activeBookings.length}
          sub="Confirmed & pending"
          tone="emerald"
        />
        <KpiCard
          label="Total Revenue"
          value={inr(totalRevenue)}
          sub="Collected (full payments)"
          tone="emerald"
        />
        <KpiCard
          label="Draft Events"
          value={draftEvents}
          sub="Ready to publish"
          tone="muted"
        />
      </div>

      <div className="dash-quick-grid">
        <Link href="/events" className="dash-quick-card">
          <div>
            <div className="dash-quick-card__label">Cancel Requests</div>
            <div className="dash-quick-card__value">{cancelRequestsCount}</div>
          </div>
          <div
            className="dash-quick-card__icon"
            style={{
              backgroundColor: 'var(--color-amber-tint)',
              color: 'var(--color-amber)',
            }}
          >
            <AlertTriangle size={18} />
          </div>
        </Link>
        <Link href="/leads" className="dash-quick-card">
          <div>
            <div className="dash-quick-card__label">New Leads</div>
            <div className="dash-quick-card__value">{newLeadsCount}</div>
          </div>
          <div
            className="dash-quick-card__icon"
            style={{
              backgroundColor: 'var(--color-pink-tint)',
              color: 'var(--color-pink-soft)',
            }}
          >
            <ClipboardList size={18} />
          </div>
        </Link>
        <Link href="/support" className="dash-quick-card">
          <div>
            <div className="dash-quick-card__label">Open Tickets</div>
            <div className="dash-quick-card__value">{openTicketsCount}</div>
          </div>
          <div
            className="dash-quick-card__icon"
            style={{
              backgroundColor: 'var(--color-rose-tint)',
              color: 'var(--color-rose-soft)',
            }}
          >
            <LifeBuoy size={18} />
          </div>
        </Link>
        <Link href="/blog" className="dash-quick-card">
          <div>
            <div className="dash-quick-card__label">Published Blogs</div>
            <div className="dash-quick-card__value">{publishedBlogsCount}</div>
          </div>
          <div
            className="dash-quick-card__icon"
            style={{
              backgroundColor: 'var(--color-blue-tint)',
              color: 'var(--color-blue-soft)',
            }}
          >
            <FileText size={18} />
          </div>
        </Link>
      </div>

      <section className="card">
        <div className="card__header">
          <div>
            <h2 className="card__title">Recent &amp; Upcoming Events</h2>
            <p className="card__subtitle">Quick snapshot of your latest events</p>
          </div>
          <Link href="/events" className="text-link">
            View All Events →
          </Link>
        </div>

        <div className="card__divider-list">
          {events.slice(0, 4).map((ev) => {
            const seatsBooked = bookings
              .filter(
                (b) =>
                  b.eventId === ev.id &&
                  b.status !== 'Refunded' &&
                  b.status !== 'Cancelled' &&
                  !b.eventCancelled
              )
              .reduce((s, b) => s + b.pax, 0);

            return (
              <div key={ev.id} className="list-row">
                <div className="list-row__main">
                  <div className="list-row__title-row">
                    <span className="list-row__title">{ev.title}</span>
                    <StatusBadge status={ev.status} />
                  </div>
                  <div className="list-row__meta">
                    {getCategoryLabel(ev.category)}
                    {ev.subcategory ? ` · ${ev.subcategory}` : ''} · {ev.city} ·{' '}
                    {fmtDateRange(ev.startDate, ev.endDate)}
                    {isSingleDayCategory(ev.category) && ev.startTime
                      ? ` · ${fmtTimeAMPM(ev.startTime)}`
                      : ''}{' '}
                    · <strong>{seatsBooked}/{ev.capacity}</strong> seats
                  </div>
                </div>
                <Link href={`/events/${ev.id}`} className="btn btn--primary">
                  View Event
                </Link>
              </div>
            );
          })}

          {events.length === 0 && (
            <div className="empty-state">
              No events created yet. Click <strong>+ Create Event</strong> to get started.
            </div>
          )}
        </div>
      </section>
        </>
      )}
    </AdminShell>
  );
}
