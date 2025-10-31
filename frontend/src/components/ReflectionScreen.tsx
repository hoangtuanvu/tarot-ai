import { useState, useEffect } from 'react';
import { BottomNav } from './BottomNav';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { useJourneyProgress } from './contexts/JourneyContext';

interface ReflectionScreenProps {
  onNavigate: (screen: string) => void;
}

interface GratitudeEntry {
  id?: string;
  text: string;
  emoji: string;
  time: string;
  date?: string;
}

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:6868';
const STORAGE_KEY = 'gratitude_entries_local';
const AUTH_TOKEN_KEY = 'auth_token';

const prompts = [
  'Hôm nay có điều gì khiến bạn mỉm cười?',
  'Ai đó đã khiến bạn thấy được quan tâm?',
  'Bạn đã làm gì tốt cho bản thân hôm nay?',
  'Khoảnh khắc nào hôm nay khiến bạn cảm thấy nhẹ lòng?',
  'Điều nhỏ nhặt nào hôm nay làm bạn thấy biết ơn?',
];

const affirmations = [
  'Cảm ơn bạn đã dành thời gian honor những điều tốt đẹp này',
  'Bạn vừa gieo một hạt bình yên nhỏ cho chính mình',
  'Những khoảnh khắc này xứng đáng được ghi nhớ',
];

