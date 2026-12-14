import { apiUrl } from '../config/api.js'
import companyInfo from '../config/companyInfo.js'
import mockProducts from '../data/mockProducts.js'

const DEMO_ORDERS_KEY = 'yakaci_demo_orders'
const DEMO_PRODUCTS_KEY = 'yakaci_demo_products'
const ADMIN_TOKEN_KEY = 'yakaci_admin_token'
const DEMO_ADMIN_TOKEN = 'yakaci-demo-admin'
const DEMO_ADMIN_PASSWORD = 'yakaci2026'
const ORDER_STATUSES = ['Hazırlanıyor', 'Kargolandı', 'Teslim Edildi', 'İptal']

function getAdminToken() {
  return window.localStorage.getItem(ADMIN_TOKEN_KEY)
}

export function clearAdminSession() {
  window.localStorage.removeItem(ADMIN_TOKEN_KEY)
}

export function isDemoAdminSession() {
  return getAdminToken() === DEMO_ADMIN_TOKEN
}

export function hasValidAdminSession() {
  const token = getAdminToken()
  if (!token) {
    return false
  }
  if (token === DEMO_ADMIN_TOKEN) {
    return true
  }

  try {
    const segments = token.split('.')
    if (segments.length !== 3 || !segments[1]) {
      throw new Error('Invalid JWT')
    }
    let payloadPart = segments[1].replace(/-/g, '+').replace(/_/g, '/')
    payloadPart += '='.repeat((4 - payloadPart.length % 4) % 4)
    const payload = JSON.parse(window.atob(payloadPart))
    if (
      payload.sub !== 'admin' ||
      payload.role !== 'admin' ||
      typeof payload.exp !== 'number' ||
      payload.exp * 1000 <= Date.now()
    ) {
      clearAdminSession()
      return false
    }
    return true
  } catch {
    clearAdminSession()
    return false
  }
}

async function requestJson(path, options = {}) {
  const { adminAuth = false, ...fetchOptions } = options
  const headers = new Headers(fetchOptions.headers || {})
  if (adminAuth) {
    const token = getAdminToken()
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
  }

  const response = await fetch(apiUrl(path), { ...fetchOptions, headers })
  let result

  try {
    result = await response.json()
  } catch {
    const error = new Error('Sunucudan geçerli bir yanıt alınamadı.')
    error.status = response.status
    if (adminAuth && response.status === 401) {
      clearAdminSession()
      window.dispatchEvent(new Event('yakaci:admin-unauthorized'))
    }
    throw error
  }

  if (!response.ok) {
    const error = new Error(result.error || 'İstek tamamlanamadı.')
    error.status = response.status
    if (adminAuth && response.status === 401) {
      clearAdminSession()
      window.dispatchEvent(new Event('yakaci:admin-unauthorized'))
    }
    throw error
  }

  return result
}

function isNetworkError(error) {
  return error instanceof TypeError
}

