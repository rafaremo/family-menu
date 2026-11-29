import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { request } from '../../test/helpers.ts'
import { scriptEntry } from '../assets.ts'

describe('root controller', () => {
  it('GET /health reports database status', async () => {
    let response = await request('/health')
    let body = (await response.json()) as { ok: boolean; db: boolean }

    assert.equal(response.status, 200)
    assert.equal(body.db, true)
  })

  it('serves the stylesheet', async () => {
    let response = await request('/styles.css')
    assert.equal(response.status, 200)
  })

  it('serves the browser entry and the modules it imports', async () => {
    let progress = scriptEntry.preloads.find((p) => p.endsWith('/app/lib/progress.ts'))
    assert.ok(progress, 'enhance.ts importa app/lib/progress.ts')
    for (let href of [scriptEntry.href, progress]) {
      assert.equal((await request(href)).status, 200, href)
    }
  })
})
