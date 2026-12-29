'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { INITIAL_STATE } from '@/data/seedData';
import { nowTimestamp, slugify, todayFormatted } from '@/utils/formatters';

const AdminContext = createContext(null);

export function AdminProvider({ children }) {
  const [data, setData] = useState(INITIAL_STATE);
  const [toasts, setToasts] = useState([]);
  const [activeModal, setActiveModal] = useState(null); // 'change-password' | 'logout' | 'forgot-password' | 'create-ticket'

  const showToast = useCallback((title, msg, type = 'success') => {
    const id = 't-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
    setToasts((prev) => [...prev, { id, title, msg, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Prevent browser opening dropped files outside dropzone
  useEffect(() => {
    const prevent = (e) => e.preventDefault();
    window.addEventListener('dragover', prevent);
    window.addEventListener('drop', prevent);
    return () => {
      window.removeEventListener('dragover', prevent);
      window.removeEventListener('drop', prevent);
    };
  }, []);

  // Auth Actions
  const login = useCallback(
    (email, password) => {
      setData((prev) => {
        if (password !== prev.password) return prev;
        return { ...prev, isAuthenticated: true, userEmail: email };
      });
      if (password !== data.password) {
        return { ok: false, error: 'Incorrect password. Please try again or use "Forgot password?".' };
      }
      showToast('Welcome Back', `Signed in as ${email}.`, 'success');
      return { ok: true };
    },
    [data.password, showToast]
  );

  const logout = useCallback(() => {
    setData((prev) => ({ ...prev, isAuthenticated: false }));
    setActiveModal(null);
    showToast('Signed Out', 'You have been logged out of YatraCore Admin.', 'info');
  }, [showToast]);

  const changePassword = useCallback(
    (currentPw, newPw, confirmPw) => {
      if (currentPw !== data.password) {
        return { ok: false, error: 'Current password is incorrect.' };
      }
      if (newPw.length < 6) {
        return { ok: false, error: 'New password must be at least 6 characters long.' };
      }
      if (newPw !== confirmPw) {
        return { ok: false, error: 'New passwords do not match.' };
      }
      setData((prev) => ({
        ...prev,
        password: newPw,
        profile: { ...prev.profile, passwordLastChanged: todayFormatted() },
      }));
      setActiveModal(null);
      showToast('Password Changed', 'Your admin password has been updated successfully.', 'success');
      return { ok: true };
    },
    [data.password, showToast]
  );

  const startPasswordReset = useCallback(
    (email) => {
      const otp = String(Math.floor(100000 + Math.random() * 900000));
      setData((prev) => ({ ...prev, resetEmail: email, resetOtp: otp }));
      showToast('Reset Code Sent', `Demo OTP ${otp} sent to ${email}.`, 'info');
      return otp;
    },
    [showToast]
  );

  const completePasswordReset = useCallback(
    (newPw) => {
      setData((prev) => ({
        ...prev,
        password: newPw,
        resetOtp: null,
        profile: { ...prev.profile, passwordLastChanged: todayFormatted() },
      }));
      setActiveModal(null);
      showToast('Password Updated', 'Please sign in with your new password.', 'success');
    },
    [showToast]
  );

  // Profile Actions
  const updateProfile = useCallback(
    (updates) => {
      setData((prev) => ({
        ...prev,
        userEmail: updates.email ?? prev.userEmail,
        profile: {
          ...prev.profile,
          adminName: updates.adminName ?? prev.profile.adminName,
          gender: updates.gender ?? prev.profile.gender,
          phone: updates.phone ?? prev.profile.phone,
          avatarUrl: updates.avatarUrl !== undefined ? updates.avatarUrl : prev.profile.avatarUrl,
        },
      }));
    },
    []
  );

  // Event Actions
  const createEvent = useCallback(
    (eventData) => {
      const id = 'evt-' + Date.now();
      setData((prev) => ({
        ...prev,
        events: [{ id, ...eventData, status: 'Draft' }, ...prev.events],
      }));
      showToast(
        'Event Created as Draft',
        `"${eventData.title}" saved as Draft. Switch it to Live from the Events List or Event Detail view.`,
        'success'
      );
      return id;
    },
    [showToast]
  );

  const updateEvent = useCallback(
    (eventId, eventData) => {
      setData((prev) => ({
        ...prev,
        events: prev.events.map((e) => (e.id === eventId ? { ...e, ...eventData } : e)),
      }));
      showToast('Event Updated', `"${eventData.title}" changes saved.`, 'success');
    },
    [showToast]
  );

  const changeEventStatus = useCallback(
    (eventId, newStatus) => {
      const target = data.events.find((e) => e.id === eventId);
      if (!target || target.status === newStatus) return;
      setData((prev) => ({
        ...prev,
        events: prev.events.map((e) => (e.id === eventId ? { ...e, status: newStatus } : e)),
      }));
      showToast(
        'Status Updated',
        `"${target.title}" is now marked as ${newStatus}.`,
        newStatus === 'Live' ? 'success' : 'info'
      );
    },
    [data.events, showToast]
  );

  const deleteEvent = useCallback(
    (eventId) => {
      const target = data.events.find((e) => e.id === eventId);
      setData((prev) => ({
        ...prev,
        events: prev.events.filter((e) => e.id !== eventId),
      }));
      showToast('Event Deleted', `"${target ? target.title : 'Event'}" was removed.`, 'error');
    },
    [data.events, showToast]
  );

  // Booking & Messaging Actions
  const markBookingsMessaged = useCallback(
    (bookingIds, channel) => {
      const stamp = nowTimestamp();
      const key = channel === 'whatsapp' ? 'lastWhatsappSent' : 'lastEmailSent';
      setData((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) =>
          bookingIds.includes(b.id) ? { ...b, [key]: stamp } : b
        ),
      }));
      showToast(
        channel === 'whatsapp' ? 'WhatsApp Sent!' : 'Email Sent!',
        `Delivered to ${bookingIds.length} recipient(s) at ${stamp}.`,
        'success'
      );
    },
    [showToast]
  );

  const processRefund = useCallback(
    (bookingId) => {
      const b = data.bookings.find((x) => x.id === bookingId);
      if (!b) return;
      setData((prev) => ({
        ...prev,
        bookings: prev.bookings.map((x) =>
          x.id === bookingId
            ? {
                ...x,
                status: 'Refunded',
                eventCancelled: true,
                cancelRequest: x.cancelRequest
                  ? { ...x.cancelRequest, status: 'Approved & Refunded' }
                  : undefined,
              }
            : x
        ),
      }));
      showToast(
        'Refund Issued & Cancelled',
        `₹${b.totalAmount.toLocaleString('en-IN')} refunded to ${b.customer} (${b.id}). Their booking has been marked as Cancelled.`,
        'warning'
      );
    },
    [data.bookings, showToast]
  );

  const cancelPendingBooking = useCallback(
    (bookingId) => {
      const b = data.bookings.find((x) => x.id === bookingId);
      setData((prev) => ({
        ...prev,
        bookings: prev.bookings.filter((x) => x.id !== bookingId),
      }));
      showToast('Booking Cancelled', `Unpaid booking ${b ? b.id : ''} was removed.`, 'info');
    },
    [data.bookings, showToast]
  );

  // Blog Actions
  const createBlog = useCallback(
    (blogData) => {
      const id = 'blog-' + Date.now();
      const post = {
        id,
        ...blogData,
        slug: blogData.slug ? slugify(blogData.slug) : slugify(blogData.title),
      };
      setData((prev) => ({ ...prev, blogs: [post, ...prev.blogs] }));
      showToast('Blog Saved', `Article saved as ${blogData.status}.`, 'success');
      return id;
    },
    [showToast]
  );

  const updateBlog = useCallback(
    (blogId, blogData) => {
      setData((prev) => ({
        ...prev,
        blogs: prev.blogs.map((b) => (b.id === blogId ? { ...b, ...blogData } : b)),
      }));
      showToast('Blog Saved', `Article saved as ${blogData.status}.`, 'success');
    },
    [showToast]
  );

  const deleteBlog = useCallback(
    (blogId) => {
      setData((prev) => ({
        ...prev,
        blogs: prev.blogs.filter((b) => b.id !== blogId),
      }));
      showToast('Post Deleted', 'The blog article was removed.', 'error');
    },
    [showToast]
  );

  // FAQ Actions
  const addFaqTab = useCallback(
    (name) => {
      const clean = name.trim();
      if (!clean) return;
      setData((prev) => ({
        ...prev,
        faqTabs: prev.faqTabs.includes(clean) ? prev.faqTabs : [...prev.faqTabs, clean],
      }));
      showToast(
        'Tab Added (Unpublished)',
        `"${clean}" won't publish until you add at least 1 FAQ.`,
        'info'
      );
    },
    [showToast]
  );

  const deleteFaqTab = useCallback(
    (tabName) => {
      const hasFaqs = data.faqs.some((f) => f.tab === tabName);
      if (data.faqTabs.length <= 1 || hasFaqs) {
        showToast(
          'Cannot Delete',
          hasFaqs
            ? 'Remove all FAQs from this category before deleting it.'
            : 'At least one category tab is required.',
          'error'
        );
        return false;
      }
      setData((prev) => ({
        ...prev,
        faqTabs: prev.faqTabs.filter((t) => t !== tabName),
      }));
      showToast('Tab Removed', `"${tabName}" tab was deleted.`, 'info');
      return true;
    },
    [data.faqs, data.faqTabs.length, showToast]
  );

  const saveFaq = useCallback(
    (faqId, { tab, q, a }) => {
      const wasEmpty = !data.faqs.some((f) => f.tab === tab);
      if (faqId) {
        setData((prev) => ({
          ...prev,
          faqs: prev.faqs.map((f) => (f.id === faqId ? { ...f, tab, q, a } : f)),
        }));
      } else {
        setData((prev) => ({
          ...prev,
          faqs: [{ id: 'faq-' + Date.now(), tab, q, a }, ...prev.faqs],
        }));
      }
      showToast(
        'FAQ Saved',
        wasEmpty ? `"${tab}" is now published with your first FAQ.` : `Saved under "${tab}".`,
        'success'
      );
    },
    [data.faqs, showToast]
  );

  const deleteFaq = useCallback(
    (faqId) => {
      setData((prev) => ({
        ...prev,
        faqs: prev.faqs.filter((f) => f.id !== faqId),
      }));
      showToast('FAQ Deleted', 'Question & answer removed.', 'info');
    },
    [showToast]
  );

  // Testimonial Actions
  const saveTestimonial = useCallback(
    (id, record) => {
      if (id) {
        setData((prev) => ({
          ...prev,
          testimonials: prev.testimonials.map((t) => (t.id === id ? { ...t, ...record } : t)),
        }));
      } else {
        setData((prev) => ({
          ...prev,
          testimonials: [{ id: 'tst-' + Date.now(), ...record }, ...prev.testimonials],
        }));
      }
      showToast('Testimonial Saved', `Linked to ${record.eventTitle} (${record.location}).`, 'success');
    },
    [showToast]
  );

  const deleteTestimonial = useCallback(
    (id) => {
      setData((prev) => ({
        ...prev,
        testimonials: prev.testimonials.filter((t) => t.id !== id),
      }));
      showToast('Testimonial Deleted', 'Customer review removed.', 'info');
    },
    [showToast]
  );

  // Support Ticket Actions
  const changeSupportStatus = useCallback(
    (ticketId, newStatus) => {
      setData((prev) => ({
        ...prev,
        supportTickets: prev.supportTickets.map((t) =>
          t.id === ticketId ? { ...t, status: newStatus } : t
        ),
      }));
      showToast(
        'Status Updated',
        `${ticketId} marked as ${newStatus}.`,
        newStatus === 'Resolved' ? 'success' : 'info'
      );
    },
    [showToast]
  );

  const createSupportTicket = useCallback(
    ({ type, subject, details }) => {
      const nextNum = 101 + data.supportTickets.length;
      const ticket = {
        id: 'SUP-' + nextNum,
        type,
        customerName: data.profile.adminName || 'Admin User',
        email: data.userEmail || 'admin@himalayantrails.in',
        mobile: data.profile.phone || '+91 98160 44210',
        subject,
        details,
        status: 'Open',
        createdAt: todayFormatted(),
      };
      setData((prev) => ({
        ...prev,
        supportTickets: [ticket, ...prev.supportTickets],
      }));
      showToast(
        type === 'Complaint' ? 'Complaint Submitted' : 'Suggestion Sent',
        `Ticket ${ticket.id} has been added to Help & Support.`,
        'success'
      );
    },
    [data.profile.adminName, data.profile.phone, data.supportTickets.length, data.userEmail, showToast]
  );

  return (
    <AdminContext.Provider
      value={{
        ...data,
        toasts,
        activeModal,
        setActiveModal,
        showToast,
        dismissToast,
        login,
        logout,
        changePassword,
        startPasswordReset,
        completePasswordReset,
        updateProfile,
        createEvent,
        updateEvent,
        changeEventStatus,
        deleteEvent,
        markBookingsMessaged,
        processRefund,
        cancelPendingBooking,
        createBlog,
        updateBlog,
        deleteBlog,
        addFaqTab,
        deleteFaqTab,
        saveFaq,
        deleteFaq,
        saveTestimonial,
        deleteTestimonial,
        changeSupportStatus,
        createSupportTicket,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider');
  return ctx;
}
