import { useCallback, useEffect, useState } from 'react'
import { productImageUrl } from '../config/api.js'
import { getProducts } from '../services/api.js'
import { formatCurrency } from '../utils/formatCurrency.js'
import ProductDetailModal from './ProductDetailModal.jsx'

const categories = ['Tümü', 'Sucuk', 'Pastırma', 'Et & Köfte']

function ProductArtwork({ category, name }) {
  const normalizedCategory = (category || '').toLocaleLowerCase('tr-TR')
  const productType = normalizedCategory.includes('pastırma')
    ? 'pastirma'
    : normalizedCategory.includes('kavurma')
      ? 'kavurma'
      : normalizedCategory.includes('köfte')
        ? 'kofte'
      : 'sucuk'
  const productLabels = {
    sucuk: ['GELENEKSEL FERMENTE', 'DANA SUCUK'],
    pastirma: ['USTA İŞİ ÇEMENLİ', 'KÜTAHYA PASTIRMASI'],
    kavurma: ['AĞIR ATEŞTE PİŞMİŞ', 'DANA KAVURMA'],
    kofte: ['USTA KASAP İŞİ', 'KÜTAHYA KÖFTE'],
  }
  const [topLabel, bottomLabel] = productLabels[productType]

  return (
    <div className={`product-art product-art-${productType}`} aria-label={`${name} için Yakacı etiketi`}>
      <div className="product-art-border">
        <span className="product-art-corner corner-tl" />
        <span className="product-art-corner corner-tr" />
        <span className="product-art-corner corner-bl" />
        <span className="product-art-corner corner-br" />
        <p className="product-art-top">{topLabel}</p>
        <div className="product-art-brand">
          <span>YAKACI</span>
          <small>S U C U K L A R I</small>
        </div>
        <svg className="product-illustration" viewBox="0 0 250 155" role="img" aria-label={`${name} ürün illüstrasyonu`}>
          {productType === 'pastirma' ? (
            <>
              <path d="M53 34c17-17 73-25 123-9 29 9 40 33 31 63-8 26-37 47-80 51-42 5-90-12-101-38-11-24 8-53 27-67Z" fill="#9a4434" stroke="#6b1414" strokeWidth="3" />
              <path d="M63 47c20-12 75-18 112-7 23 7 31 23 24 43-7 20-31 34-67 38-35 4-72-9-81-28-8-17-1-34 12-46Z" fill="#c47b58" stroke="#e4b176" strokeWidth="2" />
              <path d="M78 53c22-10 67-14 93-6 14 4 22 13 21 24-19-6-42-5-63 2-19 6-37 17-49 32-16-8-19-31-2-52Z" fill="#6b1414" opacity=".8" />
              <g fill="#e5c28a"><circle cx="94" cy="65" r="3" /><circle cx="119" cy="54" r="2.5" /><circle cx="145" cy="73" r="3" /><circle cx="171" cy="62" r="2" /><circle cx="110" cy="97" r="2" /><circle cx="159" cy="103" r="3" /></g>
            </>
          ) : productType === 'kavurma' ? (
            <>
              <path d="M68 35c10-8 28-6 38 1 13-13 34-8 40 3 16-8 34 2 31 16 17 2 23 17 12 27 8 13-2 28-18 27-8 14-27 15-37 4-14 10-31 4-35-8-16 5-29-5-27-19-15-8-13-26 1-31-4-9-5-14-5-20Z" fill="#9b4b35" stroke="#6b1414" strokeWidth="3" />
              <path d="M83 47c13-6 22 5 31 1 10-5 21-8 29 2 11-2 23 4 21 14 14 5 12 16 4 21 1 11-12 15-22 9-12 6-22-1-25-10-12 7-25 0-22-11-12-4-14-17-5-26Z" fill="#c57d54" opacity=".9" />
              <g fill="#e7bf79"><circle cx="104" cy="55" r="3" /><circle cx="148" cy="53" r="2.5" /><circle cx="167" cy="75" r="3" /><circle cx="128" cy="84" r="2" /><circle cx="98" cy="82" r="2.5" /></g>
              <path d="M61 112c38 17 91 17 132-3" fill="none" stroke="#b8863b" strokeWidth="2" />
            </>
          ) : productType === 'kofte' ? (
            <>
              <ellipse cx="125" cy="111" rx="72" ry="25" fill="#6b1414" opacity=".18" />
              <path d="M56 91c5-23 32-40 69-42 37-2 68 13 73 36 4 20-20 36-58 39-41 4-89-8-84-33Z" fill="#9b4b35" stroke="#6b1414" strokeWidth="3" />
              <path d="M70 84c12-17 37-27 63-28 25-1 45 7 54 20-21 7-43 11-68 12-18 1-34 0-49-4Z" fill="#c57d54" opacity=".9" />
              <path d="M66 96c20 7 42 10 66 8 25-1 44-6 59-14" fill="none" stroke="#e7bf79" strokeWidth="2" />
              <g fill="#e7bf79"><circle cx="92" cy="76" r="2.5" /><circle cx="121" cy="67" r="2" /><circle cx="151" cy="75" r="2.5" /><circle cx="171" cy="86" r="2" /><circle cx="108" cy="93" r="2" /></g>
            </>
          ) : (
            <>
              <path d="M75 34c-18 6-29 20-30 39-1 25 15 43 33 47 15 24 54 28 76 9 25 0 41-18 38-40 12-20 1-45-21-51-17-21-53-20-70-1-10-7-18-8-26-3Z" fill="none" stroke="#6b1414" strokeWidth="10" />
              <path d="M78 42c-14 6-22 18-21 32 1 20 14 32 31 35 13 19 44 21 62 6 19 1 32-13 29-31 10-16 1-34-16-39-13-17-42-16-56-1-11-5-21-7-29-2Z" fill="none" stroke="#a64732" strokeWidth="7" />
              <path d="M85 49c-12 8-17 16-15 28 2 14 12 23 26 26 10 12 31 14 44 5 16 0 24-10 22-23 7-11 0-23-12-27-10-12-29-10-39-1-8-5-18-11-26-8Z" fill="none" stroke="#ce8b59" strokeWidth="4" />
              <g fill="#e1b375"><circle cx="86" cy="58" r="2" /><circle cx="131" cy="48" r="2.5" /><circle cx="165" cy="63" r="2" /><circle cx="175" cy="91" r="2.5" /><circle cx="102" cy="101" r="2" /></g>
            </>
          )}
          <path d="M26 133h198" stroke="#b8863b" strokeWidth="1" />
          <path d="m37 128 5 5-5 5m176-10-5 5 5 5" fill="none" stroke="#b8863b" strokeWidth="1" />
        </svg>
        <p className="product-art-bottom">{bottomLabel}</p>
        <span className="product-art-origin">KÜTAHYA · 39°25′ N</span>
      </div>
    </div>
  )
}

