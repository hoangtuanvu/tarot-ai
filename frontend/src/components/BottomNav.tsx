import React from 'react';
import { Home, BookHeart, Sparkles, Heart, User } from 'lucide-react';
import { getRouteConfig } from '../router/routes';

interface BottomNavProps {
  currentTab: string;
  onNavigate: (screen: string, params?: Record<string, string | number>) => void;
}

export function BottomNav({ currentTab, onNavigate }: BottomNavProps) {
  const navItems = [
    { id: 'home', icon: Home, label: 'Hôm nay' },
    { id: 'cam-xuc', icon: BookHeart, label: 'Cảm xúc' },
    { id: 'tarot', icon: Sparkles, label: 'Tarot' },
    { id: 'biet-on', icon: Heart, label: 'Biết ơn' },
    { id: 'ca-nhan', icon: User, label: 'Tôi' },
  ];

  const isActive = (itemId: string) => currentTab === itemId;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 safe-area-bottom z-40"
      style={{
        background: 'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.98) 15%, #FFFFFF 100%)',
        borderTop: '1px solid rgba(230, 223, 239, 0.2)',
      }}
    >
      <div className="flex justify-between items-center px-3 py-3 max-w-md mx-auto">
        {navItems.map((item) => {
          const active = isActive(item.id);
          const config = getRouteConfig(item.id as any);

          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className="interactive flex flex-col items-center gap-1 px-3 py-2 rounded-2xl transition-all duration-300"
              style={{
                background: active
                  ? config?.gradient || 'transparent'
                  : 'transparent',
                border: active
                  ? `1.5px solid ${config?.color || '#E6DFEF'}`
                  : '1.5px solid transparent',
                opacity: active ? 1 : 0.5,
                transform: active ? 'scale(1.05)' : 'scale(1)',
                boxShadow: active
                  ? `0 4px 12px ${config?.color}40`
                  : 'none',
              }}
            >
              <span style={{
                fontSize: '1.5rem',
                transition: 'all 0.3s ease',
                transform: active ? 'scale(1.1)' : 'scale(1)',
              }}>
                <item.icon size={18} />
              </span>
              <p style={{
                fontSize: '0.65rem',
                fontWeight: active ? 600 : 500,
                color: active ? '#4A4A4A' : '#7A7A7A',
                transition: 'all 0.3s ease',
                whiteSpace: 'nowrap'
              }}>
                {item.label}
              </p>

              {active && (
                <div
                  style={{
                    width: '4px',
                    height: '4px',
                    borderRadius: '50%',
                    background: config?.color || '#E6DFEF',
                    marginTop: '2px',
                    animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                    boxShadow: `0 0 6px ${config?.color}80`
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
}