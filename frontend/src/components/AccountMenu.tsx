import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, MessageCircle, LogOut } from 'lucide-react';
import { LanguageSwitcher } from './LanguageSwitcher';

interface UserData {
  name: string;
  email: string;
  avatar: string;
}

interface AccountMenuProps {
  isLoggedIn: boolean;
  userData: UserData | null;
  onLogin: () => void;
  onLogout: () => void;
  onBackup: () => void;
  onFeedback: () => void;
  getTotalByType?: (type: string) => number;
  variant?: 'light' | 'dark';
}

const AUTH_TOKEN_KEY = 'auth_token';
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:6868';

export function AccountMenu({
  isLoggedIn,
  userData,
  onLogin,
  onLogout,
  onBackup,
  onFeedback,
  getTotalByType,
  variant = 'light'
}: AccountMenuProps) {
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { t } = useTranslation(['profile', 'feedback', 'googleLogin', 'shareDialog', 'common']);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setIsLoggingOut(false);
      setShowAccountMenu(false);
    }
  };

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (showAccountMenu) {
        const target = e.target as HTMLElement;
        if (!target.closest('.account-menu-container')) {
          setShowAccountMenu(false);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showAccountMenu]);

  // Variant-specific styles for the button
  const isDark = variant === 'dark';
  const buttonStyles = isDark ? {
    background: 'rgba(255, 255, 255, 0.15)',
    border: '1px solid rgba(255, 255, 255, 0.25)',
    backdropFilter: 'blur(8px)'
  } : {
    background: isLoggedIn ? '#E6DFEF' : '#C9E5E9',
    border: 'none'
  };

  return (
    <div className="relative account-menu-container">
      {/* Account Menu Button */}
      <button
        onClick={() => setShowAccountMenu(!showAccountMenu)}
        className="interactive rounded-full p-2.5 flex items-center justify-center transition-all"
        style={{
          ...buttonStyles,
          transform: showAccountMenu ? 'scale(1.05)' : 'scale(1)'
        }}
      >
        {isLoggedIn && userData?.avatar ? (
          <img
            src={userData.avatar}
            alt={userData.name}
            className="w-6 h-6 rounded-full object-cover"
          />
        ) : (
          <div className="w-6 h-6 rounded-full flex items-center justify-center" style={{ background: isDark ? 'rgba(255, 255, 255, 0.2)' : '#B8E5E8', color: isDark ? '#FFFFFF' : '#4A4A4A', fontSize: '0.75rem', fontWeight: 600 }}>
            👤
          </div>
        )}
      </button>

      {/* Enhanced Dropdown Menu */}
      {showAccountMenu && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-30"
            onClick={() => setShowAccountMenu(false)}
          />

          {/* Menu */}
          <div
            className="absolute right-0 mt-2 w-64 rounded-2xl shadow-lg z-40 animate-in fade-in slide-in-from-top-2 duration-200"
            style={{
              background: '#FFFFFF',
              boxShadow: '0 12px 40px rgba(0, 0, 0, 0.15)',
              border: '1px solid rgba(230, 223, 239, 0.3)',
              backdropFilter: 'blur(10px)'
            }}
          >
            {isLoggedIn && userData ? (
              <>
                {/* User Profile Header */}
                <div
                  className="p-4"
                  style={{
                    background: 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)',
                    borderRadius: '16px 16px 0 0'
                  }}
                >
                  <div className="flex items-center gap-3">
                    {userData.avatar && (
                      <img
                        src={userData.avatar}
                        alt={userData.name}
                        className="w-12 h-12 rounded-full object-cover"
                        style={{ border: '2px solid white' }}
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p style={{
                        fontSize: '0.9375rem',
                        color: '#4A4A4A',
                        fontWeight: 700
                      }}>
                        {userData.name}
                      </p>
                      <p style={{
                        fontSize: '0.75rem',
                        color: '#747474',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                        {userData.email}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Divider */}
                <div style={{ height: '1px', background: 'rgba(230, 223, 239, 0.2)' }} />

                {/* Stats - Only show if getTotalByType is provided */}
                {getTotalByType && (
                  <>
                    <div className="grid grid-cols-2 gap-2 p-3" style={{ background: 'rgba(230, 223, 239, 0.05)' }}>
                      <div className="text-center">
                        <p style={{
                          fontSize: '1rem',
                          color: '#4A4A4A',
                          fontWeight: 600
                        }}>
                          {getTotalByType('all')}
                        </p>
                        <p style={{
                          fontSize: '0.65rem',
                          color: '#7A7A7A',
                          fontWeight: 500,
                          letterSpacing: '0.03em'
                        }}>
                          {t('profile:account.menu.stats.total')}
                        </p>
                      </div>
                      <div className="text-center">
                        <p style={{
                          fontSize: '1rem',
                          color: '#4A4A4A',
                          fontWeight: 600
                        }}>
                          {getTotalByType('tarot')}
                        </p>
                        <p style={{
                          fontSize: '0.65rem',
                          color: '#7A7A7A',
                          fontWeight: 500,
                          letterSpacing: '0.03em'
                        }}>
                          Tarot
                        </p>
                      </div>
                    </div>

                    {/* Divider */}
                    <div style={{ height: '1px', background: 'rgba(230, 223, 239, 0.2)' }} />
                  </>
                )}

                {/* Language Switcher */}
                <div className="px-3 py-2">
                  <LanguageSwitcher variant="light" />
                </div>

                {/* Divider */}
                <div style={{ height: '1px', background: 'rgba(230, 223, 239, 0.2)' }} />

                {/* Actions */}
                <button
                  onClick={() => {
                    onBackup();
                    setShowAccountMenu(false);
                  }}
                  className="w-full text-left px-4 py-3 interactive transition-all"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(230, 223, 239, 0.2)';
                    e.currentTarget.style.transform = 'translateX(4px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.transform = 'translateX(0)';
                  }}
                >
                  <Download className="w-4 h-4 flex-shrink-0" style={{ color: '#7A7A7A' }} />
                  <div className="flex-1">
                    <p style={{ fontSize: '0.875rem', color: '#4A4A4A', fontWeight: 500 }}>
                      {t('profile:account.menu.backup')}
                    </p>
                    <p style={{ fontSize: '0.65rem', color: '#A0A0A0' }}>
                      {t('profile:account.menu.backupMsg')}
                    </p>
                  </div>
                </button>

                <button
                  onClick={() => {
                    onFeedback();
                    setShowAccountMenu(false);
                  }}
                  className="w-full text-left px-4 py-3 interactive transition-all border-t"
                  style={{
                    borderTop: '1px solid rgba(230, 223, 239, 0.2)',
                    background: 'transparent',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(230, 223, 239, 0.2)';
                    e.currentTarget.style.transform = 'translateX(4px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.transform = 'translateX(0)';
                  }}
                >
                  <MessageCircle className="w-4 h-4 flex-shrink-0" style={{ color: '#7A7A7A' }} />
                  <div className="flex-1">
                    <p style={{ fontSize: '0.875rem', color: '#4A4A4A', fontWeight: 500 }}>
                      {t('profile:account.menu.feedback')}
                    </p>
                    <p style={{ fontSize: '0.65rem', color: '#A0A0A0' }}>
                      {t('profile:account.menu.feedbackMsg')}
                    </p>
                  </div>
                </button>

                <button
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="w-full text-left px-4 py-3 interactive border-t transition-all"
                  style={{
                    borderTop: '1px solid rgba(230, 223, 239, 0.2)',
                    background: isLoggingOut ? 'rgba(255, 107, 107, 0.05)' : 'transparent',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    cursor: isLoggingOut ? 'not-allowed' : 'pointer',
                    opacity: isLoggingOut ? 0.7 : 1,
                    pointerEvents: isLoggingOut ? 'none' : 'auto'
                  }}
                  onMouseEnter={(e) => {
                    if (!isLoggingOut) {
                      e.currentTarget.style.background = 'rgba(255, 107, 107, 0.08)';
                      e.currentTarget.style.transform = 'translateX(4px)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isLoggingOut) {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.transform = 'translateX(0)';
                    }
                  }}
                >
                  {isLoggingOut ? (
                    <>
                      <div
                        className="w-4 h-4 flex-shrink-0 rounded-full border-2 animate-spin"
                        style={{
                          borderColor: '#FF6B6B',
                          borderTopColor: 'transparent'
                        }}
                      />
                      <p style={{ fontSize: '0.875rem', color: '#FF6B6B', fontWeight: 500 }}>
                        Đang đăng xuất...
                      </p>
                    </>
                  ) : (
                    <>
                      <LogOut className="w-4 h-4 flex-shrink-0" style={{ color: '#FF6B6B' }} />
                      <div className="flex-1">
                        <p style={{ fontSize: '0.875rem', color: '#FF6B6B', fontWeight: 500 }}>
                          {t('profile:account.menu.logout')}
                        </p>
                        <p style={{ fontSize: '0.65rem', color: '#A0A0A0' }}>
                          {t('profile:account.menu.logoutMsg')}
                        </p>
                      </div>
                    </>
                  )}
                </button>
              </>
            ) : (
              <>
                {/* Language Switcher for non-logged in users */}
                <div className="p-3">
                  <LanguageSwitcher variant="light" />
                </div>

                {/* Divider */}
                <div style={{ height: '1px', background: 'rgba(230, 223, 239, 0.2)' }} />

                <button
                  onClick={() => {
                    onLogin();
                    setShowAccountMenu(false);
                  }}
                  className="w-full px-4 py-3 interactive transition-all"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(230, 223, 239, 0.1)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{
                      background: 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)'
                    }}
                  >
                    <span style={{ fontSize: '1.125rem' }}>🔐</span>
                  </div>
                  <div className="flex-1 text-left">
                    <p style={{
                      fontSize: '0.9375rem',
                      color: '#4A4A4A',
                      fontWeight: 600,
                      marginBottom: '2px'
                    }}>
                      {t('googleLogin:title')}
                    </p>
                    <p style={{
                      fontSize: '0.75rem',
                      color: '#7A7A7A'
                    }}>
                      {t('googleLogin:subtitle')}
                    </p>
                  </div>
                </button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
