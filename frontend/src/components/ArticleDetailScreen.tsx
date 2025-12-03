import { useState } from 'react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { ArrowLeft, Bookmark, Share2 } from 'lucide-react';
import { MarkdownContent } from './MarkdownContent';

interface ArticleDetailScreenProps {
    articleId: string;
    onNavigate: (screen: string, articleId?: string) => void;
    fromScreen?: 'home' | 'articles';
}

// Full article data with detailed content
const articlesData = {
    "chua-lanh-cam-xuc-101": {
        id: "chua-lanh-cam-xuc-101",
        title: 'Chữa lành cảm xúc 101 – Bắt đầu từ hiểu mình, không phải quên đi nỗi đau',
        description: '"Chữa lành cảm xúc" không phải quên đi quá khứ, mà là học cách nhìn lại, hiểu, và chăm sóc cảm xúc của chính mình',
        image: 'https://images.unsplash.com/photo-1627586718259-20c7fc926a01?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYWxtJTIwbWVkaXRhdGlvbiUyMG1vcm5pbmd8ZW58MXx8fHwxNzYxNDk0MTI2fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Chữa lành',
        category: 'healing',
        readTime: '12 phút',
        date: 'Hôm nay',
        color: 'rgba(201, 229, 233, 0.3)',
        content: [
            {
                type: 'heading',
                level: 2,
                text: '1️⃣ Chữa lành cảm xúc là gì?'
            },
            {
                type: 'paragraph',
                text: '"Chữa lành cảm xúc" (Emotional Healing) là quá trình **nhận diện, hiểu, và xử lý những tổn thương bên trong**.\n\nKhông phải là "hết buồn", mà là **học cách đi qua nỗi buồn một cách nhẹ nhàng hơn.**'
            },
            {
                type: 'quote',
                text: 'Healing không khiến bạn quên mọi chuyện.\n\nHealing giúp bạn cảm được mọi chuyện – nhưng không còn bị nó điều khiển.'
            },
            {
                type: 'heading',
                level: 2,
                text: '2️⃣ Vì sao con người cần healing?'
            },
            {
                type: 'paragraph',
                text: 'Bởi vì ai trong chúng ta cũng từng bị tổn thương — từ những điều tưởng như rất nhỏ:'
            },
            {
                type: 'list',
                items: [
                    'Lời chê của bố mẹ',
                    'Sự im lặng của người mình yêu',
                    'Một lần bị bỏ rơi hay không được lắng nghe'
                ]
            },
            {
                type: 'paragraph',
                text: 'Theo thời gian, **những cảm xúc bị nén lại** không biến mất. \n\nChúng chỉ nằm yên trong cơ thể — cho đến khi một sự kiện khác kích hoạt, và ta phản ứng quá mạnh so với tình huống.\n\nHealing chính là hành trình hiểu và giải phóng năng lượng bị mắc kẹt đó.'
            },
            {
                type: 'heading',
                level: 2,
                text: '3️⃣ 5 dấu hiệu bạn đang mang tổn thương cảm xúc'
            },
            {
                type: 'table',
                headers: ['Dấu hiệu', 'Mô tả'],
                rows: [
                    ['💔 Nhạy cảm quá mức', 'Một lời nói nhỏ cũng khiến bạn đau'],
                    ['💤 Cảm thấy mệt vô cớ', 'Cơ thể luôn kiệt sức dù không làm gì'],
                    ['💭 Overthinking', 'Nghĩ lại chuyện cũ mãi không dứt'],
                    ['💬 Sợ bị bỏ rơi / bị hiểu lầm', 'Luôn muốn làm hài lòng người khác'],
                    ['💧 Khó biểu lộ cảm xúc', 'Không dám khóc, không dám giận']
                ]
            },
            {
                type: 'paragraph',
                text: 'Nếu bạn thấy mình trong những dòng này, đó không phải là yếu đuối — mà là tín hiệu rằng bạn đã chịu đựng quá lâu.'
            },
            {
                type: 'heading',
                level: 2,
                text: '4️⃣ Hiểu vòng đời của cảm xúc'
            },
            {
                type: 'paragraph',
                text: 'Cảm xúc cũng có vòng đời: **sinh ra – đạt đỉnh – rồi biến mất**.\nNhưng nếu bạn kìm nén nó, cảm xúc sẽ **kẹt lại trong cơ thể.**'
            },
            {
                type: 'paragraph',
                text: 'Ví dụ:'
            },
            {
                type: 'list',
                items: [
                    'Khi tức giận mà không dám nói → năng lượng kẹt ở ngực',
                    'Khi buồn mà không cho phép mình khóc → năng lượng kẹt ở bụng',
                    'Khi sợ hãi mà giả vờ "ổn" → năng lượng kẹt trong đầu'
                ]
            },
            {
                type: 'quote',
                text: 'Healing là cho phép cảm xúc đi trọn vòng đời của nó, thay vì dừng giữa chừng.'
            },
            {
                type: 'heading',
                level: 2,
                text: '5️⃣ Các giai đoạn của hành trình chữa lành'
            },
            {
                type: 'list',
                items: [
                    '1️⃣ Nhận biết: "À, mình đang bị tổn thương."',
                    '2️⃣ Thừa nhận: Không phủ nhận, không chạy trốn.',
                    '3️⃣ Diễn đạt: Viết, nói, hoặc thể hiện ra bằng cách an toàn.',
                    '4️⃣ Hiểu gốc rễ: Cảm xúc này đến từ đâu – hiện tại hay quá khứ?',
                    '5️⃣ Thay đổi: Tập phản ứng khác đi, dịu dàng hơn với chính mình.'
                ]
            },
            {
                type: 'paragraph',
                text: 'Healing là con đường xoắn ốc – bạn sẽ gặp lại nỗi đau cũ, nhưng mỗi lần, bạn sẽ thấy mình mạnh mẽ hơn.'
            },
            {
                type: 'heading',
                level: 2,
                text: '6️⃣ 7 cách chữa lành cảm xúc hiệu quả'
            },
            {
                type: 'heading',
                level: 3,
                text: '🌿 1. Viết nhật ký cảm xúc'
            },
            {
                type: 'paragraph',
                text: 'Ghi lại cảm xúc mỗi ngày giúp bạn "dọn dẹp" tâm trí. Bạn có thể bắt đầu với 3 câu:'
            },
            {
                type: 'list',
                items: [
                    '"Hôm nay mình cảm thấy…"',
                    '"Điều khiến mình như vậy là…"',
                    '"Mình muốn nhắn nhủ bản thân…"'
                ]
            },
            {
                type: 'paragraph',
                text: '👉 Thực hành ngay tại **[Healing Minimal](https://healinglinh.life/app/cam-xuc)**'
            },
            {
                type: 'heading',
                level: 3,
                text: '💗 2. Cho phép mình được cảm'
            },
            {
                type: 'paragraph',
                text: 'Không cần tỏ ra ổn. \n\nKhóc, tức giận, thất vọng — đều là cảm xúc hợp lệ. \n\nHãy cho chúng được chảy qua, thay vì bị chôn vùi.'
            },
            {
                type: 'heading',
                level: 3,
                text: '🌸 3. Thiền và hít thở'
            },
            {
                type: 'paragraph',
                text: 'Hít vào 4s – Giữ 7s – Thở ra 8s.\n\nHơi thở là cầu nối giữa cơ thể và tâm trí. Mỗi hơi thở chậm lại là một lần bạn trở về với chính mình.'
            },
            {
                type: 'heading',
                level: 3,
                text: '🪞 4. Viết thư cho bản thân trong quá khứ'
            },
            {
                type: 'paragraph',
                text: 'Một lá thư cho "mình năm 10 tuổi" hay "mình của ngày tổn thương". Không cần hoa mỹ, chỉ cần thành thật.'
            },
            {
                type: 'quote',
                text: '"Tôi xin lỗi vì đã không bảo vệ bạn.\nGiờ tôi ở đây, và bạn được an toàn rồi."'
            },
            {
                type: 'heading',
                level: 3,
                text: '☁️ 5. Giảm tiếp xúc với điều tiêu cực'
            },
            {
                type: 'paragraph',
                text: 'Tạm xa mạng xã hội, những người khiến bạn kiệt sức, hoặc công việc quá tải. Không phải trốn chạy — mà là **trao cho bản thân không gian hồi phục.**'
            },
            {
                type: 'heading',
                level: 3,
                text: '💬 6. Chia sẻ với người đáng tin'
            },
            {
                type: 'paragraph',
                text: 'Một người bạn, người thân, hoặc cộng đồng healing. Khi nói ra, bạn không còn phải mang mọi thứ một mình.'
            },
            {
                type: 'heading',
                level: 3,
                text: '🌷 7. Nuôi dưỡng cơ thể'
            },
            {
                type: 'paragraph',
                text: 'Ăn đúng giờ, ngủ đủ, đi bộ, nghe nhạc nhẹ. Cơ thể là ngôi nhà của cảm xúc — nếu bạn chăm sóc nó, bạn cũng đang chữa lành tâm hồn mình.'
            },
            {
                type: 'heading',
                level: 2,
                text: '7️⃣ Những sai lầm thường gặp khi "healing"'
            },
            {
                type: 'list',
                items: [
                    'Muốn hết đau ngay lập tức - Healing không phải phép màu – nó cần thời gian',
                    'Tự cô lập - Bạn không cần phải chữa lành một mình',
                    'So sánh hành trình của mình với người khác - Không ai "healed" hơn ai – chỉ là họ đang ở giai đoạn khác',
                    'Ép mình phải tích cực mọi lúc - Tích cực giả tạo chỉ khiến cảm xúc thật bị kìm nén. Hãy cho phép mình được bình thường hóa việc không ổn'
                ]
            },
            {
                type: 'heading',
                level: 2,
                text: '8️⃣ Healing không phải chạy trốn – mà là trở về'
            },
            {
                type: 'paragraph',
                text: 'Bạn không cần "trở thành người mới". Bạn chỉ cần **trở lại làm người cũ – nhưng với trái tim được ôm ấp nhiều hơn.**'
            },
            {
                type: 'quote',
                text: 'Healing là hành trình trở về,\nvề với hơi thở, với cơ thể, và với cảm xúc thật của chính bạn.'
            },
            {
                type: 'heading',
                level: 2,
                text: '9️⃣ Bắt đầu hành trình healing tại Healing Minimal'
            },
            {
                type: 'paragraph',
                text: 'Tại Healing Minimal, bạn có thể:'
            },
            {
                type: 'list',
                items: [
                    '🌿 Viết Nhật ký cảm xúc mỗi ngày',
                    '🌸 Rút Tarot của ngày để hiểu thông điệp cảm xúc',
                    '💫 Theo dõi Hành trình cảm xúc (Emotion Timeline)',
                    '💌 Gửi thư cho chính mình hoặc cho inner child'
                ]
            },
            {
                type: 'paragraph',
                text: 'Healing không phải con đường xa, chỉ là mỗi ngày – một hơi thở, một dòng chữ, một giây bạn ở bên chính mình. 🌙'
            },
            {
                type: 'cta',
                text: '✍️ Hãy bắt đầu hành trình chữa lành cảm xúc của bạn tại Healing Minimal – nơi mỗi dòng chữ đều là một bước về với chính mình.',
                action: 'home'
            }
        ]
    },
    "tarot-hang-ngay":
    {
        id: "tarot-hang-ngay",
        title: 'Tarot của ngày – Thông điệp cảm xúc bạn cần hôm nay',
        description: 'Rút 1 lá bài để hiểu điều bạn đang cần đối diện, buông bỏ hoặc chữa lành',
        image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx0YXJvdCUyMGNhcmRzJTIwbWlzdHljJTIwbXlzdGVyeXxlbnwxfHx8fDE3NjE0OTQ0ODV8MA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Tarot',
        category: 'tarot',
        readTime: '12 phút',
        date: 'Hôm nay',
        color: 'rgba(201, 229, 233, 0.3)',
        content: [
            {
                type: 'heading',
                level: 2,
                text: '🌙 Tarot của ngày là gì?'
            },
            {
                type: 'paragraph',
                text: '"Tarot của ngày" là một nghi thức nhỏ để bạn dừng lại vài phút, hỏi mình: "Hôm nay, mình cần hiểu điều gì?" \n\nBạn rút 1 lá bài — không để tiên đoán tương lai, mà để hiểu sâu hơn điều tâm trí đang muốn nói. Đó là một hình thức self-reflection (tự phản chiếu), giúp bạn kết nối với cảm xúc ẩn sâu bên trong.'
            },
            {
                type: 'heading',
                level: 2,
                text: '✨ Vì sao Tarot có thể giúp bạn chữa lành?'
            },
            {
                type: 'paragraph',
                text: 'Tarot không thần bí. Tarot là ngôn ngữ của hình ảnh và biểu tượng, đánh thức phần trực giác trong bạn – phần thường bị lấn át bởi lý trí và lo toan hàng ngày.\n\nKhi bạn nhìn vào một lá bài, não bộ bắt đầu kích hoạt vùng cảm xúc, khiến những điều bạn chôn giấu được "trồi lên" nhẹ nhàng, an toàn.'
            },
            {
                type: 'quote',
                text: 'Tarot không cho bạn biết tương lai – Tarot giúp bạn hiểu hiện tại.'
            },
            {
                type: 'heading',
                level: 2,
                text: '🕯️ Cách rút Tarot của ngày đúng cách'
            },
            {
                type: 'heading',
                level: 3,
                text: 'Chuẩn bị'
            },
            {
                type: 'list',
                items: [
                    'Chọn thời điểm yên tĩnh (sáng sớm hoặc tối muộn)',
                    'Hít sâu 3 lần',
                    'Đặt tay lên tim và hỏi: "Mình cần thông điệp nào cho hôm nay?"'
                ]
            },
            {
                type: 'heading',
                level: 3,
                text: 'Rút bài'
            },
            {
                type: 'list',
                items: [
                    'Chọn 1 lá theo trực giác đầu tiên',
                    'Không cần hiểu nghĩa bài — hãy nhìn hình ảnh: màu sắc, cảm xúc, ánh sáng'
                ]
            },
            {
                type: 'heading',
                level: 3,
                text: 'Viết lại cảm nhận đầu tiên'
            },
            {
                type: 'list',
                items: [
                    '"Tôi thấy lá này khiến mình cảm thấy…?"',
                    '"Điều này nhắc mình nhớ đến…?"'
                ]
            },
            {
                type: 'paragraph',
                text: 'Bạn vừa thực hiện xong một phiên micro journaling — nhẹ nhàng mà sâu.'
            },
            {
                type: 'heading',
                level: 2,
                text: '🌿 Ý nghĩa 5 nhóm bài phổ biến trong Tarot'
            },
            {
                type: 'table',
                headers: ['Nhóm', 'Biểu tượng', 'Thông điệp cảm xúc chính'],
                rows: [
                    ['Major Arcana', '🌿', 'Bước ngoặt, nhận thức mới'],
                    ['Cups', '❤️', 'Lắng nghe trái tim, chữa lành kết nối'],
                    ['Wands', '🔥', 'Dám bước ra, khơi lại năng lượng'],
                    ['Pentacles', '💰', 'Tập trung chăm sóc cơ thể, công việc'],
                    ['Swords', '💨', 'Buông suy nghĩ tiêu cực, cân bằng lý trí']
                ]
            },
            {
                type: 'heading',
                level: 2,
                text: '💭 Cách đọc thông điệp cảm xúc qua 1 lá bài'
            },
            {
                type: 'heading',
                level: 3,
                text: 'Bước 1 – Nhìn hình'
            },
            {
                type: 'paragraph',
                text: 'Đừng đọc nghĩa – chỉ nhìn hình. Hỏi: "Cảm giác đầu tiên của mình là gì?" Có thể là bình yên, lo lắng, ánh sáng, bóng tối…'
            },
            {
                type: 'heading',
                level: 3,
                text: 'Bước 2 – Gọi tên cảm xúc'
            },
            {
                type: 'paragraph',
                text: 'Cảm xúc này phản chiếu điều gì trong bạn? Có đang buồn, sợ, hay cần được yêu thương?'
            },
            {
                type: 'heading',
                level: 3,
                text: 'Bước 3 – Viết 2–3 dòng lại'
            },
            {
                type: 'quote',
                text: '"Lá bài hôm nay khiến mình thấy…\nCó lẽ mình đang cần học cách…\nMình biết mình đã đi được xa hơn mình nghĩ."\n\nViệc ghi lại chính là cách "giữ" lại năng lượng chữa lành của Tarot.'
            },
            {
                type: 'heading',
                level: 2,
                text: '🌙 Tarot không dự đoán – Tarot là gương phản chiếu'
            },
            {
                type: 'paragraph',
                text: 'Đừng tìm câu trả lời "đúng hay sai". Tarot chỉ giúp bạn soi sáng phần mờ trong lòng mình – nơi chứa câu trả lời bạn đã có sẵn.'
            },
            {
                type: 'quote',
                text: 'Bạn không cần tin Tarot. Bạn chỉ cần tin vào cảm giác mà Tarot đánh thức trong bạn.'
            },
            {
                type: 'heading',
                level: 2,
                text: '⏰ Khi nào nên rút bài Tarot của ngày?'
            },
            {
                type: 'list',
                items: [
                    'Buổi sáng: để đặt ý định cho ngày mới',
                    'Khi thấy lo lắng hoặc bế tắc',
                    'Khi muốn hiểu rõ hơn về một cảm xúc',
                    'Trước khi ngủ: để tổng kết năng lượng của ngày'
                ]
            },
            {
                type: 'paragraph',
                text: "💡 **Mẹo**: Bạn có thể lưu lại lá bài mỗi ngày → sau 1 tháng sẽ thấy hành trình cảm xúc của mình thay đổi như thế nào."
            },
            {
                type: 'heading',
                level: 2,
                text: '🌸 Kết nối với cảm xúc qua Tarot tại Healing Minimal'
            },
            {
                type: 'paragraph',
                text: 'Trên Healing Minimal, bạn có thể:'
            },
            {
                type: 'list',
                items: [
                    'Rút Tarot trong ngày – nhận thông điệp nhẹ nhàng cho cảm xúc hôm nay',
                    'Viết lại Emotion Journal – ghi vài dòng sau mỗi lần rút bài',
                    'Lưu lại hành trình Healing timeline – theo dõi năng lượng cảm xúc của bạn'
                ]
            },
            {
                type: 'paragraph',
                text: 'Mỗi lá bài là một lời nhắc nhở nhỏ từ vũ trụ – rằng bạn đang làm tốt hơn mình tưởng 🌿'
            },
            {
                type: 'cta',
                text: '🌸 Hãy rút lá bài Tarot hôm nay – và xem thông điệp dịu dàng nào đang chờ bạn.',
                action: 'tarot'
            }
        ]
    },
    "stress-test-hieu-muc-do-cang-thang": {
        id: "stress-test-hieu-muc-do-cang-thang",
        title: 'Stress Test – Hiểu mức độ căng thẳng & Cách giảm stress nhẹ nhàng',
        description: 'Không cần bài test phức tạp, bạn có thể tự đo mức độ stress bằng cách lắng nghe cơ thể và ghi lại cảm xúc mỗi ngày',
        image: 'https://images.unsplash.com/photo-1499209974431-9dddcece7f88?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzdHJlc3MlMjByZWxpZWYlMjBjYWxtfGVufDF8fHx8MTc2MTQ5NDQ4NXww&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Tự chăm sóc',
        category: 'self-care',
        readTime: '8 phút',
        date: 'Hôm nay',
        color: 'rgba(251, 231, 213, 0.3)',
        content: [
            {
                type: 'heading',
                level: 2,
                text: '1️⃣ Stress là gì và vì sao ta dễ bị căng thẳng?'
            },
            {
                type: 'paragraph',
                text: 'Stress không xấu. \nĐó là **cách cơ thể phản ứng khi bạn cảm thấy quá tải**. \nNhưng khi nó kéo dài, stress sẽ biến thành lo âu, kiệt sức, và dần làm bạn "mất kết nối" với chính mình.'
            },
            {
                type: 'paragraph',
                text: 'Có khi bạn không cần "test", bạn chỉ cần thừa nhận rằng:\n"Mình đang mệt, và mình cần dừng lại một chút."'
            },
            {
                type: 'heading',
                level: 2,
                text: '2️⃣ Làm sao để biết mình đang stress?'
            },
            {
                type: 'paragraph',
                text: 'Không cần thang đo, bạn có thể **quan sát 3 nhóm dấu hiệu**:'
            },
            {
                type: 'heading',
                level: 3,
                text: '💭 1. Trong tâm trí'
            },
            {
                type: 'list',
                items: [
                    'Nghĩ mãi về 1 việc không dừng được',
                    'Lo sợ, bất an dù không có lý do rõ',
                    'Tự trách hoặc tự nghi ngờ mình'
                ]
            },
            {
                type: 'heading',
                level: 3,
                text: '💓 2. Trong cơ thể'
            },
            {
                type: 'list',
                items: [
                    'Khó ngủ, tim đập nhanh, nhức đầu, đau cổ vai gáy',
                    'Mệt nhưng không thể nghỉ',
                    'Cảm thấy "chẳng có năng lượng"'
                ]
            },
            {
                type: 'heading',
                level: 3,
                text: '💬 3. Trong hành vi'
            },
            {
                type: 'list',
                items: [
                    'Dễ cáu, dễ im lặng',
                    'Trốn tránh, không muốn gặp ai',
                    'Làm việc nhiều hơn để quên mệt'
                ]
            },
            {
                type: 'paragraph',
                text: 'Nếu bạn thấy **từ 2 nhóm trở lên lặp lại hơn 1 tuần**, đó chính là tín hiệu của stress.'
            },
            {
                type: 'heading',
                level: 2,
                text: '3️⃣ Đo mức độ stress bằng cách ghi cảm xúc'
            },
            {
                type: 'paragraph',
                text: 'Bạn không cần bảng điểm.\nBạn có thể "đo stress" bằng cách **ghi lại cảm xúc trung thực mỗi ngày**.'
            },
            {
                type: 'paragraph',
                text: 'Ví dụ:'
            },
            {
                type: 'quote',
                text: '"Hôm nay mình thấy kiệt sức." \n\n"Mình thấy sợ khi người khác im lặng với mình."\n\n"Mình không hiểu vì sao mình thấy buồn như vậy."'
            },
            {
                type: 'paragraph',
                text: 'Khi bạn viết, bạn **tự nhìn lại cơ thể và tâm trí**.\nĐó chính là cách "test stress" chân thật nhất — không phải bằng con số, mà bằng sự thành thật với cảm xúc.'
            },
            {
                type: 'paragraph',
                text: '👉 Bạn có thể thử ngay tại **[Healing Minimal](https://healinglinh.life/app/cam-xuc)** – nơi bạn chỉ cần viết vài dòng, không bị chấm điểm, không bị phán xét.'
            },
            {
                type: 'heading',
                level: 2,
                text: '4️⃣ Nguyên nhân gốc khiến bạn bị stress'
            },
            {
                type: 'list',
                items: [
                    'Quá tải kỳ vọng – Bạn ôm quá nhiều việc và sợ người khác thất vọng',
                    'Thiếu an toàn cảm xúc – Không dám nói ra điều thật',
                    'Mất kết nối với cơ thể – Quên ăn, quên nghỉ, quên hít thở',
                    'So sánh bản thân – Luôn nghĩ mình "chưa đủ tốt"',
                    'Không có thời gian tĩnh lặng – Mọi thứ quá ồn ào'
                ]
            },
            {
                type: 'heading',
                level: 2,
                text: '5️⃣ 6 cách giảm stress tự nhiên – không cần test, không cần thuốc'
            },
            {
                type: 'heading',
                level: 3,
                text: '🌬 1. Hít thở sâu 3 lần mỗi khi thấy căng'
            },
            {
                type: 'paragraph',
                text: 'Chỉ 1 phút cũng giúp reset lại cơ thể.'
            },
            {
                type: 'heading',
                level: 3,
                text: '✍️ 2. Viết 3 dòng cảm xúc mỗi tối'
            },
            {
                type: 'paragraph',
                text: 'Đừng cố viết hay, chỉ cần thật.\n\n→ Dùng Nhật ký cảm xúc tại **[Healing Minimal](https://healinglinh.life/app/biet-on)**.'
            },
            {
                type: 'heading',
                level: 3,
                text: '💧 3. Uống nước chậm lại'
            },
            {
                type: 'paragraph',
                text: 'Nghe đơn giản, nhưng khi bạn uống nước chậm, tim và nhịp thở cũng dịu đi.'
            },
            {
                type: 'heading',
                level: 3,
                text: '📵 4. Tắt điện thoại trước khi ngủ'
            },
            {
                type: 'paragraph',
                text: 'Giúp não nghỉ ngơi thật sự.'
            },
            {
                type: 'heading',
                level: 3,
                text: '🎧 5. Nghe nhạc nhẹ hoặc thiền 5 phút'
            },
            {
                type: 'paragraph',
                text: 'Giúp cơ thể trở về trạng thái an toàn.'
            },
            {
                type: 'heading',
                level: 3,
                text: '💌 6. Viết thư cho chính mình'
            },
            {
                type: 'paragraph',
                text: 'Hãy viết: "Mình đã cố gắng nhiều rồi. Giờ mình được phép nghỉ ngơi."'
            },
            {
                type: 'heading',
                level: 2,
                text: '6️⃣ Khi nào nên tìm sự giúp đỡ?'
            },
            {
                type: 'paragraph',
                text: 'Nếu bạn:'
            },
            {
                type: 'list',
                items: [
                    'Mất ngủ hơn 2 tuần',
                    'Khó kiểm soát cảm xúc',
                    'Cảm thấy vô vọng hoặc muốn biến mất'
                ]
            },
            {
                type: 'paragraph',
                text: '→ Hãy nói chuyện với người bạn tin tưởng, hoặc tìm đến chuyên viên tâm lý.\nKhông ai nên đi qua stress một mình.'
            },
            {
                type: 'heading',
                level: 2,
                text: '7️⃣ Healing không phải loại bỏ stress'
            },
            {
                type: 'paragraph',
                text: 'Healing là học cách nhìn stress bằng ánh mắt dịu dàng hơn.\nKhông chạy trốn, không đè nén.\nChỉ là dừng lại, thở chậm, và hỏi:'
            },
            {
                type: 'quote',
                text: '"Cơ thể mình đang muốn nói điều gì với mình vậy?"'
            },
            {
                type: 'cta',
                text: 'Hôm nay, thay vì làm một bài test, hãy thử viết 3 dòng cảm xúc thật của bạn tại Healing Minimal.\nĐó chính là Stress Test của riêng bạn.',
                action: 'cam-xuc'
            }
        ]
    },
    "nghe-thuat-tho-de-tim-lai-binh-yen": {
        id: "nghe-thuat-tho-de-tim-lai-binh-yen",
        title: 'Nghệ thuật thở để tìm lại bình yên',
        description: 'Kỹ thuật 4-7-8 giúp bạn trở về với giây phút hiện tại',
        image: 'https://images.unsplash.com/photo-1627586718259-20c7fc926a01?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYWxtJTIwbWVkaXRhdGlvbiUyMG1vcm5pbmd8ZW58MXx8fHwxNzYxNDk0MTI2fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Chánh niệm',
        category: 'mindfulness',
        readTime: '4 phút',
        date: 'Hôm nay',
        content: [
            {
                type: 'paragraph',
                text: 'Trong nhịp sống hối hả, chúng ta thường quên mất hơi thở của chính mình. Nhưng hơi thở, thứ gần gũi nhất với chúng ta từ khi chào đời, lại chính là chìa khóa để trở về với bình yên nội tâm.'
            },
            {
                type: 'heading',
                text: 'Kỹ thuật 4-7-8 là gì?'
            },
            {
                type: 'paragraph',
                text: 'Được phát triển bởi Tiến sĩ Andrew Weil, kỹ thuật 4-7-8 là một phương pháp thở đơn giản nhưng mạnh mẽ, được mệnh danh là "liều thuốc an thần tự nhiên".'
            },
            {
                type: 'paragraph',
                text: 'Cách thực hành:'
            },
            {
                type: 'list',
                items: [
                    'Thở vào qua mũi trong 4 giây',
                    'Nín thở trong 7 giây',
                    'Thở ra qua miệng trong 8 giây',
                    'Lặp lại 4 chu kỳ'
                ]
            },
            {
                type: 'quote',
                text: 'Hơi thở là cây cầu nối giữa cơ thể và tâm trí. Khi bạn làm chủ hơi thở, bạn làm chủ cuộc sống.',
                author: 'Thích Nhất Hạnh'
            },
            {
                type: 'heading',
                text: 'Tại sao nó hiệu quả?'
            },
            {
                type: 'paragraph',
                text: 'Việc nín thở 7 giây giúp oxy lan tỏa đầy đủ trong cơ thể, trong khi thở ra chậm kích hoạt hệ thần kinh phó giao cảm - bộ phận chịu trách nhiệm cho trạng thái nghỉ ngơi và phục hồi.'
            },
            {
                type: 'paragraph',
                text: 'Khi thực hành đều đặn, bạn sẽ nhận thấy giấc ngủ sâu hơn, lo âu giảm bớt, và khả năng tập trung được cải thiện đáng kể.'
            },
            {
                type: 'heading',
                text: 'Lời khuyên từ trải nghiệm'
            },
            {
                type: 'paragraph',
                text: 'Đừng chờ đến khi căng thẳng mới thở. Hãy biến nó thành thói quen hàng ngày - buổi sáng khi thức dậy, buổi trưa trước bữa ăn, buổi tối trước khi ngủ. Chỉ cần 2 phút mỗi lần, bạn đã tặng cho mình món quà bình yên vô giá.'
            }
        ]
    },
    '5-phut-thien-moi-sang-thay-doi-ca-ngay': {
        id: "5-phut-thien-moi-sang-thay-doi-ca-ngay",
        title: '5 phút thiền mỗi sáng thay đổi cả ngày',
        description: 'Bắt đầu ngày mới với sự tỉnh thức và bình yên',
        image: 'https://images.unsplash.com/photo-1758272422634-e8ed8e252a14?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtaW5kZnVsJTIwYnJlYXRoaW5nJTIwcGVhY2V8ZW58MXx8fHwxNzYxNDk0NDg0fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Chánh niệm',
        category: 'mindfulness',
        readTime: '5 phút',
        date: 'Hôm nay',
        content: [
            {
                type: 'paragraph',
                text: 'Sáng thức dậy, thay vì lao ngay vào điện thoại, bạn có thể dành 5 phút để tặng cho bản thân một khởi đầu tỉnh thức. Đó không phải là xa xỉ, mà là sự đầu tư cần thiết cho cả ngày phía trước.'
            },
            {
                type: 'heading',
                text: 'Tại sao thiền buổi sáng lại quan trọng?'
            },
            {
                type: 'paragraph',
                text: 'Khi vừa thức dậy, tâm trí chúng ta ở trạng thái "alpha" - một trạng thái yên tĩnh giữa giấc ngủ và tỉnh thức hoàn toàn. Đây là thời điểm vàng để thiền định, khi tâm trí chưa bị các lo toan của ngày mới làm rối loạn.'
            },
            {
                type: 'heading',
                text: 'Quy trình 5 phút đơn giản'
            },
            {
                type: 'list',
                items: [
                    'Phút 1: Ngồi thẳng lưng, mắt nhắm, nhận biết cơ thể',
                    'Phút 2-3: Tập trung vào hơi thở tự nhiên',
                    'Phút 4: Scan cơ thể từ đầu đến chân',
                    'Phút 5: Thiết lập ý định cho ngày mới'
                ]
            },
            {
                type: 'quote',
                text: 'Meditation is not about stopping thoughts, but recognizing that we are more than our thoughts and our feelings.',
                author: 'Arianna Huffington'
            },
            {
                type: 'paragraph',
                text: 'Sau 2 tuần thực hành đều đặn, bạn sẽ nhận thấy mình phản ứng bình tĩnh hơn với những tình huống căng thẳng, tập trung tốt hơn trong công việc, và cảm thấy hạnh phúc hơn mà không cần lý do cụ thể nào.'
            }
        ]
    },
    'chanh-niem-trong-an-uong': {
        id: "chanh-niem-trong-an-uong",
        title: 'Chánh niệm trong ăn uống',
        description: 'Biến mỗi bữa ăn thành một thiền định nhỏ',
        image: 'https://images.unsplash.com/photo-1635725277998-6c8ffdfb6b1b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxoZWFsaW5nJTIwbWVkaXRhdGlvbiUyMGNhbG18ZW58MXx8fHwxNzYxNDk0NDg1fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Chánh niệm',
        category: 'mindfulness',
        readTime: '6 phút',
        date: 'Hôm nay',
        content: [
            {
                type: 'paragraph',
                text: 'Bao lâu rồi bạn chưa thực sự "ăn"? Không phải ăn vội vàng giữa các cuộc họp, không phải ăn trong khi lướt điện thoại, mà là ăn - một cách trọn vẹn, tỉnh thức.'
            },
            {
                type: 'heading',
                text: 'Mindful eating là gì?'
            },
            {
                type: 'paragraph',
                text: 'Mindful eating, hay ăn uống chánh niệm, là nghệ thuật đưa toàn bộ sự chú ý vào trải nghiệm ăn uống. Không phán xét, không vội vàng, chỉ đơn giản là nhận biết.'
            },
            {
                type: 'list',
                items: [
                    'Nhìn thật kỹ món ăn - màu sắc, hình dạng',
                    'Ngửi mùi hương thoang thoảng',
                    'Cảm nhận kết cấu khi chạm vào môi',
                    'Nhai chậm rãi, nhận biết từng hương vị',
                    'Nuốt một cách có ý thức'
                ]
            },
            {
                type: 'quote',
                text: 'When you eat, just eat. When you walk, just walk.',
                author: 'Thiền học Zen'
            },
            {
                type: 'paragraph',
                text: 'Thực hành ăn uống chánh niệm không chỉ giúp bạn thưởng thức đầy đủ hương vị, mà còn cải thiện tiêu hóa, giảm ăn quá mức, và quan trọng nhất - biến bữa ăn thành khoảnh khắc thiền định giữa ngày bận rộn.'
            }
        ]
    },
    'viet-nhat-ky-khong-de-nho-ma-de-tha': {
        id: "viet-nhat-ky-khong-de-nho-ma-de-tha",
        title: 'Viết nhật ký - không để nhớ mà để thả',
        description: 'Để buông. Để không còn mang nặng trong lòng nữa',
        image: 'https://images.unsplash.com/photo-1601128688653-7dc405e3ac4d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwZWFjZWZ1bCUyMGpvdXJuYWxpbmclMjB0aGVyYXB5fGVufDF8fHx8MTc2MTQ5NDEyN3ww&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Tự chăm sóc',
        category: 'self-care',
        readTime: '5 phút',
        date: 'Hôm nay',
        content: [
            {
                type: 'paragraph',
                text: 'Có những điều chúng ta không thể nói với ai. Không phải vì sợ bị phán xét, mà vì đôi khi ngay cả chính mình cũng chưa hiểu rõ mình đang cảm thấy gì. Và đó là lúc viết nhật ký trở thành người bạn đồng hành.'
            },
            {
                type: 'heading',
                text: 'Viết để thả, không phải để nhớ'
            },
            {
                type: 'paragraph',
                text: 'Khác với những gì nhiều người nghĩ, mục đích của nhật ký không phải để lưu lại ký ức. Nó là không gian an toàn để bạn đổ ra những gì đang nặng trĩu trong lòng - lo âu, tức giận, buồn bã - và để nó lại đó, trên giấy.'
            },
            {
                type: 'quote',
                text: 'I can shake off everything as I write; my sorrows disappear, my courage is reborn.',
                author: 'Anne Frank'
            },
            {
                type: 'heading',
                text: 'Những câu mở đầu healing'
            },
            {
                type: 'list',
                items: [
                    'Hôm nay tôi cảm thấy... vì...',
                    'Điều tôi đang mang nặng là...',
                    'Nếu tôi không sợ, tôi sẽ...',
                    'Tôi cần tha thứ cho bản thân về...',
                    'Tôi biết ơn bản thân vì...'
                ]
            },
            {
                type: 'paragraph',
                text: 'Không cần viết hay, không cần mạch lạc. Chỉ cần trung thực. Và khi bạn đóng quyển nhật ký lại, bạn sẽ cảm nhận được sự nhẹ nhõm - như đã đặt gánh nặng xuống, dù chỉ tạm thời.'
            }
        ]
    },
    'yeu-ban-than-moi-ngay-khong-can-tien': {
        id: "yeu-ban-than-moi-ngay-khong-can-tien",
        title: 'Yêu bản thân mỗi ngày không cần tiền',
        description: 'Những hành động nhỏ nhặt mà bạn có thể làm ngay',
        image: 'https://images.unsplash.com/photo-1755344339841-d34979cbfd10?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnZW50bGUlMjBzZWxmJTIwY2FyZSUyMHdlbGxuZXNzfGVufDF8fHx8MTc2MTQ5NDEyN3ww&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Chữa lành',
        category: 'healing',
        readTime: '6 phút',
        date: 'Hôm nay',
        content: [
            {
                type: 'paragraph',
                text: 'Self-love không phải về việc mua những món đắt tiền hay đi spa cuối tuần. Nó là về những hành động nhỏ nhặt, lặp đi lặp lại mỗi ngày, để nói với bản thân: "Tôi xứng đáng được chăm sóc".'
            },
            {
                type: 'heading',
                text: '10 cách yêu bản thân không tốn xu nào'
            },
            {
                type: 'list',
                items: [
                    'Ngủ đúng giờ - tôn trọng nhu cầu nghỉ ngơi',
                    'Nói "không" khi không muốn - bảo vệ năng lượng',
                    'Viết 3 điều biết ơn mỗi tối',
                    'Tắm rửa như một nghi lễ tự chăm sóc',
                    'Uống đủ nước - yêu thương cơ thể',
                    'Ngắt thông báo vào buổi tối',
                    'Ăn bữa sáng đầy đủ',
                    'Duỗi người mỗi 2 giờ làm việc',
                    'Nghe nhạc yêu thích 10 phút',
                    'Ôm bản thân và nói "Tôi đã cố gắng rồi"'
                ]
            },
            {
                type: 'quote',
                text: 'Tự chăm sóc is not selfish. You cannot serve from an empty vessel.',
                author: 'Eleanor Brown'
            },
            {
                type: 'paragraph',
                text: 'Bắt đầu với 1-2 thói quen nhỏ. Không cần làm tất cả cùng lúc. Chỉ cần kiên trì, và bạn sẽ nhận ra: yêu thương bản thân không cần hoành tráng, chỉ cần chân thành.'
            }
        ]
    },
    'walking-meditation-thien-di-bo': {
        id: "walking-meditation-thien-di-bo",
        title: 'Walking meditation - thiền đi bộ',
        description: 'Mỗi bước chân là một cơ hội để về với hiện tại',
        image: 'https://images.unsplash.com/photo-1760017769227-a4409f936677?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwZWFjZWZ1bCUyMG5hdHVyZSUyMHRoZXJhcHl8ZW58MXx8fHwxNzYxNDkyNDg1fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Chánh niệm',
        category: 'mindfulness',
        readTime: '5 phút',
        date: 'Hôm nay',
        content: [
            {
                type: 'paragraph',
                text: 'Thiền đi bộ không phải là tập thể dục, cũng không phải là đi dạo bình thường. Nó là một hình thức thiền định - nơi bạn đi với sự nhận biết đầy đủ về mỗi bước chân, mỗi hơi thở, và khoảnh khắc hiện tại.'
            },
            {
                type: 'heading',
                text: 'Tại sao thiền đi bộ lại đặc biệt?'
            },
            {
                type: 'paragraph',
                text: 'Khác với thiền ngồi yên, thiền đi bộ cho phép bạn tích hợp chánh niệm vào hoạt động hàng ngày. Nó là cầu nối giữa tĩnh lặng và hành động, giữa sự nhận biết và cuộc sống thực tế.'
            },
            {
                type: 'quote',
                text: 'The mind can go in a thousand directions, but on this beautiful path, I take a gentle walk.',
                author: 'Thích Nhất Hạnh'
            },
            {
                type: 'heading',
                text: 'Hướng dẫn thiền đi bộ 10 phút'
            },
            {
                type: 'list',
                items: [
                    'Chọn một con đường yên tĩnh - công viên, rừng hoặc thậm chí là nhà của bạn',
                    'Đứng thẳng, hai tay thả lỏng, tập trung vào hơi thở',
                    'Bắt đầu đi chậm - chậm hơn tốc độ bình thường của bạn',
                    'Cảm nhận mỗi bước: gót chân chạm đất trước, sau đó là phần giữa bàn chân, rồi mũi chân',
                    'Khi tâm trí lạc, nhẹ nhàng đưa nó quay lại bước chân của bạn',
                    'Tiếp tục trong 10 phút hoặc lâu hơn nếu bạn muốn'
                ]
            },
            {
                type: 'paragraph',
                text: 'Lợi ích của thiền đi bộ không chỉ dừng lại ở tâm trí. Nó cải thiện cân bằng, giảm lo âu, và giúp bạn reconnect với cơ thể của mình theo cách êm ái và tự nhiên.'
            },
            {
                type: 'heading',
                text: 'Mẹo nhỏ'
            },
            {
                type: 'list',
                items: [
                    'Không bao giờ quá sớm để bắt đầu - ngay cả trong nhà cũng được',
                    'Hãy thử vào các thời gian khác nhau để cảm nhận sự khác biệt',
                    'Kết hợp với thiền đi bộ ngoài trời để kết nối với tự nhiên',
                    'Không cần phải hoàn hảo - chỉ cần hiện diện là đủ'
                ]
            }
        ]
    },
    'morning-routine-cho-nguoi-ban-ron': {
        id: "morning-routine-cho-nguoi-ban-ron",
        title: 'Morning routine cho người bận rộn',
        description: '15 phút tự chăm sóc bản thân trước khi bắt đầu ngày',
        image: 'https://images.unsplash.com/photo-1541044824061-afc156516935?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxqb3VybmFsaW5nJTIwbWVudGFsJTIwaGVhbHRofGVufDF8fHx8MTc2MTQ5NDQ4NHww&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Tự chăm sóc',
        category: 'self-care',
        readTime: '7 phút',
        date: 'Hôm nay',
        content: [
            {
                type: 'paragraph',
                text: 'Bạn không cần 2 giờ để có một buổi sáng đẹp. 15 phút - đó là tất cả những gì bạn cần để đặt nền tảng cho một ngày đầy năng lượng và bình yên.'
            },
            {
                type: 'heading',
                text: 'Tại sao buổi sáng lại quan trọng?'
            },
            {
                type: 'paragraph',
                text: 'Cách bạn bắt đầu buổi sáng sẽ quyết định tâm trạng của bạn suốt cả ngày. Một buổi sáng chậm rãi sẽ tạo ra một ngày chậm rãi. Một buổi sáng tự chăm sóc sẽ tạo ra một ngày yêu thương chính mình.'
            },
            {
                type: 'heading',
                text: '15 phút tối ưu'
            },
            {
                type: 'list',
                items: [
                    'Phút 1-2: Thức dậy từ từ - không vội, không nhìn điện thoại',
                    'Phút 3-4: Uống nước ấm hoặc trà - hydrate và ban đầu cho cơ thể',
                    'Phút 5-8: Thiền hoặc hít thở - 5 phút để trở nên tỉnh thức',
                    'Phút 9-12: Tự chăm sóc - tắm rửa, thay quần áo, chải tóc',
                    'Phút 13-15: Ý định - viết 1-2 ý định cho ngày hôm nay'
                ]
            },
            {
                type: 'quote',
                text: 'How you start your day determines how you spend your day. How you spend your days determines how you spend your life.',
                author: 'Unknown'
            },
            {
                type: 'heading',
                text: 'Những nguyên tắc vàng'
            },
            {
                type: 'list',
                items: [
                    'Không kiểm tra điện thoại trong 30 phút đầu tiên',
                    'Uống nước trước cà phê - cơ thể bạn sẽ biết ơn',
                    'Di chuyển cơ thể - duỗi người, vẫy tay, cảm nhận sự sống',
                    'Tạo một không gian yên tĩnh - không nhạc sôi động, không tin tức',
                    'Hãy nhẹ nhàng với bản thân nếu bạn tỉnh trễ - hôm nay vẫn có cơ hội'
                ]
            },
            {
                type: 'paragraph',
                text: 'Sau 2 tuần thực hành, bạn sẽ nhận thấy rằng bộ não của bạn sẽ tự động kích hoạt các thói quen này. Morning routine không phải là xa xỉ - nó là quản lý cuộc sống của chính mình.'
            }
        ]
    },
    'thiet-lap-ranh-gioi-lanh-manh': {
        id: "thiet-lap-ranh-gioi-lanh-manh",
        title: 'Thiết lập ranh giới lành mạnh',
        description: 'Nói "không" là một hình thức yêu thương bản thân',
        image: 'https://images.unsplash.com/photo-1535007829477-d13662ffb714?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzZWxmJTIwY2FyZSUyMHdlbGxuZXNzfGVufDF8fHx8MTc2MTQ1MTMzM3ww&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Tự chăm sóc',
        category: 'self-care',
        readTime: '6 phút',
        date: 'Hôm nay',
        content: [
            {
                type: 'paragraph',
                text: 'Ranh giới không phải về việc bảo vệ bản thân khỏi người khác. Nó về việc bảo vệ năng lượng của bạn - để có đủ tình yêu, sự chú ý, và thời gian cho chính mình.'
            },
            {
                type: 'heading',
                text: 'Ranh giới là một hình thức yêu thương'
            },
            {
                type: 'paragraph',
                text: 'Khi bạn nói "không", bạn đang nói "có" với bản thân. Bạn đang gửi thông điệp rằng bạn xứng đáng được tôn trọng, bạn xứng đáng có thời gian cho chính mình, và bạn xứng đáng sống một cuộc sống phù hợp với giá trị của mình.'
            },
            {
                type: 'heading',
                text: '5 loại ranh giới quan trọng'
            },
            {
                type: 'list',
                items: [
                    'Ranh giới thời gian: Có những giờ khi bạn không làm việc, không xem tin nhắn',
                    'Ranh giới cảm xúc: Không quá thâu thập cảm xúc của người khác',
                    'Ranh giới vật lý: Không ai có quyền chạm vào bạn mà không có sự đồng ý',
                    'Ranh giới trí tuệ: Bạn có quyền không đồng ý, ngay cả với người bạn yêu',
                    'Ranh giới tài chính: Tiền của bạn là tài sản của bạn, bạn có quyền quyết định'
                ]
            },
            {
                type: 'quote',
                text: 'Setting boundaries is a form of self-respect and an act of self-love.',
                author: 'Unknown'
            },
            {
                type: 'heading',
                text: 'Cách nói "không" một cách nhẹ nhàng'
            },
            {
                type: 'list',
                items: [
                    'Không cần giải thích dài - một câu "Tôi không thể" là đủ',
                    '"Tôi cần suy nghĩ" - bạn không cần trả lời ngay lập tức',
                    '"Điều này không phù hợp với tôi lúc này" - đơn giản và trung thực',
                    '"Tôi cần ưu tiên chăm sóc bản thân" - lý do hợp lệ và xứng đáng',
                    'Lặp lại nếu cần - ranh giới đôi khi cần phải nhắc lại'
                ]
            },
            {
                type: 'paragraph',
                text: 'Thiết lập ranh giới có thể khó lúc đầu, nhất là nếu bạn đã quen với việc ưu tiên nhu cầu của người khác. Nhưng hãy nhớ: bạn không thể yêu thương ai nếu bạn không yêu thương chính mình trước tiên.'
            }
        ]
    },
    'digital-detox-cuoi-tuan': {
        id: "digital-detox-cuoi-tuan",
        title: 'Digital detox cuối tuần',
        description: 'Ngắt kết nối để kết nối lại với chính mình',
        image: 'https://images.unsplash.com/photo-1616402378722-404ecee7a596?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxncmF0aXR1ZGUlMjBtaW5kZnVsbmVzc3xlbnwxfHx8fDE3NjE0OTQ0ODV8MA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Tự chăm sóc',
        category: 'self-care',
        readTime: '5 phút',
        date: 'Hôm nay',
        content: [
            {
                type: 'paragraph',
                text: 'Cuối tuần không phải để cuộn theo tin tức, media xã hội, hay công việc. Cuối tuần là để tái tạo - để kết nối lại với những gì có ý nghĩa thực sự.'
            },
            {
                type: 'heading',
                text: 'Tại sao digital detox cuối tuần?'
            },
            {
                type: 'paragraph',
                text: 'Tuần là lúc bộ não bạn bị cuốn hút bởi vô số kích thích từ công nghệ. Cuối tuần là lúc để nhả lỏng - để đọc một cuốn sách, trò chuyện với bạn bè, hoặc đơn giản là ngồi trong êm ái.'
            },
            {
                type: 'heading',
                text: '24 giờ Digital Detox - Kế hoạch'
            },
            {
                type: 'list',
                items: [
                    'Sáng thứ bảy: Đặt điện thoại vào một hộp, đặt hộp ở một nơi không nhìn thấy',
                    'Sáng: Tắm nước nóng, ăn sáng chậm rãi, uống trà',
                    'Trưa: Đọc, viết, thiền, hoặc làm một việc yêu thích',
                    'Chiều: Ra ngoài, tự nhiên, tập thể dục hoặc đi dạo',
                    'Tối: Nấu ăn, ăn cùng gia đình, nói chuyện, chơi trò chơi',
                    'Sáng chủ nhật: Kiểm tra một lần duy nhất (tin nhắn quan trọng)',
                    'Còn lại chủ nhật: Tiếp tục detox, bắt đầu tuần mới với tâm trí sạch sẽ'
                ]
            },
            {
                type: 'quote',
                text: 'The purpose of a vacation is not to abandon your responsibilities, but to abandon your distractions.',
                author: 'Unknown'
            },
            {
                type: 'heading',
                text: 'Lợi ích bạn sẽ cảm nhận'
            },
            {
                type: 'list',
                items: [
                    'Giấc ngủ sâu hơn - không ánh sáng xanh trước khi ngủ',
                    'Sáng tạo tăng - tâm trí được nghỉ ngơi sẽ sáng tạo hơn',
                    'Kết nối con người tốt hơn - cuộc trò chuyện thực sự',
                    'Sự hiện diện - bạn ở đây, thực sự ở đây',
                    'Giảm lo âu - không kiểm tra tin tức liên tục'
                ]
            },
            {
                type: 'paragraph',
                text: 'Digital detox không cần phải hoàn hảo. Nếu bạn buộc phải kiểm tra điện thoại một lần, cũng không sao. Mục tiêu là tạo ra một không gian - thậm chí chỉ 24 giờ - nơi bạn là ưu tiên, không phải các thông báo.'
            }
        ]
    },
    'chua-lanh-inner-child': {
        id: "chua-lanh-inner-child",
        title: 'Chữa lành inner child',
        description: 'Ôm lấy và an ủi đứa trẻ bên trong bạn',
        image: 'https://images.unsplash.com/photo-1627586718259-20c7fc926a01?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYWxtJTIwbWVkaXRhdGlvbiUyMG1vcm5pbmd8ZW58MXx8fHwxNzYxNDk0MTI2fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Chữa lành',
        category: 'healing',
        readTime: '8 phút',
        date: 'Hôm nay',
        content: [
            {
                type: 'paragraph',
                text: 'Bên trong mỗi người lớn là một đứa trẻ - đứa trẻ vẫn chưa chữa lành từ những câu chuyện nó nghe, những lần bị phơi bày, hoặc những thứ nó không bao giờ nhận được.'
            },
            {
                type: 'heading',
                text: 'Inner child là gì?'
            },
            {
                type: 'paragraph',
                text: 'Inner child là phần của bạn vẫn còn đó những cảm xúc, nhu cầu, và mong muốn từ tuổi thơ. Nó là phần vẫn cần được yêu thương vô điều kiện, được thấu hiểu, và được an ủi.'
            },
            {
                type: 'heading',
                text: 'Dấu hiệu inner child chưa chữa lành'
            },
            {
                type: 'list',
                items: [
                    'Bạn có xu hướng tự phê bình quá khắt khe',
                    'Bạn khó chấp nhận lỗi lầm của mình hoặc người khác',
                    'Bạn cảm thấy thiếu thốn yêu thương, ngay cả khi được yêu',
                    'Bạn có nhu cầu quá mức để được chứng minh hoặc công nhận',
                    'Bạn thường cảm thấy "không đủ" dù bạn đã cố gắng rất nhiều'
                ]
            },
            {
                type: 'heading',
                text: 'Cách chữa lành inner child'
            },
            {
                type: 'list',
                items: [
                    'Nói chuyện với inner child - hãy tưởng tượng bạn là một đứa trẻ nhỏ',
                    'Viết thư cho inner child - những gì bạn muốn nghe lúc bé',
                    'Chơi - làm những thứ bạn yêu thích mà không có mục đích',
                    'Sáng tạo - vẽ, viết, múa - những cách bé bé có thể tự biểu hiện',
                    'Ôm bản thân - nắm hai tay lại trước ngực, như đang ôm một đứa trẻ'
                ]
            },
            {
                type: 'quote',
                text: 'Healing your inner child is not indulgent. It is essential. It is the most important work you can do.',
                author: 'Unknown'
            },
            {
                type: 'heading',
                text: 'Một bài tập chữa lành 5 phút'
            },
            {
                type: 'paragraph',
                text: 'Tìm một nơi yên tĩnh. Đóng mắt. Tưởng tượng bạn nhìn thấy một đứa trẻ nhỏ - đó chính là bạn lúc còn bé. Điều gì mà nó đang cần? Hãy tiến lại gần, ôm nó, thì thầm những lời cần nghe. "Tôi ở đây. Tôi yêu bạn. Bạn an toàn rồi."'
            },
            {
                type: 'paragraph',
                text: 'Chữa lành inner child không phải là một thứ được làm xong và qua đi. Nó là một mối quan hệ liên tục - cách bạn học để yêu thương chính mình theo cách bạn từng cần được yêu thương.'
            }
        ]
    },
    'buong-bo-khong-phai-quen-di': {
        id: "buong-bo-khong-phai-quen-di",
        title: 'Buông bỏ - không phải quên đi',
        description: 'Nghệ thuật thả lỏng những gì không còn phục vụ bạn',
        image: 'https://images.unsplash.com/photo-1601128688653-7dc405e3ac4d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwZWFjZWZ1bCUyMGpvdXJuYWxpbmclMjB0aGVyYXB5fGVufDF8fHx8MTc2MTQ5NDEyN3ww&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Chữa lành',
        category: 'healing',
        readTime: '7 phút',
        date: 'Hôm nay',
        content: [
            {
                type: 'paragraph',
                text: 'Buông bỏ không phải quên đi. Nó là sự công nhận - công nhận rằng một số thứ đã hoàn thành vai trò của nó trong cuộc sống của bạn, và bây giờ là lúc để thả lỏng để tìm kiếm những điều mới.'
            },
            {
                type: 'heading',
                text: 'Những gì chúng ta cầm giữ'
            },
            {
                type: 'paragraph',
                text: 'Bạn buông bỏ mối quan hệ từ lâu đã chết. Bạn buông bỏ hình ảnh của bản thân mà bạn không còn là. Bạn buông bỏ những tổn thương từ những người không xin lỗi. Bạn buông bỏ hy vọng rằng quá khứ sẽ khác - nhưng nó sẽ không.'
            },
            {
                type: 'heading',
                text: 'Làm sao để biết khi nào cần buông bỏ'
            },
            {
                type: 'list',
                items: [
                    'Nó khiến bạn cảm thấy kiệt sức thay vì bổ sung',
                    'Nó giữ bạn ở quá khứ thay vì mở ra tương lai',
                    'Nó đến lúc này không còn là thứ bạn cần',
                    'Nó ngăn bạn phát triển hoặc chữa lành',
                    'Bạn cảm thấy có thể như hít thở nếu không còn nó nữa'
                ]
            },
            {
                type: 'quote',
                text: 'Letting go does not mean you stop caring. It means you stop carrying.',
                author: 'Warrick Brown'
            },
            {
                type: 'heading',
                text: 'Quy trình buông bỏ'
            },
            {
                type: 'list',
                items: [
                    'Công nhận: Chấp nhận rằng bạn đã giữ nó đủ lâu',
                    'Cảm ơn: Cảm ơn nó vì những gì nó đã dạy bạn',
                    'Buông bỏ: Nói "Tôi buông bỏ bạn bây giờ"',
                    'Đánh giá: Tìm cách để làm điều này - viết, đốt, thiền',
                    'Tiếp tục: Hãy yêu thương những gì bạn có ngay bây giờ'
                ]
            },
            {
                type: 'paragraph',
                text: 'Buông bỏ là một hành động dũng cảm. Nó yêu cầu bạn tin tưởng rằng bạn sẽ ổn - thực sự ổn - mà không nó. Và bạn sẽ.'
            }
        ]
    },
    'tu-thuong-hai-khong-phai-tu-thuong-cam': {
        id: "tu-thuong-hai-khong-phai-tu-thuong-cam",
        title: 'Tự thương hại - không phải tự thương cảm',
        description: 'Self-compassion là chìa khóa của sự chữa lành',
        image: 'https://images.unsplash.com/photo-1635725277998-6c8ffdfb6b1b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxoZWFsaW5nJTIwbWVkaXRhdGlvbiUyMGNhbG18ZW58MXx8fHwxNzYxNDk0NDg1fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Chữa lành',
        category: 'healing',
        readTime: '6 phút',
        date: 'Hôm nay',
        content: [
            {
                type: 'paragraph',
                text: 'Tự thương cảm là trạng thái của nạn nhân - nó khiến bạn cảm thấy yếu đuối và mắc kẹt. Tự thương hại là trạng thái của một chiến binh - nó khiến bạn có thể đứng dậy và yêu thương bản thân một cách mạnh mẽ.'
            },
            {
                type: 'heading',
                text: 'Sự khác biệt'
            },
            {
                type: 'list',
                items: [
                    'Tự thương cảm: "Cơ thể tôi tệ thế" → Tự thương hại: "Tôi chăm sóc cơ thể tôi như một bạn"',
                    'Tự thương cảm: "Tôi thất bại lại" → Tự thương hại: "Mọi người đều thất bại, tôi sẽ cố gắng lại"',
                    'Tự thương cảm: "Không ai hiểu tôi" → Tự thương hại: "Tôi hiểu mình, đó là đủ"',
                    'Tự thương cảm: "Tại sao tôi?" → Tự thương hại: "Tôi cân đang đi qua điều này"'
                ]
            },
            {
                type: 'heading',
                text: '3 cột của Self-compassion'
            },
            {
                type: 'list',
                items: [
                    'Chánh niệm: Nhận biết đau khổ mà không bị ngập chìm bởi nó',
                    'Common humanity: Nhận ra rằng mọi người đều đau khổ - bạn không đơn độc',
                    'Self-kindness: Nói với bản thân những điều bạn sẽ nói với một người bạn yêu thương'
                ]
            },
            {
                type: 'quote',
                text: 'Self-compassion is not self-pity. It is recognizing your pain, connecting it to the human experience, and responding with kindness.',
                author: 'Kristin Neff'
            },
            {
                type: 'heading',
                text: 'Thực hành Self-compassion'
            },
            {
                type: 'list',
                items: [
                    'Khi bạn cảm thấy khó khăn: Dừng, nhận biết, và nói "Đây là một lúc khó khăn"',
                    'Hãy nhắc nhở bản thân: "Tôi không đơn độc trong điều này"',
                    'Đặt tay trên trái tim: Cảm nhận sự chăm sóc của cơ thể bạn',
                    'Nói những từ yêu thương: "Tôi yêu thương bản thân mình, ngay cả lúc này"',
                    'Hành động với tình yêu: Uống nước, đi bộ, yêu cầu giúp đỡ'
                ]
            },
            {
                type: 'paragraph',
                text: 'Self-compassion không phải là một tính năng bạn hoặc không có. Nó là một kỹ năng - một thứ bạn có thể học, thực hành, và phát triển mỗi ngày.'
            }
        ]
    }
};

