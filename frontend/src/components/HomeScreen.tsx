import React, { useState, useEffect } from 'react';
import { BottomNav } from './BottomNav';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { ChevronRight, MessageCircle } from 'lucide-react';
import { useJourneyProgress } from './contexts/JourneyContext';
import { NumerologyCard } from './NumerologyCard';
import { NumerologyModal } from './NumerologyModal';
import { Badge } from './ui/badge';
import { FeedbackDialog } from './FeedbackDialog';

interface HomeScreenProps {
  onNavigate: (screen: string, params?: any) => void; // Update signature
}

// Daily affirmations
const affirmations = [
  'Bạn không cần hoàn hảo để xứng đáng với bình yên 🌿',
  'Hôm nay, hãy cho phép mình chỉ cần là chính mình',
  'Những khoảnh khắc nhỏ cũng xứng đáng được trân trọng',
  'Bạn đang làm tốt hơn bạn nghĩ rồi đấy 🌸',
  'Yêu thương bản thân là hành trình, không phải đích đến',
  'Cảm xúc của bạn đều có giá trị, kể cả những cảm xúc khó chịu',
  'Hãy nhẹ nhàng với bản thân như bạn với một người bạn thân',
];

// Healing content
const healingContent = [
  {
    id: "tarot-hang-ngay",
    title: 'Tarot của ngày – Thông điệp cảm xúc bạn cần hôm nay',
    description: 'Rút 1 lá bài để hiểu điều bạn đang cần đối diện, buông bỏ hoặc chữa lành',
    image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx0YXJvdCUyMGNhcmRzJTIwbWlzdHljJTIwbXlzdGVyeXxlbnwxfHx8fDE3NjE0OTQ0ODV8MA&ixlib=rb-4.1.0&q=80&w=1080',
    tag: 'Tarot',
    category: 'tarot',
    readTime: '8 phút',
    color: 'rgba(201, 229, 233, 0.3)'
  },
  {
    id: "nghe-thuat-tho-de-tim-lai-binh-yen",
    title: 'Nghệ thuật thở để tìm lại bình yên',
    description: 'Kỹ thuật 4-7-8 giúp bạn trở về với giây phút hiện tại',
    image: 'https://images.unsplash.com/photo-1627586718259-20c7fc926a01?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYWxtJTIwbWVkaXRhdGlvbiUyMG1vcm5pbmd8ZW58MXx8fHwxNzYxNDk0MTI2fDA&ixlib=rb-4.1.0&q=80&w=1080',
    tag: 'Chánh niệm',
    readTime: '4 phút',
    color: 'rgba(230, 223, 239, 0.3)'
  },
  {
    id: "viet-nhat-ky-khong-de-nho-ma-de-tha",
    title: 'Viết nhật ký - không để nhớ mà để thả',
    description: 'Để buông. Để không còn mang nặng trong lòng nữa',
    image: 'https://images.unsplash.com/photo-1601128688653-7dc405e3ac4d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwZWFjZWZ1bCUyMGpvdXJuYWxpbmclMjB0aGVyYXB5fGVufDF8fHx8MTc2MTQ5NDEyN3ww&ixlib=rb-4.1.0&q=80&w=1080',
    tag: 'Tự chăm sóc',
    readTime: '5 phút',
    color: 'rgba(251, 231, 213, 0.3)'
  },
  {
    id: 'yeu-ban-than-moi-ngay-khong-can-tien',
    title: 'Yêu bản thân mỗi ngày không cần tiền',
    description: 'Những hành động nhỏ nhặt mà bạn có thể làm ngay',
    image: 'https://images.unsplash.com/photo-1755344339841-d34979cbfd10?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnZW50bGUlMjBzZWxmJTIwY2FyZSUyMHdlbGxuZXNzfGVufDF8fHx8MTc2MTQ5NDEyN3ww&ixlib=rb-4.1.0&q=80&w=1080',
    tag: 'Chữa lành',
    readTime: '6 phút',
    color: 'rgba(201, 229, 233, 0.3)'
  }
];

