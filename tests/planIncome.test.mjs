import {test} from 'node:test'
import assert from 'node:assert/strict'
import {manualPlanIncome} from '../src/planIncome.js'

test('у план ідуть лише ручні доходи «Туристичні групи»', () => {
  const tx = [
    { id: 1, date: '2026-11-29', type: 'income', category: 'tourism', amount: 12000 },
    { id: 2, date: '2026-11-27', type: 'income', category: 'subscription', amount: 5000 },
    { id: 3, date: '2026-11-29', type: 'expense', category: 'tour_costs', amount: 3000 },
    { id: 4, date: '', type: 'income', category: 'tourism', amount: 100 },
    { id: 5, date: '2026-11-28', type: 'income', category: 'tourism', amount: 0 },
  ]
  const out = manualPlanIncome(tx)
  assert.equal(out.length, 1)
  assert.deepEqual(out[0], { id: 'manual-1', date: '2026-11-29T12:00:00', amount: 12000, type: 'income', manual: true })
})

test('дата без часу лишається в тому самому дні за місцевим часом', () => {
  const [t] = manualPlanIncome([{ id: 1, date: '2026-11-29', type: 'income', category: 'tourism', amount: '700' }])
  const d = new Date(t.date)
  assert.equal(d.getDate(), 29)
  assert.equal(t.amount, 700)
})

test('порожні дані не ламають план', () => {
  assert.deepEqual(manualPlanIncome(undefined), [])
  assert.deepEqual(manualPlanIncome(null), [])
})
