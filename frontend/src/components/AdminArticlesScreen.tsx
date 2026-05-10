import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ImagePlus, Plus, Save, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { apiClient } from '../services/api';
import { resolveAssetUrl } from '../services/api';
import { MarkdownContent } from './MarkdownContent';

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
  const [listFilter, setListFilter] = useState<'all' | 'published' | 'draft' | 'featured'>('all');
  const [formLangTab, setFormLangTab] = useState<'vi' | 'en'>('vi');
  const [fieldErrors, setFieldErrors] = useState<FieldErrorState>({});
  const [touched, setTouched] = useState<Partial<Record<keyof ArticleFormState, boolean>>>({});

  // AI Generator panel state
  const [aiOpen, setAiOpen] = useState(false);
  const [aiTemplate, setAiTemplate] = useState('healing_guide');
  const [aiKeywords, setAiKeywords] = useState('');
  const [aiCategory, setAiCategory] = useState('healing');
  const [aiTone, setAiTone] = useState('gentle');
  const [aiLength, setAiLength] = useState('medium');
  const [aiTargetLang, setAiTargetLang] = useState<'vi' | 'en' | 'both'>('both');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiPreview, setAiPreview] = useState<null | {
    title_vi: string; title_en: string;
    excerpt_vi: string; excerpt_en: string;
    content_vi: string; content_en: string;
    suggested_slug: string; read_time_minutes: number;
    suggested_cover_image_url?: string | null;
    focus_keyword_vi?: string; focus_keyword_en?: string;
    suggested_tags?: string[];
  }>(null);
  const [aiPreviewTab, setAiPreviewTab] = useState<'vi' | 'en'>('vi');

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
      if (listFilter === 'published' && !item.is_published) return false;
      if (listFilter === 'draft' && item.is_published) return false;
      if (listFilter === 'featured' && !item.is_featured) return false;
      if (!keyword) return true;
      return (`${item.title_vi} ${item.title_en} ${item.slug}`.toLowerCase().includes(keyword));
    });
  }, [listFilter, items, searchText]);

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

  const handleAiGenerate = async () => {
    if (!aiKeywords.trim()) return;
    setAiGenerating(true);
    setAiError(null);
    setAiPreview(null);
    try {
      const result = await apiClient.adminGenerateArticle({
        template: aiTemplate,
        keywords: aiKeywords,
        category: aiCategory,
        target_language: aiTargetLang,
        tone: aiTone,
        length: aiLength,
      });
      setAiPreview(result);
    } catch (err: any) {
      setAiError(err?.response?.data?.detail || t('ai.generateError'));
    } finally {
      setAiGenerating(false);
    }
  };

  const handleAiApply = () => {
    if (!aiPreview) return;
    setForm((prev) => ({
      ...prev,
      title_vi: aiPreview.title_vi || prev.title_vi,
      title_en: aiPreview.title_en || prev.title_en,
      excerpt_vi: aiPreview.excerpt_vi || prev.excerpt_vi,
      excerpt_en: aiPreview.excerpt_en || prev.excerpt_en,
      content_vi: aiPreview.content_vi || prev.content_vi,
      content_en: aiPreview.content_en || prev.content_en,
      slug: prev.slug || aiPreview.suggested_slug,
      category: aiCategory,
      read_time_minutes: String(aiPreview.read_time_minutes || ''),
      cover_image_url: prev.cover_image_url || aiPreview.suggested_cover_image_url || prev.cover_image_url,
    }));
    setAiOpen(false);
    setAiPreview(null);
    setSaveNotice(null);
  };

  const handleAiApplyImage = () => {
    if (!aiPreview?.suggested_cover_image_url) return;
    setForm((prev) => ({ ...prev, cover_image_url: aiPreview!.suggested_cover_image_url! }));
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
        <section className="rounded-2xl overflow-hidden flex flex-col" style={{ background: '#FEFDFB', border: '1px solid rgba(201, 186, 221, 0.35)', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
          {/* List header */}
          <div className="px-4 pt-4 pb-3" style={{ borderBottom: '1px solid rgba(201,186,221,0.25)' }}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="font-bold text-sm" style={{ color: '#2D2540' }}>{t('list.title')}</h2>
                <p className="text-xs" style={{ color: '#9A8AAA' }}>{t('list.results', { count: filteredItems.length })}</p>
              </div>
              <button
                onClick={resetForm}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition hover:opacity-80"
                style={{ background: 'linear-gradient(135deg, #8B4BD9 0%, #6D28D9 100%)', color: '#fff' }}
              >
                <Plus size={12} /> {t('list.new')}
              </button>
            </div>

            <input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={t('list.searchPlaceholder')}
              className="w-full px-3 py-2 rounded-lg text-sm"
              style={{ border: '1px solid rgba(201, 186, 221, 0.55)', background: '#F9F7FF', outline: 'none' }}
            />

            {/* Status filter tabs */}
            <div className="flex gap-1 mt-2">
              {(['all', 'published', 'draft', 'featured'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setListFilter(f)}
                  className="flex-1 py-1 text-xs font-semibold rounded-lg transition"
                  style={{
                    background: listFilter === f ? '#6D28D9' : 'rgba(109,40,217,0.07)',
                    color: listFilter === f ? '#fff' : '#6D28D9',
                  }}
                >
                  {t(`list.filter.${f}`)}
                </button>
              ))}
            </div>
          </div>

          {loading ? <p className="px-4 py-3 text-sm" style={{ color: '#9A8AAA' }}>{t('list.loading')}</p> : null}
          {!loading && filteredItems.length === 0 ? <p className="px-4 py-3 text-sm" style={{ color: '#9A8AAA' }}>{t('list.empty')}</p> : null}

          <div className="overflow-y-auto flex-1" style={{ maxHeight: '72vh' }}>
            {filteredItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleSelectItem(item.id)}
                aria-label={`${t('list.select')}: ${item.title_vi}`}
                className="w-full text-left transition"
                style={{
                  padding: '10px 14px',
                  borderBottom: '1px solid rgba(201,186,221,0.18)',
                  background: selectedId === item.id ? 'rgba(109,40,217,0.07)' : 'transparent',
                  borderLeft: selectedId === item.id ? '3px solid #6D28D9' : '3px solid transparent',
                }}
              >
                <div className="flex gap-3 items-start">
                  {item.cover_image_url ? (
                    <img
                      src={resolveAssetUrl(item.cover_image_url)}
                      alt=""
                      aria-hidden
                      className="flex-shrink-0 rounded-md object-cover"
                      style={{ width: 40, height: 30 }}
                    />
                  ) : (
                    <div className="flex-shrink-0 rounded-md flex items-center justify-center text-xs" style={{ width: 40, height: 30, background: 'rgba(201,186,221,0.3)', color: '#9A8AAA' }}>
                      {item.category?.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate" style={{ color: '#2D2540' }}>{item.title_vi}</p>
                    <p className="text-xs truncate" style={{ color: '#9A8AAA' }}>/{item.slug}</p>
                    <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                      <span
                        className="inline-flex px-1.5 py-px rounded text-xs font-medium"
                        style={{
                          background: item.is_published ? 'rgba(5,150,105,0.12)' : 'rgba(161,98,7,0.12)',
                          color: item.is_published ? '#065F46' : '#92400E',
                        }}
                      >
                        {item.is_published ? t('list.published') : t('list.draft')}
                      </span>
                      {item.is_featured ? (
                        <span className="inline-flex px-1.5 py-px rounded text-xs font-medium" style={{ background: 'rgba(88,122,184,0.12)', color: '#1E40AF' }}>
                          ★
                        </span>
                      ) : null}
                      {item.category ? (
                        <span className="inline-flex px-1.5 py-px rounded text-xs" style={{ background: 'rgba(201,186,221,0.3)', color: '#6A5A7A' }}>
                          {item.category}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-2xl overflow-hidden flex flex-col" style={{ background: '#FEFDFB', border: '1px solid rgba(201, 186, 221, 0.35)', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>

          {/* ── AI Generator Panel ─────────────────────────── */}
          <div className="px-5 pt-5">
            <div className="mb-5 rounded-xl overflow-hidden" style={{ border: '1px solid rgba(139, 75, 217, 0.25)', background: 'rgba(246, 242, 255, 0.6)' }}>
              <button
                className="w-full flex items-center justify-between px-4 py-3 text-left"
                style={{ color: '#6D28D9' }}
                onClick={() => setAiOpen((v) => !v)}
              >
                <span className="font-semibold text-sm">{t('ai.panelTitle')}</span>
                <span className="text-xs opacity-70">{aiOpen ? '▲' : '▼'}</span>
              </button>

              {aiOpen ? (
                <div className="px-4 pb-4 space-y-3">
                  <p className="text-xs" style={{ color: '#7A6A8A' }}>{t('ai.panelSubtitle')}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Template */}
                    <div>
                      <label className="text-xs font-semibold block mb-1" style={{ color: '#4A4A4A' }}>{t('ai.templateLabel')}</label>
                      <select
                        value={aiTemplate}
                        onChange={(e) => setAiTemplate(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border text-sm"
                        style={{ borderColor: 'rgba(201, 186, 221, 0.55)', background: '#fff' }}
                      >
                        {(['healing_guide', 'mindfulness_practice', 'self_care_ritual', 'tarot_reflection', 'emotional_awareness', 'breathing_exercise', 'journaling_prompt'] as const).map((tpl) => (
                          <option key={tpl} value={tpl}>{t(`ai.templates.${tpl}`)}</option>
                        ))}
                      </select>
                    </div>

                    {/* Category */}
                    <div>
                      <label className="text-xs font-semibold block mb-1" style={{ color: '#4A4A4A' }}>{t('ai.categoryLabel')}</label>
                      <input
                        value={aiCategory}
                        onChange={(e) => setAiCategory(e.target.value)}
                        placeholder="healing"
                        className="w-full px-3 py-2 rounded-lg border text-sm"
                        style={{ borderColor: 'rgba(201, 186, 221, 0.55)' }}
                      />
                    </div>

                    {/* Tone */}
                    <div>
                      <label className="text-xs font-semibold block mb-1" style={{ color: '#4A4A4A' }}>{t('ai.toneLabel')}</label>
                      <select
                        value={aiTone}
                        onChange={(e) => setAiTone(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border text-sm"
                        style={{ borderColor: 'rgba(201, 186, 221, 0.55)', background: '#fff' }}
                      >
                        {(['gentle', 'empowering', 'reflective', 'practical'] as const).map((tone) => (
                          <option key={tone} value={tone}>{t(`ai.tones.${tone}`)}</option>
                        ))}
                      </select>
                    </div>

                    {/* Length */}
                    <div>
                      <label className="text-xs font-semibold block mb-1" style={{ color: '#4A4A4A' }}>{t('ai.lengthLabel')}</label>
                      <select
                        value={aiLength}
                        onChange={(e) => setAiLength(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border text-sm"
                        style={{ borderColor: 'rgba(201, 186, 221, 0.55)', background: '#fff' }}
                      >
                        {(['short', 'medium', 'long'] as const).map((len) => (
                          <option key={len} value={len}>{t(`ai.lengths.${len}`)}</option>
                        ))}
                      </select>
                    </div>

                    {/* Target language */}
                    <div>
                      <label className="text-xs font-semibold block mb-1" style={{ color: '#4A4A4A' }}>{t('ai.targetLanguageLabel')}</label>
                      <select
                        value={aiTargetLang}
                        onChange={(e) => setAiTargetLang(e.target.value as 'vi' | 'en' | 'both')}
                        className="w-full px-3 py-2 rounded-lg border text-sm"
                        style={{ borderColor: 'rgba(201, 186, 221, 0.55)', background: '#fff' }}
                      >
                        {(['both', 'vi', 'en'] as const).map((lang) => (
                          <option key={lang} value={lang}>{t(`ai.languages.${lang}`)}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Keywords */}
                  <div>
                    <label className="text-xs font-semibold block mb-1" style={{ color: '#4A4A4A' }}>{t('ai.keywordsLabel')}</label>
                    <textarea
                      value={aiKeywords}
                      onChange={(e) => setAiKeywords(e.target.value)}
                      placeholder={t('ai.keywordsPlaceholder')}
                      rows={2}
                      className="w-full px-3 py-2 rounded-lg border text-sm"
                      style={{ borderColor: 'rgba(201, 186, 221, 0.55)' }}
                    />
                  </div>

                  {aiError ? (
                    <p className="text-xs" role="alert" style={{ color: '#C41E3A' }}>{aiError}</p>
                  ) : null}

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={handleAiGenerate}
                      disabled={aiGenerating || !aiKeywords.trim()}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition disabled:opacity-50"
                      style={{ background: 'linear-gradient(135deg, #8B4BD9 0%, #6D28D9 100%)', color: '#fff' }}
                    >
                      {aiGenerating ? t('ai.generating') : t('ai.generateBtn')}
                    </button>

                    {aiPreview ? (
                      <button
                        onClick={handleAiApply}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition"
                        style={{ background: 'rgba(45, 138, 79, 0.14)', color: '#2D8A4F' }}
                      >
                        {t('ai.applyBtn')}
                      </button>
                    ) : null}
                  </div>

                  {/* Rich Preview */}
                  {aiPreview ? (
                    <div className="mt-2 rounded-lg text-sm" style={{ background: '#F8F5FF', border: '1px solid rgba(139,75,217,0.18)' }}>
                      {/* Header row */}
                      <div className="flex items-center justify-between px-3 pt-3 pb-1">
                        <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#6D28D9' }}>{t('ai.previewTitle')}</p>
                        <p className="text-xs" style={{ color: '#9A8AAA' }}>slug: {aiPreview.suggested_slug} · {aiPreview.read_time_minutes} {t('ai.previewMinRead')}</p>
                      </div>

                      {/* Cover image suggestion */}
                      {aiPreview.suggested_cover_image_url ? (
                        <div className="px-3 pb-2">
                          <p className="text-xs font-medium mb-1" style={{ color: '#7A6A8A' }}>{t('ai.previewCoverImage')}</p>
                          <div className="flex items-start gap-3">
                            <img
                              src={aiPreview.suggested_cover_image_url}
                              alt={aiPreview.title_vi}
                              className="rounded-lg object-cover flex-shrink-0"
                              style={{ width: 96, height: 64 }}
                            />
                            <button
                              onClick={handleAiApplyImage}
                              className="text-xs px-3 py-1.5 rounded-full font-semibold transition hover:opacity-80"
                              style={{ background: 'rgba(109,40,217,0.12)', color: '#6D28D9' }}
                            >
                              {t('ai.previewUseImage')}
                            </button>
                          </div>
                        </div>
                      ) : null}

                      {/* Bilingual titles + excerpts with char count */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-0 px-3 pb-2">
                        {aiPreview.title_vi ? (
                          <div className="pr-2">
                            <p className="text-xs font-semibold mb-0.5" style={{ color: '#6D28D9' }}>🇻🇳 {aiPreview.title_vi}</p>
                            <p className="text-xs leading-relaxed" style={{ color: '#7A7A7A' }}>{aiPreview.excerpt_vi}</p>
                            <p className="text-xs mt-0.5" style={{ color: aiPreview.excerpt_vi.length >= 145 && aiPreview.excerpt_vi.length <= 155 ? '#059669' : '#D97706' }}>
                              {aiPreview.excerpt_vi.length} {t('ai.seoChars')}
                            </p>
                          </div>
                        ) : null}
                        {aiPreview.title_en ? (
                          <div>
                            <p className="text-xs font-semibold mb-0.5" style={{ color: '#3E5F95' }}>🇬🇧 {aiPreview.title_en}</p>
                            <p className="text-xs leading-relaxed" style={{ color: '#9A8AAA' }}>{aiPreview.excerpt_en}</p>
                            <p className="text-xs mt-0.5" style={{ color: aiPreview.excerpt_en.length >= 145 && aiPreview.excerpt_en.length <= 155 ? '#059669' : '#D97706' }}>
                              {aiPreview.excerpt_en.length} {t('ai.seoChars')}
                            </p>
                          </div>
                        ) : null}
                      </div>

                      {/* SEO insight panel */}
                      {(aiPreview.focus_keyword_vi || aiPreview.focus_keyword_en || (aiPreview.suggested_tags && aiPreview.suggested_tags.length > 0)) ? (
                        <div className="mx-3 mb-3 rounded-lg px-3 py-2" style={{ background: 'rgba(5,150,105,0.07)', border: '1px solid rgba(5,150,105,0.2)' }}>
                          <p className="text-xs font-semibold mb-1.5" style={{ color: '#065F46' }}>🔍 {t('ai.seoPanel')}</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 mb-1.5">
                            {aiPreview.focus_keyword_vi ? (
                              <div>
                                <span className="text-xs" style={{ color: '#6B7280' }}>{t('ai.seoFocusVi')}: </span>
                                <span className="text-xs font-semibold px-1.5 py-0.5 rounded" style={{ background: 'rgba(109,40,217,0.1)', color: '#6D28D9' }}>{aiPreview.focus_keyword_vi}</span>
                              </div>
                            ) : null}
                            {aiPreview.focus_keyword_en ? (
                              <div>
                                <span className="text-xs" style={{ color: '#6B7280' }}>{t('ai.seoFocusEn')}: </span>
                                <span className="text-xs font-semibold px-1.5 py-0.5 rounded" style={{ background: 'rgba(62,95,149,0.1)', color: '#3E5F95' }}>{aiPreview.focus_keyword_en}</span>
                              </div>
                            ) : null}
                          </div>
                          {aiPreview.suggested_tags && aiPreview.suggested_tags.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {aiPreview.suggested_tags.map((tag) => (
                                <span key={tag} className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(5,150,105,0.1)', color: '#065F46' }}>
                                  {tag}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      ) : null}

                      {/* Full content tab switcher */}
                      <div className="px-3 pb-1">
                        <p className="text-xs font-medium mb-1" style={{ color: '#7A6A8A' }}>{t('ai.previewFullContent')}</p>
                        <div className="flex gap-1 mb-2">
                          {(['vi', 'en'] as const).map((tab) => (
                            <button
                              key={tab}
                              onClick={() => setAiPreviewTab(tab)}
                              className="text-xs px-3 py-1 rounded-full font-semibold transition"
                              style={{
                                background: aiPreviewTab === tab ? '#6D28D9' : 'rgba(109,40,217,0.1)',
                                color: aiPreviewTab === tab ? '#fff' : '#6D28D9',
                              }}
                            >
                              {tab === 'vi' ? '🇻🇳 Tiếng Việt' : '🇬🇧 English'}
                            </button>
                          ))}
                        </div>
                        <div
                          className="overflow-y-auto rounded-lg p-3"
                          style={{ maxHeight: 280, background: '#fff', border: '1px solid rgba(139,75,217,0.12)' }}
                        >
                          <MarkdownContent
                            content={aiPreviewTab === 'vi' ? (aiPreview.content_vi || '') : (aiPreview.content_en || '')}
                          />
                        </div>
                      </div>

                      {/* Spacer */}
                      <div className="h-3" />
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>{/* end AI panel */}
          </div>{/* end px-5 pt-5 */}

          {/* ── Article Meta Form ─────────────────────────── */}
          <div className="px-5 pb-2">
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
                  className="mt-1 w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: 'rgba(201, 186, 221, 0.55)' }}
                />
                {form.cover_image_url ? (
                  <img
                    src={resolveAssetUrl(form.cover_image_url)}
                    alt={t('form.coverPreviewAlt')}
                    className="mt-2 rounded-lg object-cover"
                    style={{ width: '100%', maxHeight: 120 }}
                    onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                  />
                ) : null}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-medium" style={{ color: '#4A4A4A' }}>
                <input type="checkbox" checked={form.is_featured} onChange={(e) => updateField('is_featured', e.target.checked)} className="accent-purple-600" />
                {t('form.featured')}
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-medium" style={{ color: '#4A4A4A' }}>
                <input type="checkbox" checked={form.is_published} onChange={(e) => updateField('is_published', e.target.checked)} className="accent-purple-600" />
                {t('form.published')}
              </label>
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full cursor-pointer text-sm font-medium transition hover:opacity-80" style={{ background: 'rgba(201, 229, 233, 0.5)', color: '#1D6773' }}>
                <ImagePlus size={13} />
                {t('form.uploadImage')}
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleUploadImage(e.target.files?.[0] ?? null)} />
              </label>
            </div>
          </div>{/* end px-5 */}

          {/* ── Language-tab content section ──────────────── */}
          <div style={{ borderTop: '1px solid rgba(201,186,221,0.25)' }}>
            {/* Tab bar */}
            <div className="flex items-center gap-0" style={{ background: 'rgba(246,242,255,0.7)', borderBottom: '1px solid rgba(201,186,221,0.25)' }}>
              {(['vi', 'en'] as const).map((lang) => {
                const hasViError = Boolean(fieldErrors.title_vi || fieldErrors.excerpt_vi || fieldErrors.content_vi);
                const hasEnError = Boolean(fieldErrors.title_en || fieldErrors.excerpt_en || fieldErrors.content_en);
                const hasError = lang === 'vi' ? hasViError : hasEnError;
                return (
                  <button
                    key={lang}
                    onClick={() => setFormLangTab(lang)}
                    className="flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold transition"
                    style={{
                      color: formLangTab === lang ? '#6D28D9' : '#9A8AAA',
                      borderBottom: formLangTab === lang ? '2px solid #6D28D9' : '2px solid transparent',
                      background: 'transparent',
                    }}
                  >
                    {lang === 'vi' ? '🇻🇳' : '🇬🇧'}
                    {lang === 'vi' ? 'Tiếng Việt' : 'English'}
                    {hasError ? <span style={{ color: '#B91C1C', fontSize: 10 }}>●</span> : null}
                  </button>
                );
              })}
              <div className="flex-1" />
              <p className="px-4 text-xs" style={{ color: '#9A8AAA' }}>{t('form.contentGroup')}</p>
            </div>

            <div className="px-5 py-4 space-y-4">
              {/* Title */}
              <div>
                <label htmlFor={`article-title-${formLangTab}`} className="text-sm font-semibold" style={{ color: '#4A4A4A' }}>
                  {t(`form.title${formLangTab === 'vi' ? 'Vi' : 'En'}`)} <span style={{ color: '#B42318' }}>{t('form.required')}</span>
                </label>
                {formLangTab === 'vi' ? (
                  <input
                    id="article-title-vi"
                    value={form.title_vi}
                    onChange={(e) => updateField('title_vi', e.target.value)}
                    onBlur={() => markTouched('title_vi')}
                    aria-invalid={showFieldError('title_vi')}
                    className="mt-1 w-full px-3 py-2 rounded-lg border text-sm"
                    style={{ borderColor: showFieldError('title_vi') ? '#B42318' : 'rgba(201, 186, 221, 0.55)' }}
                  />
                ) : (
                  <input
                    id="article-title-en"
                    value={form.title_en}
                    onChange={(e) => updateField('title_en', e.target.value)}
                    onBlur={() => markTouched('title_en')}
                    aria-invalid={showFieldError('title_en')}
                    className="mt-1 w-full px-3 py-2 rounded-lg border text-sm"
                    style={{ borderColor: showFieldError('title_en') ? '#B42318' : 'rgba(201, 186, 221, 0.55)' }}
                  />
                )}
                {formLangTab === 'vi' && showFieldError('title_vi') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.title_vi}</p> : null}
                {formLangTab === 'en' && showFieldError('title_en') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.title_en}</p> : null}
              </div>

              {/* Excerpt */}
              <div>
                <label htmlFor={`article-excerpt-${formLangTab}`} className="text-sm font-semibold" style={{ color: '#4A4A4A' }}>
                  {t(`form.excerpt${formLangTab === 'vi' ? 'Vi' : 'En'}`)} <span style={{ color: '#B42318' }}>{t('form.required')}</span>
                </label>
                {formLangTab === 'vi' ? (
                  <textarea
                    id="article-excerpt-vi"
                    value={form.excerpt_vi}
                    onChange={(e) => updateField('excerpt_vi', e.target.value)}
                    onBlur={() => markTouched('excerpt_vi')}
                    aria-invalid={showFieldError('excerpt_vi')}
                    rows={3}
                    className="mt-1 w-full px-3 py-2 rounded-lg border text-sm"
                    style={{ borderColor: showFieldError('excerpt_vi') ? '#B42318' : 'rgba(201, 186, 221, 0.55)' }}
                  />
                ) : (
                  <textarea
                    id="article-excerpt-en"
                    value={form.excerpt_en}
                    onChange={(e) => updateField('excerpt_en', e.target.value)}
                    onBlur={() => markTouched('excerpt_en')}
                    aria-invalid={showFieldError('excerpt_en')}
                    rows={3}
                    className="mt-1 w-full px-3 py-2 rounded-lg border text-sm"
                    style={{ borderColor: showFieldError('excerpt_en') ? '#B42318' : 'rgba(201, 186, 221, 0.55)' }}
                  />
                )}
                {formLangTab === 'vi' && showFieldError('excerpt_vi') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.excerpt_vi}</p> : null}
                {formLangTab === 'en' && showFieldError('excerpt_en') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.excerpt_en}</p> : null}
              </div>

              {/* Content */}
              <div>
                <label htmlFor={`article-content-${formLangTab}`} className="text-sm font-semibold" style={{ color: '#4A4A4A' }}>
                  {t(`form.content${formLangTab === 'vi' ? 'Vi' : 'En'}`)} <span style={{ color: '#B42318' }}>{t('form.required')}</span>
                </label>
                {formLangTab === 'vi' ? (
                  <textarea
                    id="article-content-vi"
                    value={form.content_vi}
                    onChange={(e) => updateField('content_vi', e.target.value)}
                    onBlur={() => markTouched('content_vi')}
                    aria-invalid={showFieldError('content_vi')}
                    rows={14}
                    className="mt-1 w-full px-3 py-2 rounded-lg border text-sm font-mono"
                    style={{ borderColor: showFieldError('content_vi') ? '#B42318' : 'rgba(201, 186, 221, 0.55)' }}
                  />
                ) : (
                  <textarea
                    id="article-content-en"
                    value={form.content_en}
                    onChange={(e) => updateField('content_en', e.target.value)}
                    onBlur={() => markTouched('content_en')}
                    aria-invalid={showFieldError('content_en')}
                    rows={14}
                    className="mt-1 w-full px-3 py-2 rounded-lg border text-sm font-mono"
                    style={{ borderColor: showFieldError('content_en') ? '#B42318' : 'rgba(201, 186, 221, 0.55)' }}
                  />
                )}
                {formLangTab === 'vi' && showFieldError('content_vi') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.content_vi}</p> : null}
                {formLangTab === 'en' && showFieldError('content_en') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.content_en}</p> : null}
              </div>
            </div>
          </div>

          <div className="px-5 pb-5">
            {hasUnsavedChanges ? (
              <p className="mt-3 text-sm" style={{ color: '#8A5A00' }}>
                {t('form.unsavedWarning')}
              </p>
            ) : null}

            {error ? (
              <p className="mt-3 text-sm" role="alert" aria-live="assertive" style={{ color: '#C41E3A' }}>
                {error}
              </p>
            ) : null}

            {saveNotice ? (
              <p className="mt-3 text-sm" aria-live="polite" style={{ color: '#2D8A4F' }}>
                {saveNotice}
              </p>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold transition hover:opacity-90 disabled:opacity-60"
                style={{ background: 'linear-gradient(135deg, #8B4BD9 0%, #6D28D9 100%)', color: '#fff' }}
              >
                <Save size={14} /> {saving ? t('form.saving') : t('form.save')}
              </button>
              {selectedId ? (
                <button
                  onClick={handleDelete}
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold transition hover:opacity-90 disabled:opacity-60"
                  style={{ background: '#FEE2E2', color: '#B91C1C' }}
                >
                  <Trash2 size={14} /> {t('form.delete')}
                </button>
              ) : null}
            </div>
          </div>{/* end px-5 */}
        </section>
      </div>
    </div>
  );
}

export default AdminArticlesScreen;
