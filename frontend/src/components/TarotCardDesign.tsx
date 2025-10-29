import React from "react";
interface TarotCardDesignProps {
  emoji: string;
  title: string;
  position: 'past' | 'present' | 'future';
  isFlipped: boolean;
  onClick: () => void;
}

export function TarotCardDesign({ emoji, title, position, isFlipped, onClick }: TarotCardDesignProps) {
  const positionConfig = {
    past: {
      label: 'Quá khứ',
      gradient: 'linear-gradient(135deg, #E6DFEF 0%, #F0EBF5 100%)',
      pattern: '🌙',
    },
    present: {
      label: 'Hiện tại',
      gradient: 'linear-gradient(135deg, #C9E5E9 0%, #DCF0F2 100%)',
      pattern: '⭐',
    },
    future: {
      label: 'Tương lai',
      gradient: 'linear-gradient(135deg, #FBE7D5 0%, #F9F5F1 100%)',
      pattern: '✨',
    },
  };

  const config = positionConfig[position];

  return (
    <button
      onClick={onClick}
      className="relative interactive tarot-card-flip"
      style={{
        perspective: '1000px',
        width: '100%',
        aspectRatio: '2/3',
      }}
    >
      <div
        className="relative w-full h-full transition-transform duration-600 soft-shadow"
        style={{
          transformStyle: 'preserve-3d',
          transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        {/* Card Back */}
        <div
          className="absolute inset-0 rounded-3xl flex flex-col items-center justify-center p-6"
          style={{
            backfaceVisibility: 'hidden',
            background: 'linear-gradient(135deg, #E9DFD2 0%, #F9F5F1 100%)',
            border: '2px solid rgba(201, 229, 233, 0.3)',
          }}
        >
          {/* Decorative Pattern */}
          <div className="absolute inset-0 rounded-3xl overflow-hidden opacity-20">
            <div className="grid grid-cols-3 gap-4 p-4 h-full">
              {Array.from({ length: 9 }).map((_, i) => (
                <div key={i} className="flex items-center justify-center text-2xl">
                  {config.pattern}
                </div>
              ))}
            </div>
          </div>

          {/* Center Logo */}
          <div className="relative z-10 space-y-3 text-center">
            <div className="text-5xl breathe">🌿</div>
            <p style={{
              fontFamily: 'Lora, serif',
              fontSize: '1rem',
              color: '#4A4A4A',
              opacity: 0.8,
            }}>
              {config.label}
            </p>
          </div>
        </div>

        {/* Card Front */}
        <div
          className="absolute inset-0 rounded-3xl flex flex-col items-center justify-between p-6"
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            background: config.gradient,
            border: '2px solid rgba(255, 255, 255, 0.5)',
          }}
        >
          {/* Position Label */}
          <div
            className="px-4 py-1.5 rounded-full"
            style={{
              background: 'rgba(255, 255, 255, 0.5)',
              fontSize: '0.75rem',
              color: '#4A4A4A',
              fontWeight: 500,
            }}
          >
            {config.label}
          </div>

          {/* Main Emoji */}
          <div className="flex-1 flex items-center justify-center">
            <div className="relative">
              <div
                className="absolute inset-0 breathing-overlay rounded-full"
                style={{
                  background: 'radial-gradient(circle, rgba(255, 255, 255, 0.5) 0%, transparent 70%)',
                  transform: 'scale(1.5)',
                }}
              />
              <div className="text-7xl emoji-tap relative z-10">{emoji}</div>
            </div>
          </div>

          {/* Card Title */}
          <p style={{
            fontFamily: 'Cormorant Garamond, serif',
            fontSize: '1.125rem',
            color: '#4A4A4A',
            textAlign: 'center',
            lineHeight: '1.3',
          }}>
            {title}
          </p>
        </div>
      </div>
    </button>
  );
}
