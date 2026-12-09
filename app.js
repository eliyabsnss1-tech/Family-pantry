import { createStore, cleanCode } from './store.js';
import { PRESETS, CATEGORIES, UNITS } from './presets.js';
import { t, getLang, setLang, LANGS, itemName, itemKey } from './i18n.js';

// Bump this together with version.json on every change – installed apps compare the two and update themselves.
const APP_VERSION = 21;

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => String(Math.round((+n || 0) * 100) / 100);
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
// Built-in categories + the house's own ones, with "Other" always last.
const BUILTIN = () => CATEGORIES.map((c) => ({ ...c, name: t(c.name) }));
const allCats = () => { const b = BUILTIN(); return [...b.slice(0, -1), ...(house()?.categories || []), b[b.length - 1]]; };
const catOf = (id) => allCats().find((c) => c.id === id) || BUILTIN()[CATEGORIES.length - 1];
const nm = (it) => itemName(it?.name ?? it); // item name in the chosen language
const un = (u) => t(u || 'pcs'); // unit in the chosen language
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
  gear: '<svg viewBox="0 0 24 24"><path d="M19.43 12.98c.04-.32.07-.64.07-.98s-.03-.66-.07-.98l2.11-1.65a.5.5 0 0 0 .12-.64l-2-3.46a.5.5 0 0 0-.61-.22l-2.49 1a7.3 7.3 0 0 0-1.69-.98l-.38-2.65A.49.49 0 0 0 14 2h-4a.49.49 0 0 0-.49.42l-.38 2.65c-.61.25-1.17.59-1.69.98l-2.49-1a.5.5 0 0 0-.61.22l-2 3.46a.49.49 0 0 0 .12.64l2.11 1.65c-.04.32-.07.65-.07.98s.03.66.07.98l-2.11 1.65a.5.5 0 0 0-.12.64l2 3.46c.12.22.39.3.61.22l2.49-1c.52.4 1.08.73 1.69.98l.38 2.65c.03.24.24.42.49.42h4c.25 0 .46-.18.49-.42l.38-2.65c.61-.25 1.17-.59 1.69-.98l2.49 1c.23.09.49 0 .61-.22l2-3.46a.5.5 0 0 0-.12-.64l-2.11-1.65ZM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M12 5c-5 0-9 4.5-10 7 1 2.5 5 7 10 7s9-4.5 10-7c-1-2.5-5-7-10-7Zm0 12a5 5 0 1 1 0-10 5 5 0 0 1 0 10Zm0-8a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"/></svg>',
  eyeOff: '<svg viewBox="0 0 24 24"><path d="M3.3 2 2 3.3l3 3C3.5 7.6 2.5 9.1 2 12c1 2.5 5 7 10 7 1.7 0 3.2-.5 4.5-1.2l3.2 3.2 1.3-1.3L3.3 2ZM12 17a5 5 0 0 1-4.3-7.5l1.5 1.5a3 3 0 0 0 3.8 3.8l1.5 1.5c-.8.5-1.6.7-2.5.7Zm0-12c5 0 9 4.5 10 7-.5 1.3-1.6 2.9-3.1 4.2l-2.2-2.2A5 5 0 0 0 10 7.3L8 5.4C9.3 5.1 10.6 5 12 5Z"/></svg>',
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
  app.innerHTML = `<div class="center-msg"><div class="big-emoji">📡</div><h2>${t('Can’t connect')}</h2><p>${t('Check your internet connection and open the app again.')}</p><button class="btn filled" onclick="location.reload()">${t('Try again')}</button></div>`;
  throw e;
}

/* ---------- message bar (with optional emoji and Undo) ---------- */
let toastT;
function notify({ text, emoji = '', bold = '', action = null, ms = 2600 }) {
  let bar = $('#toast');
  if (!bar) { bar = document.createElement('div'); bar.id = 'toast'; bar.setAttribute('role', 'status'); document.body.append(bar); }
  bar.innerHTML = `${emoji ? `<span class="toast-emoji">${esc(emoji)}</span>` : ''}<span class="toast-text">${bold ? `<b>${esc(bold)}</b> ` : ''}${esc(text)}</span>${action ? `<button class="toast-action">${esc(action.label)}</button>` : ''}`;
  bar.classList.toggle('has-action', !!action);
  if (action) $('.toast-action', bar).onclick = () => { bar.classList.remove('show'); action.fn(); };
  bar.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => bar.classList.remove('show'), action ? Math.max(ms, 4500) : ms);
}
const toast = (msg) => notify({ text: t(msg) });
// A message bar would cover the bottom of a screen sliding up, so hide it first.
const hideToast = () => { clearTimeout(toastT); $('#toast')?.classList.remove('show'); };
// Puts an item back to the amount it had, for Undo.
const undoAmount = (it, amount) => () => store.updateItem(S.houseId, it.id, { amount }).catch((e) => toast(e.message));

