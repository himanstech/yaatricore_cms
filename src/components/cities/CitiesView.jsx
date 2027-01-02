'use client';

import './CitiesView.css';

import { useMemo, useState } from 'react';
import { MapPin, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import AdminShell from '@/components/layout/AdminShell';
import Modal from '@/components/ui/Modal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { PageSkeleton } from '@/components/ui/MuiLoaders';
import { useAdmin } from '@/context/AdminContext';
import { getCategoryLabel } from '@/utils/formatters';

export default function CitiesView() {
  const { cities, events, meta, createCity, updateCity, deleteCity, showToast, isLoadingData } = useAdmin();
  const categories =
    Array.isArray(meta?.categories) && meta.categories.length
      ? meta.categories
      : Object.keys(meta?.subcategories || {});
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({ name: '', state: '', active: true });
  const [saving, setSaving] = useState(false);

  const eventStats = useMemo(() => {
    const map = {};
    const ensure = (key) => {
      if (!map[key]) map[key] = { total: 0, active: 0, byCategory: {} };
      return map[key];
    };
    for (const ev of events) {
      const primary = String(ev.city || ev.departureCity || '').trim().toLowerCase();
      const dep = String(ev.departureCity || '').trim().toLowerCase();
      if (primary) {
        const s = ensure(primary);
        s.total += 1;
        if (ev.status === 'Live' || ev.status === 'Sold Out') s.active += 1;
        const cat = ev.category || 'Other';
        s.byCategory[cat] = (s.byCategory[cat] || 0) + 1;
      }
      if (dep && dep !== primary && (ev.status === 'Live' || ev.status === 'Sold Out')) {
        ensure(dep).active += 1;
      }
    }
    return map;
  }, [events]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cities.filter((c) => {
      if (!q) return true;
      return `${c.name} ${c.state || ''}`.toLowerCase().includes(q);
    });
  }, [cities, search]);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', state: '', active: true });
    setModalOpen(true);
  };

  const openEdit = (city) => {
    setEditing(city);
    setForm({
      name: city.name || '',
      state: city.state || '',
      active: city.active !== false,
    });
    setModalOpen(true);
  };

  const hasCityChanges =
    !editing ||
    form.name.trim() !== (editing.name || '').trim() ||
    form.state.trim() !== (editing.state || '').trim() ||
    Boolean(form.active) !== (editing.active !== false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !hasCityChanges) return;
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      state: form.state.trim(),
      active: Boolean(form.active),
    };
    const ok = editing
      ? await updateCity(editing.id || editing._id, payload)
      : await createCity(payload);
    setSaving(false);
    if (ok) setModalOpen(false);
  };

  const handleToggleActive = async (city) => {
    await updateCity(city.id || city._id, { active: city.active === false });
  };

  const activeCount = cities.filter((c) => c.active !== false).length;

  if (isLoadingData && cities.length === 0) {
    return (
      <AdminShell
        title="Destination Cities"
        subtitle="Manage active cities shown in event creation and website dropdowns"
      >
        <PageSkeleton variant="list" rows={5} />
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title="Destination Cities"
      subtitle="Manage active cities shown in event creation and website dropdowns"
      actions={
        <button type="button" className="btn btn--primary" onClick={openAdd}>
          <Plus size={15} />
          <span>Add City</span>
        </button>
      }
    >
      <div className="toolbar">
        <div className="search-wrap">
          <Search size={16} className="search-wrap__icon" />
          <input
            type="text"
            className="input search-wrap__input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search destination city or state..."
          />
        </div>
        <div className="cities-summary-pill">
          <MapPin size={13} />
          <span>
            {activeCount} active / {cities.length} total
          </span>
        </div>
      </div>

      <section className="card">
        <div className="card__header">
          <div>
            <h2 className="card__title">Cities ({filtered.length})</h2>
            <p className="card__subtitle">
              Only active destination cities appear in Create Event and the website location dropdown
            </p>
          </div>
        </div>

        <div className="card__divider-list">
          {filtered.map((city) => {
            const stats = eventStats[String(city.name || '').trim().toLowerCase()] || {
              total: 0,
              active: 0,
              byCategory: {},
            };
            const count = stats.total;
            const activeEventCount = stats.active;
            const isActive = city.active !== false;
            return (
              <div key={city.id || city._id || city.name} className="list-row">
                <div className="cities-row__left">
                  <div className={`cities-row__icon ${isActive ? '' : 'cities-row__icon--muted'}`}>
                    <MapPin size={16} />
                  </div>
                  <div className="list-row__main">
                    <div className="list-row__title-row">
                      <span className="list-row__title">{city.name}</span>
                      <span className={`badge ${isActive ? 'badge--success' : 'badge--neutral'}`}>
                        {isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <div className="list-row__meta">
                      {city.state || 'No state set'} · <strong>{count}</strong>{' '}
                      {count === 1 ? 'event' : 'events'}
                    </div>
                    <div className="cities-cat-counts">
                      {categories.map((cat) => {
                        const catCount = stats.byCategory[cat] || 0;
                        const toneClass =
                          cat === 'Group Trips'
                            ? 'cities-cat-chip--trips'
                            : cat === 'Group Experiences'
                            ? 'cities-cat-chip--exp'
                            : 'cities-cat-chip--things';
                        return (
                          <span
                            key={cat}
                            className={`cities-cat-chip ${toneClass} ${
                              catCount === 0 ? 'cities-cat-chip--zero' : ''
                            }`}
                          >
                            {getCategoryLabel(cat)}: <strong>{catCount}</strong>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="cities-row__actions">
                  <button
                    type="button"
                    className={`btn btn--sm ${isActive ? 'btn--secondary' : 'btn--emerald'}`}
                    onClick={() => handleToggleActive(city)}
                  >
                    {isActive ? 'Hide' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    className="btn-icon"
                    onClick={() => openEdit(city)}
                    aria-label={`Edit ${city.name}`}
                    title="Edit city"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    className={`btn-icon cities-row__delete ${
                      activeEventCount > 0 ? 'cities-row__delete--blocked' : ''
                    }`}
                    onClick={() => {
                      if (activeEventCount > 0) {
                        showToast(
                          'Cannot Delete City',
                          `"${city.name}" has ${activeEventCount} active event${
                            activeEventCount === 1 ? '' : 's'
                          } running. Close or reassign them first.`,
                          'warning'
                        );
                        return;
                      }
                      setDeleteTarget(city);
                    }}
                    aria-label={
                      activeEventCount > 0
                        ? `Cannot delete ${city.name} (${activeEventCount} active events)`
                        : `Delete ${city.name}`
                    }
                    title={
                      activeEventCount > 0
                        ? `Cannot delete — ${activeEventCount} active event${
                            activeEventCount === 1 ? '' : 's'
                          } running`
                        : 'Delete city'
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="empty-state">
              No destination cities match your search.
            </div>
          )}
        </div>
      </section>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        eyebrow="Destination City"
        title={editing ? 'Edit City' : 'Add Destination City'}
        size="sm"
      >
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="field">
              <label className="field__label">City Name *</label>
              <input
                type="text"
                className="input"
                required
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g. Jaipur, Goa, Pune"
              />
            </div>

            <div className="field">
              <label className="field__label">State</label>
              <input
                type="text"
                className="input"
                value={form.state}
                onChange={(e) => setForm((prev) => ({ ...prev, state: e.target.value }))}
                placeholder="e.g. Rajasthan, Goa, Maharashtra"
              />
            </div>

            <div className="cities-toggle-row">
              <div>
                <div className="cities-toggle-row__title">Show on Website &amp; Event Builder</div>
                <div className="cities-toggle-row__sub">
                  Inactive cities are hidden from all dropdowns.
                </div>
              </div>
              <label className="cities-switch">
                <input
                  type="checkbox"
                  checked={Boolean(form.active)}
                  onChange={(e) => setForm((prev) => ({ ...prev, active: e.target.checked }))}
                />
                <span className="cities-switch__track" />
              </label>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn--primary"
              disabled={saving || (Boolean(editing) && !hasCityChanges)}
              title={editing && !hasCityChanges ? 'No changes to save' : undefined}
            >
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add City'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteCity(deleteTarget.id || deleteTarget._id);
          }
          setDeleteTarget(null);
        }}
        title="Delete Destination City?"
        message={
          deleteTarget ? (
            <>
              Remove <strong>{deleteTarget.name}</strong> from destination city dropdowns? Existing
              events in this city will not be deleted.
            </>
          ) : null
        }
        confirmLabel="Delete City"
        tone="danger"
      />
    </AdminShell>
  );
}
