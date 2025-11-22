import React, { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Input } from './ui/input';
import { X, Eye, EyeOff, Image as ImageIcon, Loader } from 'lucide-react';
import { toast } from 'sonner';
import { ImagePlus } from 'lucide-react';
import { useCommunityI18n } from '../hooks/useCommunityI18n';

interface CreateCommunityPostModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    postType?: 'gratitude' | 'journal' | 'healing_journey';
    onSuccess?: () => void;
}

const IMAGE_CONFIG = {
    maxWidth: 800,           // Max width in pixels
    maxHeight: 600,          // Max height in pixels
    quality: 0.8,            // JPEG quality (0.1 - 1.0)
    maxFileSize: 2 * 1024 * 1024, // 2MB limit per image
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp'],
    outputFormat: 'image/jpeg' as const, // Convert all to JPEG for consistency
};


const POST_TYPES = {
    gratitude: {
        emoji: '🙏',
        title: 'Điều tôi biết ơn',
        placeholder: 'Viết những điều bạn biết ơn hôm nay...',
        defaultTags: ['biết-ơn', 'tích-cực'],
    },
    journal: {
        emoji: '💭',
        title: 'Nhật ký cảm xúc',
        placeholder: 'Ghi lại những suy nghĩ và cảm xúc của bạn...',
        defaultTags: ['nhật-ký', 'suy-ngẫm'],
    },
    healing_journey: {
        emoji: '🌿',
        title: 'Hành trình chữa lành',
        placeholder: 'Chia sẻ bài học chữa lành của bạn...',
        defaultTags: ['chữa-lành', 'hành-trình'],
    },
};

const compressImage = (file: File): Promise<{ file: File; preview: string }> => {
    return new Promise((resolve, reject) => {
        // Check file type
        if (!IMAGE_CONFIG.allowedTypes.includes(file.type)) {
            reject(new Error('Định dạng ảnh không được hỗ trợ. Vui lòng chọn JPG, PNG hoặc WebP.'));
            return;
        }

        // Check file size before processing
        if (file.size > IMAGE_CONFIG.maxFileSize * 2) {
            reject(new Error('Ảnh quá lớn. Vui lòng chọn ảnh dưới 4MB.'));
            return;
        }

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new Image();

        img.onload = () => {
            // Calculate new dimensions while maintaining aspect ratio
            let { width, height } = img;
            const maxWidth = IMAGE_CONFIG.maxWidth;
            const maxHeight = IMAGE_CONFIG.maxHeight;

            if (width > height) {
                if (width > maxWidth) {
                    height = (height * maxWidth) / width;
                    width = maxWidth;
                }
            } else {
                if (height > maxHeight) {
                    width = (width * maxHeight) / height;
                    height = maxHeight;
                }
            }

            // Ensure minimum dimensions for readability
            const minDimension = 400;
            if (width < minDimension && height < minDimension) {
                const scale = minDimension / Math.max(width, height);
                width *= scale;
                height *= scale;
            }

            // Set canvas dimensions
            canvas.width = width;
            canvas.height = height;

            // Draw and compress image
            ctx!.fillStyle = '#FFFFFF'; // White background for transparency
            ctx!.fillRect(0, 0, width, height);
            ctx!.drawImage(img, 0, 0, width, height);

            canvas.toBlob(
                (blob) => {
                    if (!blob) {
                        reject(new Error('Không thể xử lý ảnh'));
                        return;
                    }

                    // Check final file size
                    if (blob.size > IMAGE_CONFIG.maxFileSize) {
                        // Try with lower quality
                        canvas.toBlob(
                            (secondBlob) => {
                                if (!secondBlob) {
                                    reject(new Error('Không thể nén ảnh đủ nhỏ'));
                                    return;
                                }

                                const compressedFile = new File(
                                    [secondBlob],
                                    `compressed_${Date.now()}.jpg`,
                                    { type: 'image/jpeg' }
                                );

                                const preview = canvas.toDataURL('image/jpeg', 0.9);
                                resolve({ file: compressedFile, preview });
                            },
                            IMAGE_CONFIG.outputFormat,
                            0.6 // Lower quality
                        );
                        return;
                    }

                    const compressedFile = new File(
                        [blob],
                        `compressed_${Date.now()}.jpg`,
                        { type: 'image/jpeg' }
                    );

                    const preview = canvas.toDataURL('image/jpeg', 0.9);
                    resolve({ file: compressedFile, preview });
                },
                IMAGE_CONFIG.outputFormat,
                IMAGE_CONFIG.quality
            );
        };

        img.onerror = () => {
            reject(new Error('Không thể đọc file ảnh'));
        };

        img.src = URL.createObjectURL(file);
    });
};

