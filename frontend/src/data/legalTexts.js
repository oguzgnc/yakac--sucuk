import companyInfo from '../config/companyInfo.js'

const formatTRY = (amount) => new Intl.NumberFormat('tr-TR', {
  style: 'currency',
  currency: 'TRY',
  minimumFractionDigits: 2,
}).format(amount)

const sellerDetails = [
  `Satıcı ve veri sorumlusu: ${companyInfo.legalTitle}, ${companyInfo.brandName} markasıyla faaliyet gösterir.`,
  `Vergi dairesi: ${companyInfo.taxOffice} · Vergi numarası: ${companyInfo.taxNumber} · MERSİS numarası: ${companyInfo.mersis}.`,
  `Gıda işletmesi kayıt numarası: ${companyInfo.foodRegistrationNo}.`,
  `Adres: ${companyInfo.address} · Telefon/WhatsApp: ${companyInfo.phone} · E-posta: ${companyInfo.email}.`,
].join(' ')

const shippingPriceDetails = `Sipariş anında ürünler toplamı ${formatTRY(companyInfo.freeShippingThreshold)} altında ise kargo bedeli ${formatTRY(companyInfo.shippingFee)}; bu tutara eşit veya üzerindeyse kargo ücretsizdir. Ürün fiyatı, kargo bedeli ve vergiler dâhil ödenecek genel toplam sipariş onayından önce ayrı ayrı gösterilir.`

const transactionalCommunication = 'Alıcıdan alınan telefon ve e-posta bilgileri siparişin alınması ve teyidi, ödeme/teslimat sürecinin yürütülmesi, müşteri taleplerinin yanıtlanması ve yasal bildirimlerin yapılması amacıyla kullanılır. Sipariş verilmesi reklam veya pazarlama amaçlı SMS ya da e-posta izni oluşturmaz; bu metinlerle ticari elektronik ileti izni istenmez.'

const consumerDisputeText = 'Uyuşmazlıklarda, T.C. Ticaret Bakanlığı tarafından her yıl ilan edilen parasal sınırlar dâhilinde Tüketici Hakem Heyetleri ve Tüketici Mahkemeleri görevli ve yetkilidir. Başvuru, görev ve yetkiye ilişkin kurallar başvuru tarihinde yürürlükte olan mevzuata göre belirlenir.'

const paymentDisclosure = 'Bu uygulamanın mevcut sürümünde PayTR üzerinden kart tahsilatı checkout akışına henüz bağlanmamıştır; sipariş kaydı oluşturulması tek başına ödeme alındığı anlamına gelmez. PayTR ödeme seçeneği canlı olarak devreye alındığında ödeme, checkout ekranında açıklanacak PayTR ödeme akışı üzerinden yürütülür. Kart numarası, son kullanma tarihi ve güvenlik kodu mağaza uygulamasında istenmez, mağaza sistemlerinde kaydedilmez veya mağaza personeli tarafından görüntülenmez. PayTR, ödeme sayfası için SSL sertifikası ve PCI DSS uyumlu altyapı bildirmektedir. 3D Secure kullanımı ve ödeme bağlantısındaki şifreleme seviyesi, etkin entegrasyon ayarlarına ve kartı veren kuruluşun desteğine bağlıdır; doğrulanmamış bir 256-bit güvenlik seviyesi taahhüt edilmez.'

