'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  adminAuthApi,
  blogsApi,
  bookingsApi,
  citiesApi,
  dashboardApi,
  eventsApi,
  faqsApi,
  getAdminToken,
  hostsApi,
  leadsApi,
  mediaApi,
  metaApi,
  setAdminToken,
  supportApi,
  testimonialsApi,
} from '@/lib/api';
import {
  disconnectAdminSocket,
  getAdminSocket,
  syncAdminSocketAuth,
} from '@/lib/socket';
import {
  getFeaturedScopeCount,
  isSingleDayCategory,
  MAX_FEATURED_LIMIT,
  slugify,
} from '@/utils/formatters';

const AdminContext = createContext(null);

const EMPTY_META = {
  siteInfo: null,
  cities: [],
  categories: [],
  subcategories: {},
  subcategoryTips: {},
  tripStyles: [],
  faqTabs: [],
  blogCategories: [],
  fallbackColors: [],
  eventStatuses: [],
  paymentFilterStatuses: ['All'],
  blogStatuses: [],
  testimonialStatuses: [],
  leadStatuses: [],
  supportTypes: [],
  supportStatuses: [],
};

const EMPTY_PROFILE = {
  adminName: 'Admin',
  gender: 'Male',
  role: 'Normal Admin',
  phone: '',
  status: 'Active',
  avatarUrl: '',
  passwordLastChanged: '—',
};

function normalizeAdmin(admin) {
  if (!admin) return { userEmail: '', profile: EMPTY_PROFILE };
  return {
    userEmail: admin.email || '',
    profile: {
      adminName: admin.adminName || admin.name || 'Admin',
      gender: admin.gender || 'Male',
      role: admin.role || 'Normal Admin',
      phone: admin.phone || '',
      status: admin.status || 'Active',
      avatarUrl: admin.avatarUrl || '',
      passwordLastChanged: admin.passwordLastChanged || '—',
    },
  };
}

function normalizeEvent(ev) {
  if (!ev) return ev;
  return {
    ...ev,
    id: ev.id || ev._id,
    coverImage: ev.coverImage || ev.image || '',
    galleryImages: Array.isArray(ev.galleryImages)
      ? ev.galleryImages
          .map((img) => (typeof img === 'string' ? img : img?.url || ''))
          .filter(Boolean)
      : [],
    dayList: Array.isArray(ev.dayList) ? ev.dayList : [],
    otherInfoList: Array.isArray(ev.otherInfoList) ? ev.otherInfoList : [],
    inclusions: Array.isArray(ev.inclusions) ? ev.inclusions : [],
    exclusions: Array.isArray(ev.exclusions) ? ev.exclusions : [],
    faqs: Array.isArray(ev.faqs) ? ev.faqs : [],
    featured: Boolean(ev.featured),
  };
}

function normalizeBooking(b) {
  if (!b) return b;
  return {
    ...b,
    id: b.id || b._id,
    eventId: b.eventId || b.event?.id || '',
    customer: b.customer || b.customerName || 'Guest',
    pax: Number(b.pax || b.qty || 1),
    baseAmount: Number(b.baseAmount || 0),
    gstAmount: Number(b.gstAmount || 0),
    totalAmount: Number(b.totalAmount || 0),
    paymentId: b.paymentId || '',
    razorpayOrderId: b.razorpayOrderId || '',
    razorpayPaymentStatus: b.razorpayPaymentStatus || '',
    cancelRequest: b.cancelRequest || null,
    cancelRequestHistory: Array.isArray(b.cancelRequestHistory) ? b.cancelRequestHistory : [],
    refundDetails: b.refundDetails || null,
  };
}

function normalizeBlog(b) {
  if (!b) return b;
  return {
    ...b,
    id: b.id || b._id,
    authorName: b.authorName || 'Admin',
    coverImage: b.coverImage || '',
    fallbackColor: b.fallbackColor || '#10172A',
    status: b.status || 'Draft',
  };
}

function normalizeFaq(f) {
  if (!f) return f;
  return { ...f, id: f.id || f._id };
}

function normalizeTestimonial(t) {
  if (!t) return t;
  return {
    ...t,
    id: t.id || t._id,
    customerName: t.customerName || t.name || 'Guest',
    status: t.status || 'Published',
  };
}

function normalizeLead(l) {
  if (!l) return l;
  return {
    ...l,
    id: l.id || l._id,
    fullName: l.fullName || l.contact?.name || 'Lead',
    email: l.email || l.contact?.email || '',
    mobile: l.mobile || l.contact?.phone || '',
    budget: l.budget || l.budgetPerPerson || '',
    styles: Array.isArray(l.styles)
      ? l.styles
      : Array.isArray(l.tripStyles)
      ? l.tripStyles
      : [],
    createdAt: l.createdAt
      ? new Date(l.createdAt).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : '',
  };
}

function normalizeTicket(t) {
  if (!t) return t;
  return {
    ...t,
    id: t.id || t._id,
    customerName: t.customerName || t.name || 'User',
    email: t.email || '',
    mobile: t.mobile || t.phone || '',
    createdAt: t.createdAt
      ? new Date(t.createdAt).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : '',
  };
}

