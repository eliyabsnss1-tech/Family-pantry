import { createStore, cleanCode } from './store.js';
import { PRESETS, CATEGORIES, UNITS } from './presets.js';

// Bump this together with version.json on every change – installed apps compare the two and update themselves.
const APP_VERSION = 8;

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => String(Math.round((+n || 0) * 100) / 100);
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
// Built-in categories + the house's own ones, with "Other" always last.
const allCats = () => [...CATEGORIES.slice(0, -1), ...(house()?.categories || []), CATEGORIES[CATEGORIES.length - 1]];
const catOf = (id) => allCats().find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
const CAT_EMOJIS = ['🏷️', '🥗', '🍝', '🥫', '🍼', '🧃', '🍷', '🎂', '🌮', '🍣', '🥜', '🌶️', '🍫', '🧴', '💊', '🐶', '🐱', '🧽', '🎉', '⭐'];
const norm = (s) => String(s || '').trim().toLowerCase();
const buzz = () => { try { navigator.vibrate?.(8); } catch {} };

/* ---------- platform look: iPhone gets iOS style, everything else gets Samsung / Material You style ---------- */
const forced = new URLSearchParams(location.search).get('platform');
const isIOS = forced ? forced === 'ios' : /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
document.documentElement.classList.remove('ios', 'android');
document.documentElement.classList.add(isIOS ? 'ios' : 'android');
if (!isIOS) {
  const [light, dark] = document.querySelectorAll('meta[name=theme-color]');
  light.content = '#f8f9ff'; dark.content = '#111318';
}
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

const ICON = {
  pantry: '<svg viewBox="0 0 24 24"><path d="M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm1 2v6h14V5H5Zm0 8v6h14v-6H5Zm3-6h3v2H8V7Zm0 8h3v2H8v-2Zm6-8h2v2h-2V7Zm0 8h2v2h-2v-2Z"/></svg>',
  cart: '<svg viewBox="0 0 24 24"><path d="M7 18a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm10 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4ZM1 2h3.3l.9 2H21a1 1 0 0 1 .9 1.4l-3.6 7A2 2 0 0 1 16.6 14H8.1l-1 2H19v2H7a2 2 0 0 1-1.8-2.9L6.6 12.2 3 4H1V2Zm5.2 4 2.3 6h8.1l3.1-6H6.2Z"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path d="M19.4 13a7.7 7.7 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3.3h-4l-.4 2.6a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.7 7.7 0 0 0 0 2l-2.2 1.6 2 3.5 2.5-1c.5.4 1.1.7 1.7 1l.4 2.6h4l.4-2.6c.6-.3 1.2-.6 1.7-1l2.5 1 2-3.5-2.1-1.6ZM13 19h-2l-.3-2.2-.6-.2a5.5 5.5 0 0 1-1.6-.9l-.5-.4-2 .8-1-1.7 1.7-1.3-.1-.7a5.6 5.6 0 0 1 0-1.8l.1-.7-1.7-1.3 1-1.7 2 .8.5-.4c.5-.4 1-.7 1.6-.9l.6-.2L11 5h2l.3 2.2.6.2c.6.2 1.1.5 1.6.9l.5.4 2-.8 1 1.7-1.7 1.3.1.7a5.6 5.6 0 0 1 0 1.8l-.1.7 1.7 1.3-1 1.7-2-.8-.5.4c-.5.4-1 .7-1.6.9l-.6.2L13 19Zm-1-10.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm0 5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z"/></svg>',
  house: '<svg viewBox="0 0 24 24"><path d="M12 3 2 11.5l1.3 1.5L5 11.6V21h5v-6h4v6h5v-9.4l1.7 1.4 1.3-1.5L12 3Zm5 16h-1v-6H8v6H7v-9.1l5-4.3 5 4.3V19Z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7V4Z"/></svg>',
  minus: '<svg viewBox="0 0 24 24"><path d="M4 11h16v2H4z"/></svg>',
  search: '<svg viewBox="0 0 24 24"><path d="M10 3a7 7 0 0 1 5.6 11.2l5.1 5.1-1.4 1.4-5.1-5.1A7 7 0 1 1 10 3Zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 2 7 7l1.4 1.4L11 5.8V15h2V5.8l2.6 2.6L17 7l-5-5ZM5 11v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-9h-2v9H7v-9H5Z"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><path d="M9 2h10a2 2 0 0 1 2 2v12h-2V4H9V2ZM5 6h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Zm0 2v12h10V8H5Z"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="m6.4 5 5.6 5.6L17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4 6.4 5Z"/></svg>',
  chevron: '<svg viewBox="0 0 24 24"><path d="m7 10 5 5 5-5z"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m9 16.2-4.2-4.2-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2Z"/></svg>',
  pencil: '<svg viewBox="0 0 24 24"><path d="M3 17.3V21h3.7L17.8 9.9l-3.7-3.7L3 17.3Zm2 1.7v-.9l9.1-9.1.9.9L5.9 19H5ZM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8 3.7 3.7L20.7 7Z"/></svg>',
  chevronLeft: '<svg viewBox="0 0 24 24"><path d="M15.4 4.6 8 12l7.4 7.4 1.4-1.4-6-6 6-6z"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20v-2Z"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M9 3h6l1 2h4v2H4V5h4l1-2ZM6 8h12l-1 13H7L6 8Zm3 2v9h2v-9H9Zm4 0v9h2v-9h-2Z"/></svg>',
};

/* ---------- state ---------- */
const S = {
  user: undefined, houses: [], houseId: LS.get('pantry.house', null), items: [],
  tab: new URLSearchParams(location.search).get('tab') === 'shop' ? 'shop' : 'pantry', search: '', housesLoaded: false,
  editing: false, // items only open for changes while Edit is on
  unsubHouses: null, unsubItems: null, itemsFor: null,
};
const house = () => S.houses.find((h) => h.id === S.houseId) || null;
const app = $('#app');

// An invite link like  …/?join=ABC123  is remembered until you are signed in.
{
  const p = new URLSearchParams(location.search);
  const j = cleanCode(p.get('join'));
  if (j) LS.set('pantry.pendingJoin', j);
  if (p.has('join')) history.replaceState(null, '', location.pathname + (forced ? `?platform=${forced}` : ''));
}

let store;
try {
  store = await createStore();
} catch (e) {
  console.error(e);
  app.innerHTML = `<div class="center-msg"><div class="big-emoji">📡</div><h2>Can’t connect</h2><p>Check your internet connection and open the app again.</p><button class="btn filled" onclick="location.reload()">Try again</button></div>`;
  throw e;
}

/* ---------- message bar (with optional emoji and Undo) ---------- */
let toastT;
function notify({ text, emoji = '', bold = '', action = null, ms = 2600 }) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.innerHTML = `${emoji ? `<span class="toast-emoji">${esc(emoji)}</span>` : ''}<span class="toast-text">${bold ? `<b>${esc(bold)}</b> ` : ''}${esc(text)}</span>${action ? `<button class="toast-action">${esc(action.label)}</button>` : ''}`;
  t.classList.toggle('has-action', !!action);
  if (action) $('.toast-action', t).onclick = () => { t.classList.remove('show'); action.fn(); };
  t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), action ? Math.max(ms, 4500) : ms);
}
const toast = (msg) => notify({ text: msg });
// A message bar would cover the bottom of a screen sliding up, so hide it first.
const hideToast = () => { clearTimeout(toastT); $('#toast')?.classList.remove('show'); };
// Puts an item back to the amount it had, for Undo.
const undoAmount = (it, amount) => () => store.updateItem(S.houseId, it.id, { amount }).catch((e) => toast(e.message));

