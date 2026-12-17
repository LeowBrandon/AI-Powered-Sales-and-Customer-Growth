// Illustrative Malaysian ringgit and incremental preparation times, not POS data.
export const items = [
  ['burger', 'Mozza Burger', 'Mains', 16.9, 8, 120],
  ['coney', 'Beef Coney', 'Mains', 11.9, 6, 60],
  ['chicken', 'Golden Aroma Chicken', 'Mains', 15.9, 7, 180],
  ['fries', 'Curly Fries', 'Sides', 6.9, 3.8, 45],
  ['rings', 'Onion Rings', 'Sides', 6.5, 3.3, 60],
  ['float', 'RB Float', 'Drinks', 7.9, 4.7, 25],
  ['waffle', 'Ice Cream Waffle', 'Desserts', 9.9, 5.1, 120],
  ['rb', 'A&W RB', 'Drinks', 5.5, 3.4, 15],
  ['cone', 'Vanilla Cone', 'Desserts', 3.5, 2, 20],
].map(([id, name, category, price, margin, seconds], index) => ({
  id,
  name,
  category,
  price,
  margin,
  seconds,
  index,
}))
export const byId = Object.fromEntries(items.map((i) => [i.id, i]))
export const extras = items.filter((i) => i.category !== 'Mains')
export const quantity = (b) => Object.values(b).reduce((s, n) => s + n, 0)
export const total = (b) => Object.entries(b).reduce((s, [id, n]) => s + n * byId[id].price, 0)
export const defaultContext = {
  basket: { burger: 1, fries: 1 },
  period: 'Lunch',
  channel: 'Dine-in',
  budget: 10,
  out: [],
  busy: false,
  optOut: false,
}
