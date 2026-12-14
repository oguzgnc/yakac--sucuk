const products = [
  {
    id: 1,
    name: 'Kütahya Yakacı Izgaralık Dana Sucuk',
    description: 'Kütahya usulü geleneksel baharatlarla harmanlanmış, %100 dana etinden ızgaralık ve kahvaltılık fermente sucuk.',
    category: 'Sucuk',
    image_url: '/images/dana-sucuk.webp',
    variants: [
      { id: 1, weight_label: '450g (Ort. 1 Kangal)', price: 540, stock: 100 },
      { id: 2, weight_label: '900g (2 Kangal)', price: 1050, stock: 100 },
      { id: 3, weight_label: '1.8kg (Aile Paketi)', price: 2040, stock: 100 },
    ],
  },
  {
    id: 2,
    name: 'Özel Manda Sucuğu',
    description: 'Yoğun aromalı ve kendine has dokusuyla özel seçilmiş manda etinden üretilen gurme kangal sucuk.',
    category: 'Sucuk',
    image_url: '/images/manda-sucuk.webp',
    variants: [
      { id: 4, weight_label: '450g', price: 680, stock: 100 },
      { id: 5, weight_label: '900g', price: 1320, stock: 100 },
      { id: 6, weight_label: '1.8kg', price: 2580, stock: 100 },
    ],
  },
  {
    id: 3,
    name: 'Yakacı Piliç Sucuk',
    description: 'Hafif ve dengeli baharat profiliyle günlük kahvaltı ve tostlar için özenle hazırlanan piliç sucuk.',
    category: 'Sucuk',
    image_url: '/images/pilic-sucuk.webp',
    variants: [
      { id: 7, weight_label: '450g', price: 260, stock: 100 },
      { id: 8, weight_label: '900g', price: 495, stock: 100 },
      { id: 9, weight_label: '1.8kg', price: 960, stock: 100 },
    ],
  },
  {
    id: 4,
    name: 'Kuşgömü Pastırma',
    description: 'Dananın en değerli ve yağsız bölgesinden elde edilen, ağızda dağılan ince dilimlenmiş birinci sınıf pastırma.',
    category: 'Pastırma',
    image_url: '/images/kusgomu-pastirma.webp',
    variants: [
      { id: 10, weight_label: '250g', price: 790, stock: 100 },
      { id: 11, weight_label: '500g', price: 1540, stock: 100 },
      { id: 12, weight_label: '1kg', price: 2980, stock: 100 },
    ],
  },
  {
    id: 5,
    name: 'Doğal Antrikot Pastırma',
    description: 'Mermerimsi yağ dokusu ve geleneksel doğal çemeniyle dengeli, yoğun lezzetli antrikot pastırma.',
    category: 'Pastırma',
    image_url: '/images/antrikot-pastirma.webp',
    variants: [
      { id: 13, weight_label: '250g', price: 690, stock: 100 },
      { id: 14, weight_label: '500g', price: 1350, stock: 100 },
      { id: 15, weight_label: '1kg', price: 2620, stock: 100 },
    ],
  },
  {
    id: 6,
    name: 'Çemeni Sıyrılmış Dana Pastırma',
    description: 'Çemen kokusunu tercih etmeyenler için çemeni özenle sıyrılmış, saf et lezzetini öne çıkaran dana pastırma.',
    category: 'Pastırma',
    image_url: '/images/cemensiz-pastirma.webp',
    variants: [
      { id: 16, weight_label: '250g', price: 710, stock: 100 },
      { id: 17, weight_label: '500g', price: 1390, stock: 100 },
      { id: 18, weight_label: '1kg', price: 2690, stock: 100 },
    ],
  },
  {
    id: 7,
    name: 'Kütahya Kasap Köfte',
    description: 'Günlük taze çekilmiş dana kıyması ve usta kasap baharatlarıyla hazırlanan, mangala ve tavaya hazır kasap köfte.',
    category: 'Et & Köfte',
    image_url: '/images/kasap-kofte.webp',
    variants: [
      { id: 19, weight_label: '500g', price: 420, stock: 100 },
      { id: 20, weight_label: '1kg', price: 820, stock: 100 },
      { id: 21, weight_label: '2kg', price: 1590, stock: 100 },
    ],
  },
  {
    id: 8,
    name: 'Geleneksel Osmanlı Sucuğu (Rağbet Sucuk)',
    description: 'Geleneksel Osmanlı tarifiyle özel baharatlarla harmanlanmış, doğal fermente el yapımı sucuk.',
    category: 'Sucuk',
    image_url: '/images/dana-sucuk.webp',
    variants: [
      { id: 22, weight_label: '450g', price: 560, stock: 100 },
      { id: 23, weight_label: '900g', price: 1090, stock: 100 },
    ],
  },
  {
    id: 9,
    name: 'Dilimli Piliç Sucuk',
    description: 'Kahvaltı ve tostlar için pratik, ince dilimlenmiş özel baharatlı piliç sucuk.',
    category: 'Sucuk',
    image_url: '/images/pilic-sucuk.webp',
    variants: [
      { id: 24, weight_label: '450g', price: 280, stock: 100 },
      { id: 25, weight_label: '900g', price: 540, stock: 100 },
    ],
  },
  {
    id: 10,
    name: 'Acılı Yakacı Sucuk',
    description: 'Kütahya usulü dana etinin acı baharatlarla buluştuğu, bol aromalı kangal sucuk.',
    category: 'Sucuk',
    image_url: '/images/dana-sucuk.webp',
    variants: [
      { id: 26, weight_label: '450g', price: 550, stock: 100 },
      { id: 27, weight_label: '900g', price: 1070, stock: 100 },
    ],
  },
  {
    id: 11,
    name: 'Özel Yapım Yakacı Baton Sucuk',
    description: 'Dilimlemeye uygun baton formda hazırlanan, yoğun et dokulu özel üretim dana sucuk.',
    category: 'Sucuk',
    image_url: '/images/dana-sucuk.webp',
    variants: [
      { id: 28, weight_label: '500g', price: 600, stock: 100 },
      { id: 29, weight_label: '1000g', price: 1160, stock: 100 },
    ],
  },
  {
    id: 12,
    name: 'Özel Vakumlu Yakacı Sucuk',
    description: 'Tazeliğini ve aromasını uzun süre koruması için özel vakumlu ambalajda sunulan geleneksel Yakacı sucuğu.',
    category: 'Sucuk',
    image_url: '/images/dana-sucuk.webp',
    variants: [
      { id: 30, weight_label: '450g', price: 550, stock: 100 },
      { id: 31, weight_label: '900g', price: 1070, stock: 100 },
    ],
  },
  {
    id: 13,
    name: 'Kütahya Yöresel Lezzet - Dana/Kuzu Karışık Rağbet Köfte',
    description: 'Kütahya yöresine özel dana ve kuzu eti karışımıyla günlük hazırlanan, soğuk zincirle sevk edilen kasap köfte.',
    category: 'Et & Köfte',
    image_url: '/images/kasap-kofte.webp',
    variants: [
      { id: 32, weight_label: '500g', price: 440, stock: 100 },
      { id: 33, weight_label: '1000g', price: 850, stock: 100 },
    ],
  },
]

export default products