export function AdminProvider({ children }) {
  const [authReady, setAuthReady] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [resetEmail, setResetEmail] = useState('');

  const [meta, setMeta] = useState(EMPTY_META);
  const [cities, setCities] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [events, setEvents] = useState([]);
  const [hosts, setHosts] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [faqTabs, setFaqTabs] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [leads, setLeads] = useState([]);
  const [supportTickets, setSupportTickets] = useState([]);
  const [mediaItems, setMediaItems] = useState([]);

  const [toasts, setToasts] = useState([]);
  const [activeModal, setActiveModal] = useState(null);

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

  const loadAllData = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const results = await Promise.allSettled([
        metaApi.get(),
        citiesApi.list(true),
        dashboardApi.getOverview(),
        eventsApi.list(),
        hostsApi.list(),
        bookingsApi.listAdmin(),
        blogsApi.list(),
        faqsApi.list(),
        testimonialsApi.list(),
        leadsApi.list(),
        supportApi.list(),
        mediaApi.list(),
      ]);

      const [metaR, ctR, dashR, evR, hsR, bkR, blR, fqR, tsR, ldR, spR, mdR] = results;

      if (metaR.status === 'fulfilled' && metaR.value?.data) {
        setMeta({ ...EMPTY_META, ...metaR.value.data });
        if (Array.isArray(metaR.value.data.faqTabs)) {
          setFaqTabs((prev) => (prev.length ? prev : metaR.value.data.faqTabs));
        }
      }
      if (ctR.status === 'fulfilled' && Array.isArray(ctR.value?.data)) {
        setCities(ctR.value.data);
      } else if (metaR.status === 'fulfilled' && Array.isArray(metaR.value?.data?.cities)) {
        const cMap = metaR.value.data.cityToState || {};
        setCities(
          metaR.value.data.cities.map((name) => ({
            id: name,
            name,
            state: cMap[name] || '',
            active: true,
          }))
        );
      }
      if (dashR.status === 'fulfilled' && dashR.value?.data) {
        setDashboard(dashR.value.data);
      }
      if (evR.status === 'fulfilled' && Array.isArray(evR.value?.data)) {
        setEvents(evR.value.data.map(normalizeEvent));
      }
      if (hsR.status === 'fulfilled' && Array.isArray(hsR.value?.data)) {
        setHosts(hsR.value.data.map((h) => ({ ...h, id: h.id || h._id })));
      }
      if (bkR.status === 'fulfilled' && Array.isArray(bkR.value?.data)) {
        setBookings(bkR.value.data.map(normalizeBooking));
      }
      if (blR.status === 'fulfilled' && Array.isArray(blR.value?.data)) {
        setBlogs(blR.value.data.map(normalizeBlog));
      }
      if (fqR.status === 'fulfilled' && fqR.value) {
        if (Array.isArray(fqR.value.tabs) && fqR.value.tabs.length) {
          setFaqTabs(fqR.value.tabs);
        }
        if (Array.isArray(fqR.value.data)) {
          setFaqs(fqR.value.data.map(normalizeFaq));
        }
      }
      if (tsR.status === 'fulfilled' && Array.isArray(tsR.value?.data)) {
        setTestimonials(tsR.value.data.map(normalizeTestimonial));
      }
      if (ldR.status === 'fulfilled' && Array.isArray(ldR.value?.data)) {
        setLeads(ldR.value.data.map(normalizeLead));
      }
      if (spR.status === 'fulfilled' && Array.isArray(spR.value?.data)) {
        setSupportTickets(spR.value.data.map(normalizeTicket));
      }
      if (mdR.status === 'fulfilled' && Array.isArray(mdR.value?.data)) {
        setMediaItems(mdR.value.data);
      }
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  // Restore session on mount
  useEffect(() => {
    let active = true;
    async function hydrate() {
      const token = getAdminToken();
      if (!token) {
        if (active) setAuthReady(true);
        return;
      }
      try {
        const res = await adminAuthApi.me();
        if (!active) return;
        const normalized = normalizeAdmin(res?.admin);
        setUserEmail(normalized.userEmail);
        setProfile(normalized.profile);
        setIsAuthenticated(true);
        await loadAllData();
      } catch {
        setAdminToken(null);
        if (active) setIsAuthenticated(false);
      } finally {
        if (active) setAuthReady(true);
      }
    }
    hydrate();
    return () => {
      active = false;
    };
  }, [loadAllData]);

  // Real-time Socket.IO sync for authenticated CMS admin
  useEffect(() => {
    if (!isAuthenticated) return;
    const socket = getAdminSocket();
    if (!socket) return;
    syncAdminSocketAuth(getAdminToken());

    let dashTimer = null;
    const refreshDashboard = () => {
      if (dashTimer) clearTimeout(dashTimer);
      dashTimer = setTimeout(() => {
        dashboardApi
          .getOverview()
          .then((res) => {
            if (res?.data) setDashboard(res.data);
          })
          .catch(() => {});
      }, 300);
    };

    const upsertById = (prev, item) => {
      if (!item || !item.id) return prev;
      const idx = prev.findIndex((x) => x.id === item.id);
      if (idx === -1) return [item, ...prev];
      const next = [...prev];
      next[idx] = { ...next[idx], ...item };
      return next;
    };

    const onEventCreated = (raw) => {
      const ev = normalizeEvent(raw);
      setEvents((prev) => upsertById(prev, ev));
    };
    const onEventUpdated = (raw) => {
      const ev = normalizeEvent(raw);
      setEvents((prev) => upsertById(prev, ev));
    };
    const onEventDeleted = ({ id } = {}) => {
      if (!id) return;
      setEvents((prev) => prev.filter((e) => e.id !== id));
    };

    const onHostCreated = (raw) => {
      const h = { ...raw, id: raw.id || raw._id };
      setHosts((prev) => upsertById(prev, h));
    };
    const onHostUpdated = (raw) => {
      const h = { ...raw, id: raw.id || raw._id };
      setHosts((prev) => upsertById(prev, h));
      if (h.name) {
        setEvents((prev) =>
          prev.map((ev) => (ev.hostId === h.id ? { ...ev, hostName: h.name } : ev))
        );
      }
    };
    const onHostDeleted = ({ id } = {}) => {
      if (!id) return;
      setHosts((prev) => prev.filter((h) => h.id !== id));
      setEvents((prev) =>
        prev.map((ev) => (ev.hostId === id ? { ...ev, host: null, hostId: '', hostName: '' } : ev))
      );
    };

    const onCityCreated = (raw) => {
      const c = { ...raw, id: raw.id || raw._id };
      setCities((prev) => upsertById(prev, c));
    };
    const onCityUpdated = (raw) => {
      const c = { ...raw, id: raw.id || raw._id };
      setCities((prev) => upsertById(prev, c));
    };
    const onCityDeleted = ({ id, name } = {}) => {
      setCities((prev) => prev.filter((c) => c.id !== id && c.name !== name));
    };

    const onBookingCreated = (raw) => {
      const b = normalizeBooking(raw);
      setBookings((prev) => {
        const existed = prev.some((x) => x.id === b.id);
        if (!existed) {
          showToast('New Booking!', `${b.customer} booked ${b.eventTitle} (${b.pax} pax).`, 'success');
        }
        return upsertById(prev, b);
      });
    };
    const onBookingUpdated = (raw) => {
      const b = normalizeBooking(raw);
      setBookings((prev) => upsertById(prev, b));
      if (b.status === 'Cancellation Requested') {
        showToast('Cancellation Request', `${b.id} (${b.customer}) requested cancellation.`, 'warning');
      }
    };
    const onBookingDeleted = ({ id } = {}) => {
      if (!id) return;
      setBookings((prev) => prev.filter((b) => b.id !== id));
    };
    const onBookingMessaged = ({ bookingIds = [], sentAt, field } = {}) => {
      if (!bookingIds.length || !field) return;
      setBookings((prev) =>
        prev.map((b) => (bookingIds.includes(b.id) ? { ...b, [field]: sentAt } : b))
      );
    };

    const onBlogCreated = (raw) => setBlogs((prev) => upsertById(prev, normalizeBlog(raw)));
    const onBlogUpdated = (raw) => setBlogs((prev) => upsertById(prev, normalizeBlog(raw)));
    const onBlogDeleted = ({ id } = {}) => {
      if (!id) return;
      setBlogs((prev) => prev.filter((b) => b.id !== id));
    };

    const onFaqUpdated = () => {
      faqsApi
        .list()
        .then((res) => {
          if (Array.isArray(res?.tabs)) setFaqTabs(res.tabs);
          if (Array.isArray(res?.data)) setFaqs(res.data.map(normalizeFaq));
        })
        .catch(() => {});
    };

    const onTestimonialCreated = (raw) =>
      setTestimonials((prev) => upsertById(prev, normalizeTestimonial(raw)));
    const onTestimonialUpdated = (raw) =>
      setTestimonials((prev) => upsertById(prev, normalizeTestimonial(raw)));
    const onTestimonialDeleted = ({ id } = {}) => {
      if (!id) return;
      setTestimonials((prev) => prev.filter((t) => t.id !== id));
    };

    const onLeadCreated = (raw) => {
      const l = normalizeLead(raw);
      setLeads((prev) => {
        const existed = prev.some((x) => x.id === l.id);
        if (!existed) {
          showToast('New Custom Trip Lead', `${l.fullName} → ${l.destination} (${l.travellers} pax).`, 'info');
        }
        return upsertById(prev, l);
      });
    };
    const onLeadUpdated = (raw) => setLeads((prev) => upsertById(prev, normalizeLead(raw)));
    const onLeadDeleted = ({ id } = {}) => {
      if (!id) return;
      setLeads((prev) => prev.filter((l) => l.id !== id));
    };

    const onSupportCreated = (raw) => {
      const t = normalizeTicket(raw);
      setSupportTickets((prev) => {
        const existed = prev.some((x) => x.id === t.id);
        if (!existed) {
          showToast('New Support Ticket', `${t.id}: ${t.subject}`, 'info');
        }
        return upsertById(prev, t);
      });
    };
    const onSupportUpdated = (raw) =>
      setSupportTickets((prev) => upsertById(prev, normalizeTicket(raw)));
    const onSupportDeleted = ({ id } = {}) => {
      if (!id) return;
      setSupportTickets((prev) => prev.filter((t) => t.id !== id));
    };

    const onMediaCreated = (raw) => {
      if (!raw?.id) return;
      setMediaItems((prev) => upsertById(prev, raw));
    };
    const onMediaDeleted = ({ id, publicId } = {}) => {
      setMediaItems((prev) =>
        prev.filter((m) => (id ? m.id !== id : true) && (publicId ? m.publicId !== publicId : true))
      );
    };

    socket.on('event:created', onEventCreated);
    socket.on('event:updated', onEventUpdated);
    socket.on('event:deleted', onEventDeleted);
    socket.on('host:created', onHostCreated);
    socket.on('host:updated', onHostUpdated);
    socket.on('host:deleted', onHostDeleted);
    socket.on('city:created', onCityCreated);
    socket.on('city:updated', onCityUpdated);
    socket.on('city:deleted', onCityDeleted);
    socket.on('booking:created', onBookingCreated);
    socket.on('booking:updated', onBookingUpdated);
    socket.on('booking:deleted', onBookingDeleted);
    socket.on('booking:messaged', onBookingMessaged);
    socket.on('blog:created', onBlogCreated);
    socket.on('blog:updated', onBlogUpdated);
    socket.on('blog:deleted', onBlogDeleted);
    socket.on('faq:updated', onFaqUpdated);
    socket.on('faqTab:updated', onFaqUpdated);
    socket.on('testimonial:created', onTestimonialCreated);
    socket.on('testimonial:updated', onTestimonialUpdated);
    socket.on('testimonial:deleted', onTestimonialDeleted);
    socket.on('lead:created', onLeadCreated);
    socket.on('lead:updated', onLeadUpdated);
    socket.on('lead:deleted', onLeadDeleted);
    socket.on('support:created', onSupportCreated);
    socket.on('support:updated', onSupportUpdated);
    socket.on('support:deleted', onSupportDeleted);
    socket.on('media:created', onMediaCreated);
    socket.on('media:deleted', onMediaDeleted);
    socket.on('dashboard:refresh', refreshDashboard);

    return () => {
      if (dashTimer) clearTimeout(dashTimer);
      socket.off('event:created', onEventCreated);
      socket.off('event:updated', onEventUpdated);
      socket.off('event:deleted', onEventDeleted);
      socket.off('host:created', onHostCreated);
      socket.off('host:updated', onHostUpdated);
      socket.off('host:deleted', onHostDeleted);
      socket.off('city:created', onCityCreated);
      socket.off('city:updated', onCityUpdated);
      socket.off('city:deleted', onCityDeleted);
      socket.off('booking:created', onBookingCreated);
      socket.off('booking:updated', onBookingUpdated);
      socket.off('booking:deleted', onBookingDeleted);
      socket.off('booking:messaged', onBookingMessaged);
      socket.off('blog:created', onBlogCreated);
      socket.off('blog:updated', onBlogUpdated);
      socket.off('blog:deleted', onBlogDeleted);
      socket.off('faq:updated', onFaqUpdated);
      socket.off('faqTab:updated', onFaqUpdated);
      socket.off('testimonial:created', onTestimonialCreated);
      socket.off('testimonial:updated', onTestimonialUpdated);
      socket.off('testimonial:deleted', onTestimonialDeleted);
      socket.off('lead:created', onLeadCreated);
      socket.off('lead:updated', onLeadUpdated);
      socket.off('lead:deleted', onLeadDeleted);
      socket.off('support:created', onSupportCreated);
      socket.off('support:updated', onSupportUpdated);
      socket.off('support:deleted', onSupportDeleted);
      socket.off('media:created', onMediaCreated);
      socket.off('media:deleted', onMediaDeleted);
      socket.off('dashboard:refresh', refreshDashboard);
    };
  }, [isAuthenticated, showToast]);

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
    async (email, password) => {
      try {
        const res = await adminAuthApi.login(email, password);
        if (res?.token) {
          setAdminToken(res.token);
          syncAdminSocketAuth(res.token);
        }
        const normalized = normalizeAdmin(res?.admin);
        setUserEmail(normalized.userEmail || email);
        setProfile(normalized.profile);
        setIsAuthenticated(true);
        showToast('Welcome Back', res?.message || `Signed in as ${email}.`, 'success');
        await loadAllData();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message || 'Sign in failed.' };
      }
    },
    [loadAllData, showToast]
  );

  const logout = useCallback(async () => {
    try {
      await adminAuthApi.logout();
    } catch {}
    setAdminToken(null);
    disconnectAdminSocket();
    setIsAuthenticated(false);
    setUserEmail('');
    setProfile(EMPTY_PROFILE);
    setEvents([]);
    setBookings([]);
    setBlogs([]);
    setFaqs([]);
    setTestimonials([]);
    setLeads([]);
    setSupportTickets([]);
    setDashboard(null);
    setActiveModal(null);
    showToast('Signed Out', 'You have been logged out of YatraCore Admin.', 'info');
  }, [showToast]);

  const changePassword = useCallback(
    async (currentPassword, newPassword, confirmPassword) => {
      try {
        const res = await adminAuthApi.changePassword(
          currentPassword,
          newPassword,
          confirmPassword
        );
        if (res?.passwordLastChanged) {
          setProfile((prev) => ({
            ...prev,
            passwordLastChanged: res.passwordLastChanged,
          }));
        }
        setActiveModal(null);
        showToast(
          'Password Changed',
          res?.message || 'Your admin password has been updated successfully.',
          'success'
        );
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message || 'Password update failed.' };
      }
    },
    [showToast]
  );

  const startPasswordReset = useCallback(
    async (email) => {
      try {
        const res = await adminAuthApi.forgotPassword(email);
        setResetEmail(email);
        showToast(
          'Reset Code Sent',
          res?.devOtpPreview
            ? `Dev OTP: ${res.devOtpPreview}`
            : res?.message || `Reset code requested for ${email}.`,
          'info'
        );
        return { ok: true, devOtpPreview: res?.devOtpPreview };
      } catch (err) {
        showToast('Reset Failed', err.message, 'error');
        return { ok: false, error: err.message };
      }
    },
    [showToast]
  );

  const completePasswordReset = useCallback(
    async (email, otp, newPassword) => {
      try {
        const res = await adminAuthApi.resetPassword(email, otp, newPassword);
        setActiveModal(null);
        showToast(
          'Password Updated',
          res?.message || 'Please sign in with your new password.',
          'success'
        );
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message || 'Failed to reset password.' };
      }
    },
    [showToast]
  );

  // Profile Actions
  const updateProfile = useCallback(
    async (updates, avatarFile = null) => {
      try {
        let res;
        if (avatarFile) {
          const fd = new FormData();
          if (updates.adminName) fd.append('adminName', updates.adminName);
          if (updates.gender) fd.append('gender', updates.gender);
          if (updates.phone) fd.append('phone', updates.phone);
          fd.append('avatar', avatarFile);
          res = await adminAuthApi.updateProfile(fd, true);
        } else {
          res = await adminAuthApi.updateProfile(updates, false);
        }
        const normalized = normalizeAdmin(res?.admin);
        setUserEmail(normalized.userEmail || userEmail);
        setProfile(normalized.profile);
        showToast('Profile Saved', res?.message || 'Your details have been updated.', 'success');
        return { ok: true };
      } catch (err) {
        showToast('Update Failed', err.message, 'error');
        return { ok: false, error: err.message };
      }
    },
    [showToast, userEmail]
  );

  // Media Uploads (Cloudinary)
  const uploadImage = useCallback(
    async (file, opts = {}) => {
      try {
        const res = await mediaApi.uploadImage(file, opts);
        if (res?.data) {
          setMediaItems((prev) => [res.data, ...prev]);
        }
        return res?.data || null;
      } catch (err) {
        showToast('Upload Failed', err.message, 'error');
        throw err;
      }
    },
    [showToast]
  );

  const uploadImages = useCallback(
    async (files, folder = 'events') => {
      try {
        const res = await mediaApi.uploadImages(files, folder);
        if (Array.isArray(res?.data)) {
          setMediaItems((prev) => [...res.data, ...prev]);
        }
        return res?.data || [];
      } catch (err) {
        showToast('Upload Failed', err.message, 'error');
        throw err;
      }
    },
    [showToast]
  );

  // Event Actions
  const syncMetaCities = useCallback((nextList) => {
    const active = nextList.filter((c) => c.active !== false);
    const activeNames = active.map((c) => c.name);
    const cityToState = {};
    active.forEach((c) => {
      cityToState[c.name] = c.state || '';
    });
    setMeta((prev) => ({
      ...prev,
      cities: activeNames,
      cityToState: { ...(prev.cityToState || {}), ...cityToState },
    }));
  }, []);

  const createCity = useCallback(
    async (payload) => {
      try {
        const res = await citiesApi.create(payload);
        const created = res?.data;
        if (created) {
          setCities((prev) => {
            const next = [...prev, created];
            syncMetaCities(next);
            return next;
          });
        }
        showToast('City Added', `"${payload.name}" is now available in dropdowns.`, 'success');
        return true;
      } catch (err) {
        showToast('Add City Failed', err.message, 'error');
        return false;
      }
    },
    [showToast, syncMetaCities]
  );

  const updateCity = useCallback(
    async (cityId, payload) => {
      try {
        const res = await citiesApi.update(cityId, payload);
        const updated = res?.data;
        setCities((prev) => {
          const next = prev.map((c) =>
            (c.id || c._id) === cityId ? updated || { ...c, ...payload } : c
          );
          syncMetaCities(next);
          return next;
        });
        showToast('City Updated', `"${updated?.name || payload.name || 'City'}" updated.`, 'success');
        return true;
      } catch (err) {
        showToast('Update City Failed', err.message, 'error');
        return false;
      }
    },
    [showToast, syncMetaCities]
  );

  const deleteCity = useCallback(
    async (cityId) => {
      const target = cities.find((c) => (c.id || c._id) === cityId);
      if (target) {
        const normName = String(target.name || '').trim().toLowerCase();
        const activeCount = events.filter((ev) => {
          if (!['Live', 'Sold Out'].includes(ev.status)) return false;
          const evCity = String(ev.city || '').trim().toLowerCase();
          const evDep = String(ev.departureCity || '').trim().toLowerCase();
          return evCity === normName || evDep === normName;
        }).length;
        if (activeCount > 0) {
          showToast(
            'Cannot Delete City',
            `"${target.name}" has ${activeCount} active event${activeCount === 1 ? '' : 's'} running. Close or reassign them first.`,
            'warning'
          );
          return false;
        }
      }
      try {
        await citiesApi.remove(cityId);
        setCities((prev) => {
          const next = prev.filter((c) => (c.id || c._id) !== cityId);
          syncMetaCities(next);
          return next;
        });
        showToast('City Removed', `"${target?.name || 'City'}" removed from dropdowns.`, 'info');
        return true;
      } catch (err) {
        showToast('Delete City Failed', err.message, 'error');
        return false;
      }
    },
    [cities, events, showToast, syncMetaCities]
  );

  const createEvent = useCallback(
    async (eventData) => {
      try {
        const res = await eventsApi.create(eventData);
        const created = normalizeEvent(res?.data);
        if (created) setEvents((prev) => [created, ...prev]);
        showToast(
          'Event Created as Draft',
          `"${eventData.title}" saved to database.`,
          'success'
        );
        return created?.id || null;
      } catch (err) {
        showToast('Create Failed', err.message, 'error');
        return null;
      }
    },
    [showToast]
  );

  const updateEvent = useCallback(
    async (eventId, eventData) => {
      try {
        const res = await eventsApi.update(eventId, eventData);
        const updated = normalizeEvent(res?.data);
        if (updated) {
          setEvents((prev) => prev.map((e) => (e.id === eventId ? updated : e)));
        }
        showToast('Event Updated', `"${eventData.title}" changes saved.`, 'success');
        return true;
      } catch (err) {
        showToast('Update Failed', err.message, 'error');
        return false;
      }
    },
    [showToast]
  );

  const toggleEventFeatured = useCallback(
    async (eventId, nextFeatured) => {
      const target = events.find((e) => e.id === eventId);
      if (!target) return false;
      const desired = typeof nextFeatured === 'boolean' ? nextFeatured : !target.featured;
      if (target.featured === desired) return true;

      if (desired) {
        const targetCity = target.city || target.departureCity || '';
        const cityScoped = isSingleDayCategory(target.category) && Boolean(targetCity.trim());
        const featuredInScope = getFeaturedScopeCount(
          events,
          target.category,
          targetCity,
          target.id
        );
        if (featuredInScope >= MAX_FEATURED_LIMIT) {
          const scopeLabel = cityScoped
            ? `${target.category} (${targetCity})`
            : target.category;
          showToast(
            'Featured Limit Reached',
            `Maximum ${MAX_FEATURED_LIMIT} events can be featured in ${scopeLabel}. Unfeature one first.`,
            'warning'
          );
          return false;
        }
      }

      try {
        let res;
        try {
          res = await eventsApi.changeFeatured(eventId, desired);
        } catch (err) {
          if (err?.status === 404 || /404|not found|route/i.test(err?.message || '')) {
            res = await eventsApi.update(eventId, { featured: desired });
          } else {
            throw err;
          }
        }
        const updated = normalizeEvent(res?.data);
        setEvents((prev) =>
          prev.map((e) => (e.id === eventId ? updated || { ...e, featured: desired } : e))
        );
        showToast(
          desired ? 'Marked as Featured' : 'Removed from Featured',
          desired
            ? `"${target.title}" is now featured in ${target.category}.`
            : `"${target.title}" is no longer featured.`,
          desired ? 'success' : 'info'
        );
        return true;
      } catch (err) {
        showToast('Featured Update Failed', err.message, 'error');
        return false;
      }
    },
    [events, showToast]
  );

  const changeEventStatus = useCallback(
    async (eventId, newStatus) => {
      const target = events.find((e) => e.id === eventId);
      if (!target || target.status === newStatus) return;
      if (target.status === 'Closed') {
        showToast(
          'Closed Event Locked',
          `"${target.title}" is closed. Its status cannot be changed.`,
          'warning'
        );
        return;
      }
      try {
        const res = await eventsApi.changeStatus(eventId, newStatus);
        const updated = normalizeEvent(res?.data);
        setEvents((prev) =>
          prev.map((e) => (e.id === eventId ? updated || { ...e, status: newStatus } : e))
        );
        showToast(
          'Status Updated',
          `"${target.title}" is now marked as ${newStatus}.`,
          newStatus === 'Live' ? 'success' : 'info'
        );
      } catch (err) {
        showToast('Status Update Failed', err.message, 'error');
      }
    },
    [events, showToast]
  );

  const deleteEvent = useCallback(
    async (eventId) => {
      const target = events.find((e) => e.id === eventId);
      try {
        await eventsApi.remove(eventId);
        setEvents((prev) => prev.filter((e) => e.id !== eventId));
        showToast('Event Deleted', `"${target ? target.title : 'Event'}" was removed.`, 'error');
        return true;
      } catch (err) {
        showToast('Delete Failed', err.message, 'error');
        return false;
      }
    },
    [events, showToast]
  );

  // Booking & Messaging Actions
  const markBookingsMessaged = useCallback(
    async (bookingIds, channel, { subject = '', message = '' } = {}) => {
      try {
        const res = await bookingsApi.bulkMessage({ bookingIds, channel, subject, message });
        const bkRes = await bookingsApi.listAdmin();
        if (Array.isArray(bkRes?.data)) setBookings(bkRes.data.map(normalizeBooking));
        showToast(
          channel === 'whatsapp' ? 'WhatsApp Sent!' : 'Email Sent!',
          res?.message || `Delivered to ${bookingIds.length} recipient(s).`,
          'success'
        );
      } catch (err) {
        showToast('Message Failed', err.message, 'error');
      }
    },
    [showToast]
  );

  const processRefund = useCallback(
    async (bookingId, options = {}) => {
      const b = bookings.find((x) => x.id === bookingId);
      if (!b) return { ok: false };
      const refundAmount =
        options.amount !== undefined && options.amount !== null && options.amount !== ''
          ? Number(options.amount)
          : b.totalAmount;
      try {
        const res = await bookingsApi.refund(bookingId, {
          amount: refundAmount,
          note: options.note || (refundAmount > 0 ? 'Approved refund' : 'Cancelled under non-refundable policy'),
          speed: options.speed || 'normal',
          mode: options.mode || 'full',
          usePolicy: Boolean(options.usePolicy),
        });
        const updated = normalizeBooking(res?.data);
        setBookings((prev) =>
          prev.map((x) =>
            x.id === bookingId
              ? updated || {
                  ...x,
                  status: refundAmount > 0 ? 'Refunded' : 'Cancelled',
                  eventCancelled: true,
                }
              : x
          )
        );
        // Refresh events so seatsLeft stays in sync
        const evRes = await eventsApi.list();
        if (Array.isArray(evRes?.data)) setEvents(evRes.data.map(normalizeEvent));
        showToast(
          refundAmount > 0 ? 'Refund Issued via Razorpay' : 'Booking Cancelled',
          res?.message || 'Refund processed.',
          'warning'
        );
        return { ok: true, data: updated };
      } catch (err) {
        showToast('Refund Failed', err.message, 'error');
        return { ok: false, error: err.message };
      }
    },
    [bookings, showToast]
  );

  const rejectCancelRequest = useCallback(
    async (bookingId, { reason = '', note = '' } = {}) => {
      const cleanReason = String(reason || note || '').trim();
      if (!cleanReason) {
        showToast('Reason Required', 'Please provide a reason for rejecting this cancellation.', 'warning');
        return { ok: false, error: 'Reason is required.' };
      }
      try {
        const res = await bookingsApi.rejectCancelRequest(bookingId, {
          reason: cleanReason,
          note: String(note || '').trim(),
        });
        const updated = normalizeBooking(res?.data);
        setBookings((prev) =>
          prev.map((x) => (x.id === bookingId ? updated || x : x))
        );
        showToast(
          'Cancellation Rejected',
          res?.message || `Cancellation request for ${bookingId} was rejected and recorded.`,
          'info'
        );
        return { ok: true, data: updated };
      } catch (err) {
        showToast('Rejection Failed', err.message, 'error');
        return { ok: false, error: err.message };
      }
    },
    [showToast]
  );

  const cancelPendingBooking = useCallback(
    async (bookingId) => {
      try {
        await bookingsApi.remove(bookingId);
        setBookings((prev) => prev.filter((x) => x.id !== bookingId));
        showToast('Booking Cancelled', `Unpaid booking ${bookingId} was removed.`, 'info');
      } catch (err) {
        showToast('Cancel Failed', err.message, 'error');
      }
    },
    [showToast]
  );

  const exportBookingsCsv = useCallback(async () => {
    try {
      await bookingsApi.exportCsv();
      showToast('CSV Exported', 'yatracore_payment_records.csv downloaded.', 'success');
    } catch (err) {
      showToast('Export Failed', err.message, 'error');
    }
  }, [showToast]);

  // Blog Actions
  const createBlog = useCallback(
    async (blogData) => {
      try {
        const payload = {
          ...blogData,
          slug: blogData.slug ? slugify(blogData.slug) : slugify(blogData.title),
        };
        const res = await blogsApi.create(payload);
        const created = normalizeBlog(res?.data);
        if (created) setBlogs((prev) => [created, ...prev]);
        showToast('Blog Saved', `Article saved as ${blogData.status}.`, 'success');
        return created?.id || null;
      } catch (err) {
        showToast('Save Failed', err.message, 'error');
        return null;
      }
    },
    [showToast]
  );

  const updateBlog = useCallback(
    async (blogId, blogData) => {
      try {
        const res = await blogsApi.update(blogId, blogData);
        const updated = normalizeBlog(res?.data);
        if (updated) {
          setBlogs((prev) => prev.map((b) => (b.id === blogId ? updated : b)));
        }
        showToast('Blog Saved', `Article saved as ${blogData.status}.`, 'success');
        return true;
      } catch (err) {
        showToast('Update Failed', err.message, 'error');
        return false;
      }
    },
    [showToast]
  );

  const deleteBlog = useCallback(
    async (blogId) => {
      try {
        await blogsApi.remove(blogId);
        setBlogs((prev) => prev.filter((b) => b.id !== blogId));
        showToast('Post Deleted', 'The blog article was removed.', 'error');
        return true;
      } catch (err) {
        showToast('Delete Failed', err.message, 'error');
        return false;
      }
    },
    [showToast]
  );

  // FAQ Actions
  const addFaqTab = useCallback(
    async (name) => {
      const clean = name.trim();
      if (!clean) return;
      try {
        await faqsApi.addTab(clean);
        setFaqTabs((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
        showToast(
          'Tab Added (Unpublished)',
          `"${clean}" won't publish until you add at least 1 FAQ.`,
          'info'
        );
      } catch (err) {
        showToast('Failed to Add Tab', err.message, 'error');
      }
    },
    [showToast]
  );

  const deleteFaqTab = useCallback(
    async (tabName) => {
      const hasFaqs = faqs.some((f) => f.tab === tabName);
      if (faqTabs.length <= 1 || hasFaqs) {
        showToast(
          'Cannot Delete',
          hasFaqs
            ? 'Remove all FAQs from this category before deleting it.'
            : 'At least one category tab is required.',
          'error'
        );
        return false;
      }
      try {
        await faqsApi.deleteTab(tabName);
        setFaqTabs((prev) => prev.filter((t) => t !== tabName));
        showToast('Tab Removed', `"${tabName}" tab was deleted.`, 'info');
        return true;
      } catch (err) {
        showToast('Delete Failed', err.message, 'error');
        return false;
      }
    },
    [faqs, faqTabs.length, showToast]
  );

  const saveFaq = useCallback(
    async (faqId, { tab, q, a }) => {
      const wasEmpty = !faqs.some((f) => f.tab === tab);
      try {
        if (faqId) {
          const res = await faqsApi.update(faqId, { tab, q, a });
          const updated = normalizeFaq(res?.data);
          setFaqs((prev) => prev.map((f) => (f.id === faqId ? updated || { ...f, tab, q, a } : f)));
        } else {
          const res = await faqsApi.create({ tab, q, a });
          const created = normalizeFaq(res?.data);
          if (created) setFaqs((prev) => [created, ...prev]);
        }
        showToast(
          'FAQ Saved',
          wasEmpty ? `"${tab}" is now published with your first FAQ.` : `Saved under "${tab}".`,
          'success'
        );
      } catch (err) {
        showToast('Save Failed', err.message, 'error');
      }
    },
    [faqs, showToast]
  );

  const deleteFaq = useCallback(
    async (faqId) => {
      try {
        await faqsApi.remove(faqId);
        setFaqs((prev) => prev.filter((f) => f.id !== faqId));
        showToast('FAQ Deleted', 'Question & answer removed.', 'info');
      } catch (err) {
        showToast('Delete Failed', err.message, 'error');
      }
    },
    [showToast]
  );

  // Host Actions
  const saveHost = useCallback(
    async (id, payload) => {
      try {
        if (id) {
          const res = await hostsApi.update(id, payload);
          const updated = { ...(res?.data || payload), id: res?.data?.id || res?.data?._id || id };
          setHosts((prev) => prev.map((h) => (h.id === id ? updated : h)));
          setEvents((prev) =>
            prev.map((ev) => (ev.hostId === id ? { ...ev, hostName: updated.name } : ev))
          );
          showToast('Host Updated', `"${updated.name}" saved.`, 'success');
        } else {
          const res = await hostsApi.create(payload);
          const created = { ...(res?.data || payload), id: res?.data?.id || res?.data?._id };
          setHosts((prev) => [created, ...prev]);
          showToast('Host Added', `"${created.name}" is now available in Create Event.`, 'success');
        }
        return true;
      } catch (err) {
        showToast('Save Failed', err.message, 'error');
        return false;
      }
    },
    [showToast]
  );

  const deleteHost = useCallback(
    async (id) => {
      const target = hosts.find((h) => h.id === id);
      try {
        await hostsApi.remove(id);
        setHosts((prev) => prev.filter((h) => h.id !== id));
        setEvents((prev) =>
          prev.map((ev) =>
            ev.hostId === id ? { ...ev, host: null, hostId: '', hostName: '' } : ev
          )
        );
        showToast('Host Removed', `"${target?.name || 'Host'}" was deleted.`, 'info');
      } catch (err) {
        showToast('Delete Failed', err.message, 'error');
      }
    },
    [hosts, showToast]
  );

  // Testimonial Actions
  const saveTestimonial = useCallback(
    async (id, record) => {
      try {
        if (id) {
          const res = await testimonialsApi.update(id, record);
          const updated = normalizeTestimonial(res?.data);
          setTestimonials((prev) =>
            prev.map((t) => (t.id === id ? updated || { ...t, ...record } : t))
          );
        } else {
          const res = await testimonialsApi.create(record);
          const created = normalizeTestimonial(res?.data);
          if (created) setTestimonials((prev) => [created, ...prev]);
        }
        showToast(
          'Testimonial Saved',
          `Linked to ${record.eventTitle} (${record.location}).`,
          'success'
        );
      } catch (err) {
        showToast('Save Failed', err.message, 'error');
      }
    },
    [showToast]
  );

  const deleteTestimonial = useCallback(
    async (id) => {
      try {
        await testimonialsApi.remove(id);
        setTestimonials((prev) => prev.filter((t) => t.id !== id));
        showToast('Testimonial Deleted', 'Customer review removed.', 'info');
      } catch (err) {
        showToast('Delete Failed', err.message, 'error');
      }
    },
    [showToast]
  );

  // Lead Actions
  const messageLead = useCallback(
    async (leadId, { channel, subject = '', message = '' }) => {
      try {
        const res = await leadsApi.sendMessage(leadId, { channel, subject, message });
        showToast(
          channel === 'whatsapp' ? 'WhatsApp Sent!' : 'Email Sent!',
          res?.message || 'Lead message logged.',
          'success'
        );
      } catch (err) {
        showToast('Message Failed', err.message, 'error');
      }
    },
    [showToast]
  );

  // Support Ticket Actions
  const changeSupportStatus = useCallback(
    async (ticketId, newStatus) => {
      try {
        const res = await supportApi.updateStatus(ticketId, newStatus);
        const updated = normalizeTicket(res?.data);
        setSupportTickets((prev) =>
          prev.map((t) =>
            t.id === ticketId ? updated || { ...t, status: newStatus } : t
          )
        );
        showToast(
          'Status Updated',
          `${ticketId} marked as ${newStatus}.`,
          newStatus === 'Resolved' ? 'success' : 'info'
        );
      } catch (err) {
        showToast('Update Failed', err.message, 'error');
      }
    },
    [showToast]
  );

  const createSupportTicket = useCallback(
    async ({ type, subject, details }) => {
      try {
        const res = await supportApi.create({
          type,
          subject,
          details,
          customerName: profile.adminName || 'Admin User',
          email: userEmail,
          mobile: profile.phone || '',
        });
        const created = normalizeTicket(res?.data);
        if (created) setSupportTickets((prev) => [created, ...prev]);
        showToast(
          type === 'Complaint' ? 'Complaint Submitted' : 'Suggestion Sent',
          `Ticket ${created?.id || ''} has been added to Help & Support.`,
          'success'
        );
      } catch (err) {
        showToast('Submit Failed', err.message, 'error');
      }
    },
    [profile.adminName, profile.phone, showToast, userEmail]
  );

  return (
    <AdminContext.Provider
      value={{
        authReady,
        isAuthenticated,
        isLoadingData,
        userEmail,
        profile,
        resetEmail,
        meta,
        cities,
        dashboard,
        events,
        hosts,
        bookings,
        blogs,
        faqTabs,
        faqs,
        testimonials,
        leads,
        supportTickets,
        mediaItems,
        toasts,
        activeModal,
        setActiveModal,
        showToast,
        dismissToast,
        refreshData: loadAllData,
        login,
        logout,
        changePassword,
        startPasswordReset,
        completePasswordReset,
        updateProfile,
        uploadImage,
        uploadImages,
        createEvent,
        updateEvent,
        createCity,
        updateCity,
        deleteCity,
        changeEventStatus,
        toggleEventFeatured,
        deleteEvent,
        markBookingsMessaged,
        processRefund,
        rejectCancelRequest,
        cancelPendingBooking,
        exportBookingsCsv,
        createBlog,
        updateBlog,
        deleteBlog,
        addFaqTab,
        deleteFaqTab,
        saveFaq,
        deleteFaq,
        saveTestimonial,
        deleteTestimonial,
        saveHost,
        deleteHost,
        messageLead,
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
