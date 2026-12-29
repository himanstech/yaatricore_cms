'use client';

import './FaqsView.css';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import AdminShell from '@/components/layout/AdminShell';
import FaqModal from './FaqModal';
import FaqTabModal from './FaqTabModal';
import { useAdmin } from '@/context/AdminContext';

export default function FaqsView() {
  const { faqTabs, faqs, addFaqTab, deleteFaqTab, saveFaq, deleteFaq } = useAdmin();
  const [activeTab, setActiveTab] = useState(faqTabs[0] || 'General');
  const [openIndex, setOpenIndex] = useState(0);
  const [tabModalOpen, setTabModalOpen] = useState(false);
  const [faqModal, setFaqModal] = useState(null); // { existing }

  const safeTab = faqTabs.includes(activeTab) ? activeTab : faqTabs[0];
  const tabFaqs = faqs.filter((f) => f.tab === safeTab);
  const canDeleteActive = faqTabs.length > 1 && tabFaqs.length === 0;

  return (
    <AdminShell
      title="FAQs"
      subtitle="Manage tabbed frequently asked questions"
      actions={
        <>
          <button type="button" className="btn btn--secondary" onClick={() => setTabModalOpen(true)}>
            + Add Tab
          </button>
          <button type="button" className="btn btn--primary" onClick={() => setFaqModal({ existing: null })}>
            + Add FAQ
          </button>
        </>
      }
    >
      <section className="card card--padded" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div>
          <h2 className="card__title" style={{ fontSize: 17 }}>
            Frequently Asked Questions
          </h2>
          <p className="card__subtitle" style={{ fontSize: 12, marginTop: 4 }}>
            Organize questions by category tab. Empty categories stay Unpublished (Draft) and can be
            deleted anytime.
          </p>
        </div>

        <div className="tab-pills no-scrollbar">
          {faqTabs.map((tab) => {
            const isActive = tab === safeTab;
            const count = faqs.filter((f) => f.tab === tab).length;
            const isEmpty = count === 0;
            const canDelete = faqTabs.length > 1 && isEmpty;
            return (
              <div key={tab} className={`tab-pill ${isActive ? 'tab-pill--active' : ''}`}>
                <button
                  type="button"
                  className="tab-pill__btn"
                  onClick={() => {
                    setActiveTab(tab);
                    setOpenIndex(0);
                  }}
                >
                  <span>{tab}</span>
                  <span className="tab-pill__count">{count}</span>
                  {isEmpty && (
                    <span className="tab-pill__draft" title="Unpublished until at least 1 FAQ is added">
                      Draft
                    </span>
                  )}
                </button>
                {canDelete && (
                  <button
                    type="button"
                    className="tab-pill__delete"
                    aria-label={`Delete ${tab} tab`}
                    onClick={() => {
                      const ok = deleteFaqTab(tab);
                      if (ok && safeTab === tab) {
                        const fallback = faqTabs.find((t) => t !== tab);
                        if (fallback) setActiveTab(fallback);
                      }
                    }}
                  >
                    ✕
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {tabFaqs.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.id}
                className={`accordion-item ${isOpen ? 'accordion-item--open' : ''}`}
              >
                <div className="accordion-item__head">
                  <button
                    type="button"
                    className="accordion-item__trigger"
                    onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={16}
                      style={{
                        flexShrink: 0,
                        color: isOpen ? 'var(--color-pink-soft)' : 'var(--color-slate-400)',
                        transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s ease',
                      }}
                    />
                  </button>
                  <div className="row-actions" style={{ gap: 6, flexShrink: 0 }}>
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm"
                      onClick={() => setFaqModal({ existing: item })}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn--soft-danger btn--sm"
                      onClick={() => deleteFaq(item.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
                {isOpen && <div className="accordion-item__body">{item.a}</div>}
              </div>
            );
          })}

          {tabFaqs.length === 0 && (
            <div
              className="dropzone dropzone--full"
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}
            >
              <span className="badge badge--warning badge--sm">Unpublished</span>
              <div className="dropzone__title">No FAQs under &ldquo;{safeTab}&rdquo; yet</div>
              <div className="dropzone__sub">
                This category will not be published until you add at least one FAQ.
              </div>
              <div className="row-actions" style={{ justifyContent: 'center', marginTop: 4 }}>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => setFaqModal({ existing: null })}
                >
                  + Add First FAQ
                </button>
                {canDeleteActive && (
                  <button
                    type="button"
                    className="btn btn--soft-danger"
                    onClick={() => {
                      const ok = deleteFaqTab(safeTab);
                      if (ok) {
                        const fallback = faqTabs.find((t) => t !== safeTab);
                        if (fallback) setActiveTab(fallback);
                      }
                    }}
                  >
                    Delete Category
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      <FaqTabModal
        isOpen={tabModalOpen}
        onClose={() => setTabModalOpen(false)}
        onAdd={(name) => {
          addFaqTab(name);
          setActiveTab(name);
          setOpenIndex(0);
        }}
      />

      <FaqModal
        isOpen={Boolean(faqModal)}
        onClose={() => setFaqModal(null)}
        tabs={faqTabs}
        existing={faqModal?.existing}
        defaultTab={safeTab}
        onSave={(id, payload) => {
          saveFaq(id, payload);
          setActiveTab(payload.tab);
          setOpenIndex(0);
        }}
      />
    </AdminShell>
  );
}