/* ---------- dialogs (iOS alert / Material dialog) ---------- */
function dialog({ title, message = '', input = null, ok = 'OK', cancel = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'dialog-wrap';
    onTop(wrap);
    wrap.innerHTML = `<div class="dialog" role="alertdialog" aria-modal="true">
      <div class="dialog-body"><h3>${esc(title)}</h3>${message ? `<p>${esc(message)}</p>` : ''}
      ${input ? `<input class="field" id="dlgInput" value="${esc(input.value || '')}" placeholder="${esc(input.placeholder || '')}" autocomplete="off">` : ''}</div>
      <div class="dialog-actions">${cancel ? `<button data-r="0">${esc(cancel)}</button>` : ''}<button data-r="1" class="${danger ? 'danger' : 'primary'}">${esc(ok)}</button></div></div>`;
    hideToast();
    document.body.append(wrap);
    requestAnimationFrame(() => wrap.classList.add('open'));
    const inp = $('#dlgInput', wrap);
    if (inp) setTimeout(() => { inp.focus(); inp.select(); }, 50);
    const done = (r) => {
      wrap.classList.remove('open');
      setTimeout(() => wrap.remove(), 220);
      resolve(r ? (inp ? inp.value.trim() : true) : (inp ? null : false));
    };
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('[data-r]');
      if (b) done(b.dataset.r === '1');
      else if (e.target === wrap && cancel) done(false);
    });
    inp?.addEventListener('keydown', (e) => { if (e.key === 'Enter') done(true); });
  });
}

/* ---------- layering: each screen that opens goes on top of the ones already open ---------- */
let zTop = 50;
const onTop = (el) => { el.style.zIndex = String(++zTop); };

