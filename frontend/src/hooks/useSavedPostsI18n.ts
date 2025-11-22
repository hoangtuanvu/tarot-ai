import { useTranslation } from 'react-i18next';

export function useSavedPostsI18n() {
    const { t } = useTranslation('savedposts');

    return {
        header: {
            title: t('header.title'),
            subtitle: t('header.subtitle'),
        },
        emptyState: {
            title: t('empty_state.title'),
            description: t('empty_state.description'),
            button: t('empty_state.button'),
        },
        post: {
            savedAt: (time: string) => t('post.saved_at', { time }),
            viewDetails: t('post.view_details'),
            unsaveTitle: t('post.unsave_title'),
            unsaveSuccess: t('post.unsave_success'),
            reactions: t('post.reactions'),
            comments: t('post.comments'),
            comment: t('post.comment'),
            savedBadge: t('post.saved_badge'),
            gratitudeLabel: t('post.gratitude_label'),
            justNow: t('post.just_now'),
            loading: t('post.loading'),
        },
        modal: {
            savedStatus: (time: string) => t('modal.saved_status', { time }),
        },
        messages: {
            loginRequired: t('messages.login_required'),
            error: t('messages.error'),
        },
        actions: {
            like: t('actions.like'),
            details: t('actions.details'),
            unsave: t('actions.unsave'),
        },
    };
}
