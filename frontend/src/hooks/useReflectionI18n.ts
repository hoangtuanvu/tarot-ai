import { useTranslation } from 'react-i18next';

export function useReflectionI18n() {
    const { t } = useTranslation('reflection');

    const prompts = t('prompts', { returnObjects: true }) as string[];
    const affirmations = t('affirmations', { returnObjects: true }) as string[];

    const getRandomPrompt = () => {
        if (!Array.isArray(prompts)) return '';
        return prompts[Math.floor(Math.random() * prompts.length)];
    };

    const getRandomAffirmation = () => {
        if (!Array.isArray(affirmations)) return '';
        return affirmations[Math.floor(Math.random() * affirmations.length)];
    };

    return {
        header: {
            title: t('header.title'),
            subtitle: t('header.subtitle'),
        },
        cta: {
            title: t('cta.title'),
            description: t('cta.description'),
            buttonWithPause: t('cta.button_with_pause'),
            buttonDirect: t('cta.button_direct'),
        },
        breathing: {
            inhale: t('breathing.inhale'),
            exhale: t('breathing.exhale'),
            hint: t('breathing.hint'),
            skip: t('breathing.skip'),
        },
        writing: {
            placeholder: t('writing.placeholder'),
            characterCounter: (count: number) => t('writing.character_counter', { count }),
            characterHint: t('writing.character_hint'),
            goodLength: t('writing.good_length'),
            clear: t('writing.clear'),
            close: t('writing.close'),
            save: t('writing.save'),
            saving: t('writing.saving'),
        },
        tarotCta: {
            question: t('tarot_cta.question'),
            reflect: t('tarot_cta.reflect'),
            home: t('tarot_cta.home'),
        },
        history: {
            title: t('history.title'),
            count: (count: number) => t('history.count', { count }),
            empty: t('history.empty'),
            affirmation: t('history.affirmation'),
            gratitudeLabel: t('history.gratitude_label'),
        },
        prompts,
        affirmations,
        getRandomPrompt,
        getRandomAffirmation,
        messages: {
            loading: t('messages.loading'),
        },
    };
}
