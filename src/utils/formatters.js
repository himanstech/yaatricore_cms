export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

export const calcGst = (base) => Math.round(Number(base || 0) * 0.05);

export const calcTotal = (base) => Number(base || 0) + calcGst(base);

export const isSingleDayCategory = (cat) =>
  cat === 'Group Experiences' || cat === 'Things to Do';

const CATEGORY_LABELS = {
  'Group Trips': 'Trips',
  'Group Experiences': 'Experiences',
  'Things to Do': 'Activities',
};

export function getCategoryLabel(cat) {
  return CATEGORY_LABELS[cat] || cat || '';
}

export const MAX_FEATURED_LIMIT = 8;

export function getFeaturedScopeCount(events, category, city, excludeId = null) {
  const cityScoped = isSingleDayCategory(category);
  const normCity = String(city || '').trim().toLowerCase();
  return (events || []).filter((e) => {
    if (!e?.featured) return false;
    if (excludeId && e.id === excludeId) return false;
    if (e.category !== category) return false;
    if (cityScoped && normCity) {
      return String(e.city || e.departureCity || '').trim().toLowerCase() === normCity;
    }
    return true;
  }).length;
}

export function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function getInitials(name) {
  const parts = String(name || 'YC')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const first = parts[0] ? parts[0][0] : 'Y';
  const second = parts[1]
    ? parts[1][0]
    : parts[0] && parts[0][1]
    ? parts[0][1]
    : 'C';
  return (first + second).toUpperCase();
}

