function Hero() {
  return (
    <section className="hero section-wrap" id="baslangic">
      <div className="hero-copy" data-reveal>
        <p className="eyebrow"><span className="eyebrow-line" />KÜTAHYA’DAN SOFRANIZA</p>
        <h1>Geleneksel ustalık,<br /><em>doğal baharatlar,</em><br />sofranızda.</h1>
        <p className="hero-description">
          İyi sucuk aceleye gelmez. Özenle seçilen dana eti, dengeli baharatlar ve
          zamanın işi olan doğal fermantasyonla; her dilimde gerçek ustalığın tadı.
        </p>
        <div className="hero-actions">
          <a className="button button-primary" href="#urunler">
            Ürünleri keşfet
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13m-5-5 5 5-5 5" /></svg>
          </a>
          <span className="hero-assurance">%100 dana eti <i /> Soğuk zincir kargo</span>
        </div>
      </div>
      <div className="hero-visual" data-reveal>
        <div className="hero-visual-paper">
          <span className="art-note art-note-top">KÜTAHYA’DAN<br />USTALIKLA</span>
          <span className="art-note art-note-bottom">İYİ ET, SABIR, BAHARAT</span>
          <img
            className="hero-emblem w-56 aspect-square rounded-full object-contain mix-blend-multiply drop-shadow-md sm:w-64 md:w-72"
            src="/images/logo-emblem.webp"
            alt="Seydi Yakacı Sucukları amblemi"
          />
          <span className="art-stamp">USTA<br />İŞİ</span>
        </div>
        <div className="hero-side-note">BİR KÜTAHYA<br />GELENEĞİ&nbsp; · &nbsp;1968</div>
        <div className="hero-index">39°25′ N<br />29°59′ E</div>
      </div>
      <a className="scroll-cue" href="#urunler" aria-label="Ürünlere kaydır">
        <span /> KEŞFET
      </a>
    </section>
  )
}

export default Hero
