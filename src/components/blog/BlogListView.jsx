'use client';

import './BlogListView.css';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import AdminShell from '@/components/layout/AdminShell';
import StatusBadge from '@/components/ui/StatusBadge';
import ViewToggle from '@/components/ui/ViewToggle';
import { useAdmin } from '@/context/AdminContext';
import { fmtDate } from '@/utils/formatters';

export default function BlogListView() {
  const { blogs } = useAdmin();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [view, setView] = useState('list');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return blogs.filter((b) => {
      const matchStatus = statusFilter === 'All' || b.status === statusFilter;
      const matchSearch =
        !q || `${b.title} ${b.category} ${b.authorName || ''}`.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [blogs, search, statusFilter]);

  return (
    <AdminShell
      title="Blog"
      subtitle="Manage articles, drafts, and SEO"
      actions={
        <Link href="/blog/create" className="btn btn--primary">
          + New Post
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
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, category, or author..."
          />
        </div>
        <div className="toolbar__controls">
          <select
            aria-label="Filter blog status"
            className="select toolbar__select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Published">Published</option>
            <option value="Draft">Draft</option>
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

      {view === 'list' ? (
        <section className="card">
          <div className="card__divider-list">
            {filtered.map((b) => (
              <div key={b.id} className="list-row">
                <div className="list-row__main">
                  <div className="list-row__title-row">
                    <span className="list-row__title">{b.title}</span>
                    <StatusBadge status={b.status} />
                  </div>
                  <div className="list-row__meta">
                    {b.category} · {b.authorName} · {fmtDate(b.publishDate)}
                  </div>
                </div>
                <Link href={`/blog/${b.id}`} className="btn btn--primary">
                  View
                </Link>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="empty-state">No blog posts found.</div>
            )}
          </div>
        </section>
      ) : (
        <div className="grid-3-cards">
          {filtered.map((b) => (
            <article key={b.id} className="blog-card">
              <div className="blog-card__media">
                <img
                  src={b.coverImage || 'https://placehold.co/600x340/10172A/E2E8F0?text=Blog+Post'}
                  alt={b.title}
                />
              </div>
              <div className="blog-card__body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="detail-bar">
                    <StatusBadge status={b.status} />
                    <span style={{ fontSize: 11, color: 'var(--color-slate-400)' }}>
                      {fmtDate(b.publishDate)}
                    </span>
                  </div>
                  <h3 className="blog-card__title line-clamp-2">{b.title}</h3>
                </div>
                <Link href={`/blog/${b.id}`} className="btn btn--primary btn--block">
                  View
                </Link>
              </div>
            </article>
          ))}
          {filtered.length === 0 && (
            <div className="card empty-state" style={{ gridColumn: '1 / -1' }}>
              No blog posts found.
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
}