function readDemoProducts() {
  const storedProducts = window.localStorage.getItem(DEMO_PRODUCTS_KEY)
  if (!storedProducts) {
    return mockProducts.map((product) => ({
      ...product,
      variants: product.variants.map((variant) => ({ ...variant })),
    }))
  }

  try {
    const products = JSON.parse(storedProducts)
    if (
      !Array.isArray(products) ||
      products.some((product) =>
        !product ||
        !Number.isSafeInteger(product.id) ||
        !Array.isArray(product.variants) ||
        product.variants.some((variant) => !variant || !Number.isSafeInteger(variant.id)),
      )
    ) {
      throw new Error('Ürün verisi beklenen formatta değil.')
    }

    const savedById = new Map(products.map((product) => [product.id, product]))
    const baseIds = new Set(mockProducts.map((product) => product.id))
    const mergeVariants = (baseVariants, savedVariants) => {
      const savedById = new Map(savedVariants.map((variant) => [variant.id, variant]))
      const baseIds = new Set(baseVariants.map((variant) => variant.id))
      const merged = baseVariants.map((variant) => {
        const savedVariant = savedById.get(variant.id)
        if (!savedVariant) return { ...variant }
        if (
          typeof savedVariant.price !== 'number' ||
          !Number.isFinite(savedVariant.price) ||
          savedVariant.price < 0 ||
          !Number.isSafeInteger(savedVariant.stock) ||
          savedVariant.stock < 0 ||
          (savedVariant.weight_label !== undefined &&
            (typeof savedVariant.weight_label !== 'string' || !savedVariant.weight_label.trim()))
        ) {
          throw new Error('Varyant fiyatı, gramajı veya stok bilgisi geçersiz.')
        }
        return { ...variant, ...savedVariant }
      })
      const addedVariants = savedVariants.filter((variant) => !baseIds.has(variant.id))
      return [...merged, ...addedVariants.map((variant) => ({ ...variant }))]
    }

    return [
      ...mockProducts.flatMap((product) => {
        const savedProduct = savedById.get(product.id)
        if (savedProduct?.is_active === false) return []
        return [{
          ...product,
          ...(savedProduct || {}),
          variants: mergeVariants(product.variants, savedProduct?.variants || []),
        }]
      }),
      ...products.filter((product) => !baseIds.has(product.id) && product.is_active !== false).map((product) => ({
        ...product,
        variants: product.variants.map((variant) => ({ ...variant })),
      })),
    ]
  } catch (error) {
    console.error('Demo ürünleri okunamadı:', error)
    throw new Error('Tarayıcıdaki demo ürün verisi okunamadı.')
  }
}

function writeDemoProducts(products) {
  try {
    window.localStorage.setItem(DEMO_PRODUCTS_KEY, JSON.stringify(products))
  } catch (error) {
    console.error('Demo ürünleri kaydedilemedi:', error)
    throw new Error('Demo ürün güncellemesi tarayıcıya kaydedilemedi.')
  }
}

