import { useEffect } from 'react'
import type { Product } from '../types'

type DescriptionModalProps = {
  product: Product
  onClose: () => void
}

export function DescriptionModal({ product, onClose }: DescriptionModalProps) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div
      aria-labelledby="description-title"
      aria-modal="true"
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
    >
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <h2 id="description-title">{product.title}</h2>
          <button
            aria-label="Close description"
            className="modal-close"
            onClick={onClose}
            type="button"
          >
            x
          </button>
        </div>
        <div className="modal-body">
          {product.description.split('\n').map((line, index) =>
            line.trim() ? <p key={`${product.id}-description-${index}`}>{line}</p> : null,
          )}
        </div>
      </div>
    </div>
  )
}
