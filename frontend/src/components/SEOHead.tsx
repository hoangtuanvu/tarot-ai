export function SEOHead() {
    return (
        <>
            {/* JSON-LD Schema for Organization */}
            <script type="application/ld+json">
                {JSON.stringify({
                    "@context": "https://schema.org",
                    "@type": "WebApplication",
                    "name": "Healing Minimal",
                    "description": "Bắt đầu hành trình chữa lành mỗi ngày với trải bài tarot có hướng dẫn, viết nhật ký cảm xúc và thực hành lòng biết ơn.",
                    "url": "https://healinglinh.life",
                    "applicationCategory": "HealthApplication",
                    "operatingSystem": "Web, Android, iOS",
                    "offers": {
                        "@type": "Offer",
                        "price": "0",
                        "priceCurrency": "USD"
                    },
                    "aggregateRating": {
                        "@type": "AggregateRating",
                        "ratingValue": "4.8",
                        "ratingCount": "250"
                    }
                })}
            </script>

            {/* JSON-LD Schema for Organization */}
            <script type="application/ld+json">
                {JSON.stringify({
                    "@context": "https://schema.org",
                    "@type": "Organization",
                    "name": "Healing Minimal",
                    "url": "https://healinglinh.life",
                    "logo": "https://healinglinh.life/logo.svg",
                    "sameAs": [
                        "https://instagram.com/healingminimal",
                        "https://facebook.com/healingminimal"
                    ]
                })}
            </script>
        </>
    );
}