function ProductCard({ product, onAddToCart }) {
  const variants = Array.isArray(product.variants) ? product.variants : []
  const [selectedVariantId, setSelectedVariantId] = useState(() => variants[0]?.id)
  const [imageError, setImageError] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const selectedVariant = variants.find((variant) => variant.id === selectedVariantId) || variants[0]
  const openDetails = useCallback(() => setDetailsOpen(true), [])
  const closeDetails = useCallback(() => setDetailsOpen(false), [])

  return (
    <article className="product-card group" data-reveal>
      <div className="product-image-wrap">
        <button
          className="product-image-trigger"
          type="button"
          onClick={openDetails}
          aria-label={`${product.name} ürün detaylarını aç`}
        >
          {product.image_url && !imageError ? (
            <img
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              src={productImageUrl(product.image_url)}
              alt={product.name}
              loading="lazy"
              onError={() => setImageError(true)}
            />
          ) : (
            <ProductArtwork category={product.category} name={product.name} />
          )}
        </button>
        {product.category && <span className="product-category">{product.category}</span>}
      </div>
      <div className="product-details">
        <div className="product-title-line">
          <h3><button className="product-title-trigger" type="button" onClick={openDetails}>{product.name}</button></h3>
          <span className="product-mark" aria-hidden="true">✳</span>
        </div>
        <p className="product-description">{product.description}</p>
        {variants.length > 0 && (
          <>
            <div className="weight-options" role="group" aria-label={`${product.name} gramaj seçimi`}>
              {variants.map((variant) => (
                <button
                  className={`weight-option${variant.id === selectedVariant?.id ? ' weight-selected' : ''}`}
                  key={variant.id}
                  type="button"
                  aria-pressed={variant.id === selectedVariant?.id}
                  aria-label={variant.weight_label}
                  title={variant.weight_label}
                  onClick={() => setSelectedVariantId(variant.id)}
                >
                  <span className="weight-label-full">{variant.weight_label}</span>
                  <span className="weight-label-compact" aria-hidden="true">
                    {variant.weight_label.split(/\s+/, 1)[0]}
                  </span>
                </button>
              ))}
            </div>
            <div className="product-buy-row">
              <p className="product-price">
                <span>Fiyat</span>
                <strong>
                  {formatCurrency(selectedVariant?.price || 0)}
                </strong>
              </p>
              <button
                className="add-button"
                type="button"
                disabled={!selectedVariant || selectedVariant.stock === 0}
                onClick={() => onAddToCart(product, selectedVariant)}
              >
                {selectedVariant?.stock === 0 ? 'Tükendi' : 'Sepete ekle'}
                <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9h12m-5-5 5 5-5 5" /></svg>
              </button>
            </div>
          </>
        )}
        {variants.length === 0 && <p className="variant-unavailable">Gramaj seçenekleri yakında.</p>}
      </div>
      <ProductDetailModal
        open={detailsOpen}
        product={product}
        artwork={<ProductArtwork category={product.category} name={product.name} />}
        selectedVariantId={selectedVariant?.id}
        onSelectVariant={setSelectedVariantId}
        onAddToCart={onAddToCart}
        onClose={closeDetails}
      />
    </article>
  )
}

