import { GoogleSignin } from '@react-native-google-signin/google-signin';

export const GOOGLE_SIGNIN_ERROR_CODES = {
  CANCELLED: 'SIGN_IN_CANCELLED',
  UNAVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
} as const;

export function configureGoogleSignIn(iosClientId?: string) {
  GoogleSignin.configure({
    iosClientId,
    offlineAccess: false,
  });
}

export async function runGoogleNativeSignIn(): Promise<{
  email: string;
  name: string;
  idToken: string | null;
}> {
  await GoogleSignin.hasPlayServices();
  const userInfo = await GoogleSignin.signIn();
  const user = userInfo.data?.user;
  if (!user?.email) {
    throw new Error('Google Sign-In did not return an email');
  }
  return {
    email: user.email,
    name: user.name || user.email.split('@')[0],
    idToken: userInfo.data?.idToken ?? null,
  };
}
