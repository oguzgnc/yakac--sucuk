const nodemailer = require('nodemailer')

const brandColor = '#6B1414'
const paperColor = '#F7F3EC'

let testTransporterPromise

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character])
}

function formatCurrency(value) {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  }).format(Number(value) || 0)
}

function formatAddress(order) {
  return escapeHtml(order.customer_address).replace(/\r?\n/g, '<br>')
}

async function getTransport() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env
  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    return {
      transporter: nodemailer.createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT) || 587,
        secure: Number(SMTP_PORT) === 465,
        auth: { user: SMTP_USER, pass: SMTP_PASS },
      }),
      testAccount: null,
    }
  }

  if (!testTransporterPromise) {
    testTransporterPromise = nodemailer.createTestAccount().then((testAccount) => ({
      transporter: nodemailer.createTransport({
        host: testAccount.smtp.host,
        port: testAccount.smtp.port,
        secure: testAccount.smtp.secure,
        auth: { user: testAccount.user, pass: testAccount.pass },
      }),
      testAccount,
    })).catch((error) => {
      testTransporterPromise = null
      throw error
    })
  }

  return testTransporterPromise
}

function renderOrderItems(items = []) {
  if (!Array.isArray(items) || items.length === 0) {
    return '<tr><td colspan="3" style="padding:12px;color:#62594f">Ürün bilgisi bulunamadı.</td></tr>'
  }

  return items.map((item) => `
    <tr>
      <td style="padding:12px 8px;border-bottom:1px solid #e8dfd3">${escapeHtml(item.product_name)}</td>
      <td style="padding:12px 8px;border-bottom:1px solid #e8dfd3;white-space:nowrap">${escapeHtml(item.weight_label)}</td>
      <td style="padding:12px 8px;border-bottom:1px solid #e8dfd3;text-align:right;white-space:nowrap">${escapeHtml(item.quantity)} × ${formatCurrency(item.unit_price)}</td>
    </tr>
  `).join('')
}

function emailLayout(title, content) {
  return `
    <!doctype html>
    <html lang="tr">
      <head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
      <body style="margin:0;padding:24px 12px;background:${paperColor};font-family:Arial,Helvetica,sans-serif;color:#302b25">
        <table role="presentation" style="width:100%;max-width:640px;margin:0 auto;border-collapse:collapse;background:#fffdfa;border:1px solid #e7ded2">
          <tr><td style="padding:28px 32px;background:${brandColor};color:#fffaf2">
            <div style="font-family:Georgia,serif;font-size:23px;font-weight:bold">Yakacı Sucukları</div>
            <div style="margin-top:7px;color:#ead8bc;font-size:11px;letter-spacing:2px">KÜTAHYA'DAN SOFRANIZA</div>
          </td></tr>
          <tr><td style="padding:30px 32px">
            <h1 style="margin:0 0 16px;color:${brandColor};font-family:Georgia,serif;font-size:25px;font-weight:normal">${title}</h1>
            ${content}
          </td></tr>
          <tr><td style="padding:18px 32px;border-top:1px solid #e8dfd3;color:#756b5e;font-size:12px;line-height:1.7">
            Bu e-posta sipariş ve teslimat bilgilendirmesi amacıyla gönderilmiştir.
          </td></tr>
        </table>
      </body>
    </html>
  `
}

async function sendEmail({ to, subject, html, text }) {
  const { transporter, testAccount } = await getTransport()
  const info = await transporter.sendMail({
    from: process.env.SMTP_FROM || (testAccount ? `"Yakacı Sucukları" <${testAccount.user}>` : process.env.SMTP_USER),
    to,
    replyTo: process.env.ADMIN_EMAIL || undefined,
    subject,
    text,
    html,
  })

  if (testAccount) {
    const previewUrl = nodemailer.getTestMessageUrl(info)
    if (previewUrl) {
      console.log(`Ethereal test email preview: ${previewUrl}`)
      return { previewUrl, testMode: true }
    }
    return { previewUrl: null, testMode: true }
  }

  return { previewUrl: null, testMode: false }
}

