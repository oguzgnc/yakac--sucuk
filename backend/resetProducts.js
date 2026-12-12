const pool = require('./db')
const seedProducts = require('./productSeed')

async function resetProducts() {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')
    await client.query('TRUNCATE TABLE products, product_variants RESTART IDENTITY CASCADE')

    for (const product of seedProducts) {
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
    console.log('Products and variants reset; dependent order_items were also cleared.')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

resetProducts()
  .catch((error) => {
    console.error('Product reset failed:', error)
    process.exitCode = 1
  })
  .finally(() => pool.end())
