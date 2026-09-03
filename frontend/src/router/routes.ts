export type RouteId =
    | 'home'
    | 'cam-xuc'
    | 'tarot'
    | 'biet-on'
    | 'ca-nhan'
    | 'bai-viet'
    | 'bai-viet-detail'
    | 'onboarding'
    | 'tarot-share'
    | 'numerology'
    | 'numerology-share'
    | 'saved-posts'
    | 'admin-articles'
    | 'admin-dashboard'
    | 'admin-articles-new'
    | 'admin-articles-edit';

export interface RouteConfig {
    id: RouteId;
    path: string;
    label: string;
    icon?: string;
    color: string;
    gradient: string;
    category: 'main' | 'sub' | 'detail' | 'util';
    requiresAuth: boolean;
    description: string;
}

export const routes: Record<RouteId, RouteConfig> = {
    home: {
        id: 'home',
        path: '/',
        label: 'Hôm nay',
        icon: '🏡',
        color: '#E9DFD2',
        gradient: 'linear-gradient(135deg, #E9DFD2 0%, #F9F5F1 100%)',
        category: 'main',
        requiresAuth: true,
        description: 'Hành trình chữa lành của bạn',
    },
    'cam-xuc': {
        id: 'cam-xuc',
        path: '/cam-xuc',
        label: 'Cảm Xúc',
        icon: '💭',
        color: '#E9DFD2',
        gradient: 'linear-gradient(180deg, #F9F5F1 0%, #EDE8E3 50%, #E8E3E0 100%)',
        category: 'main',
        requiresAuth: true,
        description: 'Viết nhật ký và khám phá cảm xúc',
    },
    tarot: {
        id: 'tarot',
        path: '/tarot',
        label: 'Tarot',
        icon: '🔮',
        color: '#C9E5E9',
        gradient: 'linear-gradient(135deg, #D4C5E8 0%, #B8E5E8 100%)',
        category: 'main',
        requiresAuth: true,
        description: 'Trải bài và tìm hiểu chính mình',
    },
    'biet-on': {
        id: 'biet-on',
        path: '/biet-on',
        label: 'Biết Ơn',
        icon: '💝',
        color: '#FBE7D5',
        gradient: 'linear-gradient(180deg, #F9F5F1 0%, #ffeae2ff 100%)',
        category: 'main',
        requiresAuth: true,
        description: 'Thực hành lòng biết ơn hàng ngày',
    },
    'ca-nhan': {
        id: 'ca-nhan',
        path: '/ca-nhan',
        label: 'Tôi',
        icon: '👤',
        color: '#E6DFEF',
        gradient: 'linear-gradient(135deg, #E6DFEF 0%, #F0EBF5 100%)',
        category: 'main',
        requiresAuth: true,
        description: 'Hồ sơ và thống kê cá nhân',
    },
    'bai-viet': {
        id: 'bai-viet',
        path: '/bai-viet',
        label: 'Bài Viết',
        icon: '📚',
        color: '#E6DFEF',
        gradient: 'linear-gradient(135deg, #E6DFEF 0%, #F0EBF5 100%)',
        category: 'sub',
        requiresAuth: false,
        description: 'Bài viết chữa lành và hướng dẫn',
    },
    'bai-viet-detail': {
        id: 'bai-viet-detail',
        path: '/bai-viet/:id',
        label: 'Chi Tiết Bài Viết',
        color: '#E6DFEF',
        gradient: 'linear-gradient(135deg, #E6DFEF 0%, #F0EBF5 100%)',
        category: 'detail',
        requiresAuth: false,
        description: 'Bài viết chi tiết',
    },
    onboarding: {
        id: 'onboarding',
        path: '/start',
        label: 'Khởi Động',
        icon: '✨',
        color: '#E6DFEF',
        gradient: 'linear-gradient(135deg, #E6DFEF 0%, #F0EBF5 100%)',
        category: 'main',
        requiresAuth: false,
        description: 'Hướng dẫn khởi động',
    },
    'tarot-share': {
        id: 'tarot-share',
        path: '/tarot/share/:shareToken',
        label: 'Chia sẻ Tarot',
        icon: '🔗',
        gradient: 'linear-gradient(135deg, #E6DFEF 0%, #F0EBF5 100%)',
        category: 'util',
        requiresAuth: false,
        description: 'Xem bài Tarot được chia sẻ'
    },
    'numerology': {
        id: 'numerology',
        path: '/numerology',
        label: 'Thần Số Học',
        icon: '🔢',
        gradient: 'linear-gradient(180deg, #F9F5F1 0%, #ffeae2ff 100%)',
        category: 'main',
        requiresAuth: false,
        description: 'Khám phá năng lượng thần số học',
    },
    'numerology-share': {
        id: 'numerology-share',
        path: '/numerology/share/:shareToken',
        label: 'Chia sẻ Độ hợp',
        icon: '🔗',
        gradient: 'linear-gradient(135deg, #D4C5E8 0%, #E6DFEF 100%)',
        category: 'util',
        requiresAuth: false,
        description: 'Xem kết quả tính độ hợp được chia sẻ'
    },
    'saved-posts': {
        id: 'saved-posts',
        path: '/saved-posts',
        label: 'Bài Viết Đã Lưu',
        icon: '🔖',
        color: '#E6DFEF',
        gradient: 'linear-gradient(135deg, #E6DFEF 0%, #F0EBF5 100%)',
        category: 'main',
        requiresAuth: true,
        description: 'Xem các bài viết đã lưu',
    },
    'admin-articles': {
        id: 'admin-articles',
        path: '/admin/bai-viet',
        label: 'Quản trị bài viết',
        icon: '🛠️',
        color: '#E6DFEF',
        gradient: 'linear-gradient(135deg, #E6DFEF 0%, #F0EBF5 100%)',
        category: 'detail',
        requiresAuth: true,
        description: 'Tạo và quản lý bài viết',
    },
    'admin-dashboard': {
        id: 'admin-dashboard',
        path: '/admin',
        label: 'Admin Dashboard',
        color: '#E6DFEF',
        gradient: 'linear-gradient(135deg, #E6DFEF 0%, #F0EBF5 100%)',
        category: 'util',
        requiresAuth: true,
        description: 'Article CMS dashboard',
    },
    'admin-articles-new': {
        id: 'admin-articles-new',
        path: '/admin/bai-viet/moi',
        label: 'New Article',
        color: '#E6DFEF',
        gradient: 'linear-gradient(135deg, #E6DFEF 0%, #F0EBF5 100%)',
        category: 'util',
        requiresAuth: true,
        description: 'Create a new article',
    },
    'admin-articles-edit': {
        id: 'admin-articles-edit',
        path: '/admin/bai-viet/:id/sua',
        label: 'Edit Article',
        color: '#E6DFEF',
        gradient: 'linear-gradient(135deg, #E6DFEF 0%, #F0EBF5 100%)',
        category: 'util',
        requiresAuth: true,
        description: 'Edit an existing article',
    },
};

