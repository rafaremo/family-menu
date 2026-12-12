import * as assert from 'remix/assert'
import { beforeEach, describe, it } from 'remix/test'

import { seedCatalogs } from '../services/catalog-seed.ts'
import { getList } from '../services/shopping.ts'
import { createUser, login, request, resetDb } from '../../test/helpers.ts'

const MEMBER = { email: 'mon@test.local', password: 'member-secreto-1', name: 'Mon Miembro', role: 'member' as const }
let cookie = ''

describe('dashboard: contador de la lista', () => {
  beforeEach(async () => {
    await resetDb()
    await seedCatalogs()
    await createUser(MEMBER)
    cookie = await login(MEMBER.email, MEMBER.password)
  })

  it('publishes the real totals even when checked items are hidden', async () => {
    let created = await request('/listas', { cookie, form: { name: 'Súper del sábado' } })
    assert.equal(created.status, 303)
    let listUrl = created.headers.get('Location')!.split('?')[0]!
    let listId = Number(listUrl.split('/').pop())
    for (let label of ['Arroz', 'Frijol', 'Tortillas', 'Leche', 'Huevo']) {
      assert.equal((await request(`${listUrl}/articulos`, { cookie, form: { label } })).status, 303)
    }
    let items = (await getList(listId)).items
    for (let label of ['Arroz', 'Leche']) {
      let item = items.find((i) => i.label === label)!
      let checked = await request(`${listUrl}/articulos/${item.id}/marcar`, {
        cookie,
        form: { checked: '1' },
        headers: { 'X-Requested-With': 'fetch' },
      })
      assert.equal(checked.status, 204)
    }

    let all = await (await request(listUrl, { cookie })).text()
    assert.match(all, /data-progress data-total="5" data-done="2"/)
    assert.match(all, /<span data-done>2<\/span>\/5/)
    assert.match(all, /Arroz<\/span>/)

    // Con el filtro, los palomeados no están en el DOM, pero el contador sigue siendo el de la lista completa.
    let hidden = await (await request(`${listUrl}?ocultar=1`, { cookie })).text()
    assert.doesNotMatch(hidden, /Arroz<\/span>/)
    assert.doesNotMatch(hidden, /Leche<\/span>/)
    assert.match(hidden, /Frijol<\/span>/)
    assert.equal(hidden.match(/data-item/g)?.length, 3)
    assert.match(hidden, /data-total="5"/)
    assert.match(hidden, /data-done="2"/)
    assert.match(hidden, /<progress max="5" value="2"/)
  })

  it('publishes zeros for an empty list', async () => {
    let created = await request('/listas', { cookie, form: { name: 'Vacía' } })
    let listUrl = created.headers.get('Location')!.split('?')[0]!
    let page = await (await request(`${listUrl}?ocultar=1`, { cookie })).text()
    assert.match(page, /data-total="0" data-done="0"/)
    assert.match(page, /La lista está vacía/)
  })

  it('shows unit prices and totals, and edits the price from the page', async () => {
    let created = await request('/listas', { cookie, form: { name: 'Costco' } })
    let listUrl = created.headers.get('Location')!.split('?')[0]!
    let listId = Number(listUrl.split('/').pop())

    // Precio al agregar a mano: 2 paquetes × $139.
    let added = await request(`${listUrl}/articulos`, { cookie, form: { label: 'Mandarinas', quantity: '2', unit: 'paquete', unitPrice: '139' } })
    assert.equal(added.status, 303)
    let [item] = (await getList(listId)).items
    assert.equal(item!.unitPrice, 139)

    let page = await (await request(listUrl, { cookie })).text()
    assert.match(page, /\$139\.00 c\/u = \$278\.00/)
    assert.match(page, /Total con precio: <strong>\$278\.00<\/strong>/)

    // Corregir el precio del renglón ya creado.
    let updated = await request(`${listUrl}/articulos/${item!.id}`, { cookie, form: { unitPrice: '150.50' } })
    assert.equal(updated.status, 303)
    page = await (await request(listUrl, { cookie })).text()
    assert.match(page, /\$150\.50 c\/u = \$301\.00/)
    assert.match(page, /Total con precio: <strong>\$301\.00<\/strong>/)

    // Vaciar el campo quita el precio (y el total desaparece).
    let cleared = await request(`${listUrl}/articulos/${item!.id}`, { cookie, form: { unitPrice: '' } })
    assert.equal(cleared.status, 303)
    assert.equal((await getList(listId)).items[0]!.unitPrice, null)
    page = await (await request(listUrl, { cookie })).text()
    assert.doesNotMatch(page, /Total con precio/)
  })
})
