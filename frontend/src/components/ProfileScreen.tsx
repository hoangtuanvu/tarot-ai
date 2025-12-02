import React, { useState, useEffect } from 'react';
import { BottomNav } from './BottomNav';
import { GoogleLoginScreen } from './GoogleLoginScreen';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { AchievementBadge } from './AchievementBadge';
import { MoodInsights } from './MoodInsights';
import { Calendar, Download, LogOut, User, TrendingUp, Sparkles, LogIn, ChevronDown, Share2 } from 'lucide-react';
import { MarkdownContent } from './MarkdownContent';
import { ChevronRight, MessageCircle } from 'lucide-react';
import {
  formatUTCTime,
  formatUTCDate,
  getTodayString,
  getTimestamp,
  formatDateRelative,
} from '../utils/timezoneUtils';
import { useAnalytics } from '../hooks/useAnalytics';
import { FeedbackDialog } from './FeedbackDialog';
import { ShareDialog } from './ShareDialog';
import { LanguageSwitcher } from './LanguageSwitcher';
import { useTranslation } from 'react-i18next';
import { useShareDialogI18n } from '../hooks/useShareDialogI18n';

interface ProfileScreenProps {
  onNavigate: (screen: string) => void;
}

interface UserData {
  name: string;
  email: string;
  avatar: string;
}

interface JournalEntry {
  id?: string | number;
  type: 'emotion' | 'tarot' | 'gratitude';
  emoji: string;
  summary: string;
  timestamp: string;
  date: string;
  fullText?: string;
  rawData?: any;
  sortKey?: number;
}

interface TarotCard {
  position: string;
  name: string;
  meaning: string;
  reversed: boolean;
  imageUrl?: string;
  healingMessage?: string;
}

interface TarotReading {
  id: string | number;
  question: string;
  spread: string;
  spreadName: string;
  date: string;
  timestamp: string;
  cards: TarotCard[];
  readingText?: string;
  recommendations?: string[];
  cautions?: string[];
  energyAlignment?: string;
}

const AUTH_TOKEN_KEY = 'auth_token';
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:6868';

