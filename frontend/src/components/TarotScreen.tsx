import React, { useState, useRef, useEffect } from 'react';
// import ReactMarkdown from 'react-markdown';
import { BottomNav } from './BottomNav';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Sparkles, ArrowRight, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';
import { MarkdownContent } from './MarkdownContent';
import { useJourneyProgress } from './contexts/JourneyContext';

interface TarotScreenProps {
  onNavigate: (screen: string) => void;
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

type Props = {
  content: string;
  className?: string;
};

const containerStyle: React.CSSProperties = {
  // optional container styling
};

interface SuggestedSpreadResponse {
  id: string;
  name: string;
  description: string;
  positions: string[];
  reason: string;
}

// Add LoadingSpinner component
function LoadingSpinner() {
  return (
    <div className="flex flex-col items-center justify-center space-y-6 py-12">
      <div className="relative w-16 h-16">
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: 'conic-gradient(from 0deg, #C9E5E9 0%, #E6DFEF 100%)',
            animation: 'spin 3s linear infinite',
          }}
        />
        <div
          className="absolute inset-1 rounded-full"
          style={{
            background: '#E6DFEF',
          }}
        />
        <div className="absolute inset-0 flex items-center justify-center text-2xl">
          🔮
        </div>
      </div>
      <p style={{
        fontSize: '0.875rem',
        color: '#7A7A7A',
        textAlign: 'center',
        fontStyle: 'italic'
      }}>
        Vũ trụ đang sắp xếp năng lượng...
      </p>
    </div>
  );
}

