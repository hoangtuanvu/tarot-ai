import { useState } from 'react';
import { BottomNav } from './BottomNav';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { ArrowLeft } from 'lucide-react';

interface ArticlesScreenProps {
    onNavigate: (screen: string, articleId?: number) => void;
}

// Extended articles data
const allArticles = [
    // Mindfulness
    {
        id: 1,
        title: 'Nghệ thuật thở để tìm lại bình yên',
        description: 'Kỹ thuật 4-7-8 giúp bạn trở về với giây phút hiện tại',
        image: 'https://images.unsplash.com/photo-1627586718259-20c7fc926a01?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYWxtJTIwbWVkaXRhdGlvbiUyMG1vcm5pbmd8ZW58MXx8fHwxNzYxNDk0MTI2fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Mindfulness',
        category: 'mindfulness',
        readTime: '4 phút',
        color: 'rgba(230, 223, 239, 0.3)'
    },
    {
        id: 2,
        title: '5 phút thiền mỗi sáng thay đổi cả ngày',
        description: 'Bắt đầu ngày mới với sự tỉnh thức và bình yên',
        image: 'https://images.unsplash.com/photo-1758272422634-e8ed8e252a14?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtaW5kZnVsJTIwYnJlYXRoaW5nJTIwcGVhY2V8ZW58MXx8fHwxNzYxNDk0NDg0fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Mindfulness',
        category: 'mindfulness',
        readTime: '5 phút',
        color: 'rgba(230, 223, 239, 0.3)'
    },
    {
        id: 3,
        title: 'Chánh niệm trong ăn uống',
        description: 'Biến mỗi bữa ăn thành một thiền định nhỏ',
        image: 'https://images.unsplash.com/photo-1635725277998-6c8ffdfb6b1b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxoZWFsaW5nJTIwbWVkaXRhdGlvbiUyMGNhbG18ZW58MXx8fHwxNzYxNDk0NDg1fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Mindfulness',
        category: 'mindfulness',
        readTime: '6 phút',
        color: 'rgba(230, 223, 239, 0.3)'
    },
    {
        id: 4,
        title: 'Walking meditation - thiền đi bộ',
        description: 'Mỗi bước chân là một cơ hội để về với hiện tại',
        image: 'https://images.unsplash.com/photo-1760017769227-a4409f936677?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwZWFjZWZ1bCUyMG5hdHVyZSUyMHRoZXJhcHl8ZW58MXx8fHwxNzYxNDkyNDg1fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Mindfulness',
        category: 'mindfulness',
        readTime: '5 phút',
        color: 'rgba(230, 223, 239, 0.3)'
    },

    // Self-care
    {
        id: 5,
        title: 'Viết nhật ký - không để nhớ mà để thả',
        description: 'Để buông. Để không còn mang nặng trong lòng nữa',
        image: 'https://images.unsplash.com/photo-1601128688653-7dc405e3ac4d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwZWFjZWZ1bCUyMGpvdXJuYWxpbmclMjB0aGVyYXB5fGVufDF8fHx8MTc2MTQ5NDEyN3ww&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Self-care',
        category: 'self-care',
        readTime: '5 phút',
        color: 'rgba(251, 231, 213, 0.3)'
    },
    {
        id: 6,
        title: 'Morning routine cho người bận rộn',
        description: '15 phút tự chăm sóc bản thân trước khi bắt đầu ngày',
        image: 'https://images.unsplash.com/photo-1541044824061-afc156516935?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxqb3VybmFsaW5nJTIwbWVudGFsJTIwaGVhbHRofGVufDF8fHx8MTc2MTQ5NDQ4NHww&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Self-care',
        category: 'self-care',
        readTime: '7 phút',
        color: 'rgba(251, 231, 213, 0.3)'
    },
    {
        id: 7,
        title: 'Thiết lập ranh giới lành mạnh',
        description: 'Nói "không" là một hình thức yêu thương bản thân',
        image: 'https://images.unsplash.com/photo-1535007829477-d13662ffb714?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzZWxmJTIwY2FyZSUyMHdlbGxuZXNzfGVufDF8fHx8MTc2MTQ1MTMzM3ww&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Self-care',
        category: 'self-care',
        readTime: '6 phút',
        color: 'rgba(251, 231, 213, 0.3)'
    },
    {
        id: 8,
        title: 'Digital detox cuối tuần',
        description: 'Ngắt kết nối để kết nối lại với chính mình',
        image: 'https://images.unsplash.com/photo-1616402378722-404ecee7a596?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxncmF0aXR1ZGUlMjBtaW5kZnVsbmVzc3xlbnwxfHx8fDE3NjE0OTQ0ODV8MA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Self-care',
        category: 'self-care',
        readTime: '5 phút',
        color: 'rgba(251, 231, 213, 0.3)'
    },

    // Healing
    {
        id: 9,
        title: 'Yêu bản thân mỗi ngày không cần tiền',
        description: 'Những hành động nhỏ nhặt mà bạn có thể làm ngay',
        image: 'https://images.unsplash.com/photo-1755344339841-d34979cbfd10?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnZW50bGUlMjBzZWxmJTIwY2FyZSUyMHdlbGxuZXNzfGVufDF8fHx8MTc2MTQ5NDEyN3ww&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Healing',
        category: 'healing',
        readTime: '6 phút',
        color: 'rgba(201, 229, 233, 0.3)'
    },
    {
        id: 10,
        title: 'Chữa lành inner child',
        description: 'Ôm lấy và an ủi đứa trẻ bên trong bạn',
        image: 'https://images.unsplash.com/photo-1627586718259-20c7fc926a01?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYWxtJTIwbWVkaXRhdGlvbiUyMG1vcm5pbmd8ZW58MXx8fHwxNzYxNDk0MTI2fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Healing',
        category: 'healing',
        readTime: '8 phút',
        color: 'rgba(201, 229, 233, 0.3)'
    },
    {
        id: 11,
        title: 'Buông bỏ - không phải quên đi',
        description: 'Nghệ thuật thả lỏng những gì không còn phục vụ bạn',
        image: 'https://images.unsplash.com/photo-1601128688653-7dc405e3ac4d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwZWFjZWZ1bCUyMGpvdXJuYWxpbmclMjB0aGVyYXB5fGVufDF8fHx8MTc2MTQ5NDEyN3ww&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Healing',
        category: 'healing',
        readTime: '7 phút',
        color: 'rgba(201, 229, 233, 0.3)'
    },
    {
        id: 12,
        title: 'Tự thương hại - không phải tự thương cảm',
        description: 'Self-compassion là chìa khóa của sự chữa lành',
        image: 'https://images.unsplash.com/photo-1635725277998-6c8ffdfb6b1b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxoZWFsaW5nJTIwbWVkaXRhdGlvbiUyMGNhbG18ZW58MXx8fHwxNzYxNDk0NDg1fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Healing',
        category: 'healing',
        readTime: '6 phút',
        color: 'rgba(201, 229, 233, 0.3)'
    },
];

