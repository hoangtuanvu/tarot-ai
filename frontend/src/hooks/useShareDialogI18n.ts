import { useTranslation } from 'react-i18next';

export function useShareDialogI18n() {
    const { t } = useTranslation('shareDialog');

    return {
        title: t('title'),
        subtitle: t('subtitle'),
        buttons: {
            copy: {
                label: t('buttons.copy.label'),
                description: t('buttons.copy.description'),
                success: t('buttons.copy.success'),
                successDesc: t('buttons.copy.successDesc'),
            },
            share: {
                label: t('buttons.share.label'),
                description: t('buttons.share.description'),
            },
        },
        link: {
            label: t('link.label'),
            info: t('link.info'),
        },
        errors: {
            copy: t('errors.copy'),
        },
    };
}
