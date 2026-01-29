import React, { useState, useEffect } from 'react';
import { BottomNav } from './BottomNav';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Textarea } from './ui/textarea';
import { Button } from './ui/button';
import { useJourneyProgress } from './contexts/JourneyContext';
import { Calendar } from 'lucide-react';
import {
formatUTCTime,
formatUTCDate,
getLocalDateString,
getTodayString,
getTimestamp,
formatDateRelative
} from '../utils/timezoneUtils';
import { useAnalytics } from '../hooks/useAnalytics';
import { useTranslation } from 'react-i18next';
import { AccountMenu } from './AccountMenu';
import { useAuth } from '../hooks/useAuth';
import { GoogleLoginScreen } from './GoogleLoginScreen';
import { FeedbackDialog } from './FeedbackDialog';

interface JournalScreenProps {
onNavigate: (screen: string) => void;
}

interface EmotionEntry {
id?: number;
emoji: string;
label: string;
time: string;
date?: string;
note?: string;
sortKey?: number;
}

// Updated emotions array - now uses translation keys
const emotionEmojis = [
{ emoji: '😇', id: 'peaceful', color: '#FFD6E0' },
{ emoji: '😍', id: 'happy', color: '#D4C5E8' },
{ emoji: '😔', id: 'sad', color: '#A8B8D8' },
{ emoji: '😰', id: 'anxious', color: '#E8D4BA' },
{ emoji: '😠', id: 'angry', color: '#FFB8A8' },
{ emoji: '🥺', id: 'fragile', color: '#E8D4F0' },
{ emoji: '🤯', id: 'overwhelmed', color: '#D8C8E8' },
{ emoji: '😖', id: 'stressed', color: '#E89B8F' },
{ emoji: '💭', id: 'reflective', color: '#A8E6E3' },
{ emoji: '🤔', id: 'confused', color: '#D9C8B8' },
{ emoji: '💪', id: 'strong', color: '#7A9D7A' },
{ emoji: '🌸', id: 'serene', color: '#C8E6C9' },
];

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:6868';
const STORAGE_KEY = 'journal_entries_local';
const AUTH_TOKEN_KEY = 'auth_token';

export function JournalScreen({ onNavigate }: JournalScreenProps) {
const { updateStep } = useJourneyProgress();
const { t } = useTranslation(['journal', 'common']);
const [selectedEmotion, setSelectedEmotion] = useState<{ emoji: string; label: string } | null>(null);
const [emotionNote, setEmotionNote] = useState('');
const [showAffirmation, setShowAffirmation] = useState(false);
const [showTarotCTA, setShowTarotCTA] = useState(false);
const [emotionHistory, setEmotionHistory] = useState<EmotionEntry[]>([]);
const [bounceEmoji, setBounceEmoji] = useState<string | null>(null);
const [loading, setLoading] = useState(false);
const [loadingHistory, setLoadingHistory] = useState(true);
const [isAuthenticated, setIsAuthenticated] = useState(false);
const [showLoginScreen, setShowLoginScreen] = useState(false);
const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false);
const { trackEvent } = useAnalytics();
const { isLoggedIn, userData, logout, backup } = useAuth();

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
      time: formatUTCTime(entry.timestamp),
      date: formatUTCDate(entry.timestamp),
      note: entry.note,
      sortKey: getTimestamp(entry.timestamp)
    }));

    console.log('Loaded journal entries from backend:', data.entries);
    console.log('Loaded journal entries from backend:', formatted);

    // Sort by sortKey descending (most recent first)
    formatted.sort((a: EmotionEntry, b: EmotionEntry) => (b.sortKey || 0) - (a.sortKey || 0));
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
      const entries = JSON.parse(stored);
      // Sort by sortKey descending
      entries.sort((a: EmotionEntry, b: EmotionEntry) => (b.sortKey || 0) - (a.sortKey || 0));
      setEmotionHistory(entries);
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
        time: formatUTCTime(newEntry.timestamp),
        date: formatUTCDate(newEntry.timestamp),
        note: newEntry.note,
        sortKey: getTimestamp(newEntry.timestamp)
      };

      setEmotionHistory([formatted, ...emotionHistory]);
    } else {
      // Save to local storage
      const now = new Date();
      const localEntry: EmotionEntry = {
        id: Date.now(),
        emoji: entry.emoji,
        label: entry.emotion_label,
        time: now.toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit'
        }),
        date: getLocalDateString(now),
        note: entry.note || undefined,
        sortKey: now.getTime()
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

    // Track event
    trackEvent('emotion_recorded', {
      emotion: selectedEmotion?.label,
      has_note: !!emotionNote.trim(),
      timestamp: new Date().toISOString()
    });
  } catch (e) {
    console.error('Error saving entry:', e);
    alert(t('journal:messages.loadingError'));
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
        time: formatUTCTime(newEntry.timestamp),
        date: formatUTCDate(newEntry.timestamp),
        sortKey: getTimestamp(newEntry.timestamp)
      };

      setEmotionHistory([formatted, ...emotionHistory]);
    } else {
      // Save to local storage
      const now = new Date();
      const localEntry: EmotionEntry = {
        id: Date.now(),
        emoji: entry.emoji,
        label: entry.emotion_label,
        time: now.toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit'
        }),
        date: getLocalDateString(now),
        sortKey: now.getTime()
      };

      const updated = [localEntry, ...emotionHistory];
      setEmotionHistory(updated);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    }

    setSelectedEmotion(null);
    setEmotionNote('');

    // Mark journey step as complete
    updateStep('feel', true);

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

