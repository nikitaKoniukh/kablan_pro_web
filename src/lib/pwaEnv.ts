export const DEFAULT_AUTH_DOMAIN = 'contractorcashflow-3befd.firebaseapp.com'

const FIREBASE_HOSTING_HOSTS = new Set([
  'contractorcashflow-3befd.web.app',
  'contractorcashflow-3befd.firebaseapp.com',
])

export interface BrowserEnv {
  hostname: string
  userAgent: string
  platform: string
  maxTouchPoints: number
  displayModeStandalone: boolean
  navigatorStandalone: boolean
}

export function resolveAuthDomain(hostname?: string | null): string {
  const host = hostname?.trim().toLowerCase() ?? ''
  if (FIREBASE_HOSTING_HOSTS.has(host)) return host
  return DEFAULT_AUTH_DOMAIN
}

export function isIosDevice(env: Pick<BrowserEnv, 'userAgent' | 'platform' | 'maxTouchPoints'>): boolean {
  if (/iPad|iPhone|iPod/i.test(env.userAgent)) return true
  return env.platform === 'MacIntel' && env.maxTouchPoints > 1
}

export function isStandaloneDisplay(env: Pick<BrowserEnv, 'displayModeStandalone' | 'navigatorStandalone'>): boolean {
  return env.displayModeStandalone || env.navigatorStandalone
}

export function isIosStandalone(env: BrowserEnv): boolean {
  return isIosDevice(env) && isStandaloneDisplay(env)
}

export function shouldUseGoogleRedirectSignIn(env: BrowserEnv): boolean {
  return isIosStandalone(env)
}

export function shouldUseLocalStorageAuthPersistence(env: BrowserEnv): boolean {
  return isIosStandalone(env)
}

export function shouldUseMemoryFirestoreCache(env: BrowserEnv): boolean {
  return isIosStandalone(env)
}

export function shouldForceFirestoreLongPolling(env: BrowserEnv): boolean {
  return isIosStandalone(env)
}

export function readBrowserEnv(): BrowserEnv {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      hostname: '',
      userAgent: '',
      platform: '',
      maxTouchPoints: 0,
      displayModeStandalone: false,
      navigatorStandalone: false,
    }
  }

  const mediaStandalone = typeof window.matchMedia === 'function'
    && window.matchMedia('(display-mode: standalone)').matches

  return {
    hostname: window.location.hostname,
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    maxTouchPoints: navigator.maxTouchPoints || 0,
    displayModeStandalone: mediaStandalone,
    navigatorStandalone: Boolean((navigator as Navigator & { standalone?: boolean }).standalone),
  }
}
