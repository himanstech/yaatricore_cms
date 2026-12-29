'use client';

import './ViewToggle.css';

export default function ViewToggle({ value, options, onChange }) {
  return (
    <div className="view-toggle">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          className={`view-toggle__btn ${value === opt.value ? 'view-toggle__btn--active' : ''}`}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