async function sendOrderConfirmationEmail(order) {
  const orderNumber = escapeHtml(order.order_number)
  const customerName = escapeHtml(order.customer_name)
  const items = Array.isArray(order.items) ? order.items : []
  const rows = renderOrderItems(items)
  const total = formatCurrency(order.total_amount)
  const shipping = formatCurrency(order.shipping_fee)
  const content = `
    <p style="font-size:15px;line-height:1.7">Merhaba ${customerName},</p>
    <p style="font-size:14px;line-height:1.7">Siparişiniz alındı. Sipariş numaranız <strong style="color:${brandColor}">#${orderNumber}</strong>.</p>
    <table role="presentation" style="width:100%;margin:22px 0;border-collapse:collapse;font-size:13px">
      <thead><tr style="color:#756b5e;text-align:left"><th style="padding:8px">Ürün</th><th style="padding:8px">Gramaj</th><th style="padding:8px;text-align:right">Adet / fiyat</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p style="margin:6px 0;text-align:right;font-size:13px">Kargo: <strong>${shipping}</strong></p>
    <p style="margin:8px 0 22px;text-align:right;color:${brandColor};font-size:17px">Toplam: <strong>${total}</strong></p>
    <h2 style="margin:24px 0 8px;color:${brandColor};font-family:Georgia,serif;font-size:17px">Teslimat adresi</h2>
    <p style="margin:0;font-size:14px;line-height:1.7">${formatAddress(order)}</p>
  `
  const textItems = items.map((item) =>
    `${item.product_name} — ${item.weight_label} — ${item.quantity} × ${formatCurrency(item.unit_price)}`,
  ).join('\n')

  return sendEmail({
    to: order.customer_email,
    subject: `Siparişiniz alındı · ${order.order_number}`,
    html: emailLayout('Siparişiniz alındı', content),
    text: [
      `Merhaba ${order.customer_name},`,
      `Siparişiniz alındı. Sipariş numaranız: ${order.order_number}`,
      textItems,
      `Kargo: ${shipping}`,
      `Toplam: ${total}`,
      `Teslimat adresi: ${order.customer_address}`,
    ].join('\n\n'),
  })
}

async function sendShippingNotificationEmail(order) {
  const orderNumber = escapeHtml(order.order_number)
  const carrier = escapeHtml(order.cargo_company)
  const tracking = escapeHtml(order.tracking_number)
  const content = `
    <p style="font-size:15px;line-height:1.7">Merhaba ${escapeHtml(order.customer_name)},</p>
    <p style="font-size:14px;line-height:1.7">Siparişiniz kargoya teslim edildi. Gönderi bilgileri:</p>
    <table role="presentation" style="width:100%;margin:20px 0;border-collapse:collapse">
      <tr><td style="padding:11px 0;color:#756b5e;font-size:13px">Sipariş numarası</td><td style="padding:11px 0;text-align:right;font-size:14px;font-weight:bold">#${orderNumber}</td></tr>
      <tr><td style="padding:11px 0;border-top:1px solid #e8dfd3;color:#756b5e;font-size:13px">Kargo firması</td><td style="padding:11px 0;border-top:1px solid #e8dfd3;text-align:right;font-size:14px">${carrier}</td></tr>
    </table>
    <div style="margin:22px 0;padding:20px 14px;border:1px solid #e5d6c1;background:${paperColor};text-align:center">
      <div style="color:#756b5e;font-size:11px;letter-spacing:1px">KARGO TAKİP NUMARASI</div>
      <div style="margin-top:9px;color:${brandColor};font-size:25px;font-weight:bold;letter-spacing:1px;word-break:break-word">${tracking}</div>
    </div>
    <p style="padding:14px 16px;border-left:3px solid #B8863B;background:#faf6ef;font-size:13px;line-height:1.7">
      Ürünleriniz tazeliğini korumak için soğuk zincir koşullarında hazırlanmıştır. Paketi teslim alırken ambalajı kontrol etmenizi; hasar varsa kargo görevlisine tutanak tutturmanızı rica ederiz.
    </p>
  `

  return sendEmail({
    to: order.customer_email,
    subject: `Siparişiniz kargoya verildi · ${order.order_number}`,
    html: emailLayout('Siparişiniz yola çıktı', content),
    text: [
      `Merhaba ${order.customer_name},`,
      `Siparişiniz (#${order.order_number}) kargoya teslim edildi.`,
      `Kargo firması: ${order.cargo_company}`,
      `Takip numarası: ${order.tracking_number}`,
      'Ürünleriniz soğuk zincir koşullarında hazırlanmıştır. Paketi teslim alırken ambalajı kontrol ediniz.',
    ].join('\n\n'),
  })
}

module.exports = {
  sendOrderConfirmationEmail,
  sendShippingNotificationEmail,
}
