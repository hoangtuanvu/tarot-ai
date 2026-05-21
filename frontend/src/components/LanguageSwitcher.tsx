import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe, ChevronDown, Check } from 'lucide-react';

const LANGUAGES = [
  { code: 'vi', name: 'Tiếng Việt', flag: '🇻🇳' },
  { code: 'en', name: 'English', flag: '🇬🇧' }
];

interface LanguageSwitcherProps {
  variant?: 'light' | 'dark';
  className?: string;
}

export function LanguageSwitcher({ variant = 'light', className }: LanguageSwitcherProps) {
  const { i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const currentLang = LANGUAGES.find(lang => lang.code === i18n.language) || LANGUAGES[0];

  const handleLanguageChange = (langCode: string) => {
    i18n.changeLanguage(langCode);
    setIsOpen(false);
    localStorage.setItem('language', langCode);
  };

  // Variant-specific styles
  const isDark = variant === 'dark';
  
  const buttonStyles = isDark ? {
    idle: {
      background: 'rgba(255, 255, 255, 0.15)',
      border: '1px solid rgba(255, 255, 255, 0.25)',
      color: '#FFFFFF',
      iconColor: '#FFFFFF',
      backdropFilter: 'blur(8px)'
    },
    hover: {
      background: 'rgba(255, 255, 255, 0.25)',
      border: '1px solid rgba(255, 255, 255, 0.4)',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)'
    },
    open: {
      background: 'rgba(255, 255, 255, 0.25)',
      border: '1px solid rgba(255, 255, 255, 0.4)',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)'
    }
  } : {
    idle: {
      background: 'rgba(212, 197, 232, 0.2)',
      border: '1px solid rgba(212, 197, 232, 0.3)',
      color: '#4A4A4A',
      iconColor: '#8B7AA8'
    },
    hover: {
      background: 'rgba(212, 197, 232, 0.3)',
      border: '1px solid rgba(212, 197, 232, 0.4)'
    },
    open: {
      background: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
      border: '1px solid rgba(212, 197, 232, 0.5)',
      boxShadow: '0 4px 12px rgba(212, 197, 232, 0.2)'
    }
  };

  return (
    <div className={`relative${className ? ` ${className}` : ''}`}>
      {/* Trigger Button - Adaptive to background */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="interactive rounded-xl px-3 py-2 flex items-center gap-2 transition-all"
        style={{
          background: isOpen ? buttonStyles.open.background : buttonStyles.idle.background,
          border: isOpen ? buttonStyles.open.border : buttonStyles.idle.border,
          boxShadow: isOpen ? buttonStyles.open.boxShadow : 'none',
          backdropFilter: isDark ? buttonStyles.idle.backdropFilter : 'none',
          cursor: 'pointer'
        }}
        onMouseEnter={(e) => {
          if (!isOpen) {
            e.currentTarget.style.background = buttonStyles.hover.background;
            e.currentTarget.style.borderColor = buttonStyles.hover.border?.replace('1px solid ', '') || '';
            if (buttonStyles.hover.boxShadow) {
              e.currentTarget.style.boxShadow = buttonStyles.hover.boxShadow;
            }
          }
        }}
        onMouseLeave={(e) => {
          if (!isOpen) {
            e.currentTarget.style.background = buttonStyles.idle.background;
            e.currentTarget.style.borderColor = buttonStyles.idle.border?.replace('1px solid ', '') || '';
            e.currentTarget.style.boxShadow = 'none';
          }
        }}
      >
        <Globe className="w-4 h-4" style={{ color: buttonStyles.idle.iconColor }} />
        <span style={{
          fontSize: '0.875rem',
          color: buttonStyles.idle.color,
          fontWeight: 500,
          textTransform: 'uppercase',
          letterSpacing: '0.03em'
        }}>
          {currentLang.code}
        </span>
        <ChevronDown 
          className="w-4 h-4" 
          style={{ 
            color: buttonStyles.idle.iconColor,
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.2s ease'
          }} 
        />
      </button>

      {/* Dropdown Menu - Always light background for readability */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          
          {/* Menu */}
          <div
            className="absolute right-0 mt-2 z-50 rounded-2xl overflow-hidden"
            style={{
              background: '#FEFDFB',
              boxShadow: '0 12px 32px rgba(0, 0, 0, 0.15)',
              border: '1px solid rgba(212, 197, 232, 0.3)',
              minWidth: '200px',
              animation: 'slideDown 0.2s ease-out'
            }}
          >
            {/* Header */}
            <div 
              className="px-4 py-3"
              style={{
                background: 'linear-gradient(135deg, rgba(212, 197, 232, 0.1) 0%, rgba(184, 229, 232, 0.08) 100%)',
                borderBottom: '1px solid rgba(212, 197, 232, 0.2)'
              }}
            >
              <p style={{
                fontSize: '0.6875rem',
                color: '#8B7AA8',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                fontWeight: 700,
                margin: 0
              }}>
                 {currentLang.code === 'vi' ? 'Ngôn ngữ' : 'Language'}
              </p>
            </div>

            {/* Language Options */}
            <div className="py-1">
              {LANGUAGES.map((lang) => {
                const isActive = i18n.language === lang.code;
                
                return (
                  <button
                    key={lang.code}
                    onClick={() => handleLanguageChange(lang.code)}
                    className="w-full px-4 py-3 flex items-center gap-3 transition-all text-left interactive"
                    style={{
                      background: isActive 
                        ? 'linear-gradient(135deg, rgba(212, 197, 232, 0.2) 0%, rgba(184, 229, 232, 0.1) 100%)'
                        : 'transparent',
                      borderLeft: isActive 
                        ? '3px solid #8B7AA8' 
                        : '3px solid transparent',
                      paddingLeft: isActive ? '13px' : '16px',
                      cursor: 'pointer'
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.background = 'rgba(212, 197, 232, 0.1)';
                        e.currentTarget.style.transform = 'translateX(2px)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.transform = 'translateX(0)';
                      }
                    }}
                  >
                    {/* Flag Icon */}
                    <span style={{ fontSize: '1rem', lineHeight: 1, color: isActive ? '#2D2438' : '#4A4A4A', }}>
                      {lang.code}
                    </span>

                    {/* Language Name */}
                    <span style={{
                      flex: 1,
                      fontSize: '0.9375rem',
                      color: isActive ? '#2D2438' : '#4A4A4A',
                      fontWeight: isActive ? 600 : 500
                    }}>
                      {lang.name}
                    </span>

                    {/* Check Icon for Active */}
                    {isActive && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '24px',
                          height: '24px',
                          borderRadius: '50%',
                          background: '#8B7AA8',
                          boxShadow: '0 2px 6px rgba(139, 122, 168, 0.3)'
                        }}
                      >
                        <Check 
                          className="w-4 h-4" 
                          style={{ color: '#FFFFFF' }}
                        />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      <style>{`
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}