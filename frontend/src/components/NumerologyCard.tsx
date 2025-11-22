import React, { useState, useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { useNumerologyI18n } from '../hooks/useNumerologyI18n';
import {
  loadNumerologyProfile,
  getDailyEnergy,
  numberMeanings
} from '../utils/numerology';

interface NumerologyCardProps {
  onOpenModal: () => void;
}

export function NumerologyCard({ onOpenModal }: NumerologyCardProps) {
  const i18n = useNumerologyI18n();
  const [profile, setProfile] = useState<ReturnType<typeof loadNumerologyProfile>>(null);
  const [dailyEnergy, setDailyEnergy] = useState<number | null>(null);

  useEffect(() => {
    const savedProfile = loadNumerologyProfile();
    setProfile(savedProfile);

    if (savedProfile) {
      const energy = getDailyEnergy(savedProfile.lifePathNumber);
      setDailyEnergy(energy);
    }
  }, []);

  // Render empty state (no profile)
  if (!profile) {
    return (
      <button
        onClick={onOpenModal}
        className="w-full rounded-3xl p-6 text-left interactive soft-shadow"
        style={{
          background: 'linear-gradient(135deg, #F9F5F1 0%, #E8D8B1 100%)',
          border: '1px solid rgba(232, 216, 177, 0.4)',
          boxShadow: '0 4px 20px rgba(232, 216, 177, 0.2)',
          transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
        }}
      >
        <div className="space-y-4">
          {/* Icon */}
          <div
            className="flex items-center justify-center rounded-full"
            style={{
              width: '56px',
              height: '56px',
              background: 'rgba(255, 248, 220, 0.7)',
              backdropFilter: 'blur(8px)',
              boxShadow: '0 2px 8px rgba(212, 175, 55, 0.15)'
            }}
          >
            <Sparkles
              size={28}
              style={{
                color: '#B8860B',
                animation: 'breathe 3s ease-in-out infinite'
              }}
            />
          </div>

          {/* Title */}
          <div className="space-y-2">
            <h3 style={{
              fontFamily: 'Lora, serif',
              fontSize: '1.25rem',
              color: '#4A4A4A',
              lineHeight: '1.3'
            }}>
              {i18n.card.empty.title}
            </h3>
            <p style={{
              fontSize: '0.9375rem',
              color: '#7A7A7A',
              lineHeight: '1.6'
            }}>
              {i18n.card.empty.subtitle}
            </p>
          </div>

          {/* CTA */}
          <div
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 248, 220, 0.9) 0%, rgba(245, 230, 211, 0.9) 100%)',
              fontSize: '0.875rem',
              color: '#6B5B45',
              fontWeight: 600,
              boxShadow: '0 2px 8px rgba(212, 175, 55, 0.2)'
            }}
          >
            {i18n.card.empty.button}
          </div>
        </div>
      </button>
    );
  }

  // Render with profile
  const energyMeaning = dailyEnergy ? i18n.numbers[dailyEnergy as keyof typeof i18n.numbers] : null;

  return (
    <button
      onClick={onOpenModal}
      className="linear-gradient(135deg, rgba(212, 197, 232, 0.3) 0%, rgba(184, 229, 232, 0.2) 50%, rgba(249, 245, 241, 0.4) 100%)"
      style={{
        background: 'linear-gradient(135deg, rgba(245, 230, 211, 0.4) 0%, rgba(232, 216, 177, 0.3) 50%, rgba(212, 197, 170, 0.25) 100%)', // Richer golden gradient
        border: '1.5px solid rgba(212, 175, 55, 0.35)', // Golden border
        boxShadow: '0 4px 20px rgba(212, 175, 55, 0.25), 0 0 12px rgba(245, 230, 211, 0.15)',
        position: 'relative',
        overflow: 'hidden',
        cursor: 'pointer'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = 'linear-gradient(135deg, rgba(245, 230, 211, 0.6) 0%, rgba(232, 216, 177, 0.5) 50%, rgba(212, 197, 170, 0.4) 100%)';
        e.currentTarget.style.borderColor = 'rgba(212, 175, 55, 0.5)';
        e.currentTarget.style.boxShadow = '0 8px 28px rgba(212, 175, 55, 0.35), 0 0 20px rgba(245, 230, 211, 0.25)';
        e.currentTarget.style.transform = 'translateY(-2px)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = 'linear-gradient(135deg, rgba(245, 230, 211, 0.4) 0%, rgba(232, 216, 177, 0.3) 50%, rgba(212, 197, 170, 0.25) 100%)';
        e.currentTarget.style.borderColor = 'rgba(212, 175, 55, 0.35)';
        e.currentTarget.style.boxShadow = '0 4px 20px rgba(212, 175, 55, 0.25), 0 0 12px rgba(245, 230, 211, 0.15)';
        e.currentTarget.style.transform = 'translateY(0)';
      }}
    >
      {/* Subtle glow effect */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(circle at 50% 0%, rgba(212, 175, 55, 0.2) 0%, transparent 60%)', // Golden glow
          animation: 'slowGlow 5s ease-in-out infinite'
        }}
      />

      <div className="relative space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div
              className="flex items-center justify-center rounded-full"
              style={{
                width: '52px',
                height: '52px',
                background: 'linear-gradient(135deg, rgba(255, 248, 220, 0.8) 0%, rgba(245, 230, 211, 0.7) 100%)', // Golden gradient
                backdropFilter: 'blur(8px)',
                fontSize: '1.5rem',
                boxShadow: '0 2px 12px rgba(212, 175, 55, 0.2)' // Golden shadow
              }}
            >
              🌕
            </div>
            <div>
              <h3 style={{
                fontFamily: 'Lora, serif',
                fontSize: '1.125rem',
                color: '#4A4A4A',
                lineHeight: '1.3',
                marginBottom: '2px'
              }}>
                {i18n.card.loaded.title}
              </h3>
              <span style={{
                fontSize: '0.75rem',
                color: '#999',
                fontWeight: 500,
                letterSpacing: '0.02em'
              }}>
                {i18n.card.loaded.subtitle}
              </span>
            </div>
          </div>

          {dailyEnergy && (
            <div
              className="flex items-center justify-center rounded-full"
              style={{
                width: '44px',
                height: '44px',
                background: 'linear-gradient(135deg, #FFF8DC 0%, #F5E6D3 100%)', // Light golden gradient
                backdropFilter: 'blur(8px)',
                fontSize: '1.25rem',
                fontWeight: 700,
                color: '#B8860B',
                fontFamily: 'Lora, serif',
                border: '1.5px solid rgba(212, 175, 55, 0.3)',
                boxShadow: 'inset 0 1px 2px rgba(255, 255, 255, 0.5), 0 2px 8px rgba(212, 175, 55, 0.25)'
              }}
            >
              {dailyEnergy}
            </div>
          )}
        </div>

        {/* Energy Message */}
        {energyMeaning && (
          <div className="space-y-2">
            <p style={{
              fontFamily: 'Lora, serif',
              fontSize: '1rem',
              color: '#4A4A4A',
              lineHeight: '1.5',
              fontStyle: 'italic'
            }}>
              "{energyMeaning.dailyMessage}"
            </p>
            <p style={{
              fontSize: '0.875rem',
              color: '#7A7A7A',
              lineHeight: '1.5'
            }}>
              {i18n.numbers[dailyEnergy as keyof typeof i18n.numbers]?.title}
            </p>
          </div>
        )}

        {/* CTA */}
        <div
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl"
          style={{
            background: 'linear-gradient(135deg, rgba(255, 248, 220, 0.95) 0%, rgba(245, 230, 211, 0.9) 100%)',
            fontSize: '0.875rem',
            color: '#6B5B45',
            fontWeight: 600,
            boxShadow: '0 2px 8px rgba(212, 175, 55, 0.25)'
          }}
        >
          {i18n.modal.title} ✨
        </div>
      </div>

      <style>{`
        @keyframes slowGlow {
          0%, 100% { 
            opacity: 0.6;
          }
          50% { 
            opacity: 1;
          }
        }
      `}</style>
    </button>
  );
}
