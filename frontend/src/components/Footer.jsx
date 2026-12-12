import { useState } from 'react'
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
          <a href="#urunler">Ürünlerimiz</a>
          <a href="#ustaligimiz">Ustalığımız</a>
          <a href="#soguk-zincir">Soğuk zincir</a>
        </div>
        <div className="footer-shipping" id="soguk-zincir">
          <h2>Özenle yola çıkar</h2>
          <p>Ürünlerimiz tazeliğini koruması için buz akülü, soğuk zincir kargo ile gönderilir.</p>
          <p className="shipping-note"><span>!</span> Cuma günleri kargo çıkışı yapılmaz.</p>
        </div>
        <div className="footer-contact">
          <h2>Sofranıza buyurun</h2>
          <p>Sipariş ve ürün sorularınız için bize yazın.</p>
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
      <div className="footer-bottom section-wrap">
        <span>© {currentYear} Seydi Yakacı Sucukları. Tüm hakları saklıdır.</span>
        <span>İyi et, iyi baharat, sabır.</span>
        <a href="#baslangic" aria-label="Sayfanın başına dön">Başa dön ↑</a>
      </div>
    </footer>
  )
}

export default Footer
