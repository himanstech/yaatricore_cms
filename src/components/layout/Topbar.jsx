'use client';

import './Topbar.css';

import Link from 'next/link';
import { ChevronLeft, Menu } from 'lucide-react';

export default function Topbar({ title, subtitle, backHref, actions, onOpenMenu }) {
  return (
    <header className="topbar">
      <div className="topbar__left">
        <button
          type="button"
          className="topbar__menu-btn"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={19} />
        </button>
        {backHref && (
          <Link href={backHref} className="btn-icon" aria-label="Go back">
            <ChevronLeft size={16} />
          </Link>
        )}
        <div className="topbar__titles">
          <h1 className="topbar__title" title={typeof title === 'string' ? title : undefined}>
            {title}
          </h1>
          {subtitle && <p className="topbar__sub">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="topbar__actions">{actions}</div>}
    </header>
  );
}
