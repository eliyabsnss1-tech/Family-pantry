# Family Pantry: how to set it up

The app already works in **demo mode** (everything saved on one phone only).
To let your family share one pantry, connect it to Firebase (a free Google database), then put it online with GitHub Pages, the same way My-Watchlist works.

Takes about 15 minutes, only once.

---

## Step 1: Make the free database (Firebase)

1. Go to **https://console.firebase.google.com** and sign in with your Google account.
2. Click **Create a project** → name it `family-pantry` → you can turn Google Analytics **off** → **Create**.
3. **Turn on accounts:** left menu **Build ▸ Authentication** → **Get started** → **Email/Password** → turn on the first switch → **Save**.
   (People sign in with a **username**, not an email. The app turns each username into a made-up address behind the scenes, so Firebase's "Email/Password" option is the one to turn on.)
4. **Make the database:** left menu **Build ▸ Firestore Database** → **Create database** → pick a location close to you (for example `eur3 (europe-west)`) → **Start in production mode** → **Create**.
5. **Add the security rules** (this makes sure only people in a house can see it):
   open the **Rules** tab, delete everything there, paste in everything from the file `firestore.rules`, and click **Publish**.
6. **Connect the app:** click the ⚙️ gear (top left) ▸ **Project settings** → scroll down to **Your apps** → click the **`</>`** (web) button → name it `pantry` → **Register app**.
   You'll see a block that looks like `const firebaseConfig = { apiKey: "...", ... }`.
   Copy those values into the file **`firebase-config.js`** in this folder, replacing the empty `""` ones.

> Don't worry that the apiKey ends up on GitHub: for Firebase it's not a password. The security rules from step 5 are what protect your data.

## Step 2: Put it online (GitHub Pages)

1. On **https://github.com/new** make a new **public** repository called `Family-pantry` (same account as My-Watchlist).
2. Upload this folder to it (or ask Claude to do it for you).
3. In the repository: **Settings ▸ Pages** → **Source: Deploy from a branch** → branch **main**, folder **/ (root)** → **Save**.
   After about a minute your app is live at:
   **https://eliyabsnss1-tech.github.io/Family-pantry/**
4. Back in Firebase: **Authentication ▸ Settings ▸ Authorized domains** → **Add domain** → `eliyabsnss1-tech.github.io`.

## Step 3: Install it on phones

Send everyone the link. Then:

- **iPhone:** open the link in **Safari** → tap the **Share** button (square with arrow) → **Add to Home Screen** → **Add**.
  Then open the app from the home screen and sign up there (iPhones keep the installed app separate from Safari).
- **Samsung / Android:** open the link in **Chrome** or **Samsung Internet** → tap **⋮** (or ☰) → **Install app** / **Add to Home screen**.

The app gets its own icon, opens full screen, works offline, and **updates itself** when you change it.

## Step 4: Houses

- **Mom** makes an account → **Make a new house** ("Mom's House") → **House** tab → **Send invite**. That sends a link plus a 6-letter code by WhatsApp / SMS.
- **You and your brother** open the link, install, make an account (name + username + password), and the code is already filled in → **Join house**.
- **Forgot a password?** It can't be reset (there's no email). Make a new account and ask for the house code again. The house owner can remove the old account on the House tab.
- **A friend** downloads the same app and makes *their own* house for their wife and kids. Each house only sees its own pantry.
- One person can be in more than one house (tap the house name at the top to switch).
- The person who made a house is the **Owner**: they can remove people or delete the house.

## Updating the app later

Ask Claude to change something. It bumps `APP_VERSION` in `app.js` and `version.json` together and pushes to GitHub. Everyone's installed app updates by itself the next time they open it.
