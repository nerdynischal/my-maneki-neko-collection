import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  buildCatalog,
  fetchPage,
  fetchSourceProducts,
  isCatFigure,
  mapProduct,
  preferNormalSize,
  validateSourceProducts,
  writeOutputs,
} from '../scripts/import-products.mjs'

function product(overrides = {}) {
  return {
    id: 1,
    title: 'Lucky Cat White',
    handle: 'white',
    product_type: 'Lucky Cat',
    tags: ['Maneki Neko'],
    body_html: '<p>A lucky cat.</p>',
    variants: [{ sku: 'white' }],
    images: [
      { src: 'https://example.com/white.jpg', width: 1200, height: 1200 },
    ],
    ...overrides,
  }
}

test('rejects missing, empty, malformed, and duplicate source data before generating outputs', () => {
  for (const value of [
    {},
    { products: [] },
    { products: [{}] },
    { products: [product(), product()] },
  ]) {
    assert.throws(() => validateSourceProducts(value))
  }
  assert.throws(() =>
    buildCatalog([product({ product_type: 'Mug', tags: [] })]),
  )
  assert.throws(() => buildCatalog([product({ images: [] })]))
})

test('normal figure is preferred over mini/solar; excluded merchandise is not imported', () => {
  const mini = product({ id: 2, title: 'Lucky Cat Mini White “Mei”' })
  const solar = product({ id: 3, title: 'Lucky Cat Solar White' })
  assert.deepEqual(
    preferNormalSize([mini, solar, product()]).map((p) => p.id),
    [1],
  )
  assert.equal(isCatFigure(product({ title: 'Lucky Cat Money Box' })), false)
  assert.equal(
    isCatFigure(product({ title: 'Lucky Mug', product_type: 'Lucky Mug' })),
    false,
  )
  assert.equal(
    isCatFigure(product({ tags: 'Maneki Neko, white', product_type: '' })),
    true,
  )
  assert.equal(mapProduct(product({ body_html: null })).description, '')
})

test('any removed ID requires explicit review even when overall counts increase', () => {
  const previous = { products: [product({ id: 99, title: 'Old figure' })] }
  assert.throws(
    () =>
      buildCatalog(
        [product(), product({ id: 2, title: 'Lucky Cat Green' })],
        previous,
      ),
    /remove 1/,
  )
  const result = buildCatalog([product()], previous, { allowRemovals: true })
  assert.equal(result.removed[0].id, 99)
})

test('rate limits retry within bounds and requests have a timeout signal', async () => {
  let calls = 0
  const sleeps = []
  const result = await fetchPage('https://example.com', {
    fetchImpl: async (_url, options) => {
      assert.ok(options.signal instanceof AbortSignal)
      if (++calls < 3)
        return {
          ok: false,
          status: 429,
          headers: new Headers({ 'retry-after': '0' }),
        }
      return { ok: true, json: async () => ({ products: [product()] }) }
    },
    sleep: async (ms) => sleeps.push(ms),
  })
  assert.equal(result.products.length, 1)
  assert.equal(calls, 3)
  assert.deepEqual(sleeps, [0, 0])
  await assert.rejects(
    fetchPage('https://example.com', {
      fetchImpl: async () => ({
        ok: false,
        status: 429,
        headers: new Headers({ 'retry-after': '3600' }),
      }),
    }),
    /rate limited/,
  )
})

test('pagination fetches beyond 250 items and refuses repeated pages', async () => {
  const batch = Array.from({ length: 250 }, (_, i) => product({ id: i + 1 }))
  const seenPages = []
  const result = await fetchSourceProducts({
    fetchImpl: async (url) => {
      const page = new URL(url).searchParams.get('page')
      seenPages.push(page)
      return {
        ok: true,
        json: async () => ({
          products: page === '1' ? batch : [product({ id: 251 })],
        }),
      }
    },
  })
  assert.equal(result.length, 251)
  assert.deepEqual(seenPages, ['1', '2'])
  await assert.rejects(
    fetchSourceProducts({
      fetchImpl: async () => ({
        ok: true,
        json: async () => ({ products: batch }),
      }),
    }),
    /repeated a page/,
  )
})

test('stages both outputs before replacements; a staging failure leaves originals intact', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'maneki-import-'))
  try {
    const outputPath = join(dir, 'products.json')
    const rejectsPath = join(dir, 'rejects.json')
    await writeFile(outputPath, 'original catalog')
    await writeFile(rejectsPath, 'original rejects')
    await assert.rejects(
      writeOutputs({ products: [1] }, [], {
        outputPath,
        rejectsPath: join(dir, 'missing', 'rejects.json'),
      }),
    )
    assert.equal(await readFile(outputPath, 'utf8'), 'original catalog')
    assert.equal(await readFile(rejectsPath, 'utf8'), 'original rejects')
    assert.deepEqual((await readdir(dir)).sort(), [
      'products.json',
      'rejects.json',
    ])
    await writeOutputs({ products: [1] }, [], { outputPath, rejectsPath })
    assert.deepEqual(JSON.parse(await readFile(outputPath, 'utf8')), {
      products: [1],
    })
    assert.deepEqual(JSON.parse(await readFile(rejectsPath, 'utf8')), [])
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('replacement IDs and preferred size changes keep prior aliases across future imports', () => {
  const previous = {
    products: [
      {
        ...mapProduct(product({ id: 5, title: 'Lucky Cat Mini White' })),
        previousIds: [4],
      },
    ],
  }
  const result = buildCatalog([product()], previous, { allowRemovals: true })
  assert.deepEqual(result.catalog.products[0].previousIds, [5, 4])
  const again = buildCatalog([product()], result.catalog)
  assert.deepEqual(again.catalog.products[0].previousIds, [5, 4])
})
