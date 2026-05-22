import { HeartHandshake, Mail, MessageCircle, Smartphone, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LegalHeader, LegalHero, LegalFooter, LegalContentShell, ContactCard } from './LegalShared';

interface FAQ { q: string; a: string; }

// CSS grid-rows animation: buttery smooth, no max-height guessing
function FAQItem({ faq, index }: { faq: FAQ; index: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`bg-white rounded-2xl border overflow-hidden transition-all duration-200 ${
      open ? 'border-[#D1D5DB]' : 'border-[#E5E7EB] hover:bg-[#F9FAFB]'
    }`}>
      <button
        className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left cursor-pointer min-h-[56px]"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={`faq-${index}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-8 h-8 rounded-xl flex-shrink-0 flex items-center justify-center text-xs font-bold transition-all duration-200 ${
            open ? 'bg-[#E5E7EB] text-[#374151]' : 'bg-[#F3F4F6] text-[#6B7280] border border-[#E5E7EB]'
          }`}>
            {index + 1}
          </div>
          <span className="text-[14px] font-semibold text-[#1E0B3E] leading-snug">{faq.q}</span>
        </div>
        <ChevronDown
          className={`w-5 h-5 text-[#6B7280] flex-shrink-0 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {/* CSS grid trick for smooth height animation */}
      <div
        id={`faq-${index}`}
        className="grid transition-all duration-300 ease-in-out"
        style={{ gridTemplateRows: open ? '1fr' : '0fr' }}
      >
        <div className="overflow-hidden">
          <div className="px-5 pb-5 pt-1 ml-11 border-t border-[#EDE8F8]">
            <p className="text-[14px] text-[#4B5563] leading-[1.75] pt-3">{faq.a}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SupportPage() {
  const { t, i18n } = useTranslation('legal');
  const [searchParams] = useSearchParams();
  const faqs = t('support.faqs', { returnObjects: true }) as FAQ[];

  useEffect(() => {
    const lang = searchParams.get('lang');
    if (lang === 'en' || lang === 'vi') {
      i18n.changeLanguage(lang);
      localStorage.setItem('language', lang);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ACCENT = '#10B981';

  return (
    <div className="min-h-dvh flex flex-col" style={{ background: '#FAFAF9' }}>
      <LegalHeader backLabel={t('common.back')} />

      <LegalHero
        icon={<HeartHandshake />}
        title={t('support.title')}
        subtitle={t('support.subtitle')}
        lastUpdated=""
        accentColor={ACCENT}
        gradientFrom="rgba(16,185,129,0.07)"
        gradientTo="rgba(6,214,160,0.05)"
      />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-6 pb-16" id="main-content">
        <LegalContentShell>

        {/* ── Contact channels ── */}
        <section aria-label="Contact channels" className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
          <ContactCard
            href={`mailto:${t('support.email.address')}`}
            icon={<Mail className="w-5 h-5" />}
            label={t('support.email.label')}
            value={t('support.email.address')}
            note={t('support.email.note')}
            accentColor={ACCENT}
          />
          <ContactCard
            href="https://www.facebook.com/healinglinh.life"
            icon={<MessageCircle className="w-5 h-5" />}
            label={t('support.facebook.label')}
            value={t('support.facebook.name')}
            note={t('support.facebook.note')}
            external
            accentColor="#1877F2"
          />
        </section>

        {/* ── iOS App banner ── */}
        <a
          href="https://apps.apple.com/us/app/healinglinh/id6766048466"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-2xl p-5 mb-8 flex items-center gap-4 hover:opacity-90 transition-opacity"
          style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.06) 0%, rgba(6,214,160,0.08) 100%)', border: '1px solid rgba(16,185,129,0.18)', display: 'flex', textDecoration: 'none' }}
          aria-label={t('support.app.title')}
        >
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #10B981 0%, #06D6A0 100%)', boxShadow: '0 4px 16px rgba(16,185,129,0.3)' }}
          >
            <Smartphone className="w-7 h-7 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-[15px]" style={{ color: '#1A1A2E' }}>{t('support.app.title')}</p>
            <p className="text-sm mt-1 leading-snug" style={{ color: '#6B7280' }}>{t('support.app.desc')}</p>
          </div>
          <span
            className="flex-shrink-0 text-[11px] font-semibold px-3 py-1 rounded-full uppercase tracking-wide"
            style={{ background: 'rgba(16,185,129,0.12)', color: '#059669', border: '1px solid rgba(16,185,129,0.2)' }}
          >
            App Store
          </span>
        </a>

        {/* ── FAQ ── */}
        <section aria-label="FAQ" className="mb-8">
          <div className="flex items-center gap-3 mb-5">
            <div className="h-px flex-1" style={{ background: 'rgba(16,185,129,0.2)' }} />
            <h2
              className="text-base font-bold px-1 flex-shrink-0"
              style={{ color: '#1A1A2E' }}
            >
              {t('support.faqTitle')}
            </h2>
            <div className="h-px flex-1" style={{ background: 'rgba(16,185,129,0.2)' }} />
          </div>
          <div className="space-y-2">
            {Array.isArray(faqs) && faqs.map((faq, i) => (
              <FAQItem key={i} faq={faq} index={i} />
            ))}
          </div>
        </section>

        {/* ── CTA ── */}
        <div
          className="text-center rounded-2xl p-8"
          style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.06) 0%, rgba(157,78,221,0.05) 100%)', border: '1px solid rgba(16,185,129,0.15)' }}
        >
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: 'linear-gradient(135deg, #10B981 0%, #06D6A0 100%)', boxShadow: '0 4px 16px rgba(16,185,129,0.25)' }}
          >
            <Mail className="w-5 h-5 text-white" />
          </div>
          <p className="font-bold text-base mb-2" style={{ color: '#1A1A2E' }}>{t('support.notFound')}</p>
          <p className="text-[14px] leading-relaxed" style={{ color: '#64748B' }}>
            {t('support.notFoundDesc')}{' '}
            <a
              href="mailto:support@healinglinh.life"
              className="font-semibold hover:underline underline-offset-2 transition-colors"
              style={{ color: ACCENT }}
            >
              support@healinglinh.life
            </a>
          </p>
        </div>

        </LegalContentShell>

      </main>

      <LegalFooter
        active="support"
        copyright={t('common.footer.copyright')}
        links={{ privacy: t('common.footer.privacy'), terms: t('common.footer.terms'), support: t('common.footer.support') }}
      />
    </div>
  );
}
