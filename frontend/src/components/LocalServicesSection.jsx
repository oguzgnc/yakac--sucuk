import { WHATSAPP_URL } from './WhatsAppButton.jsx'

const services = [
  {
    number: '01',
    title: 'Yemeklik & Adaklık Kuzu',
    description: 'İslami usullere uygun, özenle seçilmiş yerli kuzu temini için Kütahya içi hizmet.',
    detail: 'Özenle seçilmiş yerli kuzu',
  },
  {
    number: '02',
    title: 'Profesyonel Parçalama & İşleme',
    description: 'İsteğinize göre kuşbaşı, kıyma, pirzola veya sucukluk hazırlama.',
    detail: 'İsteğe göre hazırlık',
  },
  {
    number: '03',
    title: 'Günlük Taze Et & Köfte',
    description: 'Kütahya içi aynı gün teslimat ve mağazadan teslim imkânı.',
    detail: 'Günlük taze, yerel hizmet',
  },
]

function LocalServicesSection() {
  return (
    <section className="local-services-section" id="kutahya-hizmetleri">
      <div className="local-services-inner section-wrap">
        <div className="local-services-heading" data-reveal>
          <p className="eyebrow"><span className="eyebrow-line" />KÜTAHYA’DA YEREL HİZMET</p>
          <h2>Kütahya İçi Özel Kasap &amp; Adaklık Hizmetleri</h2>
          <p>İhtiyacınızı ustamızla paylaşın; size uygun hazırlık ve teslimat seçeneklerini birlikte belirleyelim.</p>
          <a className="button local-services-cta" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
            Kütahya İçi Bilgi &amp; Sipariş Al
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13m-5-5 5 5-5 5" /></svg>
          </a>
        </div>
        <div className="local-service-list">
          {services.map((service) => (
            <article className="local-service-card" data-reveal key={service.number}>
              <span className="local-service-number">{service.number}</span>
              <div>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <span className="local-service-detail">{service.detail}</span>
              </div>
              <span className="local-service-arrow" aria-hidden="true">↗</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export default LocalServicesSection
