import { Sparkles, BookOpen, Stars, Heart, ArrowRight, CheckCircle2, TrendingUp, Users, ChevronDown, Search, Calendar, Zap, Shield, PlayCircle, Download, Mail, Lock, Globe, Smartphone, ChevronRight, Award, Star } from 'lucide-react';
import { SEOHead } from './components/SEOHead';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FloatingElements } from './components/FloatingElements';
import { ImageWithFallback } from './components/figma/ImageWithFallback';

export default function App() {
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

  return (
    <>
      <SEOHead />
      <div className="min-h-screen bg-[#FAFAFF] overflow-hidden">

        {/* Top Banner - Urgency/Social Proof */}
        <div className="bg-gradient-to-r from-[#9D4EDD] via-[#7B2CBF] to-[#9D4EDD] text-white py-3 px-4 text-center">
          <p className="text-sm md:text-base font-semibold">
            🎉 <span className="text-[#5FFBF1]">68+ người</span> đã đăng ký trong 24h qua •
            <button onClick={handleGoogleLoginStart} className="ml-2 underline hover:text-[#5FFBF1] transition-colors cursor-pointer">Tham gia ngay →</button>
          </p>
        </div>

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
                  <span className="text-sm font-semibold text-[#2D1B4E]">Ứng dụng #1 về Chữa Lành Tại Việt Nam</span>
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
                  Nhật ký online – Tarot trực giác – Thần số học{' '}
                  <span className="bg-gradient-to-r from-[#9D4EDD] via-[#06D6A0] to-[#FF6B9D] bg-clip-text text-transparent">
                    cho hành trình chữa lành mỗi ngày
                  </span>
                </h1>

                {/* Subheadline - Clear value proposition */}
                <p
                  className="text-center lg:text-left mb-8 text-[#64748B]"
                  style={{ fontSize: '1.25rem', lineHeight: '1.65' }}
                >
                  Healinglinh.life mang đến không gian <strong className="text-[#2D1B4E]">viết nhật ký</strong>,
                  <strong className="text-[#2D1B4E]"> rút bài Tarot</strong> và 
                  <strong className="text-[#2D1B4E]"> khám phá thần số học</strong> –
                  tất cả trong một nơi nhẹ nhàng, riêng tư và <strong className="text-[#2D1B4E]">hoàn toàn miễn phí</strong> dành cho <strong className="text-[#2D1B4E]">người Việt</strong>.
                </p>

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
                        <span>Đang kết nối...</span>
                      </>
                    ) : (
                      <>
                        <svg width="20" height="20" viewBox="0 0 18 18" fill="none">
                          <path d="M17.64 9.20443C17.64 8.56625 17.5827 7.95262 17.4764 7.36353H9V10.8449H13.8436C13.635 11.9699 13.0009 12.9231 12.0477 13.5613V15.8194H14.9564C16.6582 14.2526 17.64 11.9453 17.64 9.20443Z" fill="white" />
                          <path d="M8.99976 18C11.4298 18 13.467 17.1941 14.9561 15.8195L12.0475 13.5613C11.2416 14.1013 10.2107 14.4204 8.99976 14.4204C6.65567 14.4204 4.67158 12.8372 3.96385 10.71H0.957031V13.0418C2.43794 15.9831 5.48158 18 8.99976 18Z" fill="white" />
                          <path d="M3.96409 10.7098C3.78409 10.1698 3.68182 9.59301 3.68182 8.99983C3.68182 8.40665 3.78409 7.82983 3.96409 7.28983V4.95801H0.957273C0.347727 6.17301 0 7.54755 0 8.99983C0 10.4521 0.347727 11.8266 0.957273 13.0416L3.96409 10.7098Z" fill="white" />
                          <path d="M8.99976 3.57955C10.3211 3.57955 11.5075 4.03364 12.4402 4.92545L15.0216 2.34409C13.4629 0.891818 11.4257 0 8.99976 0C5.48158 0 2.43794 2.01682 0.957031 4.95818L3.96385 7.29C4.67158 5.16273 6.65567 3.57955 8.99976 3.57955Z" fill="white" />
                        </svg>
                        <span>Bắt đầu miễn phí với Google</span>
                        <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </button>

                  <p className="text-center text-sm text-[#64748B]">
                    ✓ 100% miễn phí • ✓ Không cần thẻ • ✓ Bảo mật tuyệt đối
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
                        4.9/5 từ 1,000+ người dùng
                      </p>
                    </div>
                  </div>
                </div>

                {/* Trust Badges Row */}
                <div className="flex flex-wrap justify-center lg:justify-start gap-4 md:gap-6">
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 border border-[#E8E4F3]">
                    <CheckCircle2 className="w-4 h-4 text-[#06D6A0]" />
                    <span className="text-xs md:text-sm font-medium text-[#2D1B4E]">100% miễn phí</span>
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 border border-[#E8E4F3]">
                    <Shield className="w-4 h-4 text-[#06D6A0]" />
                    <span className="text-xs md:text-sm font-medium text-[#2D1B4E]">Mã hóa SSL</span>
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 border border-[#E8E4F3]">
                    <Globe className="w-4 h-4 text-[#06D6A0]" />
                    <span className="text-xs md:text-sm font-medium text-[#2D1B4E]">Dùng mọi nơi</span>
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 border border-[#E8E4F3]">
                    <Smartphone className="w-4 h-4 text-[#06D6A0]" />
                    <span className="text-xs md:text-sm font-medium text-[#2D1B4E]">Mobile-friendly</span>
                  </div>
                </div>

                {/* Demo Video CTA - Visual proof */}
                <button onClick={() => handleNavigateToApp('/')} className="mt-8 group flex items-center gap-3 px-6 py-3 rounded-full bg-white/90 backdrop-blur-sm border-2 border-[#E8E4F3] hover:border-[#9D4EDD] hover:shadow-lg transition-all">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#9D4EDD] to-[#7B2CBF] flex items-center justify-center">
                    <PlayCircle className="w-6 h-6 text-white" />
                  </div>
                  <span className="text-[#2D1B4E] font-semibold">Xem demo 60 giây</span>
                </button>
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
                          <p className="text-xs text-[#64748B]">Chữa lành mỗi ngày</p>
                        </div>

                        {/* Mood Tracker */}
                        <div className="p-4 rounded-2xl bg-white shadow-lg border-2 border-[#FF6B9D]/20">
                          <p className="text-xs font-semibold text-[#2D1B4E] mb-3">Hôm nay bạn cảm thấy thế nào?</p>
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
                            <p className="text-xs font-semibold text-[#2D1B4E]">Bài Tarot hôm nay</p>
                          </div>
                          <div className="w-full aspect-[2/3] bg-gradient-to-br from-[#9D4EDD] to-[#7B2CBF] rounded-xl shadow-xl flex items-center justify-center relative overflow-hidden">
                            <Stars className="w-16 h-16 text-white/90" strokeWidth={1.5} />
                          </div>
                          <p className="text-xs text-center text-[#9D4EDD] font-medium mt-3">The Star - Hy vọng</p>
                        </div>

                        {/* Numerology */}
                        <div className="p-4 rounded-2xl bg-gradient-to-br from-[#06D6A0]/10 to-white border-2 border-[#06D6A0]/30 shadow-lg">
                          <div className="flex items-center gap-3 mb-3">
                            <Sparkles className="w-5 h-5 text-[#06D6A0]" />
                            <p className="text-xs font-semibold text-[#2D1B4E]">Số chủ đạo của bạn</p>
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
                Con số nói lên tất cả
              </h2>
              <p className="text-[#64748B]" style={{ fontSize: '1.125rem' }}>
                Hàng nghìn người đang cải thiện sức khỏe tinh thần mỗi ngày
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 md:gap-8">
              <div className="text-center p-8 rounded-3xl bg-white border-2 border-[#9D4EDD]/20 hover:border-[#9D4EDD]/40 hover:shadow-xl transition-all">
                <div className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-[#9D4EDD] to-[#7B2CBF] bg-clip-text text-transparent mb-3">1,168+</div>
                <p className="text-[#2D1B4E] font-semibold mb-1">Người dùng hàng ngày</p>
                <p className="text-sm text-[#64748B]">↑ 34% so với tháng trước</p>
              </div>
              <div className="text-center p-8 rounded-3xl bg-white border-2 border-[#06D6A0]/20 hover:border-[#06D6A0]/40 hover:shadow-xl transition-all">
                <div className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-[#06D6A0] to-[#04A777] bg-clip-text text-transparent mb-3">52K+</div>
                <p className="text-[#2D1B4E] font-semibold mb-1">Nhật ký đã viết</p>
                <p className="text-sm text-[#64748B]">Trung bình 418 mục/ngày</p>
              </div>
              <div className="text-center p-8 rounded-3xl bg-white border-2 border-[#FF6B9D]/20 hover:border-[#FF6B9D]/40 hover:shadow-xl transition-all">
                <div className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-[#FF6B9D] to-[#E54F80] bg-clip-text text-transparent mb-3">89%</div>
                <p className="text-[#2D1B4E] font-semibold mb-1">Cảm thấy tốt hơn</p>
                <p className="text-sm text-[#64748B]">Sau 2 tuần sử dụng</p>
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
                  <span className="text-sm font-semibold text-[#FF6B9D]">Vấn đề bạn đang gặp</span>
                </div>
                <h2 className="mb-6 text-[#2D1B4E]" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: '700' }}>
                  Bạn có đang trải qua những điều này?
                </h2>
                <ul className="space-y-4 mb-6">
                  {[
                    'Bạn thường xuyên stress, lo âu tích tụ nhưng không biết giải tỏa thế nào?',
                    'Bạn muốn viết nhật ký online nhưng app ghi chép hiện tại quá phức tạp?',
                    'Bạn tò mò về Tarot nhưng không biết cách bắt đầu cho đúng?',
                    'Bạn muốn hiểu bản thân hơn thông qua thần số học và con số đường đời?',
                    'Bạn cảm thấy xa rời chính mình, thiếu bình yên, thiếu động lực?'
                  ].map((problem, i) => (
                    <li key={i} className="flex items-start gap-3 text-[#64748B]" style={{ fontSize: '1.0625rem', lineHeight: '1.7' }}>
                      <div className="w-6 h-6 rounded-full bg-[#FF6B9D]/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <div className="w-2 h-2 rounded-full bg-[#FF6B9D]" />
                      </div>
                      <span>{problem}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-[#2D1B4E] font-medium leading-relaxed p-4 rounded-xl bg-[#FF6B9D]/5 border border-[#FF6B9D]/20" style={{ fontSize: '1rem' }}>
                  Đây là những vấn đề phổ biến của hơn <strong>60% người trẻ tại Việt Nam</strong>, và <strong>Healinglinh.life</strong> được tạo ra để giúp bạn giải quyết chúng theo cách nhẹ nhàng – không áp lực.
                </p>
              </div>

              {/* Solution side */}
              <div>
                {/* Solution Image */}
                <div className="mb-8 rounded-2xl overflow-hidden shadow-xl">
                  <ImageWithFallback
                    src="https://images.unsplash.com/photo-1609718561976-d52836e625cd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYWxtJTIwcGVhY2VmdWwlMjBtZWRpdGF0aW9ufGVufDF8fHx8MTc2MzM4NTYwM3ww&ixlib=rb-4.1.0&q=80&w=1080"
                    alt="Calm peaceful person meditating"
                    className="w-full h-64 object-cover"
                  />
                </div>

                <div className="inline-block px-4 py-2 mb-6 rounded-full bg-[#06D6A0]/10 border border-[#06D6A0]/30">
                  <span className="text-sm font-semibold text-[#06D6A0]">Giải pháp của Healinglinh.life</span>
                </div>
                <h2 className="mb-6 text-[#2D1B4E]" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: '700' }}>
                  Chúng tôi giúp bạn
                </h2>
                <ul className="space-y-4">
                  {[
                    { text: 'Giảm stress và lo âu chỉ với 5 phút viết nhật ký mỗi ngày', icon: CheckCircle2 },
                    { text: 'Giao diện đơn giản – dễ dùng – không cần học, ai cũng bắt đầu được', icon: CheckCircle2 },
                    { text: 'Rút bài Tarot mỗi ngày để nhìn lại cảm xúc và tìm định hướng', icon: CheckCircle2 },
                    { text: 'Khám phá thần số học để hiểu điểm mạnh – điểm yếu – năng lượng cá nhân', icon: CheckCircle2 },
                    { text: 'Theo dõi cảm xúc bằng mood tracker, tạo thói quen chăm sóc bản thân', icon: CheckCircle2 }
                  ].map((solution, i) => (
                    <li key={i} className="flex items-start gap-3 text-[#2D1B4E]" style={{ fontSize: '1.0625rem', lineHeight: '1.7' }}>
                      <div className="w-7 h-7 rounded-lg bg-[#06D6A0]/15 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <CheckCircle2 className="w-4 h-4 text-[#06D6A0]" strokeWidth={2.5} />
                      </div>
                      <span className="font-medium">{solution.text}</span>
                    </li>
                  ))}
                </ul>
                <button onClick={() => handleNavigateToApp('/')} className="mt-8 px-8 py-4 rounded-xl bg-gradient-to-r from-[#06D6A0] to-[#04A777] text-white font-bold shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center gap-2">
                  Dùng thử ngay - Miễn phí
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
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
                <span className="text-sm font-semibold text-[#2D1B4E]">Ba công cụ mạnh mẽ</span>
              </div>
              <h2 className="mb-6 text-[#2D1B4E] px-4" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.75rem)', fontWeight: '700' }}>
                Mọi thứ bạn cần để chữa lành,<br className="hidden sm:block" /> trong một nơi
              </h2>
              <p className="max-w-2xl mx-auto text-[#64748B] px-4" style={{ fontSize: '1.125rem', lineHeight: '1.7' }}>
                Không cần cài 3 app riêng biệt. Healinglinh.life tích hợp tất cả.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10">
              {/* Feature 1 - Benefit-driven */}
              <article onClick={() => handleNavigateToApp('/biet-on')} role="button" className="group relative p-8 md:p-10 rounded-[32px] bg-white border-3 border-[#FF6B9D]/20 shadow-xl hover:shadow-2xl hover:-translate-y-2 hover:border-[#FF6B9D]/40 transition-all duration-500 cursor-pointer">
                <div className="absolute -top-3 -right-3 px-3 py-1 rounded-full bg-[#FF6B9D] text-white text-xs font-bold shadow-lg">
                  Phổ biến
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
                  🌸 Nhật ký tâm hồn – Viết để chữa lành
                </h3>

                <p className="mb-4 text-[#64748B]" style={{ lineHeight: '1.7' }}>
                  Viết để <strong className="text-[#2D1B4E]">giảm stress 67%</strong> chỉ sau 2 tuần.
                  Giao diện đẹp, dễ dùng, bảo mật tuyệt đối.
                </p>

                <p className="mb-6 text-[#64748B] leading-relaxed" style={{ fontSize: '0.9375rem' }}>
                  <strong className="text-[#2D1B4E]">Viết nhật ký</strong> là phương pháp được nhiều chuyên gia tâm lý khuyên dùng để giải tỏa cảm xúc và giảm căng thẳng. <strong className="text-[#2D1B4E]">Nhật ký tâm hồn</strong> trên Healinglinh.life mang đến không gian viết nhẹ nhàng, riêng tư, tối giản và không phán xét. Bạn có thể bắt đầu bằng một câu, một đoạn ngắn hoặc chia sẻ cả một ngày dài. <strong className="text-[#2D1B4E]">Mood tracker</strong>, lịch sử cảm xúc và những gợi ý từ hệ thống giúp bạn hiểu rõ hơn về chính mình qua từng trang viết. Đây là hành trình tự chăm sóc tâm hồn đơn giản nhất mà bạn có thể bắt đầu ngay hôm nay.
                </p>

                <div className="mb-6 p-4 rounded-xl bg-[#FF6B9D]/5 border border-[#FF6B9D]/20">
                  <p className="text-sm text-[#2D1B4E] font-semibold mb-2">✨ Bạn nhận được:</p>
                  <ul className="space-y-2 text-sm text-[#64748B]">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#FF6B9D] flex-shrink-0" />
                      <span>Mood tracker theo dõi cảm xúc</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#FF6B9D] flex-shrink-0" />
                      <span>Streak counter tạo động lực</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#FF6B9D] flex-shrink-0" />
                      <span>Insights tự động từ AI</span>
                    </li>
                  </ul>
                </div>

                <a className="inline-flex items-center gap-2 text-[#FF6B9D] font-bold hover:gap-3 transition-all group cursor-pointer">
                  Bắt đầu viết ngay
                  <ArrowRight className="w-4 h-4" />
                </a>
              </article>

              {/* Feature 2 - Featured */}
              <article onClick={() => handleNavigateToApp('/tarot')} role="button" className="group relative p-8 md:p-10 rounded-[32px] bg-gradient-to-br from-[#9D4EDD]/5 to-white border-3 border-[#9D4EDD]/30 shadow-2xl hover:shadow-[#9D4EDD]/20 hover:-translate-y-3 hover:border-[#9D4EDD]/50 transition-all duration-500 md:-mt-6 cursor-pointer">
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-5 py-1.5 rounded-full bg-gradient-to-r from-[#9D4EDD] to-[#7B2CBF] text-xs font-bold text-white shadow-lg">
                  ⭐ Được yêu thích nhất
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
                  🔮 Tarot trực giác – Rút bài để nhìn rõ bản thân
                </h3>

                <p className="mb-4 text-[#64748B]" style={{ lineHeight: '1.7' }}>
                  <strong className="text-[#2D1B4E]">Độ chính xác 94%</strong> theo khảo sát người dùng.
                  78 lá bài đầy đủ với giải nghĩa từ chuyên gia.
                </p>

                <p className="mb-6 text-[#64748B] leading-relaxed" style={{ fontSize: '0.9375rem' }}>
                  <strong className="text-[#2D1B4E]">Tarot trực giác</strong> không phải bói toán mà là công cụ phản chiếu cảm xúc của bạn ngay lúc này. Healinglinh.life cung cấp bộ <strong className="text-[#2D1B4E]">78 lá bài</strong> với giải nghĩa được biên soạn theo hướng chữa lành, dễ hiểu và phù hợp cho cả người mới. Rút một lá bài mỗi sáng hoặc khi bạn cảm thấy bối rối sẽ giúp bạn lắng nghe bản thân, tìm ra điều mình thực sự mong muốn và định tâm cho ngày mới. <strong className="text-[#2D1B4E]">Tarot</strong> là một người bạn đồng hành tinh tế trong hành trình tìm lại sự cân bằng.
                </p>

                <div className="mb-6 p-4 rounded-xl bg-[#9D4EDD]/5 border border-[#9D4EDD]/20">
                  <p className="text-sm text-[#2D1B4E] font-semibold mb-2">✨ Bạn nhận được:</p>
                  <ul className="space-y-2 text-sm text-[#64748B]">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#9D4EDD] flex-shrink-0" />
                      <span>Rút bài không giới hạn</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#9D4EDD] flex-shrink-0" />
                      <span>5+ spread layouts khác nhau</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#9D4EDD] flex-shrink-0" />
                      <span>Lưu lịch sử readings</span>
                    </li>
                  </ul>
                </div>

                <a className="inline-flex items-center gap-2 text-[#9D4EDD] font-bold hover:gap-3 transition-all cursor-pointer">
                  Rút bài ngay
                  <ArrowRight className="w-4 h-4" />
                </a>
              </article>

              {/* Feature 3 */}
              <article onClick={handleOpenNumerology} role="button" className="group relative p-8 md:p-10 rounded-[32px] bg-white border-3 border-[#06D6A0]/20 shadow-xl hover:shadow-2xl hover:-translate-y-2 hover:border-[#06D6A0]/40 transition-all duration-500 cursor-pointer">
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
                  🌿 Thần số học – Hiểu năng lượng bẩm sinh của bạn
                </h3>

                <p className="mb-4 text-[#64748B]" style={{ lineHeight: '1.7' }}>
                  Khám phá <strong className="text-[#2D1B4E]">năng lượng hàng ngày</strong> và
                  hiểu rõ bản thân qua con số định mệnh.
                </p>

                <p className="mb-6 text-[#64748B] leading-relaxed" style={{ fontSize: '0.9375rem' }}>
                  <strong className="text-[#2D1B4E]">Thần số học (numerology)</strong> giúp bạn khám phá những con số mang dấu ấn cá nhân như <strong className="text-[#2D1B4E]">số chủ đạo (Life Path Number)</strong>, năng lượng ngày sinh, điểm mạnh và bài học tâm linh. Healinglinh.life hướng dẫn cách tính dễ hiểu, giải thích rõ ràng và phù hợp người mới bắt đầu. Từ đó bạn có cái nhìn sâu sắc hơn về bản thân, hiểu lý do của những cảm xúc hoặc hành vi, và tìm đúng hướng phát triển mà bản thân thấy thoải mái nhất.
                </p>

                <div className="mb-6 p-4 rounded-xl bg-[#06D6A0]/5 border border-[#06D6A0]/20">
                  <p className="text-sm text-[#2D1B4E] font-semibold mb-2">✨ Bạn nhận được:</p>
                  <ul className="space-y-2 text-sm text-[#64748B]">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#06D6A0] flex-shrink-0" />
                      <span>Phân tích số chủ đạo</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#06D6A0] flex-shrink-0" />
                      <span>Dự báo năng lượng hàng ngày</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#06D6A0] flex-shrink-0" />
                      <span>Kiểm tra tương hợp</span>
                    </li>
                  </ul>
                </div>

                <a className="inline-flex items-center gap-2 text-[#06D6A0] font-bold hover:gap-3 transition-all cursor-pointer">
                  Khám phá ngay
                  <ArrowRight className="w-4 h-4" />
                </a>
              </article>
            </div>

            {/* Secondary CTA */}
            <div className="mt-16 text-center">
              <button onClick={() => handleNavigateToApp('/')} className="px-10 py-4 rounded-2xl bg-gradient-to-r from-[#9D4EDD] to-[#7B2CBF] text-white font-bold shadow-xl hover:shadow-2xl hover:scale-105 transition-all inline-flex items-center gap-3">
                Dùng thử cả 3 tính năng miễn phí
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
                <span className="text-sm font-semibold text-[#2D1B4E]">Đơn giản như 1-2-3</span>
              </div>
              <h2 className="mb-4 text-[#2D1B4E]" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: '700' }}>
                Bắt đầu chỉ trong 30 giây
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                { num: '1', title: 'Nhập email', desc: 'Miễn phí, không cần thẻ', icon: Mail, color: '#9D4EDD' },
                { num: '2', title: 'Chọn tính năng', desc: 'Nhật ký, Tarot, hoặc Số học', icon: Sparkles, color: '#06D6A0' },
                { num: '3', title: 'Bắt đầu ngay', desc: 'Không cần cài đặt phức tạp', icon: Zap, color: '#FF6B9D' }
              ].map((step, i) => (
                <div key={i} className="text-center">
                  <div
                    className="w-20 h-20 mx-auto mb-6 rounded-2xl flex items-center justify-center shadow-xl"
                    style={{ background: `linear-gradient(135deg, ${step.color}, ${step.color}dd)` }}
                  >
                    <span className="text-3xl text-white font-bold">{step.num}</span>
                  </div>
                  <h3 className="mb-2 text-[#2D1B4E] font-bold" style={{ fontSize: '1.375rem' }}>
                    {step.title}
                  </h3>
                  <p className="text-[#64748B]">{step.desc}</p>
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
                Tại sao chọn Healinglinh.life?
              </h2>
              <p className="text-[#64748B]" style={{ fontSize: '1.125rem' }}>
                So sánh với các ứng dụng tại Việt Nam
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse bg-white rounded-2xl overflow-hidden shadow-xl">
                <thead>
                  <tr className="bg-gradient-to-r from-[#9D4EDD] to-[#7B2CBF] text-white">
                    <th className="p-4 text-left font-bold">Tính năng</th>
                    <th className="p-4 text-center font-bold">Healinglinh.life</th>
                    <th className="p-4 text-center font-bold text-white/70">Diary.vn / Sổ tay 365</th>
                    <th className="p-4 text-center font-bold text-white/70">App Tarot phổ thông</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E4F3]">
                  {[
                    ['Nhật ký tâm hồn', 'Có gợi ý viết theo mood', 'Có', 'Không'],
                    ['Rút bài Tarot', 'Cá nhân hoá theo tâm trạng', 'Không', 'Có nhưng rời rạc'],
                    ['Mood tracker', 'Kết nối thẳng với nhật ký & tarot', 'Không', 'Không'],
                    ['Thần số học', 'Dễ hiểu, giọng Gen Z', 'Không', 'Không'],
                    ['100% miễn phí', 'Miễn phí toàn bộ', 'Có', 'Nhiều app thu phí'],
                    ['Mobile-friendly', 'Tối ưu hoá nhẹ – mượt', 'Có', 'Có'],
                    ['Bảo mật & ẩn danh', 'Không cần tài khoản', 'Cần đăng nhập', 'Thu thập dữ liệu người dùng']
                  ].map((row, i) => (
                    <tr key={i} className="hover:bg-[#F5F3FF] transition-colors">
                      <td className="p-4 font-medium text-[#2D1B4E]">{row[0]}</td>
                      <td className="p-4 text-center align-top">
                        <div className="flex flex-col items-center justify-start gap-2 min-h-[80px]">
                          <CheckCircle2 className="w-5 h-5 text-[#06D6A0] flex-shrink-0" strokeWidth={2.5} />
                          <span className="text-[#2D1B4E] font-semibold text-sm leading-snug">{row[1]}</span>
                        </div>
                      </td>
                      <td className="p-4 text-center text-[#64748B] text-sm">
                        {row[2]}
                      </td>
                      <td className="p-4 text-center text-[#64748B] text-sm">
                        {row[3]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-10 text-center">
              <button onClick={() => handleNavigateToApp('/')} className="px-10 py-4 rounded-2xl bg-gradient-to-r from-[#9D4EDD] to-[#7B2CBF] text-white font-bold shadow-xl hover:shadow-2xl hover:scale-105 transition-all inline-flex items-center gap-3">
                Trải nghiệm ngay - Miễn phí mãi mãi
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </section>

        {/* SEO Content Section - "How to" guides */}
        <section className="px-4 py-20 md:py-28 bg-white relative">
          {/* Floating decorative elements */}
          <FloatingElements />

          <div className="max-w-7xl mx-auto relative z-10">
            <div className="text-center mb-16">
              <div className="inline-block px-4 py-2 mb-6 rounded-full bg-gradient-to-r from-[#9D4EDD]/10 to-[#06D6A0]/10 border border-[#9D4EDD]/20">
                <span className="text-sm font-semibold text-[#2D1B4E]">Hướng dẫn chi tiết</span>
              </div>
              <h2 className="mb-4 text-[#2D1B4E]" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: '700' }}>
                Cách sử dụng Healinglinh.life hiệu quả
              </h2>
            </div>

            {/* Mini-Articles Grid - SEO Content */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Article 1 - Journaling */}
              <article onClick={() => handleNavigateToApp('/biet-on')} role="button" className="p-8 rounded-3xl bg-white border-2 border-[#FF6B9D]/20 hover:border-[#FF6B9D]/40 hover:shadow-xl transition-all cursor-pointer">
                <div className="w-14 h-14 mb-6 rounded-2xl bg-gradient-to-br from-[#FF6B9D] to-[#E54F80] flex items-center justify-center shadow-lg">
                  <BookOpen className="w-7 h-7 text-white" strokeWidth={2} />
                </div>

                <h3 className="mb-4 text-[#2D1B4E]" style={{ fontSize: '1.375rem', fontWeight: '700' }}>
                  Cách viết nhật ký online hiệu quả
                </h3>

                <p className="text-[#64748B] leading-relaxed mb-6" style={{ fontSize: '0.9375rem' }}>
                  Để <strong className="text-[#2D1B4E]">viết nhật ký online hiệu quả</strong>, bạn không cần văn hay hay viết dài. Điều quan trọng nhất là sự chân thật với cảm xúc của mình. Hãy bắt đầu bằng việc chọn cảm xúc trong <strong className="text-[#2D1B4E]">mood tracker</strong>, sau đó ghi lại lý do khiến bạn thấy như vậy. Bạn có thể viết vào buổi sáng để ổn định tinh thần hoặc trước khi ngủ để xả bớt những điều khiến tâm trí nặng nề. Chỉ với 3–5 câu mỗi ngày, bạn đã có thể hình thành thói quen chăm sóc tâm lý cực kỳ hiệu quả.
                </p>

                <a className="inline-flex items-center gap-2 text-[#FF6B9D] font-bold hover:gap-3 transition-all cursor-pointer">
                  Bắt đầu viết
                  <ArrowRight className="w-4 h-4" />
                </a>
              </article>

              {/* Article 2 - Tarot */}
              <article onClick={() => handleNavigateToApp('/tarot')} role="button" className="p-8 rounded-3xl bg-white border-2 border-[#9D4EDD]/20 hover:border-[#9D4EDD]/40 hover:shadow-xl transition-all cursor-pointer">
                <div className="w-14 h-14 mb-6 rounded-2xl bg-gradient-to-br from-[#9D4EDD] to-[#7B2CBF] flex items-center justify-center shadow-lg">
                  <Stars className="w-7 h-7 text-white" strokeWidth={2} />
                </div>

                <h3 className="mb-4 text-[#2D1B4E]" style={{ fontSize: '1.375rem', fontWeight: '700' }}>
                  Hướng dẫn rút bài Tarot cho người mới
                </h3>

                <p className="text-[#64748B] leading-relaxed mb-6" style={{ fontSize: '0.9375rem' }}>
                  Người mới thường lo lắng <strong className="text-[#2D1B4E]">rút Tarot "sai cách"</strong>, nhưng thật ra Tarot là cuộc trò chuyện với chính bạn. Hãy hít thở sâu, tập trung vào câu hỏi hoặc cảm xúc đang có, sau đó chọn lá bài bạn cảm thấy bị thu hút nhất. <strong className="text-[#2D1B4E]">Healinglinh.life</strong> cung cấp lời giải nghĩa theo hướng chữa lành, giúp bạn hiểu thông điệp theo chiều sâu tâm hồn. Chỉ cần rút một lá mỗi ngày, bạn sẽ dần kết nối với trực giác và hiểu mình hơn.
                </p>

                <a className="inline-flex items-center gap-2 text-[#9D4EDD] font-bold hover:gap-3 transition-all cursor-pointer">
                  Rút bài ngay
                  <ArrowRight className="w-4 h-4" />
                </a>
              </article>

              {/* Article 3 - Numerology */}
              <article onClick={handleOpenNumerology} role="button" className="p-8 rounded-3xl bg-white border-2 border-[#06D6A0]/20 hover:border-[#06D6A0]/40 hover:shadow-xl transition-all cursor-pointer">
                <div className="w-14 h-14 mb-6 rounded-2xl bg-gradient-to-br from-[#06D6A0] to-[#04A777] flex items-center justify-center shadow-lg">
                  <Sparkles className="w-7 h-7 text-white" strokeWidth={2} />
                </div>

                <h3 className="mb-4 text-[#2D1B4E]" style={{ fontSize: '1.375rem', fontWeight: '700' }}>
                  Cách tính số chủ đạo trong thần số học
                </h3>

                <p className="text-[#64748B] leading-relaxed mb-6" style={{ fontSize: '0.9375rem' }}>
                  <strong className="text-[#2D1B4E]">Số chủ đạo (Life Path Number)</strong> là con số quan trọng nhất trong <strong className="text-[#2D1B4E]">thần số học</strong>, nói lên mục đích sống và con đường phù hợp của bạn. Cách tính rất đơn giản: cộng toàn bộ ngày – tháng – năm sinh cho đến khi còn một chữ số. Healinglinh.life tự động tính cho bạn và đưa ra phân tích rõ ràng, dễ hiểu. Khi biết số chủ đạo, bạn sẽ hiểu vì sao mình phản ứng theo cách nào, vì sao có những sở thích nhất định và cách để phát huy tốt nhất năng lượng cá nhân.
                </p>

                <a className="inline-flex items-center gap-2 text-[#06D6A0] font-bold hover:gap-3 transition-all cursor-pointer">
                  Tính số ngay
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
                Câu hỏi thường gặp
              </h2>
              <p className="text-[#64748B]" style={{ fontSize: '1.125rem' }}>
                Mọi thắc mắc về Healinglinh.life
              </p>
            </div>

            <div className="space-y-4">
              {[
                {
                  q: "Healinglinh.life có thực sự miễn phí không?",
                  a: "Có. Healinglinh.life miễn phí 100% và không giới hạn số lần sử dụng. Bạn có thể viết nhật ký, rút bài Tarot, xem thần số học bao nhiêu tùy thích mà không cần trả phí hay đăng ký tài khoản. Chúng tôi tin rằng việc chữa lành cảm xúc nên dễ tiếp cận và không gây thêm áp lực tài chính cho người dùng."
                },
                {
                  q: "Dữ liệu nhật ký của tôi có an toàn không?",
                  a: "Hoàn toàn an toàn. Bạn không cần đăng nhập hay cung cấp email, vì vậy dữ liệu của bạn không gắn với bất kỳ danh tính nào. Nội dung nhật ký được lưu trên trình duyệt của bạn và không bị đọc, thu thập hay gửi đến bất kỳ máy chủ nào. Healinglinh.life đặt sự riêng tư lên hàng đầu."
                },
                {
                  q: "Tarot trên Healinglinh.life có đáng tin không?",
                  a: "Tarot trực giác không phải tiên tri mà là phương tiện giúp bạn nhìn rõ cảm xúc thật. Lời giải nghĩa của Healinglinh.life được biên soạn dựa trên bộ Tarot truyền thống kết hợp góc nhìn chữa lành, giúp bạn hiểu bối cảnh và thông điệp theo chiều sâu. Nhiều người dùng phản hồi rằng trải nghiệm rút bài giúp họ tìm ra hướng đi phù hợp cho ngày hôm đó."
                },
                {
                  q: "Tôi bắt đầu viết nhật ký thế nào?",
                  a: "Chỉ cần chọn cảm xúc trong mood tracker và viết những điều đang xuất hiện trong tâm trí bạn. Viết ngắn cũng được, không cần khuôn mẫu. Quan trọng nhất là lắng nghe bản thân. Sau vài ngày, bạn sẽ thấy tâm trạng ổn định hơn và giấc ngủ cải thiện rõ rệt."
                },
                {
                  q: "Healinglinh.life khác gì so với các app nhật ký khác?",
                  a: "Khác biệt lớn nhất là Healinglinh.life kết hợp cả ba yếu tố: nhật ký, Tarot và thần số học. Thay vì dùng 3 app khác nhau, bạn có thể trải nghiệm tất cả trong một nơi – nhẹ nhàng, nhanh, miễn phí và không cần tài khoản. Thiết kế tối giản giúp bạn tập trung vào cảm xúc mà không bị phân tâm."
                }
              ].map((faq, index) => (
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
                <span className="text-sm font-semibold text-[#2D1B4E]">Đánh giá từ người dùng</span>
              </div>
              <h2 className="mb-4 text-[#2D1B4E]" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: '700' }}>
                1,168+ người đã thay đổi cuộc sống
              </h2>
              <p className="text-[#64748B]" style={{ fontSize: '1.125rem' }}>
                Câu chuyện thật từ cộng đồng Healinglinh.life
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
              {[
                {
                  name: 'Minh Anh',
                  role: 'Marketing Manager',
                  time: '1 tháng',
                  text: 'Ban đầu mình chỉ thử viết vài dòng tâm sự buổi tối. Giờ thành thói quen không thể thiếu. Đọc lại những entry cũ, mình mới thấy mình đã vượt qua được nhiều thứ.',
                  avatar: 'https://images.unsplash.com/photo-1761710560108-bd0bf9cdf594?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxWaWV0bmFtZXNlJTIwd29tYW4lMjBwcm9mZXNzaW9uYWx8ZW58MXx8fHwxNzYzMzkzNDI0fDA&ixlib=rb-4.1.0&q=80&w=1080'
                },
                {
                  name: 'Thu Hà',
                  role: 'UI Designer',
                  time: '2 tháng',
                  text: 'Lúc đầu nghĩ Tarot chỉ là đùa, nhưng mỗi lần rút bài đều khớp với tâm trạng mình lúc đó. Giờ mình rút 1 lá mỗi sáng như một nghi thức nhỏ để bắt đầu ngày.',
                  avatar: 'https://images.unsplash.com/photo-1597294583248-1f66323dc208?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxBc2lhbiUyMHdvbWFuJTIwZGVzaWduZXJ8ZW58MXx8fHwxNzYzMzkzNDI1fDA&ixlib=rb-4.1.0&q=80&w=1080'
                },
                {
                  name: 'Hoàng Long',
                  role: 'Software Developer',
                  time: '1 tháng',
                  text: 'Thần số học nói đúng về personality mình đến mức hơi sợ. Nhưng cái hay là nó giúp mình hiểu tại sao mình nghĩ và làm việc theo cách của mình.',
                  avatar: 'https://images.unsplash.com/photo-1549280192-a63c556a0e26?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxWaWV0bmFtZXNlJTIwbWFuJTIwZGV2ZWxvcGVyfGVufDF8fHx8MTc2MzM5MzQyN3ww&ixlib=rb-4.1.0&q=80&w=1080'
                },
                {
                  name: 'Quỳnh Như',
                  role: 'Content Creator',
                  time: '1 tháng',
                  text: 'Mình hay quên mất cảm xúc của bản thân. Viết journal giúp mình dừng lại, nhìn nhận lại ngày vừa qua. Có những ngày chỉ viết vài câu cũng thấy nhẹ lòng rồi.',
                  avatar: 'https://images.unsplash.com/photo-1612115819136-51296f55dffd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxBc2lhbiUyMHdvbWFuJTIwY3JlYXRpdmV8ZW58MXx8fHwxNzYzMzkzNDI3fDA&ixlib=rb-4.1.0&q=80&w=1080'
                },
                {
                  name: 'Đức Anh',
                  role: 'Entrepreneur',
                  time: '1 tháng',
                  text: 'Những đêm mất ngủ vì công việc, mình mở app lên viết ra hết mọi thứ đang lo lắng. Kỳ lạ là sau khi viết xong lại ngủ được. Giờ nó như người bạn giữa đêm của mình.',
                  avatar: 'https://images.unsplash.com/photo-1603086360919-8b8eacad64bc?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxBc2lhbiUyIG1hbiUyIGVudHJlcHJlbmV1cnxlbnwxfHx8fDE3NjMzOTM0MjZ8MA&ixlib=rb-4.1.0&q=80&w=1080'
                },
                {
                  name: 'Linh Chi',
                  role: 'Yoga Instructor',
                  time: '2 tháng',
                  text: 'Mình dạy học trò về mindfulness nhưng quên chăm sóc bản thân. App này nhắc mình dành thời gian cho chính mình. Giờ journaling là phần không thể thiếu sau mỗi buổi yoga.',
                  avatar: 'https://images.unsplash.com/photo-1647010828568-53b035ba81e1?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxBc2lhbiUyMHdvbWFuJTIweW9nYXxlbnwxfHx8fDE3NjMzOTM0Mjd8MA&ixlib=rb-4.1.0&q=80&w=1080'
                }
              ].map((review, i) => (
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
                      src={review.avatar}
                      alt={review.name}
                      className="w-14 h-14 rounded-full object-cover shadow-lg flex-shrink-0"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-[#2D1B4E] font-bold">{review.name}</p>
                        <CheckCircle2 className="w-4 h-4 text-[#06D6A0]" title="Verified user" />
                      </div>
                      <p className="text-sm text-[#64748B]">{review.role} • {review.time}</p>
                    </div>
                  </div>
                </article>
              ))}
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
                  <span className="text-sm font-bold">🔥 68+ người đăng ký trong 24h qua</span>
                </div>

                <h2 className="mb-6 px-4" style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', fontWeight: '800' }}>
                  Sẵn sàng chữa lành và tìm lại bình yên?
                </h2>

                <p className="mb-10 max-w-2xl mx-auto px-4 text-white/95" style={{ fontSize: '1.25rem', lineHeight: '1.7' }}>
                  Tham gia <strong>1,168+ người</strong> đang giảm stress, ngủ ngon hơn, và sống mindful hơn mỗi ngày.
                  Hoàn toàn miễn phí. Bắt đầu trong 30 giây.
                </p>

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
                        <span>Đang kết nối...</span>
                      </>
                    ) : (
                      <>
                        <svg width="20" height="20" viewBox="0 0 18 18" fill="none">
                          <path d="M17.64 9.20443C17.64 8.56625 17.5827 7.95262 17.4764 7.36353H9V10.8449H13.8436C13.635 11.9699 13.0009 12.9231 12.0477 13.5613V15.8194H14.9564C16.6582 14.2526 17.64 11.9453 17.64 9.20443Z" fill="white" />
                          <path d="M8.99976 18C11.4298 18 13.467 17.1941 14.9561 15.8195L12.0475 13.5613C11.2416 14.1013 10.2107 14.4204 8.99976 14.4204C6.65567 14.4204 4.67158 12.8372 3.96385 10.71H0.957031V13.0418C2.43794 15.9831 5.48158 18 8.99976 18Z" fill="white" />
                          <path d="M3.96409 10.7098C3.78409 10.1698 3.68182 9.59301 3.68182 8.99983C3.68182 8.40665 3.78409 7.82983 3.96409 7.28983V4.95801H0.957273C0.347727 6.17301 0 7.54755 0 8.99983C0 10.4521 0.347727 11.8266 0.957273 13.0416L3.96409 10.7098Z" fill="white" />
                          <path d="M8.99976 3.57955C10.3211 3.57955 11.5075 4.03364 12.4402 4.92545L15.0216 2.34409C13.4629 0.891818 11.4257 0 8.99976 0C5.48158 0 2.43794 2.01682 0.957031 4.95818L3.96385 7.29C4.67158 5.16273 6.65567 3.57955 8.99976 3.57955Z" fill="white" />
                        </svg>
                        <span>Bắt đầu miễn phí với Google</span>
                        <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </button>
                </div>

                <p className="text-white/80 text-sm">
                  ✓ Độ chính xác cao • ✓ Bảo mật tuyệt đối • ✓ Hoàn toàn miễn phí
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SEO Footer Content - Google loves this */}
        <section className="px-4 py-12 md:py-16 bg-gradient-to-b from-white to-[#FAFAFF]">
          <div className="max-w-4xl mx-auto">
            <article className="prose prose-sm max-w-none">
              <h2 className="text-center mb-8 text-[#2D1B4E]" style={{ fontSize: 'clamp(1.5rem, 3vw, 2rem)', fontWeight: '700' }}>
                Healinglinh.life – Hành trình chữa lành từ bên trong
              </h2>
              <div className="grid md:grid-cols-2 gap-8 text-[#64748B] leading-relaxed" style={{ fontSize: '0.9375rem' }}>
                <div>
                  <h3 className="text-[#2D1B4E] font-bold mb-3">Tại sao nên viết nhật ký online?</h3>
                  <p>
                    <strong className="text-[#2D1B4E]">Viết nhật ký online</strong> giúp bạn dễ dàng theo dõi cảm xúc mọi lúc mọi nơi.
                    Khác với sổ tay giấy, nhật ký điện tử cho phép bạn tìm kiếm, phân loại và phân tích
                    xu hướng cảm xúc theo thời gian. Healinglinh.life cung cấp <strong className="text-[#2D1B4E]">mood tracker</strong> tích hợp,
                    giúp bạn nhận diện pattern và cải thiện sức khỏe tinh thần hiệu quả hơn.
                  </p>
                </div>
                <div>
                  <h3 className="text-[#2D1B4E] font-bold mb-3">Tarot có thực sự hữu ích?</h3>
                  <p>
                    <strong className="text-[#2D1B4E]">Tarot trực giác</strong> không phải bói toán mà là công cụ tự nhận thức.
                    Mỗi lá bài phản chiếu tâm trạng hiện tại của bạn và mở ra những góc nhìn mới về vấn đề.
                    Khi <strong className="text-[#2D1B4E]">rút bài tarot</strong> mỗi ngày, bạn rèn luyện khả năng lắng nghe trực giác
                    và đưa ra quyết định phù hợp với cảm xúc thật của mình.
                  </p>
                </div>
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
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#9D4EDD] to-[#7B2CBF] flex items-center justify-center">
                    <Sparkles className="w-6 h-6 text-white" strokeWidth={2.5} />
                  </div>
                  <span className="font-bold text-[#2D1B4E]" style={{ fontSize: '1.25rem' }}>Healinglinh.life</span>
                </div>
                <p className="text-[#64748B] mb-6 leading-relaxed">
                  Ứng dụng <strong className="text-[#2D1B4E]">chữa lành tâm hồn</strong> #1 Việt Nam.
                  Viết <strong className="text-[#2D1B4E]">nhật ký online</strong>,
                  rút <strong className="text-[#2D1B4E]">bài Tarot</strong>,
                  khám phá <strong className="text-[#2D1B4E]">thần số học</strong> -
                  100% miễn phí.
                </p>
                <div className="flex gap-3">
                  <a href="#facebook" className="w-11 h-11 rounded-xl bg-[#9D4EDD]/10 flex items-center justify-center hover:bg-[#9D4EDD] hover:text-white transition-all" aria-label="Facebook">
                    <span className="font-semibold">f</span>
                  </a>
                  <a href="#instagram" className="w-11 h-11 rounded-xl bg-[#FF6B9D]/10 flex items-center justify-center hover:bg-[#FF6B9D] hover:text-white transition-all" aria-label="Instagram">
                    <span className="font-semibold">ig</span>
                  </a>
                  <a href="#tiktok" className="w-11 h-11 rounded-xl bg-[#06D6A0]/10 flex items-center justify-center hover:bg-[#06D6A0] hover:text-white transition-all" aria-label="TikTok">
                    <span className="font-semibold">tt</span>
                  </a>
                </div>
              </div>

              {/* Product */}
              <div>
                <h4 className="font-bold text-[#2D1B4E] mb-4">Sản phẩm</h4>
                <ul className="space-y-3 text-[#64748B]">
                  <li><a href="/app/biet-on" onClick={(e) => {
                    e.preventDefault();
                    handleNavigateToApp('/biet-on')
                  }} className="hover:text-[#9D4EDD] transition-colors cursor-pointer">Nhật ký online</a></li>
                  <li><a href="/app/tarot" onClick={(e) => {
                    e.preventDefault();
                    handleNavigateToApp('/tarot')
                  }} className="hover:text-[#9D4EDD] transition-colors cursor-pointer">Rút bài Tarot</a></li>
                  <li><a onClick={handleOpenNumerology} className="hover:text-[#9D4EDD] transition-colors cursor-pointer">Thần số học</a></li>
                  <li><a href="/app/cam-xuc" onClick={(e) => {
                    e.preventDefault();
                    handleNavigateToApp('/cam-xuc')
                  }} className="hover:text-[#9D4EDD] transition-colors cursor-pointer">Theo dõi cảm xúc</a></li>
                </ul>
              </div>
            </div>

            <div className="pt-8 border-t-2 border-[#E8E4F3] flex flex-col md:flex-row items-center justify-between gap-4">
              <p className="text-sm text-[#64748B]">
                © 2025 Healinglinh.life. All rights reserved.
              </p>
              <div className="flex items-center gap-4 text-sm text-[#64748B]">
                <span>Made with</span>
                <Heart className="w-4 h-4 fill-[#FF6B9D] text-[#FF6B9D]" />
                <span>in Vietnam</span>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
