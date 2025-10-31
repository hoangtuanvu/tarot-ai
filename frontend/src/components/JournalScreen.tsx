import React, { useState, useEffect } from 'react';
import { BottomNav } from './BottomNav';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Textarea } from './ui/textarea';
import { Button } from './ui/button';
import { useJourneyProgress } from './contexts/JourneyContext';

interface JournalScreenProps {
  onNavigate: (screen: string) => void;
}

interface EmotionEntry {
  id?: number;
  emoji: string;
  label: string;
  time: string;
  note?: string;
}

const emotions = [
  { emoji: '😇', label: 'Bình yên', id: 'binh-yen' },
  { emoji: '😍', label: 'Hạnh phúc', id: 'hanh-phuc' },
  { emoji: '😔', label: 'Buồn bã', id: 'buon-ba' },
  { emoji: '😰', label: 'Lo lắng', id: 'lo-lang' },
  { emoji: '😠', label: 'Tức giận', id: 'tuc-gian' },
  { emoji: '🥺', label: 'Mong manh', id: 'mong-manh' },
  { emoji: '🤯', label: 'Choáng ngợp', id: 'choang-ngop' },
  { emoji: '😖', label: 'Stress', id: 'stress' },
  { emoji: '💭', label: 'Suy tư', id: 'suy-tu' },
  { emoji: '🤔', label: 'Bối rối', id: 'boi-roi' },
  { emoji: '💪', label: 'Mạnh mẽ', id: 'manh-me' },
  { emoji: '🌸', label: 'Bình an', id: 'binh-an' },
];

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:6868';
const STORAGE_KEY = 'journal_entries_local';
const AUTH_TOKEN_KEY = 'auth_token';

