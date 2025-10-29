import React from 'react';
import { Button } from './ui/button';

interface EmptyStateProps {
  emoji?: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  illustration?: 'journal' | 'tarot' | 'gratitude' | 'profile';
}

export function EmptyState({
  emoji = '🌸',
  title,
  description,
  actionLabel,
  onAction,
  illustration
}: EmptyStateProps) {

  // Different illustrations for different contexts
  const renderIllustration = () => {
    switch (illustration) {
      case 'journal':
        return (
          <div className="relative">
            <div className="flex gap-3 items-center justify-center">
              <div className="text-5xl opacity-30">📖</div>
              <div className="text-6xl breathe">{emoji}</div>
              <div className="text-5xl opacity-30">✍️</div>
            </div>
          </div>
        );
      case 'tarot':
        return (
          <div className="relative">
            <div className="flex gap-2 items-center justify-center">
              <div className="text-4xl opacity-20 transform -rotate-12">🃏</div>
              <div className="text-6xl breathe">{emoji}</div>
              <div className="text-4xl opacity-20 transform rotate-12">🃏</div>
            </div>
          </div>
        );
      case 'gratitude':
        return (
          <div className="relative">
            <div className="flex flex-col gap-2 items-center justify-center">
              <div className="flex gap-3">
                <div className="text-3xl opacity-30">🙏</div>
                <div className="text-3xl opacity-30">💝</div>
                <div className="text-3xl opacity-30">✨</div>
              </div>
              <div className="text-6xl breathe">{emoji}</div>
            </div>
          </div>
        );
      default:
        return <div className="text-6xl breathe">{emoji}</div>;
    }
  };

  return (
    <div className="flex flex-col items-center justify-center text-center space-y-6 py-12 px-8">
      {/* Illustration */}
      <div className="relative">
        <div
          className="absolute inset-0 breathing-overlay rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(230, 223, 239, 0.3) 0%, transparent 70%)',
            transform: 'scale(1.5)',
          }}
        />
        {renderIllustration()}
      </div>

      {/* Text Content */}
      <div className="space-y-3 max-w-sm">
        <h3 style={{
          fontFamily: 'Lora, serif',
          fontSize: '1.5rem',
          color: '#4A4A4A',
          lineHeight: '1.3'
        }}>
          {title}
        </h3>
        <p style={{
          fontSize: '0.875rem',
          color: '#7A7A7A',
          lineHeight: '1.7',
          fontFamily: 'Plus Jakarta Sans, sans-serif'
        }}>
          {description}
        </p>
      </div>

      {/* Action Button */}
      {actionLabel && onAction && (
        <Button
          onClick={onAction}
          className="h-12 px-8 rounded-2xl soft-shadow button-glow interactive"
          style={{
            background: 'linear-gradient(135deg, #E6DFEF 0%, #F0EBF5 100%)',
            color: '#4A4A4A',
          }}
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
