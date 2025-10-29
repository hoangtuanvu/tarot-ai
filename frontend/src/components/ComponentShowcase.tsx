import React, { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Slider } from './ui/slider';
import { Switch } from './ui/switch';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { ArrowLeft, Moon, Sun, Palette } from 'lucide-react';

interface ComponentShowcaseProps {
  onBack: () => void;
}

export function ComponentShowcase({ onBack }: ComponentShowcaseProps) {
  const [sliderValue, setSliderValue] = useState([50]);
  const [switchValue, setSwitchValue] = useState(false);
  const [showAffirmation, setShowAffirmation] = useState(false);

  const handleInteraction = () => {
    setShowAffirmation(true);
    setTimeout(() => {
      setShowAffirmation(false);
    }, 2000);
  };

  return (
    <div className="flex flex-col min-h-screen px-6 py-8">
      <div className="fade-in space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <button
            onClick={onBack}
            className="p-2 rounded-lg transition-colors hover:bg-[#E9DFD2]"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5" style={{ color: '#7A7A7A' }} />
          </div>
        </div>

        {/* Content */}
        <div className="space-y-8">
          <div className="space-y-3">
            <h2>
              Design System Components
            </h2>
            <p style={{ color: '#7A7A7A' }}>
              Khám phá các thành phần của Healing Minimal
            </p>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="buttons" className="w-full">
            <TabsList className="w-full grid grid-cols-3 soft-shadow" style={{ background: '#FFFFFF' }}>
              <TabsTrigger value="buttons">Nút</TabsTrigger>
              <TabsTrigger value="inputs">Input</TabsTrigger>
              <TabsTrigger value="misc">Khác</TabsTrigger>
            </TabsList>

            <TabsContent value="buttons" className="space-y-6 mt-6">
              {/* Buttons */}
              <div className="space-y-4">
                <h4>Buttons</h4>
                <div className="space-y-3">
                  <Button
                    className="w-full h-12 rounded-xl soft-shadow"
                    style={{ background: '#E6DFEF', color: '#4A4A4A' }}
                    onClick={handleInteraction}
                  >
                    Primary Button (Lilac)
                  </Button>
                  <Button
                    className="w-full h-12 rounded-xl soft-shadow"
                    style={{ background: '#C9E5E9', color: '#4A4A4A' }}
                    onClick={handleInteraction}
                  >
                    Secondary Button (Celeste)
                  </Button>
                  <Button
                    className="w-full h-12 rounded-xl soft-shadow"
                    style={{ background: '#FBE7D5', color: '#4A4A4A' }}
                    onClick={handleInteraction}
                  >
                    Accent Button (Blush Rose)
                  </Button>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="inputs" className="space-y-6 mt-6">
              {/* Input Fields */}
              <div className="space-y-4">
                <h4>Input & Controls</h4>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label>Tên của bạn</label>
                    <Input
                      placeholder="Nhập tên..."
                      className="h-12 rounded-xl soft-shadow"
                      style={{ background: '#FFFFFF' }}
                    />
                  </div>

                  <div className="space-y-3">
                    <label>Mức độ năng lượng: {sliderValue[0]}%</label>
                    <Slider
                      value={sliderValue}
                      onValueChange={(value) => {
                        setSliderValue(value);
                        handleInteraction();
                      }}
                      max={100}
                      step={1}
                      className="py-2"
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl soft-shadow" style={{ background: '#FFFFFF' }}>
                    <div className="flex items-center gap-3">
                      {switchValue ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                      <span>Chế độ {switchValue ? 'tối' : 'sáng'}</span>
                    </div>
                    <Switch
                      checked={switchValue}
                      onCheckedChange={(checked) => {
                        setSwitchValue(checked);
                        handleInteraction();
                      }}
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="misc" className="space-y-6 mt-6">
              {/* Cards & Badges */}
              <div className="space-y-4">
                <h4>Cards & Badges</h4>
                <Card className="p-6 soft-shadow" style={{ background: '#FFFFFF' }}>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Badge style={{ background: '#E6DFEF', color: '#4A4A4A' }}>
                        Lilac
                      </Badge>
                      <Badge style={{ background: '#C9E5E9', color: '#4A4A4A' }}>
                        Celeste
                      </Badge>
                      <Badge style={{ background: '#FBE7D5', color: '#4A4A4A' }}>
                        Blush
                      </Badge>
                    </div>
                    <p style={{ color: '#7A7A7A', fontSize: '0.875rem' }}>
                      Card với soft shadow và góc bo tròn nhẹ nhàng
                    </p>
                  </div>
                </Card>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span>Tiến trình hành trình</span>
                    <span style={{ color: '#7A7A7A', fontSize: '0.875rem' }}>75%</span>
                  </div>
                  <Progress value={75} className="h-2" />
                </div>
              </div>
            </TabsContent>
          </Tabs>

          {/* Color Palette */}
          <div className="space-y-4">
            <h4>Bảng màu Healing Minimal</h4>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl p-4 soft-shadow" style={{ background: '#F9F5F1' }}>
                <div className="space-y-1">
                  <div className="w-8 h-8 rounded-full" style={{ background: '#F9F5F1', border: '2px solid #E9DFD2' }}></div>
                  <p style={{ fontSize: '0.75rem' }}>Pastel Beige</p>
                  <p style={{ fontSize: '0.625rem', color: '#7A7A7A' }}>#F9F5F1</p>
                </div>
              </div>
              <div className="rounded-xl p-4 soft-shadow" style={{ background: '#FFFFFF' }}>
                <div className="space-y-1">
                  <div className="w-8 h-8 rounded-full" style={{ background: '#FBE7D5' }}></div>
                  <p style={{ fontSize: '0.75rem' }}>Blush Rose</p>
                  <p style={{ fontSize: '0.625rem', color: '#7A7A7A' }}>#FBE7D5</p>
                </div>
              </div>
              <div className="rounded-xl p-4 soft-shadow" style={{ background: '#FFFFFF' }}>
                <div className="space-y-1">
                  <div className="w-8 h-8 rounded-full" style={{ background: '#E6DFEF' }}></div>
                  <p style={{ fontSize: '0.75rem' }}>Lilac</p>
                  <p style={{ fontSize: '0.625rem', color: '#7A7A7A' }}>#E6DFEF</p>
                </div>
              </div>
              <div className="rounded-xl p-4 soft-shadow" style={{ background: '#FFFFFF' }}>
                <div className="space-y-1">
                  <div className="w-8 h-8 rounded-full" style={{ background: '#C9E5E9' }}></div>
                  <p style={{ fontSize: '0.75rem' }}>Celeste Blue</p>
                  <p style={{ fontSize: '0.625rem', color: '#7A7A7A' }}>#C9E5E9</p>
                </div>
              </div>
            </div>
          </div>

          {showAffirmation && (
            <div className="affirmation text-center fade-in py-4">
              Tuyệt vời, bạn đang khám phá rất tốt 🌸
            </div>
          )}
        </div>
      </div>

      {/* Footer spacing */}
      <div className="h-8"></div>
    </div>
  );
}
