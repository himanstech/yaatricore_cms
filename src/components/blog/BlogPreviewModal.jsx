'use client';

import './BlogPreviewModal.css';

import Modal from '@/components/ui/Modal';
import { ArticleContent } from './BlogDetailView';
import { fmtDate } from '@/utils/formatters';

export default function BlogPreviewModal({ isOpen, onClose, draft, fallbackAuthor }) {
  if (!draft) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Article Preview" size="lg">
      <div className="modal-body" style={{ gap: 16 }}>
        {draft.coverImage && (
          <div style={{ aspectRatio: '16 / 9', borderRadius: 12, overflow: 'hidden', backgroundColor: draft.fallbackColor || 'var(--color-bg-dark)' }}>
            <img
              src={draft.coverImage}
              alt={draft.coverAlt || draft.title}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
        )}
        <h1 className="detail-hero__title">{draft.title || 'Untitled Article'}</h1>
        <div style={{ fontSize: 12, color: 'var(--color-slate-400)' }}>
          By <strong style={{ color: 'var(--color-white)' }}>{draft.authorName || fallbackAuthor}</strong> ·{' '}
          {fmtDate(draft.publishDate)} · {draft.category}
        </div>
        {draft.excerpt && (
          <p style={{ fontSize: 13, color: 'var(--color-slate-300)', fontStyle: 'italic' }}>
            {draft.excerpt}
          </p>
        )}
        <ArticleContent content={draft.content} />
      </div>
    </Modal>
  );
}
