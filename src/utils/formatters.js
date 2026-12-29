export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

export const calcGst = (base) => Math.round(Number(base || 0) * 0.05);

export const calcTotal = (base) => Number(base || 0) + calcGst(base);

export const isSingleDayCategory = (cat) =>
  cat === 'Group Experiences' || cat === 'Things to Do';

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

export function defaultEventDraft() {
  return {
    title: '',
    description: '',
    category: 'Group Trips',
    subcategory: 'Weekend Getaway',
    city: '',
    startDate: '2027-02-20',
    endDate: '2027-02-24',
    duration: '5D / 4N',
    startTime: '10:00',
    dayList: [
      {
        title: 'Arrival & Base Camp Check-in',
        desc: 'Meet the trip leader, transfer to stay, and evening briefing.',
      },
    ],
    inclusions: ['Stay & Accommodation', 'Breakfast & Dinner', 'Local Transfers'],
    exclusions: ['Flights / Trains', 'Personal expenses'],
    otherInfo: '',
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

export function defaultBlogDraft(authorName = 'Raghavendra Thakur') {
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
