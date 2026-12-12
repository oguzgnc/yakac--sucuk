const mockProducts = [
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
]

export default mockProducts
