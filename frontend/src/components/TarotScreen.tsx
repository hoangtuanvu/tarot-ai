import React, { useState, useRef, useEffect } from 'react';
import { BottomNav } from './BottomNav';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Sparkles, ArrowRight, RotateCcw, ArrowLeft, Share2 } from 'lucide-react';
import { MarkdownContent } from './MarkdownContent';
import { useJourneyProgress } from './contexts/JourneyContext';
import { useAnalytics } from '../hooks/useAnalytics';
import { ShareDialog } from './ShareDialog';

interface TarotScreenProps {
  onNavigate: (screen: string) => void;
  prefilledQuestion?: string; // NEW: Accept prefilled question
}

interface TarotCard {
  id: number;                // local index for UI
  name: string;
  position: string;
  meaning: string;
  reversed: boolean;
  healingMessage: string;
  image: string;             // emoji back
  revealed: boolean;

  // backend fields
  sessionCardId?: string;
  deckCardId?: string;
  imageUrl?: string;
}

interface Spread {
  id: string;
  name: string;
  description: string;
  positions: string[];
}

interface ReadingHistory {
  question: string;
  spread: Spread;
  cards: TarotCard[];
  timestamp: Date;
}


interface SuggestedSpreadResponse {
  id: string;
  name: string;
  description: string;
  positions: string[];
  reason: string;
}

interface ClarificationSynthesisResponse {
  mini_message: string;
  key_actions: string[];
  next_steps: string;
}

interface ClarificationThreadResponse {
  original_reading_id: number;
  thread: Array<{
    reading_id: number;
    round_number: number;
    question: string;
    clarification_question?: string;
    spread_name: string;
    created_at: string;
  }>;
  clarifications_count: number;
}

const spreads: Spread[] = [
  {
    id: 'three-card',
    name: '3 lá – Hiện tại / Thử thách / Hướng đi',
    description: 'Tìm hiểu tình huống hiện tại, thử thách bạn đang đối mặt, và con đường phía trước',
    positions: ['Hiện tại', 'Thử thách', 'Hướng đi']
  },
  {
    id: 'five-card',
    name: '5 lá – Quá khứ / Hiện tại / Tương lai / Nguyên nhân / Giải pháp',
    description: 'Khám phá toàn cảnh từ quá khứ đến tương lai với lời khuyên cụ thể',
    positions: ['Quá khứ', 'Hiện tại', 'Tương lai', 'Nguyên nhân', 'Giải pháp']
  },
  {
    id: 'single-card',
    name: '1 lá – Thông điệp của ngày',
    description: 'Một thông điệp đơn giản nhưng sâu sắc cho ngày hôm nay của bạn',
    positions: ['Thông điệp']
  },
  {
    id: 'clarity-three',
    name: '3 lá – Làm rõ thông điệp',
    description: 'Đào sâu hơn vào thông điệp để hiểu rõ bản chất / Hành động cần làm / Kết quả mong đợi',
    positions: ['Bản chất', 'Hành động', 'Kết quả']
  },
  {
    id: 'action-three',
    name: '3 lá – Hành động cụ thể',
    description: 'Tìm hiểu điều gì đang cản trở / Điều gì sẽ giúp ích / Bước tiếp theo',
    positions: ['Cản trở', 'Hỗ trợ', 'Bước tiếp']
  }
];

// Agent API types
type AgentCardPreview = {
  id: string;             // session card id for reveal
  title: string;          // position title
  position: string;     // position in the spread
  deck_card_id: string;
  image_url?: string;
  face_down: boolean;
};
type AgentCardsResponse = { session_id: string; cards: AgentCardPreview[] };
type AgentCardDetail = {
  id: string;
  title: string;
  deck_card_id: string;
  image_url?: string;
  content: string;        // AI meaning
  position: string;
};
type AgentFinalizeResponse = {
  session_id: string;
  recommendations: string[];
  cautions: string[];
  energy_alignment: string;
  reading_id?: number | null;
};

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:6868';
const DEFAULT_DECK_ID = 1; // set to your real deck id
const AUTH_TOKEN_KEY = 'auth_token';

// Simple synthesis placeholder. You can replace this with backend synthesis if desired.
function generateSynthesis(cards: TarotCard[], spreadType: string): {
  overallMessage: string;
  advice: string[];
  cautions: string[];
  energyAlignment: string;
} {
  const cardNames = cards.map(c => c.name);
  const hasHope = cardNames.some(n => ['The Star', 'The Sun'].includes(n));
  const hasChallenge = cardNames.some(n => ['The Moon', 'Strength'].includes(n));
  const hasLove = cardNames.some(n => ['The Lovers'].includes(n));

  let overallMessage = '';
  let advice: string[] = [];
  let cautions: string[] = [];
  let energyAlignment = '';

  if (hasHope && hasChallenge) {
    overallMessage = 'Các lá bài cho thấy bạn đang ở giai đoạn chuyển hóa - từ thử thách đến hy vọng. Năng lượng vũ trụ đang hỗ trợ bạn vượt qua khó khăn và tìm thấy ánh sáng phía trước.';
  } else if (hasHope) {
    overallMessage = 'Năng lượng tích cực đang bao quanh bạn. Các lá bài báo hiệu một giai đoạn của sự chữa lành, hy vọng và những khởi đầu mới. Vũ trụ đang mở đường cho bạn.';
  } else if (hasChallenge) {
    overallMessage = 'Các lá bài nhắc nhở bạn về sức mạnh nội tâm trong thời điểm này. Mặc dù có thử thách, nhưng bạn có đủ nguồn lực để vượt qua. Hãy tin vào trực giác và kiên nhẫn với bản thân.';
  } else if (hasLove) {
    overallMessage = 'Các lá bài xoay quanh chủ đề về sự lựa chọn và mối quan hệ. Vũ trụ đang nhắc bạn lắng nghe cả trái tim lẫn lý trí, và chọn con đường phù hợp với giá trị thật sự của bạn.';
  } else {
    overallMessage = 'Các lá bài cho thấy bạn đang ở một điểm quan trọng trong hành trình. Hãy chú ý đến những dấu hiệu xung quanh và tin vào khả năng dẫn lối của chính mình.';
  }

  if (spreadType === 'three-card' || spreadType === 'clarity-three') {
    advice = [
      'Dành thời gian mỗi ngày để ngồi yên và lắng nghe bản thân',
      'Ghi lại những suy nghĩ và cảm xúc xuất hiện trong vài ngày tới',
      'Tin tưởng vào quá trình, ngay cả khi chưa thấy kết quả rõ ràng'
    ];
  } else if (spreadType === 'five-card') {
    advice = [
      'Nhìn lại quá khứ để học hỏi, không phải để mắc kẹt',
      'Tập trung vào những gì bạn có thể kiểm soát trong hiện tại',
      'Hành động nhỏ nhưng nhất quán sẽ dẫn đến thay đổi lớn'
    ];
  } else if (spreadType === 'single-card') {
    advice = [
      'Mang thông điệp này theo suốt cả ngày',
      'Chú ý đến những dấu hiệu và đồng bộ xung quanh bạn',
      'Cho phép bản thân được cảm nhận đầy đủ, không phán xét'
    ];
  } else {
    advice = [
      'Hành động dựa trên sự hiểu biết, không phải sợ hãi',
      'Tạo không gian cho bản thân để xử lý những gì vừa nhận được',
      'Chia sẻ với người bạn tin tưởng nếu cần hỗ trợ'
    ];
  }

  if (hasChallenge) {
    cautions = [
      'Tránh đưa ra quyết định lớn khi đang trong cảm xúc mạnh',
      'Đừng cô lập bản thân - hãy nhờ sự hỗ trợ khi cần',
      'Không vội vàng tìm giải pháp - đôi khi cần thời gian để hiểu rõ'
    ];
  } else if (hasHope) {
    cautions = [
      'Đừng bỏ qua nhu cầu thực tế vì quá lạc quan',
      'Giữ chân đất trong khi theo đuổi ước mơ',
      'Không cưỡng ép người khác đi theo tốc độ của bạn'
    ];
  } else {
    cautions = [
      'Tránh phân tích quá mức - đôi khi cần để cảm xúc tự nhiên',
      'Đừng tìm kiếm sự hoàn hảo, hãy chấp nhận quá trình',
      'Không so sánh hành trình của bạn với người khác'
    ];
  }

  if (hasHope) {
    energyAlignment = 'Năng lượng vũ trụ hiện tại đang ủng hộ sự mở rộng và tăng trưởng. Hãy sống với trái tim mở, đón nhận những điều tốt đẹp đang đến, và chia sẻ ánh sáng của bạn với thế giới.';
  } else if (hasChallenge) {
    energyAlignment = 'Vũ trụ đang mời bạn đi sâu vào bên trong, khám phá sức mạnh và trí tuệ nội tâm. Đây là thời điểm để nuôi dưỡng bản thân, tin vào quá trình, và biết rằng bạn đang được hỗ trợ.';
  } else {
    energyAlignment = 'Năng lượng hiện tại khuyến khích bạn cân bằng giữa hành động và nghỉ ngơi, giữa cho đi và nhận lại. Hãy flow với nhịp điệu tự nhiên của cuộc sống.';
  }

  return { overallMessage, advice, cautions, energyAlignment };
}

function getSuggestedFollowUp(currentSpreadId: string): { spread: Spread; reason: string } {
  switch (currentSpreadId) {
    case 'single-card':
      return {
        spread: spreads.find(s => s.id === 'clarity-three')!,
        reason: 'Làm rõ hơn thông điệp bạn vừa nhận được'
      };
    case 'three-card':
      return {
        spread: spreads.find(s => s.id === 'action-three')!,
        reason: 'Tìm hiểu hành động cụ thể cho tình huống của bạn'
      };
    case 'five-card':
      return {
        spread: spreads.find(s => s.id === 'clarity-three')!,
        reason: 'Tập trung vào khía cạnh cần làm rõ nhất'
      };
    case 'clarity-three':
      return {
        spread: spreads.find(s => s.id === 'action-three')!,
        reason: 'Chuyển từ hiểu biết sang hành động'
      };
    case 'action-three':
      return {
        spread: spreads.find(s => s.id === 'three-card')!,
        reason: 'Nhìn tổng quan về hướng đi tiếp theo'
      };
    default:
      return {
        spread: spreads.find(s => s.id === 'three-card')!,
        reason: 'Khám phá thêm góc nhìn mới'
      };
  }
}

