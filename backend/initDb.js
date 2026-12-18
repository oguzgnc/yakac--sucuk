const pool = require('./db')
const seedProducts = require('./productSeed')

const schema = [
  `
    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      category VARCHAR(100),
      image_url TEXT,
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    )
  `,
  `
    CREATE TABLE IF NOT EXISTS product_variants (
      id SERIAL PRIMARY KEY,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      weight_label VARCHAR(50) NOT NULL,
      price NUMERIC(10, 2) NOT NULL,
      stock INTEGER DEFAULT 100
    )
  `,
  `
    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      order_number VARCHAR(50) NOT NULL UNIQUE,
      customer_name VARCHAR(255) NOT NULL,
      customer_phone VARCHAR(50) NOT NULL,
      customer_email VARCHAR(255),
      customer_address TEXT NOT NULL,
      order_note TEXT,
      shipping_fee NUMERIC(10, 2) DEFAULT 0,
      cargo_company VARCHAR(100),
      tracking_number VARCHAR(100),
      total_amount NUMERIC(10, 2) NOT NULL,
      status VARCHAR(50) DEFAULT 'Hazırlanıyor',
      paytr_merchant_oid VARCHAR(64),
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      delivered_at TIMESTAMPTZ
    )
  `,
  'ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_email VARCHAR(255)',
  'ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_fee NUMERIC(10, 2) DEFAULT 0',
  'ALTER TABLE orders ADD COLUMN IF NOT EXISTS cargo_company VARCHAR(100)',
  'ALTER TABLE orders ADD COLUMN IF NOT EXISTS tracking_number VARCHAR(100)',
  'ALTER TABLE orders ADD COLUMN IF NOT EXISTS paytr_merchant_oid VARCHAR(64)',
  'ALTER TABLE orders ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ',
  'ALTER TABLE orders ALTER COLUMN updated_at SET DEFAULT CURRENT_TIMESTAMP',
  'ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ',
  'CREATE UNIQUE INDEX IF NOT EXISTS orders_paytr_merchant_oid_unique ON orders (paytr_merchant_oid) WHERE paytr_merchant_oid IS NOT NULL',
  `
    CREATE TABLE IF NOT EXISTS order_items (
      id SERIAL PRIMARY KEY,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id),
      variant_id INTEGER NOT NULL REFERENCES product_variants(id),
      product_name VARCHAR(255) NOT NULL,
      weight_label VARCHAR(50) NOT NULL,
      unit_price NUMERIC(10, 2) NOT NULL,
      quantity INTEGER NOT NULL
    )
  `,
]

async function initializeDatabase() {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')
    for (const statement of schema) {
      await client.query(statement)
    }

    for (const product of seedProducts) {
      const existingProduct = await client.query(
        'SELECT id FROM products WHERE name = $1 ORDER BY id LIMIT 1',
        [product.name],
      )
      if (existingProduct.rows.length > 0) {
        continue
      }

      const productResult = await client.query(
        `
          INSERT INTO products (name, description, category, image_url)
          VALUES ($1, $2, $3, $4)
          RETURNING id
        `,
        [product.name, product.description, product.category, product.imageUrl],
      )
      const productId = productResult.rows[0].id

      for (const variant of product.variants) {
        await client.query(
          `
            INSERT INTO product_variants (product_id, weight_label, price)
            VALUES ($1, $2, $3)
          `,
          [productId, variant.weightLabel, variant.price],
        )
      }
    }

    await client.query('COMMIT')
    console.log('Database tables are ready.')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

initializeDatabase()
  .catch((error) => {
    console.error('Database initialization failed:', error)
    process.exitCode = 1
  })
  .finally(() => pool.end())
