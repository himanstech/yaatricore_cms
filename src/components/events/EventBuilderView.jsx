'use client';

import './EventBuilderView.css';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminShell from '@/components/layout/AdminShell';
import { useAdmin } from '@/context/AdminContext';
import { CATEGORY_MAP, SUBCATEGORY_STEP2_HINTS } from '@/data/constants';
import {
  calcGst,
  calcTotal,
  defaultEventDraft,
  inr,
  isSingleDayCategory,
} from '@/utils/formatters';

const MAX_GALLERY = 5;
const HOURS_12 = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
const MINS = ['00', '15', '30', '45'];

export default function EventBuilderView({ editEventId = null }) {
  const router = useRouter();
  const { events, createEvent, updateEvent, showToast } = useAdmin();

  const existing = editEventId ? events.find((e) => e.id === editEventId) : null;
  const [draft, setDraft] = useState(() =>
    existing ? JSON.parse(JSON.stringify(existing)) : defaultEventDraft()
  );
  const [step, setStep] = useState(1);
  const [newInc, setNewInc] = useState('');
  const [newExc, setNewExc] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const isEdit = Boolean(existing);
  const isSingleDay = isSingleDayCategory(draft.category);
  const hint = SUBCATEGORY_STEP2_HINTS[draft.subcategory] || 'Add helpful details for guests.';

  const steps = [
    '1. Basic Info',
    isSingleDay ? '2. Inclusions & Details' : '2. Itinerary & Inclusions',
    '3. Media & SEO',
    '4. Pricing & Policies',
  ];

  const update = (patch) => setDraft((prev) => ({ ...prev, ...patch }));

  const onCategoryChange = (cat) => {
    const firstSub = (CATEGORY_MAP[cat] && CATEGORY_MAP[cat][0]) || '';
    update({
      category: cat,
      subcategory: firstSub,
      ...(isSingleDayCategory(cat)
        ? { endDate: draft.startDate, startTime: draft.startTime || '10:00' }
        : {}),
    });
  };

  // Time picker helpers
  const curTime = draft.startTime || '10:00';
  const [hhStr, mmStr] = curTime.split(':');
  const hh24 = parseInt(hhStr || '10', 10);
  const curMin = MINS.includes(mmStr) ? mmStr : '00';
  const curAmPm = hh24 >= 12 ? 'PM' : 'AM';
  const curHour12 = String(hh24 % 12 || 12).padStart(2, '0');

  const setTimeParts = (hour12, min, ampm) => {
    let h = parseInt(hour12, 10) % 12;
    if (ampm === 'PM') h += 12;
    update({ startTime: `${String(h).padStart(2, '0')}:${min}` });
  };

  const addTag = (key, value, clear) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    update({ [key]: [...(draft[key] || []), trimmed] });
    clear('');
  };

  const handleCoverUpload = (e) => {
    const file = Array.from(e.target.files || [])[0];
    e.target.value = '';
    if (!file) return;
    const imgExtRe = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i;
    if (!(file.type && file.type.startsWith('image/')) && !imgExtRe.test(file.name || '')) {
      showToast('Unsupported File', 'Please select a valid image file (JPG, PNG, or WebP).', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      update({ coverImage: ev.target.result });
      showToast('Cover Photo Added', 'Cover photo uploaded (1/1).', 'success');
    };
    reader.onerror = () =>
      showToast('Upload Failed', 'Could not read the selected cover image.', 'error');
    reader.readAsDataURL(file);
  };

  const processGalleryFiles = (files) => {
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
    const results = [];
    let done = 0;

    toAdd.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        results.push(ev.target.result);
        done++;
        if (done === toAdd.length) {
          const nextGallery = [...current, ...results];
          update({ galleryImages: nextGallery });
          if (skipped > 0) {
            showToast(
              'Limit Reached',
              `Limit is 5 images. Added ${results.length} photo(s); skipped ${skipped} extra.`,
              'warning'
            );
          } else {
            showToast(
              'Photos Added',
              `Added ${results.length} image(s) to gallery (${nextGallery.length}/${MAX_GALLERY}).`,
              'success'
            );
          }
        }
      };
      reader.onerror = () => {
        done++;
        if (done === toAdd.length) {
          if (results.length) {
            update({ galleryImages: [...current, ...results] });
            showToast('Partial Upload', `Added ${results.length} photo(s); some files failed.`, 'warning');
          } else {
            showToast('Upload Failed', 'Could not read the selected image file(s).', 'error');
          }
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = () => {
    if (!draft.title.trim()) {
      setStep(1);
      showToast('Title Required', 'Please enter a Title in Step 1.', 'error');
      return;
    }
    const payload = {
      ...draft,
      title: draft.title.trim(),
      description: (draft.description || '').trim(),
      city: draft.city.trim() || 'Bengaluru',
      duration: isSingleDay ? '' : draft.duration.trim() || '3D / 2N',
      price: Number(draft.price) || 0,
      capacity: Number(draft.capacity) || 10,
    };
    if (isEdit) {
      updateEvent(existing.id, payload);
      router.push(`/events/${existing.id}`);
    } else {
      createEvent(payload);
      router.push('/events');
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
                {Object.keys(CATEGORY_MAP).map((c) => (
                  <option key={c} value={c}>
                    {c}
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
                {(CATEGORY_MAP[draft.category] || []).map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label className="field__label">{draft.category} Title *</label>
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
              <label className="field__label">{draft.category} Description *</label>
              <textarea
                rows={3}
                className="textarea"
                value={draft.description || ''}
                onChange={(e) => update({ description: e.target.value })}
                placeholder="Write a short, engaging overview..."
              />
            </div>
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label className="field__label">
                {isSingleDay ? 'City / Venue *' : 'Departure City *'}
              </label>
              <input
                type="text"
                className="input"
                value={draft.city}
                onChange={(e) => update({ city: e.target.value })}
                placeholder={isSingleDay ? 'e.g. Indiranagar, Bengaluru' : 'e.g. Delhi / Guwahati'}
              />
            </div>

            {isSingleDay ? (
              <>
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
              </>
            ) : (
              <>
                <div className="field">
                  <label className="field__label">Start Date *</label>
                  <input
                    type="date"
                    className="input"
                    value={draft.startDate}
                    onChange={(e) => update({ startDate: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label className="field__label">End Date *</label>
                  <input
                    type="date"
                    className="input"
                    value={draft.endDate}
                    onChange={(e) => update({ endDate: e.target.value })}
                  />
                </div>
                <div className="field" style={{ gridColumn: '1 / -1' }}>
                  <label className="field__label">Duration (Days / Nights) *</label>
                  <input
                    type="text"
                    className="input"
                    value={draft.duration}
                    onChange={(e) => update({ duration: e.target.value })}
                    placeholder="e.g. 5D / 4N"
                  />
                </div>
              </>
            )}
          </div>
        )}

        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="callout callout--pink">
              <div style={{ fontWeight: 800, color: 'var(--color-white)' }}>
                {draft.category} → {draft.subcategory}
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
                      update({ dayList: [...(draft.dayList || []), { title: '', desc: '' }] })
                    }
                  >
                    + Add Day
                  </button>
                </div>
                {(draft.dayList || []).map((day, idx) => (
                  <div
                    key={idx}
                    className="itinerary-item"
                    style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
                  >
                    <div className="detail-bar">
                      <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-slate-300)' }}>
                        Day {idx + 1}
                      </span>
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
                          Remove
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      className="input input--sm"
                      value={day.title}
                      placeholder="Day title..."
                      onChange={(e) => {
                        const next = [...draft.dayList];
                        next[idx] = { ...next[idx], title: e.target.value };
                        update({ dayList: next });
                      }}
                    />
                    <textarea
                      rows={2}
                      className="textarea"
                      value={day.desc}
                      placeholder="Day description..."
                      onChange={(e) => {
                        const next = [...draft.dayList];
                        next[idx] = { ...next[idx], desc: e.target.value };
                        update({ dayList: next });
                      }}
                    />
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

            <div className="field">
              <label className="detail-block__title">
                Other Info <span className="field__hint">(Optional)</span>
              </label>
              <textarea
                rows={3}
                className="textarea"
                value={draft.otherInfo || ''}
                onChange={(e) => update({ otherInfo: e.target.value })}
                placeholder={hint}
              />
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
                  {gallery.map((src, idx) => (
                    <div key={idx} className="gallery-thumb">
                      <img src={src} alt={`Gallery image ${idx + 1}`} />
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
                  ))}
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
                  value={draft.price}
                  onChange={(e) => update({ price: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="field">
                <label className="field__label">Seat Capacity *</label>
                <input
                  type="number"
                  min={1}
                  className="input"
                  style={{ fontWeight: 800 }}
                  value={draft.capacity}
                  onChange={(e) => update({ capacity: Number(e.target.value) || 1 })}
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
                Cancellation Policy <span className="field__hint">(Optional)</span>
              </label>
              <textarea
                rows={3}
                className="textarea"
                value={draft.policy || ''}
                onChange={(e) => update({ policy: e.target.value })}
                placeholder="e.g. Free cancellation up to 7 days before departure. 50% refund between 3–6 days."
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
              onClick={() => setStep((s) => s + 1)}
            >
              Next Step →
            </button>
          ) : (
            <button type="button" className="btn btn--emerald btn--lg" onClick={handleSubmit}>
              {isEdit ? 'Save Changes' : 'Create Event'}
            </button>
          )}
        </div>
      </section>
    </AdminShell>
  );
}
