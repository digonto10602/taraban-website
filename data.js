/* Taraban Farms — product catalogue & shop settings
 * Prices are in BDT (৳). Edit this file to change products, prices or tax.
 * This is the ONE place for products, prices, VAT, phone number, delivery areas and time slots.
 * Every text has an English version and a Bangla version (`bn`, `descBn`, `badgeBn`, `notesBn`).
 */
window.SHOP = {
  name: "Taraban Farms",
  tagline: "সুস্থতার জন্য নিরাপদ খাদ্য — Safe food for good health",
  currency: "৳",
  // Bangladesh VAT. Standard rate is 15%; 5% / 7.5% / 10% reduced rates apply to some trades.
  // We default to 5% on the order value and show it as its own line. Confirm with your accountant
  // (fresh meat & basic foodstuff can be exempt) and change here.
  vatRate: 0.05,
  vatLabel: "VAT (5%)",
  vatLabelBn: "ভ্যাট (5%)",
  shippingFee: 0, // free delivery
  // Shop phone / WhatsApp number. The site builds the "Call" (tel:) and "WhatsApp" (wa.me) buttons from
  // this. While it still contains an X the buttons lead to the contact section instead of a broken link.
  phone: "+880 1XXX-XXXXXX",
  // Bundle builder discount tiers (number of distinct items -> discount)
  bundleTiers: [
    { min: 5, off: 0.08 },
    { min: 3, off: 0.05 },
  ],
  // Where we deliver (the "City / District" list at checkout and the delivery section).
  deliveryAreas: [
    { name: "Dhaka", bn: "ঢাকা" },
    { name: "Chattogram", bn: "চট্টগ্রাম" },
    { name: "Gazipur", bn: "গাজীপুর" },
    { name: "Narayanganj", bn: "নারায়ণগঞ্জ" },
    { name: "Sylhet", bn: "সিলেট" },
    { name: "Rajshahi", bn: "রাজশাহী" },
    { name: "Khulna", bn: "খুলনা" },
    { name: "Barishal", bn: "বরিশাল" },
    { name: "Rangpur", bn: "রংপুর" },
    { name: "Mymensingh", bn: "ময়মনসিংহ" },
    { name: "Cumilla", bn: "কুমিল্লা" },
  ],
  // Order cut-off (24-hour clock, Bangladesh time). Orders sent before this hour are delivered the next
  // day; later orders the day after. The site builds its "order by 8 PM, get it tomorrow" promise and the
  // delivery days at checkout from this. Confirm it with whoever does the slaughter and delivery.
  orderCutoffHour: 20,
  // How many delivery days the customer can choose from at checkout.
  deliveryDays: 2,
  // Delivery time windows on each delivery day. The first one is pre-selected. Clock hours in Bangla use
  // Bangla digits (৮টা), because a Western 8 looks like the Bangla ৪ (four).
  deliverySlots: [
    { name: "8–11 AM", bn: "সকাল ৮টা–১১টা" },
    { name: "11 AM–2 PM", bn: "বেলা ১১টা–দুপুর ২টা" },
    { name: "4–8 PM", bn: "বিকেল ৪টা–রাত ৮টা" },
  ],
  // The product photos in assets/products/ are generated pictures, not photos of our own packs, so the site
  // prints "Illustrative photo" / "ছবি প্রতীকী" under every product photo (cards and product pages).
  // When ALL photos have been replaced by real ones, set this to false. To switch the note off for a single
  // product that already has a real photo, add `realPhoto: true` to that product below.
  photosIllustrative: true,
  // "Everyday staples" quick-add row on the home page (product ids, in display order).
  staples: ["m-curry-1", "m-curry-05", "m-keema", "o-mustard-1", "g-masala", "g-rice"],
  // "Goes well with" suggestions on product pages and in the cart. These are cooking pairings chosen by
  // the shop (not sales statistics), listed per category. A product can override with its own `goesWith: [...]`.
  goesWith: {
    mutton: ["o-mustard-05", "g-masala", "g-rice"],
    bundles: ["g-masala", "o-mustard-05", "g-ghee"],
    oils: ["m-curry-1", "g-masala", "g-dal"],
    organic: ["m-curry-1", "o-mustard-05", "g-ghee"],
  },
};

