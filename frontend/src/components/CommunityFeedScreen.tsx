import React, { useState, useEffect, useRef } from 'react';
import { Button } from './ui/button';
import { Heart, MessageCircle, Bookmark, ThumbsUp, X } from 'lucide-react';
import { MarkdownContent } from './MarkdownContent';
import { CreateCommunityPostModal } from './CreateCommunityPostModal';
import { toast } from 'sonner';
import { useCommunityI18n } from '../hooks/useCommunityI18n';
import i18n from 'i18next';
import {
    utcToLocalDate,
    formatUTCTime,
    formatUTCDate,
    formatUTCDateTime,
    formatDateRelative,
    formatUTCToLocal
} from '../utils/timezoneUtils';

interface CommunityPost {
    id: number;
    post_type: 'gratitude' | 'journal' | 'healing_journey';
    title?: string;
    content: string;
    is_anonymous: boolean;
    user_name?: string;
    pseudonym?: string;
    category?: string;
    mood?: string;
    tags?: string[];
    images?: string[];
    reaction_count: number;
    comment_count: number;
    created_at: string;
    reactions: CommunityReaction[];
    comments: CommunityComment[];
}

interface CommunityReaction {
    id: number;
    reaction_type: string;
    is_anonymous: boolean;
    created_at: string;
}

interface CommunityComment {
    id: number;
    content: string;
    is_anonymous: boolean;
    pseudonym?: string;
    user_name?: string;
    created_at: string;
}

interface CommunityFeedScreenProps {
    onNavigate: (screen: string) => void;
}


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
const USER_DATA_KEY = 'user_data';

