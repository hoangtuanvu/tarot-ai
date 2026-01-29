import React, { useState, useEffect } from 'react';
import { AccountMenu } from './AccountMenu';
import { useAuth } from '../hooks/useAuth';
import { GoogleLoginScreen } from './GoogleLoginScreen';
import { FeedbackDialog } from './FeedbackDialog';
import { useTranslation } from 'react-i18next';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';
import { Sparkles, Edit3, BookOpen, ChevronDown, Copy, Heart, Users, Calendar, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '../services/api';
import { MarkdownContent } from './MarkdownContent';
import { useNumerologyI18n } from '../hooks/useNumerologyI18n';
import { personalDayContent, personalMonthContent, personalYearContent } from '../utils/personalCycleContent';
import { 
relationshipTypes, 
getRelationshipTypes,
getRelationshipStyling, 
getScoreVerdict, 
getScoreNarrative, 
getEmotionalClosure,
calculateCompatibility,
type RelationType 
} from '../utils/relationshipStyling';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { ShareDialog } from './ShareDialog';

const STORAGE_KEY = 'numerology_profile_local';
const AUTH_TOKEN_KEY = 'auth_token';
const USER_DATA_KEY = 'user_data';

interface NumerologyScreenProps {
onNavigate: (screen: string, params?: any) => void;
}

interface NumerologyProfile {
id: number;
full_name: string;
birth_date: string;
life_path_number: number;
destiny_number: number;
soul_number: number;
personality_number: number;
created_at: string;
updated_at: string;
}

interface DailyReading {
id: number;
reading_date: string;
personal_day_number: number;
personal_month_number: number;
personal_year_number: number;
day_insight?: string;
day_journal_prompt?: string;
day_tarot_question?: string;
day_primary_action?: string;
month_insight?: string;
month_tarot_suggestion?: string;
month_journal_prompts?: string[];
year_insight?: string;
}

export function NumerologyScreen({ onNavigate }: NumerologyScreenProps) {
const i18n = useNumerologyI18n();
const { i18n: i18nInstance } = useTranslation();
const [profile, setProfile] = useState<NumerologyProfile | null>(null);
const [todayReading, setTodayReading] = useState<DailyReading | null>(null);
const [isCalculating, setIsCalculating] = useState(false);
const [isEditing, setIsEditing] = useState(false);
const [isLoading, setIsLoading] = useState(false);
const [isAuthenticated, setIsAuthenticated] = useState(false);
const [userName, setUserName] = useState<string>('');

// Tab state
const [activeTab, setActiveTab] = useState<'daily' | 'profile' | 'compatibility'>('daily');

// Collapsible states
const [monthOpen, setMonthOpen] = useState(false);
const [yearOpen, setYearOpen] = useState(false);

// Compatibility states
const [selectedRelationType, setSelectedRelationType] = useState<RelationType | null>(null);
const [theirBirthdate, setTheirBirthdate] = useState<string>('');
const [compatibilityScore, setCompatibilityScore] = useState<number | null>(null);
const [theirLifePathNumber, setTheirLifePathNumber] = useState<number | null>(null);
const [compatibilityReadingId, setCompatibilityReadingId] = useState<number | null>(null);
const [compatibilityInsights, setCompatibilityInsights] = useState<{
energy_explanation: string | null;
core_strength: string | null;
growth_area: string | null;
personal_message: string | null;
} | null>(null);
const [isCalculatingCompatibility, setIsCalculatingCompatibility] = useState(false);
const [compatibilityHistory, setCompatibilityHistory] = useState<any[]>([]);
const [showHistory, setShowHistory] = useState(false);
const [historyLoading, setHistoryLoading] = useState(false);

// Share state
const [shareDialogOpen, setShareDialogOpen] = useState(false);
const [shareUrl, setShareUrl] = useState('');
const [showLoginScreen, setShowLoginScreen] = useState(false);
const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false);
const { isLoggedIn, userData, logout, backup } = useAuth();

// Form state
const [formData, setFormData] = useState({
fullName: '',
birthDate: ''
});
const [errors, setErrors] = useState<{ fullName?: string; birthDate?: string }>({});

// Pre-fill form with user's name when component mounts
useEffect(() => {
const userData = localStorage.getItem(USER_DATA_KEY);
if (userData) {
    try {
    const parsed = JSON.parse(userData);
    if (parsed.name) {
        setFormData(prev => ({
        ...prev,
        fullName: parsed.name
        }));
    }
    } catch (err) {
    console.error('Error pre-filling user name:', err);
    }
}
}, []);

// Load profile on mount
useEffect(() => {
loadUserNameFromStorage();
checkAuthAndLoadProfile();
}, []);

// Load compatibility history when switching to compatibility tab
useEffect(() => {
const loadCompatibilityHistory = async () => {
    if (!isAuthenticated) return;
    
    setHistoryLoading(true);
    try {
    const data = await apiClient.getCompatibilityHistory(10, 0);
    setCompatibilityHistory(data.results || []);
    } catch (error) {
    console.error('Failed to load history:', error);
    } finally {
    setHistoryLoading(false);
    }
};

if (activeTab === 'compatibility' && isAuthenticated) {
    loadCompatibilityHistory();
}
}, [activeTab, isAuthenticated]);

const loadUserNameFromStorage = () => {
try {
    const userData = localStorage.getItem(USER_DATA_KEY);
    if (userData) {
    const parsed = JSON.parse(userData);
    if (parsed.name) {
        setUserName(parsed.name);
    }
    }
} catch (err) {
    console.error('Error loading user name:', err);
}
};

const checkAuthAndLoadProfile = async () => {
const token = localStorage.getItem(AUTH_TOKEN_KEY);
setIsAuthenticated(!!token);

if (token) {
    await loadProfile();
} else {
    // For unauthenticated users, don't load local profile
    // They should be redirected to login
    setIsLoading(false);
}
};

const loadProfile = async () => {
setIsLoading(true);
try {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) {
    loadLocalProfile();
    return;
    }

    const data = await apiClient.getNumerologyProfile();
    setProfile(data);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    await loadTodayReading();
} catch (err: any) {
    if (err.response?.status === 404) {
    // Profile doesn't exist yet - pre-fill form with user's name
    const userData = localStorage.getItem(USER_DATA_KEY);
    if (userData) {
        try {
        const parsed = JSON.parse(userData);
        if (parsed.name) {
            setFormData(prev => ({
            ...prev,
            fullName: parsed.name
            }));
        }
        } catch (parseErr) {
        console.error('Error parsing user data:', parseErr);
        }
    }
    } else {
    console.error('Error loading profile:', err);
    loadLocalProfile();
    }
} finally {
    setIsLoading(false);
}
};

const loadLocalProfile = () => {
try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
    const parsed = JSON.parse(stored);
    setProfile(parsed);
    }
} catch (err) {
    console.error('Error loading local profile:', err);
}
};

const loadTodayReading = async () => {
try {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) return;

    const data = await apiClient.getTodayReading();
    setTodayReading(data);
} catch (err) {
    console.error('Error loading today reading:', err);
}
};

const validateForm = () => {
const newErrors: { fullName?: string; birthDate?: string } = {};

if (!formData.fullName.trim()) {
    newErrors.fullName = i18n.form.errors.fullNameRequired;
}

if (!formData.birthDate) {
    newErrors.birthDate = i18n.form.errors.birthDateRequired;
} else {
    const birthDate = new Date(formData.birthDate);
    const today = new Date();
    if (birthDate > today) {
    newErrors.birthDate = i18n.form.errors.invalidDate;
    }
}

setErrors(newErrors);
return Object.keys(newErrors).length === 0;
};