/* ---------- dialogs (iOS alert / Material dialog) ---------- */
function dialog({ title, message = '', input = null, ok = t('OK'), cancel = t('Cancel'), danger = false }) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'dialog-wrap';
    onTop(wrap);
    wrap.innerHTML = `<div class="dialog" role="alertdialog" aria-modal="true">
      <div class="dialog-body"><h3>${esc(title)}</h3>${message ? `<p>${esc(message)}</p>` : ''}
      ${input ? `<input class="field" id="dlgInput" value="${esc(input.value || '')}" placeholder="${esc(input.placeholder || '')}" autocomplete="off">` : ''}</div>
      <div class="dialog-actions">${cancel ? `<button data-r="0">${esc(cancel)}</button>` : ''}<button data-r="1" class="${danger ? 'danger' : 'primary'}"${input ? ' data-needs="#dlgInput"' : ''}>${esc(ok)}</button></div></div>`;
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
function openSheet({ title, body, save = null, onSave = null, onMount = null, page = false, back = t('Back') }) {
  closeSheet(true);
  const wrap = document.createElement('div');
  wrap.className = page ? 'sheet-wrap page-wrap' : 'sheet-wrap';
  wrap.id = 'sheet';
  onTop(wrap);
  const closeBtn = page
    ? `<span class="ios-only back-label">${ICON.chevronLeft}${esc(back)}</span><span class="android-only icon">${ICON.back}</span>`
    : `<span class="ios-only">${save ? t('Cancel') : t('Done')}</span><span class="android-only icon">${ICON.close}</span>`;
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    ${page ? '' : '<div class="grabber"></div>'}
    <div class="sheet-head">
      <button class="sheet-cancel" data-sheet="close" aria-label="${page ? t('Back') : t('Close')}">${closeBtn}</button>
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
        <button class="sheet-cancel" data-p="close" aria-label="${t('Back')}"><span class="ios-only">${t('Cancel')}</span><span class="android-only icon">${ICON.back}</span></button>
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
        ${i.removable ? `<button class="pick-del" data-del="${esc(i.value)}" aria-label="${esc(t('Delete {x}', { x: i.label }))}">${ICON.trash}</button>` : ''}</div>`;
    const draw = () => {
      const raw = input.value.trim(), q = norm(raw);
      const shown = items.filter((i) => !q || norm(i.label).includes(q));
      const exact = items.some((i) => norm(i.label) === q);
      let html = '';
      if (creating && withEmoji) {
        html += `<div class="new-form group">
          <div class="new-form-row"><input class="new-emoji" maxlength="4" value="${esc(newEmoji)}" aria-label="Emoji"><input class="new-name" placeholder="${t('Name')}" value="${esc(raw)}" autocomplete="off" enterkeyhint="done"></div>
          <div class="emoji-choices">${CAT_EMOJIS.map((e) => `<button class="emoji-choice ${e === newEmoji ? 'on' : ''}" data-emoji="${e}">${e}</button>`).join('')}</div>
          <div class="new-form-actions"><button class="btn text" data-p="nocreate">${t('Cancel')}</button><button class="btn" data-p="create" data-needs=".new-name">${t('Add')}</button></div></div>`;
      } else if (onCreate && !(q && exact)) {
        html += `<div class="group"><button class="pick-new" data-p="new"><span class="pick-plus">${ICON.plus}</span>${q ? esc(t('Add “{x}”', { x: raw })) : esc(newLabel)}</button></div>`;
      }
      html += shown.length ? `<div class="group">${shown.map(row).join('')}</div>` : (q ? '' : '');
      if (!shown.length && !onCreate) html += `<p class="hint">${t('Nothing found.')}</p>`;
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
    title: t('Category'), value: current, placeholder: t('Search categories'), newLabel: t('New category'), withEmoji: true,
    items: allCats().map((c) => ({ value: c.id, label: c.name, emoji: c.emoji, removable: custom.has(c.id) })),
    async onCreate(name, emoji) {
      const existing = allCats().find((c) => norm(c.name) === norm(name));
      if (existing) return existing.id;
      const cat = { id: 'c_' + Math.random().toString(36).slice(2, 10), name: name.slice(0, 30), emoji };
      await store.addCategory(S.houseId, cat);
      toast(t('Added category {x}', { x: name }));
      return cat.id;
    },
    async onRemove(item) {
      const cat = (house()?.categories || []).find((c) => c.id === item.value);
      if (!cat) return false;
      const n = S.items.filter((i) => i.category === cat.id).length;
      const ok = await dialog({ title: t('Delete “{x}”?', { x: cat.name }), message: n ? (n === 1 ? t('1 item in it will move to Other.') : t('{n} items in it will move to Other.', { n })) : t('It will be removed for everyone in the house.'), ok: t('Delete'), danger: true });
      if (!ok) return false;
      try { await store.removeCategory(S.houseId, cat); return true; } catch (e) { toast(e.message); return false; }
    },
  });
}

function pickUnit(current) {
  const units = [...new Set([...UNITS, ...S.items.map((i) => i.unit).filter(Boolean)])];
  return openPicker({
    title: t('Unit'), value: current, placeholder: t('Search or type a unit'), newLabel: t('Type your own unit in the search box'),
    items: units.map((u) => ({ value: u, label: un(u) })),
    onCreate: async (name) => name.slice(0, 16),
  });
}
/* ---------- "how much?" screen: amount (and optionally icon + unit) before adding ---------- */
const ITEM_EMOJIS = ['🥛', '🥚', '🧀', '🧈', '🍞', '🌾', '🍚', '🍝', '🥫', '🫘', '🍅', '🥒', '🥕', '🧅', '🥔', '🍎', '🍌', '🍋', '🍗', '🥩', '🐟', '🧂', '🍯', '☕', '🍵', '🧃', '🍪', '🍫', '🧻', '🧽', '📦'];
// Resolves with { amount, emoji, unit }, or null if closed.
function openQty({ title, name, emoji, unit, amount, step, okLabel = t('Add'), editIcon = false, editUnit = false, current = null }) {
  return new Promise((resolve) => {
    let em = emoji || '📦', curUnit = unit || 'pcs';
    const choices = [...new Set([em, ...ITEM_EMOJIS])].slice(0, 24);
    const wrap = document.createElement('div');
    wrap.className = 'sheet-wrap picker-wrap qty-wrap';
    onTop(wrap);
    wrap.innerHTML = `<div class="sheet qty-sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="grabber"></div>
      <div class="sheet-head">
        <button class="sheet-cancel" data-q="close" aria-label="${t('Close')}"><span class="ios-only">${t('Cancel')}</span><span class="android-only icon">${ICON.close}</span></button>
        <h2>${esc(title)}</h2><span class="sheet-spacer"></span>
      </div>
      <div class="sheet-body">
        <div class="qty-hero"><span class="qty-emoji">${esc(em)}</span><span class="qty-name">${esc(name)}</span>${current != null ? `<span class="muted">${esc(t('You have {n} {u}', { n: fmt(current), u: un(curUnit) }))}</span>` : ''}</div>
        ${editIcon ? `<h4 class="section-title">${t('Icon')}</h4><div class="group qty-icons"><div class="emoji-choices">${choices.map((e) => `<button class="emoji-choice ${e === em ? 'on' : ''}" data-qe="${esc(e)}">${esc(e)}</button>`).join('')}</div>
          <label class="qty-own">${t('Or type your own')} <input class="new-emoji" maxlength="4" value="" aria-label="${t('Emoji')}"></label></div>` : ''}
        <h4 class="section-title">${current != null ? t('How much did you buy?') : t('How much?')}</h4>
        <div class="group qty-box">
          <div class="qty-stepper"><button class="step big-step" data-qs="-">${ICON.minus}</button><input class="qty-input" type="number" inputmode="decimal" min="0" step="any" value="${fmt(amount)}" aria-label="${t('Amount')}"><button class="step big-step" data-qs="+">${ICON.plus}</button></div>
          ${editUnit ? `<button class="qty-unit" data-q="unit"><span class="qty-unit-val">${esc(un(curUnit))}</span><span class="icon">${ICON.chevron}</span></button>` : `<div class="qty-unit static">${esc(un(curUnit))}</div>`}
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
        const v = await pickUnit(curUnit);
        if (v != null) { curUnit = v; $('.qty-unit-val', wrap).textContent = un(v); }
        return;
      }
      if (e.target.closest('[data-q="ok"]')) {
        const a = parseFloat(String(input.value).replace(',', '.'));
        if (!(a > 0)) { toast('Choose how much'); return; }
        close({ amount: a, emoji: em, unit: curUnit });
      }
    });
    dragToClose(wrap, () => close(null));
  });
}

function closeSheet(instant, fromBackButton = false) {
  const w = $('#sheet');
  if (!w) return;
  w._onClose?.();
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
  return store.demo ? `<div class="demo-banner">${t('Demo mode: everything is saved only on this phone. Connect Firebase (see SETUP.md) to share with family.')}</div>` : '';
}

