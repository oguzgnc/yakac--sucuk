import { apiUrl } from '../config/api.js'
import mockProducts from '../data/mockProducts.js'

const DEMO_ORDERS_KEY = 'yakaci_demo_orders'
const ORDER_STATUSES = ['Hazırlanıyor', 'Kargolandı', 'Teslim Edildi', 'İptal']

async function requestJson(path, options) {
  const response = await fetch(apiUrl(path), options)
  let result

  try {
    result = await response.json()
  } catch {
    throw new Error('Sunucudan geçerli bir yanıt alınamadı.')
  }

  if (!response.ok) {
    throw new Error(result.error || 'İstek tamamlanamadı.')
  }

  return result
}

function isNetworkError(error) {
  return error instanceof TypeError
}

function readDemoOrders() {
  const storedOrders = window.localStorage.getItem(DEMO_ORDERS_KEY)
  if (!storedOrders) {
    return []
  }

  try {
    const orders = JSON.parse(storedOrders)
    if (!Array.isArray(orders)) {
      throw new Error('Sipariş verisi bir dizi değil.')
    }
    return orders
  } catch (error) {
    console.error('Demo siparişleri okunamadı:', error)
    throw new Error('Tarayıcıdaki demo sipariş verisi okunamadı.')
  }
}

function writeDemoOrders(orders) {
  try {
    window.localStorage.setItem(DEMO_ORDERS_KEY, JSON.stringify(orders))
  } catch (error) {
    console.error('Demo siparişleri kaydedilemedi:', error)
    throw new Error('Demo siparişi tarayıcıya kaydedilemedi.')
  }
}

function createDemoOrder(orderInput) {
  if (
    typeof orderInput.customer_name !== 'string' ||
    !orderInput.customer_name.trim() ||
    typeof orderInput.customer_phone !== 'string' ||
    !orderInput.customer_phone.trim() ||
    typeof orderInput.customer_address !== 'string' ||
    !orderInput.customer_address.trim()
  ) {
    throw new Error('Sipariş için ad, telefon ve teslimat adresi gereklidir.')
  }
  if (!Array.isArray(orderInput.items) || orderInput.items.length === 0) {
    throw new Error('Sipariş oluşturmak için en az bir ürün gereklidir.')
  }

  const orders = readDemoOrders()
  const quantitiesByVariant = new Map()

  for (const item of orderInput.items) {
    if (
      !item ||
      !Number.isSafeInteger(item.variant_id) ||
      item.variant_id <= 0 ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity <= 0
    ) {
      throw new Error('Sipariş içeriğinde geçersiz ürün bilgisi var.')
    }
    const quantity = (quantitiesByVariant.get(item.variant_id) || 0) + item.quantity
    if (!Number.isSafeInteger(quantity)) {
      throw new Error('Sipariş miktarı geçersiz.')
    }
    quantitiesByVariant.set(item.variant_id, quantity)
  }

  const variantsById = new Map(
    mockProducts.flatMap((product) =>
      product.variants.map((variant) => [
        variant.id,
        { ...variant, product_id: product.id, product_name: product.name },
      ]),
    ),
  )

  let nextItemId = orders.reduce(
    (maxId, order) => Math.max(maxId, ...(order.items || []).map((item) => Number(item.id) || 0)),
    0,
  )
  const orderItems = [...quantitiesByVariant].map(([variantId, quantity]) => {
    const variant = variantsById.get(variantId)
    if (!variant) {
      throw new Error('Demo siparişinde eşleşen bir ürün bulunamadı.')
    }

    nextItemId += 1
    return {
      id: nextItemId,
      product_id: variant.product_id,
      variant_id: variant.id,
      product_name: variant.product_name,
      weight_label: variant.weight_label,
      unit_price: variant.price,
      quantity,
    }
  })

  const nextId = orders.reduce((maxId, order) => Math.max(maxId, Number(order.id) || 0), 0) + 1
  const nextOrderNumber = orders.reduce((maxNumber, order) => {
    const match = /^YKC-(\d+)$/.exec(order.order_number || '')
    return match ? Math.max(maxNumber, Number(match[1])) : maxNumber
  }, 1000) + 1
  const totalCents = orderItems.reduce(
    (total, item) => total + Math.round(item.unit_price * 100) * item.quantity,
    0,
  )
  const order = {
    id: nextId,
    order_number: `YKC-${nextOrderNumber}`,
    customer_name: orderInput.customer_name,
    customer_phone: orderInput.customer_phone,
    customer_address: orderInput.customer_address,
    order_note: orderInput.order_note || null,
    total_amount: totalCents / 100,
    status: 'Hazırlanıyor',
    created_at: new Date().toISOString(),
    items: orderItems,
  }

  writeDemoOrders([order, ...orders])

  return {
    id: order.id,
    order_number: order.order_number,
    total_amount: order.total_amount,
    status: order.status,
    created_at: order.created_at,
  }
}

export async function getProducts({ signal } = {}) {
  try {
    const products = await requestJson('/api/products', { signal })
    if (!Array.isArray(products)) {
      throw new Error('Ürün servisi beklenen formatta yanıt vermedi.')
    }
    return products
  } catch (error) {
    if (error.name === 'AbortError') {
      throw error
    }
    if (isNetworkError(error)) {
      return mockProducts
    }
    throw error
  }
}

export async function createOrder(orderInput) {
  try {
    return await requestJson('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderInput),
    })
  } catch (error) {
    if (!isNetworkError(error)) {
      throw error
    }
    return createDemoOrder(orderInput)
  }
}

export async function getOrders({ signal } = {}) {
  try {
    const orders = await requestJson('/api/orders', { signal })
    if (!Array.isArray(orders)) {
      throw new Error('Sipariş servisi beklenen formatta yanıt vermedi.')
    }
    return orders
  } catch (error) {
    if (error.name === 'AbortError') {
      throw error
    }
    if (isNetworkError(error)) {
      return readDemoOrders().sort(
        (left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime(),
      )
    }
    throw error
  }
}

export async function updateOrderStatus(orderId, status) {
  try {
    return await requestJson(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
  } catch (error) {
    if (!isNetworkError(error)) {
      throw error
    }
    if (!ORDER_STATUSES.includes(status)) {
      throw new Error('Geçersiz sipariş durumu.')
    }

    const orders = readDemoOrders()
    const orderIndex = orders.findIndex((order) => order.id === Number(orderId))
    if (orderIndex === -1) {
      throw new Error('Yerel demo siparişi bulunamadı.')
    }

    orders[orderIndex] = { ...orders[orderIndex], status }
    writeDemoOrders(orders)
    const updatedOrder = orders[orderIndex]
    return {
      id: updatedOrder.id,
      order_number: updatedOrder.order_number,
      status: updatedOrder.status,
    }
  }
}