/* ---------- bottom sheets and full pages ---------- */
let sheetOpen = false;
let pageInHistory = false; // a full page adds a history step, so the phone's Back button closes it
addEventListener('popstate', () => { if (pageInHistory) { pageInHistory = false; closeSheet(false, true); } });
function openSheet({ title, body, save = null, onSave = null, onMount = null, page = false, back = 'Back' }) {
  closeSheet(true);
  const wrap = document.createElement('div');
  wrap.className = page ? 'sheet-wrap page-wrap' : 'sheet-wrap';
  wrap.id = 'sheet';
  onTop(wrap);
  const closeBtn = page
    ? `<span class="ios-only back-label">${ICON.chevronLeft}${esc(back)}</span><span class="android-only icon">${ICON.back}</span>`
    : `<span class="ios-only">${save ? 'Cancel' : 'Done'}</span><span class="android-only icon">${ICON.close}</span>`;
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    ${page ? '' : '<div class="grabber"></div>'}
    <div class="sheet-head">
      <button class="sheet-cancel" data-sheet="close" aria-label="${page ? 'Back' : 'Close'}">${closeBtn}</button>
      <h2>${esc(title)}</h2>
      ${save ? `<button class="sheet-save" data-sheet="save">${esc(save)}</button>` : '<span class="sheet-spacer"></span>'}
    </div>
    <div class="sheet-body">${body}</div></div>`;
  hideToast();
  document.body.append(wrap);
  sheetOpen = true;
  requestAnimationFrame(() => wrap.classList.add('open'));
  wrap.addEventListener('click', async (e) => {
    if (e.target === wrap || e.target.closest('[data-sheet="close"]')) return closeSheet();
    if (e.target.closest('[data-sheet="save"]') && onSave) {
      const btn = e.target.closest('[data-sheet="save"]');
      btn.disabled = true;
      try { if ((await onSave(wrap)) !== false) closeSheet(); } finally { btn.disabled = false; }
    }
  });
  if (page) { history.pushState({ page: true }, ''); pageInHistory = true; }
  else dragToClose(wrap, () => closeSheet());
  onMount?.(wrap);
  return wrap;
}

/* ---------- picker: a searchable list that slides over a sheet (replaces plain dropdowns) ---------- */
// items: [{ value, label, emoji?, removable? }]. Resolves with the chosen value, or null if closed.
function openPicker({ title, items, value, placeholder, newLabel, withEmoji, onCreate, onRemove }) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'sheet-wrap picker-wrap';
    onTop(wrap);
    wrap.innerHTML = `<div class="sheet picker" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="grabber"></div>
      <div class="sheet-head">
        <button class="sheet-cancel" data-p="close" aria-label="Back"><span class="ios-only">Cancel</span><span class="android-only icon">${ICON.back}</span></button>
        <h2>${esc(title)}</h2><span class="sheet-spacer"></span>
      </div>
      <div class="picker-top"><div class="search"><span class="icon">${ICON.search}</span><input type="search" placeholder="${esc(placeholder)}" autocomplete="off" enterkeyhint="done"></div></div>
      <div class="sheet-body"><div class="picker-list"></div></div></div>`;
    hideToast();
    document.body.append(wrap);
    requestAnimationFrame(() => wrap.classList.add('open'));
    const input = $('.picker-top input', wrap), list = $('.picker-list', wrap);
    let creating = false, newEmoji = CAT_EMOJIS[0];

    const close = (v) => {
      wrap.classList.remove('open');
      setTimeout(() => wrap.remove(), 280);
      resolve(v ?? null);
    };
    const row = (i) => `<div class="pick-row ${i.value === value ? 'selected' : ''}">
        <button class="pick-main" data-v="${esc(i.value)}">${i.emoji ? `<span class="emoji">${esc(i.emoji)}</span>` : ''}<span class="row-text">${esc(i.label)}</span>${i.value === value ? `<span class="icon accent">${ICON.check}</span>` : ''}</button>
        ${i.removable ? `<button class="pick-del" data-del="${esc(i.value)}" aria-label="Delete ${esc(i.label)}">${ICON.trash}</button>` : ''}</div>`;
    const draw = () => {
      const raw = input.value.trim(), q = norm(raw);
      const shown = items.filter((i) => !q || norm(i.label).includes(q));
      const exact = items.some((i) => norm(i.label) === q);
      let html = '';
      if (creating && withEmoji) {
        html += `<div class="new-form group">
          <div class="new-form-row"><input class="new-emoji" maxlength="4" value="${esc(newEmoji)}" aria-label="Emoji"><input class="new-name" placeholder="Name" value="${esc(raw)}" autocomplete="off" enterkeyhint="done"></div>
          <div class="emoji-choices">${CAT_EMOJIS.map((e) => `<button class="emoji-choice ${e === newEmoji ? 'on' : ''}" data-emoji="${e}">${e}</button>`).join('')}</div>
          <div class="new-form-actions"><button class="btn text" data-p="nocreate">Cancel</button><button class="btn filled" data-p="create">Add</button></div></div>`;
      } else if (onCreate && !(q && exact)) {
        html += `<div class="group"><button class="pick-new" data-p="new"><span class="pick-plus">${ICON.plus}</span>${q ? `Add “${esc(raw)}”` : esc(newLabel)}</button></div>`;
      }
      html += shown.length ? `<div class="group">${shown.map(row).join('')}</div>` : (q ? '' : '');
      if (!shown.length && !onCreate) html += '<p class="hint">Nothing found.</p>';
      list.innerHTML = html;
    };
    const create = async () => {
      const name = withEmoji ? $('.new-name', wrap).value.trim() : input.value.trim();
      if (!name) { toast('Type a name first'); return; }
      const emoji = withEmoji ? ($('.new-emoji', wrap).value.trim() || '🏷️') : undefined;
      try { const v = await onCreate(name, emoji); if (v != null) close(v); } catch (e) { toast(e.message); }
    };
    draw();
    input.addEventListener('input', draw);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); input.blur(); } });
    wrap.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('.new-name')) { e.preventDefault(); create(); } });
    wrap.addEventListener('input', (e) => { if (e.target.matches('.new-emoji')) { newEmoji = e.target.value; wrap.querySelectorAll('.emoji-choice').forEach((b) => b.classList.toggle('on', b.dataset.emoji === newEmoji)); } });
    wrap.addEventListener('click', async (e) => {
      e.stopPropagation();
      if (e.target === wrap || e.target.closest('[data-p="close"]')) return close(null);
      const v = e.target.closest('[data-v]');
      if (v) return close(v.dataset.v);
      const em = e.target.closest('[data-emoji]');
      if (em) { newEmoji = em.dataset.emoji; $('.new-emoji', wrap).value = newEmoji; wrap.querySelectorAll('.emoji-choice').forEach((b) => b.classList.toggle('on', b === em)); return; }
      if (e.target.closest('[data-p="new"]')) {
        if (!withEmoji) return create();
        creating = true; draw(); setTimeout(() => $('.new-name', wrap)?.focus(), 50); return;
      }
      if (e.target.closest('[data-p="nocreate"]')) { creating = false; draw(); return; }
      if (e.target.closest('[data-p="create"]')) return create();
      const del = e.target.closest('[data-del]');
      if (del && onRemove) {
        const it = items.find((i) => i.value === del.dataset.del);
        if (await onRemove(it)) { items = items.filter((i) => i !== it); draw(); }
      }
    });
    dragToClose(wrap, () => close(null));
  });
}

function pickCategory(current) {
  const custom = new Set((house()?.categories || []).map((c) => c.id));
  return openPicker({
    title: 'Category', value: current, placeholder: 'Search categories', newLabel: 'New category', withEmoji: true,
    items: allCats().map((c) => ({ value: c.id, label: c.name, emoji: c.emoji, removable: custom.has(c.id) })),
    async onCreate(name, emoji) {
      const existing = allCats().find((c) => norm(c.name) === norm(name));
      if (existing) return existing.id;
      const cat = { id: 'c_' + Math.random().toString(36).slice(2, 10), name: name.slice(0, 30), emoji };
      await store.addCategory(S.houseId, cat);
      toast(`Added category ${name}`);
      return cat.id;
    },
    async onRemove(item) {
      const cat = (house()?.categories || []).find((c) => c.id === item.value);
      if (!cat) return false;
      const n = S.items.filter((i) => i.category === cat.id).length;
      const ok = await dialog({ title: `Delete “${cat.name}”?`, message: n ? `${n} item${n === 1 ? '' : 's'} in it will move to Other.` : 'It will be removed for everyone in the house.', ok: 'Delete', danger: true });
      if (!ok) return false;
      try { await store.removeCategory(S.houseId, cat); return true; } catch (e) { toast(e.message); return false; }
    },
  });
}

function pickUnit(current) {
  const units = [...new Set([...UNITS, ...S.items.map((i) => i.unit).filter(Boolean)])];
  return openPicker({
    title: 'Unit', value: current, placeholder: 'Search or type a unit', newLabel: 'Type your own unit in the search box',
    items: units.map((u) => ({ value: u, label: u })),
    onCreate: async (name) => name.slice(0, 16),
  });
}
/* ---------- "how much?" screen: amount (and optionally icon + unit) before adding ---------- */
const ITEM_EMOJIS = ['🥛', '🥚', '🧀', '🧈', '🍞', '🌾', '🍚', '🍝', '🥫', '🫘', '🍅', '🥒', '🥕', '🧅', '🥔', '🍎', '🍌', '🍋', '🍗', '🥩', '🐟', '🧂', '🍯', '☕', '🍵', '🧃', '🍪', '🍫', '🧻', '🧽', '📦'];
// Resolves with { amount, emoji, unit }, or null if closed.
function openQty({ title, name, emoji, unit, amount, step, okLabel = 'Add', editIcon = false, editUnit = false, current = null }) {
  return new Promise((resolve) => {
    let em = emoji || '📦', un = unit || 'pcs';
    const choices = [...new Set([em, ...ITEM_EMOJIS])].slice(0, 24);
    const wrap = document.createElement('div');
    wrap.className = 'sheet-wrap picker-wrap qty-wrap';
    onTop(wrap);
    wrap.innerHTML = `<div class="sheet qty-sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="grabber"></div>
      <div class="sheet-head">
        <button class="sheet-cancel" data-q="close" aria-label="Close"><span class="ios-only">Cancel</span><span class="android-only icon">${ICON.close}</span></button>
        <h2>${esc(title)}</h2><span class="sheet-spacer"></span>
      </div>
      <div class="sheet-body">
        <div class="qty-hero"><span class="qty-emoji">${esc(em)}</span><span class="qty-name">${esc(name)}</span>${current != null ? `<span class="muted">You have ${fmt(current)} ${esc(un)}</span>` : ''}</div>
        ${editIcon ? `<h4 class="section-title">Icon</h4><div class="group qty-icons"><div class="emoji-choices">${choices.map((e) => `<button class="emoji-choice ${e === em ? 'on' : ''}" data-qe="${esc(e)}">${esc(e)}</button>`).join('')}</div>
          <label class="qty-own">Or type your own <input class="new-emoji" maxlength="4" value="" aria-label="Your own emoji"></label></div>` : ''}
        <h4 class="section-title">How much${current != null ? ' did you buy' : ''}?</h4>
        <div class="group qty-box">
          <div class="qty-stepper"><button class="step big-step" data-qs="-">${ICON.minus}</button><input class="qty-input" type="number" inputmode="decimal" min="0" step="any" value="${fmt(amount)}" aria-label="Amount"><button class="step big-step" data-qs="+">${ICON.plus}</button></div>
          ${editUnit ? `<button class="qty-unit" data-q="unit"><span class="qty-unit-val">${esc(un)}</span><span class="icon">${ICON.chevron}</span></button>` : `<div class="qty-unit static">${esc(un)}</div>`}
          <div class="qty-quick">${[1, 2, 3, 5, 10].map((n) => `<button class="chip" data-qn="${n * (step || 1)}">${fmt(n * (step || 1))}</button>`).join('')}</div>
        </div>
        <button class="btn filled wide" data-q="ok">${esc(okLabel)}</button>
      </div></div>`;
    hideToast();
    document.body.append(wrap);
    requestAnimationFrame(() => wrap.classList.add('open'));
    const input = $('.qty-input', wrap);
    const close = (v) => { wrap.classList.remove('open'); setTimeout(() => wrap.remove(), 280); resolve(v ?? null); };
    const setEmoji = (e) => { em = e; $('.qty-emoji', wrap).textContent = e; wrap.querySelectorAll('[data-qe]').forEach((b) => b.classList.toggle('on', b.dataset.qe === e)); };
    wrap.addEventListener('input', (e) => { if (e.target.matches('.new-emoji') && e.target.value.trim()) setEmoji(e.target.value.trim()); });
    wrap.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target === input) { e.preventDefault(); $('[data-q="ok"]', wrap).click(); } });
    wrap.addEventListener('click', async (e) => {
      e.stopPropagation();
      if (e.target === wrap || e.target.closest('[data-q="close"]')) return close(null);
      const qe = e.target.closest('[data-qe]');
      if (qe) { buzz(); return setEmoji(qe.dataset.qe); }
      const qs = e.target.closest('[data-qs]');
      if (qs) { buzz(); const st = step || 1; input.value = fmt(Math.max(0, (parseFloat(input.value) || 0) + (qs.dataset.qs === '+' ? st : -st))); return; }
      const qn = e.target.closest('[data-qn]');
      if (qn) { buzz(); input.value = qn.dataset.qn; wrap.querySelectorAll('[data-qn]').forEach((b) => b.classList.toggle('on', b === qn)); return; }
      if (e.target.closest('[data-q="unit"]')) {
        const v = await pickUnit(un);
        if (v != null) { un = v; $('.qty-unit-val', wrap).textContent = v; }
        return;
      }
      if (e.target.closest('[data-q="ok"]')) {
        const a = parseFloat(String(input.value).replace(',', '.'));
        if (!(a > 0)) { toast('Choose how much'); return; }
        close({ amount: a, emoji: em, unit: un });
      }
    });
    dragToClose(wrap, () => close(null));
  });
}

function closeSheet(instant, fromBackButton = false) {
  const w = $('#sheet');
  if (!w) return;
  w.id = '';
  sheetOpen = false;
  // Closed with the on-screen button: remove the page's history step too.
  if (w.classList.contains('page-wrap') && pageInHistory && !fromBackButton) { pageInHistory = false; history.back(); }
  if (instant) return w.remove();
  w.classList.remove('open');
  setTimeout(() => { w.remove(); applyUpdate(); }, 280);
}
function dragToClose(wrap, onClose) {
  const sheet = $('.sheet', wrap), handle = $('.sheet-head', wrap), grab = $('.grabber', wrap);
  let y0 = null, dy = 0;
  const start = (e) => { y0 = e.touches[0].clientY; dy = 0; sheet.style.transition = 'none'; };
  const move = (e) => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); sheet.style.transform = `translateY(${dy}px)`; };
  const end = () => { if (y0 == null) return; y0 = null; sheet.style.transition = ''; sheet.style.transform = ''; if (dy > 110) onClose(); };
  [handle, grab].forEach((el) => { el.addEventListener('touchstart', start, { passive: true }); el.addEventListener('touchmove', move, { passive: true }); el.addEventListener('touchend', end); });
}

/* ---------- screens ---------- */
function render() {
  if (S.user === undefined) return;
  if (!S.user) return renderAuth();
  if (!S.housesLoaded) return renderLoading();
  if (!house()) return renderWelcome();
  renderMain();
}

function renderLoading() {
  app.innerHTML = '<div class="center-msg"><div class="spinner"></div></div>';
}

function demoBanner() {
  return store.demo ? '<div class="demo-banner">Demo mode: everything is saved only on this phone. Connect Firebase (see SETUP.md) to share with family.</div>' : '';
}

let authMode = 'signin';
function renderAuth() {
  const up = authMode === 'signup';
  app.innerHTML = `<div class="auth">
    ${demoBanner()}
    <div class="auth-hero"><img src="icon-192.png" alt="" class="auth-logo"><h1>Family Pantry</h1><p>Know what’s in the kitchen, together.</p></div>
    <form id="authForm" class="auth-form" novalidate>
      <div class="group">
        ${up ? '<label class="row-input"><span>Name</span><input name="name" autocomplete="name" placeholder="What your family calls you" required></label>' : ''}
        <label class="row-input"><span>Username</span><input name="username" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${up ? 'e.g. eliya' : 'Username'}" maxlength="20" required></label>
        <label class="row-input"><span>Password</span><input name="password" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" placeholder="${up ? 'At least 6 characters' : 'Password'}" required></label>
      </div>
      ${up ? '<p class="hint auth-hint">Your username is how you sign in. English letters and numbers, no spaces. Remember your password: it can’t be reset.</p>' : ''}
      <p class="form-error" id="authErr" role="alert"></p>
      <button class="btn filled wide" type="submit">${up ? 'Create account' : 'Sign in'}</button>
      ${up ? '' : '<button class="btn text wide" type="button" data-act="forgot">Forgot password?</button>'}
    </form>
    <div class="auth-switch">${up ? 'Already have an account?' : 'New here?'} <button class="link" data-act="authmode">${up ? 'Sign in' : 'Create an account'}</button></div>
    ${installHint()}
  </div>`;
  $('#authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target), btn = e.target.querySelector('[type=submit]');
    const name = (f.get('name') || '').trim();
    if (up && !name) return ($('#authErr').textContent = 'Please enter your name.');
    btn.disabled = true; $('#authErr').textContent = '';
    try {
      if (up) await store.signUp(name, f.get('username'), f.get('password'));
      else await store.signIn(f.get('username'), f.get('password'));
    } catch (err) { $('#authErr').textContent = err.message; btn.disabled = false; }
  });
}

function renderWelcome() {
  const pending = LS.get('pantry.pendingJoin', '');
  app.innerHTML = `<div class="welcome">
    ${demoBanner()}
    <div class="auth-hero"><div class="big-emoji">🏠</div><h1>Hi ${esc(S.user.name)}!</h1><p>Make a house for your family, or join one with an invite code.</p></div>
    <section class="card-block">
      <h3>Join a house</h3>
      <p class="muted">Ask whoever made the house for its 6-letter code.</p>
      <input class="field code-field" id="joinCode" placeholder="ABC123" maxlength="8" autocapitalize="characters" autocomplete="off" value="${esc(pending)}">
      <button class="btn filled wide" data-act="join">Join house</button>
    </section>
    <div class="or"><span>or</span></div>
    <section class="card-block">
      <h3>Make a new house</h3>
      <p class="muted">You’ll get a code to share with your family.</p>
      <input class="field" id="newHouse" placeholder="House name" value="${esc(S.user.name)}’s House" autocomplete="off">
      <button class="btn tonal wide" data-act="create">Create house</button>
    </section>
    <button class="btn text wide" data-act="signout">Sign out</button>
  </div>`;
}

function renderMain() {
  const titles = { pantry: 'Pantry', shop: 'To Buy', house: 'Settings' };
  const h = house();
  const need = S.items.filter(isLow).length;
  app.innerHTML = `<div class="shell">
    <header class="appbar">
      <div class="appbar-row">
        <button class="house-chip" data-act="switch" aria-label="Switch house">${esc(h.name)}${S.houses.length > 1 ? `<span class="icon">${ICON.chevron}</span>` : ''}</button>
        <h1 class="small-title">${titles[S.tab]}</h1>
        ${S.tab === 'pantry' || (S.tab === 'shop' && need) ? editBtn() : ''}
        ${S.editing ? '' : S.tab === 'pantry' ? `<button class="icon-btn top-btn" data-act="add" aria-label="Add item">${ICON.plus}</button>` : S.tab === 'shop' && need ? `<button class="icon-btn top-btn" data-act="sharelist" aria-label="Share list">${ICON.share}</button>` : '<span class="icon-btn-spacer"></span>'}
      </div>
      <h1 class="large-title">${titles[S.tab]}</h1>
    </header>
    <main id="content" class="content"></main>
    <nav class="tabbar">
      ${tabBtn('pantry', 'Pantry', ICON.pantry)}
      ${tabBtn('shop', 'To Buy', ICON.cart, need)}
      ${tabBtn('house', 'Settings', ICON.gear)}
    </nav>
  </div>`;
  renderTab();
}
function editBtn() {
  return S.editing
    ? '<button class="edit-btn on" data-act="editmode" aria-pressed="true"><span class="android-only icon">' + ICON.check + '</span>Done</button>'
    : '<button class="edit-btn" data-act="editmode" aria-pressed="false"><span class="android-only icon">' + ICON.pencil + '</span>Edit</button>';
}
function tabBtn(id, label, icon, badge) {
  return `<button class="tab ${S.tab === id ? 'active' : ''}" data-tab="${id}" aria-current="${S.tab === id ? 'page' : 'false'}">
    <span class="tab-icon">${icon}${badge ? `<span class="badge">${badge}</span>` : ''}</span><span class="tab-label">${label}</span></button>`;
}

function renderTab() {
  const c = $('#content');
  if (!c) return;
  if (S.tab === 'pantry') {
    c.innerHTML = `${demoBanner()}<div class="search"><span class="icon">${ICON.search}</span><input id="search" type="search" placeholder="Search items or categories" value="${esc(S.search)}" autocomplete="off"></div><div id="list"></div>`;
  } else if (S.tab === 'shop') {
    c.innerHTML = '<div id="list"></div>';
  } else {
    c.innerHTML = '<div id="list"></div>';
  }
  renderList();
}

const editHint = () => `<div class="edit-hint"><span class="icon">${ICON.pencil}</span>Tap an item to change it. Press Done when you’re finished.</div>`;
const isLow = (it) => (+it.amount || 0) <= (+it.low || 0);

function itemRow(it) {
  const amt = +it.amount || 0;
  const status = amt <= 0 ? '<span class="pill out">Out</span>' : isLow(it) ? `<span class="pill low">${S.tab === 'shop' ? `${fmt(amt)} left` : 'Low'}</span>` : '';
  const inner = `<span class="emoji">${esc(it.emoji || '📦')}</span>
      <span class="item-text"><span class="item-name">${esc(it.name)}</span><span class="item-sub">${S.editing ? `${fmt(amt)} ` : ''}${esc(it.unit || '')} ${status}</span></span>`;
  // Edit mode: the whole row is one button that opens the item; the −/+ buttons are hidden so nothing changes by accident.
  if (S.editing) {
    return `<div class="item editing ${amt <= 0 ? 'is-out' : ''}" data-id="${it.id}">
    <button class="item-main" data-edit="${it.id}" aria-label="Change ${esc(it.name)}">${inner}<span class="edit-mark icon">${ICON.pencil}</span></button></div>`;
  }
  // To Buy: one "Add" button (you bought it) and a trash can, instead of the −/number/+ stepper.
  if (S.tab === 'shop') {
    return `<div class="item buy-row" data-id="${it.id}">
    <div class="item-main">${inner}</div>
    <button class="buy-add" data-buy="${it.id}" aria-label="Bought ${esc(it.name)}">${ICON.plus}<span>Add</span></button>
    <button class="trash" data-trash="${it.id}" aria-label="Delete ${esc(it.name)}">${ICON.trash}</button>
  </div>`;
  }
  return `<div class="item ${amt <= 0 ? 'is-out' : ''}" data-id="${it.id}">
    <div class="item-main">${inner}</div>
    <div class="stepper">
      <button class="step" data-minus="${it.id}" aria-label="Remove ${fmt(it.step || 1)} ${esc(it.name)}" ${amt <= 0 ? 'disabled' : ''}>${ICON.minus}</button>
      <span class="qty" aria-live="polite">${fmt(amt)}</span>
      <button class="step" data-plus="${it.id}" aria-label="Add ${fmt(it.step || 1)} ${esc(it.name)}">${ICON.plus}</button>
    </div>
  </div>`;
}

function groupList(items) {
  const groups = new Map();
  for (const c of allCats()) groups.set(c.id, []);
  for (const it of items) (groups.get(it.category) || groups.get('other')).push(it);
  let html = '';
  for (const [cid, list] of groups) {
    if (!list.length) continue;
    list.sort((a, b) => a.name.localeCompare(b.name));
    const c = catOf(cid);
    html += `<section class="list-section"><h4 class="section-title">${c.emoji} ${esc(c.name)}</h4><div class="group">${list.map(itemRow).join('')}</div></section>`;
  }
  return html;
}

function renderList() {
  const el = $('#list');
  if (!el) return;
  if (S.tab === 'pantry') {
    // Things that ran out leave the pantry and live on the To Buy tab until someone taps + there.
    const q = norm(S.search);
    const inStock = S.items.filter((i) => (+i.amount || 0) > 0);
    const outCount = S.items.length - inStock.length;
    const items = q ? inStock.filter((i) => norm(i.name).includes(q) || norm(catOf(i.category).name).includes(q)) : inStock;
    const outNote = outCount ? `<button class="out-note" data-tab="shop">${outCount} ${outCount === 1 ? 'thing is' : 'things are'} out · tap to see To Buy</button>` : '';
    const outMatch = q && S.items.find((i) => !(+i.amount > 0) && norm(i.name).includes(q));
    if (!S.items.length) {
      el.innerHTML = `<div class="empty"><div class="big-emoji">🧺</div><h3>Your pantry is empty</h3><p>Add flour, milk, eggs and anything else you keep at home.</p><button class="btn filled" data-act="add">Add items</button></div>`;
    } else if (!inStock.length && !q) {
      el.innerHTML = `<div class="empty"><div class="big-emoji">🛒</div><h3>Everything is out</h3><p>Time to go shopping. When you buy something, tap + on the To Buy tab and it comes back here.</p><button class="btn filled" data-tab="shop">See To Buy</button></div>`;
    } else if (!items.length) {
      el.innerHTML = outMatch
        ? `<div class="empty"><p>${esc(outMatch.emoji)} ${esc(outMatch.name)} is out, so it’s on the To Buy list.</p><button class="btn tonal" data-plus="${outMatch.id}">I have some now (+${fmt(outMatch.step || 1)})</button></div>`
        : `<div class="empty"><p>Nothing called “${esc(S.search)}”.</p><button class="btn tonal" data-act="addnamed">Add “${esc(S.search)}”</button></div>`;
    } else el.innerHTML = (S.editing ? editHint() : outNote) + groupList(items);
  } else if (S.tab === 'shop') {
    const need = S.items.filter(isLow).sort((a, b) => (+a.amount || 0) - (+b.amount || 0) || a.name.localeCompare(b.name));
    el.innerHTML = need.length
      ? `${S.editing ? editHint() : '<p class="hint">Things that are out or running low. Tap Add when you’ve bought one.</p>'}<div class="group">${need.map(itemRow).join('')}</div>
         <button class="btn tonal wide share-btn" data-act="sharelist"><span class="icon">${ICON.share}</span>Send this list</button>`
      : `<div class="empty"><div class="big-emoji">✅</div><h3>Nothing to buy</h3><p>When something runs out or gets low, it shows up here.</p></div>`;
  } else {
    el.innerHTML = houseScreen();
  }
}

function houseScreen() {
  const h = house();
  const mine = h.ownerId === S.user.uid;
  const members = h.members.map((uid) => ({ uid, name: h.memberNames?.[uid] || 'Someone' }))
    .sort((a, b) => (b.uid === h.ownerId) - (a.uid === h.ownerId) || a.name.localeCompare(b.name));
  return `${demoBanner()}
  <section class="list-section"><h4 class="section-title">Invite your family</h4>
    <div class="group invite">
      <div class="invite-code" aria-label="Invite code">${esc(h.inviteCode.split('').join(' '))}</div>
      <p class="muted center">They download the app, make an account, and type this code.</p>
      <div class="invite-actions">
        <button class="btn filled" data-act="invite"><span class="icon">${ICON.share}</span>Send invite</button>
        <button class="btn tonal" data-act="copycode"><span class="icon">${ICON.copy}</span>Copy code</button>
      </div>
    </div>
  </section>
  <section class="list-section"><h4 class="section-title">People in ${esc(h.name)} (${members.length})</h4>
    <div class="group">
      ${members.map((m) => `<div class="row">
        <span class="avatar" style="--h:${hue(m.uid)}">${esc(m.name.slice(0, 1).toUpperCase())}</span>
        <span class="row-text">${esc(m.name)}${m.uid === S.user.uid ? ' <span class="muted">(you)</span>' : ''}${m.uid === h.ownerId ? '<span class="pill owner">Owner</span>' : ''}</span>
        ${mine && m.uid !== S.user.uid ? `<button class="row-btn danger" data-kick="${m.uid}" data-name="${esc(m.name)}">Remove</button>` : ''}
      </div>`).join('')}
    </div>
  </section>
  <section class="list-section"><h4 class="section-title">House</h4>
    <div class="group">
      <button class="row nav" data-act="rename"><span class="row-text">House name</span><span class="row-value">${esc(h.name)}</span></button>
      <button class="row nav" data-act="switch"><span class="row-text">Your houses</span><span class="row-value">${S.houses.length}</span></button>
      <button class="row nav" data-act="newhouse"><span class="row-text">Make or join another house</span></button>
      <button class="row nav danger" data-act="${mine ? 'deletehouse' : 'leave'}"><span class="row-text">${mine ? 'Delete this house' : 'Leave this house'}</span></button>
    </div>
  </section>
  <section class="list-section"><h4 class="section-title">You</h4>
    <div class="group">
      <button class="row nav" data-act="myname"><span class="row-text">Your name</span><span class="row-value">${esc(S.user.name)}</span></button>
      <div class="row"><span class="row-text">Username</span><span class="row-value">${esc(S.user.username)}</span></div>
      ${deferredInstall ? '<button class="row nav" data-act="install"><span class="row-text">Install app</span></button>' : ''}
      <button class="row nav" data-act="checkupdate"><span class="row-text">Check for updates</span><span class="row-value">v${APP_VERSION}</span></button>
      <button class="row nav danger" data-act="signout"><span class="row-text">Sign out</span></button>
    </div>
  </section>`;
}
function hue(s) { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; }

/* ---------- item sheets ---------- */
function itemForm(it) {
  const cat = catOf(it.category);
  const arrow = `<span class="pick-arrow android-only icon">${ICON.chevron}</span>`;
  return `<form class="item-form" onsubmit="return false">
    <div class="group">
      <label class="row-input"><span>Name</span><input name="name" value="${esc(it.name)}" placeholder="e.g. Flour" autocomplete="off" required></label>
      <label class="row-input"><span>Emoji</span><input name="emoji" value="${esc(it.emoji)}" maxlength="4" class="emoji-input" autocomplete="off"></label>
      <button type="button" class="row-input pick" data-pick="category"><span>Category</span><input type="hidden" name="category" value="${esc(cat.id)}"><span class="pick-value">${esc(cat.emoji)} ${esc(cat.name)}</span>${arrow}</button>
    </div>
    <h4 class="section-title">How much</h4>
    <div class="group">
      <div class="row-input"><span>Amount</span>
        <div class="stepper big"><button type="button" class="step" data-f="-">${ICON.minus}</button><input name="amount" type="number" inputmode="decimal" step="any" min="0" value="${fmt(it.amount)}"><button type="button" class="step" data-f="+">${ICON.plus}</button></div></div>
      <button type="button" class="row-input pick" data-pick="unit"><span>Unit</span><input type="hidden" name="unit" value="${esc(it.unit || 'pcs')}"><span class="pick-value">${esc(it.unit || 'pcs')}</span>${arrow}</button>
      <label class="row-input"><span>Each tap</span><input name="step" type="number" inputmode="decimal" step="any" min="0.01" value="${fmt(it.step || 1)}"></label>
      <label class="row-input"><span>Low when at</span><input name="low" type="number" inputmode="decimal" step="any" min="0" value="${fmt(it.low ?? 0)}"></label>
    </div>
    <p class="hint">“Each tap” is how much the − and + buttons change. When the amount is at or below “Low when at”, it goes on the To Buy list.</p>
  </form>`;
}
function readForm(root) {
  const f = new FormData($('.item-form', root));
  const num = (k, d) => { const v = parseFloat(String(f.get(k)).replace(',', '.')); return Number.isFinite(v) && v >= 0 ? v : d; };
  return {
    name: String(f.get('name') || '').trim(), emoji: String(f.get('emoji') || '').trim() || '📦',
    category: f.get('category'), unit: f.get('unit'),
    amount: num('amount', 0), step: num('step', 1) || 1, low: num('low', 0),
  };
}
function wireForm(root) {
  root.addEventListener('click', async (e) => {
    const pk = e.target.closest('[data-pick]');
    if (pk) {
      const form = pk.closest('form'), field = $(`[name=${pk.dataset.pick}]`, form);
      const v = await (pk.dataset.pick === 'category' ? pickCategory(field.value) : pickUnit(field.value));
      if (v == null) return;
      field.value = v;
      const c = catOf(v);
      $('.pick-value', pk).textContent = pk.dataset.pick === 'category' ? `${c.emoji} ${c.name}` : v;
      return;
    }
    const b = e.target.closest('[data-f]');
    if (!b) return;
    const inp = $('[name=amount]', root), step = parseFloat($('[name=step]', root).value) || 1;
    inp.value = fmt(Math.max(0, (parseFloat(inp.value) || 0) + (b.dataset.f === '+' ? step : -step)));
    buzz();
  });
}

function openEdit(id) {
  const it = S.items.find((i) => i.id === id);
  if (!it) return;
  openSheet({
    title: it.name, save: 'Save',
    body: `${itemForm(it)}<div class="group"><button class="row nav danger center" data-act="delitem" data-id="${it.id}">Delete ${esc(it.name)}</button></div>
      ${it.updatedBy ? `<p class="hint center">Last changed by ${esc(it.updatedBy)}</p>` : ''}`,
    onMount: wireForm,
    onSave: (root) => {
      const v = readForm(root);
      if (!v.name) { toast('Give it a name'); return false; }
      store.updateItem(S.houseId, it.id, v).catch((e) => toast(e.message));
    },
  });
}

function findByName(name) { return S.items.find((i) => norm(i.name) === norm(name)); }

function openAdd(prefill = '') {
  const body = `<div class="segmented" role="tablist"><button class="seg active" data-seg="common">Common items</button><button class="seg" data-seg="custom">My own item</button></div>
    <div data-pane="common">
      <div class="search"><span class="icon">${ICON.search}</span><input id="presetSearch" type="search" placeholder="Search flour, milk, eggs…" autocomplete="off" value="${esc(prefill)}"></div>
      <div id="presetGrid"></div>
    </div>
    <div data-pane="custom" hidden>${itemForm({ name: prefill, emoji: '📦', category: 'other', unit: 'pcs', amount: 1, step: 1, low: 0 })}
      <button class="btn filled wide" data-act="addcustom">Add to pantry</button></div>`;
  openSheet({
    title: 'Add items', body, page: true, back: 'Pantry',
    onMount(root) {
      wireForm(root);
      const drawGrid = () => {
        const q = norm($('#presetSearch', root).value);
        // Only things you don't have right now: items already in stock are hidden (out ones can be added back).
        const list = PRESETS.filter((p) => (!q || norm(p.name).includes(q)) && !(+findByName(p.name)?.amount > 0));
        let html = '';
        for (const c of CATEGORIES) {
          const ps = list.filter((p) => p.category === c.id);
          if (!ps.length) continue;
          html += `<h4 class="section-title">${c.emoji} ${esc(c.name)}</h4><div class="preset-grid">${ps.map((p) =>
            `<button class="preset" data-preset="${esc(p.name)}"><span class="emoji">${p.emoji}</span><span class="preset-name">${esc(p.name)}</span></button>`).join('')}</div>`;
        }
        const inStock = q && findByName(q);
        if (!html) html = inStock && +inStock.amount > 0
          ? `<div class="empty small"><p>You already have ${esc(inStock.name)}. Change the amount on the Pantry tab.</p></div>`
          : `<div class="empty small"><p>No common item called “${esc(q)}”.</p><button class="btn tonal" data-seg="custom">Make “${esc(q)}” yourself</button></div>`;
        $('#presetGrid', root).innerHTML = html;
      };
      drawGrid();
      $('#presetSearch', root).addEventListener('input', drawGrid);
      root.addEventListener('click', async (e) => {
        const seg = e.target.closest('[data-seg]');
        if (seg) {
          const which = seg.dataset.seg;
          root.querySelectorAll('.seg').forEach((s) => s.classList.toggle('active', s.dataset.seg === which));
          root.querySelectorAll('[data-pane]').forEach((p) => (p.hidden = p.dataset.pane !== which));
          if (which === 'custom') {
            const q = $('#presetSearch', root).value.trim();
            const nameInp = $('[data-pane=custom] [name=name]', root);
            if (q && !nameInp.value) nameInp.value = q;
          }
          return;
        }
        const pb = e.target.closest('[data-preset]');
        if (pb) {
          const p = PRESETS.find((x) => x.name === pb.dataset.preset);
          buzz();
          const have = findByName(p.name);
          const res = await openQty({
            title: 'Add to pantry', name: p.name, emoji: have?.emoji || p.emoji, unit: have?.unit || p.unit,
            amount: p.step, step: have?.step || p.step, editIcon: true, editUnit: true,
          });
          if (!res) return;
          const again = findByName(p.name);
          if (again) store.updateItem(S.houseId, again.id, { amount: (+again.amount || 0) + res.amount, emoji: res.emoji, unit: res.unit }).catch((err) => toast(err.message));
          else store.addItem(S.houseId, { ...p, emoji: res.emoji, unit: res.unit, amount: res.amount, low: 0 }).catch((err) => toast(err.message));
          notify({ emoji: res.emoji, bold: p.name, text: `added (${fmt(res.amount)} ${res.unit})` });
          setTimeout(drawGrid, 60);
        }
        if (e.target.closest('[data-act="addcustom"]')) {
          const v = readForm($('[data-pane=custom]', root));
          if (!v.name) return toast('Give it a name');
          const have = findByName(v.name);
          if (have) store.updateItem(S.houseId, have.id, { amount: (+have.amount || 0) + v.amount }).catch((err) => toast(err.message));
          else store.addItem(S.houseId, v).catch((err) => toast(err.message));
          toast(`Added ${v.name}`);
          closeSheet();
        }
      });
    },
  });
}

/* ---------- houses ---------- */
function openHouses() {
  openSheet({
    title: 'Your houses',
    body: `<div class="group">${S.houses.map((h) => `<button class="row nav" data-pick="${h.id}">
        <span class="row-text">${esc(h.name)}<span class="muted block">${h.members.length} ${h.members.length === 1 ? 'person' : 'people'}</span></span>
        ${h.id === S.houseId ? `<span class="icon accent">${ICON.check}</span>` : ''}</button>`).join('')}</div>
      <div class="group"><button class="row nav accent" data-act="newhouse">Make or join another house</button></div>`,
    onMount(root) {
      root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-pick]');
        if (b) { selectHouse(b.dataset.pick); closeSheet(); }
      });
    },
  });
}
function selectHouse(id) {
  S.houseId = id; LS.set('pantry.house', id);
  S.tab = 'pantry'; S.search = '';
  watchItems();
  render();
}
async function joinWithCode(code) {
  code = cleanCode(code);
  if (code.length < 4) return toast('Type the code you were sent');
  try {
    const id = await store.joinHouse(code);
    LS.set('pantry.pendingJoin', '');
    S.houseId = id; LS.set('pantry.house', id);
    toast('You joined the house!');
    closeSheet(true);
    watchItems(); render();
  } catch (e) { toast(e.message); }
}
async function createHouse(name) {
  if (!name) return toast('Give your house a name');
  try {
    const id = await store.createHouse(name);
    S.houseId = id; LS.set('pantry.house', id);
    closeSheet(true);
    S.tab = 'house';
    watchItems(); render();
    toast('House created! Now invite your family.');
  } catch (e) { toast(e.message); }
}
function inviteText(h) {
  const link = `${location.origin}${location.pathname}?join=${h.inviteCode}`;
  return { title: 'Join our house on Family Pantry', text: `Join "${h.name}" on Family Pantry so we can all see what's in the kitchen.\n\n1. Open this link and add the app to your home screen\n2. Make an account\n3. Use the code: ${h.inviteCode}\n\n${link}` };
}
async function shareText(data) {
  if (navigator.share) { try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(data.text); toast('Copied, paste it in a message'); } catch { toast('Couldn’t share'); }
}

