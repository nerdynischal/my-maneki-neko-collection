import { useState } from 'react'
import type { Product, ProductImage } from '../types'
import { CarouselIndicators } from './CarouselIndicators'

type ProductCardProps = {
  isOwned: boolean
  isNextToBuy: boolean
  onNextToBuyToggle: (productId: number) => void
  onOwnedToggle: (productId: number) => void
  product: Product
  onReadMore: (product: Product) => void
}

export function ProductCard({
  isOwned,
  isNextToBuy,
  onNextToBuyToggle,
  onOwnedToggle,
  product,
  onReadMore,
}: ProductCardProps) {
  const slides = [product.image, ...product.readMoreImages].filter(
    (image): image is ProductImage => Boolean(image),
  )
  const [activeSlide, setActiveSlide] = useState(0)
  const hasMultipleSlides = slides.length > 1

  return (
    <article
      className="product"
      style={{ viewTransitionName: `product-${product.id}` }}
    >
      <div className="product-carousel">
        {slides.length > 0 ? (
          <div
            className="carousel-track"
            style={{ transform: `translateX(-${activeSlide * 100}%)` }}
          >
            {slides.map((image, index) => (
              <div
                className="product-image"
                aria-hidden={activeSlide !== index}
                key={`${product.id}-${image.src}`}
              >
                <img
                  src={image.src}
                  width={image.width}
                  height={image.height}
                  alt={image.alt}
                  loading="lazy"
                />
              </div>
            ))}
          </div>
        ) : (
          <span className="product-image">No image</span>
        )}

        {hasMultipleSlides ? (
          <CarouselIndicators
            activeIndex={activeSlide}
            count={slides.length}
            onSelect={setActiveSlide}
            title={product.title}
          />
        ) : null}
      </div>
      <div className="product-details">
        <h2>{product.title}</h2>
        <div
          aria-label={`Collection status for ${product.title}`}
          className="status-actions"
          role="group"
        >
          <button
            aria-pressed={isOwned}
            className="status-action"
            data-status="owned"
            onClick={() => onOwnedToggle(product.id)}
            type="button"
          >
            <span aria-hidden="true">{isOwned ? '✓' : '○'}</span>
            Owned
          </button>
          <button
            aria-pressed={isNextToBuy}
            className="status-action"
            data-status="next"
            onClick={() => onNextToBuyToggle(product.id)}
            type="button"
          >
            <span aria-hidden="true">{isNextToBuy ? '★' : '☆'}</span>
            Buy next
          </button>
        </div>
        <button
          className="read-more"
          onClick={() => onReadMore(product)}
          type="button"
        >
          Read more
        </button>
      </div>
    </article>
  )
}
