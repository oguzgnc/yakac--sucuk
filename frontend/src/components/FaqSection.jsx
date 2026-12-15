import { useState } from 'react'
import companyInfo from '../config/companyInfo.js'

const questions = [
  {
    question: 'Sucuk ve pastırmalar kargoda bozulur mu?',
    answer: 'Ürünler vakumlu ambalajla hazırlanır; ısı yalıtımlı strafor kutu ve buz aküsüyle soğuk zincir korunarak gönderilir. Paketinizi teslim aldıktan sonra ürünleri buzdolabında muhafaza edin.',
  },
  {
    question: 'Cuma günleri neden kargo çıkışı yapılmıyor?',
    answer: 'Ürünlerimizin hafta sonu kargo şubesinde bekleyip tazeliğini kaybetmemesi için çıkışlarımızı Pazartesi–Perşembe günleri yapıyoruz. Cuma günü verilen siparişler takip eden ilk iş gününde hazırlanır.',
  },
  {
    question: 'Kangal sucuk gramajları neden “ortalama 450g” olarak belirtiliyor?',
    answer: 'Sucuklarımız geleneksel el dolumuyla hazırlanır ve doğal kurutma sürecinden geçer. Bu üretim biçimi nedeniyle her kangalın gramajında küçük farklılıklar olabilir; belirtilen değer ortalamadır.',
  },
  {
    question: 'Siparişimi nasıl takip edebilirim?',
    answer: `Siparişiniz tamamlandığında sipariş numaranız paylaşılır; kargo firmasına teslim edildiğinde kargo takip bilgisi tarafınıza iletilir. Sipariş veya takip desteği için ${companyInfo.phone} numarasından ya da ${companyInfo.email} adresinden bize ulaşabilirsiniz.`,
  },
  {
    question: 'İade ve değişim koşulları nelerdir?',
    answer: 'Bozulabilir nitelikteki gıda ürünlerinde ilgili mevzuat uyarınca cayma hakkı istisnası uygulanabilir. Kargo kaynaklı hasar veya teslimat sorunu varsa teslimat anında fotoğrafla bize ulaşın; hasarlı gönderiler için anında telafi garantimiz vardır.',
  },
]

function FaqSection() {
  const [openQuestion, setOpenQuestion] = useState(null)

  return (
    <section className="faq-section section-wrap" id="sikca-sorulanlar">
      <div className="faq-heading" data-reveal>
        <p className="eyebrow"><span className="eyebrow-line" />MERAK EDİLENLER</p>
        <h2>İçiniz rahat olsun.</h2>
        <p>Ürün, kargo ve sipariş süreciyle ilgili sık sorulanlar.</p>
      </div>
      <div className="faq-list">
        {questions.map((item, index) => {
          const isOpen = openQuestion === index
          const answerId = `faq-answer-${index + 1}`
          return (
            <article className={`faq-item${isOpen ? ' faq-item-open' : ''}`} data-reveal key={item.question}>
              <h3>
                <button
                  className="faq-question"
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={answerId}
                  onClick={() => setOpenQuestion(isOpen ? null : index)}
                >
                  <span className="faq-index">0{index + 1}</span>
                  <span>{item.question}</span>
                  <span className="faq-toggle" aria-hidden="true">{isOpen ? '−' : '+'}</span>
                </button>
              </h3>
              <div className="faq-answer" id={answerId} aria-hidden={!isOpen}>
                <div className="faq-answer-inner"><p>{item.answer}</p></div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export default FaqSection
