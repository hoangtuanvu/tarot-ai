import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ImagePlus, Plus, Save, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { apiClient } from '../services/api';

interface AdminArticlesScreenProps {
  onNavigate: (screen: string, articleId?: string) => void;
}

type ArticleFormState = {
  slug: string;
  category: string;
  cover_image_url: string;
  title_vi: string;
  title_en: string;
  excerpt_vi: string;
  excerpt_en: string;
  content_vi: string;
  content_en: string;
  read_time_minutes: string;
  is_featured: boolean;
  is_published: boolean;
};

type AdminArticle = ArticleFormState & {
  id: number;
};

const DEFAULT_FORM: ArticleFormState = {
  slug: '',
  category: 'healing',
  cover_image_url: '',
  title_vi: '',
  title_en: '',
  excerpt_vi: '',
  excerpt_en: '',
  content_vi: '',
  content_en: '',
  read_time_minutes: '',
  is_featured: false,
  is_published: false,
};

type FieldErrorState = Partial<Record<keyof ArticleFormState, string>>;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function buildFormFromArticle(article: AdminArticle): ArticleFormState {
  return {
    slug: article.slug,
    category: article.category,
    cover_image_url: article.cover_image_url || '',
    title_vi: article.title_vi,
    title_en: article.title_en,
    excerpt_vi: article.excerpt_vi,
    excerpt_en: article.excerpt_en,
    content_vi: article.content_vi,
    content_en: article.content_en,
    read_time_minutes: article.read_time_minutes ? String(article.read_time_minutes) : '',
    is_featured: article.is_featured,
    is_published: article.is_published,
  };
}

function normalizeSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function parseCurrentUser() {
  const raw = localStorage.getItem('user_data');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as { is_admin?: boolean; email?: string };
  } catch {
    return null;
  }
}

