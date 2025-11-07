import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Sparkles, Calendar, Heart, User, Compass, ChevronLeft, Edit3, BookOpen, ChevronDown } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';
import { Badge } from './ui/badge';
import { toast } from 'sonner@2.0.3';
import {
  loadNumerologyProfile,
  saveNumerologyProfile,
  clearNumerologyProfile,
  calculateFullProfile,
  getDailyEnergy,
  numberMeanings,
  calculatePersonalDay,
  calculatePersonalMonth,
  calculatePersonalYear,
  type NumerologyProfile
} from '../utils/numerology';
import { contextualNumberContent } from '../utils/numerologyContextContent';
import { personalDayContent, personalMonthContent, personalYearContent } from '../utils/personalCycleContent';
import { apiClient } from '../services/api';

interface NumerologyModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProfileUpdate?: () => void;
  onNavigateToJournal?: () => void;
  onNavigateToTarot?: (prefillQuestion?: string) => void;
}

type ViewState = 'overview' | 'detail';
type NumberType = 'lifePathNumber' | 'destinyNumber' | 'soulNumber' | 'personalityNumber' | 'dailyEnergy';

export function NumerologyModal({ open, onOpenChange, onProfileUpdate, onNavigateToJournal, onNavigateToTarot }: NumerologyModalProps) {
  const [profile, setProfile] = useState<NumerologyProfile | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Navigation state
  const [viewState, setViewState] = useState<ViewState>('overview');
  const [selectedNumber, setSelectedNumber] = useState<number | null>(null);
  const [selectedType, setSelectedType] = useState<NumberType | null>(null);
  const [activeTab, setActiveTab] = useState('overview');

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

  useEffect(() => {
    const loadedProfile = loadNumerologyProfile();
    if (loadedProfile) {
      setProfile(loadedProfile);
    }
  }, []);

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
      const response = await apiClient.post('/numerology/profile', {
        full_name: formData.fullName,
        birth_date: formData.birthDate
      });
      
      // Fetch full data including today's reading
      const fullData = await apiClient.get('/numerology/full');
      
      setProfile(fullData.profile);
      // Store AI-generated insights for display
      setIsCalculating(false);
      setIsEditing(false);
      onProfileUpdate?.();
      
      toast.success('Đã tạo hồ sơ thành công ✨');
    } catch (error) {
      console.error('Error creating profile:', error);
      toast.error('Không thể tạo hồ sơ. Vui lòng thử lại.');
      setIsCalculating(false);
    }
  };

  // Track action when user clicks CTAs
  const trackNumerologyAction = async (
    action_type: string,
    action_context: string,
    reading_id: number
  ) => {
    try {
      await apiClient.post('/numerology/action', {
        reading_id,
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
        fullName: profile.fullName,
        birthDate: profile.birthDate
      });
    }
    setIsEditing(true);
  };

  const handleNumberClick = (number: number, type: NumberType) => {
    setSelectedNumber(number);
    setSelectedType(type);
    setViewState('detail');
    setActiveTab('overview');
  };

  const handleClose = () => {
    // When truly closing (from overview), reset everything
    setViewState('overview');
    setSelectedNumber(null);
    setSelectedType(null);
    setIsEditing(false);
    onOpenChange(false);
  };

  const handleBackToOverview = () => {
    setViewState('overview');
    setSelectedNumber(null);
    setSelectedType(null);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  // Reset view when modal opens/closes
  useEffect(() => {
    if (!open) {
      setViewState('overview');
      setIsEditing(false);
    }
  }, [open]);

  // Intercept close: if in detail view, go back to overview instead
  const handleModalClose = (shouldClose: boolean) => {
    if (!shouldClose) {
      // User wants to close
      if (viewState === 'detail') {
        // In detail view → go back to overview instead
        handleBackToOverview();
      } else if (isEditing) {
        // In edit mode → cancel editing
        setIsEditing(false);
      } else {
        // In overview → actually close modal
        handleClose();
      }
    }
  };

  // Render input form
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
                  placeholder="Nguyễn Văn A"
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
                    fontSize: '0.9375rem'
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
                className="w-full h-12 rounded-xl"
                style={{
                  background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.4) 0%, rgba(249, 245, 241, 0.6) 100%)',
                  color: '#4A4A4A',
                  border: '1px solid rgba(232, 216, 177, 0.4)'
                }}
              >
                {isCalculating ? '✨ Đang tính toán...' : (isEditing ? 'Cập nhật 🌟' : 'Khám phá ngay ✨')}
              </Button>

              {isEditing && (
                <Button
                  onClick={() => setIsEditing(false)}
                  className="w-full h-12 rounded-xl"
                  style={{
                    background: 'rgba(255, 255, 255, 0.6)',
                    color: '#7A7A7A',
                    border: '1px solid rgba(232, 216, 177, 0.2)'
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

  const personalDay = calculatePersonalDay(profile.birthDate);
  const personalMonth = calculatePersonalMonth(profile.birthDate);
  const personalYear = calculatePersonalYear(profile.birthDate);

  const dayContent = personalDayContent[personalDay];
  const monthContent = personalMonthContent[personalMonth];
  const yearContent = personalYearContent[personalYear];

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

  // Overview View - New Design
  if (viewState === 'overview') {
    return (
      <Dialog open={open} onOpenChange={handleModalClose}>
        <DialogContent
          className="mx-auto rounded-3xl border-0 p-0 overflow-hidden w-[calc(100%-2rem)] max-w-md max-h-[90vh] flex flex-col"
          style={{
            background: '#FAF6F2',
            boxShadow: '0 8px 24px rgba(0,0,0,0.1)'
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
            className="sticky top-0 z-10"
            style={{
              background: 'rgba(250, 246, 242, 0.8)',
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
                  <span>{profile.fullName}</span>
                  <span>•</span>
                  <span>{formatDate(profile.birthDate)}</span>
                </p>
                <button
                  onClick={handleEdit}
                  className="interactive"
                  style={{
                    padding: '6px',
                    borderRadius: '8px',
                    color: '#8B7355',
                    background: 'rgba(232, 216, 177, 0.15)',
                    border: '1px solid rgba(232, 216, 177, 0.25)',
                    minWidth: '32px',
                    minHeight: '32px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                  aria-label="Chỉnh sửa thông tin"
                >
                  <Edit3 size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Scrollable Content */}
          <div className="overflow-y-auto scrollbar-hide flex-1">
            <div className="p-6 space-y-6">
              {/* Section A: Personal Day - Open by default */}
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
                    {dayContent.description}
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
                      {dayContent.journalPrompt}
                    </p>
                  </div>

                  {/* CTAs */}
                  <div className="space-y-2">
                    {dayContent.primaryAction === 'journal' ? (
                      <>
                        <Button
                          onClick={() => {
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
                            onNavigateToTarot?.(dayContent.tarotQuestion);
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
                            onNavigateToTarot?.(dayContent.tarotQuestion);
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
                      <div
                        className="rounded-xl p-4"
                        style={{
                          background: 'rgba(255, 255, 255, 0.6)',
                          border: '1px solid rgba(232, 216, 177, 0.2)'
                        }}
                      >
                        <ul className="space-y-2">
                          {(() => {
                            const bulletsToShow = monthContentExpanded
                              ? monthContent.bullets
                              : monthContent.bullets.slice(0, 3);
                            return bulletsToShow.map((bullet, idx) => (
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
                            ));
                          })()}
                        </ul>
                        {monthContent.bullets.length > 3 && (
                          <button
                            onClick={() => setMonthContentExpanded(!monthContentExpanded)}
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
                            {monthContentExpanded ? (
                              <>Thu gọn <ChevronDown size={14} style={{ transform: 'rotate(180deg)' }} /></>
                            ) : (
                              <>Đọc thêm <ChevronDown size={14} /></>
                            )}
                          </button>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Button
                          onClick={() => {
                            onNavigateToTarot?.(monthContent.tarotSuggestion);
                            onOpenChange(false);
                          }}
                          className="w-full h-10 rounded-xl"
                          variant="ghost"
                          style={{
                            color: '#7A7A7A',
                            border: '1px solid rgba(232, 216, 177, 0.2)',
                            fontSize: '0.875rem',
                            justifyContent: 'flex-start'
                          }}
                        >
                          <Sparkles size={14} style={{ marginRight: '8px' }} />
                          {monthContent.tarotSuggestion}
                        </Button>
                        <Button
                          onClick={() => {
                            const prompts = monthContent.journalPrompts.join('\n');
                            copyToClipboard(prompts);
                          }}
                          className="w-full h-10 rounded-xl"
                          variant="ghost"
                          style={{
                            color: '#7A7A7A',
                            border: '1px solid rgba(232, 216, 177, 0.2)',
                            fontSize: '0.875rem',
                            justifyContent: 'flex-start'
                          }}
                        >
                          <BookOpen size={14} style={{ marginRight: '8px' }} />
                          Gợi ý 3 câu hỏi journal cho tháng này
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
                        <p style={{
                          fontSize: '0.9375rem',
                          color: '#4A4A4A',
                          lineHeight: '1.7'
                        }}>
                          {(() => {
                            const { truncated, needsTruncation } = truncateText(yearContent.description, 150);
                            return yearContentExpanded ? yearContent.description : truncated;
                          })()}
                        </p>
                        {truncateText(yearContent.description, 150).needsTruncation && (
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

  // Detail View - Context-specific content
  if (viewState === 'detail' && selectedNumber !== null && selectedType !== null) {
    const contextContent = contextualNumberContent[selectedNumber];
    if (!contextContent) {
      // Fallback if number not implemented yet
      handleBackToOverview();
      return null;
    }

    const detail = contextContent[selectedType];

    return (
      <Dialog open={open} onOpenChange={handleModalClose}>
        <DialogContent
          className="mx-auto rounded-3xl border-0 p-0 overflow-hidden w-[calc(100%-2rem)] max-w-md max-h-[90vh] flex flex-col"
          style={{
            background: '#FAF6F2',
            boxShadow: '0 8px 24px rgba(0,0,0,0.1)'
          }}
        >
          <div className="flex flex-col h-full overflow-hidden">
            {/* Header with Back Button */}
            <div
              className="flex items-center gap-3 p-4"
              style={{
                borderBottom: '1px solid rgba(232, 216, 177, 0.2)',
                background: 'rgba(255, 255, 255, 0.4)'
              }}
            >
              <button
                onClick={handleBackToOverview}
                className="interactive"
                style={{
                  padding: '8px 12px',
                  borderRadius: '12px',
                  background: 'rgba(255, 255, 255, 0.8)',
                  border: '1px solid rgba(232, 216, 177, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
                aria-label="Quay lại tổng quan"
              >
                <ChevronLeft size={18} style={{ color: '#4A4A4A' }} />
                <span style={{
                  fontSize: '0.8125rem',
                  color: '#4A4A4A',
                  fontWeight: 500
                }}>
                  Quay lại
                </span>
              </button>
              <div className="flex-1">
                <h2 style={{
                  fontFamily: 'Lora, serif',
                  fontSize: '1.0625rem',
                  color: '#4A4A4A',
                  fontWeight: 600
                }}>
                  Số {selectedNumber} – {detail.title}
                </h2>
                <p style={{
                  fontSize: '0.6875rem',
                  color: '#999',
                  marginTop: '2px'
                }}>
                  {detail.contextTitle}
                </p>
              </div>
            </div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
              <TabsList
                className="grid w-full grid-cols-3"
                style={{
                  background: 'rgba(255, 255, 255, 0.4)',
                  padding: '4px',
                  gap: '4px',
                  borderBottom: '1px solid rgba(232, 216, 177, 0.2)'
                }}
              >
                <TabsTrigger
                  value="overview"
                  style={{
                    fontSize: '0.8125rem',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    transition: 'all 0.2s'
                  }}
                >
                  Khái quát
                </TabsTrigger>
                <TabsTrigger
                  value="today"
                  style={{
                    fontSize: '0.8125rem',
                    padding: '8px 12px',
                    borderRadius: '8px'
                  }}
                >
                  Hôm nay
                </TabsTrigger>
                <TabsTrigger
                  value="deeper"
                  style={{
                    fontSize: '0.8125rem',
                    padding: '8px 12px',
                    borderRadius: '8px'
                  }}
                >
                  Sâu hơn
                </TabsTrigger>
              </TabsList>

              {/* Tab Content - Scrollable */}
              <div className="flex-1 overflow-y-auto scrollbar-hide">
                {/* Overview Tab */}
                <TabsContent value="overview" className="m-0">
                  <div className="p-6 space-y-6">
                    <div>
                      <p style={{
                        fontSize: '0.9375rem',
                        color: '#4A4A4A',
                        lineHeight: '1.7',
                        fontStyle: 'italic'
                      }}>
                        {detail.coreMessage}
                      </p>
                    </div>

                    {detail.strengths && detail.strengths.length > 0 && (
                      <div>
                        <h3 style={{
                          fontSize: '0.875rem',
                          color: '#8B7355',
                          fontWeight: 600,
                          marginBottom: '12px',
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px'
                        }}>
                          ✨ Điểm mạnh
                        </h3>
                        <div className="space-y-2">
                          {detail.strengths.map((strength, idx) => (
                            <div
                              key={idx}
                              style={{
                                padding: '12px',
                                background: 'rgba(232, 216, 177, 0.1)',
                                borderRadius: '12px',
                                fontSize: '0.875rem',
                                color: '#4A4A4A',
                                lineHeight: '1.6'
                              }}
                            >
                              • {strength}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </TabsContent>

                {/* Today Tab */}
                <TabsContent value="today" className="m-0">
                  <div className="p-6 space-y-6">
                    <div
                      style={{
                        padding: '16px',
                        background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.15) 0%, rgba(249, 245, 241, 0.3) 100%)',
                        borderRadius: '16px',
                        border: '1px solid rgba(232, 216, 177, 0.3)'
                      }}
                    >
                      <p style={{
                        fontSize: '0.9375rem',
                        color: '#4A4A4A',
                        lineHeight: '1.7',
                        fontStyle: 'italic'
                      }}>
                        {detail.dailyGuidance}
                      </p>
                    </div>

                    {detail.practices && detail.practices.length > 0 && (
                      <div>
                        <h3 style={{
                          fontSize: '0.875rem',
                          color: '#8B7355',
                          fontWeight: 600,
                          marginBottom: '12px',
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px'
                        }}>
                          🌱 Thực hành hôm nay
                        </h3>
                        <div className="space-y-2">
                          {detail.practices.map((practice, idx) => (
                            <div
                              key={idx}
                              style={{
                                padding: '12px',
                                background: 'rgba(255, 255, 255, 0.6)',
                                borderRadius: '12px',
                                fontSize: '0.875rem',
                                color: '#4A4A4A',
                                lineHeight: '1.6',
                                border: '1px solid rgba(232, 216, 177, 0.2)'
                              }}
                            >
                              {idx + 1}. {practice}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </TabsContent>

                {/* Deeper Tab */}
                <TabsContent value="deeper" className="m-0">
                  <div className="p-6 space-y-6">
                    {/* Affirmation */}
                    <div
                      style={{
                        padding: '20px',
                        background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.2) 0%, rgba(249, 245, 241, 0.4) 100%)',
                        borderRadius: '16px',
                        border: '1px solid rgba(232, 216, 177, 0.4)',
                        textAlign: 'center'
                      }}
                    >
                      <span style={{ fontSize: '1.5rem', marginBottom: '12px', display: 'block' }}>💫</span>
                      <p style={{
                        fontFamily: 'Lora, serif',
                        fontSize: '1.0625rem',
                        color: '#4A4A4A',
                        lineHeight: '1.6',
                        fontStyle: 'italic'
                      }}>
                        "{detail.affirmation}"
                      </p>
                    </div>

                    {/* Journal Prompt */}
                    <div>
                      <h3 style={{
                        fontSize: '0.875rem',
                        color: '#8B7355',
                        fontWeight: 600,
                        marginBottom: '12px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px'
                      }}>
                        📔 Câu hỏi suy ngẫm
                      </h3>
                      <div
                        style={{
                          padding: '16px',
                          background: 'rgba(255, 255, 255, 0.6)',
                          borderRadius: '12px',
                          fontSize: '0.875rem',
                          color: '#4A4A4A',
                          lineHeight: '1.6',
                          border: '1px solid rgba(232, 216, 177, 0.2)',
                          fontStyle: 'italic'
                        }}
                      >
                        {detail.journalPrompt}
                      </div>
                    </div>

                    {/* Bridge Actions */}
                    <div className="space-y-3">
                      <h3 style={{
                        fontSize: '0.875rem',
                        color: '#8B7355',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px'
                      }}>
                        🌿 Hành động tiếp theo
                      </h3>
                      <Button
                        onClick={() => {
                          onNavigateToJournal?.();
                          onOpenChange(false);
                        }}
                        className="w-full h-12 rounded-xl flex items-center justify-between"
                        style={{
                          background: 'rgba(255, 255, 255, 0.8)',
                          color: '#4A4A4A',
                          border: '1px solid rgba(232, 216, 177, 0.3)',
                          padding: '0 16px'
                        }}
                      >
                        <span>Viết nhật ký về điều này</span>
                        <span style={{ fontSize: '1.125rem' }}>📝</span>
                      </Button>
                      <Button
                        onClick={() => {
                          onNavigateToTarot?.();
                          onOpenChange(false);
                        }}
                        className="w-full h-12 rounded-xl flex items-center justify-between"
                        style={{
                          background: 'rgba(255, 255, 255, 0.8)',
                          color: '#4A4A4A',
                          border: '1px solid rgba(232, 216, 177, 0.3)',
                          padding: '0 16px'
                        }}
                      >
                        <span>Rút bài Tarot liên quan</span>
                        <span style={{ fontSize: '1.125rem' }}>🔮</span>
                      </Button>
                    </div>
                  </div>
                </TabsContent>
              </div>
            </Tabs>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return null;
}
