import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { X } from 'lucide-react';
import { useAnalytics } from '../hooks/useAnalytics';
import { useGoogleLoginI18n } from '../hooks/useGoogleLoginI18n';

interface GoogleLoginScreenProps {
    onLoginSuccess: (userData: { name: string; email: string; avatar: string; token: string; is_admin?: boolean }) => void;
    onCancel: () => void;
}

const AUTH_TOKEN_KEY = 'auth_token';
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:6868';

declare global {
    interface Window {
        google: any;
    }
}

export function GoogleLoginScreen({ onLoginSuccess, onCancel }: GoogleLoginScreenProps) {
    const { trackEvent } = useAnalytics();
    const i18n = useGoogleLoginI18n();
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [googleReady, setGoogleReady] = useState(false);
    const [oneTapShown, setOneTapShown] = useState(false);

    useEffect(() => {
        // Load Google SDK
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);

        script.onload = () => {
            if (window.google) {
                const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

                if (!clientId || clientId === 'YOUR_GOOGLE_CLIENT_ID') {
                    setError(i18n.errors.googleClientId);
                    return;
                }

                window.google.accounts.id.initialize({
                    client_id: clientId,
                    callback: handleCredentialResponse,
                    use_fedcm_for_prompt: true, // Enable FedCM
                    auto_select: false,
                });

                setGoogleReady(true);

                // Try One Tap (may be suppressed)
                setTimeout(() => {
                    window.google.accounts.id.prompt((notification: any) => {
                        const notDisplayedReason = notification.getNotDisplayedReason?.();

                        console.log('One Tap status:', {
                            momentType: notification.getMomentType?.(),
                            notDisplayedReason,
                            skippedReason: notification.getSkippedReason?.(),
                            dismissedReason: notification.getDismissedReason?.()
                        });

                        // If One Tap was shown successfully
                        if (notification.getMomentType?.() === 'display') {
                            setOneTapShown(true);
                        }
                        // If suppressed, user will use manual button (always visible)
                    });
                }, 300);
            }
        };

        script.onerror = () => {
            setError(i18n.errors.failedToLoad);
        };

        return () => {
            if (document.head.contains(script)) {
                document.head.removeChild(script);
            }
        };
    }, [i18n.errors]);

    const handleCredentialResponse = async (response: any) => {
        setIsLoading(true);
        setError(null);
        try {
            // Decode JWT token
            const base64Url = response.credential.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(
                atob(base64)
                    .split('')
                    .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                    .join('')
            );
            const googleUserData = JSON.parse(jsonPayload);

            console.log('Google user data:', googleUserData);

            // Call backend — send the raw credential (ID token) so the server
            // can verify it cryptographically. Never trust client-decoded claims.
            const backendRes = await fetch(`${API_BASE}/api/v1/tarot-ai/auth/signin-google`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id_token: response.credential,
                    name: googleUserData.name,
                }),
            });

            if (backendRes.ok) {
                const user = await backendRes.json();
                console.log('Backend response:', user);

                // Store both token and user data
                localStorage.setItem(AUTH_TOKEN_KEY, user.access_token);
                localStorage.setItem('user_data', JSON.stringify({
                    name: user.name,
                    email: user.email,
                    avatar: googleUserData.picture || '🌸',
                    is_admin: Boolean(user.is_admin)
                }));

                trackEvent('user_login_success', {
                    email: user.email,
                    user_id: user.id
                });


                onLoginSuccess({
                    name: user.name,
                    email: user.email,
                    avatar: googleUserData.picture || '🌸',
                    token: user.access_token,
                    is_admin: Boolean(user.is_admin)
                });
            } else {
                const errorText = await backendRes.text();
                console.error('Backend error:', errorText);
                setError(i18n.errors.serverError);
            }
        } catch (error) {
            console.error('Login failed:', error);
            setError(i18n.errors.loginFailed);

            trackEvent('user_login_failed', {
                error_type: error instanceof Error ? error.message : 'unknown_error'
            });
        } finally {
            setIsLoading(false);
        }
    };

    // Manual button click - render custom Google button
    const handleManualLogin = () => {
        if (!window.google || !googleReady) {
            setError('Google SDK not ready. Please wait...');
            return;
        }

        trackEvent('google_login_manual_click', {
            timestamp: new Date().toISOString()
        });

        // Render a popup-based login button
        const container = document.getElementById('g_id_signin');
        if (container) {
            window.google.accounts.id.renderButton(container, {
                type: 'standard',
                theme: 'outline',
                size: 'large',
                text: 'continue_with',
                shape: 'rectangular',
                logo_alignment: 'left',
                width: 300
            });

            // Trigger click programmatically
            setTimeout(() => {
                const btn = container.querySelector('div[role="button"]') as HTMLElement;
                if (btn) btn.click();
            }, 100);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-6"
            style={{
                background: 'rgba(249, 245, 241, 0.98)',
                backdropFilter: 'blur(8px)'
            }}
        >
            <div className="w-full max-w-sm space-y-6 fade-in">
                {/* Header */}
                <div className="relative text-center space-y-3">
                    <button
                        onClick={onCancel}
                        className="absolute right-0 top-0 p-2 hover:bg-white rounded-full transition-colors"
                        onMouseEnter={(e) => {
                            e.currentTarget.style.background = '#F0EBF5';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'transparent';
                        }}
                    >
                        <X className="w-5 h-5" style={{ color: '#7A7A7A' }} />
                    </button>

                    <div className="inline-block mb-2">
                        <div
                            className="w-16 h-16 rounded-full flex items-center justify-center"
                            style={{ background: '#FEFDFB', boxShadow: '0 8px 24px rgba(0, 0, 0, 0.08)' }}
                        >
                            <span className="text-3xl">🔐</span>
                        </div>
                    </div>
                    <h2 style={{
                        fontFamily: 'Lora, serif',
                        color: '#4A4A4A',
                        fontSize: '1.5rem'
                    }}>
                        {i18n.header.title}
                    </h2>
                    <p className="affirmation" style={{ padding: '0 16px' }}>
                        {i18n.header.subtitle}
                    </p>
                </div>

                {/* Login Card */}
                <div
                    className="rounded-3xl p-8 space-y-6"
                    style={{
                        background: '#FEFDFB',
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)'
                    }}
                >
                    {/* Error Message */}
                    {error && (
                        <div
                            className="rounded-xl p-4"
                            style={{
                                background: '#FFE6E6',
                                border: '1px solid #FFB3B3'
                            }}
                        >
                            <p style={{
                                fontSize: '0.875rem',
                                color: '#C41E3A',
                                textAlign: 'center'
                            }}>
                                {error}
                            </p>
                        </div>
                    )}

                    {/* Loading State */}
                    {isLoading && (
                        <div className="text-center py-4">
                            <div className="breathe text-4xl mb-3">🌿</div>
                            <p style={{ color: '#7A7A7A', fontSize: '0.875rem' }}>
                                {i18n.loading.message}
                            </p>
                        </div>
                    )}

                    {/* Manual Google Login Button - ALWAYS VISIBLE */}
                    {!isLoading && (
                        <>
                            <Button
                                onClick={handleManualLogin}
                                disabled={!googleReady}
                                className="w-full h-14 rounded-xl soft-shadow transition-all"
                                style={{
                                    background: '#FFFFFF',
                                    color: '#3c4043',
                                    border: '1px solid #dadce0',
                                    fontFamily: 'Plus Jakarta Sans, sans-serif',
                                    fontWeight: 500,
                                    cursor: googleReady ? 'pointer' : 'not-allowed',
                                    opacity: googleReady ? 1 : 0.6
                                }}
                                onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
                                    if (googleReady) {
                                        e.currentTarget.style.background = '#f8f9fa';
                                        e.currentTarget.style.boxShadow = '0 1px 2px 0 rgba(60,64,67,.30), 0 1px 3px 1px rgba(60,64,67,.15)';
                                        e.currentTarget.style.borderColor = '#d2e3fc';
                                    }
                                }}
                                onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
                                    if (googleReady) {
                                        e.currentTarget.style.background = '#FFFFFF';
                                        e.currentTarget.style.boxShadow = '';
                                        e.currentTarget.style.borderColor = '#dadce0';
                                    }
                                }}
                            >
                                <div className="flex items-center justify-center gap-3">
                                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                                        <path d="M17.64 9.20443C17.64 8.56625 17.5827 7.95262 17.4764 7.36353H9V10.8449H13.8436C13.635 11.9699 13.0009 12.9231 12.0477 13.5613V15.8194H14.9564C16.6582 14.2526 17.64 11.9453 17.64 9.20443Z" fill="#4285F4" />
                                        <path d="M8.99976 18C11.4298 18 13.467 17.1941 14.9561 15.8195L12.0475 13.5613C11.2416 14.1013 10.2107 14.4204 8.99976 14.4204C6.65567 14.4204 4.67158 12.8372 3.96385 10.71H0.957031V13.0418C2.43794 15.9831 5.48158 18 8.99976 18Z" fill="#34A853" />
                                        <path d="M3.96409 10.7098C3.78409 10.1698 3.68182 9.59301 3.68182 8.99983C3.68182 8.40665 3.78409 7.82983 3.96409 7.28983V4.95801H0.957273C0.347727 6.17301 0 7.54755 0 8.99983C0 10.4521 0.347727 11.8266 0.957273 13.0416L3.96409 10.7098Z" fill="#FBBC05" />
                                        <path d="M8.99976 3.57955C10.3211 3.57955 11.5075 4.03364 12.4402 4.92545L15.0216 2.34409C13.4629 0.891818 11.4257 0 8.99976 0C5.48158 0 2.43794 2.01682 0.957031 4.95818L3.96385 7.29C4.67158 5.16273 6.65567 3.57955 8.99976 3.57955Z" fill="#EA4335" />
                                    </svg>
                                    <span>{i18n.form.button}</span>
                                </div>
                            </Button>

                            {/* Hidden container for renderButton */}
                            <div id="g_id_signin" style={{ display: 'none' }} />

                            {/* Info about One Tap */}
                            {!oneTapShown && googleReady && (
                                <div
                                    className="rounded-xl p-3"
                                    style={{ background: '#FFF9E6', border: '1px solid #FFE5B3' }}
                                >
                                    <p style={{
                                        fontSize: '0.75rem',
                                        color: '#8B7355',
                                        textAlign: 'center',
                                        lineHeight: '1.5'
                                    }}>
                                        {i18n.form.hint}
                                    </p>
                                </div>
                            )}
                        </>
                    )}

                    {/* Info Text */}
                    <div
                        className="rounded-xl p-4"
                        style={{ background: '#F9F5F1' }}
                    >
                        <p style={{
                            fontSize: '0.75rem',
                            color: '#7A7A7A',
                            lineHeight: '1.6',
                            textAlign: 'center'
                        }}>
                            {i18n.form.info}
                        </p>
                    </div>
                </div>

                {/* Cancel Button */}
                <Button
                    onClick={onCancel}
                    className="w-full h-12 rounded-xl transition-all"
                    style={{
                        background: 'transparent',
                        color: '#7A7A7A',
                        border: '1px solid rgba(122, 122, 122, 0.2)'
                    }}
                    onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
                        e.currentTarget.style.background = '#F9F5F1';
                        e.currentTarget.style.borderColor = 'rgba(122, 122, 122, 0.4)';
                        e.currentTarget.style.color = '#4A4A4A';
                        e.currentTarget.style.transform = 'translateY(-1px)';
                    }}
                    onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.borderColor = 'rgba(122, 122, 122, 0.2)';
                        e.currentTarget.style.color = '#7A7A7A';
                        e.currentTarget.style.transform = 'translateY(0)';
                    }}
                >
                    {i18n.form.cancel}
                </Button>
            </div>
        </div>
    );
}
