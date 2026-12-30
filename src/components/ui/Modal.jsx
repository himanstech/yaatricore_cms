'use client';

import './Modal.css';

import { useEffect } from 'react';
import { X } from 'lucide-react';

let openModalCount = 0;
let prevBodyOverflow = '';

export default function Modal({ isOpen, onClose, title, eyebrow, eyebrowTone, size, children, footer }) {
  useEffect(() => {
    if (!isOpen) return;
    if (openModalCount === 0) {
      prevBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    openModalCount += 1;

    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      openModalCount = Math.max(0, openModalCount - 1);
      if (openModalCount === 0) {
        document.body.style.overflow = prevBodyOverflow;
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizeClass = size === 'sm' ? 'modal-panel--sm' : size === 'lg' ? 'modal-panel--lg' : '';
  const eyebrowClass =
    eyebrowTone === 'emerald'
      ? 'modal-header__eyebrow--emerald'
      : eyebrowTone === 'blue'
      ? 'modal-header__eyebrow--blue'
      : '';

  return (
    <div className="modal-root" role="dialog" aria-modal="true">
      <div className="modal-backdrop" onClick={onClose} />
      <div className={`modal-panel fade-in ${sizeClass}`}>
        {(title || eyebrow) && (
          <div className="modal-header">
            <div className="min-w-0">
              {eyebrow && <div className={`modal-header__eyebrow ${eyebrowClass}`}>{eyebrow}</div>}
              {title && <h3 className="modal-header__title">{title}</h3>}
            </div>
            <button type="button" className="btn-icon" onClick={onClose} aria-label="Close modal">
              <X size={16} />
            </button>
          </div>
        )}
        {children}
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
