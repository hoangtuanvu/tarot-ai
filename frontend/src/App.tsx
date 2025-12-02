import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { OnboardingScreen } from './components/OnboardingScreen';
import { HomeScreen } from './components/HomeScreen';
import { JournalScreen } from './components/JournalScreen';
import { ReflectionScreen } from './components/ReflectionScreen';
import { TarotScreen } from './components/TarotScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { ArticlesScreen } from './components/ArticlesScreen';
import { ArticleDetailScreen } from './components/ArticleDetailScreen';
import { TarotShareScreen } from './components/TarotShareScreen';
import { JourneyProvider } from './components/contexts/JourneyContext';
import { NumerologyProvider, useNumerology } from './components/contexts/NumerologyContext';
import { NumerologyModal } from './components/NumerologyModal';
import { parsePathToRoute, getRoutePath, RouteId } from './router/routes';
import { BottomNav } from './components/BottomNav';
import { Toaster } from 'sonner';
import { CommunityFeedScreen } from './components/CommunityFeedScreen';
import { CommunityChallengeScreen } from './components/CommunityChallengeScreen';
import { SavedPostsScreen } from './components/SavedPostsScreen';
import "./index.css";
import './i18n';
import { BrowserRouter as Router } from 'react-router-dom';

function AppContent() {
  const [showOnboarding, setShowOnboarding] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const { isNumerologyModalOpen, openNumerologyModal, closeNumerologyModal } = useNumerology();

  const [currentRoute, setCurrentRoute] = useState<RouteId>('home');
  const [routeParams, setRouteParams] = useState<Record<string, string>>({});
  const [tarotPrefilledQuestion, setTarotPrefilledQuestion] = useState<string | undefined>(undefined);

  // Check for numerology modal flag on mount and location change
  useEffect(() => {
    const shouldOpenNumerology = localStorage.getItem('open_numerology_modal');
    if (shouldOpenNumerology === 'true') {
      localStorage.removeItem('open_numerology_modal');
      openNumerologyModal();
    }
  }, [location, openNumerologyModal]);

  // Parse URL on mount and location change - strip /app prefix
  useEffect(() => {
    const onboardingComplete = localStorage.getItem('onboarding_complete');

    // Remove /app prefix to get internal path
    const appPath = location.pathname.replace('/app', '') || '/';

    if (appPath === '/start' || !onboardingComplete) {
      setShowOnboarding(true);
      return;
    }

    const parsed = parsePathToRoute(appPath);
    if (parsed) {
      setCurrentRoute(parsed.routeId);
      setRouteParams(parsed.params);
      setShowOnboarding(false);
    } else {
      setCurrentRoute('home');
      setShowOnboarding(false);
    }
  }, [location]);

  const handleOnboardingComplete = () => {
    setShowOnboarding(false);
    localStorage.setItem('onboarding_complete', 'true');
    navigate('/app/');
  };

  const handleNavigate = (screen: string, params?: any) => {
    // Store params for the target screen
    if (screen === 'tarot' && params?.prefilledQuestion) {
      setTarotPrefilledQuestion(params.prefilledQuestion);
    } else if (screen !== 'tarot') {
      setTarotPrefilledQuestion(undefined);
    }

    // Don't navigate if already on this page
    if (screen === currentRoute) {
      return;
    }

    const validRouteId = screen as RouteId;
    const path = getRoutePath(validRouteId, params);

    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'smooth'
    });

    // Navigate to /app/path instead of just /path
    navigate(`/app${path}`);
  };

  const renderScreen = () => {
    switch (currentRoute) {
      case 'home':
        return <HomeScreen onNavigate={handleNavigate} />;
      case 'cam-xuc':
        return <JournalScreen onNavigate={handleNavigate} />;
      case 'tarot':
        return (
          <TarotScreen
            onNavigate={handleNavigate}
            prefilledQuestion={tarotPrefilledQuestion}
          />
        );
      case 'biet-on':
        return <ReflectionScreen onNavigate={handleNavigate} />;
      case 'ca-nhan':
        return <ProfileScreen onNavigate={handleNavigate} />;
      case 'bai-viet':
        return <ArticlesScreen onNavigate={handleNavigate} />;
      case 'bai-viet-detail':
        return (
          <ArticleDetailScreen
            articleId={routeParams.id || ''}
            onNavigate={handleNavigate}
            fromScreen="bai-viet"
          />
        );
      case 'tarot-share':
        return (
          <TarotShareScreen
            shareToken={routeParams.shareToken || ''}
            onBack={() => navigate('/app/')}
          />
        );
      case 'community-feed':
        return <CommunityFeedScreen onNavigate={handleNavigate} />;
      case 'community-challenges':
        return <CommunityChallengeScreen onNavigate={handleNavigate} />;
      case 'saved-posts':
        return <SavedPostsScreen onNavigate={handleNavigate} />;
      default:
        return <HomeScreen onNavigate={handleNavigate} />;
    }
  };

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
        <Toaster />
        {/* Numerology Modal */}
        <NumerologyModal
          open={isNumerologyModalOpen}
          onOpenChange={closeNumerologyModal}
          onNavigateToJournal={() => {
            closeNumerologyModal();
            handleNavigate('cam-xuc');
          }}
          onNavigateToTarot={(question) => {
            closeNumerologyModal();
            handleNavigate('tarot', { prefilledQuestion: question });
          }}
        />

        {/* Web-responsive container */}
        <div className="flex items-center justify-center min-h-screen">
          <div
            className="w-full flex flex-col"
            style={{
              maxWidth: '480px',
              minHeight: '100vh',
              background: '#F9F5F1',
              boxShadow: currentRoute === 'tarot-share' ? undefined : 'rgba(0, 0, 0, 0.1) 0px 20px 60px',
            }}
          >
            {/* Main content - smooth fade transition */}
            <div style={{ flex: 1, opacity: 1, transition: 'opacity 150ms ease-in-out' }}>
              {renderScreen()}
            </div>

            {/* Bottom Nav - only show on main screens */}
            {!showOnboarding && currentRoute !== 'bai-viet-detail' && currentRoute !== 'tarot-share' && (
              <BottomNav
                currentTab={currentRoute}
                onNavigate={handleNavigate}
              />
            )}
          </div>
        </div>
      </div>
    </JourneyProvider>
  );
}

export default function App() {
  return (
    <NumerologyProvider>
      <AppContent />
    </NumerologyProvider>
  );
}