import { randomCode, cleanCode, usernameToEmail, emailToUsername } from './store.js';

const V = '10.14.1';
const { initializeApp } = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
const {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, updateProfile,
} = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`);
const {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  collection, doc, onSnapshot, query, where, getDoc, getDocs, addDoc, updateDoc,
  writeBatch, increment, serverTimestamp, arrayUnion, arrayRemove, deleteField,
  setDoc, getCountFromServer,
} = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`);
import { adminUid } from './firebase-config.js';

const ERRORS = {
  'auth/invalid-email': 'That username can’t be used. Try English letters and numbers.',
  'auth/missing-password': 'Please enter a password.',
  'auth/weak-password': 'Password needs at least 6 characters.',
  'auth/email-already-in-use': 'That username is taken. Pick another one, or sign in if it’s yours.',
  'auth/invalid-credential': 'Wrong username or password.',
  'auth/wrong-password': 'Wrong username or password.',
  'auth/user-not-found': 'No account with that username.',
  'auth/too-many-requests': 'Too many tries. Wait a minute and try again.',
  'auth/network-request-failed': 'No internet connection.',
  'permission-denied': 'You don’t have permission to do that.',
};
function friendly(e) {
  return new Error(ERRORS[e?.code] || e?.message || 'Something went wrong.');
}
const wrap = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { throw friendly(e); } };