export function JournalScreen({ onNavigate }: JournalScreenProps) {
  const { updateStep } = useJourneyProgress();
  const [selectedEmotion, setSelectedEmotion] = useState<{ emoji: string; label: string } | null>(null);
  const [emotionNote, setEmotionNote] = useState('');
  const [showAffirmation, setShowAffirmation] = useState(false);
  const [showTarotCTA, setShowTarotCTA] = useState(false);
  const [emotionHistory, setEmotionHistory] = useState<EmotionEntry[]>([]);
  const [bounceEmoji, setBounceEmoji] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Load entries from backend or local storage on mount
  useEffect(() => {
    checkAuthAndLoadEntries();
  }, []);

  const checkAuthAndLoadEntries = async () => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    setIsAuthenticated(!!token);

    if (token) {
      await loadJournalEntries();
    } else {
      loadLocalEntries();
    }
  };

  const loadJournalEntries = async () => {
    setLoadingHistory(true);
    try {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      const res = await fetch(`${API_BASE}/api/v1/tarot-ai/journal/entries?days=7`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      if (!res.ok) throw new Error('Failed to load entries');

      const data = await res.json();
      const formatted = data.entries.map((entry: any) => ({
        id: entry.id,
        emoji: entry.emoji,
        label: entry.emotion_label,
        time: new Date(entry.timestamp).toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit'
        }),
        note: entry.note
      }));
      setEmotionHistory(formatted);
    } catch (e) {
      console.error('Error loading journal entries:', e);
      // Fallback to local storage
      loadLocalEntries();
    } finally {
      setLoadingHistory(false);
    }
  };

  const loadLocalEntries = () => {
    setLoadingHistory(true);
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setEmotionHistory(JSON.parse(stored));
      }
    } catch (e) {
      console.error('Error loading local entries:', e);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleEmojiClick = (emotion: { emoji: string; label: string }) => {
    setBounceEmoji(emotion.emoji);
    setTimeout(() => {
      setBounceEmoji(null);
      setSelectedEmotion(emotion);
    }, 300);
  };

  const handleSave = async () => {
    if (!selectedEmotion) return;

    setLoading(true);
    try {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      const entry = {
        emoji: selectedEmotion.emoji,
        emotion_label: selectedEmotion.label,
        note: emotionNote.trim() || null,
        timestamp: new Date().toISOString()
      };

      if (token && isAuthenticated) {
        // Save to backend
        const res = await fetch(`${API_BASE}/api/v1/tarot-ai/journal/entries`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(entry)
        });

        if (!res.ok) throw new Error(await res.text());
        const newEntry = await res.json();

        const formatted: EmotionEntry = {
          id: newEntry.id,
          emoji: newEntry.emoji,
          label: newEntry.emotion_label,
          time: new Date(newEntry.timestamp).toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit'
          }),
          note: newEntry.note
        };

        setEmotionHistory([formatted, ...emotionHistory]);
      } else {
        // Save to local storage
        const localEntry: EmotionEntry = {
          id: Date.now(),
          emoji: entry.emoji,
          label: entry.emotion_label,
          time: new Date().toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit'
          }),
          note: entry.note || undefined
        };

        const updated = [localEntry, ...emotionHistory];
        setEmotionHistory(updated);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      }

      setSelectedEmotion(null);
      setEmotionNote('');

      // Mark journey step as complete
      updateStep('feel', true);

      // Show affirmation then Tarot CTA
      setShowAffirmation(true);
      setTimeout(() => {
        setShowAffirmation(false);
        setShowTarotCTA(true);
      }, 2000);
    } catch (e) {
      console.error('Error saving entry:', e);
      alert('Không thể lưu cảm xúc. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = async () => {
    if (!selectedEmotion) return;

    setLoading(true);
    try {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      const entry = {
        emoji: selectedEmotion.emoji,
        emotion_label: selectedEmotion.label,
        note: null,
        timestamp: new Date().toISOString()
      };

      if (token && isAuthenticated) {
        // Save to backend
        const res = await fetch(`${API_BASE}/api/v1/tarot-ai/journal/entries`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(entry)
        });

        if (!res.ok) throw new Error(await res.text());
        const newEntry = await res.json();

        const formatted: EmotionEntry = {
          id: newEntry.id,
          emoji: newEntry.emoji,
          label: newEntry.emotion_label,
          time: new Date(newEntry.timestamp).toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit'
          })
        };

        setEmotionHistory([formatted, ...emotionHistory]);
      } else {
        // Save to local storage
        const localEntry: EmotionEntry = {
          id: Date.now(),
          emoji: entry.emoji,
          label: entry.emotion_label,
          time: new Date().toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit'
          })
        };

        const updated = [localEntry, ...emotionHistory];
        setEmotionHistory(updated);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      }

      setSelectedEmotion(null);
      setEmotionNote('');

      setShowAffirmation(true);
      setTimeout(() => {
        setShowAffirmation(false);
        setShowTarotCTA(true);
      }, 2000);
    } catch (e) {
      console.error('Error saving entry:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleGoToTarot = () => {
    setShowTarotCTA(false);
    onNavigate('tarot');
  };

  const handleGoToHome = () => {
    setShowTarotCTA(false);
    onNavigate('home');
  };

  const handleCloseModal = () => {
    setSelectedEmotion(null);
    setEmotionNote('');
  };

  return (
    <div className="relative flex flex-col min-h-screen page-transition" style={{ background: '#E9DFD2' }}>
      {/* ...existing affirmation and CTA overlays... */}
      {showAffirmation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center breathing-overlay"
          style={{
            background: 'rgba(249, 245, 241, 0.95)',
          }}
        >
          <div className="text-center space-y-4 px-8 affirmation-enter">
            <div className="text-6xl breathe">🌿</div>
            <p className="affirmation" style={{ fontSize: '1.125rem' }}>
              Cảm ơn bạn đã thành thật với mình hôm nay.
            </p>
          </div>
        </div>
      )}

      {showTarotCTA && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{
            background: 'rgba(249, 245, 241, 0.98)',
            backdropFilter: 'blur(8px)'
          }}
        >
          <div className="w-full max-w-sm mx-4 space-y-6 fade-in">
            <div className="text-center space-y-3">
              <div className="text-5xl breathe mb-3">✨</div>
              <p className="affirmation" style={{ fontSize: '1rem', padding: '0 16px' }}>
                Muốn soi chiếu sâu hơn qua tarot không?
              </p>
            </div>

            <div
              className="rounded-3xl p-6 soft-shadow space-y-4"
              style={{
                background: '#FEFDFB',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)'
              }}
            >
              <Button
                onClick={handleGoToTarot}
                className="w-full h-14 rounded-xl soft-shadow button-glow interactive"
                style={{
                  background: '#E6DFEF',
                  color: '#4A4A4A',
                  fontWeight: 500
                }}
              >
                Soi chiếu 🔮
              </Button>

              <Button
                onClick={handleGoToHome}
                className="w-full h-12 rounded-xl interactive"
                style={{
                  background: 'transparent',
                  color: '#7A7A7A',
                  border: '1px solid rgba(122, 122, 122, 0.2)'
                }}
              >
                Về trang chủ
              </Button>
            </div>

            <div className="text-center">
              <p style={{
                fontSize: '0.75rem',
                color: '#7A7A7A',
                lineHeight: '1.6'
              }}>
                Tarot có thể giúp bạn hiểu sâu hơn về cảm xúc này
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 px-6 pt-8 pb-24 overflow-y-auto">
        <div className="space-y-8 fade-in">
          <div className="text-center space-y-2">
            <h2 style={{ fontFamily: 'Lora, serif', color: '#4A4A4A' }}>
              Nhật ký cảm xúc 💭
            </h2>
            <p className="affirmation">
              Bạn đang cảm thấy thế nào?
            </p>
          </div>

          <div
            className="rounded-3xl p-6 soft-shadow"
            style={{
              background: '#FEFDFB',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)'
            }}
          >
            <div className="grid grid-cols-3 gap-4">
              {emotions.map((emotion) => (
                <button
                  key={emotion.id}
                  onClick={() => handleEmojiClick(emotion)}
                  disabled={loading}
                  className="flex flex-col items-center justify-center p-4 rounded-2xl card-hover interactive disabled:opacity-50"
                  style={{
                    background: '#F9F5F1',
                  }}
                >
                  <div className={`text-4xl mb-2 emoji-tap ${bounceEmoji === emotion.emoji ? 'bounce-animation' : ''}`}>
                    {emotion.emoji}
                  </div>
                  <span style={{
                    fontSize: '0.75rem',
                    color: '#7A7A7A',
                    textAlign: 'center',
                    fontFamily: 'Plus Jakarta Sans, sans-serif'
                  }}>
                    {emotion.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Timeline */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', color: '#4A4A4A' }}>
                Hôm nay
              </h4>
              {!loadingHistory && (
                <span style={{
                  fontSize: '0.875rem',
                  color: '#7A7A7A',
                  padding: '4px 12px',
                  background: '#FBE7D5',
                  borderRadius: '8px'
                }}>
                  {emotionHistory.length} cảm xúc
                </span>
              )}
            </div>

            {loadingHistory ? (
              <div className="text-center py-8">
                <p style={{ color: '#7A7A7A' }}>Đang tải...</p>
              </div>
            ) : emotionHistory.length === 0 ? (
              <div className="text-center py-8">
                <p style={{ color: '#7A7A7A', fontSize: '0.875rem' }}>
                  Chưa có cảm xúc nào ghi nhận hôm nay
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {emotionHistory.map((entry, index) => (
                  <div
                    key={entry.id || index}
                    className="rounded-2xl p-4 soft-shadow fade-in"
                    style={{
                      background: '#FEFDFB',
                      boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)',
                      animationDelay: `${index * 0.1}s`
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <div className="text-3xl">{entry.emoji}</div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span style={{
                            color: '#4A4A4A',
                            fontWeight: 500,
                            fontSize: '0.875rem'
                          }}>
                            {entry.label}
                          </span>
                          <span style={{
                            fontSize: '0.75rem',
                            color: '#7A7A7A'
                          }}>
                            {entry.time}
                          </span>
                        </div>
                        {entry.note && (
                          <p style={{
                            fontSize: '0.875rem',
                            color: '#7A7A7A',
                            lineHeight: '1.5'
                          }}>
                            {entry.note}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dialog */}
      <Dialog open={selectedEmotion !== null} onOpenChange={handleCloseModal}>
        <DialogContent
          className="mx-auto rounded-3xl border-0 p-0 overflow-hidden w-[calc(100%-2rem)] max-w-md"
          style={{
            background: '#FEFDFB',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)'
          }}
        >
          <div className="p-6 space-y-6">
            <DialogHeader>
              <div className="flex flex-col items-center space-y-3">
                <div className="text-6xl breathe">{selectedEmotion?.emoji}</div>
                <DialogTitle
                  className="text-center"
                  style={{
                    fontFamily: 'Lora, serif',
                    color: '#4A4A4A',
                    fontSize: '1.5rem'
                  }}
                >
                  {selectedEmotion?.label}
                </DialogTitle>
                <DialogDescription className="sr-only">
                  Viết thêm về cảm xúc {selectedEmotion?.label} của bạn
                </DialogDescription>
              </div>
            </DialogHeader>

            <div className="space-y-4">
              <div
                className="rounded-2xl p-4"
                style={{ background: '#F9F5F1' }}
              >
                <Textarea
                  value={emotionNote}
                  onChange={(e) => setEmotionNote(e.target.value)}
                  placeholder="Bạn muốn viết gì thêm không? (Không bắt buộc)"
                  disabled={loading}
                  className="min-h-[100px] border-0 resize-none focus-visible:ring-0 p-0 disabled:opacity-50"
                  style={{
                    background: 'transparent',
                    fontSize: '0.875rem',
                    lineHeight: '1.7',
                    color: '#4A4A4A'
                  }}
                />
              </div>

              <div className="flex gap-3">
                <Button
                  onClick={handleSkip}
                  disabled={loading}
                  className="flex-1 h-12 rounded-xl disabled:opacity-50"
                  style={{
                    background: 'transparent',
                    color: '#7A7A7A',
                    border: '1px solid rgba(74, 74, 74, 0.2)'
                  }}
                >
                  Bỏ qua
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={loading}
                  className="flex-1 h-12 rounded-xl soft-shadow disabled:opacity-50"
                  style={{
                    background: '#E6DFEF',
                    color: '#4A4A4A'
                  }}
                >
                  {loading ? 'Đang lưu...' : 'Lưu lại 💫'}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <BottomNav currentScreen="journal" onNavigate={onNavigate} />
    </div>
  );
}