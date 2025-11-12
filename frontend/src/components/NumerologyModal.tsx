import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Sparkles, Edit3, BookOpen, ChevronDown } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';
import { Badge } from './ui/badge';
import { toast } from 'sonner';
import { apiClient } from '../services/api';
import { MarkdownContent } from './MarkdownContent';
import { personalDayContent, personalMonthContent, personalYearContent } from '../utils/personalCycleContent';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:6868';
const STORAGE_KEY = 'numerology_profile_local';
const AUTH_TOKEN_KEY = 'auth_token';
const USER_DATA_KEY = 'user_data';

interface NumerologyModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProfileUpdate?: () => void;
  onNavigateToJournal?: () => void;
  onNavigateToTarot?: (prefillQuestion?: string) => void;
}

interface NumerologyProfile {
  id: number;
  full_name: string;
  birth_date: string;
  life_path_number: number;
  destiny_number: number;
  soul_number: number;
  personality_number: number;
  created_at: string;
  updated_at: string;
}

interface DailyReading {
  id: number;
  reading_date: string;
  personal_day_number: number;
  personal_month_number: number;
  personal_year_number: number;
  day_insight?: string;
  day_journal_prompt?: string;
  day_tarot_question?: string;
  day_primary_action?: string;
  month_insight?: string;
  month_tarot_suggestion?: string;
  month_journal_prompts?: string[];
  year_insight?: string;
}

interface FullNumerologyData {
  profile: NumerologyProfile;
  today_reading: DailyReading;
}

