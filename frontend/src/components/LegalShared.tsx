import { Sparkles, ArrowLeft, Globe, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { LanguageSwitcher } from './LanguageSwitcher';

// Re-export icons used by child pages so they don't need separate lucide imports
export { Globe, Lock };

const SANS = "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif";

// ── Header ─────────────────────────────────────────────────────────────────
interface LegalHeaderProps { backLabel: string }
export function LegalHeader({ backLabel }: LegalHeaderProps) {
  const navigate = useNavigate();
  return (
    <header className="sticky top-0 z-20 bg-white border-b border-[#E5E7EB]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="w-11 h-11 rounded-xl bg-[#F3F4F6] flex items-center justify-center hover:bg-[#E5E7EB] active:scale-95 transition-all duration-150 cursor-pointer"
            aria-label={backLabel}
          >
            <ArrowLeft className="w-4 h-4 text-[#111827]" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-[#6B7280]" />
            </div>
            <span className="text-sm font-bold text-[#111827] tracking-tight" style={{ fontFamily: SANS }}>Healinglinh.life</span>
          </div>
        </div>
        <LanguageSwitcher />
      </div>
    </header>
  );
}

// ── Hero Banner ─────────────────────────────────────────────────────────────
interface LegalHeroProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;       // secondary-language title for bilingual display
  lastUpdated: string;    // empty string → badge hidden
}
export function LegalHero({
  icon, title, subtitle, lastUpdated,
}: LegalHeroProps) {
  return (
    <div className="px-6 py-8 md:py-10 bg-white border-b border-[#E5E7EB]">
      <div className="max-w-4xl mx-auto text-center">
        {/* Icon container */}
        <div
          className="inline-flex w-14 h-14 rounded-2xl items-center justify-center mb-4 bg-[#F3F4F6] border border-[#E5E7EB]"
        >
          {icon}
        </div>

        {/* Primary title — explicit sans-serif to prevent Lora from global CSS */}
        <h1
          className="text-3xl md:text-[2.25rem] font-bold text-[#111827] mb-2 tracking-tight leading-tight"
          style={{ fontFamily: SANS }}
        >
          {title}
        </h1>

        {/* Bilingual secondary label */}
        {subtitle && (
          <div className="mb-4">
            <span
              className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium"
              style={{
                color: '#4B5563',
                backgroundColor: '#F3F4F6',
                border: '1px solid #E5E7EB',
                fontFamily: SANS,
              }}
            >
              {subtitle}
            </span>
          </div>
        )}

        {/* Date badge */}
        {lastUpdated && (
          <span
            className="inline-flex items-center gap-1.5 text-xs px-4 py-1.5 rounded-full"
            style={{
              backgroundColor: '#F9FAFB',
              color: '#6B7280',
              border: '1px solid #E5E7EB',
              fontFamily: SANS,
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#9CA3AF] inline-block" />
            {lastUpdated}
          </span>
        )}
      </div>
    </div>
  );
}

// ── Content Shell (unifies legal page body layout) ─────────────────────────
interface LegalContentShellProps {
  children: React.ReactNode;
}
export function LegalContentShell({ children }: LegalContentShellProps) {
  return (
    <div className="rounded-3xl border border-[#E5E7EB] bg-white">
      <div className="px-4 py-4 sm:px-5 sm:py-5">
        {children}
      </div>
    </div>
  );
}

// ── Section Wrapper (left accent bar + numbered heading) ────────────────────
interface SectionWrapperProps {
  number: number;
  heading: string;
  accentHex?: string;   // single hex color for accent bar and number chip
  children: React.ReactNode;
}
export function SectionWrapper({
  number, heading, accentHex = '#9CA3AF', children,
}: SectionWrapperProps) {
  return (
    <article className="relative bg-white rounded-2xl border border-[#E5E7EB] transition-all duration-200 overflow-hidden">
      {/* Left accent bar — inline style avoids Tailwind scan issues */}
      <div
        className="absolute left-0 top-0 bottom-0 w-[3px]"
        style={{ background: `linear-gradient(180deg, ${accentHex}, ${accentHex}55)` }}
      />
      <div className="pl-6 pr-5 pt-5 pb-5 md:pl-7 md:pr-7">
        {/* Heading row */}
        <div className="flex items-center gap-3 mb-4">
          <span
            className="min-w-[1.75rem] h-7 px-2 rounded-full flex items-center justify-center text-xs font-semibold text-[#374151] flex-shrink-0 bg-[#F3F4F6] border border-[#E5E7EB]"
            style={{ fontFamily: SANS }}
          >
            {number}
          </span>
          <h2
            className="text-[15px] md:text-base font-semibold text-[#1E0B3E] leading-snug flex-1"
            style={{ fontFamily: SANS }}
          >
            {heading.replace(/^\d+\.\s*/, '')}
          </h2>
        </div>
        {/* Indented content */}
        <div className="ml-11 space-y-3">{children}</div>
      </div>
    </article>
  );
}

// ── Footer ──────────────────────────────────────────────────────────────────
interface LegalFooterProps {
  active: 'privacy' | 'terms' | 'support';
  copyright: string;
  links: { privacy: string; terms: string; support: string };
}
export function LegalFooter({ active, copyright, links }: LegalFooterProps) {
  const items = [
    { href: '/privacy', label: links.privacy, key: 'privacy' as const },
    { href: '/terms', label: links.terms, key: 'terms' as const },
    { href: '/support', label: links.support, key: 'support' as const },
  ];
  return (
    <footer className="bg-white border-t border-[#E5E7EB]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="text-xs text-[#64748B]">{copyright}</p>
        <nav aria-label="Legal pages" className="flex gap-5">
          {items.map(({ href, label, key }) => (
            <a
              key={key}
              href={href}
              aria-current={key === active ? 'page' : undefined}
              className={`text-xs transition-colors ${key === active
                  ? 'text-[#111827] font-semibold underline underline-offset-2 decoration-[#9CA3AF]'
                  : 'text-[#64748B] hover:text-[#111827]'
                }`}
            >
              {label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}

// ── Contact Card ─────────────────────────────────────────────────────────────
interface ContactCardProps {
  href: string;
  icon: React.ReactNode;
  label: string;
  value: string;
  note: string;
  external?: boolean;
}
export function ContactCard({ href, icon, label, value, note, external }: ContactCardProps) {
  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      className="group flex items-start gap-4 bg-white rounded-2xl border border-[#E5E7EB] p-5 transition-all duration-200 cursor-pointer hover:bg-[#F9FAFB]"
    >
      <div className="w-12 h-12 rounded-2xl bg-[#F3F4F6] border border-[#E5E7EB] flex items-center justify-center flex-shrink-0 transition-all duration-200">
        <div className="text-[#374151]">{icon}</div>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold text-[#64748B] uppercase tracking-widest mb-0.5">{label}</p>
        <p className="text-sm font-semibold text-[#111827] truncate transition-colors">{value}</p>
        <p className="text-xs text-[#64748B] mt-1 leading-relaxed">{note}</p>
      </div>
      <div className="self-center text-[#9CA3AF] transition-colors flex-shrink-0">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </div>
    </a>
  );
}