let authMode = 'signin';
function renderAuth() {
  const up = authMode === 'signup';
  app.innerHTML = `<div class="auth">
    ${demoBanner()}
    <div class="auth-hero"><img src="icon-192.png" alt="" class="auth-logo"><h1>${t('Family Pantry')}</h1><p>${t('Know what’s in the kitchen, together.')}</p></div>
    <form id="authForm" class="auth-form" novalidate>
      <div class="group">
        ${up ? `<label class="row-input"><span>${t('Name')}</span><input name="name" autocomplete="name" placeholder="${t('What your family calls you')}" required></label>` : ''}
        <label class="row-input"><span>${t('Username')}</span><input name="username" dir="ltr" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${up ? t('e.g. eliya') : t('Username')}" maxlength="20" required></label>
        <label class="row-input pw-row"><span>${t('Password')}</span><input name="password" type="password" dir="ltr" autocomplete="${up ? 'new-password' : 'current-password'}" placeholder="${up ? t('At least 6 characters') : t('Password')}"${up ? ' data-min="6"' : ''} required><button type="button" class="eye-btn" data-act="togglepw" aria-label="${t('Show password')}" aria-pressed="false">${ICON.eye}</button></label>
      </div>
      ${up ? `<p class="hint auth-hint">${t('Your username is how you sign in. English letters and numbers, no spaces. Remember your password: it can’t be reset.')}</p>` : ''}
      <p class="form-error" id="authErr" role="alert"></p>
      <button class="btn wide" type="submit" data-needs="[name=name],[name=username],[name=password]">${up ? t('Create account') : t('Sign in')}</button>
      ${up ? '' : `<button class="btn text wide" type="button" data-act="forgot">${t('Forgot password?')}</button>`}
    </form>
    <div class="auth-switch">${up ? t('Already have an account?') : t('New here?')} <button class="link" data-act="authmode">${up ? t('Sign in') : t('Create an account')}</button></div>
    ${installHint()}
  </div>`;
  $('#authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target), btn = e.target.querySelector('[type=submit]');
    const name = (f.get('name') || '').trim();
    if (up && !name) return ($('#authErr').textContent = t('Please enter your name.'));
    btn.disabled = true; $('#authErr').textContent = '';
    try {
      if (up) await store.signUp(name, f.get('username'), f.get('password'));
      else await store.signIn(f.get('username'), f.get('password'));
    } catch (err) { $('#authErr').textContent = t(err.message); btn.disabled = false; }
  });
}

function renderWelcome() {
  const pending = LS.get('pantry.pendingJoin', '');
  app.innerHTML = `<div class="welcome">
    ${demoBanner()}
    <div class="auth-hero"><div class="big-emoji">🏠</div><h1>${esc(t('Hi {name}!', { name: S.user.name }))}</h1><p>${t('Make a house for your family, or join one with an invite code.')}</p></div>
    <section class="card-block">
      <h3>${t('Join a house')}</h3>
      <p class="muted">${t('Ask whoever made the house for its 6-letter code.')}</p>
      <input class="field code-field" id="joinCode" data-min="6" dir="ltr" placeholder="ABC123" maxlength="8" autocapitalize="characters" autocomplete="off" value="${esc(pending)}">
      <button class="btn wide" data-act="join" data-needs="#joinCode">${t('Join house')}</button>
    </section>
    <div class="or"><span>${t('or')}</span></div>
    <section class="card-block">
      <h3>${t('Make a new house')}</h3>
      <p class="muted">${t('You’ll get a code to share with your family.')}</p>
      <input class="field" id="newHouse" placeholder="${t('House name')}" value="${esc(t('{name}’s House', { name: S.user.name }))}" autocomplete="off">
      <button class="btn wide" data-act="create" data-needs="#newHouse">${t('Create house')}</button>
    </section>
    <button class="btn text wide" data-act="signout">${t('Sign out')}</button>
  </div>`;
}

function renderMain() {
  const titles = { pantry: t('Pantry'), shop: t('To Buy'), house: t('Settings') };
  const h = house();
  const need = S.items.filter(isLow).length;
  app.innerHTML = `<div class="shell">
    <header class="appbar">
      <div class="appbar-row">
        <button class="house-chip" data-act="switch" aria-label="${t('Switch house')}">${esc(h.name)}${S.houses.length > 1 ? `<span class="icon">${ICON.chevron}</span>` : ''}</button>
        <h1 class="small-title">${titles[S.tab]}</h1>
        ${S.tab === 'pantry' || (S.tab === 'shop' && need) ? editBtn() : ''}
        ${S.editing ? '' : S.tab === 'pantry' ? `<button class="icon-btn top-btn" data-act="add" aria-label="${t('Add item')}">${ICON.plus}</button>` : S.tab === 'shop' && need ? `<button class="icon-btn top-btn" data-act="sharelist" aria-label="${t('Share list')}">${ICON.share}</button>` : '<span class="icon-btn-spacer"></span>'}
      </div>
      <h1 class="large-title">${titles[S.tab]}</h1>
    </header>
    <main id="content" class="content"></main>
    <nav class="tabbar">
      ${tabBtn('pantry', t('Pantry'), ICON.pantry)}
      ${tabBtn('shop', t('To Buy'), ICON.cart, need)}
      ${tabBtn('house', t('Settings'), ICON.gear)}
    </nav>
  </div>`;
  renderTab();
}
function editBtn() {
  return S.editing
    ? '<button class="edit-btn on" data-act="editmode" aria-pressed="true"><span class="android-only icon">' + ICON.check + '</span>' + t('Done') + '</button>'
    : '<button class="edit-btn" data-act="editmode" aria-pressed="false"><span class="android-only icon">' + ICON.pencil + '</span>' + t('Edit') + '</button>';
}
function tabBtn(id, label, icon, badge) {
  return `<button class="tab ${S.tab === id ? 'active' : ''}" data-tab="${id}" aria-current="${S.tab === id ? 'page' : 'false'}">
    <span class="tab-icon">${icon}${badge ? `<span class="badge">${badge}</span>` : ''}</span><span class="tab-label">${label}</span></button>`;
}

function renderTab() {
  const c = $('#content');
  if (!c) return;
  if (S.tab === 'pantry') {
    c.innerHTML = `${demoBanner()}<div class="search"><span class="icon">${ICON.search}</span><input id="search" type="search" placeholder="${t('Search items or categories')}" value="${esc(S.search)}" autocomplete="off"></div><div id="list"></div>`;
  } else if (S.tab === 'shop') {
    c.innerHTML = '<div id="list"></div>';
  } else {
    c.innerHTML = '<div id="list"></div>';
  }
  renderList();
}

const editHint = () => `<div class="edit-hint"><span class="icon">${ICON.pencil}</span>${t('Tap an item to change it. Press Done when you’re finished.')}</div>`;
const isLow = (it) => (+it.amount || 0) <= (+it.low || 0);

