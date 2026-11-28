import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { nextProgress } from './progress.ts'

describe('nextProgress', () => {
  it('never changes the total', () => {
    assert.equal(nextProgress({ total: 10, done: 3 }, 1).total, 10)
    assert.equal(nextProgress({ total: 10, done: 3 }, -1).total, 10)
    assert.equal(nextProgress({ total: 10, done: 10 }, 1).total, 10)
    assert.equal(nextProgress({ total: 0, done: 0 }, 1).total, 0)
  })

  it('adds or subtracts one per toggle', () => {
    assert.deepEqual(nextProgress({ total: 10, done: 3 }, 1), { total: 10, done: 4 })
    assert.deepEqual(nextProgress({ total: 10, done: 3 }, -1), { total: 10, done: 2 })
  })

  it('clamps done to [0, total]', () => {
    assert.deepEqual(nextProgress({ total: 10, done: 10 }, 1), { total: 10, done: 10 })
    assert.deepEqual(nextProgress({ total: 10, done: 0 }, -1), { total: 10, done: 0 })
    assert.deepEqual(nextProgress({ total: 3, done: 7 }, 0), { total: 3, done: 3 })
    assert.deepEqual(nextProgress({ total: 3, done: -2 }, 0), { total: 3, done: 0 })
    assert.deepEqual(nextProgress({ total: 0, done: 0 }, 1), { total: 0, done: 0 })
  })

  it('leaves the state alone with delta 0', () => {
    assert.deepEqual(nextProgress({ total: 10, done: 3 }, 0), { total: 10, done: 3 })
  })

  it('tolerates missing or invalid attributes (NaN)', () => {
    assert.deepEqual(nextProgress({ total: Number(undefined), done: Number('') }, 1), { total: 0, done: 0 })
    assert.deepEqual(nextProgress({ total: 5, done: Number('x') }, 1), { total: 5, done: 1 })
  })

  it('returns to the initial state after checking and unchecking with the filter on and off', () => {
    // Lista de 10 con 3 palomeados. Con "Ocultar comprados" la página solo muestra 7 artículos,
    // pero el contador parte de los atributos del servidor (estado completo), no del DOM.
    let start = { total: 10, done: 3 }
    let state = start
    // Filtro activado: se palomean dos de los visibles (y desaparecerían al recargar).
    state = nextProgress(state, 1)
    assert.deepEqual(state, { total: 10, done: 4 }) // antes del arreglo: 0/9
    state = nextProgress(state, 1)
    assert.deepEqual(state, { total: 10, done: 5 })
    // Se despaloma uno antes de recargar.
    state = nextProgress(state, -1)
    assert.deepEqual(state, { total: 10, done: 4 })
    // Filtro desactivado: se despalomean el que quedaba y los 3 originales.
    for (let i = 0; i < 4; i++) state = nextProgress(state, -1)
    assert.deepEqual(state, { total: 10, done: 0 })
    // Y se vuelven a palomear los 3 originales.
    for (let i = 0; i < 3; i++) state = nextProgress(state, 1)
    assert.deepEqual(state, start)
  })
})
