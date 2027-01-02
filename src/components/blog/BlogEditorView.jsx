'use client';

import './BlogEditorView.css';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminShell from '@/components/layout/AdminShell';
import AvatarBadge from '@/components/ui/AvatarBadge';
import MediaLibraryModal from './MediaLibraryModal';
import BlogPreviewModal from './BlogPreviewModal';
import { useAdmin } from '@/context/AdminContext';
import { defaultBlogDraft, evaluateBlogSeo, slugify } from '@/utils/formatters';

export default function BlogEditorView({ editBlogId = null }) {
  const router = useRouter();
  const { authReady, isAuthenticated, blogs, meta, profile, createBlog, updateBlog, uploadImage, showToast } = useAdmin();
  const blogCategories = meta?.blogCategories || [];
  const fallbackColors = meta?.fallbackColors || [];
  const textareaRef = useRef(null);
  const leftColRef = useRef(null);

  useEffect(() => {
    const el = leftColRef.current;
    if (!el) return undefined;

    const updateStickyTop = () => {
      const h = el.offsetHeight;
      const vh = window.innerHeight;
      const topOffset = 88;
      const bottomGap = 24;
      const stickyTop =
        h + topOffset + bottomGap <= vh ? topOffset : vh - h - bottomGap;
      el.style.setProperty('--blog-left-sticky-top', `${Math.round(stickyTop)}px`);
    };

    updateStickyTop();
    const ro = new ResizeObserver(updateStickyTop);
    ro.observe(el);
    window.addEventListener('resize', updateStickyTop);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateStickyTop);
    };
  }, [authReady, isAuthenticated]);

  const existing = editBlogId ? blogs.find((b) => b.id === editBlogId) : null;
  const [draft, setDraft] = useState(() =>
    existing
      ? JSON.parse(JSON.stringify(existing))
      : defaultBlogDraft(profile.adminName || '')
  );
  const [initialSnapshot] = useState(() => JSON.stringify(draft));
  const hasChanges = !existing || JSON.stringify(draft) !== initialSnapshot;
  const [slugManual, setSlugManual] = useState(Boolean(existing));
  const [mediaOpen, setMediaOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const update = (patch) => setDraft((prev) => ({ ...prev, ...patch }));
  const seo = evaluateBlogSeo(draft);

  const insertFormat = (type) => {
    const ta = textareaRef.current;
    const snippets = {
      h2: '\n## Section Heading\n',
      h3: '\n### Subheading\n',
      bold: '**bold text**',
      list: '\n- First point\n- Second point\n',
      table: '\n| Column 1 | Column 2 |\n| --- | --- |\n| Value 1 | Value 2 |\n',
      link: '[Explore upcoming trips](/events)',
      cta: '\n[Call Our Travel Expert](tel:+919816044210)\n',
    };
    const ins = snippets[type] || '';
    if (!ta) {
      update({ content: (draft.content || '') + ins });
      return;
    }
    const start = ta.selectionStart || 0;
    const end = ta.selectionEnd || 0;
    const next = draft.content.slice(0, start) + ins + draft.content.slice(end);
    update({ content: next });
    setTimeout(() => {
      ta.focus();
      ta.setSelectionRange(start + ins.length, start + ins.length);
    }, 0);
  };

  const handleCoverUpload = async (e) => {
    const file = (e.target.files || [])[0];
    e.target.value = '';
    if (!file) return;
    try {
      const media = await uploadImage(file, { folder: 'blogs', label: draft.title || file.name });
      if (media?.url) {
        update({ coverImage: media.url, coverImagePublicId: media.publicId || '' });
        showToast('Cover Uploaded', 'Blog cover saved to Cloudinary.', 'success');
      }
    } catch {}
  };

  const handleAvatarUpload = async (e) => {
    const file = (e.target.files || [])[0];
    e.target.value = '';
    if (!file) return;
    try {
      const media = await uploadImage(file, { folder: 'avatars', label: draft.authorName || 'Author' });
      if (media?.url) {
        update({ avatarUrl: media.url, avatarPublicId: media.publicId || '' });
        showToast('Avatar Uploaded', 'Author avatar saved to Cloudinary.', 'success');
      }
    } catch {}
  };

  const save = async (status) => {
    if (!draft.title.trim()) {
      showToast('Title Required', 'Please enter a blog title.', 'error');
      return;
    }
    if (existing && !hasChanges && status === existing.status) return;
    const payload = { ...draft, title: draft.title.trim(), status };
    if (existing) {
      const ok = await updateBlog(existing.id, payload);
      if (ok) router.push(`/blog/${existing.id}`);
    } else {
      const id = await createBlog(payload);
      if (id) router.push(`/blog/${id}`);
    }
  };

  return (
    <AdminShell
      title={existing ? 'Edit Blog Post' : 'Create Blog Post'}
      subtitle="2-column article composer with live SEO optimizer"
      actions={
        <>
          <button
            type="button"
            className="btn btn--secondary"
            disabled={Boolean(existing) && !hasChanges && existing.status === 'Draft'}
            title={existing && !hasChanges && existing.status === 'Draft' ? 'No changes to save' : undefined}
            onClick={() => save('Draft')}
          >
            Save Draft
          </button>
          <button
            type="button"
            className="btn btn--emerald"
            disabled={Boolean(existing) && !hasChanges && existing.status === 'Published'}
            title={existing && !hasChanges && existing.status === 'Published' ? 'No changes to save' : undefined}
            onClick={() => save('Published')}
          >
            Publish
          </button>
        </>
      }
    >
      <div className="blog-editor-grid">
        {/* Left Composer Column */}
        <section ref={leftColRef} className="card card--padded blog-editor-left">
          <div className="field">
            <label className="field__label">Title *</label>
            <input
              type="text"
              className="input"
              style={{ fontWeight: 700 }}
              value={draft.title}
              onChange={(e) => {
                const title = e.target.value;
                update({
                  title,
                  ...(!slugManual ? { slug: slugify(title) } : {}),
                });
              }}
              placeholder="e.g. Top 7 Weekend Getaways from Delhi Under ₹15,000"
            />
          </div>

          <div className="field">
            <label className="field__label">URL</label>
            <div className="slug-input-group">
              <span className="slug-input-group__prefix">yatracore.in/blog/</span>
              <input
                type="text"
                className="slug-input-group__input"
                value={draft.slug}
                onChange={(e) => {
                  setSlugManual(true);
                  update({ slug: slugify(e.target.value) });
                }}
                placeholder="your-post-url-slug"
              />
            </div>
          </div>

          <div className="field">
            <label className="field__label">Excerpt</label>
            <textarea
              rows={2}
              className="textarea"
              value={draft.excerpt || ''}
              onChange={(e) => update({ excerpt: e.target.value })}
              placeholder="Short summary shown on the blog listing page..."
            />
          </div>

          <div className="editor-shell">
            <div className="editor-toolbar">
              <div className="editor-toolbar__group">
                <button type="button" className="editor-tool-btn" onClick={() => insertFormat('h2')}>
                  H2
                </button>
                <button type="button" className="editor-tool-btn" onClick={() => insertFormat('h3')}>
                  H3
                </button>
                <button type="button" className="editor-tool-btn" onClick={() => insertFormat('bold')}>
                  Bold
                </button>
                <button type="button" className="editor-tool-btn" onClick={() => insertFormat('list')}>
                  List
                </button>
                <button type="button" className="editor-tool-btn" onClick={() => insertFormat('table')}>
                  Table
                </button>
                <button type="button" className="editor-tool-btn" onClick={() => insertFormat('link')}>
                  Link
                </button>
                <button type="button" className="editor-tool-btn" onClick={() => insertFormat('cta')}>
                  Call CTA
                </button>
              </div>
              <button
                type="button"
                className="btn btn--soft-pink btn--sm"
                onClick={() => setPreviewOpen(true)}
              >
                Preview Article
              </button>
            </div>
            <textarea
              ref={textareaRef}
              rows={11}
              className="textarea"
              value={draft.content || ''}
              onChange={(e) => update({ content: e.target.value })}
              placeholder="Write your article here... Use ## for H2 headings, ### for H3, - for bullet lists, and [Label](url) for links."
            />
          </div>

          <div style={{ fontSize: 11, color: 'var(--color-slate-400)', fontWeight: 600 }}>
            {seo.words} words · {seo.readMin} min read
          </div>

          <div className="field">
            <label className="field__label">
              Key Takeaways{' '}
              <span className="field__hint">(one bullet per line — shown at top of article)</span>
            </label>
            <textarea
              rows={3}
              className="textarea"
              value={draft.takeaways || ''}
              onChange={(e) => update({ takeaways: e.target.value })}
              placeholder="e.g. Book Volvo seats 3 weeks early for winter weekends."
            />
          </div>

          <div className="upload-panel">
            <div className="detail-bar">
              <div>
                <div className="card__title" style={{ fontSize: 13 }}>
                  Comparison / Data Table
                </div>
                <div className="card__subtitle">
                  Renders as a structured comparison table inside the published blog post.
                </div>
              </div>
              {draft.table ? (
                <button
                  type="button"
                  className="btn btn--soft-danger btn--sm"
                  onClick={() => update({ table: null })}
                >
                  Remove Table
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() =>
                    update({
                      table: {
                        title: 'Quick Comparison',
                        headers: ['Feature', 'Option A', 'Option B'],
                        rows: [
                          ['Duration', '3D / 2N', '5D / 4N'],
                          ['Starting Price', '₹8,500', '₹14,900'],
                        ],
                      },
                    })
                  }
                >
                  + Add Table
                </button>
              )}
            </div>

            {draft.table && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 10, borderTop: '1px solid var(--color-border)' }}>
                <input
                  type="text"
                  className="input input--sm"
                  value={draft.table.title || ''}
                  onChange={(e) => update({ table: { ...draft.table, title: e.target.value } })}
                  placeholder="Table title..."
                />
                <div className="compare-grid">
                  {draft.table.headers.map((h, i) => (
                    <input
                      key={i}
                      type="text"
                      className="input input--sm"
                      style={{ fontWeight: 700 }}
                      value={h}
                      onChange={(e) => {
                        const headers = [...draft.table.headers];
                        headers[i] = e.target.value;
                        update({ table: { ...draft.table, headers } });
                      }}
                    />
                  ))}
                </div>
                {draft.table.rows.map((row, ri) => (
                  <div key={ri} className="compare-grid">
                    {row.map((cell, ci) => (
                      <input
                        key={ci}
                        type="text"
                        className="input input--sm"
                        value={cell}
                        onChange={(e) => {
                          const rows = draft.table.rows.map((r) => [...r]);
                          rows[ri][ci] = e.target.value;
                          update({ table: { ...draft.table, rows } });
                        }}
                      />
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right Sidebar Column */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card card--padded" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3 className="card__title">Cover Image</h3>
            <div
              style={{
                aspectRatio: '16 / 9',
                borderRadius: 12,
                overflow: 'hidden',
                border: '1px solid var(--color-border)',
                backgroundColor: draft.fallbackColor || '#10172A',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {draft.coverImage ? (
                <img
                  src={draft.coverImage}
                  alt={draft.coverAlt || 'Cover preview'}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.75)', fontWeight: 600 }}>
                  No cover image uploaded yet
                </span>
              )}
            </div>
            <div className="row-actions">
              <label className="btn btn--emerald btn--sm flex-1" style={{ cursor: 'pointer' }}>
                + Upload cover
                <input type="file" accept="image/*" className="sr-only" onChange={handleCoverUpload} />
              </label>
              <button
                type="button"
                className="btn btn--secondary btn--sm flex-1"
                onClick={() => setMediaOpen(true)}
              >
                Media library
              </button>
            </div>
            <div className="field">
              <label className="field__label">Cover image alt text</label>
              <input
                type="text"
                className="input input--sm"
                value={draft.coverAlt || ''}
                onChange={(e) => update({ coverAlt: e.target.value })}
                placeholder="Describe the cover photo for SEO"
              />
            </div>
            <div className="field">
              <label className="field__label">Fallback cover colour</label>
              <div className="color-swatches">
                {fallbackColors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`color-swatch ${draft.fallbackColor === c ? 'color-swatch--active' : ''}`}
                    style={{ backgroundColor: c }}
                    onClick={() => update({ fallbackColor: c })}
                    aria-label={`Color ${c}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="card card--padded" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3 className="card__title">Author &amp; Avatar</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <AvatarBadge
                name={draft.authorName || profile.adminName}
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
                  onClick={() => update({ avatarType: 'female', avatarUrl: '' })}
                >
                  Female
                </button>
                <button
                  type="button"
                  className={`btn btn--sm ${
                    draft.avatarType === 'male' && !draft.avatarUrl
                      ? 'btn--primary'
                      : 'btn--secondary'
                  }`}
                  onClick={() => update({ avatarType: 'male', avatarUrl: '' })}
                >
                  Male
                </button>
              </div>
            </div>
            <div className="field">
              <label className="field__label">Author name</label>
              <input
                type="text"
                className="input input--sm"
                value={draft.authorName || ''}
                onChange={(e) => update({ authorName: e.target.value })}
              />
            </div>
          </div>

          <div className="card card--padded" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3 className="card__title">Publishing</h3>
            <div className="field">
              <label className="field__label">Status</label>
              <select
                className="select select--sm"
                value={draft.status}
                onChange={(e) => update({ status: e.target.value })}
              >
                <option value="Draft">Draft</option>
                <option value="Published">Published</option>
              </select>
            </div>
            <div className="field">
              <label className="field__label">Publish date</label>
              <input
                type="date"
                className="input input--sm"
                value={draft.publishDate || ''}
                onChange={(e) => update({ publishDate: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field__label">Category</label>
              <select
                className="select select--sm"
                value={draft.category}
                onChange={(e) => update({ category: e.target.value })}
              >
                {blogCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="card card--padded" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="detail-bar">
              <h3 className="card__title">SEO Optimizer</h3>
              <span className="badge badge--sm badge--pink">
                {seo.score}/{seo.total}
              </span>
            </div>
            <div className="field">
              <label className="field__label">Focus keyword</label>
              <input
                type="text"
                className="input input--sm"
                value={draft.focusKeyword || ''}
                onChange={(e) => update({ focusKeyword: e.target.value })}
                placeholder="e.g. weekend getaways from delhi"
              />
            </div>
            <div className="field">
              <label className="field__label">
                Meta title{' '}
                <span className="field__hint">({String(draft.metaTitle || '').length}/60)</span>
              </label>
              <input
                type="text"
                className="input input--sm"
                value={draft.metaTitle || ''}
                onChange={(e) => update({ metaTitle: e.target.value })}
              />
            </div>
            <div className="field">
              <label className="field__label">
                Meta description{' '}
                <span className="field__hint">({String(draft.metaDesc || '').length}/160)</span>
              </label>
              <textarea
                rows={3}
                className="textarea"
                style={{ fontSize: 12 }}
                value={draft.metaDesc || ''}
                onChange={(e) => update({ metaDesc: e.target.value })}
              />
            </div>
            <div className="seo-preview">
              <div className="seo-preview__eyebrow">Google preview</div>
              <div className="seo-preview__url">yatracore.in › blog › {draft.slug || '...'}</div>
              <div className="seo-preview__title">
                {draft.metaTitle || draft.title || 'Your post title'}
              </div>
              <div className="seo-preview__desc line-clamp-2">
                {draft.metaDesc ||
                  draft.excerpt ||
                  'Add a meta description so Google shows your own summary.'}
              </div>
            </div>
            <ul className="seo-checklist">
              {seo.checks.map((c, idx) => (
                <li
                  key={idx}
                  className={`seo-checklist__item ${c.pass ? 'seo-checklist__item--pass' : ''}`}
                >
                  <span>{c.pass ? '✓' : '•'}</span>
                  <span>{c.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      <MediaLibraryModal
        isOpen={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={(m) => {
          update({ coverImage: m.url });
          showToast('Cover Selected', m.label, 'success');
        }}
      />

      <BlogPreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        draft={draft}
        fallbackAuthor={profile.adminName}
      />
    </AdminShell>
  );
}
