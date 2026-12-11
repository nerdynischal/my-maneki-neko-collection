import assert from 'node:assert/strict'
import test from 'node:test'
import {
  countCatalogProducts,
  emptyCollection,
  parseCollection,
  reconcileCollection,
  serializeCollection,
  toggleCollectionProduct,
} from '../src/lib/collection.ts'
import {
  COLLECTION_STORAGE_KEY,
  loadCollection,
  storeCollection,
} from '../src/lib/collectionStorage.ts'

function storage(initial = {}) {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    data,
  }
}

test('legacy migration preserves historical IDs and makes statuses exclusive without writing on read', () => {
  const saved = storage({
    'maneki-neko-owned-products': '[1,999,"bad",-1,1.5]',
    'maneki-neko-next-to-buy-products': '[1,2]',
  })
  const collection = loadCollection(saved)
  assert.deepEqual([...collection.ownedProductIds], [1, 999])
  assert.deepEqual([...collection.nextToBuyProductIds], [2])
  assert.equal(
    countCatalogProducts(collection.ownedProductIds, new Set([1, 2])),
    1,
  )
  assert.equal(saved.data.has(COLLECTION_STORAGE_KEY), false)
})

test('toggling switches statuses, toggles off, and leaves previous state intact', () => {
  const old = {
    ownedProductIds: new Set([1]),
    nextToBuyProductIds: new Set([2]),
  }
  const next = toggleCollectionProduct(old, 1, 'next')
  assert.equal(next.ownedProductIds.has(1), false)
  assert.deepEqual([...next.nextToBuyProductIds], [2, 1])
  assert.equal(old.ownedProductIds.has(1), true)
  const off = toggleCollectionProduct(next, 1, 'next')
  assert.equal(off.nextToBuyProductIds.has(1), false)
})

test('snapshot roundtrip preserves IDs and normalizes conflicting statuses', () => {
  const parsed = parseCollection({
    version: 1,
    ownedProductIds: [1, 999],
    nextToBuyProductIds: [1, 2],
  })
  assert.deepEqual([...parsed.nextToBuyProductIds], [2])
  assert.deepEqual(
    parseCollection(JSON.parse(serializeCollection(parsed))),
    parsed,
  )
})

test('rejects unsupported or invalid snapshots and corrupt saved state', () => {
  for (const value of [
    null,
    {},
    { version: 2, ownedProductIds: [], nextToBuyProductIds: [] },
    { version: 1, ownedProductIds: [-1], nextToBuyProductIds: [] },
    { version: 1, ownedProductIds: ['1'], nextToBuyProductIds: [] },
  ])
    assert.throws(() => parseCollection(value))
  assert.throws(() =>
    loadCollection(storage({ [COLLECTION_STORAGE_KEY]: '{bad' })),
  )
})

test('both statuses are stored with one write; failure leaves the prior snapshot intact', () => {
  const saved = storage()
  const collection = toggleCollectionProduct(emptyCollection(), 1, 'owned')
  storeCollection(collection, saved)
  assert.deepEqual(loadCollection(saved), collection)
  const before = saved.data.get(COLLECTION_STORAGE_KEY)
  assert.throws(() =>
    storeCollection(emptyCollection(), {
      setItem() {
        throw new Error('QuotaExceededError')
      },
    }),
  )
  assert.equal(saved.data.get(COLLECTION_STORAGE_KEY), before)
})

test('replaced source IDs migrate to the current logical figure without losing historical IDs', () => {
  const current = reconcileCollection(
    {
      ownedProductIds: new Set([11, 999]),
      nextToBuyProductIds: new Set([1, 2]),
    },
    [{ id: 1, previousIds: [11] }, { id: 2 }],
  )
  assert.deepEqual([...current.ownedProductIds], [1, 999])
  assert.deepEqual([...current.nextToBuyProductIds], [2])
})