type Category = 'all' | 'mindfulness' | 'self-care' | 'healing';

export function ArticlesScreen({ onNavigate }: ArticlesScreenProps) {
    const [selectedCategory, setSelectedCategory] = useState<Category>('all');

    const categories = [
        { id: 'all', label: 'Tất cả', count: allArticles.length },
        { id: 'mindfulness', label: 'Mindfulness', count: allArticles.filter(a => a.category === 'mindfulness').length },
        { id: 'self-care', label: 'Self-care', count: allArticles.filter(a => a.category === 'self-care').length },
        { id: 'healing', label: 'Healing', count: allArticles.filter(a => a.category === 'healing').length },
    ];

    const filteredArticles = selectedCategory === 'all'
        ? allArticles
        : allArticles.filter(article => article.category === selectedCategory);

    return (
        <div
            className="relative flex flex-col min-h-screen page-transition"
            style={{
                background: 'linear-gradient(180deg, #F9F5F1 0%, #FBE7D5 100%)',
            }}
        >
            {/* Header - Fixed */}
            <div
                className="sticky top-0 z-10"
                style={{
                    background: 'rgba(249, 245, 241, 0.95)',
                    backdropFilter: 'blur(12px)',
                    borderBottom: '1px solid rgba(230, 223, 239, 0.2)'
                }}
            >
                <div className="px-5 py-4">
                    <div className="flex items-center gap-4 mb-4">
                        {/* Back Button */}
                        <button
                            onClick={() => onNavigate('home')}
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

                        {/* Title */}
                        <h1 style={{
                            fontFamily: 'Lora, serif',
                            fontSize: '1.5rem',
                            color: '#4A4A4A',
                            flex: 1
                        }}>
                            Góc nhỏ an yên 🌿
                        </h1>
                    </div>

                    {/* Category Tabs */}
                    <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                        {categories.map((category) => (
                            <button
                                key={category.id}
                                onClick={() => setSelectedCategory(category.id as Category)}
                                className="flex-shrink-0 px-4 py-2 rounded-full transition-all duration-300 interactive"
                                style={{
                                    background: selectedCategory === category.id
                                        ? 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)'
                                        : 'rgba(230, 223, 239, 0.15)',
                                    border: selectedCategory === category.id
                                        ? '1px solid rgba(230, 223, 239, 0.5)'
                                        : '1px solid rgba(230, 223, 239, 0.2)',
                                    fontSize: '0.875rem',
                                    color: selectedCategory === category.id ? '#4A4A4A' : '#7A7A7A',
                                    fontWeight: selectedCategory === category.id ? 500 : 400
                                }}
                            >
                                {category.label} ({category.count})
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Main Content - Scrollable */}
            <div className="flex-1 px-5 pt-6 pb-24 overflow-y-auto">
                <div className="max-w-md mx-auto">
                    {/* Intro Text */}
                    <p
                        className="mb-6"
                        style={{
                            fontSize: '0.9375rem',
                            color: '#7A7A7A',
                            lineHeight: '1.6'
                        }}
                    >
                        {selectedCategory === 'all' && 'Khám phá những bài viết giúp bạn nuôi dưỡng tâm hồn'}
                        {selectedCategory === 'mindfulness' && 'Thực hành chánh niệm trong từng khoảnh khắc'}
                        {selectedCategory === 'self-care' && 'Chăm sóc bản thân là ưu tiên, không phải ích kỷ'}
                        {selectedCategory === 'healing' && 'Hành trình chữa lành bắt đầu từ trong ra ngoài'}
                    </p>

                    {/* Articles Grid - 2 Columns */}
                    <div className="grid grid-cols-2 gap-4">
                        {filteredArticles.map((article, index) => (
                            <article
                                key={article.id}
                                onClick={() => onNavigate('bai-viet-detail', { id: article.id })}
                                className="rounded-2xl overflow-hidden soft-shadow interactive"
                                style={{
                                    background: '#FEFDFB',
                                    border: '1px solid rgba(230, 223, 239, 0.2)',
                                    animation: `slideUp 0.4s ease-out ${index * 0.05}s both`,
                                    cursor: 'pointer'
                                }}
                            >
                                {/* Image */}
                                <div
                                    className="relative h-32 overflow-hidden"
                                    style={{ background: article.color }}
                                >
                                    <ImageWithFallback
                                        src={article.image}
                                        alt={article.title}
                                        className="w-full h-full object-cover opacity-70"
                                    />
                                    {/* Tag */}
                                    <div
                                        className="absolute top-2 left-2 px-2 py-0.5 rounded-full"
                                        style={{
                                            background: 'rgba(254, 253, 251, 0.95)',
                                            backdropFilter: 'blur(8px)'
                                        }}
                                    >
                                        <span style={{
                                            fontSize: '0.625rem',
                                            color: '#7A7A7A',
                                            fontWeight: 500
                                        }}>
                                            {article.tag}
                                        </span>
                                    </div>
                                </div>

                                {/* Content */}
                                <div className="p-3 space-y-1.5">
                                    <h3 style={{
                                        fontSize: '0.875rem',
                                        color: '#4A4A4A',
                                        lineHeight: '1.4',
                                        fontWeight: 500,
                                        display: '-webkit-box',
                                        WebkitLineClamp: 2,
                                        WebkitBoxOrient: 'vertical',
                                        overflow: 'hidden'
                                    }}>
                                        {article.title}
                                    </h3>
                                    <p style={{
                                        fontSize: '0.75rem',
                                        color: '#999',
                                        lineHeight: '1.5',
                                        display: '-webkit-box',
                                        WebkitLineClamp: 2,
                                        WebkitBoxOrient: 'vertical',
                                        overflow: 'hidden'
                                    }}>
                                        {article.description}
                                    </p>
                                    <div className="flex items-center gap-1.5 pt-1">
                                        <span style={{
                                            fontSize: '0.6875rem',
                                            color: '#BBB'
                                        }}>
                                            {article.readTime} đọc
                                        </span>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>

                    {/* Empty State */}
                    {filteredArticles.length === 0 && (
                        <div
                            className="text-center py-12"
                            style={{ animation: 'fadeIn 0.5s ease-out' }}
                        >
                            <div className="text-5xl mb-4">🌸</div>
                            <p style={{
                                fontSize: '0.9375rem',
                                color: '#7A7A7A',
                                lineHeight: '1.6'
                            }}>
                                Chưa có bài viết nào trong mục này
                            </p>
                        </div>
                    )}

                    {/* Spacing */}
                    <div style={{ height: '32px' }} />
                </div>
            </div>

            {/* Bottom Navigation */}
            <BottomNav
                currentTab="home"
                onNavigate={onNavigate}
            />

            <style>{`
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

        @keyframes fadeIn {
          from { 
            opacity: 0;
          }
          to { 
            opacity: 1;
          }
        }

        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
        </div>
    );
}
