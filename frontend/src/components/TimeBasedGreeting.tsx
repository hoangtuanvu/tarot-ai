import React, { useEffect, useState } from 'react';

interface TimeBasedGreetingProps {
  userName?: string;
}

export function TimeBasedGreeting({ userName }: TimeBasedGreetingProps) {
  const [greeting, setGreeting] = useState<{
    text: string;
    emoji: string;
    suggestion: string;
    bgGradient: string;
  }>({
    text: 'Chào bạn',
    emoji: '🌿',
    suggestion: 'Bạn có thể bắt đầu bằng một hơi thở sâu nhé',
    bgGradient: 'linear-gradient(135deg, #F9F5F1 0%, #FBE7D5 100%)',
  });

  useEffect(() => {
    const hour = new Date().getHours();

    let greetingData;

    if (hour >= 5 && hour < 12) {
      // Morning
      greetingData = {
        text: userName ? `Chào buổi sáng, ${userName}` : 'Chào buổi sáng',
        emoji: '🌅',
        suggestion: 'Một ngày mới đầy năng lượng đang chờ bạn',
        bgGradient: 'linear-gradient(135deg, #FBE7D5 0%, #FFE5CC 100%)',
      };
    } else if (hour >= 12 && hour < 18) {
      // Afternoon
      greetingData = {
        text: userName ? `Chào buổi chiều, ${userName}` : 'Chào buổi chiều',
        emoji: '☀️',
        suggestion: 'Hãy dành một chút thời gian cho bản thân nhé',
        bgGradient: 'linear-gradient(135deg, #C9E5E9 0%, #B8DDE2 100%)',
      };
    } else if (hour >= 18 && hour < 22) {
      // Evening
      greetingData = {
        text: userName ? `Chào buổi tối, ${userName}` : 'Chào buổi tối',
        emoji: '🌙',
        suggestion: 'Thời gian để nhìn lại một ngày đã qua',
        bgGradient: 'linear-gradient(135deg, #E6DFEF 0%, #D5CEEB 100%)',
      };
    } else {
      // Night
      greetingData = {
        text: userName ? `Chúc ${userName} ngủ ngon` : 'Chúc bạn ngủ ngon',
        emoji: '✨',
        suggestion: 'Hãy thả lỏng và nghỉ ngơi thật tốt',
        bgGradient: 'linear-gradient(135deg, #E9DFD2 0%, #DED4C7 100%)',
      };
    }

    setGreeting(greetingData);
  }, [userName]);

  return (
    <div
      className="rounded-3xl p-6 soft-shadow fade-in"
      style={{
        background: greeting.bgGradient,
      }}
    >
      <div className="flex items-center gap-4">
        {/* Time Emoji */}
        <div className="relative">
          <div
            className="breathing-overlay absolute inset-0 rounded-full"
            style={{
              background: 'radial-gradient(circle, rgba(255, 255, 255, 0.5) 0%, transparent 70%)',
              transform: 'scale(2)',
            }}
          />
          <div className="text-5xl breathe relative z-10">
            {greeting.emoji}
          </div>
        </div>

        {/* Greeting Text */}
        <div className="flex-1 space-y-1">
          <h2 style={{
            fontFamily: 'Cormorant Garamond, serif',
            fontSize: '1.5rem',
            color: '#4A4A4A',
            lineHeight: '1.2',
          }}>
            {greeting.text} 🌿
          </h2>
          <p style={{
            fontSize: '0.875rem',
            color: '#7A7A7A',
            lineHeight: '1.5',
            fontFamily: 'DM Sans, sans-serif',
          }}>
            {greeting.suggestion}
          </p>
        </div>
      </div>
    </div>
  );
}
