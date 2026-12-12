import { useEffect, useRef, useState } from 'react'
import { apiUrl } from '../config/api.js'
import { useCart } from '../context/useCart.js'
import { formatCurrency } from '../utils/formatCurrency.js'

const initialFields = {
  customer_name: '',
  customer_phone: '',
  customer_address: '',
  order_note: '',
}

function validateFields(fields) {
  const errors = {}
  const phoneDigits = fields.customer_phone.replace(/\D/g, '')

  if (fields.customer_name.trim().length < 3) {
    errors.customer_name = 'Lütfen adınızı ve soyadınızı girin.'
  }
  if (phoneDigits.length < 10 || phoneDigits.length > 13) {
    errors.customer_phone = 'Geçerli bir telefon numarası girin.'
  }
  if (fields.customer_address.trim().length < 8) {
    errors.customer_address = 'Teslimat adresinizi en az 8 karakterle yazın.'
  }

  return errors
}

function CheckoutModal({ open, onClose, onContinueShopping }) {
  const modalRef = useRef(null)
  const { items, totalAmount, clearCart } = useCart()
  const [fields, setFields] = useState(initialFields)
  const [errors, setErrors] = useState({})
  const [requestError, setRequestError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [orderNumber, setOrderNumber] = useState('')

  useEffect(() => {
    if (!open) {
      return undefined
    }

    const previousOverflow = document.body.style.overflow
    const previousFocus = document.activeElement
    document.body.style.overflow = 'hidden'
    modalRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !submitting && !orderNumber) {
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
  }, [open, onClose, orderNumber, submitting])

  if (!open) {
    return null
  }

  function updateField(event) {
    const { name, value } = event.target
    setFields((currentFields) => ({ ...currentFields, [name]: value }))
    setErrors((currentErrors) => ({ ...currentErrors, [name]: '' }))
    setRequestError('')
  }

  async function submitOrder(event) {
    event.preventDefault()
    const validationErrors = validateFields(fields)
    setErrors(validationErrors)
    setRequestError('')

    if (Object.keys(validationErrors).length > 0) {
      return
    }
    if (items.length === 0) {
      setRequestError('Sepetiniz boş. Sipariş oluşturmak için ürün ekleyin.')
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch(apiUrl('/api/orders'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: fields.customer_name.trim(),
          customer_phone: fields.customer_phone.trim(),
          customer_address: fields.customer_address.trim(),
          order_note: fields.order_note.trim(),
          items: items.map((item) => ({
            variant_id: item.variantId,
            quantity: item.quantity,
          })),
        }),
      })

      let result
      try {
        result = await response.json()
      } catch {
        throw new Error('Sunucudan geçerli bir yanıt alınamadı. Lütfen yeniden deneyin.')
      }

      if (!response.ok) {
        throw new Error(result.error || 'Siparişiniz oluşturulamadı. Lütfen bilgilerinizi kontrol edin.')
      }
      if (typeof result.order_number !== 'string' || !result.order_number) {
        throw new Error('Sipariş oluşturuldu ancak sipariş numarası alınamadı. Lütfen destek ekibimizle iletişime geçin.')
      }

      clearCart()
      setOrderNumber(result.order_number)
    } catch (error) {
      setRequestError(
        error instanceof TypeError
          ? 'Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edip yeniden deneyin.'
          : error.message,
      )
    } finally {
      setSubmitting(false)
    }
  }

  function finishCheckout() {
    setFields(initialFields)
    setErrors({})
    setRequestError('')
    setOrderNumber('')
    onClose()
    onContinueShopping()
  }

  return (
    <div className="checkout-overlay">
      <button
        className="checkout-backdrop"
        type="button"
        onClick={() => {
          if (!submitting && !orderNumber) onClose()
        }}
        aria-label="Sipariş penceresini kapat"
      />
      <section
        className="checkout-modal"
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        tabIndex="-1"
      >
        {orderNumber ? (
          <div className="checkout-success" aria-live="polite">
            <div className="success-mark" aria-hidden="true">
              <svg viewBox="0 0 48 48"><path d="m13 24 7 7 15-15" /></svg>
            </div>
            <p className="drawer-eyebrow">SEYDİ YAKACI · SİPARİŞİNİZ</p>
            <h2 id="checkout-title">Siparişiniz Alındı!</h2>
            <p className="success-copy">Güzel sofralarda buluşmak üzere. Siparişinizi özenle hazırlıyoruz.</p>
            <div className="order-number">
              <span>Sipariş numaranız</span>
              <strong>#{orderNumber}</strong>
            </div>
            <button className="button button-primary" type="button" onClick={finishCheckout}>
              Alışverişe Devam Et
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13m-5-5 5 5-5 5" /></svg>
            </button>
          </div>
        ) : (
          <>
            <div className="checkout-header">
              <div>
                <p className="drawer-eyebrow">SON BİR ADIM</p>
                <h2 id="checkout-title">Teslimat bilgileri</h2>
                <p>Bilgilerinizi bırakın, siparişinizi özenle hazırlayalım.</p>
              </div>
              <button
                className="drawer-close"
                type="button"
                onClick={onClose}
                aria-label="Sipariş penceresini kapat"
                disabled={submitting}
              >
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
              </button>
            </div>
            <div className="checkout-content">
              <form className="checkout-form" onSubmit={submitOrder} noValidate>
                <label className="form-field" htmlFor="customer_name">
                  <span>Ad Soyad <i>*</i></span>
                  <input
                    id="customer_name"
                    name="customer_name"
                    type="text"
                    autoComplete="name"
                    maxLength="120"
                    value={fields.customer_name}
                    onChange={updateField}
                    aria-invalid={Boolean(errors.customer_name)}
                    aria-describedby={errors.customer_name ? 'customer-name-error' : undefined}
                  />
                  {errors.customer_name && <small id="customer-name-error">{errors.customer_name}</small>}
                </label>
                <label className="form-field" htmlFor="customer_phone">
                  <span>Telefon numarası <i>*</i></span>
                  <input
                    id="customer_phone"
                    name="customer_phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    maxLength="20"
                    placeholder="05xx xxx xx xx"
                    value={fields.customer_phone}
                    onChange={updateField}
                    aria-invalid={Boolean(errors.customer_phone)}
                    aria-describedby={errors.customer_phone ? 'customer-phone-error' : undefined}
                  />
                  {errors.customer_phone && <small id="customer-phone-error">{errors.customer_phone}</small>}
                </label>
                <label className="form-field" htmlFor="customer_address">
                  <span>Teslimat adresi <i>*</i></span>
                  <textarea
                    id="customer_address"
                    name="customer_address"
                    rows="3"
                    autoComplete="street-address"
                    maxLength="1000"
                    value={fields.customer_address}
                    onChange={updateField}
                    aria-invalid={Boolean(errors.customer_address)}
                    aria-describedby={errors.customer_address ? 'customer-address-error' : undefined}
                  />
                  {errors.customer_address && <small id="customer-address-error">{errors.customer_address}</small>}
                </label>
                <label className="form-field" htmlFor="order_note">
                  <span>Sipariş notu <em>İsteğe bağlı</em></span>
                  <textarea
                    id="order_note"
                    name="order_note"
                    rows="2"
                    maxLength="500"
                    placeholder="Acı seviyesi, teslimat saati gibi notlarınız"
                    value={fields.order_note}
                    onChange={updateField}
                  />
                </label>
                {requestError && <p className="checkout-error" role="alert">{requestError}</p>}
                <button className="button button-primary submit-order-button" type="submit" disabled={submitting}>
                  {submitting ? (
                    <>
                      <span className="button-spinner" aria-hidden="true" />
                      Sipariş gönderiliyor…
                    </>
                  ) : (
                    <>
                      Siparişi onayla
                      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13m-5-5 5 5-5 5" /></svg>
                    </>
                  )}
                </button>
                <p className="form-privacy">Bilgileriniz yalnızca siparişinizin teslimatı için kullanılır.</p>
              </form>

              <aside className="checkout-summary" aria-label="Sipariş özeti">
                <p className="drawer-eyebrow">SEPETİNİZ</p>
                <h3>Sipariş özeti</h3>
                <div className="checkout-summary-items">
                  {items.map((item) => (
                    <div className="checkout-summary-item" key={item.variantId}>
                      <span>{item.productName} <small>{item.weightLabel} × {item.quantity}</small></span>
                      <strong>{formatCurrency(item.unitPrice * item.quantity)}</strong>
                    </div>
                  ))}
                </div>
                <div className="summary-line summary-total">
                  <span>Ürünler toplamı</span>
                  <strong>{formatCurrency(totalAmount)}</strong>
                </div>
                <p className="summary-shipping">Soğuk zincir kargo · Ücreti sipariş sonrası teyit edilir.</p>
              </aside>
            </div>
          </>
        )}
      </section>
    </div>
  )
}

export default CheckoutModal