export function ProfileScreen({ onNavigate }: ProfileScreenProps) {
  const { trackEvent } = useAnalytics();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [showLoginScreen, setShowLoginScreen] = useState(false);
  const [selectedTab, setSelectedTab] = useState('timeline');
  const [allEntries, setAllEntries] = useState<JournalEntry[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [showReadingModal, setShowReadingModal] = useState(false);
  const [selectedReading, setSelectedReading] = useState<TarotReading | null>(null);
  const [loadingReadingDetail, setLoadingReadingDetail] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<'emotion' | 'tarot' | 'gratitude' | null>(null);
  const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const formatDate = (dateStr: string): string => formatDateRelative(dateStr);
  const today = getTodayString();
  const { t } = useTranslation(['profile', 'feedback', 'googleLogin', 'shareDialog', 'common']);
  const shareI18n = useShareDialogI18n();

  // Load user data and entries on mount
  useEffect(() => {
    const storedUserData = localStorage.getItem('user_data');
    const storedToken = localStorage.getItem(AUTH_TOKEN_KEY);

    if (storedUserData && storedToken) {
      try {
        setUserData(JSON.parse(storedUserData));
        setIsLoggedIn(true);
      } catch (e) {
        console.error('Error parsing user data:', e);
        setIsLoggedIn(false);
      }
    } else {
      setIsLoggedIn(false);
    }
  }, []);

  // Validate token and set auth state
  useEffect(() => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      // Validate token before using it
      validateAndSetAuth(token);
    } else {
      setIsLoggedIn(false);
    }
  }, []);

  const validateAndSetAuth = async (token: string) => {
    try {
      // Try a simple authenticated request to validate token
      const res = await fetch(`${API_BASE}/api/v1/tarot-ai/journal/entries?days=1`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.status === 401) {
        // Token expired or invalid
        handleExpiredToken();
      } else if (res.ok) {
        setIsLoggedIn(true);
        const userData = localStorage.getItem('user_data');
        if (userData) {
          setUserData(JSON.parse(userData));
        }
      }
    } catch (e) {
      console.error('Error validating token:', e);
      handleExpiredToken();
    }
  };

  const handleExpiredToken = () => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem('user_data');
    setUserData(null);
    setIsLoggedIn(false);
    setAllEntries([]);
    // Optionally show a message
    alert(t('profile:messages.session_expired'));
  };

  // Load entries after auth state is determined
  useEffect(() => {
    if (isLoggedIn) {
      loadAllEntries();
    }
  }, [isLoggedIn]);

  const loadAllEntries = async () => {
    setLoadingEntries(true);
    const token = localStorage.getItem(AUTH_TOKEN_KEY);

    try {
      if (token && isLoggedIn) {
        const [emotionRes, readingsRes, gratitudeRes] = await Promise.all([
          fetch(`${API_BASE}/api/v1/tarot-ai/journal/entries?days=90`, {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
          fetch(`${API_BASE}/api/v1/tarot-ai/readings/entries?days=90`, {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
          fetch(`${API_BASE}/api/v1/tarot-ai/gratitude/entries?days=90`, {
            headers: { 'Authorization': `Bearer ${token}` }
          })
        ]);

        // Check if any request returned 401 (token expired)
        if ([emotionRes, readingsRes, gratitudeRes].some((res: any) => res.status === 401)) {
          handleExpiredToken();
          return;
        }

        const entries: JournalEntry[] = [];

        // Process emotions
        if (emotionRes.ok) {
          const emotionData = await emotionRes.json();
          if (emotionData.entries) {
            entries.push(...emotionData.entries.map((e: any) => ({
              id: e.id,
              type: 'emotion' as const,
              emoji: e.emoji,
              summary: e.emotion_label,
              fullText: e.note,
              timestamp: formatUTCTime(e.timestamp),
              date: formatUTCDate(e.timestamp),
              sortKey: getTimestamp(e.timestamp)
            })));
          }
        }

        // Process tarot readings
        if (readingsRes.ok) {
          const readingsData = await readingsRes.json();
          if (readingsData.entries) {
            entries.push(...readingsData.entries.map((r: any) => ({
              id: r.id,
              type: 'tarot' as const,
              emoji: '🔮',
              summary: r.question || r.spread,
              fullText: r.reading_text,
              timestamp: formatUTCTime(r.created_at),
              date: formatUTCDate(r.created_at),
              rawData: r,
              sortKey: getTimestamp(r.created_at)
            })));
          }
        }

        // Process gratitude
        if (gratitudeRes.ok) {
          const gratitudeData = await gratitudeRes.json();
          if (gratitudeData.entries) {
            entries.push(...gratitudeData.entries.map((g: any) => ({
              id: g.id,
              type: 'gratitude' as const,
              emoji: g.emoji || '🌸',
              summary: g.gratitude_text,
              fullText: g.gratitude_text,
              timestamp: formatUTCTime(g.timestamp),
              date: formatUTCDate(g.timestamp),
              sortKey: getTimestamp(g.timestamp)
            })));
          }
        }

        // Sort by sortKey descending
        entries.sort((a, b) => (b.sortKey || 0) - (a.sortKey || 0));
        setAllEntries(entries);
      }
    } catch (e) {
      console.error('Error loading entries:', e);
    } finally {
      setLoadingEntries(false);
    }
  };

  const handleCreateShareLink = async (readingId: number) => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);

    try {
      const res = await fetch(`${API_BASE}/api/v1/tarot-ai/readings/${readingId}/share`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!res.ok) throw new Error('Failed to create share link');

      const data = await res.json();

      // Open share dialog instead of alert
      setShareUrl(data.share_url);
      setShareDialogOpen(true);

      trackEvent('reading_share_link_created', {
        reading_id: readingId,
        share_url: data.share_url,
        timestamp: new Date().toISOString()
      });
    } catch (e) {
      console.error('Error creating share link:', e);
      alert('Lỗi khi tạo liên kết chia sẻ');
    }
  };

  // Fetch detailed reading with cards
  const loadReadingDetails = async (readingId: number, rawData: any) => {
    setLoadingReadingDetail(true);
    try {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);

      const res = await fetch(`${API_BASE}/api/v1/tarot-ai/readings/${readingId}/summary`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        const readingSummary = await res.json();

        // Parse the reading_text...
        const readingTextLines = readingSummary.reading_text?.split('\n') || [];
        let recommendations: string[] = [];
        let cautions: string[] = [];
        let energyAlignment = '';
        let inRecommendations = false;
        let inCautions = false;

        readingTextLines.forEach((line: string) => {
          if (line.includes('Recommendations:') || line.includes('Khuyến nghị:')) {
            inRecommendations = true;
            inCautions = false;
          } else if (line.includes('Cautions:') || line.includes('Lưu ý:')) {
            inRecommendations = false;
            inCautions = true;
          } else if (line.includes('Energy Alignment:') || line.includes('Năng lượng:')) {
            inRecommendations = false;
            inCautions = false;
            energyAlignment = '';
          } else if (inRecommendations && line.trim().startsWith('-')) {
            recommendations.push(line.trim().substring(1).trim());
          } else if (inCautions && line.trim().startsWith('-')) {
            cautions.push(line.trim().substring(1).trim());
          } else if (!inRecommendations && !inCautions && line.trim() && energyAlignment === '') {
            energyAlignment = line.trim();
          }
        });

        const cards: TarotCard[] = readingSummary.cards.map((readingCard: any) => ({
          position: readingCard.position,
          name: readingCard.card?.name || 'Unknown',
          meaning: readingCard.content,
          reversed: readingCard.reversed,
          imageUrl: readingCard.card?.image_url ? (readingCard.card.image_url.startsWith('/') ? readingCard.card.image_url : `/${readingCard.card.image_url}`) : undefined,
          healingMessage: 'Đón nhận thông điệp này một cách nhẹ nhàng.',
        }));

        const tarotReading: TarotReading = {
          id: readingSummary.id,
          question: readingSummary.question || 'No question',
          spread: readingSummary.spread,
          spreadName: readingSummary.spread,
          date: formatUTCDate(readingSummary.created_at),
          timestamp: formatUTCTime(readingSummary.created_at),
          cards: cards,
          readingText: readingSummary.reading_text,
          recommendations,
          cautions,
          energyAlignment
        };

        setSelectedReading(tarotReading);
      } else {
        const tarotReading = generateReadingFromRawData(rawData);
        setSelectedReading(tarotReading);
      }
    } catch (e) {
      console.error('Error loading reading details:', e);
      const tarotReading = generateReadingFromRawData(rawData);
      setSelectedReading(tarotReading);
    } finally {
      setLoadingReadingDetail(false);
    }
  };

  // Generate mock cards based on spread type
  const generateMockCards = (spread: string): TarotCard[] => {
    const spreadMap: Record<string, TarotCard[]> = {
      'three-card': [
        { position: 'Hiện tại', name: 'The Magician', meaning: 'Manifestation, resourcefulness, power', reversed: false },
        { position: 'Thử thách', name: 'The Tower', meaning: 'Sudden change, upheaval, revelation', reversed: false },
        { position: 'Hướng đi', name: 'The Star', meaning: 'Hope, inspiration, renewed sense of purpose', reversed: false }
      ],
      'five-card': [
        { position: 'Quá khứ', name: 'The Fool', meaning: 'New beginnings, taking risks', reversed: false },
        { position: 'Hiện tại', name: 'The Magician', meaning: 'Manifestation, resourcefulness', reversed: false },
        { position: 'Tương lai', name: 'The Star', meaning: 'Hope, inspiration', reversed: false },
        { position: 'Nguyên nhân', name: 'The Hermit', meaning: 'Introspection, inner wisdom', reversed: false },
        { position: 'Giải pháp', name: 'The Sun', meaning: 'Success, vitality, joy', reversed: false }
      ]
    };

    return spreadMap[spread] || spreadMap['three-card'];
  };

  // Generate reading from raw database data
  const generateReadingFromRawData = (rawData: any): TarotReading => {
    return {
      id: rawData.id,
      question: rawData.question || 'No question recorded',
      spread: rawData.spread,
      spreadName: rawData.spread,
      date: formatUTCDate(rawData.created_at),
      timestamp: formatUTCTime(rawData.created_at),
      cards: generateMockCards(rawData.spread),
      readingText: rawData.reading_text,
      recommendations: [],
      cautions: [],
      energyAlignment: ''
    };
  };

  const getTotalByType = (type: string) => {
    if (type === 'all') return allEntries.length;
    return allEntries.filter(e => e.type === type).length;
  };

  const handleBackup = () => {
    const userData = localStorage.getItem('user_data');
    const token = localStorage.getItem(AUTH_TOKEN_KEY);

    if (!userData) {
      alert(t('profile:messages.no_backup'));
      return;
    }

    try {
      const backupData = {
        user: JSON.parse(userData),
        entries: allEntries,
        timestamp: new Date().toISOString()
      };

      const dataStr = JSON.stringify(backupData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `tarot-ai-backup-${new Date().getTime()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      alert(t('profile:messages.backup_success'));
    } catch (e) {
      console.error('Backup error:', e);
      alert(t('profile:messages.backup_error'));
    }
  };

  const handleLogin = () => {
    setShowAccountMenu(false);
    setShowLoginScreen(true);
  };

  const handleLoginSuccess = (user: UserData & { token?: string }) => {
    console.log('Login success, setting user:', user);

    // Store user data first
    localStorage.setItem('user_data', JSON.stringify({
      name: user.name,
      email: user.email,
      avatar: user.avatar
    }));

    // Store token
    if (user.token) {
      localStorage.setItem(AUTH_TOKEN_KEY, user.token);
    }

    // Update state
    setUserData(user);
    setIsLoggedIn(true);
    setShowLoginScreen(false);

    // Load entries after login
    loadAllEntries();
  };

  const handleCancelLogin = () => {
    setShowLoginScreen(false);
  };

  const handleLogout = async () => {
    if (!confirm(t('profile:messages.confirm_logout'))) return;

    setIsLoggingOut(true);

    // get token to notify backend (if any)
    const token = localStorage.getItem(AUTH_TOKEN_KEY);

    // clear local state immediately so UI updates
    localStorage.removeItem('user_data');
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setUserData(null);
    setIsLoggedIn(false);
    setAllEntries([]);
    setShowAccountMenu(false);

    // fire-and-forget API call (won't block UI)
    if (token) {
      fetch(`${API_BASE}/api/v1/tarot-ai/auth/signout`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })
        .then(res => console.log('Signout response', res.status))
        .catch(err => console.warn('Signout API error (non-critical):', err));
    }

    // small UX delay to show spinner then stop
    setTimeout(() => setIsLoggingOut(false), 400);

    // optional: force full reload so any other module re-checks auth
    // window.location.reload();
  };

  const handleResetOnboarding = () => {
      if (confirm(t('profile:messages.confirm_reset'))) {
      localStorage.removeItem('onboarding_complete');
      localStorage.removeItem('user_data');
      localStorage.removeItem(AUTH_TOKEN_KEY);
      window.location.reload();
    }
  };

  const getEntryColor = (type: 'emotion' | 'tarot' | 'gratitude') => {
    switch (type) {
      case 'emotion':
        return 'linear-gradient(180deg, #F9F5F1 0%, #EDE8E3 50%, #E8E3E0 100%)';
      case 'tarot':
        return 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)';
      case 'gratitude':
        return 'linear-gradient(180deg, #F9F5F1 0%, #ffeae2ff 100%)';
      default:
        return '#F9F5F1';
    }
  };

  const getTypeLabel = (type: 'emotion' | 'tarot' | 'gratitude') => {
    switch (type) {
      case 'emotion':
        return t('profile:loggedIn.stats.emotion');
      case 'tarot':
        return t('profile:loggedIn.stats.tarot');
      case 'gratitude':
        return t('profile:loggedIn.stats.gratitude');
      default:
        return '';
    }
  };

  const handleReadingClick = (entry: JournalEntry) => {
    if (entry.type === 'tarot' && entry.rawData) {
      loadReadingDetails(entry.id as number, entry.rawData);
      setShowReadingModal(true);

      // Track event
      trackEvent('reading_opened', {
        reading_id: entry.id,
        type: entry.type,
        timestamp: new Date().toISOString()
      });
    }
  };

  const getFilteredEntries = () => {
    if (!selectedFilter) return allEntries;
    return allEntries.filter(e => e.type === selectedFilter);
  };

  // Calculate achievements based on actual data
  const calculateAchievements = () => {
    const emotionCount = allEntries.filter(e => e.type === 'emotion').length;
    const tarotCount = allEntries.filter(e => e.type === 'tarot').length;
    const gratitudeCount = allEntries.filter(e => e.type === 'gratitude').length;
    const totalCount = allEntries.length;

    // Calculate consecutive days (simplified - counts unique dates)
    const uniqueDates = new Set(allEntries.map(e => e.date)).size;

    return {
      streak_7: emotionCount >= 7,
      streak_30: emotionCount >= 30,
      streak_100: emotionCount >= 100,
      first_journal: emotionCount >= 1,
      first_tarot: tarotCount >= 1,
      tarot_50: tarotCount >= 50,
      gratitude_100: gratitudeCount >= 100,
      emotion_explorer: emotionCount >= 50,
      emotions_all: emotionCount >= 10 && tarotCount >= 1 && gratitudeCount >= 1,
      gratitude_master: gratitudeCount >= 50,
      week_warrior: uniqueDates >= 5,
      mindful_soul: totalCount >= 100,
    };
  };

  return (
    <div className="relative flex flex-col min-h-screen page-transition" style={{ background: '#F9F5F1' }}>
      {/* GOOGLE LOGIN MODAL - Full Screen Overlay */}
      {showLoginScreen && (
        <div className="fixed inset-0 z-50">
          <GoogleLoginScreen
            onLoginSuccess={handleLoginSuccess}
            onCancel={handleCancelLogin}
          />
        </div>
      )}

      {/* Tarot Reading Modal */}
      <Dialog open={showReadingModal} onOpenChange={setShowReadingModal}>
        <DialogContent
          className="max-w-md max-h-[85vh] overflow-y-auto"
          style={{
            background: '#F9F5F1',
            border: 'none',
            borderRadius: '24px',
            padding: 0
          }}
        >
          {loadingReadingDetail ? (
            <div className="p-6 text-center">
              <p style={{ color: '#7A7A7A' }}>{t('profile:messages.loading')}</p>
            </div>
          ) : selectedReading ? (
            <div className="p-6 space-y-6">
              {/* Header */}
              <DialogHeader>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2 flex-1">
                      <Sparkles className="w-5 h-5" style={{ color: '#8B7AA8' }} />
                      <DialogTitle
                        style={{
                          fontFamily: 'Cormorant Garamond, serif',
                          color: '#2D2438',
                          fontSize: '1.5rem',
                          margin: 0,
                          fontWeight: 600
                        }}
                      >
                        {t('profile:reading.modal.title')}
                      </DialogTitle>
                    </div>

                    <button
                      onClick={() => {
                        if (selectedReading?.id) {
                          handleCreateShareLink(selectedReading.id as number);
                        }
                      }}
                      className="interactive rounded-xl px-3 py-2 transition-all flex items-center gap-2"
                      style={{
                        background: 'linear-gradient(135deg, #9FD8D6 0%, #D4F1EF 100%)',
                        border: 'none',
                        cursor: 'pointer',
                        boxShadow: '0 2px 8px rgba(159, 216, 214, 0.3)'
                      }}
                      title={t('profile:reading.modal.share')}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'scale(1.05)';
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(159, 216, 214, 0.4)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'scale(1)';
                        e.currentTarget.style.boxShadow = '0 2px 8px rgba(159, 216, 214, 0.3)';
                      }}
                    >
                      <Share2 className="w-4 h-4" style={{ color: '#2D2438' }} />
                      <span style={{
                        fontSize: '0.875rem',
                        color: '#2D2438',
                        fontWeight: 500,
                        fontFamily: 'DM Sans, sans-serif'
                      }}>
                        {t('profile:reading.modal.share')}
                      </span>
                    </button>
                  </div>

                  <DialogDescription style={{ display: 'none' }}>
                    {t('profile:reading.modal.title')}
                  </DialogDescription>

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
                      {t('profile:reading.modal.question')}
                    </p>
                    <p style={{
                      color: '#2D2438',
                      lineHeight: '1.6',
                      fontFamily: 'DM Sans, sans-serif'
                    }}>
                      {selectedReading.question}
                    </p>
                  </div>

                  {/* Spread Info */}
                  <div className="text-center">
                    <p style={{
                      fontSize: '0.875rem',
                      color: '#7A7A7A',
                      fontFamily: 'DM Sans, sans-serif'
                    }}>
                      {selectedReading.spreadName}
                    </p>
                    <p style={{
                      fontSize: '0.75rem',
                      color: '#A0A0A0',
                      marginTop: '4px'
                    }}>
                      {new Date(`${selectedReading.date} ${selectedReading.timestamp}`).toLocaleDateString('vi-VN', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                  </div>
                </div>
              </DialogHeader>

              {/* Cards */}
              <div className="space-y-4">
                {selectedReading.cards.map((card, index) => (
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
                            {t('profile:reading.card.position')} {card.position}
                            {card.reversed && ` ${t('profile:reading.card.reversed')}`}
                          </span>
                        </div>

                        {/* Card Image */}
                        {card.imageUrl && (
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
                              src={card.imageUrl}
                              alt={card.name}
                              className="w-full h-full object-contain"
                              style={{
                                transform: card.reversed ? 'rotate(180deg)' : 'none',
                                transformOrigin: 'center',
                                transition: 'transform 200ms ease'
                              }}
                            />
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
                            {t('profile:reading.healing')} {card.healingMessage}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Recommendations */}
              {selectedReading.recommendations && selectedReading.recommendations.length > 0 && (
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
                    {t('profile:reading.card.recommendations')}
                  </p>
                  <ul style={{ paddingLeft: '16px' }}>
                    {selectedReading.recommendations.map((rec, idx) => (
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
              {selectedReading.cautions && selectedReading.cautions.length > 0 && (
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
                    {t('profile:reading.card.cautions')}
                  </p>
                  <ul style={{ paddingLeft: '16px' }}>
                    {selectedReading.cautions.map((cau, idx) => (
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
              {selectedReading.energyAlignment && (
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
                    {t('profile:reading.card.energy')}
                  </p>
                  <p style={{
                    fontSize: '0.875rem',
                    color: '#2D2438',
                    lineHeight: '1.6',
                    fontStyle: 'italic'
                  }}>
                    <MarkdownContent content={selectedReading.energyAlignment} />
                  </p>
                </div>
              )}

              {/* Close Button */}
              <Button
                onClick={() => setShowReadingModal(false)}
                className="w-full rounded-full py-6"
                style={{
                  background: 'linear-gradient(135deg, #C5B8E0 0%, #E8DFF5 100%)',
                  color: '#2D2438',
                  fontFamily: 'DM Sans, sans-serif',
                  fontWeight: 500,
                  border: 'none',
                  boxShadow: '0 4px 16px rgba(160, 135, 198, 0.25)'
                }}
              >
                {t('profile:reading.modal.close')}
              </Button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Share Dialog */}
      <ShareDialog
        open={shareDialogOpen}
        onOpenChange={setShareDialogOpen}
        shareUrl={shareUrl}
        title="Kết quả trải bài Tarot"
        text={selectedReading?.question || 'Kết quả trải bài Tarot của tôi'}
      />

      <div className="flex-1 px-6 pt-6 pb-24 overflow-y-auto space-y-6">
        {/* STICKY HEADER - Always Visible */}
        <div className="sticky top-0 -mx-6 px-6 py-3 z-20" style={{ background: '#F9F5F1', boxShadow: '0 2px 8px rgba(0, 0, 0, 0.03)' }}>
          <div className="flex items-center justify-between">
            <div>
              <h1 style={{
                fontFamily: 'Lora, serif',
                fontSize: '1.5rem',
                color: '#747474'
              }}>
                {t('profile:header.title')}
              </h1>
            </div>
            
            {/* Header Actions - Language Switcher & Account Menu */}
            <div className="flex items-center gap-2">
              {/* Language Switcher */}
              <LanguageSwitcher />

            {/* Account Menu Button */}
            <div className="relative">
              <button
                onClick={() => setShowAccountMenu(!showAccountMenu)}
                className="interactive rounded-full p-2.5 flex items-center justify-center transition-all"
                style={{
                  background: isLoggedIn ? '#E6DFEF' : '#C9E5E9',
                  border: 'none',
                  transform: showAccountMenu ? 'scale(1.05)' : 'scale(1)'
                }}
              >
                {isLoggedIn && userData?.avatar && (
                  <img
                    src={userData.avatar}
                    alt={userData.name}
                    className="w-6 h-6 rounded-full object-cover"
                  />
                )}
              </button>

              {/* Enhanced Dropdown Menu */}
              {showAccountMenu && (
                <div
                  className="absolute right-0 mt-2 w-64 rounded-2xl shadow-lg z-40 animate-in fade-in slide-in-from-top-2 duration-200"
                  style={{
                    background: '#FFFFFF',
                    boxShadow: '0 12px 40px rgba(0, 0, 0, 0.15)',
                    border: '1px solid rgba(230, 223, 239, 0.3)',
                    backdropFilter: 'blur(10px)'
                  }}
                >
                  {isLoggedIn && userData ? (
                    <>
                      {/* User Profile Header */}
                      <div
                        className="p-4"
                        style={{
                          background: 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)',
                          borderRadius: '16px 16px 0 0'
                        }}
                      >
                        <div className="flex items-center gap-3">
                          {userData.avatar && (
                            <img
                              src={userData.avatar}
                              alt={userData.name}
                              className="w-12 h-12 rounded-full object-cover"
                              style={{ border: '2px solid white' }}
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <p style={{
                              fontSize: '0.9375rem',
                              color: '#4A4A4A',
                              fontWeight: 700
                            }}>
                              {userData.name}
                            </p>
                            <p style={{
                              fontSize: '0.75rem',
                              color: '#747474',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}>
                              {userData.email}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Divider */}
                      <div style={{ height: '1px', background: 'rgba(230, 223, 239, 0.2)' }} />

                      {/* Stats */}
                      <div className="grid grid-cols-2 gap-2 p-3" style={{ background: 'rgba(230, 223, 239, 0.05)' }}>
                        <div className="text-center">
                          <p style={{
                            fontSize: '1rem',
                            color: '#4A4A4A',
                            fontWeight: 600
                          }}>
                            {getTotalByType('all')}
                          </p>
                          <p style={{
                            fontSize: '0.65rem',
                            color: '#7A7A7A',
                            fontWeight: 500,
                            letterSpacing: '0.03em'
                          }}>
                            {t('profile:account.menu.stats.total')}
                          </p>
                        </div>
                        <div className="text-center">
                          <p style={{
                            fontSize: '1rem',
                            color: '#4A4A4A',
                            fontWeight: 600
                          }}>
                            {getTotalByType('tarot')}
                          </p>
                          <p style={{
                            fontSize: '0.65rem',
                            color: '#7A7A7A',
                            fontWeight: 500,
                            letterSpacing: '0.03em'
                          }}>
                            Tarot
                          </p>
                        </div>
                      </div>

                      {/* Divider */}
                      <div style={{ height: '1px', background: 'rgba(230, 223, 239, 0.2)' }} />

                      {/* Actions */}
                      <button
                        onClick={() => {
                          handleBackup();
                          setShowAccountMenu(false);
                        }}
                        className="w-full text-left px-4 py-3 interactive transition-all"
                        style={{
                          background: 'transparent',
                          border: 'none',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          cursor: 'pointer'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(230, 223, 239, 0.2)';
                          e.currentTarget.style.transform = 'translateX(4px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent';
                          e.currentTarget.style.transform = 'translateX(0)';
                        }}
                      >
                        <Download className="w-4 h-4 flex-shrink-0" style={{ color: '#7A7A7A' }} />
                        <div className="flex-1">
                          <p style={{ fontSize: '0.875rem', color: '#4A4A4A', fontWeight: 500 }}>
                            {t('profile:account.menu.backup')}
                          </p>
                          <p style={{ fontSize: '0.65rem', color: '#A0A0A0' }}>
                            {t('profile:account.menu.backupMsg')}
                          </p>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setFeedbackDialogOpen(true);
                          setShowAccountMenu(false);
                        }}
                        className="w-full text-left px-4 py-3 interactive transition-all border-t"
                        style={{
                          borderTop: '1px solid rgba(230, 223, 239, 0.2)',
                          background: 'transparent',
                          border: 'none',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          cursor: 'pointer'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(230, 223, 239, 0.2)';
                          e.currentTarget.style.transform = 'translateX(4px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent';
                          e.currentTarget.style.transform = 'translateX(0)';
                        }}
                      >
                        <MessageCircle className="w-4 h-4 flex-shrink-0" style={{ color: '#7A7A7A' }} />
                        <div className="flex-1">
                          <p style={{ fontSize: '0.875rem', color: '#4A4A4A', fontWeight: 500 }}>
                            {t('profile:account.menu.feedback')}
                          </p>
                          <p style={{ fontSize: '0.65rem', color: '#A0A0A0' }}>
                            {t('profile:account.menu.feedbackMsg')}
                          </p>
                        </div>
                      </button>

                      <button
                        onClick={handleLogout}
                        disabled={isLoggingOut}
                        className="w-full text-left px-4 py-3 interactive border-t transition-all"
                        style={{
                          borderTop: '1px solid rgba(230, 223, 239, 0.2)',
                          background: isLoggingOut ? 'rgba(255, 107, 107, 0.05)' : 'transparent',
                          border: 'none',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          cursor: isLoggingOut ? 'not-allowed' : 'pointer',
                          opacity: isLoggingOut ? 0.7 : 1,
                          pointerEvents: isLoggingOut ? 'none' : 'auto'
                        }}
                        onMouseEnter={(e) => {
                          if (!isLoggingOut) {
                            e.currentTarget.style.background = 'rgba(255, 107, 107, 0.08)';
                            e.currentTarget.style.transform = 'translateX(4px)';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isLoggingOut) {
                            e.currentTarget.style.background = 'transparent';
                            e.currentTarget.style.transform = 'translateX(0)';
                          }
                        }}
                      >
                        {isLoggingOut ? (
                          <>
                            <div
                              className="w-4 h-4 flex-shrink-0 rounded-full border-2 animate-spin"
                              style={{
                                borderColor: '#FF6B6B',
                                borderTopColor: 'transparent'
                              }}
                            />
                            <p style={{ fontSize: '0.875rem', color: '#FF6B6B', fontWeight: 500 }}>
                              Đang đăng xuất...
                            </p>
                          </>
                        ) : (
                          <>
                            <LogOut className="w-4 h-4 flex-shrink-0" style={{ color: '#FF6B6B' }} />
                            <div className="flex-1">
                              <p style={{ fontSize: '0.875rem', color: '#FF6B6B', fontWeight: 500 }}>
                                {t('profile:account.menu.logout')}
                              </p>
                              <p style={{ fontSize: '0.65rem', color: '#A0A0A0' }}>
                                {t('profile:account.menu.logoutMsg')}
                              </p>
                            </div>
                          </>
                        )}
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={handleLogin}
                      className="w-full px-4 py-3 interactive transition-all"
                      style={{
                        background: '#FFFFFF',
                        border: '1.5px solid #E0E0E0',
                        borderRadius: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        cursor: 'pointer'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#F8F9FA';
                        e.currentTarget.style.borderColor = '#D0D0D0';
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.08)';
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        const textElement = e.currentTarget.querySelector('p');
                        if (textElement) {
                          textElement.style.color = '#000000';
                        }
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#FFFFFF';
                        e.currentTarget.style.borderColor = '#E0E0E0';
                        e.currentTarget.style.boxShadow = 'none';
                        e.currentTarget.style.transform = 'translateY(0)';
                        const textElement = e.currentTarget.querySelector('p');
                        if (textElement) {
                          textElement.style.color = '#202124';
                        }
                      }}
                    >
                      {/* Google Icon */}
                      <div style={{
                        width: '20px',
                        height: '20px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        <svg viewBox="0 0 24 24" width="20" height="20">
                          <text x="50%" y="50%" dominantBaseline="middle" textAnchor="middle" fill="#4285F4" fontSize="14" fontWeight="bold">G</text>
                        </svg>
                      </div>

                      {/* Text */}
                      <div style={{ flex: 1, textAlign: 'left' }}>
                        <p style={{
                          fontSize: '0.9375rem',
                          color: '#202124',
                          fontWeight: 500,
                          margin: 0,
                          transition: 'color 200ms ease'
                        }}>
                          Đăng nhập với Google
                        </p>
                      </div>

                      {/* Chevron */}
                      <ChevronRight className="w-4 h-4" style={{ color: '#7A7A7A', flexShrink: 0 }} />
                    </button>
                  )}
                </div>
              )}

              {/* Click outside handler */}
              {showAccountMenu && (
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setShowAccountMenu(false)}
                />
              )}
            </div>
            </div>
          </div>
        </div>

        {/* NOT LOGGED IN - PROMINENT LOGIN CARD */}
        {!isLoggedIn ? (
          <div className="space-y-4">
            {/* Big Login CTA */}
            <div
              className="rounded-3xl p-8 text-center space-y-6"
              style={{
                background: 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)',
                boxShadow: '0 12px 40px rgba(230, 223, 239, 0.4)',
                border: '2px solid rgba(255, 255, 255, 0.5)'
              }}
            >
              <div className="space-y-3">
                <div className="text-6xl animate-bounce">🔐</div>
                <h2 style={{
                  fontFamily: 'Lora, serif',
                  fontSize: '1.5rem',
                  color: '#4A4A4A',
                  fontWeight: 600,
                  lineHeight: '1.4'
                }}>
                  {t('profile:notLoggedIn.cta.title')}
                </h2>
                <p style={{
                  fontSize: '0.9375rem',
                  color: '#747474',
                  lineHeight: '1.6'
                }}>
                  {t('profile:notLoggedIn.cta.subtitle')}
                </p>
              </div>

              <Button
                onClick={handleLogin}
                className="w-full h-14 rounded-xl soft-shadow interactive"
                style={{
                  background: '#FFFFFF',
                  color: '#E6DFEF',
                  border: 'none',
                  fontWeight: 600,
                  fontSize: '1rem',
                  boxShadow: '0 4px 16px rgba(0, 0, 0, 0.1)'
                }}
              >
                {t('profile:notLoggedIn.cta.button')}
              </Button>

              {/* Benefits List */}
              <div className="space-y-2 text-left pt-2">
                <div className="flex items-center gap-3">
                  <span style={{ fontSize: '1.2rem' }}>☁️</span>
                  <p style={{ fontSize: '0.8125rem', color: '#747474' }}>
                    {t('profile:notLoggedIn.cta.benefits.sync')}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span style={{ fontSize: '1.2rem' }}>🔒</span>
                  <p style={{ fontSize: '0.8125rem', color: '#747474' }}>
                    {t('profile:notLoggedIn.cta.benefits.security')}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span style={{ fontSize: '1.2rem' }}>💾</span>
                  <p style={{ fontSize: '0.8125rem', color: '#747474' }}>
                    {t('profile:notLoggedIn.cta.benefits.backup')}
                  </p>
                </div>
              </div>

              {/* Info text */}
              <p style={{
                fontSize: '0.75rem',
                color: '#747474',
                fontStyle: 'italic',
                opacity: 0.8
              }}>
                {t('profile:notLoggedIn.cta.info')}
              </p>
            </div>

            {/* Feedback Section - For non-logged in users */}
            <div
              className="rounded-3xl p-6 soft-shadow interactive group"
              onClick={() => setFeedbackDialogOpen(true)}
              style={{
                background: 'linear-gradient(180deg, #F9F5F1 0%, #EDE8E3 50%, #E8E3E0 100%)',
                cursor: 'pointer',
                transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 12px 24px rgba(230, 223, 239, 0.3)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '';
              }}
            >
              <div className="flex items-start gap-4">
                {/* Icon */}
                <div
                  className="flex-shrink-0 rounded-2xl p-3 transition-all duration-300"
                  style={{
                    background: 'rgba(255, 255, 255, 0.8)',
                    boxShadow: '0 4px 16px rgba(255, 255, 255, 0.4)',
                  }}
                >
                  <MessageCircle size={22} style={{ color: '#2C2C2C' }} />
                </div>

                {/* Content */}
                <div className="flex-1 space-y-1.5">
                  <h4 style={{
                    fontFamily: 'Lora, serif',
                    fontSize: '1rem',
                    color: '#2C2C2C',
                    fontWeight: 600,
                    letterSpacing: '0.01em',
                  }}>
                    {t('profile:notLoggedIn.feedback.title')}
                  </h4>
                  <p style={{
                    fontSize: '0.8125rem',
                    color: '#3A3A3A',
                    lineHeight: '1.6',
                    opacity: 0.9,
                  }}>
                    {t('profile:notLoggedIn.feedback.subtitle')}
                  </p>
                </div>

                {/* Arrow */}
                <div className="flex-shrink-0 pt-1 transition-transform duration-300 group-hover:translate-x-1">
                  <ChevronRight size={18} style={{ color: '#2C2C2C', opacity: 0.6 }} />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Subtitle */}
            <p style={{
              fontSize: '0.875rem',
              color: '#7A7A7A',
              lineHeight: '1.6'
            }}>
              {t('profile:loggedIn.subtitle')}
            </p>

            {/* QUICK STATS - Compact Grid */}
            <div className="grid grid-cols-3 gap-3">
              <StatCard
                count={getTotalByType('emotion')}
                label={t('profile:loggedIn.stats.emotion')}
                emoji="💭"
                color="linear-gradient(180deg, #F9F5F1 0%, #EDE8E3 50%, #E8E3E0 100%)"
                isActive={selectedFilter === 'emotion'}
                onClick={() => {
                  setSelectedFilter(selectedFilter === 'emotion' ? null : 'emotion');
                  setSelectedTab('timeline');
                }}
              />
              <StatCard
                count={getTotalByType('gratitude')}
                label={t('profile:loggedIn.stats.gratitude')}
                emoji="🌸"
                color='linear-gradient(180deg, #F9F5F1 0%, #ffeae2ff 100%)'
                isActive={selectedFilter === 'gratitude'}
                onClick={() => {
                  setSelectedFilter(selectedFilter === 'gratitude' ? null : 'gratitude');
                  setSelectedTab('timeline');
                }}
              />
              <StatCard
                count={getTotalByType('tarot')}
                label={t('profile:loggedIn.stats.tarot')}
                emoji="🔮"
                color="linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)"
                isActive={selectedFilter === 'tarot'}
                onClick={() => {
                  setSelectedFilter(selectedFilter === 'tarot' ? null : 'tarot');
                  setSelectedTab('timeline');
                }}
              />
            </div>

            {/* ACTIVE FILTER BADGE */}
            {selectedFilter && (
              <div
                className="rounded-full px-4 py-2 flex items-center justify-center gap-2 animate-in fade-in"
                style={{
                  background: 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)',
                  border: '1.5px solid rgba(74, 74, 74, 0.1)'
                }}
              >
                <span style={{
                  fontSize: '0.875rem',
                  color: '#747474',
                  fontWeight: 600
                }}>
                  {t('profile:loggedIn.filter.label')} {getTypeLabel(selectedFilter)}
                </span>
                <button
                  onClick={() => setSelectedFilter(null)}
                  className="interactive ml-1 hover:opacity-70 transition-opacity"
                  style={{
                    background: 'rgba(255, 255, 255, 0.6)',
                    border: 'none',
                    borderRadius: '50%',
                    width: '18px',
                    height: '18px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.75rem',
                    color: '#4A4A4A',
                    cursor: 'pointer'
                  }}
                >
                  ✕
                </button>
              </div>
            )}

            {/* TABS - Timeline & Insights */}
            <Tabs
              defaultValue="timeline"
              value={selectedTab}
              className="w-full"
              onValueChange={setSelectedTab}
            >
              <TabsList
                className="grid w-full grid-cols-2 h-auto p-1 rounded-2xl transition-all"
                style={{ background: '#E9DFD2' }}
              >
                <TabsTrigger
                  value="timeline"
                  className="rounded-xl py-2 data-[state=active]:bg-white transition-all duration-200 hover:opacity-80"
                  style={{
                    fontSize: '0.875rem',
                    fontFamily: 'Plus Jakarta Sans, sans-serif',
                    cursor: 'pointer'
                  }}
                >
                  {t('profile:loggedIn.tabs.timeline')}
                </TabsTrigger>
                <TabsTrigger
                  value="insights"
                  className="rounded-xl py-2 data-[state=active]:bg-white transition-all duration-200 hover:opacity-80"
                  style={{
                    fontSize: '0.875rem',
                    fontFamily: 'Plus Jakarta Sans, sans-serif',
                    cursor: 'pointer'
                  }}
                >
                  {t('profile:loggedIn.tabs.insights')}
                </TabsTrigger>
              </TabsList>

              {/* TIMELINE TAB */}
              <TabsContent value="timeline" className="mt-6 space-y-4">
                {loadingEntries ? (
                  <p style={{ color: '#999', textAlign: 'center', fontSize: '0.875rem' }}>{t('profile:messages.loading')}</p>
                ) : getFilteredEntries().length === 0 ? (
                  <div className="text-center py-12">
                    <p style={{ color: '#7A7A7A', fontSize: '0.875rem' }}>
                      {selectedFilter ? t('profile:loggedIn.timeline.noEntries', { type: getTypeLabel(selectedFilter).toLowerCase() }) : t('profile:loggedIn.timeline.empty')}
                    </p>
                  </div>
                ) : (
                  Object.entries(
                    getFilteredEntries().reduce((acc, entry) => {
                      if (!acc[entry.date]) acc[entry.date] = [];
                      acc[entry.date].push(entry);
                      return acc;
                    }, {} as Record<string, JournalEntry[]>)
                  )
                    .sort(([dateA], [dateB]) => new Date(dateB).getTime() - new Date(dateA).getTime())
                    .map(([date, entries]) => {
                      const isToday = date === today;
                      return (
                        <div key={date} className="space-y-2">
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

                          {entries.map((entry, idx) => (
                            <div
                              key={idx}
                              onClick={() => entry.type === 'tarot' && handleReadingClick(entry)}
                              className={`rounded-2xl p-4 flex gap-3 items-start transition-all ${entry.type === 'tarot' ? 'cursor-pointer hover:shadow-md hover:scale-105' : ''
                                }`}
                              style={{
                                background: getEntryColor(entry.type),
                                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)'
                              }}
                            >
                              <div className="flex items-start justify-between gap-3 w-full">
                                <div className="flex items-start gap-3 flex-1">
                                  <div className="text-2xl emoji-tap flex-shrink-0">{entry.emoji}</div>
                                  <div className="flex-1 min-w-0">
                                    <p
                                      style={{
                                        fontSize: '0.875rem',
                                        color: '#4A4A4A',
                                        lineHeight: '1.5',
                                        marginBottom: '2px',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        display: '-webkit-box',
                                        WebkitLineClamp: 2,
                                        WebkitBoxOrient: 'vertical',
                                      }}
                                    >
                                      {entry.summary}
                                    </p>
                                    <div
                                      style={{
                                        fontSize: '0.75rem',
                                        color: '#7A7A7A',
                                        display: 'flex',
                                        gap: '8px',
                                        alignItems: 'center',
                                        flexWrap: 'wrap',
                                      }}
                                    >
                                      <span style={{ fontWeight: 500 }}>{entry.timestamp}</span>
                                      <span>•</span>
                                      <span>{getTypeLabel(entry.type)}</span>
                                    </div>
                                  </div>
                                </div>

                                {entry.type === 'tarot' && (
                                  <ChevronRight className="w-4 h-4 flex-shrink-0" style={{ color: '#7A7A7A' }} />
                                )}
                              </div>

                            </div>
                          ))}
                        </div>
                      )
                    })
                )}
              </TabsContent>

              {/* INSIGHTS TAB */}
              <TabsContent value="insights" className="mt-6 space-y-6">
                <MoodInsights period="week" entries={allEntries.filter(e => e.type === 'emotion')} />

                {/* Achievements Section */}
                <div
                  className="rounded-3xl p-6 soft-shadow"
                  style={{
                    background: '#FFFFFF',
                    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)'
                  }}
                >
                  <h3 className="text-center mb-6" style={{
                    fontFamily: 'Cormorant Garamond, serif',
                    fontSize: '1.25rem',
                    color: '#4A4A4A',
                    fontWeight: 600
                  }}>
                    {t('profile:loggedIn.insights.achievements')}
                  </h3>

                  <div className="grid grid-cols-3 gap-3">
                    {(() => {
                      const achievements = calculateAchievements();
                      return (
                        <>
                          <AchievementBadge type="first_journal" isUnlocked={achievements.first_journal} size="sm" />
                          <AchievementBadge type="streak_7" isUnlocked={achievements.streak_7} size="sm" />
                          <AchievementBadge type="streak_30" isUnlocked={achievements.streak_30} size="sm" />
                          <AchievementBadge type="streak_100" isUnlocked={achievements.streak_100} size="sm" />
                          <AchievementBadge type="emotion_explorer" isUnlocked={achievements.emotion_explorer} size="sm" />
                          <AchievementBadge type="first_tarot" isUnlocked={achievements.first_tarot} size="sm" />
                          <AchievementBadge type="tarot_50" isUnlocked={achievements.tarot_50} size="sm" />
                          <AchievementBadge type="gratitude_master" isUnlocked={achievements.gratitude_master} size="sm" />
                          <AchievementBadge type="gratitude_100" isUnlocked={achievements.gratitude_100} size="sm" />
                          <AchievementBadge type="week_warrior" isUnlocked={achievements.week_warrior} size="sm" />
                          <AchievementBadge type="emotions_all" isUnlocked={achievements.emotions_all} size="sm" />
                          <AchievementBadge type="mindful_soul" isUnlocked={achievements.mindful_soul} size="sm" />
                        </>
                      );
                    })()}
                  </div>

                  <div className="mt-6 text-center">
                    <p style={{
                      fontSize: '0.75rem',
                      color: '#7A7A7A',
                      fontStyle: 'italic'
                    }}>
                      {t('profile:loggedIn.insights.continueJourney')}
                    </p>
                  </div>
                </div>

                {/* Statistics Cards Grid */}
                <div className="space-y-3">
                  <h3 style={{
                    fontFamily: 'Cormorant Garamond, serif',
                    fontSize: '1.1rem',
                    color: '#4A4A4A',
                    fontWeight: 600,
                    marginBottom: '8px'
                  }}>
                    {t('profile:loggedIn.insights.statistics')}
                  </h3>

                  <div className="grid grid-cols-2 gap-3">
                    {/* Emotions Card */}
                    <div
                      className="rounded-2xl p-4 text-center soft-shadow"
                      style={{
                        background: 'linear-gradient(180deg, #F9F5F1 0%, #EDE8E3 50%, #E8E3E0 100%)',
                        boxShadow: '0 4px 20px rgba(232, 227, 237, 0.3)'
                      }}
                    >
                      <p style={{
                        fontSize: '1.75rem',
                        fontFamily: 'Cormorant Garamond, serif',
                        color: '#4A4A4A',
                        fontWeight: 600,
                        marginBottom: '4px'
                      }}>
                        {getTotalByType('emotion')}
                      </p>
                      <p style={{
                        fontSize: '0.7rem',
                        color: '#7A7A7A',
                        fontWeight: 500,
                        letterSpacing: '0.03em'
                      }}>
                        {t('profile:loggedIn.insights.emotionJournal')}
                      </p>
                    </div>

                    {/* Tarot Card */}
                    <div
                      className="rounded-2xl p-4 text-center soft-shadow"
                      style={{
                        background: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
                        boxShadow: '0 4px 20px rgba(217, 236, 232, 0.3)'
                      }}
                    >
                      <p style={{
                        fontSize: '1.75rem',
                        fontFamily: 'Cormorant Garamond, serif',
                        color: '#4A4A4A',
                        fontWeight: 600,
                        marginBottom: '4px'
                      }}>
                        {getTotalByType('tarot')}
                      </p>
                      <p style={{
                        fontSize: '0.7rem',
                        color: '#7A7A7A',
                        fontWeight: 500,
                        letterSpacing: '0.03em'
                      }}>
                        {t('profile:loggedIn.insights.tarotReadings')}
                      </p>
                    </div>

                    {/* Gratitude Card */}
                    <div
                      className="rounded-2xl p-4 text-center soft-shadow"
                      style={{
                        background: 'linear-gradient(180deg, #F9F5F1 0%, #ffeae2ff 100%)',
                        boxShadow: '0 4px 20px rgba(245, 232, 221, 0.3)'
                      }}
                    >
                      <p style={{
                        fontSize: '1.75rem',
                        fontFamily: 'Cormorant Garamond, serif',
                        color: '#4A4A4A',
                        fontWeight: 600,
                        marginBottom: '4px'
                      }}>
                        {getTotalByType('gratitude')}
                      </p>
                      <p style={{
                        fontSize: '0.7rem',
                        color: '#7A7A7A',
                        fontWeight: 500,
                        letterSpacing: '0.03em'
                      }}>
                        {t('profile:loggedIn.insights.gratitudeNotes')}
                      </p>
                    </div>

                    {/* Total Entries Card */}
                    <div
                      className="rounded-2xl p-4 text-center soft-shadow"
                      style={{
                        background: 'linear-gradient(135deg, #D9E8D8 0%, #C3D9C2 100%)',
                        boxShadow: '0 4px 20px rgba(217, 232, 216, 0.3)'
                      }}
                    >
                      <p style={{
                        fontSize: '1.75rem',
                        fontFamily: 'Cormorant Garamond, serif',
                        color: '#4A4A4A',
                        fontWeight: 600,
                        marginBottom: '4px'
                      }}>
                        {getTotalByType('all')}
                      </p>
                      <p style={{
                        fontSize: '0.7rem',
                        color: '#7A7A7A',
                        fontWeight: 500,
                        letterSpacing: '0.03em'
                      }}>
                        {t('profile:loggedIn.insights.total')}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Affirmation */}
                <div className="text-center py-4">
                  <p style={{
                    fontSize: '0.875rem',
                    color: '#7A7A7A',
                    fontStyle: 'italic',
                    lineHeight: '1.6'
                  }}>
                    {t('profile:loggedIn.affirmation')}
                  </p>
                </div>
              </TabsContent>
            </Tabs>

            {/* Reset Debug Button */}
            <button
              onClick={handleResetOnboarding}
              className="interactive w-full text-center"
              style={{
                fontSize: '0.7rem',
                color: '#7A7A7A',
                textDecoration: 'underline',
                opacity: 0.5,
                paddingBottom: '8px'
              }}
            >
              {t('profile:account.actions.resetOnboarding')}
            </button>
          </>
        )}
      </div>

      {/* Feedback Dialog */}
      <FeedbackDialog
        open={feedbackDialogOpen}
        onOpenChange={setFeedbackDialogOpen}
        context={{ screen: 'profile' }}
      />

      {/* Bottom Navigation */}
      <BottomNav currentTab="ca-nhan" onNavigate={onNavigate} />
    </div>
  );
}

// HELPER COMPONENT
function StatCard({ count, label, emoji, color, isActive, onClick }: { count: number; label: string; emoji: string; color: string; isActive: boolean; onClick: () => void }) {
  const [isHovered, setIsHovered] = React.useState(false);

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="rounded-2xl p-4 text-center transition-all duration-200"
      style={{
        background: color,
        boxShadow: isActive
          ? '0 4px 16px rgba(0, 0, 0, 0.12)'
          : isHovered
            ? '0 8px 24px rgba(0, 0, 0, 0.12)'
            : '0 2px 8px rgba(10, 9, 9, 0.04)',
        border: isActive ? '1px solid rgba(74, 74, 74, 0.3)' : '1px solid rgba(230, 223, 239, 0.3)',
        transform: isActive ? 'scale(1.05)' : isHovered ? 'scale(1.03)' : 'scale(1)',
        cursor: 'pointer',
        opacity: isHovered ? 0.95 : 1
      }}
    >
      <p style={{
        fontSize: '1.5rem',
        marginBottom: '4px',
        transition: 'transform 200ms ease',
        transform: isHovered ? 'scale(1.1)' : 'scale(1)'
      }}>
        {emoji}
      </p>
      <p style={{
        fontSize: '1.25rem',
        color: '#4A4A4A',
        fontWeight: 600,
        marginBottom: '4px'
      }}>
        {count}
      </p>
      <p style={{
        fontSize: '0.7rem',
        color: '#7A7A7A',
        fontWeight: 600,
        letterSpacing: '0.03em'
      }}>
        {label}
      </p>
    </button>
  );
}