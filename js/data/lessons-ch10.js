/*
 * lessons-ch10.js — Bölüm 10: Sanal Bellek (ch10_TR.pdf, Silberschatz 10. baskı).
 * Slayt numarası = PDF sayfa numarası (10.p). Slaytların çoğu İngilizcedir; metin Türkçeye çevrildi.
 * Sayfa değiştirme sayıları diagrams-mem.js'teki simülatörle aynı kodla hesaplanır;
 * "Kendin çöz" cevapları o kodla doğrulandı.
 */
(function (OSLab) {
  'use strict';

  OSLab.lessons = OSLab.lessons || { chapters: [] };

  OSLab.lessons.chapters.push({
    id: 'ch10',
    num: 10,
    title: 'Sanal Bellek',
    en: 'Virtual Memory',
    source: 'ch10_TR.pdf',
    objectives: [
      'Sanal belleğin yararlarını ve talep sayfalamayı açıklamak',
      'Sayfa hatasının adımlarını sıralamak ve talep sayfalamada EAT hesaplamak',
      'FIFO, OPT ve LRU ile sayfa hatası saymak; Belady anomalisini göstermek',
      'İkinci şans ve sayma algoritmalarını, çerçeve tahsisini açıklamak',
      'Thrashing\'in nedenini, çalışma kümesi ve PFF ile çözümünü anlatmak',
      'Buddy ve slab ayırıcılarını, sayfa boyu ve TLB erişimi gibi diğer etkenleri açıklamak'
    ],
    lessons: [
      {
        id: 'temel',
        title: 'Sanal Bellek Nedir?',
        en: 'Background, Virtual Memory',
        slides: '10.3 – 10.8',
        minutes: 6,
        blocks: [
          { t: 'note', kind: 'info', html: '<b>Bölüm 9\'dan köprü:</b> orada bir işlem çalışacaksa bütün sayfaları bellekte olmalıydı. Bu bölüm o şartı kaldırıyor. Sayfa tablosu ve TLB aynı kalıyor; değişen, valid-invalid bitinin yeni anlamı ve diskin belleğin "arka odası" olarak kullanılması.' },
          { t: 'p', html: 'Bir kodun çalışması için bellekte olması gerekir, ama programın tamamı nadiren kullanılır: hata kodları, seyrek çağrılan rutinler, büyük ama yarısı boş veri yapıları. Programın tamamı da aynı anda gerekmez.' },
          { t: 'p', html: '<b>Kısmen yüklenmiş</b> bir programı çalıştırabilmenin yararları:' },
          { t: 'list', items: [
            'Program artık <b>fiziksel belleğin boyuyla sınırlı değildir</b>.',
            'Her program daha az bellek tutar → <b>aynı anda daha çok program</b> çalışır: CPU kullanımı ve verim artar, yanıt ve tamamlanma süresi artmaz.',
            'Programları yüklemek veya takas etmek için <b>daha az G/Ç</b> gerekir → her program daha hızlı başlar.'
          ] },
          { t: 'def', term: 'Sanal bellek', en: 'Virtual memory', html: 'Kullanıcının <b>mantıksal belleğinin fiziksel bellekten ayrılması</b>. Programın yalnızca bir kısmı bellekte olur; bu yüzden mantıksal adres alanı fiziksel adres alanından <b>çok daha büyük</b> olabilir. Adres alanları işlemler arasında paylaşılabilir, işlem oluşturma verimlileşir, daha çok program eşzamanlı çalışır, daha az G/Ç gerekir.' },
          { t: 'h', text: 'Sanal adres alanı' },
          { t: 'list', items: [
            'İşlemin bellekte nasıl durduğunun <b>mantıksal görünümü</b>: genellikle 0\'dan başlar ve sonuna kadar bitişiktir. Fiziksel bellek ise çerçevelerdir; eşlemeyi MMU yapar.',
            '<b>Yığın (stack)</b> en yüksek adresten <b>aşağı</b>, <b>heap</b> yukarı büyür. Aradaki kullanılmayan alan bir <b>delik</b>tir: heap veya yığın o sayfaya büyüyene kadar fiziksel bellek gerekmez.',
            'Böylece büyüme, dinamik bağlanan kütüphaneler vb. için delikler bırakılan <b>seyrek (sparse)</b> adres alanları mümkün olur.',
            'Sistem kütüphaneleri sanal adres alanına eşlenerek <b>paylaşılır</b> (slayt 10.7); paylaşılan bellek okuma-yazma sayfaların eşlenmesiyle yapılır; <code>fork()</code> sırasında sayfalar paylaşılarak işlem oluşturma hızlanır.'
          ] },
          { t: 'p', html: 'Sanal bellek iki yolla gerçekleştirilebilir: <b>talep sayfalama (demand paging)</b> ve talep segmentasyonu (demand segmentation). Bu bölüm talep sayfalamayı anlatır.' }
        ],
        checks: [
          { q: 'Sanal belleğin tanımı nedir?', a: 'Kullanıcının mantıksal belleğinin fiziksel bellekten ayrılması; programın yalnızca bir kısmı bellekte olur.' },
          { q: 'Programın tamamının bellekte olmaması hangi üç yararı sağlar?', a: 'Program fiziksel bellekle sınırlı olmaz; aynı anda daha çok program çalışır (CPU kullanımı artar); yükleme ve takas için daha az G/Ç gerekir.' },
          { q: 'Yığın ile heap arasındaki delik neden fiziksel bellek tüketmez?', a: 'O sayfalara henüz erişilmez; heap veya yığın o sayfaya büyüyene kadar çerçeve ayrılmaz.' }
        ]
      },
      {
        id: 'talep',
        title: 'Talep Sayfalama ve Sayfa Hatası',
        en: 'Demand Paging, Page Fault',
        slides: '10.9 – 10.16',
        minutes: 8,
        blocks: [
          { t: 'p', html: 'İşlemin tamamı yükleme anında belleğe getirilebilir; ya da bir sayfa <b>ancak gerektiğinde</b> getirilir: <b>talep sayfalama</b>. Daha az G/Ç (gereksiz G/Ç yok), daha az bellek, daha hızlı yanıt, daha çok kullanıcı. Bölüm 9\'daki sayfa düzeyinde takasa benzer; farkı, sayfanın işlem başında değil <b>ilk başvuruda</b> getirilmesidir.' },
          { t: 'list', items: [
            'Sayfa gerekir ⇒ ona başvurulur. Geçersiz başvuru ⇒ <b>iptal (abort)</b>; bellekte değil ⇒ <b>belleğe getir</b>.',
            '<b>Tembel takasçı (lazy swapper)</b>: sayfa gerekmedikçe onu asla belleğe almaz. Sayfalarla çalışan takasçıya <b>pager</b> denir.'
          ] },
          { t: 'h', text: 'Valid-invalid biti' },
          { t: 'p', html: 'Her sayfa tablosu girişinde bir bit: <b>v</b> = bellekte (memory resident), <b>i</b> = bellekte değil. Başlangıçta tüm girişler <b>i</b>\'dir. MMU çeviri yaparken girişte i görürse → <b>sayfa hatası (page fault)</b>.' },
          { t: 'def', term: 'Sayfa hatası', en: 'Page fault', html: 'Bellekte olmayan (valid-invalid biti <b>i</b>) bir sayfaya başvurulunca donanımın işletim sistemine ürettiği <b>trap</b>. İS başvuru yasalsa sayfayı diskten getirir ve komutu yeniden başlatır; yasal değilse işlemi iptal eder.' },
          { t: 'note', kind: 'exam', html: 'Bölüm 9\'da invalid "adres alanında değil" demekti. Burada iki anlamı vardır: sayfa ya <b>yasal değildir</b> (iptal) ya da yasal ama <b>bellekte değildir</b> (diskten getir). İşletim sistemi hangisi olduğunu başka bir tabloya (genellikle PCB\'deki) bakarak anlar.' },
          { t: 'h', text: 'Sayfa hatasını işleme adımları' },
          { t: 'dg', id: 'pagefault' },
          { t: 'list', ordered: true, items: [
            'Komut sayfaya başvurur; MMU girişte <b>i</b> görür.',
            'İşletim sistemine <b>trap</b>: sayfa hatası. İS başka bir tabloya bakar: <b>geçersiz başvuru</b> ⇒ iptal; yalnızca <b>bellekte değil</b> ⇒ devam.',
            'Sayfa <b>yedek depolamada</b> (diskte) bulunur.',
            '<b>Boş bir çerçeve</b> alınır, planlanmış bir disk işlemiyle sayfa bu çerçeveye okunur.',
            'Tablolar güncellenir: <b>valid biti = v</b>.',
            'Sayfa hatasına yol açan <b>komut yeniden başlatılır</b>.'
          ] },
          { t: 'h', text: 'Komutu yeniden başlatma' },
          { t: 'p', html: 'Birçok adrese dokunan komutlar sorun çıkarır: <b>blok taşıma (block move)</b>, otomatik artırma/azaltma. Taşıma yarıda sayfa hatası verirse kaynak ve hedef <b>örtüşüyorsa</b> kaynak değişmiş olabilir; komutu baştan çalıştırmak yanlış sonuç verir. Çözümler: işe başlamadan iki ucu da yoklayıp hatayı önceden almak ya da üzerine yazılan değerleri geçici yazmaçlarda saklayıp hata olursa geri yüklemek (kitap).' },
          { t: 'h', text: 'Boş çerçeve listesi' },
          { t: 'list', items: [
            'Çoğu işletim sistemi sayfa hatalarını karşılamak için bir <b>boş çerçeve listesi (free-frame list)</b> tutar.',
            'Çerçeveler <b>zero-fill-on-demand</b> ile verilir: ayrılmadan önce içi <b>sıfırlanır</b>. Böylece yeni işlem, çerçevenin önceki sahibinin verisini göremez (güvenlik).',
            'Sistem açılırken tüm kullanılabilir bellek bu listeye konur.'
          ] }
        ],
        checks: [
          { q: 'Talep sayfalamada valid-invalid biti i olan bir sayfaya erişilince ne olur?', a: 'Sayfa hatası (trap) oluşur. İS başvuru geçersizse işlemi iptal eder; yasal ama bellekte değilse sayfayı diskten getirir.' },
          { q: 'Sayfa hatasının altı adımı nedir?', a: 'Başvuru (MMU i görür); trap ve geçerlilik denetimi; sayfayı diskte bulma; boş çerçeveye okuma; tabloyu güncelleme (v); komutu yeniden başlatma.' },
          { q: 'Çerçeve neden sıfırlanarak (zero-fill-on-demand) verilir?', a: 'Önceki sahibinin verisi yeni işleme sızmasın diye; güvenlik içindir.' }
        ]
      },
      {
        id: 'performans',
        title: 'Talep Sayfalamanın Performansı',
        en: 'Performance of Demand Paging',
        slides: '10.17 – 10.20, 10.78',
        minutes: 8,
        blocks: [
          { t: 'h', text: 'En kötü durumda aşamalar' },
          { t: 'list', ordered: true, items: [
            'İşletim sistemine trap.',
            'Kullanıcı yazmaçlarını ve işlem durumunu kaydet.',
            'Kesmenin sayfa hatası olduğunu belirle.',
            'Başvurunun yasal olduğunu denetle, sayfanın diskteki yerini bul.',
            'Diskten boş bir çerçeveye okuma başlat: aygıt kuyruğunda bekle, arama (seek) ve gecikme (latency) süresini bekle, aktarımı başlat.',
            '<b>Beklerken CPU\'yu başka bir kullanıcıya ver.</b>',
            'Disk G/Ç alt sisteminden kesme gelir (G/Ç bitti).',
            'Öbür kullanıcının yazmaçlarını ve durumunu kaydet.',
            'Kesmenin diskten geldiğini belirle.',
            'Sayfa tablosunu ve diğer tabloları düzelt: sayfa artık bellekte.',
            'CPU\'nun bu işleme yeniden verilmesini bekle.',
            'Yazmaçları, durumu ve yeni sayfa tablosunu geri yükle; kesilen komuta devam et.'
          ] },
          { t: 'p', html: 'Üç ana iş vardır: kesmeye hizmet (dikkatli kodla birkaç yüz komut), <b>sayfayı okuma (çok uzun)</b>, işlemi yeniden başlatma (kısa). Maliyetin neredeyse tamamı disk okumasıdır.' },
          { t: 'h', text: 'Etkin erişim süresi' },
          { t: 'p', html: '<b>Sayfa hatası oranı</b> 0 ≤ p ≤ 1: p = 0 hiç hata yok, p = 1 her başvuru hata.' },
          { t: 'code', text: 'EAT = (1 − p) × bellek erişimi\n    + p × (hata ek yükü\n           + sayfayı dışarı yazma\n           + sayfayı içeri okuma)' },
          { t: 'h', text: 'Örnek (slayt 10.20)' },
          { t: 'code', text: 'Bellek erişimi = 200 ns\nHata hizmeti   = 8 ms = 8.000.000 ns\n\nEAT = (1 − p) × 200 + p × 8.000.000\n    = 200 + p × 7.999.800\n\np = 1/1000:\n  EAT = 200 + 7.999,8 ≈ 8.200 ns = 8,2 µs\n  8.200 / 200 ≈ 41: yaklaşık 40 kat yavaşlama\n  (slayt "factor of 40" der)\n\n%10\'dan az yavaşlama için:\n  220 > 200 + 7.999.800 × p\n  p < 0,0000025\n  → 400.000 erişimde birden az hata' },
          { t: 'note', kind: 'warn', html: 'Slayt 10.20\'nin ikinci satırında parantez eksik: "(1 – p x 200" yazıyor; doğrusu <b>(1 − p) × 200</b>. Üçüncü satır doğru: 200 + p × 7.999.800.' },
          { t: 'dg', id: 'pfeat' },
          { t: 'note', kind: 'exam', html: 'Birimlere dikkat: bellek <b>ns</b>, hata hizmeti <b>ms</b>. Hepsini ns\'ye çevir (1 ms = 1.000.000 ns). Sayfa hatası oranı çok küçük tutulmalıdır; sanal belleğin işe yaramasının nedeni <b>yerellik</b>tir.' },
          { t: 'note', kind: 'exam', html: '<b>İki EAT\'i karıştırma.</b> Bölüm 9\'daki EAT, TLB isabet oranı α ile bir ve iki bellek erişimini tartar. Buradaki EAT, sayfa hatası oranı p ile belleği diske karşı tartar. Soruda ikisi birlikte verilirse önce TLB\'li erişim süresini bul, sonra onu (1 − p) teriminde bellek erişimi yerine koy.' },
          { t: 'h', text: 'Kendin çöz' },
          { t: 'solve', title: 'Talep sayfalama · EAT', q: 'Bellek erişimi 100 ns, sayfa hatası hizmeti 10 ms. (a) Her 100.000 erişimde bir hata olursa EAT kaçtır? (b) Yavaşlamanın %5\'i geçmemesi için p en çok ne olmalı?', a: '10 ms = 10.000.000 ns. EAT = 100 + p × 9.999.900.<br>(a) p = 10<sup>−5</sup>: EAT = 100 + 99,999 ≈ <b>200 ns</b>, yani bellek <b>iki kat</b> yavaşlar.<br>(b) 105 &gt; 100 + 9.999.900 × p → p &lt; 5 / 9.999.900 ≈ <b>5 × 10<sup>−7</sup></b>: yaklaşık <b>2.000.000 erişimde birden az</b> hata.' },
          { t: 'solve', title: 'EAT · kirli kurban', q: 'Bellek erişimi 100 ns. Kurban temizse sayfa hatası 8 ms, kirliyse (önce diske yazılmalı) 20 ms sürüyor; kurbanların %70\'i kirli. EAT en çok 200 ns olsun: p en çok kaçtır?', a: 'Önce ortalama hata hizmeti: 0,3 × 8 + 0,7 × 20 = 2,4 + 14 = <b>16,4 ms</b> = 16.400.000 ns.<br>200 = (1 − p) × 100 + p × 16.400.000 = 100 + p × 16.399.900<br>p = 100 / 16.399.900 ≈ <b>6,1 × 10<sup>−6</sup></b>: yaklaşık <b>164.000 erişimde bir</b> hata.<br>Fikir: kirli bit olmasa her hata 20 ms sürerdi; temiz kurbanlar yazma adımını atlar.' }
        ],
        checks: [
          { q: 'Sayfa hatası maliyetinin büyük kısmı nedir?', a: 'Sayfanın diskten okunması. Kesmeye hizmet ve yeniden başlatma birkaç yüz komutluk kısa işlerdir.' },
          { q: 'Bellek 200 ns, hata hizmeti 8 ms ve p = 1/1000 ise EAT kaçtır?', a: '200 + 7.999.800 / 1000 ≈ 8.200 ns = 8,2 µs; yaklaşık 40 kat (tam 41) yavaşlama.' },
          { q: 'Disk okuması beklenirken CPU ne yapar?', a: 'Başka bir işleme verilir (aşama 6); G/Ç bitince gelen kesmeyle sayfa tablosu güncellenir.' }
        ]
      },
      {
        id: 'cow',
        title: 'Yazınca Kopyala (Copy-on-Write)',
        en: 'Copy-on-Write',
        slides: '10.21 – 10.23',
        minutes: 4,
        blocks: [
          { t: 'def', term: 'Copy-on-Write (COW)', en: 'Copy-on-Write', html: 'Ebeveyn ve çocuk işlem başlangıçta bellekteki <b>aynı sayfaları paylaşır</b>. İşlemlerden biri paylaşılan bir sayfayı <b>değiştirdiğinde ancak o zaman</b> sayfa kopyalanır.' },
          { t: 'dg', id: 'cow' },
          { t: 'list', items: [
            'Yalnızca değiştirilen sayfalar kopyalandığı için işlem oluşturma <b>verimlileşir</b>. <code>fork()</code>\'tan hemen sonra <code>exec()</code> çağrılıyorsa sayfaların çoğu hiç kopyalanmaz (Bölüm 3).',
            'Boş sayfalar genellikle bir <b>zero-fill-on-demand</b> havuzundan verilir. Havuzda her zaman boş çerçeve olmalıdır: sayfa hatasında bir de çerçeve boşaltmakla uğraşmak istenmez.',
            '<code>vfork()</code>: ebeveyn <b>askıya alınır</b>, çocuk ebeveynin adres alanını kopyalamadan kullanır. Çocuğun hemen <code>exec()</code> çağırması için tasarlanmıştır; <b>çok verimlidir</b>.'
          ] },
          { t: 'note', kind: 'warn', html: 'Slayt 10.21, vfork\'ta çocuğun "ebeveynin copy-on-write adres alanını" kullandığını söylüyor. Kitapta vfork\'un copy-on-write <b>kullanmadığı</b> açıkça yazar: çocuk ebeveynin sayfalarını doğrudan kullanır, bir sayfayı değiştirirse ebeveyn de değişikliği görür. Bu yüzden dikkatli kullanılmalıdır.' }
        ],
        checks: [
          { q: 'Copy-on-write\'ta bir sayfa ne zaman kopyalanır?', a: 'Ebeveyn veya çocuk paylaşılan sayfaya yazmak istediğinde; yalnızca o sayfa kopyalanır.' },
          { q: 'fork() ardından hemen exec() çağrılırsa COW neden büyük kazanç sağlar?', a: 'exec() adres alanını zaten değiştirir; COW sayesinde ebeveynin sayfaları boşuna kopyalanmaz.' },
          { q: 'vfork() ile fork() arasındaki fark nedir?', a: 'vfork\'ta ebeveyn askıya alınır ve çocuk ebeveynin adres alanını kopyasız kullanır; çocuğun hemen exec() çağırması beklenir.' }
        ]
      },
      {
        id: 'degistirme',
        title: 'Sayfa Değiştirme',
        en: 'Page Replacement',
        slides: '10.24 – 10.30, 10.79',
        minutes: 6,
        blocks: [
          { t: 'p', html: 'Boş çerçeve kalmazsa ne olur? Çerçeveler işlem sayfalarıyla, ayrıca çekirdek ve G/Ç tamponlarıyla dolmuştur. Seçenekler: işlemi sonlandırmak, işlemi takas etmek ya da <b>bir sayfayı değiştirmek</b>. Bellekte olup gerçekte kullanılmayan bir sayfa bulunur ve dışarı yazılır. Aynı sayfa belleğe birkaç kez getirilebilir.' },
          { t: 'list', items: [
            'Sayfa değiştirme, sayfa hatası hizmet rutinine eklenerek belleğin <b>aşırı ayrılması (over-allocation)</b> önlenir.',
            '<b>Değişiklik (modify, dirty) biti</b>: yalnızca <b>değiştirilmiş</b> sayfalar diske yazılır; değişmemiş sayfanın kopyası zaten diskte vardır. Aktarım yükü azalır.',
            'Sayfa değiştirme mantıksal ve fiziksel bellek ayrımını tamamlar: küçük bir fiziksel bellek üzerinde büyük bir sanal bellek sunulabilir.'
          ] },
          { t: 'h', text: 'Temel sayfa değiştirme' },
          { t: 'list', ordered: true, items: [
            'İstenen sayfanın diskteki yerini bul.',
            'Boş çerçeve bul: varsa kullan; yoksa bir sayfa değiştirme algoritmasıyla <b>kurban (victim)</b> çerçeve seç; kurban <b>kirliyse (dirty)</b> diske yaz.',
            'İstenen sayfayı boşalan çerçeveye getir; sayfa ve çerçeve tablolarını güncelle.',
            'Trap\'e yol açan komutu yeniden başlatarak işleme devam et.'
          ] },
          { t: 'note', kind: 'exam', html: 'Artık bir sayfa hatasında <b>iki sayfa aktarımı</b> olabilir (kurbanı yaz + yeni sayfayı oku); EAT artar. Kirli bit bu yüzden önemlidir: kurban temizse yazma adımı atlanır.' },
          { t: 'h', text: 'Algoritmalar nasıl değerlendirilir?' },
          { t: 'list', items: [
            '<b>Çerçeve tahsis algoritması</b>: her işleme kaç çerçeve verilecek, hangi çerçeveler değiştirilecek.',
            '<b>Sayfa değiştirme algoritması</b>: hem ilk erişimde hem tekrar erişimde en düşük hata oranı istenir.',
            'Algoritma bir <b>başvuru dizisi (reference string)</b> üzerinde çalıştırılıp sayfa hataları sayılır. Dizi yalnızca sayfa numaralarıdır, tam adres değil. Aynı sayfaya art arda erişim hata üretmez. Sonuç çerçeve sayısına bağlıdır.',
            'Çerçeveler başta boşsa bir sayfaya <b>ilk</b> başvuru her algoritmada hatadır (<b>zorunlu hata</b>, compulsory miss). Algoritmalar ancak çerçeveler dolduktan sonra ayrışır.',
            'Tüm örneklerdeki dizi: <b>7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1</b>.'
          ] },
          { t: 'p', html: 'Slayt 10.30\'daki grafik: çerçeve sayısı arttıkça sayfa hatası sayısı <b>genellikle azalır</b> ve bir noktadan sonra düzleşir. Bu kuralın istisnası bir sonraki dersteki Belady anomalisidir.' }
        ],
        checks: [
          { q: 'Değişiklik (dirty) biti ne işe yarar?', a: 'Kurban sayfa değiştirilmemişse diske yazılmaz; kopyası zaten diskte vardır. Aktarım yükü azalır.' },
          { q: 'Boş çerçeve yokken bir sayfa hatası en kötü durumda kaç sayfa aktarımı gerektirir?', a: 'İki: kirli kurbanı diske yazmak ve istenen sayfayı okumak.' },
          { q: 'Başvuru dizisinde "7, 7, 7" art arda gelirse kaç hata sayılır?', a: 'En çok bir: ilk 7 bellekte değilse hata, sonraki ikisi aynı sayfa olduğu için hata değil.' }
        ]
      },
      {
        id: 'algoritmalar',
        title: 'FIFO, Optimal ve LRU',
        en: 'FIFO, Optimal and LRU Page Replacement',
        slides: '10.31 – 10.36',
        minutes: 12,
        blocks: [
          { t: 'table', head: ['Algoritma', 'Kurban', 'Örnek dizide (3 çerçeve)'], rows: [
            ['<b>FIFO</b>', 'Belleğe <b>en önce giren</b> sayfa (bir FIFO kuyruğuyla izlenir)', '<b>15</b> hata'],
            ['<b>Optimal (OPT)</b>', '<b>En uzun süre kullanılmayacak</b> sayfa', '<b>9</b> hata: en düşüğü'],
            ['<b>LRU</b>', '<b>En uzun süredir kullanılmamış</b> sayfa', '<b>12</b> hata: FIFO\'dan iyi, OPT\'den kötü']
          ] },
          { t: 'p', html: 'Algoritmayı ve çerçeve sayısını seç, adım adım ilerle. Her sütun bir başvuru; çerçeveler yalnızca hata olan sütunlarda gösterilir, <b>kırmızı hücre</b> yeni yüklenen sayfa, altındaki <b>●</b> sayfa hatası. Basmadan önce kurbanı kendin tahmin et:' },
          { t: 'dg', id: 'repl' },
          { t: 'h', text: 'Belady anomalisi' },
          { t: 'def', term: 'Belady anomalisi', en: 'Belady\'s anomaly', html: 'Çerçeve sayısı <b>artınca</b> sayfa hatası sayısının da <b>artması</b>. FIFO\'da görülebilir; yığın algoritmalarında (LRU, OPT) görülmez.' },
          { t: 'p', html: 'FIFO\'da sonuç diziye göre değişir. Dizi <b>1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5</b> ile FIFO <b>3 çerçevede 9</b>, <b>4 çerçevede 10</b> hata verir: <b>çerçeve eklemek hatayı artırabilir</b>. Simülatörde "Belady dizisi"ni seçip çerçeve sayısını değiştirerek dene.' },
          { t: 'h', text: 'Optimal neden kullanılmaz?' },
          { t: 'p', html: 'Geleceği bilmeyi gerektirir. Gerçek sistemde uygulanamaz; başka algoritmaların ne kadar iyi olduğunu <b>ölçmek için</b> kullanılır.' },
          { t: 'h', text: 'LRU nasıl gerçekleştirilir?' },
          { t: 'p', html: 'LRU geleceğin yerine <b>geçmişi</b> kullanır; genel olarak iyi bir algoritmadır ve sık kullanılır. Her sayfa için son kullanım zamanı tutulur. İki yol:' },
          { t: 'compare', cols: [
            { title: 'Sayaç (counter)', items: ['Her sayfa girişinde bir sayaç; her başvuruda saat değeri sayaca kopyalanır', 'Kurban için en küçük sayaç aranır: <b>tablo taranmalı</b>'] },
            { title: 'Yığın (stack)', items: ['Sayfa numaraları çift bağlı bir yığında', 'Başvurulan sayfa <b>en üste</b> taşınır (en çok 6 işaretçi değişir)', 'Her güncelleme pahalı, ama kurban için <b>arama yok</b>: en alttaki'] }
          ] },
          { t: 'note', kind: 'exam', html: 'LRU ve OPT <b>yığın algoritmalarıdır (stack algorithms)</b>: n çerçevedeki sayfa kümesi her zaman n + 1 çerçevedekinin alt kümesidir. Bu yüzden <b>Belady anomalisi göstermezler</b>. FIFO yığın algoritması değildir.' },
          { t: 'h', text: 'Kendin çöz' },
          { t: 'solve', title: 'Isınma · LRU adım adım', q: 'Dizi 1, 2, 3, 1, 4, 2, 5, 1; 3 çerçeve, başta boş. LRU ile her adımda çerçevelerde ne vardır, kaç hata olur?', a: '<table><tr><th>Başvuru</th><th>Çerçeveler</th><th>Sonuç</th></tr><tr><td>1, 2, 3</td><td>1 2 3</td><td>3 hata (zorunlu)</td></tr><tr><td>1</td><td>1 2 3</td><td>isabet</td></tr><tr><td>4</td><td>1 <b>4</b> 3</td><td>hata, kurban 2 (en eski kullanım: 2. başvuru)</td></tr><tr><td>2</td><td>1 4 <b>2</b></td><td>hata, kurban 3</td></tr><tr><td>5</td><td><b>5</b> 4 2</td><td>hata, kurban 1</td></tr><tr><td>1</td><td>5 <b>1</b> 2</td><td>hata, kurban 4</td></tr></table>Toplam <b>7</b> hata. Kurban seçerken diziden <b>geriye</b> bak: bellekteki sayfalardan en uzun süredir kullanılmayanı bul.' },
          { t: 'solve', title: 'Sayfa değiştirme · sayma', q: 'Başvuru dizisi: 1, 2, 3, 4, 2, 1, 5, 6, 2, 1, 2, 3, 7, 6, 3, 2, 1, 2, 3, 6. Başta çerçeveler boş. 3 çerçeve ve 4 çerçeve için FIFO, LRU ve OPT kaç sayfa hatası verir?', a: '<table><tr><th></th><th>FIFO</th><th>LRU</th><th>OPT</th></tr><tr><td>3 çerçeve</td><td><b>16</b></td><td><b>15</b></td><td><b>11</b></td></tr><tr><td>4 çerçeve</td><td><b>14</b></td><td><b>10</b></td><td><b>8</b></td></tr></table><b>Yöntem.</b> FIFO: kuyruğun başındakini at. LRU: hata anında diziden <b>geriye</b> bak, bellektekilerden en eski kullanılanı at. OPT: <b>ileriye</b> bak, en geç kullanılacak ya da hiç kullanılmayacak olanı at.<br>İlk dört başvuru farklı sayfalar olduğu için her algoritmada hatadır (3 çerçevede ilk 3\'ü zorunlu hata, 4. ise ilk değiştirme; 4 çerçevede dördü de zorunlu). Sırayı simülatörde "Alıştırma dizisi" ile adım adım kontrol edebilirsin.' },
          { t: 'solve', title: 'Belady · neden FIFO?', q: 'Belady dizisinde LRU 3 çerçevede 10, 4 çerçevede 8 hata verir. Bu neden bir anomali değildir, FIFO\'da neden olur?', a: 'LRU\'da çerçeve artınca hata <b>azaldı</b> (10 → 8): beklenen davranış. LRU bir yığın algoritmasıdır; 3 çerçevede tuttuğu sayfalar 4 çerçevede tutacaklarının alt kümesidir. FIFO\'da ise hangi sayfanın atılacağı yalnızca giriş sırasına bağlıdır; 4 çerçevede tutulan küme 3 çerçevedekini içermeyebilir, bu yüzden hata 9\'dan 10\'a çıkabilir.' }
        ],
        checks: [
          { q: 'FIFO, OPT ve LRU hangi sayfayı kurban seçer?', a: 'FIFO en önce gireni, OPT en uzun süre kullanılmayacak olanı, LRU en uzun süredir kullanılmamış olanı.' },
          { q: 'Belady anomalisi nedir, hangi algoritmalarda olmaz?', a: 'Çerçeve sayısı artınca sayfa hatasının da artması. FIFO\'da görülebilir; yığın algoritmaları olan LRU ve OPT\'de olmaz.' },
          { q: 'OPT neden pratikte kullanılmaz, ne işe yarar?', a: 'Gelecekteki başvuruları bilmeyi gerektirir. Diğer algoritmaların başarısını ölçmek için alt sınır olarak kullanılır.' },
          { q: 'LRU\'nun sayaç ve yığın gerçekleştirmesinin bedeli nedir?', a: 'Sayaçta her kurban seçiminde tablo taranır. Yığında her başvuru pahalı bir güncelleme gerektirir ama kurban araması yoktur.' }
        ]
      },
      {
        id: 'lru-yaklasik',
        title: 'LRU Yaklaşımları ve Diğer Algoritmalar',
        en: 'LRU-Approximation, Counting and Page-Buffering Algorithms',
        slides: '10.37 – 10.43',
        minutes: 8,
        blocks: [
          { t: 'p', html: 'Gerçek LRU özel donanım ister ve yine de yavaştır. Bunun yerine donanımın verdiği bir <b>referans biti</b> kullanılır:' },
          { t: 'list', items: [
            'Her sayfayla bir bit ilişkilendirilir, başta <b>0</b>.',
            'Sayfaya başvurulunca donanım biti <b>1</b> yapar.',
            'Biti 0 olan herhangi bir sayfa değiştirilir. Ama aralarındaki <b>sıra bilinmez</b>.'
          ] },
          { t: 'h', text: 'İkinci şans (saat) algoritması' },
          { t: 'p', html: 'Temelde FIFO + referans biti; sayfalar dairesel bir kuyrukta, bir işaretçi (saat kolu) dolaşır. Değiştirilecek sayfanın:' },
          { t: 'list', items: [
            'Referans biti <b>0</b> ise → değiştir.',
            'Referans biti <b>1</b> ise → biti <b>0 yap</b>, sayfayı bellekte bırak (<b>ikinci şans</b>) ve sıradaki sayfaya aynı kuralla bak.'
          ] },
          { t: 'dg', id: 'clock' },
          { t: 'note', kind: 'exam', html: 'Tüm bitler 1 ise işaretçi tam bir tur atıp hepsini 0 yapar ve başladığı sayfayı seçer: algoritma <b>FIFO\'ya dönüşür</b>.' },
          { t: 'solve', title: 'Saat algoritması', q: 'Çerçeveler sırayla A (ref 1), B (ref 0), C (ref 1); saat kolu A\'da. D sayfası için kurban aranıyor. Hangi sayfa çıkar, bitler ve kol ne olur?', a: 'A\'nın biti 1: <b>0 yapılır</b>, A kalır; kol B\'ye geçer. B\'nin biti 0: <b>kurban B</b>. D, B\'nin çerçevesine yüklenir (başvurulduğu için biti 1). Kol C\'ye geçer. Son durum: A (0), D (1), C (1).' },
          { t: 'h', text: 'Geliştirilmiş ikinci şans' },
          { t: 'p', html: 'Referans ve değişiklik bitleri birlikte kullanılır. (referans, değişiklik) çiftine göre dört sınıf:' },
          { t: 'table', head: ['Sınıf', 'Anlamı', 'Kurban olarak'], rows: [
            ['<b>(0, 0)</b>', 'Yakında kullanılmamış, değiştirilmemiş', '<b>En iyi</b> kurban'],
            ['<b>(0, 1)</b>', 'Yakında kullanılmamış, değiştirilmiş', 'Daha az iyi: önce diske yazılmalı'],
            ['<b>(1, 0)</b>', 'Yakında kullanılmış, temiz', 'Yakında yine kullanılabilir'],
            ['<b>(1, 1)</b>', 'Yakında kullanılmış ve değiştirilmiş', 'En kötü: hem kullanılabilir hem yazılmalı']
          ] },
          { t: 'p', html: 'Saat şeması kullanılır ama <b>boş olmayan en düşük sınıftaki</b> sayfa değiştirilir; dairesel kuyruk birkaç kez taranabilir.' },
          { t: 'h', text: 'Sayma algoritmaları' },
          { t: 'p', html: 'Her sayfaya yapılan başvuru sayısı tutulur; <b>yaygın değildir</b>.' },
          { t: 'compare', cols: [
            { title: 'LFU (Least Frequently Used)', items: ['Sayacı <b>en küçük</b> sayfayı değiştirir', 'Fikir: çok kullanılan sayfa yine kullanılır'] },
            { title: 'MFU (Most Frequently Used)', items: ['Sayacı <b>en büyük</b> sayfayı değiştirir', 'Fikir: sayacı küçük sayfa muhtemelen yeni geldi ve henüz kullanılmadı'] }
          ] },
          { t: 'note', kind: 'warn', html: 'Slayt 10.41 "Lease Frequently Used" yazıyor; doğrusu <b>Least</b> Frequently Used.' },
          { t: 'h', text: 'Sayfa tamponlama' },
          { t: 'list', items: [
            'Her zaman bir <b>boş çerçeve havuzu</b> tutulur: sayfa hatasında çerçeve hazırdır. Sayfa önce boş çerçeveye okunur, kurban sonra uygun bir zamanda çıkarılıp havuza eklenir.',
            'Değiştirilmiş sayfaların listesi tutulabilir: yedek depolama boşken bu sayfalar diske yazılıp <b>temiz</b> işaretlenir.',
            'Boş çerçevelerin içeriği silinmeden ne olduğu not edilebilir: yeniden kullanılmadan önce o sayfaya tekrar başvurulursa diskten okumaya gerek kalmaz. Yanlış kurban seçmenin cezasını azaltır.'
          ] },
          { t: 'h', text: 'Uygulamalar ve sayfa değiştirme' },
          { t: 'p', html: 'Bütün bu algoritmalar işletim sisteminin geleceği <b>tahmin etmesine</b> dayanır. Bazı uygulamalar (ör. <b>veritabanları</b>) kendi erişimlerini daha iyi bilir. Bellek yoğun uygulamalar <b>çift tamponlamaya</b> yol açabilir: İS sayfanın bir kopyasını G/Ç tamponu olarak, uygulama da kendi işi için tutar. Bu yüzden İS uygulamaya diske doğrudan erişim (<b>raw disk</b>) verebilir; tamponlama ve kilitleme atlanır.' }
        ],
        checks: [
          { q: 'İkinci şans algoritmasında referans biti 1 olan sayfaya ne yapılır?', a: 'Biti 0 yapılır, sayfa bellekte kalır ve işaretçi sıradaki sayfaya geçer.' },
          { q: 'Tüm referans bitleri 1 ise ikinci şans nasıl davranır?', a: 'Bir tur atıp hepsini 0 yapar ve ilk baktığı sayfayı seçer; FIFO gibi davranır.' },
          { q: 'Geliştirilmiş ikinci şansta (0, 1) sınıfındaki sayfa neden (0, 0)\'dan kötü kurbandır?', a: 'Değiştirilmiştir; atılmadan önce diske yazılması gerekir, ek bir G/Ç demektir.' },
          { q: 'LFU ile MFU\'nun mantığı nedir?', a: 'LFU en az kullanılanı atar (çok kullanılan yine kullanılır). MFU en çok kullanılanı atar (az kullanılan yeni gelmiştir ve henüz kullanılacaktır).' }
        ]
      },
      {
        id: 'cerceve',
        title: 'Çerçeve Tahsisi',
        en: 'Allocation of Frames',
        slides: '10.44 – 10.50, 10.80',
        minutes: 8,
        blocks: [
          { t: 'p', html: 'Her işlemin bir <b>en az</b> çerçeve sayısı vardır; bu, mimarinin bir komut için kaç sayfaya dokunabildiğine bağlıdır. Örnek: IBM 370\'te SS MOVE komutu <b>6 sayfa</b> ister: komut 6 bayttır ve 2 sayfaya taşabilir, kaynak için 2, hedef için 2 sayfa. <b>En çok</b> ise sistemdeki toplam çerçeve sayısıdır.' },
          { t: 'h', text: 'Sabit tahsis' },
          { t: 'compare', cols: [
            { title: 'Eşit tahsis (equal)', items: ['100 çerçeve (İS\'e ayrıldıktan sonra) ve 5 işlem → her birine <b>20</b>', 'Bir kısmı boş çerçeve havuzu olarak tutulabilir'] },
            { title: 'Orantılı tahsis (proportional)', items: ['İşlemin boyuna göre: <b>a<sub>i</sub> = (s<sub>i</sub> / S) × m</b>', 's<sub>i</sub>: işlem boyu, S = Σ s<sub>i</sub>, m: toplam çerçeve', 'Çoklu programlama derecesi ve boylar değiştikçe <b>dinamik</b>'] }
          ] },
          { t: 'p', html: 'Slayt 10.45: m = 62, s<sub>1</sub> = 10, s<sub>2</sub> = 127, S = 137. a<sub>1</sub> = 10 / 137 × 62 = 4,53 → <b>4</b>, a<sub>2</sub> = 127 / 137 × 62 = 57,47 → <b>57</b>. İkisi de <b>aşağı</b> yuvarlanır: 4 + 57 = 61 ≤ 62 (5 + 57 olsaydı yine sığardı, ama kitap kesirli kısmı atar).' },
          { t: 'note', kind: 'exam', html: 'Orantılı tahsiste sonuç tamsayıya yuvarlanır ve toplam <b>m\'yi aşmamalıdır</b>. Artan çerçeveler boş çerçeve havuzunda kalır. Her işlemin en az çerçeve sayısının altına da inilmemelidir.' },
          { t: 'note', kind: 'warn', html: 'Slayt 10.45\'te "m = 64" yazıyor ama hesap 62 ile yapılmış. Kitaptaki örnek <b>m = 62</b>\'dir; 64 ile a<sub>1</sub> ≈ 4,7, a<sub>2</sub> ≈ 59,3 çıkardı.' },
          { t: 'h', text: 'Öncelikli tahsis' },
          { t: 'p', html: 'Orantılı tahsis boy yerine <b>öncelikle</b> yapılır (slayt 10.80). P<sub>i</sub> sayfa hatası verirse ya kendi çerçevelerinden biri ya da <b>daha düşük öncelikli</b> bir işlemin çerçevesi değiştirilir.' },
          { t: 'h', text: 'Genel ve yerel değiştirme' },
          { t: 'compare', cols: [
            { title: 'Genel (global)', items: ['Kurban <b>tüm çerçevelerden</b> seçilir; bir işlem başkasının çerçevesini alabilir', 'İşlemin çalışma süresi çok değişebilir', 'Ama verim daha yüksek: <b>daha yaygın</b>'] },
            { title: 'Yerel (local)', items: ['Her işlem yalnızca <b>kendi çerçevelerinden</b> seçer', 'İşlem başına performans daha tutarlı', 'Ama bellek az kullanılabilir'] }
          ] },
          { t: 'h', text: 'Sayfaları geri kazanma (reclaiming)' },
          { t: 'p', html: 'Genel değiştirmeyi uygulamanın bir yolu: tüm istekler boş çerçeve listesinden karşılanır; liste sıfıra inmesi beklenmez, <b>bir eşiğin altına düşünce</b> sayfa değiştirme başlar ve liste bir üst eşiğe çıkınca durur. Amaç her zaman yeni istekleri karşılayacak kadar boş bellek bulundurmaktır.' },
          { t: 'h', text: 'NUMA' },
          { t: 'p', html: 'Birçok sistem <b>NUMA</b>\'dır: CPU\'lar ve bellekler sistem kartlarında, bir sistem yoluyla bağlıdır; belleğe erişim hızı değişir. En iyi performans, belleği iş parçacığının çalıştığı CPU\'ya <b>yakın</b> ayırmak ve planlayıcıyı iş parçacığını mümkünse aynı kartta çalıştıracak şekilde değiştirmekle elde edilir. Solaris bunu <b>lgroup</b>\'larla (düşük gecikmeli CPU/bellek grupları) çözer: bir işlemin tüm iş parçacıkları ve belleği mümkünse aynı lgroup\'ta tutulur.' },
          { t: 'h', text: 'Kendin çöz' },
          { t: 'solve', title: 'Orantılı tahsis', q: '40 çerçeve, üç işlem: 20, 60 ve 120 sayfa. Eşit ve orantılı tahsisle her birine kaç çerçeve düşer?', a: 'Eşit: 40 / 3 ≈ <b>13</b>\'er (1 çerçeve havuzda kalır). Orantılı: S = 200. a<sub>1</sub> = 20 / 200 × 40 = <b>4</b>, a<sub>2</sub> = 60 / 200 × 40 = <b>12</b>, a<sub>3</sub> = 120 / 200 × 40 = <b>24</b>.' }
        ],
        checks: [
          { q: 'Bir işlemin en az çerçeve sayısını ne belirler?', a: 'Mimari: tek bir komutun en kötü durumda dokunabileceği sayfa sayısı (IBM 370 SS MOVE için 6).' },
          { q: 'Orantılı tahsis formülü nedir?', a: 'a_i = (s_i / S) × m; S tüm işlem boylarının toplamı, m toplam çerçeve.' },
          { q: 'Genel ve yerel değiştirmenin artı ve eksileri nedir?', a: 'Genel: verim yüksek ve yaygın, ama işlemin süresi değişkendir. Yerel: işlem başına tutarlı performans, ama bellek az kullanılabilir.' }
        ]
      },
      {
        id: 'thrashing',
        title: 'Thrashing ve Çalışma Kümesi',
        en: 'Thrashing, Working-Set Model',
        slides: '10.51 – 10.59',
        minutes: 9,
        blocks: [
          { t: 'p', html: 'Bir işlemin "yeterli" sayfası yoksa sayfa hatası oranı çok yükselir: hata ile sayfa getirilir, bir çerçeve değiştirilir, ama değiştirilen sayfa <b>hemen yine gerekir</b>. Sonuç:' },
          { t: 'list', items: [
            '<b>CPU kullanımı düşer</b> (işlemler disk bekler).',
            'İşletim sistemi CPU boşta diye <b>çoklu programlama derecesini artırması gerektiğini</b> düşünür.',
            'Sisteme <b>bir işlem daha</b> eklenir ve durum kötüleşir.'
          ] },
          { t: 'def', term: 'Thrashing', en: 'Thrashing', html: 'İşlemin zamanının çoğunu sayfaları içeri ve dışarı <b>takas etmekle</b> geçirmesi.' },
          { t: 'dg', id: 'thrash' },
          { t: 'h', text: 'Neden olur? Yerellik modeli' },
          { t: 'list', items: [
            'Talep sayfalama <b>yerellik (locality)</b> sayesinde işe yarar: işlem bir yerellikten (birlikte kullanılan sayfalar kümesi) ötekine geçer; yerellikler örtüşebilir (slayt 10.54).',
            'Thrashing şu durumda olur: <b>Σ yerellik boyu &gt; toplam bellek</b>.',
            'Etkisini sınırlamak için <b>yerel veya öncelikli</b> sayfa değiştirme kullanılır: thrashing yapan işlem başkalarının çerçevesini çalamaz.'
          ] },
          { t: 'h', text: 'Çalışma kümesi modeli' },
          { t: 'def', term: 'Çalışma kümesi', en: 'Working set', html: 'Bir işlemin son <b>Δ</b> başvuruda eriştiği <b>farklı</b> sayfaların kümesi. Yerelliğin yaklaşık ölçüsüdür: işlemin thrashing yapmadan çalışması için bu kadar çerçeve gerekir.' },
          { t: 'list', items: [
            '<b>Δ (çalışma kümesi penceresi)</b>: sabit sayıda sayfa başvurusu, ör. 10.000 komut.',
            '<b>WSS<sub>i</sub></b>: P<sub>i</sub>\'nin son Δ başvuruda eriştiği <b>farklı sayfa sayısı</b> (zamanla değişir).',
            'Δ çok küçükse yerelliğin tamamını kapsamaz; çok büyükse birkaç yerelliği kapsar; Δ = ∞ ise tüm programı kapsar.',
            '<b>D = Σ WSS<sub>i</sub></b>: toplam çerçeve talebi, yerelliğin yaklaşık ölçüsü.',
            '<b>D &gt; m ⇒ thrashing</b>. Politika: D &gt; m ise işlemlerden birini <b>askıya al veya takas et</b>.'
          ] },
          { t: 'note', kind: 'exam', html: 'Sık sorulan senaryo: "CPU kullanımı %20, sayfalama diski %98 dolu. Çoklu programlama derecesini artırmak işe yarar mı?" <b>Hayır</b>: bu thrashing\'dir, derece <b>düşürülmelidir</b>. WSS hesaplarken son Δ başvurudaki <b>farklı</b> sayfalar sayılır, tekrarlar sayılmaz.' },
          { t: 'h', text: 'Çalışma kümesini izlemek' },
          { t: 'p', html: 'Bir aralık zamanlayıcısı ve referans bitiyle yaklaşık izlenir. Örnek: Δ = 10.000; zamanlayıcı her <b>5000</b> birimde kesme üretir; bellekte her sayfa için <b>2 bit</b> tutulur. Her kesmede referans bitleri bu bitlere kopyalanır ve 0\'lanır. Bitlerden biri 1 ise sayfa çalışma kümesindedir. <b>Tam doğru değildir</b>: 5000 birimlik aralığın <b>neresinde</b> başvurulduğu bilinmez. İyileştirme: 10 bit ve her 1000 birimde kesme (daha doğru ama daha pahalı).' },
          { t: 'h', text: 'Sayfa hatası sıklığı (PFF)' },
          { t: 'p', html: 'Çalışma kümesinden daha doğrudan bir yaklaşım. "Kabul edilebilir" bir sayfa hatası oranı aralığı belirlenir ve <b>yerel</b> değiştirme kullanılır:' },
          { t: 'compare', cols: [
            { title: 'Oran çok düşük', items: ['İşlemin fazla çerçevesi var', 'İşlem <b>çerçeve kaybeder</b>'] },
            { title: 'Oran çok yüksek', items: ['İşlemin çerçevesi yetmiyor', 'İşlem <b>çerçeve kazanır</b>; boş çerçeve yoksa bir işlem askıya alınır'] }
          ] },
          { t: 'p', html: 'Çalışma kümesi ile hata oranı arasında doğrudan ilişki vardır: işlem yeni bir yerelliğe geçince hata oranı <b>tepe</b> yapar, yeni çalışma kümesi belleğe yerleşince <b>düşer</b> (slayt 10.59).' },
          { t: 'h', text: 'Kendin çöz' },
          { t: 'solve', title: 'Çalışma kümesi', q: 'Başvuru dizisi: 2, 6, 1, 5, 7, 7, 7, 5, 1, 6, 2, 3, 4, 4, 3, 4, 3, 4. Δ = 5. (a) Son başvurudan sonra çalışma kümesi ve WSS nedir? (b) 9. başvurudan (1) sonra? (c) Üç işlemin WSS\'i 12, 20 ve 35, sistemde 64 çerçeve var. Thrashing riski var mı?', a: '(a) Son 5 başvuru (14–18.): 4, 3, 4, 3, 4 → küme <b>{3, 4}</b>, WSS = <b>2</b>. (b) 5–9. başvurular: 7, 7, 7, 5, 1 → küme <b>{1, 5, 7}</b>, WSS = <b>3</b>. (c) D = 12 + 20 + 35 = <b>67 &gt; 64</b> = m: <b>thrashing</b> riski var; bir işlem askıya alınmalı.' }
        ],
        checks: [
          { q: 'Thrashing neden kendi kendini besler?', a: 'Hata oranı yükselince CPU kullanımı düşer; İS daha çok işlem ekler; çerçeve başına düşen sayfa daha da azalır ve hata oranı daha da yükselir.' },
          { q: 'Çalışma kümesi modelinde thrashing koşulu ve çözüm nedir?', a: 'D = Σ WSS_i > m ise thrashing. Bir işlem askıya alınır veya takas edilir.' },
          { q: 'PFF\'de hata oranı alt sınırın altına düşerse ne olur?', a: 'İşlemin fazla çerçevesi var demektir; işlemden çerçeve alınır.' }
        ]
      },
      {
        id: 'cekirdek-bellek',
        title: 'Çekirdek Belleği: Buddy ve Slab',
        en: 'Allocating Kernel Memory',
        slides: '10.60 – 10.66',
        minutes: 7,
        blocks: [
          { t: 'p', html: 'Çekirdek belleği kullanıcı belleğinden <b>farklı</b> ele alınır ve çoğu zaman ayrı bir boş bellek havuzundan verilir: çekirdek <b>farklı boyutlarda</b> yapılar ister (sayfa boyunda değil) ve bazı çekirdek bellekleri <b>fiziksel olarak bitişik</b> olmalıdır (ör. aygıt G/Ç\'si için).' },
          { t: 'h', text: 'Buddy sistemi' },
          { t: 'list', items: [
            'Fiziksel olarak bitişik sayfalardan oluşan sabit boyutlu bir segmentten ayırır.',
            '<b>2\'nin kuvveti ayırıcısı</b>: istek bir üst 2\'nin kuvvetine <b>yuvarlanır</b>.',
            'Gerekenden büyük parça, bir alt kuvvette iki <b>eşe (buddy)</b> bölünür; uygun boy bulunana kadar sürer.',
            '<b>Artısı</b>: boşalan eşler hızla birleştirilip (<b>coalescing</b>) büyük parçaya dönüşür. <b>Eksisi</b>: yuvarlama yüzünden <b>iç parçalanma</b>.'
          ] },
          { t: 'dg', id: 'buddy' },
          { t: 'note', kind: 'exam', html: 'Yalnızca <b>eş</b> bloklar (aynı bölmeden doğanlar) birleşir; komşu olup eş olmayan iki blok birleşmez. İç parçalanma = yuvarlanmış boy − istek.' },
          { t: 'h', text: 'Slab ayırıcı' },
          { t: 'list', items: [
            '<b>Slab</b>: bir veya daha çok fiziksel olarak bitişik sayfa. <b>Önbellek (cache)</b>: bir veya daha çok slab.',
            'Her <b>benzersiz çekirdek veri yapısı</b> için tek bir önbellek vardır; önbellek o yapının örnekleri olan <b>nesnelerle</b> doludur.',
            'Önbellek oluşturulunca nesneler <b>boş</b> işaretlenir; yapı saklanınca nesne <b>kullanılıyor</b> olur.',
            'Slab doluysa sonraki nesne boş bir slab\'dan; boş slab yoksa yeni slab ayrılır.',
            '<b>Yararları</b>: parçalanma yok (nesne tam yapı boyunda), istekler hızlı karşılanır (nesneler önceden hazır).'
          ] },
          { t: 'compare', cols: [
            { title: 'Buddy', items: ['Birim: 2\'nin kuvveti boyunda bloklar', '<b>İç parçalanma</b> var (yuvarlama)', 'Boşalan eşler hızla birleşir', 'Bitişik fiziksel bellek gerektiren istekler'] },
            { title: 'Slab', items: ['Birim: tek bir veri yapısının nesneleri', '<b>Parçalanma yok</b>: nesne tam yapı boyunda', 'Nesneler önceden hazır, istek hızlı', 'Sık ayrılıp bırakılan çekirdek yapıları'] }
          ] },
          { t: 'h', text: 'Linux\'ta slab' },
          { t: 'p', html: 'Örnek: işlem tanımlayıcısı <code>struct task_struct</code> yaklaşık 1,7 KB. Yeni görev için önbellekteki boş bir yapı kullanılır. Slab\'ın üç durumu: <b>dolu</b> (hepsi kullanılıyor), <b>boş</b> (hepsi boş), <b>kısmi</b> (karışık). İstekte önce <b>kısmi</b> slab\'daki boş yapı, yoksa <b>boş</b> slab\'dan biri, o da yoksa <b>yeni</b> boş slab oluşturulur.' },
          { t: 'p', html: 'Slab Solaris\'te başladı, şimdi birçok İS\'te hem çekirdek hem kullanıcı belleği için yaygın. Linux 2.2\'de SLAB vardı; şimdi <b>SLOB</b> (sınırlı bellekli sistemler için; küçük, orta, büyük nesneler için 3 liste) ve <b>SLUB</b> (performans için iyileştirilmiş SLAB: CPU başına kuyruklar kaldırıldı, üst veri sayfa yapısında) var.' },
          { t: 'h', text: 'Kendin çöz' },
          { t: 'solve', title: 'Buddy sistemi', q: '512 KB\'lık segment, çekirdek 60 KB istiyor. Hangi bölmeler yapılır, isteğe kaç KB verilir, iç parçalanma kaçtır? Ardından 100 KB\'lık bir istek gelirse nereye yerleşir?', a: '60 KB → bir üst kuvvet <b>64 KB</b>. 512 → 256 + 256 → 128 + 128 → 64 + 64; bir 64 KB verilir. İç parçalanma 64 − 60 = <b>4 KB</b>. 100 KB → <b>128 KB</b>\'a yuvarlanır ve boşta duran 128 KB\'lık eşe yerleşir (28 KB iç parçalanma). Boşta 64 KB ve 256 KB kalır.' }
        ],
        checks: [
          { q: 'Çekirdek belleği neden kullanıcı belleğinden farklı ayrılır?', a: 'Çekirdek farklı boyutlarda yapılar ister ve bazı bellekleri (aygıt G/Ç) fiziksel olarak bitişik olmalıdır.' },
          { q: 'Buddy sisteminin artısı ve eksisi nedir?', a: 'Artısı boşalan eşlerin hızla birleşmesi; eksisi 2\'nin kuvvetine yuvarlamadan doğan iç parçalanma.' },
          { q: 'Slab ayırıcı neden parçalanma üretmez?', a: 'Her önbellek tek bir veri yapısı içindir ve nesneler tam o yapının boyundadır.' }
        ]
      },
      {
        id: 'diger',
        title: 'Diğer Etkenler',
        en: 'Other Considerations',
        slides: '10.67 – 10.72, 10.81 – 10.82',
        minutes: 9,
        blocks: [
          { t: 'note', kind: 'info', html: 'Slayt 10.2\'deki içindekilerde <b>bellek eşlemeli dosyalar (memory-mapped files)</b> var ama bu konunun slaytı yok. Slayt 10.67\'deki listede geçen ters sayfa tablosu Bölüm 9\'da işlendi; sanal bellek açısından eklenen tek nokta şu: ters tablo bir işlemin mantıksal adres alanının tamamını tutmaz, bu yüzden sayfa hatasında sayfanın diskteki yerini bulmak için işlem başına bir <b>dış sayfa tablosu</b> gerekir. Bu tablo yalnızca hatada kullanıldığı için kendisi de sayfalanabilir.' },
          { t: 'h', text: 'Ön sayfalama (prepaging)' },
          { t: 'p', html: 'İşlem başlarken oluşan çok sayıda sayfa hatasını azaltmak için, sayfaların hepsi veya bir kısmı <b>başvurulmadan önce</b> getirilir. Ama getirilen sayfalar kullanılmazsa G/Ç ve bellek boşa gider. s sayfa önceden getirilsin ve bunların α oranı kullanılsın: kurtarılan s × α sayfa hatasının maliyeti, gereksiz s × (1 − α) sayfanın maliyetinden büyük mü? <b>α sıfıra yakınsa ön sayfalama kaybettirir</b>.' },
          { t: 'h', text: 'Sayfa boyu' },
          { t: 'p', html: 'Her zaman 2\'nin kuvveti, genellikle <b>2<sup>12</sup> (4096 bayt) – 2<sup>22</sup> (4.194.304 bayt)</b>; ortalamada zamanla büyüyor. Seçimde etkenler:' },
          { t: 'table', head: ['Etken', 'Küçük sayfa', 'Büyük sayfa'], rows: [
            ['İç parçalanma', '<b>Az</b>', 'Çok'],
            ['Sayfa tablosu boyu', 'Büyük', '<b>Küçük</b>'],
            ['Çözünürlük (yalnızca gereken veri)', '<b>İyi</b>', 'Kaba'],
            ['Yerellik', '<b>İyi</b>: yalnızca kullanılan veri gelir, toplam G/Ç azalır', 'Kullanılmayan veri de gelir'],
            ['G/Ç ek yükü (arama + gecikme)', 'Çok', '<b>Az</b>'],
            ['Sayfa hatası sayısı', 'Çok', '<b>Az</b>'],
            ['TLB erişimi', 'Küçük', '<b>Büyük</b>']
          ] },
          { t: 'h', text: 'TLB erişimi (TLB reach)' },
          { t: 'def', term: 'TLB erişimi', en: 'TLB reach', html: 'TLB\'deki girişlerle çeviri yapılabilen toplam bellek: <b>TLB boyu × sayfa boyu</b>.' },
          { t: 'p', html: 'İdeal olarak her işlemin çalışma kümesi TLB\'de olmalıdır; yoksa çok sayıda TLB miss ve çeviri olur. Artırmanın yolları: <b>sayfa boyunu büyütmek</b> (her uygulama büyük sayfa istemediği için parçalanma artabilir) ya da <b>birden çok sayfa boyu</b> sunmak (büyük sayfa isteyen uygulama parçalanmayı artırmadan kullanır).' },
          { t: 'h', text: 'Program yapısı' },
          { t: 'p', html: '<code>int data[128][128];</code> her satır bir sayfada saklanıyor ve işleme 128\'den az çerçeve verilmiş olsun:' },
          { t: 'codex', title: 'Slayt 10.71', rows: [
            ['/* Program 1: sütun sütun */\nfor (j = 0; j < 128; j++)\n  for (i = 0; i < 128; i++)\n    data[i][j] = 0;', 'İç döngü her adımda <b>farklı satıra</b>, yani farklı sayfaya gider: 128 × 128 = <b>16.384</b> sayfa hatası.'],
            ['/* Program 2: satır satır */\nfor (i = 0; i < 128; i++)\n  for (j = 0; j < 128; j++)\n    data[i][j] = 0;', 'Bir satırın tamamı aynı sayfada: her satır için 1 hata, toplam <b>128</b> sayfa hatası.']
          ] },
          { t: 'note', kind: 'exam', html: 'C dizileri <b>satır öncelikli (row-major)</b> saklanır. Veri yapısı ve döngü sırası yerelliği, dolayısıyla sayfa hatası sayısını belirler.' },
          { t: 'h', text: 'G/Ç kilidi (I/O interlock)' },
          { t: 'p', html: 'Bazı sayfalar belleğe <b>kilitlenmelidir</b>. Bir aygıttan dosya kopyalamak için kullanılan sayfalar, G/Ç sürerken sayfa değiştirme algoritmasınca kurban seçilmemelidir; yoksa veri başka işlemin sayfasına yazılır. Bu, sayfaların belleğe <b>sabitlenmesidir (pinning)</b>.' },
          { t: 'h', text: 'Bellek sıkıştırma (slayt 10.81 – 10.82)' },
          { t: 'p', html: 'Değiştirilmiş çerçeveleri takas alanına yazmak yerine birkaç çerçeve <b>sıkıştırılıp tek bir çerçevede</b> saklanır. Sistem takasa başvurmadan bellek kullanımını azaltır. Örnek: boş çerçeve sayısı eşiğin altına düşer; LRU yaklaşımı 15, 3, 35 ve 26 numaralı çerçeveleri seçip değiştirilmiş çerçeve listesine koyar. Bunları takas alanına yazmak yerine üçü sıkıştırılıp tek bir çerçevede saklanabilir.' },
          { t: 'h', text: 'Kendin çöz' },
          { t: 'solve', title: 'TLB erişimi', q: '64 girişli TLB. Sayfa boyu 4 KB iken TLB erişimi nedir? Bazı sayfalar 2 MB olursa? Çalışma kümesi 1 MB olan bir işlem için hangisi yeterlidir?', a: '64 × 4 KB = <b>256 KB</b>. 64 × 2 MB = <b>128 MB</b>. 1 MB\'lık çalışma kümesi 256 KB\'a sığmaz, sık TLB miss olur; 2 MB\'lık sayfalarla rahatça sığar.' },
          { t: 'solve', title: 'Program yapısı', q: '<code>int data[256][256]</code>, int 4 bayt, sayfa 1 KB, işleme 256\'dan az çerçeve verilmiş. Satır satır ve sütun sütun sıfırlamada kaç sayfa hatası olur?', a: 'Bir satır 256 × 4 = 1024 bayt = <b>tam bir sayfa</b>. Satır satır: <b>256</b> hata. Sütun sütun: her erişim farklı sayfada, 256 × 256 = <b>65.536</b> hata.' }
        ],
        checks: [
          { q: 'Ön sayfalama ne zaman kaybettirir?', a: 'Önceden getirilen sayfaların kullanılan oranı α sıfıra yakınsa; boşa G/Ç ve bellek harcanır.' },
          { q: 'TLB erişimi formülü nedir, nasıl artırılır?', a: 'TLB boyu × sayfa boyu. Sayfa boyunu büyüterek veya birden çok sayfa boyu sunarak artırılır.' },
          { q: 'Slayt 10.71\'de Program 2 neden çok daha az hata verir?', a: 'Diziyi bellekteki sırasıyla (satır satır) dolaşır; bir satır tek sayfada olduğu için her sayfa için bir hata olur.' },
          { q: 'G/Ç için kullanılan sayfalar neden kilitlenir?', a: 'G/Ç sürerken kurban seçilip başka sayfayla değiştirilirlerse veri yanlış işlemin belleğine yazılır.' }
        ]
      },
      {
        id: 'ornekler',
        title: 'İşletim Sistemi Örnekleri: Windows ve Solaris',
        en: 'Operating-System Examples',
        slides: '10.73 – 10.76',
        minutes: 5,
        blocks: [
          { t: 'h', text: 'Windows' },
          { t: 'list', items: [
            '<b>Kümelemeli (clustering)</b> talep sayfalama: hata veren sayfanın <b>çevresindeki</b> sayfalar da getirilir.',
            'İşlemlere <b>çalışma kümesi en azı</b> ve <b>en çoğu</b> atanır. En az: işlemin bellekte olması garanti edilen sayfa sayısı. İşleme en çoğa kadar sayfa verilebilir.',
            'Sistemdeki boş bellek bir eşiğin altına düşünce <b>otomatik çalışma kümesi kırpma (trimming)</b> yapılır: en azından fazla sayfası olan işlemlerden sayfalar alınır.'
          ] },
          { t: 'h', text: 'Solaris' },
          { t: 'list', items: [
            'Hata veren işlemlere vermek için bir boş sayfa listesi tutar.',
            'Eşikler: <b>lotsfree</b> (sayfalamaya başla), <b>desfree</b> (sayfalamayı artır), <b>minfree</b> (takasa başla).',
            'Sayfalamayı <b>pageout</b> işlemi yapar; sayfaları <b>değiştirilmiş saat algoritmasıyla</b> tarar.',
            '<b>Scanrate</b>: sayfaların taranma hızı; <b>slowscan</b> ile <b>fastscan</b> arasında değişir. Boş bellek azaldıkça pageout daha sık çağrılır.',
            '<b>Öncelikli sayfalama</b>: işlem kodu sayfalarına öncelik verir.'
          ] },
          { t: 'p', html: 'Slayt 10.76\'daki grafik: boş bellek lotsfree\'den minfree\'ye indikçe tarama hızı slowscan\'den fastscan\'e doğrusal olarak artar.' },
          { t: 'h', text: 'Bölümün özeti: sayfa değiştirme algoritmaları' },
          { t: 'table', head: ['Algoritma', 'Kurban', 'Örnek dizi (3 çerçeve)', 'Belady', 'Gerekli', 'Pratikte'], rows: [
            ['<b>FIFO</b>', 'En önce giren', '15', '<b>Görülebilir</b>', 'Kuyruk', 'Basit, zayıf'],
            ['<b>OPT</b>', 'En geç kullanılacak', '9', 'Yok', 'Geleceği bilmek', 'Uygulanamaz; ölçüt'],
            ['<b>LRU</b>', 'En uzun süredir kullanılmayan', '12', 'Yok', 'Sayaç veya yığın (donanım)', 'İyi ama pahalı'],
            ['<b>İkinci şans</b>', 'Saat kolunda referans biti 0 olan ilk sayfa', '—', 'Görülebilir (yığın algoritması değil)', 'Referans biti', 'Yaygın LRU yaklaşımı'],
            ['<b>Geliştirilmiş ikinci şans</b>', 'En düşük (referans, değişiklik) sınıfı', '—', 'Görülebilir (yığın algoritması değil)', 'Referans ve değişiklik biti', 'Yazmayı da hesaba katar'],
            ['<b>LFU / MFU</b>', 'En az / en çok sayılan', '—', 'Görülebilir (yığın algoritması değil)', 'Sayaç', 'Yaygın değil']
          ] },
          { t: 'h', text: 'Bölümün özeti: thrashing\'e karşı' },
          { t: 'table', head: ['Yöntem', 'Ne yapar?', 'Karar kuralı'], rows: [
            ['<b>Yerel / öncelikli değiştirme</b>', 'İşlem yalnızca kendi çerçevelerinden kurban seçer', 'Thrashing bir işlemden ötekine <b>yayılmaz</b>'],
            ['<b>Çalışma kümesi</b>', 'Her işlemin son Δ başvurudaki farklı sayfalarını izler', '<b>D = Σ WSS<sub>i</sub> &gt; m</b> ⇒ bir işlemi askıya al'],
            ['<b>PFF</b>', 'İşlemin sayfa hatası oranını izler', 'Üst sınırın üstü ⇒ çerçeve ver; alt sınırın altı ⇒ çerçeve al']
          ] },
          { t: 'h', text: 'Bölümün özeti: formüller' },
          { t: 'table', head: ['Konu', 'Formül'], rows: [
            ['Talep sayfalamada EAT', 'EAT = (1 − p) × bellek erişimi + p × hata hizmet süresi'],
            ['Orantılı tahsis', 'a<sub>i</sub> = (s<sub>i</sub> / S) × m'],
            ['Thrashing koşulu', 'D = Σ WSS<sub>i</sub> &gt; m'],
            ['TLB erişimi', 'TLB boyu × sayfa boyu'],
            ['Buddy iç parçalanması', 'yuvarlanmış boy (2\'nin kuvveti) − istek']
          ] }
        ],
        checks: [
          { q: 'Windows\'ta çalışma kümesi kırpma ne zaman yapılır?', a: 'Sistemdeki boş bellek bir eşiğin altına düşünce; en azından fazla sayfası olan işlemlerden sayfa alınır.' },
          { q: 'Solaris\'te lotsfree, desfree ve minfree ne anlatır?', a: 'lotsfree: sayfalamaya başlama eşiği; desfree: sayfalamayı artırma eşiği; minfree: takasa başlama eşiği.' },
          { q: 'Hangi sayfa değiştirme algoritmaları Belady anomalisi göstermez?', a: 'Yığın algoritmaları: LRU ve OPT.' }
        ]
      }
    ]
  });
})(window.OSLab = window.OSLab || {});
