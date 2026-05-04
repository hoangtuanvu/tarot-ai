// Conditionally import Google Sign-In (not available in Expo Go)
let GoogleSignin: any = null;
try {
  GoogleSignin = require('@react-native-google-signin/google-signin').GoogleSignin;
} catch (e) {
  console.warn('Google Sign-In not available (requires development build)');
}

export const GOOGLE_SIGNIN_ERROR_CODES = {
  CANCELLED: 'SIGN_IN_CANCELLED',
  UNAVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
  MODULE_NOT_AVAILABLE: 'MODULE_NOT_AVAILABLE',
} as const;

export function configureGoogleSignIn(iosClientId?: string) {
  if (!GoogleSignin) {
    console.warn('Google Sign-In module not available');
    return;
  }
  GoogleSignin.configure({
    iosClientId,
    offlineAccess: false,
  });
}

export async function runGoogleNativeSignIn(): Promise<{
  email: string;
  name: string;
  idToken: string;
}> {
  if (!GoogleSignin) {
    const error: any = new Error('Google Sign-In requires a development build (not available in Expo Go)');
    error.code = GOOGLE_SIGNIN_ERROR_CODES.MODULE_NOT_AVAILABLE;
    throw error;
  }
  
  await GoogleSignin.hasPlayServices();
  const userInfo = await GoogleSignin.signIn();
  const user = userInfo.data?.user;
  if (!user?.email) {
    throw new Error('Google Sign-In did not return an email');
  }
  const idToken = userInfo.data?.idToken ?? null;
  if (!idToken) {
    // This should not happen when iosClientId is configured, but guard defensively.
    throw new Error('Google Sign-In did not return an ID token. Ensure iosClientId is configured correctly.');
  }
  return {
    email: user.email,
    name: user.name || user.email.split('@')[0],
    idToken,
  };
}
