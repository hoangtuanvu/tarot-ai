import { useState, useEffect } from 'react';
import { BottomNav } from './BottomNav';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { useJourneyProgress } from './contexts/JourneyContext';
import { Calendar } from 'lucide-react';
import {
  formatUTCTime,
  formatUTCDate,
  getTodayString,
  getTimestamp,
  formatDateRelative
} from '../utils/timezoneUtils';
import { useAnalytics } from '../hooks/useAnalytics';

interface ReflectionScreenProps {
  onNavigate: (screen: string) => void;
}

interface GratitudeEntry {
  id?: string | number;
  text: string;
  emoji: string;
  time: string;
  date?: string;
  sortKey?: number;
  _rawTimestamp?: string;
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
  const { trackEvent } = useAnalytics();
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
      const res = await fetch(`${API_BASE}/api/v1/tarot-ai/gratitude/entries?days=90`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      if (!res.ok) throw new Error('Failed to load entries');

      const data = await res.json();
      const formatted = data.entries.map((entry: any) => ({
        id: entry.id,
        text: entry.gratitude_text,
        emoji: entry.emoji,
        time: formatUTCTime(entry.timestamp),
        date: formatUTCDate(entry.timestamp),
        sortKey: getTimestamp(entry.timestamp),
        _rawTimestamp: entry.timestamp
      }));

      // Sort by sortKey descending (most recent first)
      formatted.sort((a: GratitudeEntry, b: GratitudeEntry) => (b.sortKey || 0) - (a.sortKey || 0));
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
        const entries = JSON.parse(stored);
        // Sort by sortKey descending
        entries.sort((a: GratitudeEntry, b: GratitudeEntry) => (b.sortKey || 0) - (a.sortKey || 0));
        setGratitudeEntries(entries);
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

    trackEvent('gratitude_recorded', {
      text_length: gratitudeText.length,
      timestamp: new Date().toISOString()
    });

    setLoading(true);
    try {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      const isoTimestamp = new Date().toISOString();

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

      let matchedEmoji = '🌸';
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
        timestamp: isoTimestamp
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
          time: formatUTCTime(newEntry.timestamp),
          date: formatUTCDate(newEntry.timestamp),
          sortKey: getTimestamp(newEntry.timestamp),
          _rawTimestamp: newEntry.timestamp
        };

        setGratitudeEntries([formatted, ...gratitudeEntries]);
      } else {
        // Save to local storage - use ISO UTC with formatting utilities
        const formatted: GratitudeEntry = {
          id: Date.now(),
          text: gratitudeText.trim(),
          emoji: matchedEmoji,
          time: formatUTCTime(isoTimestamp),
          date: formatUTCDate(isoTimestamp),
          sortKey: getTimestamp(isoTimestamp),
          _rawTimestamp: isoTimestamp
        };

        const updated = [formatted, ...gratitudeEntries];
        setGratitudeEntries(updated);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      }

      setGratitudeText('');
      setShowWritingSpace(false);

      const randomAffirmation = affirmations[Math.floor(Math.random() * affirmations.length)];
      setCurrentAffirmation(randomAffirmation);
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

  const handleCloseDialog = (open: boolean) => {
    if (!open) {
      setShowWritingSpace(false);
      setShowLanding(true);
      setGratitudeText('');
    }
  };

  // Group entries by date
  const groupedByDate = gratitudeEntries.reduce((acc, entry) => {
    const date = entry.date || getTodayString();
    if (!acc[date]) {
      acc[date] = [];
    }
    acc[date].push(entry);
    return acc;
  }, {} as Record<string, GratitudeEntry[]>);

  const sortedDates = Object.keys(groupedByDate).sort().reverse();
  const today = getTodayString();

  const formatDate = (dateStr: string): string => formatDateRelative(dateStr);

