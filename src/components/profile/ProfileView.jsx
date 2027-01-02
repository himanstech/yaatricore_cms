'use client';

import './ProfileView.css';

import { useState } from 'react';
import { Camera, Lock } from 'lucide-react';
import AdminShell from '@/components/layout/AdminShell';
import { useAdmin } from '@/context/AdminContext';
import { getInitials } from '@/utils/formatters';

export default function ProfileView() {
  const { profile, userEmail, updateProfile, setActiveModal } = useAdmin();
  const [editing, setEditing] = useState(false);
  const [adminName, setAdminName] = useState(profile.adminName);
  const [gender, setGender] = useState(profile.gender);
  const [email, setEmail] = useState(userEmail);
  const [phone, setPhone] = useState(profile.phone);

  const startEdit = () => {
    setAdminName(profile.adminName);
    setGender(profile.gender);
    setEmail(userEmail);
    setPhone(profile.phone);
    setEditing(true);
  };

  const hasChanges =
    !editing ||
    adminName.trim() !== (profile.adminName || '').trim() ||
    gender !== profile.gender ||
    email.trim() !== (userEmail || '').trim() ||
    phone.trim() !== (profile.phone || '').trim();

  const handleSave = async (e) => {
    e.preventDefault();
    if (!hasChanges) return;
    const res = await updateProfile({
      adminName: adminName.trim(),
      gender,
      email: email.trim(),
      phone: phone.trim(),
    });
    if (res?.ok) setEditing(false);
  };

  const handleAvatarUpload = async (e) => {
    const file = (e.target.files || [])[0];
    e.target.value = '';
    if (!file) return;
    await updateProfile({ adminName: profile.adminName }, file);
  };

  const handleRemoveAvatar = async () => {
    await updateProfile({ avatarUrl: '' });
  };

  return (
    <AdminShell
      title="My Profile"
      subtitle="Manage your personal details and account security"
      containerSize="profile"
    >
      <section className="card">
        <div className="profile-banner" />
        <div className="profile-header-body">
          <div className="profile-identity">
            <div className="profile-avatar-wrap">
              <div className="profile-avatar-lg">
                {profile.avatarUrl ? (
                  <img src={profile.avatarUrl} alt={profile.adminName} />
                ) : (
                  getInitials(profile.adminName)
                )}
              </div>
              <label className="profile-avatar-edit" title="Change profile picture">
                <Camera size={15} />
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={handleAvatarUpload}
                />
              </label>
            </div>
            <div>
              <h2 className="profile-name">{profile.adminName}</h2>
              <p className="profile-email">{userEmail}</p>
              <div className="profile-badges">
                <span className="badge badge--pink">{profile.gender || 'Male'}</span>
                <span className="badge badge--neutral">{profile.phone}</span>
              </div>
            </div>
          </div>

          {profile.avatarUrl && (
            <button type="button" className="btn btn--soft-danger" onClick={handleRemoveAvatar}>
              Remove Photo
            </button>
          )}
        </div>
      </section>

      <section className="card">
        <div className="card__header">
          <div>
            <h3 className="card__title">Personal Information</h3>
            <p className="card__subtitle">
              {editing
                ? 'Update your details and click Save Changes'
                : 'Your name, gender, email address, and phone number'}
            </p>
          </div>
          {!editing && (
            <button type="button" className="btn btn--soft-pink" onClick={startEdit}>
              Edit
            </button>
          )}
        </div>
        <form
          onSubmit={handleSave}
          className="card--padded"
          style={{ display: 'flex', flexDirection: 'column', gap: 18 }}
        >
          <div className="grid-2">
            <div className="field">
              <label htmlFor="prof-name" className="field__label">
                Full Name *
              </label>
              <input
                id="prof-name"
                type="text"
                className="input"
                required
                disabled={!editing}
                value={editing ? adminName : profile.adminName}
                onChange={(e) => setAdminName(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="prof-gender" className="field__label">
                Gender *
              </label>
              <select
                id="prof-gender"
                className="select"
                disabled={!editing}
                value={editing ? gender : profile.gender}
                onChange={(e) => setGender(e.target.value)}
              >
                {['Male', 'Female', 'Other', 'Prefer not to say'].map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="prof-email" className="field__label">
                Email Address *
              </label>
              <input
                id="prof-email"
                type="email"
                className="input"
                required
                disabled={!editing}
                value={editing ? email : userEmail}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="prof-phone" className="field__label">
                Phone Number *
              </label>
              <input
                id="prof-phone"
                type="tel"
                className="input"
                required
                disabled={!editing}
                value={editing ? phone : profile.phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          {editing && (
            <div
              className="row-actions"
              style={{
                justifyContent: 'flex-end',
                paddingTop: 14,
                borderTop: '1px solid var(--color-border)',
              }}
            >
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => setEditing(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn--primary"
                disabled={!hasChanges}
                title={!hasChanges ? 'No changes to save' : undefined}
              >
                Save Changes
              </button>
            </div>
          )}
        </form>
      </section>

      <section className="card card--padded security-card">
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
          <div className="security-card__icon">
            <Lock size={19} />
          </div>
          <div>
            <h3 className="card__title">Account Security</h3>
            <p className="card__subtitle" style={{ fontSize: 12, marginTop: 4 }}>
              Password last changed:{' '}
              <strong style={{ color: 'var(--color-white)' }}>{profile.passwordLastChanged}</strong>
            </p>
          </div>
        </div>
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => setActiveModal('change-password')}
        >
          Change Password
        </button>
      </section>
    </AdminShell>
  );
}
