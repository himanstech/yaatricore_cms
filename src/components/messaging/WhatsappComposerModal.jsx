'use client';

import './WhatsappComposerModal.css';

import { useEffect, useState } from 'react';
import Modal from '@/components/ui/Modal';

export default function WhatsappComposerModal({
  isOpen,
  onClose,
  eyebrow = 'Send WhatsApp',
  title,
  recipientText,
  initialBody = '',
  templates,
  onSend,
}) {
  const [body, setBody] = useState(initialBody);
  const [tpl, setTpl] = useState('');

  useEffect(() => {
    if (isOpen) {
      setBody(initialBody);
      setTpl('');
    }
  }, [isOpen, initialBody]);

  const applyTemplate = (val) => {
    setTpl(val);
    if (!templates) return;
    const found = templates.find((t) => t.id === val);
    if (found) setBody(found.body);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSend({ body });
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} eyebrow={eyebrow} eyebrowTone="emerald" title={title}>
      <form onSubmit={handleSubmit}>
        <div className="modal-body">
          <div className="callout callout--emerald">
            <strong>To:</strong> <strong style={{ color: 'var(--color-white)' }}>{recipientText}</strong>
          </div>

          {templates?.length > 0 && (
            <div className="field">
              <label className="field__label">Quick Template</label>
              <select className="select" value={tpl} onChange={(e) => applyTemplate(e.target.value)}>
                <option value="">-- Choose a template --</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="field">
            <label className="field__label">WhatsApp Message *</label>
            <textarea
              rows={5}
              className="textarea"
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write your WhatsApp message..."
            />
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--emerald">
            Send WhatsApp
          </button>
        </div>
      </form>
    </Modal>
  );
}
