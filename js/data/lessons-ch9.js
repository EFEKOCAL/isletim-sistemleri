/*
 * lessons-ch9.js — Bölüm 9: Ana Bellek (ch09_TR.pdf, Silberschatz 10. baskı) ve
 * Odev_Chapter09_MainMemory.pdf'in soruları ("Ödev" başlıklı solve blokları).
 * Slayt numarası = PDF sayfa numarası (9.p). Şekiller diagrams-mem.js'tedir.
 */
(function (OSLab) {
  'use strict';

  OSLab.lessons = OSLab.lessons || { chapters: [] };

  OSLab.lessons.chapters.push({
    id: 'ch9',
    num: 9,
    title: 'Ana Bellek',
    en: 'Main Memory',
    source: 'ch09_TR.pdf, Ödev (Bölüm 9)',
    objectives: [
      'Mantıksal ve fiziksel adres arasındaki farkı, MMU\'nun ve base/limit yazmaçlarının görevini açıklamak',
      'First-fit, best-fit ve worst-fit ile bellek yerleştirmek; iç ve dış parçalanmayı ayırt etmek',
      'Sayfalamada mantıksal adresi sayfa numarası ve ofsete ayırıp fiziksel adresi hesaplamak',
      'TLB ile etkin erişim süresini (EAT) hesaplamak',
      'Hiyerarşik, hash\'li ve ters sayfa tablolarını karşılaştırmak',
      'Swapping\'in maliyetini hesaplamak; Intel ve ARM adres çevirisini açıklamak'
    ],
    lessons: [
      {
        id: 'temel',
        title: 'Temel Kavramlar: Bellek, Koruma ve Adres Bağlama',
        en: 'Background, Address Binding',
        slides: '9.3 – 9.13',
        minutes: 7,
        blocks: [
          { t: 'p', html: 'Bir program çalışmak için diskten belleğe alınıp bir işleme dönüştürülmelidir. CPU\'nun <b>doğrudan</b> erişebildiği depolama yalnızca <b>ana bellek</b> ve <b>yazmaçlardır</b>.' },
          { t: 'p', html: 'Çok eski sistemlerde programlar yalnızca <b>fiziksel adres</b> kullanırdı: program belirli bir adrese yüklenmek zorundaydı, <b>yeniden yerleştirme (relocation) yoktu</b>. Bugün işletim sistemi bir kuyruktan seçtiği işlemi fiziksel belleğin <b>herhangi bir yerine</b> yükleyebilir. Bu yüzden program 0\'dan başlayan kendi <b>mantıksal adres alanını</b> görür (slayt 9.8: 0 – logic_max); bu alan bellekte base ile base + limit arasına yerleşir.' },
          { t: 'table', head: ['Birim', 'Erişim'], rows: [
            ['Yazmaç', 'Bir CPU saat çevrimi veya daha az'],
            ['Ana bellek', 'Birçok çevrim; bu sırada CPU <b>bekler (stall)</b>'],
            ['Önbellek (cache)', 'Bellek ile yazmaçlar arasında: bellekten hızlı, yazmaçtan yavaş']
          ] },
          { t: 'h', text: 'Koruma: base ve limit' },
          { t: 'p', html: 'Her işlem yalnızca kendi adres alanına erişebilmelidir. Bunu bir çift yazmaç sağlar: <b>base</b> (işlemin en küçük fiziksel adresi) ve <b>limit</b> (adres alanının boyu). CPU, kullanıcı modunda üretilen <b>her</b> adresi denetler:' },
          { t: 'code', text: 'if (adres >= base && adres < base + limit)\n    belleğe eriş;\nelse\n    trap → işletim sistemi (adresleme hatası)' },
          { t: 'p', html: 'Base ve limit yazmaçlarını yalnızca <b>çekirdek modunda</b> çalışan ayrıcalıklı komutlar yükleyebilir; kullanıcı programı onları değiştiremez (Bölüm 1, çift mod).' },
          { t: 'h', text: 'Adres bağlama (address binding)' },
          { t: 'p', html: 'Kaynak koddaki adresler semboliktir (<code>count</code>). Derleyici bunları yeniden yerleştirilebilir adreslere ("modülün başından 14 bayt"), bağlayıcı/yükleyici de mutlak adreslere bağlar. Bağlama üç aşamada olabilir:' },
          { t: 'table', head: ['Aşama', 'Ne olur', 'Sonuç'], rows: [
            ['<b>Derleme zamanı</b> (compile time)', 'Bellek konumu önceden biliniyorsa <b>mutlak kod (absolute code)</b> üretilir', 'Başlangıç adresi değişirse yeniden derlenmeli'],
            ['<b>Yükleme zamanı</b> (load time)', 'Konum derlemede bilinmiyorsa <b>yeniden yerleştirilebilir kod (relocatable code)</b> üretilir', 'Bağlama yüklemede yapılır'],
            ['<b>Yürütme zamanı</b> (execution time)', 'İşlem çalışırken bellekte taşınabiliyorsa bağlama çalışma anına ertelenir', '<b>Donanım desteği gerekir</b> (base/limit, MMU). Çoğu işletim sistemi bunu kullanır']
          ] },
          { t: 'note', kind: 'exam', html: 'Derleme ve yükleme zamanı bağlamada mantıksal ve fiziksel adres <b>aynıdır</b>. Yürütme zamanı bağlamada <b>farklıdır</b>: mantıksal adrese bu durumda <b>sanal adres (virtual address)</b> da denir.' }
        ],
        checks: [
          { q: 'CPU hangi depolama birimlerine doğrudan erişebilir?', a: 'Yalnızca ana belleğe ve yazmaçlara. Diskteki veri önce belleğe getirilmelidir.' },
          { q: 'Base = 300040, limit = 120900 ise hangi adresler geçerlidir?', a: '300040 ile 420939 arası (300040 + 120900 = 420940 dahil değil). Dışındaki her erişim trap üretir.' },
          { q: 'Adres bağlamanın üç aşaması nedir, hangisi donanım desteği ister?', a: 'Derleme zamanı, yükleme zamanı ve yürütme zamanı. Yürütme zamanı bağlama donanım desteği (MMU, base/limit) ister.' }
        ]
      },
      {
        id: 'mmu',
        title: 'Mantıksal ve Fiziksel Adres, MMU, Dinamik Yükleme ve Bağlama',
        en: 'Logical vs. Physical Address, MMU, Dynamic Loading and Linking',
        slides: '9.14 – 9.19',
        minutes: 6,
        blocks: [
          { t: 'compare', cols: [
            { title: 'Mantıksal adres (logical)', items: ['CPU\'nun ürettiği adres', 'Program yalnızca bunu görür', '<b>Mantıksal adres alanı</b>: programın ürettiği tüm mantıksal adresler'] },
            { title: 'Fiziksel adres (physical)', items: ['Bellek biriminin gördüğü adres', '<b>Fiziksel adres alanı</b>: bu mantıksal adreslere karşılık gelen tüm fiziksel adresler'] }
          ] },
          { t: 'note', kind: 'warn', html: 'Slayt 9.14, fiziksel adres alanını "programın ürettiği fiziksel adresler" diye tanımlıyor. Program fiziksel adres üretmez; doğrusu "programın mantıksal adreslerine <b>karşılık gelen</b> fiziksel adresler"dir.' },
          { t: 'def', term: 'MMU', en: 'Memory-Management Unit', html: 'Mantıksal adresi çalışma anında fiziksel adrese çeviren <b>donanım</b>. En basit hâlinde base yazmacına <b>relocation yazmacı</b> (relocation register, yeniden yerleştirme yazmacı) denir ve değeri kullanıcı işleminin ürettiği <b>her adrese eklenir</b>.' },
          { t: 'p', html: 'Slayt 9.16\'daki örnek: relocation = 14000. Program 0 adresine erişirse fiziksel adres 14000, 346 adresine erişirse <b>14346</b> olur. Kullanıcı programı gerçek fiziksel adresi <b>hiç görmez</b>; işaretçiyi oluşturur, saklar, karşılaştırır, hep mantıksal adresle çalışır.' },
          { t: 'h', text: 'Dinamik yükleme ve dinamik bağlama' },
          { t: 'table', head: ['', 'Dinamik yükleme', 'Dinamik bağlama'], rows: [
            ['Ne ertelenir?', 'Rutinin <b>belleğe yüklenmesi</b>: çağrılana kadar diskte, yeniden yerleştirilebilir biçimde durur', 'Kütüphanenin <b>bağlanması</b>: çalışma zamanına kadar'],
            ['Nasıl?', 'Program tasarımıyla; <b>işletim sisteminden özel destek gerekmez</b>', 'Her kütüphane çağrısında küçük bir <b>stub</b> kod vardır; stub rutini bulur, gerekirse yükler ve kendini rutinin adresiyle değiştirir'],
            ['Yararı', 'Kullanılmayan rutin (ör. nadir hata işleyicisi) hiç yüklenmez', '<b>Paylaşılan kütüphaneler</b> (shared libraries, Windows\'ta DLL): bellekte tek kopya, sürüm güncellemesi kolay'],
            ['İS desteği', 'Gerekmez', '<b>Gerekir</b>: rutinin başka işlemin bellek alanında olup olmadığını İS denetler']
          ] },
          { t: 'p', html: '<b>Statik bağlamada</b> ise yükleyici sistem kütüphanelerini program koduyla birleştirip tek bir ikili dosya oluşturur (Bölüm 2, linker ve loader).' }
        ],
        lab: { label: 'Derle → Bağla → Yükle laboratuvarında relocation 14000 + 346 = 14346 hesabını ve dinamik bağlamayı canlı gör', preset: { module: 'system', lab: 'build', stage: 'source', libc: 'dynamic' } },
        checks: [
          { q: 'MMU ne yapar? En basit hâlinde nasıl çalışır?', a: 'Mantıksal adresi çalışma anında fiziksel adrese çeviren donanımdır. En basit hâlinde relocation yazmacındaki değeri her adrese ekler.' },
          { q: 'Relocation = 14000 iken mantıksal adres 346\'nın fiziksel adresi nedir?', a: '14000 + 346 = 14346.' },
          { q: 'Dinamik yükleme ile dinamik bağlama arasındaki fark nedir? Hangisi işletim sistemi desteği ister?', a: 'Dinamik yükleme rutini çağrılana kadar belleğe yüklemez ve program tasarımıyla yapılır. Dinamik bağlama kütüphanenin bağlanmasını çalışma zamanına erteler (stub ile) ve paylaşılan kütüphaneler için İS desteği ister.' }
        ]
      },
      {
        id: 'bitisik',
        title: 'Bitişik Bellek Tahsisi ve Yerleştirme Stratejileri',
        en: 'Contiguous Memory Allocation',
        slides: '9.23 – 9.27',
        minutes: 7,
        blocks: [
          { t: 'p', html: 'Bitişik tahsis <b>eski bir yöntemdir</b>: her işlem belleğin tek ve kesintisiz bir bölümüne yerleşir. Bellek iki kısma ayrılır: <b>işletim sistemi</b> (genellikle kesme vektörüyle birlikte düşük bellekte) ve <b>kullanıcı işlemleri</b> (yüksek bellekte).' },
          { t: 'p', html: 'Koruma için <b>relocation</b> (en küçük fiziksel adres) ve <b>limit</b> (mantıksal adres aralığı) yazmaçları kullanılır: her mantıksal adres limitten <b>küçük</b> olmalı, sonra relocation ile toplanır. Bağlam değişiminde dağıtıcı bu iki yazmacı yeni işlemin değerleriyle yükler. Relocation yazmacı çekirdeğin boyunun çalışırken değişmesine de izin verir: kullanılmayan aygıt sürücüsü gibi <b>geçici (transient)</b> çekirdek kodu bellekten çıkarılıp gerektiğinde geri yüklenebilir.' },
          { t: 'note', kind: 'warn', html: 'Slayt 9.24, yazmaçların amacını "işletim sistemi kodunu ve verilerini <b>değiştirmek</b> için" diye çevirmiş. Doğrusu: kullanıcı işlemlerini birbirinden ve işletim sisteminin kod ve verisini <b>değişikliğe karşı korumak</b> için.' },
          { t: 'h', text: 'Değişken bölümler (variable partition)' },
          { t: 'list', items: [
            'Bölümler işlemin ihtiyacına göre boyutlanır. Çoklu programlama derecesi bölüm sayısıyla sınırlıdır.',
            '<b>Delik (hole)</b>: kullanılabilir boş bellek bloğu; çeşitli boyutlarda delikler belleğe dağılmıştır.',
            'Gelen işleme, onu sığdıracak kadar büyük bir delikten yer ayrılır. Çıkan işlemin bölümü serbest kalır ve <b>bitişik boş bölümler birleştirilir</b>.',
            'İşletim sistemi iki listeyi tutar: <b>ayrılmış bölümler</b> ve <b>boş bölümler (delikler)</b>.'
          ] },
          { t: 'h', text: 'Dinamik depolama tahsis problemi' },
          { t: 'p', html: 'Boş delikler listesinden n boyutunda bir istek nasıl karşılanır?' },
          { t: 'table', head: ['Strateji', 'Seçilen delik', 'Not'], rows: [
            ['<b>First-fit</b>', 'Yeterince büyük olan <b>ilk</b> delik', 'Aramayı ilk uygun delikte bitirir, en hızlısı'],
            ['<b>Best-fit</b>', 'Yeterince büyük olan <b>en küçük</b> delik', 'Liste boyuta göre sıralı değilse tümü aranır; <b>en küçük artık delik</b> kalır'],
            ['<b>Worst-fit</b>', '<b>En büyük</b> delik', 'Tümü aranır; <b>en büyük artık delik</b> kalır']
          ] },
          { t: 'note', kind: 'exam', html: 'Hız ve bellek kullanımı açısından <b>first-fit ve best-fit, worst-fit\'ten iyidir</b>. Sınavda delikler ve istekler verilip her stratejinin yerleşimi sorulur: her istekten sonra deliğin <b>kalan</b> boyunu yazmayı unutma.' },
          { t: 'h', text: 'Çözümlü örnek' },
          { t: 'p', html: 'Kitabın klasik alıştırması: delikler sırasıyla 100, 500, 200, 300, 600 KB; istekler sırasıyla 212, 417, 112, 426 KB. Stratejiyi seç, "Sonraki isteği yerleştir" ile tek tek yerleştir. Basmadan önce sonucu kendin tahmin et:' },
          { t: 'dg', id: 'fit' },
          { t: 'h', text: 'Kendin çöz' },
          { t: 'solve', title: 'Yerleştirme · best-fit hep kazanır mı?', q: 'Delikler sırasıyla 200 KB ve 150 KB. İstekler sırasıyla 120, 80, 150 KB. Her strateji için yerleşimi ve kalan boşlukları yaz. Hangisi üç isteği de karşılar?', a: '<b>First-fit</b>: 120 → 200 (80 kalır), 80 → aynı delik (0 kalır), 150 → 150. <b>Üçü de sığar.</b><br><b>Best-fit</b>: 120 → 150 (30 kalır), 80 → 200 (120 kalır), 150 için delik yok (30 ve 120): <b>bekler</b>.<br><b>Worst-fit</b>: 120 → 200 (80 kalır), 80 → 150 (70 kalır), 150 için delik yok: <b>bekler</b>.<br>Ders: best-fit genelde iyidir ama <b>her zaman</b> en iyisi değildir; sonuç istek sırasına bağlıdır.' }
        ],
        checks: [
          { q: 'First-fit, best-fit ve worst-fit hangi deliği seçer?', a: 'First-fit yeterince büyük ilk deliği, best-fit yeterince büyük en küçük deliği, worst-fit en büyük deliği seçer.' },
          { q: 'Örnekte 426 KB\'lık istek hangi stratejilerde karşılanamaz?', a: 'First-fit ve worst-fit\'te. Yalnızca best-fit dört isteği de yerleştirir (426 → 600 KB\'lık delik).' },
          { q: 'Bitişik tahsiste bir işlem çıkınca ne olur?', a: 'Bölümü serbest kalır; komşu boş bölümler varsa tek bir büyük delikte birleştirilir.' }
        ]
      },
      {
        id: 'parcalanma',
        title: 'Parçalanma ve Sıkıştırma',
        en: 'Fragmentation, Compaction',
        slides: '9.28 – 9.29',
        minutes: 5,
        blocks: [
          { t: 'compare', cols: [
            { title: 'Dış parçalanma (external)', items: ['İsteği karşılayacak kadar <b>toplam</b> boş bellek var ama <b>bitişik değil</b>', 'Boşluklar bölümlerin <b>arasında</b>', 'Bitişik tahsisin sorunu'] },
            { title: 'İç parçalanma (internal)', items: ['Ayrılan bellek istenenden biraz <b>büyük</b>', 'Fark bölümün <b>içinde</b> ama kullanılmıyor', 'Sabit boyutlu bloklarla tahsisin (sayfalama) sorunu'] }
          ] },
          { t: 'def', term: '%50 kuralı', en: '50-percent rule', html: 'First-fit istatistiksel analizi: N blok ayrıldığında yaklaşık <b>0,5 N</b> blok parçalanmayla kaybolur. Yani belleğin yaklaşık <b>üçte biri</b> kullanılamayabilir (0,5N / 1,5N = 1/3).' },
          { t: 'h', text: 'Sıkıştırma (compaction)' },
          { t: 'list', items: [
            'Dış parçalanmanın bir çözümüdür: bellek içeriği kaydırılarak tüm boş bellek <b>tek büyük blokta</b> toplanır.',
            'En basit yol bütün işlemleri bir yöne kaydırmaktır; bu <b>pahalıdır</b>.',
            'Ancak yeniden yerleştirme <b>dinamikse ve yürütme zamanında</b> yapılıyorsa mümkündür: taşınan işlemin yalnızca relocation yazmacı değiştirilir. Derleme veya yükleme zamanında bağlanmış kod taşınamaz.'
          ] },
          { t: 'note', kind: 'extra', html: 'Dış parçalanmanın öbür çözümü, işlemin mantıksal adres alanının <b>bitişik olmamasına</b> izin vermektir. Sıradaki dersin konusu olan sayfalama bunu yapar.' }
        ],
        checks: [
          { q: 'İç ve dış parçalanma arasındaki fark nedir?', a: 'Dış parçalanmada toplam boş bellek yeter ama bitişik değildir; boşluk bölümler arasındadır. İç parçalanmada ayrılan blok istenenden büyüktür; fark bloğun içinde kullanılmadan kalır.' },
          { q: '%50 kuralı ne söyler?', a: 'First-fit ile N blok ayrıldığında yaklaşık 0,5 N blok parçalanmayla kaybolur; belleğin yaklaşık üçte biri kullanılamayabilir.' },
          { q: 'Sıkıştırma hangi koşulda yapılabilir?', a: 'Yeniden yerleştirme dinamik ve yürütme zamanında yapılıyorsa. İşlem taşınınca yalnızca relocation yazmacı güncellenir.' },
          { q: 'Sayfalı bir sistemde sıkıştırmaya gerek var mı?', a: 'Hayır. Sayfalamada dış parçalanma yoktur: her boş çerçeve herhangi bir sayfaya verilebilir. Kalan kayıp iç parçalanmadır ve sıkıştırmayla giderilmez.' }
        ]
      },
      {
        id: 'sayfalama',
        title: 'Sayfalama ve Adres Çevirisi',
        en: 'Paging, Address Translation',
        slides: '9.30 – 9.36',
        minutes: 9,
        blocks: [
          { t: 'p', html: 'Sayfalamada işlemin fiziksel adres alanı <b>bitişik olmak zorunda değildir</b>: boş olan her çerçeveye yerleşebilir. Böylece <b>dış parçalanma önlenir</b> ve değişken boyutlu bellek parçaları sorunu ortadan kalkar.' },
          { t: 'table', head: ['', 'Blok adı', 'Boyut'], rows: [
            ['Fiziksel bellek', '<b>Çerçeve (frame)</b>', '2\'nin kuvveti, 512 bayt – 16 MB'],
            ['Mantıksal bellek', '<b>Sayfa (page)</b>', 'Çerçeveyle <b>aynı</b> boyda']
          ] },
          { t: 'list', items: [
            'N sayfalık bir programı çalıştırmak için N boş çerçeve bulunup program yüklenir.',
            'Mantıksal adresleri fiziksel adreslere çevirmek için her işlemin bir <b>sayfa tablosu (page table)</b> vardır.',
            '<b>İç parçalanma devam eder</b>: son sayfa tam dolmayabilir.'
          ] },
          { t: 'h', text: 'Adres çevirisi' },
          { t: 'p', html: 'Mantıksal adres alanı 2<sup>m</sup>, sayfa boyu 2<sup>n</sup> ise CPU\'nun ürettiği adres ikiye ayrılır:' },
          { t: 'table', head: ['Sayfa numarası p', 'Sayfa ofseti d'], rows: [['üst <b>m − n</b> bit: sayfa tablosunda indeks', 'alt <b>n</b> bit: sayfa içindeki konum']] },
          { t: 'p', html: 'Çeviri: p ile sayfa tablosundan <b>çerçeve numarası f</b> bulunur; <b>fiziksel adres = f × sayfa boyu + d</b>. Ofset hiç değişmez, yalnızca sayfa numarası çerçeve numarasıyla değiştirilir.' },
          { t: 'h', text: 'Slayt 9.34 – 9.35: n = 2, m = 4' },
          { t: 'p', html: 'Sayfa boyu 4 bayt, mantıksal bellek 16 bayt (a–p harfleri, 4 sayfa), fiziksel bellek 32 bayt (8 çerçeve). Sayfa tablosu: 0→5, 1→6, 2→1, 3→2. Bir mantıksal adres seç:' },
          { t: 'dg', id: 'paging' },
          { t: 'h', text: 'İç parçalanma hesabı' },
          { t: 'p', html: 'Kitabın örneği: sayfa boyu 2048 bayt, işlem 72.766 bayt. 72.766 = 35 × 2048 + 1086, yani <b>36 çerçeve</b> gerekir ve son çerçevede 2048 − 1086 = <b>962 bayt</b> iç parçalanma olur. En kötü durumda işlem n sayfa + 1 bayt ister: neredeyse tam bir çerçeve boşa gider. Ortalamada kayıp <b>yarım sayfadır</b>; bu yüzden küçük sayfa iç parçalanmayı azaltır ama sayfa tablosunu büyütür.' },
          { t: 'note', kind: 'extra', html: '<b>Boş çerçeveler (slayt 9.36)</b>: İşletim sistemi hangi çerçevelerin boş olduğunu bir <b>çerçeve tablosunda (frame table)</b> tutar. Yeni işlem gelince sayfa sayısı kadar boş çerçeve alınır, sayfalar yüklenir ve çerçeve numaraları işlemin sayfa tablosuna yazılır. Programcı belleği tek parça görür; gerçekte sayfalar fiziksel belleğe dağılmıştır.' },
          { t: 'h', text: 'Kendin çöz' },
          { t: 'solve', title: 'Sayfalama · adres çevirisi', q: 'Sayfa boyu 1 KB (1024 bayt). Sayfa tablosu: 0→3, 1→7, 2→0, 3→5. (a) Mantıksal adres 2500\'ün p ve d değerleri nedir, fiziksel adresi kaçtır? (b) Mantıksal adres 1023\'ün fiziksel adresi nedir?', a: '(a) p = 2500 div 1024 = <b>2</b>, d = 2500 − 2048 = <b>452</b>. Sayfa 2 → çerçeve 0. Fiziksel = 0 × 1024 + 452 = <b>452</b>. (b) p = 0, d = 1023. Sayfa 0 → çerçeve 3. Fiziksel = 3 × 1024 + 1023 = <b>4095</b>.' },
          { t: 'solve', title: 'Sayfalama · iç parçalanma', q: 'Sayfa boyu 4 KB. 18.000 baytlık bir işlem kaç çerçeve ister, iç parçalanma kaç bayttır?', a: '4 KB = <b>4096</b> bayt (4000 değil). 18000 / 4096 = 4,39; kesirli sayfa da tam çerçeve ister, yani <b>tavana yuvarlanır: 5 çerçeve</b>. 5 × 4096 = 20480; iç parçalanma 20480 − 18000 = <b>2480 bayt</b>.' },
          { t: 'solve', title: 'Sayfalama · onaltılık adres', q: '16 bitlik mantıksal adres, 4 KB sayfa. Sayfa 3, çerçeve 5\'e eşlenmiş. Mantıksal adres 0x3A7F\'nin p, d ve fiziksel adresi nedir?', a: '4 KB = 2<sup>12</sup>, ofset 12 bit = <b>3 onaltılık hane</b>. 0x<b>3</b>A7F → p = <b>3</b>, d = 0xA7F = <b>2687</b>. Sayfa 3 → çerçeve 5: fiziksel = 0x<b>5</b>A7F = 5 × 4096 + 2687 = <b>23167</b>. Onaltılıkta yalnızca baştaki hane değişir.' },
          { t: 'solve', title: 'Sayfalama · bit sayıları', q: '32 bitlik mantıksal adres, 1 GB fiziksel bellek, 4 KB sayfa. p ve d kaç bittir? Kaç çerçeve vardır, çerçeve numarası kaç bittir?', a: 'd = 12 bit (4 KB = 2<sup>12</sup>), p = 32 − 12 = <b>20 bit</b>. Çerçeve sayısı 2<sup>30</sup> / 2<sup>12</sup> = <b>2<sup>18</sup></b>; çerçeve numarası <b>18 bit</b>, fiziksel adres 18 + 12 = 30 bit. Mantıksal ve fiziksel adres uzunlukları farklı olabilir.' }
        ],
        checks: [
          { q: 'Sayfalama hangi parçalanmayı önler, hangisi kalır?', a: 'Dış parçalanmayı önler. İç parçalanma kalır: son sayfa tam dolmayabilir.' },
          { q: 'Adres 2^m, sayfa 2^n ise p ve d kaçar bittir?', a: 'p üst m − n bit, d alt n bit.' },
          { q: 'Slayt 9.35 örneğinde mantıksal adres 13\'ün fiziksel adresi nedir?', a: '13 = sayfa 3, ofset 1. Sayfa 3 → çerçeve 2. Fiziksel = 2 × 4 + 1 = 9.' },
          { q: 'Sayfa boyunu küçültmek neyi iyileştirir, neyi kötüleştirir?', a: 'İç parçalanmayı azaltır ama sayfa tablosu büyür (daha çok giriş).' }
        ]
      },
      {
        id: 'tlb',
        title: 'Sayfa Tablosunun Gerçekleştirilmesi ve TLB',
        en: 'Implementation of the Page Table, TLB',
        slides: '9.37 – 9.41',
        minutes: 8,
        blocks: [
          { t: 'p', html: 'Sayfa tablosu <b>ana bellekte</b> tutulur. <b>PTBR</b> (page-table base register) tablonun başlangıcını, <b>PTLR</b> (page-table length register) boyunu gösterir. Bağlam değişiminde yalnızca PTBR değiştirilir; değeri işlemin <b>PCB\'sinde</b> saklanır (Bölüm 3).' },
          { t: 'note', kind: 'exam', html: 'Sorun: her veri/komut erişimi <b>iki bellek erişimi</b> gerektirir: biri sayfa tablosu için, biri verinin kendisi için. Bellek erişimi iki kat yavaşlar.' },
          { t: 'def', term: 'TLB', en: 'Translation Look-aside Buffer', html: 'Sayfa numarası → çerçeve numarası eşleşmelerini tutan küçük, hızlı donanım önbelleği. <b>İlişkisel bellek (associative memory)</b> olarak çalışır: verilen anahtar tüm girişlerle <b>paralel</b> karşılaştırılır.' },
          { t: 'list', items: [
            'p TLB\'deyse (<b>TLB hit</b>) çerçeve numarası hemen alınır.',
            'Değilse (<b>TLB miss</b>) çerçeve numarası bellekteki sayfa tablosundan alınır ve eşleşme bir dahaki sefere hızlı bulunsun diye <b>TLB\'ye eklenir</b>. TLB doluysa bir giriş değiştirilir (LRU, rastgele…); bazı girişler (ör. çekirdek kodu) <b>sabitlenebilir (wired down)</b>.',
            'TLB\'ler küçüktür: genellikle <b>64 – 1024 giriş</b>.',
            'Bazı TLB\'ler her girişte <b>ASID</b> (address-space identifier) tutar: giriş hangi işleme ait, bilinir. ASID yoksa her bağlam değişiminde TLB <b>boşaltılmalıdır (flush)</b>.'
          ] },
          { t: 'h', text: 'Etkin erişim süresi (EAT)' },
          { t: 'p', html: '<b>Hit oranı</b>: sayfa numarasının TLB\'de bulunma yüzdesi. Bellek erişimi 10 ns olsun; TLB araması ihmal edilsin. Hit olursa 10 ns, miss olursa 2 erişim = 20 ns:' },
          { t: 'code', text: 'EAT = hit oranı × (1 erişim) + (1 − hit oranı) × (2 erişim)\n\n%80 hit:  EAT = 0,80 × 10 + 0,20 × 20 = 12 ns    (%20 yavaşlama)\n%99 hit:  EAT = 0,99 × 10 + 0,01 × 20 = 10,1 ns  (%1 yavaşlama)' },
          { t: 'dg', id: 'eat' },
          { t: 'note', kind: 'exam', html: 'Soruda TLB arama süresi de verilirse (ör. ε = 2 ns) her erişime eklenir: EAT = α(ε + t) + (1 − α)(ε + 2t). Slayttaki formülde ε ihmal edilmiştir.' },
          { t: 'h', text: 'Kendin çöz' },
          { t: 'solve', title: 'EAT', q: 'Bellek erişimi 50 ns, TLB arama süresi 5 ns, hit oranı %90. EAT kaçtır? Hit oranı %98 olsaydı?', a: 'Hit: 5 + 50 = 55 ns. Miss: 5 + 50 + 50 = 105 ns. <b>%90</b>: 0,90 × 55 + 0,10 × 105 = 49,5 + 10,5 = <b>60 ns</b>. <b>%98</b>: 0,98 × 55 + 0,02 × 105 = 53,9 + 2,1 = <b>56 ns</b>.' }
        ],
        checks: [
          { q: 'TLB olmadan sayfalı sistemde bir veri erişimi kaç bellek erişimi gerektirir?', a: 'İki: biri sayfa tablosu girişi için, biri verinin kendisi için.' },
          { q: 'ASID ne işe yarar?', a: 'TLB girişinin hangi işleme ait olduğunu belirtir. Böylece bağlam değişiminde TLB\'yi boşaltmak gerekmez ve bir işlem başka işlemin eşleşmesini kullanamaz.' },
          { q: 'Bellek erişimi 20 ns, TLB arama 2 ns, hit oranı %90 ise EAT kaçtır?', a: 'Hit: 2 + 20 = 22 ns, miss: 2 + 20 + 20 = 42 ns. EAT = 0,9 × 22 + 0,1 × 42 = 19,8 + 4,2 = <b>24 ns</b>.' }
        ]
      },
      {
        id: 'koruma',
        title: 'Bellek Koruması ve Paylaşılan Sayfalar',
        en: 'Memory Protection, Shared Pages',
        slides: '9.42 – 9.45',
        minutes: 6,
        blocks: [
          { t: 'p', html: 'Sayfalı sistemde koruma, her çerçeveyle ilişkilendirilen <b>koruma bitleriyle</b> sağlanır; bu bitler sayfa tablosu girişinde tutulur:' },
          { t: 'list', items: [
            '<b>Koruma biti</b>: sayfa salt okunur mu, okunur-yazılır mı (ayrıca yalnızca çalıştırılabilir gibi bitler eklenebilir).',
            '<b>Valid-invalid biti</b>: <b>valid</b>, sayfanın işlemin mantıksal adres alanında olduğunu (yasal sayfa) gösterir; <b>invalid</b>, olmadığını.',
            'Sayfa tablosunun gerçek boyu <b>PTLR</b> ile de denetlenebilir.',
            'Her ihlal çekirdeğe <b>trap</b> üretir (ör. salt okunur sayfaya yazma).'
          ] },
          { t: 'h', text: 'Slayt 9.43: valid-invalid örneği' },
          { t: 'p', html: '14 bitlik adres alanı (0 – 16383), program yalnızca 0 – 10468 adreslerini kullanıyor, sayfa boyu 2 KB. Sayfa 0 – 5 <b>valid</b>, sayfa 6 – 7 <b>invalid</b>. Ama sayfa 5, 10240 – 12287 aralığını kapsar: program 10468\'den sonra 12287\'ye kadar da erişebilir. Bu, <b>iç parçalanmanın</b> korumaya yansımasıdır: koruma sayfa düzeyindedir, bayt düzeyinde değil.' },
          { t: 'h', text: 'Paylaşılan sayfalar' },
          { t: 'compare', cols: [
            { title: 'Paylaşılan kod (shared code)', items: ['Salt okunur, <b>yeniden girilebilir (reentrant)</b> kodun tek kopyası işlemler arasında paylaşılır: metin düzenleyici, derleyici, pencere sistemi', 'Aynı adres alanını paylaşan iş parçacıklarına benzer', 'Okuma-yazma sayfalar paylaşılırsa işlemler arası iletişim (IPC) için de kullanılır'] },
            { title: 'Özel kod ve veri (private)', items: ['Her işlem kendi kod ve veri kopyasını tutar', 'Bu sayfalar mantıksal adres alanının herhangi bir yerinde olabilir'] }
          ] },
          { t: 'p', html: 'Slayt 9.45: üç işlem aynı editör kodunu (ed1, ed2, ed3) kullanıyor. Üçünün sayfa tablosu da bu sayfalar için <b>aynı çerçeveleri</b> gösterir (3, 4, 6); her işlemin yalnızca veri sayfası (data1, data2, data3) ayrı çerçevededir. 40 kullanıcı 150 KB\'lık editörü çalıştırsın: yalnızca <b>kod</b> için paylaşımsız 40 × 150 = <b>6000 KB</b>, paylaşımla <b>150 KB</b> gerekir. Veri sayfaları iki durumda da kullanıcı başına ayrıdır (40 × veri).' },
          { t: 'note', kind: 'exam', html: 'Paylaşılan kod <b>reentrant</b> (kendini değiştirmeyen) olmalıdır: çalışırken hiç değişmez, bu yüzden iki işlem aynı anda çalıştırabilir.' }
        ],
        checks: [
          { q: 'Valid-invalid biti neyi gösterir?', a: 'Valid: sayfa işlemin mantıksal adres alanında, yasal sayfa. Invalid: alanda değil; erişim trap üretir.' },
          { q: 'Slayt 9.43\'te program neden 10468\'den sonraki adreslere de erişebilir?', a: 'Koruma sayfa düzeyindedir. Sayfa 5 valid ve 12287\'ye kadar uzanır; 10469 – 12287 arası iç parçalanmadır ama erişilebilir.' },
          { q: 'Hangi kod paylaşılabilir, neden?', a: 'Salt okunur, reentrant kod. Çalışırken değişmediği için tek kopyasını birden çok işlem aynı anda kullanabilir.' }
        ]
      },
      {
        id: 'hiyerarsik',
        title: 'Sayfa Tablosunun Yapısı: Hiyerarşik Sayfalama',
        en: 'Hierarchical Paging',
        slides: '9.46 – 9.51',
        minutes: 8,
        blocks: [
          { t: 'p', html: 'Düz bir sayfa tablosu çok büyür. 32 bitlik mantıksal adres alanı, 4 KB (2<sup>12</sup>) sayfa: tabloda 2<sup>32</sup> / 2<sup>12</sup> = <b>2<sup>20</sup> ≈ 1 milyon giriş</b>. Giriş 4 bayt ise <b>her işlem için 4 MB</b> yalnızca sayfa tablosuna gider; bunu ana bellekte bitişik ayırmak istemeyiz.' },
          { t: 'p', html: 'Çözüm sayfa tablosunu küçük parçalara bölmektir. Üç yöntem: <b>hiyerarşik sayfalama</b>, <b>hash\'li sayfa tabloları</b>, <b>ters sayfa tabloları</b>.' },
          { t: 'h', text: 'İki düzeyli sayfalama' },
          { t: 'p', html: 'Fikir: <b>sayfa tablosunu da sayfala</b>. Mantıksal adres alanı birden çok sayfa tablosuna bölünür; dış tablo, iç tabloların hangi çerçevede olduğunu gösterir. Bu yapıya <b>forward-mapped page table</b> denir.' },
          { t: 'p', html: 'Örnek: 32 bitlik makine, 1 KB sayfa. Ofset 10 bit, sayfa numarası 22 bit. Sayfa numarası da ikiye bölünür: <b>p<sub>1</sub></b> dış tabloda indeks, <b>p<sub>2</sub></b> iç tablonun sayfası içindeki konum:' },
          { t: 'dg', id: 'addrsplit' },
          { t: 'note', kind: 'warn', html: 'Slayt 9.48, 22 bitlik sayfa numarasını "10 bitlik sayfa numarası ve 12 bitlik ofset" diye bölüyor. Kitapta tersidir: <b>p<sub>1</sub> = 12 bit, p<sub>2</sub> = 10 bit</b>, d = 10 bit; slaytın ardından gelen şekil de 12 | 10 | 10 gösterir. Sınavda bölümü sorudaki verilere göre yap.' },
          { t: 'p', html: 'Çeviri (slayt 9.49): p<sub>1</sub> ile dış tablodan iç tablonun yeri, p<sub>2</sub> ile iç tablodan çerçeve bulunur, d eklenir. TLB miss olursa <b>düzey sayısı + 1</b> bellek erişimi gerekir.' },
          { t: 'h', text: '64 bitlik adres alanı' },
          { t: 'list', items: [
            '4 KB sayfa ile tabloda 2<sup>52</sup> giriş olur; iki düzey bile yetmez.',
            'İç tablolar bir sayfaya sığsın diye 2<sup>10</sup> girişli (4 baytlık) olursa adres 42 | 10 | 12 bölünür: dış tablo <b>2<sup>42</sup> giriş = 2<sup>44</sup> bayt</b>.',
            'İkinci bir dış tablo eklenirse (32 | 10 | 10 | 12), en dıştaki tablo hâlâ <b>2<sup>34</sup> bayt</b> (16 GB) tutar ve bir adres için <b>4 bellek erişimi</b> gerekebilir.',
            'Bu yüzden 64 bitin <b>tamamını</b> düz bir hiyerarşiyle kapsamak uygun değildir. x86-64 bunu adresin yalnızca <b>48 bitini</b> kullanıp 4 düzeyli (9 bitlik) <b>seyrek</b> tablolarla aşar: yalnızca kullanılan bölgelerin iç tabloları oluşturulur. Öbür yol hash\'li ve ters tablolardır.'
          ] },
          { t: 'h', text: 'Kendin çöz' },
          { t: 'solve', title: 'Adres bölme', q: '32 bitlik adres, 4 KB sayfa, 4 baytlık sayfa tablosu girişi. (a) Tek düzeyli tabloda kaç giriş olur, tablo kaç bayttır? (b) İç tablolar tam bir sayfaya sığacak şekilde iki düzeyli yapılırsa adres nasıl bölünür?', a: '(a) 2<sup>32</sup> / 2<sup>12</sup> = 2<sup>20</sup> giriş; × 4 bayt = <b>4 MB</b>. (b) Bir sayfaya 4096 / 4 = 1024 = 2<sup>10</sup> giriş sığar, yani p<sub>2</sub> = 10 bit. d = 12 bit, p<sub>1</sub> = 32 − 10 − 12 = <b>10 bit</b>. Bölüm: <b>10 | 10 | 12</b> (IA-32\'nin yapısı).' },
          { t: 'solve', title: 'İki düzeyli sayfalamada EAT', q: 'İki düzeyli sayfa tablosu. Bellek erişimi 100 ns, TLB arama 20 ns, hit oranı %95. EAT kaçtır?', a: 'Hit: 20 + 100 = <b>120 ns</b>. Miss: TLB + dış tablo + iç tablo + veri = 20 + 3 × 100 = <b>320 ns</b> (düzey sayısı + 1 erişim). EAT = 0,95 × 120 + 0,05 × 320 = 114 + 16 = <b>130 ns</b>.' }
        ],
        checks: [
          { q: '32 bitlik adres ve 4 KB sayfa ile düz sayfa tablosu neden sorundur?', a: '2^20 girişi olur; 4 baytlık girişle işlem başına 4 MB eder ve bitişik ayrılması gerekir.' },
          { q: 'İki düzeyli sayfalamada p1 ve p2 neyi gösterir?', a: 'p1 dış sayfa tablosunda indekstir ve iç tabloyu bulur. p2 iç tablonun içindeki konumdur ve çerçeveyi verir.' },
          { q: 'Hiyerarşik sayfalama 64 bitte neden zorlanır, x86-64 bunu nasıl aşar?', a: 'Tüm 64 bit için düzey sayısı artar, en dıştaki tablo bile çok büyük kalır ve bir çeviri çok sayıda bellek erişimi ister. x86-64 yalnızca 48 bit kullanır ve 4 düzeyli seyrek tablolarla yalnızca kullanılan bölgeleri kapsar.' }
        ]
      },
      {
        id: 'hash-ters',
        title: 'Hash\'li ve Ters Sayfa Tabloları, Oracle SPARC Solaris',
        en: 'Hashed and Inverted Page Tables',
        slides: '9.52 – 9.57',
        minutes: 12,
        blocks: [
          { t: 'h', text: 'Hash\'li sayfa tablosu' },
          { t: 'list', items: [
            '32 bitten büyük adres alanlarında yaygındır.',
            'Sanal sayfa numarası <b>hash\'lenir</b>; tablodaki her girişte aynı yere düşen öğelerin <b>zinciri</b> vardır.',
            'Her öğede üç alan: (1) <b>sanal sayfa numarası</b>, (2) eşlenen <b>çerçeve</b>, (3) <b>sonraki öğeye işaretçi</b>.',
            'Zincirde sanal sayfa numarası karşılaştırılarak aranır; eşleşme bulunursa çerçeve alınır.',
            '64 bit için çeşidi: <b>kümelenmiş sayfa tabloları (clustered page tables)</b>. Her giriş tek sayfa yerine birkaç sayfayı (ör. 16) gösterir; özellikle <b>seyrek (sparse)</b> adres alanlarında, yani bellek referansları dağınık ve bitişik değilken yararlıdır.'
          ] },
          { t: 'h', text: 'Ters sayfa tablosu (inverted page table)' },
          { t: 'list', items: [
            'Her işlemin tüm olası mantıksal sayfaları için tablo tutmak yerine <b>fiziksel çerçeveler</b> izlenir: <b>her gerçek çerçeve için bir giriş</b>, sistemde tek tablo.',
            'Giriş, o çerçevedeki sayfanın <b>sanal adresini</b> ve sayfanın sahibi olan <b>işlemi (pid)</b> tutar: &lt;pid, sayfa numarası&gt;.',
            'Sayfa tablolarının bellek ihtiyacı azalır, ama bir sayfa aranırken <b>tablonun tamamı taranabilir</b>: arama süresi artar.',
            'Aramayı bir veya birkaç girişle sınırlamak için <b>hash tablosu</b> kullanılır; <b>TLB</b> erişimi hızlandırır.',
            'Sorun: <b>paylaşılan bellek</b>. Her çerçevenin tek bir sanal adres eşlemesi olduğu için aynı çerçeveyi iki işlemin farklı sanal adreslerle paylaşması zordur.'
          ] },
          { t: 'note', kind: 'exam', html: 'Karşılaştırma: hiyerarşik tablo <b>işlem başına</b>, hash\'li tablo <b>genellikle</b> işlem başına (Solaris\'te tüm kullanıcılar için tek tablo); ikisinin boyu da <b>sanal</b> adres alanının kullanılan kısmıyla ilgili. Ters tablo <b>sistemde tek</b>, boyu <b>fiziksel bellekle</b> orantılı.' },
          { t: 'h', text: 'Oracle SPARC Solaris' },
          { t: 'p', html: 'Donanımla sıkı bütünleşik (<b>tightly integrated</b>) modern bir 64 bit örneği; amaç verimlilik ve düşük ek yük. Hash\'lemeye dayanır ama daha karmaşıktır:' },
          { t: 'list', items: [
            '<b>İki hash tablosu</b>: biri çekirdek için, biri tüm kullanıcı işlemleri için. Her biri sanal adresleri fiziksel adreslere eşler.',
            'Her giriş, eşlenmiş sanal belleğin <b>bitişik bir alanını</b> gösterir: <b>taban adres (base)</b> ve gösterdiği sayfa sayısı (<b>span</b>). Her sayfa için ayrı giriş tutmaktan verimlidir.',
            '<b>TLB</b>, hızlı donanım araması için <b>çeviri tablosu girişlerini (TTE)</b> tutar. TTE\'lerin bir önbelleği bellekteki <b>TSB</b> (translation storage buffer) içindedir; son erişilen her sayfa için bir giriş vardır.'
          ] },
          { t: 'dg', id: 'solaris' },
          { t: 'h', text: 'Ödev soruları (1 – 3)' },
          { t: 'solve', title: 'Ödev 1 · base + span', q: 'Solaris\'te her sanal sayfa için ayrı hash girişi yerine her girişin birden fazla ardışık sayfayı (base + span) temsil etmesinin bellek tüketimi, hash çakışması ve çeviri süresine etkileri nelerdir? Seyrek adres alanı ve bitişik sanal bölgeler açısından neden avantajlıdır? Klasik hash\'li tabloya göre hangi durumlarda dezavantajlıdır?', a: '<div class="solve-oz"><b>Sınavda yazılacak öz</b>Bir giriş bir bölgeyi tutar: tablo küçülür, zincirler kısalır, arama hızlanır. Seyrek 64 bit alanda yalnızca kullanılan bitişik bölgeler tutulur. Dağınık tek sayfalarda kazanç kaybolur; bölgenin ortası değişince giriş bölünmelidir.</div><b>Ayrıntı</b><br><b>Bellek:</b> Bir bölge (kod, yığın, heap, mmap) tek girişle gösterilir; giriş sayısı sayfa sayısıyla değil <b>bölge sayısıyla</b> artar, tablo çok küçülür.<br><b>Çakışma:</b> Giriş az olduğu için zincirler kısalır, aynı yere düşen öğe ve çakışma olasılığı azalır.<br><b>Çeviri süresi:</b> Zincir kısa olduğu için arama hızlanır. Bedeli, her girişte "adres [base, base + span) aralığında mı?" karşılaştırması ve hash anahtarının bölgeyi bulacak şekilde seçilmesidir.<br><b>Neden uygun:</b> 64 bitlik adres alanı devasa ama <b>seyrektir</b>: programlar birkaç büyük, kendi içinde bitişik bölge kullanır ve aralarında kullanılmayan dev boşluklar vardır. Hash tablosu yalnızca kullanılan bölgeleri tutar (boşluklar için giriş yok); base + span da bitişik bölgeyi tek girişte toplar.<br><b>Dezavantaj:</b> Eşlemeler dağınıksa, yani çok sayıda tek tük sayfa varsa span hep 1 olur ve kazanç kaybolur. Bir bölgenin ortasındaki sayfanın koruması değişir ya da sayfa çıkarılırsa (unmap, swap) giriş <b>bölünmelidir</b>. Değişken boyutlu girişler hash fonksiyonunu ve eşzamanlı güncellemeyi karmaşıklaştırır. Klasik tabloda her sayfa bağımsızdır, bu işlemler daha basittir.' },
          { t: 'solve', title: 'Ödev 2 · TLB, TSB ve çekirdek', q: 'Solaris\'te bir sanal adres referansında: (a) TLB miss olursa donanım TSB\'yi nasıl kullanır? (b) TSB\'de de bulunamazsa çekirdek hangi adımları izler? (c) Çekirdeğin oluşturduğu TTE\'nin TSB ve TLB\'ye konması neden performans için kritiktir? Donanım–yazılım iş birliğine değin.', a: '<div class="solve-oz"><b>Sınavda yazılacak öz</b>TLB miss → MMU TSB\'yi donanımda tarar, bulursa TLB\'ye kopyalar. TSB miss → çekirdeğe trap; çekirdek hash tablosundan TTE üretir, TSB\'ye yazar, MMU çeviriyi bitirir. Pahalı yol yalnız ilk erişimde ödenir: sık yol donanımda, seyrek yol yazılımda.</div><b>Ayrıntı</b><br>(a) Donanım önce TLB\'yi arar. Miss olursa MMU <b>bellekteki TSB\'yi kendisi gezer (hardware walk)</b> ve adrese karşılık gelen TTE\'yi arar. Bulursa TSB girişini <b>TLB\'ye kopyalar</b> ve çeviri tamamlanır; çekirdek hiç devreye girmez.<br>(b) TSB\'de de yoksa <b>çekirdek kesilir (trap)</b>. Çekirdek adresin ait olduğu hash tablosunu (çekirdek ya da kullanıcı) arar, adresi kapsayan base + span girişini bulur ve ondan bir <b>TTE oluşturur</b>. TTE\'yi <b>TSB\'ye yazar</b>; kesme işleyicisi kontrolü <b>MMU\'ya geri verir</b> ve MMU çeviriyi tamamlar (TTE TLB\'ye yüklenir). (Ek: hash tablosunda da eşleme yoksa bu bir sayfa hatasıdır, Bölüm 10.)<br>(c) Yerellik ilkesi gereği aynı sayfaya kısa sürede tekrar erişilir. TTE TLB\'deyse sonraki erişimler en hızlı yoldan gider. TLB\'den düşse bile TSB\'de olduğu için miss <b>donanımda</b> çözülür. Çekirdek kesmesi yüzlerce çevrim sürer ve en pahalı yoldur; TTE\'yi önbelleklere koymak bu maliyetin her erişimde değil, <b>yalnızca ilk erişimde</b> ödenmesini sağlar.<br><b>İş birliği:</b> Sık ve basit yol (TLB, TSB taraması) donanımda, seyrek ve karmaşık yol (hash tablosu, politika) yazılımda. TSB\'nin biçimini donanım belirler, içeriğini çekirdek yönetir. Oracle hem SPARC işlemciyi hem Solaris\'i tasarladığı için bu ortak tasarım mümkündür.' },
          { t: 'solve', title: 'Ödev 3a · karşılaştırma', q: 'Solaris yaklaşımını çok düzeyli sayfalama, hash\'li sayfa tablosu ve ters sayfa tablosuyla ölçeklenebilirlik, TLB bağımlılığı ve çekirdek müdahalesi sıklığı açısından karşılaştır.', a: '<div class="solve-oz"><b>Sınavda yazılacak öz</b>Çok düzeyli 64 bitte derinleşir; hash\'li ve ters tablolar küçük ama arama yavaş. Solaris\'te miss\'lerin çoğunu TSB donanımda çözer, çekirdek yalnız TSB miss\'te girer.</div><b>Ayrıntı</b><br><table><tr><th></th><th>Ölçeklenebilirlik (64 bit)</th><th>TLB bağımlılığı</th><th>Çekirdek müdahalesi</th></tr><tr><td><b>Çok düzeyli</b></td><td>Zayıf: düzey sayısı artar (4–5), tablolar büyür</td><td>Yüksek: her miss düzey sayısı kadar bellek erişimi</td><td>Seyrek: tabloyu donanım gezer (x86)</td></tr><tr><td><b>Hash\'li</b></td><td>İyi: boyu kullanılan sayfalarla orantılı</td><td>Yüksek: miss hash + zincir araması</td><td>Sık olabilir: arama çoğu zaman yazılımda</td></tr><tr><td><b>Ters</b></td><td>İyi: boyu fiziksel bellekle orantılı, tek tablo</td><td>Çok yüksek: arama yavaş, TLB şart</td><td>Aramayı donanım yapıyorsa seyrek, yazılım yapıyorsa her miss\'te</td></tr><tr><td><b>Solaris</b></td><td>İyi: hash + base/span, girişler bölge sayısı kadar</td><td>TLB miss\'lerin çoğunu <b>TSB</b> donanımda karşılar</td><td>Yalnızca TSB miss\'te</td></tr></table>' },
          { t: 'solve', title: 'Ödev 3b · neden 64 bit için uygun?', q: 'Bu mimari neden özellikle 64 bitlik sistemler ve sıkı bütünleşik donanım için uygun bir çözümdür?', a: '<div class="solve-oz"><b>Sınavda yazılacak öz</b>Seyrek 64 bit alanda çok düzeyli tablo pratik değil, hash yalnız kullanılanı tutar. Hash aramasının yavaşlığını donanımın okuduğu TSB kapatır. Bu, işlemci ve İS birlikte tasarlandığı için mümkündür.</div><b>Ayrıntı</b><br>64 bitlik seyrek adres alanında çok düzeyli tablolar pratik değildir; hash tablosu yalnızca kullanılanı tutar. Hash aramanın yavaşlığını TSB gibi donanımın doğrudan okuyabildiği ikinci bir önbellek kapatır. Bu da ancak işlemci ile işletim sistemi birlikte tasarlandığında (sıkı bütünleşik donanım) mümkündür.' }
        ],
        checks: [
          { q: 'Hash\'li sayfa tablosundaki her öğede hangi üç alan vardır?', a: 'Sanal sayfa numarası, eşlenen çerçeve ve zincirdeki sonraki öğeye işaretçi.' },
          { q: 'Ters sayfa tablosunda kaç giriş vardır, giriş neyi tutar?', a: 'Her fiziksel çerçeve için bir giriş; o çerçevedeki sayfanın sanal adresini ve sahibi işlemi (pid) tutar.' },
          { q: '4 GB fiziksel bellek ve 4 KB sayfa ile ters sayfa tablosunda kaç giriş olur? Sistemde 10 işlem olsa değişir mi?', a: '2<sup>32</sup> / 2<sup>12</sup> = <b>2<sup>20</sup></b> giriş (her çerçeve için bir). <b>Değişmez</b>: tablo sistemde tektir ve boyu yalnızca fiziksel belleğe bağlıdır. Hiyerarşik tabloda ise her işlemin kendi tablosu olurdu.' },
          { q: 'Ters sayfa tablosunda paylaşılan bellek neden zordur?', a: 'Her çerçevenin yalnızca bir sanal adres eşlemesi vardır; aynı çerçeveyi farklı sanal adreslerle gösteren iki işlem tek girişe sığmaz.' },
          { q: 'Solaris\'te TSB\'de bulunamayan bir çeviri için kim devreye girer?', a: 'Çekirdek: hash tablosundan TTE oluşturur, TSB\'ye yazar ve MMU çeviriyi tamamlar.' }
        ]
      },
      {
        id: 'swapping',
        title: 'Takas (Swapping)',
        en: 'Swapping',
        slides: '9.20 – 9.22, 9.58 – 9.64',
        minutes: 6,
        blocks: [
          { t: 'p', html: 'Bir işlem geçici olarak bellekten bir <b>yedek depolamaya (backing store)</b> çıkarılıp sonra çalışmaya devam etmek için geri getirilebilir. Böylece işlemlerin toplam bellek ihtiyacı fiziksel belleği <b>aşabilir</b>; çoklu programlama derecesi artar.' },
          { t: 'list', items: [
            '<b>Backing store</b>: tüm kullanıcıların bellek görüntülerinin kopyalarını alacak kadar büyük, bu görüntülere doğrudan erişim sağlayan hızlı disk.',
            '<b>Roll out, roll in</b>: önceliğe dayalı planlamada kullanılan çeşit; düşük öncelikli işlem çıkarılır, yüksek öncelikli işlem yüklenip çalıştırılır.',
            'Takas süresinin büyük kısmı <b>aktarım süresidir</b>; toplam aktarım süresi takas edilen bellek miktarıyla <b>doğru orantılıdır</b>.',
            'Sistem, bellek görüntüsü diskte olan çalışmaya hazır işlemler için bir <b>hazır kuyruğu</b> tutar (Bölüm 3\'teki kuyrukların bir parçası). Kitap bu kararı <b>orta vadeli planlayıcıya (medium-term scheduler)</b> verir: hangi işlemin bellekten çıkarılıp geri getirileceğine o karar verir.',
            'Çıkarılan işlem <b>aynı fiziksel adrese</b> mi dönmeli? Adres bağlama yöntemine bağlıdır: yürütme zamanı bağlamada her yere dönebilir.'
          ] },
          { t: 'h', text: 'Bağlam değişimi süresi' },
          { t: 'p', html: 'CPU\'ya verilecek işlem bellekte değilse bir işlem çıkarılıp hedef işlem getirilmelidir. Slayt 9.61: 100 MB\'lık işlem, 50 MB/s aktarım hızı → <b>çıkarma 2000 ms</b>, aynı boyda işlemi getirme de 2000 ms: takas kısmı <b>4000 ms (4 saniye)</b>. İşletim sistemi işlemin gerçekte ne kadar bellek kullandığını bilirse (<code>request_memory()</code>, <code>release_memory()</code>) takas edilen miktar ve süre azalır.' },
          { t: 'h', text: 'Kısıtlar ve günümüz' },
          { t: 'list', items: [
            '<b>Bekleyen G/Ç</b>: işlem G/Ç beklerken çıkarılamaz; G/Ç yanlış işlemin belleğine yapılır. Çözüm: G/Ç\'yi hep çekirdek tamponlarına yapmak (<b>double buffering</b>), ama bu ek yük getirir.',
            'Standart takas modern sistemlerde <b>kullanılmaz</b>; değiştirilmiş biçimi yaygındır (UNIX, Linux, Windows): takas normalde <b>kapalıdır</b>, ayrılan bellek bir eşiği aşınca başlar, talep eşiğin altına inince yeniden kapanır.',
            'Bugün çoğunlukla bütün işlem yerine <b>sayfalar</b> takas edilir (swapping with paging, slayt 9.64): page out ve page in.'
          ] },
          { t: 'h', text: 'Mobil sistemler' },
          { t: 'p', html: 'Mobil sistemler takası genellikle <b>desteklemez</b>: flash bellek küçüktür, yazma döngüsü sayısı sınırlıdır, flash ile CPU arasındaki aktarım yavaştır. Bunun yerine:' },
          { t: 'compare', cols: [
            { title: 'iOS', items: ['Uygulamalardan ayrılmış belleği <b>gönüllü bırakmalarını</b> ister', 'Salt okunur veri atılır, gerekirse flash\'tan yeniden yüklenir', 'Bırakmayan uygulama sonlandırılabilir'] },
            { title: 'Android', items: ['Bellek azalınca uygulamaları <b>sonlandırır</b>', 'Önce uygulama durumunu hızlı yeniden başlatma için flash\'a yazar'] }
          ] },
          { t: 'p', html: 'İkisi de sayfalamayı destekler.' },
          { t: 'h', text: 'Kendin çöz' },
          { t: 'solve', title: 'Takas süresi', q: '200 MB\'lık bir işlem 100 MB/s hızındaki diske çıkarılacak, yerine 150 MB\'lık bir işlem getirilecek. Bağlam değişiminin takas kısmı ne kadar sürer?', a: 'Çıkarma: 200 / 100 = 2 s = 2000 ms. Getirme: 150 / 100 = 1,5 s = 1500 ms. Toplam <b>3500 ms</b>.' }
        ],
        checks: [
          { q: 'Takas süresinin büyük kısmı nedir ve neye bağlıdır?', a: 'Aktarım süresidir; takas edilen bellek miktarıyla doğru orantılıdır.' },
          { q: 'G/Ç bekleyen bir işlem neden çıkarılamaz?', a: 'G/Ç tamamlandığında veri, o bellek bölgesine yerleşmiş başka bir işlemin belleğine yazılır. Çözüm double buffering\'dir.' },
          { q: 'Mobil sistemler neden takas yapmaz?', a: 'Flash bellek küçük, yazma döngüsü sınırlı ve CPU ile aktarımı yavaştır. iOS belleği gönüllü bıraktırır, Android uygulamayı durumunu kaydedip sonlandırır.' }
        ]
      },
      {
        id: 'intel-arm',
        title: 'Örnek Mimariler: Intel IA-32, x86-64 ve ARM',
        en: 'Intel 32 and 64-bit Architectures, ARM',
        slides: '9.65 – 9.73',
        minutes: 12,
        blocks: [
          { t: 'note', kind: 'warn', html: 'Slayt 9.65 güncel 64 bit Intel işlemcilere "IA-64" diyor. IA-64, Intel\'in <b>Itanium</b> mimarisidir. Bugünkü 64 bit Intel/AMD işlemcilerin mimarisi <b>x86-64</b>\'tür (Intel 64, AMD64); slayt 9.72 de bu adı kullanır.' },
          { t: 'h', text: 'IA-32: segmentasyon + sayfalama' },
          { t: 'list', items: [
            'Hem segmentasyonu hem <b>sayfalamalı segmentasyonu</b> destekler. Bir segment en çok <b>4 GB</b>, işlem başına en çok <b>16 K segment</b>.',
            'İki bölüm: ilk <b>8 K</b> segment işleme özeldir ve <b>LDT</b>\'de (local descriptor table), ikinci 8 K tüm işlemlerce paylaşılır ve <b>GDT</b>\'de (global descriptor table) tutulur.',
            'CPU mantıksal adres üretir: <b>seçici (selector) + ofset</b>. Seçici segmentasyon birimine gider, bu da <b>doğrusal (linear) adres</b> üretir.',
            'Doğrusal adres sayfalama birimine gider, o da fiziksel adresi üretir. Sayfalama birimi MMU\'ya karşılık gelir. Sayfa boyu <b>4 KB veya 4 MB</b>.'
          ] },
          { t: 'dg', id: 'ia32' },
          { t: 'h', text: 'PAE ve x86-64' },
          { t: 'table', head: ['', 'IA-32', 'IA-32 + PAE', 'x86-64'], rows: [
            ['Sayfalama düzeyi', '2 (10 | 10 | 12)', '3 (en üst 2 bit: page directory pointer table)', '<b>4</b>'],
            ['Tablo girişi', '32 bit', '64 bit', '64 bit'],
            ['Fiziksel adres', '32 bit (4 GB)', '<b>36 bit (64 GB)</b>', '52 bite kadar (PAE ile)'],
            ['Sanal adres', '32 bit', '32 bit', 'Uygulamada <b>48 bit</b> (64 bit tamamı kullanılmaz, &gt; 16 exabayt)'],
            ['Sayfa boyları', '4 KB, 4 MB', '4 KB, 2 MB', '<b>4 KB, 2 MB, 1 GB</b>']
          ] },
          { t: 'note', kind: 'warn', html: 'Slayt 9.71, PAE\'nin "32 bit uygulamaların 4 GB\'tan fazla belleğe erişmesini" sağladığını söylüyor. Doğrusu: <b>sistem</b> toplamda 4 GB\'tan fazla <b>fiziksel</b> belleği kullanabilir; her işlemin <b>sanal</b> adres alanı yine 32 bit (4 GB) kalır. Slayt 9.2\'deki "ARMv8" başlığına karşın 9.73 de 32 bitlik ARM\'ı anlatır.' },
          { t: 'h', text: 'ARM' },
          { t: 'list', items: [
            'Mobil platformlarda baskın, enerji verimli işlemci (Apple iOS, Android). Slayttaki mimari 32 bit.',
            'Sayfalar <b>4 KB ve 16 KB</b>; daha büyük bölgeler için <b>1 MB ve 16 MB</b>\'lık <b>section</b>\'lar.',
            'Küçük sayfalar için <b>iki düzeyli</b> sayfalama, section\'lar için <b>tek düzey</b> (dış tablo doğrudan section\'ı gösterir).',
            '<b>İki düzey TLB</b>: dış düzeyde iki <b>micro TLB</b> (biri veri, biri komut), iç düzeyde tek bir <b>ana (main) TLB</b>. Çeviri micro TLB\'de başlar; miss olursa ana TLB\'ye bakılır; orada da yoksa sayfa tablosunu <b>CPU donanımı gezer</b>.'
          ] },
          { t: 'note', kind: 'warn', html: 'Slayt 9.73 "önce iç (inner) TLB kontrol edilir, miss olursa dış (outer)" diyor. Kitapta sıra tersidir: <b>önce micro TLB\'ler (dış düzey)</b>, miss olursa <b>ana TLB (iç düzey)</b>. Küçük ve hızlı olan önce bakılır.' },
          { t: 'h', text: 'Ödev soruları (4 – 6)' },
          { t: 'solve', title: 'Ödev 4 · IA-32\'den x86-64\'e', q: 'IA-32\'deki segmentasyon + sayfalama yaklaşımının temel amacı nedir? Neden 64 bitlik adres alanlarına ölçeklenemez? x86-64\'te segmentasyon neden büyük ölçüde devre dışı bırakılıp çok düzeyli sayfalama öne çıkmıştır?', a: '<div class="solve-oz"><b>Sınavda yazılacak öz</b>Segmentasyon mantıksal bölümleme ve koruma, sayfalama dış parçalanmasız yerleşim içindir. 4 GB\'lık segmentler ve 10 | 10 | 12 sayfalama 64 bite büyüyemez. x86-64\'te segmentasyon düz (taban 0), koruma sayfa bitleriyle, çeviri 4 düzeyli sayfalamayla (48 bit) yapılır.</div><b>Ayrıntı</b><br><b>Amaç:</b> Segmentasyon programı mantıksal parçalara (kod, veri, yığın) ayırır ve her segmente sınır (limit) ve ayrıcalık düzeyiyle <b>koruma</b> verir; eski yazılımla uyumluluğu korur. Sayfalama ise bu segmentleri fiziksel belleğe sabit boyutlu çerçevelerle yerleştirerek <b>dış parçalanmayı</b> önler. İkisi birlikte hem mantıksal koruma hem verimli yerleşim sağlar.<br><b>Neden ölçeklenemez:</b> Segment tanımlayıcısında taban 32 bit, limit 20 bittir (G biti açıksa 4 KB birimlerle sayılır, en çok 4 GB); segment en çok 4 GB, doğrusal adres 32 bittir. İki düzeyli 10 | 10 | 12 sayfalama yalnızca 32 bitlik doğrusal adresi kapsar. PAE fiziksel belleği 64 GB\'a çıkarır ama sanal adres 32 bit kalır. Her erişimde iki ayrı çeviri aşaması da ek maliyettir.<br><b>x86-64:</b> 64 bit modda segmentasyon <b>düz (flat)</b> modeldedir: tabanlar 0 sayılır, limit denetlenmez. (Ek: FS ve GS yazmaçları iş parçacığına özel veri gibi özel amaçlarla kullanılmaya devam eder.) Koruma artık sayfa düzeyinde verilir: okuma/yazma, kullanıcı/çekirdek ve çalıştırılamaz biti. 48 bitlik sanal adres 4 düzeyli sayfalamayla (9 | 9 | 9 | 9 | 12) çevrilir; 2 MB ve 1 GB\'lık büyük sayfalar TLB kapsamını artırır. Segmentasyonun sunduğu her şeyi sayfalama daha esnek verdiği için ikinci çeviri aşaması gereksiz kalmıştır.' },
          { t: 'solve', title: 'Ödev 5 · IA-32 adres çevirisi', q: 'IA-32\'de: mantıksal adresin selector + offset yapısı nasıl doğrusal adres üretir? LDT ve GDT\'nin rolü nedir, neden iki ayrı tablo vardır? Doğrusal adres iki düzeyli sayfalamayla nasıl fiziksel adrese çevrilir?', a: '<div class="solve-oz"><b>Sınavda yazılacak öz</b>Seçici (13 bit s, 1 bit g, 2 bit p) GDT ya da LDT\'den tanımlayıcıyı seçer; ofset limitle denetlenir; doğrusal = taban + ofset. LDT işleme özel, GDT paylaşılan segmentler. Doğrusal adres 10 | 10 | 12: CR3 → sayfa dizini (p<sub>1</sub>) → sayfa tablosu (p<sub>2</sub>) → çerçeve + d.</div><b>Ayrıntı</b><br><b>Selector + offset:</b> Seçici 16 bittir: <b>13 bit s</b> (segment numarası, tablo indeksi), <b>1 bit g</b> (GDT mi LDT mi), <b>2 bit p</b> (koruma/ayrıcalık düzeyi). Seçiciyle ilgili tablodan 8 baytlık <b>segment tanımlayıcısı</b> okunur; içinde segmentin <b>taban adresi</b> ve <b>limiti</b> vardır. Ofset (32 bit) limitle karşılaştırılır, aşarsa trap. Geçerliyse <b>doğrusal adres = taban + ofset</b>. Hızlandırmak için 6 segment yazmacı tanımlayıcıları önbellekte tutar.<br><b>LDT ve GDT:</b> LDT her işleme <b>özel</b> segmentleri, GDT <b>tüm işlemlerin paylaştığı</b> segmentleri (çekirdek kodu ve verisi gibi) tutar. Ayrı tablolar hem <b>yalıtım</b> (bir işlem başkasının özel segmentini göremez) hem <b>paylaşım</b> (ortak segment tek kopya) sağlar; bağlam değişiminde yalnızca LDT değiştirilir.<br><b>Sayfalama:</b> 4 KB sayfada 32 bitlik doğrusal adres <b>10 | 10 | 12</b> bölünür. p<sub>1</sub>, CR3 yazmacının gösterdiği <b>sayfa dizinindeki (page directory)</b> girişi seçer; bu giriş bir <b>sayfa tablosunu</b> gösterir. p<sub>2</sub> o tablodaki girişi seçer ve çerçeveyi verir; fiziksel adres = çerçeve + d (12 bit). Dizin girişinde <b>Page Size</b> bayrağı varsa giriş doğrudan <b>4 MB\'lık</b> çerçeveyi gösterir ve alt 22 bit ofset olur (iç tablo atlanır).' },
          { t: 'solve', title: 'Ödev 6a · section ve iki düzeyli TLB', q: 'ARM\'de "section" neden vardır, ne zaman tercih edilir? ARM\'in iki düzeyli TLB yapısının performans avantajları nelerdir?', a: '<div class="solve-oz"><b>Sınavda yazılacak öz</b>Section büyük bitişik bölgeyi tek düzeyli tek girişle eşler: kısa tablo gezintisi, geniş TLB kapsamı (çekirdek, büyük tamponlar). Ayrı veri ve komut micro TLB\'leri paralel, hızlı ve az enerjili; miss\'leri ana TLB yakalar.</div><b>Ayrıntı</b><br><b>Section:</b> 1 MB ve 16 MB\'lık section\'lar büyük bitişik bölgeleri <b>tek bir birinci düzey girişle</b> eşler: ikinci düzey tablo gerekmez, tablo gezintisi kısalır ve tek bir TLB girişi çok geniş alanı kapsar (TLB kapsamı artar). Çekirdek kodu, büyük tamponlar, ekran belleği ve aygıt bellek bölgeleri gibi büyük ve sürekli eşlenen alanlarda tercih edilir.<br><b>İki düzeyli TLB:</b> Komut ve veri için ayrı <b>micro TLB</b>\'ler aynı çevrimde komut getirme ve veri erişimini <b>paralel</b> çevirebilir. Çok küçük oldukları için hızlı ve <b>enerji tasarruflu</b>dur (mobil için önemli). Micro TLB miss\'lerinin çoğunu daha büyük <b>ana TLB</b> karşılar; pahalı sayfa tablosu gezintisi yalnızca ikisi de kaçırınca olur.' },
          { t: 'solve', title: 'Ödev 6b · Intel ve ARM karşılaştırması', q: 'Intel x86 ile ARM\'ı sayfa boyları, sayfalama düzeyleri ve TLB organizasyonu açısından karşılaştır.', a: '<div class="solve-oz"><b>Sınavda yazılacak öz</b>x86: IA-32\'de 4 KB/4 MB ve 2 düzey (PAE ile 3), x86-64\'te 4 KB/2 MB/1 GB ve 4 düzey. ARM: 4/16 KB sayfa ve 2 düzey, 1/16 MB section ve 1 düzey. İkisinde de ayrı komut/veri TLB + ortak ikinci düzey TLB, tabloyu donanım gezer.</div><b>Ayrıntı</b><br><table><tr><th></th><th>Intel x86</th><th>ARM (slayttaki 32 bit)</th></tr><tr><td>Sayfa boyları</td><td>IA-32: 4 KB, 4 MB; x86-64: 4 KB, 2 MB, 1 GB</td><td>4 KB, 16 KB sayfa; 1 MB, 16 MB section</td></tr><tr><td>Sayfalama düzeyi</td><td>IA-32: 2 (PAE ile 3); x86-64: 4</td><td>Küçük sayfada 2, section\'da 1</td></tr><tr><td>TLB</td><td>Komut ve veri için ayrı birinci düzey TLB, ortak ikinci düzey TLB; sayfa tablosunu donanım gezer</td><td>Komut ve veri micro TLB + ortak ana TLB; sayfa tablosunu donanım gezer</td></tr></table>(Ek: Intel\'in TLB ayrıntıları slaytta yok; 64 bit ARMv8 de 4 KB, 16 KB ve 64 KB sayfalarla 4 düzeye kadar sayfalama kullanır.)' },
          { t: 'h', text: 'Bölümün özeti' },
          { t: 'table', head: ['Yöntem', 'Parçalanma', 'Tablonun boyu neye bağlı?', 'TLB miss maliyeti', 'Paylaşım'], rows: [
            ['<b>Bitişik</b> (base/limit)', 'Dış (sıkıştırma gerekir)', 'Tablo yok: iki yazmaç', 'TLB yok', 'Zor'],
            ['<b>Sayfalama</b> (tek düzey)', 'İç (ortalama yarım sayfa)', 'Sanal adres alanı: 2<sup>m−n</sup> giriş', '+1 bellek erişimi', 'Kolay: aynı çerçeve'],
            ['<b>Hiyerarşik</b>', 'İç', 'Kullanılan bölgeler (iç tablolar seyrek)', '+ düzey sayısı kadar erişim', 'Kolay'],
            ['<b>Hash\'li</b>', 'İç', 'Kullanılan sayfa sayısı', 'Hash + zincir araması', 'Kolay'],
            ['<b>Ters</b>', 'İç', '<b>Fiziksel bellek</b>; sistemde tek tablo', 'Hash araması, TLB şart', '<b>Zor</b>: çerçeve başına tek eşleme'],
            ['<b>Solaris</b>', 'İç', 'Bitişik bölge sayısı (base + span)', 'Çoğu TSB\'de donanımda; TSB miss\'te çekirdek', 'Kolay']
          ] }
        ],
        checks: [
          { q: 'IA-32\'de mantıksal adres hangi iki birimden geçerek fiziksel adrese dönüşür?', a: 'Önce segmentasyon birimi (selector + offset → doğrusal adres), sonra sayfalama birimi (doğrusal adres → fiziksel adres).' },
          { q: 'LDT ve GDT arasındaki fark nedir?', a: 'LDT işleme özel segmentleri, GDT tüm işlemlerin paylaştığı segmentleri tutar. Her biri en çok 8 K segment.' },
          { q: 'x86-64 kaç düzeyli sayfalama kullanır, sanal adres pratikte kaç bittir?', a: '4 düzey; sanal adres pratikte 48 bit. Sayfa boyları 4 KB, 2 MB ve 1 GB.' },
          { q: 'ARM\'de bir çeviride TLB\'ler hangi sırayla aranır?', a: 'Önce micro TLB (veri veya komut), sonra ana TLB, ikisinde de yoksa donanım sayfa tablosunu gezer.' }
        ]
      }
    ]
  });
})(window.OSLab = window.OSLab || {});
