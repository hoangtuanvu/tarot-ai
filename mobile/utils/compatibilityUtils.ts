/**
 * Compatibility styling and scoring utilities — ported from web frontend.
 * Keeps mobile result cards visually consistent with the web version.
 */

export type RelationType = 'crush' | 'partner' | 'friend' | 'family' | 'colleague';

interface RelationshipStyle {
  /** Accent color for score meter and badges */
  accentColor: string;
  /** Lighter tint for card backgrounds */
  bgTint: string;
  /** Border colour for result card */
  borderColor: string;
  /** Emoji representing the relationship */
  emoji: string;
  /** Label shown below the score circle */
  scoreLabel: string;
  /** Label at the left edge of the progress meter */
  meterStart: string;
  /** Label at the right edge of the progress meter */
  meterEnd: string;
  verdicts: {
    high: { title: string; subtitle: string };
    medium: { title: string; subtitle: string };
    low: { title: string; subtitle: string };
  };
}

export function getRelationshipStyling(type: RelationType | string | null, language: 'en' | 'vi' = 'en'): RelationshipStyle {
  const vi = language === 'vi';
  const styles: Record<RelationType, RelationshipStyle> = {
    crush: {
      accentColor: '#D87093',
      bgTint: 'rgba(255,240,245,0.6)',
      borderColor: 'rgba(255,192,203,0.35)',
      emoji: '💕',
      scoreLabel: vi ? 'Độ Chemistry' : 'Chemistry',
      meterStart: vi ? '😬 Không có cảm giác' : '😬 No spark',
      meterEnd: vi ? '💕 Rung động' : '💕 Sparks fly',
      verdicts: {
        high:   vi ? { title: '💕 Có cảm giác rồi đó!',        subtitle: 'Chemistry tự nhiên - đừng bỏ lỡ!' }
                   : { title: '💕 Real chemistry!',             subtitle: "Natural spark — don't let it slip!" },
        medium: vi ? { title: '💭 Có tiềm năng phát triển',     subtitle: 'Khác biệt nhưng có thể học hỏi nhau' }
                   : { title: '💭 Potential is there',          subtitle: 'Different but can grow together' },
        low:    vi ? { title: '😅 Có lẽ chỉ là bạn thôi',       subtitle: 'Không sao - người phù hợp đang đợi bạn' }
                   : { title: '😅 Probably just friends',       subtitle: "That's okay — your match awaits" },
      },
    },
    partner: {
      accentColor: '#D4936C',
      bgTint: 'rgba(251,231,213,0.5)',
      borderColor: 'rgba(251,231,213,0.45)',
      emoji: '💑',
      scoreLabel: vi ? 'Độ hòa hợp' : 'Harmony',
      meterStart: vi ? '❄️ Thiếu kết nối' : '❄️ Disconnected',
      meterEnd: vi ? '🔥 Tâm đầu ý hợp' : '🔥 Soulmates',
      verdicts: {
        high:   vi ? { title: '🔥 Cặp đôi hoàn hảo!',          subtitle: 'Hai bạn rất hợp - hiếm có!' }
                   : { title: '🔥 Perfect match!',              subtitle: 'Deeply aligned — this is rare!' },
        medium: vi ? { title: '💫 Cần thấu hiểu thêm',          subtitle: 'Khác biệt nhưng bổ sung cho nhau' }
                   : { title: '💫 Room to grow',                subtitle: 'Different but complementary' },
        low:    vi ? { title: '💪 Cần nhiều nỗ lực',            subtitle: 'Thách thức lớn - cân nhắc kỹ' }
                   : { title: '💪 Takes real effort',           subtitle: 'Significant challenges — reflect carefully' },
      },
    },
    friend: {
      accentColor: '#5BA8A0',
      bgTint: 'rgba(201,229,233,0.4)',
      borderColor: 'rgba(201,229,233,0.45)',
      emoji: '✨',
      scoreLabel: vi ? 'Độ hiểu nhau' : 'Understanding',
      meterStart: vi ? '😐 Khó hiểu nhau' : '😐 Hard to connect',
      meterEnd: vi ? '✨ Tri kỷ' : '✨ Soul friends',
      verdicts: {
        high:   vi ? { title: '✨ Tri kỷ thật sự!',             subtitle: 'Hiểu nhau không cần nói' }
                   : { title: '✨ True kindred spirits!',       subtitle: 'You understand each other without words' },
        medium: vi ? { title: '🌱 Bạn tốt được',               subtitle: 'Cần thời gian để hiểu nhau' }
                   : { title: '🌱 Good friendship',             subtitle: 'Takes time to fully understand each other' },
        low:    vi ? { title: '🤔 Khác biệt nhiều',             subtitle: 'Không phải ai cũng hợp - bình thường thôi' }
                   : { title: '🤔 Very different',              subtitle: "Not everyone clicks — that's normal" },
      },
    },
    family: {
      accentColor: '#9D84B7',
      bgTint: 'rgba(230,223,239,0.4)',
      borderColor: 'rgba(230,223,239,0.45)',
      emoji: '🌸',
      scoreLabel: vi ? 'Độ kết nối' : 'Connection',
      meterStart: vi ? '🥀 Mâu thuẫn nhiều' : '🥀 Much tension',
      meterEnd: vi ? '🌸 Ấm áp' : '🌸 Warmth',
      verdicts: {
        high:   vi ? { title: '🌸 Gia đình hòa thuận!',         subtitle: 'Kết nối sâu sắc và ấm áp' }
                   : { title: '🌸 Beautiful bond!',             subtitle: 'Deep, warm family connection' },
        medium: vi ? { title: '🌿 Có thể hòa hợp hơn',          subtitle: 'Chấp nhận khác biệt sẽ tốt hơn' }
                   : { title: '🌿 Can be closer',               subtitle: 'Accepting differences will help' },
        low:    vi ? { title: '🌱 Cần kiên nhẫn',               subtitle: 'Yêu thương nhưng cũng cần ranh giới' }
                   : { title: '🌱 Needs patience',              subtitle: 'Love is there, but healthy limits too' },
      },
    },
    colleague: {
      accentColor: '#8B7355',
      bgTint: 'rgba(245,240,235,0.6)',
      borderColor: 'rgba(200,195,190,0.35)',
      emoji: '🤝',
      scoreLabel: vi ? 'Độ hợp tác' : 'Collaboration',
      meterStart: vi ? '⚠️ Khó làm việc' : '⚠️ Friction',
      meterEnd: vi ? '🤝 Hiệu quả' : '🤝 Effortless',
      verdicts: {
        high:   vi ? { title: '🤝 Đồng đội tuyệt vời!',         subtitle: 'Làm việc chung hiệu quả cao' }
                   : { title: '🤝 Dream team!',                 subtitle: 'Highly effective together' },
        medium: vi ? { title: '⚡ Làm việc được nhưng cần chỉnh', subtitle: 'Cần giao tiếp rõ ràng hơn' }
                   : { title: '⚡ Works, but needs tuning',     subtitle: 'Clearer communication will help' },
        low:    vi ? { title: '⚠️ Cẩn trọng khi hợp tác',       subtitle: 'Hạn chế làm việc trực tiếp nếu có thể' }
                   : { title: '⚠️ Tread carefully',             subtitle: 'Limit direct collaboration where possible' },
      },
    },
  };

  return styles[(type as RelationType) ?? 'crush'] ?? styles.crush;
}

export function getScoreVerdict(score: number, type: RelationType | string | null, language: 'en' | 'vi' = 'en') {
  const s = getRelationshipStyling(type, language);
  if (score >= 80) return s.verdicts.high;
  if (score >= 60) return s.verdicts.medium;
  return s.verdicts.low;
}

/** Returns the colour to use for the score number / border */
export function getScoreColor(score: number, fallback = '#B8860B'): string {
  if (score >= 75) return '#4CAF50';
  if (score >= 50) return fallback;
  return '#E57373';
}

/** Returns a muted background tint for the verdict pill */
export function getVerdictBg(score: number): string {
  if (score >= 80) return 'rgba(107,203,119,0.12)';
  if (score >= 60) return 'rgba(255,211,61,0.12)';
  return 'rgba(216,112,147,0.12)';
}

export function getVerdictBorder(score: number): string {
  if (score >= 80) return 'rgba(107,203,119,0.30)';
  if (score >= 60) return 'rgba(255,211,61,0.30)';
  return 'rgba(216,112,147,0.30)';
}
