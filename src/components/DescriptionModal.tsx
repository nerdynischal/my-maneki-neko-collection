import { useEffect, useRef } from 'react'
import type { Product } from '../types'

type DescriptionModalProps = { product: Product; onClose: () => void }

export function DescriptionModal({ product, onClose }: DescriptionModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current!
    const opener = document.activeElement
    const previousOverflow = document.body.style.overflow
    dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      dialog.close()
      document.body.style.overflow = previousOverflow
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="description-title"
      className="modal"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Tab') return
        const controls =
          event.currentTarget.querySelectorAll<HTMLElement>('button, a[href]')
        const first = controls[0]
        const last = controls[controls.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last?.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first?.focus()
        }
      }}
      onClick={(event) => {
        const rect = event.currentTarget.getBoundingClientRect()
        if (
          event.target === event.currentTarget &&
          (event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom)
        )
          onClose()
      }}
    >
      <div className="modal-header">
        <h2 id="description-title">{product.title}</h2>
        <button
          aria-label="Close description"
          className="modal-close"
          onClick={onClose}
          type="button"
          autoFocus
        >
          ×
        </button>
      </div>
      <div className="modal-body">
        {product.description
          .split('\n')
          .map((line, index) =>
            line.trim() ? (
              <p key={`${product.id}-description-${index}`}>{line}</p>
            ) : null,
          )}
      </div>
    </dialog>
  )
}