export function NumerologyModal({ open, onOpenChange, onProfileUpdate, onNavigateToJournal, onNavigateToTarot }: NumerologyModalProps) {
  const [profile, setProfile] = useState<NumerologyProfile | null>(null);
  const [todayReading, setTodayReading] = useState<DailyReading | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userName, setUserName] = useState<string>('');

  // Collapsible states
  const [monthOpen, setMonthOpen] = useState(false);
  const [yearOpen, setYearOpen] = useState(false);

  // Read more/less states for long content
  const [monthContentExpanded, setMonthContentExpanded] = useState(false);
  const [yearContentExpanded, setYearContentExpanded] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    fullName: '',
    birthDate: ''
  });
  const [errors, setErrors] = useState<{ fullName?: string; birthDate?: string }>({});

  // Load profile on mount
  useEffect(() => {
    if (open) {
      loadUserNameFromStorage();
      checkAuthAndLoadProfile();
    }
  }, [open]);

  const loadUserNameFromStorage = () => {
    try {
      const userData = localStorage.getItem(USER_DATA_KEY);
      if (userData) {
        const parsed = JSON.parse(userData);
        if (parsed.name) {
          setUserName(parsed.name);
          // Pre-fill form if no profile exists yet and form is empty
          if (!profile && !formData.fullName) {
            setFormData(prev => ({
              ...prev,
              fullName: parsed.name
            }));
          }
        }
      }
    } catch (e) {
      console.error('Error loading user data:', e);
    }
  };

  const checkAuthAndLoadProfile = async () => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    setIsAuthenticated(!!token);

    if (token) {
      await loadProfile();
    } else {
      loadLocalProfile();
    }
  };

  const loadProfile = async () => {
    setIsLoading(true);
    try {
      const data = await apiClient.get<FullNumerologyData>('/numerology/full');
      setProfile(data.profile);
      setTodayReading(data.today_reading);
    } catch (error: any) {
      // Profile doesn't exist yet - this is fine for first time users
      if (error.response?.status !== 404) {
        console.error('Error loading profile:', error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const loadLocalProfile = () => {
    setIsLoading(true);
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        setProfile(data.profile);
        setTodayReading(data.today_reading);
      }
    } catch (e) {
      console.error('Error loading local profile:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const validateForm = () => {
    const newErrors: { fullName?: string; birthDate?: string } = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Vui lòng nhập họ tên';
    }

    if (!formData.birthDate) {
      newErrors.birthDate = 'Vui lòng chọn ngày sinh';
    } else {
      const date = new Date(formData.birthDate);
      if (isNaN(date.getTime())) {
        newErrors.birthDate = 'Ngày sinh không hợp lệ';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCalculate = async () => {
    if (!validateForm()) return;

    setIsCalculating(true);
    try {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);

      if (!token) {
        // For non-logged-in users, they should log in first to get results
        toast.info('Vui lòng đăng nhập để xem kết quả chi tiết 🔐', {
          duration: 3000,
        });
        setIsCalculating(false);
        return;
      }

      // Token exists, proceed with backend save
      await apiClient.post('/numerology/profile', {
        full_name: formData.fullName,
        birth_date: formData.birthDate
      });

      setIsEditing(false);
      onProfileUpdate?.();

      toast.success('Đã tạo hồ sơ thành công ✨');
    } catch (error) {
      console.error('Error creating/updating profile:', error);
      toast.error('Không thể lưu hồ sơ. Vui lòng thử lại.');
    } finally {
      setIsCalculating(false);
    }
  };

  // Track action when user clicks CTAs
  const trackNumerologyAction = async (
    action_type: string,
    action_context: string
  ) => {
    if (!todayReading || !isAuthenticated) return;

    try {
      await apiClient.post('/numerology/action', {
        reading_id: todayReading.id,
        action_type,
        action_context
      });
    } catch (error) {
      console.error('Error tracking action:', error);
    }
  };

  const handleEdit = () => {
    if (profile) {
      setFormData({
        fullName: profile.full_name,
        birthDate: profile.birth_date
      });
    } else if (userName && !formData.fullName) {
      // Pre-fill with user's name if available
      setFormData(prev => ({
        ...prev,
        fullName: userName
      }));
    }
    setIsEditing(true);
  };

  const handleClose = () => {
    setIsEditing(false);
    onOpenChange(false);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  // Reset view when modal opens/closes
  useEffect(() => {
    if (!open) {
      setIsEditing(false);
    }
  }, [open]);

  // Intercept close: if in edit mode, go back to overview
  const handleModalClose = (shouldClose: boolean) => {
    if (!shouldClose) {
      if (isEditing) {
        setIsEditing(false);
      } else {
        handleClose();
      }
    }
  };

  // Show loading state FIRST before checking profile
  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="mx-auto rounded-3xl border-0 p-0 overflow-hidden w-[calc(100%-2rem)] max-w-md">
          <div className="p-12 text-center space-y-6">
            <div
              className="flex items-center justify-center rounded-full mx-auto"
              style={{
                width: '80px',
                height: '80px',
                background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.3) 0%, rgba(249, 245, 241, 0.5) 100%)',
                animation: 'rotate360 2s linear infinite'
              }}
            >
              <span style={{ fontSize: '2.5rem', animation: 'sparkleMove 2s ease-in-out infinite' }}>✨</span>
            </div>

            <div className="space-y-3">
              <h3 style={{
                fontFamily: 'Lora, serif',
                fontSize: '1.25rem',
                color: '#4A4A4A',
                fontWeight: 600
              }}>
                Đang tính toán năng lượng của bạn
              </h3>
              <p style={{
                fontSize: '0.9375rem',
                color: '#7A7A7A',
                lineHeight: '1.6',
                fontStyle: 'italic'
              }}>
                Chúng tôi đang phân tích các con số may mắn cho ngày hôm nay...
              </p>
            </div>

            <div className="flex items-center justify-center gap-1">
              <div
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: 'rgba(232, 216, 177, 0.8)',
                  animation: 'bounce 1.4s infinite'
                }}
              />
              <div
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: 'rgba(232, 216, 177, 0.8)',
                  animation: 'bounce 1.4s infinite',
                  animationDelay: '0.2s'
                }}
              />
              <div
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: 'rgba(232, 216, 177, 0.8)',
                  animation: 'bounce 1.4s infinite',
                  animationDelay: '0.4s'
                }}
              />
            </div>

            <style>{`
              @keyframes rotate360 {
                from {
                  transform: rotate(0deg);
                }
                to {
                  transform: rotate(360deg);
                }
              }

              @keyframes sparkleMove {
                0%, 100% {
                  transform: scale(1);
                  opacity: 0.8;
                }
                50% {
                  transform: scale(1.1);
                  opacity: 1;
                }
              }

              @keyframes bounce {
                0%, 80%, 100% {
                  transform: translateY(0);
                  opacity: 0.5;
                }
                40% {
                  transform: translateY(-10px);
                  opacity: 1;
                }
              }
            `}</style>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Then show form if no profile or editing
  if (!profile || isEditing) {
    return (
      <Dialog open={open} onOpenChange={handleModalClose}>
        <DialogContent
          className="mx-auto rounded-3xl border-0 p-0 overflow-hidden w-[calc(100%-2rem)] max-w-md"
          style={{
            background: '#FAF6F2',
            boxShadow: '0 8px 24px rgba(0,0,0,0.1)'
          }}
        >
          <div className="p-6 space-y-6">
            <DialogHeader>
              <div className="flex flex-col items-center space-y-3 text-center">
                <div
                  className="flex items-center justify-center rounded-full"
                  style={{
                    width: '72px',
                    height: '72px',
                    background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.3) 0%, rgba(249, 245, 241, 0.5) 100%)',
                    backdropFilter: 'blur(8px)'
                  }}
                >
                  <span style={{ fontSize: '2rem' }}>🌕</span>
                </div>
                <DialogTitle
                  style={{
                    fontFamily: 'Lora, serif',
                    color: '#4A4A4A',
                    fontSize: '1.5rem'
                  }}
                >
                  {isEditing ? 'Chỉnh sửa thông tin' : 'Khám phá năng lượng bản thân'}
                </DialogTitle>
                <DialogDescription style={{
                  fontSize: '0.9375rem',
                  color: '#7A7A7A',
                  lineHeight: '1.6',
                  fontStyle: 'italic'
                }}>
                  Nhập họ tên và ngày sinh để bắt đầu
                </DialogDescription>
              </div>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="fullName" style={{ fontSize: '0.875rem', color: '#4A4A4A', marginBottom: '8px', display: 'block' }}>
                  Họ và tên đầy đủ
                </Label>
                <Input
                  id="fullName"
                  placeholder={userName || "Nguyễn Văn A"}
                  value={formData.fullName}
                  onChange={(e) => {
                    setFormData({ ...formData, fullName: e.target.value });
                    if (errors.fullName) setErrors({ ...errors, fullName: undefined });
                  }}
                  style={{
                    background: 'rgba(255, 255, 255, 0.8)',
                    border: errors.fullName ? '1px solid #E57373' : '1px solid rgba(232, 216, 177, 0.3)',
                    borderRadius: '12px',
                    padding: '12px 16px',
                    fontSize: '1rem'
                  }}
                />
                {errors.fullName && (
                  <p style={{ fontSize: '0.75rem', color: '#E57373', marginTop: '4px' }}>
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="birthDate" style={{ fontSize: '0.875rem', color: '#4A4A4A', marginBottom: '8px', display: 'block' }}>
                  Ngày tháng năm sinh
                </Label>
                <Input
                  id="birthDate"
                  type="date"
                  value={formData.birthDate}
                  onChange={(e) => {
                    setFormData({ ...formData, birthDate: e.target.value });
                    if (errors.birthDate) setErrors({ ...errors, birthDate: undefined });
                  }}
                  style={{
                    background: 'rgba(255, 255, 255, 0.8)',
                    border: errors.birthDate ? '1px solid #E57373' : '1px solid rgba(232, 216, 177, 0.3)',
                    borderRadius: '12px',
                    padding: '12px 16px',
                    fontSize: '0.9375rem'
                  }}
                />
                {errors.birthDate && (
                  <p style={{ fontSize: '0.75rem', color: '#E57373', marginTop: '4px' }}>
                    {errors.birthDate}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <Button
                onClick={handleCalculate}
                disabled={isCalculating}
                className="w-full h-12 rounded-xl transition-all duration-300"
                style={{
                  background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.4) 0%, rgba(249, 245, 241, 0.6) 100%)',
                  color: '#4A4A4A',
                  border: '1px solid rgba(232, 216, 177, 0.4)',
                  cursor: isCalculating ? 'not-allowed' : 'pointer',
                  opacity: isCalculating ? 0.7 : 1
                }}
                onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
                  if (!isCalculating) {
                    e.currentTarget.style.background = 'linear-gradient(135deg, rgba(232, 216, 177, 0.6) 0%, rgba(249, 245, 241, 0.8) 100%)';
                    e.currentTarget.style.boxShadow = '0 8px 24px rgba(232, 216, 177, 0.4)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.borderColor = 'rgba(232, 216, 177, 0.6)';
                  }
                }}
                onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
                  if (!isCalculating) {
                    e.currentTarget.style.background = 'linear-gradient(135deg, rgba(232, 216, 177, 0.4) 0%, rgba(249, 245, 241, 0.6) 100%)';
                    e.currentTarget.style.boxShadow = 'none';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.borderColor = 'rgba(232, 216, 177, 0.4)';
                  }
                }}
              >
                {isCalculating ? '✨ Đang tính toán...' : (isEditing ? 'Cập nhật 🌟' : 'Khám phá ngay ✨')}
              </Button>

              {isEditing && (
                <Button
                  onClick={() => setIsEditing(false)}
                  className="w-full h-12 rounded-xl transition-all duration-300"
                  style={{
                    background: 'rgba(255, 255, 255, 0.6)',
                    color: '#7A7A7A',
                    border: '1px solid rgba(232, 216, 177, 0.2)'
                  }}
                  onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.9)';
                    e.currentTarget.style.borderColor = 'rgba(232, 216, 177, 0.4)';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.6)';
                    e.currentTarget.style.borderColor = 'rgba(232, 216, 177, 0.2)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  Hủy
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Finally show overview
  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="mx-auto rounded-3xl border-0 p-0 overflow-hidden w-[calc(100%-2rem)] max-w-md">
          <div className="p-12 text-center space-y-6">
            <div
              className="flex items-center justify-center rounded-full mx-auto"
              style={{
                width: '80px',
                height: '80px',
                background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.3) 0%, rgba(249, 245, 241, 0.5) 100%)',
                animation: 'rotate360 2s linear infinite'
              }}
            >
              <span style={{ fontSize: '2.5rem', animation: 'sparkleMove 2s ease-in-out infinite' }}>✨</span>
            </div>

            <div className="space-y-3">
              <h3 style={{
                fontFamily: 'Lora, serif',
                fontSize: '1.25rem',
                color: '#4A4A4A',
                fontWeight: 600
              }}>
                Đang tính toán năng lượng của bạn
              </h3>
              <p style={{
                fontSize: '0.9375rem',
                color: '#7A7A7A',
                lineHeight: '1.6',
                fontStyle: 'italic'
              }}>
                Chúng tôi đang phân tích các con số may mắn cho ngày hôm nay...
              </p>
            </div>

            <div className="flex items-center justify-center gap-1">
              <div
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: 'rgba(232, 216, 177, 0.8)',
                  animation: 'bounce 1.4s infinite'
                }}
              />
              <div
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: 'rgba(232, 216, 177, 0.8)',
                  animation: 'bounce 1.4s infinite',
                  animationDelay: '0.2s'
                }}
              />
              <div
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: 'rgba(232, 216, 177, 0.8)',
                  animation: 'bounce 1.4s infinite',
                  animationDelay: '0.4s'
                }}
              />
            </div>

            <style>{`
              @keyframes rotate360 {
                from {
                  transform: rotate(0deg);
                }
                to {
                  transform: rotate(360deg);
                }
              }

              @keyframes sparkleMove {
                0%, 100% {
                  transform: scale(1);
                  opacity: 0.8;
                }
                50% {
                  transform: scale(1.1);
                  opacity: 1;
                }
              }

              @keyframes bounce {
                0%, 80%, 100% {
                  transform: translateY(0);
                  opacity: 0.5;
                }
                40% {
                  transform: translateY(-10px);
                  opacity: 1;
                }
              }
            `}</style>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  const personalDay = todayReading?.personal_day_number || 1;
  const personalMonth = todayReading?.personal_month_number || 1;
  const personalYear = todayReading?.personal_year_number || 1;

  const dayContent = personalDayContent[personalDay];
  const monthContent = personalMonthContent[personalMonth];
  const yearContent = personalYearContent[personalYear];

  // Use AI-generated content if available, otherwise use static content
  const dayInsight = todayReading?.day_insight || dayContent.description;
  const dayJournalPrompt = todayReading?.day_journal_prompt || dayContent.journalPrompt;
  const dayTarotQuestion = todayReading?.day_tarot_question || dayContent.tarotQuestion;
  const dayPrimaryAction = todayReading?.day_primary_action || dayContent.primaryAction;

  // Month AI content
  const monthInsight = todayReading?.month_insight;
  const monthTarotSuggestion = todayReading?.month_tarot_suggestion || monthContent.tarotSuggestion;
  const monthJournalPrompts = todayReading?.month_journal_prompts || monthContent.journalPrompts;

  // Year AI content
  const yearInsight = todayReading?.year_insight;

  // Helper to truncate text to word limit
  const truncateText = (text: string, wordLimit: number = 150): { truncated: string; needsTruncation: boolean } => {
    const words = text.split(' ');
    if (words.length <= wordLimit) {
      return { truncated: text, needsTruncation: false };
    }
    return {
      truncated: words.slice(0, wordLimit).join(' ') + '...',
      needsTruncation: true
    };
  };

  // Helper to copy to clipboard
  const copyToClipboard = async (text: string) => {
    try {
      // Try modern Clipboard API first
      await navigator.clipboard.writeText(text);
      toast.success('Đã sao chép vào clipboard ✨', {
        duration: 2000,
        style: {
          background: 'rgba(250, 246, 242, 0.95)',
          color: '#4A4A4A',
          border: '1px solid rgba(232, 216, 177, 0.3)',
          borderRadius: '12px',
          fontSize: '0.875rem'
        }
      });
    } catch (err) {
      // Fallback for browsers that block clipboard API
      try {
        // Create temporary textarea
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);

        toast.success('Đã sao chép vào clipboard ✨', {
          duration: 2000,
          style: {
            background: 'rgba(250, 246, 242, 0.95)',
            color: '#4A4A4A',
            border: '1px solid rgba(232, 216, 177, 0.3)',
            borderRadius: '12px',
            fontSize: '0.875rem'
          }
        });
      } catch (fallbackErr) {
        // If both methods fail, show info message
        toast.info('Không thể sao chép tự động. Vui lòng chọn và copy thủ công.', {
          duration: 3000,
          style: {
            background: 'rgba(250, 246, 242, 0.95)',
            color: '#4A4A4A',
            border: '1px solid rgba(232, 216, 177, 0.3)',
            borderRadius: '12px',
            fontSize: '0.875rem'
          }
        });
      }
    }
  };

  // Main Overview View
  return (
    <Dialog open={open} onOpenChange={handleModalClose}>
      <DialogContent
        className="mx-auto rounded-3xl border-0 p-0 overflow-hidden w-[calc(100%-2rem)] max-w-md"
        style={{
          background: '#FAF6F2',
          boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Accessibility - Hidden but present for screen readers */}
        <VisuallyHidden>
          <DialogTitle>Phân tích năng lượng của bạn</DialogTitle>
          <DialogDescription>
            Xem phân tích năng lượng Personal Day, Month và Year của bạn theo thần số học
          </DialogDescription>
        </VisuallyHidden>

        {/* Sticky Header with Backdrop Blur */}
        <div
          className="flex-shrink-0"
          style={{
            background: 'rgba(250, 246, 242, 0.95)',
            backdropFilter: 'blur(12px)',
            borderBottom: '1px solid rgba(233, 223, 210, 0.6)',
            padding: '20px 24px'
          }}
        >
          <div>
            <h2 style={{
              fontFamily: 'Lora, serif',
              fontSize: '1.25rem',
              color: '#4A4A4A',
              fontWeight: 600,
              marginBottom: '8px'
            }}>
              Phân tích năng lượng của bạn
            </h2>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              <p style={{
                fontSize: '0.875rem',
                color: '#999',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                flex: 1
              }}>
                <span>{profile?.full_name}</span>
                <span>•</span>
                <span>{profile?.birth_date && formatDate(profile.birth_date)}</span>
              </p>
              <button
                onClick={handleEdit}
                className="interactive"
                style={{
                  padding: '8px 10px',
                  borderRadius: '8px',
                  color: '#8B7355',
                  background: 'rgba(232, 216, 177, 0.25)',
                  border: '1px solid rgba(232, 216, 177, 0.4)',
                  minWidth: '36px',
                  minHeight: '36px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(232, 216, 177, 0.4)';
                  e.currentTarget.style.borderColor = 'rgba(232, 216, 177, 0.6)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(232, 216, 177, 0.25)';
                  e.currentTarget.style.borderColor = 'rgba(232, 216, 177, 0.4)';
                }}
                aria-label="Chỉnh sửa thông tin"
              >
                <Edit3 size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div
          className="flex-1"
          style={{
            overflowY: 'auto',
            WebkitOverflowScrolling: 'touch',
            scrollbarWidth: 'none', // Firefox
            msOverflowStyle: 'none', // IE/Edge
          }}
        >
          <style>{`
            /* Hide scrollbar for Chrome, Safari and Opera */
            .flex-1::-webkit-scrollbar {
              display: none;
            }

            @keyframes gradientShift {
              0%, 100% {
                background-position: 0% 50%;
              }
              50% {
                background-position: 100% 50%;
              }
            }

            @keyframes sparkleMove {
              0%, 100% {
                transform: translateX(0) scale(1);
                opacity: 0.5;
              }
              50% {
                transform: translateX(10px) scale(1.1);
                opacity: 0.8;
              }
            }

            @keyframes bounceIn {
              0% {
                transform: scale(0.3);
                opacity: 0;
              }
              50% {
                transform: scale(1.05);
              }
              70% {
                transform: scale(0.9);
              }
              100% {
                transform: scale(1);
                opacity: 1;
              }
            }

            @keyframes rotate360 {
              from {
                transform: rotate(0deg);
              }
              to {
                transform: rotate(360deg);
              }
            }
          `}</style>

          <div className="p-6 space-y-6">
            {/* Personal Day Section - Use AI-generated content */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-3">
                <Badge
                  variant="secondary"
                  style={{
                    background: 'rgba(232, 216, 177, 0.2)',
                    color: '#8B7355',
                    border: '1px solid rgba(232, 216, 177, 0.3)',
                    fontSize: '0.6875rem',
                    fontWeight: 600,
                    letterSpacing: '0.5px',
                    textTransform: 'uppercase'
                  }}
                >
                  Hôm nay
                </Badge>
              </div>

              <div
                className="rounded-2xl p-5"
                style={{
                  background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.15) 0%, rgba(249, 245, 241, 0.25) 100%)',
                  border: '1px solid rgba(232, 216, 177, 0.3)',
                  boxShadow: '0 2px 8px rgba(139, 115, 85, 0.08)'
                }}
              >
                <h3 style={{
                  fontFamily: 'Lora, serif',
                  fontSize: '1.125rem',
                  color: '#4A4A4A',
                  fontWeight: 600,
                  marginBottom: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <span>Số {personalDay} – {dayContent.title}</span>
                  <span style={{ fontSize: '1.25rem' }}>{dayContent.emoji}</span>
                </h3>

                <p style={{
                  fontSize: '0.9375rem',
                  color: '#4A4A4A',
                  lineHeight: '1.7',
                  marginBottom: '16px'
                }}>
                  <MarkdownContent content={dayInsight} />
                </p>

                <div
                  className="mb-4"
                  style={{
                    borderLeft: '3px solid rgba(232, 216, 177, 0.5)',
                    paddingLeft: '16px',
                    paddingTop: '4px',
                    paddingBottom: '4px'
                  }}
                >
                  <p style={{
                    fontSize: '0.9375rem',
                    color: '#999',
                    lineHeight: '1.7',
                    fontStyle: 'italic'
                  }}>
                    <MarkdownContent content={dayJournalPrompt} />
                  </p>
                </div>

                {/* CTAs */}
                <div className="space-y-2">
                  {dayPrimaryAction === 'journal' ? (
                    <>
                      <Button
                        onClick={() => {
                          trackNumerologyAction('journal_click', 'personal_day');
                          onNavigateToJournal?.();
                          onOpenChange(false);
                        }}
                        className="w-full h-11 rounded-xl"
                        style={{
                          background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.4) 0%, rgba(249, 245, 241, 0.6) 100%)',
                          color: '#4A4A4A',
                          border: '1px solid rgba(232, 216, 177, 0.4)',
                          fontWeight: 600
                        }}
                      >
                        <BookOpen size={16} style={{ marginRight: '8px' }} />
                        Viết nhật ký ngay
                      </Button>
                      <Button
                        onClick={() => {
                          trackNumerologyAction('tarot_click', 'personal_day');
                          onNavigateToTarot?.(dayTarotQuestion); // Pass the tarot question
                          onOpenChange(false);
                        }}
                        className="w-full h-11 rounded-xl"
                        variant="ghost"
                        style={{
                          color: '#7A7A7A',
                          border: '1px solid rgba(232, 216, 177, 0.2)'
                        }}
                      >
                        <Sparkles size={16} style={{ marginRight: '8px' }} />
                        Rút 1 lá Tarot phù hợp
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        onClick={() => {
                          trackNumerologyAction('tarot_click', 'personal_day');
                          onNavigateToTarot?.(dayTarotQuestion); // Pass the tarot question
                          onOpenChange(false);
                        }}
                        className="w-full h-11 rounded-xl"
                        style={{
                          background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.4) 0%, rgba(249, 245, 241, 0.6) 100%)',
                          color: '#4A4A4A',
                          border: '1px solid rgba(232, 216, 177, 0.4)',
                          fontWeight: 600
                        }}
                      >
                        <Sparkles size={16} style={{ marginRight: '8px' }} />
                        Rút 1 lá Tarot phù hợp
                      </Button>
                      <Button
                        onClick={() => {
                          trackNumerologyAction('journal_click', 'personal_day');
                          onNavigateToJournal?.();
                          onOpenChange(false);
                        }}
                        className="w-full h-11 rounded-xl"
                        variant="ghost"
                        style={{
                          color: '#7A7A7A',
                          border: '1px solid rgba(232, 216, 177, 0.2)'
                        }}
                      >
                        <BookOpen size={16} style={{ marginRight: '8px' }} />
                        Viết nhật ký ngay
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Section B: Personal Month - Collapsed */}
            <Collapsible open={monthOpen} onOpenChange={setMonthOpen}>
              <div
                className="rounded-2xl overflow-hidden"
                style={{
                  background: 'rgba(255, 255, 255, 0.4)',
                  border: '1px solid rgba(232, 216, 177, 0.25)'
                }}
              >
                <CollapsibleTrigger asChild>
                  <button
                    className="w-full p-4 flex items-center justify-between interactive"
                    style={{ textAlign: 'left' }}
                  >
                    <div className="flex items-center gap-3">
                      <Badge
                        variant="outline"
                        style={{
                          borderColor: 'rgba(232, 216, 177, 0.4)',
                          color: '#8B7355',
                          fontSize: '0.6875rem',
                          fontWeight: 600
                        }}
                      >
                        Tháng này
                      </Badge>
                      <span style={{
                        fontFamily: 'Lora, serif',
                        fontSize: '1rem',
                        color: '#4A4A4A',
                        fontWeight: 600
                      }}>
                        Số {personalMonth} – {monthContent.title}
                      </span>
                      <span>{monthContent.emoji}</span>
                    </div>
                    <ChevronDown
                      size={18}
                      style={{
                        color: '#999',
                        transform: monthOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s'
                      }}
                    />
                  </button>
                </CollapsibleTrigger>

                <CollapsibleContent>
                  <div className="px-4 pb-4 space-y-4">
                    {/* AI-generated Month Insight */}
                    {monthInsight && (
                      <div
                        className="rounded-xl p-4"
                        style={{
                          background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.12) 0%, rgba(249, 245, 241, 0.2) 100%)',
                          border: '1px solid rgba(232, 216, 177, 0.25)'
                        }}
                      >
                        <p style={{
                          fontSize: '0.9375rem',
                          color: '#4A4A4A',
                          lineHeight: '1.7',
                        }}>
                          <MarkdownContent content={monthInsight} />
                        </p>
                      </div>
                    )}

                    {/* Supporting bullets - Show when no AI insight or as additional info */}
                    {!monthInsight && monthContent.bullets && monthContent.bullets.length > 0 && (
                      <div
                        className="rounded-xl p-4"
                        style={{
                          background: 'rgba(255, 255, 255, 0.6)',
                          border: '1px solid rgba(232, 216, 177, 0.2)'
                        }}
                      >
                        <ul className="space-y-2">
                          {monthContent.bullets.map((bullet, idx) => (
                            <li
                              key={idx}
                              style={{
                                fontSize: '0.875rem',
                                color: '#4A4A4A',
                                lineHeight: '1.6',
                                paddingLeft: '4px'
                              }}
                            >
                              • {bullet}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Button
                        onClick={() => {
                          trackNumerologyAction('tarot_click', 'personal_month');
                          onNavigateToTarot?.(monthTarotSuggestion); // Pass month tarot suggestion
                          onOpenChange(false);
                        }}
                        className="w-full rounded-xl"
                        variant="ghost"
                        style={{
                          color: '#7A7A7A',
                          border: '1px solid rgba(232, 216, 177, 0.2)',
                          fontSize: '0.875rem',
                          justifyContent: 'flex-start',
                          height: 'auto',
                          minHeight: '40px',
                          padding: '10px 12px',
                          textAlign: 'left',
                          whiteSpace: 'normal',
                          lineHeight: '1.4',
                          display: 'flex',
                          alignItems: 'flex-start'
                        }}
                      >
                        <Sparkles size={14} style={{ marginRight: '8px', flexShrink: 0, marginTop: '2px' }} />
                        <span style={{ flex: 1 }}>{monthTarotSuggestion}</span>
                      </Button>
                    </div>
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>

            {/* Section C: Personal Year - Collapsed */}
            <Collapsible open={yearOpen} onOpenChange={setYearOpen}>
              <div
                className="rounded-2xl overflow-hidden"
                style={{
                  background: 'rgba(255, 255, 255, 0.4)',
                  border: '1px solid rgba(232, 216, 177, 0.25)'
                }}
              >
                <CollapsibleTrigger asChild>
                  <button
                    className="w-full p-4 flex items-center justify-between interactive"
                    style={{ textAlign: 'left' }}
                  >
                    <div className="flex items-center gap-3">
                      <Badge
                        variant="outline"
                        style={{
                          borderColor: 'rgba(232, 216, 177, 0.4)',
                          color: '#8B7355',
                          fontSize: '0.6875rem',
                          fontWeight: 600
                        }}
                      >
                        Năm nay
                      </Badge>
                      <span style={{
                        fontFamily: 'Lora, serif',
                        fontSize: '1rem',
                        color: '#4A4A4A',
                        fontWeight: 600
                      }}>
                        Số {personalYear} – {yearContent.title}
                      </span>
                      <span>{yearContent.emoji}</span>
                    </div>
                    <ChevronDown
                      size={18}
                      style={{
                        color: '#999',
                        transform: yearOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s'
                      }}
                    />
                  </button>
                </CollapsibleTrigger>

                <CollapsibleContent>
                  <div className="px-4 pb-4 space-y-4">
                    <div>
                      {/* Show AI insight if available, otherwise static content */}
                      <p style={{
                        fontSize: '0.9375rem',
                        color: '#4A4A4A',
                        lineHeight: '1.7'
                      }}>
                        {(() => {
                          const content = yearInsight || yearContent.description;
                          const { truncated, needsTruncation } = truncateText(content, 150);
                          return yearContentExpanded ? (
                            <MarkdownContent content={content} />
                          ) : (
                            <MarkdownContent content={truncated} />
                          );
                        })()}
                      </p>
                      {truncateText(yearInsight || yearContent.description, 150).needsTruncation && (
                        <button
                          onClick={() => setYearContentExpanded(!yearContentExpanded)}
                          className="interactive mt-3"
                          style={{
                            fontSize: '0.8125rem',
                            color: '#8B7355',
                            fontStyle: 'italic',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          {yearContentExpanded ? (
                            <>Thu gọn <ChevronDown size={14} style={{ transform: 'rotate(180deg)' }} /></>
                          ) : (
                            <>Đọc thêm <ChevronDown size={14} /></>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>

            {/* Footer */}
            <div
              className="text-center py-6"
              style={{
                borderTop: '1px solid rgba(233, 223, 210, 0.3)'
              }}
            >
              <p style={{
                fontSize: '0.875rem',
                color: '#7A7A7A',
                lineHeight: '1.6',
                fontStyle: 'italic',
                marginBottom: '16px'
              }}>
                Năng lượng chỉ là chiếc la bàn — bạn là người cầm lái. 🌿
              </p>
              <Button
                onClick={() => onOpenChange(false)}
                className="rounded-xl px-6"
                variant="ghost"
                style={{
                  color: '#999',
                  fontSize: '0.875rem'
                }}
              >
                Đóng
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