export function CreateCommunityPostModal({
    open,
    onOpenChange,
    postType = 'gratitude',
    onSuccess,
}: CreateCommunityPostModalProps) {
    const i18n = useCommunityI18n();
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [selectedMood, setSelectedMood] = useState('Bình yên');
    const [selectedTags, setSelectedTags] = useState<string[]>(POST_TYPES[postType].defaultTags);
    const [isAnonymous, setIsAnonymous] = useState(true);
    const [tagInput, setTagInput] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [images, setImages] = useState<File[]>([]);
    const [imagePreviews, setImagePreviews] = useState<string[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [selectedImages, setSelectedImages] = useState<File[]>([]);

    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:6868';
    const AUTH_TOKEN_KEY = 'auth_token';

    const MOODS = [
        { id: 'peaceful', emoji: '😌', label: i18n.moods.peaceful },
        { id: 'hopeful', emoji: '🌟', label: i18n.moods.hopeful },
        { id: 'grateful', emoji: '🙏', label: i18n.moods.grateful },
        { id: 'reflective', emoji: '💭', label: i18n.moods.reflective },
        { id: 'strengthened', emoji: '💪', label: i18n.moods.strengthened },
        { id: 'calm', emoji: '🌿', label: i18n.moods.calm },
    ];

    // Check if user is logged in
    const isLoggedIn = !!localStorage.getItem(AUTH_TOKEN_KEY);

    const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (files.length + selectedImages.length > 4) {
            toast.error('Bạn chỉ có thể tải lên tối đa 4 ảnh');
            return;
        }

        toast.loading(i18n.messages.imageProcessing, { id: 'image-processing' });

        try {
            const processedImages = await Promise.all(
                files.map(file => compressImage(file))
            );

            const newImages = processedImages.map(({ file }) => file);
            const newPreviews = processedImages.map(({ preview }) => preview);

            setSelectedImages(prev => [...prev, ...newImages]);
            setImagePreviews(prev => [...prev, ...newPreviews]);

            const totalSize = (newImages.reduce((acc, img) => acc + img.size, 0) / 1024 / 1024).toFixed(2);
            toast.success(
                i18n.messages.imagesOptimized(files.length, parseFloat(totalSize)),
                { id: 'image-processing' }
            );
        } catch (error) {
            console.error('Error compressing images:', error);
            let errorMessage = i18n.errors.imageProcessing;
            if (error instanceof Error) {
                if (error.message.includes('format')) {
                    errorMessage = i18n.errors.imageFormat;
                } else if (error.message.includes('size')) {
                    errorMessage = i18n.errors.imageTooLarge;
                } else if (error.message.includes('read')) {
                    errorMessage = i18n.errors.imageFailed;
                }
            }
            toast.error(errorMessage, { id: 'image-processing' });
        }

        e.target.value = '';
    };

    const handleRemoveImage = (index: number) => {
        setSelectedImages(prev => prev.filter((_, i) => i !== index));
        setImagePreviews(prev => prev.filter((_, i) => i !== index));
    };

    const removeImage = (index: number) => {
        setImages(prev => prev.filter((_, i) => i !== index));
        setImagePreviews(prev => prev.filter((_, i) => i !== index));
    };

    const handleAddTag = () => {
        if (tagInput.trim() && !selectedTags.includes(tagInput.trim()) && selectedTags.length < 5) {
            setSelectedTags([...selectedTags, tagInput.trim()]);
            setTagInput('');
        }
    };

    const handleRemoveTag = (tag: string) => {
        setSelectedTags(selectedTags.filter(t => t !== tag));
    };

    const handleSubmit = async () => {
        if (!content.trim()) {
            toast.error(i18n.postComposer.contentRequired);
            return;
        }

        setSubmitting(true);
        try {
            const token = localStorage.getItem(AUTH_TOKEN_KEY);
            const headers: HeadersInit = {};
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            const formData = new FormData();
            formData.append('post_type', postType);
            if (title) formData.append('title', title);
            formData.append('content', content);
            formData.append('is_anonymous', String(isAnonymous || !isLoggedIn));
            if (selectedMood) formData.append('mood', selectedMood);
            formData.append('tags', JSON.stringify(selectedTags));

            selectedImages.forEach((image, index) => {
                formData.append('images', image);
            });

            const res = await fetch(`${API_BASE}/api/v1/tarot-ai/community/posts`, {
                method: 'POST',
                headers,
                body: formData,
            });

            if (!res.ok) throw new Error('Failed to create post');

            toast.success(i18n.post.commentSent);
            onOpenChange(false);
            setTitle('');
            setContent('');
            setSelectedMood('Bình yên');
            setSelectedTags(POST_TYPES[postType].defaultTags);
            setSelectedImages([]);
            setImagePreviews([]);
            onSuccess?.();
        } catch (e) {
            console.error('Error creating post:', e);
            toast.error(i18n.errors.postCreationFailed);
        } finally {
            setSubmitting(false);
        }
    };

    if (!open) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="max-w-md w-full rounded-3xl p-0 max-h-[90vh] flex flex-col"
                style={{
                    background: '#FFFFFF',
                    border: '1px solid rgba(230, 223, 239, 0.3)',
                }}
            >
                <DialogHeader className="pb-0 p-6 flex-shrink-0">
                    <DialogTitle style={{
                        fontFamily: 'Lora, serif',
                        fontSize: '1.25rem',
                        color: '#2D2438',
                    }}>
                        {i18n.postTypes[postType as keyof typeof i18n.postTypes].title}
                    </DialogTitle>
                </DialogHeader>

                {/* Scrollable Content Area */}
                <div className="flex-1 overflow-y-auto px-6 pb-6 scrollbar-hide" style={{
                    overflowY: 'auto',
                    maxHeight: 'calc(90vh - 120px)',
                }}>
                    <div className="space-y-4">
                        {/* Content */}
                        <div>
                            <label style={{
                                fontSize: '0.875rem',
                                color: '#5D4E75',
                                fontWeight: 500,
                                display: 'block',
                                marginBottom: '6px',
                            }}>
                                {i18n.postComposer.contentLabel}
                            </label>

                            <div
                                className="rounded-3xl p-6 relative overflow-hidden"
                                style={{
                                    background: '#FFFFFF',
                                    boxShadow: '0 12px 48px rgba(139, 122, 168, 0.12)',
                                    border: '1.5px solid rgba(184, 229, 232, 0.3)',
                                }}
                            >
                                <div className="relative">
                                    <Textarea
                                        value={content}
                                        onChange={(e) => {
                                            if (e.target.value.length <= 1000) {
                                                setContent(e.target.value);
                                            }
                                        }}
                                        placeholder={i18n.postTypes[postType as keyof typeof i18n.postTypes].placeholder}
                                        className="border-0 focus-visible:ring-0 px-0 resize-none relative z-10"
                                        style={{
                                            background: 'transparent',
                                            color: '#2D2438',
                                            lineHeight: '1.6',
                                            height: '100px',
                                            overflowY: 'auto',
                                            fontFamily: 'Plus Jakarta Sans, sans-serif',
                                            fontSize: '1rem',
                                            paddingRight: '0px',
                                        }}
                                        autoFocus
                                        rows={3}
                                    />
                                </div>


                                <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100 relative z-10">
                                    <p style={{ fontSize: '0.75rem', color: '#8B7AA8' }}>
                                        {content.length > 0 ? `${content.length}/1000 ký tự` : i18n.postComposer.characterHint}
                                    </p>
                                    <div className="flex items-center gap-2">
                                        {content.length > 20 && (
                                            <p style={{ fontSize: '0.75rem', color: '#76D1CC', fontWeight: 600 }}>
                                                {i18n.postComposer.goodLength}
                                            </p>
                                        )}
                                        {content.length > 0 && (
                                            <button
                                                onClick={() => setContent('')}
                                                className="interactive transition-all duration-300"
                                                style={{
                                                    color: '#8B7AA8',
                                                    cursor: 'pointer',
                                                    background: 'transparent',
                                                    border: 'none',
                                                    fontSize: '0.75rem',
                                                    fontWeight: 500,
                                                    padding: '2px 6px',
                                                    textDecoration: 'underline'
                                                }}
                                                onMouseEnter={(e) => {
                                                    e.currentTarget.style.color = '#5D4E75';
                                                }}
                                                onMouseLeave={(e) => {
                                                    e.currentTarget.style.color = '#8B7AA8';
                                                }}
                                                title={i18n.postComposer.clear}
                                            >
                                                {i18n.postComposer.clear}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>

                        </div>

                        {/* Mood Selection */}
                        <div>
                            <label style={{
                                fontSize: '0.875rem',
                                color: '#5D4E75',
                                fontWeight: 500,
                                display: 'block',
                                marginBottom: '8px',
                            }}>
                                {i18n.postComposer.moodLabel}
                            </label>
                            <div className="grid grid-cols-3 gap-2">
                                {MOODS.map(mood => (
                                    <button
                                        key={mood.id}
                                        onClick={() => setSelectedMood(mood.label)}
                                        className="flex flex-col items-center gap-1 p-3 rounded-lg interactive transition-all duration-200"
                                        style={{
                                            background: selectedMood === mood.label
                                                ? 'rgba(212, 197, 232, 0.3)'
                                                : 'rgba(230, 223, 239, 0.1)',
                                            border: selectedMood === mood.label
                                                ? '1px solid rgba(212, 197, 232, 0.5)'
                                                : '1px solid rgba(212, 197, 232, 0.2)',
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.transform = 'scale(1.08) translateY(-2px)';
                                            e.currentTarget.style.background = 'rgba(212, 197, 232, 0.2)';
                                            e.currentTarget.style.boxShadow = '0 4px 12px rgba(212, 197, 232, 0.15)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.transform = 'scale(1)';
                                            e.currentTarget.style.background = selectedMood === mood.label
                                                ? 'rgba(212, 197, 232, 0.3)'
                                                : 'rgba(230, 223, 239, 0.1)';
                                            e.currentTarget.style.boxShadow = 'none';
                                        }}
                                    >
                                        <span style={{
                                            fontSize: '1.5rem',
                                            transition: 'transform 0.2s ease',
                                        }}>
                                            {mood.emoji}
                                        </span>
                                        <span style={{
                                            fontSize: '0.65rem',
                                            color: '#5D4E75',
                                            textAlign: 'center',
                                            transition: 'color 0.2s ease',
                                        }}>
                                            {mood.label}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Image Upload Section */}
                        <div>
                            <label style={{
                                fontSize: '0.875rem',
                                color: '#5D4E75',
                                fontWeight: 500,
                                display: 'block',
                                marginBottom: '6px',
                            }}>
                                {i18n.postComposer.imagesLabel}
                            </label>

                            {/* File size info */}
                            <div className="mb-3 p-2 rounded-lg" style={{
                                background: 'rgba(184, 229, 232, 0.1)',
                                border: '1px solid rgba(184, 229, 232, 0.2)',
                            }}>
                                <p style={{
                                    fontSize: '0.75rem',
                                    color: '#5D4E75',
                                    margin: 0,
                                    lineHeight: '1.4',
                                }}>
                                    {i18n.postComposer.imagesInfo}
                                </p>
                            </div>

                            {/* Image Preview Grid */}
                            {imagePreviews.length > 0 && (
                                <div className="mb-3 rounded-lg overflow-hidden" style={{
                                    display: 'grid',
                                    gridTemplateColumns: imagePreviews.length === 1 ? '1fr' : 'repeat(2, 1fr)',
                                    gap: '8px',
                                }}>
                                    {imagePreviews.map((preview, idx) => (
                                        <div
                                            key={idx}
                                            style={{
                                                position: 'relative',
                                                paddingBottom: '100%',
                                                overflow: 'hidden',
                                                borderRadius: '8px',
                                                background: '#f0f0f0',
                                            }}
                                        >
                                            <img
                                                src={preview}
                                                alt={`Preview ${idx + 1}`}
                                                style={{
                                                    position: 'absolute',
                                                    top: 0,
                                                    left: 0,
                                                    width: '100%',
                                                    height: '100%',
                                                    objectFit: 'cover',
                                                }}
                                            />
                                            <button
                                                onClick={() => handleRemoveImage(idx)}
                                                style={{
                                                    position: 'absolute',
                                                    top: '4px',
                                                    right: '4px',
                                                    background: 'rgba(0, 0, 0, 0.6)',
                                                    border: 'none',
                                                    borderRadius: '50%',
                                                    width: '24px',
                                                    height: '24px',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    cursor: 'pointer',
                                                    color: '#fff',
                                                }}
                                            >
                                                <X className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Upload Button */}
                            {selectedImages.length < 4 && (
                                <>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        onChange={handleImageSelect}
                                        style={{ display: 'none' }}
                                    />
                                    <button
                                        onClick={() => fileInputRef.current?.click()}
                                        type="button"
                                        className="w-full p-4 rounded-lg border-2 border-dashed interactive transition-all"
                                        style={{
                                            borderColor: 'rgba(212, 197, 232, 0.3)',
                                            background: 'rgba(230, 223, 239, 0.05)',
                                            color: '#5D4E75',
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.borderColor = 'rgba(212, 197, 232, 0.5)';
                                            e.currentTarget.style.background = 'rgba(230, 223, 239, 0.1)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.borderColor = 'rgba(212, 197, 232, 0.3)';
                                            e.currentTarget.style.background = 'rgba(230, 223, 239, 0.05)';
                                        }}
                                    >
                                        <div className="flex flex-col items-center gap-2">
                                            <ImagePlus className="w-6 h-6" />
                                            <span style={{ fontSize: '0.875rem' }}>
                                                {i18n.postComposer.addImages(4 - selectedImages.length)}
                                            </span>
                                        </div>
                                    </button>
                                </>
                            )}
                        </div>

                        {/* Anonymity Toggle */}
                        {isLoggedIn && (
                            <div 
                                className="p-4 rounded-2xl interactive transition-all"
                                style={{
                                    background: isAnonymous 
                                        ? 'linear-gradient(135deg, rgba(230, 223, 239, 0.2) 0%, rgba(212, 197, 232, 0.15) 100%)'
                                        : 'linear-gradient(135deg, rgba(184, 229, 232, 0.15) 0%, rgba(118, 209, 204, 0.1) 100%)',
                                    border: `1px solid ${isAnonymous ? 'rgba(212, 197, 232, 0.3)' : 'rgba(184, 229, 232, 0.3)'}`,
                                    cursor: 'pointer',
                                }}
                                onClick={() => setIsAnonymous(!isAnonymous)}
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div style={{
                                            width: '48px',
                                            height: '48px',
                                            borderRadius: '14px',
                                            background: isAnonymous 
                                                ? 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)'
                                                : 'linear-gradient(135deg, #B8E5E8 0%, #76D1CC 100%)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontSize: '1.5rem',
                                            boxShadow: `0 4px 12px ${isAnonymous ? 'rgba(212, 197, 232, 0.3)' : 'rgba(118, 209, 204, 0.3)'}`,
                                            transition: 'all 0.3s ease',
                                        }}>
                                            {isAnonymous ? '🎭' : '👤'}
                                        </div>
                                        
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <p style={{
                                                    fontSize: '0.9375rem',
                                                    color: '#2D2438',
                                                    fontWeight: 600,
                                                    margin: 0,
                                                }}>
                                                    {isAnonymous ? i18n.postComposer.anonymityLabelAnonymous : i18n.postComposer.anonymityLabelPublic}
                                                </p>
                                                <div style={{
                                                    width: '6px',
                                                    height: '6px',
                                                    borderRadius: '50%',
                                                    background: isAnonymous ? '#D4C5E8' : '#76D1CC',
                                                }} />
                                            </div>
                                            <p style={{
                                                fontSize: '0.8125rem',
                                                color: '#7A7A7A',
                                                margin: '2px 0 0 0',
                                            }}>
                                                {isAnonymous ? i18n.postComposer.anonymityHintAnonymous : i18n.postComposer.anonymityHintPublic}
                                            </p>
                                        </div>
                                    </div>
                                    
                                    {/* Modern Toggle */}
                                    <div style={{
                                        width: '56px',
                                        height: '32px',
                                        borderRadius: '16px',
                                        background: isAnonymous
                                            ? 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)'
                                            : 'linear-gradient(135deg, #B8E5E8 0%, #76D1CC 100%)',
                                        position: 'relative',
                                        boxShadow: `inset 0 2px 4px rgba(0, 0, 0, 0.1)`,
                                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                    }}>
                                        <div style={{
                                            position: 'absolute',
                                            top: '3px',
                                            left: isAnonymous ? '27px' : '3px',
                                            width: '26px',
                                            height: '26px',
                                            borderRadius: '13px',
                                            background: '#FFFFFF',
                                            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
                                            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontSize: '0.75rem',
                                        }}>
                                            {isAnonymous ? '🎭' : '👤'}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Fixed Footer with Action Buttons */}
                <div className="flex-shrink-0 p-6 pt-0">
                    <div className="flex gap-2">
                        <Button
                            onClick={() => onOpenChange(false)}
                            variant="outline"
                            className="flex-1 h-12 rounded-lg"
                            style={{
                                borderColor: 'rgba(212, 197, 232, 0.2)',
                                color: '#5D4E75',
                            }}
                        >
                            {i18n.postComposer.cancel}
                        </Button>
                        <Button
                            onClick={handleSubmit}
                            disabled={!content.trim() || submitting}
                            className="flex-1 h-12 rounded-lg"
                            style={{
                                background: content.trim()
                                    ? 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)'
                                    : 'rgba(230, 223, 239, 0.3)',
                                color: content.trim() ? '#2D2438' : '#A89BB9',
                            }}
                        >
                            {submitting ? i18n.postComposer.sharing : i18n.postComposer.shareButton}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}