/* Market reference: what mutton costs in Dhaka kitchen markets right now.
 * Update `updated`, the range and the sources when prices move. */
window.MARKET = {
  updated: "2026-12-19",
  muttonPerKg: [1200, 1300],
  notes: "Dhaka kitchen markets: goat meat ~৳1,200/kg, mutton ~৳1,300/kg (bone-in, unchanged through late 2026).",
  notesBn: "ঢাকার কাঁচাবাজারে ছাগলের মাংস প্রায় ৳1,200/কেজি, খাসির মাংস প্রায় ৳1,300/কেজি (হাড়সহ, 2026 সালের শেষ পর্যন্ত অপরিবর্তিত)।",
  sources: [
    { label: "bdnews24 — kitchen market prices (updated Sep 2026)", url: "https://bdnews24.com/business/6e5fe0c314ef" },
    { label: "TBS — meat prices (Sep 2025: ৳1,050/kg)", url: "https://www.tbsnews.net/node/1240131" },
  ],
  history: [
    { label: "Sep 2025", bn: "সেপ্টেম্বর 2025", value: 1050 },
    { label: "Jun 2026", bn: "জুন 2026", value: 1250 },
    { label: "Dec 2026", bn: "ডিসেম্বর 2026", value: 1300 },
  ],
};

window.CATEGORIES = [
  { id: "mutton", name: "Black Bengal Mutton", bn: "খাসির মাংস" },
  { id: "bundles", name: "Ready Bundles", bn: "রেডি প্যাকেজ" },
  { id: "oils", name: "Cold-Pressed Oils", bn: "ঘানি ভাঙা তেল" },
  { id: "organic", name: "Organic Pantry", bn: "অর্গানিক খাবার" },
];

/* art: which illustration to draw on the package
 *  tray kinds: curry | leg | chops | cubes | mince | shank | liver | trotters | brain | tripe
 *  other: bottle | jar | sack | pouch
 * weight: "1 kg", "500 g", "1 L", "500 ml", "4 pcs" … the price per kg on the card is worked out
 *         from this (only for kg / g weights).
 * serves: (meat packs) how many people one pack feeds, shown as "Serves 4–5 people".
 * photoCredit: (optional) set it when the photo in assets/products/<id>.jpg uses someone else's picture.
 *         The product page then prints "Photo: <by>, <license> (edited)" under the photo, with links.
 *         { by: "name", url: "page of the original picture", license: "CC BY-SA 3.0",
 *           licenseUrl: "page of the licence", edited: true if the picture was changed }
 *         Remove it when you replace that photo with your own. */
