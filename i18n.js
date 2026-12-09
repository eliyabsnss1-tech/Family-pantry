// Languages. Hebrew is the default; English is in Settings ▸ Language.
// t('English text', { x }) returns the text in the chosen language and fills in {x}.
export const LANGS = { he: 'עברית', en: 'English' };
let lang = 'he';
try { lang = JSON.parse(localStorage.getItem('pantry.lang') || '"he"'); } catch {}
if (!LANGS[lang]) lang = 'he';
document.documentElement.lang = lang;
document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';

export const getLang = () => lang;
export function setLang(l) {
  try { localStorage.setItem('pantry.lang', JSON.stringify(l)); } catch {}
  location.reload();
}
export function t(s, vars) {
  let r = lang === 'he' ? (HE[s] ?? s) : s;
  if (vars) for (const k in vars) r = r.split(`{${k}}`).join(vars[k]);
  return r;
}

// Common items, categories and units are stored in English and shown in the chosen language,
// so family members using different languages see the same item.
const ITEMS_HE = {
  'Milk': 'חלב', 'Eggs': 'ביצים', 'Butter': 'חמאה', 'Cheese': 'גבינה צהובה', 'Yogurt': 'יוגורט', 'Cream': 'שמנת מתוקה',
  'Cottage cheese': 'קוטג׳', 'Sour cream': 'שמנת חמוצה',
  'Flour': 'קמח', 'Sugar': 'סוכר', 'Brown sugar': 'סוכר חום', 'Baking powder': 'אבקת אפייה', 'Baking soda': 'סודה לשתייה',
  'Yeast': 'שמרים', 'Vanilla extract': 'תמצית וניל', 'Cocoa powder': 'אבקת קקאו', 'Chocolate chips': 'שוקולד צ׳יפס',
  'Powdered sugar': 'אבקת סוכר', 'Cornstarch': 'קורנפלור', 'Honey': 'דבש',
  'Apples': 'תפוחים', 'Bananas': 'בננות', 'Oranges': 'תפוזים', 'Lemons': 'לימונים', 'Tomatoes': 'עגבניות', 'Cucumbers': 'מלפפונים',
  'Potatoes': 'תפוחי אדמה', 'Onions': 'בצל', 'Garlic': 'שום', 'Carrots': 'גזר', 'Peppers': 'פלפלים', 'Lettuce': 'חסה',
  'Avocados': 'אבוקדו', 'Strawberries': 'תותים', 'Grapes': 'ענבים', 'Broccoli': 'ברוקולי', 'Mushrooms': 'פטריות',
  'Rice': 'אורז', 'Pasta': 'פסטה', 'Olive oil': 'שמן זית', 'Vegetable oil': 'שמן צמחי', 'Canned tomatoes': 'עגבניות מרוסקות',
  'Tuna': 'טונה', 'Chickpeas': 'גרגירי חומוס', 'Beans': 'שעועית', 'Lentils': 'עדשים', 'Peanut butter': 'חמאת בוטנים',
  'Jam': 'ריבה', 'Oats': 'שיבולת שועל', 'Cereal': 'דגני בוקר', 'Coffee': 'קפה', 'Tea': 'תה', 'Tahini': 'טחינה',
  'Bread': 'לחם', 'Pita': 'פיתות', 'Tortillas': 'טורטיות', 'Breadcrumbs': 'פירורי לחם', 'Couscous': 'קוסקוס',
  'Chicken': 'עוף', 'Ground beef': 'בשר טחון', 'Steak': 'סטייק', 'Fish': 'דג', 'Salmon': 'סלמון', 'Sausages': 'נקניקיות',
  'Deli meat': 'נקניק', 'Salt': 'מלח', 'Black pepper': 'פלפל שחור', 'Paprika': 'פפריקה', 'Cinnamon': 'קינמון', 'Cumin': 'כמון',
  'Ketchup': 'קטשופ', 'Mayonnaise': 'מיונז', 'Mustard': 'חרדל', 'Soy sauce': 'רוטב סויה', 'Vinegar': 'חומץ',
  'Water': 'מים', 'Juice': 'מיץ', 'Soda': 'משקה מוגז', 'Wine': 'יין', 'Beer': 'בירה',
  'Frozen peas': 'אפונה קפואה', 'Ice cream': 'גלידה', 'Frozen pizza': 'פיצה קפואה', 'Frozen veggies': 'ירקות קפואים', 'Schnitzel': 'שניצל',
  'Cookies': 'עוגיות', 'Chips': 'צ׳יפס', 'Chocolate': 'שוקולד', 'Crackers': 'קרקרים', 'Nuts': 'אגוזים', 'Popcorn': 'פופקורן',
  'Toilet paper': 'נייר טואלט', 'Paper towels': 'מגבות נייר', 'Dish soap': 'סבון כלים', 'Laundry detergent': 'אבקת כביסה',
  'Trash bags': 'שקיות זבל', 'Sponges': 'ספוגים',
};
const low = (s) => String(s || '').trim().toLowerCase();
const EN_OF = {};
for (const [en, he] of Object.entries(ITEMS_HE)) { EN_OF[low(en)] = en; EN_OF[low(he)] = en; }
// The name to show for an item, in the chosen language.
export const itemName = (name) => { const en = EN_OF[low(name)]; return en ? (lang === 'he' ? ITEMS_HE[en] : en) : name; };
// Same key for "Milk" and "חלב", so the two count as one item.
export const itemKey = (name) => low(EN_OF[low(name)] || name);

