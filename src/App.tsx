import { useEffect, useMemo, useState } from 'react'
import { DescriptionModal } from './components/DescriptionModal'
import { ProductCard } from './components/ProductCard'
import catalog from './data/products.json'
import { getFillerCount, GRID_COLUMN_COUNTS } from './lib/grid'
import {
  loadNextToBuyProductIds,
  loadOwnedProductIds,
  runWithViewTransition,
  storeNextToBuyProductIds,
  storeOwnedProductIds,
  toggleProductId,
} from './lib/ownedProducts'
import type { Catalog, Product } from './types'
import './App.css'

const data = catalog as Catalog

type CollectionState = {
  ownedProductIds: Set<number>
  nextToBuyProductIds: Set<number>
}

function loadCollectionState(): CollectionState {
  const ownedProductIds = loadOwnedProductIds()
  const nextToBuyProductIds = loadNextToBuyProductIds()

  ownedProductIds.forEach((productId) => {
    nextToBuyProductIds.delete(productId)
  })

  return { ownedProductIds, nextToBuyProductIds }
}

function App() {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [collection, setCollection] =
    useState<CollectionState>(loadCollectionState)
  const { nextToBuyProductIds, ownedProductIds } = collection

  const sortedProducts = useMemo(
    () =>
      [...data.products].sort((firstProduct, secondProduct) => {
        const getSortRank = (product: Product) => {
          if (ownedProductIds.has(product.id)) {
            return 0
          }

          if (nextToBuyProductIds.has(product.id)) {
            return 1
          }

          return 2
        }

        return getSortRank(firstProduct) - getSortRank(secondProduct)
      }),
    [nextToBuyProductIds, ownedProductIds],
  )

  useEffect(() => {
    storeOwnedProductIds(ownedProductIds)
    storeNextToBuyProductIds(nextToBuyProductIds)
  }, [nextToBuyProductIds, ownedProductIds])

  function toggleOwnedProduct(productId: number) {
    runWithViewTransition(() => {
      setCollection((currentCollection) => {
        const ownedProductIds = toggleProductId(
          currentCollection.ownedProductIds,
          productId,
        )
        const nextToBuyProductIds = new Set(
          currentCollection.nextToBuyProductIds,
        )

        if (ownedProductIds.has(productId)) {
          nextToBuyProductIds.delete(productId)
        }

        return { nextToBuyProductIds, ownedProductIds }
      })
    })
  }

  function toggleNextToBuyProduct(productId: number) {
    runWithViewTransition(() => {
      setCollection((currentCollection) => {
        const nextToBuyProductIds = toggleProductId(
          currentCollection.nextToBuyProductIds,
          productId,
        )
        const ownedProductIds = new Set(currentCollection.ownedProductIds)

        if (nextToBuyProductIds.has(productId)) {
          ownedProductIds.delete(productId)
        }

        return { nextToBuyProductIds, ownedProductIds }
      })
    })
  }

  return (
    <>
      <main className="page">
        <header className="page-header">
          <div>
            <p className="eyebrow">Donkey Products</p>
            <h1>
              Maneki Neko Catalog
            </h1>
            <p className="collection-summary" aria-live="polite">
              <span>
                <strong>{ownedProductIds.size}</strong> owned
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong>{nextToBuyProductIds.size}</strong> next to buy
              </span>
              <span aria-hidden="true">·</span>
              <span>{data.products.length} total</span>
            </p>
          </div>
        </header>

        <section className="catalog" aria-label="Cat figures">
          {sortedProducts.map((product) => (
            <ProductCard
              isOwned={ownedProductIds.has(product.id)}
              isNextToBuy={nextToBuyProductIds.has(product.id)}
              key={product.id}
              onNextToBuyToggle={toggleNextToBuyProduct}
              onOwnedToggle={toggleOwnedProduct}
              onReadMore={setSelectedProduct}
              product={product}
            />
          ))}
          {GRID_COLUMN_COUNTS.flatMap((columnCount) =>
            Array.from(
              { length: getFillerCount(columnCount, data.products.length) },
              (_, index) => (
                <div
                  aria-hidden="true"
                  className={`grid-filler grid-filler-${columnCount}`}
                  key={`grid-filler-${columnCount}-${index}`}
                />
              ),
            ),
          )}
        </section>
      </main>
      {selectedProduct ? (
        <DescriptionModal
          onClose={() => setSelectedProduct(null)}
          product={selectedProduct}
        />
      ) : null}
    </>
  )
}

export default App
