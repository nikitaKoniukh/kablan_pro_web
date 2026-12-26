import { describe, expect, it } from 'vitest'
import {
  DEFAULT_AUTH_DOMAIN,
  isIosDevice,
  isIosStandalone,
  isStandaloneDisplay,
  resolveAuthDomain,
  shouldForceFirestoreLongPolling,
  shouldUseGoogleRedirectSignIn,
  shouldUseLocalStorageAuthPersistence,
  shouldUseMemoryFirestoreCache,
  type BrowserEnv,
} from './pwaEnv'

const iphoneSafari: BrowserEnv = {
  hostname: 'contractorcashflow-3befd.web.app',
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  platform: 'iPhone',
  maxTouchPoints: 5,
  displayModeStandalone: false,
  navigatorStandalone: false,
}

const iphoneHomeScreen: BrowserEnv = {
  ...iphoneSafari,
  displayModeStandalone: true,
  navigatorStandalone: true,
}

const androidChrome: BrowserEnv = {
  hostname: 'contractorcashflow-3befd.web.app',
  userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  platform: 'Linux armv8l',
  maxTouchPoints: 5,
  displayModeStandalone: true,
  navigatorStandalone: false,
}

const desktopChrome: BrowserEnv = {
  hostname: 'localhost',
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  platform: 'Win32',
  maxTouchPoints: 0,
  displayModeStandalone: false,
  navigatorStandalone: false,
}

describe('resolveAuthDomain', () => {
  it('uses the Firebase Hosting web.app host as a same-origin authDomain', () => {
    expect(resolveAuthDomain('contractorcashflow-3befd.web.app')).toBe('contractorcashflow-3befd.web.app')
  })

  it('keeps firebaseapp.com when the app is served from that host', () => {
    expect(resolveAuthDomain('contractorcashflow-3befd.firebaseapp.com')).toBe('contractorcashflow-3befd.firebaseapp.com')
  })

  it('falls back to the default authDomain on localhost and unknown hosts', () => {
    expect(resolveAuthDomain('localhost')).toBe(DEFAULT_AUTH_DOMAIN)
    expect(resolveAuthDomain('127.0.0.1')).toBe(DEFAULT_AUTH_DOMAIN)
    expect(resolveAuthDomain('')).toBe(DEFAULT_AUTH_DOMAIN)
    expect(resolveAuthDomain(undefined)).toBe(DEFAULT_AUTH_DOMAIN)
  })
})

describe('iOS standalone detection', () => {
  it('detects iPhone and iPadOS desktop-class user agents', () => {
    expect(isIosDevice(iphoneSafari)).toBe(true)
    expect(isIosDevice({
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
      platform: 'MacIntel',
      maxTouchPoints: 5,
    })).toBe(true)
    expect(isIosDevice(androidChrome)).toBe(false)
    expect(isIosDevice(desktopChrome)).toBe(false)
  })

  it('treats display-mode standalone or navigator.standalone as Home Screen launch', () => {
    expect(isStandaloneDisplay(iphoneHomeScreen)).toBe(true)
    expect(isStandaloneDisplay({ displayModeStandalone: true, navigatorStandalone: false })).toBe(true)
    expect(isStandaloneDisplay({ displayModeStandalone: false, navigatorStandalone: true })).toBe(true)
    expect(isStandaloneDisplay(iphoneSafari)).toBe(false)
  })

  it('is true only for iOS launched from the Home Screen', () => {
    expect(isIosStandalone(iphoneHomeScreen)).toBe(true)
    expect(isIosStandalone(iphoneSafari)).toBe(false)
    expect(isIosStandalone(androidChrome)).toBe(false)
    expect(isIosStandalone(desktopChrome)).toBe(false)
  })
})

describe('iOS standalone Firebase workarounds', () => {
  it('uses redirect Google sign-in, localStorage auth, memory cache, and forced long polling only on iOS Home Screen', () => {
    expect(shouldUseGoogleRedirectSignIn(iphoneHomeScreen)).toBe(true)
    expect(shouldUseLocalStorageAuthPersistence(iphoneHomeScreen)).toBe(true)
    expect(shouldUseMemoryFirestoreCache(iphoneHomeScreen)).toBe(true)
    expect(shouldForceFirestoreLongPolling(iphoneHomeScreen)).toBe(true)

    for (const env of [iphoneSafari, androidChrome, desktopChrome]) {
      expect(shouldUseGoogleRedirectSignIn(env)).toBe(false)
      expect(shouldUseLocalStorageAuthPersistence(env)).toBe(false)
      expect(shouldUseMemoryFirestoreCache(env)).toBe(false)
      expect(shouldForceFirestoreLongPolling(env)).toBe(false)
    }
  })
})
