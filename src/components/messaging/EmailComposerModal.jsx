'use client';

import './EmailComposerModal.css';

import { useEffect, useState } from 'react';
import Modal from '@/components/ui/Modal';

export default function EmailComposerModal({
  isOpen,
  onClose,
  eyebrow = 'Send Email',
  title,
  recipientText,
  initialSubject = '',
  initialBody = '',
  templates,
  onSend,
}) {
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState(initialBody);
  const [tpl, setTpl] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSubject(initialSubject);
      setBody(initialBody);
      setTpl('');
    }
  }, [isOpen, initialSubject, initialBody]);

  const applyTemplate = (val) => {
    setTpl(val);
    if (!templates) return;
    const found = templates.find((t) => t.id === val);
    if (found) {
      setSubject(found.subject);
      setBody(found.body);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSend({ subject, body });
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} eyebrow={eyebrow} eyebrowTone="blue" title={title}>
      <form onSubmit={handleSubmit}>
        <div className="modal-body">
          <div className="callout">
            <strong style={{ color: 'var(--color-slate-400)' }}>To:</strong>{' '}
            <strong style={{ color: 'var(--color-white)' }}>{recipientText}</strong>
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
            <label className="field__label">Subject *</label>
            <input
              type="text"
              className="input"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>

          <div className="field">
            <label className="field__label">Message Body *</label>
            <textarea
              rows={5}
              className="textarea"
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write your email message..."
            />
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--blue">
            Send Email
          </button>
        </div>
      </form>
    </Modal>
  );
}
