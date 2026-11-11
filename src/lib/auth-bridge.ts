import { GoogleAuthProvider, OAuthCredential } from 'firebase/auth';
import { deleteDoc, doc, getDoc, getDocFromServer, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';
import { isIosDevice } from './firebase-messaging';

const STORAGE_KEY = 'cse_auth_bridge_session_v1';
const SESSION_MAX_AGE_MS = 10 * 60 * 1000;
const DEFAULT_AUTH_DOMAIN = 'vehicle-booking-defa7.firebaseapp.com';

export interface AuthBridgeSession {
  sessionId: string;
  secretKey: string;
  createdAt: number;
  bridgeUrl: string;
}

export type AuthBridgeUrlInspection =
  | { type: 'none' }
  | { type: 'cancelled' }
  | {
      type: 'returned-matching-session';
      session: AuthBridgeSession;
      encodedPayload: string | null;
    }
  | {
      type: 'returned-isolated-overlay';
      sessionId: string;
    };

let cachedUrlInspection: AuthBridgeUrlInspection | null = null;

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((value.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function shouldUseAuthBridge(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }

  // All iPhone / iPad contexts (especially Home Screen standalone PWAs where
  // SFSafariViewController isolates storage and sets window.opener = null,
  // as well as Safari/Chrome with cross-site tracking protection) use the
  // same-origin auth bridge on firebaseapp.com.
  if (isIosDevice()) {
    return true;
  }

  // Embedded in-app browsers on mobile often block OAuth popups.
  return /FBAN|FBAV|Instagram|Line\/|MicroMessenger|wv\)/i.test(navigator.userAgent);
}

export function shouldFallbackToAuthBridge(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String(error.code)
      : '';

  return (
    code === 'auth/popup-blocked' ||
    code === 'auth/web-storage-unsupported' ||
    code === 'auth/operation-not-supported-in-this-environment' ||
    code === 'auth/internal-error'
  );
}

function buildBridgeUrl(sessionId: string, secretKey: string): string {
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || DEFAULT_AUTH_DOMAIN;
  return (
    `https://${authDomain}/auth-bridge.html` +
    `?session=${encodeURIComponent(sessionId)}` +
    `&origin=${encodeURIComponent(window.location.origin)}` +
    `#key=${encodeURIComponent(secretKey)}`
  );
}

export function createAuthBridgeSession(): AuthBridgeSession {
  const sessionBytes = window.crypto.getRandomValues(new Uint8Array(16));
  const keyBytes = window.crypto.getRandomValues(new Uint8Array(32));
  const sessionId = toBase64Url(sessionBytes);
  const secretKey = toBase64Url(keyBytes);
  const createdAt = Date.now();
  const serialized = JSON.stringify({ sessionId, secretKey, createdAt });

  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Ignore storage write error and try sessionStorage next.
  }
  try {
    window.sessionStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Ignore storage write error.
  }

  return {
    sessionId,
    secretKey,
    createdAt,
    bridgeUrl: buildBridgeUrl(sessionId, secretKey),
  };
}

export function readStoredAuthBridgeSession(): AuthBridgeSession | null {
  if (typeof window === 'undefined') return null;

  const sources: string[] = [];
  try {
    const localValue = window.localStorage.getItem(STORAGE_KEY);
    if (localValue) sources.push(localValue);
  } catch {}
  try {
    const sessionValue = window.sessionStorage.getItem(STORAGE_KEY);
    if (sessionValue) sources.push(sessionValue);
  } catch {}

  for (const raw of sources) {
    try {
      const parsed = JSON.parse(raw) as Partial<AuthBridgeSession>;
      if (
        typeof parsed.sessionId !== 'string' ||
        typeof parsed.secretKey !== 'string' ||
        typeof parsed.createdAt !== 'number'
      ) {
        continue;
      }

      if (Date.now() - parsed.createdAt > SESSION_MAX_AGE_MS) {
        clearStoredAuthBridgeSession();
        return null;
      }

      return {
        sessionId: parsed.sessionId,
        secretKey: parsed.secretKey,
        createdAt: parsed.createdAt,
        bridgeUrl: buildBridgeUrl(parsed.sessionId, parsed.secretKey),
      };
    } catch {}
  }

  return null;
}

export function clearStoredAuthBridgeSession(): void {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {}
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {}
}

function cleanBridgeParamsFromUrl(): void {
  if (typeof window === 'undefined') return;

  const url = new URL(window.location.href);
  url.searchParams.delete('auth_session');
  url.searchParams.delete('auth_cancelled');

  const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''));
  hashParams.delete('auth_payload');
  const remainingHash = hashParams.toString();
  url.hash = remainingHash ? `#${remainingHash}` : '';

  window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
}

