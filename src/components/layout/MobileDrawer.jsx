'use client';

import './MobileDrawer.css';

import { X } from 'lucide-react';
import { SidebarBrand, SidebarFooter, SidebarNav } from './Sidebar';

export default function MobileDrawer({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="drawer-overlay" role="dialog" aria-modal="true">
      <div className="drawer-backdrop" onClick={onClose} />
      <aside className="drawer-panel fade-in">
        <div className="drawer-panel__header">
          <div style={{ marginLeft: -12 }}>
            <SidebarBrand />
          </div>
          <button
            type="button"
            className="drawer-panel__close"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={16} />
          </button>
        </div>
        <SidebarNav onNavigate={onClose} />
        <SidebarFooter onNavigate={onClose} />
      </aside>
    </div>
  );
}
