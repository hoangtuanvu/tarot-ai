import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { ChevronRight, Calendar, Users, Zap, Award } from 'lucide-react';
import { toast } from 'sonner';

interface Challenge {
    id: number;
    title: string;
    description: string;
    emoji: string;
    challenge_type: string;
    duration_days: number;
    start_date: string;
    end_date: string;
    daily_prompt?: string;
    participant_count: number;
    created_at: string;
}

interface ChallengeProgress {
    challenge_id: number;
    days_completed: number;
    is_completed: boolean;
    joined_date: string;
}

interface CommunityChallengeScreenProps {
    onNavigate: (screen: string) => void;
}

const CHALLENGE_TEMPLATES = {
    '30_days_gratitude': {
        emoji: '🙏',
        title: '30 Ngày Biết Ơn',
        color: '#FBE7D5',
        gradient: 'linear-gradient(135deg, #FFE8CC 0%, #FFF4E6 100%)',
        description: 'Viết một điều bạn biết ơn mỗi ngày trong 30 ngày',
    },
    'healing_journey': {
        emoji: '🌿',
        title: 'Hành Trình Chữa Lành 21 Ngày',
        color: '#D4F1EF',
        gradient: 'linear-gradient(135deg, #C9E5E1 0%, #E8F9F3 100%)',
        description: 'Ghi lại một bài học chữa lành mỗi ngày',
    },
    'mindfulness_challenge': {
        emoji: '🧘',
        title: 'Thử Thách Chánh Niệm 14 Ngày',
        color: '#E6DFEF',
        gradient: 'linear-gradient(135deg, #D4C5E8 0%, #E8DFF5 100%)',
        description: 'Thực hành thiền định hoặc hít thở chánh niệm hàng ngày',
    },
    'self_love_challenge': {
        emoji: '💗',
        title: 'Thử Thách Yêu Bản Thân 7 Ngày',
        color: '#F4A896',
        gradient: 'linear-gradient(135deg, #F9D5CC 0%, #FFE8E0 100%)',
        description: 'Làm một hành động tự chăm sóc mỗi ngày',
    },
};

