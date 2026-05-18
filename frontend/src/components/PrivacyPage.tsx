import { Shield, Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LegalHeader, LegalHero, LegalFooter, LegalContentShell, SectionWrapper, Globe, Lock } from './LegalShared';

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

  const ACCENT = '#9D4EDD';

  return (
    <div className="min-h-dvh flex flex-col" style={{ background: '#FAFAF9' }}>
      <LegalHeader backLabel={t('common.back')} />

      <LegalHero
        icon={<Shield />}
        title={t('privacy.title')}
        subtitle={t('privacy.subtitle')}
        lastUpdated={t('common.lastUpdated')}
        accentColor={ACCENT}
        gradientFrom="rgba(157,78,221,0.07)"
        gradientTo="rgba(6,214,160,0.05)"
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
                  accentHex={ACCENT}
                >
                  {section.body && !isLast && (
                    <p className="text-[15px] leading-[1.75] max-w-[65ch]" style={{ color: '#374151' }}>{section.body}</p>
                  )}

                  {/* Intro text */}
                  {section.intro && (
                    <p className="text-[15px] leading-[1.75] max-w-[65ch]" style={{ color: '#374151' }}>{section.intro}</p>
                  )}

                  {/* Subsection cards */}
                  {section.subsections && (
                    <div className="space-y-2.5">
                      {section.subsections.map((sub, j) => (
                        <div
                          key={j}
                          className="rounded-xl p-4"
                          style={{ background: `${ACCENT}08`, border: `1px solid ${ACCENT}18` }}
                        >
                          <p
                            className="text-[10px] font-bold uppercase tracking-widest mb-2"
                            style={{ color: ACCENT }}
                          >
                            {sub.title}
                          </p>
                          <p className="text-[14px] leading-relaxed" style={{ color: '#374151' }}>{sub.body}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Bullet list */}
                  {section.items && (
                    <ul className="space-y-2.5" role="list">
                      {section.items.map((item, j) => (
                        <li key={j} className="flex gap-2.5 text-[14px]" style={{ color: '#374151' }}>
                          <span
                            className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                            style={{ background: `${ACCENT}12`, border: `1.5px solid ${ACCENT}25` }}
                          >
                            <span className="w-1.5 h-1.5 rounded-full" style={{ background: ACCENT }} />
                          </span>
                          <span className="leading-relaxed max-w-[58ch]">{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Note callout — uses Lock SVG */}
                  {section.note && (
                    <div
                      className="flex items-start gap-3 p-4 rounded-xl"
                      style={{ background: `${ACCENT}09`, border: `1px solid ${ACCENT}22` }}
                    >
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ background: `${ACCENT}16`, border: `1px solid ${ACCENT}28` }}
                      >
                        <Lock className="w-4 h-4" style={{ color: ACCENT }} />
                      </div>
                      <p className="text-[14px] font-semibold leading-relaxed" style={{ color: '#374151' }}>{section.note}</p>
                    </div>
                  )}

                  {/* Last section — contact block */}
                  {isLast && (
                    <div className="space-y-3">
                      <p className="text-[15px] leading-[1.75] max-w-[65ch]" style={{ color: '#374151' }}>{section.body}</p>
                      <div
                        className="rounded-2xl p-5 space-y-3"
                        style={{ background: `${ACCENT}06`, border: `1px solid ${ACCENT}18` }}
                      >
                        <div className="flex items-center gap-2">
                          <div
                            className="w-6 h-6 rounded-lg flex items-center justify-center"
                            style={{ background: 'linear-gradient(135deg, #9D4EDD 0%, #06D6A0 100%)' }}
                          >
                            <span className="text-white text-[10px]">✦</span>
                          </div>
                          <p className="font-bold text-sm" style={{ color: '#1A1A2E' }}>Healinglinh.life</p>
                        </div>
                        <a
                          href="mailto:support@healinglinh.life"
                          className="inline-flex items-center gap-2 text-sm transition-colors group"
                          style={{ color: ACCENT }}
                        >
                          <Mail className="w-4 h-4 flex-shrink-0" />
                          <span className="group-hover:underline underline-offset-2">support@healinglinh.life</span>
                        </a>
                        <br />
                        <a
                          href="https://healinglinh.life"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 text-sm transition-colors group"
                          style={{ color: ACCENT }}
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
