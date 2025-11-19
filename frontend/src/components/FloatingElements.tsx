import { Stars, Sparkles, Heart } from 'lucide-react';

// CSS animations via inline style tag
const animationStyles = `
  @keyframes float {
    0%, 100% { transform: translateY(0px) translateX(0px) rotate(0deg); }
    50% { transform: translateY(-20px) translateX(10px) rotate(5deg); }
  }
  
  @keyframes sparkle {
    0%, 100% { opacity: 0.3; transform: scale(1); }
    50% { opacity: 0.7; transform: scale(1.3); }
  }
  
  .float-1 { animation: float 4s ease-in-out infinite; }
  .float-2 { animation: float 5.5s ease-in-out infinite 0.75s; }
  .float-3 { animation: float 6s ease-in-out infinite 1.25s; }
  .float-4 { animation: float 5s ease-in-out infinite 1.5s; }
  
  .sparkle-1 { animation: sparkle 2s ease-in-out infinite; }
  .sparkle-2 { animation: sparkle 2.3s ease-in-out infinite 0.3s; }
  .sparkle-3 { animation: sparkle 2.5s ease-in-out infinite 0.6s; }
  .sparkle-4 { animation: sparkle 2.2s ease-in-out infinite 0.9s; }
  .sparkle-5 { animation: sparkle 2.4s ease-in-out infinite 1.2s; }
  .sparkle-6 { animation: sparkle 2.1s ease-in-out infinite 1.5s; }
`;

export function FloatingElements() {
    return (
        <>
            <style>{animationStyles}</style>

            {/* Floating Tarot Cards */}
            <div className="absolute top-20 left-10 hidden lg:block float-1" style={{ zIndex: 1 }}>
                <div className="w-16 h-24 rounded-lg bg-gradient-to-br from-[#9D4EDD] to-[#7B2CBF] shadow-2xl flex items-center justify-center opacity-20 backdrop-blur-sm">
                    <Stars className="w-8 h-8 text-white/80" />
                </div>
            </div>

            <div className="absolute top-40 right-20 hidden lg:block float-2" style={{ zIndex: 1 }}>
                <div className="w-14 h-20 rounded-lg bg-gradient-to-br from-[#FF6B9D] to-[#E54F80] shadow-2xl flex items-center justify-center opacity-15 backdrop-blur-sm rotate-12">
                    <Heart className="w-6 h-6 text-white/80" />
                </div>
            </div>

            <div className="absolute bottom-32 left-1/4 hidden lg:block float-3" style={{ zIndex: 1 }}>
                <div className="w-12 h-18 rounded-lg bg-gradient-to-br from-[#06D6A0] to-[#04A777] shadow-2xl flex items-center justify-center opacity-20 backdrop-blur-sm -rotate-6">
                    <Sparkles className="w-5 h-5 text-white/80" />
                </div>
            </div>

            {/* Floating Sparkles */}
            <div className="absolute top-1/4 left-1/3 hidden md:block sparkle-1" style={{ zIndex: 1 }}>
                <Sparkles className="w-6 h-6 text-[#9D4EDD]/30" />
            </div>

            <div className="absolute top-1/2 right-1/4 hidden md:block sparkle-2" style={{ zIndex: 1 }}>
                <Stars className="w-8 h-8 text-[#06D6A0]/25" />
            </div>

            <div className="absolute bottom-1/4 left-1/2 hidden md:block sparkle-3" style={{ zIndex: 1 }}>
                <Sparkles className="w-5 h-5 text-[#FF6B9D]/30" />
            </div>

            <div className="absolute top-1/3 right-1/3 hidden lg:block sparkle-4" style={{ zIndex: 1 }}>
                <Heart className="w-4 h-4 text-[#9D4EDD]/20" />
            </div>

            {/* Additional subtle stars */}
            <div className="absolute top-2/3 left-1/4 hidden lg:block sparkle-5" style={{ zIndex: 1 }}>
                <Stars className="w-6 h-6 text-[#FF6B9D]/20" />
            </div>

            <div className="absolute top-1/2 left-10 hidden md:block sparkle-6" style={{ zIndex: 1 }}>
                <Sparkles className="w-4 h-4 text-[#06D6A0]/25" />
            </div>
        </>
    );
}
