import React from 'react';
import { Flame } from 'lucide-react';

interface StreakCounterProps {
  days: number;
}

export function StreakCounter({ days }: StreakCounterProps) {
  return (
    <div
      className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl soft-shadow card-hover"
      style={{
        background: 'linear-gradient(135deg, #FBE7D5 0%, #F9F5F1 100%)',
      }}
    >
      <div className="relative">
        <Flame
          className="w-6 h-6"
          style={{
            color: '#FF6B6B',
            fill: '#FF6B6B',
            filter: 'drop-shadow(0 2px 8px rgba(255, 107, 107, 0.3))'
          }}
        />
        <div
          className="absolute inset-0 breathing-overlay"
          style={{
            background: 'radial-gradient(circle, rgba(255, 107, 107, 0.4) 0%, transparent 70%)',
          }}
        />
      </div>
      <div>
        <p style={{
          fontSize: '1.25rem',
          fontWeight: 600,
          color: '#4A4A4A',
          lineHeight: '1',
          fontFamily: 'Plus Jakarta Sans, sans-serif'
        }}>
          {days} ngày
        </p>
        <p style={{
          fontSize: '0.75rem',
          color: '#7A7A7A',
          lineHeight: '1',
          marginTop: '2px'
        }}>
          Liên tiếp
        </p>
      </div>
    </div>
  );
}
