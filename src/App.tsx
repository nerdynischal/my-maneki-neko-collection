import { useEffect, useMemo, useState } from 'react'
import { DescriptionModal } from './components/DescriptionModal'
import { ProductCard } from './components/ProductCard'
import catalog from './data/products.json'
import { getFillerCount, GRID_COLUMN_COUNTS } from './lib/grid'
import {
  loadOwnedProductIds,
  runWithViewTransition,
  storeOwnedProductIds,
  toggleProductId,
} from './lib/ownedProducts'
import type { Catalog, Product } from './types'
import './App.css'

const data = catalog as Catalog

function App() {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [ownedProductIds, setOwnedProductIds] = useState<Set<number>>(
    () => loadOwnedProductIds(),
  )

  const sortedProducts = useMemo(
    () =>
      [...data.products].sort((firstProduct, secondProduct) => {
        const firstOwned = ownedProductIds.has(firstProduct.id)
        const secondOwned = ownedProductIds.has(secondProduct.id)

        if (firstOwned === secondOwned) {
          return 0
        }

        return firstOwned ? -1 : 1
      }),
    [ownedProductIds],
  )

  useEffect(() => {
    storeOwnedProductIds(ownedProductIds)
  }, [ownedProductIds])

  function toggleOwnedProduct(productId: number) {
    runWithViewTransition(() => {
      setOwnedProductIds((currentIds) => toggleProductId(currentIds, productId))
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
              <sup className="owned-count">
                ({ownedProductIds.size}/{data.products.length})
              </sup>
            </h1>
          </div>
        </header>

        <section className="catalog" aria-label="Cat figures">
          {sortedProducts.map((product) => (
            <ProductCard
              isOwned={ownedProductIds.has(product.id)}
              key={product.id}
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
