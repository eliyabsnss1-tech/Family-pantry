// Firebase web config (see SETUP.md, step 1). This is not a secret: the rules in firestore.rules protect the data.
// If apiKey is empty the app runs in DEMO MODE: everything is saved only on this device.
export const firebaseConfig = {
  apiKey: "AIzaSyCLMJ17jG5jGRrXN1loMSFMLTS0Y3xsUIE",
  authDomain: "family-pantry-f66f6.firebaseapp.com",
  projectId: "family-pantry-f66f6",
  storageBucket: "family-pantry-f66f6.firebasestorage.app",
  messagingSenderId: "29898225728",
  appId: "1:29898225728:web:ba68e1b997e6c465ce87a5",
};

// The one account that sees the Admin panel (Settings ▸ Admin panel). Must match isAdmin() in firestore.rules,
// which is what really protects the data; this only decides whether the button shows.
export const adminUid = "9KgfcxPEC1WwGUK4MWvSusGEz3m2";
