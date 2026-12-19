/* Taraban Farms — product catalogue & shop settings
 * Prices are in BDT (৳). Edit this file to change products, prices or tax.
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
  shippingFee: 0, // free delivery
  phone: "+880 1XXX-XXXXXX",
  // Bundle builder discount tiers (number of distinct items -> discount)
  bundleTiers: [
    { min: 5, off: 0.08 },
    { min: 3, off: 0.05 },
  ],
};

/* Market reference: what mutton costs in Dhaka kitchen markets right now.
 * Update `updated`, the range and the sources when prices move. */
window.MARKET = {
  updated: "2026-12-19",
  muttonPerKg: [1200, 1300],
  notes: "Dhaka kitchen markets: goat meat ~৳1,200/kg, mutton ~৳1,300/kg (bone-in, unchanged through late 2026).",
  sources: [
    { label: "bdnews24 — kitchen market prices (updated Sep 2026)", url: "https://bdnews24.com/business/6e5fe0c314ef" },
    { label: "TBS — meat prices (Sep 2025: ৳1,050/kg)", url: "https://www.tbsnews.net/node/1240131" },
  ],
  history: [
    { label: "Sep 2025", value: 1050 },
    { label: "Jun 2026", value: 1250 },
    { label: "Dec 2026", value: 1300 },
  ],
};

window.CATEGORIES = [
  { id: "mutton", name: "Black Bengal Mutton", bn: "খাসির মাংস" },
  { id: "bundles", name: "Ready Bundles", bn: "প্যাকেজ" },
  { id: "oils", name: "Cold-Pressed Oils", bn: "ঘানি ভাঙা তেল" },
  { id: "organic", name: "Organic Pantry", bn: "অর্গানিক খাবার" },
];

/* art: which illustration to draw on the package
 *  tray kinds: curry | leg | chops | cubes | mince | shank | liver | trotters | brain | tripe
 *  other: bottle | jar | sack | pouch */