// Add LoadingSpinner component
function LoadingSpinner() {
  return (
    <div className="flex flex-col items-center justify-center space-y-6 py-12">
      {/* Animated Spinner Ring */}
      <div className="relative w-20 h-20">
        {/* Outer gradient ring with glow */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: 'conic-gradient(from 0deg, #9FD8D6 0%, #C5B8E0 50%, #FFCFC9 100%)',
            boxShadow: '0 0 28px rgba(160, 135, 198, 0.7)',
            animation: 'spin 3s linear infinite',
          }}
        />

        {/* Inner white circle to create ring effect */}
        <div
          className="absolute inset-2 rounded-full"
          style={{
            background: '#E6DFEF',
            boxShadow: 'inset 0 2px 8px rgba(0, 0, 0, 0.05)',
          }}
        />

        {/* Center crystal ball */}
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{
            fontSize: '2rem',
            animation: 'gentle-pulse 2s ease-in-out infinite',
          }}
        >
          🔮
        </div>
      </div>

      {/* Status Text */}
      <div className="space-y-2 text-center">
        <p
          style={{
            fontSize: '0.9375rem',
            color: '#2D2438',
            fontWeight: 500,
            fontFamily: 'Plus Jakarta Sans, sans-serif',
            letterSpacing: '0.02em'
          }}
        >
          Vũ trụ đang sắp xếp...
        </p>
        <p
          style={{
            fontSize: '0.75rem',
            color: '#8B7AA8',
            fontStyle: 'italic',
            animation: 'fade-pulse 2s ease-in-out infinite',
          }}
        >
          Năng lượng của bạn đang được khơi gợi
        </p>
      </div>

      {/* Progress Indicator Dots */}
      <div className="flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: '#76D1CC',
              animation: `bounce-dot 1.4s ease-in-out infinite`,
              animationDelay: `${i * 0.2}s`,
            }}
          />
        ))}
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes pulse-bg {
          0%, 100% {
            opacity: 0.1;
            transform: scale(1);
          }
          50% {
            opacity: 0.2;
            transform: scale(1.1);
          }
        }

        @keyframes bounce {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-4px);
          }
        }

        .card-flip-inner.flipped {
          transform: rotateY(180deg);
        }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        
        /* Card reveal animations */
        .card-reveal-orbit {
          position: absolute;
          inset: 0;
          animation: orbit-rotate 2s linear infinite;
        }
        
        @keyframes orbit-rotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        
        .card-reveal-particle {
          position: absolute;
          top: 50%;
          left: 50%;
          width: 20px;
          height: 20px;
          margin: -10px 0 0 -10px;
          animation: orbit-particle 1.6s ease-in-out infinite;
          animation-delay: var(--delay);
          font-size: 0.875rem;
        }
        
        @keyframes orbit-particle {
          0%, 100% {
            transform: translate(0, -32px) scale(0.8);
            opacity: 0.4;
          }
          25% {
            transform: translate(32px, 0) scale(1);
            opacity: 1;
          }
          50% {
            transform: translate(0, 32px) scale(0.8);
            opacity: 0.4;
          }
          75% {
            transform: translate(-32px, 0) scale(1);
            opacity: 1;
          }
        }
        
        .card-reveal-pulse {
          animation: reveal-pulse 1.5s ease-in-out infinite;
        }
        
        @keyframes reveal-pulse {
          0%, 100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.2);
            opacity: 0.7;
          }
        }

        @keyframes gentle-pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.1); opacity: 0.8; }
        }
        
        @keyframes fade-pulse {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }
        
        @keyframes bounce-dot {
          0%, 100% { transform: translateY(0); opacity: 0.4; }
          50% { transform: translateY(-8px); opacity: 1; }
        }
      `}</style>
    </div>
  );
}

export function TarotScreen({ onNavigate, prefilledQuestion }: TarotScreenProps) {
  const [parentReadingId, setParentReadingId] = useState<number | null>(null);
  const [readingId, setReadingId] = useState<number | null>(null);
  const [isClarificationReading, setIsClarificationReading] = useState(false);
  const [suggestedClarifyQuestions, setSuggestedClarifyQuestions] = useState<string[]>([]);
  const [suggestedClarifySpreads, setSuggestedClarifySpreads] = useState<SuggestedSpreadResponse[]>([]);
  const [clarificationRound, setClarificationRound] = useState(0);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState('');


  const { updateStep } = useJourneyProgress();
  const [step, setStep] = useState<
    'input' |
    'spread-select' |
    'reading' |
    'summary' |
    'follow-up-choice' |
    'custom-clarify' |
    'clarify-spread-select' |
    'clarify-question' |
    'clarify-reading'
  >('input');

  const [question, setQuestion] = useState('');
  const [selectedSpread, setSelectedSpread] = useState<Spread | null>(null);
  const [cards, setCards] = useState<TarotCard[]>([]);
  const [showReflectionModal, setShowReflectionModal] = useState(false);
  const [reflection, setReflection] = useState('');
  const [showAffirmation, setShowAffirmation] = useState(false);
  const [previousReading, setPreviousReading] = useState<ReadingHistory | null>(null);
  const [isFollowUpReading, setIsFollowUpReading] = useState(false);
  const [synthesis, setSynthesis] = useState<{
    overallMessage: string;
    advice: string[];
    cautions: string[];
    energyAlignment: string;
  } | null>(null);
  const [allCardsRevealed, setAllCardsRevealed] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [expandedCardImage, setExpandedCardImage] = useState<string | null>(null);

  // Reading slider
  const readingSliderRef = useRef<HTMLDivElement>(null);
  const [currentReadingCardIndex, setCurrentReadingCardIndex] = useState(0);

  // Details slider
  const detailsSliderRef = useRef<HTMLDivElement>(null);
  const [currentDetailsCardIndex, setCurrentDetailsCardIndex] = useState(0);
  const [suggestedSpreads, setSuggestedSpreads] = useState<SuggestedSpreadResponse[]>([]);
  const [flippingCardId, setFlippingCardId] = useState<number | null>(null);

  const [isBreathing, setIsBreathing] = useState(false);
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [breathCycle, setBreathCycle] = useState(0);
  const [breathCompleted, setBreathCompleted] = useState(false);
  const [breathTimeRemaining, setBreathTimeRemaining] = useState(0);
  const [breathPhaseProgress, setBreathPhaseProgress] = useState(0);
  const { trackEvent } = useAnalytics();

  const handleCreateShareLink = async () => {
    if (!readingId) {
      alert('Chưa có bài đọc để chia sẻ');
      return;
    }

    const token = localStorage.getItem(AUTH_TOKEN_KEY);

    try {
      const res = await fetch(`${API_BASE}/api/v1/tarot-ai/readings/${readingId}/share`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!res.ok) throw new Error('Failed to create share link');

      const data = await res.json();

      setShareUrl(data.share_url);
      setShareDialogOpen(true);

      trackEvent('reading_share_link_created', {
        reading_id: readingId,
        share_url: data.share_url,
        timestamp: new Date().toISOString()
      });
    } catch (e) {
      console.error('Error creating share link:', e);
      alert('Lỗi khi tạo liên kết chia sẻ');
    }
  };

  const handleReadingScroll = () => {
    if (readingSliderRef.current) {
      const scrollLeft = readingSliderRef.current.scrollLeft;
      const cardWidth = readingSliderRef.current.offsetWidth;
      const newIndex = Math.round(scrollLeft / cardWidth);
      setCurrentReadingCardIndex(newIndex);
    }
  };

  useEffect(() => {
    readingSliderRef.current?.scrollTo({
      left: currentReadingCardIndex * readingSliderRef.current.offsetWidth,
      behavior: 'smooth',
    });
  }, [currentReadingCardIndex]);

  useEffect(() => {
    detailsSliderRef.current?.scrollTo({
      left: currentDetailsCardIndex * detailsSliderRef.current.offsetWidth,
      behavior: 'smooth',
    });
  }, [currentDetailsCardIndex]);

  const handleQuestionSubmit = async () => {
    if (!question.trim() || loading) return;

    // Track question submission
    trackEvent('tarot_question_submitted', {
      question_length: question.length,
      has_previous_reading: !!previousReading
    });

    setLoading(true);
    setLoadingMessage('Phân tích câu hỏi của bạn...');
    try {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${API_BASE}/api/v1/tarot-ai/agent/suggest-spreads`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ question }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();

      // Mark journey step as complete
      updateStep('heal', true);

      setSuggestedSpreads(data.spreads || []);
      setStep('spread-select');
    } catch (e) {
      console.error('Error fetching suggested spreads:', e);
      setSuggestedSpreads(spreads as any[]);
      setStep('spread-select');
    } finally {
      setLoading(false);
      setLoadingMessage('');
    }
  };

  // New handler: when user selects a spread
  const handleSpreadSelect = (spread: Spread | SuggestedSpreadResponse) => {
    const spreadObj: Spread = {
      id: String(spread.id),
      name: spread.name,
      description: spread.description,
      positions: Array.isArray(spread.positions) ? spread.positions : []
    };

    setSelectedSpread(spreadObj);
    requestAgentSpread(spreadObj);
  };

  // Update requestAgentSpread to pass full spread object
  const requestAgentSpread = async (spreadParam?: Spread | string) => {
    setLoading(true);
    setLoadingMessage('Rút bài từ bộ bài...');
    try {
      let spreadToUse: Spread | null = null;

      if (!spreadParam && selectedSpread) {
        spreadToUse = selectedSpread;
      } else if (typeof spreadParam === 'string') {
        spreadToUse = spreads.find(s => s.id === spreadParam) || null;
      } else if (typeof spreadParam === 'object' && spreadParam !== null) {
        spreadToUse = spreadParam as Spread;
      }

      if (!spreadToUse) {
        throw new Error("No spread selected or found");
      }

      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const payload: any = {
        question: question.trim(),
        deck_id: DEFAULT_DECK_ID,
        spread_id: String(spreadToUse.id),
        spread_object: {
          id: String(spreadToUse.id),
          name: spreadToUse.name,
          description: spreadToUse.description,
          positions: Array.isArray(spreadToUse.positions) ? spreadToUse.positions : [],
        },
      };

      const res = await fetch(`${API_BASE}/api/v1/tarot-ai/agent/query`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(await res.text());
      const data: AgentCardsResponse = await res.json();

      setSessionId(data.session_id);

      const uiCards: TarotCard[] = data.cards.map((c, index) => ({
        id: index,
        name: c.title || 'Lá bài',
        position: c.position || `Vị trí ${index + 1}`,
        reversed: c.face_down,
        meaning: '',
        healingMessage: 'Đón nhận thông điệp này một cách nhẹ nhàng.',
        image: '🎴',
        revealed: false,
        sessionCardId: c.id,
        deckCardId: c.deck_card_id,
        imageUrl: c.image_url ? (c.image_url.startsWith('/') ? c.image_url : `/${c.image_url}`) : undefined,
      }));
      setCards(uiCards);
      setCurrentReadingCardIndex(0);
      if (readingSliderRef.current) {
        readingSliderRef.current.scrollTo({ left: 0, behavior: 'instant' as ScrollBehavior });
      }

      setStep('reading');
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setLoadingMessage('');
    }
  };

  const handleCardFlip = async (cardId: number) => {
    const card = cards.find(c => c.id === cardId);
    if (!card || card.revealed || !sessionId || !card.sessionCardId) return;

    setFlippingCardId(cardId);
    try {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      const headers: HeadersInit = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${API_BASE}/api/v1/tarot-ai/agent/${sessionId}/cards/${card.sessionCardId}`, {
        headers,
      });
      if (!res.ok) throw new Error(await res.text());
      const detail: AgentCardDetail = await res.json();

      setCards(prev =>
        prev.map(c =>
          c.id === cardId
            ? {
              ...c,
              revealed: true,
              meaning: detail.content,
              name: detail.title || c.name,
              imageUrl: detail.image_url ? (detail.image_url.startsWith('/') ? detail.image_url : `/${detail.image_url}`) : c.imageUrl,
            }
            : c
        )
      );

      // Check if all cards revealed
      const next = cards.map(c =>
        c.id === cardId ? { ...c, revealed: true, meaning: detail.content } : c
      );

      if (next.every(c => c.revealed)) {
        setAllCardsRevealed(true);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setFlippingCardId(null);
    }
  };

  // ADD NEW HANDLER for manual summary call (add after handleCardFlip)
  const handleRequestSummary = async () => {
    if (!sessionId) return;
    setIsSummarizing(true);
    setLoadingMessage('Tổng hợp thông điệp...');

    try {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      const headers: HeadersInit = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const finRes = await fetch(`${API_BASE}/api/v1/tarot-ai/agent/${sessionId}/finalize`, {
        method: 'POST',
        headers,
      });

      if (finRes.ok) {
        const finData: AgentFinalizeResponse = await finRes.json();

        if (finData.reading_id) {
          setReadingId(finData.reading_id);

          // Store parent reading ID for future clarifications
          // Assuming finData has reading_id (you may need to add this to backend response)
          if (!parentReadingId) {
            // Extract from session or response
            setParentReadingId(finData.reading_id as any); // Replace with actual reading_id from response
          }
        }

        const generated = generateSynthesis(cards, selectedSpread?.id || (cards.length === 1 ? 'single-card' : cards.length === 5 ? 'five-card' : 'three-card'));
        setSynthesis({
          overallMessage: generated.overallMessage,
          advice: finData.recommendations,
          cautions: finData.cautions && finData.cautions.length > 0 ? finData.cautions : generated.cautions,
          energyAlignment: finData.energy_alignment || generated.energyAlignment
        });
      } else {
        if (selectedSpread) {
          const generated = generateSynthesis(cards, selectedSpread.id);
          setSynthesis(generated);
        }
      }
      setStep('summary');

      trackEvent('tarot_reading_completed', {
        spread_type: selectedSpread?.id,
        card_count: cards.length,
        is_follow_up: isFollowUpReading,
        reading_id: readingId
      });
    } catch {
      if (selectedSpread) {
        const generated = generateSynthesis(cards, selectedSpread.id);
        setSynthesis(generated);
      }
      setStep('summary');
    } finally {
      setIsSummarizing(false);
      setLoadingMessage('');
    }
  };

  const handleProceedToFollowUp = () => {
    if (selectedSpread && question) {
      setPreviousReading({
        question,
        spread: selectedSpread,
        cards: [...cards],
        timestamp: new Date()
      });

      // Store parent reading ID for clarification workflow
      if (sessionId && !parentReadingId) {
        // Get reading_id from current session
        // This will be set when we finalize the reading
        setParentReadingId(sessionId as any); // Will be updated with actual reading_id
      }
    }
    setStep('follow-up-choice');
  };


  // Add after handleFollowUpWithSuggestion (around line 570)
  const handleSuggestClarifyQuestions = async () => {
    if (!parentReadingId || !question) return;

    setLoading(true);
    setLoadingMessage('Gợi ý các câu hỏi làm rõ...');

    try {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${API_BASE}/api/v1/tarot-ai/agent/suggest-clarify-questions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          original_question: previousReading?.question || question,
          original_reading_text: synthesis?.overallMessage || '',
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setSuggestedClarifyQuestions(data.questions || []);
        setStep('clarify-question');
      } else {
        console.error('Failed to fetch clarify questions');
        setStep('clarify-question');
      }
    } catch (e) {
      console.error('Error fetching clarify questions:', e);
      setStep('clarify-question');
    } finally {
      setLoading(false);
      setLoadingMessage('');
    }
  };

  const handleSuggestClarifySpreads = async () => {
    if (!parentReadingId) return;

    setLoading(true);
    setLoadingMessage('Gợi ý spread làm rõ...');

    try {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${API_BASE}/api/v1/tarot-ai/agent/suggest-clarify-spreads`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          original_question: previousReading?.question || question,
          clarification_question: question,
          current_synthesis: synthesis ? {
            advice: synthesis.advice,
            cautions: synthesis.cautions,
            energyAlignment: synthesis.energyAlignment,
          } : null,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setSuggestedClarifySpreads(data.spreads || []);
        setStep('clarify-spread-select');
      } else {
        console.error('Failed to fetch clarify spreads');
        // Fallback to default spreads
        setSuggestedClarifySpreads(spreads as any[]);
        setStep('clarify-spread-select');
      }
    } catch (e) {
      console.error('Error fetching clarify spreads:', e);
      setSuggestedClarifySpreads(spreads as any[]);
      setStep('clarify-spread-select');
    } finally {
      setLoading(false);
      setLoadingMessage('');
    }
  };

  const handleCreateClarificationReading = async (clarifyQuestion: string, clarifySpread?: Spread) => {
    if (!parentReadingId || !clarifyQuestion.trim()) return;

    setLoading(true);
    setLoadingMessage('Chuẩn bị reading làm rõ...');

    try {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const spreadToUse = clarifySpread || selectedSpread;
      if (!spreadToUse) {
        throw new Error('No spread selected');
      }

      const payload: any = {
        question: clarifyQuestion.trim(),
        deck_id: DEFAULT_DECK_ID,
        spread_id: String(spreadToUse.id),
        spread_object: {
          id: String(spreadToUse.id),
          name: spreadToUse.name,
          description: spreadToUse.description,
          positions: spreadToUse.positions,
        },
      };

      const res = await fetch(`${API_BASE}/api/v1/tarot-ai/agent/readings/${parentReadingId}/clarify`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error(await res.text());
      const data: AgentCardsResponse = await res.json();

      setSessionId(data.session_id);
      setIsClarificationReading(true);
      setClarificationRound((prev) => prev + 1);
      setQuestion(clarifyQuestion);

      const uiCards: TarotCard[] = data.cards.map((c, index) => ({
        id: index,
        name: c.title || 'Lá bài',
        position: c.position || `Vị trí ${index + 1}`,
        reversed: c.face_down,
        meaning: '',
        healingMessage: 'Đón nhận thông điệp này một cách nhẹ nhàng.',
        image: '🎴',
        revealed: false,
        sessionCardId: c.id,
        deckCardId: c.deck_card_id,
        imageUrl: c.image_url ? (c.image_url.startsWith('/') ? c.image_url : `/${c.image_url}`) : undefined,
      }));

      setCards(uiCards);
      setCurrentReadingCardIndex(0);
      setSelectedSpread(spreadToUse);
      setStep('clarify-reading');
      setAllCardsRevealed(false);

      if (readingSliderRef.current) {
        readingSliderRef.current.scrollTo({ left: 0, behavior: 'instant' as ScrollBehavior });
      }
    } catch (e) {
      console.error('Error creating clarification reading:', e);
      alert('Không thể tạo reading làm rõ. Vui lòng thử lại.');
    } finally {
      setLoading(false);
      setLoadingMessage('');
    }
  };

  const handleCompleteNewReading = () => {
    setPreviousReading(null);
    setIsFollowUpReading(false);
    setAllCardsRevealed(false);
    setStep('input');
    setQuestion('');
    setSelectedSpread(null);
    setCards([]);
  };

  const handleSaveReflection = () => {
    setShowReflectionModal(false);
    setReflection('');
    setShowAffirmation(true);
    setTimeout(() => {
      setShowAffirmation(false);
      setPreviousReading(null);
      setIsFollowUpReading(false);
      setStep('input');
      setQuestion('');
      setSelectedSpread(null);
      setCards([]);
    }, 2500);
  };

  // Enhanced Breathing exercise timer with progress tracking
  useEffect(() => {
    if (!isBreathing) return;

    const phaseDurations = {
      inhale: 3000,
      hold: 3000,
      exhale: 3000,
    };

    const currentPhaseDuration = phaseDurations[breathPhase];
    const startTime = Date.now();

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, currentPhaseDuration - elapsed);
      const progress = Math.min(100, (elapsed / currentPhaseDuration) * 100);

      setBreathTimeRemaining(Math.ceil(remaining / 1000));
      setBreathPhaseProgress(progress);

      if (elapsed >= currentPhaseDuration) {
        clearInterval(interval);

        if (breathPhase === 'inhale') {
          setBreathPhase('hold');
        } else if (breathPhase === 'hold') {
          setBreathPhase('exhale');
        } else if (breathPhase === 'exhale') {
          if (breathCycle < 2) {
            setBreathCycle(breathCycle + 1);
            setBreathPhase('inhale');
          } else {
            setIsBreathing(false);
            setBreathCompleted(true);
            setBreathPhaseProgress(0);
          }
        }
      }
    }, 50);

    return () => clearInterval(interval);
  }, [isBreathing, breathPhase, breathCycle]);

  const startBreathing = () => {
    setIsBreathing(true);
    setBreathPhase('inhale');
    setBreathCycle(0);
    setBreathCompleted(false);
    setBreathTimeRemaining(4);
    setBreathPhaseProgress(0);
  };

  function CardImageModal({ imageUrl, cardName, reverse, onClose }: { imageUrl: string; cardName: string; reverse: boolean; onClose: () => void }) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        onClick={onClose}
        style={{
          background: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(8px)',
        }}
      >
        <div
          className="rounded-3xl overflow-hidden max-w-sm w-full"
          onClick={(e) => e.stopPropagation()}
          style={{
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.4)',
          }}
        >
          <img
            src={imageUrl}
            alt={cardName}
            className="w-full h-auto object-contain"
            style={{
              maxHeight: '80vh',
              background: '#F9F5F1',
              transform: reverse ? 'rotate(180deg)' : 'none',
            }}
          />
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-10 h-10 rounded-full flex items-center justify-center interactive"
            style={{
              background: 'rgba(255, 255, 255, 0.9)',
              color: '#2D2438',
              fontSize: '1.5rem',
              zIndex: 10,
            }}
          >
            ✕
          </button>
        </div>
      </div>
    );
  }

  useEffect(() => {
    if (prefilledQuestion && prefilledQuestion.trim()) {
      setQuestion(prefilledQuestion);
    }
  }, [prefilledQuestion]);

  return (
    <div className="relative flex flex-col min-h-screen page-transition" style={{ background: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)' }}>
      {/* Share Dialog */}
      <ShareDialog
        open={shareDialogOpen}
        onOpenChange={setShareDialogOpen}
        shareUrl={shareUrl}
        title="Kết quả trải bài Tarot"
        text={question || 'Kết quả trải bài Tarot của tôi'}
      />

      {/* Loading Overlay */}
      {loading && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center"
          style={{
            background: 'rgba(212, 197, 232, 0.90)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div className="text-center">
            <LoadingSpinner />
            {loadingMessage && (
              <p style={{
                fontSize: '0.875rem',
                color: '#5D4E75',
                marginTop: '8px'
              }}>
                {loadingMessage}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Affirmation Overlay */}
      {showAffirmation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center breathing-overlay"
          style={{
            background: 'rgba(212, 197, 232, 0.95)',
          }}
        >
          <div className="text-center space-y-4 px-8 affirmation-enter">
            <div className="text-6xl breathe">✨</div>
            <p className="affirmation" style={{ fontSize: '1.125rem' }}>
              Bạn đã nhìn thấy điều mình cần thấy
            </p>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 px-6 pt-6 pb-24 overflow-y-auto">
        <div className="space-y-8 fade-in">
          <div className="text-center space-y-2 relative py-4">
            <div className="absolute top-0 left-1/4 text-xl breathe opacity-40">✨</div>
            <div className="absolute top-2 right-1/4 text-lg breathe opacity-30">🌙</div>

            {/* Main header row - Title centered with Share button on right */}
            <div className="relative flex items-center justify-center">
              {/* Title - Centered */}
              <h2 style={{
                fontFamily: 'Lora, serif',
                color: '#747474',
                fontSize: '1.5rem',
                flex: '0 0 auto'
              }}>
                {isFollowUpReading ? 'Làm rõ hơn' : 'Trải bài hôm nay'}
              </h2>

              {/* Share Button - Absolute positioned to right */}
              {step === 'summary' && readingId && (
                <button
                  onClick={handleCreateShareLink}
                  className="absolute right-0 top-1/2 -translate-y-1/2 interactive rounded-xl px-3 py-2 transition-all flex items-center gap-2"
                  style={{
                    background: 'linear-gradient(135deg, #9FD8D6 0%, #D4F1EF 100%)',
                    border: 'none',
                    cursor: 'pointer',
                    boxShadow: '0 2px 8px rgba(159, 216, 214, 0.3)',
                    zIndex: 10
                  }}
                  title="Chia sẻ kết quả"
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'scale(1.05) translateY(-50%)';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(159, 216, 214, 0.4)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'scale(1) translateY(-50%)';
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(159, 216, 214, 0.3)';
                  }}
                >
                  <Share2 className="w-4 h-4" style={{ color: '#2D2438' }} />
                  <span style={{
                    fontSize: '0.875rem',
                    color: '#2D2438',
                    fontWeight: 500,
                    fontFamily: 'DM Sans, sans-serif'
                  }}>
                    Chia sẻ
                  </span>
                </button>
              )}
            </div>

            {/* Subtitle section */}
            {step === 'input' && !isFollowUpReading && (
              <p className="affirmation" style={{ color: '#5D4E75' }}>
                Hãy đặt câu hỏi từ trái tim bạn
              </p>
            )}
            {step === 'spread-select' && (
              <p className="affirmation" style={{ color: '#5D4E75' }}>
                Chọn cách trải bài phù hợp với bạn
              </p>
            )}

            {/* Previous reading context */}
            {isFollowUpReading && previousReading && step === 'reading' && (
              <div
                className="mx-auto max-w-sm rounded-2xl p-4 mt-4"
                style={{
                  background: 'rgba(212, 197, 232, 0.25)',
                  backdropFilter: 'blur(12px)',
                  border: '1px solid rgba(139, 122, 168, 0.3)',
                }}
              >
                <p style={{ fontSize: '0.75rem', color: '#8B7AA8', marginBottom: '6px', fontWeight: 500, letterSpacing: '0.3px' }}>
                  Tiếp tục từ:
                </p>
                <p style={{ fontSize: '0.875rem', color: '#2D2438', fontStyle: 'italic', lineHeight: '1.5' }}>
                  "{previousReading.question}"
                </p>
              </div>
            )}
          </div>

          {/* Step 1: Question Input - REDESIGNED */}
          {step === 'input' && (
            <div className="space-y-4">
              {/* ENHANCED Breathing Exercise Section */}
              {!breathCompleted && (
                <div
                  className="rounded-3xl p-6 soft-shadow relative overflow-hidden"
                  style={{
                    background: '#FFFFFF',
                    boxShadow: '0 12px 48px rgba(139, 122, 168, 0.15)',
                    border: '2px solid rgba(184, 229, 232, 0.4)'
                  }}
                >
                  {/* Animated background gradient */}
                  {isBreathing && (
                    <div
                      className="absolute inset-0 opacity-10 breathe"
                      style={{
                        background: breathPhase === 'inhale'
                          ? 'radial-gradient(circle, rgba(184, 229, 232, 0.6), rgba(184, 229, 232, 0))'
                          : breathPhase === 'hold'
                            ? 'radial-gradient(circle, rgba(212, 197, 232, 0.6), rgba(212, 197, 232, 0))'
                            : 'radial-gradient(circle, rgba(250, 218, 221, 0.6), rgba(250, 218, 221, 0))',
                        animation: `pulse-bg 2s ease-in-out infinite`,
                      }}
                    />
                  )}

                  <div className="relative z-10 space-y-4">
                    {/* Header */}
                    <div className="flex items-center gap-3">
                      <div className="text-2xl animate-bounce" style={{ animationDuration: '1.5s' }}>🧘‍♀️</div>
                      <div className="flex-1">
                        <div
                          style={{
                            fontSize: '0.875rem',
                            color: '#747474',
                            display: 'flex',
                            gap: '8px',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            fontWeight: 500,
                            fontFamily: 'Plus Jakarta Sans, sans-serif'
                          }}
                        >
                          <span>Hít thở 3 lần để chuẩn bị</span>
                          {isBreathing && (
                            <>
                              <span>•</span>
                              <span>Chu kỳ {breathCycle + 1}/3</span>
                              <span>•</span>
                              <span>
                                {breathPhase === 'inhale' ? 'Hít vào' : breathPhase === 'hold' ? 'Giữ' : 'Thở ra'}
                              </span>
                            </>
                          )}
                        </div>
                        {isBreathing && (
                          <p style={{ fontSize: '0.688rem', color: '#76D1CC', fontWeight: 500, marginTop: '2px', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
                            {breathTimeRemaining}s
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Main Breathing Animation */}
                    {isBreathing && (
                      <div className="flex justify-center items-center py-8 relative">
                        {/* Outer glow ring */}
                        <div
                          className="absolute rounded-full"
                          style={{
                            width: breathPhase === 'inhale' ? '160px' : breathPhase === 'hold' ? '160px' : '100px',
                            height: breathPhase === 'inhale' ? '160px' : breathPhase === 'hold' ? '160px' : '100px',
                            background: breathPhase === 'inhale'
                              ? 'radial-gradient(circle, rgba(201, 229, 233, 0.4), rgba(201, 229, 233, 0))'
                              : breathPhase === 'hold'
                                ? 'radial-gradient(circle, rgba(230, 223, 239, 0.4), rgba(230, 223, 239, 0))'
                                : 'radial-gradient(circle, rgba(251, 231, 213, 0.4), rgba(251, 231, 213, 0))',
                            transition: breathPhase === 'exhale' ? 'all 6s ease-in-out' : 'all 4s ease-in-out',
                          }}
                        />

                        {/* Main breathing sphere */}
                        <div
                          className="relative z-10 rounded-full flex items-center justify-center"
                          style={{
                            width: breathPhase === 'inhale' ? '120px' : breathPhase === 'hold' ? '120px' : '80px',
                            height: breathPhase === 'inhale' ? '120px' : breathPhase === 'hold' ? '120px' : '80px',
                            background: breathPhase === 'inhale'
                              ? 'linear-gradient(135deg, #B8E5E8 0%, #D4C5E8 100%)'
                              : breathPhase === 'hold'
                                ? 'linear-gradient(135deg, #D4C5E8 0%, #8B7AA8 100%)'
                                : 'linear-gradient(135deg, #FADADD 0%, #F4A896 100%)',
                            boxShadow: breathPhase === 'inhale'
                              ? '0 0 40px rgba(201, 229, 233, 0.9), inset -2px -2px 8px rgba(255, 255, 255, 0.4)'
                              : breathPhase === 'hold'
                                ? '0 0 40px rgba(230, 223, 239, 0.9), inset -2px -2px 8px rgba(255, 255, 255, 0.4)'
                                : '0 0 20px rgba(251, 231, 213, 0.7), inset -2px -2px 8px rgba(255, 255, 255, 0.2)',
                            transition: breathPhase === 'exhale' ? 'all 6s ease-in-out' : 'all 4s ease-in-out',
                            backdropFilter: 'blur(2px)',
                          }}
                        >
                          <div className="text-center">
                            <p style={{ fontSize: '0.875rem', color: '#2D2438', fontWeight: 600, marginTop: '8px' }}>
                              {breathTimeRemaining}s
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Phase progress indicator */}
                    {isBreathing && (
                      <div className="space-y-2">
                        <div
                          className="h-1.5 rounded-full overflow-hidden relative"
                          style={{
                            background: 'rgba(168, 155, 185, 0.15)',
                          }}
                        >
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${breathPhaseProgress}%`,
                              background: breathPhase === 'inhale'
                                ? 'linear-gradient(90deg, #76D1CC 0%, #E6DFEF 100%)'
                                : breathPhase === 'hold'
                                  ? 'linear-gradient(90deg, #E6DFEF 0%, #76D1CC 100%)'
                                  : 'linear-gradient(90deg, #FBE7D5 0%, #E9DFD2 100%)',
                              boxShadow: breathPhase === 'inhale'
                                ? '0 0 12px rgba(201, 229, 233, 0.6)'
                                : breathPhase === 'hold'
                                  ? '0 0 12px rgba(230, 223, 239, 0.6)'
                                  : '0 0 8px rgba(251, 231, 213, 0.6)',
                            }}
                          />
                        </div>

                        {/* Cycle dots */}
                        <div className="flex justify-center gap-2 py-2">
                          {[0, 1, 2].map((cycle) => (
                            <div
                              key={cycle}
                              className="transition-all duration-300"
                              style={{
                                width: cycle < breathCycle ? '20px' : cycle === breathCycle ? '24px' : '8px',
                                height: '8px',
                                borderRadius: '4px',
                                background: cycle < breathCycle
                                  ? '#76D1CC'
                                  : cycle === breathCycle
                                    ? 'linear-gradient(90deg, #76D1CC 0%, #E6DFEF 100%)'
                                    : 'rgba(168, 155, 185, 0.2)',
                                boxShadow: cycle === breathCycle ? '0 0 8px rgba(201, 229, 233, 0.6)' : 'none',
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Inactive state - Start button */}
                    {!isBreathing && (
                      <div className="space-y-3">
                        <button
                          onClick={startBreathing}
                          className="w-full py-3 rounded-2xl transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
                          style={{
                            background: 'linear-gradient(135deg, #76D1CC 0%, #B8DBE0 100%)',
                            color: '#747474',
                            fontSize: '0.875rem',
                            fontWeight: 500,
                            fontFamily: 'Plus Jakarta Sans, sans-serif',
                            boxShadow: '0 4px 16px rgba(201, 229, 233, 0.4)',
                            cursor: 'pointer',
                            border: 'none'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = 'linear-gradient(135deg, #B8DBE0 0%, #A8D1D8 100%)';
                            e.currentTarget.style.boxShadow = '0 8px 24px rgba(201, 229, 233, 0.6)';
                            e.currentTarget.style.transform = 'translateY(-2px)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'linear-gradient(135deg, #76D1CC 0%, #B8DBE0 100%)';
                            e.currentTarget.style.boxShadow = '0 4px 16px rgba(201, 229, 233, 0.4)';
                            e.currentTarget.style.transform = 'translateY(0)';
                          }}
                        >
                          Bắt đầu hít thở →
                        </button>

                        {/* Info text */}
                        <p style={{
                          fontSize: '0.75rem',
                          color: '#8B7AA8',
                          textAlign: 'center',
                          lineHeight: '1.5',
                          fontStyle: 'italic'
                        }}>
                          3s hít  •  3s giữ  •  3s thở (3 chu kỳ = 27 giây)
                        </p>
                      </div>
                    )}

                    {/* Completion message */}
                    {breathCompleted && !isBreathing && (
                      <div
                        className="text-center p-4 rounded-2xl fade-in"
                        style={{
                          background: 'linear-gradient(135deg, rgba(184, 229, 232, 0.2) 0%, rgba(212, 197, 232, 0.15) 100%)',
                          border: '1px solid rgba(184, 229, 232, 0.4)',
                        }}
                      >
                        <p style={{ fontSize: '0.875rem', color: '#2D2438', fontWeight: 500 }}>
                          ✨ Bạn đã chuẩn bị tâm trí. Năng lượng của bạn sẵn sàng.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Main Input Card - Stronger Visual Hierarchy */}
              <div
                className="rounded-3xl p-6 relative overflow-hidden"
                style={{
                  background: '#FFFFFF',
                  boxShadow: '0 12px 48px rgba(139, 122, 168, 0.12)',
                  border: '1.5px solid rgba(184, 229, 232, 0.3)',
                }}
              >
                <div className="relative">
                  <Textarea
                    value={question}
                    onChange={(e) => {
                      if (e.target.value.length <= 1000) {
                        setQuestion(e.target.value);
                      }
                    }}
                    placeholder="Ví dụ: Tôi nên làm gì tiếp theo với công việc hiện tại?"
                    className="border-0 focus-visible:ring-0 px-0 resize-none relative z-10"
                    style={{
                      background: 'transparent',
                      color: '#2D2438',
                      lineHeight: '1.6',
                      height: '200px',
                      overflowY: 'auto',
                      fontFamily: 'Plus Jakarta Sans, sans-serif',
                      fontSize: '1rem',
                      paddingRight: '0px',
                    }}
                    autoFocus
                    rows={3}
                  />
                </div>

                <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100 relative z-10">
                  <p style={{ fontSize: '0.75rem', color: '#8B7AA8' }}>
                    {question.length > 0 ? `${question.length}/1000 ký tự` : 'Viết câu hỏi của bạn'}
                  </p>
                  <div className="flex items-center gap-2">
                    {question.length > 20 && (
                      <p style={{ fontSize: '0.75rem', color: '#76D1CC', fontWeight: 600 }}>
                        ✓ Tốt
                      </p>
                    )}
                    {question.length > 0 && (
                      <button
                        onClick={() => setQuestion('')}
                        className="interactive transition-all duration-300"
                        style={{
                          color: '#8B7AA8',
                          cursor: 'pointer',
                          background: 'transparent',
                          border: 'none',
                          fontSize: '0.75rem',
                          fontWeight: 500,
                          padding: '2px 6px',
                          textDecoration: 'underline'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.color = '#5D4E75';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.color = '#8B7AA8';
                        }}
                        title="Xóa câu hỏi"
                      >
                        Xóa
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Example Questions - Quick Suggestions */}
              <div className="space-y-2">
                <p style={{ fontSize: '0.875rem', color: '#5D4E75', fontWeight: 500 }}>
                  💭 Gợi ý câu hỏi:
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    'Ngày mới của tôi thế nào?',
                    'Tôi cần học hỏi gì?',
                    'Năng lượng nào cần hướng tới?',
                  ].map((example, idx) => (
                    <button
                      key={idx}
                      onClick={() => setQuestion(example)}
                      className="interactive transition-all duration-300"
                      style={{
                        padding: '6px 14px',
                        borderRadius: '16px',
                        background: 'rgba(230, 223, 239, 0.3)',
                        border: '1px solid rgba(168, 155, 185, 0.25)',
                        fontSize: '0.875rem',
                        color: '#5D4E75',
                        transition: 'all 0.3s ease',
                        cursor: 'pointer'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'rgba(230, 223, 239, 0.6)';
                        e.currentTarget.style.borderColor = 'rgba(168, 155, 185, 0.5)';
                        e.currentTarget.style.color = '#2D2438';
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(230, 223, 239, 0.3)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(230, 223, 239, 0.3)';
                        e.currentTarget.style.borderColor = 'rgba(168, 155, 185, 0.25)';
                        e.currentTarget.style.color = '#5D4E75';
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>

              {/* CTA Button - Enhanced States */}
              <Button
                onClick={handleQuestionSubmit}
                disabled={!question.trim() || loading}
                className="w-full h-14 rounded-2xl transition-all duration-500"
                style={{
                  background: question.trim()
                    ? 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)' // Lavender → Aqua
                    : 'rgba(230, 223, 239, 0.3)', // Soft lavender
                  color: question.trim() ? '#2D2438' : '#A89BB9', // Dark purple text
                  fontWeight: 500,
                  boxShadow: question.trim()
                    ? '0 6px 24px rgba(159, 216, 214, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.3) inset' // Aqua glow
                    : 'none',
                }}
                onMouseEnter={(e) => {
                  if (question.trim() && !loading) {
                    e.currentTarget.style.background = 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)'; // Lighter on hover
                    e.currentTarget.style.boxShadow = '0 8px 32px rgba(159, 216, 214, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.4) inset';
                    e.currentTarget.style.transform = 'translateY(-3px)';
                    e.currentTarget.style.color = '#1F1833'; // Slightly darker on hover
                  }
                }}
                onMouseLeave={(e) => {
                  if (question.trim() && !loading) {
                    e.currentTarget.style.background = 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)';
                    e.currentTarget.style.boxShadow = '0 6px 24px rgba(159, 216, 214, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.3) inset';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.color = '#2D2438';
                  }
                }}
              >
                {loading ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 rounded-full border-2 border-transparent border-t-current animate-spin" />
                    Đang phân tích...
                  </div>
                ) : (
                  question.trim() ? 'Bắt đầu trải bài ✨' : 'Nhập câu hỏi để tiếp tục'
                )}
              </Button>
            </div>
          )}

          {/* NEW: Step 2: Spread Selection */}
          {step === 'spread-select' && (
            <div className="space-y-6">
              <div className="text-center space-y-3">
                <div className="text-4xl">✨</div>
                <p style={{
                  fontSize: '0.875rem',
                  color: '#5D4E75',
                  lineHeight: '1.7'
                }}>
                  Câu hỏi của bạn: <span style={{ fontStyle: 'italic' }}>"{question}"</span>
                </p>
              </div>

              {/* Spread options grid */}
              <div className="space-y-3">
                {suggestedSpreads.length > 0 ? (
                  suggestedSpreads.map((spread) => (
                    <button
                      key={spread.id}
                      onClick={() => handleSpreadSelect(spread)}
                      className="w-full text-left rounded-3xl p-6 soft-shadow card-hover interactive transition-all"
                      style={{
                        background: 'linear-gradient(135deg, #FFFFFF 0%, #F9F5F1 100%)',
                        boxShadow: '0 4px 20px rgba(139, 122, 168, 0.08)',
                        border: '2px solid rgba(212, 197, 232, 0.3)', // mystic-lavender border
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'linear-gradient(135deg, #C5B8E0 0%, #F0EBF5 100%)';
                        e.currentTarget.style.borderColor = 'rgba(139, 122, 168, 0.6)';
                        e.currentTarget.style.boxShadow = '0 12px 40px rgba(139, 122, 168, 0.25)';
                      }}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 space-y-2">
                            <h4 style={{
                              color: '#2D2438',
                              fontFamily: 'Lora, serif',
                              fontSize: '1.125rem',
                              fontWeight: 600
                            }}>
                              {spread.name}
                            </h4>
                            <p style={{
                              fontSize: '0.875rem',
                              color: '#5D4E75',
                              lineHeight: '1.6'
                            }}>
                              {spread.description}
                            </p>
                            {/* NEW: Show reason from LLM */}
                            <div
                              className="rounded-lg p-2 mt-2"
                              style={{
                                background: 'rgba(201, 229, 233, 0.2)',
                                borderLeft: '3px solid #76D1CC'
                              }}
                            >
                              <p style={{
                                fontSize: '0.75rem',
                                color: '#5D4E75',
                                fontStyle: 'italic'
                              }}>
                                💡 {spread.reason}
                              </p>
                            </div>
                          </div>
                          <ArrowRight className="w-5 h-5 flex-shrink-0" style={{ color: '#76D1CC' }} />
                        </div>

                        {/* Position cards preview */}
                        <div className="flex gap-2 pt-2">
                          {spread.positions.map((_, index) => (
                            <div
                              key={index}
                              className="rounded"
                              style={{
                                width: '32px',
                                height: '48px',
                                background: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
                                opacity: 0.8
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    </button>
                  ))
                ) : (
                  // Fallback if no suggestions (shouldn't happen)
                  spreads.map((spread) => (
                    <button
                      key={spread.id}
                      onClick={() => handleSpreadSelect(spread)}
                      className="w-full text-left rounded-3xl p-6 soft-shadow card-hover interactive transition-all"
                      style={{
                        background: 'linear-gradient(135deg, #FFFFFF 0%, #F9F5F1 100%)',
                        boxShadow: '0 4px 20px rgba(139, 122, 168, 0.08)',
                        border: '2px solid rgba(212, 197, 232, 0.3)', // mystic-lavender border
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'linear-gradient(135deg, #D4C5E8 0%, #F9F5F1 100%)';
                        e.currentTarget.style.borderColor = 'rgba(139, 122, 168, 0.5)';
                        e.currentTarget.style.boxShadow = '0 8px 32px rgba(139, 122, 168, 0.2)';
                      }}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 space-y-2">
                            <h4 style={{
                              color: '#2D2438',
                              fontFamily: 'Lora, serif',
                              fontSize: '1.125rem',
                              fontWeight: 600
                            }}>
                              {spread.name}
                            </h4>
                            <p style={{
                              fontSize: '0.875rem',
                              color: '#5D4E75',
                              lineHeight: '1.6'
                            }}>
                              {spread.description}
                            </p>
                          </div>
                          <ArrowRight className="w-5 h-5 flex-shrink-0" style={{ color: '#76D1CC' }} />
                        </div>

                        <div className="flex gap-2 pt-2">
                          {spread.positions.map((_, index) => (
                            <div
                              key={index}
                              className="rounded"
                              style={{
                                width: '32px',
                                height: '48px',
                                background: 'linear-gradient(135deg, #E6DFEF 0%, #76D1CC 100%)',
                                opacity: 0.6
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>

              {/* Back button */}
              <Button
                onClick={() => {
                  setStep('input');
                  setSuggestedSpreads([]);
                }}
                className="w-full h-12 rounded-xl"
                style={{
                  background: 'transparent',
                  color: '#5D4E75',
                  border: '1px solid rgba(74, 74, 74, 0.2)'
                }}
              >
                Quay lại
              </Button>
            </div>
          )}

          {/* Step 3: Card Reading */}
          {step === 'reading' && (
            <div className="space-y-4">
              {/* ENHANCED Progress Header - Always visible */}
              <div
                className="sticky top-0 z-20 rounded-2xl p-4 mb-4"
                style={{
                  background: 'rgba(255, 255, 255, 0.95)',
                  backdropFilter: 'blur(12px)',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <p style={{ fontSize: '0.875rem', color: '#5D4E75', fontWeight: 500 }}>
                    Lá bài {cards.filter(c => c.revealed).length}/{cards.length} đã mở
                  </p>
                  <p className="affirmation" style={{ fontSize: '0.75rem' }}>
                    {cards.filter(c => c.revealed).length === cards.length
                      ? '✨ Hoàn thành'
                      : 'Vuốt sang phải để mở lá tiếp theo'}
                  </p>
                </div>

                {/* Visual Progress Bar */}
                <div
                  className="h-2 rounded-full overflow-hidden"
                  style={{ background: 'rgba(168, 155, 185, 0.2)' }}
                >
                  <div
                    className="h-full transition-all duration-500 rounded-full"
                    style={{
                      width: `${(cards.filter(c => c.revealed).length / cards.length) * 100}%`,
                      background: 'linear-gradient(90deg, #76D1CC 0%, #E6DFEF 100%)',
                      boxShadow: '0 0 8px rgba(118, 209, 204, 0.4)'
                    }}
                  />
                </div>
              </div>

              <div className="text-center space-y-2">
                <p className="affirmation">
                  Chạm vào từng lá bài để mở
                </p>
              </div>

              {/* Slider */}
              <div className="relative">
                {/* Cards Slider */}
                <div
                  ref={readingSliderRef}
                  onScroll={handleReadingScroll}
                  className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide pb-2"
                  style={{
                    scrollBehavior: 'smooth',
                    WebkitOverflowScrolling: 'touch',
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                  }}
                >
                  {cards.map((card) => (
                    <div
                      key={card.id}
                      className="flex-shrink-0 w-full snap-center px-1"
                    >
                      <div
                        className="rounded-2xl p-5 soft-shadow w-full max-w-md mx-auto transition-all duration-500"
                        style={{
                          background: 'rgba(255, 255, 255, 0.9)',
                          backdropFilter: 'blur(12px)',
                          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
                        }}
                      >
                        {/* Compact closed state */}
                        {!card.revealed && (
                          <div className="space-y-3">
                            {/* Position badge - smaller */}
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="inline-block rounded-full px-3 py-1"
                                style={{
                                  fontSize: '0.625rem',
                                  fontWeight: 600,
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.05em',
                                  background: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
                                  boxShadow: '0 4px 12px rgba(160, 135, 198, 0.4)',
                                  color: '#3A2F52'
                                }}
                              >
                                ✨ {card.position}
                              </span>
                            </div>

                            {/* Card flip button - reduced height */}
                            <button
                              onClick={() => !card.revealed && handleCardFlip(card.id)}
                              disabled={card.revealed || flippingCardId === card.id}
                              className="relative w-full interactive"
                              style={{
                                perspective: '1000px',
                                height: '200px',
                              }}
                            >
                              {flippingCardId === card.id && (
                                <div
                                  className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl"
                                  style={{
                                    background: 'rgba(230, 223, 239, 0.95)',
                                    backdropFilter: 'blur(8px)',
                                  }}
                                >
                                  <div className="flex flex-col items-center gap-2">
                                    <div className="relative w-12 h-12">
                                      <div className="card-reveal-orbit">
                                        <div className="card-reveal-particle" style={{ '--delay': '0s' } as React.CSSProperties}>✨</div>
                                        <div className="card-reveal-particle" style={{ '--delay': '-0.4s' } as React.CSSProperties}>🌙</div>
                                        <div className="card-reveal-particle" style={{ '--delay': '-0.8s' } as React.CSSProperties}>⭐</div>
                                      </div>
                                      <div className="absolute inset-0 flex items-center justify-center">
                                        <div className="text-xl card-reveal-pulse">🔮</div>
                                      </div>
                                    </div>
                                    <p style={{
                                      fontSize: '0.688rem',
                                      color: '#5D4E75',
                                      fontStyle: 'italic',
                                    }}>
                                      Khai mở...
                                    </p>
                                  </div>
                                </div>
                              )}

                              <div
                                className={`card-flip-inner ${card.revealed ? 'flipped' : ''}`}
                                style={{
                                  position: 'relative',
                                  width: '100%',
                                  height: '100%',
                                  transformStyle: 'preserve-3d',
                                  transition: 'transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)',
                                }}
                              >
                                {/* Card Back */}
                                <div
                                  className="card-face card-back rounded-2xl soft-shadow flex items-center justify-center card-hover"
                                  style={{
                                    position: 'absolute',
                                    width: '100%',
                                    height: '100%',
                                    backfaceVisibility: 'hidden',
                                    background: 'linear-gradient(135deg, #5D4E75 0%, #8B7AA8 50%, #C5B8E0 100%)',
                                    boxShadow: '0 4px 20px rgba(93, 78, 117, 0.3)',
                                  }}
                                >
                                  <div className="text-5xl gentle-pulse emoji-tap">🎴</div>
                                </div>

                                {/* Card Front */}
                                <div
                                  className="card-face card-front rounded-2xl soft-shadow flex items-center justify-center"
                                  style={{
                                    position: 'absolute',
                                    width: '100%',
                                    height: '100%',
                                    backfaceVisibility: 'hidden',
                                    transform: 'rotateY(180deg)',
                                    background: 'linear-gradient(135deg, #FEFDFB 0%, #F9F5F1 100%)',
                                    boxShadow: '0 0 24px rgba(184, 229, 232, 0.5)',
                                    padding: '6px',
                                  }}
                                >
                                  {card.imageUrl ? (
                                    <img
                                      src={card.imageUrl}
                                      alt={card.name}
                                      className="w-full h-full object-cover rounded-xl"
                                      loading="lazy"
                                    />
                                  ) : (
                                    <div className="text-3xl">🎴</div>
                                  )}
                                </div>
                              </div>
                            </button>

                            {/* CTA Text - smaller */}
                            <div className="text-center">
                              <p style={{
                                fontSize: '0.8125rem',
                                color: '#5D4E75',
                                fontStyle: 'italic'
                              }}>
                                Chạm để mở
                              </p>
                            </div>
                          </div>
                        )}

                        {/* OPTIMIZED Revealed state - Compact */}
                        {card.revealed && (
                          <div className="space-y-3 fade-in">
                            {/* Header row: Position + Reversed indicator */}
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="inline-block rounded-full px-3 py-1"
                                style={{
                                  fontSize: '0.625rem',
                                  fontWeight: 600,
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.05em',
                                  background: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
                                  boxShadow: '0 4px 12px rgba(160, 135, 198, 0.4)',
                                  color: '#3A2F52'
                                }}
                              >
                                ✨ {card.position}
                              </span>

                              {card.reversed && (
                                <span
                                  className="inline-block rounded-full px-2 py-0.5"
                                  style={{
                                    fontSize: '0.625rem',
                                    background: 'rgba(244, 168, 150, 0.2)',
                                    color: '#F4A896',
                                    fontWeight: 500
                                  }}
                                >
                                  ↻ Ngược
                                </span>
                              )}
                            </div>

                            {/* Card Title - Compact */}
                            <div className="text-center">
                              <h3 style={{
                                fontSize: '1.25rem',
                                fontWeight: 700,
                                color: '#2D2438',
                                fontFamily: 'Lora, serif',
                                lineHeight: '1.2'
                              }}>
                                {card.name}
                              </h3>
                            </div>

                            {/* Image + Meaning: Side-by-side on all screens */}
                            <div className="flex gap-3 items-start">
                              {/* Image - Smaller, always left */}
                              {card.imageUrl && (
                                <button
                                  onClick={() => setExpandedCardImage(card.imageUrl!)}
                                  className="rounded-lg overflow-hidden interactive hover:scale-105 transition-all flex-shrink-0"
                                  style={{
                                    width: '70px',
                                    height: '105px',
                                    background: 'linear-gradient(135deg, #F9F5F1 0%, #FEFDFB 100%)',
                                    border: '1px solid rgba(230, 223, 239, 0.4)',
                                    cursor: 'pointer',
                                    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)'
                                  }}
                                >
                                  <img
                                    src={card.imageUrl}
                                    alt={card.name}
                                    className="w-full h-full object-contain"
                                    style={{
                                      transform: card.reversed ? 'rotate(180deg)' : 'none',
                                    }}
                                  />
                                </button>
                              )}

                              {/* Meaning - Compact text */}
                              <div className="flex-1 min-w-0">
                                <div
                                  style={{
                                    fontSize: '0.8125rem',
                                    color: '#2D2438',
                                    lineHeight: '1.6',
                                  }}
                                >
                                  <MarkdownContent content={card.meaning} />
                                </div>
                              </div>
                            </div>

                            {/* Healing Message - Ultra compact */}
                            <div
                              className="rounded-lg px-3 py-2 text-center"
                              style={{
                                background: 'linear-gradient(135deg, #FADADD 0%, #FEFDFB 100%)',
                                borderLeft: '2px solid #F4A896',
                              }}
                            >
                              <p
                                style={{
                                  fontSize: '0.75rem',
                                  color: '#5D4E75',
                                  lineHeight: '1.5',
                                  fontStyle: 'italic',
                                }}
                              >
                                💝 {card.healingMessage}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div
                className="sticky z-20 flex justify-center"
                style={{
                  pointerEvents: 'none',
                }}
              >
                <div
                  className="rounded-full px-4 py-2 flex gap-3"
                  style={{
                    background: 'rgba(255, 255, 255, 0.9)',
                    backdropFilter: 'blur(8px)',
                    boxShadow: '0 2px 12px rgba(0, 0, 0, 0.1)',
                    pointerEvents: 'auto',
                  }}
                >
                  {cards.map((card, index) => (
                    <button
                      key={index}
                      onClick={() => {
                        if (readingSliderRef.current) {
                          readingSliderRef.current.scrollTo({
                            left: index * readingSliderRef.current.offsetWidth,
                            behavior: 'smooth',
                          });
                        }
                      }}
                      className="transition-all duration-300 relative"
                      style={{
                        width: currentReadingCardIndex === index ? '32px' : '10px',
                        height: '10px',
                        borderRadius: '5px',
                        background: card.revealed
                          ? (currentReadingCardIndex === index ? '#76D1CC' : '#8B7AA8')
                          : (currentReadingCardIndex === index ? 'rgba(118, 209, 204, 0.4)' : 'rgba(168, 155, 185, 0.3)'),
                        cursor: 'pointer',
                        boxShadow: currentReadingCardIndex === index
                          ? '0 0 8px rgba(118, 209, 204, 0.6)'
                          : 'none',
                      }}
                      title={`${card.position}${card.revealed ? ' ✓' : ''}`}
                    >
                      {/* Checkmark for revealed cards */}
                      {card.revealed && currentReadingCardIndex !== index && (
                        <div
                          className="absolute inset-0 flex items-center justify-center"
                          style={{ fontSize: '6px' }}
                        >
                          ✓
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {allCardsRevealed && (
                <div
                  className="sticky bottom-4 z-20 flex justify-center pt-4"
                >
                  <Button
                    onClick={handleRequestSummary}
                    disabled={isSummarizing}
                    className="w-full max-w-xs h-16 rounded-2xl soft-shadow interactive relative overflow-hidden"
                    style={{
                      background: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
                      color: '#2D2438',
                      fontSize: '1rem',
                      fontWeight: 600,
                      opacity: isSummarizing ? 0.7 : 1,
                      boxShadow: '0 8px 32px rgba(118, 209, 204, 0.5)',
                    }}
                    onMouseEnter={(e) => {
                      if (question.trim() && !loading) {
                        e.currentTarget.style.background = 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)';
                        e.currentTarget.style.boxShadow = '0 8px 32px rgba(159, 216, 214, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.4) inset';
                        e.currentTarget.style.transform = 'translateY(-3px)';
                        e.currentTarget.style.color = '#1F1833';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (question.trim() && !loading) {
                        e.currentTarget.style.background = 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)';
                        e.currentTarget.style.boxShadow = '0 6px 24px rgba(159, 216, 214, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.3) inset';
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.color = '#2D2438';
                      }
                    }}
                  >
                    <div className="flex items-center justify-center gap-3">
                      {isSummarizing ? (
                        <>
                          <div className="w-4 h-4 rounded-full border-2 border-transparent border-t-current animate-spin" />
                          <span>Đang tổng hợp...</span>
                        </>
                      ) : (
                        <>
                          <span className="text-xl">✨</span>
                          <div className="text-left">
                            <div>Tổng kết & Lời khuyên</div>
                          </div>
                        </>
                      )}
                    </div>
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Step: Clarify Reading Display (same as normal reading) */}
          {step === 'clarify-reading' && (
            <div className="space-y-4">
              <div
                className="sticky top-0 z-20 rounded-2xl p-4 mb-4"
                style={{
                  background: 'rgba(255, 255, 255, 0.95)',
                  backdropFilter: 'blur(12px)',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <p style={{ fontSize: '0.875rem', color: '#5D4E75', fontWeight: 500 }}>
                    Lá bài {cards.filter(c => c.revealed).length}/{cards.length} đã mở
                  </p>
                  <p className="affirmation" style={{ fontSize: '0.75rem' }}>
                    {cards.filter(c => c.revealed).length === cards.length
                      ? '✨ Hoàn thành'
                      : 'Vuốt sang phải để mở lá tiếp theo'}
                  </p>
                </div>

                {/* Visual Progress Bar */}
                <div
                  className="h-2 rounded-full overflow-hidden"
                  style={{ background: 'rgba(168, 155, 185, 0.2)' }}
                >
                  <div
                    className="h-full transition-all duration-500 rounded-full"
                    style={{
                      width: `${(cards.filter(c => c.revealed).length / cards.length) * 100}%`,
                      background: 'linear-gradient(90deg, #76D1CC 0%, #E6DFEF 100%)',
                      boxShadow: '0 0 8px rgba(118, 209, 204, 0.4)'
                    }}
                  />
                </div>
              </div>

              <div className="text-center space-y-2">
                <p className="affirmation">
                  Chạm vào từng lá bài để mở
                </p>
              </div>

              <div className="relative">
                <div
                  ref={readingSliderRef}
                  onScroll={handleReadingScroll}
                  className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide pb-2"
                  style={{
                    scrollBehavior: 'smooth',
                    WebkitOverflowScrolling: 'touch',
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                  }}
                >
                  {cards.map((card) => (
                    <div
                      key={card.id}
                      className="flex-shrink-0 w-full snap-center px-1"
                    >
                      <div
                        className="rounded-2xl p-5 soft-shadow w-full max-w-md mx-auto transition-all duration-500"
                        style={{
                          background: 'rgba(255, 255, 255, 0.9)',
                          backdropFilter: 'blur(12px)',
                          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
                        }}
                      >
                        {/* Compact closed state */}
                        {!card.revealed && (
                          <div className="space-y-3">
                            {/* Position badge at top */}
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="inline-block rounded-full px-3 py-1"
                                style={{
                                  fontSize: '0.625rem',
                                  fontWeight: 600,
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.05em',
                                  background: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
                                  boxShadow: '0 4px 12px rgba(160, 135, 198, 0.4)',
                                  color: '#3A2F52'
                                }}
                              >
                                ✨ {card.position}
                              </span>
                            </div>

                            {/* Card flip button */}
                            <button
                              onClick={() => !card.revealed && handleCardFlip(card.id)}
                              disabled={card.revealed || flippingCardId === card.id}
                              className="relative w-full interactive"
                              style={{
                                perspective: '1000px',
                                height: '200px',
                              }}
                            >
                              {/* Card Flip Loading Overlay */}
                              {flippingCardId === card.id && (
                                <div
                                  className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl"
                                  style={{
                                    background: 'rgba(230, 223, 239, 0.95)',
                                    backdropFilter: 'blur(8px)',
                                  }}
                                >
                                  <div className="flex flex-col items-center gap-2">
                                    <div className="relative w-12 h-12">
                                      <div className="card-reveal-orbit">
                                        <div className="card-reveal-particle" style={{ '--delay': '0s' } as React.CSSProperties}>✨</div>
                                        <div className="card-reveal-particle" style={{ '--delay': '-0.4s' } as React.CSSProperties}>🌙</div>
                                        <div className="card-reveal-particle" style={{ '--delay': '-0.8s' } as React.CSSProperties}>⭐</div>
                                      </div>
                                      <div className="absolute inset-0 flex items-center justify-center">
                                        <div className="text-xl card-reveal-pulse">🔮</div>
                                      </div>
                                    </div>
                                    <p style={{
                                      fontSize: '0.688rem',
                                      color: '#5D4E75',
                                      fontStyle: 'italic',
                                    }}>
                                      Khai mở...
                                    </p>
                                  </div>
                                </div>
                              )}

                              <div
                                className={`card-flip-inner ${card.revealed ? 'flipped' : ''}`}
                                style={{
                                  position: 'relative',
                                  width: '100%',
                                  height: '100%',
                                  transformStyle: 'preserve-3d',
                                  transition: 'transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)',
                                }}
                              >
                                {/* Card Back */}
                                <div
                                  className="card-face card-back rounded-2xl soft-shadow flex items-center justify-center card-hover"
                                  style={{
                                    position: 'absolute',
                                    width: '100%',
                                    height: '100%',
                                    backfaceVisibility: 'hidden',
                                    background: 'linear-gradient(135deg, #5D4E75 0%, #8B7AA8 50%, #C5B8E0 100%)',
                                    boxShadow: '0 4px 20px rgba(93, 78, 117, 0.3)',
                                  }}
                                >
                                  <div className="text-5xl gentle-pulse emoji-tap">🎴</div>
                                </div>

                                {/* Card Front */}
                                <div
                                  className="card-face card-front rounded-2xl soft-shadow flex items-center justify-center"
                                  style={{
                                    position: 'absolute',
                                    width: '100%',
                                    height: '100%',
                                    backfaceVisibility: 'hidden',
                                    transform: 'rotateY(180deg)',
                                    background: 'linear-gradient(135deg, #FEFDFB 0%, #F9F5F1 100%)',
                                    boxShadow: '0 0 24px rgba(184, 229, 232, 0.5)',
                                    padding: '6px',
                                  }}
                                >
                                  {card.imageUrl ? (
                                    <img
                                      src={card.imageUrl}
                                      alt={card.name}
                                      className="w-full h-full object-cover rounded-xl"
                                      loading="lazy"
                                    />
                                  ) : (
                                    <div className="text-3xl">🎴</div>
                                  )}
                                </div>
                              </div>
                            </button>

                            {/* CTA Text */}
                            <div className="text-center">
                              <p style={{
                                fontSize: '0.8125rem',
                                color: '#5D4E75',
                                fontStyle: 'italic'
                              }}>
                                Chạm để mở
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Expanded revealed state */}
                        {card.revealed && (
                          <div className="space-y-3 fade-in">
                            {/* Header row: Position + Reversed indicator */}
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="inline-block rounded-full px-3 py-1"
                                style={{
                                  fontSize: '0.625rem',
                                  fontWeight: 600,
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.05em',
                                  background: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
                                  boxShadow: '0 4px 12px rgba(160, 135, 198, 0.4)',
                                  color: '#3A2F52'
                                }}
                              >
                                ✨ {card.position}
                              </span>

                              {card.reversed && (
                                <span
                                  className="inline-block rounded-full px-2 py-0.5"
                                  style={{
                                    fontSize: '0.625rem',
                                    background: 'rgba(244, 168, 150, 0.2)',
                                    color: '#F4A896',
                                    fontWeight: 500
                                  }}
                                >
                                  ↻ Ngược
                                </span>
                              )}
                            </div>

                            {/* Card Title - Compact */}
                            <div className="text-center">
                              <h3 style={{
                                fontSize: '1.25rem',
                                fontWeight: 700,
                                color: '#2D2438',
                                fontFamily: 'Lora, serif',
                                lineHeight: '1.2'
                              }}>
                                {card.name}
                              </h3>
                            </div>

                            {/* Image + Meaning: Side-by-side on all screens */}
                            <div className="flex gap-3 items-start">
                              {/* Image - Smaller, always left */}
                              {card.imageUrl && (
                                <button
                                  onClick={() => setExpandedCardImage(card.imageUrl!)}
                                  className="rounded-lg overflow-hidden interactive hover:scale-105 transition-all flex-shrink-0"
                                  style={{
                                    width: '70px',
                                    height: '105px',
                                    background: 'linear-gradient(135deg, #F9F5F1 0%, #FEFDFB 100%)',
                                    border: '1px solid rgba(230, 223, 239, 0.4)',
                                    cursor: 'pointer',
                                    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.04)'
                                  }}
                                >
                                  <img
                                    src={card.imageUrl}
                                    alt={card.name}
                                    className="w-full h-full object-contain"
                                    style={{
                                      transform: card.reversed ? 'rotate(180deg)' : 'none',
                                    }}
                                  />
                                </button>
                              )}

                              {/* Meaning - Compact text */}
                              <div className="flex-1 min-w-0">
                                <div
                                  style={{
                                    fontSize: '0.8125rem',
                                    color: '#2D2438',
                                    lineHeight: '1.6',
                                  }}
                                >
                                  <MarkdownContent content={card.meaning} />
                                </div>
                              </div>
                            </div>

                            {/* Healing Message - Ultra compact */}
                            <div
                              className="rounded-lg px-3 py-2 text-center"
                              style={{
                                background: 'linear-gradient(135deg, #FADADD 0%, #FEFDFB 100%)',
                                borderLeft: '2px solid #F4A896',
                              }}
                            >
                              <p
                                style={{
                                  fontSize: '0.75rem',
                                  color: '#5D4E75',
                                  lineHeight: '1.5',
                                  fontStyle: 'italic',
                                }}
                              >
                                💝 {card.healingMessage}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div
                className="sticky z-20 flex justify-center"
                style={{
                  pointerEvents: 'none',
                }}
              >
                <div
                  className="rounded-full px-4 py-2 flex gap-3"
                  style={{
                    background: 'rgba(255, 255, 255, 0.9)',
                    backdropFilter: 'blur(8px)',
                    boxShadow: '0 2px 12px rgba(0, 0, 0, 0.1)',
                    pointerEvents: 'auto',
                  }}
                >
                  {cards.map((card, index) => (
                    <button
                      key={index}
                      onClick={() => {
                        if (readingSliderRef.current) {
                          readingSliderRef.current.scrollTo({
                            left: index * readingSliderRef.current.offsetWidth,
                            behavior: 'smooth',
                          });
                        }
                      }}
                      className="transition-all duration-300 relative"
                      style={{
                        width: currentReadingCardIndex === index ? '32px' : '10px',
                        height: '10px',
                        borderRadius: '5px',
                        background: card.revealed
                          ? (currentReadingCardIndex === index ? '#76D1CC' : '#8B7AA8')
                          : (currentReadingCardIndex === index ? 'rgba(118, 209, 204, 0.4)' : 'rgba(168, 155, 185, 0.3)'),
                        cursor: 'pointer',
                        boxShadow: currentReadingCardIndex === index
                          ? '0 0 8px rgba(118, 209, 204, 0.6)'
                          : 'none',
                      }}
                      title={`${card.position}${card.revealed ? ' ✓' : ''}`}
                    >
                      {/* Checkmark for revealed cards */}
                      {card.revealed && currentReadingCardIndex !== index && (
                        <div
                          className="absolute inset-0 flex items-center justify-center"
                          style={{ fontSize: '6px' }}
                        >
                          ✓
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* After all cards revealed, show clarification summary button */}
              {allCardsRevealed && (
                <div
                  className="sticky bottom-4 z-20 flex justify-center pt-4"
                >
                  <Button
                    onClick={handleRequestSummary}
                    disabled={isSummarizing}
                    className="w-full max-w-xs h-16 rounded-2xl soft-shadow interactive relative overflow-hidden"
                    style={{
                      background: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
                      color: '#2D2438',
                      fontSize: '1rem',
                      fontWeight: 600,
                      opacity: isSummarizing ? 0.7 : 1,
                      boxShadow: '0 8px 32px rgba(118, 209, 204, 0.5)',
                    }}
                    onMouseEnter={(e) => {
                      if (question.trim() && !loading) {
                        e.currentTarget.style.background = 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)';
                        e.currentTarget.style.boxShadow = '0 8px 32px rgba(159, 216, 214, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.4) inset';
                        e.currentTarget.style.transform = 'translateY(-3px)';
                        e.currentTarget.style.color = '#1F1833';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (question.trim() && !loading) {
                        e.currentTarget.style.background = 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)';
                        e.currentTarget.style.boxShadow = '0 6px 24px rgba(159, 216, 214, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.3) inset';
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.color = '#2D2438';
                      }
                    }}
                  >
                    <div className="flex items-center justify-center gap-3">
                      {isSummarizing ? (
                        <>
                          <div className="w-4 h-4 rounded-full border-2 border-transparent border-t-current animate-spin" />
                          <span>Đang tổng hợp...</span>
                        </>
                      ) : (
                        <>
                          <span className="text-xl">✨</span>
                          <div className="text-left">
                            <div>Tổng kết & Lời khuyên</div>
                          </div>
                        </>
                      )}
                    </div>
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Step 4: Summary */}
          {step === 'summary' && synthesis && (
            <div className="space-y-6">
              {/* Overall Message */}
              <div
                className="rounded-3xl p-6 soft-shadow text-center space-y-4"
                style={{
                  background: 'linear-gradient(135deg, #FFE5EC 0%, #FFF5E6 100%)',
                  border: '2px solid rgba(255, 182, 193, 0.4)',
                  boxShadow: '0 6px 24px rgba(255, 182, 193, 0.25)'
                }}
              >
                <div className="text-5xl breathe">✨</div>
                <h3 style={{
                  fontFamily: 'Lora, serif',
                  fontSize: '1.5rem',
                  color: '#2D2438'
                }}>
                  Thông điệp từ vũ trụ
                </h3>
                <div style={{
                  fontSize: '1rem',
                  color: '#2D2438',
                  lineHeight: '1.8'
                }}>
                  <MarkdownContent content={synthesis.overallMessage} />
                </div>
              </div>

              {/* Advice - Mystic Wisdom */}
              <div
                className="rounded-3xl p-6 soft-shadow space-y-4"
                style={{
                  background: 'linear-gradient(135deg, #C5B8E0 0%, #E8DFF5 100%)',
                  border: '2px solid rgba(160, 135, 198, 0.35)',
                  boxShadow: '0 6px 24px rgba(160, 135, 198, 0.2)'
                }}
              >
                <div className="flex items-center gap-2">
                  <div className="text-2xl">🌟</div>
                  <h4 style={{
                    fontFamily: 'Lora, serif',
                    color: '#2D2438'
                  }}>
                    Lời khuyên từ năng lượng vũ trụ
                  </h4>
                </div>
                <div className="space-y-3">
                  {synthesis.advice.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-3" style={{
                      background: 'rgba(255, 255, 255, 0.6)',
                      padding: '12px',
                      borderRadius: '12px'
                    }}>
                      <div style={{
                        color: '#8B7AA8',
                        fontSize: '1.25rem',
                        flexShrink: 0
                      }}>
                        ✓
                      </div>
                      <div style={{ flex: 1 }}>
                        <MarkdownContent content={item} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cautions Section */}
              <div
                className="rounded-3xl p-6 soft-shadow space-y-4"
                style={{
                  background: 'linear-gradient(135deg, #FFCFC9 0%, #FFE5E0 100%)',
                  border: '2px solid rgba(255, 160, 150, 0.3)'
                }}
              >
                <div className="flex items-center gap-2">
                  <div className="text-2xl">🌙</div>
                  <h4 style={{
                    fontFamily: 'Lora, serif',
                    color: '#2D2438'
                  }}>
                    Điều cần lưu ý
                  </h4>
                </div>
                <div className="space-y-3">
                  {synthesis.cautions.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-3" style={{
                      background: 'rgba(255, 255, 255, 0.6)',
                      padding: '12px',
                      borderRadius: '12px'
                    }}>
                      <div style={{
                        color: '#5D5B7E',
                        fontSize: '1.25rem',
                        flexShrink: 0
                      }}>
                        ⚠
                      </div>
                      <div style={{ flex: 1 }}>
                        <MarkdownContent content={item} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Energy Alignment */}
              <div
                className="rounded-3xl p-6 soft-shadow space-y-3"
                style={{
                  background: 'linear-gradient(135deg, #9FD8D6 0%, #D4F1EF 100%)',
                  border: '2px solid rgba(118, 209, 204, 0.35)',
                  boxShadow: '0 6px 24px rgba(118, 209, 204, 0.2)'
                }}
              >
                <div className="flex items-center gap-2">
                  <div className="text-2xl">🔮</div>
                  <h4 style={{
                    fontFamily: 'Lora, serif',
                    color: '#2D2438'
                  }}>
                    Cách align với năng lượng hiện tại
                  </h4>
                </div>
                <div style={{
                  fontSize: '0.875rem',
                  color: '#2D2438',
                  lineHeight: '1.7'
                }}>
                  <MarkdownContent content={synthesis.energyAlignment} />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3 pt-4">
                <Button
                  onClick={handleProceedToFollowUp}
                  className="w-full h-14 rounded-xl soft-shadow"
                  style={{
                    background: 'linear-gradient(135deg, #8B7AA8 0%, #D4C5E8 100%)',
                    color: '#FFFFFF',
                    boxShadow: '0 8px 24px rgba(139, 122, 168, 0.3)',
                  }}
                >
                  <div className="flex items-center justify-center gap-2">
                    <span>🌙</span>
                    <span>Xem thêm options (clarify / trải mới)</span>
                  </div>
                </Button>
              </div>

              {/* Individual Cards - Full Content Horizontal Scroll */}
              <details className="space-y-3">
                <summary
                  className="cursor-pointer text-center py-3 rounded-xl"
                  style={{
                    background: 'rgba(255, 255, 255, 0.6)',
                    color: '#5D4E75',
                    fontSize: '0.875rem'
                  }}
                >
                  Xem chi tiết từng lá bài ↓
                </summary>

                <div className="space-y-4">
                  {cards.map((card, index) => (
                    <div
                      key={index}
                      className="flex-shrink-0 w-full snap-center px-2 flex items-center justify-center"
                      style={{
                        minHeight: '620px',
                      }}
                    >
                      <div
                        key={index}
                        className="rounded-3xl p-6 soft-shadow w-full transition-all duration-500"
                        style={{
                          background: 'rgba(255, 255, 255, 0.85)',
                          backdropFilter: 'blur(12px)',
                          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
                        }}
                      >
                        <div className="space-y-4">
                          {/* Card Position Badge */}
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="inline-block rounded-full px-3 py-1"
                              style={{
                                fontSize: '0.625rem',
                                fontWeight: 600,
                                textTransform: 'uppercase',
                                letterSpacing: '0.05em',
                                background: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
                                boxShadow: '0 4px 12px rgba(160, 135, 198, 0.4)',
                                color: '#3A2F52'
                              }}
                            >
                              ✨ {card.position}
                              {card.reversed && ' (Lá bài ngược)'}
                            </span>
                          </div>

                          {/* Card Image */}
                          {card.imageUrl && (
                            <button
                              onClick={() => setExpandedCardImage(card.imageUrl!)}
                              className="rounded-2xl overflow-hidden mx-auto interactive hover:scale-110 transition-transform"
                              style={{
                                width: '100px',
                                height: '150px',
                                background: '#F0F0F0',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                border: '2px solid rgba(201, 229, 233, 0.3)',
                                cursor: 'pointer',
                              }}
                            >
                              <img
                                src={card.imageUrl}
                                alt={card.name}
                                className="w-full h-full object-contain"
                                style={{
                                  transform: card.reversed ? 'rotate(180deg)' : 'none',
                                  transformOrigin: 'center',
                                  transition: 'transform 200ms ease'
                                }}
                              />
                            </button>
                          )}

                          {/* Card Title */}
                          <div className="text-center">
                            <h3 style={{
                              fontSize: '1.375rem',
                              fontWeight: 700,
                              color: '#2D2438',
                              fontFamily: 'Lora, serif',
                            }}>
                              {card.name}
                            </h3>
                          </div>

                          {/* Card Meaning */}
                          <div
                            className="rounded-2xl p-4"
                            style={{
                              background: 'rgba(230, 223, 239, 0.15)',
                              border: '1px solid rgba(230, 223, 239, 0.3)',
                            }}
                          >
                            <div
                              style={{
                                fontSize: '0.9rem',
                                color: '#2D2438',
                                lineHeight: '1.8',
                              }}
                            >
                              <MarkdownContent content={card.meaning} />
                            </div>
                          </div>

                          {/* Healing Message */}
                          <div
                            className="rounded-2xl p-4 text-center"
                            style={{
                              background: 'linear-gradient(135deg, #FADADD 0%, #FEFDFB 100%)', // rose-quartz → cream
                              borderLeft: '4px solid #F4A896', // sunset-coral
                            }}
                          >
                            <p
                              style={{
                                fontSize: '0.875rem',
                                color: '#2D2438',
                                lineHeight: '1.7',
                                fontStyle: 'italic',
                              }}
                            >
                              💝 {card.healingMessage}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </details>
            </div>
          )}

          {/* Step 5: Follow-up Choice */}
          {step === 'follow-up-choice' && selectedSpread && (
            <div className="space-y-6">
              {/* Header */}
              <div className="text-center space-y-3">
                <div className="text-5xl breathe">🌟</div>
                <h3 style={{
                  fontFamily: 'Lora, serif',
                  color: '#2D2438',
                  fontSize: '1.5rem'
                }}>
                  Bạn muốn khám phá thêm không?
                </h3>
                <p style={{
                  fontSize: '0.875rem',
                  color: '#5D4E75',
                  lineHeight: '1.7',
                  maxWidth: '320px',
                  margin: '0 auto'
                }}>
                  Trong Tarot, hành trình không kết thúc ở một lần đọc. Hãy chọn bước tiếp theo của bạn.
                </p>
              </div>

              {/* Option 1: Clarify with suggested spread */}
              {(() => {
                return (
                  <button
                    onClick={() => {
                      handleSuggestClarifySpreads();
                    }}
                    className="w-full text-left rounded-3xl p-6 soft-shadow card-hover interactive"
                    style={{
                      background: 'linear-gradient(135deg, #C5B8E0 0%, #E8DFF5 100%)',
                      boxShadow: '0 4px 20px rgba(139, 122, 168, 0.1)',
                      border: '2px solid rgba(139, 122, 168, 0.3)',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'linear-gradient(135deg, #8B7AA8 0%, #D4C5E8 100%)';
                      e.currentTarget.style.borderColor = 'rgba(139, 122, 168, 0.6)';
                    }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-5 h-5" style={{ color: '#76D1CC' }} />
                          <h4 style={{
                            color: '#2D2438',
                            fontFamily: 'Plus Jakarta Sans, sans-serif',
                            fontWeight: 600,
                            fontSize: '1rem'
                          }}>
                            Gợi ý trải bài làm rõ
                          </h4>
                        </div>
                        <p style={{
                          fontSize: '0.875rem',
                          color: '#5D4E75',
                          lineHeight: '1.6'
                        }}>
                          Hệ thống gợi ý trải bài phù hợp để làm rõ hơn
                        </p>
                      </div>
                      <ArrowRight className="w-5 h-5 flex-shrink-0" style={{ color: '#747474' }} />
                    </div>
                  </button>
                );
              })()}

              {/* Option 2: Ask custom clarifying question */}
              <button
                onClick={() => {
                  // handleSuggestClarifyQuestions();
                  setStep('clarify-question');
                }}
                className="w-full text-left rounded-3xl p-6 soft-shadow card-hover interactive"
                style={{
                  background: 'linear-gradient(135deg, #FFCFC9 0%, #FFE5E0 100%)',
                  boxShadow: '0 4px 20px rgba(244, 168, 150, 0.1)',
                  border: '2px solid rgba(244, 168, 150, 0.25)',
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="text-xl">💭</div>
                      <h4 style={{
                        color: '#2D2438',
                        fontFamily: 'Plus Jakarta Sans, sans-serif',
                        fontWeight: 500,
                        fontSize: '1rem'
                      }}>
                        Tự đặt câu hỏi làm rõ
                      </h4>
                    </div>
                    <p style={{
                      fontSize: '0.875rem',
                      color: '#5D4E75',
                      lineHeight: '1.6'
                    }}>
                      Có điều gì bạn muốn làm rõ hơn từ lần đọc này?
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 flex-shrink-0" style={{ color: '#747474' }} />
                </div>
              </button>

              {/* Option 3: Completely new reading */}
              <button
                onClick={handleCompleteNewReading}
                className="w-full text-left rounded-3xl p-6 soft-shadow card-hover interactive"
                style={{
                  background: 'linear-gradient(135deg, #9FD8D6 0%, #D4F1EF 100%)',
                  boxShadow: '0 4px 20px rgba(74, 145, 153, 0.1)',
                  border: '2px solid rgba(74, 145, 153, 0.25)',
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <RotateCcw className="w-4 h-4" style={{ color: '#FFFFFF' }} />
                      <h4 style={{
                        color: '#2D2438',
                        fontFamily: 'Plus Jakarta Sans, sans-serif',
                        fontWeight: 500,
                        fontSize: '1rem'
                      }}>
                        Trải bài mới hoàn toàn
                      </h4>
                    </div>
                    <p style={{
                      fontSize: '0.875rem',
                      color: '#2D2438',
                      lineHeight: '1.6'
                    }}>
                      Chủ đề khác, năng lượng mới, câu hỏi khác
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 flex-shrink-0" style={{ color: '#747474' }} />
                </div>
              </button>

              <Button
                onClick={() => setStep('summary')}
                className="w-full h-12 rounded-xl"
                style={{
                  background: 'transparent',
                  color: '#5D4E75',
                  border: '1px solid rgba(74, 74, 74, 0.2)',
                  transition: 'all 180ms ease',
                }}
                onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
                  const el = e.currentTarget as HTMLButtonElement;
                  el.style.background = '#F9F5F1';
                  el.style.color = '#2D2438';
                  el.style.borderColor = 'rgba(74, 74, 74, 0.35)';
                  el.style.boxShadow = '0 6px 18px rgba(74,74,74,0.08)';
                  el.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
                  const el = e.currentTarget as HTMLButtonElement;
                  el.style.background = 'transparent';
                  el.style.color = '#5D4E75';
                  el.style.borderColor = '1px solid rgba(74, 74, 74, 0.2)';
                  el.style.boxShadow = '';
                  el.style.transform = 'translateY(0)';
                }}
              >
                Quay lại
              </Button>
            </div>
          )}

          {/* Step: Clarify Spread Selection */}
          {step === 'clarify-spread-select' && previousReading && (
            <div className="space-y-6">
              {/* Header */}
              <div className="text-center space-y-3">
                <div className="text-5xl breathe">🌟</div>
                <h3 style={{
                  fontFamily: 'Lora, serif',
                  color: '#2D2438',
                  fontSize: '1.5rem'
                }}>
                  Chọn cách trải bài làm rõ
                </h3>
                <p style={{
                  fontSize: '0.875rem',
                  color: '#5D4E75',
                  lineHeight: '1.7',
                  maxWidth: '320px',
                  margin: '0 auto'
                }}>
                  Hệ thống gợi ý spread phù hợp để làm rõ "{question}"
                </p>
              </div>

              {/* Previous Reading Context */}
              <div
                className="rounded-3xl p-5 soft-shadow"
                style={{
                  background: 'rgba(230, 223, 239, 0.3)',
                  border: '1px solid rgba(230, 223, 239, 0.3)',
                }}
              >
                <div className="flex flex-col items-center space-y-2 text-center">
                  <p style={{
                    fontSize: '0.95rem',
                    color: '#747474',
                    letterSpacing: '0.05em'
                  }}>
                    🔮 Câu hỏi gốc
                  </p>
                  <p style={{
                    fontSize: '0.875rem',
                    color: '#2D2438',
                    fontStyle: 'italic'
                  }}>
                    "{previousReading.question}"
                  </p>
                </div>
              </div>

              {/* Suggested Spreads */}
              <div className="space-y-3">
                {suggestedClarifySpreads.length > 0 ? (
                  suggestedClarifySpreads.map((spread) => (
                    <button
                      key={spread.id}
                      onClick={() => {
                        const selectedSpreadObj: Spread = {
                          id: String(spread.id),
                          name: spread.name,
                          description: spread.description,
                          positions: spread.positions,
                        };
                        handleCreateClarificationReading(question, selectedSpreadObj);
                      }}
                      className="w-full text-left rounded-3xl p-6 soft-shadow card-hover interactive transition-all"
                      style={{
                        background: 'linear-gradient(135deg, #FFFFFF 0%, #F9F5F1 100%)',
                        boxShadow: '0 4px 20px rgba(139, 122, 168, 0.08)',
                        border: '2px solid rgba(212, 197, 232, 0.3)', // mystic-lavender border
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'linear-gradient(135deg, #D4C5E8 0%, #F9F5F1 100%)';
                        e.currentTarget.style.borderColor = 'rgba(139, 122, 168, 0.5)';
                        e.currentTarget.style.boxShadow = '0 8px 32px rgba(139, 122, 168, 0.2)';
                      }}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 space-y-2">
                            <h4 style={{
                              color: '#2D2438',
                              fontFamily: 'Lora, serif',
                              fontSize: '1.125rem',
                              fontWeight: 600
                            }}>
                              {spread.name}
                            </h4>
                            <p style={{
                              fontSize: '0.875rem',
                              color: '#5D4E75',
                              lineHeight: '1.6'
                            }}>
                              {spread.description}
                            </p>
                            {spread.reason && (
                              <div
                                className="rounded-lg p-2 mt-2"
                                style={{
                                  background: 'rgba(201, 229, 233, 0.2)',
                                  borderLeft: '3px solid #76D1CC'
                                }}
                              >
                                <p style={{
                                  fontSize: '0.75rem',
                                  color: '#5D4E75',
                                  fontStyle: 'italic'
                                }}>
                                  💡 {spread.reason}
                                </p>
                              </div>
                            )}
                          </div>
                          <ArrowRight className="w-5 h-5 flex-shrink-0" style={{ color: '#76D1CC' }} />
                        </div>

                        <div className="flex gap-2 pt-2">
                          {spread.positions.map((_, index) => (
                            <div
                              key={index}
                              className="rounded"
                              style={{
                                width: '32px',
                                height: '48px',
                                background: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)', // mystic-lavender → aqua-mist
                                opacity: 0.8
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    </button>
                  ))
                ) : null}
              </div>

              {/* Back Button */}
              <Button
                onClick={() => setStep('follow-up-choice')}
                className="w-full h-12 rounded-xl"
                style={{
                  background: 'transparent',
                  color: '#5D4E75',
                  border: '1px solid rgba(74, 74, 74, 0.2)'
                }}
              >
                Quay lại
              </Button>
            </div>
          )}


          {/* Step: Clarify Question Selection */}
          {step === 'clarify-question' && previousReading && (
            <div className="space-y-6">
              {/* Header */}
              <div className="text-center space-y-3">
                <div className="text-5xl breathe">💭</div>
                <h3 style={{
                  fontFamily: 'Lora, serif',
                  color: '#2D2438',
                  fontSize: '1.5rem'
                }}>
                  Hãy đặt câu hỏi làm rõ
                </h3>
              </div>

              {/* Previous Reading Context */}
              <div
                className="rounded-3xl p-5 soft-shadow"
                style={{
                  background: 'rgba(230, 223, 239, 0.3)',
                  border: '1px solid rgba(230, 223, 239, 0.3)',
                }}
              >
                <div className="flex flex-col items-center space-y-2 text-center">
                  <p style={{
                    fontSize: '0.95rem',
                    color: '#747474',
                    letterSpacing: '0.05em'
                  }}>
                    🔮 Câu hỏi gốc
                  </p>
                  <p style={{
                    fontSize: '0.875rem',
                    color: '#2D2438',
                    fontStyle: 'italic'
                  }}>
                    "{previousReading.question}"
                  </p>
                </div>
              </div>

              <div
                className="rounded-3xl p-6 relative overflow-hidden"
                style={{
                  background: '#FFFFFF',
                  boxShadow: '0 12px 48px rgba(74, 74, 74, 0.12)',
                  border: '1px solid rgba(201, 229, 233, 0.3)',
                }}
              >
                <Textarea
                  value={question}
                  onChange={(e) => {
                    if (e.target.value.length <= 1000) {
                      setQuestion(e.target.value);
                    }
                  }}
                  placeholder="Ví dụ: Tôi nên làm gì tiếp theo với công việc hiện tại?"
                  className="border-0 focus-visible:ring-0 px-0 resize-none relative z-10"
                  style={{
                    background: 'transparent',
                    color: '#2D2438',
                    lineHeight: '1.6',
                    height: '200px',
                    overflowY: 'auto',
                    fontFamily: 'Plus Jakarta Sans, sans-serif',
                    fontSize: '1rem'
                  }}
                  autoFocus
                  rows={3}
                />

                <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100 relative z-10">
                  <p style={{ fontSize: '0.75rem', color: '#8B7AA8' }}>
                    {question.length > 0 ? `${question.length}/1000 ký tự` : 'Viết câu hỏi của bạn'}
                  </p>
                  {question.length > 20 && (
                    <p style={{ fontSize: '0.75rem', color: '#76D1CC', fontWeight: 600 }}>
                      ✓ Tốt
                    </p>
                  )}
                </div>
              </div>

              {/* Suggested Questions */}
              {/* <div className="space-y-2">
                <p style={{ fontSize: '0.75rem', color: '#5D4E75', fontWeight: 500 }}>
                  💭 Gợi ý câu hỏi:
                </p>

                <div className="flex flex-wrap gap-2">
                  {suggestedClarifyQuestions.map((suggestedQ, idx) => (
                    <button
                      key={idx}
                      onClick={() => setQuestion(suggestedQ)}
                      className="interactive transition-all duration-300 hover:scale-[1.05]"
                      style={{
                        padding: '6px 14px',
                        borderRadius: '16px',
                        background: 'rgba(230, 223, 239, 0.3)',
                        border: '1px solid rgba(168, 155, 185, 0.25)',
                        fontSize: '0.75rem',
                        color: '#5D4E75',
                        transition: 'all 0.3s ease',
                      }}
                    >
                      {suggestedQ}
                    </button>
                  ))}
                </div>
              </div> */}

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <Button
                  onClick={() => setStep('follow-up-choice')}
                  className="flex-1 h-12 rounded-xl"
                  style={{
                    background: 'transparent',
                    color: '#5D4E75',
                    border: '1px solid rgba(74, 74, 74, 0.2)'
                  }}
                >
                  Quay lại
                </Button>
                <Button
                  onClick={() => {
                    if (question.trim()) {
                      handleCreateClarificationReading(question);
                    }
                  }}
                  disabled={!question.trim()}
                  className="flex-1 h-12 rounded-xl transition-all duration-500"
                  style={{
                    background: question.trim()
                      ? 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)'
                      : 'rgba(230, 223, 239, 0.3)',
                    color: question.trim() ? '#2D2438' : '#A89BB9',
                    fontWeight: 500,
                    boxShadow: question.trim()
                      ? '0 6px 24px rgba(159, 216, 214, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.3) inset'
                      : 'none',
                  }}
                  onMouseEnter={(e) => {
                    if (question.trim() && !loading) {
                      e.currentTarget.style.background = 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)';
                      e.currentTarget.style.boxShadow = '0 8px 32px rgba(159, 216, 214, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.4) inset';
                      e.currentTarget.style.transform = 'translateY(-3px)';
                      e.currentTarget.style.color = '#1F1833';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (question.trim() && !loading) {
                      e.currentTarget.style.background = 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)';
                      e.currentTarget.style.boxShadow = '0 6px 24px rgba(159, 216, 214, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.3) inset';
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.color = '#2D2438';
                    }
                  }}
                >
                  {loading ? (
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 rounded-full border-2 border-transparent border-t-current animate-spin" />
                      Đang phân tích...
                    </div>
                  ) : (
                    question.trim() ? 'Bắt đầu trải bài ✨' : 'Nhập câu hỏi để tiếp tục'
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reflection Modal */}
      <Dialog open={showReflectionModal} onOpenChange={setShowReflectionModal}>
        <DialogContent
          className="mx-4 rounded-3xl border-0 p-0 overflow-hidden"
          style={{
            background: '#FFFFFF',
            maxWidth: '380px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)'
          }}
          aria-describedby="tarot-reflection-description"
        >
          <div className="p-6 space-y-6">
            <DialogHeader>
              <DialogTitle
                className="text-center"
                style={{
                  fontFamily: 'Lora, serif',
                  color: '#2D2438'
                }}
              >
                Cảm nhận của bạn
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <p id="tarot-reflection-description" className="sr-only">
                Viết cảm nhận của bạn về lần trải bài tarot này
              </p>
              <div
                className="rounded-2xl p-4"
                style={{ background: '#F9F5F1' }}
              >
                <Textarea
                  value={reflection}
                  onChange={(e) => setReflection(e.target.value)}
                  placeholder="Bạn cảm nhận gì từ lần trải bài này?"
                  className="min-h-[160px] border-0 resize-none focus-visible:ring-0 p-0"
                  style={{
                    background: 'transparent',
                    fontSize: '0.875rem',
                    lineHeight: '1.7',
                    color: '#2D2438'
                  }}
                />
              </div>

              <Button
                onClick={handleSaveReflection}
                className="w-full h-12 rounded-xl soft-shadow"
                style={{
                  background: '#E6DFEF',
                  color: '#2D2438'
                }}
              >
                Lưu lại suy nghĩ 💫
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {expandedCardImage && (
        <CardImageModal
          imageUrl={expandedCardImage}
          cardName={cards[currentReadingCardIndex]?.name || 'Lá bài'}
          reverse={cards[currentReadingCardIndex]?.reversed || false}
          onClose={() => setExpandedCardImage(null)}
        />
      )}

      {/* Bottom Navigation */}
      <BottomNav
        currentTab="tarot"
        onNavigate={onNavigate}
      />

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes pulse-bg {
          0%, 100% {
            opacity: 0.1;
            transform: scale(1);
          }
          50% {
            opacity: 0.2;
            transform: scale(1.1);
          }
        }

        @keyframes bounce {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-4px);
          }
        }

        .card-flip-inner.flipped {
          transform: rotateY(180deg);
        }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        
        /* Card reveal animations */
        .card-reveal-orbit {
          position: absolute;
          inset: 0;
          animation: orbit-rotate 2s linear infinite;
        }
        
        @keyframes orbit-rotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        
        .card-reveal-particle {
          position: absolute;
          top: 50%;
          left: 50%;
          width: 20px;
          height: 20px;
          margin: -10px 0 0 -10px;
          animation: orbit-particle 1.6s ease-in-out infinite;
          animation-delay: var(--delay);
          font-size: 0.875rem;
        }
        
        @keyframes orbit-particle {
          0%, 100% {
            transform: translate(0, -32px) scale(0.8);
            opacity: 0.4;
          }
          25% {
            transform: translate(32px, 0) scale(1);
            opacity: 1;
          }
          50% {
            transform: translate(0, 32px) scale(0.8);
            opacity: 0.4;
          }
          75% {
            transform: translate(-32px, 0) scale(1);
            opacity: 1;
          }
        }
        
        .card-reveal-pulse {
          animation: reveal-pulse 1.5s ease-in-out infinite;
        }
        
        @keyframes reveal-pulse {
          0%, 100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.2);
            opacity: 0.7;
          }
        }

        @keyframes gentle-pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.1); opacity: 0.8; }
        }
        
        @keyframes fade-pulse {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }
        
        @keyframes bounce-dot {
          0%, 100% { transform: translateY(0); opacity: 0.4; }
          50% { transform: translateY(-8px); opacity: 1; }
        }

        .animate-bounce {
          animation: bounce 1.5s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}