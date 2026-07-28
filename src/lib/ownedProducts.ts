import { flushSync } from 'react-dom'

const OWNED_PRODUCTS_STORAGE_KEY = 'maneki-neko-owned-products'
const NEXT_TO_BUY_PRODUCTS_STORAGE_KEY = 'maneki-neko-next-to-buy-products'

type DocumentWithViewTransitions = Document & {
  startViewTransition?: (callback: () => void) => void
}

function loadProductIds(storageKey: string) {
  try {
    const storedValue = window.localStorage.getItem(storageKey)

    if (!storedValue) {
      return new Set<number>()
    }

    const parsedValue: unknown = JSON.parse(storedValue)

    if (!Array.isArray(parsedValue)) {
      return new Set<number>()
    }

    return new Set(
      parsedValue.filter((value): value is number => typeof value === 'number'),
    )
  } catch {
    return new Set<number>()
  }
}

function storeProductIds(storageKey: string, productIds: Set<number>) {
  window.localStorage.setItem(
    storageKey,
    JSON.stringify([...productIds]),
  )
}

export function loadOwnedProductIds() {
  return loadProductIds(OWNED_PRODUCTS_STORAGE_KEY)
}

export function loadNextToBuyProductIds() {
  return loadProductIds(NEXT_TO_BUY_PRODUCTS_STORAGE_KEY)
}

export function storeOwnedProductIds(productIds: Set<number>) {
  storeProductIds(OWNED_PRODUCTS_STORAGE_KEY, productIds)
}

export function storeNextToBuyProductIds(productIds: Set<number>) {
  storeProductIds(NEXT_TO_BUY_PRODUCTS_STORAGE_KEY, productIds)
}

export function toggleProductId(productIds: Set<number>, productId: number) {
  const nextIds = new Set(productIds)

  if (nextIds.has(productId)) {
    nextIds.delete(productId)
  } else {
    nextIds.add(productId)
  }

  return nextIds
}

export function runWithViewTransition(update: () => void) {
  const documentWithViewTransitions = document as DocumentWithViewTransitions

  if (!documentWithViewTransitions.startViewTransition) {
    update()
    return
  }

  documentWithViewTransitions.startViewTransition(() => {
    flushSync(update)
  })
}
