import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminLogin from '../components/AdminLogin.jsx'
import {
  clearAdminSession,
  createAdminProduct,
  createProductVariant,
  deleteAdminProduct,
  deleteProductVariant,
  getAdminProducts,
  getOrders,
  hasValidAdminSession,
  updateAdminProduct,
  updateOrderStatus,
  updateOrderShipping,
  updateProductVariant,
  uploadProductImage as uploadProductImageApi,
} from '../services/api.js'
import { productImageUrl } from '../config/api.js'
import { formatCurrency } from '../utils/formatCurrency.js'
import './admin.css'

const ORDER_STATUSES = ['Hazırlanıyor', 'Kargolandı', 'Teslim Edildi', 'İptal']
const PAYMENT_STATUSES = ['Ödeme Bekleniyor', 'Ödeme Başarısız']
const STATUS_FILTERS = ['Tümü', ...PAYMENT_STATUSES, ...ORDER_STATUSES]
const CARGO_COMPANIES = ['Yurtiçi Kargo', 'Aras Kargo', 'MNG Kargo', 'Sürat Kargo', 'PTT Kargo']

function formatOrderDate(value) {
  if (!value) return null

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return 'Tarih bilgisi yok'
  }
  return new Intl.DateTimeFormat('tr-TR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function hasDistinctDate(value, createdAt) {
  if (!value) return false
  const date = new Date(value).getTime()
  const createdDate = new Date(createdAt).getTime()
  return Number.isFinite(date) && Number.isFinite(createdDate) && date !== createdDate
}

function matchesOrderSearch(order, query) {
  const searchTerm = query.trim().toLocaleLowerCase('tr-TR')
  if (!searchTerm) return true

  const compactTerm = searchTerm.replace(/\s+/g, '')
  const textFields = [
    order.order_number,
    order.customer_name,
    order.customer_email,
    order.tracking_number,
    order.paytr_merchant_oid,
  ]
  const textMatch = textFields.some((value) => {
    const field = String(value || '').toLocaleLowerCase('tr-TR')
    return field.includes(searchTerm) || field.replace(/\s+/g, '').includes(compactTerm)
  })
  const phoneDigits = String(order.customer_phone || '').replace(/\D/g, '')
  const queryDigits = searchTerm.replace(/\D/g, '')
  const phoneMatch = queryDigits.length > 0 && phoneDigits.includes(queryDigits)

  return textMatch || phoneMatch
}

function statusClass(status) {
  if (status === 'Ödeme Bekleniyor') return 'payment-pending'
  if (status === 'Ödeme Başarısız') return 'payment-failed'
  if (status === 'Kargolandı') return 'shipped'
  if (status === 'Teslim Edildi') return 'delivered'
  if (status === 'İptal') return 'cancelled'
  return 'preparing'
}

