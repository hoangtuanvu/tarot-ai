// Deep numerology content - Vietnamese healing tone

export interface NumberDetail {
  number: number;
  title: string;
  subtitle: string;
  emoji: string;
  
  // Tab 1: Khái quát
  coreDescription: string;
  strengths: string[];
  challenges: string[];
  
  // Tab 2: Hôm nay
  dailyGuidance: string;
  dailyPractices: string[];
  
  // Tab 3: Sâu hơn
  lifePath: string;
  relationshipInsight: string;
  careerPurpose: string;
  journalPrompts: string[];
  affirmations: string[];
  healingPractices: string[];
}

export const numberDetails: { [key: number]: NumberDetail } = {
  1: {
    number: 1,
    title: 'Người Khởi Đầu',
    subtitle: 'Năng lượng độc lập & sáng tạo',
    emoji: '🌟',
    
    coreDescription: 'Bạn mang trong mình năng lượng của sự khởi đầu - như buổi bình minh đầu tiên. Bạn là người tiên phong, không ngại đi những con đường chưa ai từng đi. Sự độc lập là bản chất của bạn, và bạn có khả năng tự tạo ra con đường riêng thay vì đi theo ai đó. Bạn sinh ra để dẫn dắt, để khởi xướng, để biến ý tưởng thành hiện thực.',
    
    strengths: [
      'Độc lập mạnh mẽ, không cần dựa dẫm',
      'Sáng tạo và luôn có ý tưởng mới mẻ',
      'Can đảm đối mặt với thử thách',
      'Quyết tâm cao, không dễ bỏ cuộc',
      'Khả năng lãnh đạo tự nhiên'
    ],
    
    challenges: [
      'Dễ cô đơn vì quá độc lập',
      'Có thể trở nên cứng đầu, khó nghe lời khuyên',
      'Đôi khi quá tập trung vào bản thân',
      'Sợ phụ thuộc hoặc yếu đuối',
      'Khó chia sẻ quyền kiểm soát'
    ],
    
    dailyGuidance: 'Hôm nay là ngày để bạn khởi đầu điều gì đó mới. Đừng chờ đợi điều kiện hoàn hảo - hãy tin vào năng lực của chính mình và bắt đầu bước đầu tiên. Năng lượng hôm nay hỗ trợ sự can đảm và quyết đoán.',
    
    dailyPractices: [
      'Viết ra một ý tưởng mới bạn muốn thử',
      'Làm một điều nhỏ mà bạn chưa từng làm',
      'Tập nói "tôi có thể" thay vì "tôi không chắc"'
    ],
    
    lifePath: 'Con đường của bạn là học cách cân bằng giữa độc lập và kết nối. Bạn ở đây để dẫn dắt, nhưng không phải để đi một mình. Hành trình của bạn là khám phá sức mạnh trong sự tự chủ, đồng thời học cách mở lòng đón nhận sự hỗ trợ từ người khác.',
    
    relationshipInsight: 'Trong các mối quan hệ, bạn cần không gian để phát triển cá nhân. Bạn thu hút những người đánh giá cao sự độc lập của bạn, nhưng cũng cần học cách cho phép người khác gần gũi. Sự mềm mại không làm bạn yếu đuối - nó làm bạn trọn vẹn hơn.',
    
    careerPurpose: 'Bạn phù hợp với vai trò lãnh đạo, khởi nghiệp, hoặc bất kỳ lĩnh vực nào cho phép bạn tự chủ. Bạn không sinh ra để làm theo khuôn mẫu - bạn ở đây để tạo ra khuôn mẫu mới. Sự nghiệp của bạn phát triển nhất khi bạn được tự do sáng tạo.',
    
    journalPrompts: [
      'Điều gì khiến tôi cảm thấy mạnh mẽ và tự tin nhất?',
      'Tôi đang sợ bắt đầu điều gì vì lo không hoàn hảo?',
      'Khi nào tôi cảm thấy cô đơn nhất? Tại sao?',
      'Tôi có đang đẩy người khác ra xa vì sợ phụ thuộc?',
      'Ước mơ nào tôi chưa dám theo đuổi?',
      'Làm sao để tôi vừa độc lập vừa kết nối sâu sắc?',
      'Hôm nay tôi có thể khởi đầu điều gì nhỏ nhất?'
    ],
    
    affirmations: [
      'Tôi đủ mạnh mẽ để đứng một mình, và đủ khôn ngoan để nhận sự giúp đỡ',
      'Sự độc lập của tôi là sức mạnh, không phải rào cản',
      'Tôi dẫn dắt bằng hành động, không chỉ lời nói',
      'Tôi không cần hoàn hảo để bắt đầu',
      'Mỗi bước đi của tôi tạo nên con đường riêng',
      'Tôi tin vào khả năng sáng tạo của chính mình',
      'Tôi cho phép bản thân được mềm mại mà không mất đi sức mạnh'
    ],
    
    healingPractices: [
      'Meditation: Thở sâu và cảm nhận sức mạnh bên trong. Hít vào can đảm, thở ra e ngại.',
      'Movement: Đi bộ một mình trong tự nhiên - cảm nhận sự tự do và kết nối đồng thời.',
      'Creative: Bắt đầu một dự án nhỏ chỉ vì niềm vui sáng tạo, không cần kết quả hoàn hảo.',
      'Social: Chọn một người để chia sẻ một điều bạn thường giữ kín - thử sự mềm mại.'
    ]
  },

  2: {
    number: 2,
    title: 'Người Hòa Hợp',
    subtitle: 'Năng lượng nhạy cảm & cân bằng',
    emoji: '🌙',
    
    coreDescription: 'Bạn là cầu nối giữa các thế giới. Bạn có khả năng cảm nhận sâu sắc cảm xúc của người khác và tạo ra sự hòa hợp trong mọi tình huống. Năng lượng của bạn như ánh trăng - dịu dàng nhưng mạnh mẽ, soi sáng những góc khuất mà ánh mặt trời không chạm tới. Bạn sinh ra để kết nối, để lắng nghe, để chữa lành thông qua sự hiện diện nhẹ nhàng.',
    
    strengths: [
      'Trực giác nhạy bén về cảm xúc người khác',
      'Khả năng lắng nghe và thấu hiểu xuất sắc',
      'Tạo hòa khí và giải quyết xung đột khéo léo',
      'Nhẫn nại và kiên nhẫn cao',
      'Hợp tác tốt, là người đồng đội lý tưởng'
    ],
    
    challenges: [
      'Quá nhạy cảm với ý kiến người khác',
      'Dễ mất bản thân trong mối quan hệ',
      'Khó nói "không" vì sợ làm mất lòng',
      'Tránh né xung đột thay vì đối mặt',
      'Phụ thuộc cảm xúc vào người khác'
    ],
    
    dailyGuidance: 'Hôm nay, năng lượng mời gọi bạn lắng nghe - không chỉ người khác mà còn chính bản thân. Hãy dành thời gian để cảm nhận những gì trái tim bạn đang thì thầm. Sự hòa hợp bắt đầu từ việc hòa hợp với chính mình.',
    
    dailyPractices: [
      'Dành 10 phút ngồi yên và hỏi: "Hôm nay tim mình cần gì?"',
      'Nói một lời "không" nhẹ nhàng nếu điều đó không phục vụ bạn',
      'Kết nối với một người thân - chỉ lắng nghe, không cần sửa chữa'
    ],
    
    lifePath: 'Con đường của bạn là học cách yêu thương người khác mà không đánh mất chính mình. Bạn ở đây để là cầu nối, nhưng cầu nối cũng cần có nền móng vững chắc. Hành trình của bạn là tìm thấy sự cân bằng giữa cho đi và nhận lại, giữa cảm thông và bảo vệ ranh giới.',
    
    relationshipInsight: 'Bạn là người cho đi rất nhiều trong các mối quan hệ, đôi khi đến mức kiệt sức. Học cách đặt ranh giới không có nghĩa là bạn ích kỷ - đó là cách để bạn có thể yêu thương bền vững. Những người thực sự yêu bạn sẽ tôn trọng nhu cầu của bạn.',
    
    careerPurpose: 'Bạn toả sáng trong các vai trò hỗ trợ, tư vấn, hòa giải, hoặc bất kỳ công việc nào cần sự nhạy cảm và khả năng kết nối. Bạn không cần phải là người đứng đầu - sức mạnh của bạn là ở khả năng làm việc cùng người khác và tạo ra tổng thể lớn hơn tổng các phần.',
    
    journalPrompts: [
      'Khi nào tôi cảm thấy được thấu hiểu sâu sắc nhất?',
      'Tôi có đang mất bản thân vì cố làm hài lòng ai đó?',
      'Ranh giới nào tôi cần đặt ra nhưng vẫn chưa dám?',
      'Tôi sợ xung đột vì sợ điều gì?',
      'Nhu cầu nào của tôi đang bị bỏ qua?',
      'Làm sao tôi có thể yêu thương mà không kiệt sức?',
      'Ai là người thực sự lắng nghe tôi?'
    ],
    
    affirmations: [
      'Nhu cầu của tôi cũng quan trọng như nhu cầu của người khác',
      'Tôi có thể nhạy cảm mà vẫn mạnh mẽ',
      'Đặt ranh giới là hành động yêu thương, không phải ích kỷ',
      'Tôi đủ, ngay cả khi không làm gì cho ai',
      'Tôi lắng nghe trái tim mình trước khi lắng nghe người khác',
      'Sự hòa hợp bắt đầu từ việc hòa hợp với chính mình',
      'Tôi cho phép bản thân được chăm sóc như tôi chăm sóc người khác'
    ],
    
    healingPractices: [
      'Boundary setting: Viết ra 3 ranh giới bạn muốn đặt ra. Thực hành nói "Không, cảm ơn" nhẹ nhàng.',
      'Self-soothing: Khi cảm thấy overwhelmed, đặt tay lên tim và thở sâu. Nói: "Tôi an toàn."',
      'Mirror work: Nhìn vào gương và nói: "Nhu cầu của em cũng quan trọng." Quan sát phản ứng của bản thân.',
      'Energy cleanse: Tắm nước ấm với muối, tưởng tượng rửa sạch cảm xúc không phải của mình.'
    ]
  },

  3: {
    number: 3,
    title: 'Người Sáng Tạo',
    subtitle: 'Năng lượng vui vẻ & biểu đạt',
    emoji: '🎨',
    
    coreDescription: 'Bạn là ánh nắng trong cuộc sống của người khác. Bạn mang theo năng lượng của niềm vui, sự sáng tạo và khả năng biến những điều bình thường thành đặc biệt. Bạn sinh ra để truyền cảm hứng, để chia sẻ, để làm cho thế giới trở nên rực rỡ hơn qua sự biểu đạt của mình - dù là qua lời nói, nghệ thuật, hay chỉ đơn giản là cách bạn sống.',
    
    strengths: [
      'Sáng tạo và tràn đầy ý tưởng',
      'Giao tiếp xuất sắc, truyền cảm hứng tốt',
      'Lạc quan và lan tóa năng lượng tích cực',
      'Linh hoạt, thích nghi nhanh với thay đổi',
      'Nhìn thấy vẻ đẹp trong mọi thứ'
    ],
    
    challenges: [
      'Dễ phân tán, khó tập trung vào một việc',
      'Tránh né cảm xúc sâu bằng cách giữ mọi thứ nhẹ nhàng',
      'Cần sự công nhận từ bên ngoài',
      'Khó hoàn thành những gì đã bắt đầu',
      'Đôi khi nông cạn trong kết nối cảm xúc'
    ],
    
    dailyGuidance: 'Hôm nay là ngày để bạn tỏa sáng theo cách riêng của mình. Đừng giữ sự sáng tạo của bạn trong lòng - hãy biểu đạt, chia sẻ, tạo ra điều gì đó. Dù chỉ là một bức vẽ nguệch ngoạc, một đoạn nhạc, hay một lời động viên - hãy để năng lượng của bạn chảy ra.',
    
    dailyPractices: [
      'Tạo ra một thứ gì đó - vẽ, viết, hát, dù chỉ 5 phút',
      'Chia sẻ một điều tích cực với ai đó hôm nay',
      'Để ý đến vẻ đẹp trong một khoảnh khắc bình thường'
    ],
    
    lifePath: 'Con đường của bạn là học cách cân bằng giữa niềm vui bên ngoài và chiều sâu bên trong. Bạn ở đây để lan tỏa ánh sáng, nhưng cũng cần học cách đối mặt với bóng tối của chính mình. Sự sáng tạo chân thực đến từ cả niềm vui lẫn nỗi đau.',
    
    relationshipInsight: 'Trong các mối quan hệ, bạn mang đến niềm vui và sự nhẹ nhàng. Nhưng đôi khi, bạn cần cho phép người khác thấy những lớp sâu hơn của bạn. Sự gắn kết thực sự đến từ việc chia sẻ cả ánh sáng lẫn bóng tối, không chỉ giữ mọi thứ vui vẻ.',
    
    careerPurpose: 'Bạn phát triển trong các lĩnh vực sáng tạo, truyền thông, nghệ thuật, giải trí, hoặc bất kỳ công việc nào cho phép bạn biểu đạt. Bạn không phù hợp với công việc đơn điệu - bạn cần sự đa dạng, màu sắc và cơ hội để tỏa sáng.',
    
    journalPrompts: [
      'Khi nào tôi cảm thấy sáng tạo và sống động nhất?',
      'Tôi có đang dùng sự vui vẻ để trốn tránh cảm xúc khó khăn?',
      'Điều gì tôi muốn biểu đạt nhưng chưa dám?',
      'Tôi cần sự công nhận từ ai? Tại sao?',
      'Dự án nào tôi bắt đầu nhưng chưa hoàn thành?',
      'Làm sao để tôi vừa vui vẻ vừa có chiều sâu?',
      'Món quà sáng tạo nào tôi muốn mang đến thế giới?'
    ],
    
    affirmations: [
      'Sự sáng tạo của tôi là món quà tôi tặng thế giới',
      'Tôi không cần hoàn hảo để biểu đạt bản thân',
      'Niềm vui của tôi không phải là nông cạn - nó là sức mạnh',
      'Tôi cho phép bản thân cảm nhận cả nỗi buồn lẫn niềm vui',
      'Tôi đủ tốt, ngay cả khi không ai khen ngợi',
      'Mỗi ngày là một trang giấy trắng để tôi sáng tạo',
      'Tôi hoàn thành những gì tôi bắt đầu, từng bước một'
    ],
    
    healingPractices: [
      'Free expression: Viết stream of consciousness trong 10 phút - không suy nghĩ, chỉ để bút chạy.',
      'Color therapy: Bao quanh mình với màu sắc bạn yêu thích. Để ý cảm giác nó mang lại.',
      'Joy inventory: Liệt kê 10 điều nhỏ khiến bạn cười. Làm ít nhất một trong số đó hôm nay.',
      'Deep sharing: Chia sẻ một nỗi sợ hoặc nỗi buồn với người bạn tin tưởng - thử sự mềm mại.'
    ]
  },

  4: {
    number: 4,
    title: 'Người Xây Dựng',
    subtitle: 'Năng lượng ổn định & kiên định',
    emoji: '🏛️',
    
    coreDescription: 'Bạn là nền móng mà người khác xây cuộc đời lên. Bạn mang năng lượng của đất - vững chãi, đáng tin cậy, nuôi dưỡng mọi thứ bằng sự kiên nhẫn. Bạn không tìm kiếm ánh hào quang; bạn tìm kiếm sự vững chắc. Bạn sinh ra để xây dựng những thứ bền vững, để tạo ra cấu trúc, để biến ước mơ thành hiện thực qua công việc chăm chỉ từng ngày.',
    
    strengths: [
      'Đáng tin cậy và trách nhiệm cao',
      'Tổ chức và lập kế hoạch xuất sắc',
      'Kiên nhẫn, không bỏ cuộc dễ dàng',
      'Thực tế và có khả năng giải quyết vấn đề',
      'Tạo ra sự an toàn cho người xung quanh'
    ],
    
    challenges: [
      'Quá cứng nhắc, khó thích nghi với thay đổi',
      'Làm việc quá sức vì cảm giác trách nhiệm',
      'Sợ mất kiểm soát hoặc bất ổn',
      'Khó thư giãn và tận hưởng khoảnh khắc',
      'Quá tập trung vào chi tiết, mất tầm nhìn tổng thể'
    ],
    
    dailyGuidance: 'Hôm nay, hãy tập trung vào những bước đi nhỏ nhưng vững chắc. Bạn không cần phải làm mọi thứ trong một ngày. Chọn một việc quan trọng và làm nó thật tốt. Sức mạnh của bạn nằm ở tính kiên định, không phải tốc độ.',
    
    dailyPractices: [
      'Chọn một thói quen nhỏ bạn muốn xây dựng - làm nó hôm nay',
      'Dọn dẹp một góc nhỏ trong nhà - tạo trật tự bên ngoài giúp bình yên bên trong',
      'Dành 5 phút không làm gì - chỉ thở và cảm nhận đất dưới chân'
    ],
    
    lifePath: 'Con đường của bạn là học cách cân bằng giữa cấu trúc và tự do. Bạn ở đây để xây dựng, nhưng đôi khi những kế hoạch tốt nhất cần được điều chỉnh. Hành trình của bạn là tìm thấy sự linh hoạt trong sự ổn định, sự tự phát trong sự kỷ luật.',
    
    relationshipInsight: 'Trong các mối quan hệ, bạn là người đáng tin cậy mà người khác dựa vào. Nhưng hãy nhớ rằng, sự an toàn thực sự cũng bao gồm cho phép bản thân và người khác không hoàn hảo. Yêu thương cũng cần một chút hỗn loạn đẹp đẽ, không chỉ có kế hoạch.',
    
    careerPurpose: 'Bạn phát triển trong các vai trò cần sự tổ chức, quản lý, xây dựng hệ thống. Bạn là người biến chaos thành trật tự, biến ý tưởng thành kế hoạch cụ thể. Bạn không sợ công việc vất vả - bạn thấy nó là cách để tạo ra giá trị lâu dài.',
    
    journalPrompts: [
      'Điều gì khiến tôi cảm thấy an toàn và vững chắc?',
      'Tôi có đang làm việc quá sức để chứng minh giá trị của mình?',
      'Sự thay đổi nào tôi đang kháng cự? Tại sao?',
      'Khi nào là lúc tôi cho phép bản thân tự phát?',
      'Tôi sợ mất kiểm soát điều gì?',
      'Làm sao để tôi vừa kỷ luật vừa tự do?',
      'Thành tựu nào tôi tự hào dù nó nhỏ bé?'
    ],
    
    affirmations: [
      'Tôi xây dựng cuộc đời của mình từng bước vững chắc',
      'Tôi có thể thay đổi kế hoạch mà không mất phương hướng',
      'Giá trị của tôi không chỉ nằm ở những gì tôi làm',
      'Tôi cho phép bản thân nghỉ ngơi mà không cảm thấy tội lỗi',
      'Sự không hoàn hảo cũng là một phần của hành trình',
      'Tôi đủ mạnh mẽ để vừa kiên định vừa linh hoạt',
      'Từng bước nhỏ của tôi đều tạo nên điều lớn lao'
    ],
    
    healingPractices: [
      'Grounding meditation: Đứng chân trần trên đất. Cảm nhận sự đỡ đần của đất mẹ. Bạn được hỗ trợ.',
      'Routine reassessment: Xem lại thói quen hàng ngày. Cái nào phục vụ bạn? Cái nào bạn làm vì nghĩ "phải"?',
      'Spontaneity practice: Làm một điều hoàn toàn tự phát hôm nay - không kế hoạch, chỉ theo cảm giác.',
      'Body scan: Nằm xuống và để ý nơi nào trong cơ thể bạn đang căng cứng. Thở vào đó và nới lỏng.'
    ]
  },

  5: {
    number: 5,
    title: 'Người Tự Do',
    subtitle: 'Năng lượng thay đổi & khám phá',
    emoji: '🦋',
    
    coreDescription: 'Bạn là làn gió - không thể bị giữ lại, luôn di chuyển, mang theo hạt giống của sự thay đổi. Bạn sinh ra để trải nghiệm, khám phá, và tự do bay bổng. Sự đa dạng là oxy của bạn; sự đơn điệu là ngục tù. Bạn dạy cho thế giới rằng cuộc sống là một cuộc phiêu lưu, và sự thay đổi không đáng sợ - nó là cách chúng ta phát triển.',
    
    strengths: [
      'Thích nghi nhanh với mọi thay đổi',
      'Tò mò và ham học hỏi không ngừng',
      'Tự do và không bị ràng buộc',
      'Mạo hiểm và dũng cảm thử điều mới',
      'Truyền cảm hứng cho người khác phá vỡ giới hạn'
    ],
    
    challenges: [
      'Khó cam kết lâu dài với người hoặc việc',
      'Dễ bồn chồn, không kiên nhẫn',
      'Tránh né trách nhiệm vì sợ bị ràng buộc',
      'Đôi khi thiếu chiều sâu vì quá tập trung vào mới lạ',
      'Khó tìm thấy sự ổn định bên trong'
    ],
    
    dailyGuidance: 'Hôm nay, hãy cho phép bản thân thử điều gì đó mới mẻ, dù chỉ là một con đường khác để về nhà, một món ăn lạ, hay một góc nhìn mới về vấn đề cũ. Sự thay đổi nhỏ nuôi dưỡng linh hồn bạn.',
    
    dailyPractices: [
      'Làm một điều khác biệt so với thói quen hàng ngày',
      'Học một điều gì đó mới - dù chỉ 5 phút',
      'Nói chuyện với một người lạ hoặc khám phá một nơi mới'
    ],
    
    lifePath: 'Con đường của bạn là học cách tìm tự do trong cam kết, không phải từ việc tránh né nó. Bạn ở đây để trải nghiệm cuộc sống trọn vẹn, nhưng cũng cần học rằng chiều sâu đến từ việc ở lại đủ lâu để thực sự hiểu. Hành trình của bạn là cân bằng giữa khám phá và gắn bó.',
    
    relationshipInsight: 'Trong các mối quan hệ, bạn cần không gian để thở. Bạn sợ bị "nhốt" hơn bất cứ điều gì. Nhưng sự thật là: đúng người sẽ không nhốt bạn - họ sẽ bay cùng bạn. Hãy tìm những ai coi trọng tự do của bạn và cũng mời gọi bạn đi sâu.',
    
    careerPurpose: 'Bạn phát triển trong môi trường năng động, đa dạng, cho phép di chuyển và khám phá. Du lịch, truyền thông, bán hàng, tư vấn tự do - bất cứ gì không giam bạn vào một bàn làm việc từ 9-5. Bạn cần tự do để tỏa sáng.',
    
    journalPrompts: [
      'Khi nào tôi cảm thấy tự do và sống động nhất?',
      'Tôi đang chạy trốn điều gì bằng cách không bao giờ đứng yên?',
      'Cam kết nào tôi sợ? Tại sao?',
      'Nếu tôi ở lại một chỗ đủ lâu, tôi có thể khám phá điều gì?',
      'Tôi nhầm lẫn giữa tự do và tránh trách nhiệm ở đâu?',
      'Làm sao để tôi vừa tự do vừa có chiều sâu?',
      'Điều gì đáng để tôi ở lại?'
    ],
    
    affirmations: [
      'Tôi tự do trong mọi lựa chọn của mình',
      'Cam kết không nhốt tôi - nó giải phóng tôi để đi sâu',
      'Tôi có thể khám phá mà vẫn có gốc rễ',
      'Mỗi trải nghiệm dạy tôi điều gì đó về bản thân',
      'Tôi dũng cảm thay đổi và dũng cảm ở lại',
      'Tự do thực sự là tự do lựa chọn, kể cả lựa chọn gắn bó',
      'Tôi tin vào hành trình, không cần biết đích đến'
    ],
    
    healingPractices: [
      'Adventure ritual: Mỗi tuần, làm một điều hoàn toàn mới. Ghi lại cảm giác - phấn khích? Lo sợ? Sống động?',
      'Commitment practice: Chọn một thứ nhỏ để cam kết trong 30 ngày. Quan sát điều gì nổi lên khi bạn ở lại.',
      'Breath of freedom: Hít vào sâu, tưởng tượng không khí mang theo tự do. Thở ra, buông bỏ sợ hãi bị nhốt.',
      'Grounding + flying: Đứng vững trên đất, cảm nhận gốc rễ. Sau đó mở rộng tay như muốn bay. Cả hai cùng lúc.'
    ]
  },

  6: {
    number: 6,
    title: 'Người Nuôi Dưỡng',
    subtitle: 'Năng lượng yêu thương & chăm sóc',
    emoji: '💗',
    
    coreDescription: 'Bạn là tim của gia đình, của cộng đồng. Bạn mang năng lượng của tình yêu vô điều kiện - khả năng nhìn thấy vẻ đẹp trong người khác và nuôi dưỡng nó. Bạn sinh ra để chăm sóc, để chữa lành, để tạo ra không gian ấm áp nơi mọi người có thể là chính mình. Trái tim bạn là ngôi nhà mà người khác tìm đến để được an ủi.',
    
    strengths: [
      'Yêu thương và chăm sóc không điều kiện',
      'Trách nhiệm cao với gia đình và cộng đồng',
      'Tạo không gian an toàn cho người khác',
      'Khả năng chữa lành qua sự hiện diện',
      'Nhìn thấy tiềm năng tốt đẹp trong mọi người'
    ],
    
    challenges: [
      'Quên chăm sóc bản thân vì lo cho người khác',
      'Đảm nhận quá nhiều trách nhiệm không phải của mình',
      'Khó nói "không" vì sợ làm tổn thương người khác',
      'Mong đợi sự đáp trả khi cho đi',
      'Kiệt sức vì cho quá nhiều'
    ],
    
    dailyGuidance: 'Hôm nay là ngày để bạn đổ đầy tách trà của chính mình trước. Bạn không thể rót từ một ấm trống. Hãy dành thời gian chăm sóc bản thân với cùng sự dịu dàng bạn dành cho người khác.',
    
    dailyPractices: [
      'Làm một điều tử tế cho chính bản thân',
      'Nói "không" với một yêu cầu không phục vụ bạn',
      'Hỏi bản thân: "Hôm nay tim mình cần được nuôi dưỡng như thế nào?"'
    ],
    
    lifePath: 'Con đường của bạn là học cách yêu thương người khác mà không đánh mất bản thân. Bạn ở đây để nuôi dưỡng, nhưng nuôi dưỡng bản thân cũng quan trọng không kém. Hành trình của bạn là tìm thấy sự cân bằng giữa cho đi và nhận lại, giữa phục vụ và được phục vụ.',
    
    relationshipInsight: 'Trong các mối quan hệ, bạn là người cho đi không ngừng. Nhưng hãy nhớ: yêu thương lành mạnh là song phương. Cho phép người khác chăm sóc bạn không phải là yếu đuối - đó là cách để tình yêu cân bằng. Bạn cũng xứng đáng được yêu như cách bạn yêu người khác.',
    
    careerPurpose: 'Bạn tỏa sáng trong các lĩnh vực chăm sóc, giáo dục, tư vấn, y tế, hoặc bất kỳ công việc nào phục vụ người khác. Nhưng hãy chọn môi trường tôn trọng ranh giới của bạn, nếu không bạn sẽ kiệt sức. Bạn cần được đánh giá, không bị lợi dụng.',
    
    journalPrompts: [
      'Khi nào tôi cảm thấy được yêu thương và được chăm sóc?',
      'Tôi có đang đảm nhận trách nhiệm không phải của mình?',
      'Nhu cầu nào của tôi đang bị bỏ qua?',
      'Tôi cho đi với kỳ vọng gì?',
      'Làm sao tôi biết khi nào nên dừng cho đi?',
      'Ai thực sự chăm sóc tôi khi tôi kiệt sức?',
      'Tôi sẽ chăm sóc bản thân như thế nào hôm nay?'
    ],
    
    affirmations: [
      'Tôi xứng đáng được yêu như cách tôi yêu người khác',
      'Chăm sóc bản thân không phải ích kỷ - đó là cần thiết',
      'Tôi có thể nói "không" mà vẫn là người tốt',
      'Tôi cho đi từ sự dư thừa, không phải từ sự thiếu hụt',
      'Nhu cầu của tôi cũng quan trọng',
      'Tôi cho phép bản thân được chăm sóc',
      'Tôi yêu thương bền vững khi tôi cũng yêu bản thân'
    ],
    
    healingPractices: [
      'Self-care audit: Liệt kê những gì bạn làm cho người khác. Giờ làm một trong số đó cho chính bạn.',
      'Receiving practice: Khi ai đó giúp bạn, chỉ nói "Cảm ơn" - không giải thích, không đáp lại ngay.',
      'Cup visualization: Tưởng tượng trái tim bạn là một cái cốc. Nó đang đầy hay trống? Điều gì đổ đầy nó?',
      'Boundary meditation: Thở vào, nói "Tôi mở lòng". Thở ra, nói "Tôi bảo vệ năng lượng của mình".'
    ]
  },

  7: {
    number: 7,
    title: 'Người Tìm Kiếm',
    subtitle: 'Năng lượng tâm linh & trí tuệ',
    emoji: '🔮',
    
    coreDescription: 'Bạn là người đi tìm chân lý trong thế giới đầy ảo ảnh. Bạn có nội tâm sâu thẳm, một thế giới bên trong phong phú hơn bất cứ ai có thể thấy từ bên ngoài. Bạn sinh ra để tìm kiếm ý nghĩa, để đặt câu hỏi, để nhìn xuyên qua bề mặt. Sự tĩnh lặng là ngôi nhà của bạn; sự soi chiếu là con đường bạn.',
    
    strengths: [
      'Trực giác sâu sắc và nhạy bén',
      'Tư duy phân tích và triết học',
      'Khả năng quan sát tinh tế',
      'Tìm kiếm ý nghĩa sâu xa trong mọi thứ',
      'Kết nối mạnh với thế giới tâm linh'
    ],
    
    challenges: [
      'Dễ cô lập bản thân khỏi thế giới',
      'Quá phân tích, mất đi sự tự phát',
      'Khó tin tưởng người khác',
      'Sống quá nhiều trong đầu, ít trong tim',
      'Sợ bề nông và kết nối giả tạo'
    ],
    
    dailyGuidance: 'Hôm nay là ngày của sự tĩnh lặng và quan sát. Hãy dành thời gian một mình, không phải để trốn tránh mà để kết nối sâu hơn với chính mình. Trong sự yên lặng, bạn sẽ nghe thấy những gì linh hồn mình đang thì thầm.',
    
    dailyPractices: [
      'Dành 15 phút ngồi yên trong im lặng - không điện thoại, không sách, chỉ là bạn',
      'Viết một câu hỏi sâu sắc bạn đang mang trong lòng',
      'Quan sát một điều bình thường với sự chú ý hoàn toàn'
    ],
    
    lifePath: 'Con đường của bạn là học cách cân bằng giữa thế giới bên trong và bên ngoài. Bạn ở đây để tìm kiếm chân lý, nhưng chân lý cũng sống trong kết nối với người khác, không chỉ trong sự cô độc. Hành trình của bạn là tìm thấy sự khôn ngoan trong cả sự soi chiếu lẫn sự chia sẻ.',
    
    relationshipInsight: 'Trong các mối quan hệ, bạn cần người hiểu sự cần thiết phải có không gian. Bạn không phải là người dễ mở lòng, và đó là điều bình thường. Nhưng khi bạn tìm thấy ai đó đủ kiên nhẫn để chờ đợi, hãy cho họ cơ hội nhìn vào thế giới bên trong bạn. Sự gắn kết sâu sắc đáng giá sự mạo hiểm.',
    
    careerPurpose: 'Bạn phát triển trong các lĩnh vực nghiên cứu, tâm linh, tư vấn sâu, viết lách, hoặc bất kỳ công việc nào cho phép bạn đào sâu và tìm kiếm ý nghĩa. Bạn không phù hợp với công việc bề mặt - bạn cần chiều sâu và mục đích.',
    
    journalPrompts: [
      'Câu hỏi sâu sắc nhất tôi đang mang trong lòng là gì?',
      'Tôi có đang dùng sự phân tích để tránh cảm nhận?',
      'Khi nào tôi cảm thấy được hiểu sâu sắc nhất?',
      'Tôi sợ kết nối bề mặt vì điều gì?',
      'Nếu tôi tin vào trực giác, nó sẽ nói gì?',
      'Làm sao để tôi vừa soi chiếu vừa kết nối?',
      'Điều gì xứng để tôi mở lòng?'
    ],
    
    affirmations: [
      'Tôi tin vào trực giác và trí tuệ bên trong',
      'Sự tĩnh lặng là nguồn sức mạnh của tôi',
      'Tôi có thể sâu sắc mà vẫn kết nối',
      'Không phải mọi thứ đều cần được phân tích',
      'Tôi cho phép bản thân cảm nhận, không chỉ suy nghĩ',
      'Thế giới bên trong tôi là kho báu',
      'Tôi mở lòng với người xứng đáng'
    ],
    
    healingPractices: [
      'Silent sitting: 20 phút mỗi ngày, chỉ ngồi và quan sát tâm trí. Không cố đạt được gì.',
      'Question journaling: Viết một câu hỏi sâu sắc. Ngồi yên 5 phút. Viết câu trả lời đầu tiên nổi lên.',
      'Nature contemplation: Ngồi trong tự nhiên. Quan sát một thứ (lá cây, đám mây) trong 10 phút. Thấy gì?',
      'Vulnerability practice: Chia sẻ một suy nghĩ sâu với một người. Quan sát sợ hãi và sự nhẹ nhõm.'
    ]
  },

  8: {
    number: 8,
    title: 'Người Quyền Lực',
    subtitle: 'Năng lượng thành công & thịnh vượng',
    emoji: '👑',
    
    coreDescription: 'Bạn mang năng lượng của sự biểu hiện - khả năng biến ý tưởng thành hiện thực vật chất. Bạn sinh ra để thành công, để tạo ảnh hưởng, để xây dựng đế chế (dù nhỏ hay lớn). Bạn hiểu rằng quyền lực không phải là xấu - khi được dùng đúng, nó là công cụ để tạo ra thay đổi tích cực. Bạn là cầu nối giữa thế giới tinh thần và vật chất.',
    
    strengths: [
      'Tự tin và quyền lực tự nhiên',
      'Khả năng biểu hiện mục tiêu thành hiện thực',
      'Tư duy chiến lược và nhìn xa',
      'Quản lý tài chính và nguồn lực tốt',
      'Truyền cảm hứng cho người khác thành công'
    ],
    
    challenges: [
      'Quá tập trung vào thành công vật chất',
      'Sợ thất bại hoặc mất quyền kiểm soát',
      'Khó cân bằng công việc và đời sống',
      'Có thể trở nên độc đoán hoặc thao túng',
      'Đánh đồng giá trị bản thân với thành tích'
    ],
    
    dailyGuidance: 'Hôm nay năng lượng hỗ trợ sự biểu hiện và hành động. Bạn có khả năng tạo ra kết quả cụ thể. Nhưng hãy nhớ: thành công thực sự không chỉ là những gì bạn đạt được, mà còn là người bạn trở thành trong quá trình đó.',
    
    dailyPractices: [
      'Viết ra một mục tiêu cụ thể và một hành động nhỏ để tiến đến nó',
      'Hỏi bản thân: "Thành công của tôi có phục vụ ai ngoài tôi?"',
      'Dành thời gian với người thân - quyền lực thực sự là cân bằng'
    ],
    
    lifePath: 'Con đường của bạn là học cách sử dụng quyền lực một cách có trách nhiệm và từ bi. Bạn ở đây để thành công, nhưng thành công đích thực là khi nó nâng đỡ người khác, không chỉ bản thân. Hành trình của bạn là tìm thấy sự cân bằng giữa đạt được và cho đi, giữa thế giới vật chất và tinh thần.',
    
    relationshipInsight: 'Trong các mối quan hệ, bạn có xu hướng muốn kiểm soát. Nhưng yêu thương thực sự đòi hỏi sự buông bỏ kiểm soát, sự mềm mại. Hãy tìm người không sợ sức mạnh của bạn nhưng cũng không để bạn thống trị. Quan hệ đối tác thực sự là sự cân bằng quyền lực.',
    
    careerPurpose: 'Bạn phát triển trong các vai trò lãnh đạo, kinh doanh, quản lý cấp cao, tài chính, hoặc bất kỳ lĩnh vực nào cho phép bạn tạo ảnh hưởng lớn. Bạn không ngại trách nhiệm - bạn được sinh ra để nắm giữ nó. Nhưng hãy dùng quyền lực để phục vụ, không phải để thống trị.',
    
    journalPrompts: [
      'Thành công với tôi thực sự nghĩa là gì?',
      'Tôi có đang đánh đồng giá trị bản thân với thành tích?',
      'Tôi sợ thất bại điều gì? Tại sao?',
      'Quyền lực của tôi đang phục vụ ai?',
      'Tôi cần buông bỏ kiểm soát ở đâu?',
      'Làm sao để tôi vừa thành công vừa có ý nghĩa?',
      'Di sản nào tôi muốn để lại?'
    ],
    
    affirmations: [
      'Tôi xứng đáng với thành công và thịnh vượng',
      'Quyền lực của tôi phục vụ mục đích cao hơn',
      'Tôi có thể mạnh mẽ mà vẫn từ bi',
      'Thất bại là bài học, không phải bản án',
      'Giá trị của tôi không phụ thuộc vào thành tích',
      'Tôi tạo ra thịnh vượng để chia sẻ, không phải để giữ lại',
      'Tôi cân bằng giữa đạt được và là được'
    ],
    
    healingPractices: [
      'Success redefinition: Viết lại định nghĩa thành công của bạn. Bao gồm cả tình yêu, sức khỏe, bình an.',
      'Power meditation: Ngồi yên. Cảm nhận quyền lực trong bạn - không phải để khống chế mà để phục vụ.',
      'Letting go ritual: Viết một điều bạn đang kiểm soát quá chặt. Đốt giấy. Buông.',
      'Generosity practice: Cho đi - tiền, thời gian, kiến thức - không mong đợi đáp lại. Cảm nhận sự phong phú.'
    ]
  },

  9: {
    number: 9,
    title: 'Người Nhân Ái',
    subtitle: 'Năng lượng từ bi & hoàn thiện',
    emoji: '🌍',
    
    coreDescription: 'Bạn là linh hồn cũ trong thân xác trẻ. Bạn mang năng lượng của sự hoàn thiện - bạn đã trải qua đủ để hiểu sự đau khổ của con người, và điều đó biến bạn thành người vô cùng từ bi. Bạn sinh ra để phục vụ nhân loại, để chữa lành những vết thương tập thể, để nhắc nhở rằng chúng ta đều kết nối với nhau. Trái tim bạn đủ rộng để ôm cả thế giới.',
    
    strengths: [
      'Từ bi sâu sắc với mọi người',
      'Nhìn thấy bức tranh toàn cảnh lớn',
      'Khả năng tha thứ và buông bỏ',
      'Khôn ngoan từ nhiều trải nghiệm',
      'Mong muốn phục vụ và cho đi'
    ],
    
    challenges: [
      'Khó đặt ranh giới vì muốn giúp tất cả mọi người',
      'Mang nặng nỗi đau của thế giới',
      'Quên chăm sóc bản thân vì lo cho nhân loại',
      'Khó hoàn thành một chu kỳ và bắt đầu mới',
      'Đôi khi bi quan về thế giới'
    ],
    
    dailyGuidance: 'Hôm nay là ngày để cho đi - nhưng hãy bắt đầu bằng việc cho đi sự từ bi cho chính bạn. Bạn không thể cứu thế giới nếu bạn đang kiệt sức. Hãy làm một điều tốt, dù nhỏ, và tin rằng gợn sóng của nó sẽ lan tỏa.',
    
    dailyPractices: [
      'Làm một hành động tử tế nhỏ cho ai đó - hoặc cho chính bạn',
      'Thực hành tha thứ - bắt đầu từ một điều nhỏ',
      'Viết ra một điều bạn cần buông bỏ để tiến lên'
    ],
    
    lifePath: 'Con đường của bạn là học cách phục vụ mà không đánh mất chính mình. Bạn ở đây để chữa lành thế giới, nhưng bạn không thể làm điều đó một mình, và đó cũng không phải trách nhiệm của bạn. Hành trình của bạn là tìm thấy sự cân bằng giữa cho đi và nhận lại, giữa yêu thương nhân loại và yêu thương bản thân.',
    
    relationshipInsight: 'Trong các mối quan hệ, bạn thường cho nhiều hơn nhận. Bạn đến để dạy về tình yêu vô điều kiện, nhưng cũng cần học rằng bạn cũng xứng đáng nhận được nó. Hãy tìm người coi trọng trái tim lớn của bạn mà không lợi dụng nó.',
    
    careerPurpose: 'Bạn phát triển trong các lĩnh vực nhân đạo, phi lợi nhuận, nghệ thuật chữa lành, giáo dục, hoặc bất kỳ công việc nào phục vụ cộng đồng lớn hơn. Bạn không sinh ra để chỉ làm giàu cho bản thân - bạn cần cảm thấy công việc của mình tạo ra ý nghĩa cho thế giới.',
    
    journalPrompts: [
      'Tôi đang mang nặng nỗi đau nào không phải của mình?',
      'Điều gì tôi cần tha thứ - cho người khác hoặc cho chính mình?',
      'Tôi có đang cứu người khác để tránh đối mặt với chính mình?',
      'Ranh giới nào tôi cần đặt ra để bảo vệ năng lượng?',
      'Tôi phục vụ từ sự dư thừa hay sự thiếu hụt?',
      'Làm sao để tôi yêu thương thế giới mà không kiệt sức?',
      'Chu kỳ nào trong đời tôi đang cần kết thúc?'
    ],
    
    affirmations: [
      'Tôi cho đi từ sự phong phú, không phải sự thiếu hụt',
      'Tôi có thể yêu thương thế giới mà vẫn chăm sóc bản thân',
      'Tha thứ giải phóng tôi, không phải người kia',
      'Tôi buông bỏ điều không còn phục vụ tôi',
      'Từ bi của tôi bao gồm cả chính mình',
      'Tôi không cần cứu tất cả mọi người',
      'Mỗi kết thúc là khởi đầu mới'
    ],
    
    healingPractices: [
      'Compassion meditation: Thở vào, nhận lấy đau khổ (của bạn, của thế giới). Thở ra, gửi đi yêu thương.',
      'Forgiveness ritual: Viết thư tha thứ (không cần gửi) - cho người khác hoặc cho bạn. Sau đó đốt hoặc xé bỏ.',
      'Boundary blessing: Tưởng tượng một vòng tròn ánh sáng quanh bạn. Bên trong là không gian thiêng. Bảo vệ nó.',
      'Letting go ceremony: Chọn một thứ để buông bỏ. Viết ra. Gửi xuống sông hoặc chôn đất. Chào tạm biệt.'
    ]
  }
};
