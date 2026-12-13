function LegalDocumentContent({ document }) {
  return (
    <div className="legal-document">
      <p className="legal-intro">{document.intro}</p>
      {document.sections.map((section) => (
        <section className="legal-document-section" key={section.heading}>
          <h2>{section.heading}</h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </section>
      ))}
    </div>
  )
}

export default LegalDocumentContent
