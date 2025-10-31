import React, { useState, useEffect } from 'react';
import { BottomNav } from './BottomNav';
import { GoogleLoginScreen } from './GoogleLoginScreen';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { AchievementBadge } from './AchievementBadge';
import { MoodInsights } from './MoodInsights';
import { Calendar, Download, LogOut, User, TrendingUp, Sparkles } from 'lucide-react';
import { MarkdownContent } from './MarkdownContent';
import {
  formatUTCTime,
  formatUTCDate,
  formatUTCDateTime,
  getLocalDateString,
  getTodayString,
  getTimestamp,
  formatDateRelative,
  formatMonthYear
} from '../utils/timezoneUtils';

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
  rawData?: any; // Store the raw API response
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
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [showLoginScreen, setShowLoginScreen] = useState(false);
  const [selectedTab, setSelectedTab] = useState('all');
  const [allEntries, setAllEntries] = useState<JournalEntry[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [showReadingModal, setShowReadingModal] = useState(false);
  const [selectedReading, setSelectedReading] = useState<TarotReading | null>(null);
  const [loadingReadingDetail, setLoadingReadingDetail] = useState(false);

  // Load user data and entries on mount
  useEffect(() => {
    const storedUserData = localStorage.getItem('user_data');
    if (storedUserData) {
      setUserData(JSON.parse(storedUserData));
      setIsLoggedIn(true);
    }
  }, []);

  // Load entries after auth state is determined
  useEffect(() => {
    loadAllEntries();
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

        const entries: JournalEntry[] = [];

        // Process emotions
        if (emotionRes.ok) {
          const emotionData = await emotionRes.json();
          if (emotionData.entries) {
            entries.push(...emotionData.entries.map((e: any) => ({
              id: e.id,
              type: 'emotion' as const,
              emoji: e.emoji,
              summary: `${e.emotion_label}${e.note ? ` - ${e.note}` : ''}`,
              fullText: e.note,
              timestamp: formatUTCTime(e.timestamp), // USE UTILITY
              date: formatUTCDate(e.timestamp), // USE UTILITY
              sortKey: getTimestamp(e.timestamp) // USE UTILITY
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
              timestamp: formatUTCTime(r.created_at), // USE UTILITY
              date: formatUTCDate(r.created_at), // USE UTILITY
              rawData: r,
              sortKey: getTimestamp(r.created_at) // USE UTILITY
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
              emoji: g.emoji || '🙏',
              summary: g.gratitude_text,
              fullText: g.gratitude_text,
              timestamp: formatUTCTime(g.timestamp), // USE UTILITY
              date: formatUTCDate(g.timestamp), // USE UTILITY
              sortKey: getTimestamp(g.timestamp) // USE UTILITY
            })));
          }
        }

        // Sort by sortKey descending
        entries.sort((a, b) => (b.sortKey || 0) - (a.sortKey || 0));
        setAllEntries(entries);
      } else {
        // ... existing localStorage logic ...
      }
    } catch (e) {
      console.error('Error loading entries:', e);
      // ... existing fallback logic ...
    } finally {
      setLoadingEntries(false);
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
          imageUrl: readingCard.card?.image_url,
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
      date: formatUTCDate(rawData.created_at), // USE UTILITY
      timestamp: formatUTCTime(rawData.created_at), // USE UTILITY
      cards: generateMockCards(rawData.spread),
      readingText: rawData.reading_text,
      recommendations: [],
      cautions: [],
      energyAlignment: ''
    };
  };

  // Group entries by date
  const groupedEntries = allEntries.reduce((acc, entry) => {
    if (!acc[entry.date]) {
      acc[entry.date] = [];
    }
    acc[entry.date].push(entry);
    return acc;
  }, {} as Record<string, JournalEntry[]>);

  // Filter entries based on tab
  const filterEntries = (entries: JournalEntry[]) => {
    if (selectedTab === 'all') return entries;
    if (selectedTab === 'emotion') return entries.filter(e => e.type === 'emotion');
    if (selectedTab === 'tarot') return entries.filter(e => e.type === 'tarot');
    if (selectedTab === 'gratitude') return entries.filter(e => e.type === 'gratitude');
    return entries;
  };

  // Helper to get local date string (YYYY-MM-DD) without timezone issues
  const getLocalDateString = (date: Date): string => {
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
      .toISOString()
      .split('T')[0];
  };

  // Get today's date string in local timezone
  const getTodayString = (): string => {
    return getLocalDateString(new Date());
  };

  // Group entries by month-year
  const groupedByMonth = allEntries.reduce((acc, entry) => {
    // Defensive check for undefined date
    if (!entry.date) {
      console.warn('Entry missing date:', entry);
      return acc;
    }

    const dateParts = entry.date.split('-');
    if (dateParts.length < 2) {
      console.warn('Invalid date format:', entry.date);
      return acc;
    }

    const [year, month] = dateParts;
    const monthKey = `${year}-${month}`;

    if (!acc[monthKey]) {
      acc[monthKey] = [];
    }
    acc[monthKey].push(entry);
    return acc;
  }, {} as Record<string, JournalEntry[]>);

  const sortedMonthKeys = Object.keys(groupedByMonth).sort().reverse();

  const formatDate = (dateStr: string) => formatDateRelative(dateStr);
  const formatMonthYear = (monthKey: string) => {
    const [year, month] = monthKey.split('-');
    const months = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
      'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];
    return `${months[parseInt(month) - 1]} ${year}`;
  };

  const getTotalByType = (type: string) => {
    if (type === 'all') return allEntries.length;
    return allEntries.filter(e => e.type === type).length;
  };

  const handleBackup = () => {
    alert('Dữ liệu của bạn đã được sao lưu thành công! 🌿');
  };

  const handleLogin = () => {
    setShowLoginScreen(true);
  };

  const handleLoginSuccess = (user: UserData & { token?: string }) => {
    setUserData(user);
    setIsLoggedIn(true);
    setShowLoginScreen(false);

    localStorage.setItem('user_data', JSON.stringify({
      name: user.name,
      email: user.email,
      avatar: user.avatar
    }));

    if (user.token) {
      localStorage.setItem(AUTH_TOKEN_KEY, user.token);
    }

    // Reload entries after login
    loadAllEntries();
  };

  const handleCancelLogin = () => {
    setShowLoginScreen(false);
  };

  const handleLogout = async () => {
    if (confirm('Bạn có chắc muốn đăng xuất?')) {
      try {
        const token = localStorage.getItem(AUTH_TOKEN_KEY);

        if (token) {
          const res = await fetch(`${API_BASE}/api/v1/tarot-ai/auth/signout`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });

          if (!res.ok) {
            console.warn('Sign-out API call failed, proceeding with local logout');
          }
        }

        setUserData(null);
        setIsLoggedIn(false);
        setAllEntries([]);
        localStorage.removeItem('user_data');
        localStorage.removeItem(AUTH_TOKEN_KEY);

        alert('Đã đăng xuất thành công');
      } catch (e) {
        console.error('Logout error:', e);
        setUserData(null);
        setIsLoggedIn(false);
        setAllEntries([]);
        localStorage.removeItem('user_data');
        localStorage.removeItem(AUTH_TOKEN_KEY);
      }
    }
  };

  const handleResetOnboarding = () => {
    if (confirm('Bạn có chắc muốn xem lại hướng dẫn?')) {
      localStorage.removeItem('onboarding_complete');
      localStorage.removeItem('user_data');
      localStorage.removeItem(AUTH_TOKEN_KEY);
      window.location.reload();
    }
  };

  const getEntryColor = (type: 'emotion' | 'tarot' | 'gratitude') => {
    switch (type) {
      case 'emotion':
        return '#E9DFD2';
      case 'tarot':
        return '#C9E5E9';
      case 'gratitude':
        return '#FBE7D5';
      default:
        return '#E9DFD2';
    }
  };

  const getTypeLabel = (type: 'emotion' | 'tarot' | 'gratitude') => {
    switch (type) {
      case 'emotion':
        return 'Cảm xúc';
      case 'tarot':
        return 'Tarot';
      case 'gratitude':
        return 'Biết ơn';
      default:
        return '';
    }
  };

  const handleReadingClick = (entry: JournalEntry) => {
    if (entry.type === 'tarot' && entry.rawData) {
      loadReadingDetails(entry.id as number, entry.rawData);
      setShowReadingModal(true);
    }
  };

  // Add timestamp parsing utility
  const parseTimeString = (timeStr: string): number => {
    if (!timeStr) return 0;
    const match = timeStr.match(/(\d{1,2}):(\d{2})/);
    if (!match) return 0;
    let hours = parseInt(match[1], 10) || 0;
    const minutes = parseInt(match[2], 10) || 0;
    const isPM = /PM|CH/i.test(timeStr);
    const isAM = /AM|SA/i.test(timeStr);
    if (isPM && hours < 12) hours += 12;
    if (isAM && hours === 12) hours = 0;
    return hours * 60 + minutes;
  };

  // Calculate last activity label
  const latestEntry = allEntries[0];
  const lastActivityLabel = latestEntry?.sortKey
    ? formatUTCDateTime(new Date(latestEntry.sortKey).toISOString())
    : 'Chưa có hoạt động';

  return (
    <div className="relative flex flex-col min-h-screen page-transition" style={{ background: '#F9F5F1' }}>
      {showLoginScreen && (
        <GoogleLoginScreen
          onLoginSuccess={handleLoginSuccess}
          onCancel={handleCancelLogin}
        />
      )}

      {/* Tarot Reading Detail Modal */}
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
              <p style={{ color: '#7A7A7A' }}>Đang tải chi tiết...</p>
            </div>
          ) : selectedReading ? (
            <div className="p-6 space-y-6">
              {/* Header */}
              <DialogHeader>
                <div className="space-y-2">
                  <div className="flex items-center justify-center gap-2 mb-4">
                    <Sparkles className="w-5 h-5" style={{ color: '#7A7A7A' }} />
                    <DialogTitle
                      style={{
                        fontFamily: 'Cormorant Garamond, serif',
                        color: '#4A4A4A',
                        fontSize: '1.5rem',
                        margin: 0
                      }}
                    >
                      Trải bài của bạn
                    </DialogTitle>
                  </div>

                  <DialogDescription style={{ display: 'none' }}>
                    Chi tiết lần trải bài Tarot
                  </DialogDescription>

                  {/* Question */}
                  <div
                    className="rounded-2xl p-4"
                    style={{
                      background: '#E6DFEF',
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
                      color: '#4A4A4A',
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
                      key={index}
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
                              background: 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)',
                              fontSize: '0.7rem',
                              color: '#4A4A4A',
                              fontWeight: 600,
                              textTransform: 'uppercase',
                              letterSpacing: '0.08em',
                              boxShadow: '0 2px 8px rgba(201, 229, 233, 0.3)'
                            }}
                          >
                            ✨ {card.position}
                            {card.reversed && ' (Lá bài ngược)'}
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
                            background: 'linear-gradient(135deg, #FBE7D5 0%, #FEFDFB 100%)',
                            borderLeft: '4px solid #E9DFD2',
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
                            💝 {card.healingMessage}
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
                    background: '#E6DFEF',
                    border: '1px solid rgba(74, 74, 74, 0.1)'
                  }}
                >
                  <p style={{
                    fontSize: '0.75rem',
                    color: '#7A7A7A',
                    marginBottom: '8px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    fontWeight: 600
                  }}>
                    💡 Khuyến nghị
                  </p>
                  <ul style={{ paddingLeft: '16px' }}>
                    {selectedReading.recommendations.map((rec, idx) => (
                      <li key={idx} style={{
                        fontSize: '0.875rem',
                        color: '#4A4A4A',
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
                    background: '#FBE7D5',
                    border: '1px solid rgba(74, 74, 74, 0.1)'
                  }}
                >
                  <p style={{
                    fontSize: '0.75rem',
                    color: '#7A7A7A',
                    marginBottom: '8px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    fontWeight: 600
                  }}>
                    ⚠️ Lưu ý
                  </p>
                  <ul style={{ paddingLeft: '16px' }}>
                    {selectedReading.cautions.map((cau, idx) => (
                      <li key={idx} style={{
                        fontSize: '0.875rem',
                        color: '#4A4A4A',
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
                    background: '#C9E5E9',
                    border: '1px solid rgba(74, 74, 74, 0.1)'
                  }}
                >
                  <p style={{
                    fontSize: '0.75rem',
                    color: '#7A7A7A',
                    marginBottom: '8px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    fontWeight: 600
                  }}>
                    ✨ Năng lượng
                  </p>
                  <p style={{
                    fontSize: '0.875rem',
                    color: '#4A4A4A',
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
                  background: '#E6DFEF',
                  color: '#4A4A4A',
                  fontFamily: 'DM Sans, sans-serif',
                  fontWeight: 500,
                  border: 'none'
                }}
              >
                Đóng
              </Button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <div className="flex-1 px-6 pt-8 pb-24 overflow-y-auto">
        <div className="space-y-6 fade-in">
          {/* Header */}
          <div className="text-center space-y-2">
            <h2 style={{ fontFamily: 'Lora, serif', color: '#4A4A4A' }}>
              Hành trình của tôi 🌙
            </h2>
            <p className="affirmation">
              Mọi bước đi đều có ý nghĩa của nó
            </p>
          </div>

          {/* User Profile Card */}
          <div
            className="rounded-2xl p-5 soft-shadow"
            style={{
              background: isLoggedIn ? '#E6DFEF' : '#E9DFD2',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)'
            }}
          >
            {isLoggedIn && userData ? (
              <div className="flex items-start gap-4">
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden"
                  style={{ background: '#FEFDFB' }}
                >
                  {userData.avatar ? (
                    <img
                      src={userData.avatar}
                      alt={userData.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-2xl">🌸</span>
                  )}
                </div>
                <div className="flex-1 pt-1">
                  <p style={{
                    fontSize: '1.125rem',
                    color: '#4A4A4A',
                    fontWeight: 600,
                    marginBottom: '2px',
                    fontFamily: 'DM Sans, sans-serif'
                  }}>
                    {userData.name}
                  </p>
                  <p style={{
                    fontSize: '0.875rem',
                    color: '#7A7A7A',
                    marginBottom: '8px',
                    fontFamily: 'DM Sans, sans-serif'
                  }}>
                    {userData.email}
                  </p>
                  <div className="flex items-center gap-2 mb-3" style={{ fontSize: '0.75rem', color: '#4A4A4A', fontFamily: 'DM Sans, sans-serif' }}>
                    <Calendar className="w-3 h-3" style={{ color: '#7A7A7A' }} />
                    <span>Hoạt động gần nhất: {lastActivityLabel}</span>
                  </div>
                  <p style={{ fontSize: '0.75rem', color: '#7A7A7A', marginBottom: '8px', fontFamily: 'DM Sans, sans-serif' }}>
                    Tổng số mục đã lưu: {allEntries.length}
                  </p>
                  <div
                    className="inline-flex items-center gap-1 mt-2 px-2 py-1 rounded-lg"
                    style={{ background: 'rgba(255, 255, 255, 0.5)' }}
                  >
                    <div className="w-2 h-2 rounded-full breathe" style={{ background: '#34A853' }} />
                    <span style={{
                      fontSize: '0.6875rem',
                      color: '#4A4A4A',
                      fontWeight: 500
                    }}>
                      Đã đồng bộ
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <div
                  className="w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: '#FEFDFB' }}
                >
                  <User className="w-7 h-7" style={{ color: '#7A7A7A', strokeWidth: 2.5 }} />
                </div>
                <div>
                  <p style={{
                    fontSize: '0.875rem',
                    color: '#4A4A4A',
                    fontWeight: 500,
                    fontFamily: 'DM Sans, sans-serif'
                  }}>
                    Chưa đăng nhập
                  </p>
                  <p style={{
                    fontSize: '0.75rem',
                    color: '#7A7A7A',
                    fontFamily: 'DM Sans, sans-serif'
                  }}>
                    Đăng nhập để đồng bộ dữ liệu lên cloud
                  </p>
                  <p style={{ fontSize: '0.75rem', color: '#4A4A4A', marginTop: '6px', fontFamily: 'DM Sans, sans-serif' }}>
                    Hoạt động gần nhất: {lastActivityLabel}
                  </p>
                  <p style={{ fontSize: '0.75rem', color: '#7A7A7A', fontFamily: 'DM Sans, sans-serif' }}>
                    Tổng số mục đã lưu: {allEntries.length}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            {!isLoggedIn ? (
              <Button
                onClick={handleLogin}
                className="w-full h-14 rounded-xl soft-shadow button-glow interactive"
                style={{
                  background: '#C9E5E9',
                  color: '#4A4A4A',
                  fontWeight: 500
                }}
              >
                <svg width="20" height="20" viewBox="0 0 18 18" fill="none" className="mr-2">
                  <path d="M17.64 9.20443C17.64 8.56625 17.5827 7.95262 17.4764 7.36353H9V10.8449H13.8436C13.635 11.9699 13.0009 12.9231 12.0477 13.5613V15.8194H14.9564C16.6582 14.2526 17.64 11.9453 17.64 9.20443Z" fill="#4285F4" />
                  <path d="M8.99976 18C11.4298 18 13.467 17.1941 14.9561 15.8195L12.0475 13.5613C11.2416 14.1013 10.2107 14.4204 8.99976 14.4204C6.65567 14.4204 4.67158 12.8372 3.96385 10.71H0.957031V13.0418C2.43794 15.9831 5.48158 18 8.99976 18Z" fill="#34A853" />
                  <path d="M3.96409 10.7098C3.78409 10.1698 3.68182 9.59301 3.68182 8.99983C3.68182 8.40665 3.78409 7.82983 3.96409 7.28983V4.95801H0.957273C0.347727 6.17301 0 7.54755 0 8.99983C0 10.4521 0.347727 11.8266 0.957273 13.0416L3.96409 10.7098Z" fill="#FBBC05" />
                  <path d="M8.99976 3.57955C10.3211 3.57955 11.5075 4.03364 12.4402 4.92545L15.0216 2.34409C13.4629 0.891818 11.4257 0 8.99976 0C5.48158 0 2.43794 2.01682 0.957031 4.95818L3.96385 7.29C4.67158 5.16273 6.65567 3.57955 8.99976 3.57955Z" fill="#EA4335" />
                </svg>
                Đăng nhập bằng Google
              </Button>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Button
                  onClick={handleBackup}
                  className="h-12 rounded-xl soft-shadow button-glow interactive"
                  style={{
                    background: '#C9E5E9',
                    color: '#4A4A4A'
                  }}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Sao lưu
                </Button>

                <Button
                  onClick={handleLogout}
                  className="h-12 rounded-xl interactive"
                  style={{
                    background: 'transparent',
                    color: '#7A7A7A',
                    border: '1px solid rgba(122, 122, 122, 0.2)'
                  }}
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Đăng xuất
                </Button>
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div
              className="rounded-2xl p-4 soft-shadow text-center"
              style={{ background: '#FFFFFF' }}
            >
              <p style={{
                fontSize: '1.5rem',
                fontFamily: 'Cormorant Garamond, serif',
                color: '#4A4A4A'
              }}>
                {getTotalByType('emotion')}
              </p>
              <p style={{
                fontSize: '0.75rem',
                color: '#7A7A7A'
              }}>
                Cảm xúc
              </p>
            </div>
            <div
              className="rounded-2xl p-4 soft-shadow text-center"
              style={{ background: '#FFFFFF' }}
            >
              <p style={{
                fontSize: '1.5rem',
                fontFamily: 'Cormorant Garamond, serif',
                color: '#4A4A4A'
              }}>
                {getTotalByType('gratitude')}
              </p>
              <p style={{
                fontSize: '0.75rem',
                color: '#7A7A7A'
              }}>
                Biết ơn
              </p>
            </div>
            <div
              className="rounded-2xl p-4 soft-shadow text-center"
              style={{ background: '#FFFFFF' }}
            >
              <p style={{
                fontSize: '1.5rem',
                fontFamily: 'Cormorant Garamond, serif',
                color: '#4A4A4A'
              }}>
                {getTotalByType('tarot')}
              </p>
              <p style={{
                fontSize: '0.75rem',
                color: '#7A7A7A'
              }}>
                Tarot
              </p>
            </div>
          </div>

          {/* Tabs */}
          <Tabs
            defaultValue="all"
            className="w-full"
            onValueChange={setSelectedTab}
          >
            <TabsList
              className="grid w-full grid-cols-5 h-auto p-1 rounded-2xl"
              style={{ background: '#E9DFD2' }}
            >
              <TabsTrigger
                value="all"
                className="rounded-xl py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all duration-200"
                style={{
                  fontSize: '0.75rem',
                  fontFamily: 'DM Sans, sans-serif'
                }}
              >
                Tất cả
              </TabsTrigger>
              <TabsTrigger
                value="emotion"
                className="rounded-xl py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all duration-200"
                style={{
                  fontSize: '0.75rem',
                  fontFamily: 'DM Sans, sans-serif'
                }}
              >
                Cảm xúc
              </TabsTrigger>
              <TabsTrigger
                value="tarot"
                className="rounded-xl py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all duration-200"
                style={{
                  fontSize: '0.75rem',
                  fontFamily: 'DM Sans, sans-serif'
                }}
              >
                Tarot
              </TabsTrigger>
              <TabsTrigger
                value="gratitude"
                className="rounded-xl py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all duration-200"
                style={{
                  fontSize: '0.75rem',
                  fontFamily: 'DM Sans, sans-serif'
                }}
              >
                Biết ơn
              </TabsTrigger>
              <TabsTrigger
                value="insights"
                className="rounded-xl py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all duration-200"
                style={{
                  fontSize: '0.75rem',
                  fontFamily: 'DM Sans, sans-serif'
                }}
              >
                <TrendingUp className="w-3 h-3" />
              </TabsTrigger>
            </TabsList>

            {/* All / Emotion / Tarot / Gratitude Tabs - TIMELINE VIEW */}
            {['all', 'emotion', 'tarot', 'gratitude'].map((tabType) => (
              <TabsContent key={tabType} value={tabType} className="mt-6 space-y-8">
                {loadingEntries ? (
                  <div className="text-center py-8">
                    <p style={{ color: '#999', fontSize: '0.875rem' }}>Đang tải dữ liệu...</p>
                  </div>
                ) : allEntries.length === 0 ? (
                  <div className="text-center py-8">
                    <p style={{ color: '#7A7A7A', fontSize: '0.875rem' }}>
                      {tabType === 'all' ? 'Chưa có dữ liệu nào' : `Chưa có ${getTypeLabel(tabType as any)}`}
                    </p>
                  </div>
                ) : (
                  sortedMonthKeys.map((monthKey) => {
                    const monthEntries = groupedByMonth[monthKey];
                    const filtered = filterEntries(monthEntries);

                    if (filtered.length === 0) return null;

                    // Group filtered entries by date within the month with defensive checks
                    const entriesByDate = filtered.reduce((acc, entry) => {
                      if (!entry.date) {
                        console.warn('Filtered entry missing date:', entry);
                        return acc;
                      }
                      if (!acc[entry.date]) {
                        acc[entry.date] = [];
                      }
                      acc[entry.date].push(entry);
                      return acc;
                    }, {} as Record<string, JournalEntry[]>);

                    const sortedDates = Object.keys(entriesByDate).sort((a, b) => {
                      // Parse dates properly for comparison
                      const dateA = new Date(a).getTime();
                      const dateB = new Date(b).getTime();
                      return dateB - dateA; // Descending order: newest dates first
                    });
                    const today = getTodayString();
                    const isCurrentMonth = monthKey === today.substring(0, 7);

                    return (
                      <div key={monthKey}>
                        {/* Month Header */}
                        <div className="mb-6">
                          <h3
                            style={{
                              fontFamily: 'Cormorant Garamond, serif',
                              fontSize: '1.25rem',
                              color: '#4A4A4A',
                              marginBottom: '12px',
                              fontWeight: 600
                            }}
                          >
                            {formatMonthYear(monthKey)}
                            {isCurrentMonth && (
                              <span
                                style={{
                                  fontSize: '0.75rem',
                                  color: '#7A7A7A',
                                  marginLeft: '8px',
                                  fontWeight: 400
                                }}
                              >
                                (Tháng này)
                              </span>
                            )}
                          </h3>

                          {/* Timeline */}
                          <div className="space-y-6 relative">
                            {/* Timeline line */}
                            <div
                              className="absolute left-6 top-6 bottom-0 w-0.5"
                              style={{ background: '#E0D9D0' }}
                            />

                            {sortedDates.map((date, dateIndex) => {
                              const dateEntries = entriesByDate[date];

                              // Sort entries by sortKey (timestamp) descending - most recent first within the day
                              const sortedEntries = [...dateEntries].sort((a, b) => {
                                const timeA = a.sortKey || 0;
                                const timeB = b.sortKey || 0;
                                return timeB - timeA;
                              });

                              const isToday = date === today;

                              return (
                                <div key={date} className="grid grid-cols-[48px_1fr] gap-4">
                                  <div className="flex flex-col items-center">
                                    <div
                                      className="flex items-center justify-center"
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
                                        style={{ color: isToday ? '#4A4A4A' : '#7A7A7A' }}
                                      />
                                    </div>
                                    {dateIndex !== sortedDates.length - 1 && (
                                      <div
                                        style={{
                                          width: '2px',
                                          flex: 1,
                                          background: '#E0D9D0',
                                          marginTop: '8px'
                                        }}
                                      />
                                    )}
                                  </div>

                                  <div className="pt-1">
                                    <div className="flex items-center gap-2 mb-3">
                                      <h4
                                        style={{
                                          fontSize: '0.95rem',
                                          color: '#4A4A4A',
                                          fontWeight: 600,
                                          fontFamily: 'DM Sans, sans-serif'
                                        }}
                                      >
                                        {formatDate(date)}
                                      </h4>
                                    </div>

                                    <div className="space-y-2">
                                      {sortedEntries.map((entry, index) => (
                                        <div
                                          key={index}
                                          onClick={() => handleReadingClick(entry)}
                                          className={`rounded-2xl p-4 soft-shadow ${entry.type === 'tarot' ? 'cursor-pointer hover:shadow-md' : ''} transition-shadow`}
                                          style={{
                                            background: getEntryColor(entry.type),
                                            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)'
                                          }}
                                        >
                                          <div className="flex items-start gap-3">
                                            <div className="text-2xl emoji-tap flex-shrink-0">{entry.emoji}</div>
                                            <div className="flex-1 min-w-0">
                                              <p
                                                style={{
                                                  fontSize: '0.95rem',
                                                  color: '#4A4A4A',
                                                  lineHeight: '1.5',
                                                  marginBottom: '6px',
                                                  fontFamily: 'DM Sans, sans-serif',
                                                  wordBreak: 'break-word'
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
                                                  flexWrap: 'wrap'
                                                }}
                                              >
                                                <span style={{ fontWeight: 500 }}>{entry.timestamp}</span>
                                                <span>•</span>
                                                <span>
                                                  {getTypeLabel(entry.type)}
                                                </span>
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </TabsContent>
            ))}

            {/* Insights Tab */}
            <TabsContent value="insights" className="mt-6 space-y-6">
              <MoodInsights period="week" />

              {/* Achievements Section */}
              <div
                className="rounded-3xl p-6 soft-shadow"
                style={{ background: '#FFFFFF' }}
              >
                <h3 className="text-center mb-6" style={{
                  fontFamily: 'Cormorant Garamond, serif',
                  fontSize: '1.5rem',
                  color: '#4A4A4A'
                }}>
                  Thành tựu 🏆
                </h3>

                <div className="grid grid-cols-3 gap-4">
                  <AchievementBadge type="streak_7" isUnlocked={true} size="md" />
                  <AchievementBadge type="first_journal" isUnlocked={true} size="md" />
                  <AchievementBadge type="first_tarot" isUnlocked={true} size="md" />
                  <AchievementBadge type="streak_30" isUnlocked={false} size="md" />
                  <AchievementBadge type="gratitude_100" isUnlocked={false} size="md" />
                  <AchievementBadge type="emotions_all" isUnlocked={false} size="md" />
                </div>

                <div className="mt-6 text-center">
                  <p className="affirmation" style={{ fontSize: '0.875rem' }}>
                    Tiếp tục hành trình để mở khóa thêm thành tựu 🌟
                  </p>
                </div>
              </div>

              {/* Statistics Cards */}
              <div className="grid grid-cols-2 gap-4">
                <div
                  className="rounded-2xl p-4 text-center soft-shadow"
                  style={{ background: 'linear-gradient(135deg, #E6DFEF 0%, #F0EBF5 100%)' }}
                >
                  <p style={{ fontSize: '2rem', color: '#4A4A4A', marginBottom: '4px' }}>
                    {getTotalByType('emotion')}
                  </p>
                  <p style={{ fontSize: '0.75rem', color: '#7A7A7A' }}>
                    Nhật ký cảm xúc
                  </p>
                </div>

                <div
                  className="rounded-2xl p-4 text-center soft-shadow"
                  style={{ background: 'linear-gradient(135deg, #C9E5E9 0%, #DCF0F2 100%)' }}
                >
                  <p style={{ fontSize: '2rem', color: '#4A4A4A', marginBottom: '4px' }}>
                    {getTotalByType('tarot')}
                  </p>
                  <p style={{ fontSize: '0.75rem', color: '#7A7A7A' }}>
                    Lần trải bài
                  </p>
                </div>

                <div
                  className="rounded-2xl p-4 text-center soft-shadow"
                  style={{ background: 'linear-gradient(135deg, #FBE7D5 0%, #F9F5F1 100%)' }}
                >
                  <p style={{ fontSize: '2rem', color: '#4A4A4A', marginBottom: '4px' }}>
                    {getTotalByType('gratitude')}
                  </p>
                  <p style={{ fontSize: '0.75rem', color: '#7A7A7A' }}>
                    Điều biết ơn
                  </p>
                </div>

                <div
                  className="rounded-2xl p-4 text-center soft-shadow"
                  style={{ background: 'linear-gradient(135deg, #E9DFD2 0%, #F9F5F1 100%)' }}
                >
                  <p style={{ fontSize: '2rem', color: '#4A4A4A', marginBottom: '4px' }}>
                    7 🔥
                  </p>
                  <p style={{ fontSize: '0.75rem', color: '#7A7A7A' }}>
                    Streak hiện tại
                  </p>
                </div>
              </div>
            </TabsContent>
          </Tabs>

          {/* Affirmation */}
          <div className="affirmation text-center py-4">
            Bạn đã đi được một chặng đường dài rồi 🌿
          </div>

          {/* Debug: Reset Onboarding */}
          <div className="text-center pb-4">
            <button
              onClick={handleResetOnboarding}
              className="interactive"
              style={{
                color: '#7A7A7A',
                fontSize: '0.75rem',
                fontFamily: 'DM Sans, sans-serif',
                textDecoration: 'underline',
                opacity: 0.6
              }}
            >
              Xem lại hướng dẫn
            </button>
          </div>
        </div>
      </div>

      <BottomNav currentTab="profile" onNavigate={onNavigate} />
    </div>
  );
}