window.PRODUCTS = [
  // ---------- MUTTON (Black Bengal goat) ----------
  { id: "m-curry-1", cat: "mutton", name: "Curry Cut, Bone-in", bn: "কারি কাট", weight: "1 kg", price: 1350, art: "curry",
    desc: "Mixed bone-in pieces from shoulder, rib and leg — the everyday cut for jhol and bhuna. Lean, deep-red Black Bengal meat with a thin white fat cap.", badge: "Best seller" },
  { id: "m-curry-05", cat: "mutton", name: "Curry Cut, Bone-in", bn: "কারি কাট", weight: "500 g", price: 690, art: "curry",
    desc: "Half-kilo pack of mixed bone-in curry pieces. Perfect for two." },
  { id: "m-raan", cat: "mutton", name: "Whole Raan (Leg)", bn: "রান", weight: "≈1.5 kg", price: 2250, art: "leg",
    desc: "Whole hind leg from a young Black Bengal goat, trimmed and ready for roast or raan musallam.", badge: "Premium" },
  { id: "m-chaap", cat: "mutton", name: "Rib Chops (Chaap)", bn: "চাপ", weight: "500 g", price: 820, art: "chops",
    desc: "Tender rib chops with the bone in. Fry, grill or slow-cook as mutton chaap." },
  { id: "m-boneless", cat: "mutton", name: "Boneless Cubes", bn: "হাড় ছাড়া", weight: "500 g", price: 850, art: "cubes",
    desc: "Leg and shoulder meat, trimmed and cubed. Ideal for kebab, rezala and quick curries." },
  { id: "m-keema", cat: "mutton", name: "Keema (Mince)", bn: "কিমা", weight: "500 g", price: 780, art: "mince",
    desc: "Freshly minced lean mutton. For keema, shami kebab and parathas." },
  { id: "m-nalli", cat: "mutton", name: "Nalli (Shank)", bn: "নলি", weight: "1 kg", price: 1250, art: "shank",
    desc: "Marrow-rich shank pieces for nihari and slow-cooked stews." },
  { id: "m-kolija", cat: "mutton", name: "Kolija (Liver)", bn: "কলিজা", weight: "500 g", price: 550, art: "liver",
    desc: "Fresh goat liver, cleaned. Iron-rich and quick to cook." },
  { id: "m-paya", cat: "mutton", name: "Paya (Trotters)", bn: "পায়া", weight: "4 pcs", price: 480, art: "trotters",
    desc: "Cleaned and singed trotters for paya soup." },
  { id: "m-mogoj", cat: "mutton", name: "Mogoj (Brain)", bn: "মগজ", weight: "2 pcs", price: 350, art: "brain",
    desc: "Delicate goat brain, cleaned and packed on ice." },
  { id: "m-bhuri", cat: "mutton", name: "Bhuri (Tripe)", bn: "ভুঁড়ি", weight: "1 kg", price: 600, art: "tripe",
    desc: "Thoroughly cleaned tripe, cut and ready for bhuna." },

  // ---------- COLD-PRESSED OILS ----------
  { id: "o-mustard-1", cat: "oils", name: "Ghani Mustard Oil", bn: "সরিষার তেল", weight: "1 L", price: 420, art: "bottle", tint: "#d9a21b",
    desc: "Wood-pressed (ghani) mustard oil from local seed. Sharp, pungent, unrefined.", badge: "Cold-pressed" },
  { id: "o-mustard-05", cat: "oils", name: "Ghani Mustard Oil", bn: "সরিষার তেল", weight: "500 ml", price: 230, art: "bottle", tint: "#d9a21b",
    desc: "Half-litre bottle of wood-pressed mustard oil." },
  { id: "o-coconut", cat: "oils", name: "Virgin Coconut Oil", bn: "নারকেল তেল", weight: "500 ml", price: 550, art: "bottle", tint: "#f1ecd6",
    desc: "Cold-pressed from fresh coconut milk. For cooking, hair and skin." },
  { id: "o-sesame", cat: "oils", name: "Sesame (Til) Oil", bn: "তিলের তেল", weight: "500 ml", price: 480, art: "bottle", tint: "#c98a2b",
    desc: "Cold-pressed white sesame oil. Nutty and light." },
  { id: "o-blackseed", cat: "oils", name: "Black Seed Oil", bn: "কালোজিরা তেল", weight: "250 ml", price: 520, art: "bottle", tint: "#5a3b12",
    desc: "Pure kalojira oil, cold-pressed in small batches." },

  // ---------- ORGANIC PANTRY ----------
  { id: "g-honey", cat: "organic", name: "Sundarbans Honey", bn: "সুন্দরবনের মধু", weight: "500 g", price: 850, art: "jar", tint: "#d68a12",
    desc: "Raw khalisha flower honey collected by mawalis in the Sundarbans. Unheated, unfiltered.", badge: "Raw" },
  { id: "g-ghee", cat: "organic", name: "Pure Cow Ghee", bn: "গাওয়া ঘি", weight: "400 g", price: 950, art: "jar", tint: "#e9c45a",
    desc: "Slow-cooked from cultured cream of grass-fed cows." },
  { id: "g-gur", cat: "organic", name: "Khejur Gur (Date Jaggery)", bn: "খেজুরের গুড়", weight: "1 kg", price: 450, art: "jar", tint: "#7a3e12",
    desc: "Winter patali gur from date-palm sap. No sugar added.", badge: "Seasonal" },
  { id: "g-rice", cat: "organic", name: "Chinigura Aromatic Rice", bn: "চিনিগুঁড়া চাল", weight: "2 kg", price: 360, art: "sack", tint: "#efe6c8",
    desc: "Fragrant small-grain rice for polao and biryani, chemical-free farming." },
  { id: "g-redrice", cat: "organic", name: "Red Brown Rice", bn: "লাল চাল", weight: "5 kg", price: 650, art: "sack", tint: "#b5683f",
    desc: "Unpolished red rice, high in fibre." },
  { id: "g-dal", cat: "organic", name: "Red Lentils (Masoor)", bn: "মসুর ডাল", weight: "1 kg", price: 160, art: "pouch", tint: "#e07a3f",
    desc: "Local deshi masoor dal, unpolished." },
  { id: "g-turmeric", cat: "organic", name: "Turmeric Powder", bn: "হলুদ গুঁড়া", weight: "200 g", price: 140, art: "pouch", tint: "#e8b21d",
    desc: "Home-dried, stone-ground turmeric. No colour added." },
  { id: "g-masala", cat: "organic", name: "Mutton Masala", bn: "মাংসের মসলা", weight: "100 g", price: 120, art: "pouch", tint: "#9b3b1f",
    desc: "Our house blend of whole spices, roasted and ground for mutton curry." },

  // ---------- READY BUNDLES (fixed price, already discounted) ----------
  { id: "b-family", cat: "bundles", name: "Family Week Box", bn: "পারিবারিক প্যাকেজ", weight: "4 items", price: 2540, art: "bundle",
    items: ["m-curry-1", "m-keema", "o-mustard-1", "g-masala"], desc: "1 kg curry cut, 500 g keema, 1 L mustard oil and mutton masala.", badge: "Save ৳" },
  { id: "b-biryani", cat: "bundles", name: "Kacchi Biryani Kit", bn: "কাচ্চি কিট", weight: "4 items", price: 2640, art: "bundle",
    items: ["m-curry-1", "g-rice", "g-ghee", "g-masala"], desc: "Everything for a home kacchi: 1 kg mutton, 2 kg chinigura, ghee and masala.", badge: "Save ৳" },
  { id: "b-feast", cat: "bundles", name: "Weekend Feast Box", bn: "ভোজ প্যাকেজ", weight: "4 items", price: 4220, art: "bundle",
    items: ["m-raan", "m-chaap", "m-nalli", "g-masala"], desc: "Whole raan, rib chops, nalli and our mutton masala.", badge: "Save ৳" },
  { id: "b-health", cat: "bundles", name: "Healthy Pantry Box", bn: "স্বাস্থ্য প্যাকেজ", weight: "5 items", price: 2200, art: "bundle",
    items: ["g-honey", "o-blackseed", "g-redrice", "g-dal", "g-turmeric"], desc: "Raw honey, black seed oil, red rice, masoor dal and turmeric.", badge: "Save ৳" },
];
