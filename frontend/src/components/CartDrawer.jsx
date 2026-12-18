import { useEffect, useRef } from 'react'
import { productImageUrl } from '../config/api.js'
import { useCart } from '../context/useCart.js'
import { formatCurrency } from '../utils/formatCurrency.js'
import companyInfo from '../config/companyInfo.js'

function CartDrawer({ open, onClose, onCheckout }) {
  const drawerRef = useRef(null)
  const { items, totalItems, totalAmount, shippingFee, grandTotal, removeFromCart, updateQuantity } = useCart()
  const remainingForFreeShipping = Math.max(0, companyInfo.freeShippingThreshold - totalAmount)
  const remainingForMinimumOrder = Math.max(0, companyInfo.minimumOrderAmount - totalAmount)
  const minimumOrderNotMet = totalAmount < companyInfo.minimumOrderAmount

  useEffect(() => {
    if (!open) {
      return undefined
    }

    const previousOverflow = document.body.style.overflow
    const previousFocus = document.activeElement
    document.body.style.overflow = 'hidden'
    drawerRef.current?.focus()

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

  return (
    <div className="cart-overlay">
      <button className="cart-backdrop" type="button" onClick={onClose} aria-label="Sepeti kapat" />
      <aside
        className="cart-drawer"
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        tabIndex="-1"
      >
        <div className="cart-drawer-header">
          <div>
            <p className="drawer-eyebrow">SEYDİ YAKACI · ALIŞVERİŞ SEPETİ</p>
            <h2 id="cart-title">Sepetiniz <span>({totalItems})</span></h2>
          </div>
          <button className="drawer-close" type="button" onClick={onClose} aria-label="Sepeti kapat">
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
          </button>
        </div>

        {items.length === 0 ? (
          <div className="cart-empty">
            <div className="empty-basket-mark" aria-hidden="true">
              <svg viewBox="0 0 48 48"><path d="M9 17h30l-2.5 24h-25L9 17Z" /><path d="M18 18v-6a6 6 0 0 1 12 0v6" /></svg>
            </div>
            <h3>Sepetiniz henüz boş.</h3>
            <p>Ustanın tezgâhından sofranıza yakışacak bir lezzet seçin.</p>
            <button
              className="button button-primary"
              type="button"
              onClick={() => {
                onClose()
                document.getElementById('urunler')?.scrollIntoView({ behavior: 'smooth' })
              }}
            >
              Ürünleri incele
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13m-5-5 5 5-5 5" /></svg>
            </button>
          </div>
        ) : (
          <>
            <div className="cart-items" aria-label="Sepet ürünleri">
              <div className={`free-shipping-progress${shippingFee === 0 ? ' free-shipping-complete' : ''}`} role="status">
                <span aria-hidden="true">✳</span>
                <p>
                  {shippingFee === 0
                    ? 'Ücretsiz kargo kazandınız!'
                    : `Ücretsiz kargo için ${formatCurrency(remainingForFreeShipping)} daha ekleyin.`}
                </p>
                <div className="free-shipping-track" aria-hidden="true">
                  <span style={{ width: `${Math.min(100, (totalAmount / companyInfo.freeShippingThreshold) * 100)}%` }} />
                </div>
              </div>
              {items.map((item) => (
                <article className="cart-item" key={item.variantId}>
                  <div className="cart-item-image">
                    {item.imageUrl ? (
                      <img src={productImageUrl(item.imageUrl)} alt="" loading="lazy" />
                    ) : (
                      <span aria-hidden="true">SY</span>
                    )}
                  </div>
                  <div className="cart-item-info">
                    <div className="cart-item-heading">
                      <div>
                        <h3>{item.productName}</h3>
                        <p>{item.weightLabel}</p>
                      </div>
                      <button
                        className="remove-item"
                        type="button"
                        onClick={() => removeFromCart(item.variantId)}
                        aria-label={`${item.productName} ürününü sepetten kaldır`}
                      >
                        <svg viewBox="0 0 20 20" aria-hidden="true">
                          <path d="M4 6h12m-10 0 1 11h6l1-11M8 6V4h4v2m-3 3v5m2-5v5" />
                        </svg>
                      </button>
                    </div>
                    <div className="cart-item-bottom">
                      <div className="quantity-control" aria-label={`${item.productName} miktarı`}>
                        <button
                          type="button"
                          aria-label={`${item.productName} miktarını azalt`}
                          disabled={item.quantity <= 1}
                          onClick={() => updateQuantity(item.variantId, -1)}
                        >
                          −
                        </button>
                        <span aria-live="polite">{item.quantity}</span>
                        <button
                          type="button"
                          aria-label={`${item.productName} miktarını artır`}
                          disabled={item.quantity >= item.stock}
                          onClick={() => updateQuantity(item.variantId, 1)}
                        >
                          +
                        </button>
                      </div>
                      <strong>{formatCurrency(item.unitPrice * item.quantity)}</strong>
                    </div>
                    <span className="cart-unit-price">{formatCurrency(item.unitPrice)} / adet</span>
                  </div>
                </article>
              ))}
            </div>

            <div className="cart-summary">
              <div className="cart-shipping-note">
                <span className="shipping-icon" aria-hidden="true">✳</span>
                <div>
                  <strong>Soğuk zincir kargo</strong>
                  <span>Özenli ambalajla kapınıza teslim.</span>
                </div>
              </div>
              <div className="summary-line">
                <span>Ara toplam</span>
                <strong>{formatCurrency(totalAmount)}</strong>
              </div>
              <div className="summary-line">
                <span>Kargo ücreti</span>
                <strong>{shippingFee === 0 ? 'Ücretsiz' : formatCurrency(shippingFee)}</strong>
              </div>
              <div className="summary-line summary-total">
                <span>Genel toplam</span>
                <strong>{formatCurrency(grandTotal)}</strong>
              </div>
              <p className="cart-shipping-footnote">
                {shippingFee === 0
                  ? `${formatCurrency(companyInfo.freeShippingThreshold)} ve üzeri alışverişlerde kargo ücretsiz.`
                  : `Ücretsiz kargo eşiği: ${formatCurrency(companyInfo.freeShippingThreshold)}.`}
              </p>
              {minimumOrderNotMet && (
                <p className="minimum-order-notice" role="status">
                  Minimum sipariş tutarı {formatCurrency(companyInfo.minimumOrderAmount)}'dir. Sipariş verebilmek için sepetinize {formatCurrency(remainingForMinimumOrder)} daha ürün ekleyin.
                </p>
              )}
              <button className="button button-primary checkout-button" type="button" onClick={onCheckout} disabled={minimumOrderNotMet}>
                Siparişi tamamla
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13m-5-5 5 5-5 5" /></svg>
              </button>
              <button className="continue-shopping" type="button" onClick={onClose}>Alışverişe devam et</button>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}

export default CartDrawer