const legalTexts = [
  {
    slug: 'mesafeli-satis-sozlesmesi',
    title: 'Mesafeli Satış Sözleşmesi',
    intro: 'Bu sözleşme, 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği kapsamında, tüketicinin internet üzerinden verdiği siparişin satışı ve teslimine ilişkin tarafların hak ve yükümlülüklerini düzenler. Sipariş için hesap açılması gerekmez.',
    sections: [
      {
        heading: '1. Taraflar ve iletişim bilgileri',
        paragraphs: [
          sellerDetails,
          'Alıcı, sipariş formunda adını, iletişim bilgilerini ve teslimat adresini beyan eden tüketicidir. Sipariş özeti, seçilen ürün ve varyant bilgileri ile sipariş numarası bu sözleşmenin eki ve ayrılmaz parçasıdır.',
        ],
      },
      {
        heading: '2. Sözleşmenin konusu ve ürünün temel nitelikleri',
        paragraphs: [
          'Sözleşmenin konusu; Alıcının internet sitesinde seçtiği geleneksel fermente et ve şarküteri ürünlerinin (sucuk, pastırma ve köfte dâhil), sipariş özetinde belirtilen gramaj/varyant ve adet üzerinden satılması ve teslim edilmesidir. Ürünlerin temel nitelikleri, içeriği, seçilen gramajı, adedi ve birim fiyatı ürün sayfasında ve sipariş özetinde gösterilir.',
          'El dolumu kangal sucuklarda doğal kurutma ve üretim süreci nedeniyle, ürün sayfasında yaklaşık gramaj olarak belirtilen ürünlerin net ağırlığında ±%5’e kadar farklılık oluşabilir. Bu tolerans yalnızca ilgili ürün sayfasında bu şekilde tanımlanan ürünler için geçerlidir; fiyat sipariş sırasında seçilen paket/varyant üzerinden belirlenir.',
        ],
      },
      {
        heading: '3. Fiyat, kargo ve ödeme',
        paragraphs: [
          `Ürün fiyatları vergiler dâhildir. ${shippingPriceDetails}`,
          paymentDisclosure,
          'Satış sözleşmesi, Alıcının sipariş özetindeki ürün, adet, teslimat ve toplam tutar bilgilerini kontrol ederek sipariş onayı vermesiyle kurulur. Tahsilat yapılacaksa ödeme durumu ayrıca checkout ekranında ve ödeme sağlayıcısının işlem sonucu üzerinden bildirilir.',
        ],
      },
      {
        heading: '4. Teslimat ve soğuk zincir',
        paragraphs: [
          'Sipariş, checkout ekranında bildirilen teslimat adresine ve sipariş sırasında gösterilen teslimat koşullarına göre gönderilir. Gıda ürünleri vakumlu ambalaj, strafor/ısı yalıtımlı kutu ve buz aküsüyle soğuk zincir gözetilerek sevk edilir. Ürünlerin hafta sonu kargo şubesinde beklememesi için Cuma günleri kargo çıkışı yapılmaz; Cuma günü alınan siparişler takip eden uygun iş gününde hazırlanır.',
          'Teslimat, mevzuattaki istisnalar saklı kalmak kaydıyla, siparişin alınmasından itibaren en geç 30 gün içinde yapılır. Alıcı, paketi teslim alırken dış ambalajı kontrol etmelidir. Paket yırtılmış veya gözle görülür biçimde hasarlıysa kargo görevlisine tutanak tutturmalı ve durumu gecikmeden Satıcıya bildirmelidir.',
        ],
      },
      {
        heading: '5. Siparişin iptali ve cayma hakkı',
        paragraphs: [
          `Sipariş kargoya teslim edilmeden önce Alıcı, ${companyInfo.phone} telefon/WhatsApp hattı veya ${companyInfo.email} e-posta adresi üzerinden ücretsiz iptal talebinde bulunabilir. Tahsilat yapılmışsa ücret, mevzuata uygun şekilde ve mümkün olduğunda ödemenin yapıldığı kanala iade edilir.`,
          'Mesafeli Sözleşmeler Yönetmeliği’nin 15’inci maddesinin birinci fıkrasının (ç) bendi uyarınca çabuk bozulabilen veya son kullanma tarihi geçebilecek mallarda cayma hakkı istisnası uygulanır. Et, sucuk, pastırma ve köfte ürünleri, ürünün niteliğine ve somut olaya göre bu istisna kapsamında olabilir. Bu istisna ayıplı mal, yanlış/eksik ürün veya Satıcının sözleşmeye aykırı ifasından doğan emredici tüketici haklarını ortadan kaldırmaz.',
        ],
      },
      {
        heading: '6. Hasarlı, eksik veya ayıplı ürün',
        paragraphs: [
          `Kargo kaynaklı hasar, bozulma, eksik ürün veya siparişten farklı ürün teslimi durumunda Alıcı, mümkünse teslimat anında taşıyıcıya tutanak tutturarak veya aynı gün ürün ve ambalaj fotoğraflarıyla ${companyInfo.phone} telefon/WhatsApp hattından ya da ${companyInfo.email} adresinden Satıcıya bildirim yapmalıdır. Tutanak veya fotoğraf, incelemeyi kolaylaştırır; tüketicinin mevzuattan doğan haklarını kullanması için kanunen zorunlu tek başvuru yolu olarak yorumlanamaz.`,
          'Durum doğrulandığında Satıcı, tüketicinin yasal hakları saklı kalmak üzere, ücretsiz yeniden gönderim veya uygun olduğu hâllerde bedel iadesi dâhil çözüm sunar. Cayma hakkı istisnası, ayıplı mal ve sözleşmeye aykırı ifaya ilişkin hakları sınırlamaz.',
        ],
      },
      {
        heading: '7. Kişisel veriler ve sipariş bildirimleri',
        paragraphs: [
          transactionalCommunication,
        ],
      },
      {
        heading: '8. Uyuşmazlık ve yürürlük',
        paragraphs: [
          consumerDisputeText,
          'Alıcı, siparişini tamamlamadan önce bu sözleşmeyi ve sipariş özetini okuyup onayladığını beyan eder. Bu sözleşmedeki hiçbir hüküm tüketicinin emredici mevzuattan doğan haklarını ortadan kaldıracak biçimde yorumlanamaz.',
        ],
      },
    ],
  },
  {
    slug: 'on-bilgilendirme-formu',
    title: 'Ön Bilgilendirme Formu',
    intro: '6502 sayılı Kanun ve Mesafeli Sözleşmeler Yönetmeliği uyarınca, tüketici siparişini tamamlamadan önce satıcı, ürün, toplam fiyat, teslimat ve cayma hakkına ilişkin aşağıdaki bilgileri edinir. Sipariş için hesap açılması gerekmez.',
    sections: [
      {
        heading: '1. Satıcı ve işletme bilgileri',
        paragraphs: [
          sellerDetails,
        ],
      },
      {
        heading: '2. Ürünlerin temel nitelikleri',
        paragraphs: [
          'Satışa sunulan ürünler geleneksel fermente et ve şarküteri ürünleridir; ürün çeşidi sucuk, pastırma ve köfteyi kapsayabilir. Ürünün adı, içeriği, seçilen gramajı/varyantı, adedi ve diğer temel özellikleri ürün sayfasında ve sipariş özetinde gösterilir.',
          'El dolumu kangal sucuklarda doğal kurutma kaynaklı net ağırlık farklılığı olabilir. Ürün sayfasında yaklaşık gramajı belirtilen ilgili ürünlerde tolerans ±%5’tir. Alıcı, siparişten önce ürün sayfasındaki ürün özelinde açıklamaları kontrol etmelidir.',
        ],
      },
      {
        heading: '3. Vergiler dâhil fiyat ve kargo ücreti',
        paragraphs: [
          `Gösterilen ürün fiyatları vergiler dâhildir. ${shippingPriceDetails}`,
          'Siparişi tamamlamadan önce ürünler toplamı, varsa indirim, kargo bedeli ve ödenecek genel toplam ayrı kalemler hâlinde gösterilir. Alıcı, sipariş onayından önce ürün ve miktarları gözden geçirebilir.',
        ],
      },
      {
        heading: '4. Ödeme yöntemi ve siparişin alınması',
        paragraphs: [
          paymentDisclosure,
          'Sipariş kaydının oluşturulması ve sipariş numarası verilmesi, ödemenin tahsil edildiğini tek başına göstermez. Ödeme alınması hâlinde tutar ve ödeme sonucu checkout ekranında ayrıca belirtilir.',
        ],
      },
      {
        heading: '5. Teslimat, taşıma ve şikâyet',
        paragraphs: [
          `Ürünler, sipariş formunda belirtilen adrese gönderilir. Gıda ürünleri vakumlu ambalaj, strafor/ısı yalıtımlı kutu ve buz aküsüyle soğuk zincir gözetilerek sevk edilir. Cuma günleri kargo çıkışı yapılmaz. Teslimat, mevzuattaki istisnalar saklı kalmak kaydıyla siparişten itibaren en geç 30 gün içinde yapılır.`,
          `Hasarlı veya yırtılmış paketi teslim alırken kargo görevlisine tutanak tutturarak; hasar, bozulma, eksik ya da yanlış ürün durumunu mümkünse aynı gün fotoğraflarla ${companyInfo.phone} telefon/WhatsApp hattına veya ${companyInfo.email} adresine bildirin. Tüketici hakları saklıdır.`,
        ],
      },
      {
        heading: '6. Cayma hakkı ve istisnası',
        paragraphs: [
          'Cayma hakkının uygulanabildiği ürünlerde tüketici, mevzuatta öngörülen süre ve usulle Satıcıya bildirim yapabilir. Mesafeli Sözleşmeler Yönetmeliği m.15/1-ç uyarınca çabuk bozulabilen veya son kullanma tarihi geçebilecek mallarda cayma hakkı istisnası bulunur. Et, sucuk, pastırma ve köfte ürünleri, ürünün niteliğine göre bu istisna kapsamında olabilir. Ayıplı mal veya sözleşmeye aykırı ifadan doğan yasal haklar saklıdır.',
        ],
      },
      {
        heading: '7. İletişim ve uyuşmazlık çözümü',
        paragraphs: [
          transactionalCommunication,
          `${consumerDisputeText} Satıcıya sipariş ve teslimat talepleri için ${companyInfo.phone} telefon/WhatsApp hattı ve ${companyInfo.email} e-posta adresi üzerinden ulaşılabilir.`,
        ],
      },
    ],
  },
  {
    slug: 'iptal-ve-iade-kosullari',
    title: 'İptal ve İade Koşulları',
    intro: 'Bu metin, sipariş iptali, cayma hakkı istisnası ve hasarlı/ayıplı/eksik ürün bildirimlerinin nasıl yapılacağını açıklar. Tüketicinin emredici mevzuattan doğan hakları saklıdır.',
    sections: [
      {
        heading: '1. Satıcı ve başvuru kanalları',
        paragraphs: [
          sellerDetails,
        ],
      },
      {
        heading: '2. Kargoya verilmeden önce ücretsiz iptal',
        paragraphs: [
          `Sipariş kargo firmasına teslim edilmeden önce Alıcı, sipariş numarasıyla birlikte ${companyInfo.phone} telefon/WhatsApp hattından veya ${companyInfo.email} e-posta adresinden ücretsiz iptal talebinde bulunabilir. İptal edilen sipariş için tahsilat yapılmışsa ürün bedeli ve tahsil edilmiş kargo bedeli dâhil tutarın tamamı, yasal süre aşılmadan ve mümkün olduğunda ödemenin alındığı karta/ödeme kanalına iade edilir.`,
          'Sipariş kargoya teslim edildikten sonra iptal talebi, gıda ürünlerinin niteliği, soğuk zincir ve cayma hakkı istisnası çerçevesinde değerlendirilir. Ayıplı mal ve sözleşmeye aykırı ifadan doğan haklar saklıdır.',
        ],
      },
      {
        heading: '3. Çabuk bozulabilen gıda ürünlerinde cayma hakkı',
        paragraphs: [
          'Mesafeli Sözleşmeler Yönetmeliği m.15/1-ç gereğince çabuk bozulabilen veya son kullanma tarihi geçebilecek mallarda cayma hakkı kullanılamaz. Et, sucuk, pastırma ve köfte ürünleri, ürünün gerçek niteliğine ve somut olaya göre bu istisna kapsamında değerlendirilebilir.',
          'Bu istisna, ayıplı ürün, bozulmuş ürün, yanlış/eksik gönderim veya Satıcının sözleşmeye aykırı ifasından doğan seçimlik hakları ve diğer yasal başvuru yollarını kaldırmaz.',
        ],
      },
      {
        heading: '4. Hasarlı, bozulmuş, yanlış veya eksik gönderi telafisi',
        paragraphs: [
          `Paket teslim edilirken dış ambalajı kontrol edin. Hasar görülüyorsa kargo görevlisine tutanak tutturarak teslimat anında kayıt oluşturun. Tutanak tutulamamışsa ürün ve ambalaj fotoğraflarıyla durumu aynı gün ${companyInfo.phone} telefon/WhatsApp hattına veya ${companyInfo.email} adresine bildirin. Gıda güvenliği nedeniyle ürünü tüketmeyin; ambalajı ve ürünleri inceleme sonuçlanana kadar saklayın.`,
          'Kargo kaynaklı hasar/bozulma veya yanlış/eksik gönderim doğrulandığında, Alıcının tercihine göre ek ücret alınmadan yeniden gönderim yapılır veya tahsil edilmiş ürün ve kargo bedeli, başvurunun doğrulanmasını izleyen en geç 14 gün içinde ödeme yapılan karta/ödeme kanalına iade edilir. Bu telafi taahhüdü, tüketicinin kanuni seçimlik haklarını daraltmaz.',
        ],
      },
      {
        heading: '5. Başvuru, inceleme ve uyuşmazlık çözümü',
        paragraphs: [
          `Başvuruda ad-soyad, sipariş numarası, iletişim bilgisi ve durumu açıklayan fotoğrafları paylaşın. Telefon/e-posta bilgileri yalnızca sipariş, inceleme, telafi ve yasal bildirim amacıyla kullanılır; reklam/pazarlama SMS veya e-postası izni bu başvurudan çıkarılamaz. Başvuru kanalları: ${companyInfo.phone} ve ${companyInfo.email}.`,
          consumerDisputeText,
        ],
      },
    ],
  },
  {
    slug: 'kvkk-gizlilik',
    title: 'Gizlilik Politikası ve KVKK Aydınlatma Metni',
    intro: 'Bu aydınlatma metni, 6698 sayılı Kişisel Verilerin Korunması Kanunu’nun 10’uncu maddesi kapsamında; hesap açmadan verilen siparişler ve bunların teslimi sırasında kişisel verilerin işlenmesine ilişkin bilgilendirme amacıyla hazırlanmıştır.',
    sections: [
      {
        heading: '1. Veri sorumlusunun kimliği',
        paragraphs: [
          sellerDetails,
        ],
      },
      {
        heading: '2. İşlenen kişisel veriler',
        paragraphs: [
          'Sipariş ve teslimat süreçleriyle sınırlı olarak ad-soyad, telefon numarası, e-posta adresi, teslimat adresi ve fatura düzenlenmesi için gerekli olduğu ölçüde fatura adresi; sipariş notu, seçilen ürün/varyant, miktar, sipariş numarası ve işlem kayıtları işlenebilir. Site ve sunucu güvenliğinin sağlanması amacıyla sistemler tarafından oluşturulan IP adresi, bağlantı zamanı ve erişim/log kayıtları da teknik olarak işlenebilir.',
          'Bu veriler; Alıcının internet sitesindeki sipariş alanlarını doldurması ve siparişi göndermesi, sipariş/teslimat sürecinde Satıcıyla iletişim kurması ve sitenin çalışması sırasında barındırma veya altyapı sistemlerinin güvenlik kayıtları üretmesi yoluyla elektronik ortamda elde edilir.',
          'Ödeme kartı numarası, son kullanma tarihi ve güvenlik kodu mağaza uygulamasında istenmez; mağaza sistemlerinde kaydedilmez, saklanmaz veya mağaza personeli tarafından görüntülenmez. PayTR ödeme sayfası SSL sertifikası ve PCI DSS uyumlu altyapı sunmaktadır. PayTR entegrasyonu canlı olarak devreye alındığında kart verisi, PayTR ödeme akışında PayTR tarafından işlenir; 3D Secure ve ilgili şifreleme parametreleri entegrasyon/işlem ayarları ile kartı veren kuruluşun desteğine bağlıdır. Bu uygulamanın mevcut sürümünde PayTR tahsilatı checkout akışına henüz bağlı değildir.',
        ],
      },
      {
        heading: '3. İşleme amaçları ve hukuki sebepler',
        paragraphs: [
          'Ad-soyad, iletişim, adres, sipariş ve not bilgileri; siparişin alınması ve ifası, ürünlerin hazırlanması ve teslimi, siparişe ilişkin destek taleplerinin yanıtlanması için KVKK m.5/2-c uyarınca sözleşmenin kurulması veya ifasıyla doğrudan ilgili olması hukuki sebebine dayanılarak işlenir.',
          'Fatura, muhasebe, tüketici mevzuatı ve diğer kanuni yükümlülüklerin yerine getirilmesi için gerekli veriler KVKK m.5/2-ç uyarınca veri sorumlusunun hukuki yükümlülüğünü yerine getirmesi hukuki sebebine dayanılarak işlenir. IP ve güvenlik logları ise gerekli olduğu ölçüde, sistem güvenliğinin sağlanması amacıyla ve KVKK m.5/2-f kapsamındaki meşru menfaat hukuki sebebinin uygulanabildiği durumlarda işlenir.',
          transactionalCommunication,
        ],
      },
      {
        heading: '4. Kişisel verilerin aktarılması',
        paragraphs: [
          'Teslimatın yapılabilmesi için gerekli ad, iletişim ve adres bilgileri anlaşmalı kargo/taşıma firmasına; PayTR ödeme seçeneği canlı olarak kullanıldığında ödeme işlemi için gerekli bilgiler PayTR Ödeme ve Elektronik Para Kuruluşu A.Ş.’ye; kanuni zorunluluk veya usulüne uygun talep hâlinde yetkili kamu kurum ve kuruluşlarına aktarılabilir. Barındırma ve teknik altyapı hizmet sağlayıcıları, sitenin işletilmesi için gerekli olduğu ölçüde verileri hizmet sağlayıcı sıfatıyla işleyebilir.',
          'Yurt dışına veri aktarımı yapılması gerekirse aktarım, KVKK m.9’da öngörülen şart ve güvencelerden biri sağlanmadan gerçekleştirilmez; aktarımın kapsamı ve alıcıları fiili altyapı dikkate alınarak ayrıca açıklanır.',
        ],
      },
      {
        heading: '5. Saklama süresi ve güvenlik',
        paragraphs: [
          'Kişisel veriler, sipariş ve destek amaçlarının gerektirdiği süre ile ilgili mevzuatta öngörülen saklama süreleri boyunca tutulur; işleme sebebi ortadan kalktığında veya saklama süresi dolduğunda mevzuata uygun olarak silinir, yok edilir ya da anonim hâle getirilir. Veri güvenliği için makul teknik ve idari tedbirler uygulanır.',
          'Backend’e erişilemediğinde çalışan demo/fallback akışında sepet ve demo sipariş bilgileri tarayıcının yerel depolamasında tutulabilir. Bu yerel demo kaydı güvenli bir ödeme veya sipariş işleme sistemi yerine geçmez; gerçek satış ve kişisel veriler için canlı backend akışı kullanılmalıdır.',
        ],
      },
      {
        heading: '6. Çerezler ve yerel depolama',
        paragraphs: [
          'Site, sepetin ve sipariş akışının çalışması için gerekli teknik çerezler veya tarayıcı yerel depolaması kullanabilir. Bu metin kapsamında reklam/pazarlama amaçlı çerez veya analitik takip teknolojisi kullanıldığı beyan edilmez. İleride zorunlu olmayan analitik ya da pazarlama teknolojileri devreye alınırsa, gerekli bilgilendirme ve izin mekanizmaları ayrıca sunulur.',
        ],
      },
      {
        heading: '7. KVKK m.11 kapsamındaki haklar ve başvuru',
        paragraphs: [
          'KVKK m.11 kapsamında kişisel verilerinizin işlenip işlenmediğini öğrenme; işlenmişse bilgi talep etme; işleme amacını ve amaca uygun kullanılıp kullanılmadığını öğrenme; yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme; eksik veya yanlış işlenmişse düzeltilmesini isteme; KVKK m.7’deki şartlar çerçevesinde silinmesini veya yok edilmesini isteme; düzeltme/silme/yok etme işlemlerinin aktarılan üçüncü kişilere bildirilmesini isteme; münhasıran otomatik sistemlerle analiz sonucu aleyhinize bir sonucun ortaya çıkmasına itiraz etme ve kanuna aykırı işleme nedeniyle zarara uğramanız hâlinde zararın giderilmesini talep etme haklarına sahipsiniz.',
          `Haklarınıza ilişkin başvurunuzu, kimliğinizi doğrulamaya elverişli bilgilerle birlikte ${companyInfo.email} e-posta adresine veya ${companyInfo.address} adresine, KVKK ve ilgili başvuru mevzuatında öngörülen usullerden biriyle iletebilirsiniz. Başvurular mevzuattaki süre ve usuller çerçevesinde sonuçlandırılır. Kanundaki şartların oluşması hâlinde Kişisel Verileri Koruma Kurumuna şikâyet hakkınız saklıdır.`,
        ],
      },
    ],
  },
]

export default legalTexts
