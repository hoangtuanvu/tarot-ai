import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';

import { ImageWithFallback } from './figma/ImageWithFallback';
import { MarkdownContent } from './MarkdownContent';
import { apiClient } from '../services/api';

interface ArticleDetailScreenProps {
    articleId: string;
    onNavigate: (screen: string, params?: Record<string, string | number>) => void;
    fromScreen?: 'home' | 'articles' | 'bai-viet';
}

type ArticleDetail = {
    slug: string;
    title: string;
    excerpt: string;
    content: string;
    category: string;
    cover_image_url?: string;
    read_time_minutes?: number;
    published_at?: string;
};

const fallbackArticle: ArticleDetail = {
    slug: 'fallback',
    title: 'Bài viết đang được cập nhật',
    excerpt: 'Nội dung đang đồng bộ từ hệ thống quản trị.',
    content: 'Vui lòng quay lại sau ít phút để xem đầy đủ nội dung.',
    category: 'healing',
    cover_image_url: '',
    read_time_minutes: 5,
};

export function ArticleDetailScreen({ articleId, onNavigate }: ArticleDetailScreenProps) {
    const [article, setArticle] = useState<ArticleDetail>(fallbackArticle);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchDetail = async () => {
            if (!articleId) {
                setError('Không tìm thấy bài viết.');
                setIsLoading(false);
                return;
            }

            setIsLoading(true);
            setError(null);
            try {
                const lang = localStorage.getItem('i18nextLng') === 'en' ? 'en' : 'vi';
                const response = await apiClient.getArticleBySlug(articleId, lang);
                setArticle(response);
            } catch (err) {
                setError('Không thể tải nội dung từ hệ thống.');
                setArticle(fallbackArticle);
            } finally {
                setIsLoading(false);
            }
        };

        fetchDetail();
    }, [articleId]);

    return (
        <div
            className="relative flex flex-col min-h-screen"
            style={{ background: 'linear-gradient(180deg, #F9F5F1 0%, #FBE7D5 100%)' }}
        >
            <div
                className="sticky top-0 z-10"
                style={{
                    background: 'rgba(249, 245, 241, 0.95)',
                    backdropFilter: 'blur(12px)',
                    borderBottom: '1px solid rgba(230, 223, 239, 0.2)',
                }}
            >
                <div className="px-5 py-4 flex items-center gap-4">
                    <button
                        onClick={() => onNavigate('bai-viet')}
                        className="interactive flex items-center justify-center rounded-full"
                        style={{
                            width: '40px',
                            height: '40px',
                            background: 'rgba(230, 223, 239, 0.3)',
                            border: '1px solid rgba(230, 223, 239, 0.4)',
                        }}
                    >
                        <ArrowLeft size={20} style={{ color: '#4A4A4A' }} />
                    </button>

                    <h1 style={{ fontFamily: 'Lora, serif', fontSize: '1.3rem', color: '#4A4A4A', flex: 1 }}>
                        {isLoading ? 'Đang tải...' : article.title}
                    </h1>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 pt-6 pb-24">
                <div className="max-w-2xl mx-auto rounded-3xl overflow-hidden" style={{ background: '#FEFDFB', border: '1px solid rgba(230, 223, 239, 0.25)' }}>
                    {article.cover_image_url ? (
                        <div className="h-56" style={{ background: 'rgba(201, 229, 233, 0.25)' }}>
                            <ImageWithFallback
                                src={article.cover_image_url}
                                alt={article.title}
                                className="w-full h-full object-cover"
                            />
                        </div>
                    ) : null}

                    <div className="p-6">
                        <div className="mb-4" style={{ fontSize: '0.85rem', color: '#7A7A7A' }}>
                            <span>{article.category}</span>
                            <span> • </span>
                            <span>{article.read_time_minutes || 5} phút đọc</span>
                        </div>

                        <h2 style={{ fontFamily: 'Lora, serif', color: '#4A4A4A', fontSize: '1.9rem', lineHeight: 1.25, marginBottom: 12 }}>
                            {article.title}
                        </h2>

                        <p style={{ color: '#7A7A7A', fontSize: '1rem', lineHeight: 1.7, marginBottom: 20 }}>
                            {article.excerpt}
                        </p>

                        {error ? (
                            <p style={{ color: '#C41E3A', marginBottom: 12 }}>{error}</p>
                        ) : null}

                        <MarkdownContent content={article.content || fallbackArticle.content} />
                    </div>
                </div>
            </div>
        </div>
    );
}

export default ArticleDetailScreen;
