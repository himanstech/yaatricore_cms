'use client';

import './EventBuilderView.css';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AdminShell from '@/components/layout/AdminShell';
import { ArticleContent } from '@/components/blog/BlogDetailView';
import { useAdmin } from '@/context/AdminContext';
import {
  calcGst,
  calcTotal,
  defaultEventDraft,
  formatDaysNights,
  formatHoursMinutes,
  getCategoryLabel,
  getFeaturedScopeCount,
  inr,
  isSingleDayCategory,
  MAX_FEATURED_LIMIT,
  parseDaysNights,
  parseHoursMinutes,
} from '@/utils/formatters';

const MAX_GALLERY = 5;
const HOURS_12 = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
const MINS = ['00', '15', '30', '45'];

export default function EventBuilderView({ editEventId = null }) {
  const router = useRouter();
  const { events, hosts, meta, cities: cityDocs, createEvent, updateEvent, uploadImage, uploadImages, showToast } = useAdmin();
  const selectableHosts = (Array.isArray(hosts) ? hosts : []).filter(
    (h) => h.status !== 'Inactive' || h.id === existing?.hostId
  );
  const activeCities = (Array.isArray(cityDocs) && cityDocs.length
    ? cityDocs.filter((c) => c.active !== false).map((c) => c.name)
    : Array.isArray(meta?.cities)
    ? meta.cities
    : []);
  const categoryMap = meta?.subcategories || {};
  const subcategoryHints = meta?.subcategoryTips || {};
  const categoryNames = Array.isArray(meta?.categories) && meta.categories.length
    ? meta.categories
    : Object.keys(categoryMap);

  const existing = editEventId ? events.find((e) => e.id === editEventId) : null;
  const [draft, setDraft] = useState(() => {
    if (!existing) return defaultEventDraft();
    const copy = JSON.parse(JSON.stringify(existing));
    const parsed = parseDaysNights(copy.duration);
    const parsedHM = isSingleDayCategory(copy.category)
      ? parseHoursMinutes(copy.duration)
      : { hours: '', minutes: '' };
    return {
      ...copy,
      hostId: copy.hostId || '',
      hostName: copy.hostName || '',
      departureCity: copy.departureCity || copy.city || '',
      departureTime: copy.departureTime || copy.startTime || '',
      durationDays:
        copy.durationDays !== null && copy.durationDays !== undefined
          ? copy.durationDays
          : parsed.days,
      durationNights:
        copy.durationNights !== null && copy.durationNights !== undefined
          ? copy.durationNights
          : parsed.nights,
      durationHours:
        copy.durationHours !== null && copy.durationHours !== undefined
          ? copy.durationHours
          : parsedHM.hours,
      durationMinutes:
        copy.durationMinutes !== null && copy.durationMinutes !== undefined
          ? copy.durationMinutes
          : parsedHM.minutes,
      otherInfoList:
        Array.isArray(copy.otherInfoList) && copy.otherInfoList.length > 0
          ? copy.otherInfoList
          : String(copy.otherInfo || '').trim()
          ? [{ title: '', desc: String(copy.otherInfo).trim() }]
          : [],
    };
  });
  const [initialSnapshot] = useState(() => JSON.stringify(draft));
  const [step, setStep] = useState(1);
  const [newInc, setNewInc] = useState('');
  const [newExc, setNewExc] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [descPreview, setDescPreview] = useState(false);
  const descRef = useRef(null);

  const insertDescFormat = (type) => {
    const ta = descRef.current;
    const current = draft.description || '';
    const start = ta ? ta.selectionStart || 0 : current.length;
    const end = ta ? ta.selectionEnd || 0 : current.length;
    const selected = current.slice(start, end);
    const snippets = {
      h2: `\n## ${selected || 'Section Heading'}\n`,
      h3: `\n### ${selected || 'Subheading'}\n`,
      bold: `**${selected || 'bold text'}**`,
      list: '\n- First point\n- Second point\n',
      table: '\n| Column 1 | Column 2 |\n| --- | --- |\n| Value 1 | Value 2 |\n',
      link: `[${selected || 'Explore upcoming trips'}](/events)`,
      cta: '\n[Call Our Travel Expert](tel:+919816044210)\n',
    };
    const ins = snippets[type] || '';
    const next = current.slice(0, start) + ins + current.slice(end);
    update({ description: next });
    setDescPreview(false);
    setTimeout(() => {
      if (descRef.current) {
        descRef.current.focus();
        descRef.current.setSelectionRange(start + ins.length, start + ins.length);
      }
    }, 0);
  };

  const isEdit = Boolean(existing);
  const hasChanges = !isEdit || JSON.stringify(draft) !== initialSnapshot;
  const isSingleDay = isSingleDayCategory(draft.category);
  const hint = subcategoryHints[draft.subcategory] || 'Add helpful details for guests.';
  const featuredScopeCity = isSingleDay ? (draft.city || draft.departureCity || '').trim() : '';
  const featuredScopeLabel =
    isSingleDay && featuredScopeCity
      ? `${getCategoryLabel(draft.category)} · ${featuredScopeCity}`
      : getCategoryLabel(draft.category);
  const featuredCountInCategory = getFeaturedScopeCount(
    events,
    draft.category,
    featuredScopeCity,
    existing?.id || null
  );
  const featuredLimitReached = !draft.featured && featuredCountInCategory >= MAX_FEATURED_LIMIT;

  const steps = [
    '1. Basic Info',
    isSingleDay ? '2. Inclusions & Details' : '2. Itinerary & Inclusions',
    '3. Media & SEO',
    '4. Pricing & Policies',
  ];

  const update = (patch) => setDraft((prev) => ({ ...prev, ...patch }));

  const onCategoryChange = (cat) => {
    const firstSub = (categoryMap[cat] && categoryMap[cat][0]) || '';
    const nextIsSingleDay = isSingleDayCategory(cat);
    const currentDuration = String(draft.duration || '').trim();
    let nextDuration = currentDuration;
    let nextDays = draft.durationDays;
    let nextNights = draft.durationNights;
    let nextHours = draft.durationHours ?? '';
    let nextMinutes = draft.durationMinutes ?? '';
    if (nextIsSingleDay) {
      if (/\d+\s*d\b/i.test(currentDuration)) {
        nextDuration = '';
        nextDays = '';
        nextNights = '';
        nextHours = '';
        nextMinutes = '';
      } else if (nextHours === '' && nextMinutes === '') {
        const parsedHM = parseHoursMinutes(currentDuration);
        nextHours = parsedHM.hours;
        nextMinutes = parsedHM.minutes;
      }
    } else if (!nextIsSingleDay && /(hour|hr|min)/i.test(currentDuration)) {
      nextDuration = '';
      nextDays = '';
      nextNights = '';
      nextHours = '';
      nextMinutes = '';
    }
    update({
      category: cat,
      subcategory: firstSub,
      duration: nextDuration,
      durationDays: nextDays,
      durationNights: nextNights,
      durationHours: nextHours,
      durationMinutes: nextMinutes,
      ...(nextIsSingleDay
        ? { endDate: draft.startDate, startTime: draft.startTime || '10:00' }
        : { departureTime: draft.departureTime || draft.startTime || '18:00' }),
    });
  };

  // Time picker helpers (shared for single-day startTime & trip departureTime)
  const activeTimeKey = isSingleDay ? 'startTime' : 'departureTime';
  const curTime = (isSingleDay ? draft.startTime : draft.departureTime || draft.startTime) || (isSingleDay ? '10:00' : '18:00');
  const [hhStr, mmStr] = curTime.split(':');
  const hh24 = parseInt(hhStr || (isSingleDay ? '10' : '18'), 10);
  const curMin = MINS.includes(mmStr) ? mmStr : '00';
  const curAmPm = hh24 >= 12 ? 'PM' : 'AM';
  const curHour12 = String(hh24 % 12 || 12).padStart(2, '0');

  const setTimeParts = (hour12, min, ampm) => {
    let h = parseInt(hour12, 10) % 12;
    if (ampm === 'PM') h += 12;
    const formatted = `${String(h).padStart(2, '0')}:${min}`;
    if (isSingleDay) {
      update({ startTime: formatted });
    } else {
      update({ departureTime: formatted, startTime: formatted });
    }
  };

  const addTag = (key, value, clear) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    update({ [key]: [...(draft[key] || []), trimmed] });
    clear('');
  };

  const handleCoverUpload = async (e) => {
    const file = Array.from(e.target.files || [])[0];
    e.target.value = '';
    if (!file) return;
    const imgExtRe = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i;
    if (!(file.type && file.type.startsWith('image/')) && !imgExtRe.test(file.name || '')) {
      showToast('Unsupported File', 'Please select a valid image file (JPG, PNG, or WebP).', 'error');
      return;
    }
    try {
      const media = await uploadImage(file, { folder: 'events', label: draft.title || file.name });
      if (media?.url) {
        update({ coverImage: media.url, coverImagePublicId: media.publicId || '' });
        showToast('Cover Photo Uploaded', 'Saved to Cloudinary (1/1).', 'success');
      }
    } catch {
      // toast shown by uploadImage
    }
  };

  const processGalleryFiles = async (files) => {
    const rawFiles = Array.from(files || []);
    const imgExtRe = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i;
    const imageFiles = rawFiles.filter(
      (f) => (f.type && f.type.startsWith('image/')) || imgExtRe.test(f.name || '')
    );
    if (!imageFiles.length) {
      if (rawFiles.length) {
        showToast(
          'Unsupported File',
          'Please upload valid image files (JPG, PNG, WebP, or GIF).',
          'error'
        );
      }
      return;
    }
    const current = draft.galleryImages || [];
    const remaining = MAX_GALLERY - current.length;
    if (remaining <= 0) {
      showToast(
        'Gallery Limit Reached',
        'Gallery limit reached (5/5). Remove an image to upload another.',
        'warning'
      );
      return;
    }
    const toAdd = imageFiles.slice(0, remaining);
    const skipped = imageFiles.length - toAdd.length;
    try {
      const uploaded = await uploadImages(toAdd, 'events');
      const urls = uploaded.map((m) => m.url).filter(Boolean);
      const nextGallery = [...current, ...urls];
      update({ galleryImages: nextGallery });
      if (skipped > 0) {
        showToast(
          'Limit Reached',
          `Limit is 5 images. Added ${urls.length} photo(s); skipped ${skipped} extra.`,
          'warning'
        );
      } else {
        showToast(
          'Photos Uploaded',
          `Uploaded ${urls.length} image(s) to Cloudinary (${nextGallery.length}/${MAX_GALLERY}).`,
          'success'
        );
      }
    } catch {
      // toast shown by uploadImages
    }
  };

  const handleSubmit = async () => {
    if (isEdit && !hasChanges) return;
    if (!draft.title.trim()) {
      setStep(1);
      showToast('Title Required', 'Please enter a Title in Step 1.', 'error');
      return;
    }
    const cleanCity = (draft.city || '').trim();
    if (!cleanCity) {
      setStep(1);
      showToast('Destination City Required', 'Please select a Destination City in Step 1.', 'error');
      return;
    }
    const cleanDepartureCity = (draft.departureCity || draft.venue || '').trim();
    if (!cleanDepartureCity) {
      setStep(1);
      showToast(
        isSingleDay ? 'Venue Required' : 'Pickup Point Required',
        isSingleDay
          ? 'Please enter the Venue / Exact Location in Step 1.'
          : 'Please enter the Pickup / Boarding Point in Step 1.',
        'error'
      );
      return;
    }
    const cleanDepTime = isSingleDay
      ? draft.startTime || ''
      : draft.departureTime || draft.startTime || '';
    const hasDays = draft.durationDays !== '' && draft.durationDays !== null && draft.durationDays !== undefined;
    const hasNights = draft.durationNights !== '' && draft.durationNights !== null && draft.durationNights !== undefined;
    const durationDays = !isSingleDay && hasDays ? Math.max(0, Math.floor(Number(draft.durationDays) || 0)) : null;
    const durationNights = !isSingleDay && hasNights ? Math.max(0, Math.floor(Number(draft.durationNights) || 0)) : null;
    const hasHours = draft.durationHours !== '' && draft.durationHours !== null && draft.durationHours !== undefined;
    const hasMinutes = draft.durationMinutes !== '' && draft.durationMinutes !== null && draft.durationMinutes !== undefined;
    const durationHours = isSingleDay && hasHours ? Math.max(0, Math.floor(Number(draft.durationHours) || 0)) : null;
    const durationMinutes =
      isSingleDay && hasMinutes
        ? Math.min(59, Math.max(0, Math.floor(Number(draft.durationMinutes) || 0)))
        : null;
    const durationStr = isSingleDay
      ? formatHoursMinutes(durationHours, durationMinutes) || (draft.duration || '').trim()
      : formatDaysNights(durationDays, durationNights) || (draft.duration || '').trim() || '3D / 2N';

    if (!draft.startDate) {
      setStep(1);
      showToast('Start Date Required', 'Please select a Date in Step 1.', 'error');
      return;
    }

    if (!isSingleDay && !draft.endDate) {
      setStep(1);
      showToast('End Date Required', 'Please select an End Date in Step 1.', 'error');
      return;
    }

    if (!isSingleDay && draft.startDate && draft.endDate && draft.endDate < draft.startDate) {
      setStep(1);
      showToast('Invalid Dates', 'End date cannot be before start date.', 'error');
      return;
    }

    if (!isSingleDay && (durationDays === null || durationDays < 1)) {
      setStep(1);
      showToast('Days Required', 'Please enter at least 1 day for the trip duration.', 'error');
      return;
    }

    const cleanBullets = (raw) =>
      String(raw || '')
        .split('\n')
        .map((line) => line.replace(/^\s*[•\-*]\s*$/, '').trimEnd())
        .filter((line) => line.trim() !== '')
        .join('\n');

    const sanitizedDayList = (draft.dayList || [])
      .filter((day) => day && String(day.title || '').trim())
      .map((day) => ({
        title: String(day.title).trim(),
        desc: cleanBullets(day.desc),
      }));

    const sanitizedOtherInfoList = (draft.otherInfoList || [])
      .map((item) => ({
        title: String(item?.title || '').trim(),
        desc: cleanBullets(item?.desc),
      }))
      .filter((item) => item.title || item.desc);

    const otherInfoFallback = sanitizedOtherInfoList
      .map((item) => [item.title, item.desc].filter(Boolean).join('\n'))
      .filter(Boolean)
      .join('\n\n');

    const selectedHost = (Array.isArray(hosts) ? hosts : []).find((h) => h.id === draft.hostId);

    if (draft.price === '' || draft.price === null || draft.price === undefined || Number(draft.price) < 0) {
      setStep(4);
      showToast('Price Required', 'Please enter a valid Base Price in Step 4.', 'error');
      return;
    }

    if (draft.capacity === '' || draft.capacity === null || draft.capacity === undefined || Number(draft.capacity) < 1) {
      setStep(4);
      showToast('Capacity Required', 'Please enter a valid Seat Capacity (minimum 1) in Step 4.', 'error');
      return;
    }

    const payload = {
      ...draft,
      title: draft.title.trim(),
      description: (draft.description || '').trim(),
      city: cleanCity,
      departureCity: cleanDepartureCity,
      venue: isSingleDay ? cleanDepartureCity : draft.venue || '',
      hostId: draft.hostId || '',
      hostName: selectedHost ? selectedHost.name : draft.hostId ? draft.hostName || '' : '',
      startTime: cleanDepTime,
      departureTime: isSingleDay ? '' : cleanDepTime,
      durationDays,
      durationNights,
      durationHours,
      durationMinutes,
      duration: durationStr,
      dayList: sanitizedDayList,
      otherInfoList: sanitizedOtherInfoList,
      otherInfo: otherInfoFallback,
      policy: cleanBullets(draft.policy),
      price: Number(draft.price) || 0,
      capacity: Number(draft.capacity) || 10,
    };
    if (isEdit) {
      const oldCapacity = Number(existing.capacity || 0);
      const oldSeatsLeft = Number(existing.seatsLeft ?? oldCapacity);
      const newCapacity = Math.max(1, Math.floor(Number(payload.capacity) || 1));
      const nextSeatsLeft = Math.min(
        newCapacity,
        Math.max(0, oldSeatsLeft + (newCapacity - oldCapacity))
      );

      const todayIST = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const endStr = String(payload.endDate || payload.startDate || '').trim().slice(0, 10);
      const isPast = /^\d{4}-\d{2}-\d{2}$/.test(endStr) && endStr < todayIST;

      let nextStatus = payload.status || existing.status;
      if (['Live', 'Sold Out'].includes(nextStatus) && isPast) {
        nextStatus = 'Closed';
      } else if (nextStatus === 'Closed' && !isPast && endStr) {
        nextStatus = nextSeatsLeft > 0 ? 'Live' : 'Sold Out';
      } else if (nextStatus === 'Sold Out' && nextSeatsLeft > 0) {
        nextStatus = 'Live';
      } else if (nextStatus === 'Live' && nextSeatsLeft === 0) {
        nextStatus = 'Sold Out';
      }

      payload.capacity = newCapacity;
      payload.seatsLeft = nextSeatsLeft;
      payload.status = nextStatus;

      const ok = await updateEvent(existing.id, payload);
      if (ok) router.push(`/events/${existing.id}`);
    } else {
      const id = await createEvent(payload);
      if (id) router.push('/events');
    }
  };

  const gallery = draft.galleryImages || [];
  const isFull = gallery.length >= MAX_GALLERY;

  return (
    <AdminShell
      title={isEdit ? 'Edit Event' : 'Create Event'}
      subtitle="4-step guided event builder"
      containerSize="narrow"
    >
      <div className="stepper no-scrollbar">
        {steps.map((label, idx) => (
          <button
            key={label}
            type="button"
            className={`stepper__btn ${step === idx + 1 ? 'stepper__btn--active' : ''}`}
            onClick={() => setStep(idx + 1)}
          >
            {label}
          </button>
        ))}
      </div>

      <section className="card card--padded" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {step === 1 && (
          <div className="grid-2">
            <div className="field">
              <label className="field__label">Category *</label>
              <select
                className="select"
                value={draft.category}
                onChange={(e) => onCategoryChange(e.target.value)}
              >
                {categoryNames.map((c) => (
                  <option key={c} value={c}>
                    {getCategoryLabel(c)}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="field__label">Subcategory *</label>
              <select
                className="select"
                value={draft.subcategory}
                onChange={(e) => update({ subcategory: e.target.value })}
              >
                {(categoryMap[draft.category] || []).map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label className="field__label">Host <span className="field__hint">(Optional)</span></label>
              <select
                className="select"
                value={draft.hostId || ''}
                onChange={(e) => {
                  const chosenId = e.target.value;
                  const chosen = (Array.isArray(hosts) ? hosts : []).find((h) => h.id === chosenId);
                  update({
                    hostId: chosenId,
                    hostName: chosen ? chosen.name : '',
                  });
                }}
              >
                <option value="">No host assigned</option>
                {selectableHosts.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}{h.role ? ` — ${h.role}` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label className="field__label">{getCategoryLabel(draft.category)} Title *</label>
              <input
                type="text"
                className="input"
                value={draft.title}
                onChange={(e) => update({ title: e.target.value })}
                placeholder={
                  draft.category === 'Things to Do'
                    ? 'e.g. Pottery & Chai Morning Workshop'
                    : draft.category === 'Group Experiences'
                    ? 'e.g. Rooftop Acoustic Mixer'
                    : 'e.g. Darjeeling & Sandakphu Sunrise Trek'
                }
              />
            </div>
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label className="field__label">{getCategoryLabel(draft.category)} Description *</label>
              <div className="event-editor-shell">
                <div className="event-editor-toolbar">
                  <div className="event-editor-toolbar__group">
                    <button type="button" className="event-editor-tool-btn" onClick={() => insertDescFormat('h2')}>
                      H2
                    </button>
                    <button type="button" className="event-editor-tool-btn" onClick={() => insertDescFormat('h3')}>
                      H3
                    </button>
                    <button type="button" className="event-editor-tool-btn" onClick={() => insertDescFormat('bold')}>
                      Bold
                    </button>
                    <button type="button" className="event-editor-tool-btn" onClick={() => insertDescFormat('list')}>
                      List
                    </button>
                    <button type="button" className="event-editor-tool-btn" onClick={() => insertDescFormat('table')}>
                      Table
                    </button>
                    <button type="button" className="event-editor-tool-btn" onClick={() => insertDescFormat('link')}>
                      Link
                    </button>
                    <button type="button" className="event-editor-tool-btn" onClick={() => insertDescFormat('cta')}>
                      Call CTA
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn btn--soft-pink btn--sm"
                    onClick={() => setDescPreview((v) => !v)}
                  >
                    {descPreview ? 'Back to Edit' : 'Preview'}
                  </button>
                </div>
                {descPreview ? (
                  <div className="event-editor-preview">
                    {(draft.description || '').trim() ? (
                      <ArticleContent content={draft.description} />
                    ) : (
                      <p style={{ fontSize: 12, color: 'var(--color-slate-500)' }}>
                        Nothing to preview yet.
                      </p>
                    )}
                  </div>
                ) : (
                  <textarea
                    ref={descRef}
                    rows={7}
                    className="textarea"
                    value={draft.description || ''}
                    onChange={(e) => update({ description: e.target.value })}
                    placeholder="Write an engaging overview... Use ## for H2 headings, ### for H3, **bold**, - for bullet lists, and [Label](url) for links."
                  />
                )}
              </div>
            </div>
            {isSingleDay ? (
              <>
                <div className="field" style={{ gridColumn: '1 / -1' }}>
                  <label className="field__label">
                    Destination City *{' '}
                    <Link href="/cities" className="field__hint text-link" style={{ marginLeft: 4 }}>
                      (+ Manage Cities)
                    </Link>
                  </label>
                  <select
                    className="select"
                    value={draft.city || ''}
                    onChange={(e) => update({ city: e.target.value })}
                  >
                    <option value="">Select destination city...</option>
                    {activeCities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                    {draft.city && !activeCities.some((c) => c.toLowerCase() === String(draft.city).toLowerCase()) && (
                      <option value={draft.city}>{draft.city} (inactive)</option>
                    )}
                  </select>
                </div>
                <div className="field" style={{ gridColumn: '1 / -1' }}>
                  <label className="field__label">Venue / Exact Location *</label>
                  <input
                    type="text"
                    className="input"
                    value={draft.departureCity || draft.venue || ''}
                    onChange={(e) => update({ departureCity: e.target.value, venue: e.target.value })}
                    placeholder="e.g. Indiranagar 100ft Rooftop, Bengaluru"
                  />
                </div>
                <div className="field">
                  <label className="field__label">Event Date *</label>
                  <input
                    type="date"
                    className="input"
                    value={draft.startDate}
                    onChange={(e) => update({ startDate: e.target.value, endDate: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label className="field__label">Start Time (AM / PM) *</label>
                  <div className="time-picker-row">
                    <select
                      aria-label="Hour"
                      className="select"
                      value={curHour12}
                      onChange={(e) => setTimeParts(e.target.value, curMin, curAmPm)}
                    >
                      {HOURS_12.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                    <span style={{ fontWeight: 800, color: 'var(--color-slate-400)' }}>:</span>
                    <select
                      aria-label="Minute"
                      className="select"
                      value={curMin}
                      onChange={(e) => setTimeParts(curHour12, e.target.value, curAmPm)}
                    >
                      {MINS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="AM or PM"
                      className="select time-picker-row__ampm"
                      value={curAmPm}
                      onChange={(e) => setTimeParts(curHour12, curMin, e.target.value)}
                    >
                      <option value="AM">AM</option>
                      <option value="PM">PM</option>
                    </select>
                  </div>
                </div>
                <div className="field">
                  <label className="field__label">Duration — Hours</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    className="input"
                    value={draft.durationHours ?? ''}
                    onChange={(e) => {
                      const val =
                        e.target.value === ''
                          ? ''
                          : Math.max(0, Math.floor(Number(e.target.value)));
                      update({
                        durationHours: val,
                        duration: formatHoursMinutes(val, draft.durationMinutes),
                      });
                    }}
                    placeholder="e.g. 2"
                  />
                </div>
                <div className="field">
                  <label className="field__label">Duration — Minutes</label>
                  <input
                    type="number"
                    min="0"
                    max="59"
                    step="1"
                    className="input"
                    value={draft.durationMinutes ?? ''}
                    onChange={(e) => {
                      const val =
                        e.target.value === ''
                          ? ''
                          : Math.min(59, Math.max(0, Math.floor(Number(e.target.value))));
                      update({
                        durationMinutes: val,
                        duration: formatHoursMinutes(draft.durationHours, val),
                      });
                    }}
                    placeholder="e.g. 30"
                  />
                </div>
              </>
            ) : (
              <>
                <div className="field" style={{ gridColumn: '1 / -1' }}>
                  <label className="field__label">
                    Destination City *{' '}
                    <Link href="/cities" className="field__hint text-link" style={{ marginLeft: 4 }}>
                      (+ Manage Cities)
                    </Link>
                  </label>
                  <select
                    className="select"
                    value={draft.city || ''}
                    onChange={(e) => update({ city: e.target.value })}
                  >
                    <option value="">Select destination city...</option>
                    {activeCities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                    {draft.city &&
                      !activeCities.some((c) => c.toLowerCase() === String(draft.city).toLowerCase()) && (
                        <option value={draft.city}>{draft.city} (inactive)</option>
                      )}
                  </select>
                </div>
                <div className="field">
                  <label className="field__label">Pickup / Boarding Point *</label>
                  <input
                    type="text"
                    className="input"
                    value={draft.departureCity || ''}
                    onChange={(e) => update({ departureCity: e.target.value })}
                    placeholder="e.g. RK Ashram Marg, Delhi"
                  />
                </div>
                <div className="field">
                  <label className="field__label">Departure Time (AM / PM)</label>
                  <div className="time-picker-row">
                    <select
                      aria-label="Departure Hour"
                      className="select"
                      value={curHour12}
                      onChange={(e) => setTimeParts(e.target.value, curMin, curAmPm)}
                    >
                      {HOURS_12.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                    <span style={{ fontWeight: 800, color: 'var(--color-slate-400)' }}>:</span>
                    <select
                      aria-label="Departure Minute"
                      className="select"
                      value={curMin}
                      onChange={(e) => setTimeParts(curHour12, e.target.value, curAmPm)}
                    >
                      {MINS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Departure AM or PM"
                      className="select time-picker-row__ampm"
                      value={curAmPm}
                      onChange={(e) => setTimeParts(curHour12, curMin, e.target.value)}
                    >
                      <option value="AM">AM</option>
                      <option value="PM">PM</option>
                    </select>
                  </div>
                </div>
                <div className="field">
                  <label className="field__label">Start Date *</label>
                  <input
                    type="date"
                    className="input"
                    value={draft.startDate}
                    onChange={(e) => {
                      const nextStart = e.target.value;
                      update({
                        startDate: nextStart,
                        ...(draft.endDate && nextStart && draft.endDate < nextStart
                          ? { endDate: nextStart }
                          : {}),
                      });
                    }}
                  />
                </div>
                <div className="field">
                  <label className="field__label">End Date *</label>
                  <input
                    type="date"
                    className="input"
                    min={draft.startDate || undefined}
                    value={draft.endDate}
                    onChange={(e) => update({ endDate: e.target.value })}
                    style={
                      draft.startDate && draft.endDate && draft.endDate < draft.startDate
                        ? { borderColor: 'var(--color-rose-border)' }
                        : undefined
                    }
                  />
                  {draft.startDate && draft.endDate && draft.endDate < draft.startDate && (
                    <span style={{ fontSize: 11, color: 'var(--color-rose-soft)', fontWeight: 600 }}>
                      End date cannot be before start date.
                    </span>
                  )}
                </div>
                <div className="field">
                  <label className="field__label">Duration — Days *</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    className="input"
                    value={draft.durationDays ?? ''}
                    onChange={(e) => {
                      const val = e.target.value === '' ? '' : Math.max(0, Math.floor(Number(e.target.value)));
                      update({
                        durationDays: val,
                        duration: formatDaysNights(val, draft.durationNights),
                      });
                    }}
                    placeholder="e.g. 5"
                  />
                </div>
                <div className="field">
                  <label className="field__label">Duration — Nights *</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    className="input"
                    value={draft.durationNights ?? ''}
                    onChange={(e) => {
                      const val = e.target.value === '' ? '' : Math.max(0, Math.floor(Number(e.target.value)));
                      update({
                        durationNights: val,
                        duration: formatDaysNights(draft.durationDays, val),
                      });
                    }}
                    placeholder="e.g. 4"
                  />
                </div>
              </>
            )}
            <div className="featured-toggle-card" style={{ gridColumn: '1 / -1' }}>
              <div>
                <div className="featured-toggle-card__title">
                  Feature on Home Page ({featuredCountInCategory + (draft.featured ? 1 : 0)} / {MAX_FEATURED_LIMIT} in {featuredScopeLabel})
                </div>
                <div className="featured-toggle-card__sub">
                  {featuredLimitReached
                    ? `Maximum ${MAX_FEATURED_LIMIT} featured events reached in ${featuredScopeLabel}. Unfeature one first.`
                    : isSingleDay
                    ? 'Limit applies per category and location. Only featured events show on Home.'
                    : 'Only featured events appear in the Trips section on the website home page.'}
                </div>
              </div>
              <label className={`featured-switch ${featuredLimitReached ? 'featured-switch--disabled' : ''}`}>
                <input
                  type="checkbox"
                  checked={Boolean(draft.featured)}
                  disabled={featuredLimitReached}
                  onChange={(e) => update({ featured: e.target.checked })}
                />
                <span className="featured-switch__track" />
              </label>
            </div>
          </div>
        )}

        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="callout callout--pink">
              <div style={{ fontWeight: 800, color: 'var(--color-white)' }}>
                {getCategoryLabel(draft.category)} → {draft.subcategory}
              </div>
              <div style={{ color: 'var(--color-slate-300)', marginTop: 2 }}>{hint}</div>
            </div>

            {!isSingleDay && (
              <div className="detail-block">
                <div className="detail-bar">
                  <h3 className="detail-block__title">Day-by-Day Itinerary</h3>
                  <button
                    type="button"
                    className="btn btn--soft-pink btn--sm"
                    onClick={() =>
                      update({
                        dayList: [...(draft.dayList || []), { title: '', desc: '' }],
                      })
                    }
                  >
                    + Add Day
                  </button>
                </div>
                {(draft.dayList || []).map((day, idx) => (
                  <div key={idx} className="itinerary-item itinerary-day-editor">
                    <div className="detail-bar">
                      <span className="itinerary-day-editor__badge">Day {idx + 1}</span>
                      {draft.dayList.length > 1 && (
                        <button
                          type="button"
                          className="text-link"
                          style={{ color: 'var(--color-rose-soft)' }}
                          onClick={() => {
                            const next = [...draft.dayList];
                            next.splice(idx, 1);
                            update({ dayList: next });
                          }}
                        >
                          Remove Day
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      className="input input--sm"
                      value={day.title}
                      placeholder="Day title (e.g. Solang Valley & Atal Tunnel Excursion)"
                      onChange={(e) => {
                        const next = [...draft.dayList];
                        next[idx] = { ...next[idx], title: e.target.value };
                        update({ dayList: next });
                      }}
                    />
                    <div className="field">
                      <label className="field__label">
                        Activities / Description{' '}
                        <span className="field__hint">(Press Enter for a new bullet point)</span>
                      </label>
                      <textarea
                        rows={4}
                        className="textarea"
                        value={day.desc || ''}
                        placeholder={'• 05:30 PM — Reporting & Trip Briefing\n• 06:00 PM — Board AC Volvo to Manali'}
                        onFocus={() => {
                          if (!(day.desc || '').trim()) {
                            const next = [...draft.dayList];
                            next[idx] = { ...next[idx], desc: '• ' };
                            update({ dayList: next });
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key !== 'Enter') return;
                          e.preventDefault();
                          const el = e.currentTarget;
                          const value = el.value;
                          const start = el.selectionStart;
                          const end = el.selectionEnd;
                          const lineStart = value.lastIndexOf('\n', start - 1) + 1;
                          const currentLine = value.slice(lineStart, start);

                          // Pressing Enter on an empty bullet exits the bullet
                          if (/^\s*[•\-*]\s*$/.test(currentLine)) {
                            const nextVal = value.slice(0, lineStart) + value.slice(end);
                            const next = [...draft.dayList];
                            next[idx] = { ...next[idx], desc: nextVal };
                            update({ dayList: next });
                            requestAnimationFrame(() => {
                              el.selectionStart = el.selectionEnd = lineStart;
                            });
                            return;
                          }

                          const insert = '\n• ';
                          const nextVal = value.slice(0, start) + insert + value.slice(end);
                          const next = [...draft.dayList];
                          next[idx] = { ...next[idx], desc: nextVal };
                          update({ dayList: next });
                          requestAnimationFrame(() => {
                            el.selectionStart = el.selectionEnd = start + insert.length;
                          });
                        }}
                        onChange={(e) => {
                          const next = [...draft.dayList];
                          next[idx] = { ...next[idx], desc: e.target.value };
                          update({ dayList: next });
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="detail-block">
              <label className="detail-block__title">
                Inclusions <span className="field__hint">(Optional)</span>
              </label>
              <div className="tag-list">
                {(draft.inclusions || []).map((inc, idx) => (
                  <span key={idx} className="tag-chip tag-chip--inc">
                    {inc}
                    <button
                      type="button"
                      className="tag-chip__remove"
                      onClick={() => {
                        const next = [...draft.inclusions];
                        next.splice(idx, 1);
                        update({ inclusions: next });
                      }}
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  className="input input--sm flex-1"
                  value={newInc}
                  onChange={(e) => setNewInc(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTag('inclusions', newInc, setNewInc);
                    }
                  }}
                  placeholder="Add inclusion..."
                />
                <button
                  type="button"
                  className="btn btn--emerald btn--sm"
                  onClick={() => addTag('inclusions', newInc, setNewInc)}
                >
                  Add
                </button>
              </div>
            </div>

            <div className="detail-block">
              <label className="detail-block__title">
                Exclusions <span className="field__hint">(Optional)</span>
              </label>
              <div className="tag-list">
                {(draft.exclusions || []).map((exc, idx) => (
                  <span key={idx} className="tag-chip tag-chip--exc">
                    {exc}
                    <button
                      type="button"
                      className="tag-chip__remove"
                      onClick={() => {
                        const next = [...draft.exclusions];
                        next.splice(idx, 1);
                        update({ exclusions: next });
                      }}
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  className="input input--sm flex-1"
                  value={newExc}
                  onChange={(e) => setNewExc(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTag('exclusions', newExc, setNewExc);
                    }
                  }}
                  placeholder="Add exclusion..."
                />
                <button
                  type="button"
                  className="btn btn--danger btn--sm"
                  onClick={() => addTag('exclusions', newExc, setNewExc)}
                >
                  Add
                </button>
              </div>
            </div>

            <div className="detail-block">
              <div className="detail-bar">
                <span className="detail-block__title">
                  Other Info <span className="field__hint">(Optional)</span>
                </span>
                <button
                  type="button"
                  className="btn btn--soft-pink btn--sm"
                  onClick={() =>
                    update({
                      otherInfoList: [
                        ...(draft.otherInfoList || []),
                        { title: '', desc: '' },
                      ],
                    })
                  }
                >
                  + Add Info
                </button>
              </div>
              {(draft.otherInfoList || []).length > 0 ? (
                draft.otherInfoList.map((item, idx) => (
                  <div key={idx} className="itinerary-item itinerary-day-editor">
                    <div className="detail-bar" style={{ justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="text-link"
                        style={{ color: 'var(--color-rose-soft)' }}
                        onClick={() => {
                          const next = [...draft.otherInfoList];
                          next.splice(idx, 1);
                          update({ otherInfoList: next });
                        }}
                      >
                        Remove
                      </button>
                    </div>
                    <input
                      type="text"
                      className="input input--sm"
                      value={item.title || ''}
                      placeholder="Title (e.g. Pickup & Drop, What to Carry)"
                      onChange={(e) => {
                        const next = [...draft.otherInfoList];
                        next[idx] = { ...next[idx], title: e.target.value };
                        update({ otherInfoList: next });
                      }}
                    />
                    <div className="field">
                      <label className="field__label">
                        Details / Description{' '}
                        <span className="field__hint">(Press Enter for a new bullet point)</span>
                      </label>
                      <textarea
                        rows={4}
                        className="textarea"
                        value={item.desc || ''}
                        placeholder={'• Carry warm layers and sturdy trekking shoes\n• Reporting time is 30 mins prior'}
                        onFocus={() => {
                          if (!(item.desc || '').trim()) {
                            const next = [...draft.otherInfoList];
                            next[idx] = { ...next[idx], desc: '• ' };
                            update({ otherInfoList: next });
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key !== 'Enter') return;
                          e.preventDefault();
                          const el = e.currentTarget;
                          const value = el.value;
                          const start = el.selectionStart;
                          const end = el.selectionEnd;
                          const lineStart = value.lastIndexOf('\n', start - 1) + 1;
                          const currentLine = value.slice(lineStart, start);

                          if (/^\s*[•\-*]\s*$/.test(currentLine)) {
                            const nextVal = value.slice(0, lineStart) + value.slice(end);
                            const next = [...draft.otherInfoList];
                            next[idx] = { ...next[idx], desc: nextVal };
                            update({ otherInfoList: next });
                            requestAnimationFrame(() => {
                              el.selectionStart = el.selectionEnd = lineStart;
                            });
                            return;
                          }

                          const insert = '\n• ';
                          const nextVal = value.slice(0, start) + insert + value.slice(end);
                          const next = [...draft.otherInfoList];
                          next[idx] = { ...next[idx], desc: nextVal };
                          update({ otherInfoList: next });
                          requestAnimationFrame(() => {
                            el.selectionStart = el.selectionEnd = start + insert.length;
                          });
                        }}
                        onChange={(e) => {
                          const next = [...draft.otherInfoList];
                          next[idx] = { ...next[idx], desc: e.target.value };
                          update({ otherInfoList: next });
                        }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <p style={{ fontSize: 11, color: 'var(--color-slate-500)' }}>
                  No additional info added yet.
                </p>
              )}
            </div>

            <div className="detail-block">
              <div className="detail-bar">
                <span className="detail-block__title">
                  FAQs <span className="field__hint">(Optional)</span>
                </span>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => update({ faqs: [...(draft.faqs || []), { q: '', a: '' }] })}
                >
                  + Add FAQ
                </button>
              </div>
              {(draft.faqs || []).length > 0 ? (
                draft.faqs.map((f, idx) => (
                  <div
                    key={idx}
                    className="itinerary-item"
                    style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
                  >
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        type="text"
                        className="input input--sm flex-1"
                        value={f.q}
                        placeholder="Question"
                        onChange={(e) => {
                          const next = [...draft.faqs];
                          next[idx] = { ...next[idx], q: e.target.value };
                          update({ faqs: next });
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn--soft-danger btn--sm"
                        onClick={() => {
                          const next = [...draft.faqs];
                          next.splice(idx, 1);
                          update({ faqs: next });
                        }}
                      >
                        ✕
                      </button>
                    </div>
                    <input
                      type="text"
                      className="input input--sm"
                      value={f.a}
                      placeholder="Answer"
                      onChange={(e) => {
                        const next = [...draft.faqs];
                        next[idx] = { ...next[idx], a: e.target.value };
                        update({ faqs: next });
                      }}
                    />
                  </div>
                ))
              ) : (
                <p style={{ fontSize: 11, color: 'var(--color-slate-500)' }}>No FAQs added yet.</p>
              )}
            </div>
          </div>
        )}

        {step === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="upload-panel">
              <div>
                <div className="row-actions">
                  <h3 className="detail-block__title">
                    Cover Photo <span className="field__hint">(Optional)</span>
                  </h3>
                  <span className={`badge badge--sm ${draft.coverImage ? 'badge--warning' : 'badge--pink'}`}>
                    {draft.coverImage ? '1 / 1' : '0 / 1'}
                  </span>
                </div>
                <p className="card__subtitle">Recommended 16:9 ratio · JPG, PNG, or WebP up to 5 MB.</p>
              </div>
              {draft.coverImage ? (
                <div className="gallery-grid">
                  <div className="gallery-thumb">
                    <img src={draft.coverImage} alt="Cover photo" />
                    <button
                      type="button"
                      className="gallery-thumb__remove"
                      onClick={() => update({ coverImage: '' })}
                      aria-label="Remove cover photo"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ) : (
                <label className="dropzone">
                  <div className="dropzone__title">Click to Select &amp; Upload Cover Photo</div>
                  <div className="dropzone__sub">Recommended 16:9 ratio · JPG, PNG, or WebP</div>
                  <input type="file" accept="image/*" className="sr-only" onChange={handleCoverUpload} />
                </label>
              )}
            </div>

            <div className="upload-panel">
              <div>
                <div className="row-actions">
                  <h3 className="detail-block__title">
                    Gallery Images <span className="field__hint">(Optional)</span>
                  </h3>
                  <span className={`badge badge--sm ${isFull ? 'badge--warning' : 'badge--pink'}`}>
                    {gallery.length} / {MAX_GALLERY}
                  </span>
                </div>
                <p className="card__subtitle">
                  Drag &amp; drop or click to bulk upload up to 5 photos to showcase stays or activities.
                </p>
              </div>

              {isFull ? (
                <div className="dropzone dropzone--full">
                  <div className="dropzone__title tone-amber">Maximum 5 gallery images reached</div>
                  <div className="dropzone__sub">Remove an image below to add another one.</div>
                </div>
              ) : (
                <label
                  className={`dropzone ${dragActive ? 'dropzone--active' : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    if (e.dataTransfer?.files) processGalleryFiles(e.dataTransfer.files);
                  }}
                >
                  <div className="dropzone__title">Drag &amp; Drop Gallery Photos Here</div>
                  <div className="dropzone__sub">
                    or click to browse · up to {MAX_GALLERY - gallery.length} more image(s) · JPG, PNG, or WebP
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      processGalleryFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>
              )}

              {gallery.length > 0 && (
                <div className="gallery-grid">
                  {gallery.map((item, idx) => {
                    const url = typeof item === 'string' ? item : item?.url || '';
                    if (!url) return null;
                    return (
                      <div key={idx} className="gallery-thumb">
                        <img src={url} alt={`Gallery image ${idx + 1}`} />
                        <button
                          type="button"
                          className="gallery-thumb__remove"
                          onClick={() => {
                            const next = [...gallery];
                            next.splice(idx, 1);
                            update({ galleryImages: next });
                          }}
                          aria-label={`Remove image ${idx + 1}`}
                        >
                          ✕
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="field">
              <label className="field__label">SEO Title</label>
              <input
                type="text"
                className="input"
                value={draft.seoTitle || ''}
                onChange={(e) => update({ seoTitle: e.target.value })}
                placeholder="Leave blank to use Event Title"
              />
            </div>

            <div className="field">
              <label className="field__label">Meta Description</label>
              <textarea
                rows={3}
                className="textarea"
                value={draft.seoDesc || ''}
                onChange={(e) => update({ seoDesc: e.target.value })}
                placeholder="Short summary for Google search results..."
              />
            </div>

            <div className="seo-preview">
              <div className="seo-preview__url">yatracore.in › events › preview</div>
              <div className="seo-preview__title">
                {draft.seoTitle || draft.title || 'Event Title Preview'}
              </div>
              <div className="seo-preview__desc">
                {draft.seoDesc ||
                  draft.description ||
                  'Your meta description will appear here in Google search results.'}
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="grid-2">
              <div className="field">
                <label className="field__label">Base Price per person (₹) *</label>
                <input
                  type="number"
                  min={0}
                  className="input"
                  style={{ fontWeight: 800 }}
                  value={draft.price ?? ''}
                  onChange={(e) =>
                    update({ price: e.target.value === '' ? '' : Number(e.target.value) || 0 })
                  }
                  placeholder="e.g. 12500"
                />
              </div>
              <div className="field">
                <label className="field__label">Seat Capacity *</label>
                <input
                  type="number"
                  min={1}
                  className="input"
                  style={{ fontWeight: 800 }}
                  value={draft.capacity ?? ''}
                  onChange={(e) =>
                    update({ capacity: e.target.value === '' ? '' : Math.max(1, Number(e.target.value) || 1) })
                  }
                  placeholder="e.g. 16"
                />
              </div>
            </div>

            <div className="price-box" style={{ width: '100%' }}>
              <div className="price-box__label">Live Full Payment Pricing Summary</div>
              <div className="price-box__row">
                <span>Base Price (per person)</span>
                <strong>{inr(draft.price)}</strong>
              </div>
              <div className="price-box__row">
                <span>GST (5%)</span>
                <strong>{inr(calcGst(draft.price))}</strong>
              </div>
              <div className="price-box__total">
                <span>Final Payable</span>
                <span className="price-box__total-value">{inr(calcTotal(draft.price))}</span>
              </div>
            </div>

            <div className="field">
              <label className="field__label">
                Policy{' '}
                <span className="field__hint">(Optional · Press Enter for a new bullet point)</span>
              </label>
              <textarea
                rows={4}
                className="textarea"
                value={draft.policy || ''}
                onFocus={() => {
                  if (!(draft.policy || '').trim()) {
                    update({ policy: '• ' });
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return;
                  e.preventDefault();
                  const el = e.currentTarget;
                  const value = el.value;
                  const start = el.selectionStart;
                  const end = el.selectionEnd;
                  const lineStart = value.lastIndexOf('\n', start - 1) + 1;
                  const currentLine = value.slice(lineStart, start);

                  if (/^\s*[•\-*]\s*$/.test(currentLine)) {
                    const nextVal = value.slice(0, lineStart) + value.slice(end);
                    update({ policy: nextVal });
                    requestAnimationFrame(() => {
                      el.selectionStart = el.selectionEnd = lineStart;
                    });
                    return;
                  }

                  const insert = '\n• ';
                  const nextVal = value.slice(0, start) + insert + value.slice(end);
                  update({ policy: nextVal });
                  requestAnimationFrame(() => {
                    el.selectionStart = el.selectionEnd = start + insert.length;
                  });
                }}
                onChange={(e) => update({ policy: e.target.value })}
                placeholder={'• Free cancellation up to 7 days before departure.\n• 50% refund between 3–6 days.'}
              />
            </div>
          </div>
        )}

        <div className="stepper-footer">
          <button
            type="button"
            className="btn btn--secondary btn--lg"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
          >
            ← Previous
          </button>
          {step < 4 ? (
            <button
              type="button"
              className="btn btn--primary btn--lg"
              onClick={() => {
                if (
                  step === 1 &&
                  !isSingleDay &&
                  draft.startDate &&
                  draft.endDate &&
                  draft.endDate < draft.startDate
                ) {
                  showToast('Invalid Dates', 'End date cannot be before start date.', 'error');
                  return;
                }
                setStep((s) => s + 1);
              }}
            >
              Next Step →
            </button>
          ) : (
            <button
              type="button"
              className="btn btn--emerald btn--lg"
              disabled={isEdit && !hasChanges}
              title={isEdit && !hasChanges ? 'No changes to save' : undefined}
              onClick={handleSubmit}
            >
              {isEdit ? 'Save Changes' : 'Create Event'}
            </button>
          )}
        </div>
      </section>
    </AdminShell>
  );
}