const HE = {
  // categories
  'Dairy & Eggs': 'חלב וביצים', 'Dry': 'יבשים', 'Fruit & Veg': 'פירות וירקות', 'Pantry': 'מזווה', 'Bread & Grains': 'לחם ודגנים',
  'Meat & Fish': 'בשר ודגים', 'Spices & Sauces': 'תבלינים ורטבים', 'Drinks': 'משקאות', 'Frozen': 'קפואים', 'Snacks': 'חטיפים',
  'Household': 'בית וניקיון', 'Other': 'אחר',
  // units
  'pcs': 'יח׳', 'kg': 'ק״ג', 'g': 'גרם', 'L': 'ליטר', 'ml': 'מ״ל', 'pack': 'חבילה', 'can': 'פחית', 'bottle': 'בקבוק', 'jar': 'צנצנת',
  'box': 'קופסה', 'bag': 'שקית', 'loaf': 'כיכר', 'roll': 'גליל', 'tub': 'גביע', 'bar': 'חפיסה', 'dozen': 'תריסר', 'cup': 'כוס',

  // general
  'OK': 'אישור', 'Cancel': 'ביטול', 'Done': 'סיום', 'Close': 'סגירה', 'Back': 'חזרה', 'Save': 'שמירה', 'Delete': 'מחיקה',
  'Add': 'הוספה', 'Edit': 'עריכה', 'Remove': 'הסרה', 'Undo': 'ביטול', 'Name': 'שם', 'Leave': 'עזיבה', 'Join': 'הצטרפות',
  'Not now': 'לא עכשיו', 'or': 'או', 'Nothing found.': 'לא נמצא כלום.', 'Type a name first': 'קודם צריך לכתוב שם',
  'Can’t connect': 'אין חיבור', 'Check your internet connection and open the app again.': 'בדקו את החיבור לאינטרנט ופתחו את האפליקציה שוב.',
  'Try again': 'לנסות שוב', 'Something went wrong.': 'משהו השתבש.',
  'Demo mode: everything is saved only on this phone. Connect Firebase (see SETUP.md) to share with family.': 'מצב הדגמה: הכול נשמר רק בטלפון הזה. כדי לשתף עם המשפחה צריך לחבר את Firebase (ראו SETUP.md).',

  // pickers
  'Category': 'קטגוריה', 'Search categories': 'חיפוש קטגוריות', 'New category': 'קטגוריה חדשה', 'Add “{x}”': 'הוספת ״{x}״',
  'Added category {x}': 'נוספה הקטגוריה {x}', 'Delete “{x}”?': 'למחוק את ״{x}״?', 'Delete {x}': 'מחיקת {x}',
  '1 item in it will move to Other.': 'מוצר אחד שבה יעבור ל״אחר״.', '{n} items in it will move to Other.': '{n} מוצרים שבה יעברו ל״אחר״.',
  'It will be removed for everyone in the house.': 'זה יימחק לכל מי שבבית.',
  'Unit': 'יחידה', 'Search or type a unit': 'חיפוש או כתיבת יחידה', 'Type your own unit in the search box': 'אפשר לכתוב יחידה משלכם בתיבת החיפוש',

  // how much
  'You have {n} {u}': 'יש לכם {n} {u}', 'Icon': 'סמל', 'Or type your own': 'או הקלידו אימוג׳י משלכם', 'How much?': 'כמה?',
  'How much did you buy?': 'כמה קניתם?', 'Amount': 'כמות', 'Choose how much': 'בחרו כמות', 'I bought…': 'קניתי…',
  'Add to pantry': 'הוספה למזווה',

  // sign in
  'Family Pantry': 'המזווה המשפחתי', 'Know what’s in the kitchen, together.': 'יודעים מה יש במטבח, ביחד.',
  'What your family calls you': 'איך קוראים לך במשפחה', 'Username': 'שם משתמש', 'e.g. eliya': 'למשל eliya', 'Password': 'סיסמה',
  'At least 6 characters': 'לפחות 6 תווים',
  'Your username is how you sign in. English letters and numbers, no spaces. Remember your password: it can’t be reset.': 'עם שם המשתמש מתחברים. אותיות באנגלית ומספרים, בלי רווחים. זכרו את הסיסמה: אי אפשר לאפס אותה.',
  'Create account': 'יצירת חשבון', 'Sign in': 'התחברות', 'Forgot password?': 'שכחתם סיסמה?', 'Already have an account?': 'כבר יש לכם חשבון?',
  'New here?': 'חדשים כאן?', 'Create an account': 'יצירת חשבון', 'Please enter your name.': 'נא לכתוב את השם שלכם.',
  'Show password': 'הצגת הסיסמה', 'Hide password': 'הסתרת הסיסמה',
  'Forgot your password?': 'שכחתם את הסיסמה?',
  'Passwords can’t be reset because there’s no email. Make a new account, then ask your family for the house code again.': 'אי אפשר לאפס סיסמה כי אין אימייל. צרו חשבון חדש ובקשו מהמשפחה שוב את קוד הבית.',
  'Make new account': 'חשבון חדש',

  // welcome / houses
  'Hi {name}!': 'היי {name}!', 'Make a house for your family, or join one with an invite code.': 'צרו בית למשפחה, או הצטרפו לבית קיים עם קוד הזמנה.',
  'Join a house': 'הצטרפות לבית', 'Ask whoever made the house for its 6-letter code.': 'בקשו ממי שיצר את הבית את הקוד בן 6 התווים.',
  'Join house': 'הצטרפות', 'Make a new house': 'יצירת בית חדש', 'You’ll get a code to share with your family.': 'תקבלו קוד לשתף עם המשפחה.',
  'House name': 'שם הבית', '{name}’s House': 'הבית של {name}', 'Create house': 'יצירת בית', 'Sign out': 'התנתקות', 'Sign out?': 'להתנתק?',
  'Your houses': 'הבתים שלכם', '1 person': 'אדם אחד', '{n} people': '{n} אנשים', 'Make or join another house': 'בית נוסף (יצירה או הצטרפות)',
  'Another house': 'בית נוסף', 'Type the code you were sent': 'הקלידו את הקוד שקיבלתם', 'You joined the house!': 'הצטרפתם לבית!',
  'Give your house a name': 'תנו שם לבית', 'House created! Now invite your family.': 'הבית נוצר! עכשיו הזמינו את המשפחה.',
  'Join a house?': 'להצטרף לבית?', 'You were invited with code {x}.': 'הוזמנתם עם הקוד {x}.',

  // main
  'To Buy': 'לקנות', 'Settings': 'הגדרות', 'Switch house': 'החלפת בית', 'Add item': 'הוספת מוצר', 'Share list': 'שיתוף הרשימה',
  'Search items or categories': 'חיפוש מוצרים או קטגוריות',
  'Tap an item to change it. Press Done when you’re finished.': 'הקישו על מוצר כדי לשנות אותו. בסוף הקישו ״סיום״.',
  'Out': 'נגמר', 'Low': 'מעט', '{n} left': 'נשארו {n}', 'Change {x}': 'שינוי {x}', 'Bought {x}': 'קניתי {x}',
  'Remove {n} {x}': 'הורדת {n} {x}', 'Add {n} {x}': 'הוספת {n} {x}',
  '1 thing is out · tap to see To Buy': 'מוצר אחד נגמר · הקישו לרשימת הקניות', '{n} things are out · tap to see To Buy': '{n} מוצרים נגמרו · הקישו לרשימת הקניות',
  'Your pantry is empty': 'המזווה ריק', 'Add flour, milk, eggs and anything else you keep at home.': 'הוסיפו קמח, חלב, ביצים וכל מה שיש לכם בבית.',
  'Add items': 'הוספת מוצרים', 'Everything is out': 'הכול נגמר',
  'Time to go shopping. When you buy something, tap Add on the To Buy tab and it comes back here.': 'הגיע הזמן לקניות. כשקונים משהו, מקישים ״הוספה״ בלשונית ״לקנות״ והוא חוזר לכאן.',
  'See To Buy': 'לרשימת הקניות', '{x} is out, so it’s on the To Buy list.': '{x} נגמר, אז הוא ברשימת הקניות.',
  'I have some now (+{n})': 'יש לי עכשיו (+{n})', 'Nothing called “{x}”.': 'אין מוצר בשם ״{x}״.',
  'Things that are out or running low. Tap Add when you’ve bought one.': 'מה שנגמר או כמעט נגמר. הקישו ״הוספה״ כשקניתם.',
  'Send this list': 'שליחת הרשימה', 'Nothing to buy': 'אין מה לקנות', 'When something runs out or gets low, it shows up here.': 'כשמשהו נגמר או כמעט נגמר, הוא יופיע כאן.',

  // settings
  'Someone': 'מישהו', 'Invite your family': 'הזמינו את המשפחה', 'Invite code': 'קוד הזמנה',
  'They download the app, make an account, and type this code.': 'הם מורידים את האפליקציה, יוצרים חשבון ומקלידים את הקוד הזה.',
  'Send invite': 'שליחת הזמנה', 'Copy code': 'העתקת הקוד', 'People in {x} ({n})': 'האנשים בבית ({n})', '(you)': '(את/ה)', 'Owner': 'מנהל/ת',
  'House': 'בית', 'Delete this house': 'מחיקת הבית', 'Leave this house': 'עזיבת הבית', 'You': 'אתם', 'Your name': 'השם שלכם',
  'Install app': 'התקנת האפליקציה', 'Check for updates': 'בדיקת עדכונים', 'Language': 'שפה',

  // item form
  'e.g. Flour': 'למשל קמח', 'Emoji': 'אימוג׳י', 'How much': 'כמות', 'Each tap': 'כל לחיצה', 'Low when at': 'מעט כשנשאר',
  '“Each tap” is how much the − and + buttons change. When the amount is at or below “Low when at”, it goes on the To Buy list.': '״כל לחיצה״ זה כמה הכפתורים − ו־+ משנים. כשהכמות מגיעה ל״מעט כשנשאר״ או פחות, המוצר עובר לרשימת הקניות.',
  'Last changed by {x}': 'שונה לאחרונה על ידי {x}', 'Give it a name': 'תנו לו שם',
  'Common items': 'מוצרים נפוצים', 'My own item': 'מוצר משלי', 'Search flour, milk, eggs…': 'חיפוש קמח, חלב, ביצים…',
  'You already have {x}. Change the amount on the Pantry tab.': 'כבר יש לכם {x}. אפשר לשנות את הכמות בלשונית ״מזווה״.',
  'No common item called “{x}”.': 'אין מוצר נפוץ בשם ״{x}״.', 'Make “{x}” yourself': 'יצירת ״{x}״ בעצמכם',
  'added ({n} {u})': 'נוסף ({n} {u})', 'Added {x}': 'נוסף {x}',

  // messages
  'ran out and moved to To Buy': 'נגמר ועבר לרשימת הקניות', 'is back in the pantry': 'חזר למזווה',
  '+{n} {u}, back in the pantry': '+{n} {u}, חזר למזווה', 'deleted': 'נמחק',
  'Remove {x}?': 'להסיר את {x}?', 'They won’t see this house anymore.': 'הם לא יראו יותר את הבית הזה.',
  'Leave {x}?': 'לעזוב את {x}?', 'You’ll stop seeing this pantry. You can join again with the code.': 'לא תראו יותר את המזווה הזה. אפשר להצטרף שוב עם הקוד.',
  'Delete {x}?': 'למחוק את {x}?', 'This deletes the house and all its items for everyone in it. This can’t be undone.': 'זה מוחק את הבית ואת כל המוצרים שבו לכל מי שבבית. אי אפשר לבטל את זה.',
  'This is what your family sees.': 'זה השם שהמשפחה רואה.', 'Code copied': 'הקוד הועתק',
  'Copied, paste it in a message': 'הועתק, הדביקו בהודעה', 'Couldn’t share': 'לא הצלחנו לשתף',
  'Shopping list': 'רשימת קניות', '🛒 Shopping list ({x})': '🛒 רשימת קניות ({x})', '({n} {u} left)': '(נשארו {n} {u})',
  'Join our house on Family Pantry': 'הצטרפו לבית שלנו במזווה המשפחתי',
  'Join "{name}" on Family Pantry so we can all see what\'s in the kitchen 🏠\n\n1️⃣ Open this link:\n{link}\n(If it opens inside WhatsApp, tap ⋮ or the compass and open it in Chrome / Safari.)\n\n2️⃣ Install the app:\n📱 Samsung / Android: in Chrome, tap ⋮ at the top, then "Install app" (or "Add to Home screen").\n🍎 iPhone: in Safari, tap the Share button (square with an arrow) at the bottom, then "Add to Home Screen" and "Add".\n\n3️⃣ Open the app from your home screen and create an account.\n\n4️⃣ Join the house with the code: {code}':
    'הצטרפו ל״{name}״ במזווה המשפחתי, כדי שכולנו נראה מה יש במטבח 🏠\n\n1️⃣ פתחו את הקישור:\n{link}\n(אם הוא נפתח בתוך וואטסאפ, הקישו על ⋮ או על המצפן ובחרו לפתוח בכרום / בספארי.)\n\n2️⃣ התקינו את האפליקציה:\n📱 סמסונג / אנדרואיד: בכרום, הקישו על ⋮ למעלה ואז ״התקנת האפליקציה״ (או ״הוספה למסך הבית״).\n🍎 אייפון: בספארי, הקישו על כפתור השיתוף (ריבוע עם חץ) למטה, ואז ״הוספה למסך הבית״ ו״הוסף״.\n\n3️⃣ פתחו את האפליקציה ממסך הבית וצרו חשבון.\n\n4️⃣ הצטרפו לבית עם הקוד: {code}',

  // install + updates
  'Get the app:': 'להתקנת האפליקציה:', 'Dismiss': 'סגירה',
  'Tap the <b>Share</b> button in Safari, then <b>Add to Home Screen</b>.': 'הקישו על כפתור <b>השיתוף</b> בספארי, ואז <b>הוספה למסך הבית</b>.',
  'Tap the <b>⋮ menu</b> in Chrome, then <b>Install app</b>.': 'הקישו על <b>תפריט ⋮</b> בכרום, ואז <b>התקנת האפליקציה</b>.',
  'You’re offline, try again when connected': 'אין אינטרנט, נסו שוב כשתהיו מחוברים', 'Couldn’t check for updates right now': 'לא הצלחנו לבדוק עדכונים כרגע',
  'The update is still on its way. Try again in a few minutes.': 'העדכון עוד בדרך. נסו שוב בעוד כמה דקות.',
  'You have the latest version': 'יש לכם את הגרסה האחרונה', 'Updated: {x}': 'עודכן: {x}', 'App updated to version {n}': 'האפליקציה עודכנה לגרסה {n}',

  // errors from the store
  'Usernames are 3–20 English letters or numbers (you can also use . _ -), no spaces.': 'שם משתמש: 3–20 אותיות באנגלית או מספרים (אפשר גם . _ -), בלי רווחים.',
  'House not found.': 'הבית לא נמצא.', 'Password needs at least 6 characters.': 'הסיסמה צריכה לפחות 6 תווים.',
  'That username is taken. Pick another one, or sign in if it’s yours.': 'שם המשתמש הזה תפוס. בחרו שם אחר, או התחברו אם הוא שלכם.',
  'Wrong username or password.': 'שם משתמש או סיסמה שגויים.', 'No house found with that code. Check it and try again.': 'לא נמצא בית עם הקוד הזה. בדקו ונסו שוב.',
  'That username can’t be used. Try English letters and numbers.': 'אי אפשר להשתמש בשם המשתמש הזה. נסו אותיות באנגלית ומספרים.',
  'Please enter a password.': 'נא לכתוב סיסמה.', 'No account with that username.': 'אין חשבון עם שם המשתמש הזה.',
  'Too many tries. Wait a minute and try again.': 'יותר מדי ניסיונות. חכו דקה ונסו שוב.', 'No internet connection.': 'אין חיבור לאינטרנט.',
  'You don’t have permission to do that.': 'אין לכם הרשאה לעשות את זה.',
  'Admin': 'ניהול',
  'Admin panel': 'פאנל ניהול',
  'Loading…': 'טוען…',
  'Search': 'חיפוש',
  'Couldn’t load the admin data.': 'לא הצלחנו לטעון את נתוני הניהול.',
  'Make sure the new security rules are published in Firebase.': 'ודאו שכללי האבטחה החדשים פורסמו ב־Firebase.',
  'Houses': 'בתים',
  'Accounts': 'חשבונות',
  'Items': 'מוצרים',
  'People': 'אנשים',
  'Only you can see this. It’s read-only: nothing here can be changed.': 'רק את/ה רואה את זה. אפשר רק לצפות, לא לשנות.',
  'Owner: {x}': 'מנהל/ת: {x}',
  '{n} items': '{n} מוצרים',
  'No house yet': 'עדיין בלי בית',
  'Hasn’t opened the new version yet': 'עוד לא פתח/ה את הגרסה החדשה',
  'Joined {x}': 'נרשם/ה {x}',
  'Last opened {x}': 'נפתח לאחרונה {x}',
  'Accounts appear here once they open the updated app. People already in a house show up right away.': 'חשבונות מופיעים כאן אחרי שפותחים את הגרסה המעודכנת. מי שכבר נמצא בבית מופיע מיד.',
  'Created {x}': 'נוצר {x}',
  'No items yet': 'אין עדיין מוצרים',
};
