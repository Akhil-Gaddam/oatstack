/**
 * Centralized OAT STACK Store Configuration & Product Catalog
 * Update stall location, WhatsApp number, fees, currency, products, and nutrition values here.
 */

export const STORE_CONFIG = {
  brandName: 'OAT STACK',
  tagline: 'STACK YOUR ENERGY',
  currencySymbol: '₹',
  // Enter digits only with country code (no '+' or spaces) for wa.me links
  whatsappNumber: '917981631052',
  phoneDisplay: '+91 79816 31052',
  email: 'hello@oatstack.co',
  instagramHandle: '@oatstack.co',
  instagramUrl: 'https://instagram.com',
  packagingFee: 0,
  deliveryFee: 40,
  deliveryRadiusKm: 2,
  // Configurable PIN (backup) & Email OTP settings for /admin stall owner dashboard
  adminPin: '1234',
  ownerAuth: {
    // Update your personal email here (or inside /admin -> Brand & Contact Settings)
    ownerEmail: '',
    // Free EmailJS keys (from emailjs.com) to send real 6-digit OTPs to your email
    emailJsServiceId: '',
    emailJsTemplateId: '',
    emailJsPublicKey: '',
  },
  paymentConfig: {
    // Option 1: Paste a hosted payment link (e.g. Razorpay.me / PhonePe link) to auto-include inside WhatsApp acceptance
    paymentLinkUrl: '',
    // Option 2: Upload your UPI QR image to public/images/upi-qr.jpg and set '/images/upi-qr.jpg'
    qrImageUrl: '',
    // Option 3: Optional merchant UPI ID (e.g. oatstack@okaxis)
    upiId: '',
    qrPaymentNote: 'Pay via UPI QR code online (or via QR / cash on delivery)',
  },
  stallLocation: {
    stallName: 'OAT STACK Stall, Biodiversity Park',
    streetAddress: 'Biodiversity Park, TSIIC Layout, Gachibowli, Hyderabad, Telangana 500032',
    landmark: 'Near Biodiversity Junction / Flyover, Gachibowli',
    deliveryCoverageAreas: 'TSIIC Layout, Gachibowli, Raidurg, Telecom Nagar & nearby spots within 2 km',
    coordinatesLabel: '17.4286° N, 78.3752° E',
    lat: 17.4286,
    lng: 78.3752,
    mapsQuery: 'Biodiversity Park, TSIIC Layout, Gachibowli, Hyderabad, Telangana 500032',
    isStallOpen: true,
    onlineOrderingEnabled: true,
    openTime: '06:00',
    closeTime: '11:00',
    closedMessage: 'All stacked out for today! Back tomorrow at 6:00 AM.',
    hoursBadge: 'Open Daily · 6:00 AM – 11:00 AM',
    weekdayHours: '06:00 AM – 11:00 AM',
    weekendHours: '06:00 AM – 11:00 AM',
    summaryHours: 'Daily: 6:00 AM – 11:00 AM',
  },
};