window.PRODUCTS = [
  // ---------- MUTTON (Black Bengal goat) ----------
  { id: "m-curry-1", cat: "mutton", name: "Curry Cut, Bone-in", bn: "কারি কাট (হাড়সহ)", weight: "1 kg", price: 1350, art: "curry", serves: "4–5",
    photoCredit: { by: "Biswarup Ganguly", url: "https://commons.wikimedia.org/wiki/File:Goat_Meat_5983.JPG", license: "CC BY-SA 3.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/", edited: true },
    desc: "Mixed bone-in pieces from shoulder, rib and leg — the everyday cut for jhol and bhuna. Lean, deep-red Black Bengal meat with a thin white fat cap.",
    descBn: "কাঁধ, পাঁজর ও রানের হাড়সহ মেশানো টুকরা — ঝোল আর ভুনার জন্য প্রতিদিনের কাট। চর্বি কম, গাঢ় লাল ব্ল্যাক বেঙ্গল খাসির মাংস, ওপরে পাতলা সাদা চর্বির স্তর।",
    badge: "Best seller", badgeBn: "সবচেয়ে জনপ্রিয়" },
  { id: "m-curry-05", cat: "mutton", name: "Curry Cut, Bone-in", bn: "কারি কাট (হাড়সহ)", weight: "500 g", price: 690, art: "curry", serves: "2–3",
    photoCredit: { by: "Biswarup Ganguly", url: "https://commons.wikimedia.org/wiki/File:Goat_Meat_5983.JPG", license: "CC BY-SA 3.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/", edited: true },
    desc: "Half-kilo pack of mixed bone-in curry pieces. Perfect for two.",
    descBn: "হাড়সহ কারি কাটের আধা কেজির প্যাকেট। ছোট পরিবারের জন্য একদম ঠিক।" },
  { id: "m-raan", cat: "mutton", name: "Whole Raan (Leg)", bn: "আস্ত রান", weight: "≈1.5 kg", price: 2250, art: "leg", serves: "6–8",
    desc: "Whole hind leg from a young Black Bengal goat, trimmed and ready for roast or raan musallam.",
    descBn: "কম বয়সী ব্ল্যাক বেঙ্গল খাসির পেছনের আস্ত রান, পরিষ্কার করে কাটা — রোস্ট বা রান মুসাল্লামের জন্য তৈরি।",
    badge: "Premium", badgeBn: "প্রিমিয়াম" },
  { id: "m-chaap", cat: "mutton", name: "Rib Chops (Chaap)", bn: "চাপ", weight: "500 g", price: 820, art: "chops", serves: "2–3",
    desc: "Tender rib chops with the bone in. Fry, grill or slow-cook as mutton chaap.",
    descBn: "হাড়সহ নরম পাঁজরের চাপ। ভাজা, গ্রিল বা অল্প আঁচে রান্না করা চাপের জন্য।" },
  { id: "m-boneless", cat: "mutton", name: "Boneless Cubes", bn: "হাড় ছাড়া মাংস", weight: "500 g", price: 850, art: "cubes", serves: "3–4",
    desc: "Leg and shoulder meat, trimmed and cubed. Ideal for kebab, rezala and quick curries.",
    descBn: "রান ও কাঁধের মাংস, চর্বি ছাড়িয়ে ছোট টুকরা করে কাটা। কাবাব, রেজালা আর ঝটপট তরকারির জন্য দারুণ।" },
  { id: "m-keema", cat: "mutton", name: "Keema (Mince)", bn: "কিমা", weight: "500 g", price: 780, art: "mince", serves: "3–4",
    desc: "Freshly minced lean mutton. For keema, shami kebab and parathas.",
    descBn: "কম চর্বির তাজা মাংসের কিমা। কিমা ভুনা, শামি কাবাব আর পরোটার জন্য।" },
  { id: "m-nalli", cat: "mutton", name: "Nalli (Shank)", bn: "নলি", weight: "1 kg", price: 1250, art: "shank", serves: "4–5",
    desc: "Marrow-rich shank pieces for nihari and slow-cooked stews.",
    descBn: "মজ্জাভরা নলির টুকরা — নিহারি আর অল্প আঁচে রান্না করা ঝোলের জন্য।" },
  { id: "m-kolija", cat: "mutton", name: "Kolija (Liver)", bn: "কলিজা", weight: "500 g", price: 550, art: "liver", serves: "3–4",
    desc: "Fresh goat liver, cleaned. Iron-rich and quick to cook.",
    descBn: "তাজা খাসির কলিজা, পরিষ্কার করা। আয়রনে ভরপুর, অল্প সময়েই রান্না হয়।" },
  { id: "m-paya", cat: "mutton", name: "Paya (Trotters)", bn: "পায়া", weight: "4 pcs", price: 480, art: "trotters", serves: "3–4",
    desc: "Cleaned and singed trotters for paya soup.",
    descBn: "পায়ার ঝোলের জন্য পরিষ্কার করে পোড়ানো পায়া।" },
  { id: "m-mogoj", cat: "mutton", name: "Mogoj (Brain)", bn: "মগজ", weight: "2 pcs", price: 350, art: "brain", serves: "2",
    desc: "Delicate goat brain, cleaned and packed on ice.",
    descBn: "খাসির নরম মগজ, পরিষ্কার করে বরফে প্যাক করা।" },
  { id: "m-bhuri", cat: "mutton", name: "Bhuri (Tripe)", bn: "ভুঁড়ি", weight: "1 kg", price: 600, art: "tripe", serves: "4–5",
    desc: "Thoroughly cleaned tripe, cut and ready for bhuna.",
    descBn: "খুব ভালোভাবে পরিষ্কার করা ভুঁড়ি, কেটে ভুনার জন্য তৈরি।" },

  // ---------- COLD-PRESSED OILS ----------
  { id: "o-mustard-1", cat: "oils", name: "Ghani Mustard Oil", bn: "সরিষার তেল", weight: "1 L", price: 420, art: "bottle", tint: "#d9a21b",
    desc: "Wood-pressed (ghani) mustard oil from local seed. Sharp, pungent, unrefined.",
    descBn: "দেশি সরিষা থেকে কাঠের ঘানিতে ভাঙা তেল। ঝাঁঝালো, খাঁটি ও অপরিশোধিত।",
    badge: "Cold-pressed", badgeBn: "ঘানি ভাঙা" },
  { id: "o-mustard-05", cat: "oils", name: "Ghani Mustard Oil", bn: "সরিষার তেল", weight: "500 ml", price: 230, art: "bottle", tint: "#d9a21b",
    desc: "Half-litre bottle of wood-pressed mustard oil.",
    descBn: "কাঠের ঘানিতে ভাঙা সরিষার তেলের আধা লিটারের বোতল।" },
  { id: "o-coconut", cat: "oils", name: "Virgin Coconut Oil", bn: "নারকেল তেল", weight: "500 ml", price: 550, art: "bottle", tint: "#f1ecd6",
    desc: "Cold-pressed from fresh coconut milk. For cooking, hair and skin.",
    descBn: "তাজা নারকেলের দুধ থেকে তাপ ছাড়া তৈরি। রান্না, চুল ও ত্বকের জন্য।" },
  { id: "o-sesame", cat: "oils", name: "Sesame (Til) Oil", bn: "তিলের তেল", weight: "500 ml", price: 480, art: "bottle", tint: "#c98a2b",
    desc: "Cold-pressed white sesame oil. Nutty and light.",
    descBn: "তাপ ছাড়া ভাঙা সাদা তিলের তেল। হালকা, বাদামের মতো সুঘ্রাণ।" },
  { id: "o-blackseed", cat: "oils", name: "Black Seed Oil", bn: "কালোজিরা তেল", weight: "250 ml", price: 520, art: "bottle", tint: "#5a3b12",
    desc: "Pure kalojira oil, cold-pressed in small batches.",
    descBn: "খাঁটি কালোজিরার তেল, অল্প অল্প করে তাপ ছাড়া ভাঙা।" },

  // ---------- ORGANIC PANTRY ----------
  { id: "g-honey", cat: "organic", name: "Sundarbans Honey", bn: "সুন্দরবনের মধু", weight: "500 g", price: 850, art: "jar", tint: "#d68a12",
    desc: "Raw khalisha flower honey collected by mawalis in the Sundarbans. Unheated, unfiltered.",
    descBn: "সুন্দরবনের মৌয়ালদের সংগ্রহ করা খলিশা ফুলের খাঁটি মধু। তাপ দেওয়া বা ছাঁকা হয়নি।",
    badge: "Raw", badgeBn: "খাঁটি" },
  { id: "g-ghee", cat: "organic", name: "Pure Cow Ghee", bn: "গাওয়া ঘি", weight: "400 g", price: 950, art: "jar", tint: "#e9c45a",
    desc: "Slow-cooked from cultured cream of grass-fed cows.",
    descBn: "ঘাস খাওয়া গরুর দুধের সর থেকে অল্প আঁচে জ্বাল দিয়ে তৈরি ঘি।" },
  { id: "g-gur", cat: "organic", name: "Khejur Gur (Date Jaggery)", bn: "খেজুরের গুড়", weight: "1 kg", price: 450, art: "jar", tint: "#7a3e12",
    desc: "Winter patali gur from date-palm sap. No sugar added.",
    descBn: "খেজুরের রস থেকে তৈরি শীতের পাটালি গুড়। চিনি মেশানো নেই।",
    badge: "Seasonal", badgeBn: "মৌসুমি" },
  { id: "g-rice", cat: "organic", name: "Chinigura Aromatic Rice", bn: "চিনিগুঁড়া চাল", weight: "2 kg", price: 360, art: "sack", tint: "#efe6c8",
    desc: "Fragrant small-grain rice for polao and biryani, chemical-free farming.",
    descBn: "পোলাও ও বিরিয়ানির জন্য সুগন্ধি ছোট দানার চাল, রাসায়নিক ছাড়া চাষ করা।" },
  { id: "g-redrice", cat: "organic", name: "Red Brown Rice", bn: "লাল চাল", weight: "5 kg", price: 650, art: "sack", tint: "#b5683f",
    desc: "Unpolished red rice, high in fibre.",
    descBn: "পালিশ না করা লাল চাল, আঁশে ভরপুর।" },
  { id: "g-dal", cat: "organic", name: "Red Lentils (Masoor)", bn: "মসুর ডাল", weight: "1 kg", price: 160, art: "pouch", tint: "#e07a3f",
    desc: "Local deshi masoor dal, unpolished.",
    descBn: "দেশি মসুর ডাল, পালিশ ছাড়া।" },
  { id: "g-turmeric", cat: "organic", name: "Turmeric Powder", bn: "হলুদ গুঁড়া", weight: "200 g", price: 140, art: "pouch", tint: "#e8b21d",
    desc: "Home-dried, stone-ground turmeric. No colour added.",
    descBn: "ঘরে শুকানো, পাথরে পেষা হলুদ। কোনো রং মেশানো নেই।" },
  { id: "g-masala", cat: "organic", name: "Mutton Masala", bn: "মাংসের মসলা", weight: "100 g", price: 120, art: "pouch", tint: "#9b3b1f",
    desc: "Our house blend of whole spices, roasted and ground for mutton curry.",
    descBn: "আস্ত মসলা ভেজে গুঁড়া করা আমাদের নিজস্ব মিশ্রণ — খাসির মাংসের তরকারির জন্য।" },

  // ---------- READY BUNDLES (fixed price, already discounted) ----------
  { id: "b-family", cat: "bundles", name: "Family Week Box", bn: "পারিবারিক প্যাকেজ", weight: "4 items", price: 2540, art: "bundle",
    items: ["m-curry-1", "m-keema", "o-mustard-1", "g-masala"], desc: "1 kg curry cut, 500 g keema, 1 L mustard oil and mutton masala.",
    descBn: "1 কেজি কারি কাট, 500 গ্রাম কিমা, 1 লিটার সরিষার তেল আর মাংসের মসলা।", badge: "Save ৳", badgeBn: "সাশ্রয়ী" },
  { id: "b-biryani", cat: "bundles", name: "Kacchi Biryani Kit", bn: "কাচ্চি কিট", weight: "4 items", price: 2640, art: "bundle",
    items: ["m-curry-1", "g-rice", "g-ghee", "g-masala"], desc: "Everything for a home kacchi: 1 kg mutton, 2 kg chinigura, ghee and masala.",
    descBn: "ঘরে কাচ্চি রান্নার সবকিছু: 1 কেজি খাসির মাংস, 2 কেজি চিনিগুঁড়া চাল, ঘি আর মসলা।", badge: "Save ৳", badgeBn: "সাশ্রয়ী" },
  { id: "b-feast", cat: "bundles", name: "Weekend Feast Box", bn: "ভোজ প্যাকেজ", weight: "4 items", price: 4220, art: "bundle",
    items: ["m-raan", "m-chaap", "m-nalli", "g-masala"], desc: "Whole raan, rib chops, nalli and our mutton masala.",
    descBn: "আস্ত রান, চাপ, নলি আর আমাদের মাংসের মসলা।", badge: "Save ৳", badgeBn: "সাশ্রয়ী" },
  { id: "b-health", cat: "bundles", name: "Healthy Pantry Box", bn: "স্বাস্থ্য প্যাকেজ", weight: "5 items", price: 2200, art: "bundle",
    items: ["g-honey", "o-blackseed", "g-redrice", "g-dal", "g-turmeric"], desc: "Raw honey, black seed oil, red rice, masoor dal and turmeric.",
    descBn: "খাঁটি মধু, কালোজিরার তেল, লাল চাল, মসুর ডাল আর হলুদ গুঁড়া।", badge: "Save ৳", badgeBn: "সাশ্রয়ী" },
];
