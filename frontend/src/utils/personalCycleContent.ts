// Personal Day/Month/Year content for Healing Minimal
// Tone: warm, calm, non-judgmental, inviting

export interface PersonalDayContent {
  number: number;
  title: string;
  emoji: string;
  description: string;
  journalPrompt: string;
  tarotQuestion: string;
  primaryAction: 'journal' | 'tarot';
}

export interface PersonalMonthContent {
  number: number;
  title: string;
  emoji: string;
  bullets: string[];
  tarotSuggestion: string;
  journalPrompts: string[];
}

export interface PersonalYearContent {
  number: number;
  title: string;
  emoji: string;
  description: string;
}

// Personal Day content (1-9)
export const personalDayContent: { [key: number]: PersonalDayContent } = {
  1: {
    number: 1,
    title: 'Ngày của khởi đầu & tự tin',
    emoji: '🌟',
    description: 'Hôm nay là một ngày của sự khởi đầu. Bạn có thể bắt tay vào một điều gì đó mới, hoặc đơn giản là tin vào khả năng của chính mình nhiều hơn một chút. Đừng chờ hoàn hảo — hãy bắt đầu từ nơi bạn đang đứng.',
    journalPrompt: 'Nếu hôm nay tôi hoàn toàn tự tin, điều gì tôi sẽ làm?',
    tarotQuestion: 'Điều gì tôi cần khởi đầu hôm nay?',
    primaryAction: 'tarot'
  },
  2: {
    number: 2,
    title: 'Ngày của lắng nghe & kết nối',
    emoji: '🤝',
    description: 'Hôm nay khuyến khích sự kết nối nhẹ nhàng. Bạn có thể dành sự chú ý cho một người thân, hoặc lắng nghe tiếng lòng của chính mình. Không cần vội vàng — hãy để mọi thứ diễn ra theo nhịp tự nhiên.',
    journalPrompt: 'Bạn có thể viết vài dòng về người khiến bạn cảm thấy được thấu hiểu không?',
    tarotQuestion: 'Làm sao để tôi kết nối sâu hơn với người xung quanh?',
    primaryAction: 'journal'
  },
  3: {
    number: 3,
    title: 'Ngày của biểu đạt & vui vẻ',
    emoji: '🎨',
    description: 'Hôm nay là một ngày của sự sáng tạo và nhẹ nhàng. Bạn có thể thử viết, vẽ, hoặc chia sẻ một ý tưởng mà bạn đã giữ kín. Đừng phán xét — chỉ cần thử và chơi.',
    journalPrompt: 'Điều gì tôi muốn nói nhưng chưa dám thốt ra?',
    tarotQuestion: 'Tôi nên biểu đạt điều gì hôm nay?',
    primaryAction: 'tarot'
  },
  4: {
    number: 4,
    title: 'Ngày của kỷ luật & ổn định',
    emoji: '🏛️',
    description: 'Hôm nay khuyến khích sự ổn định và những bước đi vững chắc. Bạn có thể sắp xếp lại không gian, hoàn thành một task nhỏ, hoặc giữ vững một thói quen tốt. Chậm nhưng chắc.',
    journalPrompt: 'Thói quen nào đang giúp tôi ổn định? Tôi có thể làm gì để giữ nó?',
    tarotQuestion: 'Nền tảng nào tôi cần xây dựng hôm nay?',
    primaryAction: 'journal'
  },
  5: {
    number: 5,
    title: 'Ngày của thay đổi & khám phá',
    emoji: '🦋',
    description: 'Hôm nay mời gọi sự thay đổi nhỏ. Bạn có thể thử một con đường khác về nhà, nói "vâng" với một cơ hội nhỏ, hoặc làm mới một thói quen buổi sáng. Hãy tò mò và mở lòng.',
    journalPrompt: 'Điều gì tôi có thể làm khác đi hôm nay, dù nhỏ nhất?',
    tarotQuestion: 'Thay đổi nào đang chờ tôi khám phá?',
    primaryAction: 'tarot'
  },
  6: {
    number: 6,
    title: 'Ngày của yêu thương & kết nối',
    emoji: '💗',
    description: 'Hôm nay là một ngày của yêu thương và kết nối. Bạn có thể dành sự chú ý cho người thân — hoặc cho chính mình. Hãy để sự tử tế lên tiếng trước nhé.',
    journalPrompt: 'Bạn có thể viết vài dòng về người khiến bạn thấy ấm lòng hôm nay không?',
    tarotQuestion: 'Tình yêu đang dẫn dắt tôi về đâu hôm nay?',
    primaryAction: 'journal'
  },
  7: {
    number: 7,
    title: 'Ngày của tĩnh lặng & soi chiếu',
    emoji: '🕯️',
    description: 'Hôm nay là một ngày của sự tĩnh lặng và quan sát nội tâm. Bạn có thể dành vài phút một mình, viết nhật ký, hoặc đơn giản là ngồi yên và thở. Không cần làm gì — chỉ cần ở đó.',
    journalPrompt: 'Hôm nay tôi cần nghe điều gì từ chính mình?',
    tarotQuestion: 'Điều gì đang chờ tôi nhìn thấy trong tĩnh lặng?',
    primaryAction: 'journal'
  },
  8: {
    number: 8,
    title: 'Ngày của hành động & quyết đoán',
    emoji: '⚡',
    description: 'Hôm nay khuyến khích sự quyết đoán và hành động. Bạn có thể đưa ra một quyết định quan trọng, hoặc bắt tay vào một dự án đã trì hoãn. Tin vào năng lực của mình.',
    journalPrompt: 'Quyết định nào tôi đang trì hoãn? Tôi sợ gì?',
    tarotQuestion: 'Quyết định nào tôi cần đưa ra hôm nay?',
    primaryAction: 'tarot'
  },
  9: {
    number: 9,
    title: 'Ngày của buông bỏ & hoàn thành',
    emoji: '🌙',
    description: 'Hôm nay là một ngày của sự buông bỏ và hoàn thành. Bạn có thể tha thứ ai đó (hoặc chính mình), dọn dẹp điều không còn phù hợp, hoặc đơn giản là nghỉ ngơi. Hãy để những gì cần đi, được đi.',
    journalPrompt: 'Điều gì tôi cần buông bỏ để nhẹ nhàng hơn?',
    tarotQuestion: 'Điều gì tôi cần buông bỏ để nhẹ nhàng hơn?',
    primaryAction: 'journal'
  }
};

