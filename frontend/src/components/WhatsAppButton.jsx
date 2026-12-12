const WHATSAPP_PHONE = '905XXXXXXXXX'
const WHATSAPP_MESSAGE = 'Merhaba, Yakacı Sucukları hakkında bilgi almak istiyorum.'
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`

function WhatsAppButton() {
  return (
    <a
      className="floating-whatsapp"
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp üzerinden sipariş ve bilgi alın"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20.2 11.7a8.2 8.2 0 0 1-12.1 7.2L3.5 20l1.2-4.4a8.2 8.2 0 1 1 15.5-3.9Z" />
        <path d="M8.2 8.1c.2-.5.4-.5.7-.5h.5c.2 0 .4.1.5.4l.7 1.7c.1.2.1.4 0 .6l-.5.6c-.2.2-.2.4-.1.6.5.9 1.2 1.6 2.1 2.1.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.7.8c.2.1.3.3.3.5 0 .3-.2 1.2-.8 1.6-.6.4-1.2.6-2 .4-1-.2-2.2-.8-3.4-1.8-1.8-1.5-2.9-3.3-3-4.2-.2-.9.1-1.5.4-1.8Z" />
      </svg>
      <span>WhatsApp Sipariş</span>
      <span className="floating-whatsapp-arrow" aria-hidden="true">↗</span>
    </a>
  )
}

export default WhatsAppButton
