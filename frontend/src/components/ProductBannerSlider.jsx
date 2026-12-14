import { useCallback, useEffect, useRef, useState } from 'react'
import { productImageUrl } from '../config/api.js'
import { getProducts } from '../services/api.js'
import { formatCurrency } from '../utils/formatCurrency.js'
import mockProducts from '../data/mockProducts.js'
import ProductDetailModal from './ProductDetailModal.jsx'

function ProductBannerSlider({ onAddToCart }) {
  const [products, setProducts] = useState(mockProducts)
  const [activeIndex, setActiveIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [selectedProductId, setSelectedProductId] = useState(null)
  const [selectedVariantId, setSelectedVariantId] = useState(null)
  const [failedImages, setFailedImages] = useState(() => new Set())
  const touchStartX = useRef(null)
  const activeProduct = products[activeIndex % products.length]
  const selectedProduct = products.find((product) => product.id === selectedProductId)

  useEffect(() => {
    const controller = new AbortController()

    getProducts({ signal: controller.signal })
      .then((result) => {
        if (result.length) {
          setProducts(result)
        }
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          console.error('Vitrin ürünleri yüklenemedi:', error)
        }
      })

    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (paused || selectedProductId !== null || products.length < 2) {
      return undefined
    }

    const intervalId = window.setInterval(() => {
      setActiveIndex((index) => (index === products.length - 1 ? products.length : (index + 1) % products.length))
    }, 4000)

    return () => window.clearInterval(intervalId)
  }, [paused, products.length, selectedProductId])

  const closeDetails = useCallback(() => setSelectedProductId(null), [])

  const showProduct = useCallback((index) => {
    const targetIndex = (index + products.length) % products.length
    setActiveIndex((currentIndex) => {
      const currentProductIndex = currentIndex % products.length
      return currentProductIndex === products.length - 1 && targetIndex === 0
        ? products.length
        : targetIndex
    })
  }, [products.length])

  const handleTrackTransitionEnd = (event) => {
    if (event.target !== event.currentTarget || event.propertyName !== 'transform' || activeIndex !== products.length) {
      return
    }

    const track = event.currentTarget
    track.classList.add('is-resetting')
    setActiveIndex(0)
    window.requestAnimationFrame(() => {
      track.getBoundingClientRect()
      window.requestAnimationFrame(() => track.classList.remove('is-resetting'))
    })
  }

  const openDetails = (product) => {
    setSelectedVariantId(product.variants?.[0]?.id ?? null)
    setSelectedProductId(product.id)
  }

  const handleTouchStart = (event) => {
    touchStartX.current = event.touches[0]?.clientX ?? null
    setPaused(true)
  }

  const handleTouchEnd = (event) => {
    const endX = event.changedTouches[0]?.clientX
    if (touchStartX.current !== null && endX !== undefined) {
      const distance = endX - touchStartX.current
      if (Math.abs(distance) > 45) {
        showProduct(activeIndex + (distance < 0 ? 1 : -1))
      }
    }
    touchStartX.current = null
    setPaused(false)
  }

  if (!activeProduct) {
    return null
  }

  return (
    <section
      className="product-banner-section section-wrap"
      aria-label="Öne çıkan ürünler"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setPaused(false)
        }
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={() => {
        touchStartX.current = null
        setPaused(false)
      }}
    >
      <div className="product-banner-frame overflow-hidden">
        <div
          className="product-banner-track flex transition-transform duration-700 ease-in-out"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
          aria-live="polite"
          onTransitionEnd={handleTrackTransitionEnd}
        >
          {[...products, products[0]].map((product, index) => {
            const productIndex = index % products.length
            const startingPrice = product.variants?.[0]?.price
            const priceLabel = startingPrice === undefined
              ? 'Gramaj seçeneklerini inceleyin'
              : `${formatCurrency(startingPrice).replace(/^₺\s*/u, '').replace(/\s*₺$/u, '')} TL’den başlayan fiyatlarla`
            const imageFailed = failedImages.has(product.id)
            const isLoopClone = index === products.length

            return (
              <div
                className="product-banner-slide min-h-[520px] md:h-[440px] lg:h-[480px] w-full shrink-0 overflow-hidden"
                key={isLoopClone ? `${product.id}-loop-clone` : product.id}
                aria-hidden={index !== activeIndex}
                inert={index !== activeIndex}
              >
                <button
                  className="product-banner-visual h-[260px] sm:h-[300px] md:h-full w-full overflow-hidden"
                  type="button"
                  onClick={() => openDetails(product)}
                  aria-label={`${product.name} ürün detaylarını incele`}
                >
                  {!imageFailed && product.image_url ? (
                    <img
                      src={productImageUrl(product.image_url)}
                      alt={product.name}
                      className="w-full h-full object-cover object-center"
                      loading={productIndex === 0 ? 'eager' : 'lazy'}
                      onError={() => {
                        setFailedImages((images) => new Set(images).add(product.id))
                      }}
                    />
                  ) : (
                    <span className="product-banner-fallback" aria-hidden="true">
                      <span>SEYDİ YAKACI</span>
                      <strong>{product.category?.toLocaleUpperCase('tr-TR')}</strong>
                      <small>KÜTAHYA’DAN USTALIKLA</small>
                    </span>
                  )}
                  <span className="product-banner-image-caption">USTANIN TEZGAHINDAN</span>
                </button>

                <div className="product-banner-copy">
                  <p className="product-banner-kicker">
                    <span />
                    {product.category?.toLocaleUpperCase('tr-TR') || 'USTA TEZGAHI'}
                  </p>
                  <h2>{product.name}</h2>
                  <p className="product-banner-description">{product.description}</p>
                  <p className="product-banner-price">{priceLabel}</p>
                  <button
                    className="button button-primary product-banner-cta"
                    type="button"
                    onClick={() => openDetails(product)}
                  >
                    Hemen İncele
                    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13m-5-5 5 5-5 5" /></svg>
                  </button>
                  <span className="product-banner-index">
                    {String(productIndex + 1).padStart(2, '0')} <i /> {String(products.length).padStart(2, '0')}
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        <button
          className="product-banner-arrow product-banner-previous"
          type="button"
          onClick={() => showProduct(activeIndex - 1)}
          aria-label="Önceki ürünü göster"
        >
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16 10H4m5 5-5-5 5-5" /></svg>
        </button>
        <button
          className="product-banner-arrow product-banner-next"
          type="button"
          onClick={() => showProduct(activeIndex + 1)}
          aria-label="Sonraki ürünü göster"
        >
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12m-5-5 5 5-5 5" /></svg>
        </button>
      </div>

      <div className="product-banner-controls" role="group" aria-label="Vitrin slaytları">
        <div className="product-banner-dots">
          {products.map((product, index) => (
            <button
              className={`product-banner-dot${index === activeIndex % products.length ? ' is-active' : ''}`}
              key={product.id}
              type="button"
              aria-label={`${index + 1}. ürünü göster: ${product.name}`}
              aria-pressed={index === activeIndex % products.length}
              onClick={() => showProduct(index)}
            />
          ))}
        </div>
        <span className="product-banner-hint">Daha fazlası için kaydırın</span>
      </div>

      {selectedProduct && (
        <ProductDetailModal
          open
          product={selectedProduct}
          artwork={(
            <div className="product-banner-modal-fallback">
              {selectedProduct.category?.toLocaleUpperCase('tr-TR')}
            </div>
          )}
          selectedVariantId={selectedVariantId}
          onSelectVariant={setSelectedVariantId}
          onAddToCart={onAddToCart}
          onClose={closeDetails}
        />
      )}
    </section>
  )
}

export default ProductBannerSlider
