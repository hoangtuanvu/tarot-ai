import { useTranslation } from 'react-i18next';

interface MoodInsightsProps {
  period?: 'week' | 'month';
  entries?: Array<{ emoji: string; summary: string; type: string; }>;
}

export function MoodInsights({ period = 'week', entries = [] }: MoodInsightsProps) {
  const { t } = useTranslation(['components']);

  // Calculate from real entries
  const emotionCounts: Record<string, { emoji: string; summary: string; count: number }> = {};

  entries.forEach(entry => {
    const key = entry.emoji;
    if (!emotionCounts[key]) {
      emotionCounts[key] = { emoji: entry.emoji, summary: entry.summary, count: 0 };
    }
    emotionCounts[key].count++;
  });

  const total = entries.length || 1;
  const moodData = Object.values(emotionCounts)
    .map(m => ({
      emotion: m.summary,
      emoji: m.emoji,
      count: m.count,
      percentage: Math.round((m.count / total) * 100),
      color: '#E6DFEF'
    }))
    .sort((a, b) => b.count - a.count);

  const periodKey = period === 'week' ? 'subtitle_week' : 'subtitle_month';
  const periodText = t(`components:moodInsights.header.${periodKey}`);

  // Generate dynamic insight
  const generateInsight = () => {
    if (moodData.length === 0) {
      return t('components:moodInsights.insights.noData');
    }

    const topMood = moodData[0];
    const topPercentage = topMood.percentage;

    if (topPercentage >= 50) {
      return t('components:moodInsights.insights.topMoodHigh', {
        emotion: topMood.emotion.toLowerCase(),
        emoji: topMood.emoji,
        period: periodText.toLowerCase()
      });
    } else if (moodData.length >= 3) {
      return t('components:moodInsights.insights.diverseMood');
    } else {
      return t('components:moodInsights.insights.learningJourney');
    }
  };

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
            {t('components:moodInsights.header.title')} 📊
          </h3>
          <p style={{
            fontSize: '0.875rem',
            color: '#7A7A7A'
          }}>
            {periodText}
          </p>
        </div>

        {/* Mood Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '1rem',
            maxHeight: '300px',
            overflowY: 'auto',
            paddingRight: '0.5rem'
          }}
        >
          {moodData.length > 0 ? (
            moodData.map((mood, index) => (
              <div
                key={index}
                className="rounded-xl p-3"
                style={{
                  background: '#F9F5F1',
                  border: '1px solid #E6DFEF'
                }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl">{mood.emoji}</span>
                  <span style={{
                    fontSize: '0.75rem',
                    color: '#4A4A4A',
                    fontFamily: 'Plus Jakarta Sans, sans-serif',
                    fontWeight: 600
                  }}>
                    {mood.emotion}
                  </span>
                </div>

                {/* Mini Progress Bar */}
                <div
                  className="relative h-2 rounded-full overflow-hidden mb-2"
                  style={{
                    background: '#E6DFEF',
                  }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-1000 ease-out"
                    style={{
                      width: `${mood.percentage}%`,
                      background: `linear-gradient(90deg, ${mood.color} 0%, ${mood.color}dd 100%)`
                    }}
                  />
                </div>

                <div style={{
                  fontSize: '0.75rem',
                  color: '#7A7A7A',
                  textAlign: 'center'
                }}>
                  {t('components:moodInsights.stats.count', { count: mood.count })} {t('components:moodInsights.stats.percentage', { percentage: mood.percentage })}
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8 col-span-full">
              <p style={{
                fontSize: '0.875rem',
                color: '#7A7A7A'
              }}>
                {t('components:moodInsights.insights.noData')}
              </p>
            </div>
          )}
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
            {generateInsight()}
          </p>
        </div>
      </div>
    </div>
  );
}