function itemRow(it) {
  const amt = +it.amount || 0;
  const status = amt <= 0 ? `<span class="pill out">${t('Out')}</span>` : isLow(it) ? `<span class="pill low">${S.tab === 'shop' ? t('{n} left', { n: fmt(amt) }) : t('Low')}</span>` : '';
  const inner = `<span class="emoji">${esc(it.emoji || '📦')}</span>
      <span class="item-text"><span class="item-name">${esc(nm(it))}</span><span class="item-sub">${S.editing ? `${fmt(amt)} ` : ''}${esc(un(it.unit))} ${status}</span></span>`;
  // Edit mode: the whole row is one button that opens the item; the −/+ buttons are hidden so nothing changes by accident.
  if (S.editing) {
    return `<div class="item editing ${amt <= 0 ? 'is-out' : ''}" data-id="${it.id}">
    <button class="item-main" data-edit="${it.id}" aria-label="${esc(t('Change {x}', { x: nm(it) }))}">${inner}<span class="edit-mark icon">${ICON.pencil}</span></button></div>`;
  }
  // To Buy: one "Add" button (you bought it) and a trash can, instead of the −/number/+ stepper.
  if (S.tab === 'shop') {
    return `<div class="item buy-row" data-id="${it.id}">
    <div class="item-main">${inner}</div>
    <button class="buy-add" data-buy="${it.id}" aria-label="${esc(t('Bought {x}', { x: nm(it) }))}">${ICON.plus}<span>${t('Add')}</span></button>
    <button class="trash" data-trash="${it.id}" aria-label="${esc(t('Delete {x}', { x: nm(it) }))}">${ICON.trash}</button>
  </div>`;
  }
  return `<div class="item ${amt <= 0 ? 'is-out' : ''}" data-id="${it.id}">
    <div class="item-main">${inner}</div>
    <div class="stepper">
      <button class="step" data-minus="${it.id}" aria-label="${esc(t('Remove {n} {x}', { n: fmt(it.step || 1), x: nm(it) }))}" ${amt <= 0 ? 'disabled' : ''}>${ICON.minus}</button>
      <span class="qty" aria-live="polite">${fmt(amt)}</span>
      <button class="step" data-plus="${it.id}" aria-label="${esc(t('Add {n} {x}', { n: fmt(it.step || 1), x: nm(it) }))}">${ICON.plus}</button>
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
    list.sort((a, b) => nm(a).localeCompare(nm(b), getLang()));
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
    const items = q ? inStock.filter((i) => norm(nm(i)).includes(q) || norm(i.name).includes(q) || norm(catOf(i.category).name).includes(q)) : inStock;
    const outNote = outCount ? `<button class="out-note" data-tab="shop">${outCount === 1 ? t('1 thing is out · tap to see To Buy') : t('{n} things are out · tap to see To Buy', { n: outCount })}</button>` : '';
    const outMatch = q && S.items.find((i) => !(+i.amount > 0) && (norm(nm(i)).includes(q) || norm(i.name).includes(q)));
    if (!S.items.length) {
      el.innerHTML = `<div class="empty"><div class="big-emoji">🧺</div><h3>${t('Your pantry is empty')}</h3><p>${t('Add flour, milk, eggs and anything else you keep at home.')}</p><button class="btn filled" data-act="add">${t('Add items')}</button></div>`;
    } else if (!inStock.length && !q) {
      el.innerHTML = `<div class="empty"><div class="big-emoji">🛒</div><h3>${t('Everything is out')}</h3><p>${t('Time to go shopping. When you buy something, tap Add on the To Buy tab and it comes back here.')}</p><button class="btn filled" data-tab="shop">${t('See To Buy')}</button></div>`;
    } else if (!items.length) {
      el.innerHTML = outMatch
        ? `<div class="empty"><p>${esc(outMatch.emoji)} ${esc(t('{x} is out, so it’s on the To Buy list.', { x: nm(outMatch) }))}</p><button class="btn tonal" data-plus="${outMatch.id}">${t('I have some now (+{n})', { n: fmt(outMatch.step || 1) })}</button></div>`
        : `<div class="empty"><p>${esc(t('Nothing called “{x}”.', { x: S.search }))}</p><button class="btn tonal" data-act="addnamed">${esc(t('Add “{x}”', { x: S.search }))}</button></div>`;
    } else el.innerHTML = (S.editing ? editHint() : outNote) + groupList(items);
  } else if (S.tab === 'shop') {
    const need = S.items.filter(isLow).sort((a, b) => (+a.amount || 0) - (+b.amount || 0) || nm(a).localeCompare(nm(b), getLang()));
    el.innerHTML = need.length
      ? `${S.editing ? editHint() : `<p class="hint">${t('Things that are out or running low. Tap Add when you’ve bought one.')}</p>`}<div class="group">${need.map(itemRow).join('')}</div>
         <button class="btn tonal wide share-btn" data-act="sharelist"><span class="icon">${ICON.share}</span>${t('Send this list')}</button>`
      : `<div class="empty"><div class="big-emoji">✅</div><h3>${t('Nothing to buy')}</h3><p>${t('When something runs out or gets low, it shows up here.')}</p></div>`;
  } else {
    el.innerHTML = houseScreen();
  }
}

function houseScreen() {
  const h = house();
  const mine = h.ownerId === S.user.uid;
  const members = h.members.map((uid) => ({ uid, name: h.memberNames?.[uid] || t('Someone') }))
    .sort((a, b) => (b.uid === h.ownerId) - (a.uid === h.ownerId) || a.name.localeCompare(b.name));
  return `${demoBanner()}
  <section class="list-section"><h4 class="section-title">${t('Invite your family')}</h4>
    <div class="group invite">
      <div class="invite-code" dir="ltr" aria-label="${t('Invite code')}">${esc(h.inviteCode.split('').join(' '))}</div>
      <p class="muted center">${t('They download the app, make an account, and type this code.')}</p>
      <div class="invite-actions">
        <button class="btn filled" data-act="invite"><span class="icon">${ICON.share}</span>${t('Send invite')}</button>
        <button class="btn tonal" data-act="copycode"><span class="icon">${ICON.copy}</span>${t('Copy code')}</button>
      </div>
    </div>
  </section>
  <section class="list-section"><h4 class="section-title">${esc(t('People in {x} ({n})', { x: h.name, n: members.length }))}</h4>
    <div class="group">
      ${members.map((m) => `<div class="row">
        <span class="avatar" style="--h:${hue(m.uid)}">${esc(m.name.slice(0, 1).toUpperCase())}</span>
        <span class="row-text">${esc(m.name)}${m.uid === S.user.uid ? ` <span class="muted">${t('(you)')}</span>` : ''}${m.uid === h.ownerId ? `<span class="pill owner">${t('Owner')}</span>` : ''}</span>
        ${mine && m.uid !== S.user.uid ? `<button class="row-btn danger" data-kick="${m.uid}" data-name="${esc(m.name)}">${t('Remove')}</button>` : ''}
      </div>`).join('')}
    </div>
  </section>
  <section class="list-section"><h4 class="section-title">${t('House')}</h4>
    <div class="group">
      <button class="row nav" data-act="rename"><span class="row-text">${t('House name')}</span><span class="row-value">${esc(h.name)}</span></button>
      <button class="row nav" data-act="switch"><span class="row-text">${t('Your houses')}</span><span class="row-value">${S.houses.length}</span></button>
      <button class="row nav" data-act="newhouse"><span class="row-text">${t('Make or join another house')}</span></button>
      <button class="row nav danger" data-act="${mine ? 'deletehouse' : 'leave'}"><span class="row-text">${mine ? t('Delete this house') : t('Leave this house')}</span></button>
    </div>
  </section>
  <section class="list-section"><h4 class="section-title">${t('You')}</h4>
    <div class="group">
      <button class="row nav" data-act="myname"><span class="row-text">${t('Your name')}</span><span class="row-value">${esc(S.user.name)}</span></button>
      <button class="row nav" data-act="lang"><span class="row-text">${t('Language')}</span><span class="row-value">${LANGS[getLang()]}</span></button>
      <div class="row"><span class="row-text">${t('Username')}</span><span class="row-value" dir="ltr">${esc(S.user.username)}</span></div>
      ${deferredInstall ? `<button class="row nav" data-act="install"><span class="row-text">${t('Install app')}</span></button>` : ''}
      <button class="row nav" data-act="checkupdate"><span class="row-text">${t('Check for updates')}</span><span class="row-value">v${APP_VERSION}</span></button>
      <button class="row nav danger" data-act="signout"><span class="row-text">${t('Sign out')}</span></button>
    </div>
  </section>
  ${store.isAdmin?.() ? `<section class="list-section"><h4 class="section-title">${t('Admin')}</h4>
    <div class="group">
      <button class="row nav" data-act="admin"><span class="row-text">🛡️ ${t('Admin panel')}</span></button>
    </div>
  </section>` : ''}`;
}
function hue(s) { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; }

/* ---------- admin panel (only adminUid sees the button; firestore.rules enforce it, read-only) ---------- */
const fmtDate = (ms, time = false) => (ms ? new Date(ms).toLocaleString(getLang() === 'he' ? 'he-IL' : 'en-GB',
  time ? { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short', year: 'numeric' }) : '');

async function openAdmin() {
  const wrap = openSheet({ title: t('Admin panel'), page: true, back: t('Settings'), body: `<p class="muted center admin-loading">${t('Loading…')}</p>` });
  const body = $('.sheet-body', wrap);
  let acc = new Map(), users = [], houses = [], tab = 'houses', q = '', built = false;
  const opened = new Set(); // houses whose details are open, kept open across live updates
  const nameOf = (uid) => acc.get(uid)?.name || t('Someone');

  // Live: runs again whenever a house or account is added or changes.
  const update = (data) => {
    if (!wrap.isConnected) return;
    // Accounts = saved profiles + anyone who is a member of a house (so older accounts show up too).
    acc = new Map(data.users.map((u) => [u.uid, { ...u, houses: [] }]));
    for (const h of data.houses) for (const uid of h.members || []) {
      if (!acc.has(uid)) acc.set(uid, { uid, name: h.memberNames?.[uid] || t('Someone'), notSeen: true, houses: [] });
      acc.get(uid).houses.push(h.name);
    }
    users = [...acc.values()].sort((a, b) => (b.lastSeen || 0) - (a.lastSeen || 0) || String(a.name).localeCompare(b.name));
    houses = [...data.houses].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0) || a.name.localeCompare(b.name));
    if (!built) build();
    $('#statHouses', body).textContent = houses.length;
    $('#statUsers', body).textContent = users.length;
    draw();
  };
  const fail = (e) => {
    built = false;
    if (wrap.isConnected) body.innerHTML = `<div class="empty"><div class="big-emoji">🔒</div><h3>${t('Couldn’t load the admin data.')}</h3><p>${t('Make sure the new security rules are published in Firebase.')}</p><p class="muted">${esc(t(e.message))}</p></div>`;
  };

  const build = () => { built = true; body.innerHTML = `<div class="admin-stats">
      <div class="stat"><b id="statHouses"></b><span>${t('Houses')}</span></div>
      <div class="stat"><b id="statUsers"></b><span>${t('Accounts')}</span></div>
    </div>
    <div class="segmented" role="tablist"><button class="seg active" data-atab="houses">${t('Houses')}</button><button class="seg" data-atab="users">${t('Accounts')}</button></div>
    <div class="search"><span class="icon">${ICON.search}</span><input id="adminSearch" type="search" placeholder="${t('Search')}" autocomplete="off"></div>
    <div id="adminList"></div>
    <p class="hint admin-note">${t('Only you can see this. It’s read-only: nothing here can be changed.')}</p>`;
    $('#adminSearch', body).addEventListener('input', (e) => { q = norm(e.target.value.trim()); draw(); });
  };

  const match = (...xs) => !q || xs.some((x) => norm(String(x || '')).includes(q));
  const draw = () => {
    const list = $('#adminList', body);
    if (tab === 'houses') {
      const shown = houses.filter((h) => match(h.name, h.inviteCode, ...Object.values(h.memberNames || {})));
      list.innerHTML = shown.length ? `<div class="group">${shown.map((h) => `<div class="admin-entry" data-hid="${esc(h.id)}">
        <button class="row nav admin-toggle">
          <span class="avatar" style="--h:${hue(h.id)}">🏠</span>
          <span class="row-text">${esc(h.name)}<span class="muted block">${esc(t('Owner: {x}', { x: nameOf(h.ownerId) }))} · ${(h.members || []).length === 1 ? t('1 person') : t('{n} people', { n: (h.members || []).length })} · ${t('{n} items', { n: h.itemCount ?? '?' })}</span></span>
          <span class="row-value">${fmtDate(h.createdAt)}</span>
          <span class="icon admin-chevron">${ICON.chevron}</span>
        </button><div class="admin-detail" hidden></div></div>`).join('')}</div>` : `<p class="hint">${t('Nothing found.')}</p>`;
      list.querySelectorAll('.admin-entry').forEach((el) => { if (opened.has(el.dataset.hid)) openHouse(el); });
    } else {
      const shown = users.filter((u) => match(u.name, u.username, ...u.houses));
      list.innerHTML = shown.length ? `<div class="group">${shown.map((u) => `<div class="row admin-user">
          <span class="avatar" style="--h:${hue(u.uid)}">${esc(String(u.name || '?').slice(0, 1).toUpperCase())}</span>
          <span class="row-text">${esc(u.name)}${u.username ? ` <span class="muted" dir="ltr">@${esc(u.username)}</span>` : ''}${u.uid === S.user.uid ? `<span class="pill owner">${t('(you)')}</span>` : ''}
            <span class="muted block">${u.houses.length ? esc(u.houses.join(', ')) : t('No house yet')}</span>
            <span class="muted block small">${u.notSeen ? t('Hasn’t opened the new version yet') : esc([u.createdAt && t('Joined {x}', { x: fmtDate(u.createdAt) }), u.lastSeen && t('Last opened {x}', { x: fmtDate(u.lastSeen, true) })].filter(Boolean).join(' · '))}</span></span>
        </div>`).join('')}</div><p class="hint">${t('Accounts appear here once they open the updated app. People already in a house show up right away.')}</p>` : `<p class="hint">${t('Nothing found.')}</p>`;
    }
  };
  const openHouse = async (entry) => {
    const det = $('.admin-detail', entry);
    if (!det.hidden) { det.hidden = true; entry.classList.remove('open'); opened.delete(entry.dataset.hid); return; }
    det.hidden = false; entry.classList.add('open'); opened.add(entry.dataset.hid);
    const h = houses.find((x) => x.id === entry.dataset.hid);
    const people = (h.members || []).map((uid) => `<li>${esc(h.memberNames?.[uid] || nameOf(uid))}${acc.get(uid)?.username ? ` <span class="muted" dir="ltr">@${esc(acc.get(uid).username)}</span>` : ''}${uid === h.ownerId ? `<span class="pill owner">${t('Owner')}</span>` : ''}</li>`).join('');
    det.innerHTML = `<div class="admin-facts"><span>${t('Invite code')}: <b dir="ltr">${esc(h.inviteCode)}</b></span>${h.createdAt ? `<span>${esc(t('Created {x}', { x: fmtDate(h.createdAt) }))}</span>` : ''}</div>
      <h5>${t('People')}</h5><ul>${people}</ul><h5>${t('Items')}</h5><div class="admin-items muted">${t('Loading…')}</div>`;
    try {
      const its = (await store.adminItems(h.id)).sort((a, b) => nm(a).localeCompare(nm(b)));
      $('.admin-items', det).innerHTML = its.length
        ? `<ul>${its.map((i) => `<li>${esc(i.emoji || '')} ${esc(nm(i))} <span class="muted">${fmt(i.amount)} ${esc(un(i.unit))}</span>${+i.amount <= 0 ? `<span class="pill out">${t('Out')}</span>` : ''}</li>`).join('')}</ul>`
        : t('No items yet');
      $('.admin-items', det).classList.remove('muted');
    } catch (e) { $('.admin-items', det).textContent = t(e.message); }
  };

  body.addEventListener('click', (e) => {
    const seg = e.target.closest('[data-atab]');
    if (seg) { tab = seg.dataset.atab; body.querySelectorAll('[data-atab]').forEach((b) => b.classList.toggle('active', b === seg)); draw(); return; }
    const tg = e.target.closest('.admin-toggle');
    if (tg) openHouse(tg.closest('.admin-entry'));
  });
  wrap._onClose = store.adminWatch(update, fail);
}

/* ---------- item sheets ---------- */
function itemForm(it) {
  const cat = catOf(it.category);
  const arrow = `<span class="pick-arrow android-only icon">${ICON.chevron}</span>`;
  return `<form class="item-form" onsubmit="return false">
    <div class="group">
      <label class="row-input"><span>${t('Name')}</span><input name="name" value="${esc(nm(it))}" placeholder="${t('e.g. Flour')}" autocomplete="off" required></label>
      <label class="row-input"><span>${t('Emoji')}</span><input name="emoji" value="${esc(it.emoji)}" maxlength="4" class="emoji-input" autocomplete="off"></label>
      <button type="button" class="row-input pick" data-pick="category"><span>${t('Category')}</span><input type="hidden" name="category" value="${esc(cat.id)}"><span class="pick-value">${esc(cat.emoji)} ${esc(cat.name)}</span>${arrow}</button>
    </div>
    <h4 class="section-title">${t('How much')}</h4>
    <div class="group">
      <div class="row-input"><span>${t('Amount')}</span>
        <div class="stepper big"><button type="button" class="step" data-f="-">${ICON.minus}</button><input name="amount" type="number" inputmode="decimal" step="any" min="0" value="${fmt(it.amount)}"><button type="button" class="step" data-f="+">${ICON.plus}</button></div></div>
      <button type="button" class="row-input pick" data-pick="unit"><span>${t('Unit')}</span><input type="hidden" name="unit" value="${esc(it.unit || 'pcs')}"><span class="pick-value">${esc(un(it.unit))}</span>${arrow}</button>
      <label class="row-input"><span>${t('Each tap')}</span><input name="step" type="number" inputmode="decimal" step="any" min="0.01" value="${fmt(it.step || 1)}"></label>
      <label class="row-input"><span>${t('Low when at')}</span><input name="low" type="number" inputmode="decimal" step="any" min="0" value="${fmt(it.low ?? 0)}"></label>
    </div>
    <p class="hint">${t('“Each tap” is how much the − and + buttons change. When the amount is at or below “Low when at”, it goes on the To Buy list.')}</p>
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
      $('.pick-value', pk).textContent = pk.dataset.pick === 'category' ? `${c.emoji} ${c.name}` : un(v);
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
    title: nm(it), save: t('Save'),
    body: `${itemForm(it)}<div class="group"><button class="row nav danger center" data-act="delitem" data-id="${it.id}">${esc(t('Delete {x}', { x: nm(it) }))}</button></div>
      ${it.updatedBy ? `<p class="hint center">${esc(t('Last changed by {x}', { x: it.updatedBy }))}</p>` : ''}`,
    onMount: wireForm,
    onSave: (root) => {
      const v = readForm(root);
      if (!v.name) { toast('Give it a name'); return false; }
      if (norm(v.name) === norm(nm(it))) v.name = it.name; // name not changed: keep it as stored
      store.updateItem(S.houseId, it.id, v).catch((e) => toast(e.message));
    },
  });
}

