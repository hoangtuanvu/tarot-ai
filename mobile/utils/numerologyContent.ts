// Mobile numerology content for the Cosmos tab.
// Bilingual (EN/VI) per-number meanings used by the number detail sheet.
// Keep concise but soulful — adapted from frontend/src/utils/numerologyContent.ts.

export interface NumerologyNumberContent {
  number: number;
  emoji: string;
  title: string;
  subtitle: string;
  description: string;
  strengths: string[];
  challenges: string[];
  affirmations: string[];
  journalPrompts: string[];
}

type NumerologyLanguage = 'en' | 'vi';

const EN: Record<number, NumerologyNumberContent> = {
  1: {
    number: 1,
    emoji: '🌟',
    title: 'The Initiator',
    subtitle: 'Independence & creative spark',
    description:
      'You carry the energy of **beginnings** — courageous, self-directed, ready to forge new paths. Your gift is *starting things others only imagine*.',
    strengths: [
      'Strong independence',
      'Creative pioneer energy',
      'Courage to begin',
      'Natural leadership',
      'Drive and determination',
    ],
    challenges: [
      'Loneliness from over-independence',
      'Stubbornness, hard to advise',
      'Self-focused at times',
      'Fear of needing others',
      'Difficulty sharing control',
    ],
    affirmations: [
      '*I am strong enough to stand alone*, and wise enough to accept help.',
      'My path begins with my own first step.',
      '*I lead through gentle action*, not force.',
    ],
    journalPrompts: [
      'What dream am I afraid to start because it must be **perfect**?',
      'When do I feel most alive and self-directed?',
      'How can I be both independent and deeply connected?',
    ],
  },
  2: {
    number: 2,
    emoji: '🌙',
    title: 'The Harmonizer',
    subtitle: 'Sensitivity & balance',
    description:
      'You **bridge worlds**. Your intuition reads the unspoken, and your presence soothes. You heal through *gentle attunement*.',
    strengths: [
      'Deep emotional intuition',
      'Excellent listener',
      'Brings harmony to groups',
      'Patient and steady',
      'Strong collaborator',
    ],
    challenges: [
      'Over-sensitivity to others',
      'Losing self in relationships',
      'Difficulty saying no',
      'Avoiding conflict',
      'Emotional dependence',
    ],
    affirmations: [
      '*My needs matter* as much as anyone else\'s.',
      'Boundaries are an *act of love*.',
      'I can be soft and **strong** at the same time.',
    ],
    journalPrompts: [
      'Whose voice am I listening to instead of my own?',
      'What boundary do I need to set but haven\'t yet?',
      'How can I love without losing myself?',
    ],
  },
  3: {
    number: 3,
    emoji: '🎨',
    title: 'The Creator',
    subtitle: 'Joy & expression',
    description:
      'You are sunlight in the lives of others. You turn ordinary moments into **beauty** through words, art, and warmth.',
    strengths: [
      'Creative imagination',
      'Communicates with heart',
      'Optimistic energy',
      'Adaptable and flexible',
      'Sees beauty everywhere',
    ],
    challenges: [
      'Easily distracted',
      'Avoiding deep emotions',
      'Needs outside validation',
      'Trouble finishing what you start',
      'Surface-level connections',
    ],
    affirmations: [
      'My voice is needed exactly as it is.',
      'I create from joy, not fear.',
      'I let depth and lightness coexist.',
    ],
    journalPrompts: [
      'What am I creating just for me, with no audience?',
      'Where am I using cheer to avoid feeling?',
      'How does my joy serve the world?',
    ],
  },
  4: {
    number: 4,
    emoji: '🏛️',
    title: 'The Builder',
    subtitle: 'Foundation & devotion',
    description:
      'You build slowly, **surely**. Your steadiness gives others something to lean on. Your gift is *making the abstract real*.',
    strengths: [
      'Disciplined and reliable',
      'Strong work ethic',
      'Deeply loyal',
      'Practical problem-solver',
      'Builds lasting things',
    ],
    challenges: [
      'Rigidity and overworking',
      'Resistance to change',
      'Self-criticism',
      'Difficulty resting',
      'Tunnel vision',
    ],
    affirmations: [
      'I am allowed to rest without earning it.',
      'My worth is not my output.',
      'Flexibility is a strength, not a weakness.',
    ],
    journalPrompts: [
      'Where am I working too hard to feel safe?',
      'What rule could I gently break today?',
      'What does enough look like for me?',
    ],
  },
  5: {
    number: 5,
    emoji: '🦋',
    title: 'The Adventurer',
    subtitle: 'Freedom & change',
    description:
      'You are the wind — alive with **curiosity**. Change does not frighten you; routine does. You teach others *how to breathe again*.',
    strengths: [
      'Curious and adventurous',
      'Adapts quickly',
      'Magnetic charisma',
      'Loves freedom',
      'Brings fresh perspective',
    ],
    challenges: [
      'Restlessness, lack of follow-through',
      'Avoidance of commitment',
      'Impulsivity',
      'Scattered focus',
      'Running from difficult feelings',
    ],
    affirmations: [
      'Freedom and commitment can live together.',
      'I can stay and still feel free.',
      'My curiosity is a gift, not a flaw.',
    ],
    journalPrompts: [
      'What am I running from when I run toward change?',
      'Where might roots feel as good as wings?',
      'What would it mean to stay through the hard part?',
    ],
  },
  6: {
    number: 6,
    emoji: '🌷',
    title: 'The Nurturer',
    subtitle: 'Love & responsibility',
    description:
      'You hold others with care. Home, family, beauty — these are your **altars**. Your gift is making people feel *seen and safe*.',
    strengths: [
      'Deeply caring',
      'Natural caregiver',
      'Strong sense of justice',
      'Creates beauty and harmony',
      'Loyal to loved ones',
    ],
    challenges: [
      'Over-giving and burnout',
      'Perfectionism',
      'Taking on others\' problems',
      'Difficulty receiving',
      'Self-neglect',
    ],
    affirmations: [
      'I am worthy of the love I give.',
      'Caring for myself is caring for others.',
      'I receive as gracefully as I give.',
    ],
    journalPrompts: [
      'Whose burden am I carrying that is not mine?',
      'How can I let someone care for me today?',
      'Where is perfectionism hiding as love?',
    ],
  },
  7: {
    number: 7,
    emoji: '🔮',
    title: 'The Seeker',
    subtitle: 'Wisdom & introspection',
    description:
      'You are the soul who looks beyond the surface. **Solitude** is your sanctuary; **truth** is your compass. You teach others how to *listen inward*.',
    strengths: [
      'Deep intuition',
      'Analytical mind',
      'Spiritual awareness',
      'Independent thinker',
      'Quiet wisdom',
    ],
    challenges: [
      'Isolation and withdrawal',
      'Over-analyzing',
      'Difficulty trusting',
      'Emotional distance',
      'Cynicism',
    ],
    affirmations: [
      'My solitude is sacred and my connection is too.',
      'I trust what I sense beneath the words.',
      'I let my heart speak as loudly as my mind.',
    ],
    journalPrompts: [
      'What truth am I avoiding by overthinking?',
      'Where could vulnerability be wisdom?',
      'What does my intuition keep whispering?',
    ],
  },
  8: {
    number: 8,
    emoji: '⚡',
    title: 'The Sovereign',
    subtitle: 'Power & abundance',
    description:
      'You are built for **impact**. Money, influence, ambition — these are tools in your hands. Your gift is *bringing visions into the world*.',
    strengths: [
      'Powerful manifestor',
      'Strong leadership',
      'Strategic thinker',
      'Resilient under pressure',
      'Material mastery',
    ],
    challenges: [
      'Workaholism',
      'Confusing worth with success',
      'Control issues',
      'Power struggles',
      'Disconnect from emotions',
    ],
    affirmations: [
      'My worth is independent of what I produce.',
      'I lead from the heart, not from fear.',
      'Abundance flows when I share it.',
    ],
    journalPrompts: [
      'Where is my drive a wound in disguise?',
      'What would softness add to my power?',
      'What am I afraid will happen if I rest?',
    ],
  },
  9: {
    number: 9,
    emoji: '🕊️',
    title: 'The Humanitarian',
    subtitle: 'Compassion & completion',
    description:
      'You feel the world deeply. Your purpose is **service**, your medicine is **forgiveness**, your art is *letting go*. You teach others what love can hold.',
    strengths: [
      'Profound compassion',
      'Wise and old soul',
      'Generous spirit',
      'Sees the bigger picture',
      'Healer presence',
    ],
    challenges: [
      'Carrying too much for others',
      'Difficulty letting go',
      'Martyrdom',
      'Holding old grief',
      'Emotional exhaustion',
    ],
    affirmations: [
      'I serve from fullness, not depletion.',
      'I am allowed to release what I have outgrown.',
      'My compassion includes me too.',
    ],
    journalPrompts: [
      'What am I still carrying that could be set down?',
      'Who do I need to forgive — including myself?',
      'What ending is asking me to begin again?',
    ],
  },
};

