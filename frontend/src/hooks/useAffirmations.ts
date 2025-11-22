import { useTranslation } from 'react-i18next';

export function useAffirmations() {
    const { t } = useTranslation('navigation');

    const affirmations = t('affirmations', { returnObjects: true }) as string[];

    const getTodayAffirmation = () => {
        if (!Array.isArray(affirmations)) return '';
        const dayOfYear = Math.floor(
            (new Date().getTime() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
        );
        return affirmations[dayOfYear % affirmations.length];
    };

    return {
        affirmations,
        getTodayAffirmation,
    };
}