function findByName(name) { const k = itemKey(name); return S.items.find((i) => itemKey(i.name) === k); }

function openAdd(prefill = '') {
  const body = `<div class="segmented" role="tablist"><button class="seg active" data-seg="common">${t('Common items')}</button><button class="seg" data-seg="custom">${t('My own item')}</button></div>
    <div data-pane="common">
      <div class="search"><span class="icon">${ICON.search}</span><input id="presetSearch" type="search" placeholder="${t('Search flour, milk, eggs…')}" autocomplete="off" value="${esc(prefill)}"></div>
      <div id="presetGrid"></div>
    </div>
    <div data-pane="custom" hidden>${itemForm({ name: prefill, emoji: '📦', category: 'other', unit: 'pcs', amount: 1, step: 1, low: 0 })}
      <button class="btn wide" data-act="addcustom" data-needs="[name=name]">${t('Add to pantry')}</button></div>`;
  openSheet({
    title: t('Add items'), body, page: true, back: t('Pantry'),
    onMount(root) {
      wireForm(root);
      const drawGrid = () => {
        const q = norm($('#presetSearch', root).value);
        // Only things you don't have right now: items already in stock are hidden (out ones can be added back).
        const list = PRESETS.filter((p) => (!q || norm(nm(p.name)).includes(q) || norm(p.name).includes(q)) && !(+findByName(p.name)?.amount > 0));
        let html = '';
        for (const c of BUILTIN()) {
          const ps = list.filter((p) => p.category === c.id);
          if (!ps.length) continue;
          html += `<h4 class="section-title">${c.emoji} ${esc(c.name)}</h4><div class="preset-grid">${ps.map((p) =>
            `<button class="preset" data-preset="${esc(p.name)}"><span class="emoji">${p.emoji}</span><span class="preset-name">${esc(nm(p.name))}</span></button>`).join('')}</div>`;
        }
        const inStock = q && findByName(q);
        if (!html) html = inStock && +inStock.amount > 0
          ? `<div class="empty small"><p>${esc(t('You already have {x}. Change the amount on the Pantry tab.', { x: nm(inStock) }))}</p></div>`
          : `<div class="empty small"><p>${esc(t('No common item called “{x}”.', { x: q }))}</p><button class="btn tonal" data-seg="custom">${esc(t('Make “{x}” yourself', { x: q }))}</button></div>`;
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
            title: t('Add to pantry'), name: nm(p.name), emoji: have?.emoji || p.emoji, unit: have?.unit || p.unit,
            amount: p.step, step: have?.step || p.step, editIcon: true, editUnit: true,
          });
          if (!res) return;
          const again = findByName(p.name);
          if (again) store.updateItem(S.houseId, again.id, { amount: (+again.amount || 0) + res.amount, emoji: res.emoji, unit: res.unit }).catch((err) => toast(err.message));
          else store.addItem(S.houseId, { ...p, emoji: res.emoji, unit: res.unit, amount: res.amount, low: 0 }).catch((err) => toast(err.message));
          notify({ emoji: res.emoji, bold: nm(p.name), text: t('added ({n} {u})', { n: fmt(res.amount), u: un(res.unit) }) });
          setTimeout(drawGrid, 60);
        }
        if (e.target.closest('[data-act="addcustom"]')) {
          const v = readForm($('[data-pane=custom]', root));
          if (!v.name) return toast('Give it a name');
          const have = findByName(v.name);
          if (have) store.updateItem(S.houseId, have.id, { amount: (+have.amount || 0) + v.amount }).catch((err) => toast(err.message));
          else store.addItem(S.houseId, v).catch((err) => toast(err.message));
          toast(t('Added {x}', { x: v.name }));
          closeSheet();
        }
      });
    },
  });
}

