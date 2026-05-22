import { Sparkles, BookOpen, Stars, Heart, ArrowRight, CheckCircle2, TrendingUp, Users, ChevronDown, Search, Calendar, Zap, Shield, PlayCircle, Download, Mail, Lock, Globe, Smartphone, ChevronRight, Award, Star, Facebook, Music } from 'lucide-react';
import { SEOHead } from './components/SEOHead';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { LanguageSuggestionBanner } from './components/LanguageSuggestionBanner';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FloatingElements } from './components/FloatingElements';
import { ImageWithFallback } from './components/figma/ImageWithFallback';
import { useLandingPageI18n } from './hooks/useLandingPageI18n';
import { useTranslation } from 'react-i18next';

// App Store URL — never put this in i18n to avoid URL mangling by interpolation
const APP_STORE_URL = 'https://apps.apple.com/us/app/healinglinh/id6766048466';

export default function App() {
  const i18n = useLandingPageI18n();
  const { i18n: i18nInst } = useTranslation();
  const [openFAQ, setOpenFAQ] = useState<number | null>(null);
  const [email, setEmail] = useState('');
  const navigate = useNavigate();
  const [isInitiatingLogin, setIsInitiatingLogin] = useState(false);

  const handleNavigateToApp = (route: string = '/') => {
    localStorage.setItem('onboarding_complete', 'true');
    navigate(`/app${route}`);
  };

  const handleOpenNumerology = () => {
    localStorage.setItem('onboarding_complete', 'true');
    localStorage.setItem('open_numerology_modal', 'true');
    navigate('/app/');
  };

  const handleGoogleLoginStart = () => {
    setIsInitiatingLogin(true);
    // Mark onboarding as complete and redirect to app
    localStorage.setItem('onboarding_complete', 'true');
    // Small delay for visual feedback
    setTimeout(() => {
      navigate('/app/ca-nhan');
    }, 300);
  };

  // Helper to render HTML with <strong> tags
  const renderHTML = (html: string) => {
    return { __html: html };
  };

  // Guard clause - don't render until translations are loaded
  if (!i18n.problem?.items || !Array.isArray(i18n.problem.items)) {
    return (
      <div className="min-h-screen bg-[#FAFAFF] flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl mb-4 animate-spin">✨</div>
          <p className="text-[#7A7A7A]">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <SEOHead />
      <div className="min-h-screen bg-[#FAFAFF] overflow-hidden">
        <LanguageSuggestionBanner />

        {/* Top Banner - Mobile-Optimized */}
        <div className="bg-gradient-to-r from-[#9D4EDD] via-[#7B2CBF] to-[#9D4EDD] text-white py-3 px-4 text-center">
          {/* Mobile: Stack vertically */}
          <div className="sm:hidden py-3 space-y-2 relative">
            {/* Make switcher absolutely positioned top-right so it's not pushed off/squished */}
            <div className="absolute top-3 right-4 z-50">
              {/* try variant="light" or pass className to force white text if supported */}
              <LanguageSwitcher variant="dark" className="!text-white" />
            </div>

            {/* Banner message */}
            <div className="text-center text-sm font-semibold">
              <p
                dangerouslySetInnerHTML={renderHTML(
                  i18n.banner.announcement
                    .replace("<highlight>", '<span class="text-[#5FFBF1]">')
                    .replace("</highlight>", "</span>")
                )}
              />
              <button
                onClick={handleGoogleLoginStart}
                className="underline hover:text-[#5FFBF1] transition-colors cursor-pointer mt-1"
              >
                {i18n.banner.cta}
              </button>
            </div>
          </div>

          {/* Desktop: Horizontal layout */}
          <div className="hidden sm:flex items-center justify-between py-3">
            <div className="flex items-center text-sm md:text-base font-semibold flex-1">
              <p
                dangerouslySetInnerHTML={renderHTML(
                  i18n.banner.announcement
                    .replace("<highlight>", '<span class="text-[#5FFBF1]">')
                    .replace("</highlight>", "</span>")
                )}
              />
              <button
                onClick={handleGoogleLoginStart}
                className="ml-2 underline hover:text-[#5FFBF1] transition-colors cursor-pointer"
              >
                {i18n.banner.cta}
              </button>
            </div>
            <div className="ml-4 flex-shrink-0">
              <LanguageSwitcher variant="dark" />
            </div>
          </div>
        </div>

        {/* App Store Download Strip — prominent, just below announcement banner */}
        <a
          href={APP_STORE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full group"
          aria-label={i18n.mobileApp.appStoreBanner}
          style={{ textDecoration: 'none' }}
        >
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:py-3.5 bg-gradient-to-r from-[#0D0D0D] via-[#1a1a1a] to-[#0D0D0D] group-hover:from-[#1a1a1a] group-hover:to-[#1a1a1a] transition-colors">
            {/* Left: Apple + text */}
            <div className="flex items-center gap-3 min-w-0">
              <svg className="w-6 h-6 sm:w-7 sm:h-7 text-white flex-shrink-0" viewBox="0 0 814 1000" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76 0-103.7 40.8-165.9 40.8s-105-57.8-155.5-127.4C46 790.7 0 663 0 541.8c0-207.9 133.1-318 264.3-318 66.9 0 122.6 43.4 162.7 43.4 37.5 0 104.8-46 179.2-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z"/>
              </svg>
              <div className="min-w-0">
                <p className="text-white font-bold text-sm sm:text-base leading-tight truncate">
                  {i18n.mobileApp.appStoreBanner}
                </p>
                <p className="text-white/60 text-[11px] sm:text-xs leading-tight">
                  {i18n.mobileApp.appStoreBannerSub}
                </p>
              </div>
            </div>
            {/* Right: CTA button */}
            <span className="flex-shrink-0 px-4 py-1.5 rounded-full bg-white text-black font-bold text-xs sm:text-sm group-hover:bg-[#f0f0f0] transition-colors whitespace-nowrap">
              {i18n.mobileApp.appStoreCta} ↗
            </span>
          </div>
        </a>

        {/* Hero Section - Optimized for Conversion */}
        <section className="relative min-h-[650px] md:min-h-[750px] flex items-center px-4 py-16 md:py-24 bg-gradient-to-br from-[#F5F3FF] via-[#FAFAFF] to-[#F0FDFA]">
          {/* Simplified gradient blobs - performance */}
          <div className="gradient-blob w-[500px] h-[500px] bg-[#C77DFF] top-0 right-0 animate-float" style={{ animationDelay: '0s', opacity: 0.08 }} />
          <div className="gradient-blob w-[400px] h-[400px] bg-[#5FFBF1] bottom-0 left-0 animate-float" style={{ animationDelay: '3s', opacity: 0.06 }} />

          {/* Floating decorative elements */}
          <FloatingElements />

          <div className="relative z-10 w-full max-w-7xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
              {/* Left Column: Text & CTA */}
              <div className="flex flex-col items-center lg:items-start">
                {/* Trust Badge - Above headline */}
                <div className="mb-6 flex items-center gap-2 px-4 py-2 rounded-full bg-white/90 backdrop-blur-sm border-2 border-[#06D6A0]/30 shadow-sm">
                  <Award className="w-4 h-4 text-[#06D6A0]" />
                  <span className="text-sm font-semibold text-[#2D1B4E]">{i18n.hero.badge}</span>
                </div>

                {/* Headline - Benefit-driven, not feature-driven */}
                <h1
                  className="text-center lg:text-left mb-6 leading-tight"
                  style={{
                    fontSize: 'clamp(2.25rem, 5.5vw, 3.75rem)',
                    lineHeight: '1.1',
                    fontWeight: '800',
                    color: '#2D1B4E'
                  }}
                >
                  {i18n.hero.headline}{' '}
                  <span className="bg-gradient-to-r from-[#9D4EDD] via-[#06D6A0] to-[#FF6B9D] bg-clip-text text-transparent">
                    {i18n.hero.headlineHighlight}
                  </span>
                </h1>

                {/* Subheadline - Clear value proposition */}
                <p
                  className="text-center lg:text-left mb-8 text-[#64748B]"
                  style={{ fontSize: '1.25rem', lineHeight: '1.65' }}
                  dangerouslySetInnerHTML={renderHTML(i18n.hero.subheadline)}
                />

                {/* Email Capture CTA - Primary conversion */}
                <div className="w-full max-w-md mb-8 space-y-4">
                  <button
                    onClick={handleGoogleLoginStart}
                    disabled={isInitiatingLogin}
                    className="group w-full px-8 py-4 rounded-2xl bg-gradient-to-r from-[#9D4EDD] to-[#7B2CBF] text-white font-bold shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-75 disabled:cursor-not-allowed"
                    style={{
                      minHeight: '56px'
                    }}
                  >
                    {isInitiatingLogin ? (
                      <>
                        <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                        <span>{i18n.hero.cta.connecting}</span>
                      </>
                    ) : (
                      <>
                        <svg width="20" height="20" viewBox="0 0 18 18" fill="none">
                          <path d="M17.64 9.20443C17.64 8.56625 17.5827 7.95262 17.4764 7.36353H9V10.8449H13.8436C13.635 11.9699 13.0009 12.9231 12.0477 13.5613V15.8194H14.9564C16.6582 14.2526 17.64 11.9453 17.64 9.20443Z" fill="white" />
                          <path d="M8.99976 18C11.4298 18 13.467 17.1941 14.9561 15.8195L12.0475 13.5613C11.2416 14.1013 10.2107 14.4204 8.99976 14.4204C6.65567 14.4204 4.67158 12.8372 3.96385 10.71H0.957031V13.0418C2.43794 15.9831 5.48158 18 8.99976 18Z" fill="white" />
                          <path d="M3.96409 10.7098C3.78409 10.1698 3.68182 9.59301 3.68182 8.99983C3.68182 8.40665 3.78409 7.82983 3.96409 7.28983V4.95801H0.957273C0.347727 6.17301 0 7.54755 0 8.99983C0 10.4521 0.347727 11.8266 0.957273 13.0416L3.96409 10.7098Z" fill="white" />
                          <path d="M8.99976 3.57955C10.3211 3.57955 11.5075 4.03364 12.4402 4.92545L15.0216 2.34409C13.4629 0.891818 11.4257 0 8.99976 0C5.48158 0 2.43794 2.01682 0.957031 4.95818L3.96385 7.29C4.67158 5.16273 6.65567 3.57955 8.99976 3.57955Z" fill="white" />
                        </svg>
                        <span>{i18n.hero.cta.main}</span>
                        <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </button>

                  <p className="text-center text-sm text-[#64748B]">
                    {i18n.hero.cta.benefits}
                  </p>
                </div>

                {/* Social Proof - More specific */}
                <div className="flex flex-col items-center lg:items-start gap-4 mb-8">
                  <div className="flex items-center gap-4">
                    <div className="flex -space-x-3">
                      <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#9D4EDD] to-[#7B2CBF] border-3 border-white shadow-md" />
                      <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#06D6A0] to-[#04A777] border-3 border-white shadow-md" />
                      <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#FF6B9D] to-[#E54F80] border-3 border-white shadow-md" />
                      <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#C77DFF] to-[#9D4EDD] border-3 border-white shadow-md" />
                      <div className="w-11 h-11 rounded-full bg-[#2D1B4E] border-3 border-white shadow-md flex items-center justify-center text-white text-xs font-bold">
                        +1K
                      </div>
                    </div>
                    <div className="text-left">
                      <div className="flex items-center gap-1 mb-0.5">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-[#FF6B9D] text-[#FF6B9D]" />
                        ))}
                      </div>
                      <p className="text-sm text-[#2D1B4E] font-semibold">
                        {i18n.hero.socialProof}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Trust Badges Row */}
                <div className="flex flex-wrap justify-center lg:justify-start gap-4 md:gap-6">
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 border border-[#E8E4F3]">
                    <CheckCircle2 className="w-4 h-4 text-[#06D6A0]" />
                    <span className="text-xs md:text-sm font-medium text-[#2D1B4E]">{i18n.hero.badges.free}</span>
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 border border-[#E8E4F3]">
                    <Shield className="w-4 h-4 text-[#06D6A0]" />
                    <span className="text-xs md:text-sm font-medium text-[#2D1B4E]">{i18n.hero.badges.ssl}</span>
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 border border-[#E8E4F3]">
                    <Globe className="w-4 h-4 text-[#06D6A0]" />
                    <span className="text-xs md:text-sm font-medium text-[#2D1B4E]">{i18n.hero.badges.anywhere}</span>
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 border border-[#E8E4F3]">
                    <Smartphone className="w-4 h-4 text-[#06D6A0]" />
                    <span className="text-xs md:text-sm font-medium text-[#2D1B4E]">{i18n.hero.badges.mobile}</span>
                  </div>
                </div>

                {/* Demo Video CTA + App Store - Visual proof */}
                <div className="mt-8 flex flex-wrap justify-center lg:justify-start gap-4">
                  <button onClick={() => handleNavigateToApp('/')} className="group flex items-center gap-3 px-6 py-3 rounded-full bg-white/90 backdrop-blur-sm border-2 border-[#E8E4F3] hover:border-[#9D4EDD] hover:shadow-lg transition-all">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#9D4EDD] to-[#7B2CBF] flex items-center justify-center">
                      <PlayCircle className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-[#2D1B4E] font-semibold">{i18n.hero.demo}</span>
                  </button>
                  <a
                    href={APP_STORE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center gap-3 px-5 py-3 rounded-full bg-[#2D1B4E] border-2 border-[#2D1B4E] hover:bg-black hover:shadow-lg transition-all"
                    aria-label="Download HealingLinh on the App Store"
                  >
                    <svg className="w-5 h-5 text-white flex-shrink-0" viewBox="0 0 814 1000" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                      <path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76 0-103.7 40.8-165.9 40.8s-105-57.8-155.5-127.4C46 790.7 0 663 0 541.8c0-207.9 133.1-318 264.3-318 66.9 0 122.6 43.4 162.7 43.4 37.5 0 104.8-46 179.2-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z"/>
                    </svg>
                    <span className="text-white font-semibold text-sm">App Store</span>
                  </a>
                </div>
              </div>

              {/* Right Column: App Mockup - VISUAL PROOF */}
              <div className="relative hidden lg:block">
                {/* Main mockup container */}
                <div className="relative z-10">
                  {/* Phone frame */}
                  <div className="relative mx-auto w-[340px] rounded-[48px] overflow-hidden shadow-2xl border-[14px] border-[#2D1B4E] bg-[#2D1B4E]">
                    {/* Screen */}
                    <div className="relative aspect-[9/19.5] bg-gradient-to-br from-[#FAFAFF] via-white to-[#F5F3FF] overflow-hidden">
                      {/* Status bar */}
                      <div className="absolute top-0 inset-x-0 h-8 flex items-center justify-between px-6 text-[#2D1B4E] text-xs font-semibold">
                        <span>9:41</span>
                        <div className="flex items-center gap-1">
                          <div className="w-4 h-3 border-2 border-[#2D1B4E] rounded-sm" />
                        </div>
                      </div>

                      {/* App Content */}
                      <div className="absolute inset-0 top-8 overflow-hidden p-5 space-y-4">
                        {/* Header */}
                        <div className="text-center mb-6">
                          <h2 className="text-2xl font-bold text-[#2D1B4E] mb-1">Healinglinh.life</h2>
                          <p className="text-xs text-[#64748B]">{i18n.hero.badge}</p>
                        </div>

                        {/* Mood Tracker */}
                        <div className="p-4 rounded-2xl bg-white shadow-lg border-2 border-[#FF6B9D]/20">
                          <p className="text-xs font-semibold text-[#2D1B4E] mb-3">{i18n.t('hero.mockup.moodQuestion', 'How are you feeling today?')}</p>
                          <div className="flex justify-between gap-2">
                            {['😊', '😌', '😔', '😴', '😤'].map((emoji, i) => (
                              <div
                                key={i}
                                className={`w-12 h-12 rounded-full flex items-center justify-center text-2xl transition-all ${i === 0
                                  ? 'bg-[#FF6B9D] shadow-lg scale-110'
                                  : 'bg-[#F5F3FF]'
                                  }`}
                              >
                                {emoji}
                              </div>
                            ))}
                          </div>
                          <div className="mt-3 p-3 rounded-xl bg-[#F5F3FF]">
                            <div className="h-1.5 bg-[#E8E4F3] rounded mb-2" />
                            <div className="h-1.5 bg-[#E8E4F3] rounded w-4/5 mb-2" />
                            <div className="h-1.5 bg-[#E8E4F3] rounded w-3/5" />
                          </div>
                        </div>

                        {/* Tarot Card */}
                        <div className="p-4 rounded-2xl bg-gradient-to-br from-[#9D4EDD]/10 to-white border-2 border-[#9D4EDD]/30 shadow-lg">
                          <div className="flex items-center gap-3 mb-3">
                            <Stars className="w-5 h-5 text-[#9D4EDD]" />
                            <p className="text-xs font-semibold text-[#2D1B4E]">{i18n.t('hero.mockup.tarotCard', "Today's Tarot")}</p>
                          </div>
                          <div className="w-full aspect-[2/3] bg-gradient-to-br from-[#9D4EDD] to-[#7B2CBF] rounded-xl shadow-xl flex items-center justify-center relative overflow-hidden">
                            <Stars className="w-16 h-16 text-white/90" strokeWidth={1.5} />
                          </div>
                          <p className="text-xs text-center text-[#9D4EDD] font-medium mt-3">{i18n.t('hero.mockup.tarotSample', 'The Star - Hope')}</p>
                        </div>

                        {/* Numerology */}
                        <div className="p-4 rounded-2xl bg-gradient-to-br from-[#06D6A0]/10 to-white border-2 border-[#06D6A0]/30 shadow-lg">
                          <div className="flex items-center gap-3 mb-3">
                            <Sparkles className="w-5 h-5 text-[#06D6A0]" />
                            <p className="text-xs font-semibold text-[#2D1B4E]">{i18n.t('hero.mockup.lifePathNumber', 'Your Life Path Number')}</p>
                          </div>
                          <div className="flex items-center justify-center gap-4">
                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#06D6A0] to-[#04A777] shadow-xl flex items-center justify-center">
                              <span className="text-3xl font-bold text-white">7</span>
                            </div>
                            <div className="flex-1">
                              <div className="h-1.5 bg-[#06D6A0]/20 rounded mb-2" />
                              <div className="h-1.5 bg-[#06D6A0]/20 rounded w-4/5 mb-2" />
                              <div className="h-1.5 bg-[#06D6A0]/20 rounded w-3/5" />
                            </div>
                          </div>
                        </div>
                        {/* Gratitude Card */}
                        <div className="p-4 rounded-2xl bg-gradient-to-br from-[#EC8CAE]/10 to-white border-2 border-[#EC8CAE]/30 shadow-lg">
                          <div className="flex items-center gap-3 mb-3">
                            <Heart className="w-5 h-5 text-[#EC8CAE]" />
                            <p className="text-xs font-semibold text-[#2D1B4E]">{i18n.t('hero.mockup.gratitude', "Today's Gratitude")}</p>
                          </div>
                          <div className="flex gap-2 mb-2">
                            {['🌸', '☀️', '💚'].map((e, i) => (
                              <div key={i} className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${i === 0 ? 'bg-[#EC8CAE]/20 scale-110' : 'bg-[#F5F3FF]'}`}>{e}</div>
                            ))}
                          </div>
                          <div className="mt-2 p-2 rounded-lg bg-[#EC8CAE]/10">
                            <div className="h-1.5 bg-[#EC8CAE]/20 rounded mb-1" />
                            <div className="h-1.5 bg-[#EC8CAE]/20 rounded w-3/4" />
                          </div>
                        </div>

                      </div>

                      {/* Bottom notch */}
                      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-32 h-1 bg-[#2D1B4E]/20 rounded-full" />
                    </div>
                  </div>

                  {/* Floating badge */}
                  <div className="absolute -top-4 -left-4 px-4 py-2 rounded-full bg-gradient-to-r from-[#FF6B9D] to-[#E54F80] text-white text-sm font-bold shadow-xl animate-bounce">
                    ✨ Live Preview
                  </div>
                </div>

                {/* Decorative floating elements */}
                <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-gradient-to-br from-[#06D6A0]/20 to-transparent blur-2xl animate-pulse" />
                <div className="absolute -bottom-8 -left-8 w-40 h-40 rounded-full bg-gradient-to-br from-[#FF6B9D]/20 to-transparent blur-2xl animate-pulse" style={{ animationDelay: '1s' }} />
                <div className="absolute top-1/2 -right-12 w-24 h-24 rounded-full bg-gradient-to-br from-[#9D4EDD]/20 to-transparent blur-2xl animate-pulse" style={{ animationDelay: '2s' }} />
              </div>
            </div>
          </div>
        </section>

        {/* Stats Section - Context-driven */}
        <section className="px-4 py-16 md:py-20 bg-gradient-to-b from-white to-[#FAFAFF] relative">
          {/* Floating decorative elements */}
          <FloatingElements />

          <div className="max-w-6xl mx-auto relative z-10">
            <div className="text-center mb-12">
              <h2 className="mb-4 text-[#2D1B4E]" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: '700' }}>
                {i18n.stats.title}
              </h2>
              <p className="text-[#64748B]" style={{ fontSize: '1.125rem' }}>{i18n.stats.subtitle}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 md:gap-8">
              <div className="text-center p-8 rounded-3xl bg-white border-2 border-[#9D4EDD]/20 hover:border-[#9D4EDD]/40 hover:shadow-xl transition-all">
                <div className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-[#9D4EDD] to-[#7B2CBF] bg-clip-text text-transparent mb-3">{i18n.stats.daily.count}</div>
                <p className="text-[#2D1B4E] font-semibold mb-1">{i18n.stats.daily.label}</p>
                <p className="text-sm text-[#64748B]">{i18n.stats.daily.change}</p>
              </div>
              <div className="text-center p-8 rounded-3xl bg-white border-2 border-[#06D6A0]/20 hover:border-[#06D6A0]/40 hover:shadow-xl transition-all">
                <div className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-[#06D6A0] to-[#04A777] bg-clip-text text-transparent mb-3">{i18n.stats.entries.count}</div>
                <p className="text-[#2D1B4E] font-semibold mb-1">{i18n.stats.entries.label}</p>
                <p className="text-sm text-[#64748B]">{i18n.stats.entries.average}</p>
              </div>
              <div className="text-center p-8 rounded-3xl bg-white border-2 border-[#FF6B9D]/20 hover:border-[#FF6B9D]/40 hover:shadow-xl transition-all">
                <div className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-[#FF6B9D] to-[#E54F80] bg-clip-text text-transparent mb-3">{i18n.stats.satisfaction.count}</div>
                <p className="text-[#2D1B4E] font-semibold mb-1">{i18n.stats.satisfaction.label}</p>
                <p className="text-sm text-[#64748B]">{i18n.stats.satisfaction.time}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Problem-Solution Section - Address pain points */}
        <section className="px-4 py-20 md:py-28 bg-white relative">
          {/* Floating decorative elements */}
          <FloatingElements />

          <div className="max-w-6xl mx-auto relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              {/* Problem side */}
              <div>
                {/* Problem Image */}
                <div className="mb-8 rounded-2xl overflow-hidden shadow-xl">
                  <ImageWithFallback
                    src="https://images.unsplash.com/photo-1763136158681-8e91308608eb?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxvdmVyd2hlbG1lZCUyMHRpcmVkJTIwcGVyc29ufGVufDF8fHx8MTc2MzM5MTA0Nnww&ixlib=rb-4.1.0&q=80&w=1080"
                    alt="Stressed person feeling overwhelmed"
                    className="w-full h-64 object-cover"
                  />
                </div>

                <div className="inline-block px-4 py-2 mb-6 rounded-full bg-[#FF6B9D]/10 border border-[#FF6B9D]/30">
                  <span className="text-sm font-semibold text-[#FF6B9D]">{i18n.problem.badge}</span>
                </div>
                <h2 className="mb-6 text-[#2D1B4E]" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: '700' }}>
                  {i18n.problem.title}
                </h2>
                <ul className="space-y-4 mb-6">
                  {i18n.problem.items.map((problem, i) => (
                    <li key={i} className="flex items-start gap-3 text-[#64748B]" style={{ fontSize: '1.0625rem', lineHeight: '1.7' }}>
                      <div className="w-6 h-6 rounded-full bg-[#FF6B9D]/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <div className="w-2 h-2 rounded-full bg-[#FF6B9D]" />
                      </div>
                      <span>{problem}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-[#2D1B4E] font-medium leading-relaxed p-4 rounded-xl bg-[#FF6B9D]/5 border border-[#FF6B9D]/20" style={{ fontSize: '1rem' }} dangerouslySetInnerHTML={renderHTML(i18n.problem.conclusion)} />
              </div>

              {/* Solution side */}
              <div>
                {/* Solution Image */}
                <div className="mb-8 rounded-2xl overflow-hidden shadow-xl">
                  <ImageWithFallback
                    src="https://images.unsplash.com/photo-1609718561976-d52836e625cd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYWxtJTIwcGVhY2VmdWUlMjBtZWRpdGF0aW9ufGVufDF8fHx8MTc2MzM4NTYwM3ww&ixlib=rb-4.1.0&q=80&w=1080"
                    alt="Calm peaceful person meditating"
                    className="w-full h-64 object-cover"
                  />
                </div>

                <div className="inline-block px-4 py-2 mb-6 rounded-full bg-[#06D6A0]/10 border border-[#06D6A0]/30">
                  <span className="text-sm font-semibold text-[#06D6A0]">{i18n.solution.badge}</span>
                </div>
                <h2 className="mb-6 text-[#2D1B4E]" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: '700' }}>
                  {i18n.solution.title}
                </h2>
                <ul className="space-y-4">
                  {i18n.solution.items.map((solution, i) => (
                    <li key={i} className="flex items-start gap-3 text-[#2D1B4E]" style={{ fontSize: '1.0625rem', lineHeight: '1.7' }}>
                      <div className="w-7 h-7 rounded-lg bg-[#06D6A0]/15 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <CheckCircle2 className="w-4 h-4 text-[#06D6A0]" strokeWidth={2.5} />
                      </div>
                      <span className="font-medium">{solution}</span>
                    </li>
                  ))}
                </ul>
                <button onClick={() => handleNavigateToApp('/')} className="mt-8 px-8 py-4 rounded-xl bg-gradient-to-r from-[#06D6A0] to-[#04A777] text-white font-bold shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center gap-2">
                  {i18n.solution.cta}
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Daily Journey Section */}
        <section className="px-4 py-20 md:py-32 bg-gradient-to-b from-[#F5F3FF] to-[#F0FDFA] relative overflow-hidden">
          <div className="absolute top-0 left-1/4 w-64 h-64 bg-[#9D4EDD]/8 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-64 h-64 bg-[#06D6A0]/8 rounded-full blur-3xl" />
          <div className="max-w-5xl mx-auto relative z-10">
            <div className="text-center mb-16">
              <div className="inline-block px-4 py-2 mb-6 rounded-full bg-gradient-to-r from-[#9D4EDD]/10 to-[#06D6A0]/10 border border-[#9D4EDD]/20">
                <span className="text-sm font-semibold text-[#9D4EDD]">{i18n.dailyJourney.badge}</span>
              </div>
              <h2 className="mb-4 text-[#2D1B4E]" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: '700' }}>
                {i18n.dailyJourney.title}
              </h2>
              <p className="max-w-2xl mx-auto text-[#64748B]" style={{ fontSize: '1.0625rem', lineHeight: '1.7' }}>
                {i18n.dailyJourney.subtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-6">
              {i18n.dailyJourney.steps.map((step, idx) => {
                const stepColors = [
                  { bg: 'from-[#FF6B9D]/10 to-[#FF6B9D]/5', border: 'border-[#FF6B9D]/20', chip: 'bg-[#FF6B9D] text-white', icon: <Heart className="w-8 h-8 text-[#FF6B9D]" /> },
                  { bg: 'from-[#9D4EDD]/10 to-[#9D4EDD]/5', border: 'border-[#9D4EDD]/20', chip: 'bg-[#9D4EDD] text-white', icon: <BookOpen className="w-8 h-8 text-[#9D4EDD]" /> },
                  { bg: 'from-[#06D6A0]/10 to-[#06D6A0]/5', border: 'border-[#06D6A0]/20', chip: 'bg-[#06D6A0] text-white', icon: <Sparkles className="w-8 h-8 text-[#06D6A0]" /> },
                ];
                const color = stepColors[idx % stepColors.length];
                return (
                  <div key={idx} className={`relative p-8 rounded-3xl bg-gradient-to-br ${color.bg} border ${color.border} text-center`}>
                    {idx < i18n.dailyJourney.steps.length - 1 && (
                      <div className="hidden md:block absolute -right-4 top-1/2 -translate-y-1/2 z-10">
                        <ArrowRight className="w-6 h-6 text-[#9D4EDD]/40" />
                      </div>
                    )}
                    <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-white shadow-sm flex items-center justify-center">
                      {color.icon}
                    </div>
                    <div className={`inline-block px-3 py-1 mb-3 rounded-full text-xs font-bold ${color.chip}`}>
                      {step.label}
                    </div>
                    <h3 className="text-xl font-bold text-[#2D1B4E] mb-3">{step.title}</h3>
                    <p className="text-[#64748B] leading-relaxed" style={{ fontSize: '0.9375rem' }}>{step.description}</p>
                  </div>
                );
              })}
            </div>

            <div className="text-center mt-12">
              <button
                onClick={() => handleNavigateToApp('/')}
                className="px-8 py-4 rounded-xl bg-gradient-to-r from-[#9D4EDD] to-[#7B2CBF] text-white font-bold shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center gap-2 mx-auto"
              >
                {i18n.dailyJourney.cta}
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </section>

        {/* Features Section - Benefit-focused */}
        <section id="features" className="px-4 py-20 md:py-32 bg-gradient-to-b from-[#FAFAFF] to-white relative">
          {/* Floating decorative elements */}
          <FloatingElements />

          <div className="max-w-7xl mx-auto relative z-10">
            <div className="text-center mb-16 md:mb-20">
              <div className="inline-block px-4 py-2 mb-6 rounded-full bg-gradient-to-r from-[#9D4EDD]/10 to-[#06D6A0]/10 border border-[#9D4EDD]/20">
                <span className="text-sm font-semibold text-[#2D1B4E]">{i18n.features.badge}</span>
              </div>
              <h2 className="mb-6 text-[#2D1B4E] px-4" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.75rem)', fontWeight: '700' }} dangerouslySetInnerHTML={renderHTML(i18n.features.title)} />
              <p className="max-w-2xl mx-auto text-[#64748B] px-4" style={{ fontSize: '1.125rem', lineHeight: '1.7' }}>
                {i18n.features.subtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-8 md:gap-8">
              {/* Feature 1 - Journal */}
              <article onClick={() => handleNavigateToApp('/biet-on')} role="button" className="group relative p-8 md:p-10 rounded-[32px] bg-white border-3 border-[#FF6B9D]/20 shadow-xl hover:shadow-2xl hover:-translate-y-2 hover:border-[#FF6B9D]/40 transition-all duration-500 cursor-pointer">
                <div className="absolute -top-3 -right-3 px-3 py-1 rounded-full bg-[#FF6B9D] text-white text-xs font-bold shadow-lg">
                  {i18n.features.journal.badge}
                </div>

                {/* Feature Image */}
                <div className="mb-6 rounded-2xl overflow-hidden shadow-lg">
                  <ImageWithFallback
                    src="https://images.unsplash.com/photo-1755528180479-3b3bb927fbee?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwZWFjZWZ1bCUyMGpvdXJuYWxpbmclMjBub3RlYm9va3xlbnwxfHx8fDE3NjMzOTA0NTh8MA&ixlib=rb-4.1.0&q=80&w=1080"
                    alt="Peaceful journaling notebook"
                    className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>

                <div className="w-16 h-16 mb-6 rounded-2xl bg-gradient-to-br from-[#FF6B9D] to-[#E54F80] flex items-center justify-center shadow-xl shadow-[#FF6B9D]/30 group-hover:scale-110 transition-transform">
                  <BookOpen className="w-8 h-8 text-white" strokeWidth={2} />
                </div>

                <h3 className="mb-3 text-[#2D1B4E]" style={{ fontSize: '1.625rem', fontWeight: '700' }}>
                  {i18n.features.journal.title}
                </h3>

                <p className="mb-4 text-[#64748B]" style={{ lineHeight: '1.7' }} dangerouslySetInnerHTML={renderHTML(i18n.features.journal.preview)} />

                <p className="mb-6 text-[#64748B] leading-relaxed" style={{ fontSize: '0.9375rem' }} dangerouslySetInnerHTML={renderHTML(i18n.features.journal.description)} />

                <div className="mb-6 p-4 rounded-xl bg-[#FF6B9D]/5 border border-[#FF6B9D]/20">
                  <p className="text-sm text-[#2D1B4E] font-semibold mb-2">{i18n.features.journal.benefits.title}</p>
                  <ul className="space-y-2 text-sm text-[#64748B]">
                    {i18n.features.journal.benefits.items.map((item, idx) => (
                      <li key={idx} className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#FF6B9D] flex-shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a className="inline-flex items-center gap-2 text-[#FF6B9D] font-bold hover:gap-3 transition-all group cursor-pointer">
                  {i18n.features.journal.cta}
                  <ArrowRight className="w-4 h-4" />
                </a>
              </article>

              {/* Feature 2 - Tarot */}
              <article onClick={() => handleNavigateToApp('/tarot')} role="button" className="group relative p-8 md:p-10 rounded-[32px] bg-gradient-to-br from-[#9D4EDD]/5 to-white border-3 border-[#9D4EDD]/30 shadow-2xl hover:shadow-[#9D4EDD]/20 hover:-translate-y-3 hover:border-[#9D4EDD]/50 transition-all duration-500 cursor-pointer">
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-5 py-1.5 rounded-full bg-gradient-to-r from-[#9D4EDD] to-[#7B2CBF] text-xs font-bold text-white shadow-lg">
                  {i18n.features.tarot.badge}
                </div>

                {/* Feature Image */}
                <div className="mb-6 rounded-2xl overflow-hidden shadow-lg">
                  <ImageWithFallback
                    src="https://images.unsplash.com/photo-1637757960303-6b152b77e161?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx0YXJvdCUyMGNhcmRzJTIwc3ByZWFkfGVufDF8fHx8MTc2MzM5MDQ1OXww&ixlib=rb-4.1.0&q=80&w=1080"
                    alt="Tarot cards spread"
                    className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>

                <div className="w-16 h-16 mb-6 rounded-2xl bg-gradient-to-br from-[#9D4EDD] to-[#7B2CBF] flex items-center justify-center shadow-xl shadow-[#9D4EDD]/40 group-hover:scale-110 transition-transform">
                  <Stars className="w-8 h-8 text-white" strokeWidth={2} />
                </div>

                <h3 className="mb-3 text-[#2D1B4E]" style={{ fontSize: '1.625rem', fontWeight: '700' }}>
                  {i18n.features.tarot.title}
                </h3>

                <p className="mb-4 text-[#64748B]" style={{ lineHeight: '1.7' }} dangerouslySetInnerHTML={renderHTML(i18n.features.tarot.preview)} />

                <p className="mb-6 text-[#64748B] leading-relaxed" style={{ fontSize: '0.9375rem' }} dangerouslySetInnerHTML={renderHTML(i18n.features.tarot.description)} />

                <div className="mb-6 p-4 rounded-xl bg-[#9D4EDD]/5 border border-[#9D4EDD]/20">
                  <p className="text-sm text-[#2D1B4E] font-semibold mb-2">{i18n.features.tarot.benefits.title}</p>
                  <ul className="space-y-2 text-sm text-[#64748B]">
                    {i18n.features.tarot.benefits.items.map((item, idx) => (
                      <li key={idx} className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#9D4EDD] flex-shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a className="inline-flex items-center gap-2 text-[#9D4EDD] font-bold hover:gap-3 transition-all cursor-pointer">
                  {i18n.features.tarot.cta}
                  <ArrowRight className="w-4 h-4" />
                </a>
              </article>

              {/* Feature 3 - Numerology */}
              <article onClick={() => handleNavigateToApp('/numerology')} role="button" className="group relative p-8 md:p-10 rounded-[32px] bg-white border-3 border-[#06D6A0]/20 shadow-xl hover:shadow-2xl hover:-translate-y-2 hover:border-[#06D6A0]/40 transition-all duration-500 cursor-pointer">
                {/* Feature Image */}
                <div className="mb-6 rounded-2xl overflow-hidden shadow-lg">
                  <ImageWithFallback
                    src="https://images.unsplash.com/photo-1610576243633-937809bc60ec?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzYWNyZWQlMjBnZW9tZXRyeSUyMG51bWJlcnN8ZW58MXx8fHwxNzYzMzkwNDU5fDA&ixlib=rb-4.1.0&q=80&w=1080"
                    alt="Sacred geometry and numbers"
                    className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>

                <div className="w-16 h-16 mb-6 rounded-2xl bg-gradient-to-br from-[#06D6A0] to-[#04A777] flex items-center justify-center shadow-xl shadow-[#06D6A0]/30 group-hover:scale-110 transition-transform">
                  <Sparkles className="w-8 h-8 text-white" strokeWidth={2} />
                </div>

                <h3 className="mb-3 text-[#2D1B4E]" style={{ fontSize: '1.625rem', fontWeight: '700' }}>
                  {i18n.features.numerology.title}
                </h3>

                <p className="mb-4 text-[#64748B]" style={{ lineHeight: '1.7' }} dangerouslySetInnerHTML={renderHTML(i18n.features.numerology.preview)} />

                <p className="mb-6 text-[#64748B] leading-relaxed" style={{ fontSize: '0.9375rem' }} dangerouslySetInnerHTML={renderHTML(i18n.features.numerology.description)} />

                <div className="mb-6 p-4 rounded-xl bg-[#06D6A0]/5 border border-[#06D6A0]/20">
                  <p className="text-sm text-[#2D1B4E] font-semibold mb-2">{i18n.features.numerology.benefits.title}</p>
                  <ul className="space-y-2 text-sm text-[#64748B]">
                    {i18n.features.numerology.benefits.items.map((item, idx) => (
                      <li key={idx} className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#06D6A0] flex-shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a className="inline-flex items-center gap-2 text-[#06D6A0] font-bold hover:gap-3 transition-all cursor-pointer">
                  {i18n.features.numerology.cta}
                  <ArrowRight className="w-4 h-4" />
                </a>
              </article>

              {/* Feature 4 - Gratitude */}
              <article className="group relative p-8 md:p-10 rounded-[32px] bg-white border-3 border-[#EC8CAE]/20 shadow-xl hover:shadow-2xl hover:-translate-y-2 hover:border-[#EC8CAE]/40 transition-all duration-500">
                <div className="absolute -top-3 -right-3 px-3 py-1 rounded-full bg-[#EC8CAE] text-white text-xs font-bold shadow-lg">
                  {i18n.features.gratitude.badge}
                </div>

                <div className="mb-6 rounded-2xl overflow-hidden shadow-lg">
                  <ImageWithFallback
                    src="https://images.unsplash.com/photo-1506126613408-eca07ce68773?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixlib=rb-4.1.0&q=80&w=1080"
                    alt="Peaceful gratitude journaling"
                    className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>

                <div className="w-16 h-16 mb-6 rounded-2xl bg-gradient-to-br from-[#EC8CAE] to-[#d4739a] flex items-center justify-center shadow-xl shadow-[#EC8CAE]/30 group-hover:scale-110 transition-transform">
                  <Heart className="w-8 h-8 text-white" strokeWidth={2} />
                </div>

                <h3 className="mb-3 text-[#2D1B4E]" style={{ fontSize: '1.625rem', fontWeight: '700' }}>
                  {i18n.features.gratitude.title}
                </h3>

                <p className="mb-4 text-[#64748B]" style={{ lineHeight: '1.7' }} dangerouslySetInnerHTML={renderHTML(i18n.features.gratitude.preview)} />

                <p className="mb-6 text-[#64748B] leading-relaxed" style={{ fontSize: '0.9375rem' }} dangerouslySetInnerHTML={renderHTML(i18n.features.gratitude.description)} />

                <div className="mb-6 p-4 rounded-xl bg-[#EC8CAE]/5 border border-[#EC8CAE]/20">
                  <p className="text-sm text-[#2D1B4E] font-semibold mb-2">{i18n.features.gratitude.benefits.title}</p>
                  <ul className="space-y-2 text-sm text-[#64748B]">
                    {i18n.features.gratitude.benefits.items.map((item, idx) => (
                      <li key={idx} className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#EC8CAE] flex-shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <span className="inline-flex items-center gap-2 text-[#EC8CAE] font-bold">
                  {i18n.features.gratitude.cta}
                  <ArrowRight className="w-4 h-4" />
                </span>
              </article>
            </div>

            {/* Secondary CTA */}
            <div className="mt-16 text-center">
              <button onClick={() => handleNavigateToApp('/')} className="px-10 py-4 rounded-2xl bg-gradient-to-r from-[#06D6A0] to-[#04A777] text-white font-bold shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center gap-2 mx-auto">
                {i18n.features.mainCta}
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </section>

        {/* How It Works - Simplified */}
        <section className="px-4 py-20 md:py-28 bg-white">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-16">
              <div className="inline-block px-4 py-2 mb-6 rounded-full bg-white border-2 border-[#9D4EDD]/20">
                <span className="text-sm font-semibold text-[#2D1B4E]">{i18n.howItWorks.badge}</span>
              </div>
              <h2 className="mb-4 text-[#2D1B4E]" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: '700' }}>
                {i18n.howItWorks.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {i18n.howItWorks.steps.map((step, i) => (
                <div key={i} className="text-center">
                  <div
                    className="w-20 h-20 mx-auto mb-6 rounded-2xl flex items-center justify-center shadow-xl"
                    style={{ background: `linear-gradient(135deg, ${['#9D4EDD', '#06D6A0', '#FF6B9D'][i]}, ${['#9D4EDD', '#06D6A0', '#FF6B9D'][i]}dd)` }}
                  >
                    <span className="text-3xl text-white font-bold">{i + 1}</span>
                  </div>
                  <h3 className="mb-2 text-[#2D1B4E] font-bold" style={{ fontSize: '1.375rem' }}>
                    {step.title}
                  </h3>
                  <p className="text-[#64748B]">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Comparison Table - SEO gold */}
        <section className="px-4 py-20 md:py-28 bg-gradient-to-b from-[#FAFAFF] to-white">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="mb-4 text-[#2D1B4E]" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: '700' }}>
                {i18n.comparison.title}
              </h2>
              <p className="text-[#64748B]" style={{ fontSize: '1.125rem' }}>
                {i18n.comparison.subtitle}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse bg-white rounded-2xl overflow-hidden shadow-xl">
                <thead>
                  <tr className="bg-gradient-to-r from-[#9D4EDD] to-[#7B2CBF] text-white">
                    <th className="p-4 text-left font-bold">{i18n.comparison.headers.feature}</th>
                    <th className="p-4 text-center font-bold">{i18n.comparison.headers.us}</th>
                    <th className="p-4 text-center font-bold text-white/70">{i18n.comparison.headers.diary}</th>
                    <th className="p-4 text-center font-bold text-white/70">{i18n.comparison.headers.tarot}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E4F3]">
                  {i18n.comparison.rows.map((row, i) => (
                    <tr key={i} className="hover:bg-[#F5F3FF] transition-colors">
                      <td className="p-4 font-medium text-[#2D1B4E]">{row[0]}</td>
                      <td className="p-4 text-center align-top">
                        <div className="flex flex-col items-center justify-start gap-2 min-h-[80px]">
                          <CheckCircle2 className="w-5 h-5 text-[#06D6A0] flex-shrink-0" strokeWidth={2.5} />
                          <span className="text-[#2D1B4E] font-semibold text-sm leading-snug">{row[1]}</span>
                        </div>
                      </td>
                      <td className="p-4 text-center text-[#64748B] text-sm">{row[2]}</td>
                      <td className="p-4 text-center text-[#64748B] text-sm">{row[3]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-10 text-center">
              <button onClick={() => handleNavigateToApp('/')} className="px-10 py-4 rounded-2xl bg-gradient-to-r from-[#9D4EDD] to-[#7B2CBF] text-white font-bold shadow-xl hover:shadow-2xl hover:scale-105 transition-all inline-flex items-center gap-3 mx-auto">
                {i18n.comparison.cta}
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </section>

        {/* SEO Guides */}
        <section className="px-4 py-20 md:py-28 bg-white relative">
          {/* Floating decorative elements */}
          <FloatingElements />

          <div className="max-w-7xl mx-auto relative z-10">
            <div className="text-center mb-16">
              <div className="inline-block px-4 py-2 mb-6 rounded-full bg-gradient-to-r from-[#9D4EDD]/10 to-[#06D6A0]/10 border border-[#9D4EDD]/20">
                <span className="text-sm font-semibold text-[#2D1B4E]">{i18n.guides.badge}</span>
              </div>
              <h2 className="mb-4 text-[#2D1B4E]" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: '700' }}>
                {i18n.guides.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Guide 1 - Journal */}
              <article onClick={() => handleNavigateToApp('/biet-on')} role="button" className="p-8 rounded-3xl bg-white border-2 border-[#FF6B9D]/20 hover:border-[#FF6B9D]/40 hover:shadow-xl transition-all cursor-pointer">
                <div className="w-14 h-14 mb-6 rounded-2xl bg-gradient-to-br from-[#FF6B9D] to-[#E54F80] flex items-center justify-center shadow-lg">
                  <BookOpen className="w-7 h-7 text-white" strokeWidth={2} />
                </div>

                <h3 className="mb-4 text-[#2D1B4E]" style={{ fontSize: '1.375rem', fontWeight: '700' }}>
                  {i18n.guides.journal.title}
                </h3>

                <p className="text-[#64748B] leading-relaxed mb-6" style={{ fontSize: '0.9375rem' }} dangerouslySetInnerHTML={renderHTML(i18n.guides.journal.content)} />

                <a className="inline-flex items-center gap-2 text-[#FF6B9D] font-bold hover:gap-3 transition-all cursor-pointer">
                  {i18n.guides.journal.cta}
                  <ArrowRight className="w-4 h-4" />
                </a>
              </article>

              {/* Guide 2 - Tarot */}
              <article onClick={() => handleNavigateToApp('/tarot')} role="button" className="p-8 rounded-3xl bg-white border-2 border-[#9D4EDD]/20 hover:border-[#9D4EDD]/40 hover:shadow-xl transition-all cursor-pointer">
                <div className="w-14 h-14 mb-6 rounded-2xl bg-gradient-to-br from-[#9D4EDD] to-[#7B2CBF] flex items-center justify-center shadow-lg">
                  <Stars className="w-7 h-7 text-white" strokeWidth={2} />
                </div>

                <h3 className="mb-4 text-[#2D1B4E]" style={{ fontSize: '1.375rem', fontWeight: '700' }}>
                  {i18n.guides.tarot.title}
                </h3>

                <p className="text-[#64748B] leading-relaxed mb-6" style={{ fontSize: '0.9375rem' }} dangerouslySetInnerHTML={renderHTML(i18n.guides.tarot.content)} />

                <a className="inline-flex items-center gap-2 text-[#9D4EDD] font-bold hover:gap-3 transition-all cursor-pointer">
                  {i18n.guides.tarot.cta}
                  <ArrowRight className="w-4 h-4" />
                </a>
              </article>

              {/* Guide 3 - Numerology */}
              <article onClick={() => handleNavigateToApp('/numerology')} role="button" className="p-8 rounded-3xl bg-white border-2 border-[#06D6A0]/20 hover:border-[#06D6A0]/40 hover:shadow-xl transition-all cursor-pointer">
                <div className="w-14 h-14 mb-6 rounded-2xl bg-gradient-to-br from-[#06D6A0] to-[#04A777] flex items-center justify-center shadow-lg">
                  <Sparkles className="w-7 h-7 text-white" strokeWidth={2} />
                </div>

                <h3 className="mb-4 text-[#2D1B4E]" style={{ fontSize: '1.375rem', fontWeight: '700' }}>
                  {i18n.guides.numerology.title}
                </h3>

                <p className="text-[#64748B] leading-relaxed mb-6" style={{ fontSize: '0.9375rem' }} dangerouslySetInnerHTML={renderHTML(i18n.guides.numerology.content)} />

                <a className="inline-flex items-center gap-2 text-[#06D6A0] font-bold hover:gap-3 transition-all cursor-pointer">
                  {i18n.guides.numerology.cta}
                  <ArrowRight className="w-4 h-4" />
                </a>
              </article>
            </div>
          </div>
        </section>

        {/* FAQ Section - Rich Snippets */}
        <section className="px-4 py-20 md:py-28 bg-gradient-to-b from-[#FAFAFF] to-white" itemScope itemType="https://schema.org/FAQPage">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="mb-4 text-[#2D1B4E]" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: '700' }}>
                {i18n.faq.title}
              </h2>
              <p className="text-[#64748B]" style={{ fontSize: '1.125rem' }}>
                {i18n.faq.subtitle}
              </p>
            </div>

            <div className="space-y-4">
              {i18n.faq.items.map((faq, index) => (
                <div
                  key={index}
                  className="border-2 border-[#E8E4F3] rounded-2xl overflow-hidden bg-white hover:border-[#9D4EDD]/30 transition-all"
                  itemScope
                  itemProp="mainEntity"
                  itemType="https://schema.org/Question"
                >
                  <button
                    className="w-full px-6 md:px-8 py-5 md:py-6 flex items-center justify-between text-left hover:bg-[#F5F3FF] transition-colors"
                    onClick={() => setOpenFAQ(openFAQ === index ? null : index)}
                    aria-expanded={openFAQ === index}
                  >
                    <h3 className="font-bold text-[#2D1B4E] pr-4" style={{ fontSize: '1.125rem' }} itemProp="name">
                      {faq.q}
                    </h3>
                    <ChevronDown
                      className={`w-6 h-6 text-[#9D4EDD] flex-shrink-0 transition-transform ${openFAQ === index ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {openFAQ === index && (
                    <div
                      className="px-6 md:px-8 pb-5 md:pb-6 pt-0"
                      itemScope
                      itemProp="acceptedAnswer"
                      itemType="https://schema.org/Answer"
                    >
                      <p className="text-[#64748B] leading-relaxed" style={{ fontSize: '1.0625rem' }} itemProp="text">
                        {faq.a}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials - With photos & verification */}
        <section className="px-4 py-20 md:py-28 bg-white">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16">
              <div className="inline-block px-4 py-2 mb-6 rounded-full bg-gradient-to-r from-[#FF6B9D]/10 to-[#9D4EDD]/10 border border-[#FF6B9D]/20">
                <span className="text-sm font-semibold text-[#2D1B4E]">{i18n.testimonials.badge}</span>
              </div>
              <h2 className="mb-4 text-[#2D1B4E]" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: '700' }}>
                {i18n.testimonials.title}
              </h2>
              <p className="text-[#64748B]" style={{ fontSize: '1.125rem' }}>
                {i18n.testimonials.subtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
              {i18n.testimonials.reviews.map((review, i) => {
                // Avatar mapping - keep existing avatars
                const avatars = [
                  'https://images.unsplash.com/photo-1761710560108-bd0bf9cdf594?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxWaWV0bmFtZXNlJTIwd29tYW4lMjBwcm9mZXNzaW9uYWx8ZW58MXx8fHwxNzYzMzkzNDI0fDA&ixlib=rb-4.1.0&q=80&w=1080',
                  'https://images.unsplash.com/photo-1597294583248-1f66323dc208?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxBc2lhbiUyMHdvbWFuJTIwZGVzaWduZXJ8ZW58MXx8fHwxNzYzMzkzNDI1fDA&ixlib=rb-4.1.0&q=80&w=1080',
                  'https://images.unsplash.com/photo-1549280192-a63c556a0e26?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxWaWV0bmFtZXNlJTIwbWFuJTIwZGV2ZWxvcGVyfGVufDF8fHx8MTc2MzM5MzQyN3ww&ixlib=rb-4.1.0&q=80&w=1080',
                  'https://images.unsplash.com/photo-1612115819136-51296f55dffd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxBc2lhbiUyMHdvbWFuJTIwY3JlYXRpdmV8ZW58MXx8fHwxNzYzMzkzNDI3fDA&ixlib=rb-4.1.0&q=80&w=1080',
                  'https://images.unsplash.com/photo-1603086360919-8b8eacad64bc?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxBc2lhbiUyIG1hbiUyIGVudHJlcHJlbmV1cnxlbnwxfHx8fDE3NjMzOTM0MjZ8MA&ixlib=rb-4.1.0&q=80&w=1080',
                  'https://images.unsplash.com/photo-1647010828568-53b035ba81e1?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxBc2lhbiUyMHdvbWFuJTIweW9nYXxlbnwxfHx8fDE3NjMzOTM0Mjd8MA&ixlib=rb-4.1.0&q=80&w=1080'
                ];

                return (
                  <article
                    key={i}
                    className="p-8 rounded-3xl bg-white border-2 border-[#E8E4F3] hover:border-[#9D4EDD]/30 hover:shadow-2xl hover:-translate-y-1 transition-all"
                  >
                    <div className="flex gap-1 mb-5">
                      {[...Array(5)].map((_, j) => (
                        <Star key={j} className="w-5 h-5 fill-[#FF6B9D] text-[#FF6B9D]" />
                      ))}
                    </div>
                    <p className="mb-6 text-[#2D1B4E] leading-relaxed" style={{ fontSize: '1.0625rem' }}>
                      "{review.text}"
                    </p>
                    <div className="flex items-center gap-4">
                      <ImageWithFallback
                        src={avatars[i]}
                        alt={review.name}
                        className="w-14 h-14 rounded-full object-cover shadow-lg flex-shrink-0"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-[#2D1B4E] font-bold">{review.name}</p>
                          <CheckCircle2 className="w-4 h-4 text-[#06D6A0]" aria-label="Verified user" />
                        </div>
                        <p className="text-sm text-[#64748B]">{review.role} • {review.time}</p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Mobile App Section */}
        <section className="px-4 py-20 md:py-32 relative overflow-hidden" style={{ background: 'linear-gradient(to bottom, #0D2626, #1a3a3a)' }}>
          <div className="absolute top-0 right-0 w-80 h-80 bg-[#3D8B8B]/20 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-[#6AC4C4]/10 rounded-full blur-3xl" />
          <div className="max-w-5xl mx-auto relative z-10">
            <div className="flex flex-col md:flex-row items-center gap-12 md:gap-20">
              {/* App icon */}
              <div className="flex-shrink-0">
                <div className="w-40 h-40 md:w-52 md:h-52 rounded-[32px] overflow-hidden shadow-2xl shadow-[#3D8B8B]/30 border-2 border-white/10">
                  <img src="/app-icon.png" alt="Healinglinh.life app" className="w-full h-full object-cover" />
                </div>
              </div>
              {/* Content */}
              <div className="flex-1 text-center md:text-left">
                <div className="inline-flex items-center gap-2 px-4 py-2 mb-6 rounded-full bg-[#3D8B8B]/20 border border-[#3D8B8B]/40">
                  <span className="w-2 h-2 rounded-full bg-[#6AC4C4] animate-pulse flex-shrink-0" />
                  <span className="text-sm font-semibold text-[#6AC4C4]">{i18n.mobileApp.badge}</span>
                </div>
                <h2 className="mb-4 text-white" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: '700' }}>
                  {i18n.mobileApp.title}
                </h2>
                <p className="mb-8 text-white/70" style={{ fontSize: '1.0625rem', lineHeight: '1.7' }}>
                  {i18n.mobileApp.subtitle}
                </p>
                <ul className="space-y-3 mb-10">
                  {Array.isArray(i18n.mobileApp.features) && i18n.mobileApp.features.map((feat, i) => (
                    <li key={i} className="flex items-center gap-3 text-white justify-center md:justify-start">
                      <CheckCircle2 className="w-5 h-5 text-[#6AC4C4] flex-shrink-0" strokeWidth={2.5} />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start">
                  <a
                    href={APP_STORE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center gap-3 px-5 py-3 rounded-xl bg-black border border-white/20 hover:bg-[#1a1a1a] hover:shadow-xl hover:scale-105 active:scale-95 transition-all"
                    aria-label="Download HealingLinh on the App Store"
                  >
                    {/* Apple logo */}
                    <svg className="w-7 h-7 text-white flex-shrink-0" viewBox="0 0 814 1000" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                      <path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76 0-103.7 40.8-165.9 40.8s-105-57.8-155.5-127.4C46 790.7 0 663 0 541.8c0-207.9 133.1-318 264.3-318 66.9 0 122.6 43.4 162.7 43.4 37.5 0 104.8-46 179.2-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z"/>
                    </svg>
                    <div className="text-left">
                      <p className="text-white/70 text-[10px] leading-tight uppercase tracking-wider">Download on the</p>
                      <p className="text-white font-semibold text-base leading-tight">{i18n.mobileApp.appStore}</p>
                    </div>
                  </a>
                  <button
                    onClick={() => handleNavigateToApp('/')}
                    className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#9D4EDD] to-[#7B2CBF] text-white font-bold hover:shadow-lg hover:scale-105 transition-all"
                  >
                    <Globe className="w-5 h-5" />
                    {i18n.mobileApp.alreadyWeb}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA - High urgency */}
        <section id="cta" className="px-4 py-20 md:py-32 bg-gradient-to-b from-[#FAFAFF] to-white">
          <div className="max-w-5xl mx-auto">
            <div className="relative p-12 md:p-20 rounded-[48px] bg-gradient-to-br from-[#9D4EDD] via-[#7B2CBF] to-[#9D4EDD] text-white text-center overflow-hidden shadow-2xl">
              <div className="absolute top-0 right-0 w-72 h-72 bg-white/10 rounded-full blur-3xl" />
              <div className="absolute bottom-0 left-0 w-72 h-72 bg-[#06D6A0]/20 rounded-full blur-3xl" />

              <div className="relative z-10">
                <div className="inline-block px-5 py-2 mb-6 rounded-full bg-white/20 backdrop-blur-sm">
                  <span className="text-sm font-bold">{i18n.finalCta.badge}</span>
                </div>

                <h2 className="mb-6 px-4" style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', fontWeight: '800' }}>
                  {i18n.finalCta.title}
                </h2>

                <p className="mb-10 max-w-2xl mx-auto px-4 text-white/95" style={{ fontSize: '1.25rem', lineHeight: '1.7' }} dangerouslySetInnerHTML={renderHTML(i18n.finalCta.subtitle)} />

                <div className="w-full max-w-md mx-auto mb-8 space-y-4">
                  <button
                    onClick={handleGoogleLoginStart}
                    disabled={isInitiatingLogin}
                    className="group w-full px-8 py-4 rounded-2xl bg-gradient-to-r from-[#9D4EDD] to-[#7B2CBF] text-white font-bold shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-75 disabled:cursor-not-allowed"
                    style={{ minHeight: '56px' }}
                  >
                    {isInitiatingLogin ? (
                      <>
                        <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                        <span>{i18n.hero.cta.connecting}</span>
                      </>
                    ) : (
                      <>
                        <svg width="20" height="20" viewBox="0 0 18 18" fill="none">
                          <path d="M17.64 9.20443C17.64 8.56625 17.5827 7.95262 17.4764 7.36353H9V10.8449H13.8436C13.635 11.9699 13.0009 12.9231 12.0477 13.5613V15.8194H14.9564C16.6582 14.2526 17.64 11.9453 17.64 9.20443Z" fill="white" />
                          <path d="M8.99976 18C11.4298 18 13.467 17.1941 14.9561 15.8195L12.0475 13.5613C11.2416 14.1013 10.2107 14.4204 8.99976 14.4204C6.65567 14.4204 4.67158 12.8372 3.96385 10.71H0.957031V13.0418C2.43794 15.9831 5.48158 18 8.99976 18Z" fill="white" />
                          <path d="M3.96409 10.7098C3.78409 10.1698 3.68182 9.59301 3.68182 8.99983C3.68182 8.40665 3.78409 7.82983 3.96409 7.28983V4.95801H0.957273C0.347727 6.17301 0 7.54755 0 8.99983C0 10.4521 0.347727 11.8266 0.957273 13.0416L3.96409 10.7098Z" fill="white" />
                          <path d="M8.99976 3.57955C10.3211 3.57955 11.5075 4.03364 12.4402 4.92545L15.0216 2.34409C13.4629 0.891818 11.4257 0 8.99976 0C5.48158 0 2.43794 2.01682 0.957031 4.95818L3.96385 7.29C4.67158 5.16273 6.65567 3.57955 8.99976 3.57955Z" fill="white" />
                        </svg>
                        <span>{i18n.hero.cta.main}</span>
                        <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </button>

                  <p className="text-white/80 text-sm">{i18n.finalCta.benefits}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SEO Content */}
        <section className="px-4 py-12 md:py-16 bg-gradient-to-b from-white to-[#FAFAFF]">
          <div className="max-w-4xl mx-auto">
            <article className="prose prose-sm max-w-none">
              <h2 className="text-center mb-8 text-[#2D1B4E]" style={{ fontSize: 'clamp(1.5rem, 3vw, 2rem)', fontWeight: '700' }}>
                {i18n.seoContent.title}
              </h2>
              <div className="grid md:grid-cols-2 gap-8 text-[#64748B] leading-relaxed" style={{ fontSize: '0.9375rem' }}>
                {i18n.seoContent.sections.map((section, idx) => (
                  <div key={idx}>
                    <h3 className="text-[#2D1B4E] font-bold mb-3">{section.title}</h3>
                    <p dangerouslySetInnerHTML={renderHTML(section.content)} />
                  </div>
                ))}
              </div>
            </article>
          </div>
        </section>

        {/* Footer - SEO-rich */}
        <footer className="px-4 py-16 md:py-20 border-t-2 border-[#E8E4F3] bg-white" role="contentinfo">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-12 mb-12">
              {/* Brand */}
              <div className="md:col-span-2">
                <div className="flex items-center gap-2 mb-4">
                  <img src="/app-icon.png" alt="Healinglinh.life" className="w-10 h-10 rounded-xl object-cover" />
                  <span className="font-bold text-[#2D1B4E]" style={{ fontSize: '1.25rem' }}>Healinglinh.life</span>
                </div>
                <p className="text-[#64748B] mb-6 leading-relaxed" dangerouslySetInnerHTML={renderHTML(i18n.footer.brand.description)} />
                <div className="flex gap-3">
                  <a href="https://www.facebook.com/profile.php?id=61584278842354" target="_blank" rel="noopener noreferrer" className="w-11 h-11 rounded-xl bg-[#9D4EDD]/10 flex items-center justify-center hover:bg-[#9D4EDD] hover:text-white transition-all" aria-label="Facebook">
                    <Facebook className="w-5 h-5" />
                  </a>
                  {/* <a href="#instagram" className="w-11 h-11 rounded-xl bg-[#FF6B9D]/10 flex items-center justify-center hover:bg-[#FF6B9D] hover:text-white transition-all" aria-label="Instagram">
                    <span className="font-semibold">ig</span>
                  </a> */}
                  <a href="https://www.tiktok.com/@healinglinh6?_r=1&_t=ZS-93TndfibmEr" target="_blank" rel="noopener noreferrer" className="w-11 h-11 rounded-xl bg-[#06D6A0]/10 flex items-center justify-center hover:bg-[#06D6A0] hover:text-white transition-all" aria-label="TikTok">
                    <Music className="w-5 h-5" />
                  </a>
                </div>
              </div>

              {/* Product */}
              <div>
                <h4 className="font-bold text-[#2D1B4E] mb-4">{i18n.footer.product.title}</h4>
                <ul className="space-y-3 text-[#64748B]">
                  <li><a href="/app/biet-on" onClick={(e) => { e.preventDefault(); handleNavigateToApp('/biet-on') }} className="hover:text-[#9D4EDD] transition-colors cursor-pointer">{i18n.footer.product.journal}</a></li>
                  <li><a href="/app/tarot" onClick={(e) => { e.preventDefault(); handleNavigateToApp('/tarot') }} className="hover:text-[#9D4EDD] transition-colors cursor-pointer">{i18n.footer.product.tarot}</a></li>
                  <li><a onClick={() => handleNavigateToApp('/numerology')} className="hover:text-[#9D4EDD] transition-colors cursor-pointer">{i18n.footer.product.numerology}</a></li>
                  <li><a href="/app/cam-xuc" onClick={(e) => { e.preventDefault(); handleNavigateToApp('/cam-xuc') }} className="hover:text-[#9D4EDD] transition-colors cursor-pointer">{i18n.footer.product.emotions}</a></li>
                </ul>
              </div>
            </div>
            <div className="pt-8 border-t-2 border-[#E8E4F3] flex flex-col md:flex-row items-center justify-between gap-4">
              <p className="text-sm text-[#64748B]">{i18n.footer.copyright}</p>
              <div className="flex items-center gap-6 text-sm text-[#64748B]">
                <div className="flex items-center gap-4">
                  <a href={`/privacy?lang=${i18nInst.language}`} className="hover:text-[#9D4EDD] transition-colors">{i18n.footer.legal.privacy}</a>
                  <a href={`/terms?lang=${i18nInst.language}`} className="hover:text-[#9D4EDD] transition-colors">{i18n.footer.legal.terms}</a>
                  <a href={`/support?lang=${i18nInst.language}`} className="hover:text-[#9D4EDD] transition-colors">{i18n.footer.legal.support}</a>
                </div>
                <div className="flex items-center gap-4">
                  <span>{i18n.footer.madeWith}</span>
                  <Heart className="w-4 h-4 fill-[#FF6B9D] text-[#FF6B9D]" />
                  <span>{i18n.footer.vietnam}</span>
                </div>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
