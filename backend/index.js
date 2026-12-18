require('dotenv').config()

const cors = require('cors')
const crypto = require('crypto')
const express = require('express')
const { rateLimit } = require('express-rate-limit')
const fs = require('fs')
const helmet = require('helmet')
const jwt = require('jsonwebtoken')
const net = require('net')
const path = require('path')
const multer = require('multer')
const pool = require('./db')
const requireAdmin = require('./middleware/authMiddleware')
const {
  sendOrderConfirmationEmail,
  sendShippingNotificationEmail,
} = require('./services/emailService')

const app = express()
const port = Number(process.env.PORT) || 5000
app.set('trust proxy', 1)

const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

const apiRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/paytr/callback',
  message: { error: 'Çok fazla istek gönderildi. Lütfen daha sonra tekrar deneyin.' },
})
const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 7,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Çok fazla giriş denemesi yaptınız. Lütfen 15 dakika sonra tekrar deneyin.' },
})
const orderRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 6,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Kısa sürede çok fazla sipariş isteği gönderildi. Lütfen biraz bekleyin.' },
})
const orderStatuses = ['Hazırlanıyor', 'Kargolandı', 'Teslim Edildi', 'İptal']
const shippingFeeCents = 12000
const minimumOrderAmountCents = 100000
const freeShippingThresholdCents = 300000
const paytrTokenUrl = 'https://www.paytr.com/odeme/api/get-token'
const localPaytrFallbackIp = '85.34.78.112'
const uploadsDirectory = path.join(__dirname, 'uploads')
const imageTypes = {
  'image/jpeg': { extension: 'jpg', signature: (buffer) => buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff },
  'image/png': { extension: 'png', signature: (buffer) => buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  'image/webp': { extension: 'webp', signature: (buffer) => buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP' },
}

fs.mkdirSync(uploadsDirectory, { recursive: true })

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter(req, file, callback) {
    callback(null, Object.hasOwn(imageTypes, file.mimetype))
  },
})

function handleImageUpload(req, res, next) {
  imageUpload.single('image')(req, res, (error) => {
    if (!error) {
      return next()
    }

    const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400
    const message = error.code === 'LIMIT_FILE_SIZE'
      ? 'Görsel boyutu en fazla 10 MB olabilir'
      : 'Yalnızca JPG, PNG veya WEBP görseli yükleyebilirsiniz'
    res.status(status).json({ error: message })
  })
}

function validateProductInput(input, includeVariants = false) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return 'Ürün bilgileri geçersiz'
  }
  const { name, description, category, image_url: imageUrl } = input
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 180) {
    return 'Ürün adı 1 ile 180 karakter arasında olmalıdır'
  }
  if (typeof description !== 'string' || description.length > 5000) {
    return 'Ürün açıklaması en fazla 5.000 karakter olabilir'
  }
  if (!['Sucuk', 'Pastırma', 'Et & Köfte'].includes(category)) {
    return 'Geçerli bir ürün kategorisi seçiniz'
  }
  if (
    typeof imageUrl !== 'string' ||
    imageUrl.length > 2048 ||
    (imageUrl && !/^\/(?:images|uploads)\/[A-Za-z0-9._-]+$/.test(imageUrl))
  ) {
    return 'Ürün görsel yolu geçersiz'
  }
  if (includeVariants) {
    if (!Array.isArray(input.variants) || input.variants.length < 1 || input.variants.length > 100) {
      return 'En az bir ürün gramajı eklemelisiniz'
    }
    for (const variant of input.variants) {
      const error = validateVariantInput(variant)
      if (error) return error
    }
  }
  return null
}

function validateVariantInput(variant) {
  if (!variant || typeof variant !== 'object' || Array.isArray(variant)) {
    return 'Gramaj bilgileri geçersiz'
  }
  if (typeof variant.weight_label !== 'string' || !variant.weight_label.trim() || variant.weight_label.trim().length > 50) {
    return 'Gramaj adı 1 ile 50 karakter arasında olmalıdır'
  }
  if (
    typeof variant.price !== 'number' ||
    !Number.isFinite(variant.price) ||
    variant.price < 0 ||
    variant.price > 99999999.99 ||
    Math.abs(variant.price * 100 - Math.round(variant.price * 100)) > 1e-7
  ) {
    return 'Fiyat geçersiz; en fazla iki ondalık basamak kullanın'
  }
  if (!Number.isSafeInteger(variant.stock) || variant.stock < 0 || variant.stock > 2147483647) {
    return 'Stok sıfır veya daha yüksek bir tam sayı olmalıdır'
  }
  return null
}

function getPaytrClientIp(req) {
  const forwardedIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim()
  let candidate = req.ip || forwardedIp || req.socket.remoteAddress || ''
  if (candidate.startsWith('::ffff:')) {
    candidate = candidate.slice(7)
  }

  if (net.isIPv4(candidate) && !candidate.startsWith('127.')) {
    return candidate
  }
  if (process.env.NODE_ENV !== 'production' && (candidate === '::1' || candidate.startsWith('127.'))) {
    return localPaytrFallbackIp
  }
  throw new Error('PayTR için geçerli bir müşteri IPv4 adresi belirlenemedi')
}