const handleSubmit = async (e: React.FormEvent) => {
e.preventDefault();

if (!validateForm()) {
    return;
}

setIsCalculating(true);

try {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);

    if (!token) {
    toast.info(i18n.messages.loginRequired, {
        duration: 3000,
    });
    
    // Create local profile for non-authenticated users
    const localProfile = {
        id: 0,
        full_name: formData.fullName,
        birth_date: formData.birthDate,
        life_path_number: 0,
        destiny_number: 0,
        soul_number: 0,
        personality_number: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
    };
    
    setProfile(localProfile);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(localProfile));
    setIsEditing(false);
    setIsCalculating(false);
    return;
    }

    const data = await apiClient.createNumerologyProfile({
    full_name: formData.fullName,
    birth_date: formData.birthDate
    });
    
    setProfile(data);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    toast.success(i18n.messages.success);
    setIsEditing(false);
    await loadTodayReading();
} catch (err: any) {
    console.error('Error creating profile:', err);
    const errorMessage = err.response?.data?.detail || i18n.messages.error;
    toast.error(errorMessage);
} finally {
    setIsCalculating(false);
}
};

const handleEdit = () => {
if (profile) {
    setFormData({
    fullName: profile.full_name,
    birthDate: profile.birth_date
    });
}
setIsEditing(true);
};

const handleCancelEdit = () => {
setIsEditing(false);
setErrors({});
setFormData({ fullName: '', birthDate: '' });
};

const formatDate = (dateString: string) => {
const date = new Date(dateString);
return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const copyToClipboard = async (text: string) => {
try {
    await navigator.clipboard.writeText(text);
    toast.success(i18n.messages.actionTracked || 'Đã sao chép vào clipboard ✨', {
    duration: 2000,
    style: {
        background: 'rgba(250, 246, 242, 0.95)',
        color: '#4A4A4A',
        border: '1px solid rgba(232, 216, 177, 0.3)',
        borderRadius: '12px',
        fontSize: '0.875rem'
    }
    });
} catch (err) {
    try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    toast.success('Đã sao chép vào clipboard ✨', {
        duration: 2000
    });
    } catch (fallbackErr) {
    toast.info('Không thể sao chép tự động', { duration: 3000 });
    }
}
};

const trackNumerologyAction = async (
action_type: string,
action_context: string
) => {
if (!todayReading || !isAuthenticated) return;

try {
    await apiClient.post('/numerology/action', {
    reading_id: todayReading.id,
    action_type,
    action_context
    });
} catch (error) {
    console.error('Error tracking action:', error);
}
};

const loadCompatibilityHistory = async () => {
if (!isAuthenticated) return;

setHistoryLoading(true);
try {
    const data = await apiClient.getCompatibilityHistory(10, 0);
    setCompatibilityHistory(data.results || []);
} catch (error) {
    console.error('Failed to load history:', error);
} finally {
    setHistoryLoading(false);
}
};

const renderCreateForm = () => (
<div className="space-y-6">
    <div className="text-center space-y-3">
    <div 
        className="inline-flex items-center justify-center rounded-full mx-auto"
        style={{
        width: '64px',
        height: '64px',
        background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.3) 0%, rgba(249, 245, 241, 0.5) 100%)'
        }}
    >
        <Sparkles className="w-8 h-8" style={{ color: '#B8860B' }} />
    </div>
    <h2 style={{ fontFamily: 'Lora, serif', fontSize: '1.375rem', color: '#4A4A4A', fontWeight: 600 }}>
        {i18n.modal.title}
    </h2>
    <p style={{ fontSize: '0.9375rem', color: '#7A7A7A', lineHeight: '1.6' }}>
        {i18n.modal.description}
    </p>
    </div>

    <form onSubmit={handleSubmit} className="space-y-4">
    <div>
        <Label 
        htmlFor="fullName"
        style={{ fontSize: '0.875rem', color: '#4A4A4A', fontWeight: 600, marginBottom: '8px', display: 'block' }}
        >
        {i18n.form.labels.fullName}
        </Label>
        <Input
        id="fullName"
        type="text"
        placeholder={i18n.form.placeholders.fullName}
        value={formData.fullName}
        onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
        className={errors.fullName ? 'border-red-500' : ''}
        style={{
            height: '48px',
            borderRadius: '12px',
            border: '1.5px solid rgba(232, 216, 177, 0.3)',
            background: '#FEFDFB',
            fontSize: '0.9375rem'
        }}
        />
        {errors.fullName && (
        <p style={{ fontSize: '0.8125rem', color: '#E07C7C', marginTop: '6px' }}>
            {errors.fullName}
        </p>
        )}
    </div>

    <div>
        <Label 
        htmlFor="birthDate"
        style={{ fontSize: '0.875rem', color: '#4A4A4A', fontWeight: 600, marginBottom: '8px', display: 'block' }}
        >
        {i18n.form.labels.birthDate}
        </Label>
        <Input
        id="birthDate"
        type="date"
        value={formData.birthDate}
        onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
        className={errors.birthDate ? 'border-red-500' : ''}
        style={{
            height: '48px',
            borderRadius: '12px',
            border: '1.5px solid rgba(232, 216, 177, 0.3)',
            background: '#FEFDFB',
            fontSize: '0.9375rem'
        }}
        />
        {errors.birthDate && (
        <p style={{ fontSize: '0.8125rem', color: '#E07C7C', marginTop: '6px' }}>
            {errors.birthDate}
        </p>
        )}
    </div>

    <div className="flex gap-3 pt-4">
        {isEditing && (
        <Button
            type="button"
            variant="outline"
            onClick={handleCancelEdit}
            className="flex-1 h-12 rounded-xl interactive"
            style={{
            background: 'transparent',
            color: '#7A7A7A',
            border: '1.5px solid rgba(122, 122, 122, 0.2)',
            fontWeight: 500
            }}
        >
            {i18n.form.buttons.cancel}
        </Button>
        )}
        <Button
        type="submit"
        disabled={isCalculating}
        className="flex-1 h-12 rounded-xl interactive"
        style={{
            background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.4) 0%, rgba(212, 197, 170, 0.35) 100%)',
            color: '#6B5B45',
            border: '1.5px solid rgba(232, 216, 177, 0.4)',
            fontWeight: 600,
            fontSize: '0.9375rem'
        }}
        >
        {isCalculating ? i18n.modal.loading : isEditing ? i18n.form.buttons.update : i18n.form.buttons.discover}
        </Button>
    </div>
    </form>
</div>
);

const renderDailyTab = () => {
if (!todayReading) {
    return (
    <div className="text-center py-8">
        <div className="text-4xl mb-3 opacity-50">📅</div>
        <p style={{ fontSize: '0.9375rem', color: '#999' }}>
        {i18n.messages.noDataToday}
        </p>
    </div>
    );
}

const dayContent = personalDayContent[todayReading.personal_day_number as keyof typeof personalDayContent];
const dayInsight = todayReading?.day_insight || dayContent.description;
const dayJournalPrompt = todayReading?.day_journal_prompt || dayContent.journalPrompt;
const dayTarotQuestion = todayReading?.day_tarot_question || dayContent.tarotQuestion;

return (
    <div
    className="rounded-2xl p-5"
    style={{
        background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.15) 0%, rgba(249, 245, 241, 0.25) 100%)',
        border: '1px solid rgba(232, 216, 177, 0.3)',
        boxShadow: '0 2px 8px rgba(139, 115, 85, 0.08)'
    }}
    >
    <h3 style={{
        fontFamily: 'Lora, serif',
        fontSize: '1.125rem',
        color: '#4A4A4A',
        fontWeight: 600,
        marginBottom: '12px',
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
    }}>
        <span>{i18n.daily.title}</span>
        <span style={{ fontSize: '1.25rem' }}>{dayContent.emoji}</span>
    </h3>

    <p style={{
        fontSize: '0.9375rem',
        color: '#4A4A4A',
        lineHeight: '1.7',
        marginBottom: '16px'
    }}>
        <MarkdownContent content={dayInsight} />
    </p>

    <div
        className="mb-4"
        style={{
        borderLeft: '3px solid rgba(232, 216, 177, 0.5)',
        paddingLeft: '16px',
        paddingTop: '4px',
        paddingBottom: '4px'
        }}
    >
        <p style={{
        fontSize: '0.9375rem',
        color: '#999',
        lineHeight: '1.7',
        fontStyle: 'italic'
        }}>
        <MarkdownContent content={dayJournalPrompt} />
        </p>
    </div>

    {/* CTAs */}
    <div className="space-y-2">
        <Button
        onClick={() => {
            trackNumerologyAction('journal_click', 'personal_day');
            onNavigate('cam-xuc');
        }}
        className="w-full h-11 rounded-xl"
        style={{
            background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.4) 0%, rgba(249, 245, 241, 0.6) 100%)',
            color: '#4A4A4A',
            border: '1px solid rgba(232, 216, 177, 0.4)',
            fontWeight: 600
        }}
        >
        <BookOpen size={16} style={{ marginRight: '8px' }} />
        {i18n.buttons.journal}
        </Button>
        <Button
        onClick={() => {
            trackNumerologyAction('tarot_click', 'personal_day');
            onNavigate('tarot', { prefillQuestion: dayTarotQuestion });
        }}
        className="w-full h-11 rounded-xl"
        variant="ghost"
        style={{
            color: '#7A7A7A',
            border: '1px solid rgba(232, 216, 177, 0.2)'
        }}
        >
        <Sparkles size={16} style={{ marginRight: '8px' }} />
        {i18n.buttons.tarot}
        </Button>
    </div>
    </div>
);
};

