import React, { useState, useEffect } from 'react';
import { MarkdownContent } from './MarkdownContent';
import { Copy, Share2, Sparkles } from 'lucide-react';
import { ShareDialog } from './ShareDialog';

interface TarotShareScreenProps {
    shareToken: string;
    onBack?: () => void;
}

interface Card {
    position: string;
    name: string;
    meaning: string;
    reversed: boolean;
    image_url?: string;
}

interface SharedReading {
    id: number;
    question: string;
    spread: string;
    created_at: string;
    reading_text: string;
    cards: Card[];
    is_shared: boolean;
}

export function TarotShareScreen({ shareToken, onBack }: TarotShareScreenProps) {
    const [reading, setReading] = useState<SharedReading | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);
    const [shareDialogOpen, setShareDialogOpen] = useState(false);

    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:6868';

    useEffect(() => {
        const fetchSharedReading = async () => {
            try {
                const res = await fetch(`${API_BASE}/api/v1/tarot-ai/readings/share/${shareToken}`);

                if (!res.ok) {
                    throw new Error('Không tìm thấy bài đọc');
                }

                const data = await res.json();
                console.log('Shared reading data:', data);
                console.log('Cards with images:', data.cards?.map((c: Card) => ({ name: c.name, image_url: c.image_url })));
                setReading(data);
            } catch (e) {
                setError(e instanceof Error ? e.message : 'Lỗi khi tải bài đọc');
            } finally {
                setLoading(false);
            }
        };

        fetchSharedReading();
    }, [shareToken]);

    const handleCopyUrl = () => {
        navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    // Parse recommendations, cautions, energy alignment from reading_text
    const parseReadingText = (text: string) => {
        const lines = text?.split('\n') || [];
        let recommendations: string[] = [];
        let cautions: string[] = [];
        let energyAlignment = '';
        let inRecommendations = false;
        let inCautions = false;

        lines.forEach((line: string) => {
            if (line.includes('Recommendations:') || line.includes('Khuyến nghị:')) {
                inRecommendations = true;
                inCautions = false;
            } else if (line.includes('Cautions:') || line.includes('Lưu ý:')) {
                inRecommendations = false;
                inCautions = true;
            } else if (line.includes('Energy Alignment:') || line.includes('Năng lượng:')) {
                inRecommendations = false;
                inCautions = false;
            } else if (inRecommendations && line.trim().startsWith('-')) {
                recommendations.push(line.trim().substring(1).trim());
            } else if (inCautions && line.trim().startsWith('-')) {
                cautions.push(line.trim().substring(1).trim());
            } else if (!inRecommendations && !inCautions && line.trim() && !energyAlignment) {
                energyAlignment = line.trim();
            }
        });

        return { recommendations, cautions, energyAlignment };
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen" style={{ background: '#F9F5F1' }}>
                <p style={{ color: '#7A7A7A' }}>Đang tải...</p>
            </div>
        );
    }

    if (error || !reading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen gap-4" style={{ background: '#F9F5F1' }}>
                <p style={{ color: '#FF6B6B', fontSize: '1rem' }}>❌ {error || 'Bài đọc không tồn tại'}</p>
                {onBack && (
                    <button onClick={onBack} style={{ color: '#747474', cursor: 'pointer' }}>
                        ← Quay lại
                    </button>
                )}
            </div>
        );
    }

    const { recommendations, cautions, energyAlignment } = parseReadingText(reading.reading_text);

    return (
        <div className="relative flex flex-col min-h-screen" style={{ background: '#F9F5F1' }}>
            {/* Header - Match ProfileScreen sticky header */}
            <div className="sticky top-0 z-20 px-6 py-4" style={{ background: 'rgba(249, 245, 241, 0.98)', backdropFilter: 'blur(12px)', boxShadow: '0 2px 8px rgba(0, 0, 0, 0.03)' }}>
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1">
                        <Sparkles className="w-5 h-5" style={{ color: '#8B7AA8' }} />
                        <h1 style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.5rem', color: '#2D2438', margin: 0, fontWeight: 600 }}>
                            Trải bài của bạn
                        </h1>
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={handleCopyUrl}
                            className="interactive rounded-xl px-3 py-2 transition-all flex items-center gap-2"
                            style={{
                                background: copied ? 'linear-gradient(135deg, #34A853 0%, #4CAF50 100%)' : 'linear-gradient(135deg, #9FD8D6 0%, #D4F1EF 100%)',
                                border: 'none',
                                cursor: 'pointer',
                                boxShadow: copied ? '0 2px 8px rgba(52, 168, 83, 0.3)' : '0 2px 8px rgba(159, 216, 214, 0.3)'
                            }}
                            title={copied ? 'Đã sao chép!' : 'Sao chép liên kết'}
                            onMouseEnter={(e) => {
                                if (!copied) {
                                    e.currentTarget.style.transform = 'scale(1.05)';
                                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(159, 216, 214, 0.4)';
                                }
                            }}
                            onMouseLeave={(e) => {
                                if (!copied) {
                                    e.currentTarget.style.transform = 'scale(1)';
                                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(159, 216, 214, 0.3)';
                                }
                            }}
                        >
                            <Copy className="w-4 h-4" style={{ color: copied ? '#FFF' : '#2D2438' }} />
                            <span style={{
                                fontSize: '0.875rem',
                                color: copied ? '#FFF' : '#2D2438',
                                fontWeight: 500,
                                fontFamily: 'DM Sans, sans-serif'
                            }}>
                                {copied ? 'Đã sao' : 'Sao chép'}
                            </span>
                        </button>
                        {navigator.share && (
                            <button
                                onClick={() => setShareDialogOpen(true)}
                                className="interactive rounded-xl px-3 py-2 transition-all flex items-center gap-2"
                                style={{
                                    background: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
                                    border: 'none',
                                    cursor: 'pointer',
                                    boxShadow: '0 2px 8px rgba(212, 197, 232, 0.3)'
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.transform = 'scale(1.05)';
                                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(212, 197, 232, 0.4)';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.transform = 'scale(1)';
                                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(212, 197, 232, 0.3)';
                                }}
                            >
                                <Share2 className="w-4 h-4" style={{ color: '#2D2438' }} />
                                <span style={{
                                    fontSize: '0.875rem',
                                    color: '#2D2438',
                                    fontWeight: 500,
                                    fontFamily: 'DM Sans, sans-serif'
                                }}>
                                    Chia sẻ
                                </span>
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Share Dialog */}
            <ShareDialog
                open={shareDialogOpen}
                onOpenChange={setShareDialogOpen}
                shareUrl={window.location.href}
                title="Kết quả trải bài Tarot"
                text={reading?.question || 'Kết quả trải bài Tarot'}
            />

            {/* Content - Match ProfileScreen modal layout */}
            <div className="flex-1 px-6 pt-6 pb-12 overflow-y-auto space-y-6">
                {/* Question */}
                <div
                    className="rounded-2xl p-4"
                    style={{
                        background: 'linear-gradient(135deg, #FFE5EC 0%, #FFF5E6 100%)',
                        border: '1px solid rgba(74, 74, 74, 0.1)'
                    }}
                >
                    <p style={{
                        fontSize: '0.75rem',
                        color: '#7A7A7A',
                        marginBottom: '4px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em'
                    }}>
                        Câu hỏi
                    </p>
                    <p style={{
                        color: '#2D2438',
                        lineHeight: '1.6',
                        fontFamily: 'DM Sans, sans-serif'
                    }}>
                        {reading.question}
                    </p>
                </div>

                {/* Spread Info */}
                <div className="text-center">
                    <p style={{
                        fontSize: '0.875rem',
                        color: '#7A7A7A',
                        fontFamily: 'DM Sans, sans-serif'
                    }}>
                        {reading.spread}
                    </p>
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

                {/* Cards */}
                <div className="space-y-4">
                    {reading.cards && reading.cards.length > 0 ? (
                        reading.cards.map((card, index) => (
                            <div
                                key={index}
                                className="flex-shrink-0 w-full snap-center px-2 flex items-center justify-center"
                                style={{
                                    minHeight: '620px',
                                }}
                            >
                                <div
                                    className="rounded-3xl p-6 soft-shadow w-full transition-all duration-500"
                                    style={{
                                        background: 'rgba(255, 255, 255, 0.85)',
                                        backdropFilter: 'blur(12px)',
                                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
                                    }}
                                >
                                    <div className="space-y-4">
                                        {/* Card Position Badge */}
                                        <div className="flex justify-center">
                                            <span
                                                className="inline-block rounded-full px-5 py-2.5"
                                                style={{
                                                    background: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
                                                    fontSize: '0.7rem',
                                                    color: '#3A2F52',
                                                    fontWeight: 600,
                                                    textTransform: 'uppercase',
                                                    letterSpacing: '0.08em',
                                                    boxShadow: '0 4px 12px rgba(160, 135, 198, 0.4)'
                                                }}
                                            >
                                                ✨ {card.position}
                                                {card.reversed && ' (Lá bài ngược)'}
                                            </span>
                                        </div>

                                        {/* Card Image */}
                                        {card.image_url ? (
                                            <div
                                                className="rounded-2xl overflow-hidden mx-auto"
                                                style={{
                                                    width: '100px',
                                                    height: '150px',
                                                    background: '#F0F0F0',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                }}
                                            >
                                                <img
                                                    src={card.image_url}
                                                    alt={card.name}
                                                    className="w-full h-full object-contain"
                                                    style={{
                                                        transform: card.reversed ? 'rotate(180deg)' : 'none',
                                                        transformOrigin: 'center',
                                                        transition: 'transform 200ms ease'
                                                    }}
                                                    onError={(e) => {
                                                        console.error(`Failed to load image for ${card.name}:`, card.image_url);
                                                        e.currentTarget.style.display = 'none';
                                                    }}
                                                />
                                            </div>
                                        ) : (
                                            <div
                                                className="rounded-2xl mx-auto flex items-center justify-center"
                                                style={{
                                                    width: '100px',
                                                    height: '150px',
                                                    background: 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)',
                                                    fontSize: '3rem'
                                                }}
                                            >
                                                🃏
                                            </div>
                                        )}

                                        {/* Card Title */}
                                        <div className="text-center">
                                            <h3 style={{
                                                fontSize: '1.375rem',
                                                fontWeight: 700,
                                                color: '#4A4A4A',
                                                fontFamily: 'Lora, serif',
                                            }}>
                                                {card.name}
                                            </h3>
                                        </div>

                                        {/* Card Meaning */}
                                        <div
                                            className="rounded-2xl p-4"
                                            style={{
                                                background: 'rgba(230, 223, 239, 0.15)',
                                                border: '1px solid rgba(230, 223, 239, 0.3)',
                                            }}
                                        >
                                            <div
                                                style={{
                                                    fontSize: '0.9rem',
                                                    color: '#4A4A4A',
                                                    lineHeight: '1.8',
                                                }}
                                            >
                                                <MarkdownContent content={card.meaning} />
                                            </div>
                                        </div>

                                        {/* Healing Message */}
                                        <div
                                            className="rounded-2xl p-4 text-center"
                                            style={{
                                                background: 'linear-gradient(135deg, #FADADD 0%, #FEFDFB 100%)',
                                                borderLeft: '4px solid #F4A896',
                                            }}
                                        >
                                            <p
                                                style={{
                                                    fontSize: '0.875rem',
                                                    color: '#4A4A4A',
                                                    lineHeight: '1.7',
                                                    fontStyle: 'italic',
                                                }}
                                            >
                                                💝 Đón nhận thông điệp này một cách nhẹ nhàng.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <p style={{ color: '#7A7A7A', textAlign: 'center' }}>Không có lá bài nào</p>
                    )}
                </div>

                {/* Recommendations */}
                {recommendations && recommendations.length > 0 && (
                    <div
                        className="rounded-2xl p-4"
                        style={{
                            background: 'linear-gradient(135deg, #C5B8E0 0%, #E8DFF5 100%)',
                            border: '2px solid rgba(160, 135, 198, 0.35)'
                        }}
                    >
                        <p style={{
                            fontSize: '0.75rem',
                            color: '#5D4E75',
                            marginBottom: '8px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                            fontWeight: 600
                        }}>
                            💡 Khuyến nghị
                        </p>
                        <ul style={{ paddingLeft: '16px' }}>
                            {recommendations.map((rec, idx) => (
                                <li key={idx} style={{
                                    fontSize: '0.875rem',
                                    color: '#2D2438',
                                    lineHeight: '1.6',
                                    marginBottom: '4px'
                                }}>
                                    <MarkdownContent content={rec} />
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Cautions */}
                {cautions && cautions.length > 0 && (
                    <div
                        className="rounded-2xl p-4"
                        style={{
                            background: 'linear-gradient(135deg, #FFCFC9 0%, #FFE5E0 100%)',
                            border: '2px solid rgba(255, 160, 150, 0.3)'
                        }}
                    >
                        <p style={{
                            fontSize: '0.75rem',
                            color: '#5D5B7E',
                            marginBottom: '8px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                            fontWeight: 600
                        }}>
                            ⚠️ Lưu ý
                        </p>
                        <ul style={{ paddingLeft: '16px' }}>
                            {cautions.map((cau, idx) => (
                                <li key={idx} style={{
                                    fontSize: '0.875rem',
                                    color: '#2D2438',
                                    lineHeight: '1.6',
                                    marginBottom: '4px'
                                }}>
                                    <MarkdownContent content={cau} />
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Energy Alignment */}
                {energyAlignment && (
                    <div
                        className="rounded-2xl p-4"
                        style={{
                            background: 'linear-gradient(135deg, #9FD8D6 0%, #D4F1EF 100%)',
                            border: '2px solid rgba(118, 209, 204, 0.35)'
                        }}
                    >
                        <p style={{
                            fontSize: '0.75rem',
                            color: '#2D2438',
                            marginBottom: '8px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                            fontWeight: 600
                        }}>
                            ✨ Năng lượng
                        </p>
                        <p style={{
                            fontSize: '0.875rem',
                            color: '#2D2438',
                            lineHeight: '1.6',
                            fontStyle: 'italic'
                        }}>
                            <MarkdownContent content={energyAlignment} />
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
                        ✨ Được chia sẻ từ Healing Minimal 🌙
                    </p>
                </div>
            </div>
        </div>
    );
}