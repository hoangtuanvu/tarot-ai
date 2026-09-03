import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { apiClient, extractErrorMessage } from '../../services/api';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { MarkdownContent } from '../MarkdownContent';

export interface AiGeneratedArticle {
  title_vi: string; title_en: string;
  excerpt_vi: string; excerpt_en: string;
  content_vi: string; content_en: string;
  suggested_slug: string; read_time_minutes: number;
  suggested_cover_image_url?: string | null;
  focus_keyword_vi?: string; focus_keyword_en?: string;
  suggested_tags?: string[];
  category?: string;
}

const TEMPLATES = ['healing_guide', 'mindfulness_practice', 'self_care_ritual', 'tarot_reflection', 'emotional_awareness', 'breathing_exercise', 'journaling_prompt'] as const;
const TONES = ['gentle', 'empowering', 'reflective', 'practical'] as const;
const LENGTHS = ['short', 'medium', 'long'] as const;
const LANGUAGES = ['both', 'vi', 'en'] as const;

// SEO excerpt sweet-spot: 145-155 characters (green), otherwise amber.
function isExcerptInSweetSpot(text: string): boolean {
  const len = text.length;
  return len >= 145 && len <= 155;
}

export function AiGeneratorPanel({ aiCategory, onApply }: { aiCategory: string; onApply: (result: AiGeneratedArticle) => void }) {
  const { t } = useTranslation('adminArticles');
  const [open, setOpen] = useState(false);
  const [template, setTemplate] = useState<string>('healing_guide');
  const [keywords, setKeywords] = useState('');
  const [category, setCategory] = useState(aiCategory);
  const [tone, setTone] = useState('gentle');
  const [length, setLength] = useState('medium');
  const [targetLang, setTargetLang] = useState<'vi' | 'en' | 'both'>('both');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<AiGeneratedArticle | null>(null);
  const [previewTab, setPreviewTab] = useState<'vi' | 'en'>('vi');

  const handleGenerate = async () => {
    if (!keywords.trim()) return;
    setGenerating(true);
    setError(null);
    setPreview(null);
    try {
      const result = await apiClient.adminGenerateArticle({
        template, keywords, category, target_language: targetLang, tone, length,
      });
      setPreview(result);
    } catch (err: any) {
      setError(extractErrorMessage(err, t('ai.generateError')));
    } finally {
      setGenerating(false);
    }
  };

  const handleApply = () => {
    if (!preview) return;
    onApply({ ...preview, category });
    setOpen(false);
    setPreview(null);
  };

  return (
    <div className="rounded-xl border bg-muted/40 overflow-hidden">
      <button
        className="w-full flex items-center justify-between px-4 py-3 text-left text-primary font-semibold text-sm"
        onClick={() => setOpen((v) => !v)}
      >
        <span>{t('ai.panelTitle')}</span>
        <span className="text-xs opacity-70">{open ? '▲' : '▼'}</span>
      </button>

      {open ? (
        <div className="px-4 pb-4 space-y-3">
          <p className="text-xs text-muted-foreground">{t('ai.panelSubtitle')}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold block mb-1 text-foreground">{t('ai.templateLabel')}</label>
              <select value={template} onChange={(e) => setTemplate(e.target.value)} className="w-full px-3 py-2 rounded-lg border text-sm bg-background">
                {TEMPLATES.map((tpl) => <option key={tpl} value={tpl}>{t(`ai.templates.${tpl}`)}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1 text-foreground">{t('ai.categoryLabel')}</label>
              <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="healing" />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1 text-foreground">{t('ai.toneLabel')}</label>
              <select value={tone} onChange={(e) => setTone(e.target.value)} className="w-full px-3 py-2 rounded-lg border text-sm bg-background">
                {TONES.map((tn) => <option key={tn} value={tn}>{t(`ai.tones.${tn}`)}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1 text-foreground">{t('ai.lengthLabel')}</label>
              <select value={length} onChange={(e) => setLength(e.target.value)} className="w-full px-3 py-2 rounded-lg border text-sm bg-background">
                {LENGTHS.map((ln) => <option key={ln} value={ln}>{t(`ai.lengths.${ln}`)}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1 text-foreground">{t('ai.targetLanguageLabel')}</label>
              <select value={targetLang} onChange={(e) => setTargetLang(e.target.value as 'vi' | 'en' | 'both')} className="w-full px-3 py-2 rounded-lg border text-sm bg-background">
                {LANGUAGES.map((lg) => <option key={lg} value={lg}>{t(`ai.languages.${lg}`)}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold block mb-1 text-foreground">{t('ai.keywordsLabel')}</label>
            <Textarea value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder={t('ai.keywordsPlaceholder')} rows={2} />
          </div>

          {error ? <p className="text-xs" role="alert" style={{ color: '#C41E3A' }}>{error}</p> : null}

          <div className="flex flex-wrap gap-2">
            <Button onClick={handleGenerate} disabled={generating || !keywords.trim()}>
              {generating ? t('ai.generating') : t('ai.generateBtn')}
            </Button>
            {preview ? (
              <Button variant="secondary" onClick={handleApply}>{t('ai.applyBtn')}</Button>
            ) : null}
          </div>

          {preview ? (
            <div className="mt-2 rounded-lg border bg-background text-sm">
              <div className="flex items-center justify-between px-3 pt-3 pb-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">{t('ai.previewTitle')}</p>
                <p className="text-xs text-muted-foreground">slug: {preview.suggested_slug} · {preview.read_time_minutes} {t('ai.previewMinRead')}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-0 px-3 pb-2">
                {preview.title_vi ? (
                  <div className="pr-2">
                    <p className="text-xs font-semibold mb-0.5 text-primary">🇻🇳 {preview.title_vi}</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">{preview.excerpt_vi}</p>
                  </div>
                ) : null}
                {preview.title_en ? (
                  <div>
                    <p className="text-xs font-semibold mb-0.5 text-foreground">🇬🇧 {preview.title_en}</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">{preview.excerpt_en}</p>
                  </div>
                ) : null}
              </div>

              {preview.suggested_tags && preview.suggested_tags.length > 0 ? (
                <div className="mx-3 mb-3 flex flex-wrap gap-1">
                  {preview.suggested_tags.map((tag) => (
                    <span key={tag} className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{tag}</span>
                  ))}
                </div>
              ) : null}

              {(preview.focus_keyword_vi || preview.focus_keyword_en || preview.excerpt_vi || preview.excerpt_en) ? (
                <div className="mx-3 mb-3 rounded-lg border p-2.5 space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary">{t('ai.seoPanel')}</p>
                  {preview.focus_keyword_vi ? (
                    <p className="text-xs text-muted-foreground">{t('ai.seoFocusVi')}: <span className="text-foreground font-medium">{preview.focus_keyword_vi}</span></p>
                  ) : null}
                  {preview.focus_keyword_en ? (
                    <p className="text-xs text-muted-foreground">{t('ai.seoFocusEn')}: <span className="text-foreground font-medium">{preview.focus_keyword_en}</span></p>
                  ) : null}
                  {preview.excerpt_vi ? (
                    <p className="text-xs" style={{ color: isExcerptInSweetSpot(preview.excerpt_vi) ? '#2D8A4F' : '#8A5A00' }}>
                      🇻🇳 {preview.excerpt_vi.length} {t('ai.seoChars')}
                    </p>
                  ) : null}
                  {preview.excerpt_en ? (
                    <p className="text-xs" style={{ color: isExcerptInSweetSpot(preview.excerpt_en) ? '#2D8A4F' : '#8A5A00' }}>
                      🇬🇧 {preview.excerpt_en.length} {t('ai.seoChars')}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="px-3 pb-3">
                <div className="flex gap-1 mb-2">
                  {(['vi', 'en'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setPreviewTab(tab)}
                      className={`text-xs px-3 py-1 rounded-full font-semibold transition ${previewTab === tab ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
                    >
                      {tab === 'vi' ? '🇻🇳 Tiếng Việt' : '🇬🇧 English'}
                    </button>
                  ))}
                </div>
                <div className="overflow-y-auto rounded-lg border p-3" style={{ maxHeight: 280 }}>
                  <MarkdownContent content={previewTab === 'vi' ? (preview.content_vi || '') : (preview.content_en || '')} />
                </div>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default AiGeneratorPanel;
