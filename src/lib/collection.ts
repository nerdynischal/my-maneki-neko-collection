export type CollectionState = {
  ownedProductIds: Set<number>
  nextToBuyProductIds: Set<number>
}

export function emptyCollection(): CollectionState {
  return { ownedProductIds: new Set(), nextToBuyProductIds: new Set() }
}

export function isProductId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

export function normalizeCollection(
  collection: CollectionState,
): CollectionState {
  const ownedProductIds = new Set(collection.ownedProductIds)
  const nextToBuyProductIds = new Set(
    [...collection.nextToBuyProductIds].filter(
      (id) => !ownedProductIds.has(id),
    ),
  )
  return { ownedProductIds, nextToBuyProductIds }
}

export function parseCollection(value: unknown): CollectionState {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('version' in value) ||
    value.version !== 1 ||
    !('ownedProductIds' in value) ||
    !Array.isArray(value.ownedProductIds) ||
    !('nextToBuyProductIds' in value) ||
    !Array.isArray(value.nextToBuyProductIds) ||
    !value.ownedProductIds.every(isProductId) ||
    !value.nextToBuyProductIds.every(isProductId)
  ) {
    throw new Error('Invalid saved Maneki Neko collection (version 1).')
  }
  return normalizeCollection({
    ownedProductIds: new Set(value.ownedProductIds),
    nextToBuyProductIds: new Set(value.nextToBuyProductIds),
  })
}

export function serializeCollection(collection: CollectionState) {
  const normalized = normalizeCollection(collection)
  return JSON.stringify(
    {
      version: 1,
      ownedProductIds: [...normalized.ownedProductIds],
      nextToBuyProductIds: [...normalized.nextToBuyProductIds],
    },
    null,
    2,
  )
}

export function toggleCollectionProduct(
  collection: CollectionState,
  productId: number,
  status: 'owned' | 'next',
): CollectionState {
  const next = normalizeCollection(collection)
  const selected =
    status === 'owned' ? next.ownedProductIds : next.nextToBuyProductIds
  const other =
    status === 'owned' ? next.nextToBuyProductIds : next.ownedProductIds
  if (selected.has(productId)) selected.delete(productId)
  else {
    selected.add(productId)
    other.delete(productId)
  }
  return next
}

export function reconcileCollection(
  collection: CollectionState,
  products: { id: number; previousIds?: number[] }[],
): CollectionState {
  const aliases = new Map(
    products.flatMap((product) =>
      (product.previousIds ?? []).map((id) => [id, product.id] as const),
    ),
  )
  return normalizeCollection({
    ownedProductIds: new Set(
      [...collection.ownedProductIds].map((id) => aliases.get(id) ?? id),
    ),
    nextToBuyProductIds: new Set(
      [...collection.nextToBuyProductIds].map((id) => aliases.get(id) ?? id),
    ),
  })
}

export function countCatalogProducts(
  productIds: Set<number>,
  catalogIds: Set<number>,
) {
  return [...productIds].filter((id) => catalogIds.has(id)).length
}
