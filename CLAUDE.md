# Family Pantry

Installable PWA (no build step, plain ES modules) for tracking kitchen items per "house". Meant for GitHub Pages at https://eliyabsnss1-tech.github.io/Family-pantry/ (same setup as the owner's My-Watchlist). Users install it to the home screen on iPhones and Samsungs. `SETUP.md` is the owner's step-by-step guide.

## Shipping a change (every change)

1. Make the change.
2. Bump `const APP_VERSION = N;` in `app.js` by 1.
3. Set `version.json` to the same number, with a short user-facing `note` (shown as "Updated: <note>").
4. A new file the app needs offline goes into `SHELL` in `sw.js`; bump `V` there too.
5. Commit and push to `main`.

## Layout

- `app.js`: all UI (screens, sheets, dialogs, actions, auto-update). The tabs are Pantry, To Buy and House.
- `store.js` picks `store-firebase.js` (when `firebase-config.js` has an apiKey) or `store-demo.js` (localStorage). Both have the same API. Change both when adding store functions.
- Admin: `adminUid` in `firebase-config.js` (and the same uid in `isAdmin()` in `firestore.rules`) gets Settings ▸ Admin panel (`openAdmin()`): every house, account and item, read-only. Every sign-in writes `users/{uid}` (`name, username, createdAt, lastSeen`) so accounts show up there.
- `firestore.rules`: the security model. A house has `ownerId`, `members[]`, `memberNames{}` and `inviteCode`. `invites/{code}` → `{houseId}`. Items are in `houses/{id}/items`. Joining writes `lastJoinCode`, which must equal the house's `inviteCode`.
- Accounts are username + password, with no real email. `usernameToEmail()` in `store.js` maps a username to `<username>@users.family-pantry.app` for Firebase Email/Password auth. No mail is ever sent, so there is no password reset. Never change that domain: it would lock everyone out.
- Pantry tab hides items at 0 (they show on To Buy). The Add sheet hides presets you already have in stock. Items only open for changes in Edit mode (`S.editing`).
- Overlays stack with `onTop()` (each new screen gets a higher z-index). `openSheet({ page: true })` opens a full page that the phone's Back button closes.
- A button that needs something typed first gets `data-needs="#id,[name=x]"` (fields looked up in its closest form/section/.new-form/[data-pane]/.dialog; `data-min` on an input sets the shortest length). `refreshReady()` makes it `.ready` (strong blue) or `.not-ready` (grey).
- Category and Unit use `openPicker()`, a searchable list. Custom categories are stored in `houses/{id}.categories`.
- Platform look: `<html>` gets `.ios` (iPhone/iPad) or `.android` (everything else, Material You). All platform differences are in `styles.css` under those classes. Use `?platform=ios|android` to preview either look.
- `presets.js`: categories, units and the common-items list (stored in English).
- `i18n.js`: Hebrew is the default (right-to-left), English is in Settings ▸ Language. Wrap every user-facing string in `t('English text', { x })` and add its Hebrew to `HE`. Common-item names, categories and units are stored in English and shown translated (`nm()`, `un()` in app.js). CSS uses logical properties (`margin-inline-start`, etc.); RTL-only fixes are under `[dir=rtl]`. `version.json` can carry `note_he`.
- Icons come from `icon.svg` and are rendered to PNGs with headless Edge.

localStorage keys: `pantry.lang`, `pantry.house`, `pantry.pendingJoin`, `pantry.hintClosed`, `pantry-demo-db`, `pantry-demo-session`.