export function fmtTimeAMPM(hhmm) {
  if (!hhmm) return '';
  const [hStr, mStr] = hhmm.split(':');
  let h = parseInt(hStr, 10);
  const m = mStr || '00';
  if (Number.isNaN(h)) return hhmm;
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${m} ${ampm}`;
}

export function fmtDate(iso) {
  if (!iso) return 'TBD';
  const d = new Date(iso + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function fmtDateRange(start, end) {
  if (!start && !end) return 'TBD';
  if (start && !end) return fmtDate(start);
  if (!start && end) return fmtDate(end);
  if (start === end) return fmtDate(start);
  return `${fmtDate(start)} – ${fmtDate(end)}`;
}

export function parseHoursMinutes(durationStr) {
  const s = String(durationStr || '').trim();
  if (!s || /\d+\s*d\b/i.test(s)) return { hours: '', minutes: '' };

  // Handle decimal hours like "2.5 Hours" / "1.5 hr" / "2.5h"
  const decMatch = s.match(/^(\d+\.\d+)\s*(?:hours?|hrs?|h)\b/i);
  if (decMatch) {
    const totalMins = Math.round(Number(decMatch[1]) * 60);
    return { hours: Math.floor(totalMins / 60), minutes: totalMins % 60 };
  }

  const hMatch = s.match(/(\d+)\s*(?:hours?|hrs?|h)\b/i);
  const mMatch = s.match(/(\d+)\s*(?:minutes?|mins?|m)\b/i);
  if (!hMatch && !mMatch) return { hours: '', minutes: '' };

  return {
    hours: hMatch ? Number(hMatch[1]) : 0,
    minutes: mMatch ? Math.min(59, Number(mMatch[1])) : 0,
  };
}

export function formatHoursMinutes(hours, minutes) {
  const hasHours = hours !== '' && hours !== null && hours !== undefined;
  const hasMins = minutes !== '' && minutes !== null && minutes !== undefined;
  if (!hasHours && !hasMins) return '';
  const h = hasHours ? Math.max(0, Math.floor(Number(hours) || 0)) : 0;
  const m = hasMins ? Math.min(59, Math.max(0, Math.floor(Number(minutes) || 0))) : 0;
  if (h === 0 && m === 0) return '';
  const parts = [];
  if (h > 0) parts.push(`${h} ${h === 1 ? 'Hour' : 'Hours'}`);
  if (m > 0) parts.push(`${m} ${m === 1 ? 'Min' : 'Mins'}`);
  return parts.join(' ');
}

export function parseDaysNights(durationStr) {
  const m = String(durationStr || '').match(/^(\d+)\s*D(?:\s*\/\s*(\d+)\s*N)?$/i);
  if (!m) return { days: '', nights: '' };
  return {
    days: Number(m[1]),
    nights: m[2] !== undefined ? Number(m[2]) : 0,
  };
}

export function formatDaysNights(days, nights) {
  const hasDays = days !== '' && days !== null && days !== undefined;
  const hasNights = nights !== '' && nights !== null && nights !== undefined;
  if (!hasDays && !hasNights) return '';
  const d = hasDays ? Math.max(0, Math.floor(Number(days) || 0)) : 0;
  const n = hasNights ? Math.max(0, Math.floor(Number(nights) || 0)) : 0;
  return n > 0 ? `${d}D / ${n}N` : `${d}D`;
}

export function getEventDurationLabel(ev) {
  if (!ev) return '';
  if (!isSingleDayCategory(ev.category)) {
    const formatted = formatDaysNights(ev.durationDays, ev.durationNights);
    if (formatted) return formatted;
  } else {
    const formattedHM = formatHoursMinutes(ev.durationHours, ev.durationMinutes);
    if (formattedHM) return formattedHM;
  }
  return ev.duration || '';
}

export function defaultEventDraft() {
  return {
    title: '',
    description: '',
    category: 'Group Trips',
    subcategory: 'Weekend Getaway',
    city: '',
    departureCity: '',
    startDate: '2027-02-20',
    endDate: '2027-02-24',
    duration: '5D / 4N',
    durationDays: 5,
    durationNights: 4,
    durationHours: '',
    durationMinutes: '',
    hostId: '',
    hostName: '',
    startTime: '18:00',
    departureTime: '18:00',
    dayList: [
      {
        title: 'Arrival & Base Camp Check-in',
        desc: 'Meet the trip leader, transfer to stay, and evening briefing.',
        activities: [
          {
            time: '06:00 PM',
            title: 'Meet trip leader & group check-in',
            desc: 'Welcome briefing, room allocation, and quick icebreaker.',
          },
        ],
      },
    ],
    inclusions: ['Stay & Accommodation', 'Breakfast & Dinner', 'Local Transfers'],
    exclusions: ['Flights / Trains', 'Personal expenses'],
    otherInfo: '',
    otherInfoList: [],
    faqs: [],
    coverImage: '',
    galleryImages: [],
    seoTitle: '',
    seoDesc: '',
    price: 12500,
    capacity: 16,
    policy: '',
  };
}

export function defaultBlogDraft(authorName = '') {
  return {
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    takeaways: '',
    table: null,
    coverImage: '',
    coverAlt: '',
    fallbackColor: '#10172A',
    authorName,
    avatarType: 'male',
    avatarUrl: '',
    status: 'Draft',
    publishDate: new Date().toISOString().slice(0, 10),
    category: 'Guides',
    focusKeyword: '',
    metaTitle: '',
    metaDesc: '',
  };
}

export function evaluateBlogSeo(post) {
  const content = String(post?.content || '');
  const words = content.trim() ? content.trim().split(/\s+/).length : 0;
  const readMin = Math.max(1, Math.ceil(words / 200));
  const kw = String(post?.focusKeyword || '')
    .trim()
    .toLowerCase();
  const mt = String(post?.metaTitle || post?.title || '').trim();
  const md = String(post?.metaDesc || post?.excerpt || '').trim();
  const checks = [
    { label: 'Meta title is 30–60 characters', pass: mt.length >= 30 && mt.length <= 60 },
    { label: 'Meta description is 120–160 characters', pass: md.length >= 120 && md.length <= 160 },
    {
      label: 'Focus keyword in title',
      pass: Boolean(kw) && String(post?.title || '').toLowerCase().includes(kw),
    },
    {
      label: 'Focus keyword in meta description',
      pass: Boolean(kw) && md.toLowerCase().includes(kw),
    },
    { label: 'Uses at least one H2 subheading', pass: /^##\s+/m.test(content) },
    { label: '600+ words of body text', pass: words >= 600 },
    {
      label: 'Links to a service page or has a call CTA',
      pass: /\[[^\]]+\]\([^)]+\)/.test(content),
    },
  ];
  return {
    words,
    readMin,
    checks,
    score: checks.filter((c) => c.pass).length,
    total: checks.length,
  };
}

export function nowTimestamp() {
  return new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function todayFormatted() {
  return new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function exportPaymentsCSV(bookings, events) {
  const headers = [
    'Booking ID',
    'Payment ID',
    'Customer',
    'Email',
    'Event',
    'Pax',
    'Base Amount',
    'GST (5%)',
    'Total Amount',
    'Method',
    'Status',
    'Date',
  ];
  const rows = bookings.map((b) => {
    const ev = events.find((e) => e.id === b.eventId);
    return [
      b.id,
      b.paymentId,
      b.customer,
      b.email,
      ev ? ev.title : 'Deleted Event',
      b.pax,
      b.baseAmount,
      b.gstAmount,
      b.totalAmount,
      b.method,
      b.status,
      b.date,
    ]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(',');
  });
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'yatracore_payment_records.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
