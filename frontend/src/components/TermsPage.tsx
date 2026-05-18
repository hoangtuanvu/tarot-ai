import { FileText, Globe, Mail, AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LegalHeader, LegalHero, LegalFooter, LegalContentShell, SectionWrapper } from './LegalShared';

interface Disclaimer { title: string; body: string; }
interface Section {
  heading: string;
  body?: string;
  intro?: string;
  items?: string[];
  disclaimer?: Disclaimer;
}

export default function TermsPage() {
  const { t, i18n } = useTranslation('legal');
  const [searchParams] = useSearchParams();
  const sections = t('terms.sections', { returnObjects: true }) as Section[];

  useEffect(() => {
    const lang = searchParams.get('lang');
    if (lang === 'en' || lang === 'vi') {
      i18n.changeLanguage(lang);
      localStorage.setItem('language', lang);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-dvh flex flex-col bg-[#F9FAFB]">
      <LegalHeader backLabel={t('common.back')} />

      <LegalHero
        icon={<FileText className="w-8 h-8 text-[#4B5563]" />}
        title={t('terms.title')}
        subtitle={t('terms.subtitle')}
        lastUpdated={t('common.lastUpdated')}
      />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-6 pb-16" id="main-content">
        <LegalContentShell>
          <div className="space-y-3">
          {Array.isArray(sections) && sections.map((section, i) => {
            const isLast = i === sections.length - 1;
            return (
              <SectionWrapper
                key={i}
                number={i + 1}
                heading={section.heading}
                accentHex="#9CA3AF"
              >
                {/* Disclaimer callout (Tarot/Numerology section) — uses AlertTriangle SVG */}
                {section.disclaimer && (
                  <div className="rounded-2xl border border-amber-200 overflow-hidden">
                    <div className="flex items-center gap-2.5 px-4 py-3 bg-amber-50 border-b border-amber-200">
                      <div className="w-7 h-7 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
                        <AlertTriangle className="w-4 h-4 text-amber-600" />
                      </div>
                      <p className="text-sm font-bold text-[#374151]">
                        {section.disclaimer.title.replace(/^⚠️\s*/, '')}
                      </p>
                    </div>
                    <div className="px-4 py-3 bg-amber-50/60">
                      <p className="text-[14px] text-[#374151] leading-relaxed">{section.disclaimer.body}</p>
                    </div>
                  </div>
                )}

                {/* Body */}
                {section.body && !isLast && (
                  <p className="text-[15px] text-[#374151] leading-[1.75] max-w-[65ch]">{section.body}</p>
                )}

                {/* Intro */}
                {section.intro && (
                  <p className="text-[15px] text-[#374151] leading-[1.75] max-w-[65ch]">{section.intro}</p>
                )}

                {/* List */}
                {section.items && (
                  <ul className="space-y-2.5" role="list">
                    {section.items.map((item, j) => (
                      <li key={j} className="flex gap-2.5 text-[14px] text-[#374151]">
                        <span className="w-5 h-5 rounded-full bg-[#F3F4F6] border border-[#E5E7EB] flex items-center justify-center flex-shrink-0 mt-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#6B7280]" />
                        </span>
                        <span className="leading-relaxed max-w-[58ch]">{item}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Last section contact */}
                {isLast && (
                  <div className="space-y-3">
                    <p className="text-[15px] text-[#374151] leading-[1.75] max-w-[65ch]">{section.body}</p>
                    <div className="bg-[#F9FAFB] rounded-2xl border border-[#E5E7EB] p-5 space-y-2">
                      <p className="font-bold text-[#1E0B3E] text-sm">Healinglinh.life</p>
                      <a
                        href="mailto:support@healinglinh.life"
                        className="inline-flex items-center gap-2 text-sm text-[#111827] hover:text-[#111827] transition-colors group"
                      >
                        <Mail className="w-4 h-4 flex-shrink-0" />
                        <span className="group-hover:underline underline-offset-2">support@healinglinh.life</span>
                      </a>
                      <br />
                      <a
                        href="https://healinglinh.life"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-sm text-[#111827] hover:text-[#111827] transition-colors group"
                      >
                        <Globe className="w-4 h-4 flex-shrink-0" />
                        <span className="group-hover:underline underline-offset-2">healinglinh.life</span>
                      </a>
                    </div>
                  </div>
                )}
              </SectionWrapper>
            );
          })}
          </div>
        </LegalContentShell>
      </main>

      <LegalFooter
        active="terms"
        copyright={t('common.footer.copyright')}
        links={{ privacy: t('common.footer.privacy'), terms: t('common.footer.terms'), support: t('common.footer.support') }}
      />
    </div>
  );
}
