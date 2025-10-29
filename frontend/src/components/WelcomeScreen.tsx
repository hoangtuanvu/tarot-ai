import React, { useState } from 'react';
import { Button } from './ui/button';
import { Sparkles } from 'lucide-react';

interface WelcomeScreenProps {
  onContinue: () => void;
}

export function WelcomeScreen({ onContinue }: WelcomeScreenProps) {
  const [showAffirmation, setShowAffirmation] = useState(false);

  const handleContinue = () => {
    setShowAffirmation(true);
    setTimeout(() => {
      onContinue();
    }, 1500);
  };

  return (
    <div className="flex flex-col items-center justify-between min-h-screen px-6 py-12">
      <div className="flex-1 flex flex-col items-center justify-center text-center space-y-8 fade-in">
        <div className="w-20 h-20 rounded-full flex items-center justify-center soft-shadow" style={{ background: '#E6DFEF' }}>
          <Sparkles className="w-10 h-10" style={{ color: '#7A7A7A' }} />
        </div>

        <div className="space-y-4">
          <h1 className="px-4">
            Chào mừng bạn đến với không gian của riêng mình
          </h1>
          <p className="px-2" style={{ color: '#7A7A7A' }}>
            Nơi để bạn dừng lại, suy ngẫm và kết nối với chính mình
          </p>
        </div>
      </div>

      <div className="w-full space-y-6">
        {showAffirmation && (
          <div className="affirmation text-center fade-in">
            Bạn đang làm rất tốt rồi 🌿
          </div>
        )}

        <Button
          onClick={handleContinue}
          className="w-full h-14 rounded-xl soft-shadow"
          style={{
            background: '#E6DFEF',
            color: '#4A4A4A'
          }}
        >
          Bắt đầu hành trình
        </Button>
      </div>
    </div>
  );
}
