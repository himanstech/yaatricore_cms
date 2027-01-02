'use client';

import { useEffect, useState } from 'react';
import Modal from '@/components/ui/Modal';
import AvatarBadge from '@/components/ui/AvatarBadge';
import { useAdmin } from '@/context/AdminContext';

export default function HostModal({ isOpen, onClose, existing, onSave }) {
  const { uploadImage, meta } = useAdmin();
  const cities = Array.isArray(meta?.cities) ? meta.cities : [];

  const [draft, setDraft] = useState({
    name: '',
    role: 'Trip Host',
    email: '',
    phone: '',
    city: '',
    bio: '',
    avatarUrl: '',
    avatarPublicId: '',
    status: 'Active',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (existing) {
      setDraft({
        name: existing.name || '',
        role: existing.role || 'Trip Host',
        email: existing.email || '',
        phone: existing.phone || '',
        city: existing.city || '',
        bio: existing.bio || '',
        avatarUrl: existing.avatarUrl || '',
        avatarPublicId: existing.avatarPublicId || '',
        status: existing.status || 'Active',
      });
    } else {
      setDraft({
        name: '',
        role: 'Trip Host',
        email: '',
        phone: '',
        city: cities[0] || '',
        bio: '',
        avatarUrl: '',
        avatarPublicId: '',
        status: 'Active',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, existing]);

  const handleAvatarUpload = async (e) => {
    const file = (e.target.files || [])[0];
    e.target.value = '';
    if (!file) return;
    try {
      const media = await uploadImage(file, {
        folder: 'avatars',
        label: draft.name || 'Host Avatar',
      });
      if (media?.url) {
        setDraft((prev) => ({
          ...prev,
          avatarUrl: media.url,
          avatarPublicId: media.publicId || '',
        }));
      }
    } catch {
      // toast handled by uploadImage
    }
  };

  const hasChanges =
    !existing ||
    draft.name.trim() !== (existing.name || '').trim() ||
    draft.role.trim() !== (existing.role || 'Trip Host').trim() ||
    draft.email.trim() !== (existing.email || '').trim() ||
    draft.phone.trim() !== (existing.phone || '').trim() ||
    draft.city.trim() !== (existing.city || '').trim() ||
    draft.bio.trim() !== (existing.bio || '').trim() ||
    (draft.avatarUrl || '') !== (existing.avatarUrl || '') ||
    draft.status !== (existing.status || 'Active');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!draft.name.trim() || !hasChanges) return;
    setSaving(true);
    try {
      const ok = await onSave(existing?.id || null, {
        ...draft,
        name: draft.name.trim(),
        role: draft.role.trim() || 'Trip Host',
        email: draft.email.trim(),
        phone: draft.phone.trim(),
        city: draft.city.trim(),
        bio: draft.bio.trim(),
      });
      if (ok) onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      eyebrow="Event Host"
      title={existing ? 'Edit Host' : 'Add Host'}
    >
      <form onSubmit={handleSubmit}>
        <div className="modal-body">
          <div className="upload-panel">
            <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-slate-400)' }}>
              Host Profile Photo
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <AvatarBadge
                name={draft.name || 'YH'}
                avatarUrl={draft.avatarUrl}
                size="lg"
                onUpload={handleAvatarUpload}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {draft.avatarUrl ? (
                  <button
                    type="button"
                    className="btn btn--soft-danger btn--sm"
                    style={{ alignSelf: 'flex-start' }}
                    onClick={() => setDraft((prev) => ({ ...prev, avatarUrl: '', avatarPublicId: '' }))}
                  >
                    Remove photo
                  </button>
                ) : (
                  <span style={{ fontSize: 12, color: 'var(--color-slate-400)' }}>
                    Click the camera icon to upload a photo
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label className="field__label">Host Name *</label>
              <input
                type="text"
                className="input"
                required
                value={draft.name}
                onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g. Rohan Kulkarni"
              />
            </div>
            <div className="field">
              <label className="field__label">Role / Title</label>
              <input
                type="text"
                className="input"
                value={draft.role}
                onChange={(e) => setDraft((prev) => ({ ...prev, role: e.target.value }))}
                placeholder="e.g. Lead Trip Captain"
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label className="field__label">Email</label>
              <input
                type="email"
                className="input"
                value={draft.email}
                onChange={(e) => setDraft((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="host@example.com"
              />
            </div>
            <div className="field">
              <label className="field__label">Phone</label>
              <input
                type="text"
                className="input"
                value={draft.phone}
                onChange={(e) => setDraft((prev) => ({ ...prev, phone: e.target.value }))}
                placeholder="+91 98765 43210"
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label className="field__label">Base City</label>
              <input
                type="text"
                list="host-city-options"
                className="input"
                value={draft.city}
                onChange={(e) => setDraft((prev) => ({ ...prev, city: e.target.value }))}
                placeholder="e.g. Mumbai"
              />
              <datalist id="host-city-options">
                {cities.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div className="field">
              <label className="field__label">Status</label>
              <select
                className="select"
                value={draft.status}
                onChange={(e) => setDraft((prev) => ({ ...prev, status: e.target.value }))}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label className="field__label">Short Bio</label>
            <textarea
              rows={2}
              className="textarea"
              value={draft.bio}
              onChange={(e) => setDraft((prev) => ({ ...prev, bio: e.target.value }))}
              placeholder="Brief experience or hosting style..."
            />
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn--primary"
            disabled={saving || (Boolean(existing) && !hasChanges)}
            title={existing && !hasChanges ? 'No changes to save' : undefined}
          >
            {saving ? 'Saving...' : existing ? 'Save Changes' : 'Add Host'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
