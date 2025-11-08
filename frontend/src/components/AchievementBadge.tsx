import { Award, Star, Heart, Sparkles, BookHeart, Flame, Zap, Target, TrendingUp, Moon, Sun, Gift } from 'lucide-react';
import { useState } from 'react';

interface AchievementBadgeProps {
  type: 'streak_7' | 'streak_30' | 'streak_100' | 'first_journal' | 'first_tarot' | 'gratitude_100' | 'emotions_all' | 'tarot_50' | 'emotion_explorer' | 'gratitude_master' | 'week_warrior' | 'mindful_soul';
  isUnlocked: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const achievements = {
  streak_7: {
    icon: Flame,
    title: 'Kiên định 7 ngày',
    emoji: '🔥',
    color: '#FF6B6B',
    background: 'linear-gradient(135deg, #FFE5E5 0%, #FFF0F0 100%)',
    description: 'Ghi lại cảm xúc 7 ngày liên tiếp'
  },
  streak_30: {
    icon: Award,
    title: 'Hành trình 30 ngày',
    emoji: '🏆',
    color: '#FFD93D',
    background: 'linear-gradient(135deg, #FFF9E5 0%, #FFFEF0 100%)',
    description: 'Kiên trì 30 ngày ghi nhật ký'
  },
  streak_100: {
    icon: TrendingUp,
    title: 'Huyền thoại 100 ngày',
    emoji: '⚡',
    color: '#6C5CE7',
    background: 'linear-gradient(135deg, #E8DFFF 0%, #F3EBF8 100%)',
    description: 'Đạt cột mốc 100 ngày liên tục'
  },
  first_journal: {
    icon: BookHeart,
    title: 'Nhật ký đầu tiên',
    emoji: '📖',
    color: '#8B7AA8',
    background: 'linear-gradient(135deg, #D4C5E8 0%, #F9F5F1 100%)',
    description: 'Ghi lại cảm xúc đầu tiên'
  },
  first_tarot: {
    icon: Sparkles,
    title: 'Lần trải bài đầu',
    emoji: '🔮',
    color: '#C9E5E9',
    background: 'linear-gradient(135deg, #C9E5E9 0%, #DCF0F2 100%)',
    description: 'Thực hiện lần trải bài Tarot đầu tiên'
  },
  tarot_50: {
    icon: Moon,
    title: '50 lần trải bài',
    emoji: '🌙',
    color: '#74B9FF',
    background: 'linear-gradient(135deg, #D4E8FF 0%, #E8F4FF 100%)',
    description: 'Trải bài Tarot 50 lần'
  },
  gratitude_100: {
    icon: Heart,
    title: '100 điều biết ơn',
    emoji: '💝',
    color: '#FBE7D5',
    background: 'linear-gradient(135deg, #FBE7D5 0%, #F9F5F1 100%)',
    description: 'Ghi lại 100 điều biết ơn'
  },
  emotion_explorer: {
    icon: Sun,
    title: 'Nhà thám hiểm cảm xúc',
    emoji: '🌞',
    color: '#FFA502',
    background: 'linear-gradient(135deg, #FFE8CC 0%, #FFF4E6 100%)',
    description: '50 lần ghi lại cảm xúc'
  },
  emotions_all: {
    icon: Star,
    title: 'Khám phá cảm xúc',
    emoji: '🌈',
    color: '#E9DFD2',
    background: 'linear-gradient(135deg, #E9DFD2 0%, #F9F5F1 100%)',
    description: '10+ cảm xúc, 1+ Tarot, 1+ lời cảm ơn'
  },
  gratitude_master: {
    icon: Gift,
    title: 'Thầy cảm ơn',
    emoji: '🎁',
    color: '#FF7675',
    background: 'linear-gradient(135deg, #FFCCCC 0%, #FFE6E6 100%)',
    description: 'Ghi lại 50 điều biết ơn'
  },
  week_warrior: {
    icon: Zap,
    title: 'Chiến binh tuần lễ',
    emoji: '⚔️',
    color: '#00B894',
    background: 'linear-gradient(135deg, #CCF0DD 0%, #E8F9F3 100%)',
    description: 'Hoạt động 5 ngày trong tuần'
  },
  mindful_soul: {
    icon: Target,
    title: 'Linh hồn chánh niệm',
    emoji: '🧘',
    color: '#9B59B6',
    background: 'linear-gradient(135deg, #EDD5FF 0%, #F7EAFF 100%)',
    description: '100 bản ghi chép tổng cộng'
  },
};

export function AchievementBadge({ type, isUnlocked, size = 'md' }: AchievementBadgeProps) {
  const achievement = achievements[type];
  const Icon = achievement.icon;
  const [isHovering, setIsHovering] = useState(false);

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
          {achievement.description}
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
          background: isUnlocked ? achievement.background : '#F0F0F0',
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
                background: `radial-gradient(circle, ${achievement.color}40 0%, transparent 70%)`,
              }}
            />
            {/* Emoji */}
            <div className={`${s.emoji} emoji-tap relative z-10`}>
              {achievement.emoji}
            </div>
            {/* Check Icon */}
            <div
              className="absolute -top-1 -right-1 rounded-full p-1"
              style={{
                background: achievement.color,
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
        {achievement.title}
      </p>
    </div>
  );
}
