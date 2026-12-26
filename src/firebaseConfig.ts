import { resolveAuthDomain } from './lib/pwaEnv'

export const firebaseConfig = {
  apiKey: 'AIzaSyAvOghSlsDBoQsT7eYuvY21ZI0G2ezmL2M',
  authDomain: resolveAuthDomain(typeof window !== 'undefined' ? window.location.hostname : undefined),
  projectId: 'contractorcashflow-3befd',
  storageBucket: 'contractorcashflow-3befd.firebasestorage.app',
  messagingSenderId: '746056391772',
  appId: '1:746056391772:web:9bbf34d98a9753bdb55a99',
  measurementId: 'G-H8MKNLFV01',
}