// Personal Month content (1-9)
export const personalMonthContent: { [key: number]: PersonalMonthContent } = {
  1: {
    number: 1,
    title: 'Tháng của khởi đầu mới',
    emoji: '🌱',
    bullets: [
      'Tập trung: Bắt đầu một dự án hoặc thói quen mới',
      'Tránh: Dựa dẫm quá nhiều vào người khác',
      'Lời nhắc: Bạn không cần hoàn hảo để bắt đầu'
    ],
    tarotSuggestion: 'Trải bài "Bước đầu tiên" để thấy rõ con đường',
    journalPrompts: [
      'Tháng này tôi muốn khởi đầu điều gì?',
      'Điều gì đang ngăn tôi bắt đầu?',
      'Bước nhỏ nhất tôi có thể làm ngay?'
    ]
  },
  2: {
    number: 2,
    title: 'Tháng của hợp tác & lắng nghe',
    emoji: '🤲',
    bullets: [
      'Tập trung: Xây dựng mối quan hệ và hợp tác',
      'Tránh: Ra quyết định vội vàng một mình',
      'Lời nhắc: Lắng nghe nhiều hơn nói'
    ],
    tarotSuggestion: 'Trải bài "Mối quan hệ" để hiểu sâu hơn',
    journalPrompts: [
      'Ai tôi cần lắng nghe nhiều hơn tháng này?',
      'Tôi đang hợp tác tốt ở đâu? Chưa tốt ở đâu?',
      'Làm sao để tôi cân bằng giữa cho và nhận?'
    ]
  },
  3: {
    number: 3,
    title: 'Tháng của sáng tạo & giao tiếp',
    emoji: '🎭',
    bullets: [
      'Tập trung: Biểu đạt bản thân qua lời nói hoặc nghệ thuật',
      'Tránh: Giữ kín cảm xúc quá lâu',
      'Lời nhắc: Sáng tạo không cần hoàn hảo'
    ],
    tarotSuggestion: 'Trải bài "Biểu đạt chân thật" để mở lòng',
    journalPrompts: [
      'Tháng này tôi muốn sáng tạo điều gì?',
      'Ai cần nghe tiếng nói của tôi?',
      'Tôi đang kìm nén sự biểu đạt ở đâu?'
    ]
  },
  4: {
    number: 4,
    title: 'Tháng của xây dựng & ổn định',
    emoji: '🧱',
    bullets: [
      'Tập trung: Thiết lập nền tảng vững chắc',
      'Tránh: Vội vã hoặc bỏ qua chi tiết',
      'Lời nhắc: Tiến bộ nhỏ cũng là tiến bộ'
    ],
    tarotSuggestion: 'Trải bài "Nền tảng" để thấy rõ ưu tiên',
    journalPrompts: [
      'Nền tảng nào tôi đang xây dựng?',
      'Thói quen nào giúp tôi ổn định?',
      'Tôi có đang kiên nhẫn với tiến trình không?'
    ]
  },
  5: {
    number: 5,
    title: 'Tháng của thay đổi & làm mới',
    emoji: '🌊',
    bullets: [
      'Tập trung: Thử một thói quen mới nhỏ',
      'Tránh: Ôm đồm quá nhiều dự định',
      'Lời nhắc: Thay đổi nhỏ cũng là thay đổi'
    ],
    tarotSuggestion: 'Trải bài "Thay đổi" để thấy hướng đi',
    journalPrompts: [
      'Tháng này tôi muốn thử điều gì mới?',
      'Điều gì không còn phù hợp cần thay đổi?',
      'Tôi sợ gì khi thay đổi?'
    ]
  },
  6: {
    number: 6,
    title: 'Tháng của chăm sóc & trách nhiệm',
    emoji: '💝',
    bullets: [
      'Tập trung: Nuôi dưỡng bản thân và người thân',
      'Tránh: Cho đi đến kiệt sức',
      'Lời nhắc: Bạn cũng xứng đáng được chăm sóc'
    ],
    tarotSuggestion: 'Trải bài "Chăm sóc bản thân" để cân bằng',
    journalPrompts: [
      'Ai tôi cần chăm sóc tháng này (kể cả bản thân)?',
      'Tôi có đang cho đi quá nhiều không?',
      'Làm sao để tôi nhận được sự chăm sóc?'
    ]
  },
  7: {
    number: 7,
    title: 'Tháng của soi chiếu & tìm kiếm',
    emoji: '🔍',
    bullets: [
      'Tập trung: Quay vào trong, lắng nghe trực giác',
      'Tránh: Áp lực phải có câu trả lời ngay',
      'Lời nhắc: Một số câu trả lời cần thời gian'
    ],
    tarotSuggestion: 'Trải bài "Nội tâm" để khám phá sâu',
    journalPrompts: [
      'Tháng này tôi cần nghe điều gì từ chính mình?',
      'Câu hỏi nào đang theo tôi?',
      'Khi nào tôi cảm thấy kết nối với chính mình?'
    ]
  },
  8: {
    number: 8,
    title: 'Tháng của sức mạnh & thành tựu',
    emoji: '👑',
    bullets: [
      'Tập trung: Hành động và đạt mục tiêu',
      'Tránh: Quá tập trung vào kết quả mà quên tiến trình',
      'Lời nhắc: Sức mạnh đến từ sự kiên định'
    ],
    tarotSuggestion: 'Trải bài "Sức mạnh nội tại" để tự tin hơn',
    journalPrompts: [
      'Mục tiêu nào tôi muốn đạt tháng này?',
      'Sức mạnh nào của tôi chưa được khai phá?',
      'Tôi có đang tin vào năng lực của mình không?'
    ]
  },
  9: {
    number: 9,
    title: 'Tháng của hoàn thành & tha thứ',
    emoji: '🕊️',
    bullets: [
      'Tập trung: Hoàn thành, buông bỏ, tha thứ',
      'Tránh: Bám víu vào điều không còn phù hợp',
      'Lời nhắc: Buông bỏ là tạo không gian cho mới'
    ],
    tarotSuggestion: 'Trải bài "Buông bỏ" để nhẹ nhàng hơn',
    journalPrompts: [
      'Tháng này tôi cần hoàn thành điều gì?',
      'Ai hoặc điều gì tôi cần tha thứ?',
      'Buông bỏ điều gì sẽ giúp tôi nhẹ nhàng hơn?'
    ]
  }
};

