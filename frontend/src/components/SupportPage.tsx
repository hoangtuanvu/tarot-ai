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

  return (
    <div className="min-h-dvh flex flex-col bg-[#F9FAFB]">
      <LegalHeader backLabel={t('common.back')} />

      <LegalHero
        icon={<HeartHandshake className="w-8 h-8 text-[#4B5563]" />}
        title={t('support.title')}
        subtitle={t('support.subtitle')}
        lastUpdated=""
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
          />
          <ContactCard
            href="https://www.facebook.com/healinglinh.life"
            icon={<MessageCircle className="w-5 h-5" />}
            label={t('support.facebook.label')}
            value={t('support.facebook.name')}
            note={t('support.facebook.note')}
            external
          />
        </section>

        {/* ── iOS App banner ── */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-5 mb-8 flex items-center gap-4">
          {/* Icon */}
          <div className="w-14 h-14 rounded-2xl bg-white border border-[#E5E7EB] flex items-center justify-center flex-shrink-0">
            <Smartphone className="w-7 h-7 text-[#4B5563]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-[#111827] text-[15px]">{t('support.app.title')}</p>
            <p className="text-[#6B7280] text-sm mt-1 leading-snug">{t('support.app.desc')}</p>
          </div>
          {/* Coming soon badge */}
          <span className="flex-shrink-0 bg-white text-[#6B7280] text-[11px] font-semibold px-3 py-1 rounded-full border border-[#E5E7EB] uppercase tracking-wide">
            Soon
          </span>
        </div>

        {/* ── FAQ ── */}
        <section aria-label="FAQ" className="mb-8">
          <div className="flex items-center gap-3 mb-5">
            <div className="h-px flex-1 bg-[#E5E7EB]" />
            <h2 className="text-base font-bold text-[#1E0B3E] px-1 flex-shrink-0">{t('support.faqTitle')}</h2>
            <div className="h-px flex-1 bg-[#E5E7EB]" />
          </div>
          <div className="space-y-2">
            {Array.isArray(faqs) && faqs.map((faq, i) => (
              <FAQItem key={i} faq={faq} index={i} />
            ))}
          </div>
        </section>

        {/* ── CTA ── */}
        <div className="text-center bg-white rounded-2xl border border-[#EDE8F8] shadow-sm p-8">
          <div className="w-12 h-12 rounded-2xl bg-[#F3F4F6] border border-[#E5E7EB] flex items-center justify-center mx-auto mb-4">
            <Mail className="w-5 h-5 text-[#4B5563]" />
          </div>
          <p className="font-bold text-[#1E0B3E] text-base mb-2">{t('support.notFound')}</p>
          <p className="text-[14px] text-[#64748B] leading-relaxed">
            {t('support.notFoundDesc')}{' '}
            <a
              href="mailto:support@healinglinh.life"
              className="text-[#111827] font-semibold hover:text-[#111827] hover:underline underline-offset-2 transition-colors"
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
