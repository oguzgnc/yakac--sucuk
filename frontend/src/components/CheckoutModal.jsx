import { useEffect, useRef, useState } from 'react'
import { createOrder } from '../services/api.js'
import { useCart } from '../context/useCart.js'
import { formatCurrency } from '../utils/formatCurrency.js'
import companyInfo from '../config/companyInfo.js'
import LegalModal from './LegalModal.jsx'

const initialFields = {
  customer_name: '',
  customer_phone: '',
  customer_email: '',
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
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.customer_email.trim())) {
    errors.customer_email = 'Geçerli bir e-posta adresi girin.'
  }
  if (fields.customer_address.trim().length < 8) {
    errors.customer_address = 'Teslimat adresinizi en az 8 karakterle yazın.'
  }

  return errors
}

function CheckoutModal({ open, onClose }) {
  const modalRef = useRef(null)
  const iframeRef = useRef(null)
  const { items, totalAmount, shippingFee, grandTotal } = useCart()
  const minimumOrderNotMet = totalAmount < companyInfo.minimumOrderAmount
  const remainingForMinimumOrder = Math.max(0, companyInfo.minimumOrderAmount - totalAmount)
  const [fields, setFields] = useState(initialFields)
  const [errors, setErrors] = useState({})
  const [requestError, setRequestError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [orderNumber, setOrderNumber] = useState('')
  const [paymentToken, setPaymentToken] = useState('')
  const [paymentFrameLoaded, setPaymentFrameLoaded] = useState(false)
  const [legalAccepted, setLegalAccepted] = useState(false)
  const [legalSlug, setLegalSlug] = useState('')

  useEffect(() => {
    if (!open) {
      return undefined
    }

    const previousOverflow = document.body.style.overflow
    const previousFocus = document.activeElement
    document.body.style.overflow = 'hidden'
    modalRef.current?.focus()

    return () => {
      document.body.style.overflow = previousOverflow
      if (previousFocus instanceof HTMLElement) {
        previousFocus.focus()
      }
    }
  }, [open])

  useEffect(() => {
    if (!open) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !submitting && !paymentToken) {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose, paymentToken, submitting])

  useEffect(() => {
    if (!paymentToken) return undefined

    function resizePaymentFrame() {
      if (typeof window.iFrameResize === 'function' && iframeRef.current) {
        window.iFrameResize(
          { sizeWidth: false, sizeHeight: true, checkOrigin: false },
          iframeRef.current,
        )
      }
    }

    function handlePaymentReturn(event) {
      if (
        event.origin !== window.location.origin ||
        event.source !== iframeRef.current?.contentWindow ||
        event.data?.type !== 'paytr-result' ||
        typeof event.data.path !== 'string'
      ) {
        return
      }

      const returnUrl = new URL(event.data.path, window.location.origin)
      if (
        returnUrl.origin === window.location.origin &&
        ['/odeme-basarili', '/odeme-basarisiz'].includes(returnUrl.pathname)
      ) {
        window.location.assign(returnUrl.href)
      }
    }

    let script = document.querySelector('script[data-paytr-iframe-resizer]')
    if (typeof window.iFrameResize === 'function') {
      resizePaymentFrame()
    } else {
      if (!script) {
        script = document.createElement('script')
        script.src = 'https://www.paytr.com/js/iframeResizer.min.js'
        script.async = true
        script.dataset.paytrIframeResizer = 'true'
        document.head.appendChild(script)
      }
      script.addEventListener('load', resizePaymentFrame)
      script.addEventListener('error', () => {
        setRequestError('Ödeme ekranı boyutlandırılamadı. Sayfayı yenileyip tekrar deneyin.')
      }, { once: true })
    }

    window.addEventListener('message', handlePaymentReturn)
    return () => {
      window.removeEventListener('message', handlePaymentReturn)
      script?.removeEventListener('load', resizePaymentFrame)
    }
  }, [paymentToken])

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
    if (minimumOrderNotMet) {
      setRequestError(`Minimum sipariş tutarı ${formatCurrency(companyInfo.minimumOrderAmount)}'dir.`)
      return
    }
    if (!legalAccepted) {
      setErrors((currentErrors) => ({ ...currentErrors, legal: 'Siparişe devam etmek için yasal metinleri onaylayın.' }))
      return
    }

    setSubmitting(true)
    try {
      const result = await createOrder({
        customer_name: fields.customer_name.trim(),
        customer_phone: fields.customer_phone.trim(),
        customer_email: fields.customer_email.trim(),
        customer_address: fields.customer_address.trim(),
        order_note: fields.order_note.trim(),
        shipping_fee: shippingFee,
        items: items.map((item) => ({
          variant_id: item.variantId,
          quantity: item.quantity,
        })),
      })

      if (
        typeof result.order_number !== 'string' ||
        !result.order_number ||
        typeof result.paytr_token !== 'string' ||
        !result.paytr_token
      ) {
        throw new Error('PayTR ödeme oturumu oluşturulamadı. Lütfen tekrar deneyin.')
      }

      document.activeElement?.blur()
      setOrderNumber(result.order_number)
      setPaymentToken(result.paytr_token)
      window.requestAnimationFrame(() => {
        if (modalRef.current) {
          modalRef.current.scrollTop = 0
        }
      })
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

  return (
    <>
    <div className={`checkout-overlay${paymentToken ? ' checkout-overlay-payment' : ''}`}>
      <button
        className="checkout-backdrop"
        type="button"
        onClick={() => {
          if (!submitting && !paymentToken) onClose()
        }}
        aria-label="Sipariş penceresini kapat"
      />
      <section
        className={`checkout-modal${paymentToken ? ' checkout-modal-payment' : ''}`}
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        tabIndex="-1"
      >
        {paymentToken ? (
          <div className="paytr-checkout">
            <div className="checkout-header paytr-checkout-header">
              <div>
                <p className="drawer-eyebrow">GÜVENLİ ÖDEME · PAYTR</p>
                <h2 id="checkout-title">Güvenli ödeme</h2>
                <div className="paytr-checkout-meta">
                  <span>Sipariş <strong>#{orderNumber}</strong></span>
                  <span>Toplam <strong>{formatCurrency(grandTotal)}</strong></span>
                </div>
              </div>
              <button
                className="drawer-close paytr-checkout-close"
                type="button"
                onClick={onClose}
                aria-label="Ödeme penceresini kapat"
              >
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
              </button>
            </div>
            <div className="paytr-frame-wrap">
              {!paymentFrameLoaded && (
                <div className="paytr-frame-loading" role="status" aria-live="polite">
                  <span className="paytr-loading-spinner" aria-hidden="true" />
                  <span>Güvenli ödeme ekranı yükleniyor...</span>
                </div>
              )}
              <iframe
                ref={iframeRef}
                id="paytriframe"
                title="PayTR güvenli ödeme ekranı"
                src={`https://www.paytr.com/odeme/guvenli/${encodeURIComponent(paymentToken)}`}
                onLoad={() => {
                  setPaymentFrameLoaded(true)
                  if (typeof window.iFrameResize === 'function' && iframeRef.current) {
                    window.iFrameResize(
                      { sizeWidth: false, sizeHeight: true, checkOrigin: false },
                      iframeRef.current,
                    )
                  }
                }}
                scrolling="no"
                allow="payment"
              />
            </div>
            {requestError && <p className="checkout-error" role="alert">{requestError}</p>}
            <p className="paytr-checkout-note">
              Ödeme tamamlandığında PayTR sizi mağazamıza geri yönlendirir. İşlem sırasında bu pencereyi açık tutun.
            </p>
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
                disabled={submitting || Boolean(paymentToken)}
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
                <label className="form-field" htmlFor="customer_email">
                  <span>E-posta adresi <i>*</i></span>
                  <input
                    id="customer_email"
                    name="customer_email"
                    type="email"
                    autoComplete="email"
                    maxLength="255"
                    required
                    value={fields.customer_email}
                    onChange={updateField}
                    aria-invalid={Boolean(errors.customer_email)}
                    aria-describedby={errors.customer_email ? 'customer-email-error' : undefined}
                  />
                  {errors.customer_email && <small id="customer-email-error">{errors.customer_email}</small>}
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
                <div className="legal-consent">
                  <input
                    id="legal-consent"
                    type="checkbox"
                    checked={legalAccepted}
                    onChange={(event) => {
                      setLegalAccepted(event.target.checked)
                      setErrors((currentErrors) => ({ ...currentErrors, legal: '' }))
                    }}
                    aria-invalid={Boolean(errors.legal)}
                    aria-describedby={errors.legal ? 'legal-consent-error' : undefined}
                  />
                  <p>
                    <button type="button" onClick={() => setLegalSlug('on-bilgilendirme-formu')}>
                      Ön Bilgilendirme Formu&apos;nu
                    </button>
                    {' ve '}
                    <button type="button" onClick={() => setLegalSlug('mesafeli-satis-sozlesmesi')}>
                      Mesafeli Satış Sözleşmesi&apos;ni
                    </button>
                    {' okudum, onaylıyorum.'}
                  </p>
                  {errors.legal && <small id="legal-consent-error">{errors.legal}</small>}
                </div>
                {requestError && <p className="checkout-error" role="alert">{requestError}</p>}
                {minimumOrderNotMet && (
                  <p className="minimum-order-notice" role="status">
                    Minimum sipariş tutarı {formatCurrency(companyInfo.minimumOrderAmount)}'dir. Sipariş verebilmek için sepetinize {formatCurrency(remainingForMinimumOrder)} daha ürün ekleyin.
                  </p>
                )}
                <button className="button button-primary submit-order-button" type="submit" disabled={submitting || minimumOrderNotMet}>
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
                <p className="checkout-legal-footnote">
                  <a href="/yasal/iptal-ve-iade-kosullari" target="_blank" rel="noopener noreferrer">İptal ve iade koşulları</a>
                  {' · '}
                  <a href="/yasal/kvkk-gizlilik" target="_blank" rel="noopener noreferrer">KVKK ve gizlilik</a>
                </p>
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
                  <span>Ara toplam</span>
                  <strong>{formatCurrency(totalAmount)}</strong>
                </div>
                <div className="summary-line">
                  <span>Kargo ücreti</span>
                  <strong>{shippingFee === 0 ? 'Ücretsiz' : formatCurrency(shippingFee)}</strong>
                </div>
                <div className="summary-line summary-total checkout-grand-total">
                  <span>Genel toplam</span>
                  <strong>{formatCurrency(grandTotal)}</strong>
                </div>
                <p className="summary-shipping">
                  Soğuk zincir kargo · {formatCurrency(companyInfo.freeShippingThreshold)} ve üzeri ücretsiz.
                </p>
              </aside>
            </div>
          </>
        )}
      </section>
    </div>
    {legalSlug && <LegalModal slug={legalSlug} onClose={() => setLegalSlug('')} />}
    </>
  )
}

export default CheckoutModal
