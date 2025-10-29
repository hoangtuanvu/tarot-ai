import { Award, Star, Heart, Sparkles, BookHeart, Flame } from 'lucide-react';

interface AchievementBadgeProps {
  type: 'streak_7' | 'streak_30' | 'first_journal' | 'first_tarot' | 'gratitude_100' | 'emotions_all';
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
  },
  streak_30: {
    icon: Award,
    title: 'Hành trình 30 ngày',
    emoji: '🏆',
    color: '#FFD93D',
    background: 'linear-gradient(135deg, #FFF9E5 0%, #FFFEF0 100%)',
  },
  first_journal: {
    icon: BookHeart,
    title: 'Nhật ký đầu tiên',
    emoji: '📖',
    color: '#E6DFEF',
    background: 'linear-gradient(135deg, #E6DFEF 0%, #F0EBF5 100%)',
  },
  first_tarot: {
    icon: Sparkles,
    title: 'Lần trải bài đầu',
    emoji: '🔮',
    color: '#C9E5E9',
    background: 'linear-gradient(135deg, #C9E5E9 0%, #DCF0F2 100%)',
  },
  gratitude_100: {
    icon: Heart,
    title: '100 điều biết ơn',
    emoji: '💝',
    color: '#FBE7D5',
    background: 'linear-gradient(135deg, #FBE7D5 0%, #F9F5F1 100%)',
  },
  emotions_all: {
    icon: Star,
    title: 'Khám phá cảm xúc',
    emoji: '🌈',
    color: '#E9DFD2',
    background: 'linear-gradient(135deg, #E9DFD2 0%, #F9F5F1 100%)',
  },
};

export function AchievementBadge({ type, isUnlocked, size = 'md' }: AchievementBadgeProps) {
  const achievement = achievements[type];
  const Icon = achievement.icon;

  const sizeClasses = {
    sm: { container: 'w-16 h-16', emoji: 'text-2xl', icon: 'w-4 h-4', title: 'text-xs' },
    md: { container: 'w-24 h-24', emoji: 'text-4xl', icon: 'w-5 h-5', title: 'text-sm' },
    lg: { container: 'w-32 h-32', emoji: 'text-5xl', icon: 'w-6 h-6', title: 'text-base' },
  };

  const s = sizeClasses[size];

  return (
    <div className="flex flex-col items-center gap-2 interactive">
      {/* Badge Circle */}
      <div
        className={`${s.container} rounded-full flex items-center justify-center relative soft-shadow ${isUnlocked ? 'card-hover' : ''}`}
        style={{
          background: isUnlocked ? achievement.background : '#F0F0F0',
          opacity: isUnlocked ? 1 : 0.5,
          border: isUnlocked ? '3px solid rgba(255, 255, 255, 0.8)' : '3px solid rgba(200, 200, 200, 0.3)',
        }}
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
