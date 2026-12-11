import { useCallback, useMemo, useState } from 'react'
import { DescriptionModal } from './components/DescriptionModal'
import { ProductCard } from './components/ProductCard'
import catalog from './data/products.json'
import { useCollection } from './hooks/useCollection'
import { getFillerCount, GRID_COLUMN_COUNTS } from './lib/grid'
import { countCatalogProducts } from './lib/collection'
import { runWithViewTransition } from './lib/viewTransitions'
import type { Catalog, Product } from './types'
import './App.css'

const data: Catalog = catalog
const catalogIds = new Set(data.products.map((product) => product.id))

function App() {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const { collection, storageError, toggle, retrySave } = useCollection(
    data.products,
  )
  const { nextToBuyProductIds, ownedProductIds } = collection
  const closeDescription = useCallback(() => setSelectedProduct(null), [])
  const ownedCount = countCatalogProducts(ownedProductIds, catalogIds)
  const nextCount = countCatalogProducts(nextToBuyProductIds, catalogIds)
  const historicalCount =
    ownedProductIds.size + nextToBuyProductIds.size - ownedCount - nextCount

  const sortedProducts = useMemo(() => {
    const rank = (product: Product) =>
      ownedProductIds.has(product.id)
        ? 0
        : nextToBuyProductIds.has(product.id)
          ? 1
          : 2
    return [...data.products].sort(
      (first, second) => rank(first) - rank(second),
    )
  }, [ownedProductIds, nextToBuyProductIds])

  const toggleOwned = useCallback(
    (id: number) => {
      runWithViewTransition(() => toggle(id, 'owned'))
    },
    [toggle],
  )
  const toggleNext = useCallback(
    (id: number) => {
      runWithViewTransition(() => toggle(id, 'next'))
    },
    [toggle],
  )

  return (
    <>
      <a className="skip-link" href="#catalog">
        Skip to figures
      </a>
      <main className="page">
        <header className="page-header">
          <p className="eyebrow">Donkey Products</p>
          <h1>Maneki Neko Catalog</h1>
          <p className="collection-summary" aria-live="polite">
            <span>
              <strong>{ownedCount}</strong> owned
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong>{nextCount}</strong> next to buy
            </span>
            <span aria-hidden="true">·</span>
            <span>{data.products.length} total</span>
          </p>
          {historicalCount > 0 ? (
            <p className="catalog-note">
              {historicalCount} saved{' '}
              {historicalCount === 1 ? 'figure is' : 'figures are'} no longer in
              this catalog. Their status is kept in your saved collection.
            </p>
          ) : null}
          {storageError ? (
            <div className="feedback" role="alert">
              <p>{storageError}</p>
              <button className="tool-button" onClick={retrySave} type="button">
                Retry saving
              </button>
            </div>
          ) : null}
        </header>
        <section
          id="catalog"
          className="catalog"
          aria-label="Cat figures"
          tabIndex={-1}
        >
          {sortedProducts.map((product) => (
            <ProductCard
              isOwned={ownedProductIds.has(product.id)}
              isNextToBuy={nextToBuyProductIds.has(product.id)}
              key={product.id}
              onNextToBuyToggle={toggleNext}
              onOwnedToggle={toggleOwned}
              onReadMore={setSelectedProduct}
              product={product}
            />
          ))}
          {GRID_COLUMN_COUNTS.flatMap((columns) =>
            Array.from(
              { length: getFillerCount(columns, sortedProducts.length) },
              (_, index) => (
                <div
                  aria-hidden="true"
                  className={`grid-filler grid-filler-${columns}`}
                  key={`grid-filler-${columns}-${index}`}
                />
              ),
            ),
          )}
        </section>
        <footer className="page-footer">
          <p>Collection choices are saved in this browser.</p>
          <p>
            Catalog updated{' '}
            <time dateTime={data.generatedAt}>
              {new Date(data.generatedAt).toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                timeZone: 'UTC',
              })}
            </time>
            .
          </p>
        </footer>
      </main>
      {selectedProduct ? (
        <DescriptionModal
          onClose={closeDescription}
          product={selectedProduct}
        />
      ) : null}
    </>
  )
}

export default App