const VI: Record<number, NumerologyNumberContent> = {
  1: {
    number: 1,
    emoji: '🌟',
    title: 'Người Khởi Đầu',
    subtitle: 'Năng lượng độc lập & sáng tạo',
    description:
      'Bạn mang theo năng lượng của những khởi đầu — can đảm, tự chủ, sẵn sàng mở lối riêng. Món quà của bạn là bắt đầu những điều người khác chỉ dám tưởng tượng.',
    strengths: [
      'Độc lập mạnh mẽ',
      'Tinh thần tiên phong',
      'Can đảm bắt đầu',
      'Khả năng lãnh đạo tự nhiên',
      'Quyết tâm và bền bỉ',
    ],
    challenges: [
      'Cô đơn vì quá độc lập',
      'Cứng đầu, khó nghe lời khuyên',
      'Đôi khi quá tập trung vào bản thân',
      'Sợ phụ thuộc hoặc yếu đuối',
      'Khó chia sẻ quyền kiểm soát',
    ],
    affirmations: [
      'Tôi đủ mạnh để đứng một mình, và đủ khôn ngoan để nhận sự giúp đỡ.',
      'Con đường của tôi bắt đầu từ bước đi đầu tiên của chính tôi.',
      'Tôi dẫn dắt bằng hành động dịu dàng, không bằng áp đặt.',
    ],
    journalPrompts: [
      'Ước mơ nào tôi chưa dám bắt đầu vì sợ không hoàn hảo?',
      'Khi nào tôi cảm thấy sống động và tự chủ nhất?',
      'Làm sao để tôi vừa độc lập vừa kết nối sâu sắc?',
    ],
  },
  2: {
    number: 2,
    emoji: '🌙',
    title: 'Người Hòa Hợp',
    subtitle: 'Năng lượng nhạy cảm & cân bằng',
    description:
      'Bạn là cầu nối giữa các thế giới. Trực giác của bạn đọc được điều không lời, và sự hiện diện của bạn xoa dịu. Bạn chữa lành bằng sự đồng điệu nhẹ nhàng.',
    strengths: [
      'Trực giác cảm xúc sâu sắc',
      'Lắng nghe xuất sắc',
      'Mang lại hòa khí',
      'Nhẫn nại và vững vàng',
      'Đồng đội tuyệt vời',
    ],
    challenges: [
      'Quá nhạy cảm với người khác',
      'Đánh mất bản thân trong mối quan hệ',
      'Khó nói "không"',
      'Tránh né xung đột',
      'Phụ thuộc cảm xúc',
    ],
    affirmations: [
      'Nhu cầu của tôi quan trọng như nhu cầu của bất kỳ ai.',
      'Đặt ranh giới là một hành động yêu thương.',
      'Tôi có thể vừa mềm mại vừa mạnh mẽ.',
    ],
    journalPrompts: [
      'Tiếng nói của ai tôi đang nghe thay vì của chính mình?',
      'Ranh giới nào tôi cần đặt nhưng chưa dám?',
      'Làm sao tôi có thể yêu thương mà không đánh mất chính mình?',
    ],
  },
  3: {
    number: 3,
    emoji: '🎨',
    title: 'Người Sáng Tạo',
    subtitle: 'Năng lượng vui vẻ & biểu đạt',
    description:
      'Bạn là ánh nắng trong cuộc sống của người khác. Bạn biến những khoảnh khắc bình thường thành đẹp đẽ qua lời nói, nghệ thuật và sự ấm áp.',
    strengths: [
      'Trí tưởng tượng sáng tạo',
      'Giao tiếp bằng trái tim',
      'Năng lượng lạc quan',
      'Linh hoạt thích nghi',
      'Nhìn thấy vẻ đẹp ở khắp nơi',
    ],
    challenges: [
      'Dễ bị phân tán',
      'Tránh né cảm xúc sâu',
      'Cần được công nhận từ bên ngoài',
      'Khó hoàn thành điều đã bắt đầu',
      'Kết nối nông',
    ],
    affirmations: [
      'Tiếng nói của tôi cần thiết đúng như nó vốn là.',
      'Tôi sáng tạo từ niềm vui, không từ nỗi sợ.',
      'Tôi cho phép chiều sâu và sự nhẹ nhàng cùng tồn tại.',
    ],
    journalPrompts: [
      'Tôi đang sáng tạo điều gì chỉ cho riêng mình, không khán giả?',
      'Tôi đang dùng sự vui vẻ để né tránh điều gì?',
      'Niềm vui của tôi phục vụ thế giới như thế nào?',
    ],
  },
  4: {
    number: 4,
    emoji: '🏛️',
    title: 'Người Xây Dựng',
    subtitle: 'Nền móng & tận tụy',
    description:
      'Bạn xây dựng chậm rãi nhưng vững chắc. Sự ổn định của bạn cho người khác chỗ tựa. Món quà của bạn là biến điều trừu tượng thành hiện thực.',
    strengths: [
      'Kỷ luật và đáng tin',
      'Tinh thần làm việc cao',
      'Trung thành sâu sắc',
      'Giải quyết vấn đề thực tế',
      'Xây dựng những điều bền lâu',
    ],
    challenges: [
      'Cứng nhắc và làm việc quá sức',
      'Kháng cự thay đổi',
      'Tự phê bình',
      'Khó nghỉ ngơi',
      'Tầm nhìn hẹp',
    ],
    affirmations: [
      'Tôi được phép nghỉ ngơi mà không cần "kiếm" nó.',
      'Giá trị của tôi không phải là hiệu suất.',
      'Linh hoạt là sức mạnh, không phải điểm yếu.',
    ],
    journalPrompts: [
      'Tôi đang làm việc quá sức để cảm thấy an toàn ở đâu?',
      'Quy tắc nào tôi có thể nhẹ nhàng phá vỡ hôm nay?',
      'Đối với tôi, "đủ" trông như thế nào?',
    ],
  },
  5: {
    number: 5,
    emoji: '🦋',
    title: 'Người Phiêu Lưu',
    subtitle: 'Tự do & thay đổi',
    description:
      'Bạn là ngọn gió — sống động với sự tò mò. Thay đổi không làm bạn sợ; thói quen mới khiến bạn ngột ngạt. Bạn dạy người khác cách thở lại.',
    strengths: [
      'Tò mò và phiêu lưu',
      'Thích nghi nhanh',
      'Sức hút từ trường',
      'Yêu sự tự do',
      'Mang lại góc nhìn mới',
    ],
    challenges: [
      'Bồn chồn, thiếu kiên trì',
      'Né tránh cam kết',
      'Bốc đồng',
      'Tập trung phân tán',
      'Chạy trốn cảm xúc khó',
    ],
    affirmations: [
      'Tự do và cam kết có thể cùng tồn tại.',
      'Tôi có thể ở lại mà vẫn thấy tự do.',
      'Sự tò mò của tôi là món quà, không phải khuyết điểm.',
    ],
    journalPrompts: [
      'Tôi đang chạy khỏi điều gì khi chạy về phía thay đổi?',
      'Nơi nào rễ có thể dễ chịu như cánh?',
      'Ở lại trong phần khó nghĩa là gì với tôi?',
    ],
  },
  6: {
    number: 6,
    emoji: '🌷',
    title: 'Người Nuôi Dưỡng',
    subtitle: 'Yêu thương & trách nhiệm',
    description:
      'Bạn ôm lấy người khác bằng sự quan tâm. Tổ ấm, gia đình, vẻ đẹp — đó là bàn thờ của bạn. Món quà của bạn là làm mọi người cảm thấy được nhìn thấy và an toàn.',
    strengths: [
      'Quan tâm sâu sắc',
      'Người chăm sóc tự nhiên',
      'Cảm nhận công bằng mạnh',
      'Tạo ra vẻ đẹp và hòa hợp',
      'Trung thành với người thân yêu',
    ],
    challenges: [
      'Cho đi quá nhiều, kiệt sức',
      'Cầu toàn',
      'Mang vấn đề của người khác',
      'Khó nhận lại',
      'Bỏ bê bản thân',
    ],
    affirmations: [
      'Tôi xứng đáng với tình yêu mà tôi trao đi.',
      'Chăm sóc bản thân là chăm sóc người khác.',
      'Tôi đón nhận duyên dáng như tôi cho đi.',
    ],
    journalPrompts: [
      'Gánh nặng của ai tôi đang mang mà không phải của mình?',
      'Hôm nay tôi có thể để ai chăm sóc mình thế nào?',
      'Sự cầu toàn đang ẩn dưới tình yêu ở đâu?',
    ],
  },
  7: {
    number: 7,
    emoji: '🔮',
    title: 'Người Tìm Kiếm',
    subtitle: 'Trí tuệ & nội quan',
    description:
      'Bạn là tâm hồn nhìn vượt ra ngoài bề mặt. Cô đơn là nơi trú ẩn của bạn; sự thật là la bàn. Bạn dạy người khác cách lắng nghe vào trong.',
    strengths: [
      'Trực giác sâu sắc',
      'Trí tuệ phân tích',
      'Nhận thức tâm linh',
      'Tư duy độc lập',
      'Trí tuệ thầm lặng',
    ],
    challenges: [
      'Cô lập và rút lui',
      'Phân tích quá mức',
      'Khó tin tưởng',
      'Khoảng cách cảm xúc',
      'Hoài nghi',
    ],
    affirmations: [
      'Sự cô đơn của tôi linh thiêng và sự kết nối của tôi cũng vậy.',
      'Tôi tin điều mình cảm nhận dưới những lời nói.',
      'Tôi để trái tim cất tiếng to như khối óc.',
    ],
    journalPrompts: [
      'Sự thật nào tôi đang né tránh bằng cách suy nghĩ quá nhiều?',
      'Sự dễ tổn thương có thể là trí tuệ ở đâu?',
      'Trực giác của tôi đang thì thầm điều gì?',
    ],
  },
  8: {
    number: 8,
    emoji: '⚡',
    title: 'Người Tự Chủ',
    subtitle: 'Sức mạnh & sung túc',
    description:
      'Bạn được tạo ra để tạo ảnh hưởng. Tiền bạc, quyền lực, tham vọng — đây là công cụ trong tay bạn. Món quà của bạn là biến tầm nhìn thành hiện thực.',
    strengths: [
      'Khả năng kiến tạo mạnh',
      'Lãnh đạo vững vàng',
      'Tư duy chiến lược',
      'Kiên cường dưới áp lực',
      'Làm chủ vật chất',
    ],
    challenges: [
      'Nghiện công việc',
      'Nhầm lẫn giá trị với thành công',
      'Vấn đề kiểm soát',
      'Đấu tranh quyền lực',
      'Tách rời cảm xúc',
    ],
    affirmations: [
      'Giá trị của tôi độc lập với những gì tôi tạo ra.',
      'Tôi dẫn dắt từ trái tim, không từ nỗi sợ.',
      'Sự sung túc chảy đến khi tôi chia sẻ.',
    ],
    journalPrompts: [
      'Động lực của tôi đang là vết thương ngụy trang ở đâu?',
      'Sự mềm mại sẽ thêm gì cho sức mạnh của tôi?',
      'Tôi sợ điều gì sẽ xảy ra nếu tôi nghỉ ngơi?',
    ],
  },
  9: {
    number: 9,
    emoji: '🕊️',
    title: 'Người Nhân Đạo',
    subtitle: 'Lòng trắc ẩn & viên mãn',
    description:
      'Bạn cảm nhận thế giới sâu sắc. Mục đích của bạn là phụng sự, thuốc chữa của bạn là tha thứ, nghệ thuật của bạn là buông bỏ. Bạn dạy người khác về sức chứa của tình yêu.',
    strengths: [
      'Trắc ẩn sâu sắc',
      'Linh hồn cổ xưa và sáng suốt',
      'Tinh thần rộng lượng',
      'Thấy bức tranh lớn',
      'Hiện diện chữa lành',
    ],
    challenges: [
      'Mang quá nhiều cho người khác',
      'Khó buông bỏ',
      'Tử vì đạo',
      'Giữ nỗi đau cũ',
      'Kiệt sức cảm xúc',
    ],
    affirmations: [
      'Tôi phụng sự từ sự đầy đặn, không từ sự cạn kiệt.',
      'Tôi được phép buông bỏ những gì mình đã vượt qua.',
      'Lòng trắc ẩn của tôi bao gồm cả tôi.',
    ],
    journalPrompts: [
      'Tôi vẫn đang mang điều gì có thể đặt xuống?',
      'Tôi cần tha thứ cho ai — kể cả chính mình?',
      'Sự kết thúc nào đang yêu cầu tôi bắt đầu lại?',
    ],
  },
};

export function getNumberContent(
  number: number,
  language: NumerologyLanguage,
): NumerologyNumberContent {
  const reduced = reduceToCore(number);
  const source = language === 'vi' ? VI : EN;
  return source[reduced] ?? source[1];
}

function reduceToCore(value: number): number {
  let n = Math.abs(Math.trunc(value));
  if (n === 0) return 1;
  while (n > 9) {
    n = String(n)
      .split('')
      .reduce((sum, d) => sum + Number(d), 0);
  }
  return n;
}