export function formatTime12h(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return hhmm || '';
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatPrice(amount) {
  const numeric = Number(amount) || 0;
  return `${STORE_CONFIG.currencySymbol}${numeric.toFixed(0)}`;
}

export function getGoogleMapsEmbedUrl(location = STORE_CONFIG.stallLocation) {
  const query = encodeURIComponent(location.mapsQuery || `${location.lat},${location.lng}`);
  return `https://maps.google.com/maps?q=${query}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
}

export function getGoogleMapsDirectionsUrl(location = STORE_CONFIG.stallLocation) {
  const query = encodeURIComponent(location.mapsQuery || `${location.lat},${location.lng}`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

export const CATEGORIES = ['All', 'Oat Bowls', 'Fruit Bowls', 'Nutri Bites'];

const NUTRITION_NOTE =
  'Approximate nutrition for 1 full serving prepared fresh with our standard recipe.';

export const PRODUCTS = [
  {
    id: 'sunrise-nutty-overnight-oats',
    name: 'Sunrise Nutty Overnight Oats',
    category: 'Oat Bowls',
    badgeLabel: 'Oat Bowls · Fresh Daily',
    displayPrice: 89,
    price: 79,
    veg: true,
    inStock: true,
    isBestSeller: true,
    description:
      'Creamy chilled overnight oats lightly sweetened with honey and layered with banana, dates, black & white raisins, almonds, chia seeds, and pumpkin seeds.',
    ingredients: [
      'Plain Rolled Oats',
      'Milk',
      'Chia Seeds',
      'Banana',
      'Dates',
      'Black & White Raisins',
      'Almonds',
      'Pumpkin Seeds',
      'Honey',
    ],
    // Internal kitchen recipe (500ml bowl, not shown to customers):
    // 50g rolled oats, 180ml toned milk, 10g chia seeds, 60g banana, 15g dates, 10g raisins, 10g almonds, 8g pumpkin seeds, 8g honey
    image: '/images/sunrise_overnight_oats.jpg',
    prepNote:
      'Soaked fresh for a creamy morning texture and served chilled in eco-friendly takeaway packaging.',
    nutrition: {
      isPlaceholder: false,
      statusLabel: '1 Serving',
      note: NUTRITION_NOTE,
      protein: '20.0 g',
      calories: '597 kcal',
      carbs: '89.4 g',
      fibre: '13.2 g',
    },
  },
  {
    id: 'power-protein-oats-bowl',
    name: 'Power Protein Oats Bowl',
    category: 'Oat Bowls',
    badgeLabel: 'Oat Bowls · Signature Fuel',
    displayPrice: 139,
    price: 129,
    veg: true,
    inStock: true,
    isBestSeller: true,
    description:
      'Wholesome high-protein oats blended with milk and natural peanut butter, topped with fresh banana slices, walnuts, flax seeds, and pumpkin seeds.',
    ingredients: [
      'High-Protein Oats',
      'Milk',
      'Natural Peanut Butter',
      'Banana',
      'Walnuts',
      'Flax Seeds',
      'Pumpkin Seeds',
    ],
    // Internal kitchen recipe (500ml bowl, not shown to customers):
    // 50g Pintola high-protein oats, 200ml toned milk, 20g peanut butter, 60g banana, 10g walnuts, 8g flax seeds, 8g pumpkin seeds
    image: '/images/power_protein_oats.jpg',
    prepNote:
      'Prepared fresh daily with whole-food nuts, seeds, and natural peanut butter in compostable takeaway packaging.',
    nutrition: {
      isPlaceholder: false,
      statusLabel: '1 Serving',
      note: NUTRITION_NOTE,
      protein: '30.0 g',
      calories: '639 kcal',
      carbs: '60.2 g',
      fibre: '10.8 g',
    },
  },
  {
    id: 'nutty-power-sandwich',
    name: 'Nutty Power Sandwich',
    category: 'Nutri Bites',
    badgeLabel: 'Nutri Bites · Freshly Made',
    displayPrice: 79,
    price: 69,
    veg: true,
    inStock: true,
    isBestSeller: true,
    description:
      'Wholesome brown bread layered with creamy natural peanut butter, fresh banana slices, chopped almonds, and a light chocolate syrup drizzle.',
    ingredients: [
      'Brown Bread',
      'Natural Peanut Butter',
      'Banana',
      'Almonds',
      'Chocolate Syrup',
    ],
    // Internal kitchen recipe (2 slices, not shown to customers):
    // 60g brown bread (2 slices), 25g natural peanut butter, 50g banana, 8g almonds, 8g chocolate syrup
    image: '/images/nutty_power_sandwich.jpg',
    prepNote:
      'Assembled fresh to order at the OAT STACK counter and packed neatly for quick takeaway.',
    nutrition: {
      isPlaceholder: false,
      statusLabel: '1 Serving',
      note: NUTRITION_NOTE,
      protein: '15.3 g',
      calories: '411 kcal',
      carbs: '50.0 g',
      fibre: '7.5 g',
    },
  },
  {
    id: 'crunchy-nut-butter-rice-cakes',
    name: 'Rice Cakes Nutty Crunch',
    category: 'Nutri Bites',
    badgeLabel: 'Nutri Bites · Crisp & Wholesome',
    displayPrice: 79,
    price: 69,
    veg: true,
    inStock: true,
    isBestSeller: true,
    description:
      'Crisp puffed rice cakes spread with natural peanut butter and topped with dates, black & white raisins, sunflower seeds, sesame seeds, and chocolate syrup.',
    ingredients: [
      'Plain Round Rice Cakes',
      'Natural Peanut Butter',
      'Dates',
      'Black & White Raisins',
      'Sunflower Seeds',
      'Sesame Seeds',
      'Chocolate Syrup',
    ],
    // Internal kitchen recipe (2 pieces per plate, not shown to customers):
    // 18g plain round puffed brown rice cakes (2 pcs), 24g peanut butter, 15g dates, 10g raisins, 6g sunflower seeds, 4g sesame seeds, 8g chocolate syrup
    image: '/images/crunchy_rice_cakes.jpg',
    prepNote:
      'Topped fresh to order so the rice cakes stay light, crisp, and satisfying.',
    nutrition: {
      isPlaceholder: false,
      statusLabel: '1 Serving',
      note: NUTRITION_NOTE,
      protein: '9.5 g',
      calories: '363 kcal',
      carbs: '47.0 g',
      fibre: '4.8 g',
    },
  },
  {
    id: 'tropical-delight-chia-bowl',
    name: 'Chia Bowl with Fresh Fruits',
    category: 'Fruit Bowls',
    badgeLabel: 'Fruit Bowls · Fresh Daily',
    displayPrice: 89,
    price: 79,
    veg: true,
    inStock: true,
    isBestSeller: false,
    description:
      'Creamy chilled chia pudding topped with fresh banana, crisp apple pieces, bright pomegranate seeds, watermelon seeds, and a touch of honey.',
    ingredients: [
      'Chia Seeds',
      'Milk',
      'Banana',
      'Apple',
      'Pomegranate',
      'Watermelon Seeds',
      'Honey',
    ],
    // Internal kitchen recipe (500ml bowl, not shown to customers):
    // 25g chia seeds, 200ml toned milk, 50g banana, 60g apple, 40g pomegranate arils, 8g watermelon seeds, 10g honey
    image: '/images/tropical_chia_bowl.jpg',
    prepNote:
      'Chilled overnight and finished with freshly cut fruit and seeds every morning.',
    nutrition: {
      isPlaceholder: false,
      statusLabel: '1 Serving',
      note: NUTRITION_NOTE,
      protein: '14.4 g',
      calories: '425 kcal',
      carbs: '57.0 g',
      fibre: '13.3 g',
    },
  },
  {
    id: 'protein-shake',
    name: 'Protein Shake',
    category: 'Shakes',
    badgeLabel: 'Shakes · High Protein',
    displayPrice: 109,
    price: 99,
    veg: true,
    inStock: true,
    hiddenByDefault: true,
    isBestSeller: false,
    description:
      'Thick, creamy high-protein shake blended with high-protein oats, milk, almonds, cashews (kaju), raisins (kismis), watermelon, sunflower, flax & pumpkin seeds, and naturally sweetened with honey.',
    ingredients: [
      'High-Protein Oats',
      'Milk',
      'Almonds',
      'Cashews (Kaju)',
      'Raisins (Kismis)',
      'Watermelon Seeds',
      'Sunflower Seeds',
      'Flax Seeds',
      'Pumpkin Seeds',
      'Honey',
    ],
    image: '/images/protein_shake.jpg',
    prepNote:
      'Blended fresh to order and served chilled. Replace with your own photo in Admin when launching!',
    nutrition: {
      isPlaceholder: true,
      statusLabel: '1 Serving (Est.)',
      note: 'Approximate estimate — update exact recipe macros inside Admin before launching.',
      protein: '26.0 g',
      calories: '320 kcal',
      carbs: '28.0 g',
      fibre: '3.5 g',
    },
  },
  {
    id: 'fresh-masala-veggie-bowl',
    name: 'Fresh Veggie Bowl',
    category: 'Veggie Bowls',
    badgeLabel: 'Veggie Bowls · Fresh Crunch',
    displayPrice: 89,
    price: 79,
    veg: true,
    inStock: true,
    hiddenByDefault: true,
    isBestSeller: false,
    description:
      'Crisp, wholesome healthy veggie bowl tossed fresh with sweet corn, beans, carrot, cucumber (keera), onions, and a pinch of salt.',
    ingredients: [
      'Sweet Corn',
      'Beans',
      'Carrot',
      'Cucumber (Keera)',
      'Onions',
      'Salt',
    ],
    image: '/images/fresh_veggie_bowl.jpg',
    prepNote:
      'Chopped and tossed fresh with a light pinch of salt for clean everyday nutrition.',
    nutrition: {
      isPlaceholder: true,
      statusLabel: '1 Serving (Est.)',
      note: 'Approximate estimate — update exact recipe macros inside Admin before launching.',
      protein: '8.5 g',
      calories: '210 kcal',
      carbs: '38.0 g',
      fibre: '8.0 g',
    },
  },
];

export const BOWL_BUILDER_OPTIONS = {
  basePrice: 79,
  bases: [
    {
      id: 'overnight',
      name: 'Overnight Oats',
      subtitle: 'Chilled & creamy base',
      priceDelta: 0,
    },
    {
      id: 'warm',
      name: 'High-Protein Oats',
      subtitle: 'Hearty protein oat base',
      priceDelta: 50,
    },
    {
      id: 'chia-pudding',
      name: 'Chilled Chia Base',
      subtitle: 'Light & refreshing chia',
      priceDelta: 0,
    },
  ],
  proteins: [
    {
      id: 'peanut-butter',
      name: 'Natural Peanut Butter',
      subtitle: 'Creamy roasted peanut butter',
      priceDelta: 0,
    },
    {
      id: 'honey-milk',
      name: 'Honey (No Peanut Butter)',
      subtitle: 'Lightly sweetened with honey',
      priceDelta: 0,
    },
    {
      id: 'double-nut-butter',
      name: 'Extra Peanut Butter',
      subtitle: 'Double peanut butter boost (+₹20)',
      priceDelta: 20,
    },
  ],
  toppings: [
    { id: 'banana', name: 'Fresh Banana', priceDelta: 0 },
    { id: 'dates-raisins', name: 'Dates & Raisins', priceDelta: 0 },
    { id: 'almonds-walnuts', name: 'Almonds & Walnuts', priceDelta: 0 },
    { id: 'apple-pomegranate', name: 'Apple & Pomegranate', priceDelta: 0 },
    { id: 'pumpkin-flax', name: 'Pumpkin & Flax Seeds', priceDelta: 0 },
    { id: 'watermelon-sunflower', name: 'Watermelon & Sunflower Seeds', priceDelta: 0 },
  ],
};

export const TESTIMONIALS = [
  {
    id: 'maya',
    quote:
      'Sunrise Nutty Overnight Oats is my post-run ritual. The banana, dates, and raisins make it naturally delicious without feeling heavy.',
    author: 'Maya Lin',
    role: 'Marathon Runner · Morning Regular',
  },
  {
    id: 'jordan',
    quote:
      'Power Protein Oats Bowl with natural peanut butter, banana, and walnuts keeps me energized through busy mornings. Ordering takes seconds.',
    author: 'Jordan Patel',
    role: 'Product Designer · Daily Regular',
  },
  {
    id: 'elena',
    quote:
      'Finally a healthy food stall with honest whole ingredients. The Chia Bowl with Fresh Fruits with apple, banana, and pomegranate is bright and refreshing.',
    author: 'Elena Rostova',
    role: 'Pilates Instructor · Studio Founder',
  },
];
