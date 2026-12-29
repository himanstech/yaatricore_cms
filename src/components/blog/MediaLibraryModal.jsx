'use client';

import './MediaLibraryModal.css';

import Modal from '@/components/ui/Modal';
import { MEDIA_LIBRARY_PRESETS } from '@/data/constants';

export default function MediaLibraryModal({ isOpen, onClose, onSelect }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Media Library" size="lg">
      <div className="modal-body">
        <div className="media-grid">
          {MEDIA_LIBRARY_PRESETS.map((m) => (
            <button
              key={m.id}
              type="button"
              className="media-option"
              onClick={() => {
                onSelect(m);
                onClose();
              }}
            >
              <img src={m.url} alt={m.label} />
              <div className="media-option__label">{m.label}</div>
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}
