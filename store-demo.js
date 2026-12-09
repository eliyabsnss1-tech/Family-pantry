// On-device demo store. Same API as the Firebase store, saved in localStorage.
// You can even make two demo accounts on one phone to try houses + invite codes.
import { randomCode, cleanCode, usernameToEmail, emailToUsername } from './store.js';

const KEY = 'pantry-demo-db';
const SESSION = 'pantry-demo-session';

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; }
}
let data = load() || { users: {}, houses: {}, invites: {}, items: {} };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {} };
const id = () => Math.random().toString(36).slice(2, 12);

const listeners = new Set();
const emit = () => { save(); listeners.forEach((fn) => fn()); };
const sub = (fn) => { listeners.add(fn); fn(); return () => listeners.delete(fn); };

export function createDemoStore() {
  let uid = localStorage.getItem(SESSION);
  if (uid && !data.users[uid]) uid = null;
  const authCbs = new Set();
  const user = () => uid && { uid, name: data.users[uid].name, username: emailToUsername(data.users[uid].email) };
  const setSession = (u) => { uid = u; u ? localStorage.setItem(SESSION, u) : localStorage.removeItem(SESSION); authCbs.forEach((cb) => cb(user())); };
  const must = (cond, msg) => { if (!cond) throw new Error(msg); };
  const house = (hid) => { const h = data.houses[hid]; must(h, 'House not found.'); return h; };

  return {
    demo: true,
    onAuth(cb) { authCbs.add(cb); setTimeout(() => cb(user())); return () => authCbs.delete(cb); },

    // Admin panel: in demo mode every account on this phone counts as admin (it's all local anyway).
    isAdmin: () => !!uid,
    async adminOverview() {
      const houses = Object.entries(data.houses).map(([hid, h]) => ({ id: hid, ...structuredClone(h), itemCount: Object.keys(data.items[hid] || {}).length }));
      const users = Object.entries(data.users).map(([u, x]) => ({ uid: u, name: x.name, username: emailToUsername(x.email) }));
      return { houses, users };
    },
    async adminItems(hid) { return Object.entries(data.items[hid] || {}).map(([iid, it]) => ({ id: iid, ...it })); },

    async signUp(name, username, password) {
      const email = usernameToEmail(username);
      must(password.length >= 6, 'Password needs at least 6 characters.');
      must(!Object.values(data.users).some((u) => u.email === email), 'That username is taken. Pick another one, or sign in if it’s yours.');
      const u = id();
      data.users[u] = { name: name.trim(), email, password };
      save(); setSession(u); return user();
    },
    async signIn(username, password) {
      const email = usernameToEmail(username);
      const entry = Object.entries(data.users).find(([, u]) => u.email === email);
      must(entry && entry[1].password === password, 'Wrong username or password.');
      setSession(entry[0]); return user();
    },
    async signOut() { setSession(null); },
    async updateName(name) {
      data.users[uid].name = name.trim();
      Object.values(data.houses).forEach((h) => { if (h.memberNames[uid]) h.memberNames[uid] = name.trim(); });
      emit(); setSession(uid); return user();
    },

    watchHouses(cb) {
      const me = uid;
      return sub(() => cb(Object.entries(data.houses).filter(([, h]) => h.members.includes(me)).map(([hid, h]) => ({ id: hid, ...structuredClone(h) }))));
    },
    async createHouse(name) {
      const hid = id(); let code;
      do { code = randomCode(); } while (data.invites[code]);
      data.houses[hid] = { name: name.trim(), ownerId: uid, members: [uid], memberNames: { [uid]: data.users[uid].name }, inviteCode: code };
      data.invites[code] = { houseId: hid }; data.items[hid] = {};
      emit(); return hid;
    },
    async joinHouse(code) {
      const inv = data.invites[cleanCode(code)];
      must(inv, 'No house found with that code. Check it and try again.');
      const h = house(inv.houseId);
      if (!h.members.includes(uid)) h.members.push(uid);
      h.memberNames[uid] = data.users[uid].name;
      emit(); return inv.houseId;
    },
    async addCategory(hid, cat) { (house(hid).categories ||= []).push(cat); emit(); },
    async removeCategory(hid, cat) { const h = house(hid); h.categories = (h.categories || []).filter((c) => c.id !== cat.id); emit(); },
    async renameHouse(hid, name) { house(hid).name = name.trim(); emit(); },
    async removeMember(hid, m) { const h = house(hid); h.members = h.members.filter((x) => x !== m); delete h.memberNames[m]; emit(); },
    async leaveHouse(hid) { return this.removeMember(hid, uid); },
    async deleteHouse(h) { delete data.invites[h.inviteCode]; delete data.houses[h.id]; delete data.items[h.id]; emit(); },

    watchItems(hid, cb) {
      return sub(() => cb(Object.entries(data.items[hid] || {}).map(([iid, it]) => ({ id: iid, ...it }))));
    },
    async addItem(hid, item) { (data.items[hid] ||= {})[id()] = { ...item, updatedBy: data.users[uid].name }; emit(); },
    async updateItem(hid, iid, patch) { Object.assign(data.items[hid][iid], patch, { updatedBy: data.users[uid].name }); emit(); },
    async adjust(hid, item, delta) {
      const it = data.items[hid][item.id];
      it.amount = Math.max(0, Math.round(((it.amount || 0) + delta) * 1000) / 1000);
      it.updatedBy = data.users[uid].name; emit();
    },
    async deleteItem(hid, iid) { delete data.items[hid][iid]; emit(); },
  };
}