/* ---------- actions ---------- */
const acts = {
  authmode: () => { authMode = authMode === 'signin' ? 'signup' : 'signin'; renderAuth(); },
  forgot: () => dialog({
    title: 'Forgot your password?',
    message: 'Passwords can’t be reset because there’s no email. Make a new account, then ask your family for the house code again.',
    ok: 'Make new account', cancel: 'Back',
  }).then((ok) => { if (ok) { authMode = 'signup'; renderAuth(); } }),
  join: () => joinWithCode($('#joinCode').value),
  create: () => createHouse($('#newHouse').value.trim()),
  signout: async () => { if (await dialog({ title: 'Sign out?', ok: 'Sign out', danger: true })) { authMode = 'signin'; store.signOut(); } },
  editmode: () => { S.editing = !S.editing; buzz(); renderMain(); },
  add: () => openAdd(),
  addnamed: () => openAdd(S.search),
  switch: () => openHouses(),
  newhouse: () => openSheet({
    title: 'Another house',
    body: `<section class="card-block"><h3>Join a house</h3><input class="field code-field" id="joinCode2" placeholder="ABC123" maxlength="8" autocapitalize="characters" autocomplete="off"><button class="btn filled wide" data-act="join2">Join house</button></section>
      <div class="or"><span>or</span></div>
      <section class="card-block"><h3>Make a new house</h3><input class="field" id="newHouse2" placeholder="House name" autocomplete="off"><button class="btn tonal wide" data-act="create2">Create house</button></section>`,
  }),
  join2: () => joinWithCode($('#joinCode2').value),
  create2: () => createHouse($('#newHouse2').value.trim()),
  invite: () => shareText(inviteText(house())),
  copycode: async () => { try { await navigator.clipboard.writeText(house().inviteCode); toast('Code copied'); } catch { toast(house().inviteCode); } },
  sharelist: () => {
    const need = S.items.filter(isLow);
    shareText({ title: 'Shopping list', text: `🛒 Shopping list (${house().name})\n\n${need.map((i) => `• ${i.emoji} ${i.name}${+i.amount > 0 ? ` (${fmt(i.amount)} ${i.unit} left)` : ''}`).join('\n')}` });
  },
  rename: async () => {
    const n = await dialog({ title: 'House name', input: { value: house().name }, ok: 'Save' });
    if (n) store.renameHouse(S.houseId, n).catch((e) => toast(e.message));
  },
  myname: async () => {
    const n = await dialog({ title: 'Your name', message: 'This is what your family sees.', input: { value: S.user.name }, ok: 'Save' });
    if (!n) return;
    try {
      S.user = await store.updateName(n);
      for (const h of S.houses) {
        // Keep your name up to date in every house you're in.
        if (h.memberNames?.[S.user.uid] !== n && store.setMyName) await store.setMyName(h.id, n);
      }
      render();
    } catch (e) { toast(e.message); }
  },
  leave: async () => {
    if (!(await dialog({ title: `Leave ${house().name}?`, message: 'You’ll stop seeing this pantry. You can join again with the code.', ok: 'Leave', danger: true }))) return;
    const id = S.houseId;
    await store.leaveHouse(id).catch((e) => toast(e.message));
  },
  deletehouse: async () => {
    const h = house();
    if (!(await dialog({ title: `Delete ${h.name}?`, message: 'This deletes the house and all its items for everyone in it. This can’t be undone.', ok: 'Delete', danger: true }))) return;
    await store.deleteHouse(h).catch((e) => toast(e.message));
  },
  delitem: async (b) => {
    const it = S.items.find((i) => i.id === b.dataset.id);
    if (!it || !(await dialog({ title: `Delete ${it.name}?`, message: 'It will be removed for everyone in the house.', ok: 'Delete', danger: true }))) return;
    closeSheet();
    store.deleteItem(S.houseId, it.id).catch((e) => toast(e.message));
  },
  install: async () => { if (deferredInstall) { deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; renderList(); } },
  closehint: () => { LS.set('pantry.hintClosed', true); $('.install-hint')?.remove(); },
  checkupdate: () => checkForUpdate(true),
};

