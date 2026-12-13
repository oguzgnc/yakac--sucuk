import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import LegalDocumentContent from './LegalDocumentContent.jsx'
import legalTexts from '../data/legalTexts.js'

function LegalModal({ slug, onClose }) {
  const modalRef = useRef(null)
  const document = legalTexts.find((item) => item.slug === slug)

  useEffect(() => {
    if (!document) {
      return undefined
    }

    const previousOverflow = window.document.body.style.overflow
    const previousFocus = window.document.activeElement
    window.document.body.style.overflow = 'hidden'
    modalRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.stopImmediatePropagation()
        onClose()
      }
    }

    window.document.addEventListener('keydown', handleKeyDown, true)
    return () => {
      window.document.body.style.overflow = previousOverflow
      window.document.removeEventListener('keydown', handleKeyDown, true)
      if (previousFocus instanceof HTMLElement) {
        previousFocus.focus()
      }
    }
  }, [document, onClose])

  if (!document) {
    return null
  }

  return createPortal(
    <div className="legal-modal-overlay" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section
        className="legal-modal"
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-modal-title"
        tabIndex="-1"
      >
        <header className="legal-modal-header">
          <div>
            <p className="legal-eyebrow">YASAL BİLGİLENDİRME</p>
            <h2 id="legal-modal-title">{document.title}</h2>
          </div>
          <button className="drawer-close" type="button" onClick={onClose} aria-label="Yasal metni kapat">
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
          </button>
        </header>
        <div className="legal-modal-content">
          <LegalDocumentContent document={document} />
        </div>
      </section>
    </div>,
    window.document.body,
  )
}

export default LegalModal
