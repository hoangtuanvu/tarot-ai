import { useTranslation } from 'react-i18next';

export function useTarotI18n() {
    const { t } = useTranslation('tarot');

    return {
        header: {
            title: t('header.title'),
            subtitle: t('header.subtitle'),
            readingTitle: t('header.reading_title'),
        },
        loadingSpinner: {
            analyzing: t('loading_spinner.analyzing'),
            energizing: t('loading_spinner.energizing'),
        },
        breathing: {
            title: t('breathing.title'),
            description: t('breathing.description'),
            button: t('breathing.button'),
            info: t('breathing.info'),
            cycle: (count: number) => t('breathing.cycle', { count }),
            state: {
                inhale: t('breathing.state.inhale'),
                hold: t('breathing.state.hold'),
                exhale: t('breathing.state.exhale'),
            },
            completed: t('breathing.completed'),
            hint: t('breathing.hint'),
        },
        input: {
            placeholder: t('input.placeholder'),
            characterHint: t('input.characterHint'),
            characterCounter: (count: number) => t('input.characterCounter', { count }),
            requiredAsk: t('input.requiredAsk'),
            good: t('input.good'),
            clear: t('input.clear'),
            suggestions: t('input.suggestions'),
            example1: t('input.example1'),
            example2: t('input.example2'),
            example3: t('input.example3'),
            button: t('input.button'),
            buttonDisabled: t('input.buttonDisabled'),
        },
        spreadSelect: {
            header: t('spreadSelect.header'),
            subtitle: t('spreadSelect.subtitle'),
            analyzing: t('spreadSelect.analyzing'),
            reason: (reason: string) => t('spreadSelect.reason', { reason }),
            positionPreview: (count: number) => t('spreadSelect.positionPreview', { count }),
        },
        reading: {
            progress: (revealed: number, total: number) => t('reading.progress', { revealed, total }),
            allRevealed: t('reading.allRevealed'),
            hint: t('reading.hint'),
            tapToOpen: t('reading.tapToOpen'),
            loadingCard: t('reading.loadingCard'),
            summarizeButton: t('reading.summarizeButton'),
            summarizing: t('reading.summarizing'),
        },
        card: {
            position: t('card.position'),
            reversed: t('card.reversed'),
            tapToExpand: t('card.tapToExpand'),
            healingMessage: t('card.healingMessage'),
        },
        summary: {
            header: t('summary.header'),
            advice: {
                title: t('summary.advice.title'),
                item: t('summary.advice.item'),
            },
            cautions: {
                title: t('summary.cautions.title'),
                item: t('summary.cautions.item'),
            },
            energy: {
                title: t('summary.energy.title'),
                item: t('summary.energy.item'),
            },
            details: t('summary.details'),
            followUp: {
                button: t('summary.followUp.button'),
                title: t('summary.followUp.title'),
                subtitle: t('summary.followUp.subtitle'),
                suggestedSpread: t('summary.followUp.suggestedSpread'),
                suggestedSpreadDesc: t('summary.followUp.suggestedSpreadDesc'),
                customQuestion: t('summary.followUp.customQuestion'),
                customQuestionDesc: t('summary.followUp.customQuestionDesc'),
                newReading: t('summary.followUp.newReading'),
                newReadingDesc: t('summary.followUp.newReadingDesc'),
                back: t('summary.followUp.back'),
            },
        },
        clarify: {
            spreadSelect: {
                header: t('clarify.spreadSelect.header'),
                subtitle: t('clarify.spreadSelect.subtitle'),
                context: t('clarify.spreadSelect.context'),
            },
            questionInput: {
                header: t('clarify.questionInput.header'),
                placeholder: t('clarify.questionInput.placeholder'),
                hint: t('clarify.questionInput.hint'),
            },
            reading: {
                header: t('clarify.reading.header'),
            },
        },
        completion: {
            affirmation: t('completion.affirmation'),
            reflection: {
                title: t('completion.reflection.title'),
                placeholder: t('completion.reflection.placeholder'),
                button: t('completion.reflection.button'),
            },
        },
        share: {
            title: t('share.title'),
            subtitle: t('share.subtitle'),
            copy: t('share.copy'),
            copyLink: t('share.copyLink'),
            copyDescription: t('share.copyDescription'),
            copied: t('share.copied'),
            copiedDesc: t('share.copiedDesc'),
            shareApp: t('share.shareApp'),
            shareAppDesc: t('share.shareAppDesc'),
            linkLabel: t('share.linkLabel'),
            info: t('share.info'),
            error: t('share.error'),
            cardTitle: t('share.cardTitle'),
            cardText: t('share.cardText'),
            recommendations: t('share.recommendations'),
            cautions: t('share.cautions'),
            energy: t('share.energy'),
            shared_by: t('share.shared_by'),
        },
        spreads: {
            threeCard: {
                name: t('spreads.threeCard.name'),
                description: t('spreads.threeCard.description'),
            },
            fiveCard: {
                name: t('spreads.fiveCard.name'),
                description: t('spreads.fiveCard.description'),
            },
            singleCard: {
                name: t('spreads.singleCard.name'),
                description: t('spreads.singleCard.description'),
            },
            clarityThree: {
                name: t('spreads.clarityThree.name'),
                description: t('spreads.clarityThree.description'),
            },
            actionThree: {
                name: t('spreads.actionThree.name'),
                description: t('spreads.actionThree.description'),
            },
        },
        emotions: {
            peaceful: t('emotions.peaceful'),
            hopeful: t('emotions.hopeful'),
            grateful: t('emotions.grateful'),
            reflective: t('emotions.reflective'),
            strengthened: t('emotions.strengthened'),
            calm: t('emotions.calm'),
        },
        messages: {
            loading: t('messages.loading'),
            error: t('messages.error'),
            success: t('messages.success'),
            followUpReading: t('messages.followUpReading'),
            previousQuestion: t('messages.previousQuestion'),
        },
    };
}
