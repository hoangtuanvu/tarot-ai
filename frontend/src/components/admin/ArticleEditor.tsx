import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Copy, ImagePlus, Save, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { apiClient, extractErrorMessage, resolveAssetUrl } from '../../services/api';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Switch } from '../ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Textarea } from '../ui/textarea';
import { AdminArticle } from './ArticleList';
import { AiGeneratedArticle, AiGeneratorPanel } from './AiGeneratorPanel';
import { MarkdownEditor } from './MarkdownEditor';
import { setHasUnsavedChanges } from './unsavedChanges';

function SectionCard({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border bg-card p-5 mb-5">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        {description ? <p className="text-xs text-muted-foreground mt-0.5">{description}</p> : null}
      </div>
      {children}
    </div>
  );
}

function CoverImageField({
  value,
  onChange,
  onUpload,
}: {
  value: string;
  onChange: (v: string) => void;
  onUpload: (file: File | null) => void;
}) {
  const { t } = useTranslation('adminArticles');
  const [copied, setCopied] = useState(false);
  const resolved = resolveAssetUrl(value);

  const handleCopy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API can be unavailable (insecure context, permissions) — silently no-op.
    }
  };

  return (
    <div>
      <div className="rounded-lg overflow-hidden bg-muted mb-3 mx-auto" style={{ aspectRatio: '16 / 9', maxWidth: 480, maxHeight: 270 }}>
        {value ? (
          <img
            src={resolved}
            alt={t('form.coverPreviewAlt')}
            className="w-full h-full object-cover"
            onError={(e) => { (e.currentTarget as HTMLImageElement).style.visibility = 'hidden'; }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
            {t('form.coverImage')}
          </div>
        )}
      </div>
      <div className="flex items-center gap-2">
        <div
          className="flex-1 min-w-0 truncate text-xs font-mono px-2.5 py-2 rounded-md bg-muted text-muted-foreground"
          title={value || undefined}
        >
          {value || t('form.coverImageEmpty')}
        </div>
        {value ? (
          <button
            type="button"
            onClick={handleCopy}
            aria-label={t('form.copyUrl')}
            title={t('form.copyUrl')}
            className="w-8 h-8 shrink-0 rounded-md flex items-center justify-center bg-muted hover:bg-muted/70 text-foreground"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>
        ) : null}
        {value ? (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label={t('form.clearUrl')}
            title={t('form.clearUrl')}
            className="w-8 h-8 shrink-0 rounded-md flex items-center justify-center bg-muted hover:bg-muted/70 text-foreground"
          >
            <X size={14} />
          </button>
        ) : null}
        <label className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-md cursor-pointer text-xs font-medium bg-muted hover:bg-muted/70 text-foreground">
          <ImagePlus size={13} /> {t('form.uploadImage')}
          <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => onUpload(e.target.files?.[0] ?? null)} />
        </label>
      </div>
      <Input
        className="mt-2 text-xs"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t('form.coverImageUrlPlaceholder')}
      />
    </div>
  );
}

type ArticleFormState = Omit<AdminArticle, 'id'>;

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
  const { id: _id, ...rest } = article;
  return {
    ...rest,
    read_time_minutes: article.read_time_minutes ? String(article.read_time_minutes) : '',
    // The backend returns null for articles with no cover image; normalize
    // to '' so the <Input value={...}> stays controlled.
    cover_image_url: article.cover_image_url ?? '',
  };
}

function normalizeSlug(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
}

// Bug fix: validation is split so a draft only needs slug + category.
// Full bilingual fields are only required when publishing (matches the CMS spec's publish rule).
function validateDraft(candidate: ArticleFormState, t: (k: string) => string): FieldErrorState {
  const errors: FieldErrorState = {};
  if (!candidate.slug.trim() || !SLUG_PATTERN.test(candidate.slug.trim())) errors.slug = t('form.validation.slug');
  if (!candidate.category.trim()) errors.category = t('form.validation.category');
  if (candidate.read_time_minutes.trim() && !/^\d+$/.test(candidate.read_time_minutes.trim())) errors.read_time_minutes = t('form.validation.readTime');
  return errors;
}

