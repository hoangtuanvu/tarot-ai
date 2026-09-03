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
import { AdminLayout } from './components/admin/AdminLayout';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { ArticleList } from './components/admin/ArticleList';
import { ArticleEditor } from './components/admin/ArticleEditor';
import { TarotShareScreen } from './components/TarotShareScreen';
import { NumerologyShareScreen } from './components/NumerologyShareScreen';
import { JourneyProvider } from './components/contexts/JourneyContext';
import { NumerologyProvider, useNumerology } from './components/contexts/NumerologyContext';
import { NumerologyModal } from './components/NumerologyModal';
import { parsePathToRoute, getRoutePath, RouteId } from './router/routes';
import { BottomNav } from './components/BottomNav';
import { Toaster, toast } from 'sonner';
import { NumerologyScreen } from './components/NumerologyScreen';
import "./index.css";
import './i18n';
import { BrowserRouter as Router } from 'react-router-dom';

function AppContent() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isNumerologyModalOpen, openNumerologyModal, closeNumerologyModal } = useNumerology();

  // Compute initial route state once from the URL so share links never flash the onboarding
  // or home screen before the location useEffect fires.
  const [initialState] = useState(() => {
    const onboardingComplete = localStorage.getItem('onboarding_complete');
    const appPath = window.location.pathname.replace('/app', '') || '/';
    const parsed = parsePathToRoute(appPath);
    const isPublicShareRoute =
      parsed?.routeId === 'tarot-share' || parsed?.routeId === 'numerology-share';
    return {
      currentRoute: (parsed?.routeId ?? 'home') as RouteId,
      routeParams: (parsed?.params ?? {}) as Record<string, string>,
      showOnboarding: !isPublicShareRoute && !onboardingComplete,
    };
  });

  const [showOnboarding, setShowOnboarding] = useState(initialState.showOnboarding);
  const [currentRoute, setCurrentRoute] = useState<RouteId>(initialState.currentRoute);
  const [routeParams, setRouteParams] = useState<Record<string, string>>(initialState.routeParams);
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

    // Parse the path first so we can detect public routes (e.g. share links)
    // that should be reachable even by guests who have not finished onboarding.
    const parsed = parsePathToRoute(appPath);
    const isPublicShareRoute =
      parsed?.routeId === 'tarot-share' || parsed?.routeId === 'numerology-share';

    if (!isPublicShareRoute && (appPath === '/start' || !onboardingComplete)) {
      setShowOnboarding(true);
      return;
    }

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
    // Check authentication for numerology feature
    if (screen === 'numerology') {
      const token = localStorage.getItem('auth_token');
      if (!token) {
        // Show toast notification
        toast.info('Vui lòng đăng nhập để sử dụng tính năng Thần số học', {
          duration: 4000,
          style: {
            background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.95) 0%, rgba(249, 245, 241, 0.95) 100%)',
            color: '#4A4A4A',
            border: '1.5px solid rgba(184, 134, 11, 0.3)',
            borderRadius: '12px',
            fontSize: '0.9375rem',
            fontWeight: 500,
            padding: '16px',
            boxShadow: '0 4px 12px rgba(184, 134, 11, 0.2)'
          }
        });
        // Redirect to profile for login
        navigate('/app/ca-nhan');
        return;
      }
    }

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
      case 'numerology':
        return <NumerologyScreen onNavigate={handleNavigate} />;
      case 'numerology-share':
        return (
          <NumerologyShareScreen
            shareToken={routeParams.shareToken || ''}
            onBack={() => navigate('/app/')}
          />
        );
      case 'admin-dashboard':
        return (
          <AdminLayout onNavigate={handleNavigate} active="dashboard">
            <AdminDashboard onNavigate={handleNavigate} />
          </AdminLayout>
        );
      case 'admin-articles':
        return (
          <AdminLayout onNavigate={handleNavigate} active="articles">
            <ArticleList onNavigate={handleNavigate} />
          </AdminLayout>
        );
      case 'admin-articles-new':
        return (
          <AdminLayout onNavigate={handleNavigate} active="articles">
            <ArticleEditor mode="create" onNavigate={handleNavigate} />
          </AdminLayout>
        );
      case 'admin-articles-edit':
        return (
          <AdminLayout onNavigate={handleNavigate} active="articles">
            <ArticleEditor mode="edit" articleId={routeParams.id} onNavigate={handleNavigate} />
          </AdminLayout>
        );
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

  // The admin CMS shell (AdminLayout's fixed-position desktop sidebar) needs
  // full viewport width to look like a real dashboard, not a phone-width
  // column — bypass the 512px mobile-frame container used by the
  // consumer-facing screens, same as the public share routes do.
  if (currentRoute.startsWith('admin')) {
    return (
      <JourneyProvider>
        <div className="min-h-screen w-full" style={{ background: '#F9F5F1' }}>
          <Toaster />
          {renderScreen()}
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
              maxWidth: '512px',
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
            {!showOnboarding && currentRoute !== 'bai-viet-detail' && currentRoute !== 'tarot-share' && currentRoute !== 'numerology-share' && !currentRoute.startsWith('admin') && (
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