  return (
    <div className="relative flex flex-col min-h-screen page-transition"
      style={{
        background: 'linear-gradient(180deg, #F9F5F1 0%, #ffeae2ff 100%)'
      }}>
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
            <div className="relative flex items-center justify-center" style={{ height: '180px' }}>
              <div
                className="absolute flex items-center justify-center rounded-full"
                style={{
                  width: breathingPhase === 'inhale' ? '140px' : '100px',
                  height: breathingPhase === 'inhale' ? '140px' : '100px',
                  background: 'linear-gradient(135deg, #F9F5F1 0%, #FFBFA8 100%)',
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

            <div className="space-y-2" style={{ animation: 'fadeIn 0.5s ease-in' }}>
              <p
                key={breathingPhase}
                style={{
                  background: 'radial-gradient(circle, rgba(255, 191, 168, 0.4) 0%, rgba(255, 212, 196, 0.2) 100%)',
                  fontSize: '1.25rem',
                  color: '#747474',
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
      <Dialog open={showWritingSpace} onOpenChange={handleCloseDialog}>
        <DialogContent
          className="mx-auto rounded-3xl border-0 p-0 overflow-hidden w-[calc(100%-2rem)] max-w-md"
          style={{
            background: '#FEFDFB',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.06)'
          }}
        >
          <div className="p-6 space-y-6">
            <DialogHeader>
              <div className="flex flex-col items-center space-y-3">
                <div className="text-4xl mb-3">🌸</div>
                <DialogTitle
                  className="text-center"
                  style={{
                    fontSize: '1.5rem',
                    color: '#747474',
                    fontFamily: 'Lora, serif',
                    lineHeight: '1.5'
                  }}
                >
                  {currentPrompt}
                </DialogTitle>
                <DialogDescription
                  className="text-center"
                  style={{
                    fontSize: '1rem',
                    color: '#999',
                    lineHeight: '1.6'
                  }}
                >
                  Viết những gì bạn cảm nhận
                </DialogDescription>
              </div>
            </DialogHeader>

            <div className="space-y-6">
              <div
                className="rounded-3xl p-6 soft-shadow"
                style={{
                  background: '#FEFDFB',
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.06)'
                }}
              >
                <Textarea
                  value={gratitudeText}
                  onChange={(e) => {
                    if (e.target.value.length <= 1000) {
                      setGratitudeText(e.target.value);
                    }
                  }}
                  placeholder="Mình biết ơn vì..."
                  className="min-h-[140px] border-0 resize-none focus-visible:ring-0 p-0"
                  style={{
                    background: 'transparent',
                    fontSize: '1rem',
                    lineHeight: '1.8',
                    color: '#747474'
                  }}
                  autoFocus
                  disabled={loading}
                />

                {/* Character Counter and Clear Button */}
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                  <p style={{ fontSize: '0.75rem', color: '#A89BB9' }}>
                    {gratitudeText.length > 0 ? `${gratitudeText.length}/1000 ký tự` : 'Viết biết ơn của bạn'}
                  </p>
                  <div className="flex items-center gap-2">
                    {gratitudeText.length > 100 && (
                      <p style={{ fontSize: '0.75rem', color: '#C9E5E9', fontWeight: 600 }}>
                        ✓ Tốt
                      </p>
                    )}
                    {gratitudeText.length > 0 && (
                      <button
                        onClick={() => setGratitudeText('')}
                        className="interactive transition-all duration-300"
                        style={{
                          color: '#A89BB9',
                          cursor: 'pointer',
                          background: 'transparent',
                          border: 'none',
                          fontSize: '0.75rem',
                          fontWeight: 500,
                          padding: '2px 6px',
                          textDecoration: 'underline'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.color = '#7A7A7A';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.color = '#A89BB9';
                        }}
                        title="Xóa nội dung"
                      >
                        Xóa
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex gap-3 px-2">
                <Button
                  onClick={() => {
                    setShowWritingSpace(false);
                    setShowLanding(true);
                    setGratitudeText('');
                  }}
                  className="flex-1 h-12 rounded-xl interactive transition-all duration-300"
                  style={{
                    background: 'transparent',
                    color: '#7A7A7A',
                    border: '1px solid rgba(122, 122, 122, 0.2)'
                  }}
                  disabled={loading}
                  onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
                    const el = e.currentTarget as HTMLButtonElement;
                    if (!loading) {
                      el.style.background = '#F9F5F1';
                      el.style.borderColor = 'rgba(122, 122, 122, 0.4)';
                      el.style.color = '#4A4A4A';
                      el.style.transform = 'translateY(-1px)';
                    }
                  }}
                  onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
                    const el = e.currentTarget as HTMLButtonElement;
                    if (!loading) {
                      el.style.background = 'transparent';
                      el.style.borderColor = 'rgba(122, 122, 122, 0.2)';
                      el.style.color = '#7A7A7A';
                      el.style.transform = 'translateY(0)';
                    }
                  }}
                >
                  Đóng
                </Button>
                <Button
                  onClick={handleSaveGratitude}
                  disabled={!gratitudeText.trim() || loading}
                  className="flex-1 h-12 rounded-xl soft-shadow interactive transition-all duration-300"
                  style={{
                    background: gratitudeText.trim() ? '#E6DFEF' : '#E9DFD2',
                    color: '#747474',
                    opacity: gratitudeText.trim() ? 1 : 0.5
                  }}
                  onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
                    const el = e.currentTarget as HTMLButtonElement;
                    if (gratitudeText.trim() && !loading) {
                      el.style.background = '#D9CEDF';
                      el.style.boxShadow = '0 6px 18px rgba(230, 223, 239, 0.4)';
                      el.style.transform = 'translateY(-2px)';
                    }
                  }}
                  onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
                    const el = e.currentTarget as HTMLButtonElement;
                    if (gratitudeText.trim() && !loading) {
                      el.style.background = '#E6DFEF';
                      el.style.boxShadow = '';
                      el.style.transform = 'translateY(0)';
                    }
                  }}
                >
                  {loading ? 'Đang lưu...' : 'Lưu lại 🌸'}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Affirmation Overlay */}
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

            <div className="rounded-3xl p-6 soft-shadow space-y-4" style={{ background: '#FEFDFB', boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)' }}>
              <Button
                onClick={() => handleCloseAffirmation('tarot')}
                className="w-full h-14 rounded-xl soft-shadow button-glow interactive transition-all duration-300"
                style={{
                  background: '#E6DFEF',
                  color: '#747474',
                  fontWeight: 500
                }}
                onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
                  const el = e.currentTarget as HTMLButtonElement;
                  el.style.background = '#D9CEDF';
                  el.style.boxShadow = '0 8px 24px rgba(230, 223, 239, 0.6)';
                  el.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
                  const el = e.currentTarget as HTMLButtonElement;
                  el.style.background = '#E6DFEF';
                  el.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.04)';
                  el.style.transform = 'translateY(0)';
                }}
              >
                Soi chiếu 🔮
              </Button>

              <Button
                onClick={() => handleCloseAffirmation('continue')}
                className="w-full h-12 rounded-xl interactive transition-all duration-300"
                style={{
                  background: 'transparent',
                  color: '#7A7A7A',
                  border: '1px solid rgba(122, 122, 122, 0.2)'
                }}
                onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
                  const el = e.currentTarget as HTMLButtonElement;
                  el.style.background = '#F9F5F1';
                  el.style.borderColor = 'rgba(122, 122, 122, 0.4)';
                  el.style.color = '#4A4A4A';
                  el.style.transform = 'translateY(-1px)';
                }}
                onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
                  const el = e.currentTarget as HTMLButtonElement;
                  el.style.background = 'transparent';
                  el.style.borderColor = 'rgba(122, 122, 122, 0.2)';
                  el.style.color = '#7A7A7A';
                  el.style.transform = 'translateY(0)';
                }}
              >
                Về trang chủ
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      {showLanding && (
        <div className="flex-1 px-6 pt-8 pb-24 overflow-y-auto">
          <div className="space-y-8 fade-in">
            {/* Header */}
            <div className="text-center space-y-2">
              <h2 style={{ fontFamily: 'Lora, serif', color: '#747474', fontSize: '1.5rem' }}>
                Khoảnh khắc biết ơn 🌸
              </h2>
              <p className="affirmation">
                Dành vài phút để trân trọng những điều tốt đẹp
              </p>
            </div>

            {/* CTA Card */}
            <div
              className="rounded-3xl p-8 soft-shadow text-center"
              style={{
                background: '#FEFDFB',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)'
              }}
            >
              <div className="space-y-6">
                <div className="text-6xl breathe">🕯️</div>

                <div className="space-y-2">
                  <h3 style={{
                    fontSize: '1.125rem',
                    color: '#4A4A4A',
                    fontFamily: 'Lora, serif'
                  }}>
                    Bắt đầu ghi nhật ký biết ơn
                  </h3>
                  <p style={{
                    fontSize: '0.875rem',
                    color: '#999999',
                    lineHeight: '1.6',
                    maxWidth: '280px',
                    margin: '0 auto'
                  }}>
                    Tôn vinh những khoảnh khắc đẹp, dù là điều rất nhỏ
                  </p>
                </div>

                <div className="space-y-3 pt-2">
                  <Button
                    onClick={handleStartWithPause}
                    className="w-full h-14 rounded-xl soft-shadow button-glow interactive transition-all duration-300"
                    style={{
                      background: '#E6DFEF',
                      color: '#747474',
                      fontWeight: 500
                    }}
                    onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
                      const el = e.currentTarget as HTMLButtonElement;
                      el.style.background = '#D9CEDF';
                      el.style.boxShadow = '0 8px 24px rgba(230, 223, 239, 0.6)';
                      el.style.transform = 'translateY(-2px)';
                    }}
                    onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
                      const el = e.currentTarget as HTMLButtonElement;
                      el.style.background = '#E6DFEF';
                      el.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.04)';
                      el.style.transform = 'translateY(0)';
                    }}
                  >
                    Bắt đầu với khoảnh khắc yên tĩnh 🌸
                  </Button>

                  <Button
                    onClick={handleStartDirect}
                    className="w-full h-12 rounded-xl interactive transition-all duration-300"
                    style={{
                      background: 'transparent',
                      color: '#7A7A7A',
                      border: '1px solid rgba(122, 122, 122, 0.2)',
                      fontSize: '0.875rem'
                    }}
                    onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
                      const el = e.currentTarget as HTMLButtonElement;
                      el.style.background = '#F9F5F1';
                      el.style.borderColor = 'rgba(122, 122, 122, 0.4)';
                      el.style.color = '#4A4A4A';
                      el.style.transform = 'translateY(-1px)';
                    }}
                    onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
                      const el = e.currentTarget as HTMLButtonElement;
                      el.style.background = 'transparent';
                      el.style.borderColor = 'rgba(122, 122, 122, 0.2)';
                      el.style.color = '#7A7A7A';
                      el.style.transform = 'translateY(0)';
                    }}
                  >
                    Viết ngay
                  </Button>
                </div>
              </div>
            </div>

            {/* History Timeline */}
            <div className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2 px-1">
                  <span className="text-base">📖</span>
                  <h4 style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', color: 'rgb(74, 74, 74)', fontSize: '0.9375rem', fontWeight: 500 }}>
                    Những điều đã ghi nhớ
                  </h4>
                </div>
                {!loadingHistory && (
                  <span style={{
                    fontSize: '0.875rem',
                    color: '#7A7A7A',
                    padding: '4px 12px',
                    background: '#FBE7D5',
                    borderRadius: '8px'
                  }}>
                    {gratitudeEntries.filter(e => e.date === today).length} điều
                  </span>
                )}
              </div>

              {loadingHistory ? (
                <div className="text-center py-8">
                  <p style={{ color: '#7A7A7A' }}>Đang tải...</p>
                </div>
              ) : sortedDates.length === 0 ? (
                <div className="text-center py-8">
                  <p style={{ color: '#7A7A7A', fontSize: '0.875rem' }}>
                    Chưa có điều biết ơn nào ghi nhận
                  </p>
                </div>
              ) : (
                <div className="space-y-6 relative">
                  {/* Timeline line */}
                  <div
                    className="absolute left-6 top-6 bottom-0 w-0.5"
                    style={{ background: '#E0D9D0' }}
                  />

                  {sortedDates.map((date, dateIndex) => {
                    const dateEntries = groupedByDate[date];
                    const isToday = date === today;

                    return (
                      <div key={date}>
                        {/* Date Header */}
                        <div className="flex items-center gap-4 mb-4">
                          <div
                            className="flex items-center justify-center flex-shrink-0"
                            style={{
                              width: '40px',
                              height: '40px',
                              background: isToday ? '#FBE7D5' : '#FFFFFF',
                              border: `2.5px solid ${isToday ? '#747474' : '#E0D9D0'}`,
                              borderRadius: '50%'
                            }}
                          >
                            <Calendar
                              className="w-4 h-4"
                              style={{ color: isToday ? '#747474' : '#7A7A7A' }}
                            />
                          </div>
                          <div>
                            <h4
                              style={{
                                fontSize: '0.95rem',
                                color: '#747474',
                                fontWeight: 600,
                                fontFamily: 'Plus Jakarta Sans, sans-serif'
                              }}
                            >
                              {formatDate(date)}
                            </h4>
                          </div>
                        </div>

                        {/* Entries for this date */}
                        <div className="pl-20 space-y-3">
                          {dateEntries
                            .sort((a, b) => (b.sortKey || 0) - (a.sortKey || 0))
                            .map((entry, index) => (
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
                                  <div className="text-3xl flex-shrink-0">{entry.emoji}</div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between mb-2">
                                      <span style={{
                                        color: '#747474',
                                        fontWeight: 500,
                                        fontSize: '0.875rem',
                                        fontFamily: 'DM Sans, sans-serif'
                                      }}>
                                        Biết ơn
                                      </span>
                                      <span style={{
                                        fontSize: '0.75rem',
                                        color: '#7A7A7A'
                                      }}>
                                        {entry.time}
                                      </span>
                                    </div>
                                    <p style={{
                                      fontSize: '0.875rem',
                                      color: '#7A7A7A',
                                      lineHeight: '1.6',
                                      wordBreak: 'break-word'
                                    }}>
                                      {entry.text}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Affirmation */}
            <div className="affirmation text-center py-4">
              Mỗi khoảnh khắc biết ơn là một bước chữa lành 🌿
            </div>
          </div>
        </div>
      )}

      <BottomNav currentTab="reflection" onNavigate={onNavigate} />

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