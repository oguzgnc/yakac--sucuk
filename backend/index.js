const cors = require('cors')
const express = require('express')
const pool = require('./db')

const app = express()
const port = Number(process.env.PORT) || 5000
const orderStatuses = ['Hazırlanıyor', 'Kargolandı', 'Teslim Edildi', 'İptal']

app.use(cors())
app.use(express.json())

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' })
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

app.post('/api/orders', async (req, res) => {
  const {
    customer_name: customerName,
    customer_phone: customerPhone,
    customer_address: customerAddress,
    order_note: orderNote,
    items,
  } = req.body || {}

  if (
    typeof customerName !== 'string' ||
    !customerName.trim() ||
    typeof customerPhone !== 'string' ||
    !customerPhone.trim() ||
    typeof customerAddress !== 'string' ||
    !customerAddress.trim()
  ) {
    return res.status(400).json({ error: 'Müşteri adı, telefonu ve adresi gereklidir' })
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
          customer_address,
          order_note,
          total_amount
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id, order_number, total_amount, status, created_at
      `,
      [
        orderId,
        orderNumber,
        customerName.trim(),
        customerPhone.trim(),
        customerAddress.trim(),
        typeof orderNote === 'string' && orderNote.trim() ? orderNote.trim() : null,
        totalResult.rows[0].total_amount,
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
    res.status(201).json(orderResult.rows[0])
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

app.get('/api/orders', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        o.id,
        o.order_number,
        o.customer_name,
        o.customer_phone,
        o.customer_address,
        o.order_note,
        o.total_amount,
        o.status,
        o.created_at,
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

app.patch('/api/orders/:id/status', async (req, res) => {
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
      'UPDATE orders SET status = $1 WHERE id = $2 RETURNING id, order_number, status',
      [status, orderId],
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

app.listen(port, () => {
  console.log(`Server listening on port ${port}`)
})
