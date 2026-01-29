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
            createProfileFirst: t('messages.createProfileFirst'),
            requireLogin: t('messages.requireLogin'),
            noDataToday: t('messages.noDataToday'),
            noDataMonth: t('messages.noDataMonth'),
            noDataYear: t('messages.noDataYear'),
            cannotCopyAuto: t('messages.cannotCopyAuto'),
        },
        tabs: {
            today: t('tabs.today'),
            profile: t('tabs.profile'),
            compatibility: t('tabs.compatibility'),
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
        compatibility: {
            title: t('compatibility.title'),
            theirBirthday: t('compatibility.theirBirthday'),
            calculateButton: t('compatibility.calculateButton'),
            calculating: t('compatibility.calculating'),
            success: t('compatibility.success'),
            historyTitle: t('compatibility.historyTitle'),
            historyEmpty: t('compatibility.historyEmpty'),
            historyLoading: t('compatibility.historyLoading'),
            relationshipTypes: {
                crush: {
                    label: t('compatibility.relationshipTypes.crush.label'),
                    desc: t('compatibility.relationshipTypes.crush.desc'),
                },
                partner: {
                    label: t('compatibility.relationshipTypes.partner.label'),
                    desc: t('compatibility.relationshipTypes.partner.desc'),
                },
                friend: {
                    label: t('compatibility.relationshipTypes.friend.label'),
                    desc: t('compatibility.relationshipTypes.friend.desc'),
                },
                family: {
                    label: t('compatibility.relationshipTypes.family.label'),
                    desc: t('compatibility.relationshipTypes.family.desc'),
                },
                colleague: {
                    label: t('compatibility.relationshipTypes.colleague.label'),
                    desc: t('compatibility.relationshipTypes.colleague.desc'),
                },
            },
            sections: {
                energyExplanation: t('compatibility.sections.energyExplanation'),
                coreStrength: t('compatibility.sections.coreStrength'),
                growthArea: t('compatibility.sections.growthArea'),
                personalMessage: t('compatibility.sections.personalMessage'),
                loading: t('compatibility.sections.loading'),
            },
        },
        lifePathProfile: {
            title: t('lifePathProfile.title'),
            strengthsTitle: t('lifePathProfile.strengthsTitle'),
            challengesTitle: t('lifePathProfile.challengesTitle'),
            relationshipTitle: t('lifePathProfile.relationshipTitle'),
            1: {
                mission: t('lifePathProfile.1.mission'),
                strengths: [
                    t('lifePathProfile.1.strengths.0'),
                    t('lifePathProfile.1.strengths.1'),
                    t('lifePathProfile.1.strengths.2'),
                ],
                challenges: [
                    t('lifePathProfile.1.challenges.0'),
                    t('lifePathProfile.1.challenges.1'),
                    t('lifePathProfile.1.challenges.2'),
                ],
                relationships: t('lifePathProfile.1.relationships'),
                affirmation: t('lifePathProfile.1.affirmation'),
                emotionalNote: t('lifePathProfile.1.emotionalNote'),
            },
            2: {
                mission: t('lifePathProfile.2.mission'),
                strengths: [
                    t('lifePathProfile.2.strengths.0'),
                    t('lifePathProfile.2.strengths.1'),
                    t('lifePathProfile.2.strengths.2'),
                ],
                challenges: [
                    t('lifePathProfile.2.challenges.0'),
                    t('lifePathProfile.2.challenges.1'),
                    t('lifePathProfile.2.challenges.2'),
                ],
                relationships: t('lifePathProfile.2.relationships'),
                affirmation: t('lifePathProfile.2.affirmation'),
                emotionalNote: t('lifePathProfile.2.emotionalNote'),
            },
            3: {
                mission: t('lifePathProfile.3.mission'),
                strengths: [
                    t('lifePathProfile.3.strengths.0'),
                    t('lifePathProfile.3.strengths.1'),
                    t('lifePathProfile.3.strengths.2'),
                ],
                challenges: [
                    t('lifePathProfile.3.challenges.0'),
                    t('lifePathProfile.3.challenges.1'),
                    t('lifePathProfile.3.challenges.2'),
                ],
                relationships: t('lifePathProfile.3.relationships'),
                affirmation: t('lifePathProfile.3.affirmation'),
                emotionalNote: t('lifePathProfile.3.emotionalNote'),
            },
            4: {
                mission: t('lifePathProfile.4.mission'),
                strengths: [
                    t('lifePathProfile.4.strengths.0'),
                    t('lifePathProfile.4.strengths.1'),
                    t('lifePathProfile.4.strengths.2'),
                ],
                challenges: [
                    t('lifePathProfile.4.challenges.0'),
                    t('lifePathProfile.4.challenges.1'),
                    t('lifePathProfile.4.challenges.2'),
                ],
                relationships: t('lifePathProfile.4.relationships'),
                affirmation: t('lifePathProfile.4.affirmation'),
                emotionalNote: t('lifePathProfile.4.emotionalNote'),
            },
            5: {
                mission: t('lifePathProfile.5.mission'),
                strengths: [
                    t('lifePathProfile.5.strengths.0'),
                    t('lifePathProfile.5.strengths.1'),
                    t('lifePathProfile.5.strengths.2'),
                ],
                challenges: [
                    t('lifePathProfile.5.challenges.0'),
                    t('lifePathProfile.5.challenges.1'),
                    t('lifePathProfile.5.challenges.2'),
                ],
                relationships: t('lifePathProfile.5.relationships'),
                affirmation: t('lifePathProfile.5.affirmation'),
                emotionalNote: t('lifePathProfile.5.emotionalNote'),
            },
            6: {
                mission: t('lifePathProfile.6.mission'),
                strengths: [
                    t('lifePathProfile.6.strengths.0'),
                    t('lifePathProfile.6.strengths.1'),
                    t('lifePathProfile.6.strengths.2'),
                ],
                challenges: [
                    t('lifePathProfile.6.challenges.0'),
                    t('lifePathProfile.6.challenges.1'),
                    t('lifePathProfile.6.challenges.2'),
                ],
                relationships: t('lifePathProfile.6.relationships'),
                affirmation: t('lifePathProfile.6.affirmation'),
                emotionalNote: t('lifePathProfile.6.emotionalNote'),
            },
            7: {
                mission: t('lifePathProfile.7.mission'),
                strengths: [
                    t('lifePathProfile.7.strengths.0'),
                    t('lifePathProfile.7.strengths.1'),
                    t('lifePathProfile.7.strengths.2'),
                ],
                challenges: [
                    t('lifePathProfile.7.challenges.0'),
                    t('lifePathProfile.7.challenges.1'),
                    t('lifePathProfile.7.challenges.2'),
                ],
                relationships: t('lifePathProfile.7.relationships'),
                affirmation: t('lifePathProfile.7.affirmation'),
                emotionalNote: t('lifePathProfile.7.emotionalNote'),
            },
            8: {
                mission: t('lifePathProfile.8.mission'),
                strengths: [
                    t('lifePathProfile.8.strengths.0'),
                    t('lifePathProfile.8.strengths.1'),
                    t('lifePathProfile.8.strengths.2'),
                ],
                challenges: [
                    t('lifePathProfile.8.challenges.0'),
                    t('lifePathProfile.8.challenges.1'),
                    t('lifePathProfile.8.challenges.2'),
                ],
                relationships: t('lifePathProfile.8.relationships'),
                affirmation: t('lifePathProfile.8.affirmation'),
                emotionalNote: t('lifePathProfile.8.emotionalNote'),
            },
            9: {
                mission: t('lifePathProfile.9.mission'),
                strengths: [
                    t('lifePathProfile.9.strengths.0'),
                    t('lifePathProfile.9.strengths.1'),
                    t('lifePathProfile.9.strengths.2'),
                ],
                challenges: [
                    t('lifePathProfile.9.challenges.0'),
                    t('lifePathProfile.9.challenges.1'),
                    t('lifePathProfile.9.challenges.2'),
                ],
                relationships: t('lifePathProfile.9.relationships'),
                affirmation: t('lifePathProfile.9.affirmation'),
                emotionalNote: t('lifePathProfile.9.emotionalNote'),
            },
        },
    };
}