export async function loginAdmin(password) {
  try {
    const result = await requestJson('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })
    if (typeof result.token !== 'string' || !result.token) {
      throw new Error('Sunucudan geçerli bir yönetici oturumu alınamadı.')
    }
    window.localStorage.setItem(ADMIN_TOKEN_KEY, result.token)
    return { mode: 'backend' }
  } catch (error) {
    if (!isNetworkError(error) || password !== DEMO_ADMIN_PASSWORD) {
      throw error
    }
    window.localStorage.setItem(ADMIN_TOKEN_KEY, DEMO_ADMIN_TOKEN)
    return { mode: 'demo' }
  }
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
    typeof orderInput.customer_email !== 'string' ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(orderInput.customer_email.trim()) ||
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
    readDemoProducts().flatMap((product) =>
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
  const shippingFeeCents = totalCents >= Math.round(companyInfo.freeShippingThreshold * 100)
    ? 0
    : Math.round(companyInfo.shippingFee * 100)
  const grandTotalCents = totalCents + shippingFeeCents
  const order = {
    id: nextId,
    order_number: `YKC-${nextOrderNumber}`,
    customer_name: orderInput.customer_name,
    customer_phone: orderInput.customer_phone,
    customer_email: orderInput.customer_email.trim(),
    customer_address: orderInput.customer_address,
    order_note: orderInput.order_note || null,
    shipping_fee: shippingFeeCents / 100,
    total_amount: grandTotalCents / 100,
    status: 'Hazırlanıyor',
    created_at: new Date().toISOString(),
    items: orderItems,
  }

  writeDemoOrders([order, ...orders])

  return {
    id: order.id,
    order_number: order.order_number,
    customer_email: order.customer_email,
    shipping_fee: order.shipping_fee,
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
      return readDemoProducts()
    }
    throw error
  }
}

export async function getAdminProducts({ signal } = {}) {
  try {
    const products = await requestJson('/api/admin/products', { signal, adminAuth: true })
    if (!Array.isArray(products)) {
      throw new Error('Ürün servisi beklenen formatta yanıt vermedi.')
    }
    return products
  } catch (error) {
    if (error.name === 'AbortError') throw error
    if (isNetworkError(error) && isDemoAdminSession()) {
      return readDemoProducts()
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
    const orders = await requestJson('/api/orders', { signal, adminAuth: true })
    if (!Array.isArray(orders)) {
      throw new Error('Sipariş servisi beklenen formatta yanıt vermedi.')
    }
    return orders
  } catch (error) {
    if (error.name === 'AbortError') {
      throw error
    }
    if (isNetworkError(error) && isDemoAdminSession()) {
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
      adminAuth: true,
    })
  } catch (error) {
    if (!isNetworkError(error) || !isDemoAdminSession()) {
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

export async function updateOrderShipping(orderId, shippingDetails) {
  const cargoCompany = shippingDetails.cargo_company
  const trackingNumber = typeof shippingDetails.tracking_number === 'string'
    ? shippingDetails.tracking_number.trim()
    : ''
  const supportedCarriers = ['Yurtiçi Kargo', 'Aras Kargo', 'MNG Kargo', 'Sürat Kargo', 'PTT Kargo']

  if (!supportedCarriers.includes(cargoCompany)) {
    throw new Error('Geçerli bir kargo firması seçiniz.')
  }
  if (!trackingNumber || trackingNumber.length > 100) {
    throw new Error('1–100 karakter arasında geçerli bir takip numarası giriniz.')
  }

  try {
    return await requestJson(`/api/orders/${orderId}/shipping`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cargo_company: cargoCompany,
        tracking_number: trackingNumber,
      }),
      adminAuth: true,
    })
  } catch (error) {
    if (!isNetworkError(error) || !isDemoAdminSession()) {
      throw error
    }

    const orders = readDemoOrders()
    const orderIndex = orders.findIndex((order) => order.id === Number(orderId))
    if (orderIndex === -1) {
      throw new Error('Yerel demo siparişi bulunamadı.')
    }

    orders[orderIndex] = {
      ...orders[orderIndex],
      cargo_company: cargoCompany,
      tracking_number: trackingNumber,
      status: 'Kargolandı',
    }
    writeDemoOrders(orders)
    return {
      ...orders[orderIndex],
      emailSent: false,
      demo: true,
    }
  }
}

export async function uploadProductImage(file) {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
  if (!file || !allowedTypes.includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error('JPG, PNG veya WEBP biçiminde, en fazla 10 MB boyutunda görsel seçiniz.')
  }

  const formData = new FormData()
  formData.append('image', file)
  try {
    return await requestJson('/api/admin/upload', {
      method: 'POST',
      body: formData,
      adminAuth: true,
    })
  } catch (error) {
    if (!isNetworkError(error) || !isDemoAdminSession()) {
      throw error
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve({ image_url: reader.result })
      reader.onerror = () => reject(new Error('Seçilen görsel okunamadı.'))
      reader.readAsDataURL(file)
    })
  }
}

export async function createAdminProduct(productInput) {
  try {
    return await requestJson('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(productInput),
      adminAuth: true,
    })
  } catch (error) {
    if (!isNetworkError(error) || !isDemoAdminSession()) throw error

    const products = readDemoProducts()
    const productId = Math.max(
      0,
      ...mockProducts.map((product) => product.id),
      ...products.map((product) => product.id),
    ) + 1
    let variantId = Math.max(
      0,
      ...mockProducts.flatMap((product) => product.variants.map((variant) => variant.id)),
      ...products.flatMap((product) => product.variants.map((variant) => variant.id)),
    ) + 1
    const product = {
      ...productInput,
      id: productId,
      is_active: true,
      variants: productInput.variants.map((variant) => ({
        ...variant,
        id: variantId++,
        product_id: productId,
      })),
    }
    products.push(product)
    writeDemoProducts(products)
    return product
  }
}