function validateForPublish(candidate: ArticleFormState, t: (k: string) => string): FieldErrorState {
  const errors = validateDraft(candidate, t);
  if (!candidate.title_vi.trim()) errors.title_vi = t('form.validation.titleVi');
  if (!candidate.title_en.trim()) errors.title_en = t('form.validation.titleEn');
  if (!candidate.excerpt_vi.trim()) errors.excerpt_vi = t('form.validation.excerptVi');
  if (!candidate.excerpt_en.trim()) errors.excerpt_en = t('form.validation.excerptEn');
  if (!candidate.content_vi.trim()) errors.content_vi = t('form.validation.contentVi');
  if (!candidate.content_en.trim()) errors.content_en = t('form.validation.contentEn');
  return errors;
}

export function ArticleEditor({ mode, articleId, onNavigate }: { mode: 'create' | 'edit'; articleId?: string; onNavigate: (screen: string, params?: any) => void }) {
  const { t } = useTranslation('adminArticles');
  const [form, setForm] = useState<ArticleFormState>(DEFAULT_FORM);
  const [baselineForm, setBaselineForm] = useState<ArticleFormState>(DEFAULT_FORM);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(mode === 'edit');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrorState>({});
  const [touched, setTouched] = useState<Partial<Record<keyof ArticleFormState, boolean>>>({});
  const [formLangTab, setFormLangTab] = useState<'vi' | 'en'>('vi');

  const hasUnsavedChanges = useMemo(() => JSON.stringify(form) !== JSON.stringify(baselineForm), [form, baselineForm]);

  useEffect(() => {
    if (mode !== 'edit' || !articleId) return;
    let cancelled = false;
    setLoading(true);
    apiClient.adminListArticles().then((data: AdminArticle[]) => {
      if (cancelled) return;
      const found = (Array.isArray(data) ? data : []).find((a) => String(a.id) === String(articleId));
      if (found) {
        setSelectedId(found.id);
        const built = buildFormFromArticle(found);
        setForm(built);
        setBaselineForm(built);
      } else {
        setError(t('messages.loadError'));
      }
      setLoading(false);
    }).catch(() => {
      if (!cancelled) {
        setError(t('messages.loadError'));
        setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [mode, articleId, t]);

  // Bug fix: warn before closing/refreshing the tab with unsaved changes.
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (!hasUnsavedChanges) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [hasUnsavedChanges]);

  // Bug fix: keep the shared unsaved-changes flag in sync so AdminLayout's
  // sidebar navigation can also warn before discarding a dirty form.
  useEffect(() => {
    setHasUnsavedChanges(hasUnsavedChanges);
    return () => setHasUnsavedChanges(false);
  }, [hasUnsavedChanges]);

  const showFieldError = (field: keyof ArticleFormState) => Boolean(fieldErrors[field] && touched[field]);

  const updateField = (field: keyof ArticleFormState, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => { const next = { ...prev }; delete next[field]; return next; });
    setSaveNotice(null);
  };

  const markTouched = (field: keyof ArticleFormState, validator: (c: ArticleFormState, t: (k: string) => string) => FieldErrorState) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const nextErrors = validator(form, t);
    setFieldErrors((prev) => ({ ...prev, [field]: nextErrors[field] }));
  };

  const handleAiApply = (result: AiGeneratedArticle) => {
    setForm((prev) => ({
      ...prev,
      category: result.category || prev.category,
      title_vi: result.title_vi || prev.title_vi,
      title_en: result.title_en || prev.title_en,
      excerpt_vi: result.excerpt_vi || prev.excerpt_vi,
      excerpt_en: result.excerpt_en || prev.excerpt_en,
      content_vi: result.content_vi || prev.content_vi,
      content_en: result.content_en || prev.content_en,
      slug: prev.slug || result.suggested_slug,
      read_time_minutes: String(result.read_time_minutes || ''),
      // Bug fix: resolve through resolveAssetUrl like every other cover-image usage in this form.
      cover_image_url: prev.cover_image_url || (result.suggested_cover_image_url ? resolveAssetUrl(result.suggested_cover_image_url) : prev.cover_image_url),
    }));
    setSaveNotice(null);
  };

  const handleSave = async () => {
    const validator = form.is_published ? validateForPublish : validateDraft;
    const nextErrors = validator(form, t);
    setFieldErrors(nextErrors);
    setTouched({ slug: true, category: true, title_vi: true, title_en: true, excerpt_vi: true, excerpt_en: true, content_vi: true, content_en: true, read_time_minutes: true });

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
        const created = await apiClient.adminCreateArticle(payload);
        setSelectedId(created.id);
        onNavigate('admin-articles-edit', { id: created.id });
      }
      setBaselineForm(form);
      setSaveNotice(t('form.saved'));
    } catch (err: any) {
      setError(extractErrorMessage(err, t('messages.saveError')));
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
      onNavigate('admin-articles');
    } catch (err: any) {
      setError(extractErrorMessage(err, t('messages.deleteError')));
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
      setError(extractErrorMessage(err, t('messages.uploadError')));
    }
  };

  const handleGoBack = () => {
    if (hasUnsavedChanges && !window.confirm(t('form.discardConfirm'))) return;
    onNavigate('admin-articles');
  };

  if (loading) {
    return <p className="text-sm text-muted-foreground">{t('list.loading')}</p>;
  }

  return (
    <div className="max-w-4xl mx-auto pb-10">
      <div className="sticky top-0 z-10 -mx-1 px-1 py-3 mb-5 flex items-center gap-3 bg-background/95 backdrop-blur border-b">
        <button onClick={handleGoBack} aria-label={t('header.backToArticles')} className="w-9 h-9 shrink-0 rounded-full flex items-center justify-center bg-muted">
          <ArrowLeft size={16} />
        </button>
        <h1 className="flex-1 min-w-0 truncate text-xl font-semibold text-foreground">{selectedId ? form.title_vi || t('header.title') : t('list.new')}</h1>
        {saveNotice ? <span className="hidden sm:inline text-xs" style={{ color: '#2D8A4F' }}>{saveNotice}</span> : null}
        {selectedId ? (
          <Button variant="destructive" size="sm" onClick={handleDelete} disabled={saving}>
            <Trash2 size={14} className="mr-1.5" /> {t('form.delete')}
          </Button>
        ) : null}
        <Button size="sm" onClick={handleSave} disabled={saving}>
          <Save size={14} className="mr-1.5" /> {saving ? t('form.saving') : t('form.save')}
        </Button>
      </div>

      {hasUnsavedChanges ? <p className="mb-4 text-sm" style={{ color: '#8A5A00' }}>{t('form.unsavedWarning')}</p> : null}
      {error ? <p className="mb-4 text-sm" role="alert" aria-live="assertive" style={{ color: '#C41E3A' }}>{error}</p> : null}

      <div className="mb-5">
        <AiGeneratorPanel aiCategory={form.category} onApply={handleAiApply} />
      </div>

      <SectionCard title={t('form.metaGroup')}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="article-slug" className="text-sm font-semibold text-foreground">{t('form.slug')} <span style={{ color: '#B42318' }}>{t('form.required')}</span></label>
            <Input
              id="article-slug"
              value={form.slug}
              onChange={(e) => updateField('slug', e.target.value)}
              onBlur={() => { updateField('slug', normalizeSlug(form.slug)); markTouched('slug', validateDraft); }}
              aria-invalid={showFieldError('slug')}
              aria-describedby="article-slug-hint"
            />
            <p id="article-slug-hint" className="text-xs mt-1 text-muted-foreground">{t('form.slugHint')}</p>
            {showFieldError('slug') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.slug}</p> : null}
          </div>
          <div>
            <label htmlFor="article-category" className="text-sm font-semibold text-foreground">{t('form.category')} <span style={{ color: '#B42318' }}>{t('form.required')}</span></label>
            <Input id="article-category" value={form.category} onChange={(e) => updateField('category', e.target.value)} onBlur={() => markTouched('category', validateDraft)} aria-invalid={showFieldError('category')} />
            {showFieldError('category') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.category}</p> : null}
          </div>
          <div>
            <label htmlFor="article-read-time" className="text-sm font-semibold text-foreground">{t('form.readTime')} <span className="text-muted-foreground">{t('form.optional')}</span></label>
            <Input id="article-read-time" value={form.read_time_minutes} onChange={(e) => updateField('read_time_minutes', e.target.value)} onBlur={() => markTouched('read_time_minutes', validateDraft)} inputMode="numeric" aria-invalid={showFieldError('read_time_minutes')} />
            {showFieldError('read_time_minutes') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.read_time_minutes}</p> : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 mt-5 pt-4 border-t">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
            <Switch checked={form.is_featured} onCheckedChange={(v: boolean) => updateField('is_featured', v)} /> {t('form.featured')}
          </label>
          <label className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
            <Switch checked={form.is_published} onCheckedChange={(v: boolean) => updateField('is_published', v)} /> {t('form.published')}
          </label>
        </div>
      </SectionCard>

      <SectionCard title={t('form.coverImage')} description={t('form.optional')}>
        <CoverImageField
          value={form.cover_image_url}
          onChange={(v) => updateField('cover_image_url', v)}
          onUpload={handleUploadImage}
        />
      </SectionCard>

      <SectionCard title={t('form.contentGroup')}>
        <Tabs value={formLangTab} onValueChange={(v: string) => setFormLangTab(v as 'vi' | 'en')}>
          <TabsList>
            <TabsTrigger value="vi">🇻🇳 Tiếng Việt</TabsTrigger>
            <TabsTrigger value="en">🇬🇧 English</TabsTrigger>
          </TabsList>
          <TabsContent value="vi" className="space-y-4 pt-4">
            <div>
              <label htmlFor="article-title-vi" className="text-sm font-semibold text-foreground">{t('form.titleVi')} <span style={{ color: '#B42318' }}>{t('form.required')}</span></label>
              <Input id="article-title-vi" value={form.title_vi} onChange={(e) => updateField('title_vi', e.target.value)} onBlur={() => markTouched('title_vi', validateForPublish)} aria-invalid={showFieldError('title_vi')} />
              {showFieldError('title_vi') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.title_vi}</p> : null}
            </div>
            <div>
              <label htmlFor="article-excerpt-vi" className="text-sm font-semibold text-foreground">{t('form.excerptVi')} <span style={{ color: '#B42318' }}>{t('form.required')}</span></label>
              <Textarea id="article-excerpt-vi" value={form.excerpt_vi} onChange={(e) => updateField('excerpt_vi', e.target.value)} onBlur={() => markTouched('excerpt_vi', validateForPublish)} rows={3} aria-invalid={showFieldError('excerpt_vi')} />
              {showFieldError('excerpt_vi') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.excerpt_vi}</p> : null}
            </div>
            <div>
              <label className="text-sm font-semibold text-foreground">{t('form.contentVi')} <span style={{ color: '#B42318' }}>{t('form.required')}</span></label>
              <div className="mt-1">
                <MarkdownEditor
                  value={form.content_vi}
                  onChange={(md) => updateField('content_vi', md)}
                  onError={setError}
                />
              </div>
              {showFieldError('content_vi') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.content_vi}</p> : null}
            </div>
          </TabsContent>
          <TabsContent value="en" className="space-y-4 pt-4">
            <div>
              <label htmlFor="article-title-en" className="text-sm font-semibold text-foreground">{t('form.titleEn')} <span style={{ color: '#B42318' }}>{t('form.required')}</span></label>
              <Input id="article-title-en" value={form.title_en} onChange={(e) => updateField('title_en', e.target.value)} onBlur={() => markTouched('title_en', validateForPublish)} aria-invalid={showFieldError('title_en')} />
              {showFieldError('title_en') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.title_en}</p> : null}
            </div>
            <div>
              <label htmlFor="article-excerpt-en" className="text-sm font-semibold text-foreground">{t('form.excerptEn')} <span style={{ color: '#B42318' }}>{t('form.required')}</span></label>
              <Textarea id="article-excerpt-en" value={form.excerpt_en} onChange={(e) => updateField('excerpt_en', e.target.value)} onBlur={() => markTouched('excerpt_en', validateForPublish)} rows={3} aria-invalid={showFieldError('excerpt_en')} />
              {showFieldError('excerpt_en') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.excerpt_en}</p> : null}
            </div>
            <div>
              <label className="text-sm font-semibold text-foreground">{t('form.contentEn')} <span style={{ color: '#B42318' }}>{t('form.required')}</span></label>
              <div className="mt-1">
                <MarkdownEditor
                  value={form.content_en}
                  onChange={(md) => updateField('content_en', md)}
                  onError={setError}
                />
              </div>
              {showFieldError('content_en') ? <p className="text-xs mt-1" style={{ color: '#B42318' }}>{fieldErrors.content_en}</p> : null}
            </div>
          </TabsContent>
        </Tabs>
      </SectionCard>
    </div>
  );
}

export default ArticleEditor;