const renderMonthlyTab = () => {
if (!todayReading) {
    return (
    <div className="text-center py-8">
        <div className="text-4xl mb-3 opacity-50">📈</div>
        <p style={{ fontSize: '0.9375rem', color: '#999' }}>
        Chưa có dữ liệu cho tháng này
        </p>
    </div>
    );
}

const monthContent = personalMonthContent[todayReading.personal_month_number as keyof typeof personalMonthContent];
const monthInsight = todayReading?.month_insight;
const monthTarotSuggestion = todayReading?.month_tarot_suggestion || monthContent.tarotSuggestion;

return (
    <div className="space-y-4">
    {/* AI-generated Month Insight */}
    {monthInsight && (
        <div
        className="rounded-xl p-4"
        style={{
            background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.12) 0%, rgba(249, 245, 241, 0.2) 100%)',
            border: '1px solid rgba(232, 216, 177, 0.25)'
        }}
        >
        <p style={{
            fontSize: '0.9375rem',
            color: '#4A4A4A',
            lineHeight: '1.7',
        }}>
            <MarkdownContent content={monthInsight} />
        </p>
        </div>
    )}

    {/* Supporting bullets - Show when no AI insight or as additional info */}
    {!monthInsight && monthContent.bullets && monthContent.bullets.length > 0 && (
        <div
        className="rounded-xl p-4"
        style={{
            background: 'rgba(255, 255, 255, 0.6)',
            border: '1px solid rgba(232, 216, 177, 0.2)'
        }}
        >
        <ul className="space-y-2">
            {monthContent.bullets.map((bullet, idx) => (
            <li
                key={idx}
                style={{
                fontSize: '0.875rem',
                color: '#4A4A4A',
                lineHeight: '1.6',
                paddingLeft: '4px'
                }}
            >
                • {bullet}
            </li>
            ))}
        </ul>
        </div>
    )}

    <div className="space-y-2">
        <Button
        onClick={() => {
            trackNumerologyAction('tarot_click', 'personal_month');
            onNavigate('tarot', { prefillQuestion: monthTarotSuggestion });
        }}
        className="w-full rounded-xl"
        variant="ghost"
        style={{
            color: '#7A7A7A',
            border: '1px solid rgba(232, 216, 177, 0.2)',
            fontSize: '0.875rem',
            justifyContent: 'flex-start',
            height: 'auto',
            minHeight: '40px',
            padding: '10px 12px',
            textAlign: 'left',
            whiteSpace: 'normal',
            lineHeight: '1.4',
            display: 'flex',
            alignItems: 'flex-start'
        }}
        >
        <Sparkles size={14} style={{ marginRight: '8px', flexShrink: 0, marginTop: '2px' }} />
        <span style={{ flex: 1 }}>{monthTarotSuggestion}</span>
        </Button>
    </div>
    </div>
);
};

const renderYearlyTab = () => {
if (!todayReading) {
    return (
    <div className="text-center py-8">
        <div className="text-4xl mb-3 opacity-50">📅</div>
        <p style={{ fontSize: '0.9375rem', color: '#999' }}>
        {i18n.messages.noDataYear}
        </p>
    </div>
    );
}

const yearContent = personalYearContent[todayReading.personal_year_number as keyof typeof personalYearContent];
const yearInsight = todayReading?.year_insight;

return (
    <div className="space-y-4">
    {/* AI-generated Year Insight */}
    {yearInsight && (
        <div
        className="rounded-xl p-4"
        style={{
            background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.12) 0%, rgba(249, 245, 241, 0.2) 100%)',
            border: '1px solid rgba(232, 216, 177, 0.25)'
        }}
        >
        <p style={{
            fontSize: '0.9375rem',
            color: '#4A4A4A',
            lineHeight: '1.7',
        }}>
            <MarkdownContent content={yearInsight} />
        </p>
        </div>
    )}

    {/* Supporting content when no AI insight */}
    {!yearInsight && yearContent.description && (
        <div
        className="rounded-xl p-4"
        style={{
            background: 'rgba(255, 255, 255, 0.6)',
            border: '1px solid rgba(232, 216, 177, 0.2)'
        }}
        >
        <p style={{
            fontSize: '0.9375rem',
            color: '#4A4A4A',
            lineHeight: '1.7'
        }}>
            <MarkdownContent content={yearContent.description} />
        </p>
        </div>
    )}
    </div>
);
};

const renderEnhancedProfileTab = () => {
if (!profile || profile.life_path_number === 0) {
    return (
    <div className="text-center py-8">
        <div className="text-4xl mb-3">🌟</div>
        <p style={{ fontSize: '0.9375rem', color: '#999' }}>
        {i18n.messages.requireLogin}
        </p>
    </div>
    );
}

const lifePathNumber = profile.life_path_number as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
const lifePathData = i18n.lifePathProfile[lifePathNumber];
if (!lifePathData) return null;

return (
    <div className="space-y-4">
    {/* Mission Statement */}
    <div
        className="rounded-2xl p-5 text-center"
        style={{
        background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.15) 0%, rgba(249, 245, 241, 0.25) 100%)',
        border: '1px solid rgba(232, 216, 177, 0.3)'
        }}
    >
        <div className="text-4xl mb-3">🌟</div>
        <h3 style={{
        fontFamily: 'Lora, serif',
        fontSize: '1.125rem',
        color: '#4A4A4A',
        fontWeight: 600,
        marginBottom: '8px'
        }}>
        {i18n.lifePathProfile.title} {profile.life_path_number}
        </h3>
        <p style={{
        fontSize: '0.9375rem',
        color: '#7A7A7A',
        lineHeight: '1.7'
        }}>
        {lifePathData.mission}
        </p>
    </div>

    {/* Strengths */}
    <div>
        <h4 style={{
        fontSize: '0.875rem',
        color: '#4A4A4A',
        fontWeight: 600,
        marginBottom: '12px',
        textTransform: 'uppercase',
        letterSpacing: '0.5px'
        }}>
        💪 {i18n.lifePathProfile.strengthsTitle}
        </h4>
        <div className="grid grid-cols-3 gap-3">
        {lifePathData.strengths.slice(0, 3).map((strength, index) => (
            <div
            key={index}
            className="text-center p-3 rounded-xl"
            style={{
                background: 'rgba(232, 216, 177, 0.15)',
                border: '1px solid rgba(232, 216, 177, 0.25)'
            }}
            >
            <div style={{ fontSize: '1.5rem', marginBottom: '4px' }}>
                {['⭐', '✨', '💫'][index]}
            </div>
            <p style={{
                fontSize: '0.75rem',
                color: '#4A4A4A',
                lineHeight: '1.4'
            }}>
                {strength}
            </p>
            </div>
        ))}
        </div>
    </div>

    {/* Challenges */}
    <div>
        <h4 style={{
        fontSize: '0.875rem',
        color: '#4A4A4A',
        fontWeight: 600,
        marginBottom: '12px',
        textTransform: 'uppercase',
        letterSpacing: '0.5px'
        }}>
        🌱 {i18n.lifePathProfile.challengesTitle}
        </h4>
        <div className="grid grid-cols-3 gap-3">
        {lifePathData.challenges.slice(0, 3).map((challenge, index) => (
            <div
            key={index}
            className="text-center p-3 rounded-xl"
            style={{
                background: 'rgba(255, 255, 255, 0.6)',
                border: '1px solid rgba(232, 216, 177, 0.2)'
            }}
            >
            <div style={{ fontSize: '1.5rem', marginBottom: '4px' }}>
                {['🌱', '💡', '🌿'][index]}
            </div>
            <p style={{
                fontSize: '0.75rem',
                color: '#7A7A7A',
                lineHeight: '1.4'
            }}>
                {challenge}
            </p>
            </div>
        ))}
        </div>
    </div>

    {/* Relationship Needs */}
    <div
        className="rounded-xl p-4"
        style={{
        background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.1) 0%, rgba(249, 245, 241, 0.15) 100%)',
        border: '1px solid rgba(232, 216, 177, 0.2)'
        }}
    >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
        <Heart size={16} style={{ color: '#B8860B' }} />
        <h4 style={{
            fontSize: '0.875rem',
            color: '#4A4A4A',
            fontWeight: 600
        }}>
            {i18n.lifePathProfile.relationshipTitle}
        </h4>
        </div>
        <p style={{
        fontSize: '0.875rem',
        color: '#7A7A7A',
        lineHeight: '1.6'
        }}>
        {lifePathData.relationships}
        </p>
    </div>

    {/* Affirmation */}
    <div
        className="rounded-xl p-4 text-center"
        style={{
        background: 'linear-gradient(135deg, rgba(184, 134, 11, 0.08) 0%, rgba(232, 216, 177, 0.12) 100%)',
        border: '1px solid rgba(184, 134, 11, 0.2)'
        }}
    >
        <div className="text-2xl mb-2">💫</div>
        <p style={{
        fontFamily: 'Lora, serif',
        fontSize: '0.9375rem',
        color: '#4A4A4A',
        lineHeight: '1.7',
        fontStyle: 'italic'
        }}>
        "{lifePathData.affirmation}"
        </p>
    </div>

    {/* Emotional Note */}
    <div
        className="rounded-xl p-4"
        style={{
        background: 'rgba(255, 255, 255, 0.5)',
        border: '1px solid rgba(232, 216, 177, 0.2)',
        borderLeft: '3px solid rgba(184, 134, 11, 0.4)'
        }}
    >
        <p style={{
        fontSize: '0.875rem',
        color: '#7A7A7A',
        lineHeight: '1.7',
        fontStyle: 'italic'
        }}>
        {lifePathData.emotionalNote}
        </p>
    </div>
    </div>
);
};