document.addEventListener('click', async (e) => {
  const a = e.target.closest('[data-act]');
  if (a) { e.preventDefault(); acts[a.dataset.act]?.(a, e); return; }
  const t = e.target.closest('[data-tab]');
  if (t) { if (S.tab !== t.dataset.tab) { S.tab = t.dataset.tab; S.search = ''; S.editing = false; renderMain(); window.scrollTo(0, 0); } return; }
  const m = e.target.closest('[data-minus]');
  if (m) {
    const it = S.items.find((i) => i.id === m.dataset.minus);
    if (it && +it.amount > 0) {
      buzz();
      if (+it.amount - (+it.step || 1) <= 0 && S.tab === 'pantry') {
        notify({ emoji: it.emoji, bold: it.name, text: 'ran out and moved to To Buy', action: { label: 'Undo', fn: undoAmount(it, +it.amount) } });
      }
      store.adjust(S.houseId, it, -(+it.step || 1)).catch((err) => toast(err.message));
    }
    return;
  }
  const p = e.target.closest('[data-plus]');
  if (p) {
    const it = S.items.find((i) => i.id === p.dataset.plus);
    if (it) {
      buzz();
      const before = +it.amount || 0, after = before + (+it.step || 1);
      if (isLow(it) && after > (+it.low || 0)) notify({ emoji: it.emoji, bold: it.name, text: 'is back in the pantry', action: { label: 'Undo', fn: undoAmount(it, before) } });
      store.adjust(S.houseId, it, +it.step || 1).catch((err) => toast(err.message));
    }
    return;
  }
  const by = e.target.closest('[data-buy]');
  if (by) {
    const it = S.items.find((i) => i.id === by.dataset.buy);
    if (!it) return;
    buzz();
    const before = +it.amount || 0;
    const res = await openQty({ title: 'I bought…', name: it.name, emoji: it.emoji, unit: it.unit, amount: +it.step || 1, step: +it.step || 1, current: before, editUnit: true });
    if (!res) return;
    // A new unit (e.g. "kg" instead of "pack") means the old amount doesn't count in it, so start from what was bought.
    const unitChanged = res.unit !== it.unit;
    const patch = unitChanged ? { amount: res.amount, unit: res.unit } : { amount: before + res.amount };
    store.updateItem(S.houseId, it.id, patch).catch((err) => toast(err.message));
    const undo = unitChanged ? () => store.updateItem(S.houseId, it.id, { amount: before, unit: it.unit }).catch((e) => toast(e.message)) : undoAmount(it, before);
    notify({ emoji: it.emoji, bold: it.name, text: `+${fmt(res.amount)} ${res.unit}, back in the pantry`, action: { label: 'Undo', fn: undo } });
    return;
  }
  const tr = e.target.closest('[data-trash]');
  if (tr) {
    const it = S.items.find((i) => i.id === tr.dataset.trash);
    if (!it) return;
    buzz();
    const { id, updatedAt, ...copy } = it;
    store.deleteItem(S.houseId, id).catch((err) => toast(err.message));
    notify({ emoji: it.emoji, bold: it.name, text: 'deleted', action: { label: 'Undo', fn: () => store.addItem(S.houseId, copy).catch((err) => toast(err.message)) } });
    return;
  }
  const ed = e.target.closest('[data-edit]');
  if (ed) return openEdit(ed.dataset.edit);
  const k = e.target.closest('[data-kick]');
  if (k && (await dialog({ title: `Remove ${k.dataset.name}?`, message: 'They won’t see this house anymore.', ok: 'Remove', danger: true }))) {
    store.removeMember(S.houseId, k.dataset.kick).catch((err) => toast(err.message));
  }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'search') { S.search = e.target.value; renderList(); }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && sheetOpen) closeSheet();
  if (e.key === 'Enter' && e.target.id === 'joinCode') acts.join();
  if (e.key === 'Enter' && e.target.id === 'newHouse') acts.create();
});