function getPaytrConfiguration() {
  const { PAYTR_MERCHANT_ID, PAYTR_MERCHANT_KEY, PAYTR_MERCHANT_SALT, PAYTR_TEST_MODE, FRONTEND_URL } = process.env
  if (!PAYTR_MERCHANT_ID || !PAYTR_MERCHANT_KEY || !PAYTR_MERCHANT_SALT) {
    return { error: 'PayTR ödeme ayarları sunucuda yapılandırılmamış.' }
  }
  if (PAYTR_TEST_MODE !== '0' && PAYTR_TEST_MODE !== '1') {
    return { error: 'PAYTR_TEST_MODE değeri 0 veya 1 olmalıdır.' }
  }
  if (!FRONTEND_URL) {
    return { error: 'FRONTEND_URL sunucu ayarlarında tanımlanmamış.' }
  }

  let frontendUrl
  try {
    frontendUrl = new URL(FRONTEND_URL)
  } catch {
    return { error: 'FRONTEND_URL geçerli bir adres olmalıdır.' }
  }
  if (!['http:', 'https:'].includes(frontendUrl.protocol)) {
    return { error: 'FRONTEND_URL HTTP veya HTTPS adresi olmalıdır.' }
  }
  if (process.env.NODE_ENV === 'production' && frontendUrl.protocol !== 'https:') {
    return { error: 'Üretimde FRONTEND_URL HTTPS olmalıdır.' }
  }

  return {
    merchantId: PAYTR_MERCHANT_ID,
    merchantKey: PAYTR_MERCHANT_KEY,
    merchantSalt: PAYTR_MERCHANT_SALT,
    testMode: PAYTR_TEST_MODE,
    frontendUrl: frontendUrl.origin,
  }
}

function createPaytrTokenHash({ merchantId, userIp, merchantOid, email, paymentAmount, userBasket, testMode }, merchantKey, merchantSalt) {
  const hashString = [
    merchantId,
    userIp,
    merchantOid,
    email,
    paymentAmount,
    userBasket,
    '0',
    '0',
    'TL',
    testMode,
    merchantSalt,
  ].join('')

  return crypto.createHmac('sha256', merchantKey).update(hashString).digest('base64')
}

function safeHashEquals(receivedHash, expectedHash) {
  if (typeof receivedHash !== 'string') {
    return false
  }
  const received = Buffer.from(receivedHash)
  const expected = Buffer.from(expectedHash)
  return received.length === expected.length && crypto.timingSafeEqual(received, expected)
}

async function requestPaytrToken(fields) {
  const response = await fetch(paytrTokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(fields),
    signal: AbortSignal.timeout(35000),
  })

  let result
  try {
    result = await response.json()
  } catch {
    throw new Error('PayTR geçerli bir yanıt vermedi.')
  }
  if (!response.ok || result.status !== 'success' || typeof result.token !== 'string' || !result.token) {
    console.error('PayTR token request was rejected:', result.reason || result.reason_msg || response.status)
    throw new Error('PayTR ödeme oturumu oluşturulamadı. Lütfen bilgilerinizi kontrol edip tekrar deneyin.')
  }
  return result.token
}

function normalizePaytrStatus(status) {
  return typeof status === 'string' ? status.trim().toLowerCase() : ''
}

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}))
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true)
    }
    return callback(null, false)
  },
}))
app.use('/api', apiRateLimit)
app.use(express.urlencoded({ extended: true }))
app.use(express.json())
app.use('/uploads', express.static(uploadsDirectory, { fallthrough: false, index: false }))

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' })
})

app.post('/api/admin/login', loginRateLimit, (req, res) => {
  const { password } = req.body || {}
  const adminPassword = process.env.ADMIN_PASSWORD
  const jwtSecret = process.env.JWT_SECRET

  if (
    !adminPassword ||
    !jwtSecret ||
    jwtSecret.length < 32 ||
    (process.env.NODE_ENV === 'production' &&
      (adminPassword === 'yakaci2026' || adminPassword.length < 12))
  ) {
    return res.status(503).json({ error: 'Yönetici parolası ve JWT_SECRET için güvenli sunucu yapılandırması gereklidir' })
  }

  if (typeof password !== 'string' || password !== adminPassword) {
    return res.status(401).json({ error: 'Yönetici şifresi hatalı' })
  }

  const token = jwt.sign(
    { sub: 'admin', role: 'admin' },
    jwtSecret,
    {
      algorithm: 'HS256',
      audience: 'yakaci-admin',
      expiresIn: '24h',
      issuer: 'yakaci-backend',
    },
  )

  res.json({ token, expiresIn: 86400 })
})

