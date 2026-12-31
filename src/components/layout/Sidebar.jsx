'use client';

import './Sidebar.css';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Map,
  PlusCircle,
  ClipboardList,
  FileText,
  HelpCircle,
  MessageSquareQuote,
  MapPin,
  Users,
  CreditCard,
  LifeBuoy,
  Globe,
  Lock,
  LogOut,
} from 'lucide-react';
import { useAdmin } from '@/context/AdminContext';
import { getInitials } from '@/utils/formatters';

export const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard, match: (p) => p === '/' },
  {
    href: '/events',
    label: 'Events List',
    icon: Map,
    match: (p) => p === '/events' || (p.startsWith('/events/') && p !== '/events/create'),
  },
  {
    href: '/events/create',
    label: 'Create Event',
    icon: PlusCircle,
    match: (p) => p === '/events/create',
  },
  { href: '/leads', label: 'Leads', icon: ClipboardList, match: (p) => p.startsWith('/leads') },
  {
    href: '/blog',
    label: 'Blog',
    icon: FileText,
    match: (p) => p === '/blog' || (p.startsWith('/blog/') && p !== '/blog/create'),
  },
  {
    href: '/blog/create',
    label: 'Create Blog',
    icon: PlusCircle,
    match: (p) => p === '/blog/create',
  },
  { href: '/faqs', label: 'FAQs', icon: HelpCircle, match: (p) => p.startsWith('/faqs') },
  {
    href: '/testimonials',
    label: 'Testimonials',
    icon: MessageSquareQuote,
    match: (p) => p.startsWith('/testimonials'),
  },
  {
    href: '/hosts',
    label: 'Hosts',
    icon: Users,
    match: (p) => p.startsWith('/hosts'),
  },
  {
    href: '/cities',
    label: 'Destination Cities',
    icon: MapPin,
    match: (p) => p.startsWith('/cities'),
  },
  {
    href: '/payments',
    label: 'Payment Records',
    icon: CreditCard,
    match: (p) => p.startsWith('/payments'),
  },
  {
    href: '/support',
    label: 'Help & Support',
    icon: LifeBuoy,
    match: (p) => p.startsWith('/support'),
  },
];

export function SidebarBrand() {
  return (
    <Link href="/" className="sidebar__brand">
      <div className="sidebar__logo-mark">
        <Globe size={20} />
      </div>
      <div className="sidebar__brand-text">
        <div className="sidebar__wordmark">
          Yatra<span className="sidebar__wordmark-accent">Core</span>
        </div>
        <div className="sidebar__subtitle">Event Admin Console</div>
      </div>
    </Link>
  );
}

export function SidebarNav({ onNavigate }) {
  const pathname = usePathname();
  return (
    <nav className="sidebar__nav no-scrollbar">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = item.match(pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`sidebar__nav-item ${active ? 'sidebar__nav-item--active' : ''}`}
          >
            <Icon size={16} style={{ flexShrink: 0 }} />
            <span className="sidebar__nav-label">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function SidebarFooter({ onNavigate }) {
  const { profile, setActiveModal } = useAdmin();

  return (
    <div className="sidebar__footer">
      <Link href="/profile" onClick={onNavigate} className="sidebar__profile-btn">
        <div className="sidebar__profile-avatar">
          {profile.avatarUrl ? (
            <img src={profile.avatarUrl} alt={profile.adminName} />
          ) : (
            getInitials(profile.adminName)
          )}
        </div>
        <div className="sidebar__profile-info">
          <div className="sidebar__profile-name">{profile.adminName}</div>
          <div className="sidebar__profile-role">{profile.role}</div>
        </div>
      </Link>
      <div className="sidebar__footer-actions">
        <button
          type="button"
          className="sidebar__action-btn"
          onClick={() => {
            onNavigate?.();
            setActiveModal('change-password');
          }}
        >
          <Lock size={13} />
          <span>Password</span>
        </button>
        <button
          type="button"
          className="sidebar__action-btn sidebar__action-btn--danger"
          onClick={() => {
            onNavigate?.();
            setActiveModal('logout');
          }}
        >
          <LogOut size={13} />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <SidebarBrand />
      <SidebarNav />
      <SidebarFooter />
    </aside>
  );
}
