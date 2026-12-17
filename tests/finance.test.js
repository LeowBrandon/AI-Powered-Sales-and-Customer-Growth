import test from 'node:test'
import assert from 'node:assert/strict'
import { assumptions, project, pilot } from '../src/finance.js'

test('first operating year includes pilot spend and support, with no double counting of coverage', () => {
  const r = project(assumptions)
  assert.equal(r.volume, 210000)
  assert.equal(r.units, 10500)
  assert.equal(r.revenue, 756000)
  assert.equal(r.cost, 132000)
  assert.equal(r.net, 321600)
  assert.equal(r.payback.toFixed(2), '1.89')
  assert.equal(r.breakEven.toFixed(2), '1.46')
  assert.equal(r.roi, 321600 / 132000)
  assert.ok(Math.abs(project({ ...assumptions, lift: r.breakEven }).net) < 0.005)
})
test('proposal downside cases and negative lift', () => {
  for (const [orders, lift, margin, net] of [
    [150, 2, 2.4, -80160],
    [350, 1, 3.6, -41280],
    [350, 3, 2.4, 49440],
    [150, 5, 3.6, 62400],
    [350, -1, 3.6, -222720],
  ]) {
    const r = project({ ...assumptions, orders, lift, margin })
    assert.equal(r.net, net)
    if (r.cash <= 0) assert.equal(r.payback, null)
  }
})
test('pilot has distinct enrolment, variance and cost hurdles', () => {
  const p = pilot(assumptions)
  assert.equal(p.available, 56000)
  assert.equal(p.hurdle.toFixed(4), '0.0524')
  assert.ok(p.target > 34600 && p.target < 34700)
  assert.equal(pilot(assumptions, { daily: 150 }).available, 33600)
  assert.ok(pilot(assumptions, { design: 2 }).target > p.available)
  assert.equal(pilot({ ...assumptions, lift: 1 }).target, null)
})