// Fallback for articles without full content
const defaultContent = [
    {
        type: 'paragraph',
        text: 'Nội dung chi tiết đang được cập nhật. Hãy quay lại sau để đọc bài viết đầy đủ nhé.'
    },
    {
        type: 'paragraph',
        text: 'Trong thời gian chờ đợi, bạn có thể khám phá các bài viết khác trong mục "Bài viết liên quan" bên dưới.'
    }
];

// Related articles logic
const getRelatedArticles = (currentId: string, category: string) => {
    const allArticles = [
        { id: 'nghe-thuat-tho-de-tim-lai-binh-yen', title: 'Nghệ thuật thở để tìm lại bình yên', category: 'mindfulness', image: 'https://images.unsplash.com/photo-1627586718259-20c7fc926a01?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYWxtJTIwbWVkaXRhdGlvbiUyMG1vcm5pbmd8ZW58MXx8fHwxNzYxNDk0MTI2fDA&ixlib=rb-4.1.0&q=80&w=1080' },
        { id: '5-phut-thien-moi-sang-thay-doi-ca-ngay', title: '5 phút thiền mỗi sáng thay đổi cả ngày', category: 'mindfulness', image: 'https://images.unsplash.com/photo-1758272422634-e8ed8e252a14?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtaW5kZnVsJTIwYnJlYXRoaW5nJTIwcGVhY2V8ZW58MXx8fHwxNzYxNDk0NDg0fDA&ixlib=rb-4.1.0&q=80&w=1080' },
        { id: 'chanh-niem-trong-an-uong', title: 'Chánh niệm trong ăn uống', category: 'mindfulness', image: 'https://images.unsplash.com/photo-1635725277998-6c8ffdfb6b1b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxoZWFsaW5nJTIwbWVkaXRhdGlvbiUyMGNhbG18ZW58MXx8fHwxNzYxNDk0NDg1fDA&ixlib=rb-4.1.0&q=80&w=1080' },
        { id: 'viet-nhat-ky-khong-de-nho-ma-de-tha', title: 'Viết nhật ký - không để nhớ mà để thả', category: 'self-care', image: 'https://images.unsplash.com/photo-1601128688653-7dc405e3ac4d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwZWFjZWZ1bCUyMGpvdXJuYWxpbmclMjB0aGVyYXB5fGVufDF8fHx8MTc2MTQ5NDEyN3ww&ixlib=rb-4.1.0&q=80&w=1080' },
        { id: 'yeu-ban-than-moi-ngay-khong-can-tien', title: 'Yêu bản thân mỗi ngày không cần tiền', category: 'healing', image: 'https://images.unsplash.com/photo-1755344339841-d34979cbfd10?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnZW50bGUlMjBzZWxmJTIwY2FyZSUyMHdlbGxuZXNzfGVufDF8fHx8MTc2MTQ5NDEyN3ww&ixlib=rb-4.1.0&q=80&w=1080' },
        { id: 'walking-meditation-thien-di-bo', title: 'Walking meditation - thiền đi bộ', category: 'mindfulness', image: 'https://images.unsplash.com/photo-1760017769227-a4409f936677?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwZWFjZWZ1bCUyMG5hdHVyZSUyMHRoZXJhcHl8ZW58MXx8fHwxNzYxNDkyNDg1fDA&ixlib=rb-4.1.0&q=80&w=1080' },
        { id: 'morning-routine-cho-nguoi-ban-ron', title: 'Morning routine cho người bận rộn', category: 'self-care', image: 'https://images.unsplash.com/photo-1541044824061-afc156516935?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxqb3VybmFsaW5nJTIwbWVudGFsJTIwaGVhbHRofGVufDF8fHx8MTc2MTQ5NDQ4NHww&ixlib=rb-4.1.0&q=80&w=1080' },
        { id: 'thiet-lap-ranh-gioi-lanh-manh', title: 'Thiết lập ranh giới lành mạnh', category: 'self-care', image: 'https://images.unsplash.com/photo-1535007829477-d13662ffb714?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzZWxmJTIwY2FyZSUyMHdlbGxuZXNzfGVufDF8fHx8MTc2MTQ1MTMzM3ww&ixlib=rb-4.1.0&q=80&w=1080' },
        { id: 'digital-detox-cuoi-tuan', title: 'Digital detox cuối tuần', category: 'self-care', image: 'https://images.unsplash.com/photo-1616402378722-404ecee7a596?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxncmF0aXR1ZGUlMjBtaW5kZnVsbmVzc3xlbnwxfHx8fDE3NjE0OTQ0ODV8MA&ixlib=rb-4.1.0&q=80&w=1080' },
        { id: 'chua-lanh-inner-child', title: 'Chữa lành inner child', category: 'healing', image: 'https://images.unsplash.com/photo-1627586718259-20c7fc926a01?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYWxtJTIwbWVkaXRhdGlvbiUyMG1vcm5pbmd8ZW58MXx8fHwxNzYxNDk0MTI2fDA&ixlib=rb-4.1.0&q=80&w=1080' },
        { id: 'buong-bo-khong-phai-quen-di', title: 'Buông bỏ - không phải quên đi', category: 'healing', image: 'https://images.unsplash.com/photo-1601128688653-7dc405e3ac4d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwZWFjZWZ1bCUyMGpvdXJuYWxpbmclMjB0aGVyYXB5fGVufDF8fHx8MTc2MTQ5NDEyN3ww&ixlib=rb-4.1.0&q=80&w=1080' },
        { id: 'tu-thuong-hai-khong-phai-tu-thuong-cam', title: 'Tự thương hại - không phải tự thương cảm', category: 'healing', image: 'https://images.unsplash.com/photo-1635725277998-6c8ffdfb6b1b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxoZWFsaW5nJTIwbWVkaXRhdGlvbiUyMGNhbG18ZW58MXx8fHwxNzYxNDk0NDg1fDA&ixlib=rb-4.1.0&q=80&w=1080' },
    ];

    return allArticles
        .filter(a => a.id !== currentId && a.category === category)
        .slice(0, 3);
};

