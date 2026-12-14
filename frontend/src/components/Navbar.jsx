import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

const links = [
  { href: '#urunler', label: 'Ürünler' },
  { href: '#ustaligimiz', label: 'Ustalığımız' },
  { href: '#soguk-zincir', label: 'Soğuk zincir' },
  { href: '#iletisim', label: 'İletişim' },
]

function Navbar({ cartCount, onCartClick }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()
  const navigate = useNavigate()

  function closeMenu() {
    setMenuOpen(false)
  }

  function navigateToSection(event, href) {
    event.preventDefault()
    closeMenu()
    const targetId = href.slice(1)

    if (pathname !== '/') {
      navigate('/', { state: { scrollTarget: targetId } })
      return
    }

    document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' })
    window.history.replaceState(null, '', '/')
  }

  return (
    <header className="site-header">
      <div className="nav-shell">
        <a
          className="wordmark"
          href="#baslangic"
          aria-label="Seydi Yakacı Sucukları, ana sayfa"
          onClick={(event) => navigateToSection(event, '#baslangic')}
        >
          <img
            className="brand-logo h-10 w-auto origin-left object-contain mix-blend-multiply"
            src="/images/logo-full.webp"
            alt="Seydi Yakacı Sucukları"
          />
        </a>
        <button
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? 'Menüyü kapat' : 'Menüyü aç'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
        </button>
        <nav className={`main-nav${menuOpen ? ' nav-open' : ''}`} aria-label="Ana menü">
          {links.map((link) => (
            <a key={link.href} href={link.href} onClick={(event) => navigateToSection(event, link.href)}>
              {link.label}
            </a>
          ))}
        </nav>
        <button
          className="cart-button"
          type="button"
          onClick={onCartClick}
          aria-label={`Sepeti aç, ${cartCount} ürün`}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4.5 8h15l-1.2 12H5.7L4.5 8Z" />
            <path d="M9 9V6a3 3 0 0 1 6 0v3" />
          </svg>
          <span>Sepet</span>
          <span className="cart-count">{cartCount}</span>
        </button>
      </div>
    </header>
  )
}

export default Navbar