const renderCompatibilityTab = () => {
// Calculate life path number from birthdate
const calculateLifePathFromDate = (dateString: string): number => {
    const parts = dateString.split('-');
    if (parts.length !== 3) return 0;
    
    const year = parts[0];
    const month = parts[1];
    const day = parts[2];
    
    const sumDigits = (num: string): number => {
    return num.split('').reduce((sum, digit) => sum + parseInt(digit), 0);
    };
    
    const reduceToSingle = (num: number): number => {
    while (num > 9 && num !== 11 && num !== 22 && num !== 33) {
        num = sumDigits(num.toString());
    }
    return num > 9 ? num % 9 || 9 : num;
    };
    
    const daySum = reduceToSingle(sumDigits(day));
    const monthSum = reduceToSingle(sumDigits(month));
    const yearSum = reduceToSingle(sumDigits(year));
    
    const total = daySum + monthSum + yearSum;
    return reduceToSingle(total);
};

const handleCalculate = async () => {
    if (!profile || !theirBirthdate || !selectedRelationType) {
    toast.error('Vui lòng điền đầy đủ thông tin');
    return;
    }

setIsCalculatingCompatibility(true);
try {
    const result = await apiClient.calculateCompatibility({
    relationship_type: selectedRelationType,
    their_birth_date: theirBirthdate,
    language: i18nInstance.language || 'vi',
    });
    
    setCompatibilityReadingId(result.id);
    setTheirLifePathNumber(result.their_life_path_number);
    setCompatibilityScore(result.compatibility_score);
    setCompatibilityInsights({
        energy_explanation: result.energy_explanation,
        core_strength: result.core_strength,
        growth_area: result.growth_area,
        personal_message: result.personal_message
    });
    
    toast.success('✨ Đã tính toán độ hợp!');
    
    // Refresh history if visible
    if (showHistory) {
        loadCompatibilityHistory();
    }
    } catch (error: any) {
    console.error('Compatibility calculation error:', error);
    if (error.response?.status === 404) {
        toast.error(i18n.messages.createProfileFirst);
    } else {
        toast.error('Không thể tính toán. Vui lòng thử lại.');
    }
    } finally {
    setIsCalculatingCompatibility(false);
    }
};

const handleCreateShareLink = async () => {
    if (!compatibilityReadingId) {
    toast.error('Chưa có kết quả để chia sẻ');
    return;
    }

    try {
    const result = await apiClient.createCompatibilityShareLink(compatibilityReadingId);
    setShareUrl(result.share_url);
    setShareDialogOpen(true);
    } catch (error) {
    console.error('Error creating share link:', error);
    toast.error('Lỗi khi tạo liên kết chia sẻ');
    }
};

const handleReset = () => {
    setCompatibilityScore(null);
    setTheirLifePathNumber(null);
    setTheirBirthdate('');
    setCompatibilityInsights(null);
    setCompatibilityReadingId(null);
};

const styling = getRelationshipStyling(selectedRelationType);
const verdict = compatibilityScore ? getScoreVerdict(compatibilityScore, selectedRelationType) : null;
const narrative = compatibilityScore && profile && theirLifePathNumber ? getScoreNarrative(
    profile.life_path_number,
    theirLifePathNumber,
    compatibilityScore,
    selectedRelationType
) : null;
const closure = compatibilityScore ? getEmotionalClosure(compatibilityScore, selectedRelationType) : null;

return (
    <div className="space-y-4">
    {/* Relationship Type Selector */}
    <div>
        <h4 style={{
        fontSize: '0.875rem',
        color: '#4A4A4A',
        fontWeight: 600,
        marginBottom: '12px'
        }}>
        {i18n.compatibility.title}
        </h4>
        
        <style>{`
        @media (min-width: 512px) {
            .grid-desktop-512 {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 0.75rem;
            }
            .slider-mobile-512 {
            display: none;
            }
        }
        @media (max-width: 511px) {
            .grid-desktop-512 {
            display: none;
            }
            .slider-mobile-512 {
            display: block;
            }
        }
        `}</style>

        {/* Desktop: Grid Layout (≥512px) */}
        <div className="grid-desktop-512">
        {getRelationshipTypes(i18n).map((type) => (
            <button
            key={type.id}
            onClick={() => {
                setSelectedRelationType(type.id);
                setCompatibilityScore(null);
                setTheirLifePathNumber(null);
                setCompatibilityInsights(null);
            }}
            disabled={isCalculatingCompatibility}
            className="flex flex-col items-center gap-2 p-4 rounded-xl transition-all"
            style={{
                background: selectedRelationType === type.id 
                ? 'linear-gradient(135deg, rgba(232, 216, 177, 0.4) 0%, rgba(249, 245, 241, 0.6) 100%)' 
                : 'rgba(255, 255, 255, 0.6)',
                border: `2px solid ${selectedRelationType === type.id 
                ? 'rgba(184, 134, 11, 0.5)' 
                : 'rgba(232, 216, 177, 0.25)'}`,
                cursor: isCalculatingCompatibility ? 'not-allowed' : 'pointer',
                opacity: isCalculatingCompatibility && selectedRelationType !== type.id ? 0.5 : 1,
                boxShadow: selectedRelationType === type.id 
                ? '0 4px 12px rgba(184, 134, 11, 0.15)' 
                : '0 2px 6px rgba(0, 0, 0, 0.05)',
                transform: selectedRelationType === type.id ? 'translateY(-2px)' : 'none',
                minHeight: '80px'
            }}
            >
            <div style={{ 
                fontSize: '2rem',
                filter: selectedRelationType === type.id ? 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))' : 'none'
            }}>
                {type.emoji}
            </div>
            <span style={{
                fontSize: '0.8125rem',
                color: selectedRelationType === type.id ? '#3A3A3A' : '#6A6A6A',
                fontWeight: selectedRelationType === type.id ? 600 : 500,
                textAlign: 'center',
                lineHeight: '1.3'
            }}>
                {type.label}
            </span>
            </button>
        ))}
        </div>

        {/* Mobile: Horizontal Slider (<512px) */}
        <div className="slider-mobile-512" style={{ position: 'relative' }}>
        {/* Left fade indicator */}
        <div 
            style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: '50px',
            background: 'linear-gradient(to right, rgba(250, 246, 242, 1) 0%, rgba(250, 246, 242, 0) 100%)',
            pointerEvents: 'none',
            zIndex: 2,
            opacity: 0.95
            }}
        />
        {/* Right fade indicator with scroll hint */}
        <div 
            style={{
            position: 'absolute',
            right: 0,
            top: 0,
            bottom: 0,
            width: '80px',
            background: 'linear-gradient(to left, rgba(250, 246, 242, 1) 0%, rgba(250, 246, 242, 0.8) 40%, rgba(250, 246, 242, 0) 100%)',
            pointerEvents: 'none',
            zIndex: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            paddingRight: '12px'
            }}
        >
            <div style={{
            fontSize: '1.5rem',
            color: '#B8860B',
            animation: 'slideAndPulse 2s ease-in-out infinite',
            fontWeight: 'bold',
            textShadow: '0 2px 4px rgba(184, 134, 11, 0.2)'
            }}>
            ›
            </div>
        </div>
        <style>{`
            @keyframes slideAndPulse {
            0%, 100% {
                opacity: 0.5;
                transform: translateX(0px);
            }
            50% {
                opacity: 1;
                transform: translateX(5px);
            }
            }
            .hide-scrollbar::-webkit-scrollbar {
            display: none;
            }
            .relationship-slider {
            scroll-snap-type: x proximity;
            scroll-behavior: smooth;
            }
            .relationship-item {
            scroll-snap-align: start;
            scroll-snap-stop: normal;
            }
        `}</style>
        <div 
            className="hide-scrollbar relationship-slider"
            style={{
            overflowX: 'auto',
            overflowY: 'hidden',
            WebkitOverflowScrolling: 'touch',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
            }}
        >
            <div style={{
            display: 'flex',
            gap: '10px',
            paddingBottom: '4px',
            paddingLeft: '2px',
            paddingRight: '2px'
            }}>
            {getRelationshipTypes(i18n).map((type) => (
                <button
                key={type.id}
                onClick={() => {
                    setSelectedRelationType(type.id);
                    setCompatibilityScore(null);
                    setTheirLifePathNumber(null);
                    setCompatibilityInsights(null);
                }}
                disabled={isCalculatingCompatibility}
                className="flex items-center gap-2 px-4 py-3 rounded-xl transition-all whitespace-nowrap relationship-item"
                style={{
                    background: selectedRelationType === type.id 
                    ? 'linear-gradient(135deg, rgba(232, 216, 177, 0.4) 0%, rgba(249, 245, 241, 0.6) 100%)' 
                    : 'rgba(255, 255, 255, 0.6)',
                    border: `2px solid ${selectedRelationType === type.id 
                    ? 'rgba(184, 134, 11, 0.5)' 
                    : 'rgba(232, 216, 177, 0.25)'}`,
                    cursor: isCalculatingCompatibility ? 'not-allowed' : 'pointer',
                    opacity: isCalculatingCompatibility && selectedRelationType !== type.id ? 0.5 : 1,
                    flexShrink: 0,
                    minWidth: 'fit-content',
                    boxShadow: selectedRelationType === type.id 
                    ? '0 4px 12px rgba(184, 134, 11, 0.15)' 
                    : '0 2px 6px rgba(0, 0, 0, 0.05)',
                    transform: selectedRelationType === type.id ? 'translateY(-2px)' : 'none'
                }}
                >
                <div style={{ 
                    fontSize: '1.5rem',
                    filter: selectedRelationType === type.id ? 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))' : 'none'
                }}>
                    {type.emoji}
                </div>
                <span style={{
                    fontSize: '0.875rem',
                    color: selectedRelationType === type.id ? '#3A3A3A' : '#6A6A6A',
                    fontWeight: selectedRelationType === type.id ? 600 : 500,
                    letterSpacing: '0.01em'
                }}>
                    {type.label}
                </span>
                </button>
            ))}
            </div>
        </div>
        </div>
    </div>

    {/* Birthday Input */}
    <div>
        <Label htmlFor="theirBirthday" style={{
        fontSize: '0.875rem',
        color: '#4A4A4A',
        fontWeight: 600,
        marginBottom: '8px',
        display: 'block'
        }}>
        {i18n.compatibility.theirBirthday}
        </Label>
        <Input
        id="theirBirthday"
        type="date"
        value={theirBirthdate}
        onChange={(e) => setTheirBirthdate(e.target.value)}
        disabled={isCalculatingCompatibility}
        style={{
            height: '48px',
            borderRadius: '12px',
            border: '1.5px solid rgba(232, 216, 177, 0.3)',
            background: '#FEFDFB',
            fontSize: '0.9375rem',
            opacity: isCalculatingCompatibility ? 0.6 : 1
        }}
        />
    </div>

    {/* Calculate Button */}
    <Button
        onClick={handleCalculate}
        disabled={!selectedRelationType || !theirBirthdate || isCalculatingCompatibility}
        className="w-full h-12 rounded-xl"
        style={{
        background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.4) 0%, rgba(212, 197, 170, 0.35) 100%)',
        color: '#6B5B45',
        border: '1.5px solid rgba(232, 216, 177, 0.4)',
        fontWeight: 600,
        opacity: isCalculatingCompatibility ? 0.6 : 1
        }}
    >
        {isCalculatingCompatibility ? `✨ ${i18n.compatibility.calculating}` : i18n.compatibility.calculateButton}
    </Button>

    {/* Compatibility Result */}
    {compatibilityScore !== null && verdict && narrative && closure && theirLifePathNumber && profile && (
        <div
        className="rounded-2xl p-5 space-y-4"
        style={{
            background: styling.cardBg,
            border: styling.border,
            boxShadow: styling.shadow
        }}
        >
        {/* Two-number display with emoji */}
        <div className="flex items-center justify-center gap-6 mb-4">
            {/* Your number */}
            <div className="text-center">
            <div style={{
                fontSize: '2rem',
                fontFamily: 'Lora, serif',
                color: '#4A4A4A',
                fontWeight: 600,
                marginBottom: '4px'
            }}>
                {profile.life_path_number}
            </div>
            <div style={{
                fontSize: '0.75rem',
                color: '#7A7A7A'
            }}>
                Bạn
            </div>
            </div>

            {/* Context emoji */}
            <div style={{ fontSize: '3rem' }}>
            {styling.emoji}
            </div>

            {/* Their number */}
            <div className="text-center">
            <div style={{
                fontSize: '2rem',
                fontFamily: 'Lora, serif',
                color: '#4A4A4A',
                fontWeight: 600,
                marginBottom: '4px'
            }}>
                {theirLifePathNumber}
            </div>
            <div style={{
                fontSize: '0.75rem',
                color: '#7A7A7A'
            }}>
                Người ấy
            </div>
            </div>
        </div>

        {/* Score Display */}
        <div className="text-center mb-4">
            <div style={{
            fontSize: '4rem',
            fontFamily: 'Lora, serif',
            background: styling.scoreBg,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            fontWeight: 600,
            lineHeight: '1',
            marginBottom: '8px'
            }}>
            {compatibilityScore}%
            </div>
            <div style={{
            fontSize: '1rem',
            color: '#7A7A7A'
            }}>
            {styling.scoreLabel}
            </div>
        </div>

        {/* Progress Meter */}
        <div className="mb-6">
            <div style={{
            height: '12px',
            background: 'rgba(255, 255, 255, 0.6)',
            borderRadius: '6px',
            overflow: 'hidden',
            border: '1px solid rgba(0, 0, 0, 0.04)'
            }}>
            <div
                style={{
                height: '100%',
                background: styling.meterBg,
                width: `${compatibilityScore}%`,
                transition: 'width 1s ease',
                boxShadow: '0 0 8px rgba(0, 0, 0, 0.06)'
                }}
            />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '0.6875rem', color: '#999' }}>
            <span>{styling.meterStart}</span>
            <span>{styling.meterEnd}</span>
            </div>
        </div>

        {/* Verdict */}
        <div
            className="text-center py-3 px-6 rounded-2xl"
            style={{
            background: compatibilityScore >= 80 
                ? 'rgba(107, 203, 119, 0.12)' 
                : compatibilityScore >= 60 
                ? 'rgba(255, 211, 61, 0.12)' 
                : 'rgba(216, 112, 147, 0.12)',
            border: `1px solid ${compatibilityScore >= 80 
                ? 'rgba(107, 203, 119, 0.25)' 
                : compatibilityScore >= 60 
                ? 'rgba(255, 211, 61, 0.25)' 
                : 'rgba(216, 112, 147, 0.25)'}`
            }}
        >
            <div style={{
            fontSize: '1.125rem',
            color: '#2C2C2C',
            fontWeight: 500,
            marginBottom: '4px'
            }}>
            {verdict.title}
            </div>
            <div style={{
            fontSize: '0.8125rem',
            color: '#7A7A7A',
            lineHeight: '1.5'
            }}>
            {verdict.subtitle}
            </div>
        </div>

        {/* Section 1: Energy Explanation */}
        <div
            className="rounded-2xl p-5"
            style={{
            background: 'rgba(255, 255, 255, 0.7)',
            border: '1px solid rgba(230, 223, 239, 0.4)',
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.04)'
            }}
        >
            <div className="flex items-center gap-2 mb-3">
            <div style={{ fontSize: '1.25rem' }}>🧭</div>
            <div style={{
                fontSize: '0.8125rem',
                color: '#7A7A7A',
                fontWeight: 500,
                letterSpacing: '0.5px'
            }}>
                {i18n.compatibility.sections.energyExplanation}
            </div>
            </div>
            <p style={{
            fontSize: '0.9375rem',
            color: '#2C2C2C',
            lineHeight: '1.7'
            }}>
            {compatibilityInsights?.energy_explanation || i18n.compatibility.sections.loading}
            </p>
        </div>

        {/* Section 2: Core Strength */}
        <div
            className="rounded-2xl p-5"
            style={{
            background: 'linear-gradient(135deg, rgba(230, 223, 239, 0.3) 0%, rgba(201, 229, 233, 0.2) 100%)',
            border: '1px solid rgba(230, 223, 239, 0.4)',
            boxShadow: '0 4px 16px rgba(230, 223, 239, 0.15)'
            }}
        >
            <div className="flex items-center gap-2 mb-3">
            <div style={{ fontSize: '1.5rem' }}>💎</div>
            <div style={{
                fontSize: '0.875rem',
                color: '#2C2C2C',
                fontWeight: 500,
                letterSpacing: '0.5px'
            }}>
                {i18n.compatibility.sections.coreStrength}
            </div>
            </div>
            <p style={{
            fontSize: '0.9375rem',
            color: '#2C2C2C',
            lineHeight: '1.7',
            fontWeight: 400
            }}>
            {compatibilityInsights?.core_strength || i18n.compatibility.sections.loading}
            </p>
        </div>

        {/* Section 3: Growth Area */}
        <div
            className="rounded-2xl p-5"
            style={{
            background: 'linear-gradient(135deg, rgba(255, 179, 71, 0.12) 0%, rgba(255, 133, 162, 0.12) 100%)',
            border: '1px solid rgba(255, 179, 71, 0.25)',
            boxShadow: '0 4px 16px rgba(255, 179, 71, 0.1)'
            }}
        >
            <div className="flex items-center gap-2 mb-3">
            <div style={{ fontSize: '1.5rem' }}>🌱</div>
            <div style={{
                fontSize: '0.875rem',
                color: '#2C2C2C',
                fontWeight: 500,
                letterSpacing: '0.5px'
            }}>
                {i18n.compatibility.sections.growthArea}
            </div>
            </div>
            <p style={{
            fontSize: '0.9375rem',
            color: '#4A4A4A',
            lineHeight: '1.7'
            }}>
            {compatibilityInsights?.growth_area || i18n.compatibility.sections.loading}
            </p>
        </div>

        {/* Section 4: Personal Message */}
        <div
            className="rounded-2xl p-6"
            style={{
            background: styling.cardBg.replace('0.7', '0.4').replace('0.4', '0.25').replace('0.5', '0.3'),
            border: `2px solid ${styling.badgeColor}25`,
            boxShadow: `0 8px 24px ${styling.badgeColor}12`
            }}
        >
            <div className="flex items-center gap-2 mb-4">
            <div style={{ fontSize: '1.75rem' }}>🌸</div>
            <div style={{
                fontSize: '0.875rem',
                color: '#2C2C2C',
                fontWeight: 500,
                letterSpacing: '0.5px'
            }}>
                {i18n.compatibility.sections.personalMessage}
            </div>
            </div>
            <p style={{
            fontSize: '1rem',
            color: '#2C2C2C',
            lineHeight: '1.8',
            fontFamily: 'Lora, serif',
            fontStyle: 'italic'
            }}>
            {compatibilityInsights?.personal_message || i18n.compatibility.sections.loading}
            </p>
        </div>

        {/* CTAs - Try again & Share */}
        <div className="flex flex-col gap-3">
            <div className="flex gap-3">
            <button
                onClick={handleReset}
                className="interactive rounded-2xl py-4 px-4"
                style={{
                background: 'rgba(255, 255, 255, 0.8)',
                border: '1px solid rgba(230, 223, 239, 0.4)',
                fontSize: '0.875rem',
                color: '#7A7A7A',
                fontWeight: 400,
                minWidth: '100px',
                cursor: 'pointer'
                }}
            >
                Thử lại
            </button>
            <button
                onClick={handleCreateShareLink}
                disabled={!compatibilityReadingId}
                className="flex-1 interactive rounded-2xl py-4 px-6 flex items-center justify-center gap-2"
                style={{
                background: compatibilityReadingId ? styling.scoreBg : 'rgba(200, 200, 200, 0.5)',
                border: 'none',
                boxShadow: compatibilityReadingId ? `0 8px 24px ${styling.badgeColor}30` : 'none',
                fontSize: '1rem',
                color: '#FFFFFF',
                fontWeight: 600,
                cursor: compatibilityReadingId ? 'pointer' : 'not-allowed',
                opacity: compatibilityReadingId ? 1 : 0.6
                }}
            >
                <Share2 size={18} />
                Chia sẻ kết quả
            </button>
            </div>
            
        </div>

        {/* Secret tip */}
        <div
            className="mt-6 pt-4 text-center"
            style={{
            borderTop: '1px dashed rgba(157, 132, 183, 0.2)'
            }}
        >
            <div style={{
            fontSize: '0.75rem',
            color: '#999',
            lineHeight: '1.5'
            }}>
            💡 Mẹo: Screenshot kết quả này và gửi cho họ<br/>
            để mở đầu cuộc trò chuyện thú vị!
            </div>
        </div>
        </div>
    )}

    {/* History Section */}
    {isAuthenticated && (
        <div className="mt-8">
        <button
            onClick={() => setShowHistory(!showHistory)}
            className="w-full flex items-center justify-between p-4 rounded-xl"
            style={{
            background: 'rgba(255, 255, 255, 0.5)',
            border: '1.5px solid rgba(232, 216, 177, 0.3)',
            cursor: 'pointer'
            }}
        >
            <div className="flex items-center gap-2">
            <Calendar size={18} style={{ color: '#7A7A7A' }} />
            <span style={{
                fontSize: '0.9375rem',
                color: '#4A4A4A',
                fontWeight: 500
            }}>
                {i18n.compatibility.historyTitle} ({compatibilityHistory.length})
            </span>
            </div>
            <ChevronDown
            size={20}
            style={{
                color: '#7A7A7A',
                transform: showHistory ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.2s'
            }}
            />
        </button>

        {showHistory && (
            <div className="mt-3 space-y-2">
            {historyLoading ? (
                <div className="text-center py-8">
                <div className="text-2xl breathe">✨</div>
                <p style={{ fontSize: '0.875rem', color: '#999', marginTop: '8px' }}>
                    {i18n.compatibility.historyLoading}
                </p>
                </div>
            ) : compatibilityHistory.length === 0 ? (
                <div className="text-center py-8">
                <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📝</div>
                <p style={{ fontSize: '0.875rem', color: '#999' }}>
                    {i18n.compatibility.historyEmpty}
                </p>
                </div>
            ) : (
                compatibilityHistory.map((item) => {
                const relationshipType = relationshipTypes.find(t => t.id === item.relationship_type);
                const itemStyling = getRelationshipStyling(item.relationship_type as RelationType);
                
                return (
                    <div
                    key={item.id}
                    className="rounded-xl p-4"
                    style={{
                        background: 'rgba(255, 255, 255, 0.7)',
                        border: '1px solid rgba(232, 216, 177, 0.3)',
                        cursor: 'pointer'
                    }}
                    onClick={async () => {
                        try {
                        const reading = await apiClient.getCompatibilityById(item.id);
                        setCompatibilityReadingId(reading.id);
                        setSelectedRelationType(item.relationship_type as RelationType);
                        setTheirLifePathNumber(reading.their_life_path_number);
                        setCompatibilityScore(reading.compatibility_score);
                        setTheirBirthdate(reading.their_birth_date);
                        setCompatibilityInsights({
                            energy_explanation: reading.energy_explanation,
                            core_strength: reading.core_strength,
                            growth_area: reading.growth_area,
                            personal_message: reading.personal_message
                        });
                        toast.success('✨ Đã tải kết quả!');
                        setShowHistory(false);
                        } catch (error) {
                        toast.error('Không thể tải kết quả');
                        }
                    }}
                    >
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                        <div style={{ fontSize: '1.5rem' }}>
                            {relationshipType?.emoji}
                        </div>
                        <div>
                            <div style={{
                            fontSize: '0.875rem',
                            color: '#4A4A4A',
                            fontWeight: 500
                            }}>
                            {relationshipType?.label} • Số {item.their_life_path_number}
                            </div>
                            <div style={{
                            fontSize: '0.75rem',
                            color: '#999',
                            marginTop: '2px'
                            }}>
                            {new Date(item.created_at).toLocaleDateString('vi-VN')}
                            </div>
                        </div>
                        </div>
                        <div
                        className="px-3 py-1 rounded-lg"
                        style={{
                            background: itemStyling.scoreBg,
                            color: '#FFFFFF',
                            fontSize: '0.875rem',
                            fontWeight: 600
                        }}
                        >
                        {item.compatibility_score}%
                        </div>
                    </div>
                    </div>
                );
                })
            )}
            </div>
        )}
        </div>
    )}
    </div>
);
};

