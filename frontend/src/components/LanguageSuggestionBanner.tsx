import { useState, useEffect } from 'react';
import { Globe, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const STORAGE_KEY = 'lang-banner-dismissed';

/**
 * Shows a one-time dismissable suggestion bar when the browser locale
 * differs from the currently active i18n language.
 *
 * Rules:
 *   browser=en-* + current=vi  → suggest English (message shown in English)
 *   browser=vi-* + current=en  → suggest Vietnamese (message in Vietnamese)
 *
 * Once dismissed (✕) or acted upon (switch), it never appears again for the
 * session thanks to localStorage.
 */
export function LanguageSuggestionBanner() {
  const { i18n } = useTranslation();
  const [show, setShow] = useState(false);
  const [suggested, setSuggested] = useState<'vi' | 'en' | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (localStorage.getItem(STORAGE_KEY)) return;

    const browserLang = (navigator.languages?.[0] ?? navigator.language ?? '').toLowerCase();
    const current = i18n.language?.startsWith('vi') ? 'vi' : 'en';

    if (browserLang.startsWith('en') && current === 'vi') {
      setSuggested('en');
      setShow(true);
    } else if (browserLang.startsWith('vi') && current === 'en') {
      setSuggested('vi');
      setShow(true);
    }
  }, [i18n.language]);

  const handleSwitch = () => {
    if (suggested) {
      i18n.changeLanguage(suggested);
      localStorage.setItem('language', suggested);
    }
    dismiss();
  };

  const dismiss = () => {
    localStorage.setItem(STORAGE_KEY, '1');
    setShow(false);
  };

  if (!show || !suggested) return null;

  // Copy shown in the SUGGESTED language so the user can read it
  const isViSuggested = suggested === 'vi';
  const message = isViSuggested
    ? 'Trình duyệt của bạn đang dùng tiếng Việt.'
    : 'Your browser is set to English.';
  const switchLabel = isViSuggested ? 'Chuyển sang Tiếng Việt' : 'Switch to English';
  const dismissLabel = isViSuggested ? 'Bỏ qua' : 'Dismiss';

  return (
    <div
      className="relative z-50 flex items-center justify-center gap-3 px-4 py-2.5 text-sm text-white"
      style={{ background: '#1A1A2E' }}
      role="alert"
      aria-live="polite"
    >
      <Globe className="w-4 h-4 flex-shrink-0" style={{ color: '#06D6A0' }} />
      <span className="text-white/90">{message}</span>
      <button
        onClick={handleSwitch}
        className="flex-shrink-0 rounded-full px-3 py-1 text-xs font-semibold text-white transition-colors"
        style={{ background: '#9D4EDD' }}
        onMouseEnter={(e) => (e.currentTarget.style.background = '#7B2CBF')}
        onMouseLeave={(e) => (e.currentTarget.style.background = '#9D4EDD')}
      >
        {switchLabel}
      </button>
      <button
        onClick={dismiss}
        className="ml-1 text-white/50 hover:text-white/80 transition-colors"
        aria-label={dismissLabel}
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
