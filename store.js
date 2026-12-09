// Picks the real (Firebase) store when a config is present, otherwise the on-device demo store.
// Both expose the same functions, so the app doesn't care which one it's using.
import { firebaseConfig } from './firebase-config.js';

export async function createStore() {
  if (firebaseConfig.apiKey) {
    const m = await import('./store-firebase.js');
    return m.createFirebaseStore(firebaseConfig);
  }
  const m = await import('./store-demo.js');
  return m.createDemoStore();
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I to avoid confusion
export function randomCode(len = 6) {
  const arr = crypto.getRandomValues(new Uint32Array(len));
  return Array.from(arr, (n) => CODE_CHARS[n % CODE_CHARS.length]).join('');
}

// Accounts use a username. Firebase needs an email, so each username gets a private
// made-up address on this domain. No mail is ever sent to it.
export const USER_DOMAIN = 'users.family-pantry.app';
export function usernameToEmail(username) {
  const u = String(username || '').trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,20}$/.test(u)) {
    throw new Error('Usernames are 3–20 English letters or numbers (you can also use . _ -), no spaces.');
  }
  return `${u}@${USER_DOMAIN}`;
}
export const emailToUsername = (email) => String(email || '').split('@')[0];

export function cleanCode(code) {
  return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}
