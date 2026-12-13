import { Link, useParams } from 'react-router-dom'
import LegalDocumentContent from '../components/LegalDocumentContent.jsx'
import companyInfo from '../config/companyInfo.js'
import legalTexts from '../data/legalTexts.js'

const legalUpdatedAt = new Intl.DateTimeFormat('tr-TR').format(new Date())

function LegalPage() {
  const { slug } = useParams()
  const document = legalTexts.find((item) => item.slug === slug)

  if (!document) {
    return (
      <main className="legal-page">
        <div className="legal-page-inner legal-not-found">
          <p className="legal-eyebrow">SEYDİ YAKACI · BİLGİLENDİRME</p>
          <h1>Aradığınız metin bulunamadı.</h1>
          <Link className="button button-primary" to="/">Mağazaya dön</Link>
        </div>
      </main>
    )
  }

  return (
    <main className="legal-page">
      <header className="legal-page-header">
        <Link className="button button-outline" to="/">← Mağazaya dön</Link>
        <span>{companyInfo.brandName}</span>
      </header>
      <article className="legal-page-inner">
        <p className="legal-eyebrow">YASAL BİLGİLENDİRME</p>
        <h1>{document.title}</h1>
        <p className="legal-updated">Güncelleme tarihi: {legalUpdatedAt}</p>
        <LegalDocumentContent document={document} />
        <div className="legal-page-return">
          <Link className="button button-primary" to="/">Mağazaya dön</Link>
        </div>
      </article>
    </main>
  )
}

export default LegalPage
