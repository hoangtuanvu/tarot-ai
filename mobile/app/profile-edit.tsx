import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    View,
    Text,
    Image,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    Alert,
    Animated,
    Easing,
    ScrollView,
    ActivityIndicator,
    Pressable,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { Camera, Mail, Shield, User, X } from 'lucide-react-native';
import { GradientScreen } from '../components/GradientScreen';
import { LoraText } from '../components/LoraText';
import { useTheme } from '../constants/ThemeContext';
import { useAuthStore } from '../store/authStore';
import { API_BASE_URL, userApi } from '../services/api';
import { FontSizes, Radius, Shadows, Spacing } from '../constants/theme';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(name?: string, email?: string): string {
    if (name) return name.trim().charAt(0).toUpperCase();
    if (email) return email.trim().charAt(0).toUpperCase();
    return '?';
}

function resolveAvatarUrl(avatarUrl: string | null | undefined, base: string): string | null {
    if (!avatarUrl) return null;
    if (avatarUrl.startsWith('http')) return avatarUrl;
    return `${base}${avatarUrl}`;
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ProfileEditScreen() {
    const { t } = useTranslation();
    const { colors, gradients, mode } = useTheme();
    const isDark = mode === 'dark';
    const { user, uploadAvatar, deleteAvatar, updateUser } = useAuthStore();

    const isEmailUser = user?.auth_provider === 'email' || !user?.auth_provider;
    const isGoogleUser = user?.auth_provider === 'google';
    const isAppleUser = user?.auth_provider === 'apple';

    const resolvedAvatarUrl = resolveAvatarUrl(user?.avatar_url, API_BASE_URL);
    const hasCustomAvatar = Boolean(user?.avatar_url) && !user?.avatar_url?.startsWith('https://lh3.googleusercontent.com');
    const initials = getInitials(user?.name, user?.email);

    const [name, setName] = useState(user?.name ?? '');
    const [isSaving, setIsSaving] = useState(false);
    const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

    // Track whether name has changed
    const isDirty = name.trim() !== (user?.name ?? '').trim();

    // ── Entrance animation ──────────────────────────────────────────────────────
    const fadeAnim = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 220,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        }).start();
    }, [fadeAnim]);

    // ── Avatar picker ───────────────────────────────────────────────────────────
    const handlePickFromLibrary = useCallback(async () => {
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert(t('profile.avatar.permissionDenied'));
                return;
            }
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.85,
            });
            if (!result.canceled && result.assets[0]) {
                setIsUploadingAvatar(true);
                try {
                    await uploadAvatar(result.assets[0].uri, result.assets[0].mimeType ?? 'image/jpeg');
                } finally {
                    setIsUploadingAvatar(false);
                }
            }
        } catch {
            Alert.alert(t('common.error'), t('profile.avatar.uploadFailed'));
        }
    }, [t, uploadAvatar]);

    const handlePickFromCamera = useCallback(async () => {
        try {
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert(t('profile.avatar.permissionDenied'));
                return;
            }
            const result = await ImagePicker.launchCameraAsync({
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.85,
            });
            if (!result.canceled && result.assets[0]) {
                setIsUploadingAvatar(true);
                try {
                    await uploadAvatar(result.assets[0].uri, result.assets[0].mimeType ?? 'image/jpeg');
                } finally {
                    setIsUploadingAvatar(false);
                }
            }
        } catch {
            Alert.alert(t('common.error'), t('profile.avatar.uploadFailed'));
        }
    }, [t, uploadAvatar]);

    const handleAvatarPress = useCallback(() => {
        if (!isEmailUser) return;
        Alert.alert(
            t('profile.avatar.changeTitle'),
            t('profile.avatar.changeMessage'),
            [
                { text: t('common.cancel'), style: 'cancel' },
                { text: t('profile.avatar.fromLibrary'), onPress: handlePickFromLibrary },
                { text: t('profile.avatar.fromCamera'), onPress: handlePickFromCamera },
            ],
        );
    }, [isEmailUser, t, handlePickFromLibrary, handlePickFromCamera]);

    const handleRemovePhoto = useCallback(() => {
        Alert.alert(
            t('profile.editProfileRemovePhotoConfirmTitle'),
            t('profile.editProfileRemovePhotoConfirmMessage'),
            [
                { text: t('common.cancel'), style: 'cancel' },
                {
                    text: t('profile.editProfileRemovePhoto'),
                    style: 'destructive',
                    onPress: async () => {
                        setIsUploadingAvatar(true);
                        try {
                            await deleteAvatar();
                        } catch {
                            Alert.alert(t('common.error'), t('profile.editProfileSaveError'));
                        } finally {
                            setIsUploadingAvatar(false);
                        }
                    },
                },
            ],
        );
    }, [t, deleteAvatar]);

    // ── Save name ───────────────────────────────────────────────────────────────
    const handleSave = useCallback(async () => {
        const trimmed = name.trim();
        if (trimmed.length > 60) {
            Alert.alert(t('common.error'), t('profile.editProfileNameTooLong'));
            return;
        }
        if (!isDirty) {
            router.back();
            return;
        }
        setIsSaving(true);
        try {
            const profile = await userApi.updateProfile({ name: trimmed });
            await updateUser({ name: profile.name ?? undefined });
            router.back();
        } catch {
            Alert.alert(t('common.error'), t('profile.editProfileSaveError'));
        } finally {
            setIsSaving(false);
        }
    }, [name, isDirty, t, updateUser]);

    // ── Theme tokens ─────────────────────────────────────────────────────────
    const cardBg = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.85)';
    const cardBorder = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(200,190,215,0.25)';
    const inputBg = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.90)';
    const inputBorder = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(200,190,215,0.40)';
    const focusBorder = colors.accent;
    const readonlyText = isDark ? colors.textMuted : '#9A9A9A';
    const avatarBg = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.85)';
    const avatarBorder = isDark ? colors.accent + '55' : colors.accent + '66';

    const [nameFocused, setNameFocused] = useState(false);

    // Auth provider display
    const authLabel = isGoogleUser
        ? t('profile.editProfileAuthGoogle')
        : isAppleUser
            ? t('profile.editProfileAuthApple')
            : t('profile.editProfileAuthEmail');

    const AuthIcon = isGoogleUser ? Shield : isAppleUser ? Shield : Mail;
    const authIconColor = isGoogleUser ? '#4285F4' : isAppleUser ? (isDark ? '#F5F5F5' : '#1A1A1A') : colors.accent;
    const authIconBg = isGoogleUser
        ? isDark ? 'rgba(66,133,244,0.18)' : 'rgba(66,133,244,0.10)'
        : isAppleUser
            ? isDark ? 'rgba(255,255,255,0.12)' : 'rgba(26,26,26,0.08)'
            : isDark ? colors.accentLight : colors.accentSubtle;

    return (
        <GradientScreen colors={gradients.profile}>
            {/* ── Custom header with Save button ── */}
            <View style={[s.header, { borderBottomColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)' }]}>
                <TouchableOpacity
                    onPress={() => router.back()}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    activeOpacity={0.75}
                    style={s.headerBtn}
                >
                    <X size={20} color={colors.textPrimary} strokeWidth={2} />
                </TouchableOpacity>

                <LoraText weight="600" style={[s.headerTitle, { color: colors.textPrimary }]}>
                    {t('profile.editProfileTitle')}
                </LoraText>

                <TouchableOpacity
                    onPress={handleSave}
                    disabled={isSaving}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    activeOpacity={0.75}
                    style={s.headerBtn}
                >
                    {isSaving ? (
                        <ActivityIndicator size="small" color={colors.accent} />
                    ) : (
                        <Text style={[s.saveBtn, { color: isDirty ? colors.accent : colors.textMuted }]}>
                            {t('profile.editProfileSave')}
                        </Text>
                    )}
                </TouchableOpacity>
            </View>

            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                keyboardVerticalOffset={0}
            >
                <ScrollView
                    contentContainerStyle={s.scroll}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    <Animated.View style={{ opacity: fadeAnim }}>

                        {/* ── Avatar section ── */}
                        <View style={s.avatarSection}>
                            <TouchableOpacity
                                onPress={handleAvatarPress}
                                activeOpacity={isEmailUser ? 0.78 : 1}
                                style={s.avatarWrapper}
                                accessibilityLabel={isEmailUser ? t('profile.avatar.changeTitle') : undefined}
                            >
                                <View style={[s.avatarCircle, { backgroundColor: avatarBg, borderColor: avatarBorder }]}>
                                    {resolvedAvatarUrl ? (
                                        <Image
                                            source={{ uri: resolvedAvatarUrl }}
                                            style={s.avatarImage}
                                            accessibilityIgnoresInvertColors
                                        />
                                    ) : (
                                        <LoraText weight="600" style={[s.avatarInitial, { color: colors.accent }]}>
                                            {initials}
                                        </LoraText>
                                    )}
                                    {isUploadingAvatar ? (
                                        <View style={s.avatarOverlay}>
                                            <ActivityIndicator size="small" color="#FFFFFF" />
                                        </View>
                                    ) : null}
                                </View>

                                {/* Camera badge — email users only */}
                                {isEmailUser ? (
                                    <View style={[s.cameraBadge, { backgroundColor: colors.accent }]}>
                                        <Camera size={14} color="#FFFFFF" strokeWidth={2} />
                                    </View>
                                ) : null}
                            </TouchableOpacity>

                            {/* Label below avatar */}
                            {isGoogleUser ? (
                                <Text style={[s.avatarSubtitle, { color: colors.textMuted }]}>
                                    {t('profile.editProfilePhotoSyncedGoogle')}
                                </Text>
                            ) : resolvedAvatarUrl ? (
                                <TouchableOpacity onPress={handleAvatarPress} activeOpacity={0.75}>
                                    <Text style={[s.avatarSubtitle, { color: colors.accent }]}>
                                        {t('profile.editProfileChangePhoto')}
                                    </Text>
                                </TouchableOpacity>
                            ) : (
                                <TouchableOpacity onPress={handleAvatarPress} activeOpacity={0.75}>
                                    <Text style={[s.avatarSubtitle, { color: colors.accent }]}>
                                        {t('profile.editProfileChangePhoto')}
                                    </Text>
                                </TouchableOpacity>
                            )}
                        </View>

                        {/* ── Information section ── */}
                        <Text style={[s.sectionLabel, { color: colors.textMuted }]}>
                            {t('profile.editProfileInfoSection').toUpperCase()}
                        </Text>
                        <View style={[s.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
                            {/* Name row */}
                            <View style={s.fieldRow}>
                                <View style={[s.fieldIconBadge, { backgroundColor: isDark ? colors.accentLight : colors.accentSubtle }]}>
                                    <User size={15} color={colors.accent} strokeWidth={1.8} />
                                </View>
                                <View style={s.fieldBody}>
                                    <Text style={[s.fieldLabel, { color: colors.textMuted }]}>
                                        {t('profile.editProfileNameLabel')}
                                    </Text>
                                    <TextInput
                                        value={name}
                                        onChangeText={setName}
                                        onFocus={() => setNameFocused(true)}
                                        onBlur={() => setNameFocused(false)}
                                        placeholder={t('profile.editProfileNamePlaceholder')}
                                        placeholderTextColor={colors.textPlaceholder}
                                        maxLength={60}
                                        returnKeyType="done"
                                        onSubmitEditing={handleSave}
                                        style={[
                                            s.textInput,
                                            {
                                                color: colors.textPrimary,
                                                borderColor: nameFocused ? focusBorder : inputBorder,
                                                backgroundColor: inputBg,
                                            },
                                        ]}
                                        accessibilityLabel={t('profile.editProfileNameLabel')}
                                    />
                                </View>
                            </View>

                            <View style={[s.divider, { backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)' }]} />

                            {/* Email row (read-only) */}
                            <View style={s.fieldRow}>
                                <View style={[s.fieldIconBadge, { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : '#EFF6FF' }]}>
                                    <Mail size={15} color="#3B82F6" strokeWidth={1.8} />
                                </View>
                                <View style={s.fieldBody}>
                                    <Text style={[s.fieldLabel, { color: colors.textMuted }]}>
                                        {t('profile.editProfileEmailLabel')}
                                    </Text>
                                    <Text style={[s.readonlyValue, { color: readonlyText }]} numberOfLines={1}>
                                        {user?.email ?? '—'}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        {/* ── Account section ── */}
                        <Text style={[s.sectionLabel, { color: colors.textMuted }]}>
                            {t('profile.editProfileAccountSection').toUpperCase()}
                        </Text>
                        <View style={[s.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
                            <View style={s.fieldRow}>
                                <View style={[s.fieldIconBadge, { backgroundColor: authIconBg }]}>
                                    <AuthIcon size={15} color={authIconColor} strokeWidth={1.8} />
                                </View>
                                <View style={s.fieldBody}>
                                    <Text style={[s.fieldLabel, { color: colors.textMuted }]}>
                                        {t('profile.editProfileAuthLabel')}
                                    </Text>
                                    <Text style={[s.readonlyValue, { color: colors.textPrimary }]}>
                                        {authLabel}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        {/* ── Danger zone: remove photo ── */}
                        {isEmailUser && hasCustomAvatar ? (
                            <>
                                <Text style={[s.sectionLabel, { color: colors.textMuted }]}>
                                    {t('profile.editProfilePhotoSection').toUpperCase()}
                                </Text>
                                <View style={[s.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
                                    <Pressable
                                        onPress={handleRemovePhoto}
                                        style={({ pressed }) => [s.dangerRow, pressed && { opacity: 0.65 }]}
                                        accessibilityRole="button"
                                        accessibilityLabel={t('profile.editProfileRemovePhoto')}
                                    >
                                        <Text style={s.dangerText}>{t('profile.editProfileRemovePhoto')}</Text>
                                    </Pressable>
                                </View>
                            </>
                        ) : null}

                        <View style={{ height: 48 }} />
                    </Animated.View>
                </ScrollView>
            </KeyboardAvoidingView>
        </GradientScreen>
    );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.md,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    headerBtn: {
        width: 44,
        alignItems: 'flex-start',
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: FontSizes.titleSm,
        flex: 1,
        textAlign: 'center',
    },
    saveBtn: {
        fontSize: FontSizes.body,
        fontWeight: '600',
        textAlign: 'right',
        width: 44,
    },
    scroll: {
        paddingHorizontal: Spacing.xl,
        paddingTop: Spacing.xxl,
        paddingBottom: 48,
    },

    // ── Avatar ──
    avatarSection: {
        alignItems: 'center',
        marginBottom: Spacing.xxxl,
    },
    avatarWrapper: {
        position: 'relative',
        marginBottom: Spacing.md,
    },
    avatarCircle: {
        width: 96,
        height: 96,
        borderRadius: 48,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        ...Shadows.medium,
    },
    avatarImage: {
        width: 96,
        height: 96,
        borderRadius: 48,
    },
    avatarInitial: {
        fontSize: FontSizes.display,
        lineHeight: 36,
    },
    avatarOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.38)',
        borderRadius: 48,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cameraBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 30,
        height: 30,
        borderRadius: 15,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: '#FFFFFF',
        ...Shadows.subtle,
    },
    avatarSubtitle: {
        fontSize: FontSizes.bodySm,
        marginTop: 2,
    },

    // ── Section labels ──
    sectionLabel: {
        fontSize: FontSizes.overline,
        fontWeight: '600',
        letterSpacing: 0.8,
        marginBottom: Spacing.sm,
        marginTop: Spacing.lg,
        marginLeft: 4,
    },

    // ── Cards ──
    card: {
        borderRadius: Radius.md,
        borderWidth: StyleSheet.hairlineWidth,
        overflow: 'hidden',
        ...Shadows.subtle,
    },
    divider: {
        height: StyleSheet.hairlineWidth,
        marginLeft: 56,
    },

    // ── Field rows ──
    fieldRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.md,
        gap: Spacing.md,
    },
    fieldIconBadge: {
        width: 32,
        height: 32,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 2,
        flexShrink: 0,
    },
    fieldBody: {
        flex: 1,
        gap: 6,
    },
    fieldLabel: {
        fontSize: FontSizes.overline,
        fontWeight: '500',
        letterSpacing: 0.4,
    },
    textInput: {
        fontSize: FontSizes.bodyLg,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        borderRadius: Radius.sm,
        borderWidth: 1.5,
        fontFamily: 'PlusJakartaSans_400Regular',
        minHeight: 44,
    },
    readonlyValue: {
        fontSize: FontSizes.bodyLg,
        paddingVertical: 2,
    },

    // ── Danger ──
    dangerRow: {
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.md + 2,
        alignItems: 'center',
    },
    dangerText: {
        fontSize: FontSizes.body,
        color: '#EF4444',
        fontWeight: '500',
    },
});
