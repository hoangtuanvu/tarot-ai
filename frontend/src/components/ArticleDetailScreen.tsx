import { useState } from 'react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { ArrowLeft, Bookmark, Share2 } from 'lucide-react';

interface ArticleDetailScreenProps {
    articleId: number;
    onNavigate: (screen: string, articleId?: number) => void;
    fromScreen?: 'home' | 'articles';
}

// Full article data with detailed content
const articlesData = {
    1: {
        id: 1,
        title: 'Nghệ thuật thở để tìm lại bình yên',
        description: 'Kỹ thuật 4-7-8 giúp bạn trở về với giây phút hiện tại',
        image: 'https://images.unsplash.com/photo-1627586718259-20c7fc926a01?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYWxtJTIwbWVkaXRhdGlvbiUyMG1vcm5pbmd8ZW58MXx8fHwxNzYxNDk0MTI2fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Mindfulness',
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
    2: {
        id: 2,
        title: '5 phút thiền mỗi sáng thay đổi cả ngày',
        description: 'Bắt đầu ngày mới với sự tỉnh thức và bình yên',
        image: 'https://images.unsplash.com/photo-1758272422634-e8ed8e252a14?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtaW5kZnVsJTIwYnJlYXRoaW5nJTIwcGVhY2V8ZW58MXx8fHwxNzYxNDk0NDg0fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Mindfulness',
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
    3: {
        id: 3,
        title: 'Chánh niệm trong ăn uống',
        description: 'Biến mỗi bữa ăn thành một thiền định nhỏ',
        image: 'https://images.unsplash.com/photo-1635725277998-6c8ffdfb6b1b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxoZWFsaW5nJTIwbWVkaXRhdGlvbiUyMGNhbG18ZW58MXx8fHwxNzYxNDk0NDg1fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Mindfulness',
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
    5: {
        id: 5,
        title: 'Viết nhật ký - không để nhớ mà để thả',
        description: 'Để buông. Để không còn mang nặng trong lòng nữa',
        image: 'https://images.unsplash.com/photo-1601128688653-7dc405e3ac4d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwZWFjZWZ1bCUyMGpvdXJuYWxpbmclMjB0aGVyYXB5fGVufDF8fHx8MTc2MTQ5NDEyN3ww&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Self-care',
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
    9: {
        id: 9,
        title: 'Yêu bản thân mỗi ngày không cần tiền',
        description: 'Những hành động nhỏ nhặt mà bạn có thể làm ngay',
        image: 'https://images.unsplash.com/photo-1755344339841-d34979cbfd10?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnZW50bGUlMjBzZWxmJTIwY2FyZSUyMHdlbGxuZXNzfGVufDF8fHx8MTc2MTQ5NDEyN3ww&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Healing',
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
                text: 'Self-care is not selfish. You cannot serve from an empty vessel.',
                author: 'Eleanor Brown'
            },
            {
                type: 'paragraph',
                text: 'Bắt đầu với 1-2 thói quen nhỏ. Không cần làm tất cả cùng lúc. Chỉ cần kiên trì, và bạn sẽ nhận ra: yêu thương bản thân không cần hoành tráng, chỉ cần chân thành.'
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
const getRelatedArticles = (currentId: number, category: string) => {
    const allArticles = [
        { id: 1, title: 'Nghệ thuật thở để tìm lại bình yên', category: 'mindfulness', image: 'https://images.unsplash.com/photo-1627586718259-20c7fc926a01?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYWxtJTIwbWVkaXRhdGlvbiUyMG1vcm5pbmd8ZW58MXx8fHwxNzYxNDk0MTI2fDA&ixlib=rb-4.1.0&q=80&w=1080' },
        { id: 2, title: '5 phút thiền mỗi sáng thay đổi cả ngày', category: 'mindfulness', image: 'https://images.unsplash.com/photo-1758272422634-e8ed8e252a14?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtaW5kZnVsJTIwYnJlYXRoaW5nJTIwcGVhY2V8ZW58MXx8fHwxNzYxNDk0NDg0fDA&ixlib=rb-4.1.0&q=80&w=1080' },
        { id: 3, title: 'Chánh niệm trong ăn uống', category: 'mindfulness', image: 'https://images.unsplash.com/photo-1635725277998-6c8ffdfb6b1b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxoZWFsaW5nJTIwbWVkaXRhdGlvbiUyMGNhbG18ZW58MXx8fHwxNzYxNDk0NDg1fDA&ixlib=rb-4.1.0&q=80&w=1080' },
        { id: 5, title: 'Viết nhật ký - không để nhớ mà để thả', category: 'self-care', image: 'https://images.unsplash.com/photo-1601128688653-7dc405e3ac4d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwZWFjZWZ1bCUyMGpvdXJuYWxpbmclMjB0aGVyYXB5fGVufDF8fHx8MTc2MTQ5NDEyN3ww&ixlib=rb-4.1.0&q=80&w=1080' },
        { id: 9, title: 'Yêu bản thân mỗi ngày không cần tiền', category: 'healing', image: 'https://images.unsplash.com/photo-1755344339841-d34979cbfd10?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnZW50bGUlMjBzZWxmJTIwY2FyZSUyMHdlbGxuZXNzfGVufDF8fHx8MTc2MTQ5NDEyN3ww&ixlib=rb-4.1.0&q=80&w=1080' },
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
                                    <p
                                        key={index}
                                        style={{
                                            fontSize: '0.9375rem',
                                            lineHeight: '1.7',
                                            color: '#4A4A4A',
                                            animation: `fadeIn 0.5s ease-out ${0.2 + index * 0.05}s both`
                                        }}
                                    >
                                        {block.text}
                                    </p>
                                );
                            }

                            if (block.type === 'heading') {
                                return (
                                    <h2
                                        key={index}
                                        className="mt-6 mb-3"
                                        style={{
                                            fontFamily: 'Lora, serif',
                                            fontSize: '1.25rem',
                                            color: '#4A4A4A',
                                            animation: `fadeIn 0.5s ease-out ${0.2 + index * 0.05}s both`
                                        }}
                                    >
                                        {block.text}
                                    </h2>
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
                                        <p
                                            className="mb-2"
                                            style={{
                                                fontFamily: 'Lora, serif',
                                                fontSize: '1.0625rem',
                                                fontStyle: 'italic',
                                                lineHeight: '1.6',
                                                color: '#4A4A4A'
                                            }}
                                        >
                                            "{block.text}"
                                        </p>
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
