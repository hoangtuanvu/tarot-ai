import { useEffect, useRef, useState } from 'react';
import { BottomNav } from './BottomNav';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { ArrowLeft, Settings } from 'lucide-react';
import { apiClient } from '../services/api';

interface ArticlesScreenProps {
    onNavigate: (screen: string, params?: Record<string, string | number>) => void;
}

// Fallback while backend article service is empty/unavailable.
const fallbackArticles = [
    {
        id: "chua-lanh-cam-xuc-101",
        title: 'Chữa lành cảm xúc 101 – Bắt đầu từ hiểu mình, không phải quên đi nỗi đau',
        description: '"Chữa lành cảm xúc" không phải quên đi quá khứ, mà là học cách nhìn lại, hiểu, và chăm sóc cảm xúc của chính mình',
        image: 'https://images.unsplash.com/photo-1627586718259-20c7fc926a01?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYWxtJTIwbWVkaXRhdGlvbiUyMG1vcm5pbmd8ZW58MXx8fHwxNzYxNDk0MTI2fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Chữa lành',
        category: 'healing',
        readTime: '12 phút',
        color: 'rgba(201, 229, 233, 0.3)'
    },
    {
        id: "stress-test-hieu-muc-do-cang-thang",
        title: 'Stress Test – Hiểu mức độ căng thẳng & Cách giảm stress nhẹ nhàng',
        description: 'Không cần bài test phức tạp, bạn có thể tự đo mức độ stress bằng cách lắng nghe cơ thể và ghi lại cảm xúc mỗi ngày',
        image: 'https://images.unsplash.com/photo-1499209974431-9dddcece7f88?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzdHJlc3MlMjByZWxpZWYlMjBjYWxtfGVufDF8fHx8MTc2MTQ5NDQ4NXww&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Tự chăm sóc',
        category: 'self-care',
        readTime: '8 phút',
        color: 'rgba(251, 231, 213, 0.3)'
    },
    {
        id: "tarot-hang-ngay",
        title: 'Tarot của ngày – Thông điệp cảm xúc bạn cần hôm nay',
        description: 'Rút 1 lá bài để hiểu điều bạn đang cần đối diện, buông bỏ hoặc chữa lành',
        image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx0YXJvdCUyMGNhcmRzJTIwbWlzdHljJTIwbXlzdGVyeXxlbnwxfHx8fDE3NjE0OTQ0ODV8MA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Tarot',
        category: 'tarot',
        readTime: '8 phút',
        color: 'rgba(201, 229, 233, 0.3)'
    },
    {
        id: "nghe-thuat-tho-de-tim-lai-binh-yen",
        title: 'Nghệ thuật thở để tìm lại bình yên',
        description: 'Kỹ thuật 4-7-8 giúp bạn trở về với giây phút hiện tại',
        image: 'https://images.unsplash.com/photo-1627586718259-20c7fc926a01?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYWxtJTIwbWVkaXRhdGlvbiUyMG1vcm5pbmd8ZW58MXx8fHwxNzYxNDk0MTI2fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Chánh niệm',
        category: 'mindfulness',
        readTime: '4 phút',
        color: 'rgba(230, 223, 239, 0.3)'
    },
    {
        id: "5-phut-thien-moi-sang-thay-doi-ca-ngay",
        title: '5 phút thiền mỗi sáng thay đổi cả ngày',
        description: 'Bắt đầu ngày mới với sự tỉnh thức và bình yên',
        image: 'https://images.unsplash.com/photo-1758272422634-e8ed8e252a14?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtaW5kZnVsJTIwYnJlYXRoaW5nJTIwcGVhY2V8ZW58MXx8fHwxNzYxNDk0NDg0fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Chánh niệm',
        category: 'mindfulness',
        readTime: '5 phút',
        color: 'rgba(230, 223, 239, 0.3)'
    },
    {
        id: "chanh-niem-trong-an-uong",
        title: 'Chánh niệm trong ăn uống',
        description: 'Biến mỗi bữa ăn thành một thiền định nhỏ',
        image: 'https://images.unsplash.com/photo-1635725277998-6c8ffdfb6b1b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxoZWFsaW5nJTIwbWVkaXRhdGlvbiUyMGNhbG18ZW58MXx8fHwxNzYxNDk0NDg1fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Chánh niệm',
        category: 'mindfulness',
        readTime: '6 phút',
        color: 'rgba(230, 223, 239, 0.3)'
    },
    {
        id: "walking-meditation-thien-di-bo",
        title: 'Walking meditation - thiền đi bộ',
        description: 'Mỗi bước chân là một cơ hội để về với hiện tại',
        image: 'https://images.unsplash.com/photo-1760017769227-a4409f936677?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwZWFjZWZ1bCUyMG5hdHVyZSUyMHRoZXJhcHl8ZW58MXx8fHwxNzYxNDkyNDg1fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Chánh niệm',
        category: 'mindfulness',
        readTime: '5 phút',
        color: 'rgba(230, 223, 239, 0.3)'
    },
    {
        id: "viet-nhat-ky-khong-de-nho-ma-de-tha",
        title: 'Viết nhật ký - không để nhớ mà để thả',
        description: 'Để buông. Để không còn mang nặng trong lòng nữa',
        image: 'https://images.unsplash.com/photo-1601128688653-7dc405e3ac4d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwZWFjZWZ1bCUyMGpvdXJuYWxpbmclMjB0aGVyYXB5fGVufDF8fHx8MTc2MTQ5NDEyN3ww&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Tự chăm sóc',
        category: 'self-care',
        readTime: '5 phút',
        color: 'rgba(251, 231, 213, 0.3)'
    },
    {
        id: "morning-routine-cho-nguoi-ban-ron",
        title: 'Morning routine cho người bận rộn',
        description: '15 phút tự chăm sóc bản thân trước khi bắt đầu ngày',
        image: 'https://images.unsplash.com/photo-1541044824061-afc156516935?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxqb3VybmFsaW5nJTIwbWVudGFsJTIwaGVhbHRofGVufDF8fHx8MTc2MTQ5NDQ4NHww&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Tự chăm sóc',
        category: 'self-care',
        readTime: '7 phút',
        color: 'rgba(251, 231, 213, 0.3)'
    },
    {
        id: "thiet-lap-ranh-gioi-lanh-manh",
        title: 'Thiết lập ranh giới lành mạnh',
        description: 'Nói "không" là một hình thức yêu thương bản thân',
        image: 'https://images.unsplash.com/photo-1535007829477-d13662ffb714?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzZWxmJTIwY2FyZSUyMHdlbGxuZXNzfGVufDF8fHx8MTc2MTQ1MTMzM3ww&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Tự chăm sóc',
        category: 'self-care',
        readTime: '6 phút',
        color: 'rgba(251, 231, 213, 0.3)'
    },
    {
        id: "digital-detox-cuoi-tuan",
        title: 'Digital detox cuối tuần',
        description: 'Ngắt kết nối để kết nối lại với chính mình',
        image: 'https://images.unsplash.com/photo-1616402378722-404ecee7a596?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxncmF0aXR1ZGUlMjBtaW5kZnVsbmVzc3xlbnwxfHx8fDE3NjE0OTQ0ODV8MA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Tự chăm sóc',
        category: 'self-care',
        readTime: '5 phút',
        color: 'rgba(251, 231, 213, 0.3)'
    },
    {
        id: "yeu-ban-than-moi-ngay-khong-can-tien",
        title: 'Yêu bản thân mỗi ngày không cần tiền',
        description: 'Những hành động nhỏ nhặt mà bạn có thể làm ngay',
        image: 'https://images.unsplash.com/photo-1755344339841-d34979cbfd10?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnZW50bGUlMjBzZWxmJTIwY2FyZSUyMHdlbGxuZXNzfGVufDF8fHx8MTc2MTQ5NDEyN3ww&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Chữa lành',
        category: 'healing',
        readTime: '6 phút',
        color: 'rgba(201, 229, 233, 0.3)'
    },
    {
        id: "chua-lanh-inner-child",
        title: 'Chữa lành inner child',
        description: 'Ôm lấy và an ủi đứa trẻ bên trong bạn',
        image: 'https://images.unsplash.com/photo-1627586718259-20c7fc926a01?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYWxtJTIwbWVkaXRhdGlvbiUyMG1vcm5pbmd8ZW58MXx8fHwxNzYxNDk0MTI2fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Chữa lành',
        category: 'healing',
        readTime: '8 phút',
        color: 'rgba(201, 229, 233, 0.3)'
    },
    {
        id: "buong-bo-khong-phai-quen-di",
        title: 'Buông bỏ - không phải quên đi',
        description: 'Nghệ thuật thả lỏng những gì không còn phục vụ bạn',
        image: 'https://images.unsplash.com/photo-1601128688653-7dc405e3ac4d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwZWFjZWZ1bCUyMGpvdXJuYWxpbmclMjB0aGVyYXB5fGVufDF8fHx8MTc2MTQ5NDEyN3ww&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Chữa lành',
        category: 'healing',
        readTime: '7 phút',
        color: 'rgba(201, 229, 233, 0.3)'
    },
    {
        id: "tu-thuong-hai-khong-phai-tu-thuong-cam",
        title: 'Tự thương hại - không phải tự thương cảm',
        description: 'Self-compassion là chìa khóa của sự chữa lành',
        image: 'https://images.unsplash.com/photo-1635725277998-6c8ffdfb6b1b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxoZWFsaW5nJTIwbWVkaXRhdGlvbiUyMGNhbG18ZW58MXx8fHwxNzYxNDk0NDg1fDA&ixlib=rb-4.1.0&q=80&w=1080',
        tag: 'Chữa lành',
        category: 'healing',
        readTime: '6 phút',
        color: 'rgba(201, 229, 233, 0.3)'
    },
];

