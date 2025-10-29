import React from 'react';
import { Home, BookHeart, Sparkles, Heart, User } from 'lucide-react';

interface BottomNavProps {
  currentTab: string;
  onNavigate: (screen: string) => void;
}

export function BottomNav({ currentTab, onNavigate }: BottomNavProps) {
  const navItems = [
    { id: 'home', icon: Home, label: 'Hôm nay', isPrimary: true },
    { id: 'journal', icon: BookHeart, label: 'Cảm xúc', isPrimary: false },
    { id: 'tarot', icon: Sparkles, label: 'Tarot', isPrimary: false },
    { id: 'reflection', icon: Heart, label: 'Biết ơn', isPrimary: false },
    { id: 'profile', icon: User, label: 'Tôi', isPrimary: false },
  ];

  return (
    <div
      className="fixed bottom-0 left-0 right-0 safe-area-bottom z-40"
      style={{
        background: 'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.98) 15%, #FFFFFF 100%)',
        backdropFilter: 'blur(8px)',
        borderTop: '1px solid rgba(74, 74, 74, 0.06)',
        boxShadow: '0 -2px 20px rgba(0, 0, 0, 0.03)'
      }}
    >
      <div className="mx-auto max-w-md">
        <nav className="flex items-end justify-around px-2 pt-2 pb-safe-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            const isPrimary = item.isPrimary;

            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className="flex flex-col items-center justify-center gap-1.5 min-w-[64px] py-2 transition-all duration-300 interactive relative"
                style={{
                  transform: isPrimary && isActive ? 'translateY(-4px)' : 'translateY(0)'
                }}
              >
                {/* Primary Home - Elevated Design */}
                {isPrimary ? (
                  <div className="relative">
                    {/* Glow effect when active */}
                    {isActive && (
                      <div
                        className="absolute inset-0 rounded-2xl breathe"
                        style={{
                          background: 'radial-gradient(circle, rgba(230, 223, 239, 0.6) 0%, transparent 70%)',
                          filter: 'blur(8px)',
                          transform: 'scale(1.4)'
                        }}
                      />
                    )}

                    <div
                      className="relative rounded-2xl p-3 transition-all duration-300 soft-shadow"
                      style={{
                        background: isActive
                          ? 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)'
                          : '#F9F5F1',
                        boxShadow: isActive
                          ? '0 4px 16px rgba(230, 223, 239, 0.4), 0 2px 8px rgba(201, 229, 233, 0.3)'
                          : '0 2px 8px rgba(0, 0, 0, 0.04)',
                        transform: isActive ? 'scale(1.05)' : 'scale(1)'
                      }}
                    >
                      <Icon
                        className="w-6 h-6 transition-all duration-300"
                        style={{
                          color: isActive ? '#4A4A4A' : '#7A7A7A',
                          strokeWidth: isActive ? 2.5 : 2
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  /* Secondary Tabs - Minimal Design */
                  <div
                    className="rounded-xl p-2 transition-all duration-300"
                    style={{
                      background: isActive ? '#FBE7D5' : 'transparent',
                    }}
                  >
                    <Icon
                      className="w-5 h-5 transition-all duration-300"
                      style={{
                        color: isActive ? '#4A4A4A' : '#9A9A9A',
                        strokeWidth: isActive ? 2.5 : 2
                      }}
                    />
                  </div>
                )}

                {/* Label */}
                <span
                  className="transition-all duration-300"
                  style={{
                    fontSize: isPrimary ? '0.6875rem' : '0.625rem',
                    color: isActive ? '#4A4A4A' : '#9A9A9A',
                    fontWeight: isActive ? 600 : 500,
                    fontFamily: 'Plus Jakarta Sans, sans-serif',
                    letterSpacing: isPrimary ? '0.02em' : '0',
                    marginTop: isPrimary ? '2px' : '0'
                  }}
                >
                  {item.label}
                </span>

                {/* Active indicator dot for primary */}
                {isPrimary && isActive && (
                  <div
                    className="absolute -bottom-1 w-1 h-1 rounded-full gentle-pulse"
                    style={{
                      background: 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)'
                    }}
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <style>{`
        .pb-safe-4 {
          padding-bottom: max(1rem, env(safe-area-inset-bottom));
        }
        
        @keyframes gentle-pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.6; transform: scale(1.2); }
        }
        
        .gentle-pulse {
          animation: gentle-pulse 2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}