export function CommunityFeedScreen({ onNavigate }: CommunityFeedScreenProps) {
    const i18n = useCommunityI18n();
    const [posts, setPosts] = useState<CommunityPost[]>([]);
    const [filteredPosts, setFilteredPosts] = useState<CommunityPost[]>([]);
    const [loading, setLoading] = useState(false);
    const [activeFilter, setActiveFilter] = useState<string>('all');
    const [selectedPost, setSelectedPost] = useState<CommunityPost | null>(null);
    const [showCommentModal, setShowCommentModal] = useState(false);
    const [commentText, setCommentText] = useState('');
    const [userReactions, setUserReactions] = useState<Record<number, string>>({});
    const [userName, setUserName] = useState<string>('');
    const [showCreatePostModal, setShowCreatePostModal] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [expandedComments, setExpandedComments] = useState<Record<number, boolean>>({});
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [showReactionPicker, setShowReactionPicker] = useState<number | null>(null);
    const [showPostDetailModal, setShowPostDetailModal] = useState(false);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const feedEndRef = useRef<HTMLDivElement>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const reactionPickerRef = useRef<HTMLDivElement>(null);
    const reactionButtonRef = useRef<{ [key: number]: HTMLButtonElement | null }>({});
    const [longPressTimer, setLongPressTimer] = useState<NodeJS.Timeout | null>(null);
    const [touchStartPos, setTouchStartPos] = useState<{ x: number; y: number } | null>(null);
    const commentsEndRef = useRef<HTMLDivElement>(null);
    const commentTextareaRef = useRef<HTMLTextAreaElement>(null);

    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:6868';
    const FRONT_END = import.meta.env.VITE_FRONTEND_URL || 'http://localhost:8082';
    const AUTH_TOKEN_KEY = 'auth_token';

    const REACTION_TYPES = [
        { type: 'love', emoji: '💝', label: i18n.reactions.love },
        { type: 'support', emoji: '🤝', label: i18n.reactions.support },
        { type: 'healing', emoji: '🌿', label: i18n.reactions.healing },
        { type: 'strength', emoji: '💪', label: i18n.reactions.strength },
        { type: 'gratitude', emoji: '🙏', label: i18n.reactions.gratitude },
    ];

    // Helper function to construct full image URL
    const getImageUrl = (imagePath: string): string => {
        if (!imagePath) return '';
        if (imagePath.startsWith('http')) return imagePath;
        // Remove leading slash if present and construct full URL
        const cleanPath = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;
        return `${FRONT_END}${cleanPath}`;
    };

    useEffect(() => {
        fetchFeed(1, true);
        loadSavedPosts();
    }, [activeFilter]);

    // Infinite scroll
    useEffect(() => {
        const observer = new IntersectionObserver(
            entries => {
                if (entries[0].isIntersecting && hasMore && !isLoadingMore && !loading) {
                    setPage(prev => prev + 1);
                }
            },
            { threshold: 0.1 }
        );

        if (feedEndRef.current) {
            observer.observe(feedEndRef.current);
        }

        return () => observer.disconnect();
    }, [hasMore, isLoadingMore, loading]);

    // Load more when page changes
    useEffect(() => {
        if (page > 1) {
            fetchFeed(page, false);
        }
        loadUserNameFromStorage();
    }, [page]);

    const loadUserNameFromStorage = () => {
        try {
        const userData = localStorage.getItem(USER_DATA_KEY);
        if (userData) {
            const parsed = JSON.parse(userData);
            if (parsed.name) {
                setUserName(parsed.name);
            }
        }
        } catch (e) {
        console.error('Error loading user data:', e);
        }
    };

    const fetchFeed = async (pageNum: number, reset: boolean = true) => {
        if (pageNum === 1) {
            setLoading(true);
        } else {
            setIsLoadingMore(true);
        }

        try {
            const token = localStorage.getItem(AUTH_TOKEN_KEY);
            const headers: HeadersInit = { 'Content-Type': 'application/json' };
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            let url = `${API_BASE}/api/v1/tarot-ai/community/posts/feed?page=${pageNum}&page_size=10`;

            if (activeFilter !== 'all') {
                url += `&post_type=${activeFilter}`;
            }

            if (searchQuery) {
                url += `&search=${encodeURIComponent(searchQuery)}`;
            }

            const res = await fetch(url, { headers });
            if (!res.ok) throw new Error('Failed to fetch feed');

            const data = await res.json();
            const newPosts = data.posts || [];

            if (reset) {
                setPosts(newPosts);
                setFilteredPosts(newPosts);
                setPage(1);
            } else {
                setPosts(prev => [...prev, ...newPosts]);
                setFilteredPosts(prev => [...prev, ...newPosts]);
            }

            setHasMore(newPosts.length === 10);
        } catch (e) {
            console.error('Error fetching feed:', e);
            if (pageNum === 1) {
                toast.error('Không thể tải feed');
            }
        } finally {
            if (pageNum === 1) {
                setLoading(false);
            } else {
                setIsLoadingMore(false);
            }
        }
    };

    const handleAddReaction = async (postId: number, reactionType: string) => {
        try {
            const token = localStorage.getItem(AUTH_TOKEN_KEY);
            const headers: HeadersInit = {
                'Content-Type': 'application/json',
            };
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            // is_anonymous is False only if user has a valid token (logged in)
            const isAnonymous = !token;

            const res = await fetch(`${API_BASE}/api/v1/tarot-ai/community/posts/${postId}/reactions`, {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    reaction_type: reactionType,
                    is_anonymous: isAnonymous,
                }),
            });

            if (!res.ok) throw new Error('Failed to add reaction');

            const data = await res.json();

            // Update local state instead of refreshing entire feed
            setFilteredPosts(prev =>
                prev.map(post =>
                    post.id === postId
                        ? {
                            ...post,
                            reaction_count: data.removed
                                ? Math.max(0, post.reaction_count - 1)
                                : post.reaction_count + (data.replaced ? 0 : 1),
                        }
                        : post
                )
            );

            // Also update selected post if viewing detail modal
            if (selectedPost?.id === postId) {
                setSelectedPost(prev => {
                    if (!prev) return prev;
                    return {
                        ...prev,
                        reaction_count: data.removed
                            ? Math.max(0, prev.reaction_count - 1)
                            : prev.reaction_count + (data.replaced ? 0 : 1),
                    };
                });
            }

            // Check if reaction was removed or added/replaced
            if (data.removed === true) {
                setUserReactions(prev => {
                    const updated = { ...prev };
                    delete updated[postId];
                    return updated;
                });
                toast.success(i18n.post.reactionRemoved);
            } else if (data.replaced === true) {
                setUserReactions(prev => ({
                    ...prev,
                    [postId]: reactionType,
                }));
                toast.success(i18n.post.reactionChanged);
            } else {
                setUserReactions(prev => ({
                    ...prev,
                    [postId]: reactionType,
                }));
                toast.success(i18n.post.reactionAdded);
            }
        } catch (e) {
            console.error('Error adding reaction:', e);
            toast.error('Không thể thêm phản ứng');
        }
    };

    const handleTouchStart = (e: React.TouchEvent, postId: number) => {
        const touch = e.touches[0];
        setTouchStartPos({ x: touch.clientX, y: touch.clientY });

        const timer = setTimeout(() => {
            setShowReactionPicker(postId);
            // Optional: Haptic feedback on supported devices
            if (navigator.vibrate) {
                navigator.vibrate(50);
            }
        }, 500); // 500ms long press

        setLongPressTimer(timer);
    };

    const handleTouchEnd = (e: React.TouchEvent) => {
        if (longPressTimer) {
            clearTimeout(longPressTimer);
            setLongPressTimer(null);
        }
        setTouchStartPos(null);
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        if (!touchStartPos) return;

        const touch = e.touches[0];
        const deltaX = Math.abs(touch.clientX - touchStartPos.x);
        const deltaY = Math.abs(touch.clientY - touchStartPos.y);

        // Cancel long press if user moved finger too much
        if (deltaX > 10 || deltaY > 10) {
            if (longPressTimer) {
                clearTimeout(longPressTimer);
                setLongPressTimer(null);
            }
        }
    };

    const handleAddComment = async () => {
        if (!selectedPost || !commentText.trim()) return;

        try {
            const token = localStorage.getItem(AUTH_TOKEN_KEY);
            const headers: HeadersInit = {
                'Content-Type': 'application/json',
            };
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            // is_anonymous is False only if user has a valid token (logged in)
            const isAnonymous = !token;

            const res = await fetch(
                `${API_BASE}/api/v1/tarot-ai/community/posts/${selectedPost.id}/comments`,
                {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({
                        content: commentText,
                        is_anonymous: isAnonymous,
                    }),
                }
            );

            if (!res.ok) throw new Error('Failed to add comment');

            const newCommentData = await res.json();

            // Update local state instead of refreshing entire feed
            setSelectedPost(prev => {
                if (!prev) return prev;
                return {
                    ...prev,
                    comments: [
                        ...prev.comments,
                        {
                            id: newCommentData.id,
                            content: commentText,
                            is_anonymous: isAnonymous,
                            pseudonym: newCommentData.pseudonym || i18n.post.anonymous,
                            created_at: new Date().toISOString(),
                        }
                    ],
                    comment_count: (prev.comment_count || 0) + 1,
                };
            });

            // Also update in filtered posts
            setFilteredPosts(prev =>
                prev.map(post =>
                    post.id === selectedPost.id
                        ? {
                            ...post,
                            comments: [
                                ...post.comments,
                                {
                                    id: newCommentData.id,
                                    content: commentText,
                                    is_anonymous: isAnonymous,
                                    pseudonym: newCommentData.pseudonym || i18n.post.anonymous,
                                    created_at: new Date().toISOString(),
                                }
                            ],
                            comment_count: (post.comment_count || 0) + 1,
                        }
                        : post
                )
            );

            setCommentText('');
            
            if (commentTextareaRef.current) {
                commentTextareaRef.current.style.height = '48px';
            }
            
            toast.success(i18n.post.commentSent);

            // Scroll to newest comment
            setTimeout(() => {
                commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
            }, 100);
        } catch (e) {
            console.error('Error adding comment:', e);
            toast.error('Không thể thêm bình luận');
        }
    };

    const getPostIcon = (type: string) => {
        switch (type) {
            case 'gratitude':
                return '🙏';
            case 'journal':
                return '💭';
            case 'healing_journey':
                return '🌿';
            default:
                return '✨';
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

    const getVisibleComments = (post: CommunityPost) => {
        const isExpanded = expandedComments[post.id];
        if (isExpanded) return post.comments;
        return post.comments.slice(0, 2);
    };

    const hasMoreComments = (post: CommunityPost) => {
        return post.comments.length > 2 && !expandedComments[post.id];
    };

    // Close reaction picker when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                reactionPickerRef.current &&
                !reactionPickerRef.current.contains(event.target as Node) &&
                !Object.values(reactionButtonRef.current).some(
                    ref => ref?.contains(event.target as Node)
                )
            ) {
                setShowReactionPicker(null);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleReactionClick = async (postId: number, reactionType: string) => {
        await handleAddReaction(postId, reactionType);
        setShowReactionPicker(null);
    };

    const getUserReactionEmoji = (postId: number) => {
        const reactionType = userReactions[postId];
        const reaction = REACTION_TYPES.find(r => r.type === reactionType);
        return reaction?.emoji || null;
    };

    const openPostDetail = (post: CommunityPost) => {
        setSelectedPost(post);
        setShowPostDetailModal(true);
        setCommentText(''); // Reset comment text when opening modal
    };

    const openImageLightbox = (imagePath: string) => {
        setSelectedImage(imagePath);
    };

    const handleCommentTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setCommentText(e.target.value);
        // Auto-resize textarea
        e.target.style.height = 'auto';
        e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
    };

    const [savedPosts, setSavedPosts] = useState<Set<number>>(new Set());

    const loadSavedPosts = async () => {
        try {
            const token = localStorage.getItem(AUTH_TOKEN_KEY);
            if (!token) return;

            const res = await fetch(`${API_BASE}/api/v1/tarot-ai/community/posts/saved?page=1&page_size=100`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (!res.ok) return;

            const data = await res.json();
            const savedPostIds = data.saved_posts.map((sp: any) => sp.post.id);
            setSavedPosts(new Set(savedPostIds));
            localStorage.setItem('saved_posts', JSON.stringify(savedPostIds));
        } catch (e) {
            console.error('Error loading saved posts:', e);
        }
    };

    const handleToggleSave = async (postId: number) => {
        const token = localStorage.getItem(AUTH_TOKEN_KEY);
    
        if (!token) {
            toast.error(i18n.post.saveLoginRequired);
            return;
        }

        const isSaved = savedPosts.has(postId);
        const newSavedPosts = new Set(savedPosts);

        try {
            const res = await fetch(`${API_BASE}/api/v1/tarot-ai/community/posts/${postId}/save`, {
                method: isSaved ? 'DELETE' : 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });

            if (!res.ok) throw new Error('Failed to save/unsave post');

            if (isSaved) {
                newSavedPosts.delete(postId);
                toast.success(i18n.post.unsaveSuccess);
            } else {
                newSavedPosts.add(postId);
                toast.success(i18n.post.saveSuccess);
            }

            setSavedPosts(newSavedPosts);
            localStorage.setItem('saved_posts', JSON.stringify(Array.from(newSavedPosts)));
        } catch (e) {
            console.error('Error saving/unsaving post:', e);
            toast.error('Không thể lưu bài viết');
        }
    };

    return (
        <div className="flex-1 px-6 pt-8 pb-24 overflow-y-auto">
            {/* Header with Search */}
            <div className="space-y-8 fade-in">
                <div className="text-center space-y-2">
                    <h2 style={{ fontFamily: 'Lora, serif', color: '#747474', fontSize: '1.5rem', fontWeight: 400 }}>
                        {i18n.header.title}
                    </h2>
                    <p className="affirmation">
                        {i18n.header.subtitle}
                    </p>
                </div>

                {/* Post Composer - Modern Glassmorphism */}
                <div className="pt-4 pb-2 mb-0 space-y-3">
                    <div
                        className="rounded-3xl p-6 cursor-pointer interactive relative overflow-hidden"
                        onClick={() => setShowCreatePostModal(true)}
                        style={{
                            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(250, 248, 253, 0.85) 100%)',
                            border: '1px solid rgba(212, 197, 232, 0.2)',
                            boxShadow: '0 8px 32px rgba(212, 197, 232, 0.18)',
                            backdropFilter: 'blur(10px)',
                            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'translateY(-4px)';
                            e.currentTarget.style.boxShadow = '0 16px 48px rgba(212, 197, 232, 0.25)';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'translateY(0)';
                            e.currentTarget.style.boxShadow = '0 8px 32px rgba(212, 197, 232, 0.18)';
                        }}
                    >
                        {/* Gradient orb background */}
                        <div style={{
                            position: 'absolute',
                            top: '-50%',
                            right: '-20%',
                            width: '200px',
                            height: '200px',
                            background: 'radial-gradient(circle, rgba(212, 197, 232, 0.15) 0%, transparent 70%)',
                            borderRadius: '50%',
                            pointerEvents: 'none',
                        }} />
                        
                        <div className="flex items-center gap-4 relative z-10">
                            <div style={{
                                width: '52px',
                                height: '52px',
                                borderRadius: '16px',
                                background: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '1.75rem',
                                flexShrink: 0,
                                boxShadow: '0 4px 16px rgba(212, 197, 232, 0.4)',
                            }}>
                                ✨
                            </div>
                            
                            <div className="flex-1">
                                <div 
                                    className="rounded-2xl px-5 py-4"
                                    style={{
                                        background: 'rgba(255, 255, 255, 0.6)',
                                        border: '1px solid rgba(212, 197, 232, 0.15)',
                                    }}
                                >
                                    <p style={{
                                        fontSize: '1rem',
                                        color: '#7A6B8F',
                                        fontWeight: 500,
                                        margin: 0,
                                    }}>
                                        {i18n.composer.placeholder}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Quick Actions Row */}
                    {savedPosts.size > 0 && (
                        <div className="flex gap-3">
                            <button
                                onClick={() => onNavigate('saved-posts')}
                                className="flex-1 text-left px-4 py-3 rounded-2xl interactive transition-all"
                                style={{
                                    background: 'rgba(255, 255, 255, 0.7)',
                                    border: '1px solid rgba(212, 197, 232, 0.25)',
                                }}
                            >
                                <div className="flex items-center gap-3">
                                    <Bookmark className="w-4 h-4" style={{ color: '#5D4E75' }} />
                                    <div>
                                        <p style={{ fontSize: '0.875rem', color: '#4A4A4A', fontWeight: 500 }}>
                                            {i18n.saved_posts.title} ({savedPosts.size})
                                        </p>
                                        <p style={{ fontSize: '0.75rem', color: '#7A7A7A' }}>
                                            {i18n.saved_posts.subtitle}
                                        </p>
                                    </div>
                                </div>
                            </button>
                            
                            {/* You could add more quick actions here like "My Posts", "Following", etc. */}
                        </div>
                    )}
                </div>

                {/* Feed Posts */}
                <div className="flex-1 pb-2 pt-2 pr-0 space-y-3" ref={scrollContainerRef}>
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <div className="text-center space-y-3">
                                <div className="text-4xl">✨</div>
                                <p style={{ color: '#7A7A7A' }}>{i18n.post.loading}</p>
                            </div>
                        </div>
                    ) : filteredPosts.length === 0 ? (
                        <div className="flex items-center justify-center py-12">
                            <div className="text-center space-y-3">
                                <div className="text-5xl">🌱</div>
                                <p style={{ color: '#7A7A7A' }}>{i18n.emptyState.title}</p>
                                <p style={{ fontSize: '0.875rem', color: '#A89BB9' }}>
                                    {i18n.emptyState.subtitle}
                                </p>
                                <Button
                                    onClick={() => setShowCreatePostModal(true)}
                                    style={{
                                        background: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
                                        color: '#2D2438',
                                        marginTop: '8px',
                                    }}
                                >
                                    {i18n.emptyState.button}
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <>
                            {filteredPosts.map((post, idx) => (
                                <div
                                    key={post.id}
                                    className="rounded-3xl overflow-hidden"
                                    style={{
                                        background: 'rgba(255, 255, 255, 0.95)',
                                        border: '1px solid rgba(230, 223, 239, 0.2)',
                                        animation: `fadeIn 0.3s ease-out ${idx * 0.05}s both`,
                                        boxShadow: '0 4px 20px rgba(212, 197, 232, 0.08)',
                                        transition: 'all 0.2s ease',
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.transform = 'translateY(-2px)';
                                        e.currentTarget.style.boxShadow = '0 8px 32px rgba(212, 197, 232, 0.12)';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.transform = 'translateY(0)';
                                        e.currentTarget.style.boxShadow = '0 4px 20px rgba(212, 197, 232, 0.08)';
                                    }}
                                >
                                    {/* Modern Post Header */}
                                    <div className="flex items-center justify-between p-5 pb-4">
                                        <div className="flex items-center gap-3">
                                            <div style={{
                                                width: '42px',
                                                height: '42px',
                                                borderRadius: '14px',
                                                background: post.is_anonymous 
                                                    ? 'linear-gradient(135deg, #E6DFEF 0%, #F0EBF5 100%)'
                                                    : 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontSize: '1.125rem',
                                                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
                                            }}>
                                                {post.is_anonymous ? '🎭' : '👤'}
                                            </div>
                                            
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <p style={{
                                                        fontSize: '0.875rem',
                                                        fontWeight: 600,
                                                        color: '#2D2438',
                                                        margin: 0,
                                                    }}>
                                                        {post.is_anonymous ? (post.pseudonym || i18n.post.anonymous) : (post.user_name || 'Người dùng')}
                                                    </p>
                                                </div>
                                                
                                                <div className="flex items-center gap-2 mt-0.5">
                                                    <span style={{ fontSize: '0.75rem', color: '#B8A9C9' }}>
                                                        {formatDate(post.created_at)}
                                                    </span>
                                                    <span style={{ fontSize: '0.75rem', color: '#B8A9C9' }}>•</span>
                                                    <span style={{ fontSize: '0.875rem' }}>{getPostIcon(post.post_type)}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Clean Content */}
                                    <div className="px-5 pb-4">
                                        {post.title && (
                                            <h3 style={{
                                                fontSize: '1.0625rem',
                                                fontWeight: 600,
                                                color: '#2D2438',
                                                marginBottom: '10px',
                                                lineHeight: '1.4',
                                                fontFamily: 'Lora, serif',
                                            }}>
                                                {post.title}
                                            </h3>
                                        )}

                                        <div
                                            style={{
                                                fontSize: '0.9375rem',
                                                color: '#4A4A4A',
                                                lineHeight: '1.65',
                                                marginBottom: '14px',
                                                cursor: 'pointer',
                                            }}
                                            onClick={() => openPostDetail(post)}
                                        >
                                            <MarkdownContent content={post.content.substring(0, 200) + (post.content.length > 200 ? '...' : '')} />
                                        </div>

                                        {/* Images Display */}
                                        {post.images && post.images.length > 0 && (
                                            <div className="mb-3 rounded-lg overflow-hidden" style={{
                                                display: 'grid',
                                                gridTemplateColumns: post.images.length === 1 ? '1fr' : 'repeat(2, 1fr)',
                                                // gap: '4px',
                                            }}>
                                                {post.images.slice(0, 4).map((image, idx) => (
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

                                                        {post.images.length > 4 && idx === 3 && (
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
                                                                +{post.images.length - 4}
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {/* Mood & Tags */}
                                        <div className="flex flex-wrap gap-2 mb-3">
                                            {post.mood && (
                                                <div style={{
                                                    padding: '4px 10px',
                                                    borderRadius: '12px',
                                                    background: MOOD_COLORS[post.mood] || '#E6DFEF',
                                                    fontSize: '0.75rem',
                                                    color: '#2D2438',
                                                    fontWeight: 500,
                                                }}>
                                                    {post.mood}
                                                </div>
                                            )}
                                        </div>

                                        {/* Engagement Stats Bar */}
                                        <div
                                            className="flex items-center justify-between py-2 border-t border-b"
                                            style={{
                                                borderColor: 'rgba(230, 223, 239, 0.1)',
                                                fontSize: '0.75rem',
                                                color: '#7A7A7A',
                                                margin: '12px 0',
                                            }}
                                        >
                                            <div className="flex items-center gap-1">
                                                {post.reaction_count > 0 && (
                                                    <>
                                                        <div className="flex items-center -space-x-1">
                                                            <span style={{ fontSize: '0.9rem' }}>💝</span>
                                                            <span style={{ fontSize: '0.9rem' }}>🤝</span>
                                                            <span style={{ fontSize: '0.9rem' }}>🌿</span>
                                                        </div>
                                                        <span className="ml-1">{post.reaction_count}</span>
                                                    </>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-3">
                                                {post.comment_count > 0 && (
                                                    <button
                                                        onClick={() => openPostDetail(post)}
                                                        style={{
                                                            background: 'transparent',
                                                            border: 'none',
                                                            cursor: 'pointer',
                                                            color: '#7A7A7A',
                                                            fontSize: '0.875rem',
                                                        }}
                                                    >
                                                        {post.comment_count} {i18n.post.comments}
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        {/* Action Buttons (Facebook-style) */}
                                        <div className="flex gap-1">
                                            {/* Like Button with Reaction Picker */}
                                            <div className="flex-1 relative">
                                                <div
                                                    onMouseEnter={() => { if (window.innerWidth > 768) setShowReactionPicker(post.id); }}
                                                    onMouseLeave={() => { if (window.innerWidth > 768) setShowReactionPicker(null); }}
                                                    className="relative"
                                                >
                                                    <button
                                                        ref={el => reactionButtonRef.current[post.id] = el}
                                                        onClick={() => {
                                                            if (userReactions[post.id]) {
                                                                // If already reacted with same type, remove it
                                                                handleReactionClick(post.id, userReactions[post.id]);
                                                            } else {
                                                                // Otherwise add love reaction
                                                                handleReactionClick(post.id, 'love');
                                                            }
                                                        }}
                                                        onTouchStart={(e) => handleTouchStart(e, post.id)}
                                                        onTouchEnd={handleTouchEnd}
                                                        onTouchMove={handleTouchMove}
                                                        className="w-full h-10 rounded-lg interactive transition-all flex items-center justify-center gap-2"
                                                        style={{
                                                            background: userReactions[post.id] ? 'rgba(212, 197, 232, 0.15)' : 'transparent',
                                                            color: userReactions[post.id] ? '#D4C5E8' : '#5D4E75',
                                                            fontSize: '0.875rem',
                                                            fontWeight: 500,
                                                            border: 'none',
                                                        }}
                                                        onMouseOver={(e) => {
                                                            e.currentTarget.style.background = userReactions[post.id]
                                                                ? 'rgba(212, 197, 232, 0.25)'
                                                                : 'rgba(230, 223, 239, 0.15)';
                                                        }}
                                                        onMouseOut={(e) => {
                                                            e.currentTarget.style.background = userReactions[post.id]
                                                                ? 'rgba(212, 197, 232, 0.15)'
                                                                : 'transparent';
                                                        }}
                                                    >
                                                        {getUserReactionEmoji(post.id) ? (
                                                            <span style={{ fontSize: '1.1rem' }}>{getUserReactionEmoji(post.id)}</span>
                                                        ) : (
                                                            <span style={{ fontSize: '1.1rem' }}>💝</span>
                                                        )}
                                                        <span>
                                                            {userReactions[post.id]
                                                                ? i18n.reactions[userReactions[post.id] as keyof typeof i18n.reactions]
                                                                : i18n.actions.like
                                                            }
                                                        </span>
                                                    </button>

                                                    {/* Reaction Picker - now positioned centered above the button and inside the same container */}
                                                    {showReactionPicker === post.id && (
                                                        <div
                                                            ref={reactionPickerRef}
                                                            className="absolute bottom-full left-1/2 -translate-x-1/2 rounded-full px-3 py-2 soft-shadow z-50"
                                                            style={{ position: 'absolute', bottom: '100%', left: '100%',  background: '#FFFFFF', borderRadius: '50px', padding: '8px 12px', boxShadow: '0 -8px 32px rgba(0, 0, 0, 0.2)', border: '1px solid rgba(230, 223, 239, 0.4)', zIndex: 1000, whiteSpace: 'nowrap', }}
                                                        >
                                                            <div className="flex gap-2">
                                                                {REACTION_TYPES.map(({ type, emoji, label }) => (
                                                                    <button
                                                                        key={type}
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            handleReactionClick(post.id, type);
                                                                            setShowReactionPicker(null);
                                                                        }}
                                                                        onTouchEnd={(e) => {
                                                                            e.stopPropagation();
                                                                            handleReactionClick(post.id, type);
                                                                            setShowReactionPicker(null);
                                                                        }}
                                                                        className="w-10 h-10 rounded-full interactive transition-all flex items-center justify-center"
                                                                        style={{
                                                                            fontSize: '1.5rem',
                                                                            background: 'transparent',
                                                                            border: 'none',
                                                                            cursor: 'pointer',
                                                                            position: 'relative',
                                                                        }}
                                                                        title={label}
                                                                        onMouseEnter={(e) => {
                                                                            e.currentTarget.style.transform = 'scale(1.4) translateY(-4px)';
                                                                        }}
                                                                        onMouseLeave={(e) => {
                                                                            e.currentTarget.style.transform = 'scale(1)';
                                                                        }}
                                                                    >
                                                                        {emoji}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>


                                            {/* Comment Button */}
                                            <button
                                                onClick={() => openPostDetail(post)}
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
                                                <span>{i18n.actions.comment}</span>
                                            </button>

                                            {/* Save/Bookmark Button */}
                                            <button
                                                onClick={() => handleToggleSave(post.id)}
                                                className="flex-1 h-10 rounded-lg interactive transition-all flex items-center justify-center gap-2"
                                                style={{
                                                    background: savedPosts.has(post.id) ? 'rgba(212, 197, 232, 0.15)' : 'transparent',
                                                    color: savedPosts.has(post.id) ? '#D4C5E8' : '#5D4E75',
                                                    fontSize: '0.875rem',
                                                    fontWeight: 500,
                                                    border: 'none',
                                                }}
                                                onMouseEnter={(e) => {
                                                    e.currentTarget.style.background = savedPosts.has(post.id)
                                                        ? 'rgba(212, 197, 232, 0.25)'
                                                        : 'rgba(230, 223, 239, 0.15)';
                                                }}
                                                onMouseLeave={(e) => {
                                                    e.currentTarget.style.background = savedPosts.has(post.id)
                                                        ? 'rgba(212, 197, 232, 0.15)'
                                                        : 'transparent';
                                                }}
                                            >
                                                <Bookmark 
                                                    className="w-4 h-4" 
                                                    fill={savedPosts.has(post.id) ? 'currentColor' : 'none'}
                                                />
                                                <span>{savedPosts.has(post.id) ? i18n.actions.saved : i18n.actions.save}</span>
                                            </button>
                                        </div>
                                    </div>
                                    </div>
                            ))}

                            {/* Load More Indicator */}
                            {isLoadingMore && (
                                <div className="flex items-center justify-center py-6">
                                    <div className="text-center">
                                        <div className="text-2xl animate-bounce mb-2">✨</div>
                                        <p style={{ fontSize: '0.875rem', color: '#7A7A7A' }}>
                                            {i18n.post.loadingMore}
                                        </p>
                                    </div>
                                </div>
                            )}

                            <div ref={feedEndRef} style={{ height: '20px' }} />
                        </>
                        
                    )}
                </div>
            </div>

            {/* Post Detail Modal (Facebook-style) */}
            {showPostDetailModal && selectedPost && (
                <div
                    className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
                    onClick={() => setShowPostDetailModal(false)}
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
                        {/* Modal Header - Fixed */}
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
                                    {selectedPost.is_anonymous ? '🎭' : '👤'}
                                </div>
                                <div>
                                    <p style={{
                                        fontSize: '0.9375rem',
                                        color: '#2D2438',
                                        fontWeight: 600,
                                        marginBottom: '2px',
                                    }}>
                                        {selectedPost.is_anonymous ? (selectedPost.pseudonym || i18n.post.anonymous) : (selectedPost.user_name || 'Người dùng')}
                                    </p>
                                    <p style={{
                                        fontSize: '0.75rem',
                                        color: '#A89BB9',
                                        fontWeight: 500,
                                    }}>
                                        {formatDate(selectedPost.created_at)}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowPostDetailModal(false)}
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
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.background = 'rgba(212, 197, 232, 0.25)';
                                    e.currentTarget.style.transform = 'scale(1.05)';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.background = 'rgba(230, 223, 239, 0.15)';
                                    e.currentTarget.style.transform = 'scale(1)';
                                }}
                            >
                                <X className="w-5 h-5" style={{ color: '#5D4E75' }} />
                            </button>
                        </div>

                        {/* Post Content - Scrollable */}
                        <div 
                            className="flex-1 p-6" 
                            style={{
                                overscrollBehavior: 'contain',
                                minHeight: 0,
                                background: '#FFFFFF',
                                overflowY: 'auto',
                            }}
                        >
                            {selectedPost.title && (
                                <h3 style={{
                                    fontFamily: 'Lora, serif',
                                    fontSize: '1.25rem',
                                    fontWeight: 600,
                                    color: '#2D2438',
                                    marginBottom: '16px',
                                    lineHeight: '1.4',
                                }}>
                                    {selectedPost.title}
                                </h3>
                            )}
                            <div style={{
                                fontSize: '0.9375rem',
                                color: '#4A4A4A',
                                lineHeight: '1.7',
                                marginBottom: '20px',
                            }}>
                                <MarkdownContent content={selectedPost.content} />
                            </div>

                            {/* Images in Modal */}
                            {selectedPost.images && selectedPost.images.length > 0 && (
                                <div className="mb-5 rounded-xl overflow-hidden" style={{
                                    display: 'grid',
                                    gridTemplateColumns: selectedPost.images.length === 1 ? '1fr' : selectedPost.images.length === 2 ? 'repeat(2, 1fr)' : 'repeat(2, 1fr)',
                                    gap: '10px',
                                    border: '1px solid rgba(212, 197, 232, 0.15)',
                                    padding: '8px',
                                    background: 'rgba(250, 248, 253, 0.5)',
                                }}>
                                    {selectedPost.images.map((image, idx) => (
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
                                {selectedPost.mood && (
                                    <div style={{
                                        padding: '6px 14px',
                                        borderRadius: '14px',
                                        background: MOOD_COLORS[selectedPost.mood] || '#E6DFEF',
                                        fontSize: '0.8125rem',
                                        color: '#2D2438',
                                        fontWeight: 600,
                                        border: '1px solid rgba(255, 255, 255, 0.5)',
                                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
                                    }}>
                                        {selectedPost.mood}
                                    </div>
                                )}
                            </div>

                            {/* Comments Header */}
                            <div>
                                <div 
                                    className="flex items-center justify-between mb-4 pb-3 border-b"
                                    style={{ 
                                        borderColor: 'rgba(212, 197, 232, 0.2)',
                                    }}
                                >
                                    <p style={{
                                        fontSize: '0.9375rem',
                                        fontWeight: 700,
                                        color: '#2D2438',
                                        letterSpacing: '-0.01em',
                                    }}>
                                        {i18n.modal.commentsTitle} ({selectedPost.comments?.length || 0})
                                    </p>
                                </div>
                                
                                {/* Comments List - Scrollable */}
                                <div className="space-y-4 pb-4">
                                    {selectedPost.comments?.map((comment, idx) => (
                                        <div
                                            key={idx}
                                            className="flex gap-3"
                                            style={{
                                                animation: `fadeIn 0.3s ease-out ${idx * 0.05}s both`,
                                            }}
                                        >
                                            {/* Comment Avatar */}
                                            <div style={{
                                                width: '36px',
                                                height: '36px',
                                                borderRadius: '50%',
                                                background: comment.is_anonymous
                                                    ? 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)'
                                                    : 'linear-gradient(135deg, #E6DFEF 0%, #F0EBF5 100%)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontSize: '1.2rem',
                                                lineHeight: 1,
                                                fontFamily: `'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif`,
                                            }}>
                                                {comment.is_anonymous ? '✨' : '👤'}
                                            </div>
                                            
                                            {/* Comment Bubble */}
                                            <div className="flex-1 min-w-0">
                                                <div 
                                                    className="rounded-2xl px-4 py-3"
                                                    style={{
                                                        background: 'rgba(250, 248, 253, 0.8)',
                                                        border: '1px solid rgba(212, 197, 232, 0.15)',
                                                    }}
                                                >
                                                    <div className="flex items-center justify-between mb-1">
                                                        <p style={{
                                                            fontSize: '0.8125rem',
                                                            fontWeight: 700,
                                                            color: '#2D2438',
                                                        }}>
                                                            {comment.is_anonymous ? (comment.pseudonym || i18n.post.anonymous) : (comment.user_name || userName || 'Người dùng')}
                                                        </p>
                                                        <p style={{
                                                            fontSize: '0.6875rem',
                                                            color: '#A89BB9',
                                                            fontWeight: 500,
                                                        }}>
                                                            {formatDate(comment.created_at)}
                                                        </p>
                                                    </div>
                                                    <p style={{
                                                        fontSize: '0.875rem',
                                                        color: '#4A4A4A',
                                                        lineHeight: '1.6',
                                                        wordBreak: 'break-word',
                                                    }}>
                                                        {comment.content}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    {/* Scroll anchor for newest comment */}
                                    <div ref={commentsEndRef} />
                                </div>
                            </div>
                        </div>

                        {/* Add Comment - Fixed at bottom */}
                        <div 
                            className="flex-shrink-0 p-5 border-t" 
                            style={{
                                borderColor: 'rgba(212, 197, 232, 0.2)',
                                background: 'linear-gradient(to top, #FFFFFF, rgba(250, 248, 253, 0.8))',
                                boxShadow: '0 -4px 16px rgba(0, 0, 0, 0.04)',
                            }}
                        >
                            <div className="flex gap-3 items-end">
                                <div style={{
                                    width: '36px',
                                    height: '36px',
                                    borderRadius: '50%',
                                    background: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '0.9375rem',
                                    flexShrink: 0,
                                    border: '2px solid rgba(255, 255, 255, 0.8)',
                                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
                                }}>
                                    ✨
                                </div>
                                <textarea
                                    ref={commentTextareaRef}
                                    value={commentText}
                                    onChange={handleCommentTextChange}
                                    onKeyPress={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey && commentText.trim()) {
                                            e.preventDefault();
                                            handleAddComment();
                                        }
                                    }}
                                    placeholder={i18n.modal.writeComment}
                                    className="flex-1 rounded-3xl px-5 py-3 border outline-none transition-all resize-none"
                                    style={{
                                        borderColor: 'rgba(212, 197, 232, 0.25)',
                                        background: 'rgba(250, 248, 253, 0.6)',
                                        fontSize: '1rem',
                                        color: '#2D2438',
                                        lineHeight: '1.4',
                                        minHeight: '48px',
                                        maxHeight: '120px',
                                        overflowY: 'auto',
                                    }}
                                    onFocus={(e) => {
                                        e.currentTarget.style.borderColor = 'rgba(212, 197, 232, 0.5)';
                                        e.currentTarget.style.background = '#FFFFFF';
                                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(212, 197, 232, 0.1)';
                                    }}
                                    onBlur={(e) => {
                                        e.currentTarget.style.borderColor = 'rgba(212, 197, 232, 0.25)';
                                        e.currentTarget.style.background = 'rgba(250, 248, 253, 0.6)';
                                        e.currentTarget.style.boxShadow = 'none';
                                    }}
                                    rows={1}
                                    autoFocus
                                />
                                {commentText.trim() && (
                                    <button
                                        onClick={handleAddComment}
                                        className="interactive"
                                        style={{
                                            background: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
                                            border: 'none',
                                            borderRadius: '50%',
                                            width: '40px',
                                            height: '40px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            cursor: 'pointer',
                                            fontSize: '1.25rem',
                                            flexShrink: 0,
                                            color: '#2D2438',
                                            fontWeight: 600,
                                            boxShadow: '0 4px 12px rgba(212, 197, 232, 0.4)',
                                            transition: 'all 0.2s ease',
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.transform = 'scale(1.05)';
                                            e.currentTarget.style.boxShadow = '0 6px 16px rgba(212, 197, 232, 0.5)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.transform = 'scale(1)';
                                            e.currentTarget.style.boxShadow = '0 4px 12px rgba(212, 197, 232, 0.4)';
                                        }}
                                    >
                                        →
                                    </button>
                                )}
                            </div>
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

            {/* Create Post Modal */}
            <CreateCommunityPostModal
                open={showCreatePostModal}
                onOpenChange={setShowCreatePostModal}
                onSuccess={() => {
                    setShowCreatePostModal(false);
                    setPage(1);
                    fetchFeed(1, true);
                }}
            />

            <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
        </div>
    );
}