export function createFirebaseStore(config) {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });

  const me = () => auth.currentUser;
  const myName = () => me()?.displayName || emailToUsername(me()?.email) || 'Me';
  const toUser = (u) => u && { uid: u.uid, name: u.displayName || emailToUsername(u.email), username: emailToUsername(u.email) };
  const itemsCol = (houseId) => collection(db, 'houses', houseId, 'items');

  // Keeps users/{uid} up to date so the admin can see every account. Never blocks or breaks the app.
  const recordSeen = () => {
    const u = me(); if (!u) return;
    setDoc(doc(db, 'users', u.uid), {
      name: myName(), username: emailToUsername(u.email),
      createdAt: u.metadata?.creationTime ? new Date(u.metadata.creationTime).toISOString() : null,
      lastSeen: serverTimestamp(),
    }, { merge: true }).catch(() => {});
  };
  const ms = (v) => (v?.toMillis ? v.toMillis() : v ? Date.parse(v) || null : null);

  return {
    demo: false,

    onAuth(cb) { return onAuthStateChanged(auth, (u) => { if (u) recordSeen(); cb(toUser(u)); }); },

    signUp: wrap(async (name, username, password) => {
      const cred = await createUserWithEmailAndPassword(auth, usernameToEmail(username), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      recordSeen();
      return toUser(auth.currentUser);
    }),
    signIn: wrap(async (username, password) => toUser((await signInWithEmailAndPassword(auth, usernameToEmail(username), password)).user)),
    signOut: () => signOut(auth),
    updateName: wrap(async (name) => { await updateProfile(me(), { displayName: name.trim() }); recordSeen(); return toUser(me()); }),

    // ----- admin (read-only; firestore.rules only lets adminUid do this) -----
    isAdmin: () => !!adminUid && me()?.uid === adminUid,
    // Live: cb({ houses, users }) again whenever a house or account is added, changed or removed.
    adminWatch(cb, onError) {
      let houses = null, users = null;
      const counts = new Map();
      const emit = () => { if (houses && users) cb({ houses: houses.map((h) => ({ ...h, itemCount: counts.get(h.id) ?? null })), users }); };
      const count = (id) => getCountFromServer(itemsCol(id)).then((c) => { counts.set(id, c.data().count); emit(); }).catch(() => {});
      const fail = (e) => { console.error(e); onError?.(friendly(e)); };
      const offH = onSnapshot(collection(db, 'houses'), (snap) => {
        houses = snap.docs.map((d) => ({ id: d.id, ...d.data(), createdAt: ms(d.data().createdAt) }));
        snap.docChanges().forEach((ch) => { if (ch.type !== 'removed') count(ch.doc.id); });
        emit();
      }, fail);
      const offU = onSnapshot(collection(db, 'users'), (snap) => {
        users = snap.docs.map((d) => ({ uid: d.id, ...d.data(), createdAt: ms(d.data().createdAt), lastSeen: ms(d.data().lastSeen) }));
        emit();
      }, fail);
      return () => { offH(); offU(); };
    },
    adminItems: wrap(async (houseId) => (await getDocs(itemsCol(houseId))).docs.map((d) => ({ id: d.id, ...d.data() }))),

    watchHouses(cb) {
      const q = query(collection(db, 'houses'), where('members', 'array-contains', me().uid));
      return onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), (e) => console.error(e));
    },

    createHouse: wrap(async (name) => {
      const uid = me().uid;
      const houseRef = doc(collection(db, 'houses'));
      for (let attempt = 0; attempt < 5; attempt++) {
        const code = randomCode();
        const batch = writeBatch(db);
        batch.set(houseRef, {
          name: name.trim(), ownerId: uid, members: [uid], memberNames: { [uid]: myName() },
          inviteCode: code, createdAt: serverTimestamp(),
        });
        batch.set(doc(db, 'invites', code), { houseId: houseRef.id });
        try { await batch.commit(); return houseRef.id; } catch (e) { if (attempt === 4) throw e; }
      }
    }),

    joinHouse: wrap(async (rawCode) => {
      const code = cleanCode(rawCode);
      const inv = await getDoc(doc(db, 'invites', code)).catch(() => null);
      if (!inv || !inv.exists()) throw new Error('No house found with that code. Check it and try again.');
      const houseId = inv.data().houseId;
      const uid = me().uid;
      await updateDoc(doc(db, 'houses', houseId), {
        members: arrayUnion(uid), [`memberNames.${uid}`]: myName(), lastJoinCode: code,
      });
      return houseId;
    }),

    setMyName: wrap((houseId, name) => updateDoc(doc(db, 'houses', houseId), { [`memberNames.${me().uid}`]: name.trim() })),

    addCategory: wrap((houseId, cat) => updateDoc(doc(db, 'houses', houseId), { categories: arrayUnion(cat) })),
    removeCategory: wrap((houseId, cat) => updateDoc(doc(db, 'houses', houseId), { categories: arrayRemove(cat) })),

    renameHouse: wrap((houseId, name) => updateDoc(doc(db, 'houses', houseId), { name: name.trim() })),

    removeMember: wrap((houseId, uid) => updateDoc(doc(db, 'houses', houseId), {
      members: arrayRemove(uid), [`memberNames.${uid}`]: deleteField(),
    })),

    leaveHouse: wrap((houseId) => {
      const uid = me().uid;
      return updateDoc(doc(db, 'houses', houseId), { members: arrayRemove(uid), [`memberNames.${uid}`]: deleteField() });
    }),

    deleteHouse: wrap(async (house) => {
      const items = await getDocs(itemsCol(house.id));
      const batch = writeBatch(db);
      items.forEach((d) => batch.delete(d.ref));
      batch.delete(doc(db, 'invites', house.inviteCode));
      batch.delete(doc(db, 'houses', house.id));
      await batch.commit();
    }),

    // onError: the listener stopped (e.g. the house was only just created and the server didn't have it yet).
    watchItems(houseId, cb, onError) {
      return onSnapshot(itemsCol(houseId), (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), (e) => { console.error(e); onError?.(e); });
    },

    // Writes are not awaited by the UI: Firestore updates the screen instantly and syncs in the background (works offline too).
    addItem: wrap((houseId, item) => addDoc(itemsCol(houseId), { ...item, updatedBy: myName(), updatedAt: serverTimestamp() })),
    updateItem: wrap((houseId, id, patch) => updateDoc(doc(db, 'houses', houseId, 'items', id), { ...patch, updatedBy: myName(), updatedAt: serverTimestamp() })),
    adjust: wrap((houseId, item, delta) => {
      const ref = doc(db, 'houses', houseId, 'items', item.id);
      // increment() means two people tapping at once both count; clamp at 0 when going below.
      const amount = (item.amount || 0) + delta <= 0 ? 0 : increment(delta);
      return updateDoc(ref, { amount, updatedBy: myName(), updatedAt: serverTimestamp() });
    }),
    deleteItem: wrap(async (houseId, id) => {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'houses', houseId, 'items', id));
      await batch.commit();
    }),
  };
}
