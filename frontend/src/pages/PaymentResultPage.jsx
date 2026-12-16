import { useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useCart } from '../context/useCart.js'

function PaymentResultPage({ success }) {
  const { clearCart } = useCart()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const orderNumber = searchParams.get('order')
  const path = success ? '/odeme-basarili' : '/odeme-basarisiz'

  useEffect(() => {
    if (success && orderNumber) {
      clearCart()
    }

    if (window.parent !== window) {
      window.parent.postMessage(
        { type: 'paytr-result', path: `${path}${window.location.search}` },
        window.location.origin,
      )
    }
  }, [clearCart, orderNumber, path, success])

  return (
    <main className={`payment-result-page${success ? ' payment-result-success' : ' payment-result-failure'}`}>
      <section className="payment-result-card" aria-live="polite">
        <span className="payment-result-mark" aria-hidden="true">{success ? '✓' : '!'}</span>
        <p className="payment-result-eyebrow">YAKACI SUCUKLARI · PAYTR GÜVENLİ ÖDEME</p>
        <h1>{success ? 'Ödemeniz başarıyla alındı' : 'Ödeme tamamlanamadı'}</h1>
        {success ? (
          <>
            <p className="payment-result-copy">Ödemeniz doğrulandı. Siparişiniz özenle hazırlanmaya alınmıştır.</p>
            {orderNumber && <p className="payment-result-order">Sipariş numaranız <strong>#{orderNumber}</strong></p>}
            <p className="payment-result-copy">Sipariş onay bilgileri e-posta adresinize gönderilecektir.</p>
            <Link className="button button-primary" to="/">Mağazaya dön</Link>
          </>
        ) : (
          <>
            <p className="payment-result-copy">Ödeme işlemi sonuçlandırılamadı. Sepetiniz korunuyor; bilgilerinizi kontrol edip yeniden deneyebilirsiniz.</p>
            {orderNumber && <p className="payment-result-order">Sipariş numarası <strong>#{orderNumber}</strong></p>}
            <button
              className="button button-primary"
              type="button"
              onClick={() => navigate('/', { state: { openCheckout: true } })}
            >
              Ödemeyi tekrar dene
            </button>
            <Link className="payment-result-secondary" to="/">Mağazaya dön</Link>
          </>
        )}
      </section>
    </main>
  )
}

export default PaymentResultPage
