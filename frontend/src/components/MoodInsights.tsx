interface MoodData {
  emotion: string;
  emoji: string;
  count: number;
  percentage: number;
  color: string;
}

interface MoodInsightsProps {
  period?: 'week' | 'month';
}

export function MoodInsights({ period = 'week' }: MoodInsightsProps) {
  // Mock data - would come from actual journal entries
  const moodData: MoodData[] = [
    { emotion: 'Hạnh phúc', emoji: '😍', count: 12, percentage: 40, color: '#E6DFEF' },
    { emotion: 'Bình yên', emoji: '😇', count: 8, percentage: 27, color: '#C9E5E9' },
    { emotion: 'Suy tư', emoji: '💭', count: 6, percentage: 20, color: '#FBE7D5' },
    { emotion: 'Buồn bã', emoji: '😔', count: 4, percentage: 13, color: '#E9DFD2' },
  ];

  const periodText = period === 'week' ? '7 ngày qua' : '30 ngày qua';

  return (
    <div
      className="rounded-3xl p-6 soft-shadow"
      style={{
        background: '#FFFFFF',
      }}
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h3 style={{
            fontFamily: 'Lora, serif',
            fontSize: '1.5rem',
            color: '#4A4A4A'
          }}>
            Cảm xúc của bạn 📊
          </h3>
          <p style={{
            fontSize: '0.875rem',
            color: '#7A7A7A'
          }}>
            {periodText}
          </p>
        </div>

        {/* Mood Bars */}
        <div className="space-y-4">
          {moodData.map((mood, index) => (
            <div key={index} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-2xl emoji-tap">{mood.emoji}</span>
                  <span style={{
                    fontSize: '0.875rem',
                    color: '#4A4A4A',
                    fontFamily: 'Plus Jakarta Sans, sans-serif'
                  }}>
                    {mood.emotion}
                  </span>
                </div>
                <span style={{
                  fontSize: '0.875rem',
                  color: '#7A7A7A',
                  fontWeight: 500
                }}>
                  {mood.count} lần
                </span>
              </div>

              {/* Progress Bar */}
              <div
                className="relative h-3 rounded-full overflow-hidden"
                style={{
                  background: '#F9F5F1',
                }}
              >
                <div
                  className="h-full rounded-full transition-all duration-1000 ease-out"
                  style={{
                    width: `${mood.percentage}%`,
                    background: `linear-gradient(90deg, ${mood.color} 0%, ${mood.color}dd 100%)`,
                    boxShadow: `0 2px 8px ${mood.color}66`
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Insight Text */}
        <div
          className="rounded-2xl p-4 text-center"
          style={{
            background: 'linear-gradient(135deg, #F9F5F1 0%, #FBE7D5 50%, #E6DFEF 100%)',
          }}
        >
          <p style={{
            fontSize: '0.875rem',
            color: '#4A4A4A',
            lineHeight: '1.6',
            fontStyle: 'italic'
          }}>
            🌟 Bạn đã có nhiều khoảnh khắc <strong>hạnh phúc</strong> trong tuần này
          </p>
        </div>
      </div>
    </div>
  );
}
