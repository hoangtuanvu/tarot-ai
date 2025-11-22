import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Copy, Share2, Download, Link2, CheckCircle2 } from 'lucide-react';
import { useShareDialogI18n } from '../hooks/useShareDialogI18n';

interface ShareDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    shareUrl: string;
    title?: string;
    text?: string;
}

export function ShareDialog({ open, onOpenChange, shareUrl, title = 'Trải bài Tarot', text = 'Kết quả trải bài Tarot của tôi' }: ShareDialogProps) {
    const i18n = useShareDialogI18n();
    const [copied, setCopied] = useState(false);

    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (error) {
            console.error('Failed to copy:', error);
            alert(i18n.errors.copy);
        }
    };

    const handleNativeShare = async () => {
        if (navigator.share) {
            try {
                await navigator.share({
                    title,
                    text,
                    url: shareUrl,
                });
                onOpenChange(false);
            } catch (error) {
                console.error('Share failed:', error);
            }
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="max-w-md"
                style={{
                    background: '#F9F5F1',
                    border: 'none',
                    borderRadius: '24px',
                    padding: '24px'
                }}
            >
                <DialogHeader>
                    <DialogTitle style={{
                        fontFamily: 'Cormorant Garamond, serif',
                        fontSize: '1.5rem',
                        color: '#2D2438',
                        textAlign: 'center',
                        marginBottom: '8px'
                    }}>
                        {i18n.title}
                    </DialogTitle>
                    <DialogDescription style={{
                        fontSize: '0.875rem',
                        color: '#7A7A7A',
                        textAlign: 'center'
                    }}>
                        {i18n.subtitle}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-3 mt-6">
                    {/* Copy Link Button */}
                    <button
                        onClick={handleCopyLink}
                        className="w-full rounded-xl p-4 flex items-center gap-3 transition-all interactive"
                        style={{
                            background: copied ? 'linear-gradient(135deg, #34A853 0%, #4CAF50 100%)' : 'linear-gradient(135deg, #9FD8D6 0%, #D4F1EF 100%)',
                            border: 'none',
                            cursor: 'pointer',
                            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)'
                        }}
                        onMouseEnter={(e) => {
                            if (!copied) {
                                e.currentTarget.style.transform = 'translateY(-2px)';
                                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.12)';
                            }
                        }}
                        onMouseLeave={(e) => {
                            if (!copied) {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.08)';
                            }
                        }}
                    >
                        {copied ? (
                            <CheckCircle2 className="w-5 h-5" style={{ color: '#FFF' }} />
                        ) : (
                            <Copy className="w-5 h-5" style={{ color: '#2D2438' }} />
                        )}
                        <div className="flex-1 text-left">
                            <p style={{
                                fontSize: '1rem',
                                color: copied ? '#FFF' : '#2D2438',
                                fontWeight: 600,
                                fontFamily: 'DM Sans, sans-serif'
                            }}>
                                {copied ? i18n.buttons.copy.success : i18n.buttons.copy.label}
                            </p>
                            <p style={{
                                fontSize: '0.75rem',
                                color: copied ? 'rgba(255, 255, 255, 0.8)' : '#7A7A7A',
                                marginTop: '2px'
                            }}>
                                {copied ? i18n.buttons.copy.successDesc : i18n.buttons.copy.description}
                            </p>
                        </div>
                    </button>

                    {/* Native Share Button */}
                    {navigator.share && (
                        <button
                            onClick={handleNativeShare}
                            className="w-full rounded-xl p-4 flex items-center gap-3 transition-all interactive"
                            style={{
                                background: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
                                border: 'none',
                                cursor: 'pointer',
                                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-2px)';
                                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.12)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.08)';
                            }}
                        >
                            <Share2 className="w-5 h-5" style={{ color: '#2D2438' }} />
                            <div className="flex-1 text-left">
                                <p style={{
                                    fontSize: '1rem',
                                    color: '#2D2438',
                                    fontWeight: 600,
                                    fontFamily: 'DM Sans, sans-serif'
                                }}>
                                    {i18n.buttons.share.label}
                                </p>
                                <p style={{
                                    fontSize: '0.75rem',
                                    color: '#7A7A7A',
                                    marginTop: '2px'
                                }}>
                                    {i18n.buttons.share.description}
                                </p>
                            </div>
                        </button>
                    )}

                    {/* URL Display */}
                    <div
                        className="rounded-xl p-3"
                        style={{
                            background: 'rgba(230, 223, 239, 0.15)',
                            border: '1px solid rgba(230, 223, 239, 0.3)'
                        }}
                    >
                        <div className="flex items-center gap-2 mb-2">
                            <Link2 className="w-4 h-4" style={{ color: '#7A7A7A' }} />
                            <p style={{
                                fontSize: '0.75rem',
                                color: '#7A7A7A',
                                textTransform: 'uppercase',
                                letterSpacing: '0.05em',
                                fontWeight: 600
                            }}>
                                {i18n.link.label}
                            </p>
                        </div>
                        <p style={{
                            fontSize: '0.8125rem',
                            color: '#4A4A4A',
                            wordBreak: 'break-all',
                            fontFamily: 'monospace'
                        }}>
                            {shareUrl}
                        </p>
                    </div>
                </div>

                {/* Info */}
                <p style={{
                    fontSize: '0.75rem',
                    color: '#7A7A7A',
                    textAlign: 'center',
                    marginTop: '16px',
                    fontStyle: 'italic'
                }}>
                    {i18n.link.info}
                </p>
            </DialogContent>
        </Dialog>
    );
}
