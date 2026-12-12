function StorySection() {
  return (
    <section className="story-section" id="ustaligimiz">
      <div className="story-inner section-wrap">
        <div className="story-art" data-reveal aria-label="Doğal baharatlar ve geleneksel üretimi anlatan illüstrasyon">
          <div className="story-art-frame">
            <svg viewBox="0 0 480 530" role="img" aria-labelledby="story-art-title">
              <title id="story-art-title">Baharat dalları ve usta eliyle hazırlanmış ürünler</title>
              <rect x="16" y="16" width="448" height="498" fill="#eadfcf" />
              <rect x="27" y="27" width="426" height="476" fill="none" stroke="#b8863b" />
              <path d="M93 416c56-68 100-149 137-266m6 266c-2-96-1-181 6-274" fill="none" stroke="#596044" strokeWidth="4" strokeLinecap="round" />
              <path d="M142 341c-39-6-62-31-67-61 36 2 59 20 67 61Zm38-72c-35-14-51-42-48-72 34 9 52 33 48 72Zm28-68c-29-20-38-48-29-75 29 15 41 41 29 75Zm-84 139c-29-15-39-41-32-66 28 12 41 35 32 66Z" fill="#7b8058" stroke="#596044" strokeWidth="2" />
              <path d="M247 321c41-65 77-135 97-221m-44 157c36-5 60-27 70-56-34 1-58 17-70 56Zm16-74c31-13 47-37 48-64-31 8-49 30-48 64Zm13-61c24-19 31-43 24-68-24 15-34 38-24 68Z" fill="#929068" stroke="#596044" strokeWidth="2" />
              <path d="M143 427c39-35 89-52 151-50" fill="none" stroke="#6b1414" strokeWidth="2" />
              <circle cx="345" cy="366" r="48" fill="#b8863b" />
              <circle cx="345" cy="366" r="39" fill="#6b1414" />
              <text x="345" y="362" textAnchor="middle" fill="#f7f3ec" fontSize="11" letterSpacing="2" fontFamily="sans-serif">YAKACI</text>
              <text x="345" y="380" textAnchor="middle" fill="#e4c384" fontSize="7" letterSpacing="1.5" fontFamily="sans-serif">USTA İŞİ</text>
              <path d="M54 466h372" stroke="#b8863b" />
              <text x="240" y="489" textAnchor="middle" fill="#6b1414" fontSize="9" letterSpacing="3" fontFamily="sans-serif">İYİ ET · İYİ BAHARAT · SABIR</text>
            </svg>
          </div>
          <span className="story-art-caption">TEZGAHTAN BİR NOT&nbsp; / &nbsp;01</span>
        </div>
        <div className="story-copy" data-reveal>
          <p className="eyebrow"><span className="eyebrow-line" />BİZİM USULÜMÜZ</p>
          <h2>İyi lezzet,<br /><em>vaktini bekler.</em></h2>
          <p>
            Bizim için sucuk yapmak, malzemeleri bir araya getirmekten fazlası.
            Kütahya’nın köklü şarküteri geleneğinden aldığımız usulle; dana etini
            özenle seçiyor, baharatı ölçüsünde kullanıyor, gerisini zamana bırakıyoruz.
          </p>
          <p>
            Doğal fermantasyon, etin ve baharatın kendi karakterini ortaya çıkarır.
            Ürünlerimizi siparişiniz için hazırlıyor, tazeliğini koruması için
            soğuk zincirle kapınıza ulaştırıyoruz. Kısa yol yok; iyi lezzetin yolu bu.
          </p>
          <a className="text-link" href="#urunler">
            Tezgâhtaki lezzetleri görün
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13m-5-5 5 5-5 5" /></svg>
          </a>
          <div className="signature"><span>Seydi Yakacı ustaları</span><i>İşimizin başında.</i></div>
        </div>
      </div>
    </section>
  )
}

export default StorySection