function StatusSelect({ order, updating, onStatusChange }) {
  if (PAYMENT_STATUSES.includes(order.status)) {
    return (
      <span className={`admin-payment-status status-${statusClass(order.status)}`}>
        {order.status}
      </span>
    )
  }

  return (
    <label className={`admin-status-wrap status-${statusClass(order.status)}`}>
      <span className="sr-only">{order.order_number} siparişinin durumu</span>
      <select
        className="admin-status-select"
        value={order.status}
        disabled={updating}
        onChange={(event) => onStatusChange(order, event.target.value)}
        aria-label={`${order.order_number} siparişinin durumunu güncelle`}
      >
        {ORDER_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
      </select>
      {updating && <span className="status-spinner" aria-hidden="true" />}
    </label>
  )
}

function OrderItems({ items }) {
  if (!Array.isArray(items) || items.length === 0) {
    return <span className="admin-no-items">Ürün bilgisi yok</span>
  }

  return (
    <ul className="admin-order-items">
      {items.map((item, index) => (
        <li key={item.id || `${item.variant_id}-${index}`}>
          <span>{item.product_name}</span>
          <small>{item.weight_label} <b>×</b> {item.quantity}</small>
        </li>
      ))}
    </ul>
  )
}

function OrderAuditDetails({ order }) {
  const hasUpdatedAt = hasDistinctDate(order.updated_at, order.created_at)
  const hasDeliveredAt = hasDistinctDate(order.delivered_at, order.created_at)

  return (
    <div className="admin-order-audit">
      {hasUpdatedAt && (
        <span>Güncellendi: <time dateTime={order.updated_at}>{formatOrderDate(order.updated_at)}</time></span>
      )}
      {order.status === 'Teslim Edildi' && hasDeliveredAt && (
        <span>Teslim: <time dateTime={order.delivered_at}>{formatOrderDate(order.delivered_at)}</time></span>
      )}
      {order.paytr_merchant_oid && <span>PayTR işlem no: {order.paytr_merchant_oid}</span>}
    </div>
  )
}

function CustomerDetails({ order }) {
  return (
    <div className="admin-customer">
      <strong>{order.customer_name}</strong>
      <a href={`tel:${order.customer_phone}`}>{order.customer_phone}</a>
      {order.customer_email && <a href={`mailto:${order.customer_email}`}>{order.customer_email}</a>}
      <span>{order.customer_address}</span>
      {order.order_note && <p><b>Not:</b> {order.order_note}</p>}
    </div>
  )
}

function ShippingForm({ order, onSave, previewUrl }) {
  const [cargoCompany, setCargoCompany] = useState(order.cargo_company || CARGO_COMPANIES[0])
  const [trackingNumber, setTrackingNumber] = useState(order.tracking_number || '')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    try {
      const result = await onSave(order, {
        cargo_company: cargoCompany,
        tracking_number: trackingNumber,
      })
      if (!result) {
        return
      }
      setCargoCompany(result.cargo_company || cargoCompany)
      setTrackingNumber(result.tracking_number || trackingNumber)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="admin-shipping-form" onSubmit={handleSubmit}>
      <div className="admin-shipping-title">
        <strong>Kargo bilgisi</strong>
        {order.cargo_company && order.tracking_number && (
          <span>{order.cargo_company} · {order.tracking_number}</span>
        )}
      </div>
      <label>
        <span>Kargo firması</span>
        <select
          value={cargoCompany}
          onChange={(event) => setCargoCompany(event.target.value)}
          aria-label={`${order.order_number} kargo firması`}
        >
          {CARGO_COMPANIES.map((company) => <option key={company}>{company}</option>)}
        </select>
      </label>
      <label>
        <span>Takip numarası</span>
        <input
          type="text"
          value={trackingNumber}
          onChange={(event) => setTrackingNumber(event.target.value)}
          maxLength={100}
          required
          placeholder="Kargo takip numarası"
          aria-label={`${order.order_number} kargo takip numarası`}
        />
      </label>
      <button type="submit" disabled={saving || !trackingNumber.trim()}>
        {saving ? 'Kaydediliyor…' : 'Kargoyu Kaydet & Mail Gönder'}
      </button>
      {previewUrl && (
        <a className="admin-shipping-preview" href={previewUrl} target="_blank" rel="noreferrer">
          Test Mailini Önizle
        </a>
      )}
    </form>
  )
}

function OrderCard({ order, updating, onStatusChange, onShippingSave, shippingPreviewUrl }) {
  return (
    <article className="admin-order-card">
      <div className="admin-mobile-card-top">
        <div>
          <span className="admin-order-label">SİPARİŞ</span>
          <h3>#{order.order_number}</h3>
          <time>{formatOrderDate(order.created_at)}</time>
          <OrderAuditDetails order={order} />
        </div>
        <StatusSelect order={order} updating={updating} onStatusChange={onStatusChange} />
      </div>
      <div className="admin-card-section">
        <span className="admin-field-label">MÜŞTERİ</span>
        <CustomerDetails order={order} />
      </div>
      <div className="admin-card-section">
        <span className="admin-field-label">SİPARİŞ İÇERİĞİ</span>
        <OrderItems items={order.items} />
      </div>
      <div className="admin-card-section">
        <ShippingForm
          key={`${order.id}-${order.cargo_company || ''}-${order.tracking_number || ''}`}
          order={order}
          onSave={onShippingSave}
          previewUrl={shippingPreviewUrl}
        />
      </div>
      <div className="admin-mobile-card-total">
        <span>Kargo: {formatCurrency(order.shipping_fee || 0)}</span>
        <strong>Genel toplam: {formatCurrency(order.total_amount)}</strong>
      </div>
    </article>
  )
}

function KpiIcon({ type }) {
  if (type === 'orders') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5" />
      </svg>
    )
  }
  if (type === 'preparing') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7v5l3 2" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3v18M17 7.5c0-1.4-1.6-2.5-4-2.5S9 6.1 9 7.5 10.6 10 13 10s4 1.1 4 2.5-1.6 2.5-4 2.5-4-1.1-4-2.5" />
    </svg>
  )
}

const PRODUCT_CATEGORIES = ['Sucuk', 'Pastırma', 'Et & Köfte']

function ProductImageInput({ preview, onChange, required = false }) {
  return (
    <label className="admin-image-upload">
      {preview ? (
        <img src={preview} alt="Ürün görseli önizlemesi" />
      ) : (
        <span>Bilgisayardan görsel seçin</span>
      )}
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={onChange}
        required={required}
      />
      <small>JPG, PNG veya WEBP · En fazla 10 MB</small>
    </label>
  )
}

function ProductDetailsEditor({ product, onSave, onUploadImage, onCancel }) {
  const [name, setName] = useState(product.name)
  const [description, setDescription] = useState(product.description || '')
  const [category, setCategory] = useState(product.category)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(productImageUrl(product.image_url))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => () => {
    if (preview.startsWith('blob:')) URL.revokeObjectURL(preview)
  }, [preview])

  function chooseImage(event) {
    const selectedFile = event.target.files?.[0]
    if (!selectedFile) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(selectedFile.type) || selectedFile.size > 10 * 1024 * 1024) {
      setError('JPG, PNG veya WEBP biçiminde, en fazla 10 MB boyutunda görsel seçiniz.')
      setFile(null)
      setPreview(productImageUrl(product.image_url))
      event.target.value = ''
      return
    }
    setError('')
    setFile(selectedFile)
    setPreview(URL.createObjectURL(selectedFile))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const uploaded = file ? await onUploadImage(file) : null
      const saved = await onSave({
        name: name.trim(),
        description,
        category,
        image_url: uploaded?.image_url || product.image_url || '',
      })
      if (saved) onCancel()
      else setError('Ürün bilgileri kaydedilemedi.')
    } catch (saveError) {
      setError(saveError.message || 'Ürün bilgileri kaydedilemedi.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="admin-product-form" onSubmit={handleSubmit}>
      <label className="admin-product-field">
        <span>Ürün adı</span>
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={180} required />
      </label>
      <label className="admin-product-field">
        <span>Kategori</span>
        <select value={category} onChange={(event) => setCategory(event.target.value)} required>
          {PRODUCT_CATEGORIES.map((item) => <option key={item}>{item}</option>)}
        </select>
      </label>
      <label className="admin-product-field admin-description-field">
        <span>Açıklama</span>
        <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={5000} rows={3} />
      </label>
      <div className="admin-product-field">
        <span>Ürün fotoğrafı</span>
        <ProductImageInput preview={preview} onChange={chooseImage} />
      </div>
      <div className="admin-form-actions">
        {error && <p className="admin-form-error" role="alert">{error}</p>}
        <button className="admin-variant-save" type="submit" disabled={saving}>
          {saving ? 'Kaydediliyor…' : 'Bilgileri Kaydet'}
        </button>
        <button className="admin-secondary-button" type="button" onClick={onCancel}>Vazgeç</button>
      </div>
    </form>
  )
}

