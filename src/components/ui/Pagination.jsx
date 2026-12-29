'use client';

import './Pagination.css';

export default function Pagination({
  currentPage,
  totalItems,
  perPage,
  itemLabel = 'items',
  onPageChange,
  standalone = false,
}) {
  if (totalItems <= 0) return null;
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  const startIdx = (currentPage - 1) * perPage;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className={`pagination ${standalone ? 'pagination--standalone' : ''}`}>
      <div className="pagination__info">
        Showing <strong>{startIdx + 1}–{Math.min(startIdx + perPage, totalItems)}</strong> of{' '}
        <strong>{totalItems}</strong> {itemLabel}
      </div>
      <div className="pagination__controls">
        <button
          type="button"
          className="pagination__btn"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          ← Prev
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            className={`pagination__btn ${p === currentPage ? 'pagination__btn--active' : ''}`}
            onClick={() => onPageChange(p)}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          className="pagination__btn"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        >
          Next →
        </button>
      </div>
    </div>
  );
}