export function CommunityChallengeScreen({ onNavigate }: CommunityChallengeScreenProps) {
    const [challenges, setChallenges] = useState<Challenge[]>([]);
    const [userProgress, setUserProgress] = useState<Record<number, ChallengeProgress>>({});
    const [loading, setLoading] = useState(false);
    const [selectedChallenge, setSelectedChallenge] = useState<Challenge | null>(null);
    const [showJoinModal, setShowJoinModal] = useState(false);
    const [entryText, setEntryText] = useState('');
    const [submittingEntry, setSubmittingEntry] = useState(false);

    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:6868';
    const AUTH_TOKEN_KEY = 'auth_token';

    useEffect(() => {
        fetchChallenges();
    }, []);

    const fetchChallenges = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem(AUTH_TOKEN_KEY);
            const headers: HeadersInit = { 'Content-Type': 'application/json' };
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            const res = await fetch(`${API_BASE}/api/v1/tarot-ai/community/challenges`, { headers });
            if (!res.ok) throw new Error('Failed to fetch challenges');

            const data = await res.json();
            setChallenges(data || []);
        } catch (e) {
            console.error('Error fetching challenges:', e);
            toast.error('Không thể tải thử thách');
        } finally {
            setLoading(false);
        }
    };

    const handleJoinChallenge = async (challengeId: number) => {
        try {
            const token = localStorage.getItem(AUTH_TOKEN_KEY);
            const headers: HeadersInit = { 'Content-Type': 'application/json' };
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            const res = await fetch(
                `${API_BASE}/api/v1/tarot-ai/community/challenges/${challengeId}/join`,
                {
                    method: 'POST',
                    headers,
                }
            );

            if (!res.ok) throw new Error('Failed to join challenge');

            const data = await res.json();
            setUserProgress(prev => ({
                ...prev,
                [challengeId]: data,
            }));

            toast.success('Bạn đã tham gia thử thách! 🎉');
            setShowJoinModal(false);
        } catch (e) {
            console.error('Error joining challenge:', e);
            toast.error('Không thể tham gia thử thách');
        }
    };

    const handleSubmitEntry = async () => {
        if (!selectedChallenge || !entryText.trim()) return;

        setSubmittingEntry(true);
        try {
            const token = localStorage.getItem(AUTH_TOKEN_KEY);
            const headers: HeadersInit = { 'Content-Type': 'application/json' };
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            const progress = userProgress[selectedChallenge.id];
            const nextDay = (progress?.days_completed || 0) + 1;

            const res = await fetch(
                `${API_BASE}/api/v1/tarot-ai/community/challenges/${selectedChallenge.id}/entry?day=${nextDay}&content=${encodeURIComponent(entryText)}`,
                {
                    method: 'POST',
                    headers,
                }
            );

            if (!res.ok) throw new Error('Failed to submit entry');

            const updatedProgress = await res.json();
            setUserProgress(prev => ({
                ...prev,
                [selectedChallenge.id]: updatedProgress,
            }));

            setEntryText('');
            toast.success(`Ngày ${nextDay} hoàn thành! 🌟`);
        } catch (e) {
            console.error('Error submitting entry:', e);
            toast.error('Không thể gửi bài');
        } finally {
            setSubmittingEntry(false);
        }
    };

    const formatDateRange = (start: string, end: string) => {
        const startDate = new Date(start);
        const endDate = new Date(end);
        return `${startDate.toLocaleDateString('vi-VN')} - ${endDate.toLocaleDateString('vi-VN')}`;
    };

    const getProgressPercentage = (progress?: ChallengeProgress, durationDays?: number) => {
        if (!progress || !durationDays) return 0;
        return Math.round((progress.days_completed / durationDays) * 100);
    };

    return (
        <div className="min-h-screen flex flex-col" style={{ background: '#F9F5F1' }}>
            {/* Header */}
            <div className="sticky top-0 z-10 px-4 pt-4 pb-4" style={{ background: '#F9F5F1' }}>
                <div className="text-center mb-4">
                    <h1 style={{
                        fontFamily: 'Lora, serif',
                        fontSize: '1.5rem',
                        color: '#2D2438',
                        marginBottom: '8px',
                    }}>
                        🎯 Thử Thách Cộng Đồng
                    </h1>
                    <p style={{
                        fontSize: '0.875rem',
                        color: '#7A7A7A',
                    }}>
                        Tham gia hành trình 30 ngày cùng cộng đồng
                    </p>
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-4 pb-24 space-y-4">
                {loading ? (
                    <div className="flex items-center justify-center py-12">
                        <div className="text-center space-y-3">
                            <div className="text-4xl">⏳</div>
                            <p style={{ color: '#7A7A7A' }}>Đang tải thử thách...</p>
                        </div>
                    </div>
                ) : challenges.length === 0 ? (
                    <div className="flex items-center justify-center py-12">
                        <div className="text-center space-y-3">
                            <div className="text-5xl">🌱</div>
                            <p style={{ color: '#7A7A7A' }}>Không có thử thách nào đang hoạt động</p>
                            <p style={{ fontSize: '0.875rem', color: '#A89BB9' }}>
                                Quay lại sau để xem thêm thử thách mới
                            </p>
                        </div>
                    </div>
                ) : (
                    challenges.map(challenge => {
                        const progress = userProgress[challenge.id];
                        const isJoined = !!progress;
                        const percentage = getProgressPercentage(progress, challenge.duration_days);

                        return (
                            <div
                                key={challenge.id}
                                className="rounded-2xl p-4 soft-shadow"
                                style={{
                                    background: 'rgba(255, 255, 255, 0.9)',
                                    border: '1px solid rgba(230, 223, 239, 0.3)',
                                }}
                            >
                                {/* Challenge Header */}
                                <div className="flex items-start gap-3 mb-3">
                                    <div style={{
                                        fontSize: '2rem',
                                        width: '48px',
                                        textAlign: 'center',
                                    }}>
                                        {challenge.emoji}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h3 style={{
                                            fontSize: '1rem',
                                            fontWeight: 600,
                                            color: '#2D2438',
                                            marginBottom: '4px',
                                            wordBreak: 'break-word',
                                        }}>
                                            {challenge.title}
                                        </h3>
                                        <p style={{
                                            fontSize: '0.875rem',
                                            color: '#5D4E75',
                                            lineHeight: '1.5',
                                            marginBottom: '8px',
                                        }}>
                                            {challenge.description}
                                        </p>
                                        <div className="flex items-center gap-3 flex-wrap">
                                            <div className="flex items-center gap-1" style={{
                                                fontSize: '0.75rem',
                                                color: '#7A7A7A',
                                            }}>
                                                <Calendar className="w-3 h-3" />
                                                <span>{challenge.duration_days} ngày</span>
                                            </div>
                                            <div className="flex items-center gap-1" style={{
                                                fontSize: '0.75rem',
                                                color: '#7A7A7A',
                                            }}>
                                                <Users className="w-3 h-3" />
                                                <span>{challenge.participant_count} người</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Progress Bar (if joined) */}
                                {isJoined && (
                                    <div className="mb-3 space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span style={{
                                                fontSize: '0.75rem',
                                                color: '#5D4E75',
                                                fontWeight: 500,
                                            }}>
                                                Tiến độ
                                            </span>
                                            <span style={{
                                                fontSize: '0.75rem',
                                                color: '#76D1CC',
                                                fontWeight: 600,
                                            }}>
                                                {progress.days_completed}/{challenge.duration_days} ngày
                                            </span>
                                        </div>
                                        <div className="w-full h-2 rounded-full" style={{
                                            background: 'rgba(230, 223, 239, 0.3)',
                                            overflow: 'hidden',
                                        }}>
                                            <div
                                                className="h-full rounded-full transition-all duration-500"
                                                style={{
                                                    width: `${percentage}%`,
                                                    background: 'linear-gradient(90deg, #76D1CC 0%, #B8E5E8 100%)',
                                                }}
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* Action Button */}
                                {!isJoined ? (
                                    <Button
                                        onClick={() => {
                                            setSelectedChallenge(challenge);
                                            handleJoinChallenge(challenge.id);
                                        }}
                                        className="w-full h-10 rounded-lg interactive"
                                        style={{
                                            background: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
                                            color: '#2D2438',
                                            fontSize: '0.875rem',
                                            fontWeight: 500,
                                        }}
                                    >
                                        <Zap className="w-4 h-4 mr-2" />
                                        Tham gia ngay
                                    </Button>
                                ) : progress.is_completed ? (
                                    <div className="flex items-center justify-center gap-2 p-3 rounded-lg" style={{
                                        background: 'rgba(212, 197, 232, 0.2)',
                                        border: '1px solid rgba(212, 197, 232, 0.3)',
                                        color: '#5D4E75',
                                        fontSize: '0.875rem',
                                        fontWeight: 500,
                                    }}>
                                        <Award className="w-4 h-4" />
                                        Hoàn thành! 🎉
                                    </div>
                                ) : (
                                    <Button
                                        onClick={() => {
                                            setSelectedChallenge(challenge);
                                            setShowJoinModal(true);
                                        }}
                                        className="w-full h-10 rounded-lg interactive"
                                        style={{
                                            background: 'rgba(212, 197, 232, 0.2)',
                                            color: '#5D4E75',
                                            fontSize: '0.875rem',
                                            fontWeight: 500,
                                            border: '1px solid rgba(212, 197, 232, 0.3)',
                                        }}
                                    >
                                        <ChevronRight className="w-4 h-4 mr-1" />
                                        Thêm ngày hôm nay
                                    </Button>
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            {/* Entry Modal */}
            {showJoinModal && selectedChallenge && (
                <div
                    className="fixed inset-0 bg-black/50 flex items-end z-50"
                    onClick={() => setShowJoinModal(false)}
                >
                    <div
                        className="w-full rounded-t-3xl p-6 space-y-4"
                        style={{ background: '#FFFFFF' }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="text-center">
                            <h3 style={{
                                fontSize: '1.125rem',
                                fontWeight: 600,
                                color: '#2D2438',
                            }}>
                                {selectedChallenge.emoji} Ngày {(userProgress[selectedChallenge.id]?.days_completed || 0) + 1}
                            </h3>
                            <p style={{
                                fontSize: '0.875rem',
                                color: '#7A7A7A',
                                marginTop: '4px',
                            }}>
                                {selectedChallenge.title}
                            </p>
                            {selectedChallenge.daily_prompt && (
                                <p style={{
                                    fontSize: '0.8125rem',
                                    color: '#A89BB9',
                                    marginTop: '8px',
                                    fontStyle: 'italic',
                                }}>
                                    💭 {selectedChallenge.daily_prompt}
                                </p>
                            )}
                        </div>

                        <textarea
                            value={entryText}
                            onChange={(e) => setEntryText(e.target.value)}
                            placeholder="Viết bài của bạn cho ngày này..."
                            className="w-full rounded-lg p-3 resize-none border"
                            style={{
                                borderColor: 'rgba(212, 197, 232, 0.2)',
                                color: '#2D2438',
                                minHeight: '120px',
                            }}
                        />

                        <div className="flex gap-2">
                            <Button
                                onClick={() => setShowJoinModal(false)}
                                variant="outline"
                                className="flex-1 h-12 rounded-lg"
                                style={{
                                    borderColor: 'rgba(212, 197, 232, 0.2)',
                                    color: '#5D4E75',
                                }}
                            >
                                Hủy
                            </Button>
                            <Button
                                onClick={handleSubmitEntry}
                                disabled={!entryText.trim() || submittingEntry}
                                className="flex-1 h-12 rounded-lg"
                                style={{
                                    background: entryText.trim()
                                        ? 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)'
                                        : 'rgba(230, 223, 239, 0.3)',
                                    color: entryText.trim() ? '#2D2438' : '#A89BB9',
                                }}
                            >
                                {submittingEntry ? 'Đang gửi...' : 'Gửi bài'}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}