import { flushSync } from 'react-dom'

const OWNED_PRODUCTS_STORAGE_KEY = 'maneki-neko-owned-products'

type DocumentWithViewTransitions = Document & {
  startViewTransition?: (callback: () => void) => void
}

export function loadOwnedProductIds() {
  try {
    const storedValue = window.localStorage.getItem(OWNED_PRODUCTS_STORAGE_KEY)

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

export function storeOwnedProductIds(productIds: Set<number>) {
  window.localStorage.setItem(
    OWNED_PRODUCTS_STORAGE_KEY,
    JSON.stringify([...productIds]),
  )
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
