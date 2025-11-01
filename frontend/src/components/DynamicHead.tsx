import React from 'react';

interface DynamicHeadProps {
    title?: string;
    description?: string;
    image?: string;
    url?: string;
    type?: 'website' | 'article' | 'app';
}

export function useDynamicHead(props: DynamicHeadProps) {
    React.useEffect(() => {
        // Update title
        if (props.title) {
            document.title = props.title;
        }

        // Update meta tags
        const updateMeta = (property: string, content: string) => {
            let element = document.querySelector(`meta[property="${property}"]`);
            if (!element) {
                element = document.createElement('meta');
                element.setAttribute('property', property);
                document.head.appendChild(element);
            }
            element.setAttribute('content', content);
        };

        if (props.description) {
            updateMeta('og:description', props.description);
            document.querySelector('meta[name="description"]')?.setAttribute('content', props.description);
        }

        if (props.image) {
            updateMeta('og:image', props.image);
        }

        if (props.url) {
            updateMeta('og:url', props.url);
        }

        if (props.type) {
            updateMeta('og:type', props.type);
        }
    }, [props]);
}