app.get('/api/products', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        p.id,
        p.name,
        p.description,
        p.category,
        p.image_url,
        p.is_active,
        p.created_at,
        COALESCE(
          json_agg(
            json_build_object(
              'id', v.id,
              'weight_label', v.weight_label,
              'price', v.price,
              'stock', v.stock
            ) ORDER BY v.id
          ) FILTER (WHERE v.id IS NOT NULL),
          '[]'::json
        ) AS variants
      FROM products p
      LEFT JOIN product_variants v ON v.product_id = p.id
      WHERE p.is_active = TRUE
      GROUP BY p.id
      ORDER BY p.id
    `)
    res.json(result.rows)
  } catch (error) {
    console.error('Failed to fetch products:', error)
    res.status(500).json({ error: 'Ürünler alınamadı' })
  }
})

app.get('/api/products/:id', async (req, res) => {
  const productId = Number(req.params.id)
  if (!Number.isSafeInteger(productId) || productId <= 0) {
    return res.status(400).json({ error: 'Geçersiz ürün numarası' })
  }

  try {
    const result = await pool.query(
      `
        SELECT
          p.id,
          p.name,
          p.description,
          p.category,
          p.image_url,
          p.is_active,
          p.created_at,
          COALESCE(
            json_agg(
              json_build_object(
                'id', v.id,
                'weight_label', v.weight_label,
                'price', v.price,
                'stock', v.stock
              ) ORDER BY v.id
            ) FILTER (WHERE v.id IS NOT NULL),
            '[]'::json
          ) AS variants
        FROM products p
        LEFT JOIN product_variants v ON v.product_id = p.id
        WHERE p.id = $1 AND p.is_active = TRUE
        GROUP BY p.id
      `,
      [productId],
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Ürün bulunamadı' })
    }

    res.json(result.rows[0])
  } catch (error) {
    console.error('Failed to fetch product:', error)
    res.status(500).json({ error: 'Ürün alınamadı' })
  }
})

app.post('/api/orders', orderRateLimit, async (req, res) => {
  const paytrConfig = getPaytrConfiguration()
  if (paytrConfig.error) {
    return res.status(503).json({ error: paytrConfig.error })
  }

  let userIp
  try {
    userIp = getPaytrClientIp(req)
  } catch (error) {
    console.error('Unable to determine PayTR client IP:', error.message)
    return res.status(503).json({ error: 'Ödeme başlatılamadı. Lütfen daha sonra tekrar deneyin.' })
  }

  const {
    customer_name: customerName,
    customer_phone: customerPhone,
    customer_email: customerEmail,
    customer_address: customerAddress,
    order_note: orderNote,
    items,
    shipping_fee: requestedShippingFee,
  } = req.body || {}

  if (
    typeof customerName !== 'string' ||
    !customerName.trim() ||
    typeof customerPhone !== 'string' ||
    !customerPhone.trim() ||
    typeof customerEmail !== 'string' ||
    customerEmail.trim().length > 255 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim()) ||
    typeof customerAddress !== 'string' ||
    !customerAddress.trim()
  ) {
    return res.status(400).json({ error: 'Geçerli müşteri adı, telefonu, e-posta adresi ve teslimat adresi gereklidir' })
  }
  if (requestedShippingFee !== undefined && (!Number.isFinite(Number(requestedShippingFee)) || Number(requestedShippingFee) < 0)) {
    return res.status(400).json({ error: 'Geçersiz kargo ücreti' })
  }

  if (
    !Array.isArray(items) ||
    items.length === 0 ||
    items.some(
      (item) =>
        !item ||
        !Number.isSafeInteger(item.variant_id) ||
        item.variant_id <= 0 ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity <= 0,
    )
  ) {
    return res.status(400).json({ error: 'Geçerli sepet öğeleri gereklidir' })
  }

  const quantitiesByVariant = new Map()
  for (const item of items) {
    const quantity = (quantitiesByVariant.get(item.variant_id) || 0) + item.quantity
    if (!Number.isSafeInteger(quantity)) {
      return res.status(400).json({ error: 'Sepet miktarı geçersiz' })
    }
    quantitiesByVariant.set(item.variant_id, quantity)
  }

  const variantIds = [...quantitiesByVariant.keys()]
  const quantities = [...quantitiesByVariant.values()]
  const merchantOid = `YKC${Date.now()}${crypto.randomBytes(8).toString('hex')}`
  let client
  let transactionStarted = false

  try {
    client = await pool.connect()
    await client.query('BEGIN')
    transactionStarted = true

    const variantsResult = await client.query(
      `
        SELECT
          v.id AS variant_id,
          v.product_id,
          v.weight_label,
          v.price::text AS unit_price,
          p.name AS product_name
        FROM product_variants v
        JOIN products p ON p.id = v.product_id
        WHERE v.id = ANY($1::int[]) AND p.is_active = TRUE
      `,
      [variantIds],
    )

    if (variantsResult.rows.length !== variantIds.length) {
      await client.query('ROLLBACK')
      transactionStarted = false
      return res.status(400).json({ error: 'Sepette geçersiz veya pasif ürünler var' })
    }

    const totalResult = await client.query(
      `
        SELECT COALESCE(SUM(v.price * requested.quantity), 0)::numeric(10, 2) AS total_amount
        FROM unnest($1::int[], $2::int[]) AS requested(variant_id, quantity)
        JOIN product_variants v ON v.id = requested.variant_id
      `,
      [variantIds, quantities],
    )
    const productSubtotalCents = Math.round(Number(totalResult.rows[0].total_amount) * 100)
    if (productSubtotalCents < minimumOrderAmountCents) {
      await client.query('ROLLBACK')
      transactionStarted = false
      return res.status(400).json({ error: 'Minimum sipariş tutarı 1.000 TL\'dir.' })
    }
    const calculatedShippingCents = productSubtotalCents >= freeShippingThresholdCents ? 0 : shippingFeeCents
    const totalAmount = ((productSubtotalCents + calculatedShippingCents) / 100).toFixed(2)
    const shippingFee = (calculatedShippingCents / 100).toFixed(2)

    const orderIdResult = await client.query(
      "SELECT nextval(pg_get_serial_sequence('orders', 'id')) AS id",
    )
    const orderId = Number(orderIdResult.rows[0].id)
    const orderNumber = `YKC-${1000 + orderId}`
    const orderResult = await client.query(
      `
        INSERT INTO orders (
          id,
          order_number,
          customer_name,
          customer_phone,
          customer_email,
          customer_address,
          order_note,
          shipping_fee,
          total_amount,
          status,
          paytr_merchant_oid
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'Ödeme Bekleniyor', $10)
        RETURNING id, order_number, customer_email, shipping_fee, total_amount, status, created_at
      `,
      [
        orderId,
        orderNumber,
        customerName.trim(),
        customerPhone.trim(),
        customerEmail.trim(),
        customerAddress.trim(),
        typeof orderNote === 'string' && orderNote.trim() ? orderNote.trim() : null,
        shippingFee,
        totalAmount,
        merchantOid,
      ],
    )

    const variantsById = new Map(
      variantsResult.rows.map((variant) => [variant.variant_id, variant]),
    )
    for (const [index, variantId] of variantIds.entries()) {
      const variant = variantsById.get(variantId)
      await client.query(
        `
          INSERT INTO order_items (
            order_id,
            product_id,
            variant_id,
            product_name,
            weight_label,
            unit_price,
            quantity
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7)
        `,
        [
          orderId,
          variant.product_id,
          variant.variant_id,
          variant.product_name,
          variant.weight_label,
          variant.unit_price,
          quantities[index],
        ],
      )
    }

    await client.query('COMMIT')
    transactionStarted = false
    const savedOrder = orderResult.rows[0]
    const paymentAmount = Math.round(Number(savedOrder.total_amount) * 100)
    const basketItems = variantIds.map((variantId, index) => {
      const variant = variantsById.get(variantId)
      return [
        `${variant.product_name} - ${variant.weight_label}`,
        Number(variant.unit_price).toFixed(2),
        quantities[index],
      ]
    })
    if (Number(savedOrder.shipping_fee) > 0) {
      basketItems.push(['Kargo ücreti', Number(savedOrder.shipping_fee).toFixed(2), 1])
    }
    const userBasket = Buffer.from(JSON.stringify(basketItems)).toString('base64')
    const paytrTokenHash = createPaytrTokenHash({
      merchantId: paytrConfig.merchantId,
      userIp,
      merchantOid,
      email: customerEmail.trim(),
      paymentAmount,
      userBasket,
      testMode: paytrConfig.testMode,
    }, paytrConfig.merchantKey, paytrConfig.merchantSalt)

    let paytrToken
    try {
      paytrToken = await requestPaytrToken({
        merchant_id: paytrConfig.merchantId,
        user_ip: userIp,
        merchant_oid: merchantOid,
        email: customerEmail.trim(),
        payment_amount: String(paymentAmount),
        paytr_token: paytrTokenHash,
        user_basket: userBasket,
        debug_on: '1',
        no_installment: '0',
        max_installment: '0',
        user_name: customerName.trim(),
        user_address: customerAddress.trim(),
        user_phone: customerPhone.trim(),
        merchant_ok_url: `${paytrConfig.frontendUrl}/odeme-basarili?order=${encodeURIComponent(savedOrder.order_number)}`,
        merchant_fail_url: `${paytrConfig.frontendUrl}/odeme-basarisiz?order=${encodeURIComponent(savedOrder.order_number)}`,
        timeout_limit: '30',
        currency: 'TL',
        test_mode: paytrConfig.testMode,
        lang: 'tr',
      })
    } catch (paytrError) {
      try {
        await pool.query(
          "UPDATE orders SET status = 'Ödeme Başarısız', updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND status = 'Ödeme Bekleniyor'",
          [savedOrder.id],
        )
      } catch (statusError) {
        console.error(`Failed to update order ${savedOrder.order_number} after PayTR token failure:`, statusError)
      }
      return res.status(502).json({
        error: paytrError.message || 'PayTR ödeme oturumu oluşturulamadı.',
      })
    }

    res.status(201).json({ ...savedOrder, paytr_token: paytrToken })
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query('ROLLBACK')
      } catch (rollbackError) {
        console.error('Failed to roll back order transaction:', rollbackError)
      }
    }
    console.error('Failed to create order:', error)
    res.status(500).json({ error: 'Sipariş oluşturulamadı' })
  } finally {
    if (client) {
      client.release()
    }
  }
})

app.post('/api/paytr/callback', async (req, res) => {
  const { merchant_oid: merchantOid, status, total_amount: totalAmount, hash } = req.body || {}
  const merchantKey = process.env.PAYTR_MERCHANT_KEY
  const merchantSalt = process.env.PAYTR_MERCHANT_SALT

  if (!merchantKey || !merchantSalt) {
    return res.status(503).type('text/plain').send('PAYTR notification unavailable')
  }

  const expectedHash = crypto
    .createHmac('sha256', merchantKey)
    .update(`${merchantOid || ''}${merchantSalt}${status || ''}${totalAmount || ''}`)
    .digest('base64')
  if (
    typeof merchantOid !== 'string' ||
    !/^[A-Za-z0-9]{1,64}$/.test(merchantOid) ||
    !safeHashEquals(hash, expectedHash)
  ) {
    return res.status(400).type('text/plain').send('PAYTR notification failed: bad hash')
  }

  const normalizedStatus = normalizePaytrStatus(status)
  if (!['success', 'failed'].includes(normalizedStatus)) {
    return res.status(400).type('text/plain').send('PAYTR notification failed: invalid data')
  }

  let client
  let transactionStarted = false
  let orderForEmail = null
  try {
    client = await pool.connect()
    await client.query('BEGIN')
    transactionStarted = true
    const orderResult = await client.query(
      'SELECT * FROM orders WHERE paytr_merchant_oid = $1 FOR UPDATE',
      [merchantOid],
    )
    if (!orderResult.rows.length) {
      await client.query('COMMIT')
      transactionStarted = false
      return res.status(200).type('text/plain').send('OK')
    }

    const order = orderResult.rows[0]
    if (['Hazırlanıyor', 'Ödeme Başarısız'].includes(order.status)) {
      await client.query('COMMIT')
      transactionStarted = false
      return res.status(200).type('text/plain').send('OK')
    }
    if (order.status !== 'Ödeme Bekleniyor') {
      await client.query('COMMIT')
      transactionStarted = false
      return res.status(200).type('text/plain').send('OK')
    }

    if (normalizedStatus === 'success') {
      if (!/^\d+$/.test(String(totalAmount || ''))) {
        await client.query('ROLLBACK')
        transactionStarted = false
        return res.status(400).type('text/plain').send('PAYTR notification failed: invalid data')
      }
      const expectedAmount = Math.round(Number(order.total_amount) * 100)
      if (!Number.isSafeInteger(expectedAmount) || Number(totalAmount) !== expectedAmount) {
        await client.query('ROLLBACK')
        transactionStarted = false
        console.error(`PayTR callback amount mismatch for order ${order.order_number}`)
        return res.status(400).type('text/plain').send('PAYTR notification failed: amount mismatch')
      }
    }

    const nextStatus = normalizedStatus === 'success' ? 'Hazırlanıyor' : 'Ödeme Başarısız'
    await client.query(
      'UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [nextStatus, order.id],
    )

    if (normalizedStatus === 'success') {
      const itemsResult = await client.query(
        `SELECT product_name, weight_label, unit_price, quantity
         FROM order_items
         WHERE order_id = $1
         ORDER BY id`,
        [order.id],
      )
      orderForEmail = { ...order, status: nextStatus, items: itemsResult.rows }
    }

    await client.query('COMMIT')
    transactionStarted = false
  } catch (error) {
    if (transactionStarted && client) {
      try {
        await client.query('ROLLBACK')
      } catch (rollbackError) {
        console.error('Failed to roll back PayTR callback:', rollbackError)
      }
    }
    console.error('Failed to process PayTR callback:', error)
    return res.status(500).type('text/plain').send('PAYTR notification failed')
  } finally {
    if (client) client.release()
  }

  if (orderForEmail) {
    try {
      await sendOrderConfirmationEmail(orderForEmail)
    } catch (emailError) {
      console.error(`Order confirmation email failed for ${orderForEmail.order_number}:`, emailError)
    }
  }
  return res.status(200).type('text/plain').send('OK')
})

app.get('/api/orders', requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        o.id,
        o.order_number,
        o.customer_name,
        o.customer_phone,
        o.customer_email,
        o.customer_address,
        o.order_note,
        o.shipping_fee,
        o.cargo_company,
        o.tracking_number,
        o.total_amount,
        o.status,
        o.created_at,
        o.updated_at,
        o.delivered_at,
        o.paytr_merchant_oid,
        COALESCE(
          json_agg(
            json_build_object(
              'id', i.id,
              'product_id', i.product_id,
              'variant_id', i.variant_id,
              'product_name', i.product_name,
              'weight_label', i.weight_label,
              'unit_price', i.unit_price,
              'quantity', i.quantity
            ) ORDER BY i.id
          ) FILTER (WHERE i.id IS NOT NULL),
          '[]'::json
        ) AS items
      FROM orders o
      LEFT JOIN order_items i ON i.order_id = o.id
      GROUP BY o.id
      ORDER BY o.created_at DESC
    `)
    res.json(result.rows)
  } catch (error) {
    console.error('Failed to fetch orders:', error)
    res.status(500).json({ error: 'Siparişler alınamadı' })
  }
})

