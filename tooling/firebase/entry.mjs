// Bundle from this directory with @firebase/app 0.13.2, @firebase/auth 1.10.8
// and esbuild 0.25.12: esbuild entry.mjs --bundle --format=esm --minify
import { getApps, initializeApp } from '@firebase/app';
import { initializeAuth, inMemoryPersistence, indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence, browserPopupRedirectResolver, signInWithPopup } from '@firebase/auth';
export { GoogleAuthProvider, onAuthStateChanged, signOut } from '@firebase/auth';

let auth;
export function getConfiguredAuth(config) {
  if (!auth) {
    const app = getApps().find(item => item.name === '[DEFAULT]') || initializeApp(config);
    auth = initializeAuth(app, {
      persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence]
    });
  }
  return auth;
}

let tabAuth;
export function getTabAuth(config) {
  if (!tabAuth) {
    const name = 'atlas-tab';
    const app = getApps().find(item => item.name === name) || initializeApp(config, name);
    tabAuth = initializeAuth(app, {persistence: [browserSessionPersistence, inMemoryPersistence]});
  }
  return tabAuth;
}

export function openGooglePopup(auth, provider) {
  return signInWithPopup(auth, provider, browserPopupRedirectResolver);
}
