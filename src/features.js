// 15-feature sparse contextual representation with domain-grounded interaction terms.
// Base indices 0..9 match v1; indices 10..14 capture key F&B occasion interactions.

export const FEATURE_DIM = 15

export const FEATURE_NAMES = [
  'intercept',
  'main_chicken',
  'main_coney',
  'has_side',
  'has_drink',
  'group_order',
  'period_afternoon',
  'period_dinner',
  'channel_dine_in',
  'channel_delivery',
  'afternoon_x_group',
  'dine_in_x_side',
  'dine_in_x_afternoon',
  'delivery_x_group',
  'chicken_x_delivery',
]

export const FEATURE_LABELS = {
  intercept: 'Base menu affinity',
  main_chicken: 'Golden Aroma Chicken in basket',
  main_coney: 'Beef Coney in basket',
  has_side: 'Savoury side already in basket',
  has_drink: 'Drink already in basket',
  group_order: 'Shared / multi-main order',
  period_afternoon: 'Warm Malaysian afternoon occasion',
  period_dinner: 'Evening dinner occasion',
  channel_dine_in: 'Dine-in frosty mug / dine experience',
  channel_delivery: 'Delivery travel & packaging context',
  afternoon_x_group: 'Afternoon shared treat interaction',
  dine_in_x_side: 'Dine-in with savoury side interaction',
  dine_in_x_afternoon: 'Afternoon dine-in refreshment interaction',
  delivery_x_group: 'Group delivery bundle interaction',
  chicken_x_delivery: 'Fried chicken delivery pairing interaction',
}

export function features({ basket: b, period, channel }) {
  const chicken = b.chicken > 0 ? 1 : 0
  const coney = b.coney > 0 ? 1 : 0
  const side = b.fries > 0 || b.rings > 0 ? 1 : 0
  const drink = b.float > 0 || b.rb > 0 ? 1 : 0
  const group = (b.burger || 0) + (b.coney || 0) + (b.chicken || 0) > 1 ? 1 : 0
  const hot = period === 'Afternoon' ? 1 : 0
  const late = period === 'Dinner' ? 1 : 0
  const dine = channel === 'Dine-in' ? 1 : 0
  const delivery = channel === 'Delivery' ? 1 : 0
  return [
    1,
    chicken,
    coney,
    side,
    drink,
    group,
    hot,
    late,
    dine,
    delivery,
    hot & group,
    dine & side,
    dine & hot,
    delivery & group,
    chicken & delivery,
  ]
}

// Zero-allocation active-index extractor for hot-path inference.
// Writes indices of nonzero binary features into outBuf and returns count (typically 2..7).
export function activeFeatures({ basket: b, period, channel }, outBuf) {
  let k = 0
  outBuf[k++] = 0 // intercept always active
  const chicken = b.chicken > 0
  const coney = b.coney > 0
  const side = b.fries > 0 || b.rings > 0
  const drink = b.float > 0 || b.rb > 0
  const group = (b.burger || 0) + (b.coney || 0) + (b.chicken || 0) > 1
  const hot = period === 'Afternoon'
  const late = period === 'Dinner'
  const dine = channel === 'Dine-in'
  const delivery = channel === 'Delivery'
  if (chicken) outBuf[k++] = 1
  if (coney) outBuf[k++] = 2
  if (side) outBuf[k++] = 3
  if (drink) outBuf[k++] = 4
  if (group) outBuf[k++] = 5
  if (hot) outBuf[k++] = 6
  if (late) outBuf[k++] = 7
  if (dine) outBuf[k++] = 8
  if (delivery) outBuf[k++] = 9
  if (hot && group) outBuf[k++] = 10
  if (dine && side) outBuf[k++] = 11
  if (dine && hot) outBuf[k++] = 12
  if (delivery && group) outBuf[k++] = 13
  if (chicken && delivery) outBuf[k++] = 14
  return k
}

export const predict = (x, w) => {
  let s = 0
  for (let i = 0; i < x.length; i++) s += x[i] * w[i]
  return 1 / (1 + Math.exp(-s))
}

export const sigmoid = (z) => 1 / (1 + Math.exp(-z))