// Group entries by date
const groupedByDate = emotionHistory.reduce((acc, entry) => {
  const date = entry.date || getTodayString();
  if (!acc[date]) {
    acc[date] = [];
  }
  acc[date].push(entry);
  return acc;
}, {} as Record<string, EmotionEntry[]>);

const sortedDates = Object.keys(groupedByDate).sort().reverse();
const today = getTodayString();

const formatDate = (dateStr: string): string => formatDateRelative(dateStr);

return (
  <div className="relative flex flex-col min-h-screen page-transition" style={{ background: 'linear-gradient(180deg, #F9F5F1 0%, #EDE8E3 50%, #E8E3E0 100%)' }}>
    {/* Login Modal */}
    {showLoginScreen && (
      <div className="fixed inset-0 z-50">
        <GoogleLoginScreen
          onLoginSuccess={() => {
            setShowLoginScreen(false);
            window.location.reload();
          }}
          onCancel={() => setShowLoginScreen(false)}
        />
      </div>
    )}

    {/* Account Menu - Top Right */}
    <div className="absolute top-4 right-4 z-20">
      <AccountMenu
        isLoggedIn={isLoggedIn}
        userData={userData}
        onLogin={() => setShowLoginScreen(true)}
        onLogout={logout}
        onBackup={backup}
        onFeedback={() => setFeedbackDialogOpen(true)}
        variant="light"
      />
    </div>

    {/* Affirmation Overlay */}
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
            {t('journal:affirmations.afterSave')}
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
              {t('journal:affirmations.tarotPrompt')}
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
                color: '#747474',
                fontWeight: 500
              }}
            >
              {t('journal:buttons.tarot')}
            </Button>

            <Button
              onClick={handleGoToHome}
              className="w-full h-12 rounded-xl interactive"
              style={{
                background: 'transparent',
                color: '#7A7A7A',
                border: '1px solid rgba(122, 122, 122, 0.2)',
                fontSize: '0.875rem'
              }}
            >
              {t('journal:buttons.home')}
            </Button>
          </div>

          <div className="text-center">
            <p style={{
              fontSize: '0.75rem',
              color: '#7A7A7A',
              lineHeight: '1.6'
            }}>
              {t('journal:affirmations.tarotDescription')}
            </p>
          </div>
        </div>
      </div>
    )}

    {/* Main Content */}
    <div className="flex-1 px-6 pt-8 pb-24 overflow-y-auto">
      <div className="space-y-8 fade-in">
        {/* Header */}
        <div className="text-center space-y-2">
          <h2 style={{ fontFamily: 'Lora, serif', color: '#747474', fontSize: '1.5rem' }}>
            {t('journal:title')}
          </h2>
          <p className="affirmation">
            {t('journal:prompt')}
          </p>
        </div>

        {/* Emotion Grid */}
        <div
          className="rounded-3xl p-6 soft-shadow"
          style={{
            background: '#FEFDFB',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)'
          }}
        >
          <div className="grid grid-cols-3 gap-4">
            {emotionEmojis.map((emotion) => (
              <button
                key={emotion.id}
                onClick={() => handleEmojiClick({ 
                  emoji: emotion.emoji, 
                  label: t(`journal:emotions.${emotion.id}`)
                })}
                disabled={loading}
                className="flex flex-col items-center justify-center p-4 rounded-2xl card-hover interactive disabled:opacity-50"
                style={{
                  background: '#F9F5F1',
                  transition: 'all 200ms ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'scale(1.05)';
                  e.currentTarget.style.boxShadow = `0 8px 24px ${emotion.color}80`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                  e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.05)';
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
                  {t(`journal:emotions.${emotion.id}`)}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* History Timeline */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h4 style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', color: '#4A4A4A', fontWeight: 600 }}>
              {t('common:timezone.today')}
            </h4>
            {!loadingHistory && (
              <span style={{
                fontSize: '0.875rem',
                color: '#7A7A7A',
                padding: '4px 12px',
                background: '#FBE7D5',
                borderRadius: '8px'
              }}>
                {emotionHistory.filter(e => e.date === today).length} {t('journal:history.emotionCount')}
              </span>
            )}
          </div>

          {loadingHistory ? (
            <div className="text-center py-8">
              <p style={{ color: '#7A7A7A' }}>{t('journal:messages.loading')}</p>
            </div>
          ) : sortedDates.length === 0 ? (
            <div className="text-center py-8">
              <p style={{ color: '#7A7A7A', fontSize: '0.875rem' }}>
                {t('journal:history.empty')}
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
                          background: isToday ? '#C9E5E9' : '#FFFFFF',
                          border: `2.5px solid ${isToday ? '#7A7A7A' : '#E0D9D0'}`,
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
                            className="rounded-2xl p-4 soft-shadow fade-in"
                            style={{
                              background: '#F9F5F1',
                              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)',
                              animationDelay: `${index * 0.1}s`,
                              border: '1px solid rgba(233, 223, 210, 0.5)'
                            }}
                          >
                            <div className="flex items-start gap-3">
                              <div className="text-3xl flex-shrink-0">{entry.emoji}</div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between mb-1">
                                  <span style={{
                                    color: '#747474',
                                    fontWeight: 500,
                                    fontSize: '0.875rem',
                                    fontFamily: 'DM Sans, sans-serif'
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
                                    lineHeight: '1.5',
                                    wordBreak: 'break-word'
                                  }}>
                                    {entry.note}
                                  </p>
                                )}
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
          {t('journal:affirmations.general')}
        </div>
      </div>
    </div>

    {/* Note Modal Dialog */}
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
                  color: '#747474',
                  fontSize: '1.5rem'
                }}
              >
                {selectedEmotion?.label}
              </DialogTitle>
              <DialogDescription className="sr-only">
                {t('journal:modal.placeholder')}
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
                placeholder={t('journal:modal.placeholder')}
                disabled={loading}
                className="min-h-[100px] border-0 resize-none focus-visible:ring-0 p-0 disabled:opacity-50"
                style={{
                  background: 'transparent',
                  fontSize: '1rem',
                  lineHeight: '1.7',
                  color: '#747474'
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
                  border: '1px solid rgba(122, 122, 122, 0.2)',
                  fontSize: '0.875rem'
                }}
              >
                {t('journal:modal.skip')}
              </Button>
              <Button
                onClick={handleSave}
                disabled={loading}
                className="flex-1 h-12 rounded-xl soft-shadow disabled:opacity-50"
                style={{
                  background: '#E6DFEF',
                  color: '#747474'
                }}
              >
                {loading ? t('journal:modal.saving') : t('journal:modal.save')}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>

    {/* Feedback Dialog */}
    <FeedbackDialog
      open={feedbackDialogOpen}
      onOpenChange={setFeedbackDialogOpen}
      context={{ screen: 'journal' }}
    />

    <BottomNav currentScreen="journal" onNavigate={onNavigate} />
  </div>
);
}