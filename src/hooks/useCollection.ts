import { useCallback, useEffect, useRef, useState } from 'react'
import {
  emptyCollection,
  toggleCollectionProduct,
  reconcileCollection,
  type CollectionState,
} from '../lib/collection'
import {
  COLLECTION_STORAGE_KEY,
  LEGACY_STORAGE_KEYS,
  loadCollection,
  storeCollection,
} from '../lib/collectionStorage'

type CatalogEntry = { id: number; previousIds?: number[] }
type Status = 'owned' | 'next' | 'none'
const READ_ERROR =
  'Your saved collection could not be read. You can still use the catalog.'
const WRITE_ERROR =
  'Changes are only saved in this tab. Browser storage is unavailable. Keep this tab open and retry saving.'

function readSavedCollection(products: CatalogEntry[]) {
  try {
    return {
      collection: reconcileCollection(loadCollection(), products),
      error: '',
      dirty: false,
    }
  } catch {
    return { collection: emptyCollection(), error: READ_ERROR, dirty: false }
  }
}

function getStatus(collection: CollectionState, id: number): Status {
  return collection.ownedProductIds.has(id)
    ? 'owned'
    : collection.nextToBuyProductIds.has(id)
      ? 'next'
      : 'none'
}

function applyChanges(
  collection: CollectionState,
  changes: Map<number, Status>,
) {
  for (const [id, status] of changes) {
    collection.ownedProductIds.delete(id)
    collection.nextToBuyProductIds.delete(id)
    if (status === 'owned') collection.ownedProductIds.add(id)
    if (status === 'next') collection.nextToBuyProductIds.add(id)
  }
  return collection
}

export function useCollection(products: CatalogEntry[]) {
  const [state, setState] = useState(() => readSavedCollection(products))
  const current = useRef(state)
  const pendingChanges = useRef(new Map<number, Status>())

  const publish = useCallback((next: typeof state) => {
    current.current = next
    setState(next)
  }, [])

  const persist = useCallback(
    (fallback: CollectionState) => {
      let collection = fallback
      let error = ''
      try {
        // Read first: preserve unreadable snapshots and rebase this tab's edits
        // onto changes saved by another tab, including after a quota failure.
        collection = applyChanges(
          reconcileCollection(loadCollection(), products),
          pendingChanges.current,
        )
        storeCollection(collection)
        pendingChanges.current.clear()
      } catch {
        error = WRITE_ERROR
      }
      publish({ collection, error, dirty: Boolean(error) })
      return !error
    },
    [products, publish],
  )

  const toggle = useCallback(
    (id: number, status: 'owned' | 'next') => {
      let before = current.current.collection
      try {
        before = applyChanges(
          reconcileCollection(loadCollection(), products),
          pendingChanges.current,
        )
      } catch {
        // Keep unsaved work while storage cannot be read.
      }
      const after = toggleCollectionProduct(before, id, status)
      pendingChanges.current.set(id, getStatus(after, id))
      return persist(after)
    },
    [persist, products],
  )

  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      try {
        if (event.storageArea !== window.localStorage) return
      } catch {
        return
      }
      if (
        event.key !== null &&
        event.key !== COLLECTION_STORAGE_KEY &&
        !LEGACY_STORAGE_KEYS.some((key) => key === event.key)
      )
        return
      if (current.current.dirty) return
      publish(readSavedCollection(products))
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [products, publish])

  return {
    collection: state.collection,
    storageError: state.error,
    toggle,
    retrySave: () => {
      if (current.current.dirty) return persist(current.current.collection)
      const next = readSavedCollection(products)
      publish(next)
      return !next.error
    },
  }
}
