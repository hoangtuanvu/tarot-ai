import { useTranslation } from 'react-i18next';

export function useCommunityI18n() {
    const { t } = useTranslation('community');

    return {
        header: {
            title: t('header.title'),
            subtitle: t('header.subtitle'),
        },
        composer: {
            placeholder: t('composer.placeholder'),
        },
        emptyState: {
            title: t('empty_state.title'),
            subtitle: t('empty_state.subtitle'),
            button: t('empty_state.button'),
        },
        postTypes: {
            gratitude: {
                title: t('post_types.gratitude.title'),
                placeholder: t('post_types.gratitude.placeholder'),
            },
            journal: {
                title: t('post_types.journal.title'),
                placeholder: t('post_types.journal.placeholder'),
            },
            healing_journey: {
                title: t('post_types.healing_journey.title'),
                placeholder: t('post_types.healing_journey.placeholder'),
            },
        },
        post: {
            reactions: t('post.reactions'),
            comments: t('post.comments'),
            viewMore: t('post.view_more'),
            loading: t('post.loading'),
            saveLoginRequired: t('post.save_login_required'),
            saveSuccess: t('post.save_success'),
            unsaveSuccess: t('post.unsave_success'),
            reactionAdded: t('post.reaction_added'),
            reactionRemoved: t('post.reaction_removed'),
            reactionChanged: t('post.reaction_changed'),
            commentSent: t('post.comment_sent'),
            commentError: t('post.comment_error'),
            anonymous: t('post.anonymous'),
            user: t('post.user'),
            grateful: t('post.grateful'),
            justNow: t('post.just_now'),
            loadingMore: t('post.loading_more'),
        },
        moods: {
            peaceful: t('moods.peaceful'),
            hopeful: t('moods.hopeful'),
            grateful: t('moods.grateful'),
            reflective: t('moods.reflective'),
            strengthened: t('moods.strengthened'),
            calm: t('moods.calm'),
        },
        actions: {
            like: t('actions.like'),
            comment: t('actions.comment'),
            save: t('actions.save'),
            saved: t('actions.saved'),
            share: t('actions.share'),
        },
        reactions: {
            love: t('reactions.love'),
            support: t('reactions.support'),
            healing: t('reactions.healing'),
            strength: t('reactions.strength'),
            gratitude: t('reactions.gratitude'),
        },
        modal: {
            commentsTitle: t('modal.comments_title'),
            writeComment: t('modal.write_comment'),
        },
        postComposer: {
            contentLabel: t('post_composer.content_label'),
            contentRequired: t('post_composer.content_required'),
            moodLabel: t('post_composer.mood_label'),
            imagesLabel: t('post_composer.images_label'),
            imagesInfo: t('post_composer.images_info'),
            addImages: (count: number) => t('post_composer.add_images', { count }),
            characterHint: t('post_composer.character_hint'),
            goodLength: t('post_composer.good_length'),
            clear: t('post_composer.clear'),
            cancel: t('post_composer.cancel'),
            anonymityLabelAnonymous: t('post_composer.anonymity_label_anonymous'),
            anonymityHintAnonymous: t('post_composer.anonymity_hint_anonymous'),
            anonymityLabelPublic: t('post_composer.anonymity_label_public'),
            anonymityHintPublic: t('post_composer.anonymity_hint_public'),
            shareButton: t('post_composer.share_button'),
            sharing: t('post_composer.sharing'),
        },
        errors: {
            imageFormat: t('errors.imageFormat'),
            imageTooLarge: t('errors.imageTooLarge'),
            imageProcessing: t('errors.imageProcessing'),
            imageFailed: t('errors.imageFailed'),
            postCreationFailed: t('errors.postCreationFailed'),
        },
        messages: {
            imageProcessing: t('messages.imageProcessing'),
            imagesOptimized: (count: number, size: number) => 
                t('messages.imagesOptimized', { count, size }),
        },
        saved_posts: {
            title: t('saved_posts.title'),
            subtitle: t('saved_posts.subtitle')
        }
    };
}