/* ---------- houses ---------- */
function openHouses() {
  openSheet({
    title: t('Your houses'),
    body: `<div class="group">${S.houses.map((h) => `<button class="row nav" data-pick="${h.id}">
        <span class="row-text">${esc(h.name)}<span class="muted block">${h.members.length === 1 ? t('1 person') : t('{n} people', { n: h.members.length })}</span></span>
        ${h.id === S.houseId ? `<span class="icon accent">${ICON.check}</span>` : ''}</button>`).join('')}</div>
      <div class="group"><button class="row nav accent" data-act="newhouse">${t('Make or join another house')}</button></div>`,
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
  return { title: t('Join our house on Family Pantry'), text: t('Join "{name}" on Family Pantry so we can all see what\'s in the kitchen 🏠\n\n1️⃣ Open this link:\n{link}\n(If it opens inside WhatsApp, tap ⋮ or the compass and open it in Chrome / Safari.)\n\n2️⃣ Install the app:\n📱 Samsung / Android: in Chrome, tap ⋮ at the top, then "Install app" (or "Add to Home screen").\n🍎 iPhone: in Safari, tap the Share button (square with an arrow) at the bottom, then "Add to Home Screen" and "Add".\n\n3️⃣ Open the app from your home screen and create an account.\n\n4️⃣ Join the house with the code: {code}', { name: h.name, code: h.inviteCode, link }) };
}
async function shareText(data) {
  if (navigator.share) { try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(data.text); toast('Copied, paste it in a message'); } catch { toast('Couldn’t share'); }
}

/* ---------- actions ---------- */
const acts = {
  authmode: () => { authMode = authMode === 'signin' ? 'signup' : 'signin'; renderAuth(); },
  forgot: () => dialog({
    title: t('Forgot your password?'),
    message: t('Passwords can’t be reset because there’s no email. Make a new account, then ask your family for the house code again.'),
    ok: t('Make new account'), cancel: t('Back'),
  }).then((ok) => { if (ok) { authMode = 'signup'; renderAuth(); } }),
  join: () => joinWithCode($('#joinCode').value),
  create: () => createHouse($('#newHouse').value.trim()),
  signout: async () => { if (await dialog({ title: t('Sign out?'), ok: t('Sign out'), danger: true })) { authMode = 'signin'; store.signOut(); } },
  editmode: () => { S.editing = !S.editing; buzz(); renderMain(); },
  add: () => openAdd(),
  addnamed: () => openAdd(S.search),
  switch: () => openHouses(),
  newhouse: () => openSheet({
    title: t('Another house'),
    body: `<section class="card-block"><h3>${t('Join a house')}</h3><input class="field code-field" id="joinCode2" data-min="6" dir="ltr" placeholder="ABC123" maxlength="8" autocapitalize="characters" autocomplete="off"><button class="btn wide" data-act="join2" data-needs="#joinCode2">${t('Join house')}</button></section>
      <div class="or"><span>${t('or')}</span></div>
      <section class="card-block"><h3>${t('Make a new house')}</h3><input class="field" id="newHouse2" placeholder="${t('House name')}" autocomplete="off"><button class="btn wide" data-act="create2" data-needs="#newHouse2">${t('Create house')}</button></section>`,
  }),
  join2: () => joinWithCode($('#joinCode2').value),
  create2: () => createHouse($('#newHouse2').value.trim()),
  invite: () => shareText(inviteText(house())),
  copycode: async () => { try { await navigator.clipboard.writeText(house().inviteCode); toast('Code copied'); } catch { toast(house().inviteCode); } },
  sharelist: () => {
    const need = S.items.filter(isLow);
    shareText({ title: t('Shopping list'), text: `${t('🛒 Shopping list ({x})', { x: house().name })}\n\n${need.map((i) => `• ${i.emoji} ${nm(i)}${+i.amount > 0 ? ' ' + t('({n} {u} left)', { n: fmt(i.amount), u: un(i.unit) }) : ''}`).join('\n')}` });
  },
  rename: async () => {
    const n = await dialog({ title: t('House name'), input: { value: house().name }, ok: t('Save') });
    if (n) store.renameHouse(S.houseId, n).catch((e) => toast(e.message));
  },
  myname: async () => {
    const n = await dialog({ title: t('Your name'), message: t('This is what your family sees.'), input: { value: S.user.name }, ok: t('Save') });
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
    if (!(await dialog({ title: t('Leave {x}?', { x: house().name }), message: t('You’ll stop seeing this pantry. You can join again with the code.'), ok: t('Leave'), danger: true }))) return;
    const id = S.houseId;
    await store.leaveHouse(id).catch((e) => toast(e.message));
  },
  deletehouse: async () => {
    const h = house();
    if (!(await dialog({ title: t('Delete {x}?', { x: h.name }), message: t('This deletes the house and all its items for everyone in it. This can’t be undone.'), ok: t('Delete'), danger: true }))) return;
    await store.deleteHouse(h).catch((e) => toast(e.message));
  },
  delitem: async (b) => {
    const it = S.items.find((i) => i.id === b.dataset.id);
    if (!it || !(await dialog({ title: t('Delete {x}?', { x: nm(it) }), message: t('It will be removed for everyone in the house.'), ok: t('Delete'), danger: true }))) return;
    closeSheet();
    store.deleteItem(S.houseId, it.id).catch((e) => toast(e.message));
  },
  install: async () => { if (deferredInstall) { deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; renderList(); } },
  closehint: () => { LS.set('pantry.hintClosed', true); $('.install-hint')?.remove(); },
  checkupdate: () => checkForUpdate(true),
  admin: () => openAdmin(),
  togglepw: (b) => {
    const inp = b.parentElement.querySelector('input'), show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    b.innerHTML = show ? ICON.eyeOff : ICON.eye;
    b.setAttribute('aria-pressed', String(show));
    b.setAttribute('aria-label', show ? t('Hide password') : t('Show password'));
  },
  lang: async () => {
    const v = await openPicker({ title: t('Language'), value: getLang(), placeholder: '', items: Object.entries(LANGS).map(([value, label]) => ({ value, label })) });
    if (v && v !== getLang()) setLang(v);
  },
};

document.addEventListener('click', async (e) => {
  const a = e.target.closest('[data-act]');
  if (a) { e.preventDefault(); acts[a.dataset.act]?.(a, e); return; }
  const tabBtnEl = e.target.closest('[data-tab]');
  if (tabBtnEl) { if (S.tab !== tabBtnEl.dataset.tab) { S.tab = tabBtnEl.dataset.tab; S.search = ''; S.editing = false; renderMain(); window.scrollTo(0, 0); } return; }
  const m = e.target.closest('[data-minus]');
  if (m) {
    const it = S.items.find((i) => i.id === m.dataset.minus);
    if (it && +it.amount > 0) {
      buzz();
      if (+it.amount - (+it.step || 1) <= 0 && S.tab === 'pantry') {
        notify({ emoji: it.emoji, bold: nm(it), text: t('ran out and moved to To Buy'), action: { label: t('Undo'), fn: undoAmount(it, +it.amount) } });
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
      if (isLow(it) && after > (+it.low || 0)) notify({ emoji: it.emoji, bold: nm(it), text: t('is back in the pantry'), action: { label: t('Undo'), fn: undoAmount(it, before) } });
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
    const res = await openQty({ title: t('I bought…'), name: nm(it), emoji: it.emoji, unit: it.unit, amount: +it.step || 1, step: +it.step || 1, current: before, editUnit: true });
    if (!res) return;
    // A new unit (e.g. "kg" instead of "pack") means the old amount doesn't count in it, so start from what was bought.
    const unitChanged = res.unit !== it.unit;
    const patch = unitChanged ? { amount: res.amount, unit: res.unit } : { amount: before + res.amount };
    store.updateItem(S.houseId, it.id, patch).catch((err) => toast(err.message));
    const undo = unitChanged ? () => store.updateItem(S.houseId, it.id, { amount: before, unit: it.unit }).catch((e) => toast(e.message)) : undoAmount(it, before);
    notify({ emoji: it.emoji, bold: nm(it), text: t('+{n} {u}, back in the pantry', { n: fmt(res.amount), u: un(res.unit) }), action: { label: t('Undo'), fn: undo } });
    return;
  }
  const tr = e.target.closest('[data-trash]');
  if (tr) {
    const it = S.items.find((i) => i.id === tr.dataset.trash);
    if (!it) return;
    buzz();
    const { id, updatedAt, ...copy } = it;
    store.deleteItem(S.houseId, id).catch((err) => toast(err.message));
    notify({ emoji: it.emoji, bold: nm(it), text: t('deleted'), action: { label: t('Undo'), fn: () => store.addItem(S.houseId, copy).catch((err) => toast(err.message)) } });
    return;
  }
  const ed = e.target.closest('[data-edit]');
  if (ed) return openEdit(ed.dataset.edit);
  const k = e.target.closest('[data-kick]');
  if (k && (await dialog({ title: t('Remove {x}?', { x: k.dataset.name }), message: t('They won’t see this house anymore.'), ok: t('Remove'), danger: true }))) {
    store.removeMember(S.houseId, k.dataset.kick).catch((err) => toast(err.message));
  }
});
/* Buttons with data-needs="sel,sel" are grey until those fields are filled (data-min = shortest length), then strong blue. */
function refreshReady() {
  document.querySelectorAll('[data-needs]').forEach((b) => {
    const scope = b.closest('form, section, .new-form, [data-pane], .dialog') || document;
    const ok = b.dataset.needs.split(',').every((sel) => { const i = scope.querySelector(sel); return !i || i.value.trim().length >= (+i.dataset.min || 1); });
    b.classList.toggle('ready', ok); b.classList.toggle('not-ready', !ok);
  });
}
let readyQueued = false;
new MutationObserver(() => { if (!readyQueued) { readyQueued = true; queueMicrotask(() => { readyQueued = false; refreshReady(); }); } })
  .observe(document.body, { childList: true, subtree: true });
document.addEventListener('input', (e) => {
  if (e.target.id === 'search') { S.search = e.target.value; renderList(); }
  if (e.target.matches('input')) refreshReady();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && sheetOpen) closeSheet();
  if (e.key === 'Enter' && e.target.id === 'joinCode') acts.join();
  if (e.key === 'Enter' && e.target.id === 'newHouse') acts.create();
  if (e.key === 'Enter' && e.target.id === 'newHouse2') acts.create2();
});

/* ---------- live data ---------- */
function watchItems(retry = false) {
  if (S.itemsFor === S.houseId && !retry) return;
  S.unsubItems?.(); S.itemsFor = S.houseId;
  if (!retry) S.items = [];
  if (!S.houseId) return;
  const hid = S.houseId;
  S.unsubItems = store.watchItems(hid, (items) => {
    S.items = items;
    if (S.tab === 'house' || !$('#list')) return renderBadge();
    // The To Buy header buttons depend on whether the list is empty, so redraw the whole screen there.
    if (S.tab === 'shop') return renderMain();
    renderList(); renderBadge();
  }, () => {
    // The live connection stopped (a brand-new house isn't on the server for a moment). Reconnect,
    // otherwise changes would only show after reloading the app.
    setTimeout(() => { if (S.houseId === hid && S.user) watchItems(true); }, 1500);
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
      dialog({ title: t('Join a house?'), message: t('You were invited with code {x}.', { x: pending }), ok: t('Join'), cancel: t('Not now') })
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
    ? t('Tap the <b>Share</b> button in Safari, then <b>Add to Home Screen</b>.')
    : t('Tap the <b>⋮ menu</b> in Chrome, then <b>Install app</b>.');
  return `<div class="install-hint"><span class="big-emoji sm">📲</span><p><b>${t('Get the app:')}</b> ${how}</p><button class="icon-btn" data-act="closehint" aria-label="${t('Dismiss')}">${ICON.close}</button></div>`;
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
// Remembers the last version we reloaded for, so the app never reloads in a loop when the new files
// haven't reached the phone yet (GitHub keeps copies of files for up to 10 minutes).
const TRIED = 'pantry.updateTried';
async function applyUpdate(force) {
  if (!pendingUpdate || updating) return;
  if (!force && sheetOpen && document.visibilityState === 'visible') return;
  let tried = null; try { tried = JSON.parse(sessionStorage.getItem(TRIED) || 'null'); } catch {}
  if (tried && tried.v >= +pendingUpdate.v && Date.now() - tried.at < 3 * 60 * 1000) {
    if (force) toast('The update is still on its way. Try again in a few minutes.');
    pendingUpdate = null;
    return;
  }
  try { sessionStorage.setItem(TRIED, JSON.stringify({ v: +pendingUpdate.v, at: Date.now() })); } catch {}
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
  const note = getLang() === 'he' ? u?.note_he || u?.note : u?.note;
  // Only say "Updated" if the new version really loaded.
  if (u && APP_VERSION >= +u.v) setTimeout(() => notify({ text: note ? t('Updated: {x}', { x: note }) : t('App updated to version {n}', { n: u.v }) }), 600);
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
