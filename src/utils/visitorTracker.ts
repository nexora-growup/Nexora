import {doc, serverTimestamp, setDoc} from 'firebase/firestore';
import {db, handleFirestoreError, OperationType} from '../lib/firebase';

const VISITOR_KEY_STORAGE = 'nexora_visitor_key_v1';
const SESSION_LOGGED_STORAGE = 'nexora_visit_logged_v1';

export type DeviceType = 'mobile' | 'tablet' | 'desktop';

function randomToken(length: number): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i += 1) {
      result += chars[bytes[i] % chars.length];
    }
    return result;
  }
  for (let i = 0; i < length; i += 1) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

function getOrCreateVisitorKey(): string {
  const safePattern = /^[a-zA-Z0-9_-]{8,64}$/;
  try {
    const existing = localStorage.getItem(VISITOR_KEY_STORAGE);
    if (existing && safePattern.test(existing)) {
      return existing;
    }
    const created = `nx_${randomToken(14)}`;
    localStorage.setItem(VISITOR_KEY_STORAGE, created);
    return created;
  } catch {
    return `nx_${randomToken(14)}`;
  }
}

function detectDeviceType(ua: string): DeviceType {
  const lower = ua.toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobi))/.test(lower)) {
    return 'tablet';
  }
  if (/mobi|iphone|ipod|android|blackberry|iemobile|opera mini/.test(lower)) {
    return 'mobile';
  }
  if (typeof window !== 'undefined' && window.innerWidth <= 767) {
    return 'mobile';
  }
  return 'desktop';
}

function detectOs(ua: string): string {
  if (/iphone|ipad|ipod/i.test(ua)) return 'iOS';
  if (/android/i.test(ua)) return 'Android';
  if (/mac os x|macintosh/i.test(ua)) return 'macOS';
  if (/windows/i.test(ua)) return 'Windows';
  if (/cros/i.test(ua)) return 'ChromeOS';
  if (/linux/i.test(ua)) return 'Linux';
  return 'Autre';
}

function detectBrowser(ua: string): string {
  if (/edg\//i.test(ua)) return 'Edge';
  if (/opr\//i.test(ua) || /opera/i.test(ua)) return 'Opera';
  if (/firefox|fxios/i.test(ua)) return 'Firefox';
  if (/crios|chrome/i.test(ua)) return 'Chrome';
  if (/safari/i.test(ua)) return 'Safari';
  return 'Navigateur';
}

function extractReferrerHost(currentHost: string): string {
  try {
    if (!document.referrer) return 'direct';
    const refUrl = new URL(document.referrer);
    const refHost = refUrl.hostname.toLowerCase();
    if (!refHost || refHost === currentHost.toLowerCase()) {
      return 'direct';
    }
    return refHost.slice(0, 100);
  } catch {
    return 'direct';
  }
}

export function isStudioEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  if (host.endsWith('.github.io')) return false;
  const inIframe = (() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  })();
  return (
    host.endsWith('.run.app') ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    inIframe
  );
}

export async function logSiteVisit(initialTab: string): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    if (sessionStorage.getItem(SESSION_LOGGED_STORAGE) === '1') {
      return;
    }
  } catch {
    // ignore sessionStorage restrictions
  }

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const host = (window.location.hostname || 'unknown').slice(0, 100) || 'unknown';
  const referrerHost = extractReferrerHost(host).slice(0, 100) || 'direct';
  const deviceType = detectDeviceType(ua);
  const os = detectOs(ua).slice(0, 40) || 'Autre';
  const browser = detectBrowser(ua).slice(0, 40) || 'Navigateur';
  const language =
    (typeof navigator !== 'undefined' ? navigator.language : 'fr').slice(0, 20) ||
    'fr';
  const width = window.screen?.width || window.innerWidth || 0;
  const height = window.screen?.height || window.innerHeight || 0;
  const screen = `${width}x${height}`.slice(0, 24) || '0x0';
  const cleanTab =
    (initialTab || 'search').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) ||
    'search';

  const visitorKey = getOrCreateVisitorKey().slice(0, 64);
  const visitId = `v_${Date.now().toString(36)}_${randomToken(8)}`;
  const docPath = `site_visits/${visitId}`;

  try {
    sessionStorage.setItem(SESSION_LOGGED_STORAGE, '1');
  } catch {
    // ignore sessionStorage restrictions
  }

  try {
    await setDoc(doc(db, 'site_visits', visitId), {
      visitorKey,
      host,
      referrerHost,
      deviceType,
      os,
      browser,
      language,
      screen,
      initialTab: cleanTab,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    try {
      sessionStorage.removeItem(SESSION_LOGGED_STORAGE);
    } catch {
      // ignore
    }
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}