/* ---------- live data ---------- */
function watchItems() {
  if (S.itemsFor === S.houseId) return;
  S.unsubItems?.(); S.items = []; S.itemsFor = S.houseId;
  if (!S.houseId) return;
  S.unsubItems = store.watchItems(S.houseId, (items) => {
    S.items = items;
    if (S.tab === 'house' || !$('#list')) return renderBadge();
    // The To Buy header buttons depend on whether the list is empty, so redraw the whole screen there.
    if (S.tab === 'shop') return renderMain();
    renderList(); renderBadge();
  });
}
function renderBadge() {
  const n = S.items.filter(isLow).length;
  const icon = $('[data-tab="shop"] .tab-icon');
  if (!icon) return;
  $('.badge', icon)?.remove();
  if (n) icon.insertAdjacentHTML('beforeend', `<span class="badge">${n}</span>`);
}

let askedPending = false;
store.onAuth((user) => {
  const changed = (user?.uid || null) !== (S.user?.uid || null);
  S.user = user;
  if (!changed && S.housesLoaded) return render();
  S.unsubHouses?.(); S.unsubItems?.(); S.itemsFor = null; S.items = []; S.houses = []; S.housesLoaded = false;
  if (!user) return render();
  render();
  S.unsubHouses = store.watchHouses((houses) => {
    S.houses = houses.sort((a, b) => a.name.localeCompare(b.name));
    S.housesLoaded = true;
    if (!house()) { S.houseId = S.houses[0]?.id || null; LS.set('pantry.house', S.houseId); }
    watchItems();
    // Don't rebuild the screen while someone is typing in it.
    const typing = document.activeElement?.matches?.('input, select') && !sheetOpen;
    if (S.tab === 'house' && house() && $('#list')) { $('#list').innerHTML = houseScreen(); $('.house-chip') && ($('.house-chip').firstChild.textContent = house().name); }
    else if (!typing || (house() && !$('.shell'))) render();
    const pending = LS.get('pantry.pendingJoin', '');
    if (pending && house() && !askedPending && !S.houses.some((h) => h.inviteCode === pending)) {
      askedPending = true;
      dialog({ title: 'Join a house?', message: `You were invited with code ${pending}.`, ok: 'Join', cancel: 'Not now' })
        .then((ok) => (ok ? joinWithCode(pending) : LS.set('pantry.pendingJoin', '')));
    } else if (pending && S.houses.some((h) => h.inviteCode === pending)) LS.set('pantry.pendingJoin', '');
  });
});

