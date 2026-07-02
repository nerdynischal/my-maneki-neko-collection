import { useState } from 'react'
import type { CSSProperties } from 'react'
import type { Product, ProductImage } from '../types'

type ProductCardProps = {
  isOwned: boolean
  onOwnedToggle: (productId: number) => void
  product: Product
  onReadMore: (product: Product) => void
}

export function ProductCard({
  isOwned,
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
      style={{ viewTransitionName: `product-${product.id}` } as CSSProperties}
    >
      <div className="product-carousel">
        {slides.length > 0 ? (
          <div
            className="carousel-track"
            style={{ transform: `translateX(-${activeSlide * 100}%)` }}
          >
            {slides.map((image) => (
              <div
                className="product-image"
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
          <div className="carousel-dots">
            {slides.map((image, index) => (
              <button
                aria-label={`Show image ${index + 1} for ${product.title}`}
                aria-current={index === activeSlide ? 'true' : undefined}
                key={`${product.id}-dot-${image.src}`}
                onClick={() => setActiveSlide(index)}
                type="button"
              />
            ))}
          </div>
        ) : null}
        <button
          aria-pressed={isOwned}
          aria-label={`Mark ${product.title} as ${isOwned ? 'not owned' : 'owned'}`}
          className="owned-toggle"
          onClick={() => onOwnedToggle(product.id)}
          type="button"
        >
          <span aria-hidden="true">{isOwned ? '✓' : ''}</span>
        </button>
      </div>
      <div className="product-details">
        <h2>{product.title}</h2>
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
