import { useState, useEffect } from 'react';
import { OnboardingScreen } from './components/OnboardingScreen';
import { HomeScreen } from './components/HomeScreen';
import { JournalScreen } from './components/JournalScreen';
import { ReflectionScreen } from './components/ReflectionScreen';
import { TarotScreen } from './components/TarotScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { ArticlesScreen } from './components/ArticlesScreen';
import { ArticleDetailScreen } from './components/ArticleDetailScreen';
import { JourneyProvider } from './components/contexts/JourneyContext';

export default function App() {
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [currentScreen, setCurrentScreen] = useState<'home' | 'journal' | 'tarot' | 'reflection' | 'profile' | 'articles' | 'articleDetail'>('home');
  const [currentArticleId, setCurrentArticleId] = useState<number | null>(null);
  const [previousScreen, setPreviousScreen] = useState<'home' | 'articles'>('home');

  useEffect(() => {
    // Check if user has completed onboarding
    const onboardingComplete = localStorage.getItem('onboarding_complete');
    if (onboardingComplete === 'true') {
      setShowOnboarding(false);
    }
  }, []);

  const handleOnboardingComplete = () => {
    setShowOnboarding(false);
  };

  const handleNavigate = (screen: string, articleId?: number) => {
    if (screen === 'articleDetail' && articleId) {
      setPreviousScreen(currentScreen as 'home' | 'articles');
      setCurrentArticleId(articleId);
      setCurrentScreen('articleDetail');
    } else {
      setCurrentScreen(screen as 'home' | 'journal' | 'tarot' | 'reflection' | 'profile' | 'articles' | 'articleDetail');
    }
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'home':
        return <JourneyProvider> <HomeScreen onNavigate={handleNavigate} /></JourneyProvider>;
      case 'journal':
        return <JourneyProvider> <JournalScreen onNavigate={handleNavigate} /></JourneyProvider>;
      case 'tarot':
        return <JourneyProvider> <TarotScreen onNavigate={handleNavigate} /></JourneyProvider>;
      case 'reflection':
        return <JourneyProvider> <ReflectionScreen onNavigate={handleNavigate} /></JourneyProvider>;
      case 'profile':
        return <JourneyProvider> <ProfileScreen onNavigate={handleNavigate} /></JourneyProvider>;
      case 'articles':
        return <JourneyProvider> <ArticlesScreen onNavigate={handleNavigate} /></JourneyProvider>;
      case 'articleDetail':
        return currentArticleId ? (
          <JourneyProvider> <ArticleDetailScreen
            articleId={currentArticleId}
            onNavigate={handleNavigate}
            fromScreen={previousScreen}
          />
          </JourneyProvider>
        ) : (
          <JourneyProvider> <HomeScreen onNavigate={handleNavigate} /></JourneyProvider>
        );
      default:
        return <JourneyProvider> <HomeScreen onNavigate={handleNavigate} /></JourneyProvider>;
    }
  };

  // Show onboarding if not completed
  if (showOnboarding) {
    return (
      <JourneyProvider>
        <div className="min-h-screen w-full" style={{ background: '#F9F5F1' }}>
          <div className="mx-auto max-w-md min-h-screen">
            <OnboardingScreen onComplete={handleOnboardingComplete} />
          </div>
        </div>
      </JourneyProvider>
    );
  }

  return (
    <JourneyProvider>
      <div className="min-h-screen w-full" style={{ background: '#F9F5F1' }}>
        <div className="mx-auto max-w-md min-h-screen">
          {renderScreen()}
        </div>
      </div>
    </JourneyProvider>
  );
}

