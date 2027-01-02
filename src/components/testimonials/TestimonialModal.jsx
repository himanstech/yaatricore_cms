'use client';

import './TestimonialModal.css';

import { useEffect, useState } from 'react';
import Modal from '@/components/ui/Modal';
import AvatarBadge from '@/components/ui/AvatarBadge';
import { useAdmin } from '@/context/AdminContext';
import { getCategoryLabel } from '@/utils/formatters';

export default function TestimonialModal({ isOpen, onClose, existing, events, onSave }) {
  const { meta, uploadImage } = useAdmin();
  const categories =
    Array.isArray(meta?.categories) && meta.categories.length
      ? meta.categories
      : Object.keys(meta?.subcategories || {});
  const [draft, setDraft] = useState({
    quote: '',
    customerName: '',
    avatarType: 'female',
    avatarUrl: '',
    category: categories[0],
    eventId: '',
    eventTitle: '',
    location: '',
    status: 'Published',
  });

  useEffect(() => {
    if (!isOpen) return;
    if (existing) {
      const linked = events.find((e) => e.id === existing.eventId);
      setDraft({
        ...existing,
        category: linked?.category || existing.category || categories[0],
      });
    } else {
      const firstEv = events.find((e) => e.category === categories[0]) || events[0];
      setDraft({
        quote: '',
        customerName: '',
        avatarType: 'female',
        avatarUrl: '',
        category: firstEv?.category || categories[0],
        eventId: firstEv?.id || '',
        eventTitle: firstEv?.title || '',
        location: firstEv?.city || '',
        status: 'Published',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, existing, events]);

  const filteredEvents = events.filter((e) => e.category === draft.category);

  const onCategoryChange = (category) => {
    const firstEv = events.find((e) => e.category === category);
    setDraft((prev) => ({
      ...prev,
      category,
      eventId: firstEv?.id || '',
      eventTitle: firstEv?.title || '',
      location: firstEv?.city || '',
    }));
  };

  const onEventChange = (eventId) => {
    const ev = events.find((e) => e.id === eventId);
    setDraft((prev) => ({
      ...prev,
      eventId,
      eventTitle: ev?.title || '',
      location: ev?.city || '',
    }));
  };

  const handleAvatarUpload = async (e) => {
    const file = (e.target.files || [])[0];
    e.target.value = '';
    if (!file) return;
    try {
      const media = await uploadImage(file, {
        folder: 'testimonials',
        label: draft.customerName || 'Customer Avatar',
      });
      if (media?.url) {
        setDraft((prev) => ({
          ...prev,
          avatarUrl: media.url,
          avatarPublicId: media.publicId || '',
        }));
      }
    } catch {}
  };

  const initialCategory = existing
    ? events.find((e) => e.id === existing.eventId)?.category || existing.category || categories[0]
    : '';

  const hasChanges =
    !existing ||
    draft.quote.trim() !== (existing.quote || '').trim() ||
    draft.customerName.trim() !== (existing.customerName || '').trim() ||
    (draft.avatarType || 'female') !== (existing.avatarType || 'female') ||
    (draft.avatarUrl || '') !== (existing.avatarUrl || '') ||
    draft.category !== initialCategory ||
    (draft.eventId || '') !== (existing.eventId || '') ||
    (draft.status || 'Published') !== (existing.status || 'Published');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!draft.quote.trim() || !draft.customerName.trim() || !hasChanges) return;
    const linked = events.find((ev) => ev.id === draft.eventId);
    onSave(existing?.id || null, {
      ...draft,
      quote: draft.quote.trim(),
      customerName: draft.customerName.trim(),
      category: linked ? linked.category : draft.category,
      eventId: linked ? linked.id : draft.eventId,
      eventTitle: linked ? linked.title : draft.eventTitle || 'Custom Trip',
      location: linked ? linked.city : draft.location || 'India',
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      eyebrow="Customer Testimonial"
      title={existing ? 'Edit Testimonial' : 'Add Testimonial'}
    >
      <form onSubmit={handleSubmit}>
        <div className="modal-body">
          <div className="field">
            <label className="field__label">Customer Review / Quote *</label>
            <textarea
              rows={3}
              className="textarea"
              required
              value={draft.quote}
              onChange={(e) => setDraft((prev) => ({ ...prev, quote: e.target.value }))}
              placeholder="What did the customer say about their trip or event?"
            />
          </div>

          <div className="upload-panel">
            <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-slate-400)' }}>
              Customer Name &amp; Avatar
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <AvatarBadge
                name={draft.customerName || 'CN'}
                avatarUrl={draft.avatarUrl}
                avatarType={draft.avatarType}
                size="lg"
                onUpload={handleAvatarUpload}
              />
              <div className="row-actions" style={{ gap: 6 }}>
                <button
                  type="button"
                  className={`btn btn--sm ${
                    draft.avatarType === 'female' && !draft.avatarUrl
                      ? 'btn--primary'
                      : 'btn--secondary'
                  }`}
                  onClick={() => setDraft((prev) => ({ ...prev, avatarType: 'female', avatarUrl: '' }))}
                >
                  Female icon
                </button>
                <button
                  type="button"
                  className={`btn btn--sm ${
                    draft.avatarType === 'male' && !draft.avatarUrl
                      ? 'btn--primary'
                      : 'btn--secondary'
                  }`}
                  onClick={() => setDraft((prev) => ({ ...prev, avatarType: 'male', avatarUrl: '' }))}
                >
                  Male icon
                </button>
              </div>
            </div>
            <div className="field">
              <label className="field__label">Customer Name *</label>
              <input
                type="text"
                className="input"
                required
                value={draft.customerName}
                onChange={(e) => setDraft((prev) => ({ ...prev, customerName: e.target.value }))}
                placeholder="e.g. Priya Sharma"
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label className="field__label">Category *</label>
              <select
                className="select"
                value={draft.category}
                onChange={(e) => onCategoryChange(e.target.value)}
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {getCategoryLabel(cat)}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="field__label">Tour or Event *</label>
              <select
                className="select"
                value={draft.eventId}
                onChange={(e) => onEventChange(e.target.value)}
              >
                {filteredEvents.length > 0 ? (
                  filteredEvents.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))
                ) : (
                  <option value="">No tours/events in this category</option>
                )}
              </select>
            </div>
          </div>

          <div className="field">
            <label className="field__label">Status</label>
            <select
              className="select"
              value={draft.status}
              onChange={(e) => setDraft((prev) => ({ ...prev, status: e.target.value }))}
            >
              <option value="Published">Published</option>
              <option value="Draft">Draft</option>
            </select>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn--primary"
            disabled={Boolean(existing) && !hasChanges}
            title={existing && !hasChanges ? 'No changes to save' : undefined}
          >
            {existing ? 'Save Changes' : 'Add Testimonial'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