export function ArticleDetailScreen({ articleId, onNavigate, fromScreen = 'home' }: ArticleDetailScreenProps) {
    const [isBookmarked, setIsBookmarked] = useState(false);

    const article = articlesData[articleId as keyof typeof articlesData];
    const content = article?.content || defaultContent;
    const relatedArticles = article ? getRelatedArticles(articleId, article.category) : [];

    // Fallback if article not found
    if (!article) {
        return (
            <div className="min-h-screen flex items-center justify-center" style={{ background: '#F9F5F1' }}>
                <div className="text-center px-8">
                    <div className="text-6xl mb-4">📄</div>
                    <p style={{ color: '#7A7A7A', fontSize: '0.9375rem' }}>
                        Không tìm thấy bài viết
                    </p>
                    <button
                        onClick={() => onNavigate(fromScreen)}
                        className="mt-4 px-6 py-3 rounded-full interactive"
                        style={{
                            background: 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)',
                            color: '#4A4A4A'
                        }}
                    >
                        Quay lại
                    </button>
                </div>
            </div>
        );
    }

    const handleShare = () => {
        if (navigator.share) {
            navigator.share({
                title: article.title,
                text: article.description,
            });
        }
    };

    return (
        <div
            className="relative min-h-screen"
            style={{ background: 'linear-gradient(180deg, #F9F5F1 0%, #FBE7D5 100%)' }}
        >
            {/* Sticky Header */}
            <div
                className="sticky top-0 z-20"
                style={{
                    background: 'rgba(249, 245, 241, 0.95)',
                    backdropFilter: 'blur(12px)',
                    borderBottom: '1px solid rgba(230, 223, 239, 0.2)'
                }}
            >
                <div className="px-5 py-4 flex items-center justify-between">
                    {/* Back Button */}
                    <button
                        onClick={() => onNavigate(fromScreen)}
                        className="interactive flex items-center justify-center rounded-full"
                        style={{
                            width: '40px',
                            height: '40px',
                            background: 'rgba(230, 223, 239, 0.3)',
                            border: '1px solid rgba(230, 223, 239, 0.4)'
                        }}
                    >
                        <ArrowLeft size={20} style={{ color: '#4A4A4A' }} />
                    </button>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setIsBookmarked(!isBookmarked)}
                            className="interactive flex items-center justify-center rounded-full"
                            style={{
                                width: '40px',
                                height: '40px',
                                background: isBookmarked
                                    ? 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)'
                                    : 'rgba(230, 223, 239, 0.3)',
                                border: '1px solid rgba(230, 223, 239, 0.4)'
                            }}
                        >
                            <Bookmark
                                size={20}
                                style={{ color: '#4A4A4A' }}
                                fill={isBookmarked ? '#4A4A4A' : 'none'}
                            />
                        </button>
                        <button
                            onClick={handleShare}
                            className="interactive flex items-center justify-center rounded-full"
                            style={{
                                width: '40px',
                                height: '40px',
                                background: 'rgba(230, 223, 239, 0.3)',
                                border: '1px solid rgba(230, 223, 239, 0.4)'
                            }}
                        >
                            <Share2 size={20} style={{ color: '#4A4A4A' }} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-2xl mx-auto">
                {/* Hero Image */}
                <div
                    className="relative h-64 overflow-hidden"
                    style={{
                        animation: 'fadeIn 0.6s ease-out'
                    }}
                >
                    <ImageWithFallback
                        src={article.image}
                        alt={article.title}
                        className="w-full h-full object-cover"
                    />
                    <div
                        className="absolute inset-0"
                        style={{
                            background: 'linear-gradient(180deg, transparent 0%, rgba(249, 245, 241, 0.3) 100%)'
                        }}
                    />
                </div>

                {/* Article Header */}
                <div
                    className="px-6 py-6"
                    style={{ animation: 'slideUp 0.5s ease-out 0.1s both' }}
                >
                    {/* Tag */}
                    <div className="inline-block mb-3">
                        <div
                            className="px-3 py-1 rounded-full"
                            style={{
                                background: 'rgba(230, 223, 239, 0.3)',
                                border: '1px solid rgba(230, 223, 239, 0.4)'
                            }}
                        >
                            <span style={{
                                fontSize: '0.75rem',
                                color: '#7A7A7A',
                                fontWeight: 500
                            }}>
                                {article.tag}
                            </span>
                        </div>
                    </div>

                    {/* Title */}
                    <h1
                        className="mb-3"
                        style={{
                            fontFamily: 'Lora, serif',
                            fontSize: '1.75rem',
                            lineHeight: '1.3',
                            color: '#4A4A4A'
                        }}
                    >
                        {article.title}
                    </h1>

                    {/* Meta */}
                    <div className="flex items-center gap-2">
                        <span style={{
                            fontSize: '0.8125rem',
                            color: '#999'
                        }}>
                            {article.readTime} đọc
                        </span>
                        <span style={{ fontSize: '0.8125rem', color: '#DDD' }}>•</span>
                        <span style={{
                            fontSize: '0.8125rem',
                            color: '#999'
                        }}>
                            {article.date}
                        </span>
                    </div>

                    {/* Divider */}
                    <div
                        className="mt-6 mb-6 h-px"
                        style={{ background: 'rgba(230, 223, 239, 0.3)' }}
                    />

                    {/* Article Content */}
                    <div className="space-y-4">
                        {content.map((block, index) => {
                            if (block.type === 'paragraph') {
                                return (
                                    <div
                                        key={index}
                                        style={{
                                            fontSize: '0.9375rem',
                                            lineHeight: '1.7',
                                            color: '#4A4A4A',
                                            animation: `fadeIn 0.5s ease-out ${0.2 + index * 0.05}s both`
                                        }}
                                    >
                                        <MarkdownContent content={block.text} />
                                    </div>
                                );
                            }

                            if (block.type === 'heading') {
                                const headingConfig = {
                                    2: { size: '1.25rem', marginTop: '1.5rem', marginBottom: '0.75rem' },
                                    3: { size: '1.0625rem', marginTop: '1.25rem', marginBottom: '0.625rem' },
                                    4: { size: '0.9375rem', marginTop: '1rem', marginBottom: '0.5rem' },
                                    5: { size: '0.875rem', marginTop: '0.875rem', marginBottom: '0.5rem' },
                                    6: { size: '0.8125rem', marginTop: '0.75rem', marginBottom: '0.375rem' }
                                };
                                const level = (block.level || 2) as keyof typeof headingConfig;
                                const config = headingConfig[level] || headingConfig[2];

                                return (
                                    <div
                                        key={index}
                                        style={{
                                            marginTop: config.marginTop,
                                            marginBottom: config.marginBottom,
                                            animation: `fadeIn 0.5s ease-out ${0.2 + index * 0.05}s both`
                                        }}
                                    >
                                        <h2
                                            style={{
                                                fontFamily: 'Lora, serif',
                                                fontSize: config.size,
                                                color: '#4A4A4A',
                                                fontWeight: level === 2 ? 600 : 500
                                            }}
                                        >
                                            {block.text}
                                        </h2>
                                    </div>
                                );
                            }

                            if (block.type === 'list') {
                                return (
                                    <ul
                                        key={index}
                                        className="space-y-2 pl-5"
                                        style={{
                                            animation: `fadeIn 0.5s ease-out ${0.2 + index * 0.05}s both`
                                        }}
                                    >
                                        {block.items?.map((item, i) => (
                                            <li
                                                key={i}
                                                style={{
                                                    fontSize: '0.9375rem',
                                                    lineHeight: '1.7',
                                                    color: '#4A4A4A',
                                                    listStyleType: 'disc',
                                                    listStylePosition: 'outside'
                                                }}
                                            >
                                                {item}
                                            </li>
                                        ))}
                                    </ul>
                                );
                            }

                            if (block.type === 'quote') {
                                return (
                                    <div
                                        key={index}
                                        className="my-6 p-5 rounded-2xl"
                                        style={{
                                            background: 'rgba(230, 223, 239, 0.15)',
                                            border: '1px solid rgba(230, 223, 239, 0.3)',
                                            borderLeft: '4px solid rgba(230, 223, 239, 0.6)',
                                            animation: `fadeIn 0.5s ease-out ${0.2 + index * 0.05}s both`
                                        }}
                                    >
                                        <div
                                            className="mb-2"
                                            style={{
                                                fontFamily: 'Lora, serif',
                                                fontSize: '1.0625rem',
                                                fontStyle: 'italic',
                                                lineHeight: '1.6',
                                                color: '#4A4A4A'
                                            }}
                                        >
                                            <MarkdownContent content={block.text} />
                                        </div>
                                        {block.author && (
                                            <p style={{
                                                fontSize: '0.8125rem',
                                                color: '#999'
                                            }}>
                                                — {block.author}
                                            </p>
                                        )}
                                    </div>
                                );
                            }

                            if (block.type === 'table') {
                                return (
                                    <div
                                        key={index}
                                        className="my-6 overflow-x-auto"
                                        style={{
                                            animation: `fadeIn 0.5s ease-out ${0.2 + index * 0.05}s both`
                                        }}
                                    >
                                        <table
                                            style={{
                                                width: '100%',
                                                borderCollapse: 'collapse',
                                                fontSize: '0.875rem',
                                                background: 'rgba(254, 253, 251, 0.8)',
                                                border: '1px solid rgba(230, 223, 239, 0.3)',
                                                borderRadius: '12px',
                                                overflow: 'hidden'
                                            }}
                                        >
                                            <thead>
                                                <tr style={{
                                                    background: 'linear-gradient(135deg, rgba(230, 223, 239, 0.2) 0%, rgba(201, 229, 233, 0.2) 100%)',
                                                }}>
                                                    {block.headers?.map((header, i) => (
                                                        <th
                                                            key={i}
                                                            style={{
                                                                padding: '12px 16px',
                                                                textAlign: 'left',
                                                                fontWeight: 600,
                                                                color: '#4A4A4A',
                                                                borderBottom: '2px solid rgba(230, 223, 239, 0.4)'
                                                            }}
                                                        >
                                                            {header}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {block.rows?.map((row, rowIndex) => (
                                                    <tr
                                                        key={rowIndex}
                                                        style={{
                                                            borderBottom: rowIndex < (block.rows?.length || 0) - 1
                                                                ? '1px solid rgba(230, 223, 239, 0.2)'
                                                                : 'none'
                                                        }}
                                                    >
                                                        {row.map((cell, cellIndex) => (
                                                            <td
                                                                key={cellIndex}
                                                                style={{
                                                                    padding: '12px 16px',
                                                                    color: '#4A4A4A',
                                                                    lineHeight: '1.6'
                                                                }}
                                                            >
                                                                {cell}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                );
                            }

                            if (block.type === 'cta') {
                                return (
                                    <button
                                        key={index}
                                        onClick={() => onNavigate(block.action || 'tarot')}
                                        className="w-full mt-8 mb-6 p-6 rounded-2xl interactive group"
                                        style={{
                                            background: 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)',
                                            border: '1px solid rgba(230, 223, 239, 0.4)',
                                            animation: `fadeIn 0.5s ease-out ${0.2 + index * 0.05}s both`,
                                            boxShadow: '0 4px 16px rgba(230, 223, 239, 0.2)'
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.boxShadow = '0 8px 24px rgba(230, 223, 239, 0.3)';
                                            e.currentTarget.style.transform = 'translateY(-2px)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.boxShadow = '0 4px 16px rgba(230, 223, 239, 0.2)';
                                            e.currentTarget.style.transform = 'translateY(0)';
                                        }}
                                    >
                                        <div
                                            style={{
                                                fontFamily: 'Lora, serif',
                                                fontSize: '1.0625rem',
                                                lineHeight: '1.6',
                                                color: '#4A4A4A',
                                                fontWeight: 500
                                            }}
                                        >
                                            <MarkdownContent content={block.text} />
                                        </div>
                                    </button>
                                );
                            }

                            return null;
                        })}
                    </div>
                </div>

                {/* Related Articles */}
                {relatedArticles.length > 0 && (
                    <div
                        className="px-6 py-8"
                        style={{
                            borderTop: '1px solid rgba(230, 223, 239, 0.2)'
                        }}
                    >
                        <h3
                            className="mb-4"
                            style={{
                                fontFamily: 'Lora, serif',
                                fontSize: '1.125rem',
                                color: '#4A4A4A'
                            }}
                        >
                            Bài viết liên quan
                        </h3>

                        <div className="space-y-3">
                            {relatedArticles.map((related, index) => (
                                <button
                                    key={related.id}
                                    onClick={() => onNavigate('bai-viet-detail', { id: related.id })}
                                    className="w-full flex gap-3 p-3 rounded-xl interactive"
                                    style={{
                                        background: '#FEFDFB',
                                        border: '1px solid rgba(230, 223, 239, 0.2)',
                                        textAlign: 'left',
                                        animation: `slideUp 0.4s ease-out ${index * 0.1}s both`
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.background = '#F9F5F1';
                                        e.currentTarget.style.borderColor = 'rgba(230, 223, 239, 0.4)';
                                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(230, 223, 239, 0.2)';
                                        e.currentTarget.style.transform = 'translateY(-2px)';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.background = '#FEFDFB';
                                        e.currentTarget.style.borderColor = 'rgba(230, 223, 239, 0.2)';
                                        e.currentTarget.style.boxShadow = 'none';
                                        e.currentTarget.style.transform = 'translateY(0)';
                                    }}
                                >
                                    <div
                                        className="flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden"
                                        style={{ background: 'rgba(230, 223, 239, 0.2)' }}
                                    >
                                        <ImageWithFallback
                                            src={related.image}
                                            alt={related.title}
                                            className="w-full h-full object-cover opacity-70"
                                        />
                                    </div>
                                    <div className="flex-1">
                                        <h4 style={{
                                            fontSize: '0.875rem',
                                            color: '#4A4A4A',
                                            lineHeight: '1.4',
                                            fontWeight: 500,
                                            display: '-webkit-box',
                                            WebkitLineClamp: 2,
                                            WebkitBoxOrient: 'vertical',
                                            overflow: 'hidden'
                                        }}>
                                            {related.title}
                                        </h4>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Bottom Spacing */}
                <div style={{ height: '48px' }} />
            </div>

            <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes slideUp {
          from { 
            opacity: 0;
            transform: translateY(12px);
          }
          to { 
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
        </div>
    );
}
