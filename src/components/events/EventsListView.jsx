'use client';

import './EventsListView.css';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, Star } from 'lucide-react';
import AdminShell from '@/components/layout/AdminShell';
import StatusBadge from '@/components/ui/StatusBadge';
import ViewToggle from '@/components/ui/ViewToggle';
import Pagination from '@/components/ui/Pagination';
import { PageSkeleton } from '@/components/ui/MuiLoaders';
import { useAdmin } from '@/context/AdminContext';
import {
  fmtDateRange,
  fmtTimeAMPM,
  getCategoryLabel,
  getEventDurationLabel,
  getFeaturedScopeCount,
  isSingleDayCategory,
  MAX_FEATURED_LIMIT,
} from '@/utils/formatters';

const PER_PAGE = 6;
const MAX_FEATURED = MAX_FEATURED_LIMIT;

export default function EventsListView() {
  const { events, bookings, meta, cities: cityDocs, toggleEventFeatured, isLoadingData } = useAdmin();
  const eventStatuses = meta?.eventStatuses || [];
  const categories =
    Array.isArray(meta?.categories) && meta.categories.length
      ? meta.categories
      : Object.keys(meta?.subcategories || {});
  const cities = useMemo(() => {
    const active = Array.isArray(cityDocs) && cityDocs.length
      ? cityDocs.filter((c) => c.active !== false).map((c) => c.name)
      : Array.isArray(meta?.cities)
      ? meta.cities
      : [];
    return active;
  }, [cityDocs, meta?.cities]);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [cityFilter, setCityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [view, setView] = useState('list');
  const [page, setPage] = useState(1);

  const isCityScopedFilter =
    categoryFilter !== 'All' && isSingleDayCategory(categoryFilter);

  const getEventFeaturedCount = (ev) =>
    getFeaturedScopeCount(events, ev.category, ev.city || ev.departureCity);

  const getEventScopeLabel = (ev) =>
    isSingleDayCategory(ev.category)
      ? `${getCategoryLabel(ev.category)} · ${ev.city || ev.departureCity}`
      : getCategoryLabel(ev.category);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      const evCity = String(ev.city || ev.departureCity || '').trim().toLowerCase();
      const matchCategory = categoryFilter === 'All' || ev.category === categoryFilter;
      const matchCity = cityFilter === 'All' || evCity === cityFilter.toLowerCase();
      const matchStatus = statusFilter === 'All' || ev.status === statusFilter;
      const matchFeatured = !featuredOnly || Boolean(ev.featured);
      const matchSearch =
        !q ||
        `${ev.title} ${ev.category} ${ev.subcategory || ''} ${ev.city}`.toLowerCase().includes(q);
      return matchCategory && matchCity && matchStatus && matchFeatured && matchSearch;
    });
  }, [events, search, categoryFilter, cityFilter, statusFilter, featuredOnly]);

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

  const showScopedCounter =
    categoryFilter !== 'All' && (!isCityScopedFilter || cityFilter !== 'All');

  const selectedFeaturedCount =
    categoryFilter === 'All'
      ? events.filter(
          (e) =>
            e.featured &&
            (cityFilter === 'All' ||
              String(e.city || e.departureCity || '').trim().toLowerCase() === cityFilter.toLowerCase())
        ).length
      : getFeaturedScopeCount(
          events,
          categoryFilter,
          cityFilter === 'All' ? '' : cityFilter
        );

  const scopeTitle =
    categoryFilter === 'All'
      ? cityFilter === 'All'
        ? 'All Events'
        : `All Events · ${cityFilter}`
      : cityFilter === 'All'
      ? getCategoryLabel(categoryFilter)
      : `${getCategoryLabel(categoryFilter)} · ${cityFilter}`;

  if (isLoadingData && events.length === 0) {
    return (
      <AdminShell
        title="Events List"
        subtitle="Manage events, featured picks, status, edits, and deletions"
        actions={
          <Link href="/events/create" className="btn btn--primary">
            + Create Event
          </Link>
        }
      >
        <PageSkeleton variant="list" rows={6} />
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title="Events List"
      subtitle="Manage events, featured picks, status, edits, and deletions"
      actions={
        <Link href="/events/create" className="btn btn--primary">
          + Create Event
        </Link>
      }
    >
      <div className="toolbar events-toolbar">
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
        <div className="toolbar__controls events-toolbar__controls">
          <select
            aria-label="Filter by category"
            className="select toolbar__select events-toolbar__cat"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="All">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {getCategoryLabel(cat)}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by location"
            className="select toolbar__select"
            value={cityFilter}
            onChange={(e) => {
              setCityFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="All">All Locations</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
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
          <button
            type="button"
            className={`featured-filter-btn ${featuredOnly ? 'featured-filter-btn--active' : ''}`}
            onClick={() => {
              setFeaturedOnly((v) => !v);
              setPage(1);
            }}
            aria-pressed={featuredOnly}
          >
            <Star size={14} fill={featuredOnly ? 'currentColor' : 'none'} />
            <span>Featured</span>
          </button>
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
              <h2 className="card__title">
                {scopeTitle} ({filtered.length})
              </h2>
              <p className="card__subtitle">
                {showScopedCounter
                  ? `Featured in ${scopeTitle}: ${selectedFeaturedCount}/${MAX_FEATURED} (only featured show on Home)`
                  : isCityScopedFilter
                  ? `Select a location to manage up to ${MAX_FEATURED} featured events per city (${selectedFeaturedCount} featured across all cities)`
                  : `Up to ${MAX_FEATURED} featured events per city for Experiences / Activities, and ${MAX_FEATURED} total for Trips`}
              </p>
            </div>
            {showScopedCounter && (
              <span
                className={`featured-counter-pill ${
                  selectedFeaturedCount >= MAX_FEATURED ? 'featured-counter-pill--full' : ''
                }`}
              >
                <Star size={12} fill="currentColor" />
                {selectedFeaturedCount} / {MAX_FEATURED} Featured
              </span>
            )}
          </div>
          <div className="card__divider-list">
            {listItems.map((ev) => {
              const scopeCount = getEventFeaturedCount(ev);
              const scopeLabel = getEventScopeLabel(ev);
              const atCap = !ev.featured && scopeCount >= MAX_FEATURED;
              return (
                <div key={ev.id} className="list-row">
                  <div className="list-row__main">
                    <div className="list-row__title-row">
                      <span className="list-row__title">{ev.title}</span>
                      <StatusBadge status={ev.status} />
                      {ev.featured && (
                        <span className="featured-badge">
                          <Star size={11} fill="currentColor" />
                          Featured
                        </span>
                      )}
                    </div>
                    <div className="list-row__meta">
                      {getCategoryLabel(ev.category)}
                      {ev.subcategory ? ` · ${ev.subcategory}` : ''} · {ev.departureCity || ev.city} ·{' '}
                      {fmtDateRange(ev.startDate, ev.endDate)}
                      {(isSingleDayCategory(ev.category) ? ev.startTime : ev.departureTime || ev.startTime)
                        ? ` · ${fmtTimeAMPM(isSingleDayCategory(ev.category) ? ev.startTime : ev.departureTime || ev.startTime)}`
                        : ''}
                      {getEventDurationLabel(ev) ? ` · ${getEventDurationLabel(ev)}` : ''}{' '}
                      · <strong>{getSeatsBooked(ev.id)}/{ev.capacity}</strong> seats
                      {ev.hostName ? ` · Host: ${ev.hostName}` : ''}
                    </div>
                  </div>
                  <div className="events-row-actions">
                    <button
                      type="button"
                      className={`featured-star-btn ${ev.featured ? 'featured-star-btn--active' : ''} ${
                        atCap ? 'featured-star-btn--disabled' : ''
                      }`}
                      onClick={() => toggleEventFeatured(ev.id, !ev.featured)}
                      title={
                        ev.featured
                          ? `Remove from featured (${scopeCount}/${MAX_FEATURED} in ${scopeLabel})`
                          : atCap
                          ? `Limit reached (${MAX_FEATURED}/${MAX_FEATURED} in ${scopeLabel})`
                          : `Mark as featured (${scopeCount}/${MAX_FEATURED} in ${scopeLabel})`
                      }
                      aria-label={ev.featured ? `Unfeature ${ev.title}` : `Feature ${ev.title}`}
                    >
                      <Star size={15} fill={ev.featured ? 'currentColor' : 'none'} />
                    </button>
                    <Link href={`/events/${ev.id}`} className="btn btn--primary">
                      View Event
                    </Link>
                  </div>
                </div>
              );
            })}
            {listItems.length === 0 && (
              <div className="empty-state">No events match your current filters.</div>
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
              <p className="card__subtitle">
                {showScopedCounter
                  ? `Featured in ${scopeTitle}: ${selectedFeaturedCount}/${MAX_FEATURED} (only featured show on Home)`
                  : isCityScopedFilter
                  ? `Select a location to manage up to ${MAX_FEATURED} featured events per city (${selectedFeaturedCount} featured across all cities)`
                  : `Up to ${MAX_FEATURED} featured events per city for Experiences / Activities, and ${MAX_FEATURED} total for Trips`}
              </p>
            </div>
            {showScopedCounter && (
              <span
                className={`featured-counter-pill ${
                  selectedFeaturedCount >= MAX_FEATURED ? 'featured-counter-pill--full' : ''
                }`}
              >
                <Star size={12} fill="currentColor" />
                {selectedFeaturedCount} / {MAX_FEATURED} Featured
              </span>
            )}
          </div>
          <div style={{ padding: 20 }}>
            {calendarItems.length > 0 ? (
              <div className="grid-3-cards">
                {calendarItems.map((ev) => {
                  const scopeCount = getEventFeaturedCount(ev);
                  const scopeLabel = getEventScopeLabel(ev);
                  const atCap = !ev.featured && scopeCount >= MAX_FEATURED;
                  return (
                    <div key={ev.id} className="calendar-card">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div className="calendar-card__top">
                          <span className="calendar-card__date">
                            {fmtDateRange(ev.startDate, ev.endDate)}
                            {(isSingleDayCategory(ev.category) ? ev.startTime : ev.departureTime || ev.startTime)
                              ? ` · ${fmtTimeAMPM(isSingleDayCategory(ev.category) ? ev.startTime : ev.departureTime || ev.startTime)}`
                              : ''}
                          </span>
                          <StatusBadge status={ev.status} />
                        </div>
                        <div className="calendar-card__title">{ev.title}</div>
                        <div className="calendar-card__meta">
                          {getCategoryLabel(ev.category)} · {ev.departureCity || ev.city}
                          {getEventDurationLabel(ev) ? ` · ${getEventDurationLabel(ev)}` : ''} · {getSeatsBooked(ev.id)}/{ev.capacity} seats
                          {ev.hostName ? ` · Host: ${ev.hostName}` : ''}
                        </div>
                      </div>
                      <div className="events-row-actions">
                        <button
                          type="button"
                          className={`featured-star-btn ${ev.featured ? 'featured-star-btn--active' : ''} ${
                            atCap ? 'featured-star-btn--disabled' : ''
                          }`}
                          onClick={() => toggleEventFeatured(ev.id, !ev.featured)}
                          title={
                            ev.featured
                              ? `Remove from featured (${scopeCount}/${MAX_FEATURED} in ${scopeLabel})`
                              : atCap
                              ? `Limit reached (${MAX_FEATURED}/${MAX_FEATURED} in ${scopeLabel})`
                              : `Mark as featured (${scopeCount}/${MAX_FEATURED} in ${scopeLabel})`
                          }
                          aria-label={ev.featured ? `Unfeature ${ev.title}` : `Feature ${ev.title}`}
                        >
                          <Star size={15} fill={ev.featured ? 'currentColor' : 'none'} />
                        </button>
                        <Link href={`/events/${ev.id}`} className="btn btn--primary flex-1">
                          View Event
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state">No events match your current filters.</div>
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
