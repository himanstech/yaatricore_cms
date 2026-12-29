'use client';

import './ToastContainer.css';

import { useAdmin } from '@/context/AdminContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = useAdmin();

  if (!toasts.length) return null;

  return (
    <div className="toast-container" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast--${t.type || 'info'} fade-in`}>
          <div className="toast__content">
            <div className="toast__title">{t.title}</div>
            <div className="toast__msg">{t.msg}</div>
          </div>
          <button
            type="button"
            className="toast__close"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