const renderProfileTab = () => {
// Profile information is now shown in the sticky header
// This function is kept for compatibility but not actively used
return null;
};

if (isLoading) {
return (
    <div 
    className="relative flex flex-col min-h-screen" 
    style={{ 
        background: '#FAF6F2'
    }}
    >
    {/* Account Menu - Top Right */}
    <div className="absolute top-4 right-4 z-20">
        <AccountMenu
        isLoggedIn={isLoggedIn}
        userData={userData}
        onLogin={() => setShowLoginScreen(true)}
        onLogout={logout}
        onBackup={backup}
        onFeedback={() => setFeedbackDialogOpen(true)}
        variant="light"
        />
    </div>

    <div className="flex-1 flex items-center justify-center px-6">
        <div className="text-center space-y-4">
        <div className="text-6xl breathe">✨</div>
        <p className="affirmation" style={{ fontSize: '1.125rem', color: '#7A7A7A' }}>
            {i18n.modal.loading}
        </p>
        <p style={{ fontSize: '0.875rem', color: '#999' }}>
            {i18n.modal.loadingHint}
        </p>
        </div>
    </div>
    </div>
);
}

// Show login prompt for unauthenticated users
if (!isAuthenticated) {
return (
    <div 
    className="relative flex flex-col min-h-screen" 
    style={{ 
        background: '#FAF6F2'
    }}
    >
    {/* Account Menu - Top Right */}
    <div className="absolute top-4 right-4 z-20">
        <AccountMenu
        isLoggedIn={isLoggedIn}
        userData={userData}
        onLogin={() => setShowLoginScreen(true)}
        onLogout={logout}
        onBackup={backup}
        onFeedback={() => setFeedbackDialogOpen(true)}
        variant="light"
        />
    </div>

    <div className="flex-1 flex items-center justify-center px-6">
        <div className="text-center space-y-6 max-w-sm">
        <div 
            className="inline-flex items-center justify-center rounded-full mx-auto"
            style={{
            width: '80px',
            height: '80px',
            background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.3) 0%, rgba(249, 245, 241, 0.5) 100%)'
            }}
        >
            <Sparkles className="w-10 h-10" style={{ color: '#B8860B' }} />
        </div>
        <div>
            <h2 style={{ fontFamily: 'Lora, serif', fontSize: '1.5rem', color: '#4A4A4A', fontWeight: 600, marginBottom: '12px' }}>
            {i18n.messages.loginRequired || 'Đăng nhập để tiếp tục'}
            </h2>
            <p style={{ fontSize: '0.9375rem', color: '#7A7A7A', lineHeight: '1.6' }}>
            Bạn cần đăng nhập để sử dụng tính năng Thần số học và khám phá các giá trị năng lượng của mình.
            </p>
        </div>
        <Button
            onClick={() => onNavigate('ca-nhan')}
            className="w-full h-12 rounded-xl"
            style={{
            background: 'linear-gradient(135deg, rgba(232, 216, 177, 0.4) 0%, rgba(212, 197, 170, 0.35) 100%)',
            color: '#6B5B45',
            border: '1.5px solid rgba(232, 216, 177, 0.4)',
            fontWeight: 600,
            fontSize: '0.9375rem'
            }}
        >
            Đến trang Cá nhân
        </Button>
        </div>
    </div>
    </div>
);
}

