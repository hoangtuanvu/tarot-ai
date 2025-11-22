import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog';
import { Textarea } from './ui/textarea';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Send, Sparkles, AlertCircle, CheckCircle2 } from 'lucide-react';

interface FeedbackDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  context?: {
    screen?: string;
    action?: string;
  };
  defaultType?: FeedbackType;
}

type FeedbackType = 'bug' | 'feature' | 'general' | 'positive';

export function FeedbackDialog({ open, onOpenChange, context, defaultType = 'general' }: FeedbackDialogProps) {
  const [feedbackType, setFeedbackType] = useState<FeedbackType>(defaultType);
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const { t } = useTranslation('feedback');

  // Auto-fill email from user_data when dialog opens
  useEffect(() => {
    if (open) {
      const storedUserData = localStorage.getItem('user_data');
      if (storedUserData) {
        try {
          const userData = JSON.parse(storedUserData);
          if (userData.email) {
            setEmail(userData.email);
          }
        } catch (e) {
          console.error('Error parsing user data:', e);
        }
      }
    }
  }, [open]);

  const feedbackTypes: {
    id: FeedbackType;
    icon: string;
    label: string;
    description: string;
    color: string;
    gradient: string;
    borderColor: string;
  }[] = [
      {
        id: 'positive',
        icon: '💝',
        label: t('type.positive.label'),
        description: t('type.positive.description'),
        color: 'rgba(255, 214, 224, 0.15)',
        gradient: 'linear-gradient(135deg, #FBE7D5 0%, #FFD6E0 100%)',
        borderColor: 'rgba(255, 179, 199, 0.3)'
      },
      {
        id: 'feature',
        icon: '✨',
        label: t('type.feature.label'),
        description: t('type.feature.description'),
        color: 'rgba(230, 223, 239, 0.15)',
        gradient: 'linear-gradient(135deg, #E6DFEF 0%, #D4C5E8 100%)',
        borderColor: 'rgba(201, 168, 222, 0.3)'
      },
      {
        id: 'bug',
        icon: '🐛',
        label: t('type.bug.label'),
        description: t('type.bug.description'),
        color: 'rgba(255, 200, 200, 0.15)',
        gradient: 'linear-gradient(135deg, #FFE5E5 0%, #FFD6D6 100%)',
        borderColor: 'rgba(255, 160, 160, 0.3)'
      },
      {
        id: 'general',
        icon: '💭',
        label: t('type.general.label'),
        description: t('type.general.description'),
        color: 'rgba(201, 229, 233, 0.15)',
        gradient: 'linear-gradient(135deg, #C9E5E9 0%, #B8E5E8 100%)',
        borderColor: 'rgba(168, 208, 215, 0.3)'
      },
    ];

  const selectedTypeData = feedbackTypes.find(t => t.id === feedbackType);

  const submitFeedback = async () => {
    if (!message.trim() || message.trim().length < 10) return;

    setIsSubmitting(true);
    setError('');

    try {
      const token = localStorage.getItem('auth_token');
      const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:6868';

      const feedbackData = {
        type: feedbackType,
        message: message.trim(),
        email: email.trim() || null,
        context: {
          screen: context?.screen,
          action: context?.action,
          timestamp: new Date().toISOString(),
          userAgent: navigator.userAgent,
          viewport: `${window.innerWidth}x${window.innerHeight}`,
        },
      };

      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };

      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`${API_BASE}/api/v1/tarot-ai/feedback`, {
        method: 'POST',
        headers,
        body: JSON.stringify(feedbackData),
      });

      if (!response.ok) {
        throw new Error('Failed to submit feedback');
      }

      setIsSubmitting(false);
      setIsSuccess(true);

      // Auto close after success
      setTimeout(() => {
        handleClose();
      }, 3000);
    } catch (err) {
      console.error('Error submitting feedback:', err);
      setError(t('messages.error'));
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    setTimeout(() => {
      setFeedbackType(defaultType);
      setMessage('');
      setEmail('');
      setError('');
      setIsSuccess(false);
    }, 300);
  };

  const getPlaceholder = () => {
    return t(`form.messagePlaceholder.${feedbackType}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="p-0 gap-0 overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #F9F5F1 0%, #FEFDFB 100%)',
          border: '1px solid rgba(230, 223, 239, 0.3)',
          borderRadius: '28px',
          width: 'calc(100vw - 32px)',
          maxWidth: '520px',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.12), 0 0 1px rgba(230, 223, 239, 0.2)',
          marginTop: '32px',
          marginBottom: '32px',
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
      >
        {/* Persistent Close Button - Always Visible */}
        <button
          onClick={() => handleClose()}
          className="absolute top-4 right-4 z-50 p-2 rounded-lg transition-all duration-200 hover:scale-110"
          style={{
            background: 'rgba(255, 255, 255, 0.9)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(230, 223, 239, 0.2)',
          }}
          aria-label={t('form.cancel')}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>

        {!isSuccess ? (
          <>
            <DialogTitle className="sr-only">{t('header.title')}</DialogTitle>
            <DialogDescription className="sr-only">
              {t('header.subtitle')}
            </DialogDescription>

            {/* Header */}
            <div
              className="sticky top-0 z-10 px-6 pt-8 pb-6 transition-all duration-500"
              style={{
                background: selectedTypeData?.color || 'rgba(230, 223, 239, 0.1)',
                borderBottom: '1px solid rgba(230, 223, 239, 0.2)',
                position: 'relative',
                zIndex: 20,
              }}
            >
              {/* Header Content */}
              <div className="text-center space-y-3">
                <div
                  className="text-5xl inline-block"
                  style={{ animation: 'breathe 3s ease-in-out infinite' }}
                  aria-hidden="true"
                >
                  💌
                </div>
                <div>
                  <h3
                    style={{
                      fontFamily: 'Lora, serif',
                      fontSize: '1.5rem',
                      color: '#2C2C2C',
                      marginBottom: '6px',
                      fontWeight: 600,
                    }}
                  >
                    {t('header.title')}
                  </h3>
                  <p
                    style={{
                      fontSize: '0.9375rem',
                      color: '#7A7A7A',
                      lineHeight: '1.5',
                    }}
                  >
                    {t('header.subtitle')}
                  </p>
                </div>
              </div>
            </div>

            {/* Content - All in one screen */}
            <div className="px-6 py-6 space-y-8 relative" style={{ zIndex: 10 }}>
              {/* SECTION 1: Type Selection */}
              <div className="space-y-3">
                <label
                  style={{
                    fontSize: '0.9375rem',
                    color: '#4A4A4A',
                    fontWeight: 600,
                    display: 'block',
                    marginBottom: '4px',
                  }}
                >
                  {t('form.typeLabel')}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {feedbackTypes.map((type) => {
                    const isSelected = feedbackType === type.id;
                    return (
                      <button
                        key={type.id}
                        onClick={() => setFeedbackType(type.id)}
                        className="group relative p-4 rounded-2xl transition-all duration-300 interactive"
                        style={{
                          background: isSelected ? type.gradient : 'rgba(249, 245, 241, 0.5)',
                          border: `2px solid ${isSelected ? type.borderColor : 'rgba(230, 223, 239, 0.2)'}`,
                          boxShadow: isSelected
                            ? `0 8px 24px ${type.borderColor}`
                            : '0 2px 8px rgba(0, 0, 0, 0.04)',
                        }}
                        onMouseEnter={(e) => {
                          if (!isSelected) {
                            e.currentTarget.style.background = 'rgba(249, 245, 241, 0.8)';
                            e.currentTarget.style.transform = 'translateY(-2px)';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isSelected) {
                            e.currentTarget.style.background = 'rgba(249, 245, 241, 0.5)';
                            e.currentTarget.style.transform = 'translateY(0)';
                          }
                        }}
                      >
                        {isSelected && (
                          <div
                            className="absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center"
                            style={{
                              background: 'linear-gradient(135deg, #4CAF50 0%, #66BB6A 100%)',
                              boxShadow: '0 2px 8px rgba(76, 175, 80, 0.4)',
                              animation: 'popIn 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55)',
                            }}
                          >
                            <CheckCircle2 size={14} className="text-white" />
                          </div>
                        )}

                        <div className="flex flex-col items-center gap-2.5">
                          <div
                            className="text-3xl transition-transform duration-300"
                            style={{
                              transform: isSelected ? 'scale(1.15)' : 'scale(1)',
                              filter: isSelected ? 'none' : 'opacity(0.7)',
                            }}
                          >
                            {type.icon}
                          </div>
                          <div className="text-center">
                            <div
                              style={{
                                fontSize: '0.9375rem',
                                color: isSelected ? '#2C2C2C' : '#7A7A7A',
                                fontWeight: isSelected ? 600 : 500,
                                marginBottom: '2px',
                              }}
                            >
                              {type.label}
                            </div>
                            <div
                              style={{
                                fontSize: '0.75rem',
                                color: isSelected ? '#6A6A6A' : '#9A9A9A',
                              }}
                            >
                              {type.description}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SECTION 2: Message */}
              <div className="space-y-3">
                <label
                  style={{
                    fontSize: '0.9375rem',
                    color: '#4A4A4A',
                    fontWeight: 600,
                    display: 'block',
                  }}
                >
                  {t('form.messageLabel')} <span style={{ color: '#FF6B6B' }}>*</span>
                </label>
                <div className="relative">
                  <Textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value.slice(0, 500))}
                    placeholder={getPlaceholder()}
                    className="resize-none transition-all duration-300 w-full"
                    style={{
                      background: '#FFFFFF',
                      border: `2px solid ${message.length >= 10 ? 'rgba(201, 229, 233, 0.5)' : 'rgba(230, 223, 239, 0.3)'}`,
                      borderRadius: '16px',
                      padding: '14px 16px',
                      fontSize: '1rem',
                      lineHeight: '1.6',
                      boxShadow: message.length >= 10
                        ? '0 4px 12px rgba(201, 229, 233, 0.2)'
                        : 'none',
                      overflowWrap: 'break-word',
                      overflowY: 'auto',
                    }}
                    autoFocus
                    onFocus={(e) => {
                      e.currentTarget.style.borderColor = 'rgba(201, 229, 233, 0.6)';
                      e.currentTarget.style.boxShadow = '0 4px 16px rgba(201, 229, 233, 0.3)';
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.borderColor = message.length >= 10
                        ? 'rgba(201, 229, 233, 0.5)'
                        : 'rgba(230, 223, 239, 0.3)';
                      e.currentTarget.style.boxShadow = message.length >= 10
                        ? '0 4px 12px rgba(201, 229, 233, 0.2)'
                        : 'none';
                    }}
                    rows={3}
                  />
                  {message.length >= 10 && (
                    <div
                      className="absolute top-3 right-3"
                      style={{ animation: 'popIn 0.3s ease-out' }}
                    >
                      <Sparkles size={18} style={{ color: '#34A853' }} />
                    </div>
                  )}
                </div>
                <div className="flex justify-between items-center">
                  <p
                    style={{
                      fontSize: '0.75rem',
                      color: message.length >= 10 ? '#34A853' : '#9A9A9A',
                      fontWeight: 500,
                    }}
                  >
                    {message.length >= 10 
                      ? `✓ ${t('form.characterCountSuccess')}` 
                      : `${t('form.characterCount')} (${message.length}/10)`}
                  </p>
                  <p
                    style={{
                      fontSize: '0.75rem',
                      color: message.length > 450 ? '#FF6B6B' : '#9A9A9A',
                    }}
                  >
                    {t('form.characterLimit', { current: message.length })}
                  </p>
                </div>
              </div>

              {/* SECTION 3: Email */}
              <div className="space-y-3">
                <label
                  style={{
                    fontSize: '0.9375rem',
                    color: '#4A4A4A',
                    fontWeight: 600,
                    display: 'block',
                  }}
                >
                  {t('form.emailLabel')} <span style={{ fontSize: '0.75rem', color: '#9A9A9A' }}>{t('form.emailHint')}</span>
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="transition-all duration-300"
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid rgba(230, 223, 239, 0.3)',
                    borderRadius: '12px',
                    padding: '12px 16px',
                    fontSize: '0.9375rem',
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(201, 229, 233, 0.6)';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(201, 229, 233, 0.2)';
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(230, 223, 239, 0.3)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                />
              </div>

              {/* Error Message */}
              {error && (
                <div
                  className="p-4 rounded-xl flex gap-3 items-start"
                  style={{
                    background: 'rgba(230, 100, 100, 0.1)',
                    border: '1px solid rgba(230, 100, 100, 0.2)',
                  }}
                >
                  <AlertCircle size={18} style={{ color: '#E67E73', flexShrink: 0, marginTop: '2px' }} />
                  <p style={{ fontSize: '0.875rem', color: '#E67E73', lineHeight: '1.5' }}>
                    {error}
                  </p>
                </div>
              )}
            </div>

            {/* Footer - Action Button */}
            <div className="px-6 py-4 border-t border-rgba(230, 223, 239, 0.2) space-y-3">
              <Button
                onClick={submitFeedback}
                disabled={message.trim().length < 10 || isSubmitting}
                className="w-full h-12 rounded-xl transition-all duration-300 group font-600"
                style={{
                  background:
                    message.trim().length >= 10 && !isSubmitting
                      ? selectedTypeData?.gradient || 'linear-gradient(135deg, #C9E5E9 0%, #E6DFEF 100%)'
                      : '#E0E0E0',
                  color: message.trim().length >= 10 && !isSubmitting ? '#2C2C2C' : '#9E9E9E',
                  boxShadow:
                    message.trim().length >= 10 && !isSubmitting
                      ? '0 4px 16px rgba(201, 229, 233, 0.4)'
                      : 'none',
                }}
                onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
                  if (message.trim().length >= 10 && !isSubmitting) {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }
                }}
                onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <span className="flex items-center justify-center gap-2">
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-current border-t-transparent" />
                      {t('form.sending')}
                    </>
                  ) : (
                    <>
                      {t('form.submit')}
                      <Send size={16} />
                    </>
                  )}
                </span>
              </Button>
            </div>
          </>
        ) : (
          /* Success State */
          <>
            <div className="px-6 py-4 border-t border-rgba(230, 223, 239, 0.2) space-y-3">
              <DialogTitle className="sr-only">{t('messages.success')}</DialogTitle>
              <DialogDescription className="sr-only">
                {t('messages.successSubtitle')}
              </DialogDescription>

              <div className="p-12 text-center space-y-4">
                <div
                  className="text-7xl inline-block"
                  style={{
                    animation: 'popIn 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55), breathe 3s ease-in-out infinite 0.6s',
                  }}
                  aria-hidden="true"
                >
                  💝
                </div>
                <h4
                  style={{
                    fontFamily: 'Lora, serif',
                    fontSize: '1.5rem',
                    color: '#2C2C2C',
                    fontWeight: 600,
                  }}
                >
                  {t('messages.success')}
                </h4>
                <p
                  style={{
                    fontSize: '0.9375rem',
                    color: '#7A7A7A',
                    lineHeight: '1.7',
                  }}
                >
                  {t('messages.successSubtitle')}
                </p>
              </div>
            </div>
          </>
        )}
      </DialogContent>

      <style>{`
        @keyframes popIn {
          0% {
            transform: scale(0) rotate(-180deg);
            opacity: 0;
          }
          70% {
            transform: scale(1.1) rotate(10deg);
          }
          100% {
            transform: scale(1) rotate(0deg);
            opacity: 1;
          }
        }

        @keyframes breathe {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.05);
          }
        }

        /* Hide scrollbar while keeping scroll functionality */
        [role="dialog"] {
          scrollbar-width: none; /* Firefox */
          -ms-overflow-style: none; /* IE and Edge */
        }

        [role="dialog"]::-webkit-scrollbar {
          display: none; /* Chrome, Safari and Opera */
        }
      `}</style>
    </Dialog>
  );
}