app.patch('/api/orders/:id/status', requireAdmin, async (req, res) => {
  const orderId = Number(req.params.id)
  const { status } = req.body || {}

  if (!Number.isSafeInteger(orderId) || orderId <= 0) {
    return res.status(400).json({ error: 'Geçersiz sipariş numarası' })
  }

  if (!orderStatuses.includes(status)) {
    return res.status(400).json({ error: 'Geçersiz sipariş durumu' })
  }

  try {
    const result = await pool.query(
      `
        UPDATE orders
        SET
          status = $1,
          updated_at = CURRENT_TIMESTAMP,
          delivered_at = CASE
            WHEN $2 THEN COALESCE(delivered_at, CURRENT_TIMESTAMP)
            ELSE NULL
          END
        WHERE id = $3
        RETURNING id, order_number, status, updated_at, delivered_at
      `,
      [status, status === 'Teslim Edildi', orderId],
    )
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Sipariş bulunamadı' })
    }
    res.json(result.rows[0])
  } catch (error) {
    console.error('Failed to update order status:', error)
    res.status(500).json({ error: 'Sipariş durumu güncellenemedi' })
  }
})

app.patch('/api/orders/:id/shipping', requireAdmin, async (req, res) => {
  const orderId = Number(req.params.id)
  const { cargo_company: cargoCompany, tracking_number: trackingNumber } = req.body || {}
  const supportedCarriers = ['Yurtiçi Kargo', 'Aras Kargo', 'MNG Kargo', 'Sürat Kargo', 'PTT Kargo']

  if (!Number.isSafeInteger(orderId) || orderId <= 0) {
    return res.status(400).json({ error: 'Geçersiz sipariş numarası' })
  }
  if (typeof cargoCompany !== 'string' || !supportedCarriers.includes(cargoCompany)) {
    return res.status(400).json({ error: 'Geçerli bir kargo firması seçiniz' })
  }
  if (
    typeof trackingNumber !== 'string' ||
    !trackingNumber.trim() ||
    trackingNumber.trim().length > 100
  ) {
    return res.status(400).json({ error: 'Geçerli bir kargo takip numarası giriniz' })
  }

  try {
    const result = await pool.query(
      `
        UPDATE orders
        SET
          cargo_company = $1,
          tracking_number = $2,
          status = 'Kargolandı',
          updated_at = CURRENT_TIMESTAMP,
          delivered_at = NULL
        WHERE id = $3
        RETURNING
          id, order_number, customer_name, customer_email, customer_address,
          cargo_company, tracking_number, status, shipping_fee, total_amount,
          created_at, updated_at, delivered_at, paytr_merchant_oid
      `,
      [cargoCompany, trackingNumber.trim(), orderId],
    )
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Sipariş bulunamadı' })
    }

    const order = result.rows[0]

    let emailSent = false
    let emailPreviewUrl = null
    let emailTestMode = false
    let emailError = null
    if (!order.customer_email) {
      emailError = 'Müşteri e-posta adresi kayıtlı değil.'
    } else {
      try {
        const emailResult = await sendShippingNotificationEmail(order)
        emailSent = true
        emailPreviewUrl = emailResult.previewUrl || null
        emailTestMode = Boolean(emailResult.testMode)
      } catch (sendError) {
        console.error(`Shipping notification email failed for ${order.order_number}:`, sendError)
        emailError = 'E-posta gönderilemedi; kargo bilgileri kaydedildi.'
      }
    }

    res.json({
      ...order,
      emailSent,
      emailTestMode,
      ...(emailPreviewUrl ? { emailPreviewUrl } : {}),
      ...(emailError ? { emailError } : {}),
    })
  } catch (error) {
    console.error('Failed to update order shipping details:', error)
    res.status(500).json({ error: 'Kargo bilgileri kaydedilemedi' })
  }
})