export function ReflectionScreen({ onNavigate }: ReflectionScreenProps) {
  const { updateStep } = useJourneyProgress();
  const [currentPrompt] = useState(prompts[Math.floor(Math.random() * prompts.length)]);

  // Flow states
  const [showLanding, setShowLanding] = useState(true);
  const [showPauseMoment, setShowPauseMoment] = useState(false);
  const [showWritingSpace, setShowWritingSpace] = useState(false);
  const [gratitudeText, setGratitudeText] = useState('');
  const [showAffirmation, setShowAffirmation] = useState(false);
  const [showTarotCTA, setShowTarotCTA] = useState(false);
  const [currentAffirmation, setCurrentAffirmation] = useState('');

  // Breathing animation states
  const [breathingPhase, setBreathingPhase] = useState<'inhale' | 'exhale'>('inhale');

  // Backend integration states
  const [gratitudeEntries, setGratitudeEntries] = useState<GratitudeEntry[]>([]);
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
      await loadGratitudeEntries();
    } else {
      loadLocalEntries();
    }
  };

  const loadGratitudeEntries = async () => {
    setLoadingHistory(true);
    try {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      const res = await fetch(`${API_BASE}/api/v1/tarot-ai/gratitude/entries?days=7`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      if (!res.ok) throw new Error('Failed to load entries');

      const data = await res.json();
      const formatted = data.entries.map((entry: any) => ({
        id: entry.id,
        text: entry.gratitude_text,
        emoji: entry.emoji,
        time: new Date(entry.timestamp).toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit'
        }),
        date: new Date(entry.timestamp).toISOString().split('T')[0]
      }));
      setGratitudeEntries(formatted);
    } catch (e) {
      console.error('Error loading gratitude entries:', e);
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
        setGratitudeEntries(JSON.parse(stored));
      }
    } catch (e) {
      console.error('Error loading local entries:', e);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleStartWithPause = () => {
    setShowLanding(false);
    setShowPauseMoment(true);
    setBreathingPhase('inhale');

    // Breathing cycle: Inhale 3s → Exhale 3s → Inhale 3s → Exhale 3s = 12s
    const breathingCycle = [
      { phase: 'inhale', duration: 3000 },
      { phase: 'exhale', duration: 3000 },
      { phase: 'inhale', duration: 3000 },
      { phase: 'exhale', duration: 3000 },
    ];

    let currentStep = 0;
    const interval = setInterval(() => {
      currentStep++;
      if (currentStep < breathingCycle.length) {
        setBreathingPhase(breathingCycle[currentStep].phase as 'inhale' | 'exhale');
      } else {
        clearInterval(interval);
      }
    }, 3000);

    // Auto transition to writing after full cycle
    setTimeout(() => {
      setShowPauseMoment(false);
      setShowWritingSpace(true);
    }, 12000);
  };

  const handleStartDirect = () => {
    setShowLanding(false);
    setShowWritingSpace(true);
  };

  const handleSkipPause = () => {
    setShowPauseMoment(false);
    setShowWritingSpace(true);
  };

  const handleSaveGratitude = async () => {
    if (!gratitudeText.trim()) return;

    setLoading(true);
    try {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);

      // Smart emoji detection
      const emojiMap: { [key: string]: string } = {
        'cà phê': '☕', 'cafe': '☕', 'coffee': '☕',
        'tin nhắn': '💌', 'nhắn': '💌', 'message': '💌',
        'bạn': '👥', 'người': '👤', 'friend': '👥',
        'gia đình': '👨‍👩‍👧‍👦', 'ba': '👨', 'mẹ': '👩',
        'trời': '🌤️', 'bầu trời': '🌤️', 'sky': '🌤️',
        'nắng': '☀️', 'mặt trời': '☀️', 'ánh nắng': '☀️',
        'hoa': '🌸', 'cây': '🌿', 'thiên nhiên': '🌿',
        'sách': '📖', 'đọc': '📖', 'book': '📖',
        'nhạc': '🎵', 'bài hát': '🎵', 'music': '🎵', 'nghe': '🎵',
        'ăn': '🍽️', 'món': '🍽️', 'food': '🍽️', 'bánh': '🍰',
        'cười': '😊', 'mỉm cười': '😊', 'smile': '😊',
        'yêu': '💕', 'thương': '💕', 'love': '💕',
        'nhà': '🏡', 'home': '🏡',
        'mưa': '🌧️', 'rain': '🌧️',
        'yên': '🕊️', 'tĩnh': '🕊️', 'lặng': '🕊️',
        'chạy': '🏃', 'tập': '💪', 'exercise': '💪',
        'ngủ': '😴', 'nghỉ': '😴', 'sleep': '😴',
        'làm việc': '💼', 'work': '💼', 'học': '📚',
      };

      let matchedEmoji = '🙏';
      const lowerText = gratitudeText.toLowerCase();
      for (const [keyword, emoji] of Object.entries(emojiMap)) {
        if (lowerText.includes(keyword)) {
          matchedEmoji = emoji;
          break;
        }
      }

      const entry = {
        emoji: matchedEmoji,
        gratitude_text: gratitudeText.trim(),
        timestamp: new Date().toISOString()
      };

      if (token && isAuthenticated) {
        // Save to backend
        const res = await fetch(`${API_BASE}/api/v1/tarot-ai/gratitude/entries`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(entry)
        });

        if (!res.ok) throw new Error(await res.text());
        const newEntry = await res.json();

        const formatted: GratitudeEntry = {
          id: newEntry.id,
          text: newEntry.gratitude_text,
          emoji: newEntry.emoji,
          time: new Date(newEntry.timestamp).toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit'
          }),
          date: new Date(newEntry.timestamp).toISOString().split('T')[0]
        };

        setGratitudeEntries([formatted, ...gratitudeEntries]);
      } else {
        // Save to local storage
        const now = new Date();
        const formatted: GratitudeEntry = {
          text: gratitudeText.trim(),
          emoji: matchedEmoji,
          time: now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
          date: now.toISOString().split('T')[0]
        };

        const updated = [formatted, ...gratitudeEntries];
        setGratitudeEntries(updated);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      }

      setGratitudeText('');
      setShowWritingSpace(false);

      // Show affirmation then CTA
      const randomAffirmation = affirmations[Math.floor(Math.random() * affirmations.length)];
      setCurrentAffirmation(randomAffirmation);
      // Mark journey step as complete
      updateStep('reflect', true);

      setShowAffirmation(true);

      setTimeout(() => {
        setShowAffirmation(false);
        setShowTarotCTA(true);
      }, 2000);
    } catch (e) {
      console.error('Error saving gratitude entry:', e);
      alert('Không thể lưu biết ơn. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseAffirmation = (action: 'tarot' | 'continue') => {
    setShowTarotCTA(false);
    if (action === 'tarot') {
      onNavigate('tarot');
    } else {
      setShowLanding(true);
      onNavigate('home');
    }
  };

  return (
    <div
      className="relative flex flex-col min-h-screen page-transition"
      style={{
        background: 'linear-gradient(180deg, #F9F5F1 0%, #FBE7D5 100%)'
      }}
    >
      {/* Pause Moment - Guided Breathing */}
      {showPauseMoment && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6"
          style={{
            background: 'linear-gradient(135deg, #F9F5F1 0%, #FBE7D5 100%)',
            animation: 'fadeIn 0.6s ease-in'
          }}
        >
          <div className="text-center space-y-8 max-w-sm">
            {/* Breathing Circle */}
            <div className="relative flex items-center justify-center" style={{ height: '180px' }}>
              <div
                className="absolute flex items-center justify-center rounded-full"
                style={{
                  width: breathingPhase === 'inhale' ? '140px' : '100px',
                  height: breathingPhase === 'inhale' ? '140px' : '100px',
                  background: 'radial-gradient(circle, rgba(230, 223, 239, 0.4) 0%, rgba(201, 229, 233, 0.2) 100%)',
                  transition: 'all 3s cubic-bezier(0.4, 0, 0.2, 1)',
                  boxShadow: breathingPhase === 'inhale'
                    ? '0 0 60px rgba(230, 223, 239, 0.5)'
                    : '0 0 30px rgba(230, 223, 239, 0.3)'
                }}
              >
                <span
                  className="text-6xl"
                  style={{
                    opacity: breathingPhase === 'inhale' ? 1 : 0.7,
                    transition: 'opacity 3s cubic-bezier(0.4, 0, 0.2, 1)'
                  }}
                >
                  🌸
                </span>
              </div>
            </div>

            {/* Breathing Instructions */}
            <div
              className="space-y-2"
              style={{
                animation: 'fadeIn 0.5s ease-in'
              }}
            >
              <p
                key={breathingPhase}
                style={{
                  fontSize: '1.25rem',
                  color: '#4A4A4A',
                  fontFamily: 'Lora, serif',
                  lineHeight: '1.4',
                  animation: 'fadeIn 0.5s ease-in'
                }}
              >
                {breathingPhase === 'inhale' ? 'Hít nhẹ vào...' : 'Thở ra chậm...'}
              </p>
              <p style={{
                fontSize: '0.8125rem',
                color: '#999',
                lineHeight: '1.6',
                fontStyle: 'italic'
              }}>
                Để lòng yên lại một chút
              </p>
            </div>

            <Button
              onClick={handleSkipPause}
              className="mt-2 h-10 px-6 rounded-xl interactive"
              style={{
                background: 'transparent',
                color: '#7A7A7A',
                border: '1px solid rgba(122, 122, 122, 0.25)',
                fontSize: '0.8125rem'
              }}
            >
              Bỏ qua
            </Button>
          </div>
        </div>
      )}

      {/* Writing Space Modal */}
      {showWritingSpace && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6"
          style={{
            background: 'rgba(249, 245, 241, 0.98)',
            backdropFilter: 'blur(12px)',
            animation: 'fadeIn 0.5s ease-out'
          }}
        >
          <div
            className="w-full max-w-md space-y-6"
            style={{ animation: 'scaleIn 0.4s ease-out' }}
          >
            {/* Prompt */}
            <div className="text-center space-y-3 px-4">
              <div className="text-4xl mb-3">🌸</div>
              <p style={{
                fontSize: '1.0625rem',
                color: '#4A4A4A',
                fontFamily: 'Lora, serif',
                lineHeight: '1.5'
              }}>
                {currentPrompt}
              </p>
              <p style={{
                fontSize: '0.8125rem',
                color: '#999',
                lineHeight: '1.6'
              }}>
                Viết những gì bạn cảm nhận
              </p>
            </div>

            {/* Writing Area */}
            <div
              className="rounded-3xl p-6 soft-shadow"
              style={{
                background: '#FEFDFB',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.06)'
              }}
            >
              <Textarea
                value={gratitudeText}
                onChange={(e) => setGratitudeText(e.target.value)}
                placeholder="Mình biết ơn vì..."
                className="min-h-[140px] border-0 resize-none focus-visible:ring-0 p-0"
                style={{
                  background: 'transparent',
                  fontSize: '0.9375rem',
                  lineHeight: '1.8',
                  color: '#4A4A4A'
                }}
                autoFocus
                disabled={loading}
              />
            </div>

            {/* Actions */}
            <div className="flex gap-3 px-2">
              <Button
                onClick={() => {
                  setShowWritingSpace(false);
                  setShowLanding(true);
                  setGratitudeText('');
                }}
                className="flex-1 h-12 rounded-xl interactive"
                style={{
                  background: 'transparent',
                  color: '#7A7A7A',
                  border: '1px solid rgba(122, 122, 122, 0.2)'
                }}
                disabled={loading}
              >
                Đóng
              </Button>
              <Button
                onClick={handleSaveGratitude}
                disabled={!gratitudeText.trim() || loading}
                className="flex-1 h-12 rounded-xl soft-shadow interactive"
                style={{
                  background: gratitudeText.trim() ? '#E6DFEF' : '#E9DFD2',
                  color: '#4A4A4A',
                  opacity: gratitudeText.trim() ? 1 : 0.5
                }}
              >
                {loading ? 'Đang lưu...' : 'Lưu lại 🌸'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Affirmation Overlay - Consistent Style */}
      {showAffirmation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center breathing-overlay"
          style={{
            background: 'rgba(249, 245, 241, 0.95)'
          }}
        >
          <div className="text-center space-y-4 px-8 affirmation-enter">
            <div className="text-6xl breathe">🌿</div>
            <p className="affirmation" style={{ fontSize: '1.125rem' }}>
              {currentAffirmation}
            </p>
          </div>
        </div>
      )}

      {/* Tarot CTA Overlay */}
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
                onClick={() => handleCloseAffirmation('tarot')}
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
                onClick={() => handleCloseAffirmation('continue')}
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
          </div>
        </div>
      )}

      {/* Main Content - Landing State */}
      {showLanding && (
        <div className="flex-1 px-6 pt-8 pb-24 overflow-y-auto">
          <div className="space-y-8">
            {/* Header */}
            <div className="text-center space-y-3" style={{ animation: 'fadeIn 0.8s ease-in' }}>
              <h2 style={{
                fontFamily: 'Lora, serif',
                color: '#4A4A4A',
                fontSize: '1.5rem',
                lineHeight: '1.3'
              }}>
                Khoảnh khắc biết ơn 🌸
              </h2>
              <p
                className="affirmation"
                style={{
                  fontSize: '0.9375rem',
                  fontWeight: 400,
                  maxWidth: '300px',
                  margin: '0 auto'
                }}
              >
                Dành vài phút để trân trọng những điều tốt đẹp hôm nay
              </p>
            </div>

            {/* Start Writing CTA Card */}
            <div
              className="rounded-3xl p-8 soft-shadow text-center"
              style={{
                background: '#FEFDFB',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
                animation: 'fadeIn 1s ease-in'
              }}
            >
              <div className="space-y-6">
                <div className="text-6xl breathe">🕯️</div>

                <div className="space-y-2">
                  <h3 style={{
                    fontSize: '1.0625rem',
                    color: '#4A4A4A',
                    fontFamily: 'Lora, serif'
                  }}>
                    Bắt đầu ghi nhật ký biết ơn
                  </h3>
                  <p style={{
                    fontSize: '0.8125rem',
                    color: '#7A7A7A',
                    lineHeight: '1.6',
                    maxWidth: '280px',
                    margin: '0 auto'
                  }}>
                    Honor những khoảnh khắc đẹp, dù là điều rất nhỏ
                  </p>
                </div>

                <div className="space-y-3 pt-2">
                  <Button
                    onClick={handleStartWithPause}
                    className="w-full h-14 rounded-xl soft-shadow button-glow interactive"
                    style={{
                      background: '#E6DFEF',
                      color: '#4A4A4A',
                      fontWeight: 500
                    }}
                  >
                    Bắt đầu với khoảnh khắc yên tĩnh 🌸
                  </Button>

                  <Button
                    onClick={handleStartDirect}
                    className="w-full h-12 rounded-xl interactive"
                    style={{
                      background: 'transparent',
                      color: '#7A7A7A',
                      border: '1px solid rgba(122, 122, 122, 0.2)',
                      fontSize: '0.875rem'
                    }}
                  >
                    Viết ngay
                  </Button>
                </div>
              </div>
            </div>

            {/* Timeline */}
            {!loadingHistory && gratitudeEntries.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 px-1">
                  <span className="text-base">📖</span>
                  <h3 style={{
                    fontFamily: 'Plus Jakarta Sans, sans-serif',
                    color: '#4A4A4A',
                    fontSize: '0.9375rem',
                    fontWeight: 500
                  }}>
                    Những điều đã ghi nhớ
                  </h3>
                </div>

                <div className="space-y-3">
                  {gratitudeEntries.map((entry, index) => (
                    <div
                      key={entry.id || index}
                      className="rounded-2xl p-4 soft-shadow"
                      style={{
                        background: '#F9F5F1',
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.03)',
                        animation: `slideUp 0.4s ease-out ${index * 0.08}s both`,
                        border: '1px solid rgba(249, 245, 241, 0.5)'
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <div className="text-xl mt-0.5">{entry.emoji}</div>
                        <div className="flex-1 space-y-1">
                          <div className="flex items-baseline gap-2">
                            <span style={{
                              fontSize: '0.6875rem',
                              color: '#999',
                              fontWeight: 500
                            }}>
                              {entry.time}
                            </span>
                          </div>
                          <p style={{
                            color: '#4A4A4A',
                            lineHeight: '1.6',
                            fontSize: '0.875rem'
                          }}>
                            {entry.text}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {loadingHistory && (
              <div className="text-center py-8">
                <p style={{ color: '#999', fontSize: '0.875rem' }}>Đang tải...</p>
              </div>
            )}
          </div>
        </div>
      )}

      <BottomNav
        currentTab="reflection"
        onNavigate={onNavigate}
      />

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes scaleIn {
          from { 
            opacity: 0;
            transform: scale(0.96);
          }
          to { 
            opacity: 1;
            transform: scale(1);
          }
        }
        
        @keyframes slideUp {
          from { 
            opacity: 0;
            transform: translateY(10px);
          }
          to { 
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}