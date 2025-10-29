interface JourneyStep {
  id: string;
  label: string;
  emoji: string;
  completed: boolean;
  time?: string;
  summary?: string;
}

interface JourneyProgressProps {
  steps: JourneyStep[];
  onStepClick?: (stepId: string) => void;
}

export function JourneyProgress({ steps, onStepClick }: JourneyProgressProps) {
  const completedCount = steps.filter(s => s.completed).length;
  const totalSteps = steps.length;
  const progressPercentage = (completedCount / totalSteps) * 100;

  return (
    <div
      className="rounded-3xl p-6 soft-shadow space-y-6"
      style={{
        background: 'linear-gradient(135deg, #FFFFFF 0%, #F9F5F1 100%)',
      }}
    >
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 style={{
            fontFamily: 'Lora, serif',
            fontSize: '1.25rem',
            color: '#4A4A4A',
          }}>
            Hành trình hôm nay
          </h3>
          <span style={{
            fontSize: '0.875rem',
            color: '#7A7A7A',
            fontWeight: 600,
          }}>
            {completedCount}/{totalSteps}
          </span>
        </div>

        {/* Progress Bar */}
        <div
          className="relative h-2 rounded-full overflow-hidden"
          style={{
            background: '#E9DFD2',
          }}
        >
          <div
            className="h-full rounded-full transition-all duration-1000 ease-out"
            style={{
              width: `${progressPercentage}%`,
              background: 'linear-gradient(90deg, #E6DFEF 0%, #C9E5E9 50%, #FBE7D5 100%)',
              boxShadow: '0 2px 8px rgba(230, 223, 239, 0.4)',
            }}
          />
        </div>
      </div>

      {/* Steps */}
      <div className="space-y-3">
        {steps.map((step, index) => (
          <button
            key={step.id}
            onClick={() => onStepClick?.(step.id)}
            className="w-full text-left interactive"
            style={{
              opacity: step.completed ? 1 : 0.7,
            }}
          >
            <div
              className="rounded-2xl p-4 soft-shadow-sm transition-all duration-300"
              style={{
                background: step.completed
                  ? 'linear-gradient(135deg, #E6DFEF 0%, #F0EBF5 100%)'
                  : 'linear-gradient(135deg, #F9F5F1 0%, #FFFFFF 100%)',
                border: step.completed
                  ? '2px solid rgba(230, 223, 239, 0.3)'
                  : '2px solid rgba(233, 223, 210, 0.3)',
              }}
            >
              <div className="flex items-center gap-3">
                {/* Step Number/Check */}
                <div
                  className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center"
                  style={{
                    background: step.completed
                      ? 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)'
                      : '#E9DFD2',
                    color: '#4A4A4A',
                  }}
                >
                  {step.completed ? (
                    <span style={{ fontSize: '1rem' }}>✓</span>
                  ) : (
                    <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>{index + 1}</span>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xl">{step.emoji}</span>
                    <p style={{
                      fontSize: '0.875rem',
                      color: '#4A4A4A',
                      fontWeight: 600,
                    }}>
                      {step.label}
                    </p>
                    {step.time && (
                      <span style={{
                        fontSize: '0.75rem',
                        color: '#7A7A7A',
                      }}>
                        {step.time}
                      </span>
                    )}
                  </div>
                  {step.summary && (
                    <p style={{
                      fontSize: '0.75rem',
                      color: '#7A7A7A',
                      lineHeight: '1.4',
                    }}>
                      {step.summary}
                    </p>
                  )}
                  {!step.completed && (
                    <p style={{
                      fontSize: '0.75rem',
                      color: '#7A7A7A',
                      fontStyle: 'italic',
                      marginTop: '4px',
                    }}>
                      Chưa hoàn thành
                    </p>
                  )}
                </div>

                {/* Arrow */}
                {!step.completed && (
                  <div className="flex-shrink-0">
                    <span style={{
                      fontSize: '1.25rem',
                      color: '#C9E5E9',
                    }}>
                      →
                    </span>
                  </div>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Completion Message */}
      {completedCount === totalSteps && (
        <div
          className="rounded-2xl p-4 text-center affirmation-enter"
          style={{
            background: 'linear-gradient(135deg, #FBE7D5 0%, #E6DFEF 50%, #C9E5E9 100%)',
          }}
        >
          <p style={{
            fontSize: '0.875rem',
            color: '#4A4A4A',
            lineHeight: '1.6',
          }}>
            ✨ Tuyệt vời! Bạn đã hoàn thành hành trình hôm nay 🌿
          </p>
        </div>
      )}
    </div>
  );
}
