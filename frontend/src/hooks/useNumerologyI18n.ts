import { useTranslation } from 'react-i18next';

export function useNumerologyI18n() {
    const { t } = useTranslation('numerology');

    return {
        modal: {
            title: t('modal.title'),
            description: t('modal.description'),
            loading: t('modal.loading'),
            loadingHint: t('modal.loadingHint'),
        },
        form: {
            labels: {
                fullName: t('form.labels.fullName'),
                birthDate: t('form.labels.birthDate'),
            },
            placeholders: {
                fullName: t('form.placeholders.fullName'),
                birthDate: t('form.placeholders.birthDate'),
            },
            errors: {
                fullNameRequired: t('form.errors.fullNameRequired'),
                birthDateRequired: t('form.errors.birthDateRequired'),
                invalidDate: t('form.errors.invalidDate'),
            },
            buttons: {
                discover: t('form.buttons.discover'),
                update: t('form.buttons.update'),
                cancel: t('form.buttons.cancel'),
                close: t('form.buttons.close'),
            },
        },
        header: {
            profile: t('header.profile'),
            editButton: t('header.editButton'),
        },
        sections: {
            today: t('sections.today'),
            thisMonth: t('sections.thisMonth'),
            thisYear: t('sections.thisYear'),
        },
        badges: {
            today: t('badges.today'),
            thisMonth: t('badges.thisMonth'),
            thisYear: t('badges.thisYear'),
        },
        daily: {
            title: t('daily.title'),
            journalPrompt: t('daily.journalPrompt'),
            tarotSuggestion: t('daily.tarotSuggestion'),
            primaryAction: t('daily.primaryAction'),
        },
        monthly: {
            title: t('monthly.title'),
            insight: t('monthly.insight'),
            tarotSuggestion: t('monthly.tarotSuggestion'),
            journalPrompts: t('monthly.journalPrompts'),
        },
        yearly: {
            title: t('yearly.title'),
            insight: t('yearly.insight'),
            description: t('yearly.description'),
        },
        buttons: {
            journal: t('buttons.journal'),
            tarot: t('buttons.tarot'),
            viewMore: t('buttons.viewMore'),
            showLess: t('buttons.showLess'),
        },
        footer: {
            affirmation: t('footer.affirmation'),
            tooltip: t('footer.tooltip'),
        },
        card: {
            empty: {
                title: t('card.empty.title'),
                subtitle: t('card.empty.subtitle'),
                button: t('card.empty.button'),
            },
            loaded: {
                title: t('card.loaded.title'),
                subtitle: t('card.loaded.subtitle'),
            },
        },
        messages: {
            loginRequired: t('messages.loginRequired'),
            success: t('messages.success'),
            error: t('messages.error'),
            actionTracked: t('messages.actionTracked'),
        },
        numbers: {
            1: {
                title: t('numbers.1.title'),
                dailyMessage: t('numbers.1.dailyMessage'),
                description: t('numbers.1.description'),
            },
            2: {
                title: t('numbers.2.title'),
                dailyMessage: t('numbers.2.dailyMessage'),
                description: t('numbers.2.description'),
            },
            3: {
                title: t('numbers.3.title'),
                dailyMessage: t('numbers.3.dailyMessage'),
                description: t('numbers.3.description'),
            },
            4: {
                title: t('numbers.4.title'),
                dailyMessage: t('numbers.4.dailyMessage'),
                description: t('numbers.4.description'),
            },
            5: {
                title: t('numbers.5.title'),
                dailyMessage: t('numbers.5.dailyMessage'),
                description: t('numbers.5.description'),
            },
            6: {
                title: t('numbers.6.title'),
                dailyMessage: t('numbers.6.dailyMessage'),
                description: t('numbers.6.description'),
            },
            7: {
                title: t('numbers.7.title'),
                dailyMessage: t('numbers.7.dailyMessage'),
                description: t('numbers.7.description'),
            },
            8: {
                title: t('numbers.8.title'),
                dailyMessage: t('numbers.8.dailyMessage'),
                description: t('numbers.8.description'),
            },
            9: {
                title: t('numbers.9.title'),
                dailyMessage: t('numbers.9.dailyMessage'),
                description: t('numbers.9.description'),
            },
        },
        lifePathNumbers: {
            meaning: t('lifePathNumbers.meaning'),
            description: t('lifePathNumbers.description'),
        },
        destinyNumbers: {
            meaning: t('destinyNumbers.meaning'),
            description: t('destinyNumbers.description'),
        },
        soulNumbers: {
            meaning: t('soulNumbers.meaning'),
            description: t('soulNumbers.description'),
        },
        personalityNumbers: {
            meaning: t('personalityNumbers.meaning'),
            description: t('personalityNumbers.description'),
        },
    };
}