export async function updateAdminProduct(productId, productInput) {
  try {
    return await requestJson(`/api/admin/products/${productId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(productInput),
      adminAuth: true,
    })
  } catch (error) {
    if (!isNetworkError(error) || !isDemoAdminSession()) throw error

    const products = readDemoProducts()
    const index = products.findIndex((product) => product.id === Number(productId))
    if (index === -1) throw new Error('Demo ürünlerinde ürün bulunamadı.')
    products[index] = { ...products[index], ...productInput }
    writeDemoProducts(products)
    return products[index]
  }
}

export async function deleteAdminProduct(productId) {
  try {
    return await requestJson(`/api/admin/products/${productId}`, {
      method: 'DELETE',
      adminAuth: true,
    })
  } catch (error) {
    if (!isNetworkError(error) || !isDemoAdminSession()) throw error

    const products = readDemoProducts()
    const product = products.find((entry) => entry.id === Number(productId))
    if (!product) throw new Error('Demo ürünlerinde ürün bulunamadı.')
    const baseProduct = mockProducts.some((entry) => entry.id === product.id)
    const nextProducts = baseProduct
      ? products.map((entry) => entry.id === product.id ? { ...entry, is_active: false } : entry)
      : products.filter((entry) => entry.id !== Number(productId))
    writeDemoProducts(nextProducts)
    return { deleted: true, archived: false }
  }
}

export async function createProductVariant(productId, variantInput) {
  try {
    return await requestJson(`/api/admin/products/${productId}/variants`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(variantInput),
      adminAuth: true,
    })
  } catch (error) {
    if (!isNetworkError(error) || !isDemoAdminSession()) throw error

    const products = readDemoProducts()
    const product = products.find((entry) => entry.id === Number(productId))
    if (!product) throw new Error('Demo ürünlerinde ürün bulunamadı.')
    const variantId = Math.max(
      0,
      ...products.flatMap((entry) => entry.variants.map((variant) => variant.id)),
    ) + 1
    const variant = { ...variantInput, id: variantId, product_id: product.id }
    product.variants.push(variant)
    writeDemoProducts(products)
    return variant
  }
}

export async function deleteProductVariant(variantId) {
  try {
    return await requestJson(`/api/admin/variants/${variantId}`, {
      method: 'DELETE',
      adminAuth: true,
    })
  } catch (error) {
    if (!isNetworkError(error) || !isDemoAdminSession()) throw error

    const products = readDemoProducts()
    const product = products.find((entry) =>
      entry.variants.some((variant) => variant.id === Number(variantId)),
    )
    if (!product) throw new Error('Demo ürünlerinde eşleşen varyant bulunamadı.')
    if (product.variants.length <= 1) {
      throw new Error('Ürünün son gramaj seçeneği silinemez.')
    }
    product.variants = product.variants.filter((variant) => variant.id !== Number(variantId))
    writeDemoProducts(products)
    return { deleted: true, id: Number(variantId) }
  }
}

export async function updateProductVariant(variantId, values) {
  const { price, stock, weight_label: weightLabel } = values
  if (
    typeof price !== 'number' ||
    !Number.isFinite(price) ||
    price < 0 ||
    Math.abs(price * 100 - Math.round(price * 100)) > 1e-7
  ) {
    throw new Error('Fiyat 0 veya daha yüksek ve en fazla iki ondalık basamaklı olmalıdır.')
  }
  if (!Number.isSafeInteger(stock) || stock < 0) {
    throw new Error('Stok sıfır veya daha yüksek bir tam sayı olmalıdır.')
  }
  if (
    weightLabel !== undefined &&
    (typeof weightLabel !== 'string' || !weightLabel.trim() || weightLabel.trim().length > 50)
  ) {
    throw new Error('Gramaj adı 1 ile 50 karakter arasında olmalıdır.')
  }

  try {
    return await requestJson(`/api/admin/variants/${variantId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        price,
        stock,
        ...(weightLabel === undefined ? {} : { weight_label: weightLabel.trim() }),
      }),
      adminAuth: true,
    })
  } catch (error) {
    if (!isNetworkError(error) || !isDemoAdminSession()) {
      throw error
    }

    const products = readDemoProducts()
    const product = products.find((entry) =>
      entry.variants.some((variant) => variant.id === Number(variantId)),
    )
    const variant = product?.variants.find((entry) => entry.id === Number(variantId))
    if (!variant) {
      throw new Error('Demo ürünlerinde eşleşen varyant bulunamadı.')
    }

    const updatedVariant = {
      ...variant,
      price,
      stock,
      ...(weightLabel === undefined ? {} : { weight_label: weightLabel.trim() }),
    }
    product.variants = product.variants.map((entry) =>
      entry.id === updatedVariant.id ? updatedVariant : entry,
    )
    writeDemoProducts(products)
    return updatedVariant
  }
}