/* ---------- install ---------- */
let deferredInstall = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; });
function installHint() {
  if (standalone || LS.get('pantry.hintClosed', false)) return '';
  const how = isIOS
    ? 'Tap the <b>Share</b> button in Safari, then <b>Add to Home Screen</b>.'
    : 'Tap the <b>⋮ menu</b> in Chrome or Samsung Internet, then <b>Add to Home screen</b> / <b>Install app</b>.';
  return `<div class="install-hint"><span class="big-emoji sm">📲</span><p><b>Get the app:</b> ${how}</p><button class="icon-btn" data-act="closehint" aria-label="Dismiss">${ICON.close}</button></div>`;
}

/* ---------- auto-update (same as My Watchlist) ---------- */
let pendingUpdate = null, updating = false;
async function checkForUpdate(manual) {
  if (updating || !navigator.onLine) { if (manual) toast('You’re offline, try again when connected'); return; }
  let remote;
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw 0;
    remote = await r.json();
  } catch { if (manual) toast('Couldn’t check for updates right now'); return; }
  if (!remote || !(+remote.v > APP_VERSION)) { if (manual) toast('You have the latest version'); return; }
  pendingUpdate = remote;
  applyUpdate(manual);
}
async function applyUpdate(force) {
  if (!pendingUpdate || updating) return;
  if (!force && sheetOpen && document.visibilityState === 'visible') return;
  updating = true;
  try {
    const reg = 'serviceWorker' in navigator && (await navigator.serviceWorker.getRegistration());
    if (reg) await reg.update();
    if ('caches' in window) { const keys = await caches.keys(); await Promise.all(keys.filter((k) => k.startsWith('pantry-v')).map((k) => caches.delete(k))); }
  } catch {}
  try { sessionStorage.setItem('pantry.updated', JSON.stringify(pendingUpdate)); } catch {}
  location.reload();
}
{
  let u; try { u = JSON.parse(sessionStorage.getItem('pantry.updated') || 'null'); sessionStorage.removeItem('pantry.updated'); } catch {}
  if (u) setTimeout(() => toast(u.note ? 'Updated: ' + u.note : 'App updated to version ' + u.v), 600);
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') checkForUpdate();
  else applyUpdate();
});
setInterval(() => { if (document.visibilityState === 'visible') checkForUpdate(); }, 5 * 60 * 1000);
if ('serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) {
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
}
setTimeout(checkForUpdate, 1500);

renderLoading();
