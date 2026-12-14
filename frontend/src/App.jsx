import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import CartDrawer from './components/CartDrawer.jsx'
import CheckoutModal from './components/CheckoutModal.jsx'
import FaqSection from './components/FaqSection.jsx'
import Footer from './components/Footer.jsx'
import Hero from './components/Hero.jsx'
import LocalServicesSection from './components/LocalServicesSection.jsx'
import Navbar from './components/Navbar.jsx'
import ProductBannerSlider from './components/ProductBannerSlider.jsx'
import ProductSection from './components/ProductSection.jsx'
import StorySection from './components/StorySection.jsx'
import WhatsAppButton from './components/WhatsAppButton.jsx'
import { CartProvider } from './context/CartContext.jsx'
import { useCart } from './context/useCart.js'
import AdminPage from './pages/AdminPage.jsx'
import LegalPage from './pages/LegalPage.jsx'

function Storefront() {
  const location = useLocation()
  const [cartOpen, setCartOpen] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const noticeTimeout = useRef(null)
  const { addToCart, totalItems } = useCart()

  useEffect(() => {
    const targetId = location.state?.scrollTarget
    if (typeof targetId !== 'string') {
      return undefined
    }

    const frame = window.requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' })
      window.history.replaceState(null, '', '/')
    })
    return () => window.cancelAnimationFrame(frame)
  }, [location.key, location.state])

  useEffect(() => {
    const root = document.getElementById('root')
    if (!root || !('IntersectionObserver' in window)) {
      root?.querySelectorAll('[data-reveal]').forEach((element) => {
        element.classList.add('is-visible')
      })
      return
    }

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            revealObserver.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.12 },
    )

    const observeRevealElements = () => {
      root.querySelectorAll('[data-reveal]:not(.is-visible)').forEach((element) => {
        revealObserver.observe(element)
      })
    }

    observeRevealElements()
    const mutationObserver = new MutationObserver(observeRevealElements)
    mutationObserver.observe(root, { childList: true, subtree: true })

    return () => {
      mutationObserver.disconnect()
      revealObserver.disconnect()
    }
  }, [])

  const showNotice = useCallback((message) => {
    setNotice(message)
    window.clearTimeout(noticeTimeout.current)
    noticeTimeout.current = window.setTimeout(() => setNotice(''), 3200)
  }, [])

  const handleAddToCart = useCallback(
    (product, variant) => {
      addToCart(product, variant)
      showNotice(`${product.name} sepete eklendi.`)
    },
    [addToCart, showNotice],
  )

  return (
    <>
      <Navbar cartCount={totalItems} onCartClick={() => setCartOpen(true)} />
      <ProductBannerSlider onAddToCart={handleAddToCart} />
      <main>
        <Hero />
        <div className="promise-band" aria-label="Üretim ve teslimat ilkelerimiz">
          <div className="promise-inner">
            <div className="promise-item">
              <span className="promise-number">01</span>
              <span>%100 yerli dana</span>
            </div>
            <div className="promise-item">
              <span className="promise-number">02</span>
              <span>Doğal fermantasyon</span>
            </div>
            <div className="promise-item">
              <span className="promise-number">03</span>
              <span>Buz akülü soğuk kargo</span>
            </div>
            <div className="promise-item">
              <span className="promise-number">04</span>
              <span>Sipariş üzerine taze üretim</span>
            </div>
          </div>
        </div>
        <ProductSection onAddToCart={handleAddToCart} />
        <LocalServicesSection />
        <StorySection />
        <FaqSection />
      </main>
      <Footer />
      <WhatsAppButton />
      <div className={`toast${notice ? ' toast-visible' : ''}`} role="status" aria-live="polite">
        {notice}
      </div>
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onCheckout={() => {
          setCartOpen(false)
          setCheckoutOpen(true)
        }}
      />
      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        onContinueShopping={() => document.getElementById('urunler')?.scrollIntoView({ behavior: 'smooth' })}
      />
    </>
  )
}

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={(
          <CartProvider>
            <Storefront />
          </CartProvider>
        )}
      />
      <Route path="/admin" element={<AdminPage />} />
      <Route path="/yasal/:slug" element={<LegalPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
