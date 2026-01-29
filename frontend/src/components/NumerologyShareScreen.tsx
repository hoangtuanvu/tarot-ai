import React, { useState, useEffect } from 'react';
import { Sparkles, Share2, Heart } from 'lucide-react';
import { useNumerologyI18n } from '../hooks/useNumerologyI18n';
import { ShareDialog } from './ShareDialog';
import { 
getRelationshipStyling, 
getScoreVerdict, 
getScoreNarrative, 
getEmotionalClosure,
relationshipTypes,
type RelationType 
} from '../utils/relationshipStyling';

interface NumerologyShareScreenProps {
shareToken: string;
onBack?: () => void;
}

interface SharedCompatibility {
id: number;
relationship_type: string;
their_birth_date: string;
their_life_path_number: number;
your_life_path_number: number;
compatibility_score: number;
energy_explanation: string | null;
core_strength: string | null;
growth_area: string | null;
personal_message: string | null;
created_at: string;
is_shared: boolean;
}

export function NumerologyShareScreen({ shareToken, onBack }: NumerologyShareScreenProps) {
const i18n = useNumerologyI18n();
const [reading, setReading] = useState<SharedCompatibility | null>(null);
const [loading, setLoading] = useState(true);
const [error, setError] = useState<string | null>(null);
const [shareDialogOpen, setShareDialogOpen] = useState(false);

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:6868';

useEffect(() => {
    const fetchSharedCompatibility = async () => {
        try {
            const res = await fetch(`${API_BASE}/api/v1/tarot-ai/numerology/compatibility/share/${shareToken}`);

            if (!res.ok) {
                throw new Error('Không tìm thấy kết quả tính độ hợp');
            }

            const data = await res.json();
            console.log('Shared compatibility data:', data);
            setReading(data);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Lỗi khi tải kết quả');
        } finally {
            setLoading(false);
        }
    };

    fetchSharedCompatibility();
}, [shareToken]);

if (loading) {
    return (
        <div className="flex items-center justify-center min-h-screen" style={{ background: '#FAF6F2' }}>
            <div className="text-center">
                <div className="text-2xl breathe mb-4">✨</div>
                <p style={{ color: '#7A7A7A' }}>Đang tải kết quả...</p>
            </div>
        </div>
    );
}

if (error || !reading) {
    return (
        <div className="flex flex-col items-center justify-center min-h-screen gap-4" style={{ background: '#FAF6F2' }}>
            <p style={{ color: '#FF6B6B', fontSize: '1rem' }}>❌ {error || 'Kết quả không tồn tại'}</p>
            {onBack && (
                <button onClick={onBack} style={{ color: '#747474', cursor: 'pointer' }}>
                    ← Quay lại
                </button>
            )}
        </div>
    );
}

const styling = getRelationshipStyling(reading.relationship_type as RelationType);
const verdict = getScoreVerdict(reading.compatibility_score, reading.relationship_type as RelationType);
const narrative = getScoreNarrative(
    reading.your_life_path_number,
    reading.their_life_path_number,
    reading.compatibility_score,
    reading.relationship_type as RelationType
);
const closure = getEmotionalClosure(reading.compatibility_score, reading.relationship_type as RelationType);
const relationshipType = relationshipTypes.find(t => t.id === reading.relationship_type);

return (
    <div className="relative flex flex-col min-h-screen" style={{ background: '#FAF6F2' }}>
        {/* Header */}
        <div className="sticky top-0 z-20 px-6 py-4" style={{ 
            background: 'rgba(250, 246, 242, 0.98)', 
            backdropFilter: 'blur(12px)', 
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.03)' 
        }}>
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1">
                    <Sparkles className="w-5 h-5" style={{ color: '#B8860B' }} />
                    <h1 style={{ 
                        fontFamily: 'Lora, serif', 
                        fontSize: '1.5rem', 
                        color: '#4A4A4A', 
                        margin: 0, 
                        fontWeight: 600 
                    }}>
                        Độ hợp Thần số học
                    </h1>
                </div>
            </div>
        </div>

        {/* Share Dialog */}
        <ShareDialog
            open={shareDialogOpen}
            onOpenChange={setShareDialogOpen}
            shareUrl={window.location.href}
            title="Kết quả tính độ hợp"
            text={`Độ hợp giữa Số ${reading.your_life_path_number} và Số ${reading.their_life_path_number} là ${reading.compatibility_score}%!`}
        />

        {/* Content */}
        <div className="flex-1 px-6 pt-6 pb-12 overflow-y-auto space-y-6">
            {/* Relationship Info Banner */}
            <div
                className="rounded-2xl p-5"
                style={{
                    background: styling.cardBg,
                    border: styling.border,
                    boxShadow: styling.shadow
                }}
            >
                {/* Two-number display with emoji */}
                <div className="flex items-center justify-center gap-6 mb-4">
                    {/* Your number */}
                    <div className="text-center">
                        <div style={{
                            fontSize: '2rem',
                            fontFamily: 'Lora, serif',
                            color: '#4A4A4A',
                            fontWeight: 600,
                            marginBottom: '4px'
                        }}>
                            {reading.your_life_path_number}
                        </div>
                        <div style={{
                            fontSize: '0.75rem',
                            color: '#7A7A7A'
                        }}>
                            Người chia sẻ
                        </div>
                    </div>

                    {/* Context emoji */}
                    <div style={{ fontSize: '3rem' }}>
                        {styling.emoji}
                    </div>

                    {/* Their number */}
                    <div className="text-center">
                        <div style={{
                            fontSize: '2rem',
                            fontFamily: 'Lora, serif',
                            color: '#4A4A4A',
                            fontWeight: 600,
                            marginBottom: '4px'
                        }}>
                            {reading.their_life_path_number}
                        </div>
                        <div style={{
                            fontSize: '0.75rem',
                            color: '#7A7A7A'
                        }}>
                            {relationshipType?.label || 'Người ấy'}
                        </div>
                    </div>
                </div>

                {/* Score Display */}
                <div className="text-center mb-4">
                    <div style={{
                        fontSize: '4rem',
                        fontFamily: 'Lora, serif',
                        background: styling.scoreBg,
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        fontWeight: 600,
                        lineHeight: '1',
                        marginBottom: '8px'
                    }}>
                        {reading.compatibility_score}%
                    </div>
                    <div style={{
                        fontSize: '1rem',
                        color: '#7A7A7A'
                    }}>
                        {styling.scoreLabel}
                    </div>
                </div>

                {/* Progress Meter */}
                <div className="mb-6">
                    <div style={{
                        height: '12px',
                        background: 'rgba(255, 255, 255, 0.6)',
                        borderRadius: '6px',
                        overflow: 'hidden',
                        border: '1px solid rgba(0, 0, 0, 0.04)'
                    }}>
                        <div
                            style={{
                                height: '100%',
                                background: styling.meterBg,
                                width: `${reading.compatibility_score}%`,
                                transition: 'width 1s ease',
                                boxShadow: '0 0 8px rgba(0, 0, 0, 0.06)'
                            }}
                        />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '0.6875rem', color: '#999' }}>
                        <span>{styling.meterStart}</span>
                        <span>{styling.meterEnd}</span>
                    </div>
                </div>

                {/* Date */}
                <div className="text-center">
                    <p style={{
                        fontSize: '0.75rem',
                        color: '#A0A0A0',
                        marginTop: '4px'
                    }}>
                        {new Date(reading.created_at).toLocaleDateString('vi-VN', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                        })}
                    </p>
                </div>
            </div>

            {/* Verdict */}
            {verdict && (
                <div
                    className="text-center py-3 px-6 rounded-2xl"
                    style={{
                        background: reading.compatibility_score >= 80 
                            ? 'rgba(107, 203, 119, 0.12)' 
                            : reading.compatibility_score >= 60 
                            ? 'rgba(255, 211, 61, 0.12)' 
                            : 'rgba(216, 112, 147, 0.12)',
                        border: `1px solid ${reading.compatibility_score >= 80 
                            ? 'rgba(107, 203, 119, 0.25)' 
                            : reading.compatibility_score >= 60 
                            ? 'rgba(255, 211, 61, 0.25)' 
                            : 'rgba(216, 112, 147, 0.25)'}`
                    }}
                >
                    <div style={{
                        fontSize: '1.125rem',
                        color: '#2C2C2C',
                        fontWeight: 500,
                        marginBottom: '4px'
                    }}>
                        {verdict.title}
                    </div>
                    <div style={{
                        fontSize: '0.8125rem',
                        color: '#7A7A7A',
                        lineHeight: '1.5'
                    }}>
                        {verdict.subtitle}
                    </div>
                </div>
            )}

            {/* Section 1: Energy Explanation */}
            {reading.energy_explanation && (
                <div
                    className="rounded-2xl p-5"
                    style={{
                        background: 'rgba(255, 255, 255, 0.7)',
                        border: '1px solid rgba(230, 223, 239, 0.4)',
                        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.04)'
                    }}
                >
                    <div className="flex items-center gap-2 mb-3">
                        <div style={{ fontSize: '1.25rem' }}>🧭</div>
                        <div style={{
                            fontSize: '0.8125rem',
                            color: '#7A7A7A',
                            fontWeight: 500,
                            letterSpacing: '0.5px'
                        }}>
                            {i18n.compatibility.sections.energyExplanation}
                        </div>
                    </div>
                    <p style={{
                        fontSize: '0.9375rem',
                        color: '#2C2C2C',
                        lineHeight: '1.7'
                    }}>
                        {reading.energy_explanation}
                    </p>
                </div>
            )}

            {/* Section 2: Core Strength */}
            {reading.core_strength && (
                <div
                    className="rounded-2xl p-5"
                    style={{
                        background: 'linear-gradient(135deg, rgba(230, 223, 239, 0.3) 0%, rgba(201, 229, 233, 0.2) 100%)',
                        border: '1px solid rgba(230, 223, 239, 0.4)',
                        boxShadow: '0 4px 16px rgba(230, 223, 239, 0.15)'
                    }}
                >
                    <div className="flex items-center gap-2 mb-3">
                        <div style={{ fontSize: '1.5rem' }}>💎</div>
                        <div style={{
                            fontSize: '0.875rem',
                            color: '#2C2C2C',
                            fontWeight: 500,
                            letterSpacing: '0.5px'
                        }}>
                            {i18n.compatibility.sections.coreStrength}
                        </div>
                    </div>
                    <p style={{
                        fontSize: '0.9375rem',
                        color: '#2C2C2C',
                        lineHeight: '1.7',
                        fontWeight: 400
                    }}>
                        {reading.core_strength}
                    </p>
                </div>
            )}

            {/* Section 3: Growth Area */}
            {reading.growth_area && (
                <div
                    className="rounded-2xl p-5"
                    style={{
                        background: 'linear-gradient(135deg, rgba(255, 179, 71, 0.12) 0%, rgba(255, 133, 162, 0.12) 100%)',
                        border: '1px solid rgba(255, 179, 71, 0.25)',
                        boxShadow: '0 4px 16px rgba(255, 179, 71, 0.1)'
                    }}
                >
                    <div className="flex items-center gap-2 mb-3">
                        <div style={{ fontSize: '1.5rem' }}>🌱</div>
                        <div style={{
                            fontSize: '0.875rem',
                            color: '#2C2C2C',
                            fontWeight: 500,
                            letterSpacing: '0.5px'
                        }}>
                            {i18n.compatibility.sections.growthArea}
                        </div>
                    </div>
                    <p style={{
                        fontSize: '0.9375rem',
                        color: '#4A4A4A',
                        lineHeight: '1.7'
                    }}>
                        {reading.growth_area}
                    </p>
                </div>
            )}

            {/* Section 4: Personal Message */}
            {reading.personal_message && (
                <div
                    className="rounded-2xl p-6"
                    style={{
                        background: styling.cardBg.replace('0.7', '0.4').replace('0.4', '0.25').replace('0.5', '0.3'),
                        border: `2px solid ${styling.badgeColor}25`,
                        boxShadow: `0 8px 24px ${styling.badgeColor}12`
                    }}
                >
                    <div className="flex items-center gap-2 mb-4">
                        <div style={{ fontSize: '1.75rem' }}>🌸</div>
                        <div style={{
                            fontSize: '0.875rem',
                            color: '#2C2C2C',
                            fontWeight: 500,
                            letterSpacing: '0.5px'
                        }}>
                            {i18n.compatibility.sections.personalMessage}
                        </div>
                    </div>
                    <p style={{
                        fontSize: '1rem',
                        color: '#2C2C2C',
                        lineHeight: '1.8',
                        fontFamily: 'Lora, serif',
                        fontStyle: 'italic'
                    }}>
                        {reading.personal_message}
                    </p>
                </div>
            )}

            {/* Narrative */}
            {narrative && (
                <div
                    className="rounded-2xl p-5"
                    style={{
                        background: 'linear-gradient(135deg, rgba(255, 247, 230, 0.5) 0%, rgba(255, 240, 245, 0.4) 100%)',
                        border: '1px solid rgba(232, 216, 177, 0.3)',
                        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.04)'
                    }}
                >
                    <p style={{
                        fontSize: '0.9375rem',
                        color: '#4A4A4A',
                        lineHeight: '1.7',
                        fontStyle: 'italic'
                    }}>
                        {narrative}
                    </p>
                </div>
            )}

            {/* Attribution */}
            <div className="text-center py-6">
                <p style={{
                    fontSize: '0.8125rem',
                    color: '#7A7A7A',
                    fontStyle: 'italic'
                }}>
                    💫 Được tạo bởi Tarot AI • Healing Journey
                </p>
            </div>
        </div>
    </div>
);
}