if (!profile && !isEditing) {
return (
    <div 
    className="relative flex flex-col min-h-screen" 
    style={{ 
        background: '#FAF6F2'
    }}
    >
    {/* Account Menu - Top Right */}
    <div className="absolute top-4 right-4 z-20">
        <AccountMenu
        isLoggedIn={isLoggedIn}
        userData={userData}
        onLogin={() => setShowLoginScreen(true)}
        onLogout={logout}
        onBackup={backup}
        onFeedback={() => setFeedbackDialogOpen(true)}
        variant="light"
        />
    </div>

    <div className="flex-1 px-6 pt-8 pb-24 overflow-y-auto flex items-center justify-center">
        {renderCreateForm()}
    </div>
    </div>
);
}

return (
<div 
    className="relative flex flex-col min-h-screen" 
    style={{ 
    background: '#FAF6F2'
    }}
>
    {/* Login Modal */}
    {showLoginScreen && (
    <div className="fixed inset-0 z-50">
        <GoogleLoginScreen
        onLoginSuccess={() => {
            setShowLoginScreen(false);
            window.location.reload();
        }}
        onCancel={() => setShowLoginScreen(false)}
        />
    </div>
    )}

    {/* Account Menu - Top Right */}
    <div className="absolute top-4 right-4 z-20">
    <AccountMenu
        isLoggedIn={isLoggedIn}
        userData={userData}
        onLogin={() => setShowLoginScreen(true)}
        onLogout={logout}
        onBackup={backup}
        onFeedback={() => setFeedbackDialogOpen(true)}
        variant="light"
    />
    </div>

    {/* Sticky Header */}
    <div className="flex-1 px-6 pt-8 pb-24 overflow-y-auto">
    <div
    className="flex-shrink-0"
    style={{
        background: 'rgba(250, 246, 242, 0.95)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(233, 223, 210, 0.6)',
    }}
    >
    {profile && !isEditing ? (
        <div className="text-center space-y-2">
        <h2 style={{
            fontFamily: 'Lora, serif',
            fontSize: '1.5rem',
            color: '#747474',
        }}>
            {i18n.header.profile}
        </h2>
        <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px'
        }}>
            <p style={{
            fontSize: '0.875rem',
            color: '#7A7A7A',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
            }}>
            <span>{profile.full_name}</span>
            <span>•</span>
            <span>{formatDate(profile.birth_date)}</span>
            </p>
            <button
            onClick={handleEdit}
            className="interactive"
            style={{
                padding: '8px 10px',
                borderRadius: '8px',
                color: '#8B7355',
                background: 'rgba(232, 216, 177, 0.25)',
                border: '1px solid rgba(232, 216, 177, 0.4)',
                minWidth: '36px',
                minHeight: '36px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                cursor: 'pointer',
                transition: 'all 0.2s ease'
            }}
            aria-label={i18n.header.editButton}
            >
            <Edit3 size={16} />
            </button>
        </div>
        </div>
    ) : (
        <div className="text-center">
        <h2 style={{
            fontFamily: 'Lora, serif',
            fontSize: '1.5rem',
            color: '#747474',
            fontWeight: 600
        }}>
            {i18n.modal.title}
        </h2>
        </div>
    )}
    </div>
    

    {/* Scrollable Content */}
    <div
    className="flex-1"
    style={{
        overflowY: 'auto',
        WebkitOverflowScrolling: 'touch',
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
    }}
    >
    <style>{`
        .flex-1::-webkit-scrollbar {
        display: none;
        }
    `}</style>

    {isEditing ? (
        <div className="p-6">
        {renderCreateForm()}
        </div>
    ) : (
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)} className="w-full">
        {/* Tab Navigation */}
        <div className="pt-4 pb-2 sticky top-0 z-10"
            style={{
            background: 'rgba(250, 246, 242, 0.95)',
            backdropFilter: 'blur(8px)'
            }}
        >
            <TabsList
            className="grid w-full grid-cols-3 h-12"
            style={{
                background: 'rgba(232, 216, 177, 0.15)',
                border: '1px solid rgba(232, 216, 177, 0.25)',
                borderRadius: '12px',
                padding: '4px'
            }}
            >
            <TabsTrigger
                value="daily"
                className="rounded-lg data-[state=active]:shadow-sm"
                style={{
                fontSize: '0.875rem',
                fontWeight: 500
                }}
            >
                <Calendar size={16} className="mr-2" />
                {i18n.tabs.today}
            </TabsTrigger>
            <TabsTrigger
                value="profile"
                className="rounded-lg data-[state=active]:shadow-sm"
                style={{
                fontSize: '0.875rem',
                fontWeight: 500
                }}
            >
                <Sparkles size={16} className="mr-2" />
                {i18n.tabs.profile}
            </TabsTrigger>
            <TabsTrigger
                value="compatibility"
                className="rounded-lg data-[state=active]:shadow-sm"
                style={{
                fontSize: '0.875rem',
                fontWeight: 500
                }}
            >
                <Heart size={16} className="mr-2" />
                {i18n.tabs.compatibility}
            </TabsTrigger>
            </TabsList>
        </div>

        {/* Tab Content */}
        <div className="pb-6 pt-4">
            <TabsContent value="daily" className="mt-0 space-y-6">
            {/* Personal Day Section */}
            <div className="space-y-4">
                <div className="flex items-center gap-2 mb-3">
                <Badge
                    variant="secondary"
                    style={{
                    background: 'rgba(232, 216, 177, 0.2)',
                    color: '#8B7355',
                    border: '1px solid rgba(232, 216, 177, 0.3)',
                    fontSize: '0.6875rem',
                    fontWeight: 600,
                    letterSpacing: '0.5px',
                    textTransform: 'uppercase'
                    }}
                >
                    {i18n.sections.today}
                </Badge>
                </div>
                {renderDailyTab()}
            </div>

            {/* Personal Month Section - Collapsible */}
            <Collapsible open={monthOpen} onOpenChange={setMonthOpen}>
                <div
                className="rounded-2xl overflow-hidden"
                style={{
                    background: 'rgba(255, 255, 255, 0.4)',
                    border: '1px solid rgba(232, 216, 177, 0.25)'
                }}
                >
                <CollapsibleTrigger asChild>
                    <button
                    className="w-full p-4 flex items-center justify-between interactive"
                    style={{ textAlign: 'left' }}
                    >
                    <div className="flex items-center gap-3">
                        <Badge
                        variant="outline"
                        style={{
                            borderColor: 'rgba(232, 216, 177, 0.4)',
                            color: '#8B7355',
                            fontSize: '0.6875rem',
                            fontWeight: 600
                        }}
                        >
                        {i18n.sections.thisMonth}
                        </Badge>
                        <span style={{
                        fontFamily: 'Lora, serif',
                        fontSize: '1rem',
                        color: '#4A4A4A',
                        fontWeight: 600
                        }}>
                        {i18n.monthly.title}
                        </span>
                    </div>
                    <ChevronDown
                        size={18}
                        style={{
                        color: '#999',
                        transform: monthOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s'
                        }}
                    />
                    </button>
                </CollapsibleTrigger>
                <CollapsibleContent>
                    <div className="px-4 pb-4">
                    {renderMonthlyTab()}
                    </div>
                </CollapsibleContent>
                </div>
            </Collapsible>

            {/* Personal Year Section - Collapsible */}
            <Collapsible open={yearOpen} onOpenChange={setYearOpen}>
                <div
                className="rounded-2xl overflow-hidden"
                style={{
                    background: 'rgba(255, 255, 255, 0.4)',
                    border: '1px solid rgba(232, 216, 177, 0.25)'
                }}
                >
                <CollapsibleTrigger asChild>
                    <button
                    className="w-full p-4 flex items-center justify-between interactive"
                    style={{ textAlign: 'left' }}
                    >
                    <div className="flex items-center gap-3">
                        <Badge
                        variant="outline"
                        style={{
                            borderColor: 'rgba(232, 216, 177, 0.4)',
                            color: '#8B7355',
                            fontSize: '0.6875rem',
                            fontWeight: 600
                        }}
                        >
                        {i18n.sections.thisYear}
                        </Badge>
                        <span style={{
                        fontFamily: 'Lora, serif',
                        fontSize: '1rem',
                        color: '#4A4A4A',
                        fontWeight: 600
                        }}>
                        {i18n.yearly.title}
                        </span>
                    </div>
                    <ChevronDown
                        size={18}
                        style={{
                        color: '#999',
                        transform: yearOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s'
                        }}
                    />
                    </button>
                </CollapsibleTrigger>
                <CollapsibleContent>
                    <div className="px-4 pb-4">
                    {renderYearlyTab()}
                    </div>
                </CollapsibleContent>
                </div>
            </Collapsible>
            </TabsContent>

            <TabsContent value="profile" className="mt-0">
            {renderEnhancedProfileTab()}
            </TabsContent>

            <TabsContent value="compatibility" className="mt-0">
            {renderCompatibilityTab()}
            </TabsContent>
        </div>
        </Tabs>
    )}
    </div>

    {/* Share Dialog */}
    <ShareDialog
    open={shareDialogOpen}
    onOpenChange={setShareDialogOpen}
    shareUrl={shareUrl}
    title="Kết quả tính độ hợp"
    text={compatibilityScore && profile && theirLifePathNumber && selectedRelationType
        ? `Độ hợp giữa Số ${profile.life_path_number} và Số ${theirLifePathNumber} là ${compatibilityScore}%!`
        : 'Kết quả tính độ hợp của tôi'
    }
    />

    {/* Feedback Dialog */}
    <FeedbackDialog
    open={feedbackDialogOpen}
    onOpenChange={setFeedbackDialogOpen}
    context={{ screen: 'numerology' }}
    />
    </div>
</div>
);
}
