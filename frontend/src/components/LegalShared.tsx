import { Sparkles, ArrowLeft, Globe, Lock, ChevronRight } from 'lucide-react';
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
    <header
      className="sticky top-0 z-20"
      style={{ background: 'rgba(255,255,255,0.97)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(157,78,221,0.12)', boxShadow: '0 1px 0 rgba(157,78,221,0.06)' }}
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95"
            style={{ background: 'rgba(157,78,221,0.08)', border: '1px solid rgba(157,78,221,0.15)' }}
            aria-label={backLabel}
          >
            <ArrowLeft className="w-4 h-4" style={{ color: '#9D4EDD' }} />
          </button>
          <div className="flex items-center gap-2">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #9D4EDD 0%, #06D6A0 100%)' }}
            >
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="text-sm font-bold tracking-tight" style={{ fontFamily: SANS, color: '#1A1A2E' }}>
              Healinglinh.life
            </span>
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
  subtitle: string;
  lastUpdated: string;
  accentColor?: string;
  gradientFrom?: string;
  gradientTo?: string;
}
export function LegalHero({
  icon, title, subtitle, lastUpdated,
  accentColor = '#9D4EDD',
  gradientFrom = 'rgba(157,78,221,0.07)',
  gradientTo = 'rgba(6,214,160,0.05)',
}: LegalHeroProps) {
  return (
    <section
      aria-label={title}
      style={{
        background: `linear-gradient(135deg, ${gradientFrom} 0%, ${gradientTo} 100%)`,
        borderBottom: '1px solid rgba(157,78,221,0.1)',
      }}
    >
      <div className="max-w-4xl mx-auto px-6 py-10 md:py-14 flex flex-col items-center text-center">
        {/* Glowing icon */}
        <div className="relative mb-5">
          <div
            className="absolute inset-0 rounded-3xl blur-2xl opacity-20"
            style={{ background: accentColor, transform: 'scale(1.3)' }}
          />
          <div
            className="relative w-[4.5rem] h-[4.5rem] rounded-3xl flex items-center justify-center"
            style={{
              background: `linear-gradient(135deg, ${accentColor} 0%, ${accentColor}99 100%)`,
              boxShadow: `0 8px 32px ${accentColor}40`,
            }}
          >
            <div className="text-white [&>svg]:w-8 [&>svg]:h-8 [&>svg]:stroke-[1.7]">{icon}</div>
          </div>
        </div>

        <h1
          className="text-3xl md:text-[2.25rem] font-bold tracking-tight leading-tight mb-1.5"
          style={{ fontFamily: SANS, color: '#1A1A2E' }}
        >
          {title}
        </h1>

        {subtitle && (
          <p
            className="text-sm font-semibold mb-4"
            style={{ color: accentColor, fontFamily: SANS, letterSpacing: '0.01em' }}
          >
            {subtitle}
          </p>
        )}

        {lastUpdated && (
          <span
            className="inline-flex items-center gap-1.5 text-xs px-4 py-1.5 rounded-full"
            style={{
              background: 'rgba(255,255,255,0.85)',
              color: '#6B7280',
              border: `1px solid ${accentColor}25`,
              fontFamily: SANS,
              backdropFilter: 'blur(6px)',
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full inline-block flex-shrink-0" style={{ background: accentColor }} />
            {lastUpdated}
          </span>
        )}
      </div>
    </section>
  );
}

// ── Content Shell (unifies legal page body layout) ─────────────────────────
interface LegalContentShellProps {
  children: React.ReactNode;
}
export function LegalContentShell({ children }: LegalContentShellProps) {
  return <div className="space-y-2.5">{children}</div>;
}

// ── Section Wrapper (left accent bar + numbered heading) ────────────────────
interface SectionWrapperProps {
  number: number;
  heading: string;
  accentHex?: string;
  children: React.ReactNode;
}
export function SectionWrapper({
  number, heading, accentHex = '#9D4EDD', children,
}: SectionWrapperProps) {
  return (
    <article
      className="relative bg-white rounded-2xl overflow-hidden transition-all duration-200 hover:shadow-[0_4px_24px_rgba(157,78,221,0.08)]"
      style={{ border: '1px solid rgba(157,78,221,0.1)' }}
    >
      {/* Gradient accent bar */}
      <div
        className="absolute left-0 top-0 bottom-0 w-[3px]"
        style={{ background: `linear-gradient(180deg, ${accentHex} 0%, ${accentHex}44 100%)` }}
      />
      <div className="pl-6 pr-5 pt-5 pb-5 md:pl-8 md:pr-7">
        {/* Heading row */}
        <div className="flex items-center gap-3 mb-4">
          <span
            className="min-w-[1.9rem] h-[1.6rem] px-2.5 rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0"
            style={{
              background: `${accentHex}16`,
              color: accentHex,
              border: `1.5px solid ${accentHex}28`,
              fontFamily: SANS,
            }}
          >
            {number}
          </span>
          <h2
            className="text-[15px] md:text-[1rem] font-semibold leading-snug flex-1"
            style={{ fontFamily: SANS, color: '#1A1A2E' }}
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
    <footer style={{ background: 'rgba(157,78,221,0.04)', borderTop: '1px solid rgba(157,78,221,0.1)' }}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div
            className="w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #9D4EDD 0%, #06D6A0 100%)' }}
          >
            <Sparkles className="w-2.5 h-2.5 text-white" />
          </div>
          <p className="text-xs" style={{ color: '#94A3B8', fontFamily: SANS }}>{copyright}</p>
        </div>
        <nav aria-label="Legal pages" className="flex gap-1">
          {items.map(({ href, label, key }) => (
            <a
              key={key}
              href={href}
              aria-current={key === active ? 'page' : undefined}
              className="text-xs px-3 py-1.5 rounded-xl transition-all duration-150"
              style={
                key === active
                  ? { background: 'rgba(157,78,221,0.1)', color: '#9D4EDD', fontWeight: 600, fontFamily: SANS }
                  : { color: '#94A3B8', fontFamily: SANS }
              }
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
  accentColor?: string;
}
export function ContactCard({ href, icon, label, value, note, external, accentColor = '#9D4EDD' }: ContactCardProps) {
  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      className="group flex items-start gap-4 bg-white rounded-2xl p-5 transition-all duration-200 cursor-pointer hover:shadow-[0_4px_24px_rgba(157,78,221,0.1)] hover:-translate-y-px"
      style={{ border: `1px solid ${accentColor}18` }}
    >
      <div
        className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 transition-all duration-200"
        style={{ background: `${accentColor}14`, border: `1.5px solid ${accentColor}28` }}
      >
        <div style={{ color: accentColor }}>{icon}</div>
      </div>
      <div className="min-w-0 flex-1">
        <p
          className="text-[10px] font-bold uppercase tracking-widest mb-0.5"
          style={{ color: accentColor, fontFamily: SANS }}
        >
          {label}
        </p>
        <p className="text-sm font-semibold truncate" style={{ color: '#1A1A2E', fontFamily: SANS }}>{value}</p>
        <p className="text-xs mt-1 leading-relaxed" style={{ color: '#6B7280', fontFamily: SANS }}>{note}</p>
      </div>
      <ChevronRight className="w-4 h-4 self-center flex-shrink-0" style={{ color: `${accentColor}80` }} />
    </a>
  );
}
