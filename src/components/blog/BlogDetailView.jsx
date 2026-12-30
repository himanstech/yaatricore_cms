'use client';

import './BlogDetailView.css';

import { Fragment, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Pencil, Trash2 } from 'lucide-react';
import AdminShell from '@/components/layout/AdminShell';
import StatusBadge from '@/components/ui/StatusBadge';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { useAdmin } from '@/context/AdminContext';
import { fmtDate } from '@/utils/formatters';

function renderInline(text) {
  const parts = String(text).split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} style={{ color: 'var(--color-white)' }}>{part.slice(2, -2)}</strong>;
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      return href.startsWith('/') ? (
        <Link key={i} href={href}>
          {label}
        </Link>
      ) : (
        <a key={i} href={href} target="_blank" rel="noreferrer">
          {label}
        </a>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

export function ArticleContent({ content }) {
  const lines = String(content || '').split('\n');
  const blocks = [];
  let listItems = [];
  let tableRows = [];

  const flushList = () => {
    if (listItems.length) {
      blocks.push(
        <ul key={`ul-${blocks.length}`}>
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  const flushTable = () => {
    if (!tableRows.length) return;
    const rows = tableRows
      .filter((r) => !/^\|\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(r))
      .map((r) =>
        r
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim())
      );
    if (rows.length) {
      const [header, ...body] = rows;
      blocks.push(
        <div key={`tbl-${blocks.length}`} className="blog-detail__table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {header.map((cell, ci) => (
                  <th key={ci}>{renderInline(cell)}</th>
                ))}
              </tr>
            </thead>
            {body.length > 0 && (
              <tbody>
                {body.map((row, ri) => (
                  <tr key={ri}>
                    {row.map((cell, ci) => (
                      <td key={ci}>{renderInline(cell)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
      );
    }
    tableRows = [];
  };

  lines.forEach((raw, idx) => {
    const line = raw.trim();
    if (!line) {
      flushList();
      flushTable();
      return;
    }
    if (/^\|.+\|$/.test(line)) {
      flushList();
      tableRows.push(line);
      return;
    }
    flushTable();
    if (line.startsWith('## ')) {
      flushList();
      blocks.push(<h2 key={idx}>{renderInline(line.slice(3))}</h2>);
    } else if (line.startsWith('### ')) {
      flushList();
      blocks.push(<h3 key={idx}>{renderInline(line.slice(4))}</h3>);
    } else if (/^[•\-*]\s+/.test(line)) {
      listItems.push(line.replace(/^[•\-*]\s+/, ''));
    } else {
      flushList();
      blocks.push(<p key={idx}>{renderInline(line)}</p>);
    }
  });
  flushList();
  flushTable();

  return <div className="article-prose">{blocks}</div>;
}

export default function BlogDetailView({ blogId }) {
  const router = useRouter();
  const { blogs, deleteBlog } = useAdmin();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const b = blogs.find((x) => x.id === blogId);

  if (!b) {
    return (
      <AdminShell title="Blog Details" backHref="/blog" containerSize="narrow">
        <div className="card card--padded empty-state">
          Article not found.{' '}
          <Link href="/blog" className="text-link">
            Back to Blog
          </Link>
        </div>
      </AdminShell>
    );
  }

  const takeawayLines = String(b.takeaways || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <AdminShell
      title={b.title}
      subtitle={`By ${b.authorName} · ${fmtDate(b.publishDate)} · ${b.category}`}
      backHref="/blog"
      containerSize="narrow"
      actions={
        <>
          <Link
            href={`/blog/${b.id}/edit`}
            className="btn btn--secondary blog-detail__action-btn"
            aria-label="Edit post"
          >
            <Pencil size={14} />
            <span className="blog-detail__action-label">Edit</span>
          </Link>
          <button
            type="button"
            className="btn btn--soft-danger blog-detail__action-btn"
            aria-label="Delete post"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 size={14} />
            <span className="blog-detail__action-label">Delete</span>
          </button>
        </>
      }
    >

      <article className="card">
        {b.coverImage && (
          <div
            className="blog-detail__cover"
            style={{ backgroundColor: b.fallbackColor || 'var(--color-bg-dark)' }}
          >
            <img src={b.coverImage} alt={b.coverAlt || b.title} />
            <div className="blog-detail__status-overlay">
              <StatusBadge status={b.status} />
            </div>
          </div>
        )}
        <div className="card--padded blog-detail__body">
          <div className="blog-detail__heading">
            {!b.coverImage && (
              <div>
                <StatusBadge status={b.status} />
              </div>
            )}
            <h1 className="blog-detail__title">{b.title}</h1>
            <div className="blog-detail__meta">
              By <strong style={{ color: 'var(--color-white)' }}>{b.authorName}</strong> ·{' '}
              {fmtDate(b.publishDate)} · {b.category}
            </div>
          </div>

          {b.excerpt && (
            <p style={{ fontSize: 14, color: 'var(--color-slate-300)', fontStyle: 'italic', lineHeight: 1.6 }}>
              {b.excerpt}
            </p>
          )}

          {takeawayLines.length > 0 && (
            <div className="callout callout--pink">
              <div style={{ fontWeight: 800, color: 'var(--color-white)', marginBottom: 6 }}>
                Key Takeaways
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {takeawayLines.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </div>
          )}

          <ArticleContent content={b.content} />

          {b.table && (
            <div className="card blog-detail__table-wrap">
              {b.table.title && (
                <div className="card__header">
                  <h3 className="card__title">{b.table.title}</h3>
                </div>
              )}
              <table className="data-table">
                <thead>
                  <tr>
                    {b.table.headers.map((h, i) => (
                      <th key={i}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {b.table.rows.map((row, ri) => (
                    <tr key={ri}>
                      {row.map((cell, ci) => (
                        <td key={ci}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </article>

      <ConfirmModal
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          deleteBlog(b.id);
          setConfirmDelete(false);
          router.push('/blog');
        }}
        title="Delete Blog Post?"
        message={
          <>
            Permanently delete <strong>&ldquo;{b.title}&rdquo;</strong>? This action cannot be undone.
          </>
        }
        confirmLabel="Yes, Delete Post"
        tone="danger"
      />
    </AdminShell>
  );
}
