import { initializeApp } from 'firebase/app'
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  getAuth,
  GoogleAuthProvider,
  initializeAuth,
} from 'firebase/auth'
import {
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore'
import { getStorage } from 'firebase/storage'
import { firebaseConfig } from './firebaseConfig'
import {
  readBrowserEnv,
  shouldForceFirestoreLongPolling,
  shouldUseLocalStorageAuthPersistence,
  shouldUseMemoryFirestoreCache,
} from './lib/pwaEnv'

const browserEnv = readBrowserEnv()

export const app = initializeApp(firebaseConfig)

function createAuth() {
  if (!shouldUseLocalStorageAuthPersistence(browserEnv)) return getAuth(app)
  try {
    return initializeAuth(app, {
      persistence: browserLocalPersistence,
      popupRedirectResolver: browserPopupRedirectResolver,
    })
  } catch {
    return getAuth(app)
  }
}

try {
  initializeFirestore(app, shouldUseMemoryFirestoreCache(browserEnv)
    ? {
        localCache: memoryLocalCache(),
        experimentalForceLongPolling: shouldForceFirestoreLongPolling(browserEnv),
      }
    : {
        localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
        experimentalAutoDetectLongPolling: true,
      })
} catch {
  // Firestore may already be initialized during hot reload.
}

export const auth = createAuth()
export const db = getFirestore(app)
export const storage = getStorage(app)
export const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })
