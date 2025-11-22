import { useTranslation } from 'react-i18next';

export function useGoogleLoginI18n() {
    const { t } = useTranslation('googleLogin');

    return {
        header: {
            title: t('header.title'),
            subtitle: t('header.subtitle'),
        },
        form: {
            hint: t('form.hint'),
            info: t('form.info'),
            button: t('form.button'),
            cancel: t('form.cancel'),
        },
        loading: {
            message: t('loading.message'),
        },
        errors: {
            googleClientId: t('errors.googleClientId'),
            failedToLoad: t('errors.failedToLoad'),
            serverError: t('errors.serverError') || 'Server error. Please try again.',
            loginFailed: t('errors.loginFailed') || 'Login failed. Please try again.',
        },
    };
}
