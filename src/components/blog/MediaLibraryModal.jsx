'use client';

import './MediaLibraryModal.css';

import Modal from '@/components/ui/Modal';
import { useAdmin } from '@/context/AdminContext';

export default function MediaLibraryModal({ isOpen, onClose, onSelect }) {
  const { mediaItems } = useAdmin();
  const items = Array.isArray(mediaItems) ? mediaItems : [];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Media Library" size="lg">
      <div className="modal-body">
        {items.length > 0 ? (
          <div className="media-grid">
            {items.map((m) => (
              <button
                key={m.id || m._id || m.url}
                type="button"
                className="media-option"
                onClick={() => {
                  onSelect(m);
                  onClose();
                }}
              >
                <img src={m.url} alt={m.label || 'Media asset'} />
                <div className="media-option__label">{m.label || 'Untitled Image'}</div>
              </button>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            No media items uploaded yet. Upload a cover image to add it to your Cloudinary library.
          </div>
        )}
      </div>
    </Modal>
  );
}