function ProductSection({ onAddToCart }) {
  const [products, setProducts] = useState([])
  const [activeCategory, setActiveCategory] = useState('Tümü')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadProducts() {
      try {
        const result = await getProducts({ signal: controller.signal })
        setProducts(result)
        setError('')
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError('Ürünler şu an yüklenemedi. Bağlantınızı kontrol edip yeniden deneyin.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadProducts()
    return () => controller.abort()
  }, [])

  const filteredProducts =
    activeCategory === 'Tümü'
      ? products
      : products.filter((product) => product.category === activeCategory)

  return (
    <section className="products-section section-wrap" id="urunler">
      <div className="section-heading" data-reveal>
        <div>
          <p className="eyebrow"><span className="eyebrow-line" />USTANIN TEZGAHINDAN</p>
          <h2>İyi olanın <em>mevsimi yok.</em></h2>
        </div>
        <p className="section-intro">
          Her biri kendi usulünde hazırlanan, sofrada yerini bilen lezzetler.
          Size en uygun gramajı seçin.
        </p>
      </div>
      <div className="category-tabs" role="group" aria-label="Ürün kategorisi filtreleri">
        {categories.map((category) => (
          <button
            className={`category-tab${category === activeCategory ? ' category-active' : ''}`}
            key={category}
            type="button"
            aria-pressed={category === activeCategory}
            onClick={() => setActiveCategory(category)}
          >
            {category}
            {category === 'Tümü' && !loading && <span className="category-total">{products.length}</span>}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="product-grid" aria-label="Ürünler yükleniyor" aria-busy="true">
          {Array.from({ length: 6 }, (_, index) => (
            <div className="product-skeleton" key={index}>
              <div className="skeleton-image shimmer" />
              <div className="skeleton-line shimmer" />
              <div className="skeleton-line skeleton-short shimmer" />
              <div className="skeleton-line skeleton-button shimmer" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="product-message product-error" role="alert">
          <span className="message-symbol">!</span>
          <h3>Tezgâha şu an ulaşamıyoruz.</h3>
          <p>{error}</p>
          <button className="button button-outline" type="button" onClick={() => window.location.reload()}>
            Yeniden dene
          </button>
        </div>
      ) : filteredProducts.length ? (
        <div className="product-grid">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} onAddToCart={onAddToCart} />
          ))}
        </div>
      ) : (
        <div className="product-message">
          <span className="message-symbol">✳</span>
          <h3>{products.length ? 'Bu tezgahta henüz ürün yok.' : 'Tezgâh bugün boş.'}</h3>
          <p>{products.length ? 'Başka bir kategoriye göz atabilirsiniz.' : 'Ürünlerimiz yakında burada olacak.'}</p>
        </div>
      )}
      {!loading && !error && products.length > 0 && (
        <div className="products-footnote"><span />Her siparişiniz özenle ve taze olarak hazırlanır.</div>
      )}
    </section>
  )
}

export default ProductSection
