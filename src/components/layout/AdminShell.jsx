'use client';

import './AdminShell.css';

import { useState } from 'react';
import Sidebar from './Sidebar';
import MobileDrawer from './MobileDrawer';
import Topbar from './Topbar';
import ToastContainer from '@/components/ui/ToastContainer';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { AppLoader, TopProgressLoader } from '@/components/ui/MuiLoaders';
import LoginScreen from '@/components/auth/LoginScreen';
import ForgotPasswordModal from '@/components/auth/ForgotPasswordModal';
import ChangePasswordModal from '@/components/auth/ChangePasswordModal';
import { useAdmin } from '@/context/AdminContext';

export default function AdminShell({
  title,
  subtitle,
  backHref,
  actions,
  hideTopbar = false,
  containerSize = 'default',
  children,
}) {
  const { authReady, isAuthenticated, isLoadingData, activeModal, setActiveModal, logout } = useAdmin();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const containerClass =
    containerSize === 'narrow'
      ? 'page-container page-container--narrow'
      : containerSize === 'profile'
      ? 'page-container page-container--profile'
      : 'page-container';

  if (!authReady) {
    return <AppLoader />;
  }

  if (!isAuthenticated) {
    return (
      <>
        <LoginScreen />
        <ForgotPasswordModal
          isOpen={activeModal === 'forgot-password'}
          onClose={() => setActiveModal(null)}
        />
        <ToastContainer />
      </>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-column">
        {!hideTopbar && (
          <Topbar
            title={title}
            subtitle={subtitle}
            backHref={backHref}
            actions={actions}
            onOpenMenu={() => setDrawerOpen(true)}
          />
        )}
        {isLoadingData && <TopProgressLoader />}
        <main className="page-content">
          <div className={`${containerClass} fade-in`}>{children}</div>
        </main>
      </div>

      <MobileDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />

      <ChangePasswordModal
        isOpen={activeModal === 'change-password'}
        onClose={() => setActiveModal(null)}
      />

      <ConfirmModal
        isOpen={activeModal === 'logout'}
        onClose={() => setActiveModal(null)}
        onConfirm={logout}
        title="Sign Out of YatraCore?"
        message="You will be returned to the login screen. Any unsaved changes will be cleared."
        confirmLabel="Yes, Logout"
        tone="danger"
        icon="→"
      />

      <ToastContainer />
    </div>
  );
}