export const getRoutePath = (routeId: RouteId, params?: Record<string, string | number>): string => {
    const config = routes[routeId];
    if (!config) {
        console.warn(`Route "${routeId}" not found, defaulting to home`);
        return '/';
    }

    let path = config.path;
    if (params) {
        Object.entries(params).forEach(([key, value]) => {
            path = path.replace(`:${key}`, String(value));
        });
    }

    if (routeId === 'tarot-share' && params?.shareToken) {
        return `/tarot/share/${params.shareToken}`;
    }

    return path;
};

export const parsePathToRoute = (path: string): { routeId: RouteId; params: Record<string, string> } | null => {
    const cleanPath = path.split('?')[0].replace(/\/$/, '') || '/';

    // Try exact matches first
    const exactMatch = Object.entries(routes).find(([_, config]) => config.path === cleanPath);
    if (exactMatch) {
        return { routeId: exactMatch[0] as RouteId, params: {} };
    }

    // Try pattern matches
    const sortedRoutes = Object.entries(routes)
        .filter(([_, config]) => config.path.includes(':'))
        .sort((a, b) => {
            const aDepth = a[1].path.split('/').length;
            const bDepth = b[1].path.split('/').length;
            return bDepth - aDepth;
        });

    for (const [routeId, config] of sortedRoutes) {
        const pattern = config.path
            .split('/')
            .map(segment => {
                if (segment.startsWith(':')) {
                    return '(?<' + segment.slice(1) + '>[^\\/]+)';
                }
                return segment === '' ? '' : segment;
            })
            .filter(Boolean)
            .join('\\/');

        const regex = new RegExp(`^\\/${pattern}$`);
        const match = cleanPath.match(regex);

        if (match) {
            return {
                routeId: routeId as RouteId,
                params: match.groups || {},
            };
        }
    }

    // Special handling for tarot share
    const shareMatch = cleanPath.match(/^\/tarot\/share\/([a-zA-Z0-9_-]+)$/);
    if (shareMatch) {
        return {
            routeId: 'tarot-share' as RouteId,
            params: { shareToken: shareMatch[1] }
        };
    }

    return null;
};

export const getRouteConfig = (routeId: RouteId) => routes[routeId];