function NewProductForm({ onCreate, onUploadImage, onCancel }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState(PRODUCT_CATEGORIES[0])
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [variants, setVariants] = useState([{ weight_label: '', price: '', stock: '100' }])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => () => {
    if (preview.startsWith('blob:')) URL.revokeObjectURL(preview)
  }, [preview])

  function chooseImage(event) {
    const selectedFile = event.target.files?.[0]
    if (!selectedFile) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(selectedFile.type) || selectedFile.size > 10 * 1024 * 1024) {
      setError('JPG, PNG veya WEBP biçiminde, en fazla 10 MB boyutunda görsel seçiniz.')
      setFile(null)
      setPreview('')
      event.target.value = ''
      return
    }
    setError('')
    setFile(selectedFile)
    setPreview(URL.createObjectURL(selectedFile))
  }

  function updateVariant(index, key, value) {
    setVariants((current) => current.map((variant, variantIndex) =>
      variantIndex === index ? { ...variant, [key]: value } : variant,
    ))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const parsedVariants = variants.map((variant) => ({
      weight_label: variant.weight_label.trim(),
      price: variant.price === '' ? Number.NaN : Number(variant.price),
      stock: variant.stock === '' ? Number.NaN : Number(variant.stock),
    }))
    if (parsedVariants.some((variant) =>
      !variant.weight_label ||
      !Number.isFinite(variant.price) ||
      variant.price < 0 ||
      !Number.isSafeInteger(variant.stock) ||
      variant.stock < 0,
    )) {
      setError('Her gramaj için geçerli bir ad, fiyat ve stok giriniz.')
      return
    }

    setSaving(true)
    setError('')
    try {
      const uploaded = file ? await onUploadImage(file) : null
      const created = await onCreate({
        name: name.trim(),
        description,
        category,
        image_url: uploaded?.image_url || '',
        variants: parsedVariants,
      })
      if (created) onCancel()
      else setError('Ürün oluşturulamadı.')
    } catch (createError) {
      setError(createError.message || 'Ürün oluşturulamadı.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="admin-product-form admin-new-product-form" onSubmit={handleSubmit}>
      <div className="admin-product-form-heading">
        <h3>Yeni ürün bilgileri</h3>
        <button className="admin-secondary-button" type="button" onClick={onCancel}>Kapat</button>
      </div>
      <label className="admin-product-field">
        <span>Ürün adı</span>
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={180} required />
      </label>
      <label className="admin-product-field">
        <span>Kategori</span>
        <select value={category} onChange={(event) => setCategory(event.target.value)} required>
          {PRODUCT_CATEGORIES.map((item) => <option key={item}>{item}</option>)}
        </select>
      </label>
      <label className="admin-product-field admin-description-field">
        <span>Açıklama</span>
        <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={5000} rows={3} />
      </label>
      <div className="admin-product-field">
        <span>Ürün fotoğrafı</span>
        <ProductImageInput preview={preview} onChange={chooseImage} />
      </div>
      <div className="admin-new-variants">
        <div className="admin-variant-list-heading">
          <strong>Gramaj, fiyat ve stok</strong>
          <button
            className="admin-secondary-button"
            type="button"
            onClick={() => setVariants((current) => [...current, { weight_label: '', price: '', stock: '100' }])}
          >
            + Gramaj ekle
          </button>
        </div>
        {variants.map((variant, index) => (
          <div className="admin-new-variant-row" key={index}>
            <label className="admin-product-field">
              <span>Gramaj</span>
              <input value={variant.weight_label} onChange={(event) => updateVariant(index, 'weight_label', event.target.value)} maxLength={50} placeholder="500g" required />
            </label>
            <label className="admin-product-field">
              <span>Fiyat (TL)</span>
              <input type="number" min="0" step="0.01" value={variant.price} onChange={(event) => updateVariant(index, 'price', event.target.value)} required />
            </label>
            <label className="admin-product-field">
              <span>Stok</span>
              <input type="number" min="0" step="1" value={variant.stock} onChange={(event) => updateVariant(index, 'stock', event.target.value)} required />
            </label>
            {variants.length > 1 && (
              <button
                className="admin-delete-button"
                type="button"
                aria-label={`${variant.weight_label || 'Yeni'} gramaj satırını kaldır`}
                onClick={() => setVariants((current) => current.filter((_, variantIndex) => variantIndex !== index))}
              >
                Kaldır
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="admin-form-actions">
        {error && <p className="admin-form-error" role="alert">{error}</p>}
        <button className="admin-variant-save" type="submit" disabled={saving}>
          {saving ? 'Oluşturuluyor…' : 'Ürünü Oluştur'}
        </button>
        <button className="admin-secondary-button" type="button" onClick={onCancel}>Vazgeç</button>
      </div>
    </form>
  )
}

function ProductVariantRow({ product, variant, onSave, onDelete }) {
  const [weightLabel, setWeightLabel] = useState(variant.weight_label)
  const [price, setPrice] = useState(String(Number(variant.price)))
  const [stock, setStock] = useState(String(variant.stock))
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const parsedPrice = price.trim() === '' ? Number.NaN : Number(price)
    const parsedStock = stock.trim() === '' ? Number.NaN : Number(stock)
    if (!weightLabel.trim() || !Number.isFinite(parsedPrice) || !Number.isSafeInteger(parsedStock)) {
      return onSave(product, variant, { weight_label: weightLabel.trim(), price: parsedPrice, stock: parsedStock })
    }

    setSaving(true)
    try {
      await onSave(product, variant, { weight_label: weightLabel.trim(), price: parsedPrice, stock: parsedStock })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="admin-variant-row" onSubmit={handleSubmit}>
      <div className="admin-variant-label">
        <label className="admin-variant-input">
          <span>Gramaj</span>
          <input value={weightLabel} onChange={(event) => setWeightLabel(event.target.value)} maxLength={50} required />
        </label>
        <small>Varyant #{variant.id}</small>
      </div>
      <label className="admin-variant-input">
        <span>Fiyat (TL)</span>
        <input
          type="number"
          min="0"
          max="99999999.99"
          step="0.01"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          required
        />
      </label>
      <label className="admin-variant-input admin-stock-input">
        <span>Stok</span>
        <input
          type="number"
          min="0"
          step="1"
          value={stock}
          onChange={(event) => setStock(event.target.value)}
          required
        />
      </label>
      <button className="admin-variant-save" type="submit" disabled={saving}>
        {saving ? 'Kaydediliyor…' : 'Kaydet'}
      </button>
      <button
        className="admin-delete-button"
        type="button"
        onClick={() => onDelete(product, variant)}
      >
        Sil
      </button>
    </form>
  )
}

function AddProductVariant({ product, onCreate }) {
  const [open, setOpen] = useState(false)
  const [weightLabel, setWeightLabel] = useState('')
  const [price, setPrice] = useState('')
  const [stock, setStock] = useState('100')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    try {
      const created = await onCreate(product, {
        weight_label: weightLabel.trim(),
        price: Number(price),
        stock: Number(stock),
      })
      if (created) {
        setWeightLabel('')
        setPrice('')
        setStock('100')
        setOpen(false)
      } else {
        setError('Gramaj eklenemedi.')
      }
    } finally {
      setSaving(false)
    }
  }

  if (!open) {
    return (
      <button className="admin-add-variant-toggle" type="button" onClick={() => setOpen(true)}>
        + Yeni Gramaj Seçeneği Ekle
      </button>
    )
  }

  return (
    <form className="admin-add-variant-form" onSubmit={handleSubmit}>
      <label className="admin-product-field">
        <span>Gramaj adı</span>
        <input value={weightLabel} onChange={(event) => setWeightLabel(event.target.value)} maxLength={50} placeholder="500g" required />
      </label>
      <label className="admin-product-field">
        <span>Fiyat (TL)</span>
        <input type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} required />
      </label>
      <label className="admin-product-field">
        <span>Stok</span>
        <input type="number" min="0" step="1" value={stock} onChange={(event) => setStock(event.target.value)} required />
      </label>
      <button className="admin-variant-save" type="submit" disabled={saving}>
        {saving ? 'Ekleniyor…' : 'Gramajı Ekle'}
      </button>
      <button className="admin-secondary-button" type="button" onClick={() => setOpen(false)}>Vazgeç</button>
      {error && <p className="admin-form-error" role="alert">{error}</p>}
    </form>
  )
}

function ProductManagement({
  products,
  loading,
  error,
  onRetry,
  onSave,
  onCreate,
  onUpdate,
  onDelete,
  onCreateVariant,
  onDeleteVariant,
  onUploadImage,
}) {
  const [addingProduct, setAddingProduct] = useState(false)
  const [editingProductId, setEditingProductId] = useState(null)

  return (
    <section className="admin-products-section" aria-labelledby="admin-products-title">
      <div className="admin-orders-heading">
        <div>
          <p className="admin-eyebrow"><span />ÜRÜN KATALOĞU</p>
          <h2 id="admin-products-title">Ürünler &amp; Fiyatlar</h2>
        </div>
        <div className="admin-products-heading-actions">
          <p className="admin-products-note">Ürün bilgileri ve varyantları buradan yönetilir.</p>
          <button className="admin-variant-save" type="button" onClick={() => setAddingProduct((value) => !value)}>
            {addingProduct ? 'Yeni Ürünü Kapat' : '+ Yeni Ürün Ekle'}
          </button>
        </div>
      </div>
      {addingProduct && (
        <NewProductForm
          onCreate={onCreate}
          onUploadImage={onUploadImage}
          onCancel={() => setAddingProduct(false)}
        />
      )}
      {error ? (
        <div className="admin-state admin-error" role="alert">
          <span className="admin-state-symbol">!</span>
          <h3>Ürünlere ulaşılamadı</h3>
          <p>{error}</p>
          <button className="admin-retry" type="button" onClick={onRetry}>Yeniden dene</button>
        </div>
      ) : loading ? (
        <div className="admin-table-frame" aria-label="Ürünler yükleniyor" aria-busy="true">
          <div className="admin-loading-rows">
            {Array.from({ length: 5 }, (_, index) => <div className="admin-loading-row" key={index} />)}
          </div>
        </div>
      ) : (
        <div className="admin-products-list">
          {products.map((product) => (
            <article className="admin-product-card" key={product.id}>
              <div className="admin-product-heading">
                {product.image_url ? (
                  <img className="admin-product-thumbnail" src={productImageUrl(product.image_url)} alt="" />
                ) : (
                  <div className="admin-product-thumbnail admin-product-thumbnail-empty" aria-hidden="true">YK</div>
                )}
                <div>
                  <span>{product.category}</span>
                  <h3>{product.name}</h3>
                </div>
                <div className="admin-product-actions">
                  <small>{product.variants.length} varyant</small>
                  <button
                    className="admin-secondary-button"
                    type="button"
                    onClick={() => setEditingProductId((id) => id === product.id ? null : product.id)}
                  >
                    Bilgileri &amp; Fotoğrafı Düzenle
                  </button>
                  <button
                    className="admin-delete-button"
                    type="button"
                    onClick={() => {
                      if (window.confirm(`"${product.name}" ürününü silmek istediğinize emin misiniz? Sipariş geçmişinde kullanıldıysa arşivlenir.`)) {
                        onDelete(product)
                      }
                    }}
                  >
                    Ürünü Sil
                  </button>
                </div>
              </div>
              {editingProductId === product.id && (
                <ProductDetailsEditor
                  key={product.id}
                  product={product}
                  onSave={(details) => onUpdate(product, details)}
                  onUploadImage={onUploadImage}
                  onCancel={() => setEditingProductId(null)}
                />
              )}
              <div className="admin-variants">
                {product.variants.map((variant) => (
                  <ProductVariantRow
                    key={`${variant.id}-${variant.weight_label}-${variant.price}-${variant.stock}`}
                    product={product}
                    variant={variant}
                    onSave={onSave}
                    onDelete={(currentProduct, currentVariant) => {
                      if (window.confirm(`${currentVariant.weight_label} gramajını silmek istediğinize emin misiniz?`)) {
                        onDeleteVariant(currentProduct, currentVariant)
                      }
                    }}
                  />
                ))}
              </div>
              <AddProductVariant product={product} onCreate={onCreateVariant} />
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

function AdminPage() {
  const [authenticated, setAuthenticated] = useState(hasValidAdminSession)
  const [activeTab, setActiveTab] = useState('orders')
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const [products, setProducts] = useState([])
  const [productsLoading, setProductsLoading] = useState(false)
  const [productsError, setProductsError] = useState('')
  const [productsReloadToken, setProductsReloadToken] = useState(0)
  const [filter, setFilter] = useState('Tümü')
  const [search, setSearch] = useState('')
  const [updatingOrderId, setUpdatingOrderId] = useState(null)
  const [shippingPreviews, setShippingPreviews] = useState({})
  const [notice, setNotice] = useState(null)
  const noticeTimeout = useRef(null)

  const showNotice = useCallback((message, type = 'success') => {
    setNotice({ message, type })
    window.clearTimeout(noticeTimeout.current)
    noticeTimeout.current = window.setTimeout(() => setNotice(null), 3600)
  }, [])

  useEffect(() => {
    function handleUnauthorized() {
      setAuthenticated(false)
      setOrders([])
      setProducts([])
      setError('')
    }
    window.addEventListener('yakaci:admin-unauthorized', handleUnauthorized)
    return () => window.removeEventListener('yakaci:admin-unauthorized', handleUnauthorized)
  }, [])

  useEffect(() => {
    if (!authenticated) {
      return undefined
    }

    const controller = new AbortController()

    async function loadOrders() {
      try {
        setError('')
        setLoading(true)
        const result = await getOrders({ signal: controller.signal })
        setOrders(result)
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(requestError instanceof TypeError
            ? 'Sunucuya bağlanılamadı. Bağlantınızı kontrol edip yeniden deneyin.'
            : requestError.message)
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadOrders()
    return () => controller.abort()
  }, [authenticated, reloadToken])

  useEffect(() => {
    if (!authenticated || activeTab !== 'products') {
      return undefined
    }
    const controller = new AbortController()

    async function loadProducts() {
      try {
        setProductsError('')
        setProductsLoading(true)
        const result = await getAdminProducts({ signal: controller.signal })
        setProducts(result)
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setProductsError(requestError instanceof TypeError
            ? 'Sunucuya bağlanılamadı. Bağlantınızı kontrol edip yeniden deneyin.'
            : requestError.message)
        }
      } finally {
        if (!controller.signal.aborted) {
          setProductsLoading(false)
        }
      }
    }

    loadProducts()
    return () => controller.abort()
  }, [authenticated, activeTab, productsReloadToken])

  useEffect(() => () => window.clearTimeout(noticeTimeout.current), [])

  const preparingCount = orders.filter((order) => order.status === 'Hazırlanıyor').length
  const completedOrderCount = orders.filter((order) => order.status !== 'Ödeme Bekleniyor').length
  const revenue = orders.reduce(
    (total, order) => total + (
      ['Hazırlanıyor', 'Kargolandı', 'Teslim Edildi'].includes(order.status)
        ? Number(order.total_amount) || 0
        : 0
    ),
    0,
  )

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesStatus = filter === 'Tümü'
        ? order.status !== 'Ödeme Bekleniyor'
        : order.status === filter
      return matchesStatus && matchesOrderSearch(order, search)
    })
  }, [orders, filter, search])

  function refreshOrders() {
    setLoading(true)
    setReloadToken((token) => token + 1)
  }

  async function changeOrderStatus(order, status) {
    setUpdatingOrderId(order.id)
    try {
      const result = await updateOrderStatus(order.id, status)
      if (result.status !== status) {
        throw new Error('Sipariş durumu beklenen şekilde güncellenemedi.')
      }
      setOrders((currentOrders) =>
        currentOrders.map((currentOrder) =>
          currentOrder.id === order.id
            ? {
                ...currentOrder,
                ...result,
                delivered_at: Object.hasOwn(result, 'delivered_at')
                  ? result.delivered_at
                  : status === 'Teslim Edildi'
                    ? (currentOrder.delivered_at || result.updated_at || new Date().toISOString())
                    : null,
              }
            : currentOrder,
        ),
      )
      showNotice(`${order.order_number} siparişinin durumu güncellendi.`)
    } catch (requestError) {
      showNotice(
        requestError instanceof TypeError
          ? 'Sunucuya bağlanılamadı. Durum güncellenemedi.'
          : requestError.message,
        'error',
      )
    } finally {
      setUpdatingOrderId(null)
    }
  }

  async function saveOrderShipping(order, shippingDetails) {
    try {
      const result = await updateOrderShipping(order.id, shippingDetails)
      setOrders((currentOrders) => currentOrders.map((currentOrder) => (
        currentOrder.id === order.id
          ? {
              ...currentOrder,
              cargo_company: result.cargo_company,
              tracking_number: result.tracking_number,
              status: result.status,
              updated_at: result.updated_at || currentOrder.updated_at,
              delivered_at: Object.hasOwn(result, 'delivered_at') ? result.delivered_at : null,
            }
          : currentOrder
      )))
      setShippingPreviews((currentPreviews) => {
        if (!result.emailPreviewUrl) {
          const nextPreviews = { ...currentPreviews }
          delete nextPreviews[order.id]
          return nextPreviews
        }
        return { ...currentPreviews, [order.id]: result.emailPreviewUrl }
      })
      if (result.demo) {
        showNotice('Kargo bilgisi demo modunda kaydedildi; e-posta gönderilmedi.')
      } else if (result.emailTestMode) {
        showNotice('Test e-postası hazırlandı; müşteriye gönderilmedi.')
      } else if (result.emailSent) {
        showNotice('Kargo kaydedildi ve müşteriye mail gönderildi')
      } else {
        showNotice(result.emailError || 'Kargo kaydedildi ancak e-posta gönderilemedi.', 'error')
      }
      return result
    } catch (requestError) {
      showNotice(
        requestError instanceof TypeError
          ? 'Sunucuya bağlanılamadı. Kargo bilgisi kaydedilemedi.'
          : requestError.message,
        'error',
      )
      return null
    }
  }

  function logout() {
    clearAdminSession()
    setAuthenticated(false)
    setOrders([])
    setProducts([])
    setActiveTab('orders')
  }

  async function saveProductVariant(product, variant, values) {
    if (!values.weight_label || values.weight_label.length > 50) {
      showNotice('Gramaj adı 1 ile 50 karakter arasında olmalıdır.', 'error')
      return null
    }
    if (
      !Number.isFinite(values.price) ||
      values.price < 0 ||
      Math.abs(values.price * 100 - Math.round(values.price * 100)) > 1e-7
    ) {
      showNotice('Fiyat 0 veya daha yüksek ve en fazla iki ondalık basamaklı olmalıdır.', 'error')
      return
    }
    if (!Number.isSafeInteger(values.stock) || values.stock < 0) {
      showNotice('Stok sıfır veya daha yüksek bir tam sayı olmalıdır.', 'error')
      return
    }

    try {
      const updatedVariant = await updateProductVariant(variant.id, values)
      setProducts((currentProducts) => currentProducts.map((currentProduct) => (
        currentProduct.id !== product.id
          ? currentProduct
          : {
              ...currentProduct,
              variants: currentProduct.variants.map((currentVariant) =>
                currentVariant.id === updatedVariant.id ? updatedVariant : currentVariant,
              ),
            }
      )))
      showNotice('Güncellendi')
      return updatedVariant
    } catch (requestError) {
      showNotice(requestError instanceof TypeError
        ? 'Sunucuya bağlanılamadı. Değişiklik kaydedilemedi.'
        : requestError.message, 'error')
      return null
    }
  }

  async function createProduct(productInput) {
    try {
      const createdProduct = await createAdminProduct(productInput)
      setProducts((currentProducts) => [...currentProducts, createdProduct])
      showNotice('Ürün oluşturuldu.')
      return createdProduct
    } catch (requestError) {
      showNotice(requestError instanceof TypeError
        ? 'Sunucuya bağlanılamadı. Ürün oluşturulamadı.'
        : requestError.message, 'error')
      return null
    }
  }

  async function updateProduct(product, details) {
    try {
      const updatedProduct = await updateAdminProduct(product.id, details)
      setProducts((currentProducts) => currentProducts.map((currentProduct) =>
        currentProduct.id === product.id
          ? { ...currentProduct, ...updatedProduct, variants: currentProduct.variants }
          : currentProduct,
      ))
      showNotice('Ürün bilgileri güncellendi.')
      return updatedProduct
    } catch (requestError) {
      showNotice(requestError instanceof TypeError
        ? 'Sunucuya bağlanılamadı. Ürün güncellenemedi.'
        : requestError.message, 'error')
      return null
    }
  }

  async function removeProduct(product) {
    try {
      const result = await deleteAdminProduct(product.id)
      setProducts((currentProducts) => currentProducts.filter((entry) => entry.id !== product.id))
      showNotice(result.archived ? 'Ürün sipariş geçmişi nedeniyle arşivlendi.' : 'Ürün silindi.')
    } catch (requestError) {
      showNotice(requestError instanceof TypeError
        ? 'Sunucuya bağlanılamadı. Ürün silinemedi.'
        : requestError.message, 'error')
    }
  }

  async function addProductVariant(product, values) {
    try {
      const variant = await createProductVariant(product.id, values)
      setProducts((currentProducts) => currentProducts.map((currentProduct) =>
        currentProduct.id === product.id
          ? { ...currentProduct, variants: [...currentProduct.variants, variant] }
          : currentProduct,
      ))
      showNotice('Yeni gramaj seçeneği eklendi.')
      return variant
    } catch (requestError) {
      showNotice(requestError instanceof TypeError
        ? 'Sunucuya bağlanılamadı. Gramaj eklenemedi.'
        : requestError.message, 'error')
      return null
    }
  }

  async function removeProductVariant(product, variant) {
    try {
      await deleteProductVariant(variant.id)
      setProducts((currentProducts) => currentProducts.map((currentProduct) =>
        currentProduct.id === product.id
          ? {
              ...currentProduct,
              variants: currentProduct.variants.filter((entry) => entry.id !== variant.id),
            }
          : currentProduct,
      ))
      showNotice('Gramaj seçeneği silindi.')
    } catch (requestError) {
      showNotice(requestError instanceof TypeError
        ? 'Sunucuya bağlanılamadı. Gramaj silinemedi.'
        : requestError.message, 'error')
    }
  }

  if (!authenticated) {
    return <AdminLogin onSuccess={() => setAuthenticated(true)} />
  }

  return (
    <main className="admin-page">
      <header className="admin-header">
        <div className="admin-header-inner">
          <Link className="admin-back-link" to="/">
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16 10H4m5-5-5 5 5 5" /></svg>
            <span>Mağazaya dön</span>
          </Link>
          <Link className="admin-wordmark" to="/" aria-label="Seydi Yakacı mağazası">
            <span>SEYDİ YAKACI</span>
            <small>S U C U K L A R I</small>
          </Link>
          <div className="admin-header-actions">
            <button
              className="admin-refresh"
              type="button"
              onClick={activeTab === 'products'
                ? () => setProductsReloadToken((token) => token + 1)
                : refreshOrders}
              disabled={activeTab === 'products' ? productsLoading : loading}
            >
              <svg
                className={(activeTab === 'products' ? productsLoading : loading) ? 'refresh-spinning' : ''}
                viewBox="0 0 20 20"
                aria-hidden="true"
              >
                <path d="M16 8a6.5 6.5 0 0 0-11.2-2L3 8m0-4v4h4m-3 4a6.5 6.5 0 0 0 11.2 2L17 12m0 4v-4h-4" />
              </svg>
              Yenile
            </button>
            <button className="admin-logout" type="button" onClick={logout}>Çıkış Yap</button>
          </div>
        </div>
      </header>

      <div className="admin-main">
        <section className="admin-title-row">
          <div>
            <p className="admin-eyebrow"><span />YÖNETİM PANELİ</p>
            <h1>Seydi Yakacı <em>— Sipariş Yönetimi</em></h1>
            <p className="admin-subtitle">Siparişleri takip edin, hazırlık sürecini kolayca yönetin.</p>
          </div>
          {activeTab === 'orders' && !loading && !error && (
            <span className="admin-updated-count">{completedOrderCount} sipariş kayıtlı</span>
          )}
        </section>

        <div className="admin-tabs" role="tablist" aria-label="Yönetim bölümleri">
          <button
            id="admin-orders-tab"
            className={activeTab === 'orders' ? 'admin-tab admin-tab-active' : 'admin-tab'}
            type="button"
            role="tab"
            aria-selected={activeTab === 'orders'}
            aria-controls="admin-tab-panel"
            onClick={() => setActiveTab('orders')}
          >
            Siparişler
          </button>
          <button
            id="admin-products-tab"
            className={activeTab === 'products' ? 'admin-tab admin-tab-active' : 'admin-tab'}
            type="button"
            role="tab"
            aria-selected={activeTab === 'products'}
            aria-controls="admin-tab-panel"
            onClick={() => setActiveTab('products')}
          >
            Ürünler &amp; Fiyatlar
          </button>
        </div>

        <div
          id="admin-tab-panel"
          role="tabpanel"
          aria-labelledby={activeTab === 'orders' ? 'admin-orders-tab' : 'admin-products-tab'}
        >
          {activeTab === 'orders' ? (
            <>
        <section className="admin-kpis" aria-label="Sipariş özeti">
          <article className="admin-kpi">
            <div className="admin-kpi-top">
              <span>Toplam sipariş sayısı</span>
              <span className="admin-kpi-icon"><KpiIcon type="orders" /></span>
            </div>
            <strong>{loading ? '—' : completedOrderCount}</strong>
            <span className="admin-kpi-caption">Tüm zamanlar</span>
          </article>
          <article className="admin-kpi">
            <div className="admin-kpi-top">
              <span>Hazırlanan siparişler</span>
              <span className="admin-kpi-icon"><KpiIcon type="preparing" /></span>
            </div>
            <strong>{loading ? '—' : preparingCount}</strong>
            <span className="admin-kpi-caption">Hazırlanıyor durumunda</span>
          </article>
          <article className="admin-kpi admin-kpi-revenue">
            <div className="admin-kpi-top">
              <span>Toplam ciro</span>
              <span className="admin-kpi-icon"><KpiIcon type="revenue" /></span>
            </div>
            <strong>{loading ? '—' : formatCurrency(revenue)}</strong>
            <span className="admin-kpi-caption">İptal edilen siparişler hariç</span>
          </article>
        </section>

        <section className="admin-orders-section" aria-labelledby="admin-orders-title">
          <div className="admin-orders-heading">
            <div>
              <p className="admin-eyebrow"><span />SİPARİŞ DEFTERİ</p>
              <h2 id="admin-orders-title">Gelen siparişler</h2>
            </div>
            <label className="admin-search">
              <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.8" cy="8.8" r="5.8" /><path d="m13.2 13.2 4 4" /></svg>
              <input
                type="search"
                placeholder="Sipariş, ad, telefon, e-posta, takip veya PayTR no ara"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Tüm siparişlerde sipariş no, müşteri, telefon, e-posta, takip numarası veya PayTR işlem numarası ara"
              />
              {search && (
                <button type="button" onClick={() => setSearch('')} aria-label="Aramayı temizle">×</button>
              )}
            </label>
          </div>

          <div className="admin-filters" role="group" aria-label="Sipariş durumuna göre filtrele">
            {STATUS_FILTERS.map((status) => (
              <button
                className={`admin-filter${filter === status ? ' admin-filter-active' : ''}`}
                key={status}
                type="button"
                aria-pressed={filter === status}
                onClick={() => setFilter(status)}
              >
                {status}
                {status === 'Tümü' && !loading && <span>{completedOrderCount}</span>}
              </button>
            ))}
          </div>

          {error ? (
            <div className="admin-state admin-error" role="alert">
              <span className="admin-state-symbol">!</span>
              <h3>Siparişlere ulaşılamadı</h3>
              <p>{error}</p>
              <button className="admin-retry" type="button" onClick={refreshOrders}>Yeniden dene</button>
            </div>
          ) : loading ? (
            <div className="admin-table-frame" aria-label="Siparişler yükleniyor" aria-busy="true">
              <div className="admin-loading-rows">
                {Array.from({ length: 5 }, (_, index) => <div className="admin-loading-row" key={index} />)}
              </div>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="admin-state">
              <span className="admin-state-symbol">✳</span>
              <h3>{orders.length === 0 ? 'Henüz sipariş yok.' : 'Aramanızla eşleşen sipariş bulunamadı.'}</h3>
              <p>{orders.length === 0 ? 'Yeni siparişler burada görüntülenecek.' : 'Filtreyi veya arama terimini değiştirebilirsiniz.'}</p>
            </div>
          ) : (
            <>
              <div className="admin-table-frame">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th scope="col">Sipariş no / tarih</th>
                      <th scope="col">Müşteri bilgisi</th>
                      <th scope="col">Sipariş içeriği</th>
                      <th scope="col">Toplam tutar</th>
                      <th scope="col">Durum</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((order) => (
                      <Fragment key={`${order.id}-${order.cargo_company || ''}-${order.tracking_number || ''}`}>
                        <tr>
                          <td>
                            <strong className="admin-order-number">#{order.order_number}</strong>
                            <time className="admin-order-date">{formatOrderDate(order.created_at)}</time>
                            <OrderAuditDetails order={order} />
                          </td>
                          <td><CustomerDetails order={order} /></td>
                          <td><OrderItems items={order.items} /></td>
                          <td>
                            <strong className="admin-order-total">{formatCurrency(order.total_amount)}</strong>
                            <small className="admin-order-shipping">Kargo: {formatCurrency(order.shipping_fee || 0)}</small>
                          </td>
                          <td>
                            <StatusSelect
                              order={order}
                              updating={updatingOrderId === order.id}
                              onStatusChange={changeOrderStatus}
                            />
                          </td>
                        </tr>
                        <tr className="admin-cargo-row">
                          <td colSpan={5}>
                            <ShippingForm
                              key={`${order.id}-${order.cargo_company || ''}-${order.tracking_number || ''}`}
                              order={order}
                              onSave={saveOrderShipping}
                              previewUrl={shippingPreviews[order.id]}
                            />
                          </td>
                        </tr>
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="admin-mobile-orders">
                {filteredOrders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    updating={updatingOrderId === order.id}
                    onStatusChange={changeOrderStatus}
                    onShippingSave={saveOrderShipping}
                    shippingPreviewUrl={shippingPreviews[order.id]}
                  />
                ))}
              </div>
            </>
          )}
          {!loading && !error && filteredOrders.length > 0 && (
            <p className="admin-list-footnote">
              <span /> En yeni siparişler listenin üstünde görüntülenir.
            </p>
          )}
        </section>
            </>
          ) : (
            <ProductManagement
              products={products}
              loading={productsLoading}
              error={productsError}
              onRetry={() => setProductsReloadToken((token) => token + 1)}
              onSave={saveProductVariant}
              onCreate={createProduct}
              onUpdate={updateProduct}
              onDelete={removeProduct}
              onCreateVariant={addProductVariant}
              onDeleteVariant={removeProductVariant}
              onUploadImage={uploadProductImageApi}
            />
          )}
        </div>
      </div>

      {notice && (
        <div className={`admin-toast admin-toast-${notice.type}`} role="status" aria-live="polite">
          <span aria-hidden="true">{notice.type === 'success' ? '✓' : '!'}</span>
          {notice.message}
        </div>
      )}
    </main>
  )
}

export default AdminPage
