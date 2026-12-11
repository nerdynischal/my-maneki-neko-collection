import {
  isProductId,
  normalizeCollection,
  parseCollection,
  serializeCollection,
  type CollectionState,
} from './collection.ts'

export const COLLECTION_STORAGE_KEY = 'maneki-neko-collection'
export const LEGACY_STORAGE_KEYS = [
  'maneki-neko-owned-products',
  'maneki-neko-next-to-buy-products',
] as const

export function loadCollection(
  storage: Pick<Storage, 'getItem'> = window.localStorage,
) {
  const stored = storage.getItem(COLLECTION_STORAGE_KEY)
  if (stored !== null) return parseCollection(JSON.parse(stored))

  const sets = LEGACY_STORAGE_KEYS.map((key) => {
    const value: unknown = JSON.parse(storage.getItem(key) ?? '[]')
    if (!Array.isArray(value)) throw new Error('Invalid saved collection.')
    return new Set(value.filter(isProductId))
  })
  return normalizeCollection({
    ownedProductIds: sets[0]!,
    nextToBuyProductIds: sets[1]!,
  })
}

export function storeCollection(
  collection: CollectionState,
  storage: Pick<Storage, 'setItem'> = window.localStorage,
) {
  // One write keeps both statuses consistent, including when quota is exhausted.
  storage.setItem(COLLECTION_STORAGE_KEY, serializeCollection(collection))
}