app.post('/api/admin/upload', requireAdmin, handleImageUpload, async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Yüklenecek görsel seçiniz' })
  }
  const imageType = imageTypes[req.file.mimetype]
  if (!imageType || !imageType.signature(req.file.buffer)) {
    return res.status(400).json({ error: 'Dosya içeriği geçerli bir JPG, PNG veya WEBP görseli değil' })
  }

  const filename = `urun-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${imageType.extension}`
  try {
    await fs.promises.writeFile(path.join(uploadsDirectory, filename), req.file.buffer, { flag: 'wx' })
    res.status(201).json({ image_url: `/uploads/${filename}` })
  } catch (error) {
    console.error('Failed to save product image:', error)
    res.status(500).json({ error: 'Ürün görseli kaydedilemedi' })
  }
})

app.get('/api/admin/products', requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        p.id,
        p.name,
        p.description,
        p.category,
        p.image_url,
        p.is_active,
        p.created_at,
        COALESCE(
          json_agg(
            json_build_object(
              'id', v.id,
              'product_id', v.product_id,
              'weight_label', v.weight_label,
              'price', v.price,
              'stock', v.stock
            ) ORDER BY v.id
          ) FILTER (WHERE v.id IS NOT NULL),
          '[]'::json
        ) AS variants
      FROM products p
      LEFT JOIN product_variants v ON v.product_id = p.id
      WHERE p.is_active = TRUE
      GROUP BY p.id
      ORDER BY p.id
    `)
    res.json(result.rows)
  } catch (error) {
    console.error('Failed to fetch admin products:', error)
    res.status(500).json({ error: 'Ürünler alınamadı' })
  }
})

app.post('/api/admin/products', requireAdmin, async (req, res) => {
  const validationError = validateProductInput(req.body, true)
  if (validationError) {
    return res.status(400).json({ error: validationError })
  }

  let client
  let transactionStarted = false
  try {
    client = await pool.connect()
    await client.query('BEGIN')
    transactionStarted = true
    const { name, description, category, image_url: imageUrl, variants } = req.body
    const productResult = await client.query(
      `INSERT INTO products (name, description, category, image_url)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, description, category, image_url, is_active, created_at`,
      [name.trim(), description, category, imageUrl],
    )
    const product = productResult.rows[0]
    const insertedVariants = []
    for (const variant of variants) {
      const result = await client.query(
        `INSERT INTO product_variants (product_id, weight_label, price, stock)
         VALUES ($1, $2, $3, $4)
         RETURNING id, product_id, weight_label, price, stock`,
        [product.id, variant.weight_label.trim(), variant.price.toFixed(2), variant.stock],
      )
      insertedVariants.push(result.rows[0])
    }
    await client.query('COMMIT')
    transactionStarted = false
    res.status(201).json({ ...product, variants: insertedVariants })
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query('ROLLBACK')
      } catch (rollbackError) {
        console.error('Failed to roll back product creation:', rollbackError)
      }
    }
    console.error('Failed to create admin product:', error)
    res.status(500).json({ error: 'Ürün oluşturulamadı' })
  } finally {
    if (client) client.release()
  }
})

app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const productId = Number(req.params.id)
  const validationError = validateProductInput(req.body)
  if (!Number.isSafeInteger(productId) || productId <= 0) {
    return res.status(400).json({ error: 'Geçersiz ürün numarası' })
  }
  if (validationError) {
    return res.status(400).json({ error: validationError })
  }

  try {
    const { name, description, category, image_url: imageUrl } = req.body
    const result = await pool.query(
      `UPDATE products
       SET name = $1, description = $2, category = $3, image_url = $4
       WHERE id = $5 AND is_active = TRUE
       RETURNING id, name, description, category, image_url, is_active, created_at`,
      [name.trim(), description, category, imageUrl, productId],
    )
    if (!result.rows.length) {
      return res.status(404).json({ error: 'Ürün bulunamadı' })
    }
    res.json(result.rows[0])
  } catch (error) {
    console.error('Failed to update admin product:', error)
    res.status(500).json({ error: 'Ürün bilgileri güncellenemedi' })
  }
})

app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const productId = Number(req.params.id)
  if (!Number.isSafeInteger(productId) || productId <= 0) {
    return res.status(400).json({ error: 'Geçersiz ürün numarası' })
  }

  try {
    const result = await pool.query('DELETE FROM products WHERE id = $1 RETURNING id', [productId])
    if (!result.rows.length) {
      return res.status(404).json({ error: 'Ürün bulunamadı' })
    }
    res.json({ deleted: true, archived: false })
  } catch (error) {
    if (error.code === '23503') {
      try {
        const archived = await pool.query(
          'UPDATE products SET is_active = FALSE WHERE id = $1 RETURNING id',
          [productId],
        )
        if (!archived.rows.length) {
          return res.status(404).json({ error: 'Ürün bulunamadı' })
        }
        return res.json({ deleted: true, archived: true })
      } catch (archiveError) {
        console.error('Failed to archive referenced product:', archiveError)
        return res.status(500).json({ error: 'Ürün arşivlenemedi' })
      }
    }
    console.error('Failed to delete admin product:', error)
    res.status(500).json({ error: 'Ürün silinemedi' })
  }
})

app.post('/api/admin/products/:id/variants', requireAdmin, async (req, res) => {
  const productId = Number(req.params.id)
  const validationError = validateVariantInput(req.body)
  if (!Number.isSafeInteger(productId) || productId <= 0) {
    return res.status(400).json({ error: 'Geçersiz ürün numarası' })
  }
  if (validationError) {
    return res.status(400).json({ error: validationError })
  }

  let client
  let transactionStarted = false
  try {
    client = await pool.connect()
    await client.query('BEGIN')
    transactionStarted = true
    const product = await client.query(
      'SELECT id FROM products WHERE id = $1 AND is_active = TRUE FOR UPDATE',
      [productId],
    )
    if (!product.rows.length) {
      await client.query('ROLLBACK')
      transactionStarted = false
      return res.status(404).json({ error: 'Ürün bulunamadı' })
    }
    const { weight_label: weightLabel, price, stock } = req.body
    const result = await client.query(
      `INSERT INTO product_variants (product_id, weight_label, price, stock)
       VALUES ($1, $2, $3, $4)
       RETURNING id, product_id, weight_label, price, stock`,
      [productId, weightLabel.trim(), price.toFixed(2), stock],
    )
    await client.query('COMMIT')
    transactionStarted = false
    res.status(201).json(result.rows[0])
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query('ROLLBACK')
      } catch (rollbackError) {
        console.error('Failed to roll back variant creation:', rollbackError)
      }
    }
    console.error('Failed to create product variant:', error)
    res.status(500).json({ error: 'Yeni gramaj seçeneği eklenemedi' })
  } finally {
    if (client) client.release()
  }
})

app.delete('/api/admin/variants/:id', requireAdmin, async (req, res) => {
  const variantId = Number(req.params.id)
  if (!Number.isSafeInteger(variantId) || variantId <= 0) {
    return res.status(400).json({ error: 'Geçersiz varyant numarası' })
  }

  let client
  let transactionStarted = false
  try {
    client = await pool.connect()
    await client.query('BEGIN')
    transactionStarted = true
    const variant = await client.query(
      `SELECT v.id, v.product_id
       FROM product_variants v
       JOIN products p ON p.id = v.product_id
       WHERE v.id = $1 AND p.is_active = TRUE
       FOR UPDATE OF p, v`,
      [variantId],
    )
    if (!variant.rows.length) {
      await client.query('ROLLBACK')
      transactionStarted = false
      return res.status(404).json({ error: 'Ürün varyantı bulunamadı' })
    }
    const productId = variant.rows[0].product_id
    const countResult = await client.query(
      'SELECT COUNT(*)::integer AS count FROM product_variants WHERE product_id = $1',
      [productId],
    )
    if (countResult.rows[0].count <= 1) {
      await client.query('ROLLBACK')
      transactionStarted = false
      return res.status(409).json({ error: 'Ürünün son gramaj seçeneği silinemez' })
    }
    await client.query('DELETE FROM product_variants WHERE id = $1', [variantId])
    await client.query('COMMIT')
    transactionStarted = false
    res.json({ deleted: true, id: variantId })
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query('ROLLBACK')
      } catch (rollbackError) {
        console.error('Failed to roll back variant deletion:', rollbackError)
      }
    }
    if (error.code === '23503') {
      return res.status(409).json({ error: 'Bu gramaj geçmiş siparişlerde kullanıldığı için silinemez' })
    }
    console.error('Failed to delete product variant:', error)
    res.status(500).json({ error: 'Ürün gramajı silinemedi' })
  } finally {
    if (client) client.release()
  }
})

app.patch('/api/admin/variants/:id', requireAdmin, async (req, res) => {
  const variantId = Number(req.params.id)
  const { price, stock, weight_label: weightLabel } = req.body || {}

  if (!Number.isSafeInteger(variantId) || variantId <= 0) {
    return res.status(400).json({ error: 'Geçersiz varyant numarası' })
  }
  if (
    typeof price !== 'number' ||
    !Number.isFinite(price) ||
    price < 0 ||
    price > 99999999.99 ||
    Math.abs(price * 100 - Math.round(price * 100)) > 1e-7
  ) {
    return res.status(400).json({ error: 'Fiyat 0 ile 99.999.999,99 TL arasında ve en fazla iki ondalık basamaklı olmalıdır' })
  }
  if (!Number.isSafeInteger(stock) || stock < 0 || stock > 2147483647) {
    return res.status(400).json({ error: 'Stok 0 ile 2.147.483.647 arasında tam sayı olmalıdır' })
  }
  if (
    weightLabel !== undefined &&
    (typeof weightLabel !== 'string' || !weightLabel.trim() || weightLabel.trim().length > 50)
  ) {
    return res.status(400).json({ error: 'Gramaj adı 1 ile 50 karakter arasında olmalıdır' })
  }

  try {
    const result = await pool.query(
      `
        UPDATE product_variants
        SET price = $1, stock = $2, weight_label = COALESCE($3, weight_label)
        WHERE id = $4
        RETURNING id, product_id, weight_label, price, stock
      `,
      [price.toFixed(2), stock, weightLabel === undefined ? null : weightLabel.trim(), variantId],
    )
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Ürün varyantı bulunamadı' })
    }
    res.json(result.rows[0])
  } catch (error) {
    console.error('Failed to update product variant:', error)
    res.status(500).json({ error: 'Ürün fiyatı veya stoğu güncellenemedi' })
  }
})

app.listen(port, () => {
  console.log(`Server listening on port ${port}`)
})
