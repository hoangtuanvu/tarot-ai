import { useState, useEffect } from 'react';
import { Bookmark, X, Trash2, MessageCircle, Heart, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { formatUTCDateTime, utcToLocalDate } from '../utils/timezoneUtils';
import { MarkdownContent } from './MarkdownContent';
import { useSavedPostsI18n } from '../hooks/useSavedPostsI18n';
import i18n from 'i18next';

interface SavedPost {
    id: number;
    saved_at: string;
    post: {
        id: number;
        post_type: string;
        title?: string;
        content: string;
        is_anonymous: boolean;
        user_name?: string;
        user_avatar?: string;
        pseudonym?: string;
        mood?: string;
        category?: string;
        tags?: string[];
        images?: string[];
        reaction_count: number;
        comment_count: number;
        created_at: string;
        reactions?: any[];
        comments?: any[];
    };
}

interface SavedPostsScreenProps {
    onNavigate: (screen: string) => void;
    onClose?: () => void;
}

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:6868';
const FRONT_END = import.meta.env.VITE_FRONTEND_URL || 'http://localhost:8082';
const AUTH_TOKEN_KEY = 'auth_token';

const MOOD_COLORS: Record<string, string> = {
    peaceful: '#9FD8D6',
    hopeful: '#FFE5B4',
    grateful: '#D4F1EF',
    reflective: '#E6DFEF',
    strengthened: '#FBE7D5',
    hopeless: '#F0EBF5',
    overwhelmed: '#FFE5E0',
    calm: '#E8F4F8',
};

export function SavedPostsScreen({ onNavigate, onClose }: SavedPostsScreenProps) {
    const i18n = useSavedPostsI18n();
    const [savedPosts, setSavedPosts] = useState<SavedPost[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedPost, setSelectedPost] = useState<SavedPost | null>(null);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);

    const getImageUrl = (imagePath: string): string => {
        if (!imagePath) return '';
        if (imagePath.startsWith('http')) return imagePath;
        const cleanPath = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;
        return `${FRONT_END}${cleanPath}`;
    };

    useEffect(() => {
        loadSavedPosts();
    }, []);

    const loadSavedPosts = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem(AUTH_TOKEN_KEY);
            if (!token) {
                toast.error(i18n.messages.loginRequired);
                onNavigate('ca-nhan');
                return;
            }

            const res = await fetch(`${API_BASE}/api/v1/tarot-ai/community/posts/saved?page=1&page_size=50`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (!res.ok) throw new Error('Failed to load saved posts');

            const data = await res.json();
            setSavedPosts(data.saved_posts || []);
        } catch (e) {
            console.error('Error loading saved posts:', e);
            toast.error(i18n.messages.error);
        } finally {
            setLoading(false);
        }
    };

    const handleUnsave = async (savedPostId: number, postId: number) => {
        try {
            const token = localStorage.getItem(AUTH_TOKEN_KEY);
            const res = await fetch(`${API_BASE}/api/v1/tarot-ai/community/posts/${postId}/save`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (!res.ok) throw new Error('Failed to unsave');

            setSavedPosts(prev => prev.filter(sp => sp.id !== savedPostId));
            toast.success(i18n.post.unsaveSuccess);

            if (selectedPost?.id === savedPostId) {
                setSelectedPost(null);
            }
        } catch (e) {
            console.error('Error unsaving post:', e);
            toast.error(i18n.messages.error);
        }
    };

    const getPostIcon = (type: string) => {
        switch (type) {
            case 'gratitude': return '🙏';
            case 'journal': return '💭';
            case 'healing_journey': return '🌿';
            default: return '✨';
        }
    };

    const formatDate = (utcDateStr: string): string => {
        const localDate = utcToLocalDate(utcDateStr);
        const now = new Date();

        if (isNaN(localDate.getTime())) return utcDateStr;

        const diffMs = now.getTime() - localDate.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return i18n.post.justNow;
        if (diffMins < 60) return `${diffMins}m`;
        if (diffHours < 24) return `${diffHours}h`;
        if (diffDays < 7) return `${diffDays}d`;

        return formatUTCDateTime(utcDateStr);
    };

    const openImageLightbox = (imagePath: string) => {
        setSelectedImage(imagePath);
    };

    return (
        <div className="flex-1 px-6 pt-8 pb-24 overflow-y-auto min-h-screen" style={{ background: 'linear-gradient(180deg, #F9F5F1 0%, #EDE8E3 100%)' }}>
            {/* Header */}
            <div className="sticky top-0 z-10 space-y-2 flex items-center justify-between" style={{
                background: 'rgba(249, 245, 241, 0.95)',
                backdropFilter: 'blur(8px)',
                borderBottom: '1px solid rgba(230, 223, 239, 0.3)',
            }}>
                <div className="flex items-center gap-3">
                    <button 
                        onClick={() => onNavigate('community-feed')} 
                        className="interactive"
                        style={{ color: '#747474' }}
                    >
                        <ArrowLeft className="w-6 h-6" />
                    </button>
                    <Bookmark className="w-6 h-6" style={{ color: '#747474' }} />
                    <h1 style={{
                        fontFamily: 'Lora, serif',
                        fontSize: '1.5rem',
                        color: '#747474',
                        fontWeight: 400,
                    }}>
                        {i18n.header.title} ({savedPosts.length})
                    </h1>
                </div>
                {onClose && (
                    <button onClick={onClose} className="interactive">
                        <X className="w-6 h-6" style={{ color: '#7A7A7A' }} />
                    </button>
                )}
            </div>

            {/* Content */}
            <div className="pt-6 pb-24">
                {loading ? (
                    <div className="flex items-center justify-center py-12">
                        <div className="text-center space-y-3">
                            <div className="text-4xl">✨</div>
                            <p style={{ color: '#7A7A7A' }}>{i18n.post.loading}</p>
                        </div>
                    </div>
                ) : savedPosts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 space-y-4">
                        <div className="text-6xl mb-4">📖</div>
                        <div className="text-center space-y-2">
                            <h3 style={{
                                fontFamily: 'Lora, serif',
                                fontSize: '1.25rem',
                                color: '#2D2438',
                                fontWeight: 600,
                            }}>
                                {i18n.emptyState.title}
                            </h3>
                            <p style={{ 
                                color: '#7A7A7A', 
                                fontSize: '0.9375rem',
                                lineHeight: '1.6'
                            }}>
                                {i18n.emptyState.description}
                            </p>
                        </div>
                        <button
                            onClick={() => onNavigate('community-feed')}
                            className="px-6 py-3 rounded-2xl interactive soft-shadow"
                            style={{
                                background: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
                                color: '#2D2438',
                                fontSize: '0.875rem',
                                fontWeight: 500,
                                border: 'none',
                            }}
                        >
                            {i18n.emptyState.button}
                        </button>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {savedPosts.map((savedPost, idx) => (
                            <div
                                key={savedPost.id}
                                className="rounded-2xl p-4 soft-shadow"
                                style={{
                                    background: 'rgba(255, 255, 255, 0.9)',
                                    border: '1px solid rgba(230, 223, 239, 0.3)',
                                    animation: `fadeIn 0.3s ease-out ${idx * 0.05}s both`,
                                }}
                            >
                                {/* Post Header - Enhanced to match CommunityFeedScreen */}
                                <div className="flex items-start justify-between mb-3 pb-3 border-b" style={{
                                    borderColor: 'rgba(230, 223, 239, 0.1)',
                                }}>
                                    <div className="flex items-center gap-3">
                                        {/* User Avatar */}
                                        <div style={{
                                            width: '40px',
                                            height: '40px',
                                            borderRadius: '50%',
                                            background: savedPost.post.is_anonymous 
                                                ? 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)'
                                                : '#E6DFEF',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontSize: '1.2rem',
                                            lineHeight: 1,
                                            fontFamily: `'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif`,
                                        }}>
                                            {savedPost.post.is_anonymous ? (
                                                <span>🎭</span>
                                            ) : savedPost.post.user_avatar ? (
                                                <img 
                                                    src={savedPost.post.user_avatar} 
                                                    alt={savedPost.post.user_name || 'User'} 
                                                    style={{
                                                        width: '100%',
                                                        height: '100%',
                                                        objectFit: 'cover',
                                                        borderRadius: '50%',
                                                    }}
                                                />
                                            ) : (
                                                <span>👤</span>
                                            )}
                                        </div>
                                        
                                        {/* User Info */}
                                        <div>
                                            <p style={{
                                                fontSize: '0.875rem',
                                                fontWeight: 600,
                                                color: '#2D2438',
                                                marginBottom: '2px',
                                            }}>
                                                {savedPost.post.is_anonymous 
                                                    ? savedPost.post.pseudonym || i18n.post.anonymous
                                                    : savedPost.post.user_name || i18n.post.user}
                                            </p>
                                            <div className="flex items-center gap-2" style={{
                                                fontSize: '0.75rem',
                                                color: '#7A7A7A',
                                            }}>
                                                <span>{formatDate(savedPost.post.created_at)}</span>
                                                <span>•</span>
                                                <span>{getPostIcon(savedPost.post.post_type)}</span>
                                                <span>•</span>
                                                <span style={{ color: '#5D4E75', fontWeight: 500 }}>
                                                    {i18n.post.savedAt(formatDate(savedPost.saved_at))}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleUnsave(savedPost.id, savedPost.post.id);
                                        }}
                                        className="interactive p-2 rounded-lg"
                                        style={{
                                            color: '#E89B8F',
                                            background: 'rgba(232, 155, 143, 0.1)',
                                            border: 'none',
                                        }}
                                        title={i18n.post.unsaveTitle}
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>

                                {/* Post Title */}
                                {savedPost.post.title && (
                                    <h3 style={{
                                        fontFamily: 'Lora, serif',
                                        fontSize: '1rem',
                                        fontWeight: 600,
                                        color: '#2D2438',
                                        marginBottom: '8px',
                                        lineHeight: '1.4',
                                    }}>
                                        {savedPost.post.title}
                                    </h3>
                                )}

                                {/* Post Content Preview */}
                                <div
                                    style={{
                                        fontSize: '0.875rem',
                                        color: '#4A4A4A',
                                        lineHeight: '1.6',
                                        marginBottom: '12px',
                                        cursor: 'pointer',
                                    }}
                                    onClick={() => setSelectedPost(savedPost)}
                                >
                                    <MarkdownContent content={savedPost.post.content.substring(0, 300) + (savedPost.post.content.length > 300 ? '...' : '')} />
                                </div>

                                {/* Images Preview */}
                                {savedPost.post.images && savedPost.post.images.length > 0 && (
                                    <div className="mb-3 rounded-lg overflow-hidden" style={{
                                        display: 'grid',
                                        gridTemplateColumns: savedPost.post.images.length === 1 ? '1fr' : 'repeat(2, 1fr)',
                                        gap: '4px',
                                        maxHeight: '200px',
                                    }}>
                                        {savedPost.post.images.slice(0, 4).map((image, idx) => (
                                            <div
                                                key={idx}
                                                style={{
                                                    position: 'relative',
                                                    paddingBottom: '100%',
                                                    overflow: 'hidden',
                                                    borderRadius: '8px',
                                                    background: '#f0f0f0',
                                                }}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    openImageLightbox(getImageUrl(image));
                                                }}
                                            >
                                                <img
                                                    src={getImageUrl(image)}
                                                    alt={`Post image ${idx + 1}`}
                                                    onError={(e) => {
                                                        console.error(`Failed to load image: ${getImageUrl(image)}`);
                                                    }}
                                                    style={{
                                                        position: 'absolute',
                                                        top: 0,
                                                        left: 0,
                                                        width: '100%',
                                                        height: '100%',
                                                        objectFit: 'cover',
                                                        cursor: 'pointer',
                                                    }}
                                                />

                                                {savedPost.post.images!.length > 4 && idx === 3 && (
                                                    <div style={{
                                                        position: 'absolute',
                                                        top: 0,
                                                        left: 0,
                                                        width: '100%',
                                                        height: '100%',
                                                        background: 'rgba(0, 0, 0, 0.5)',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        color: '#fff',
                                                        fontSize: '1.25rem',
                                                        fontWeight: 600,
                                                    }}>
                                                        +{savedPost.post.images!.length - 4}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Mood & Tags */}
                                <div className="flex flex-wrap gap-2 mb-3">
                                    {savedPost.post.mood && (
                                        <div style={{
                                            padding: '4px 10px',
                                            borderRadius: '12px',
                                            background: MOOD_COLORS[savedPost.post.mood] || '#E6DFEF',
                                            fontSize: '0.75rem',
                                            color: '#2D2438',
                                            fontWeight: 500,
                                        }}>
                                            {savedPost.post.mood}
                                        </div>
                                    )}
                                    {savedPost.post.category && (
                                        <div style={{
                                            padding: '4px 10px',
                                            borderRadius: '12px',
                                            background: 'rgba(212, 197, 232, 0.15)',
                                            fontSize: '0.75rem',
                                            color: '#5D4E75',
                                            fontWeight: 500,
                                        }}>
                                            {savedPost.post.category}
                                        </div>
                                    )}
                                </div>

                                {/* Engagement Stats */}
                                <div
                                    className="flex items-center justify-between py-2 border-t border-b"
                                    style={{
                                        borderColor: 'rgba(230, 223, 239, 0.1)',
                                        fontSize: '0.75rem',
                                        color: '#7A7A7A',
                                        margin: '12px 0',
                                    }}
                                >
                                    <div className="flex items-center gap-3">
                                        {savedPost.post.reaction_count > 0 && (
                                            <div className="flex items-center gap-1">
                                                <div className="flex items-center -space-x-1">
                                                    <span style={{ fontSize: '0.9rem' }}>💝</span>
                                                    <span style={{ fontSize: '0.9rem' }}>🤝</span>
                                                    <span style={{ fontSize: '0.9rem' }}>🌿</span>
                                                </div>
                                                <span className="ml-1">{savedPost.post.reaction_count}</span>
                                            </div>
                                        )}
                                        {savedPost.post.comment_count > 0 && (
                                            <button
                                                onClick={() => setSelectedPost(savedPost)}
                                                style={{
                                                    background: 'transparent',
                                                    border: 'none',
                                                    cursor: 'pointer',
                                                    color: '#7A7A7A',
                                                    fontSize: '0.875rem',
                                                }}
                                            >
                                                {savedPost.post.comment_count} {i18n.post.comments}
                                            </button>
                                        )}
                                    </div>
                                    <button
                                        onClick={() => setSelectedPost(savedPost)}
                                        style={{
                                            background: 'transparent',
                                            border: 'none',
                                            cursor: 'pointer',
                                            color: '#5D4E75',
                                            fontSize: '0.75rem',
                                            fontWeight: 500,
                                        }}
                                    >
                                        {i18n.post.viewDetails}
                                    </button>
                                </div>

                                {/* Action Buttons */}
                                <div className="flex gap-1">
                                    <button
                                        className="flex-1 h-10 rounded-lg interactive transition-all flex items-center justify-center gap-2"
                                        style={{
                                            background: 'transparent',
                                            color: '#5D4E75',
                                            fontSize: '0.875rem',
                                            fontWeight: 500,
                                            border: 'none',
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.background = 'rgba(230, 223, 239, 0.15)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.background = 'transparent';
                                        }}
                                        disabled
                                    >
                                        <Heart className="w-4 h-4" />
                                        <span>{i18n.actions.like}</span>
                                    </button>

                                    <button
                                        onClick={() => setSelectedPost(savedPost)}
                                        className="flex-1 h-10 rounded-lg interactive transition-all flex items-center justify-center gap-2"
                                        style={{
                                            background: 'transparent',
                                            color: '#5D4E75',
                                            fontSize: '0.875rem',
                                            fontWeight: 500,
                                            border: 'none',
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.background = 'rgba(230, 223, 239, 0.15)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.background = 'transparent';
                                        }}
                                    >
                                        <MessageCircle className="w-4 h-4" />
                                        <span>{i18n.actions.details}</span>
                                    </button>

                                    <button
                                        className="flex-1 h-10 rounded-lg interactive transition-all flex items-center justify-center gap-2"
                                        style={{
                                            background: 'rgba(212, 197, 232, 0.15)',
                                            color: '#D4C5E8',
                                            fontSize: '0.875rem',
                                            fontWeight: 500,
                                            border: 'none',
                                        }}
                                        disabled
                                    >
                                        <Bookmark className="w-4 h-4" fill="currentColor" />
                                        <span>{i18n.post.savedBadge}</span>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Post Detail Modal - Same as CommunityFeedScreen */}
            {selectedPost && (
                <div
                    className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
                    onClick={() => setSelectedPost(null)}
                    style={{
                        overscrollBehavior: 'contain',
                        backdropFilter: 'blur(8px)',
                    }}
                >
                    <div
                        className="w-full max-w-2xl rounded-2xl overflow-hidden flex flex-col"
                        style={{
                            background: '#FFFFFF',
                            display: 'flex',
                            flexDirection: 'column',
                            maxHeight: 'min(90vh, 768px)',
                            height: '90vh',
                            boxShadow: '0 20px 60px rgba(45, 36, 56, 0.3)',
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div 
                            className="p-5 border-b flex-shrink-0 flex items-center justify-between" 
                            style={{
                                borderColor: 'rgba(212, 197, 232, 0.2)',
                                background: 'linear-gradient(to bottom, #FFFFFF, rgba(250, 248, 253, 0.8))',
                            }}
                        >
                            <div className="flex items-center gap-3">
                                <div style={{
                                    fontSize: '1.5rem',
                                    width: '44px',
                                    height: '44px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    background: 'linear-gradient(135deg, rgba(212, 197, 232, 0.15) 0%, rgba(184, 229, 232, 0.15) 100%)',
                                    borderRadius: '50%',
                                    border: '2px solid rgba(212, 197, 232, 0.2)',
                                }}>
                                    {getPostIcon(selectedPost.post.post_type)}
                                </div>
                                <div>
                                    <p style={{
                                        fontSize: '0.9375rem',
                                        color: '#2D2438',
                                        fontWeight: 600,
                                        marginBottom: '2px',
                                    }}>
                                        {selectedPost.post.is_anonymous ? (selectedPost.post.pseudonym || i18n.post.anonymous) : (selectedPost.post.user_name || i18n.post.user)}
                                    </p>
                                    <p style={{
                                        fontSize: '0.75rem',
                                        color: '#A89BB9',
                                        fontWeight: 500,
                                    }}>
                                        {formatDate(selectedPost.post.created_at)} • {i18n.modal.savedStatus(formatDate(selectedPost.saved_at))}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => handleUnsave(selectedPost.id, selectedPost.post.id)}
                                    className="interactive"
                                    style={{
                                        background: 'rgba(232, 155, 143, 0.15)',
                                        border: '1px solid rgba(232, 155, 143, 0.2)',
                                        borderRadius: '50%',
                                        width: '36px',
                                        height: '36px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease',
                                    }}
                                    title={i18n.post.unsaveTitle}
                                >
                                    <Trash2 className="w-4 h-4" style={{ color: '#E89B8F' }} />
                                </button>
                                <button
                                    onClick={() => setSelectedPost(null)}
                                    className="interactive"
                                    style={{
                                        background: 'rgba(230, 223, 239, 0.15)',
                                        border: '1px solid rgba(212, 197, 232, 0.2)',
                                        borderRadius: '50%',
                                        width: '36px',
                                        height: '36px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease',
                                    }}
                                >
                                    <X className="w-5 h-5" style={{ color: '#5D4E75' }} />
                                </button>
                            </div>
                        </div>

                        {/* Post Content */}
                        <div 
                            className="flex-1 p-6" 
                            style={{
                                overscrollBehavior: 'contain',
                                minHeight: 0,
                                background: '#FFFFFF',
                                overflowY: 'auto',
                            }}
                        >
                            {selectedPost.post.title && (
                                <h3 style={{
                                    fontFamily: 'Lora, serif',
                                    fontSize: '1.25rem',
                                    fontWeight: 600,
                                    color: '#2D2438',
                                    marginBottom: '16px',
                                    lineHeight: '1.4',
                                }}>
                                    {selectedPost.post.title}
                                </h3>
                            )}
                            <div style={{
                                fontSize: '0.9375rem',
                                color: '#4A4A4A',
                                lineHeight: '1.7',
                                marginBottom: '20px',
                            }}>
                                <MarkdownContent content={selectedPost.post.content} />
                            </div>

                            {/* Images in Modal */}
                            {selectedPost.post.images && selectedPost.post.images.length > 0 && (
                                <div className="mb-5 rounded-xl overflow-hidden" style={{
                                    display: 'grid',
                                    gridTemplateColumns: selectedPost.post.images.length === 1 ? '1fr' : selectedPost.post.images.length === 2 ? 'repeat(2, 1fr)' : 'repeat(2, 1fr)',
                                    gap: '10px',
                                    border: '1px solid rgba(212, 197, 232, 0.15)',
                                    padding: '8px',
                                    background: 'rgba(250, 248, 253, 0.5)',
                                }}>
                                    {selectedPost.post.images.map((image, idx) => (
                                        <img
                                            key={idx}
                                            src={getImageUrl(image)}
                                            alt={`Post image ${idx + 1}`}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                openImageLightbox(getImageUrl(image));
                                            }}
                                            onError={(e) => {
                                                console.error(`Failed to load image: ${getImageUrl(image)}`);
                                            }}
                                            style={{
                                                width: '100%',
                                                maxHeight: '200px',
                                                objectFit: 'cover',
                                                borderRadius: '10px',
                                                cursor: 'pointer',
                                            }}
                                        />
                                    ))}
                                </div>
                            )}

                            {/* Mood & Tags */}
                            <div className="flex flex-wrap gap-2 mb-5 pb-5 border-b" style={{
                                borderColor: 'rgba(212, 197, 232, 0.15)',
                            }}>
                                {selectedPost.post.mood && (
                                    <div style={{
                                        padding: '6px 14px',
                                        borderRadius: '14px',
                                        background: MOOD_COLORS[selectedPost.post.mood] || '#E6DFEF',
                                        fontSize: '0.8125rem',
                                        color: '#2D2438',
                                        fontWeight: 600,
                                        border: '1px solid rgba(255, 255, 255, 0.5)',
                                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
                                    }}>
                                        {selectedPost.post.mood}
                                    </div>
                                )}
                                {selectedPost.post.category && (
                                    <div style={{
                                        padding: '6px 14px',
                                        borderRadius: '14px',
                                        background: 'rgba(212, 197, 232, 0.15)',
                                        fontSize: '0.8125rem',
                                        color: '#5D4E75',
                                        fontWeight: 600,
                                        border: '1px solid rgba(255, 255, 255, 0.5)',
                                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
                                    }}>
                                        {selectedPost.post.category}
                                    </div>
                                )}
                            </div>

                            {/* Post Stats */}
                            <div className="flex items-center justify-between mb-6">
                                <div className="flex items-center gap-4">
                                    <div className="flex items-center gap-1" style={{
                                        fontSize: '0.875rem',
                                        color: '#7A7A7A',
                                    }}>
                                        <div className="flex items-center -space-x-1">
                                            <span style={{ fontSize: '1rem' }}>💝</span>
                                            <span style={{ fontSize: '1rem' }}>🤝</span>
                                            <span style={{ fontSize: '1rem' }}>🌿</span>
                                        </div>
                                        <span className="ml-1">{selectedPost.post.reaction_count}</span>
                                    </div>
                                    <div className="flex items-center gap-1" style={{
                                        fontSize: '0.875rem',
                                        color: '#7A7A7A',
                                    }}>
                                        <MessageCircle className="w-4 h-4" />
                                        <span>{selectedPost.post.comment_count}</span>
                                    </div>
                                </div>
                                <div style={{
                                    fontSize: '0.75rem',
                                    color: '#A89BB9',
                                    fontWeight: 500,
                                    padding: '4px 12px',
                                    background: 'rgba(212, 197, 232, 0.1)',
                                    borderRadius: '12px',
                                }}>
                                    📖 {i18n.post.savedBadge}
                                </div>
                            </div>

                            {/* Comments Section */}
                            {selectedPost.post.comments && selectedPost.post.comments.length > 0 && (
                                <div>
                                    <h4 style={{
                                        fontSize: '1rem',
                                        fontWeight: 600,
                                        color: '#2D2438',
                                        marginBottom: '16px',
                                        paddingBottom: '8px',
                                        borderBottom: '1px solid rgba(212, 197, 232, 0.2)',
                                    }}>
                                        {i18n.post.comment} ({selectedPost.post.comments.length})
                                    </h4>
                                    <div className="space-y-4">
                                        {selectedPost.post.comments.map((comment: any) => (
                                            <div
                                                key={comment.id}
                                                className="p-4 rounded-xl"
                                                style={{
                                                    background: 'rgba(250, 248, 253, 0.5)',
                                                    border: '1px solid rgba(212, 197, 232, 0.15)',
                                                }}
                                            >
                                                {/* Comment Header */}
                                                <div className="flex items-start gap-3 mb-2">
                                                    <div style={{
                                                        width: '32px',
                                                        height: '32px',
                                                        borderRadius: '50%',
                                                        background: comment.is_anonymous 
                                                            ? 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)'
                                                            : '#E6DFEF',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        fontSize: '1rem',
                                                        flexShrink: 0,
                                                    }}>
                                                        {comment.is_anonymous ? (
                                                            <span>🎭</span>
                                                        ) : comment.user_avatar ? (
                                                            <img 
                                                                src={comment.user_avatar} 
                                                                alt={comment.user_name || 'User'} 
                                                                style={{
                                                                    width: '100%',
                                                                    height: '100%',
                                                                    objectFit: 'cover',
                                                                    borderRadius: '50%',
                                                                }}
                                                            />
                                                        ) : (
                                                            <span>👤</span>
                                                        )}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <p style={{
                                                                fontSize: '0.8125rem',
                                                                fontWeight: 600,
                                                                color: '#2D2438',
                                                            }}>
                                                                {comment.is_anonymous 
                                                                    ? comment.pseudonym || i18n.post.anonymous
                                                                    : comment.user_name || i18n.post.user}
                                                            </p>
                                                            <span style={{
                                                                fontSize: '0.6875rem',
                                                                color: '#A89BB9',
                                                            }}>
                                                                {formatDate(comment.created_at)}
                                                            </span>
                                                        </div>
                                                        <div style={{
                                                            fontSize: '0.875rem',
                                                            color: '#4A4A4A',
                                                            lineHeight: '1.5',
                                                        }}>
                                                            <MarkdownContent content={comment.content} />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Image Lightbox Modal */}
            {selectedImage && (
                <div
                    className="fixed inset-0 bg-black/90 flex items-center justify-center z-[60] p-4"
                    onClick={() => setSelectedImage(null)}
                    style={{
                        backdropFilter: 'blur(4px)',
                    }}
                >
                    <button
                        onClick={() => setSelectedImage(null)}
                        className="absolute top-4 right-4 interactive"
                        style={{
                            background: 'rgba(255, 255, 255, 0.2)',
                            border: '1px solid rgba(255, 255, 255, 0.3)',
                            borderRadius: '50%',
                            width: '44px',
                            height: '44px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            backdropFilter: 'blur(8px)',
                        }}
                    >
                        <X className="w-6 h-6" style={{ color: '#FFFFFF' }} />
                    </button>
                    <img
                        src={selectedImage}
                        alt="Full size"
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            maxWidth: '90%',
                            maxHeight: '90%',
                            objectFit: 'contain',
                            borderRadius: '12px',
                            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)',
                        }}
                    />
                </div>
            )}

            <style>{`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(8px); }
                    to { opacity: 1; transform: translateY(0); }
                }
            `}</style>
        </div>
    );
}