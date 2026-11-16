import { initializeApp } from 'firebase/app';
import {
  browserPopupRedirectResolver,
  getAuth,
  GoogleAuthProvider,
  initializeAuth,
  inMemoryPersistence,
  signInWithPopup,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import firebaseConfig from '../firebase-applet-config.json';

// Initialize the Firebase instances
const app = initializeApp(firebaseConfig);
// Secondary auth instance with in-memory persistence so connecting Google Drive
// never overwrites or signs out the primary admin/team Firebase session.
const driveApp = initializeApp(firebaseConfig, 'drive-connector');
const driveAuth = initializeAuth(driveApp, {
  persistence: inMemoryPersistence,
  popupRedirectResolver: browserPopupRedirectResolver,
});

// App Check only activates when VITE_APP_CHECK_SITE_KEY is set and the matching
// reCAPTCHA v3 key is registered under App Check in the Firebase console. Until
// then the app sends no app-check token and Firestore rules must not require one.
const appCheckSiteKey = import.meta.env.VITE_APP_CHECK_SITE_KEY as string | undefined;
if (appCheckSiteKey) {
  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(appCheckSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
}
export const firebaseProjectId = firebaseConfig.projectId;
export const firestoreDatabaseLabel = ((firebaseConfig as any).firestoreDatabaseId as string | undefined) || '(default)';
export const firebaseStorageBucket = firebaseConfig.storageBucket;
export const firebaseRealtimeDatabaseUrl = firebaseConfig.databaseURL;

// Prefer an explicit named database only when provided; otherwise use the default Firestore database.
const dbId = (firebaseConfig as any).firestoreDatabaseId;
export const db = dbId ? getFirestore(app, dbId) : getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Cache only Drive-scoped OAuth access tokens in memory.
let cachedAccessToken: string | null = null;

export async function getAccessToken(): Promise<string | null> {
  return cachedAccessToken;
}

export function setAccessToken(token: string | null) {
  cachedAccessToken = token;
}

export function formatGoogleAuthError(error: unknown): Error {
  const code = (error as { code?: string } | null)?.code;
  switch (code) {
    case 'auth/popup-blocked':
      return new Error('Sign-in pop-up was blocked by your browser. Please allow pop-ups for this site and try again.');
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return new Error('Google sign-in was cancelled before completing.');
    case 'auth/unauthorized-domain':
      return new Error(`This domain (${window.location.hostname}) is not authorized in Firebase Authentication.`);
    case 'auth/operation-not-allowed':
      return new Error('Google Sign-In is not enabled for this Firebase project.');
    case 'auth/network-request-failed':
      return new Error('Network error during Google Sign-In. Check your connection and try again.');
    case 'auth/account-exists-with-different-credential':
      return new Error('An account already exists with a different sign-in method for this email.');
    default:
      return error instanceof Error ? error : new Error('Google sign-in failed.');
  }
}

// Standard login helper that prefers popups as per preview iframe constraints.
// Deliberately unscoped: the base session must not carry Drive access or cache
// an unscoped token as a Drive token.
export async function signInWithGoogle() {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return { user: result.user };
  } catch (error) {
    console.error('Google Sign In Error:', error);
    throw formatGoogleAuthError(error);
  }
}

// Drive access is requested only when the admin explicitly connects Drive
// (Media Lab), using the isolated driveAuth instance so a different Drive
// account never replaces the active studio auth session.
export async function signInWithDriveScope() {
  try {
    const driveProvider = new GoogleAuthProvider();
    driveProvider.addScope('https://www.googleapis.com/auth/drive');
    driveProvider.setCustomParameters({ prompt: 'select_account' });
    const result = await signInWithPopup(driveAuth, driveProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const accessToken = credential?.accessToken ?? null;
    if (accessToken) {
      cachedAccessToken = accessToken;
    }
    return { user: result.user, accessToken };
  } catch (error) {
    console.error('Google Drive Auth Error:', error);
    throw formatGoogleAuthError(error);
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error Details: ', JSON.stringify(errInfo, null, 2));
  throw new Error(JSON.stringify(errInfo));
}
