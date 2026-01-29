// Extended life path profiles with deep personality analysis

export interface LifePathProfile {
  mission: string;
  strengths: string[];
  shadowTraits?: string[];
  challenges: string[];
  corePurpose?: string;
  growthPath?: string;
  spiritualGifts?: string[];
  lifeLessons?: string[];
  relationships: string;
  luckyDays: number[];
  cautionDays: number[];
  affirmation: string;
  playlist: {
    name: string;
    mood: string;
    tracks: string[];
  };
  emotionalNote: string;
}

export const lifePathProfiles: Record<number, LifePathProfile> = {
  1: {
    mission: 'Người tiên phong, dẫn dắt và khơi nguồn cảm hứng',
    strengths: ['Độc lập và tự chủ', 'Quyết đoán trong hành động', 'Dám nghĩ dám làm'],
    shadowTraits: ['Bóng tối của sự kiểm soát', 'Sợ mất quyền lực', 'Cô đơn trong vai trò lãnh đạo'],
    challenges: ['Quá cứng đầu với ý kiến riêng', 'Khó làm việc nhóm', 'Thiếu kiên nhẫn'],
    corePurpose: 'Bạn sinh ra để phá vỡ ranh giới và tạo con đường mới. Sứ mệnh thật sự không phải chinh phục, mà là truyền cảm hứng cho người khác tin vào chính họ.',
    growthPath: 'Từ "tôi phải làm một mình" → "tôi dẫn dắt bằng cách trao quyền". Con đường phát triển là học cách chia sẻ quyền lực thay vì giữ chặt nó.',
    spiritualGifts: ['Trực giác về timing và cơ hội', 'Năng lượng khởi đầu mạnh mẽ', 'Khả năng nhìn thấy potential'],
    lifeLessons: ['Học cách lắng nghe trước khi hành động', 'Chấp nhận rằng không phải lúc nào cũng phải thắng', 'Vulnerability là sức mạnh, không phải yếu đuối'],
    relationships: 'Bạn cần người đồng hành tôn trọng không gian riêng và độc lập của bạn',
    luckyDays: [1, 10, 19, 28],
    cautionDays: [8, 17, 26],
    affirmation: 'Tôi dẫn dắt bản thân với lòng can đảm và trái tim rộng mở',
    playlist: {
      name: 'Fire Energy - Năng lượng lửa',
      mood: 'Mạnh mẽ, quyết đoán, khởi đầu',
      tracks: ['Tiếng nước chảy mạnh', 'Drum beats', 'Powerful orchestral']
    },
    emotionalNote: 'Bạn sinh ra để dẫn đầu, nhưng đừng quên - sức mạnh thật sự nằm ở việc biết lắng nghe.'
  },
  2: {
    mission: 'Người hòa giải, kết nối và chữa lành mối quan hệ',
    strengths: ['Nhạy cảm với cảm xúc người khác', 'Kiên nhẫn và tế nhị', 'Tạo không gian an toàn'],
    challenges: ['Quá nhạy cảm với lời nói', 'Khó đưa ra quyết định', 'Sợ xung đột'],
    relationships: 'Bạn cần người yêu thương chân thành và tôn trọng sự nhạy cảm của bạn',
    luckyDays: [2, 11, 20, 29],
    cautionDays: [4, 13, 22],
    affirmation: 'Sự nhạy cảm của tôi là món quà, không phải điểm yếu',
    playlist: {
      name: 'Gentle Waves - Sóng nhẹ',
      mood: 'Dịu dàng, yên bình, cân bằng',
      tracks: ['Sóng biển êm đềm', 'Piano ambient', 'Nature sounds']
    },
    emotionalNote: 'Trái tim bạn cảm nhận sâu sắc. Hãy bảo vệ năng lượng của mình, không phải hấp thụ tất cả.'
  },
  3: {
    mission: 'Người sáng tạo, truyền cảm hứng và lan tỏa niềm vui',
    strengths: ['Tràn đầy năng lượng sáng tạo', 'Giao tiếp tự nhiên', 'Lạc quan và vui vẻ'],
    challenges: ['Dễ phân tán, thiếu tập trung', 'Sợ bị đánh giá', 'Tránh nghiêm túc'],
    relationships: 'Bạn cần người đồng hành cho bạn tự do sáng tạo và không phán xét',
    luckyDays: [3, 12, 21, 30],
    cautionDays: [5, 14, 23],
    affirmation: 'Sự sáng tạo của tôi chữa lành và truyền cảm hứng cho mọi người',
    playlist: {
      name: 'Creative Flow - Dòng chảy sáng tạo',
      mood: 'Vui vẻ, tự do, biểu đạt',
      tracks: ['Upbeat acoustic', 'Light jazz', 'Indie pop']
    },
    emotionalNote: 'Bạn làm thế giới sáng hơn. Đừng giấu ánh sáng của mình vì sợ quá rực rỡ.'
  },
  4: {
    mission: 'Người xây nền móng, tạo sự ổn định và tin cậy',
    strengths: ['Có kỷ luật và trách nhiệm', 'Đáng tin cậy', 'Kiên trì đến cùng'],
    challenges: ['Quá cứng nhắc với quy tắc', 'Khó thích nghi thay đổi', 'Thiếu linh hoạt'],
    relationships: 'Bạn cần người đồng hành trân trọng sự ổn định và cam kết lâu dài',
    luckyDays: [4, 13, 22, 31],
    cautionDays: [8, 17, 26],
    affirmation: 'Tôi xây dựng cuộc sống vững chắc từng bước nhỏ mỗi ngày',
    playlist: {
      name: 'Grounding - Nền đất vững chắc',
      mood: 'Ổn định, tập trung, bền bỉ',
      tracks: ['Deep bass meditation', 'Earth frequency', 'Steady rhythm']
    },
    emotionalNote: 'Bạn là nền tảng mà người khác dựa vào. Nhưng đừng quên, đôi khi cần uốn cong, không phải chỉ đứng vững.'
  },
  5: {
    mission: 'Người khám phá, tự do và truyền cảm hứng thay đổi',
    strengths: ['Linh hoạt và thích nghi nhanh', 'Tò mò với điều mới', 'Năng động và hứng thú'],
    challenges: ['Không cam kết lâu dài', 'Dễ chán và bỏ cuộc', 'Thiếu ổn định'],
    relationships: 'Bạn cần người đồng hành cho bạn tự do và cùng khám phá thế giới',
    luckyDays: [5, 14, 23],
    cautionDays: [3, 12, 21],
    affirmation: 'Tôi tự do bay cao, và cũng biết đâu là nơi để về',
    playlist: {
      name: 'Adventure - Phiêu lưu',
      mood: 'Tự do, phiêu lưu, năng động',
      tracks: ['World music', 'Uplifting trance', 'Travel soundscapes']
    },
    emotionalNote: 'Bạn sinh ra để khám phá. Nhưng hãy nhớ - tự do thật sự là biết mình muốn gì.'
  },
  6: {
    mission: 'Người chăm sóc, yêu thương và hòa hợp gia đình',
    strengths: ['Quan tâm chăm sóc người khác', 'Tạo không gian ấm áp', 'Trách nhiệm với gia đình'],
    challenges: ['Quên chăm sóc bản thân', 'Kiểm soát người khác quá', 'Mong đợi hoàn hảo'],
    relationships: 'Bạn cần người đồng hành biết trân trọng sự quan tâm và cho bạn yêu thương ngược lại',
    luckyDays: [6, 15, 24],
    cautionDays: [9, 18, 27],
    affirmation: 'Tôi xứng đáng nhận yêu thương như tôi đã cho đi',
    playlist: {
      name: 'Heart Healing - Chữa lành trái tim',
      mood: 'Ấm áp, yêu thương, nuôi dưỡng',
      tracks: ['Soft piano', 'Lullabies', 'Heart chakra music']
    },
    emotionalNote: 'Trái tim bạn rộng lớn. Nhưng đừng quên - bạn cũng cần được chăm sóc.'
  },
  7: {
    mission: 'Người tìm kiếm chân lý, trí tuệ và chiều sâu tâm linh',
    strengths: ['Sâu sắc và trí tuệ', 'Trực giác mạnh mẽ', 'Tìm kiếm ý nghĩa'],
    challenges: ['Xa rời thực tế', 'Khó kết nối cảm xúc', 'Quá phân tích'],
    relationships: 'Bạn cần người đồng hành hiểu chiều sâu tâm hồn và không gian riêng của bạn',
    luckyDays: [7, 16, 25],
    cautionDays: [1, 10, 19],
    affirmation: 'Tôi tin vào trực giác và trí tuệ bên trong',
    playlist: {
      name: 'Deep Reflection - Suy ngẫm sâu',
      mood: 'Tĩnh lặng, trí tuệ, tâm linh',
      tracks: ['Tibetan bowls', 'Meditation music', '432Hz frequency']
    },
    emotionalNote: 'Tâm trí bạn nhìn xa. Nhưng đừng quên - đôi khi cần sống trong hiện tại.'
  },
  8: {
    mission: 'Người xây dựng đế chế, quyền lực và thành công vật chất',
    strengths: ['Tham vọng và quyết tâm', 'Quản lý tốt', 'Tạo thịnh vượng'],
    challenges: ['Quá tập trung vật chất', 'Kiểm soát người khác', 'Thiếu cân bằng'],
    relationships: 'Bạn cần người đồng hành mạnh mẽ tương đương và tôn trọng tham vọng của bạn',
    luckyDays: [8, 17, 26],
    cautionDays: [2, 11, 20],
    affirmation: 'Tôi tạo ra thịnh vượng từ trái tim, không chỉ đầu óc',
    playlist: {
      name: 'Power Flow - Dòng năng lượng quyền lực',
      mood: 'Mạnh mẽ, thành công, tập trung',
      tracks: ['Epic instrumental', 'Power music', 'Victory themes']
    },
    emotionalNote: 'Bạn sinh ra để thắng. Nhưng đừng quên - thành công thật sự là hạnh phúc bên trong.'
  },
  9: {
    mission: 'Người hoàn thiện chu kỳ, từ bi và phục vụ nhân loại',
    strengths: ['Trái tim từ bi', 'Hiểu con người sâu sắc', 'Hy sinh vì điều lớn lao'],
    challenges: ['Quên ranh giới cá nhân', 'Chịu đựng quá nhiều', 'Khó buông bỏ'],
    relationships: 'Bạn cần người đồng hành trưởng thành và không lợi dụng sự tốt bụng của bạn',
    luckyDays: [9, 18, 27],
    cautionDays: [6, 15, 24],
    affirmation: 'Tôi phục vụ thế giới từ trái tim đầy, không phải trái tim cạn',
    playlist: {
      name: 'Universal Love - Tình yêu vũ trụ',
      mood: 'Từ bi, hoàn thiện, chữa lành',
      tracks: ['Healing frequencies', 'Om chanting', 'World peace music']
    },
    emotionalNote: 'Linh hồn bạn rộng lớn như vũ trụ. Nhưng đừng quên - bạn cũng chỉ là con người.'
  }
};