type ArticleCard = {
    id: string;
    title: string;
    description: string;
    image: string;
    tag: string;
    category: string;
    readTime: string;
    color: string;
};

type Category = 'all' | 'mindfulness' | 'self-care' | 'healing' | 'tarot';

export function ArticlesScreen({ onNavigate }: ArticlesScreenProps) {
    const [selectedCategory, setSelectedCategory] = useState<Category>('all');
    const [articles, setArticles] = useState<ArticleCard[]>(fallbackArticles);
    const [isLoading, setIsLoading] = useState(false);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [showLeftScroll, setShowLeftScroll] = useState(false);
    const [showRightScroll, setShowRightScroll] = useState(true);
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    const isAdmin = (() => {
        try {
            const user = JSON.parse(localStorage.getItem('user_data') || '{}');
            return Boolean(user?.is_admin);
        } catch {
            return false;
        }
    })();

    useEffect(() => {
        const fetchArticles = async () => {
            setIsLoading(true);
            setLoadError(null);
            try {
                const lang = localStorage.getItem('i18nextLng') === 'en' ? 'en' : 'vi';
                const response = await apiClient.getArticles({ lang, limit: 100, offset: 0 });
                const items = Array.isArray(response?.items) ? response.items : [];

                if (items.length > 0) {
                    const mapped: ArticleCard[] = items.map((item: any, index: number) => ({
                        id: item.slug,
                        title: item.title,
                        description: item.excerpt,
                        image: item.cover_image_url || `https://picsum.photos/seed/${item.slug}/640/360`,
                        tag: item.category,
                        category: item.category,
                        readTime: item.read_time_minutes ? `${item.read_time_minutes} phút` : '5 phút',
                        color: ['rgba(201, 229, 233, 0.3)', 'rgba(251, 231, 213, 0.3)', 'rgba(230, 223, 239, 0.3)'][index % 3],
                    }));
                    setArticles(mapped);
                }
            } catch (error) {
                setLoadError('Không thể tải bài viết từ hệ thống. Đang hiển thị dữ liệu dự phòng.');
            } finally {
                setIsLoading(false);
            }
        };

        fetchArticles();
    }, []);

    const categories = [
        { id: 'all', label: 'Tất cả', count: articles.length },
        { id: 'mindfulness', label: 'Chánh niệm', count: articles.filter(a => a.category === 'mindfulness').length },
        { id: 'self-care', label: 'Tự chăm sóc', count: articles.filter(a => a.category === 'self-care').length },
        { id: 'healing', label: 'Chữa lành', count: articles.filter(a => a.category === 'healing').length },
        { id: 'tarot', label: 'Tarot', count: articles.filter(a => a.category === 'tarot').length },
    ];

    const filteredArticles = selectedCategory === 'all'
        ? articles
        : articles.filter(article => article.category === selectedCategory);

    const handleCategoryScroll = () => {
        if (scrollContainerRef.current) {
            const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
            setShowLeftScroll(scrollLeft > 0);
            setShowRightScroll(scrollLeft < scrollWidth - clientWidth - 10);
        }
    };

    const scroll = (direction: 'left' | 'right') => {
        if (scrollContainerRef.current) {
            const scrollAmount = 200;
            scrollContainerRef.current.scrollBy({
                left: direction === 'left' ? -scrollAmount : scrollAmount,
                behavior: 'smooth'
            });
        }
    };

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

                        {isAdmin && (
                            <button
                                onClick={() => onNavigate('admin-articles')}
                                className="interactive flex items-center justify-center rounded-full"
                                style={{
                                    width: '40px',
                                    height: '40px',
                                    background: 'rgba(201, 229, 233, 0.4)',
                                    border: '1px solid rgba(201, 229, 233, 0.7)'
                                }}
                                title="Quản trị bài viết"
                            >
                                <Settings size={18} style={{ color: '#4A4A4A' }} />
                            </button>
                        )}
                    </div>

                    {/* Category Tabs with Scroll Indicators */}
                    <div className="relative group">
                        {/* Left Scroll Button */}
                        {showLeftScroll && (
                            <button
                                onClick={() => scroll('left')}
                                className="absolute left-0 top-0 bottom-0 z-20 pl-1 pr-3 flex items-center interactive hover:scale-110"
                                style={{
                                    background: 'linear-gradient(to right, rgba(249, 245, 241, 0.98) 0%, rgba(249, 245, 241, 0.7) 70%, transparent 100%)',
                                    color: '#4A4A4A',
                                    transition: 'all 0.3s ease'
                                }}
                            >
                                <div
                                    style={{
                                        fontSize: '1.5rem',
                                        fontWeight: 'bold',
                                        opacity: 0.8,
                                        textShadow: '0 2px 4px rgba(0, 0, 0, 0.1)'
                                    }}
                                >
                                    ‹
                                </div>
                            </button>
                        )}

                        {/* Scrollable Container */}
                        <div
                            ref={scrollContainerRef}
                            onScroll={handleCategoryScroll}
                            className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide"
                            style={{
                                scrollBehavior: 'smooth',
                                WebkitOverflowScrolling: 'touch',
                                paddingLeft: showLeftScroll ? '2.5rem' : '0.5rem',
                                paddingRight: showRightScroll ? '2.5rem' : '0.5rem',
                                transition: 'padding 0.3s ease'
                            }}
                        >
                            {categories.map((category) => (
                                <button
                                    key={category.id}
                                    onClick={() => setSelectedCategory(category.id as Category)}
                                    className="flex-shrink-0 px-4 py-2 rounded-full transition-all duration-300 interactive hover:shadow-md"
                                    style={{
                                        background: selectedCategory === category.id
                                            ? 'linear-gradient(135deg, #E6DFEF 0%, #C9E5E9 100%)'
                                            : 'rgba(230, 223, 239, 0.15)',
                                        border: selectedCategory === category.id
                                            ? '1px solid rgba(230, 223, 239, 0.5)'
                                            : '1px solid rgba(230, 223, 239, 0.2)',
                                        fontSize: '0.875rem',
                                        color: selectedCategory === category.id ? '#4A4A4A' : '#7A7A7A',
                                        fontWeight: selectedCategory === category.id ? 500 : 400,
                                        whiteSpace: 'nowrap',
                                        boxShadow: selectedCategory === category.id
                                            ? '0 2px 8px rgba(230, 223, 239, 0.3)'
                                            : 'none'
                                    }}
                                >
                                    {category.label} ({category.count})
                                </button>
                            ))}
                        </div>

                        {/* Right Scroll Button */}
                        {showRightScroll && (
                            <button
                                onClick={() => scroll('right')}
                                className="absolute right-0 top-0 bottom-0 z-20 pr-1 pl-3 flex items-center interactive hover:scale-110"
                                style={{
                                    background: 'linear-gradient(to left, rgba(249, 245, 241, 0.98) 0%, rgba(249, 245, 241, 0.7) 70%, transparent 100%)',
                                    color: '#4A4A4A',
                                    transition: 'all 0.3s ease'
                                }}
                            >
                                <div
                                    style={{
                                        fontSize: '1.5rem',
                                        fontWeight: 'bold',
                                        opacity: 0.8,
                                        textShadow: '0 2px 4px rgba(0, 0, 0, 0.1)'
                                    }}
                                >
                                    ›
                                </div>
                            </button>
                        )}

                        {/* Scroll Indicator Dots */}
                        {(showLeftScroll || showRightScroll) && (
                            <div
                                className="absolute bottom-[-12px] left-1/2 transform -translate-x-1/2 flex gap-1"
                                style={{
                                    opacity: 0.4,
                                    transition: 'opacity 0.3s ease'
                                }}
                            >
                                <div
                                    style={{
                                        width: '4px',
                                        height: '4px',
                                        borderRadius: '50%',
                                        background: '#7A7A7A',
                                        opacity: showLeftScroll ? 1 : 0.3,
                                        transition: 'opacity 0.3s ease'
                                    }}
                                />
                                <div
                                    style={{
                                        width: '4px',
                                        height: '4px',
                                        borderRadius: '50%',
                                        background: '#7A7A7A',
                                        opacity: 0.5
                                    }}
                                />
                                <div
                                    style={{
                                        width: '4px',
                                        height: '4px',
                                        borderRadius: '50%',
                                        background: '#7A7A7A',
                                        opacity: showRightScroll ? 1 : 0.3,
                                        transition: 'opacity 0.3s ease'
                                    }}
                                />
                            </div>
                        )}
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
                        {isLoading && 'Đang tải bài viết từ hệ thống...'}
                        {!isLoading && loadError && `${loadError} `}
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
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.background = '#F9F5F1';
                                    e.currentTarget.style.borderColor = 'rgba(230, 223, 239, 0.4)';
                                    e.currentTarget.style.boxShadow = '0 8px 24px rgba(230, 223, 239, 0.25)';
                                    e.currentTarget.style.transform = 'translateY(-4px)';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.background = '#FEFDFB';
                                    e.currentTarget.style.borderColor = '1px solid rgba(230, 223, 239, 0.2)';
                                    e.currentTarget.style.boxShadow = '';
                                    e.currentTarget.style.transform = 'translateY(0)';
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
