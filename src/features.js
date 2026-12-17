export function features({ basket: b, period, channel }) {
  return [
    1,
    +!!b.chicken,
    +!!b.coney,
    +!!(b.fries || b.rings),
    +!!(b.float || b.rb),
    +((b.burger || 0) + (b.coney || 0) + (b.chicken || 0) > 1),
    +(period === 'Afternoon'),
    +(period === 'Dinner'),
    +(channel === 'Dine-in'),
    +(channel === 'Delivery'),
  ]
}
export const predict = (x, w) => 1 / (1 + Math.exp(-x.reduce((s, v, i) => s + v * w[i], 0)))