export function HomeScreen({ onNavigate }: HomeScreenProps) {
  const [greeting, setGreeting] = useState('');
  const [todayAffirmation, setTodayAffirmation] = useState('');
  const [numerologyModalOpen, setNumerologyModalOpen] = useState(false);
  const [numerologyKey, setNumerologyKey] = useState(0); // For forcing re-render
  const { journeyProgress, completedSteps } = useJourneyProgress();
  const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false);

  useEffect(() => {
    // Get time-based greeting
    const hour = new Date().getHours();
    if (hour < 12) {
      setGreeting('Chào buổi sáng');
    } else if (hour < 18) {
      setGreeting('Chào buổi chiều');
    } else {
      setGreeting('Chào buổi tối');
    }

    // Get daily affirmation (changes daily)
    const dayOfYear = Math.floor((new Date().getTime() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
    setTodayAffirmation(affirmations[dayOfYear % affirmations.length]);
  }, []);


  // Journey action items - Redesigned với calm & reflective tone
  const journeyActions = [
    {
      id: 'feel',
      emoji: '💭',
      title: 'Hiểu mình',
      subtitle: 'Nhận diện điều bạn đang cảm thấy',
      label: 'Cảm xúc hôm nay',
      completedState: journeyProgress.feel ? '😇 Bình yên - êm ái' : null,
      completed: journeyProgress.feel,
      gradient: 'linear-gradient(180deg, #F9F5F1 0%, #EDE8E3 50%, #E8E3E0 100%)',
      navigate: 'cam-xuc'
    },
    {
      id: 'heal',
      emoji: '🔮',
      title: 'Thấu mình',
      subtitle: 'Lắng nghe điều trái tim muốn nói',
      label: 'Tarot soi chiếu',
      completedState: journeyProgress.heal ? 'The Star - Hi vọng' : null,
      completed: journeyProgress.heal,
      gradient: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
      navigate: 'tarot'
    },
    {
      id: 'reflect',
      emoji: '💗',
      title: 'Dịu mình',
      subtitle: 'Ghi lại điều khiến bạn thấy ấm lòng',
      label: 'Biết ơn',
      completedState: journeyProgress.reflect ? '3 khoảnh khắc biết ơn' : null,
      completed: journeyProgress.reflect,
      gradient: 'linear-gradient(180deg, #F9F5F1 0%, #ffeae2ff 100%)',
      navigate: 'biet-on'
    }
  ];


  return (
    <div
      className="relative flex flex-col min-h-screen page-transition"
      style={{
        background: 'linear-gradient(180deg, #F9F5F1 0%, #FBE7D5 100%)',
      }}
    >
      {/* Subtle breathing glow */}
      <div
        className="absolute inset-0 pointer-events-none breathing-overlay"
        style={{
          background: 'radial-gradient(ellipse at top, rgba(230, 223, 239, 0.15) 0%, transparent 60%)',
          opacity: 0.7
        }}
      />

      {/* Main Content */}
      <div className="relative flex-1 px-5 pt-10 pb-24 overflow-y-auto">
        <div className="space-y-8 max-w-md mx-auto">

          {/* 1. Hero: Affirmation + Greeting */}
          <div
            className="space-y-5 text-center"
            style={{ animation: 'fadeIn 0.7s ease-out' }}
          >
            {/* Affirmation Card - Emotional Anchor */}
            <div
              className="rounded-3xl p-7 soft-shadow"
              style={{
                background: 'linear-gradient(135deg, rgba(230, 223, 239, 0.25) 0%, rgba(201, 229, 233, 0.25) 100%)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.4)'
              }}
            >
              <div className="text-3xl mb-3 breathe">✨</div>
              <p style={{
                fontFamily: 'Lora, serif',
                fontSize: '1.125rem',
                color: '#4A4A4A',
                lineHeight: '1.7',
                fontStyle: 'italic',
                letterSpacing: '0.01em'
              }}>
                {todayAffirmation}
              </p>
            </div>

            {/* Greeting */}
            <div className="space-y-2">
              <h1 style={{
                fontFamily: 'Lora, serif',
                fontSize: '1.5rem',
                color: '#4A4A4A',
                lineHeight: '1.3'
              }}>
                Hành trình hôm nay 🌿
              </h1>
              <p style={{
                fontSize: '0.9375rem',
                color: '#7A7A7A',
                lineHeight: '1.5'
              }}>
                Ba bước nhỏ để hiểu, thấu, và dịu lại bản thân
              </p>
            </div>
          </div>

          {/* 2. Journey Actions - Consolidated Grid */}
          <div
            className="space-y-4"
            style={{ animation: 'fadeIn 0.8s ease-out 0.2s both' }}
          >
            {/* Action Cards Grid - Redesigned */}
            <div className="space-y-3">
              {journeyActions.map((action, index) => (
                <button
                  key={action.id}
                  onClick={() => onNavigate(action.navigate)}
                  className="group relative w-full rounded-3xl p-6 text-left interactive"
                  style={{
                    background: action.gradient,
                    animation: `slideUp 0.6s ease-out ${0.3 + index * 0.1}s both`,
                    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
                  }}
                >
                  {/* Top Row: Emoji + Title */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      {/* Emoji Circle */}
                      <div
                        className="flex items-center justify-center rounded-full"
                        style={{
                          width: '48px',
                          height: '48px',
                          background: action.completed
                            ? 'rgba(255, 255, 255, 0.8)'
                            : 'rgba(255, 255, 255, 0.5)',
                          backdropFilter: 'blur(8px)',
                          fontSize: '1.5rem',
                          transition: 'all 0.3s ease',
                        }}
                      >
                        {action.emoji}
                      </div>

                      {/* Title */}
                      <div>
                        <h3 style={{
                          fontFamily: 'Lora, serif',
                          fontSize: '1.125rem',
                          color: '#4A4A4A',
                          lineHeight: '1.3',
                          marginBottom: '2px'
                        }}>
                          {action.title}
                        </h3>
                        <span style={{
                          fontSize: '0.75rem',
                          color: '#999',
                          fontWeight: 500,
                          letterSpacing: '0.02em'
                        }}>
                          {action.label}
                        </span>
                      </div>
                    </div>

                    {/* Checkmark or Arrow */}
                    <div
                      className="flex-shrink-0 transition-all duration-300"
                      style={{
                        fontSize: '1.25rem',
                        opacity: action.completed ? 1 : 0.3
                      }}
                    >
                      {action.completed ? (
                        <div
                          className="flex items-center justify-center rounded-full"
                          style={{
                            width: '28px',
                            height: '28px',
                            background: 'linear-gradient(135deg, rgba(74, 74, 74, 0.1) 0%, rgba(74, 74, 74, 0.05) 100%)',
                            color: '#4A4A4A',
                            fontSize: '0.875rem'
                          }}
                        >
                          ✓
                        </div>
                      ) : (
                        <div
                          className="transition-transform duration-300 group-hover:translate-x-1"
                          style={{ color: '#7A7A7A' }}
                        >
                          →
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Subtitle/Description */}
                  <p style={{
                    fontSize: '0.875rem',
                    color: action.completed ? '#7A7A7A' : '#999',
                    lineHeight: '1.6',
                    fontStyle: action.completed ? 'normal' : 'italic',
                    paddingLeft: '60px'
                  }}>
                    {action.completed && action.completedState ? action.completedState : action.subtitle}
                  </p>
                </button>
              ))}
            </div>

            {/* Completion Affirmation - Gentle & Reflective */}
            {completedSteps === 3 ? (
              <div
                className="rounded-2xl p-5 text-center"
                style={{
                  background: 'linear-gradient(135deg, rgba(230, 223, 239, 0.2) 0%, rgba(201, 229, 233, 0.2) 100%)',
                  border: '1px solid rgba(230, 223, 239, 0.3)',
                  animation: 'fadeIn 0.8s ease-out 0.8s both, breathe 3s ease-in-out infinite'
                }}
              >
                <div className="text-2xl mb-2">🌙</div>
                <p style={{
                  fontFamily: 'Lora, serif',
                  fontSize: '0.9375rem',
                  color: '#4A4A4A',
                  lineHeight: '1.7',
                  fontStyle: 'italic'
                }}>
                  Bạn đã đi trọn hành trình hôm nay rồi
                </p>
              </div>
            ) : (
              <div
                className="text-center pt-2"
                style={{ animation: 'fadeIn 0.8s ease-out 0.8s both' }}
              >
                <p style={{
                  fontSize: '0.875rem',
                  color: '#999',
                  lineHeight: '1.5'
                }}>
                  {completedSteps === 0 && 'Hành trình hôm nay 🌿'}
                  {completedSteps === 1 && 'Bạn đã bắt đầu rồi đấy 🌸'}
                  {completedSteps === 2 && 'Còn một bước nữa thôi 💫'}
                </p>
              </div>
            )}
          </div>

          {/* 3. Numerology Card - Năng lượng hôm nay */}
          <div
            className="space-y-0 relative"
            style={{ animation: 'fadeIn 0.9s ease-out 0.7s both' }}
          >
            <NumerologyCard
              key={numerologyKey}
              onOpenModal={() => setNumerologyModalOpen(true)}
            />
          </div>


          {/* 4. Content for Calm - Góc nhỏ an yên */}
          <div
            className="space-y-4 pt-4"
            style={{ animation: 'fadeIn 0.9s ease-out 0.9s both' }}
          >
            <div className="flex items-center justify-between">
              <h3 style={{
                fontFamily: 'Lora, serif',
                fontSize: '0.9375rem',
                color: '#4A4A4A'
              }}>
                Góc nhỏ an yên 🌿
              </h3>
              <button
                onClick={() => onNavigate('bai-viet')}
                className="flex items-center gap-1 interactive"
                style={{
                  fontSize: '0.8125rem',
                  color: '#999'
                }}
              >
                Xem thêm
                <ChevronRight size={14} />
              </button>
            </div>

            <p style={{
              fontSize: '0.875rem',
              color: '#999',
              lineHeight: '1.6'
            }}>
              Bài viết có thể khiến bạn thấy dễ thở hơn
            </p>

            {/* Horizontal Carousel - Compact */}
            <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-hide">
              {healingContent.map((content, index) => (
                <article
                  key={content.id}
                  onClick={() => onNavigate('bai-viet-detail', { id: content.id })}
                  className="flex-shrink-0 w-[260px] rounded-2xl overflow-hidden soft-shadow interactive"
                  style={{
                    background: '#FEFDFB',
                    border: '1px solid rgba(230, 223, 239, 0.2)',
                    animation: `slideUp 0.5s ease-out ${1 + index * 0.1}s both`,
                    cursor: 'pointer'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#F9F5F1';
                    e.currentTarget.style.borderColor = 'rgba(230, 223, 239, 0.4)';
                    e.currentTarget.style.boxShadow = '0 8px 24px rgba(230, 223, 239, 0.25)';
                    e.currentTarget.style.transform = 'translateY(-4px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#FEFDFB';
                    e.currentTarget.style.borderColor = '1px solid rgba(230, 223, 239, 0.2)';
                    e.currentTarget.style.boxShadow = '';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  {/* Image - Compact */}
                  <div
                    className="relative h-32 overflow-hidden"
                    style={{ background: content.color }}
                  >
                    <ImageWithFallback
                      src={content.image}
                      alt={content.title}
                      className="w-full h-full object-cover opacity-70"
                    />
                    {/* Tag */}
                    <div
                      className="absolute top-2 left-2 px-2.5 py-1 rounded-full"
                      style={{
                        background: 'rgba(254, 253, 251, 0.95)',
                        backdropFilter: 'blur(8px)'
                      }}
                    >
                      <span style={{
                        fontSize: '0.6875rem',
                        color: '#7A7A7A',
                        fontWeight: 500
                      }}>
                        {content.tag}
                      </span>
                    </div>
                  </div>

                  {/* Content - Compact */}
                  <div className="p-4 space-y-1.5">
                    <h4 style={{
                      fontSize: '0.9375rem',
                      color: '#4A4A4A',
                      lineHeight: '1.4',
                      fontWeight: 500
                    }}>
                      {content.title}
                    </h4>
                    <p style={{
                      fontSize: '0.8125rem',
                      color: '#999',
                      lineHeight: '1.5'
                    }}>
                      {content.description}
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <span style={{
                        fontSize: '0.75rem',
                        color: '#BBB'
                      }}>
                        {content.readTime} đọc
                      </span>
                      <span style={{
                        fontSize: '0.75rem',
                        color: '#DDD'
                      }}>•</span>
                      <span style={{
                        fontSize: '0.75rem',
                        color: '#BBB'
                      }}>
                        Hôm nay
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* 5. Feedback Section - Easy Access */}
          <div
            className="space-y-3 pt-2"
            style={{ animation: 'fadeIn 0.9s ease-out 1s both' }}
          >
            <div
              onClick={() => setFeedbackDialogOpen(true)}
              className="rounded-3xl p-6 soft-shadow interactive group"
              style={{
                background: 'linear-gradient(180deg, #F9F5F1 0%, #EDE8E3 50%, #E8E3E0 100%)',
                backdropFilter: 'blur(10px)',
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
                    Giúp chúng tôi tốt hơn
                  </h4>
                  <p style={{
                    fontSize: '0.8125rem',
                    color: '#3A3A3A',
                    lineHeight: '1.6',
                    opacity: 0.9,
                  }}>
                    Mỗi góp ý đều giúp Healing Minimal ý nghĩa hơn
                  </p>
                </div>

                {/* Arrow */}
                <div className="flex-shrink-0 pt-1 transition-transform duration-300 group-hover:translate-x-1">
                  <ChevronRight size={18} style={{ color: '#2C2C2C', opacity: 0.6 }} />
                </div>
              </div>
            </div>
          </div>

          {/* 6. Breathing Space - Empty but intentional */}
          <div style={{ height: '24px' }} />

        </div>
      </div>

      {/* Numerology Modal */}
      <NumerologyModal
        open={numerologyModalOpen}
        onOpenChange={setNumerologyModalOpen}
        onProfileUpdate={() => setNumerologyKey(prev => prev + 1)}
        onNavigateToJournal={() => {
          setNumerologyModalOpen(false);
          onNavigate('biet-on');
        }}
        onNavigateToTarot={(question) => {
          setNumerologyModalOpen(false);
          onNavigate('tarot', { prefilledQuestion: question });
        }}
      />

      {/* Feedback Dialog */}
      <FeedbackDialog
        open={feedbackDialogOpen}
        onOpenChange={setFeedbackDialogOpen}
        context={{ screen: 'home' }}
      />

      {/* Bottom Navigation */}
      <BottomNav
        currentTab="home"
        onNavigate={onNavigate}
      />

      <style>{`
        @keyframes fadeIn {
          from { 
            opacity: 0;
            transform: translateY(12px);
          }
          to { 
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes slideUp {
          from { 
            opacity: 0;
            transform: translateY(16px);
          }
          to { 
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes float {
          0%, 100% {
            transform: translateY(0px) rotate(-3deg);
          }
          50% {
            transform: translateY(-8px) rotate(3deg);
          }
        }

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

        @keyframes ping {
          0% {
            opacity: 1;
            transform: scale(0.8);
          }
          50% {
            opacity: 0.5;
          }
          100% {
            opacity: 0;
            transform: scale(1.4);
          }
        }

        @keyframes gradientShift {
          0%, 100% {
            background-position: 0% 50%;
          }
          50% {
            background-position: 100% 50%;
          }
        }

        @keyframes sparkle {
          0%, 100% {
            opacity: 1;
            transform: scale(1) rotate(0deg);
          }
          50% {
            opacity: 0.7;
            transform: scale(1.2) rotate(180deg);
          }
        }

        @keyframes twinkle {
          0%, 100% {
            opacity: 0.3;
            transform: scale(0.8) rotate(0deg);
          }
          50% {
            opacity: 1;
            transform: scale(1.2) rotate(180deg);
          }
        }

        .group:hover .group-hover\\:translate-x-1 {
          transform: translateX(4px);
        }

        .interactive:active {
          transform: scale(0.98);
        }

        @keyframes breathe {
          0%, 100% { 
            opacity: 1;
            transform: scale(1);
          }
          50% { 
            opacity: 0.9;
            transform: scale(1.01);
          }
        }
      `}</style>
    </div>
  );
}