// Personal Year content (1-9)
export const personalYearContent: { [key: number]: PersonalYearContent } = {
  1: {
    number: 1,
    title: 'Năm của khởi đầu mới',
    emoji: '🌅',
    description: 'Năm 1 là một năm của sự khởi đầu. Bạn có thể bắt tay vào một chương mới trong cuộc đời — một công việc, một mối quan hệ, hoặc một phiên bản mới của chính mình. Đây là năm để bạn dẫn dắt, không đi theo. Hãy tin vào năng lực của mình và không sợ đi những con đường chưa ai từng đi.'
  },
  2: {
    number: 2,
    title: 'Năm của hợp tác & kiên nhẫn',
    emoji: '🌱',
    description: 'Năm 2 khuyến khích sự hợp tác và kiên nhẫn. Đây không phải năm của kết quả nhanh, mà là năm của sự nuôi dưỡng và xây dựng mối quan hệ. Hãy lắng nghe nhiều hơn, cho phép người khác cùng đóng góp, và tin vào tiến trình chậm rãi nhưng vững chắc.'
  },
  3: {
    number: 3,
    title: 'Năm của sáng tạo & vui vẻ',
    emoji: '🎨',
    description: 'Năm 3 là một năm của sự sáng tạo và biểu đạt. Bạn có thể thử những điều mới mẻ, chia sẻ ý tưởng, và để bản thân tỏa sáng. Đây là năm để bạn nói ra, viết ra, sáng tạo ra — và không sợ bị đánh giá. Hãy để niềm vui dẫn dắt.'
  },
  4: {
    number: 4,
    title: 'Năm của xây dựng nền tảng',
    emoji: '🏗️',
    description: 'Năm 4 là một năm của sự xây dựng và ổn định. Đây là năm để bạn thiết lập nền tảng vững chắc cho tương lai — qua thói quen lành mạnh, công việc chăm chỉ, và sự kiên định. Đừng vội vàng — hãy tập trung vào chất lượng, không phải tốc độ.'
  },
  5: {
    number: 5,
    title: 'Năm của thay đổi & tự do',
    emoji: '🦋',
    description: 'Năm 5 là một năm của sự thay đổi và tự do. Bạn có thể cảm thấy khao khát điều gì đó mới mẻ — một cuộc phiêu lưu, một thử thách, hoặc một cách sống khác. Đây là năm để bạn thích nghi, khám phá, và không sợ thay đổi. Hãy mở lòng với những điều bất ngờ.'
  },
  6: {
    number: 6,
    title: 'Năm của yêu thương & chăm sóc',
    emoji: '💝',
    description: 'Năm 6 là một năm của yêu thương và chăm sóc. Bạn có thể tập trung vào gia đình, mối quan hệ, và sự nuôi dưỡng — cho người khác và cho chính mình. Đây là năm để bạn học cách cho đi từ nguồn dồi dào, không phải từ sự thiếu thốn.'
  },
  7: {
    number: 7,
    title: 'Năm của hành trình quay vào trong',
    emoji: '🕯️',
    description: 'Năm 7 khuyến khích bạn quay về bên trong, sắp xếp lại nhịp sống, và lắng nghe tiếng lòng. Đây không phải năm của hành động nhiều, mà là năm của sự soi chiếu và tìm kiếm. Chậm lại để thấy rõ hơn. Tin vào trực giác của mình.'
  },
  8: {
    number: 8,
    title: 'Năm của sức mạnh & thành tựu',
    emoji: '⚡',
    description: 'Năm 8 là một năm của sức mạnh và thành tựu. Bạn có thể đạt được những mục tiêu lớn, nếu bạn sẵn sàng hành động quyết đoán và tin vào năng lực của mình. Đây là năm để bạn gặt hái những gì đã gieo trồng. Hãy tự hào với sức mạnh của mình.'
  },
  9: {
    number: 9,
    title: 'Năm của hoàn thành & buông bỏ',
    emoji: '🌙',
    description: 'Năm 9 là một năm của sự hoàn thành và buông bỏ. Bạn có thể cảm thấy một giai đoạn đang kết thúc — một công việc, một mối quan hệ, hoặc một phiên bản cũ của chính mình. Đây là năm để bạn tha thứ, dọn dẹp, và tạo không gian cho điều mới. Hãy tin rằng buông bỏ là một hình thức yêu thương.'
  }
};
