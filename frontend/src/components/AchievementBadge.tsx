import { Award, Star, Heart, Sparkles, BookHeart, Flame, Zap, Target, TrendingUp, Moon, Sun, Gift } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

interface AchievementBadgeProps {
  type: 'streak_7' | 'streak_30' | 'streak_100' | 'first_journal' | 'first_tarot' | 'gratitude_100' | 'emotions_all' | 'tarot_50' | 'emotion_explorer' | 'gratitude_master' | 'week_warrior' | 'mindful_soul';
  isUnlocked: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const achievementEmojis: Record<string, string> = {
  streak_7: '🔥',
  streak_30: '🏆',
  streak_100: '⚡',
  first_journal: '📖',
  first_tarot: '🔮',
  tarot_50: '🌙',
  gratitude_100: '💝',
  emotion_explorer: '🌞',
  emotions_all: '🌈',
  gratitude_master: '🎁',
  week_warrior: '⚔️',
  mindful_soul: '🧘',
};

const achievementIcons = {
  streak_7: Flame,
  streak_30: Award,
  streak_100: TrendingUp,
  first_journal: BookHeart,
  first_tarot: Sparkles,
  tarot_50: Moon,
  gratitude_100: Heart,
  emotion_explorer: Sun,
  emotions_all: Star,
  gratitude_master: Gift,
  week_warrior: Zap,
  mindful_soul: Target,
};

const achievementColors: Record<string, { color: string; background: string }> = {
  streak_7: {
    color: '#FF6B6B',
    background: 'linear-gradient(135deg, #FFE5E5 0%, #FFF0F0 100%)'
  },
  streak_30: {
    color: '#FFD93D',
    background: 'linear-gradient(135deg, #FFF9E5 0%, #FFFEF0 100%)'
  },
  streak_100: {
    color: '#6C5CE7',
    background: 'linear-gradient(135deg, #E8DFFF 0%, #F3EBF8 100%)'
  },
  first_journal: {
    color: '#8B7AA8',
    background: 'linear-gradient(135deg, #D4C5E8 0%, #F9F5F1 100%)'
  },
  first_tarot: {
    color: '#C9E5E9',
    background: 'linear-gradient(135deg, #C9E5E9 0%, #DCF0F2 100%)'
  },
  tarot_50: {
    color: '#74B9FF',
    background: 'linear-gradient(135deg, #D4E8FF 0%, #E8F4FF 100%)'
  },
  gratitude_100: {
    color: '#FBE7D5',
    background: 'linear-gradient(135deg, #FBE7D5 0%, #F9F5F1 100%)'
  },
  emotion_explorer: {
    color: '#FFA502',
    background: 'linear-gradient(135deg, #FFE8CC 0%, #FFF4E6 100%)'
  },
  emotions_all: {
    color: '#E9DFD2',
    background: 'linear-gradient(135deg, #E9DFD2 0%, #F9F5F1 100%)'
  },
  gratitude_master: {
    color: '#FF7675',
    background: 'linear-gradient(135deg, #FFCCCC 0%, #FFE6E6 100%)'
  },
  week_warrior: {
    color: '#00B894',
    background: 'linear-gradient(135deg, #CCF0DD 0%, #E8F9F3 100%)'
  },
  mindful_soul: {
    color: '#9B59B6',
    background: 'linear-gradient(135deg, #EDD5FF 0%, #F7EAFF 100%)'
  },
};

export function AchievementBadge({ type, isUnlocked, size = 'md' }: AchievementBadgeProps) {
  const { t } = useTranslation(['components']);
  const [isHovering, setIsHovering] = useState(false);

  const Icon = achievementIcons[type];
  const emoji = achievementEmojis[type];
  const colors = achievementColors[type];
  
  const title = t(`components:achievements.${type}.title`);
  const description = t(`components:achievements.${type}.description`);

  const sizeClasses = {
    sm: { container: 'w-16 h-16', emoji: 'text-2xl', icon: 'w-4 h-4', title: 'text-xs' },
    md: { container: 'w-24 h-24', emoji: 'text-4xl', icon: 'w-5 h-5', title: 'text-sm' },
    lg: { container: 'w-32 h-32', emoji: 'text-5xl', icon: 'w-6 h-6', title: 'text-base' },
  };

  const s = sizeClasses[size];

  return (
    <div className="flex flex-col items-center gap-2 interactive group relative">
      {/* Tooltip */}
      {isHovering && (
        <div
          className="absolute -top-16 left-1/2 transform -translate-x-1/2 z-50 whitespace-nowrap"
          style={{
            background: '#4A4A4A',
            color: '#FFFFFF',
            padding: '0.5rem 0.75rem',
            borderRadius: '0.5rem',
            fontSize: '0.75rem',
            fontFamily: 'Plus Jakarta Sans, sans-serif',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)',
            pointerEvents: 'none',
          }}
        >
          {description}
          <div
            style={{
              position: 'absolute',
              top: '100%',
              left: '50%',
              transform: 'translateX(-50%)',
              width: 0,
              height: 0,
              borderLeft: '4px solid transparent',
              borderRight: '4px solid transparent',
              borderTop: '4px solid #4A4A4A',
            }}
          />
        </div>
      )}

      {/* Badge Circle */}
      <div
        className={`${s.container} rounded-full flex items-center justify-center relative soft-shadow ${isUnlocked ? 'card-hover' : ''}`}
        style={{
          background: isUnlocked ? colors.background : '#F0F0F0',
          opacity: isUnlocked ? 1 : 0.5,
          border: isUnlocked ? '3px solid rgba(255, 255, 255, 0.8)' : '3px solid rgba(200, 200, 200, 0.3)',
        }}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
      >
        {isUnlocked ? (
          <>
            {/* Glow Effect */}
            <div
              className="absolute inset-0 breathing-overlay rounded-full"
              style={{
                background: `radial-gradient(circle, ${colors.color}40 0%, transparent 70%)`,
              }}
            />
            {/* Emoji */}
            <div className={`${s.emoji} emoji-tap relative z-10`}>
              {emoji}
            </div>
            {/* Check Icon */}
            <div
              className="absolute -top-1 -right-1 rounded-full p-1"
              style={{
                background: colors.color,
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
              }}
            >
              <Icon className={`${s.icon} text-white`} />
            </div>
          </>
        ) : (
          <div className={`${s.emoji} grayscale`}>🔒</div>
        )}
      </div>

      {/* Title */}
      <p
        className={`${s.title} text-center max-w-[120px]`}
        style={{
          color: isUnlocked ? '#4A4A4A' : '#AAAAAA',
          lineHeight: '1.3',
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontWeight: isUnlocked ? 500 : 400,
        }}
      >
        {title}
      </p>
    </div>
  );
}