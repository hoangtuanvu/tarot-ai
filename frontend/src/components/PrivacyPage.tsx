import { Shield, Lock, Globe, Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LegalHeader, LegalHero, LegalFooter, LegalContentShell, SectionWrapper } from './LegalShared';

interface Subsection { title: string; body: string; }
interface Section {
  heading: string;
  body?: string;
  intro?: string;
  note?: string;
  items?: string[];
  subsections?: Subsection[];
}

export default function PrivacyPage() {
  const { t, i18n } = useTranslation('legal');
  const [searchParams] = useSearchParams();
  const sections = t('privacy.sections', { returnObjects: true }) as Section[];

  // Apply language from URL param so share links and mobile deep links
  // always render in the correct language regardless of browser history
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
        icon={<Shield className="w-8 h-8 text-[#4B5563]" />}
        title={t('privacy.title')}
        subtitle={t('privacy.subtitle')}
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
                  {/* Plain body text */}
                  {section.body && !isLast && (
                    <p className="text-[15px] text-[#374151] leading-[1.75] max-w-[65ch]">{section.body}</p>
                  )}

                  {/* Intro text */}
                  {section.intro && (
                    <p className="text-[15px] text-[#374151] leading-[1.75] max-w-[65ch]">{section.intro}</p>
                  )}

                  {/* Subsection cards */}
                  {section.subsections && (
                    <div className="space-y-2.5">
                      {section.subsections.map((sub, j) => (
                        <div key={j} className="bg-[#F9FAFB] rounded-xl border border-[#E5E7EB] p-4">
                          <p className="text-[11px] font-bold text-[#374151] uppercase tracking-widest mb-2">{sub.title}</p>
                          <p className="text-[14px] text-[#374151] leading-relaxed">{sub.body}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Bullet list */}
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

                  {/* Note callout — uses Lock SVG instead of emoji */}
                  {section.note && (
                    <div className="flex items-start gap-3 p-4 bg-[#F9FAFB] rounded-xl border border-[#E5E7EB]">
                      <div className="w-8 h-8 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] flex items-center justify-center flex-shrink-0">
                        <Lock className="w-4 h-4 text-[#4B5563]" />
                      </div>
                      <p className="text-[14px] font-semibold text-[#374151] leading-relaxed">{section.note}</p>
                    </div>
                  )}

                  {/* Last section — contact block */}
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
        active="privacy"
        copyright={t('common.footer.copyright')}
        links={{ privacy: t('common.footer.privacy'), terms: t('common.footer.terms'), support: t('common.footer.support') }}
      />
    </div>
  );
}
