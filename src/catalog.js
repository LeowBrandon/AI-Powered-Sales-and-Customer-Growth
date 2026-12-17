// Illustrative Malaysian ringgit prices, unit contributions, kitchen stations, and prep times.
// Not actual A&W Malaysia POS data.

export const STATIONS = {
  grill: { id: 'grill', name: 'Grill & Assembly', nameMs: 'Gril & Penyediaan' },
  fryer: { id: 'fryer', name: 'Fryer Station', nameMs: 'Stesen Goreng' },
  drink_bar: { id: 'drink_bar', name: 'RB Tap & Float Bar', nameMs: 'Kaunter RB & Float' },
  soft_serve: { id: 'soft_serve', name: 'Soft-Serve & Waffle', nameMs: 'Aiskrim & Wafel' },
}

export const items = [
  [
    'burger',
    'Mozza Burger',
    'Burger Mozza',
    'Mains',
    16.9,
    8.0,
    120,
    'grill',
    false,
    'Flame-seared classic with melted mozzarella',
    'Klasik panggang dengan keju mozarella cair',
  ],
  [
    'coney',
    'Beef Coney',
    'Coney Daging',
    'Mains',
    11.9,
    6.0,
    60,
    'grill',
    false,
    'Signature savoury beef coney sauce',
    'Sos daging coney istimewa',
  ],
  [
    'chicken',
    'Golden Aroma Chicken',
    'Ayam Golden Aroma',
    'Mains',
    15.9,
    7.0,
    180,
    'fryer',
    false,
    'Crisp spiced fried chicken',
    'Ayam goreng berempah rangup',
  ],
  [
    'fries',
    'Curly Fries',
    'Kentang Berlingkar',
    'Sides',
    6.9,
    3.8,
    45,
    'fryer',
    false,
    'Seasoned crispy spirals that travel well',
    'Kentang goreng rangup berempah',
  ],
  [
    'rings',
    'Onion Rings',
    'Gegelang Bawang',
    'Sides',
    6.5,
    3.3,
    60,
    'fryer',
    false,
    'Golden battered onion rings',
    'Gegelang bawang goreng keemasan',
  ],
  [
    'float',
    'RB Float',
    'RB Float',
    'Drinks',
    7.9,
    4.7,
    25,
    'drink_bar',
    false,
    'Chilled A&W Root Beer crowned with vanilla soft-serve',
    'A&W Root Beer sejuk dengan aiskrim vanila',
  ],
  [
    'waffle',
    'Ice Cream Waffle',
    'Wafel Aiskrim',
    'Desserts',
    9.9,
    5.1,
    120,
    'soft_serve',
    true,
    'Warm Belgian waffle topped with vanilla scoop',
    'Wafel panas dengan aiskrim vanila',
  ],
  [
    'rb',
    'A&W RB',
    'A&W RB',
    'Drinks',
    5.5,
    3.4,
    15,
    'drink_bar',
    false,
    'Frosty signature root beer poured fresh',
    'Root beer ikonik sejuk segar',
  ],
  [
    'cone',
    'Vanilla Cone',
    'Kon Vanila',
    'Desserts',
    3.5,
    2.0,
    20,
    'soft_serve',
    true,
    'Quick soft-serve treat served in 20 seconds',
    'Pencuci mulut aiskrim pantas 20 saat',
  ],
].map(
  (
    [id, name, nameMs, category, price, margin, seconds, station, meltable, blurb, blurbMs],
    index,
  ) => ({
    id,
    name,
    nameMs,
    category,
    price,
    margin,
    seconds,
    station,
    meltable,
    blurb,
    blurbMs,
    index,
  }),
)

export const byId = Object.fromEntries(items.map((i) => [i.id, i]))
export const extras = items.filter((i) => i.category !== 'Mains')
export const mains = items.filter((i) => i.category === 'Mains')
export const quantity = (b) => Object.values(b).reduce((s, n) => s + n, 0)
export const total = (b) => Object.entries(b).reduce((s, [id, n]) => s + n * byId[id].price, 0)
export const totalMargin = (b) =>
  Object.entries(b).reduce((s, [id, n]) => s + n * byId[id].margin, 0)

export const PERIODS = ['Lunch', 'Afternoon', 'Dinner']
export const CHANNELS = ['Dine-in', 'Delivery', 'Takeaway']
export const POLICY_MODES = {
  balanced: {
    id: 'balanced',
    name: 'Balanced LCB (v2 default)',
    minGain: 0.04,
    lcbZ: 1.28,
    minConfidence: 0.9,
    uncPenalty: 0.15,
    seconds: 30,
  },
  strict: {
    id: 'strict',
    name: 'Conservative Gate (v1 parity)',
    minGain: 0.15,
    lcbZ: 1.96,
    minConfidence: 0.975,
    uncPenalty: 0.0,
    seconds: 30,
  },
}

export const defaultContext = {
  basket: { burger: 1, fries: 1 },
  period: 'Lunch',
  channel: 'Dine-in',
  budget: 10,
  out: [],
  busy: false,
  congestedStations: [],
  deliveryMeltGuard: false,
  deliveryCommissionPct: 0,
  policyMode: 'balanced',
  optOut: false,
}
