import React from 'react';
import ReactMarkdown from 'react-markdown';

interface MarkdownProps {
    content: string;
    className?: string;
}

export function MarkdownContent({ content, className = '' }: MarkdownProps) {
    const components: Record<string, React.ComponentType<any>> = {
        p: ({ children }: { children: React.ReactNode }) => (
            <p
                style={{
                    fontSize: '0.875rem',
                    color: '#4A4A4A',
                    lineHeight: 1.6,
                    marginBottom: '1.25rem',
                }}
            >
                {children}
            </p>
        ),
        strong: ({ children }: { children: React.ReactNode }) => (
            <strong style={{ fontWeight: 600, color: '#4A4A4A' }}>{children}</strong>
        ),
        em: ({ children }: { children: React.ReactNode }) => (
            <em style={{ fontStyle: 'italic', color: '#7A7A7A' }}>{children}</em>
        ),
        ul: ({ children }: { children: React.ReactNode }) => (
            <ul style={{ marginLeft: '1rem', listStyleType: 'disc' }}>{children}</ul>
        ),
        li: ({ children }: { children: React.ReactNode }) => (
            <li
                style={{
                    fontSize: '0.875rem',
                    color: '#4A4A4A',
                    lineHeight: 1.6,
                    marginBottom: '0.25rem',
                }}
            >
                {children}
            </li>
        ),
    };

    return (
        <div className={className}>
            <ReactMarkdown components={components}>{content}</ReactMarkdown>
        </div>
    );
}

export default MarkdownContent;
