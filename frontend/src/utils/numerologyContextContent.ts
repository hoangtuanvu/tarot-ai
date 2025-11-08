// Context-specific numerology content
// Mỗi số có ý nghĩa khác nhau tùy vào vị trí (Life Path, Destiny, Soul, Personality)

export interface ContextualNumberMeaning {
  title: string; // e.g., "Người Nhân Ái"
  contextTitle: string; // e.g., "Sứ mệnh cuộc đời của bạn"
  description: string; // Short description
  coreMessage: string; // Main insight for this context
  dailyGuidance: string; // What to focus on today
  strengths: string[];
  practices: string[];
  journalPrompt: string;
  affirmation: string;
}

export interface NumberContexts {
  lifePathNumber: ContextualNumberMeaning; // Sứ mệnh cuộc đời
  destinyNumber: ContextualNumberMeaning; // Tiềm năng bẩm sinh
  soulNumber: ContextualNumberMeaning; // Khao khát nội tâm
  personalityNumber: ContextualNumberMeaning; // Vẻ bề ngoài
  dailyEnergy: ContextualNumberMeaning; // Năng lượng hôm nay
}

export const contextualNumberContent: { [key: number]: NumberContexts } = {
  1: {
    lifePathNumber: {
      title: 'Người Khởi Đầu',
      contextTitle: 'Sứ mệnh: Dẫn dắt và khởi xướng',
      description: 'Người tiên phong, độc lập',
      coreMessage: 'Bạn sinh ra để mở đường, để khởi đầu những điều mới mẻ. Con đường của bạn là học cách cân bằng giữa độc lập và kết nối. Bạn ở đây để dẫn dắt bằng hành động, không chỉ lời nói.',
      dailyGuidance: 'Hôm nay, hãy khởi đầu một điều gì đó bạn đã trì hoãn. Đừng chờ hoàn hảo - hãy bắt đầu từ nơi bạn đang đứng.',
      strengths: ['Độc lập mạnh mẽ', 'Can đảm tiên phong', 'Sáng tạo không ngừng'],
      practices: ['Khởi đầu một dự án nhỏ', 'Đưa ra quyết định riêng', 'Luyện tập tự tin'],
      journalPrompt: 'Điều gì tôi đang sợ khởi đầu? Bước đầu tiên nhỏ nhất là gì?',
      affirmation: 'Tôi đủ mạnh để dẫn dắt, và đủ khôn để lắng nghe'
    },
    destinyNumber: {
      title: 'Người Khởi Đầu',
      contextTitle: 'Tiềm năng: Lãnh đạo tự nhiên',
      description: 'Khả năng khởi xướng và đổi mới',
      coreMessage: 'Tiềm năng lớn nhất của bạn nằm ở khả năng tự mở đường và truyền cảm hứng cho người khác theo đuổi ước mơ. Bạn không sinh ra để đi theo - bạn ở đây để tạo ra con đường mới.',
      dailyGuidance: 'Sử dụng khả năng lãnh đạo của bạn để khởi xướng thay đổi tích cực, dù nhỏ đến đâu.',
      strengths: ['Tiên phong trong suy nghĩ', 'Tạo động lực cho người khác', 'Biến ý tưởng thành hiện thực'],
      practices: ['Chia sẻ ý tưởng mới', 'Đề xuất cải tiến', 'Hành động trước, lo sau'],
      journalPrompt: 'Tiềm năng nào trong tôi chưa được phát huy? Tôi sợ gì khi bước ra dẫn dắt?',
      affirmation: 'Tôi tin vào khả năng tạo ra thay đổi của mình'
    },
    soulNumber: {
      title: 'Người Khởi Đầu',
      contextTitle: 'Khao khát: Tự do và tự chủ',
      description: 'Khát vọng độc lập sâu sắc',
      coreMessage: 'Linh hồn bạn khao khát tự do - tự do suy nghĩ, tự do hành động, tự do sống đúng với chính mình. Bạn cảm thấy sống động nhất khi được tự quyết định và tự chịu trách nhiệm.',
      dailyGuidance: 'Lắng nghe tiếng nói bên trong và tin vào trực giác. Đừng để ý kiến người khác át đi khao khát thật của bạn.',
      strengths: ['Biết rõ mình muốn gì', 'Không ngại đi ngược dòng', 'Trung thành với bản thân'],
      practices: ['Dành thời gian một mình', 'Quyết định không cần sự đồng thuận', 'Khám phá sở thích riêng'],
      journalPrompt: 'Khi nào tôi cảm thấy tự do nhất? Điều gì đang ràng buộc tôi?',
      affirmation: 'Tôi lắng nghe linh hồn và tin vào con đường riêng'
    },
    personalityNumber: {
      title: 'Người Khởi Đầu',
      contextTitle: 'Ấn tượng: Tự tin và quyết đoán',
      description: 'Người khác thấy bạn mạnh mẽ',
      coreMessage: 'Người khác nhìn bạn như một người tự tin, quyết đoán và không ngại thử thách. Bạn toát lên năng lượng của người dẫn đầu, ngay cả khi không cố ý. Ấn tượng đầu tiên của bạn là mạnh mẽ và đáng tin.',
      dailyGuidance: 'Hãy nhận thức rằng người khác nhìn bạn mạnh mẽ hơn bạn tự thấy. Đừng sợ chiếm chỗ đứng.',
      strengths: ['Tự tin trong giao tiếp', 'Thu hút sự chú ý tự nhiên', 'Tạo ấn tượng mạnh'],
      practices: ['Nói lên ý kiến đầu tiên', 'Dẫn dắt cuộc trò chuyện', 'Đứng thẳng, mắt nhìn thẳng'],
      journalPrompt: 'Người khác thấy tôi như thế nào? Có khác với cách tôi tự thấy không?',
      affirmation: 'Tôi đủ mạnh để làm chính mình'
    },
    dailyEnergy: {
      title: 'Người Khởi Đầu',
      contextTitle: 'Hôm nay: Năng lượng khởi đầu',
      description: 'Ngày để bắt đầu điều mới',
      coreMessage: 'Hôm nay mang năng lượng của sự khởi đầu. Đây là ngày tuyệt vời để bắt tay vào dự án mới, đưa ra quyết định quan trọng, hoặc thử điều chưa từng làm.',
      dailyGuidance: 'Đừng chần chừ - hãy hành động! Năng lượng hôm nay ủng hộ sự can đảm và quyết đoán.',
      strengths: ['Động lực cao', 'Tự tin vào quyết định', 'Sáng tạo dồi dào'],
      practices: ['Bắt đầu task đã trì hoãn', 'Đưa ra quyết định khó', 'Thử một thói quen mới'],
      journalPrompt: 'Nếu hôm nay tôi hoàn toàn tự tin, tôi sẽ bắt đầu điều gì?',
      affirmation: 'Hôm nay tôi dũng cảm khởi đầu'
    }
  },

  3: {
    lifePathNumber: {
      title: 'Người Sáng Tạo',
      contextTitle: 'Sứ mệnh: Truyền cảm hứng qua sáng tạo',
      description: 'Người biểu đạt, vui vẻ',
      coreMessage: 'Bạn sinh ra để mang niềm vui và sự sáng tạo đến với thế giới. Con đường của bạn là học cách biểu đạt chân thật, không sợ bị đánh giá. Bạn ở đây để nhắc nhở mọi người rằng cuộc sống có thể nhẹ nhàng và đầy màu sắc.',
      dailyGuidance: 'Hãy tìm cách biểu đạt bản thân hôm nay - qua lời nói, nghệ thuật, hoặc hành động. Đừng giữ sự sáng tạo trong lòng.',
      strengths: ['Sáng tạo tự nhiên', 'Giao tiếp thu hút', 'Lạc quan và vui vẻ'],
      practices: ['Viết/vẽ tự do', 'Chia sẻ ý tưởng', 'Làm điều vui không lý do'],
      journalPrompt: 'Tôi đang kìm nén sự sáng tạo ở đâu? Điều gì tôi muốn nói nhưng chưa dám?',
      affirmation: 'Tôi biểu đạt chân thật và không xin phép ai'
    },
    destinyNumber: {
      title: 'Người Sáng Tạo',
      contextTitle: 'Tiềm năng: Giao tiếp và nghệ thuật',
      description: 'Khả năng truyền cảm hứng',
      coreMessage: 'Tiềm năng của bạn nằm ở khả năng biến ý tưởng thành nghệ thuật, và nghệ thuật thành kết nối. Bạn có tài truyền đạt phức tạp thành đơn giản, buồn bã thành hy vọng.',
      dailyGuidance: 'Sử dụng lời nói hoặc sáng tạo để nâng đỡ ai đó hôm nay.',
      strengths: ['Truyền cảm hứng qua lời', 'Sáng tạo đa dạng', 'Kết nối dễ dàng'],
      practices: ['Viết lời động viên', 'Sáng tạo nội dung', 'Kể chuyện cá nhân'],
      journalPrompt: 'Tài năng sáng tạo nào tôi chưa khai phá? Ai cần nghe tiếng nói của tôi?',
      affirmation: 'Sáng tạo của tôi là món quà cho thế giới'
    },
    soulNumber: {
      title: 'Người Sáng Tạo',
      contextTitle: 'Khao khát: Được thấy và nghe',
      description: 'Khát vọng biểu đạt chân thật',
      coreMessage: 'Linh hồn bạn khao khát được biểu đạt đầy đủ - không che giấu, không co mình. Bạn cảm thấy sống động nhất khi được sáng tạo tự do và được người khác thấu hiểu.',
      dailyGuidance: 'Hôm nay, đừng chỉnh sửa bản thân. Hãy nói ra, sáng tạo ra, biểu hiện ra điều bạn thật sự cảm nhận.',
      strengths: ['Chân thật trong cảm xúc', 'Không giả vờ', 'Biểu đạt đa chiều'],
      practices: ['Viết không kiểm duyệt', 'Nói thẳng cảm xúc', 'Sáng tạo theo trực giác'],
      journalPrompt: 'Phần nào của tôi chưa được biểu đạt? Tôi sợ gì khi mở lòng hoàn toàn?',
      affirmation: 'Tôi xứng đáng được thấy, được nghe, được yêu thương đúng như tôi là'
    },
    personalityNumber: {
      title: 'Người Sáng Tạo',
      contextTitle: 'Ấn tượng: Vui vẻ và sáng sủa',
      description: 'Người khác thấy bạn lạc quan',
      coreMessage: 'Người khác cảm nhận bạn như ánh nắng - ấm áp, vui vẻ, dễ gần. Bạn tạo không khí thoải mái và người ta thích ở gần bạn vì năng lượng tích cực.',
      dailyGuidance: 'Mỉm cười nhiều hơn, nói tích cực hơn. Năng lượng bạn toát ra ảnh hưởng đến người xung quanh.',
      strengths: ['Dễ tiếp cận', 'Tạo không khí vui', 'Giao tiếp thu hút'],
      practices: ['Bắt chuyện trước', 'Khen ngợi chân thành', 'Cười nhiều hơn'],
      journalPrompt: 'Ấn tượng nào tôi muốn tạo ra? Có khác với cách người ta thấy tôi không?',
      affirmation: 'Năng lượng vui vẻ của tôi là sức mạnh, không phải yếu đuối'
    },
    dailyEnergy: {
      title: 'Người Sáng Tạo',
      contextTitle: 'Hôm nay: Năng lượng sáng tạo',
      description: 'Ngày để biểu đạt bản thân',
      coreMessage: 'Hôm nay mang năng lượng của sự sáng tạo và giao tiếp. Đây là ngày tuyệt vời để làm việc nghệ thuật, viết lách, hoặc kết nối với người khác.',
      dailyGuidance: 'Để năng lượng sáng tạo chảy tự do. Đừng phê phán - chỉ cần thử và chơi.',
      strengths: ['Ý tưởng dồi dào', 'Giao tiếp trôi chảy', 'Tâm trạng vui vẻ'],
      practices: ['Viết tự do 10 phút', 'Làm điều sáng tạo', 'Chia sẻ ý tưởng'],
      journalPrompt: 'Hôm nay tôi muốn sáng tạo điều gì? Ai tôi muốn kết nối?',
      affirmation: 'Hôm nay tôi để sáng tạo dẫn dắt'
    }
  },

  9: {
    lifePathNumber: {
      title: 'Người Nhân Ái',
      contextTitle: 'Sứ mệnh: Phục vụ và chữa lành',
      description: 'Người từ bi, rộng lượng',
      coreMessage: 'Bạn sinh ra để phục vụ nhân loại ở tầm cao hơn. Con đường của bạn là học cách cho đi không điều kiện, đồng thời giữ được năng lượng cho chính mình. Bạn ở đây để chữa lành thế giới bằng tình yêu thương.',
      dailyGuidance: 'Hôm nay, hãy tìm cách giúp đỡ mà không mong đợi gì đổi lại. Nhưng cũng nhớ chăm sóc bản thân.',
      strengths: ['Từ bi sâu sắc', 'Hiểu người trên mức thông thường', 'Cho đi không tính toán'],
      practices: ['Hành động tử tế ngẫu nhiên', 'Lắng nghe không phán xét', 'Tình nguyện giúp đỡ'],
      journalPrompt: 'Tôi đang phục vụ ai? Tôi có đang quên chăm sóc bản thân không?',
      affirmation: 'Tôi cho đi từ nguồn dồi dào, không phải từ sự thiếu thốn'
    },
    destinyNumber: {
      title: 'Người Nhân Ái',
      contextTitle: 'Tiềm năng: Truyền cảm hứng và chữa lành',
      description: 'Khả năng nâng đỡ người khác',
      coreMessage: 'Tiềm năng của bạn nằm ở khả năng nhìn thấy điều tốt đẹp trong mọi người và tình huống. Bạn có thể biến nỗi đau thành ý nghĩa, và ý nghĩa thành hành động.',
      dailyGuidance: 'Sử dụng kinh nghiệm của bạn để nâng đỡ ai đó đang gặp khó khăn.',
      strengths: ['Đồng cảm sâu sắc', 'Nhìn thấy tiềm năng', 'Truyền hy vọng'],
      practices: ['Chia sẻ bài học', 'Làm mentor', 'Lắng nghe thấu hiểu'],
      journalPrompt: 'Kinh nghiệm nào của tôi có thể giúp người khác? Tôi đã học được gì từ đau khổ?',
      affirmation: 'Vết thương của tôi là nguồn sức mạnh giúp đỡ người khác'
    },
    soulNumber: {
      title: 'Người Nhân Ái',
      contextTitle: 'Khao khát: Yêu thương vô điều kiện',
      description: 'Khát vọng kết nối sâu sắc',
      coreMessage: 'Linh hồn bạn khao khát yêu thương và được yêu thương ở mức sâu nhất. Bạn cảm thấy sống động khi được kết nối chân thật, khi được thấu hiểu và thấu hiểu người khác.',
      dailyGuidance: 'Mở lòng với tình yêu thương. Cho phép bản thân nhận, không chỉ cho đi.',
      strengths: ['Yêu không điều kiện', 'Tha thứ dễ dàng', 'Kết nối linh hồn'],
      practices: ['Thiền từ bi', 'Viết thư tha thứ', 'Nhận lời khen'],
      journalPrompt: 'Tôi có đang cho đi nhiều hơn nhận không? Ai tôi cần tha thứ, kể cả chính mình?',
      affirmation: 'Tôi xứng đáng được yêu thương như cách tôi yêu thương người khác'
    },
    personalityNumber: {
      title: 'Người Nhân Ái',
      contextTitle: 'Ấn tượng: Ấm áp và từ bi',
      description: 'Người khác cảm thấy an toàn',
      coreMessage: 'Người khác nhìn bạn như người có thể tin tưởng và tâm sự. Bạn toát lên năng lượng của sự chấp nhận và không phán xét. Người ta cảm thấy được yêu thương khi ở gần bạn.',
      dailyGuidance: 'Nhận thức sức mạnh của sự hiện diện ấm áp. Đôi khi chỉ cần lắng nghe đã là quà tặng lớn.',
      strengths: ['Tạo không gian an toàn', 'Lắng nghe sâu sắc', 'Không phán xét'],
      practices: ['Cho người khác toàn bộ sự chú ý', 'Gật đầu, mắt nhìn thẳng', 'Hỏi thăm chân thành'],
      journalPrompt: 'Người khác tìm đến tôi vì điều gì? Tôi có đang thiết lập ranh giới lành mạnh không?',
      affirmation: 'Tôi là không gian an toàn cho người khác, và cũng cho chính mình'
    },
    dailyEnergy: {
      title: 'Người Nhân Ái',
      contextTitle: 'Hôm nay: Năng lượng cho đi',
      description: 'Ngày để phục vụ và yêu thương',
      coreMessage: 'Hôm nay mang năng lượng của sự cho đi và từ bi. Đây là ngày tuyệt vời để giúp đỡ, tình nguyện, hoặc đơn giản là ở bên ai đó cần.',
      dailyGuidance: 'Hỏi "Hôm nay tôi có thể giúp gì?" và để vũ trụ dẫn đường.',
      strengths: ['Trái tim mở rộng', 'Hành động từ bi', 'Kết nối sâu sắc'],
      practices: ['Hành động tử tế', 'Giúp đỡ không mong đợi', 'Lắng nghe ai đó'],
      journalPrompt: 'Hôm nay tôi có thể mang tình yêu thương đến đâu? Ai cần được thấy và nghe?',
      affirmation: 'Hôm nay tôi là kênh của tình yêu thương'
    }
  }
};

// Add numbers 2, 4, 5, 6, 7, 8 following same pattern...
// For now, providing complete structure for 1, 3, 9 as examples
