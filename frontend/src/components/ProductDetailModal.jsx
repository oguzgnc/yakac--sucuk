import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { productImageUrl } from '../config/api.js'
import { formatCurrency } from '../utils/formatCurrency.js'

function ProductDetailModal({
  open,
  product,
  artwork,
  selectedVariantId,
  onSelectVariant,
  onAddToCart,
  onClose,
}) {
  const modalRef = useRef(null)
  const [failedImageUrl, setFailedImageUrl] = useState('')
  const variants = Array.isArray(product.variants) ? product.variants : []
  const selectedVariant = variants.find((variant) => variant.id === selectedVariantId) || variants[0]

  useEffect(() => {
    if (!open) {
      return undefined
    }

    const previousOverflow = document.body.style.overflow
    const previousFocus = document.activeElement
    document.body.style.overflow = 'hidden'
    modalRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
      if (previousFocus instanceof HTMLElement) {
        previousFocus.focus()
      }
    }
  }, [open, onClose])

  if (!open) {
    return null
  }

  const productImage = product.image_url && failedImageUrl !== product.image_url ? (
    <img
      className="detail-product-image"
      src={productImageUrl(product.image_url)}
      alt={product.name}
      onError={() => setFailedImageUrl(product.image_url)}
    />
  ) : artwork

  return createPortal(
    <div
      className="product-detail-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="product-detail-modal"
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-detail-title"
        tabIndex="-1"
      >
        <button className="drawer-close product-detail-close" type="button" onClick={onClose} aria-label="Ürün detayını kapat">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
        </button>
        <div className="product-detail-visual">
          <div className="product-detail-image-wrap">{productImage}</div>
          <span className="product-detail-origin">SEYDİ YAKACI · KÜTAHYA</span>
        </div>
        <div className="product-detail-content">
          <p className="eyebrow"><span className="eyebrow-line" />{product.category || 'USTA TEZGAHI'}</p>
          <h2 id="product-detail-title">{product.name}</h2>
          <p className="product-detail-description">{product.description || 'Ustalıkla seçilen malzemeler ve özenli üretimle hazırlanır.'}</p>

          {variants.length > 0 ? (
            <div className="product-detail-variants">
              <span className="detail-field-label">Gramaj seçin</span>
              <div className="weight-options" role="group" aria-label={`${product.name} gramaj seçimi`}>
                {variants.map((variant) => (
                  <button
                    className={`weight-option${variant.id === selectedVariant?.id ? ' weight-selected' : ''}`}
                    key={variant.id}
                    type="button"
                    aria-pressed={variant.id === selectedVariant?.id}
                    onClick={() => onSelectVariant(variant.id)}
                  >
                    {variant.weight_label}
                  </button>
                ))}
              </div>
              <div className="product-detail-buy-row">
                <div>
                  <span className="detail-field-label">Seçili ürün</span>
                  <strong className="product-detail-price">{formatCurrency(selectedVariant?.price || 0)}</strong>
                </div>
                <button
                  className="button button-primary product-detail-add"
                  type="button"
                  disabled={!selectedVariant || selectedVariant.stock === 0}
                  onClick={() => {
                    onAddToCart(product, selectedVariant)
                    onClose()
                  }}
                >
                  {selectedVariant?.stock === 0 ? 'Tükendi' : 'Sepete Ekle'}
                  <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13m-5-5 5 5-5 5" /></svg>
                </button>
              </div>
            </div>
          ) : (
            <p className="variant-unavailable">Gramaj seçenekleri yakında.</p>
          )}

          <div className="product-detail-trust">
            <div><span className="trust-mark" aria-hidden="true">01</span><p><strong>Paketleme</strong>Vakumlu ambalaj, strafor kutu ve buz aküsü ile gönderim.</p></div>
            <div><span className="trust-mark" aria-hidden="true">02</span><p><strong>Saklama</strong>+4°C buzdolabında muhafaza ediniz.</p></div>
            <div><span className="trust-mark" aria-hidden="true">03</span><p><strong>Kargo</strong>Hafta içi 14:00'e kadar verilen siparişler aynı gün kargoda (Cuma hariç).</p></div>
          </div>
        </div>
      </section>
    </div>,
    document.body,
  )
}

export default ProductDetailModal
