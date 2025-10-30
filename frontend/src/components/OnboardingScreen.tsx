import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { GoogleLoginScreen } from './GoogleLoginScreen';

interface OnboardingScreenProps {
  onComplete: () => void;
}

type OnboardingStep = 'splash' | 'slides' | 'choice';

interface Slide {
  title: string;
  emoji: string;
  description: string;
}

const slides: Slide[] = [
  {
    title: 'Ghi lại cảm xúc của bạn mỗi ngày',
    emoji: '💭',
    description: 'Lắng nghe và thấu hiểu những cảm xúc đang diễn ra bên trong bạn'
  },
  {
    title: 'Trải bài tarot để soi chiếu bản thân',
    emoji: '🔮',
    description: 'Tìm kiếm sự chỉ dẫn và cái nhìn sâu sắc hơn về hành trình của bạn'
  },
  {
    title: 'Viết điều bạn biết ơn',
    emoji: '🌿',
    description: 'Trân trọng những khoảnh khắc nhỏ bé mang lại niềm vui cho bạn'
  }
];

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [step, setStep] = useState<OnboardingStep>('splash');
  const [showButton, setShowButton] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [showGoogleLogin, setShowGoogleLogin] = useState(false);

  useEffect(() => {
    if (step === 'splash') {
      const timer = setTimeout(() => {
        setShowButton(true);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [step]);

  const handleStartJourney = () => {
    setStep('slides');
  };

  const handleNextSlide = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      setStep('choice');
    }
  };

  const handlePrevSlide = () => {
    if (currentSlide > 0) {
      setCurrentSlide(currentSlide - 1);
    }
  };

  const handleSkipToChoice = () => {
    setStep('choice');
  };

  const handleStartAnonymous = () => {
    localStorage.setItem('onboarding_complete', 'true');
    localStorage.setItem('user_mode', 'anonymous');
    onComplete();
  };

  const handleLoginClick = () => {
    setShowGoogleLogin(true);
  };

  const handleGoogleLoginSuccess = (user: { name: string; email: string; avatar: string; token: string }) => {
    localStorage.setItem('onboarding_complete', 'true');
    localStorage.setItem('user_mode', 'logged_in');
    localStorage.setItem('user_data', JSON.stringify({
      name: user.name,
      email: user.email,
      avatar: user.avatar
    }));
    localStorage.setItem('auth_token', user.token);
    setShowGoogleLogin(false);
    onComplete();
  };

  const handleGoogleLoginCancel = () => {
    setShowGoogleLogin(false);
  };

  // Show Google Login Modal
  if (showGoogleLogin) {
    return (
      <GoogleLoginScreen
        onLoginSuccess={handleGoogleLoginSuccess}
        onCancel={handleGoogleLoginCancel}
      />
    );
  }

  // ...existing code...
  // Screen 1: Splash / Breathing Intro
  if (step === 'splash') {
    return (
      <div
        className="relative flex flex-col min-h-screen items-center justify-center page-transition"
        style={{
          background: 'linear-gradient(180deg, #F9F5F1 0%, #FBE7D5 100%)',
        }}
      >
        {/* Breathing Circle Animation */}
        <div className="relative flex items-center justify-center mb-12">
          <div
            className="absolute breathing-overlay rounded-full"
            style={{
              width: '280px',
              height: '280px',
              background: 'radial-gradient(circle, rgba(230, 223, 239, 0.4) 0%, rgba(230, 223, 239, 0.1) 70%, transparent 100%)',
            }}
          />
          <div
            className="breathe rounded-full flex items-center justify-center"
            style={{
              width: '200px',
              height: '200px',
              background: 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)',
              boxShadow: '0 8px 32px rgba(230, 223, 239, 0.3)',
            }}
          >
            <div className="text-6xl">🌿</div>
          </div>
        </div>

        {/* Logo & Title */}
        <div className="text-center space-y-6 px-8 fade-in">
          <h1 style={{
            fontFamily: 'Lora, serif',
            fontSize: '2rem',
            color: '#4A4A4A',
            letterSpacing: '0.02em'
          }}>
            Healing Minimal
          </h1>

          <p style={{
            fontSize: '1.125rem',
            color: '#7A7A7A',
            lineHeight: '1.8',
            maxWidth: '320px',
            margin: '0 auto',
            fontFamily: 'Plus Jakarta Sans, sans-serif'
          }}>
            Một nơi để bạn dừng lại, thở và lắng nghe chính mình.
          </p>
        </div>

        {/* CTA Button */}
        {showButton && (
          <div className="absolute bottom-24 left-0 right-0 px-8 affirmation-enter">
            <Button
              onClick={handleStartJourney}
              className="w-full h-14 rounded-2xl soft-shadow button-glow interactive"
              style={{
                background: '#E6DFEF',
                color: '#4A4A4A',
                fontSize: '1rem'
              }}
            >
              Bắt đầu hành trình 🌸
            </Button>
          </div>
        )}

        {/* Footer Affirmation */}
        <div className="absolute bottom-8 left-0 right-0 text-center px-8">
          <p className="affirmation" style={{ fontSize: '0.875rem' }}>
            Mọi hành trình bắt đầu từ một hơi thở đầu tiên 🌬️
          </p>
        </div>
      </div>
    );
  }

  // Screen 2: Onboarding Slides
  if (step === 'slides') {
    const slide = slides[currentSlide];

    return (
      <div
        className="relative flex flex-col min-h-screen page-transition"
        style={{
          background: 'linear-gradient(180deg, #F9F5F1 0%, #FBE7D5 100%)',
        }}
      >
        {/* Main Content */}
        <div className="flex-1 flex items-center justify-center px-8">
          <div key={currentSlide} className="text-center space-y-8 fade-in">
            {/* Emoji Illustration with Glow */}
            <div className="relative flex items-center justify-center">
              <div
                className="absolute breathing-overlay rounded-full"
                style={{
                  width: '220px',
                  height: '220px',
                  background: 'radial-gradient(circle, rgba(201, 229, 233, 0.3) 0%, transparent 70%)',
                }}
              />
              <div
                className="breathe rounded-full flex items-center justify-center"
                style={{
                  width: '160px',
                  height: '160px',
                  background: 'linear-gradient(135deg, #FFFFFF 0%, #F9F5F1 100%)',
                  boxShadow: '0 8px 32px rgba(74, 74, 74, 0.08)',
                }}
              >
                <div className="text-7xl emoji-tap">{slide.emoji}</div>
              </div>
            </div>

            {/* Title */}
            <h2 style={{
              fontFamily: 'Lora, serif',
              fontSize: '1.75rem',
              color: '#4A4A4A',
              lineHeight: '1.4',
              maxWidth: '300px',
              margin: '0 auto'
            }}>
              {slide.title}
            </h2>

            {/* Description */}
            <p style={{
              fontSize: '1rem',
              color: '#7A7A7A',
              lineHeight: '1.8',
              maxWidth: '320px',
              margin: '0 auto',
              fontFamily: 'Plus Jakarta Sans, sans-serif'
            }}>
              {slide.description}
            </p>
          </div>
        </div>

        {/* Slide Indicators */}
        <div className="flex justify-center gap-2 mb-8">
          {slides.map((_, index) => (
            <div
              key={index}
              className="transition-all duration-300"
              style={{
                width: index === currentSlide ? '32px' : '8px',
                height: '8px',
                borderRadius: '4px',
                background: index === currentSlide ? '#E6DFEF' : 'rgba(74, 74, 74, 0.2)',
              }}
            />
          ))}
        </div>

        {/* Navigation Buttons */}
        <div className="px-8 pb-12 space-y-3">
          <Button
            onClick={handleNextSlide}
            className="w-full h-14 rounded-2xl soft-shadow button-glow interactive"
            style={{
              background: '#E6DFEF',
              color: '#4A4A4A',
              fontSize: '1rem'
            }}
          >
            {currentSlide === slides.length - 1 ? 'Bắt đầu ngay' : 'Tiếp tục'}
          </Button>

          <div className="flex gap-3">
            {currentSlide > 0 && (
              <button
                onClick={handlePrevSlide}
                className="flex-1 h-12 rounded-2xl interactive"
                style={{
                  background: 'transparent',
                  color: '#7A7A7A',
                  fontSize: '0.875rem',
                  fontFamily: 'Plus Jakarta Sans, sans-serif'
                }}
              >
                ← Quay lại
              </button>
            )}

            {currentSlide < slides.length - 1 && (
              <button
                onClick={handleSkipToChoice}
                className="flex-1 h-12 rounded-2xl interactive"
                style={{
                  background: 'transparent',
                  color: '#7A7A7A',
                  fontSize: '0.875rem',
                  fontFamily: 'Plus Jakarta Sans, sans-serif'
                }}
              >
                Bỏ qua
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Screen 3: Entry Choice
  if (step === 'choice') {
    return (
      <div
        className="relative flex flex-col min-h-screen page-transition"
        style={{
          background: 'linear-gradient(180deg, #F9F5F1 0%, #FBE7D5 100%)',
        }}
      >
        {/* Main Content */}
        <div className="flex-1 flex flex-col items-center justify-center px-8">
          <div className="w-full max-w-md space-y-8 fade-in">
            {/* Header */}
            <div className="text-center space-y-4">
              <div className="text-6xl mb-4 breathing-overlay">🌙</div>
              <h2 style={{
                fontFamily: 'Lora, serif',
                fontSize: '1.75rem',
                color: '#4A4A4A',
                lineHeight: '1.4'
              }}>
                Chọn cách bạn muốn bắt đầu
              </h2>
              <p style={{
                fontSize: '1rem',
                color: '#7A7A7A',
                lineHeight: '1.8',
                fontFamily: 'Plus Jakarta Sans, sans-serif'
              }}>
                Bạn luôn có thể thay đổi quyết định sau
              </p>
            </div>

            {/* Choice Cards */}
            <div className="space-y-4">
              {/* Option 1: Anonymous */}
              <button
                onClick={handleStartAnonymous}
                className="w-full text-left rounded-3xl p-6 soft-shadow card-hover interactive"
                style={{
                  background: 'linear-gradient(135deg, #E6DFEF 0%, #F0EBF5 100%)',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)'
                }}
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="text-3xl emoji-tap">🎭</div>
                    <div className="flex-1">
                      <h4 style={{
                        fontSize: '1.125rem',
                        color: '#4A4A4A',
                        fontWeight: 500,
                        marginBottom: '4px',
                        fontFamily: 'Plus Jakarta Sans, sans-serif'
                      }}>
                        Dùng ngay (Ẩn danh)
                      </h4>
                      <p style={{
                        fontSize: '0.875rem',
                        color: '#7A7A7A',
                        lineHeight: '1.6'
                      }}>
                        Dữ liệu lưu trên thiết bị này
                      </p>
                    </div>
                  </div>
                  <div
                    className="rounded-xl p-3"
                    style={{
                      background: 'rgba(255, 255, 255, 0.6)',
                    }}
                  >
                    <p style={{
                      fontSize: '0.75rem',
                      color: '#7A7A7A',
                      lineHeight: '1.5'
                    }}>
                      ✓ Bắt đầu ngay lập tức
                      <br />
                      ✓ Không cần tài khoản
                      <br />
                      ✓ Riêng tư tuyệt đối
                    </p>
                  </div>
                </div>
              </button>

              {/* Option 2: Login */}
              <button
                onClick={handleLoginClick}
                className="w-full text-left rounded-3xl p-6 soft-shadow card-hover interactive"
                style={{
                  background: 'linear-gradient(135deg, #C9E5E9 0%, #DCF0F2 100%)',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)'
                }}
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="text-3xl emoji-tap">☁️</div>
                    <div className="flex-1">
                      <h4 style={{
                        fontSize: '1.125rem',
                        color: '#4A4A4A',
                        fontWeight: 500,
                        marginBottom: '4px',
                        fontFamily: 'Plus Jakarta Sans, sans-serif'
                      }}>
                        Đăng nhập để lưu hành trình
                      </h4>
                      <p style={{
                        fontSize: '0.875rem',
                        color: '#7A7A7A',
                        lineHeight: '1.6'
                      }}>
                        Đồng bộ giữa các thiết bị
                      </p>
                    </div>
                  </div>
                  <div
                    className="rounded-xl p-3"
                    style={{
                      background: 'rgba(255, 255, 255, 0.6)',
                    }}
                  >
                    <p style={{
                      fontSize: '0.75rem',
                      color: '#7A7A7A',
                      lineHeight: '1.5'
                    }}>
                      ✓ Lưu trữ an toàn trên cloud
                      <br />
                      ✓ Truy cập mọi lúc, mọi nơi
                      <br />
                      ✓ Sao lưu tự động
                    </p>
                  </div>
                </div>
              </button>
            </div>

            {/* Gentle Hint */}
            <div className="text-center pt-4">
              <p className="affirmation" style={{ fontSize: '0.875rem' }}>
                Bạn có thể đăng nhập sau bất cứ lúc nào 💫
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center px-8 pb-8">
          <button
            onClick={() => setStep('slides')}
            className="interactive"
            style={{
              color: '#7A7A7A',
              fontSize: '0.875rem',
              fontFamily: 'Plus Jakarta Sans, sans-serif'
            }}
          >
            ← Quay lại
          </button>
        </div>
      </div>
    );
  }

  return null;
}