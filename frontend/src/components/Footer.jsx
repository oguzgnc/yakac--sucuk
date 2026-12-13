import { useState } from 'react'
import { Link } from 'react-router-dom'
import companyInfo from '../config/companyInfo.js'
import legalTexts from '../data/legalTexts.js'
import { WHATSAPP_URL } from './WhatsAppButton.jsx'

function Footer() {
  const [currentYear] = useState(() => new Date().getFullYear())

  return (
    <footer className="site-footer" id="iletisim">
      <div className="footer-main section-wrap">
        <div className="footer-brand">
          <a className="wordmark footer-wordmark" href="#baslangic" aria-label="Seydi Yakacı Sucukları, başa dön">
            <span className="wordmark-name">SEYDİ YAKACI</span>
            <span className="wordmark-caption">S U C U K L A R I</span>
          </a>
          <p>Kütahya’nın şarküteri geleneğinden<br />sofranıza, ustalıkla.</p>
          <span className="footer-origin">KÜTAHYA’DAN SEVGİYLE&nbsp; · &nbsp;39°25′ N</span>
        </div>
        <div className="footer-links">
          <h2>Keşfedin</h2>
          <a href="/#urunler">Ürünlerimiz</a>
          <a href="/#ustaligimiz">Ustalığımız</a>
          <a href="/#soguk-zincir">Soğuk zincir</a>
        </div>
        <div className="footer-shipping" id="soguk-zincir">
          <h2>Özenle yola çıkar</h2>
          <p>Ürünlerimiz tazeliğini koruması için buz akülü, soğuk zincir kargo ile gönderilir.</p>
          <p className="shipping-note"><span>!</span> Cuma günleri kargo çıkışı yapılmaz.</p>
        </div>
        <div className="footer-legal">
          <h2>Yasal bilgiler</h2>
          {legalTexts.map((document) => (
            <Link key={document.slug} to={`/yasal/${document.slug}`}>{document.title}</Link>
          ))}
        </div>
        <div className="footer-contact">
          <h2>Sofranıza buyurun</h2>
          <p>{companyInfo.address}</p>
          <p><a href={`tel:${companyInfo.phone}`}>{companyInfo.phone}</a></p>
          <p><a href={`mailto:${companyInfo.email}`}>{companyInfo.email}</a></p>
          <p className="footer-registration">İşletme kayıt no: {companyInfo.foodRegistrationNo}</p>
          <a
            className="whatsapp-link"
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20.2 11.7a8.2 8.2 0 0 1-12.1 7.2L3.5 20l1.2-4.4a8.2 8.2 0 1 1 15.5-3.9Z" />
              <path d="M8.2 8.1c.2-.5.4-.5.7-.5h.5c.2 0 .4.1.5.4l.7 1.7c.1.2.1.4 0 .6l-.5.6c-.2.2-.2.4-.1.6.5.9 1.2 1.6 2.1 2.1.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.7.8c.2.1.3.3.3.5 0 .3-.2 1.2-.8 1.6-.6.4-1.2.6-2 .4-1-.2-2.2-.8-3.4-1.8-1.8-1.5-2.9-3.3-3-4.2-.2-.9.1-1.5.4-1.8Z" />
            </svg>
            WhatsApp sipariş hattı
            <span>↗</span>
          </a>
        </div>
      </div>
      <div className="footer-trust-bar section-wrap" aria-label="Ödeme ve bağlantı güvenliği">
        <span className="footer-trust-heading">Güvenli alışveriş</span>
        <div className="footer-trust-badges">
          <span className="footer-trust-badge footer-paytr-badge" aria-label="PayTR güvenli ödeme">
            <svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 2.5 24 6v7.2c0 6.1-4.1 10.1-10 12.3C8.1 23.3 4 19.3 4 13.2V6l10-3.5Z" /><path d="m9.5 13.8 3 3 6-6.2" /></svg>
            <span>PayTR <small>Güvenli Ödeme</small></span>
          </span>
          <span className="footer-trust-badge footer-card-logo" aria-label="Visa">
            <svg viewBox="0 0 58 24" role="img"><text x="2" y="19">VISA</text></svg>
          </span>
          <span className="footer-trust-badge footer-mastercard-badge" aria-label="Mastercard">
            <svg viewBox="0 0 48 28" role="img"><circle cx="18" cy="14" r="11" /><circle cx="30" cy="14" r="11" /></svg>
          </span>
          <span className="footer-trust-badge footer-card-logo footer-troy-badge" aria-label="Troy">
            <svg viewBox="0 0 58 24" role="img"><text x="2" y="19">TROY</text></svg>
          </span>
          <span className="footer-trust-badge footer-ssl-badge" aria-label="256-bit SSL ile korunan bağlantı">
            <svg viewBox="0 0 28 28" aria-hidden="true"><rect x="5" y="12" width="18" height="13" rx="2" /><path d="M9 12V8a5 5 0 0 1 10 0v4m-5 5v3" /></svg>
            <span>256-Bit SSL</span>
          </span>
        </div>
      </div>
      <div className="footer-bottom section-wrap">
        <span>© {currentYear} Seydi Yakacı Sucukları. Tüm hakları saklıdır.</span>
        <span>İyi et, iyi baharat, sabır.</span>
        <a href="#baslangic" aria-label="Sayfanın başına dön">Başa dön ↑</a>
      </div>
    </footer>
  )
}

export default Footer
