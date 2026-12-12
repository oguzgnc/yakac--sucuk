const dotenv = require('dotenv')
const { Pool } = require('pg')

dotenv.config()

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
})

pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL pool error:', error)
})

module.exports = pool
