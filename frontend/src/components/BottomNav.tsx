import React from 'react';
import { Home, BookHeart, Sparkles, Heart, User, Earth } from 'lucide-react';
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
    { id: 'community-feed', icon: Earth, label: 'Cộng đồng' },
    { id: 'ca-nhan', icon: User, label: 'Tôi' },
  ];

  const isActive = (itemId: string) => currentTab === itemId;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 safe-area-bottom z-40"
      style={{
        background: 'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.95) 20%, #FFFFFF 100%)',
        borderTop: 'none',
      }}
    >
      <div className="flex justify-around items-center px-2 py-3 max-w-md mx-auto">
        {navItems.map((item) => {
          const active = isActive(item.id);
          const config = getRouteConfig(item.id as any);

          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className="interactive"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
                width: '56px',
                padding: '8px 0',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.2s ease-in-out',
              }}
              onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
                if (!active) {
                  const iconDiv = e.currentTarget.querySelector('div[style*="borderRadius"]') as HTMLElement;
                  if (iconDiv) {
                    iconDiv.style.background = 'rgba(230, 223, 239, 0.15)';
                    iconDiv.style.borderColor = 'rgba(230, 223, 239, 0.8)';
                    iconDiv.style.transform = 'scale(1.08)';
                  }
                  const icon = e.currentTarget.querySelector('svg') as SVGElement;
                  if (icon) {
                    icon.style.color = '#A89BB9';
                    icon.style.stroke = '#A89BB9';
                  }
                  const label = e.currentTarget.querySelector('p') as HTMLElement;
                  if (label) {
                    label.style.color = '#4A4A4A';
                    label.style.fontWeight = '600';
                  }
                }
              }}
              onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
                if (!active) {
                  const iconDiv = e.currentTarget.querySelector('div[style*="borderRadius"]') as HTMLElement;
                  if (iconDiv) {
                    iconDiv.style.background = 'transparent';
                    iconDiv.style.borderColor = 'rgba(230, 223, 239, 0.3)';
                    iconDiv.style.transform = 'scale(1)';
                  }
                  const icon = e.currentTarget.querySelector('svg') as SVGElement;
                  if (icon) {
                    icon.style.color = '#999999';
                    icon.style.stroke = '#999999';
                  }
                  const label = e.currentTarget.querySelector('p') as HTMLElement;
                  if (label) {
                    label.style.color = '#7A7A7A';
                    label.style.fontWeight = '500';
                  }
                }
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  background: active ? config?.gradient || '#F0E6FF' : 'transparent',
                  border: active ? `2px solid ${config?.color || '#E6DFEF'}` : '1.5px solid rgba(230, 223, 239, 0.3)',
                  boxShadow: active ? `0 0 16px ${config?.color}60` : 'none',
                  transition: 'all 0.2s ease-in-out',
                }}
              >
                <item.icon
                  size={20}
                  color={active ? config?.color : '#999999'}
                  fill={active ? config?.color : 'none'}
                  strokeWidth={active ? 2 : 1.5}
                  style={{ transition: 'all 0.2s ease-in-out' }}
                />
              </div>
              <p
                style={{
                  fontSize: '0.65rem',
                  fontWeight: active ? 600 : 500,
                  color: active ? '#4A4A4A' : '#7A7A7A',
                  whiteSpace: 'nowrap',
                  margin: 0,
                  transition: 'color 0.2s ease-in-out',
                }}
              >
                {item.label}
              </p>

              {active && (
                <div
                  style={{
                    width: '4px',
                    height: '4px',
                    borderRadius: '50%',
                    background: config?.color || '#E6DFEF',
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