export function inspectAuthBridgeReturnUrl(): AuthBridgeUrlInspection {
  if (typeof window === 'undefined') return { type: 'none' };
  if (cachedUrlInspection) return cachedUrlInspection;

  const searchParams = new URLSearchParams(window.location.search);
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const authSession = searchParams.get('auth_session');
  const authCancelled = searchParams.get('auth_cancelled');
  const encodedPayload = hashParams.get('auth_payload');

  if (authCancelled === '1') {
    clearStoredAuthBridgeSession();
    cleanBridgeParamsFromUrl();
    cachedUrlInspection = { type: 'cancelled' };
    return cachedUrlInspection;
  }

  if (authSession) {
    const stored = readStoredAuthBridgeSession();
    cleanBridgeParamsFromUrl();

    if (stored && stored.sessionId === authSession) {
      cachedUrlInspection = {
        type: 'returned-matching-session',
        session: stored,
        encodedPayload,
      };
      return cachedUrlInspection;
    }

    // Returned inside an isolated SFSafariViewController overlay whose storage
    // is separate from the Home Screen PWA WKWebView. The underlying PWA will
    // complete sign-in via the encrypted Firestore handoff channel.
    cachedUrlInspection = {
      type: 'returned-isolated-overlay',
      sessionId: authSession,
    };
    return cachedUrlInspection;
  }

  return { type: 'none' };
}

export async function decryptBridgeCredential(
  ivB64: string,
  ciphertextB64: string,
  secretKeyB64: string
): Promise<OAuthCredential> {
  const keyBytes = fromBase64Url(secretKeyB64);
  const iv = fromBase64Url(ivB64);
  const ciphertext = fromBase64Url(ciphertextB64);

  const cryptoKey = await window.crypto.subtle.importKey(
    'raw',
    keyBytes.buffer.slice(keyBytes.byteOffset, keyBytes.byteOffset + keyBytes.byteLength) as ArrayBuffer,
    { name: 'AES-GCM' },
    false,
    ['decrypt']
  );

  const decryptedBuffer = await window.crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: iv.buffer.slice(iv.byteOffset, iv.byteOffset + iv.byteLength) as ArrayBuffer,
    },
    cryptoKey,
    ciphertext.buffer.slice(
      ciphertext.byteOffset,
      ciphertext.byteOffset + ciphertext.byteLength
    ) as ArrayBuffer
  );

  const decoded = new TextDecoder().decode(decryptedBuffer);
  const parsed = JSON.parse(decoded) as {
    credential?: Record<string, unknown> | string;
    idToken?: string | null;
    accessToken?: string | null;
  };

  if (parsed?.credential) {
    const fromJson = OAuthCredential.fromJSON(parsed.credential);
    if (fromJson) {
      return fromJson;
    }
  }

  const credObj =
    typeof parsed?.credential === 'object' && parsed.credential !== null
      ? parsed.credential
      : null;
  const idToken =
    typeof parsed?.idToken === 'string'
      ? parsed.idToken
      : typeof credObj?.idToken === 'string'
        ? credObj.idToken
        : null;
  const accessToken =
    typeof parsed?.accessToken === 'string'
      ? parsed.accessToken
      : typeof credObj?.accessToken === 'string'
        ? credObj.accessToken
        : undefined;

  if (idToken || accessToken) {
    return GoogleAuthProvider.credential(idToken, accessToken);
  }

  throw new Error('Unable to reconstruct Google credential from bridge payload.');
}

export async function decryptEncodedUrlPayload(
  encodedPayload: string,
  secretKeyB64: string
): Promise<OAuthCredential> {
  const dotIndex = encodedPayload.indexOf('.');
  if (dotIndex <= 0 || dotIndex >= encodedPayload.length - 1) {
    throw new Error('Malformed auth bridge URL payload.');
  }
  const ivB64 = encodedPayload.slice(0, dotIndex);
  const ciphertextB64 = encodedPayload.slice(dotIndex + 1);
  return decryptBridgeCredential(ivB64, ciphertextB64, secretKeyB64);
}

interface HandoffDocData {
  ciphertext?: unknown;
  iv?: unknown;
  expiresAt?: unknown;
}

async function credentialFromHandoffData(
  data: HandoffDocData | undefined,
  secretKey: string
): Promise<OAuthCredential | null> {
  if (!data || typeof data.ciphertext !== 'string' || typeof data.iv !== 'string') {
    return null;
  }
  if (typeof data.expiresAt === 'number' && data.expiresAt < Date.now()) {
    return null;
  }
  return decryptBridgeCredential(data.iv, data.ciphertext, secretKey);
}

export async function fetchFirestoreHandoffCredential(
  sessionId: string,
  secretKey: string
): Promise<OAuthCredential | null> {
  const handoffRef = doc(db, 'authHandoffs', sessionId);
  const snapshot = await getDocFromServer(handoffRef).catch(() => getDoc(handoffRef));
  if (!snapshot.exists()) {
    return null;
  }
  return credentialFromHandoffData(snapshot.data() as HandoffDocData, secretKey);
}

export function subscribeToFirestoreHandoff(
  sessionId: string,
  secretKey: string,
  onCredential: (credential: OAuthCredential) => void
): () => void {
  const handoffRef = doc(db, 'authHandoffs', sessionId);
  return onSnapshot(
    handoffRef,
    async (snapshot) => {
      if (!snapshot.exists()) return;
      try {
        const credential = await credentialFromHandoffData(
          snapshot.data() as HandoffDocData,
          secretKey
        );
        if (credential) {
          onCredential(credential);
        }
      } catch (error) {
        console.error('Failed to decrypt Firestore auth handoff:', error);
      }
    },
    (error) => {
      console.warn('Firestore auth handoff listener warning:', error);
    }
  );
}

export async function deleteFirestoreHandoff(sessionId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'authHandoffs', sessionId));
  } catch {
    // Non-critical cleanup; handoff expires shortly and is undecipherable without client key.
  }
}
