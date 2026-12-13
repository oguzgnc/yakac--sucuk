import { useState } from 'react'
import { Link } from 'react-router-dom'
import { loginAdmin } from '../services/api.js'

function AdminLogin({ onSuccess }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')

    try {
      const session = await loginAdmin(password)
      onSuccess(session)
    } catch (loginError) {
      setError(loginError instanceof TypeError
        ? 'Sunucuya ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.'
        : loginError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="admin-login-page">
      <header className="admin-login-header">
        <Link className="admin-back-link" to="/">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16 10H4m5-5-5 5 5 5" /></svg>
          <span>Mağazaya dön</span>
        </Link>
        <Link className="admin-wordmark" to="/" aria-label="Seydi Yakacı mağazası">
          <span>SEYDİ YAKACI</span>
          <small>S U C U K L A R I</small>
        </Link>
        <span aria-hidden="true" />
      </header>

      <section className="admin-login-card" aria-labelledby="admin-login-title">
        <p className="admin-eyebrow"><span />GÜVENLİ YÖNETİCİ ALANI</p>
        <h1 id="admin-login-title">Yönetici Girişi</h1>
        <p className="admin-login-description">
          Sipariş ve ürün yönetim paneline devam etmek için yönetici şifrenizi girin.
        </p>
        <form className="admin-login-form" onSubmit={handleSubmit}>
          <label htmlFor="admin-password">Yönetici şifresi</label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            autoFocus
          />
          {error && <p className="admin-login-error" role="alert">{error}</p>}
          <button type="submit" disabled={submitting}>
            {submitting ? 'Kontrol ediliyor…' : 'Panele giriş yap'}
          </button>
        </form>
        <p className="admin-login-footnote">Bu alan yalnızca yetkili personel içindir.</p>
      </section>
    </main>
  )
}

export default AdminLogin