export function AdminArticlesScreen({ onNavigate }: AdminArticlesScreenProps) {
  const { t } = useTranslation('adminArticles');
  const [items, setItems] = useState<AdminArticle[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [form, setForm] = useState<ArticleFormState>(DEFAULT_FORM);
  const [searchText, setSearchText] = useState('');
  const [draftOnly, setDraftOnly] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrorState>({});
  const [touched, setTouched] = useState<Partial<Record<keyof ArticleFormState, boolean>>>({});

  const currentUser = useMemo(parseCurrentUser, []);
  const isAdmin = Boolean(currentUser?.is_admin);

  const selectedArticle = useMemo(
    () => items.find((article) => article.id === selectedId) ?? null,
    [items, selectedId],
  );

  const baselineForm = useMemo(
    () => (selectedArticle ? buildFormFromArticle(selectedArticle) : DEFAULT_FORM),
    [selectedArticle],
  );

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(baselineForm),
    [baselineForm, form],
  );

  const filteredItems = useMemo(() => {
    const keyword = searchText.trim().toLowerCase();
    return items.filter((item) => {
      if (draftOnly && item.is_published) return false;
      if (!keyword) return true;
      return (`${item.title_vi} ${item.title_en} ${item.slug}`.toLowerCase().includes(keyword));
    });
  }, [draftOnly, items, searchText]);

  const validateForm = (candidate: ArticleFormState): FieldErrorState => {
    const errors: FieldErrorState = {};
    if (!candidate.slug.trim() || !SLUG_PATTERN.test(candidate.slug.trim())) {
      errors.slug = t('form.validation.slug');
    }
    if (!candidate.category.trim()) {
      errors.category = t('form.validation.category');
    }
    if (!candidate.title_vi.trim()) {
      errors.title_vi = t('form.validation.titleVi');
    }
    if (!candidate.title_en.trim()) {
      errors.title_en = t('form.validation.titleEn');
    }
    if (!candidate.excerpt_vi.trim()) {
      errors.excerpt_vi = t('form.validation.excerptVi');
    }
    if (!candidate.excerpt_en.trim()) {
      errors.excerpt_en = t('form.validation.excerptEn');
    }
    if (!candidate.content_vi.trim()) {
      errors.content_vi = t('form.validation.contentVi');
    }
    if (!candidate.content_en.trim()) {
      errors.content_en = t('form.validation.contentEn');
    }
    if (candidate.read_time_minutes.trim() && !/^\d+$/.test(candidate.read_time_minutes.trim())) {
      errors.read_time_minutes = t('form.validation.readTime');
    }
    return errors;
  };

  const showFieldError = (field: keyof ArticleFormState) => Boolean(fieldErrors[field] && touched[field]);

  const updateField = (field: keyof ArticleFormState, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    setSaveNotice(null);
  };

  const markTouched = (field: keyof ArticleFormState) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const nextErrors = validateForm(form);
    setFieldErrors((prev) => ({ ...prev, [field]: nextErrors[field] }));
  };

  const canDiscardChanges = () => {
    if (!hasUnsavedChanges) return true;
    return window.confirm(t('form.discardConfirm'));
  };

  const loadArticles = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.adminListArticles();
      setItems(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err?.response?.data?.detail || t('messages.loadError'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAdmin) return;
    loadArticles();
  }, [isAdmin]);

  useEffect(() => {
    if (!selectedArticle) return;
    setForm(buildFormFromArticle(selectedArticle));
    setTouched({});
    setFieldErrors({});
    setSaveNotice(null);
  }, [selectedArticle]);

  const resetForm = () => {
    if (!canDiscardChanges()) return;
    setSelectedId(null);
    setForm(DEFAULT_FORM);
    setTouched({});
    setFieldErrors({});
    setSaveNotice(null);
    setError(null);
  };

  const handleSave = async () => {
    const nextErrors = validateForm(form);
    setFieldErrors(nextErrors);
    setTouched({
      slug: true,
      category: true,
      title_vi: true,
      title_en: true,
      excerpt_vi: true,
      excerpt_en: true,
      content_vi: true,
      content_en: true,
      read_time_minutes: true,
    });

    if (Object.keys(nextErrors).length) {
      setError(t('messages.retry'));
      return;
    }

    setSaving(true);
    setError(null);
    setSaveNotice(null);

    const payload = {
      ...form,
      read_time_minutes: form.read_time_minutes ? Number(form.read_time_minutes) : null,
      cover_image_url: form.cover_image_url || null,
    };

    try {
      if (selectedId) {
        await apiClient.adminUpdateArticle(selectedId, payload);
      } else {
        await apiClient.adminCreateArticle(payload);
      }
      await loadArticles();
      setSaveNotice(t('form.saved'));
      if (!selectedId) {
        setForm(DEFAULT_FORM);
        setTouched({});
        setFieldErrors({});
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail || t('messages.saveError'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedId) return;
    if (!window.confirm(t('form.deleteConfirm'))) return;

    setSaving(true);
    setError(null);
    try {
      await apiClient.adminDeleteArticle(selectedId);
      resetForm();
      await loadArticles();
    } catch (err: any) {
      setError(err?.response?.data?.detail || t('messages.deleteError'));
    } finally {
      setSaving(false);
    }
  };

  const handleUploadImage = async (file: File | null) => {
    if (!file) return;
    setError(null);
    try {
      const data = await apiClient.adminUploadArticleImage(file);
      setForm((prev) => ({ ...prev, cover_image_url: data.image_url }));
    } catch (err: any) {
      setError(err?.response?.data?.detail || t('messages.uploadError'));
    }
  };

  const handleSelectItem = (id: number) => {
    if (id === selectedId) return;
    if (!canDiscardChanges()) return;
    setSelectedId(id);
  };

  const handleGoBack = () => {
    if (!canDiscardChanges()) return;
    onNavigate('bai-viet');
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6" style={{ background: '#F9F5F1' }}>
        <div className="max-w-md text-center rounded-2xl p-6" style={{ background: '#FEFDFB', border: '1px solid rgba(230, 223, 239, 0.4)' }}>
          <h2 style={{ fontFamily: 'Lora, serif', color: '#4A4A4A', fontSize: '1.5rem', marginBottom: 12 }}>{t('accessDenied.title')}</h2>
          <p style={{ color: '#7A7A7A', marginBottom: 16 }}>{t('accessDenied.description')}</p>
          <button
            onClick={() => onNavigate('home')}
            className="px-4 py-2 rounded-full"
            style={{ background: '#E6DFEF', color: '#4A4A4A' }}
          >
            {t('accessDenied.backHome')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: '#F9F5F1' }}>
      <div className="sticky top-0 z-10 px-6 py-4" style={{ background: 'rgba(249, 245, 241, 0.95)', borderBottom: '1px solid rgba(230, 223, 239, 0.3)' }}>
        <div className="max-w-6xl mx-auto flex items-center gap-4">
          <button
            onClick={handleGoBack}
            aria-label={t('header.backToArticles')}
            className="w-11 h-11 rounded-full flex items-center justify-center transition hover:scale-[1.02] active:scale-[0.98]"
            style={{ background: 'rgba(230, 223, 239, 0.4)' }}
          >
            <ArrowLeft size={18} color="#4A4A4A" />
          </button>
          <div>
            <h1 style={{ fontFamily: 'Lora, serif', color: '#4A4A4A', fontSize: '1.6rem' }}>{t('header.title')}</h1>
            <p style={{ color: '#7A7A7A', fontSize: 14 }}>{t('header.subtitle')}</p>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6 grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6">
        <section className="rounded-2xl p-4" style={{ background: '#FEFDFB', border: '1px solid rgba(230, 223, 239, 0.3)' }}>
          <div className="flex items-center justify-between mb-3">
            <h2 style={{ fontWeight: 700, color: '#4A4A4A' }}>{t('list.title')}</h2>
            <button
              onClick={resetForm}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-full transition hover:scale-[1.02] active:scale-[0.98]"
              style={{ background: '#E6DFEF', color: '#4A4A4A' }}
            >
              <Plus size={14} /> {t('list.new')}
            </button>
          </div>

          <div className="space-y-2 mb-3">
            <input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={t('list.searchPlaceholder')}
              className="w-full px-3 py-2 rounded-lg border"
              style={{ borderColor: 'rgba(201, 186, 221, 0.55)' }}
            />
            <label className="inline-flex items-center gap-2 cursor-pointer text-sm" style={{ color: '#5E556B' }}>
              <input type="checkbox" checked={draftOnly} onChange={(e) => setDraftOnly(e.target.checked)} />
              {t('list.showDraftsOnly')}
            </label>
            <p className="text-xs" style={{ color: '#7A7A7A' }}>
              {t('list.results', { count: filteredItems.length })}
            </p>
          </div>

          {loading ? <p style={{ color: '#7A7A7A' }}>{t('list.loading')}</p> : null}
          {!loading && filteredItems.length === 0 ? <p style={{ color: '#7A7A7A' }}>{t('list.empty')}</p> : null}
          <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-1">
            {filteredItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleSelectItem(item.id)}
                aria-label={`${t('list.select')}: ${item.title_vi}`}
                className="w-full text-left rounded-xl p-3 transition hover:-translate-y-0.5"
                style={{
                  background: selectedId === item.id ? 'rgba(230, 223, 239, 0.4)' : '#F9F5F1',
                  border: '1px solid rgba(230, 223, 239, 0.3)',
                }}
              >
                <div style={{ fontWeight: 700, color: '#4A4A4A' }}>{item.title_vi}</div>
                <div style={{ fontSize: 12, color: '#7A7A7A' }}>/{item.slug}</div>
                <div className="mt-2 flex items-center gap-2 text-xs">
                  <span
                    className="inline-flex px-2 py-0.5 rounded-full"
                    style={{
                      background: item.is_published ? 'rgba(45, 138, 79, 0.14)' : 'rgba(184, 115, 51, 0.14)',
                      color: item.is_published ? '#2D8A4F' : '#9E5D25',
                    }}
                  >
                    {item.is_published ? t('list.published') : t('list.draft')}
                  </span>
                  {item.is_featured ? (
                    <span className="inline-flex px-2 py-0.5 rounded-full" style={{ background: 'rgba(88, 122, 184, 0.14)', color: '#3E5F95' }}>
                      {t('list.featured')}
                    </span>
                  ) : null}
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-2xl p-5" style={{ background: '#FEFDFB', border: '1px solid rgba(230, 223, 239, 0.3)' }}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="article-slug" className="text-sm font-semibold" style={{ color: '#4A4A4A' }}>
                {t('form.slug')} <span style={{ color: '#B42318' }}>{t('form.required')}</span>
              </label>
              <input
                id="article-slug"
                value={form.slug}
                onChange={(e) => updateField('slug', e.target.value)}
                onBlur={() => {
                  updateField('slug', normalizeSlug(form.slug));
                  markTouched('slug');
                }}
                aria-invalid={showFieldError('slug')}
                aria-describedby="slug-help slug-error"
                className="mt-1 w-full px-3 py-2 rounded-lg border"
                style={{ borderColor: showFieldError('slug') ? '#B42318' : 'rgba(201, 186, 221, 0.55)' }}
              />
              <p id="slug-help" className="text-xs mt-1" style={{ color: '#7A7A7A' }}>{t('form.slugHint')}</p>
              {showFieldError('slug') ? <p id="slug-error" className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.slug}</p> : null}
            </div>

            <div>
              <label htmlFor="article-category" className="text-sm font-semibold" style={{ color: '#4A4A4A' }}>
                {t('form.category')} <span style={{ color: '#B42318' }}>{t('form.required')}</span>
              </label>
              <input
                id="article-category"
                value={form.category}
                onChange={(e) => updateField('category', e.target.value)}
                onBlur={() => markTouched('category')}
                aria-invalid={showFieldError('category')}
                className="mt-1 w-full px-3 py-2 rounded-lg border"
                style={{ borderColor: showFieldError('category') ? '#B42318' : 'rgba(201, 186, 221, 0.55)' }}
              />
              {showFieldError('category') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.category}</p> : null}
            </div>

            <div>
              <label htmlFor="article-read-time" className="text-sm font-semibold" style={{ color: '#4A4A4A' }}>
                {t('form.readTime')} <span style={{ color: '#7A7A7A' }}>{t('form.optional')}</span>
              </label>
              <input
                id="article-read-time"
                value={form.read_time_minutes}
                onChange={(e) => updateField('read_time_minutes', e.target.value)}
                onBlur={() => markTouched('read_time_minutes')}
                inputMode="numeric"
                aria-invalid={showFieldError('read_time_minutes')}
                className="mt-1 w-full px-3 py-2 rounded-lg border"
                style={{ borderColor: showFieldError('read_time_minutes') ? '#B42318' : 'rgba(201, 186, 221, 0.55)' }}
              />
              {showFieldError('read_time_minutes') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.read_time_minutes}</p> : null}
            </div>

            <div>
              <label htmlFor="article-cover-url" className="text-sm font-semibold" style={{ color: '#4A4A4A' }}>
                {t('form.coverImage')} <span style={{ color: '#7A7A7A' }}>{t('form.optional')}</span>
              </label>
              <input
                id="article-cover-url"
                value={form.cover_image_url}
                onChange={(e) => updateField('cover_image_url', e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border"
                style={{ borderColor: 'rgba(201, 186, 221, 0.55)' }}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.is_featured} onChange={(e) => updateField('is_featured', e.target.checked)} />
              {t('form.featured')}
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.is_published} onChange={(e) => updateField('is_published', e.target.checked)} />
              {t('form.published')}
            </label>
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-full cursor-pointer" style={{ background: 'rgba(201, 229, 233, 0.35)' }}>
              <ImagePlus size={14} />
              {t('form.uploadImage')}
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleUploadImage(e.target.files?.[0] ?? null)} />
            </label>
          </div>

          <h3 className="mt-5 mb-2 text-sm font-semibold uppercase tracking-wide" style={{ color: '#6A6178' }}>
            {t('form.contentGroup')}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="article-title-vi" className="text-sm font-semibold" style={{ color: '#4A4A4A' }}>
                {t('form.titleVi')} <span style={{ color: '#B42318' }}>{t('form.required')}</span>
              </label>
              <input
                id="article-title-vi"
                value={form.title_vi}
                onChange={(e) => updateField('title_vi', e.target.value)}
                onBlur={() => markTouched('title_vi')}
                aria-invalid={showFieldError('title_vi')}
                className="mt-1 w-full px-3 py-2 rounded-lg border"
                style={{ borderColor: showFieldError('title_vi') ? '#B42318' : 'rgba(201, 186, 221, 0.55)' }}
              />
              {showFieldError('title_vi') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.title_vi}</p> : null}
            </div>

            <div>
              <label htmlFor="article-title-en" className="text-sm font-semibold" style={{ color: '#4A4A4A' }}>
                {t('form.titleEn')} <span style={{ color: '#B42318' }}>{t('form.required')}</span>
              </label>
              <input
                id="article-title-en"
                value={form.title_en}
                onChange={(e) => updateField('title_en', e.target.value)}
                onBlur={() => markTouched('title_en')}
                aria-invalid={showFieldError('title_en')}
                className="mt-1 w-full px-3 py-2 rounded-lg border"
                style={{ borderColor: showFieldError('title_en') ? '#B42318' : 'rgba(201, 186, 221, 0.55)' }}
              />
              {showFieldError('title_en') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.title_en}</p> : null}
            </div>

            <div>
              <label htmlFor="article-excerpt-vi" className="text-sm font-semibold" style={{ color: '#4A4A4A' }}>
                {t('form.excerptVi')} <span style={{ color: '#B42318' }}>{t('form.required')}</span>
              </label>
              <textarea
                id="article-excerpt-vi"
                value={form.excerpt_vi}
                onChange={(e) => updateField('excerpt_vi', e.target.value)}
                onBlur={() => markTouched('excerpt_vi')}
                aria-invalid={showFieldError('excerpt_vi')}
                className="mt-1 w-full px-3 py-2 rounded-lg border min-h-[110px]"
                style={{ borderColor: showFieldError('excerpt_vi') ? '#B42318' : 'rgba(201, 186, 221, 0.55)' }}
              />
              {showFieldError('excerpt_vi') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.excerpt_vi}</p> : null}
            </div>

            <div>
              <label htmlFor="article-excerpt-en" className="text-sm font-semibold" style={{ color: '#4A4A4A' }}>
                {t('form.excerptEn')} <span style={{ color: '#B42318' }}>{t('form.required')}</span>
              </label>
              <textarea
                id="article-excerpt-en"
                value={form.excerpt_en}
                onChange={(e) => updateField('excerpt_en', e.target.value)}
                onBlur={() => markTouched('excerpt_en')}
                aria-invalid={showFieldError('excerpt_en')}
                className="mt-1 w-full px-3 py-2 rounded-lg border min-h-[110px]"
                style={{ borderColor: showFieldError('excerpt_en') ? '#B42318' : 'rgba(201, 186, 221, 0.55)' }}
              />
              {showFieldError('excerpt_en') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.excerpt_en}</p> : null}
            </div>

            <div>
              <label htmlFor="article-content-vi" className="text-sm font-semibold" style={{ color: '#4A4A4A' }}>
                {t('form.contentVi')} <span style={{ color: '#B42318' }}>{t('form.required')}</span>
              </label>
              <textarea
                id="article-content-vi"
                value={form.content_vi}
                onChange={(e) => updateField('content_vi', e.target.value)}
                onBlur={() => markTouched('content_vi')}
                aria-invalid={showFieldError('content_vi')}
                className="mt-1 w-full px-3 py-2 rounded-lg border min-h-[240px]"
                style={{ borderColor: showFieldError('content_vi') ? '#B42318' : 'rgba(201, 186, 221, 0.55)' }}
              />
              {showFieldError('content_vi') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.content_vi}</p> : null}
            </div>

            <div>
              <label htmlFor="article-content-en" className="text-sm font-semibold" style={{ color: '#4A4A4A' }}>
                {t('form.contentEn')} <span style={{ color: '#B42318' }}>{t('form.required')}</span>
              </label>
              <textarea
                id="article-content-en"
                value={form.content_en}
                onChange={(e) => updateField('content_en', e.target.value)}
                onBlur={() => markTouched('content_en')}
                aria-invalid={showFieldError('content_en')}
                className="mt-1 w-full px-3 py-2 rounded-lg border min-h-[240px]"
                style={{ borderColor: showFieldError('content_en') ? '#B42318' : 'rgba(201, 186, 221, 0.55)' }}
              />
              {showFieldError('content_en') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.content_en}</p> : null}
            </div>
          </div>

          {hasUnsavedChanges ? (
            <p className="mt-3 text-sm" style={{ color: '#8A5A00' }}>
              {t('form.unsavedWarning')}
            </p>
          ) : null}

          {error ? (
            <p className="mt-3" role="alert" aria-live="assertive" style={{ color: '#C41E3A' }}>
              {error}
            </p>
          ) : null}

          {saveNotice ? (
            <p className="mt-3" aria-live="polite" style={{ color: '#2D8A4F' }}>
              {saveNotice}
            </p>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full transition hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, #8B4BD9 0%, #6D28D9 100%)', color: '#fff' }}
            >
              <Save size={14} /> {saving ? t('form.saving') : t('form.save')}
            </button>
            {selectedId ? (
              <button
                onClick={handleDelete}
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full transition hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
                style={{ background: '#FEE2E2', color: '#B91C1C' }}
              >
                <Trash2 size={14} /> {t('form.delete')}
              </button>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}

export default AdminArticlesScreen;
