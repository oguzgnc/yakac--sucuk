import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiUrl } from '../config/api.js'
import { formatCurrency } from '../utils/formatCurrency.js'
import './admin.css'

const ORDER_STATUSES = ['Hazırlanıyor', 'Kargolandı', 'Teslim Edildi', 'İptal']
const STATUS_FILTERS = ['Tümü', ...ORDER_STATUSES]

async function readJson(response) {
  try {
    return await response.json()
  } catch {
    throw new Error('Sunucudan geçerli bir yanıt alınamadı.')
  }
}

function formatOrderDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return 'Tarih bilgisi yok'
  }
  return new Intl.DateTimeFormat('tr-TR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function statusClass(status) {
  if (status === 'Kargolandı') return 'shipped'
  if (status === 'Teslim Edildi') return 'delivered'
  if (status === 'İptal') return 'cancelled'
  return 'preparing'
}

function StatusSelect({ order, updating, onStatusChange }) {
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

function CustomerDetails({ order }) {
  return (
    <div className="admin-customer">
      <strong>{order.customer_name}</strong>
      <a href={`tel:${order.customer_phone}`}>{order.customer_phone}</a>
      <span>{order.customer_address}</span>
      {order.order_note && <p><b>Not:</b> {order.order_note}</p>}
    </div>
  )
}

function OrderCard({ order, updating, onStatusChange }) {
  return (
    <article className="admin-order-card">
      <div className="admin-mobile-card-top">
        <div>
          <span className="admin-order-label">SİPARİŞ</span>
          <h3>#{order.order_number}</h3>
          <time>{formatOrderDate(order.created_at)}</time>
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
      <div className="admin-mobile-card-total">
        <span>Toplam tutar</span>
        <strong>{formatCurrency(order.total_amount)}</strong>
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

function AdminPage() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const [filter, setFilter] = useState('Tümü')
  const [search, setSearch] = useState('')
  const [updatingOrderId, setUpdatingOrderId] = useState(null)
  const [notice, setNotice] = useState(null)
  const noticeTimeout = useRef(null)

  const showNotice = useCallback((message, type = 'success') => {
    setNotice({ message, type })
    window.clearTimeout(noticeTimeout.current)
    noticeTimeout.current = window.setTimeout(() => setNotice(null), 3600)
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    async function loadOrders() {
      try {
        setError('')
        const response = await fetch(apiUrl('/api/orders'), {
          signal: controller.signal,
        })
        const result = await readJson(response)
        if (!response.ok) {
          throw new Error(result.error || 'Siparişler alınamadı.')
        }
        if (!Array.isArray(result)) {
          throw new Error('Sipariş servisi beklenen formatta yanıt vermedi.')
        }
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
  }, [reloadToken])

  useEffect(() => () => window.clearTimeout(noticeTimeout.current), [])

  const preparingCount = orders.filter((order) => order.status === 'Hazırlanıyor').length
  const revenue = orders.reduce(
    (total, order) => total + (order.status === 'İptal' ? 0 : Number(order.total_amount) || 0),
    0,
  )

  const filteredOrders = useMemo(() => {
    const searchTerm = search.trim().toLocaleLowerCase('tr-TR')
    return orders.filter((order) => {
      const matchesStatus = filter === 'Tümü' || order.status === filter
      const matchesSearch =
        !searchTerm ||
        String(order.order_number || '').toLocaleLowerCase('tr-TR').includes(searchTerm) ||
        String(order.customer_name || '').toLocaleLowerCase('tr-TR').includes(searchTerm)
      return matchesStatus && matchesSearch
    })
  }, [orders, filter, search])

  function refreshOrders() {
    setLoading(true)
    setReloadToken((token) => token + 1)
  }

  async function changeOrderStatus(order, status) {
    setUpdatingOrderId(order.id)
    try {
      const response = await fetch(apiUrl(`/api/orders/${order.id}/status`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      const result = await readJson(response)
      if (!response.ok) {
        throw new Error(result.error || 'Sipariş durumu güncellenemedi.')
      }
      if (result.status !== status) {
        throw new Error('Sipariş durumu beklenen şekilde güncellenemedi.')
      }

      setOrders((currentOrders) =>
        currentOrders.map((currentOrder) =>
          currentOrder.id === order.id ? { ...currentOrder, status: result.status } : currentOrder,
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
          <button className="admin-refresh" type="button" onClick={refreshOrders} disabled={loading}>
            <svg className={loading ? 'refresh-spinning' : ''} viewBox="0 0 20 20" aria-hidden="true">
              <path d="M16 8a6.5 6.5 0 0 0-11.2-2L3 8m0-4v4h4m-3 4a6.5 6.5 0 0 0 11.2 2L17 12m0 4v-4h-4" />
            </svg>
            Yenile
          </button>
        </div>
      </header>

      <div className="admin-main">
        <section className="admin-title-row">
          <div>
            <p className="admin-eyebrow"><span />YÖNETİM PANELİ</p>
            <h1>Seydi Yakacı <em>— Sipariş Yönetimi</em></h1>
            <p className="admin-subtitle">Siparişleri takip edin, hazırlık sürecini kolayca yönetin.</p>
          </div>
          {!loading && !error && (
            <span className="admin-updated-count">{orders.length} sipariş kayıtlı</span>
          )}
        </section>

        <section className="admin-kpis" aria-label="Sipariş özeti">
          <article className="admin-kpi">
            <div className="admin-kpi-top">
              <span>Toplam sipariş sayısı</span>
              <span className="admin-kpi-icon"><KpiIcon type="orders" /></span>
            </div>
            <strong>{loading ? '—' : orders.length}</strong>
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
                placeholder="Sipariş no veya müşteri ara"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Sipariş numarası veya müşteri adına göre ara"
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
                {status === 'Tümü' && !loading && <span>{orders.length}</span>}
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
                      <tr key={order.id}>
                        <td>
                          <strong className="admin-order-number">#{order.order_number}</strong>
                          <time className="admin-order-date">{formatOrderDate(order.created_at)}</time>
                        </td>
                        <td><CustomerDetails order={order} /></td>
                        <td><OrderItems items={order.items} /></td>
                        <td><strong className="admin-order-total">{formatCurrency(order.total_amount)}</strong></td>
                        <td>
                          <StatusSelect
                            order={order}
                            updating={updatingOrderId === order.id}
                            onStatusChange={changeOrderStatus}
                          />
                        </td>
                      </tr>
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