export function TarotScreen({ onNavigate }: TarotScreenProps) {
  const { updateStep } = useJourneyProgress();
  const [step, setStep] = useState<'input' | 'spread-select' | 'reading' | 'summary' | 'follow-up-choice' | 'custom-clarify'>('input');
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

  // Reading slider
  const readingSliderRef = useRef<HTMLDivElement>(null);
  const [currentReadingCardIndex, setCurrentReadingCardIndex] = useState(0);

  // Details slider
  const detailsSliderRef = useRef<HTMLDivElement>(null);
  const [currentDetailsCardIndex, setCurrentDetailsCardIndex] = useState(0);

  const [expandedCards, setExpandedCards] = useState<Set<number>>(new Set());

  const [suggestedSpreads, setSuggestedSpreads] = useState<SuggestedSpreadResponse[]>([]);
  const [flippingCardId, setFlippingCardId] = useState<number | null>(null);

  const [isBreathing, setIsBreathing] = useState(false);
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [breathCycle, setBreathCycle] = useState(0);
  const [breathCompleted, setBreathCompleted] = useState(false);
  const [breathTimeRemaining, setBreathTimeRemaining] = useState(0);
  const [breathPhaseProgress, setBreathPhaseProgress] = useState(0);

  const handleReadingScroll = () => {
    if (readingSliderRef.current) {
      const scrollLeft = readingSliderRef.current.scrollLeft;
      const cardWidth = readingSliderRef.current.offsetWidth;
      const newIndex = Math.round(scrollLeft / cardWidth);
      setCurrentReadingCardIndex(newIndex);
    }
  };

  const handleDetailsScroll = () => {
    if (detailsSliderRef.current) {
      const scrollLeft = detailsSliderRef.current.scrollLeft;
      const cardWidth = detailsSliderRef.current.offsetWidth;
      const newIndex = Math.round(scrollLeft / cardWidth);
      setCurrentDetailsCardIndex(newIndex);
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
      setSuggestedSpreads(spreads);
      setStep('spread-select');
    } finally {
      setLoading(false);
      setLoadingMessage('');
    }
  };

  // New handler: when user selects a spread
  const handleSpreadSelect = (spread: Spread | SuggestedSpreadResponse) => {
    // chuẩn hoá thành Spread (loại UI internal)
    const spreadObj: Spread = {
      id: String(spread.id),
      name: spread.name,
      description: spread.description,
      positions: Array.isArray(spread.positions) ? spread.positions : []
    };

    setSelectedSpread(spreadObj);
    // truyền trực tiếp object để tránh race condition với setState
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
        imageUrl: c.image_url,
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
              imageUrl: detail.image_url || c.imageUrl,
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
    }
    setStep('follow-up-choice');
  };

  const handleFollowUpWithSuggestion = () => {
    if (!selectedSpread) return;
    const { spread: suggestedSpread } = getSuggestedFollowUp(selectedSpread.id);
    setIsFollowUpReading(true);
    setSelectedSpread(suggestedSpread);
    // Request a new agent spread instead of mock cards
    requestAgentSpread();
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

  const handleReset = () => {
    setPreviousReading(null);
    setIsFollowUpReading(false);
    setAllCardsRevealed(false);
    setStep('input');
    setQuestion('');
    setSelectedSpread(null);
    setCards([]);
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

  return (
    <div className="relative flex flex-col min-h-screen page-transition" style={{ background: '#E6DFEF' }}>
      {/* Loading Overlay */}
      {loading && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center"
          style={{
            background: 'rgba(230, 223, 239, 0.85)',
            backdropFilter: 'blur(4px)',
          }}
        >
          <div className="text-center">
            <LoadingSpinner />
            {loadingMessage && (
              <p style={{
                fontSize: '0.875rem',
                color: '#7A7A7A',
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
            background: 'rgba(230, 223, 239, 0.95)',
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
          {/* REDESIGNED Header - Enhanced with Decorative Elements */}
          <div className="text-center space-y-2 relative py-4">
            <div className="absolute top-0 left-1/4 text-xl breathe opacity-40">✨</div>
            <div className="absolute top-2 right-1/4 text-lg breathe opacity-30">🌙</div>

            <h2 style={{ fontFamily: 'Lora, serif', color: '#747474', fontSize: '1.5rem', position: 'relative', zIndex: 10 }}>
              {isFollowUpReading ? 'Làm rõ hơn 🔮' : 'Trải bài hôm nay 🔮'}
            </h2>
            {step === 'input' && !isFollowUpReading && (
              <p className="affirmation" style={{ color: '#7A7A7A' }}>
                Hãy đặt câu hỏi từ trái tim bạn
              </p>
            )}
            {step === 'spread-select' && (
              <p className="affirmation" style={{ color: '#7A7A7A' }}>
                Chọn cách trải bài phù hợp với bạn
              </p>
            )}
            {isFollowUpReading && previousReading && step === 'reading' && (
              <div
                className="mx-auto max-w-sm rounded-2xl p-4 mt-4 relative z-10"
                style={{
                  background: 'rgba(230, 223, 239, 0.3)',
                  backdropFilter: 'blur(12px)',
                  border: '1px solid rgba(168, 155, 185, 0.2)',
                }}
              >
                <p style={{ fontSize: '0.75rem', color: '#A89BB9', marginBottom: '6px', fontWeight: 500, letterSpacing: '0.3px' }}>
                  Tiếp tục từ:
                </p>
                <p style={{ fontSize: '0.875rem', color: '#4A4A4A', fontStyle: 'italic', lineHeight: '1.5' }}>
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
                  className="rounded-3xl p-6 relative overflow-hidden"
                  style={{
                    background: '#FFFFFF',
                    boxShadow: '0 8px 32px rgba(168, 155, 185, 0.15)',
                    border: '1px solid rgba(230, 223, 239, 0.4)',
                  }}
                >
                  {/* Animated background gradient */}
                  {isBreathing && (
                    <div
                      className="absolute inset-0 opacity-10 breathe"
                      style={{
                        background: breathPhase === 'inhale'
                          ? 'radial-gradient(circle, #C9E5E9, transparent)'
                          : breathPhase === 'hold'
                            ? 'radial-gradient(circle, #E6DFEF, transparent)'
                            : 'radial-gradient(circle, #FBE7D5, transparent)',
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
                            fontSize: '0.75rem',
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
                          <p style={{ fontSize: '0.688rem', color: '#C9E5E9', fontWeight: 500, marginTop: '2px', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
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
                              ? 'linear-gradient(135deg, rgba(201, 229, 233, 0.8), rgba(201, 229, 233, 0.5))'
                              : breathPhase === 'hold'
                                ? 'linear-gradient(135deg, rgba(230, 223, 239, 0.8), rgba(230, 223, 239, 0.5))'
                                : 'linear-gradient(135deg, rgba(251, 231, 213, 0.8), rgba(251, 231, 213, 0.5))',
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
                            <p style={{ fontSize: '0.875rem', color: '#4A4A4A', fontWeight: 600, marginTop: '8px' }}>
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
                                ? 'linear-gradient(90deg, #C9E5E9 0%, #E6DFEF 100%)'
                                : breathPhase === 'hold'
                                  ? 'linear-gradient(90deg, #E6DFEF 0%, #C9E5E9 100%)'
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
                                  ? '#C9E5E9'
                                  : cycle === breathCycle
                                    ? 'linear-gradient(90deg, #C9E5E9 0%, #E6DFEF 100%)'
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
                            background: 'linear-gradient(135deg, #C9E5E9 0%, #B8DBE0 100%)',
                            color: '#747474',
                            fontSize: '0.875rem',
                            fontWeight: 500,
                            fontFamily: 'Plus Jakarta Sans, sans-serif',
                            boxShadow: '0 4px 16px rgba(201, 229, 233, 0.4)',
                          }}
                        >
                          Bắt đầu hít thở →
                        </button>

                        {/* Info text */}
                        <p style={{
                          fontSize: '0.75rem',
                          color: '#A89BB9',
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
                          background: 'rgba(201, 229, 233, 0.15)',
                          border: '1px solid rgba(201, 229, 233, 0.3)',
                        }}
                      >
                        <p style={{ fontSize: '0.875rem', color: '#4A4A4A', fontWeight: 500 }}>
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
                    color: '#4A4A4A',
                    lineHeight: '1.6',
                    height: '200px',
                    overflowY: 'auto',
                    fontFamily: 'Plus Jakarta Sans, sans-serif',
                    fontSize: '1rem'
                  }}
                  rows={3}
                />

                <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100 relative z-10">
                  <p style={{ fontSize: '0.75rem', color: '#A89BB9' }}>
                    {question.length > 0 ? `${question.length}/1000 ký tự` : 'Viết câu hỏi của bạn'}
                  </p>
                  {question.length > 20 && (
                    <p style={{ fontSize: '0.75rem', color: '#C9E5E9', fontWeight: 600 }}>
                      ✓ Tốt
                    </p>
                  )}
                </div>
              </div>

              {/* Example Questions - Quick Suggestions */}
              <div className="space-y-2">
                <p style={{ fontSize: '0.75rem', color: '#7A7A7A', fontWeight: 500 }}>
                  💭 Gợi ý:
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    'Điều gì đang chặn đường tôi?',
                    'Tôi cần học hỏi gì?',
                    'Năng lượng nào cần hướng tới?',
                  ].map((example, idx) => (
                    <button
                      key={idx}
                      onClick={() => setQuestion(example)}
                      className="interactive transition-all duration-300 hover:scale-[1.05]"
                      style={{
                        padding: '6px 14px',
                        borderRadius: '16px',
                        background: 'rgba(230, 223, 239, 0.3)',
                        border: '1px solid rgba(168, 155, 185, 0.25)',
                        fontSize: '0.75rem',
                        color: '#7A7A7A',
                        transition: 'all 0.3s ease',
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
                    ? 'linear-gradient(135deg, #C9E5E9 0%, #E6DFEF 100%)'
                    : '#E0E0E0',
                  color: question.trim() ? '#747474' : '#9E9E9E',
                  boxShadow: question.trim()
                    ? '0 8px 32px rgba(201, 229, 233, 0.6)'
                    : 'none',
                  transform: question.trim() ? 'translateY(-2px)' : 'none',
                  fontWeight: 500,
                  fontSize: '0.875rem',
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
                  color: '#7A7A7A',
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
                        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)',
                        border: '2px solid rgba(230, 223, 239, 0.3)',
                        cursor: 'pointer'
                      }}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 space-y-2">
                            <h4 style={{
                              color: '#4A4A4A',
                              fontFamily: 'Lora, serif',
                              fontSize: '1.125rem',
                              fontWeight: 600
                            }}>
                              {spread.name}
                            </h4>
                            <p style={{
                              fontSize: '0.875rem',
                              color: '#7A7A7A',
                              lineHeight: '1.6'
                            }}>
                              {spread.description}
                            </p>
                            {/* NEW: Show reason from LLM */}
                            <div
                              className="rounded-lg p-2 mt-2"
                              style={{
                                background: 'rgba(201, 229, 233, 0.2)',
                                borderLeft: '3px solid #C9E5E9'
                              }}
                            >
                              <p style={{
                                fontSize: '0.75rem',
                                color: '#7A7A7A',
                                fontStyle: 'italic'
                              }}>
                                💡 {spread.reason}
                              </p>
                            </div>
                          </div>
                          <ArrowRight className="w-5 h-5 flex-shrink-0" style={{ color: '#C9E5E9' }} />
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
                                background: 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)',
                                opacity: 0.6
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
                        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)',
                        border: '2px solid rgba(230, 223, 239, 0.3)',
                        cursor: 'pointer'
                      }}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 space-y-2">
                            <h4 style={{
                              color: '#4A4A4A',
                              fontFamily: 'Lora, serif',
                              fontSize: '1.125rem',
                              fontWeight: 600
                            }}>
                              {spread.name}
                            </h4>
                            <p style={{
                              fontSize: '0.875rem',
                              color: '#7A7A7A',
                              lineHeight: '1.6'
                            }}>
                              {spread.description}
                            </p>
                          </div>
                          <ArrowRight className="w-5 h-5 flex-shrink-0" style={{ color: '#C9E5E9' }} />
                        </div>

                        <div className="flex gap-2 pt-2">
                          {spread.positions.map((_, index) => (
                            <div
                              key={index}
                              className="rounded"
                              style={{
                                width: '32px',
                                height: '48px',
                                background: 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)',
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
                  color: '#7A7A7A',
                  border: '1px solid rgba(74, 74, 74, 0.2)'
                }}
              >
                Quay lại
              </Button>
            </div>
          )}

          {/* Step 3: Card Reading */}
          {step === 'reading' && (
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <p className="affirmation">
                  Chạm vào từng lá bài để mở
                </p>
                <p className="text-sm text-gray-600">
                  Lá bài {currentReadingCardIndex + 1} / {cards.length}
                </p>
              </div>

              {/* Slider */}
              <div className="relative">
                <div
                  ref={readingSliderRef}
                  onScroll={handleReadingScroll}
                  className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide"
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
                      className="flex-shrink-0 w-full snap-center px-2 flex items-center justify-center"
                      style={{
                        minHeight: card.revealed ? '620px' : '380px',
                      }}
                    >
                      <div
                        className="rounded-3xl p-6 soft-shadow w-full transition-all duration-500"
                        style={{
                          background: 'rgba(255, 255, 255, 0.85)',
                          backdropFilter: 'blur(12px)',
                          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
                        }}
                      >
                        {/* Compact closed state */}
                        {!card.revealed && (
                          <div className="space-y-4">
                            {/* Position badge at top */}
                            <div className="flex justify-center">
                              <span
                                className="inline-block rounded-full px-5 py-2.5"
                                style={{
                                  background: 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)',
                                  fontSize: '0.7rem',
                                  color: '#4A4A4A',
                                  fontWeight: 600,
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.08em',
                                  boxShadow: '0 2px 8px rgba(201, 229, 233, 0.3)'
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
                                  className="absolute inset-0 z-10 flex items-center justify-center rounded-3xl"
                                  style={{
                                    background: 'rgba(230, 223, 239, 0.95)',
                                    backdropFilter: 'blur(8px)',
                                  }}
                                >
                                  <div className="flex flex-col items-center gap-3">
                                    <div className="relative w-16 h-16">
                                      <div className="card-reveal-orbit">
                                        <div className="card-reveal-particle" style={{ '--delay': '0s' } as React.CSSProperties}>✨</div>
                                        <div className="card-reveal-particle" style={{ '--delay': '-0.4s' } as React.CSSProperties}>🌙</div>
                                        <div className="card-reveal-particle" style={{ '--delay': '-0.8s' } as React.CSSProperties}>⭐</div>
                                        <div className="card-reveal-particle" style={{ '--delay': '-1.2s' } as React.CSSProperties}>💫</div>
                                      </div>
                                      <div className="absolute inset-0 flex items-center justify-center">
                                        <div className="text-2xl card-reveal-pulse">🔮</div>
                                      </div>
                                    </div>
                                    <p style={{
                                      fontSize: '0.75rem',
                                      color: '#7A7A7A',
                                      fontStyle: 'italic',
                                      textAlign: 'center'
                                    }}>
                                      Khai mở trí tuệ...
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
                                  className="card-face card-back rounded-3xl soft-shadow flex items-center justify-center card-hover"
                                  style={{
                                    position: 'absolute',
                                    width: '100%',
                                    height: '100%',
                                    backfaceVisibility: 'hidden',
                                    background: 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)',
                                    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
                                    overflow: 'hidden',
                                  }}
                                >
                                  <div className="text-6xl gentle-pulse emoji-tap">🎴</div>
                                </div>

                                {/* Card Front */}
                                <div
                                  className="card-face card-front rounded-3xl soft-shadow flex items-center justify-center"
                                  style={{
                                    position: 'absolute',
                                    width: '100%',
                                    height: '100%',
                                    backfaceVisibility: 'hidden',
                                    transform: 'rotateY(180deg)',
                                    background: 'linear-gradient(135deg, #FEFDFB 0%, #F9F5F1 100%)',
                                    boxShadow: '0 0 24px rgba(201, 229, 233, 0.5)',
                                    overflow: 'hidden',
                                    padding: '8px',
                                  }}
                                >
                                  {card.imageUrl ? (
                                    <img
                                      src={card.imageUrl}
                                      alt={card.name}
                                      className="w-full h-full object-cover rounded-2xl"
                                      loading="lazy"
                                    />
                                  ) : (
                                    <div className="text-4xl">🎴</div>
                                  )}
                                </div>
                              </div>
                            </button>

                            {/* CTA Text */}
                            <div className="text-center">
                              <p style={{
                                fontSize: '0.875rem',
                                color: '#7A7A7A',
                                fontStyle: 'italic'
                              }}>
                                Chạm để mở lá bài
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Expanded revealed state */}
                        {card.revealed && (
                          <div className="space-y-5 fade-in">
                            {/* Position badge */}
                            <div className="flex justify-center">
                              <span
                                className="inline-block rounded-full px-5 py-2.5"
                                style={{
                                  background: 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)',
                                  fontSize: '0.7rem',
                                  color: '#4A4A4A',
                                  fontWeight: 600,
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.08em',
                                  boxShadow: '0 2px 8px rgba(201, 229, 233, 0.3)'
                                }}
                              >
                                ✨ {card.position}
                                {card.reversed && ' (Lá bài ngược)'}
                              </span>
                            </div>

                            {/* Card Image - Small in revealed state */}
                            {card.imageUrl && (
                              <div
                                className="rounded-2xl overflow-hidden mx-auto"
                                style={{
                                  width: '100px',
                                  height: '150px',
                                  background: '#F0F0F0',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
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
                              </div>
                            )}

                            {/* Card Title */}
                            <div className="text-center">
                              <h3 style={{
                                fontSize: '1.375rem',
                                fontWeight: 700,
                                color: '#4A4A4A',
                                fontFamily: 'Lora, serif',
                              }}>
                                {card.name}
                              </h3>
                            </div>

                            {/* Card Meaning - Full width */}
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
                                  color: '#4A4A4A',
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
                                background: 'linear-gradient(135deg, #FBE7D5 0%, #FEFDFB 100%)',
                                borderLeft: '4px solid #E9DFD2',
                              }}
                            >
                              <p
                                style={{
                                  fontSize: '0.875rem',
                                  color: '#4A4A4A',
                                  lineHeight: '1.7',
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

                {/* Pagination Dots */}
                <div className="flex justify-center gap-2 mt-8">
                  {cards.map((_, index) => (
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
                      className="transition-all duration-300"
                      style={{
                        width: currentReadingCardIndex === index ? '28px' : '8px',
                        height: '8px',
                        borderRadius: '4px',
                        background: currentReadingCardIndex === index ? '#C9E5E9' : 'rgba(168, 155, 185, 0.3)',
                      }}
                    />
                  ))}
                </div>
              </div>

              {allCardsRevealed && (
                <div className="flex justify-center pt-4">
                  <Button
                    onClick={handleRequestSummary}
                    disabled={isSummarizing}
                    className="w-full max-w-xs h-14 rounded-2xl soft-shadow interactive relative overflow-hidden"
                    style={{
                      background: isSummarizing ? '#E9DFD2' : 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)',
                      color: '#4A4A4A',
                      fontSize: '1rem',
                      fontWeight: 600,
                      opacity: isSummarizing ? 0.7 : 1
                    }}
                  >
                    <div className="flex items-center justify-center gap-2">
                      {isSummarizing ? (
                        <>
                          <div className="w-4 h-4 rounded-full border-2 border-transparent border-t-current animate-spin" />
                          <span>Đang tổng hợp...</span>
                        </>
                      ) : (
                        <>
                          <span>✨</span>
                          <span>Tổng kết & Lời khuyên</span>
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
                  background: 'linear-gradient(135deg, #FFFFFF 0%, #FBE7D5 100%)',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)'
                }}
              >
                <div className="text-5xl breathe">✨</div>
                <p className="affirmation" style={{ fontSize: '1.125rem' }}>
                  Thông điệp từ vũ trụ
                </p>
                <div style={{
                  fontSize: '0.875rem',
                  color: '#4A4A4A',
                  lineHeight: '1.7',
                  textAlign: 'left'
                }}>
                  <MarkdownContent content={synthesis.overallMessage} />
                </div>
              </div>

              {/* Guidance Section */}
              <div
                className="rounded-3xl p-6 soft-shadow space-y-4"
                style={{
                  background: 'linear-gradient(135deg, #E6DFEF 0%, #F0EBF5 100%)',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)'
                }}
              >
                <div className="flex items-center gap-2">
                  <div className="text-2xl">🌟</div>
                  <h4 style={{
                    fontFamily: 'Lora, serif',
                    color: '#4A4A4A'
                  }}>
                    Lời khuyên từ năng lượng vũ trụ
                  </h4>
                </div>

                <div className="space-y-3">
                  {synthesis.advice.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3"
                      style={{
                        background: 'rgba(255, 255, 255, 0.6)',
                        padding: '12px',
                        borderRadius: '12px'
                      }}
                    >
                      <div style={{
                        color: '#C9E5E9',
                        fontSize: '1.25rem',
                        lineHeight: '1',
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
                  background: 'linear-gradient(135deg, #FBE7D5 0%, #FFFFFF 100%)',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)'
                }}
              >
                <div className="flex items-center gap-2">
                  <div className="text-2xl">🌙</div>
                  <h4 style={{
                    fontFamily: 'Lora, serif',
                    color: '#4A4A4A'
                  }}>
                    Điều cần lưu ý
                  </h4>
                </div>

                <div className="space-y-3">
                  {synthesis.cautions.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3"
                      style={{
                        background: 'rgba(255, 255, 255, 0.6)',
                        padding: '12px',
                        borderRadius: '12px'
                      }}
                    >
                      <div style={{
                        color: '#E9DFD2',
                        fontSize: '1.25rem',
                        lineHeight: '1',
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
                  background: 'linear-gradient(135deg, #C9E5E9 0%, #DCF0F2 100%)',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)'
                }}
              >
                <div className="flex items-center gap-2">
                  <div className="text-2xl">🔮</div>
                  <h4 style={{
                    fontFamily: 'Lora, serif',
                    color: '#4A4A4A'
                  }}>
                    Cách align với năng lượng hiện tại
                  </h4>
                </div>
                <div style={{
                  fontSize: '0.875rem',
                  color: '#4A4A4A',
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
                    background: 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)',
                    color: '#4A4A4A'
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
                    color: '#7A7A7A',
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
                          <div className="flex justify-center">
                            <span
                              className="inline-block rounded-full px-5 py-2.5"
                              style={{
                                background: 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)',
                                fontSize: '0.7rem',
                                color: '#4A4A4A',
                                fontWeight: 600,
                                textTransform: 'uppercase',
                                letterSpacing: '0.08em',
                                boxShadow: '0 2px 8px rgba(201, 229, 233, 0.3)'
                              }}
                            >
                              ✨ {card.position}
                              {card.reversed && ' (Lá bài ngược)'}
                            </span>
                          </div>

                          {/* Card Image */}
                          {card.imageUrl && (
                            <div
                              className="rounded-2xl overflow-hidden mx-auto"
                              style={{
                                width: '100px',
                                height: '150px',
                                background: '#F0F0F0',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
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
                            </div>
                          )}

                          {/* Card Title */}
                          <div className="text-center">
                            <h3 style={{
                              fontSize: '1.375rem',
                              fontWeight: 700,
                              color: '#4A4A4A',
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
                                color: '#4A4A4A',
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
                              background: 'linear-gradient(135deg, #FBE7D5 0%, #FEFDFB 100%)',
                              borderLeft: '4px solid #E9DFD2',
                            }}
                          >
                            <p
                              style={{
                                fontSize: '0.875rem',
                                color: '#4A4A4A',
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
                  color: '#4A4A4A',
                  fontSize: '1.5rem'
                }}>
                  Bạn muốn khám phá thêm không?
                </h3>
                <p style={{
                  fontSize: '0.875rem',
                  color: '#7A7A7A',
                  lineHeight: '1.7',
                  maxWidth: '320px',
                  margin: '0 auto'
                }}>
                  Trong Tarot, journey không kết thúc ở một reading. Hãy chọn bước tiếp theo của bạn.
                </p>
              </div>

              {/* Option 1: Clarify with suggested spread */}
              {(() => {
                const { spread: suggestedSpread, reason } = getSuggestedFollowUp(selectedSpread.id);
                return (
                  <button
                    onClick={handleFollowUpWithSuggestion}
                    className="w-full text-left rounded-3xl p-6 soft-shadow card-hover interactive"
                    style={{
                      background: 'linear-gradient(135deg, #E6DFEF 0%, #F0EBF5 100%)',
                      boxShadow: '0 4px 20px rgba(0, 0, 0,  0.08)',
                      border: '2px solid rgba(230, 223, 239, 0.5)'
                    }}
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-2">
                            <Sparkles className="w-5 h-5" style={{ color: '#C9E5E9' }} />
                            <span style={{
                              fontSize: '0.75rem',
                              color: '#7A7A7A',
                              textTransform: 'uppercase',
                              letterSpacing: '0.05em',
                              fontWeight: 500
                            }}>
                              Gợi ý clarify
                            </span>
                          </div>
                          <h4 style={{
                            color: '#4A4A4A',
                            fontFamily: 'Plus Jakarta Sans, sans-serif',
                            fontWeight: 600,
                            fontSize: '1rem'
                          }}>
                            {suggestedSpread.name}
                          </h4>
                          <p style={{
                            fontSize: '0.875rem',
                            color: '#7A7A7A',
                            lineHeight: '1.6'
                          }}>
                            {reason}
                          </p>
                        </div>
                        <ArrowRight className="w-5 h-5 flex-shrink-0" style={{ color: '#C9E5E9' }} />
                      </div>

                      <div className="flex gap-2 pt-2">
                        {suggestedSpread.positions.map((_, index) => (
                          <div
                            key={index}
                            className="w-8 h-12 rounded"
                            style={{
                              background: 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)',
                              opacity: 0.7
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </button>
                );
              })()}

              {/* Option 2: Ask custom clarifying question */}
              <button
                onClick={() => {
                  setStep('custom-clarify');
                }}
                className="w-full text-left rounded-3xl p-6 soft-shadow card-hover interactive"
                style={{
                  background: '#FBE7D5',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)'
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="text-xl">💭</div>
                      <h4 style={{
                        color: '#4A4A4A',
                        fontFamily: 'Plus Jakarta Sans, sans-serif',
                        fontWeight: 500,
                        fontSize: '1rem'
                      }}>
                        Tự đặt câu hỏi clarify
                      </h4>
                    </div>
                    <p style={{
                      fontSize: '0.875rem',
                      color: '#7A7A7A',
                      lineHeight: '1.6'
                    }}>
                      Có điều gì bạn muốn làm rõ hơn từ reading này?
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 flex-shrink-0" style={{ color: '#E9DFD2' }} />
                </div>
              </button>

              {/* Option 3: Completely new reading */}
              <button
                onClick={handleCompleteNewReading}
                className="w-full text-left rounded-3xl p-6 soft-shadow card-hover interactive"
                style={{
                  background: '#C9E5E9',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)'
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <RotateCcw className="w-4 h-4" style={{ color: '#FFFFFF' }} />
                      <h4 style={{
                        color: '#4A4A4A',
                        fontFamily: 'Plus Jakarta Sans, sans-serif',
                        fontWeight: 500,
                        fontSize: '1rem'
                      }}>
                        Trải bài mới hoàn toàn
                      </h4>
                    </div>
                    <p style={{
                      fontSize: '0.875rem',
                      color: '#4A4A4A',
                      lineHeight: '1.6'
                    }}>
                      Chủ đề khác, năng lượng mới, câu hỏi khác
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 flex-shrink-0" style={{ color: '#4A4A4A' }} />
                </div>
              </button>

              {/* Option 4: Journal reflection and end */}
              <div className="pt-2">
                <Button
                  onClick={() => setShowReflectionModal(true)}
                  className="w-full h-14 rounded-xl"
                  style={{
                    background: 'transparent',
                    color: '#7A7A7A',
                    border: '1px solid rgba(74, 74, 74, 0.2)'
                  }}
                >
                  <div className="flex items-center justify-center gap-2">
                    <span>✍️</span>
                    <span>Viết cảm nhận & kết thúc</span>
                  </div>
                </Button>
              </div>
            </div>
          )}

          {/* Custom Clarify Question Step */}
          {step === 'custom-clarify' && previousReading && (
            <div className="space-y-6">
              {/* Header */}
              <div className="text-center space-y-3">
                <div className="text-5xl breathe">💭</div>
                <h3 style={{
                  fontFamily: 'Lora, serif',
                  color: '#4A4A4A',
                  fontSize: '1.5rem'
                }}>
                  Điều gì bạn muốn làm rõ?
                </h3>
                <p style={{
                  fontSize: '0.875rem',
                  color: '#7A7A7A',
                  lineHeight: '1.7',
                  maxWidth: '320px',
                  margin: '0 auto'
                }}>
                  Từ reading vừa rồi, có điều gì bạn cảm thấy chưa rõ ràng? Hãy đặt câu hỏi cụ thể.
                </p>
              </div>

              {/* Show previous reading context */}
              <div
                className="rounded-3xl p-5 soft-shadow"
                style={{
                  background: 'rgba(230, 223, 239, 0.3)',
                  border: '1px solid rgba(230, 223, 239, 0.5)'
                }}
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-2">
                    <div className="text-lg">🔮</div>
                    <div className="flex-1">
                      <p style={{
                        fontSize: '0.75rem',
                        color: '#7A7A7A',
                        marginBottom: '4px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em'
                      }}>
                        Câu hỏi trước đó
                      </p>
                      <p style={{
                        fontSize: '0.875rem',
                        color: '#4A4A4A',
                        fontStyle: 'italic'
                      }}>
                        "{previousReading.question}"
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    <div style={{
                      fontSize: '0.75rem',
                      color: '#7A7A7A'
                    }}>
                      Spread: {previousReading.spread.name}
                    </div>
                  </div>
                </div>
              </div>

              {/* Clarifying question input */}
              <div className="space-y-3">
                <label style={{
                  fontSize: '0.875rem',
                  color: '#4A4A4A',
                  fontWeight: 500
                }}>
                  Câu hỏi clarify của bạn
                </label>
                <div
                  className="rounded-2xl p-4"
                  style={{ background: '#F9F5F1' }}
                >
                  <Input
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ví dụ: Làm thế nào để tôi vượt qua cản trở này? Điều gì sẽ giúp tôi rõ ràng hơn?"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && question.trim()) {
                        setStep('reading');
                        setIsFollowUpReading(true);
                      }
                    }}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      fontSize: '1rem',
                      color: '#4A4A4A',
                      padding: 0
                    }}
                  />
                </div>
              </div>

              {/* Suggested clarifying questions */}
              <div className="space-y-3">
                <p style={{
                  fontSize: '0.75rem',
                  color: '#7A7A7A',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}>
                  Hoặc chọn gợi ý
                </p>

                {[
                  'Điều gì đang ngăn cản tôi thấy rõ tình huống này?',
                  'Tôi cần làm gì để align với năng lượng hiện tại?',
                  'Bước tiếp theo cụ thể nhất tôi nên làm là gì?',
                  'Điều gì tôi đang bỏ lỡ trong reading này?'
                ].map((suggestedQ, idx) => (
                  <button
                    key={idx}
                    onClick={() => setQuestion(suggestedQ)}
                    className="w-full text-left rounded-2xl p-4 soft-shadow card-hover interactive"
                    style={{
                      background: '#FFFFFF',
                      border: question === suggestedQ ? '2px solid #E6DFEF' : '1px solid rgba(74, 74, 74, 0.08)'
                    }}
                  >
                    <p style={{
                      fontSize: '0.875rem',
                      color: '#4A4A4A',
                      lineHeight: '1.6'
                    }}>
                      {suggestedQ}
                    </p>
                  </button>
                ))}
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <Button
                  onClick={() => setStep('follow-up-choice')}
                  className="flex-1 h-12 rounded-xl"
                  style={{
                    background: 'transparent',
                    color: '#7A7A7A',
                    border: '1px solid rgba(74, 74, 74, 0.2)'
                  }}
                >
                  Quay lại
                </Button>
                <Button
                  onClick={() => {
                    if (question.trim()) {
                      setStep('reading');
                      setIsFollowUpReading(true);
                    }
                  }}
                  disabled={!question.trim()}
                  className="flex-1 h-12 rounded-xl"
                  style={{
                    background: question.trim() ? 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)' : '#E9DFD2',
                    color: '#4A4A4A',
                    opacity: question.trim() ? 1 : 0.5
                  }}
                >
                  Chọn spread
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
                  color: '#4A4A4A'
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
                    color: '#4A4A4A'
                  }}
                />
              </div>

              <Button
                onClick={handleSaveReflection}
                className="w-full h-12 rounded-xl soft-shadow"
                style={{
                  background: '#E6DFEF',
                  color: '#4A4A4A'
                }}
              >
                Lưu lại suy nghĩ 💫
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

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

        .animate-bounce {
          animation: bounce 1.5s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}