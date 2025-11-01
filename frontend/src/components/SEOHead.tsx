import { useLocation } from 'react-router-dom';

export function SEOHead() {
    const location = useLocation();

    const getMetaData = () => {
        const baseUrl = 'https://healinglinh.life';
        const pagePath = location.pathname;

        const metaMap: Record<string, any> = {
            '/': {
                title: 'Healing Minimal - Hành Trình Chữa Lành Mỗi Ngày',
                description: 'Bắt đầu hành trình chữa lành mỗi ngày với trải bài tarot, viết nhật ký cảm xúc và thực hành lòng biết ơn.',
                url: baseUrl,
            },
            '/cam-xuc': {
                title: 'Nhật Ký Cảm Xúc - Healing Minimal',
                description: 'Ghi lại cảm xúc, nhận diện những gì bạn đang cảm thấy.',
                url: `${baseUrl}/cam-xuc`,
            },
            '/biet-on': {
                title: 'Biết Ơn - Thực Hành Lòng Biết Ơn Hàng Ngày',
                description: 'Tìm thấy những điều đáng biết ơn và biến chúng thành năng lượng tích cực.',
                url: `${baseUrl}/biet-on`,
            },
            '/tarot': {
                title: 'Trải Bài Tarot - Tìm Hiểu Chính Mình',
                description: 'Nhận lấy thông điệp từ tarot để hướng dẫn hành trình chữa lành.',
                url: `${baseUrl}/tarot`,
            },
            '/ca-nhan': {
                title: 'Trang Cá Nhân - Healing Minimal',
                description: 'Xem lịch sử, thống kê và thành tựu của bạn.',
                url: `${baseUrl}/ca-nhan`,
            },
            '/bai-viet': {
                title: 'Bài Viết - Chủ Đề Về Chữa Lành & Sự Chăm Sóc Bản Thân',
                description: 'Khám phá những bài viết giúp bạn nuôi dưỡng tâm hồn.',
                url: `${baseUrl}/bai-viet`,
            },
        };

        return metaMap[pagePath] || metaMap['/'];
    };

    const meta = getMetaData();

    return (
        <>
            <script type="application/ld+json">
                {JSON.stringify({
                    "@context": "https://schema.org",
                    "@type": "WebApplication",
                    "name": "Healing Minimal",
                    "description": meta.description,
                    "url": meta.url,
                    "applicationCategory": "HealthApplication",
                })}
            </script>
        </>
    );
}