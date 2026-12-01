/*
 * review-pages.js — Hızlı Tekrar'ın sayfa planı: hangi başlıklar aynı ekranda gösterilir.
 *
 * Kural: bir sayfada yalnızca birbiriyle ilgili başlıklar olur; sayfa 17" dizüstü ve 24" monitörde
 * kaydırmadan bütünüyle görünür. Sığmayan konu, anlamlı bir yerden bölünür.
 *
 *   { l: '<bölüm>/<ders>', secs: ['Başlık 1', 'Başlık 2'] }      → bu başlıklar tek sayfada
 *   { l: '<bölüm>/<ders>', secs: ['Başlık'], range: [0, 4] }    → başlığın 0–3. blokları (bölme)
 *   { ..., title: 'Sayfa adı' }                                  → isteğe bağlı; yoksa ders adı
 *
 * '' adlı başlık, dersin ilk başlığından önceki bloklardır. Planda hiç geçmeyen ders tek sayfa olur;
 * planda unutulan bilgi review-view.js tarafından sona eklenir ve konsola uyarı yazılır.
 */
(function (OSLab) {
  'use strict';

  // Buraya yazılmayan dersler zaten tek ekrana rahatça sığar (1536×730'da ≥ 13,5 px) ve tek sayfadır.
  OSLab.reviewPages = {
    pages: [
      /* ---------------------------------------------------------- 1. bölüm */
      { l: 'ch1/nedir', secs: ['', 'Amaçları', 'Bilgisayar sisteminin dört bileşeni'] },
      { l: 'ch1/nedir', secs: ['İşletim sistemi ne yapar?', 'Nasıl ortaya çıktı?', 'İki temel bakış açısı'] },

      { l: 'ch1/kesme', secs: ['', 'Bir kesme geldiğinde ne olur?', 'Kesme tabanlı G/Ç döngüsü'] },
      { l: 'ch1/kesme', secs: ['Kesmenin türünü belirlemek', 'Maskeleme ve öncelik', 'Trap ve sistem çağrıları'] },

      { l: 'ch1/depolama', secs: ['', 'Birimler', 'Depolama hiyerarşisi'] },
      { l: 'ch1/depolama', secs: ['Verinin hiyerarşide taşınması', 'Depolama türlerinin özellikleri', 'Bellek teknolojisi ve erişim sırası'] },

      // sorun (kullanıcı programı denetlenmeli) → iki çözüm
      { l: 'ch1/islemler', secs: ['Açılıştan sonra kontrol kimde?', 'Çekirdeği hangi olaylar devreye sokar?', 'Kullanıcı programları neden denetlenmeli?'] },
      { l: 'ch1/islemler', secs: ['Çözüm 1: Çift modlu çalışma', 'Çözüm 2: Zamanlayıcı'] },

      { l: 'ch1/ortamlar', secs: ['Sanallaştırma', 'Dağıtık sistemler'] },
      { l: 'ch1/ortamlar', secs: ['Bilgi işlem ortamları', 'Ücretsiz ve açık kaynak işletim sistemleri', 'Çekirdek veri yapıları'] },

      /* ---------------------------------------------------------- 2. bölüm */
      // yöntem ve araçlar → veri ve alıştırmalar → sort/uniq hatası (iki parça)
      { l: 'ch2/shell-pipe', secs: ['', 'Yöntem: soruyu adımlara çevir', 'Araç kutusu'] },
      { l: 'ch2/shell-pipe', secs: ['Veri: ogrenci.txt', 'Alıştırmalar: önce kendin yaz, sonra çözümü aç'] },
      { l: 'ch2/shell-pipe', secs: ['En sık hata: sort olmadan uniq'], range: [0, 2] },
      { l: 'ch2/shell-pipe', secs: ['En sık hata: sort olmadan uniq'], range: [2, 4] },

      // temel yapı ve süzme → toplama, sayma, dosyaya yazma
      { l: 'ch2/shell-awk', secs: ['', 'Temel yapı taşları', 'Örnek veri: ogrenciler.txt', 'Sütunları yazdırmak ve hesaplamak', 'Koşulla süzmek'] },
      { l: 'ch2/shell-awk', secs: ['Toplam, ortalama ve en küçük değer', 'Saymak: diziler', 'Sonucu dosyaya yazmak ve saymak'] },

      { l: 'ch2/baglayici', secs: ['', 'Dört temel terim'] },
      { l: 'ch2/baglayici', secs: ['Statik ve dinamik bağlama'] },

      /* ---------------------------------------------------------- 3. bölüm */
      { l: 'ch3/pcb', secs: [''] },
      { l: 'ch3/pcb', secs: ['Bağlam değişimi', 'İş parçacığı (thread)'] },

      { l: 'ch3/olusturma', secs: ['', 'UNIX: fork() – exec() – wait()'] },
      { l: 'ch3/olusturma', secs: ['İşlem sonlandırma', 'Örnekler'] },

      { l: 'ch3/paylasilan-bellek', secs: ['', 'Paylaşılan bellek çözümü'] },
      { l: 'ch3/paylasilan-bellek', secs: ['Tüm tamponları kullanmak: sayaç ekle', 'Ama yarış durumu ortaya çıkar'] },

      { l: 'ch3/ipc-ornek', secs: ['POSIX paylaşılan bellek', 'Mach', 'Windows: ALPC (advanced local procedure call)'] },
      { l: 'ch3/ipc-ornek', secs: ["Pipe'lar"] },

      { l: 'ch3/istemci-sunucu', secs: ['Soketler'] },
      { l: 'ch3/istemci-sunucu', secs: ['Uzaktan yordam çağrısı (RPC)'] },

      /* ---------------------------------------------------------- 5. bölüm */
      // zamanlayıcı ve dağıtıcı → planlama kriterleri
      { l: 'ch5/temel', secs: ['CPU burst nedir?', 'CPU zamanlayıcı', 'Zamanlayıcı ne zaman karar verir?', 'Kesmeli ve kesmesiz zamanlama', 'Görev dağıtıcısı'] },
      { l: 'ch5/temel', secs: ['Planlama kriterleri', 'Üç ölçüt'] },

      // örnekler ve kesmeli/kesmesiz farkı → eşit öncelik ve açlık
      { l: 'ch5/oncelik', secs: ['', 'Hepsi aynı anda hazırsa', 'Kesmeli sürüm', 'Kesmesiz sürüm', 'Fark nerede oluştu?'] },
      { l: 'ch5/oncelik', secs: ['Aynı önceliğe Round Robin', 'Açlık ve yaşlandırma'] },

      // ödev: her sayfada bir soru (çözümler açık)
      { l: 'ch5/odev', secs: [''], range: [0, 4] },   // giriş + Soru 1a, 1b, 1c
      { l: 'ch5/odev', secs: [''], range: [4, 6] },   // Soru 2 (RR), Soru 3 (SRTF)
      { l: 'ch5/odev', secs: [''], range: [6, 8] },   // Soru 4 kesmeli + kesmesiz
      { l: 'ch5/odev', secs: [''], range: [8, 11] },  // Soru 5: q = 3, 4, 5
      { l: 'ch5/odev', secs: ['Soru 5 · Karşılaştırma'] },
      { l: 'ch5/odev', secs: ['Quiz tipi soru: dört algoritma aynı veriyle'], range: [0, 3] }, // FCFS, SJF
      { l: 'ch5/odev', secs: ['Quiz tipi soru: dört algoritma aynı veriyle'], range: [3, 5] }, // SRTF, RR

      { l: 'ch5/os-planlama', secs: ['Linux: sürüm 2.5', 'Linux: Completely Fair Scheduler (2.6.23+)', 'CFS: sonraki görev nasıl seçilir?'] },
      { l: 'ch5/os-planlama', secs: ['Windows', 'Solaris'] },

      /* ---------------------------------------------------------- 6. bölüm */
      { l: 'ch6/donanim', secs: ['', 'test_and_set'] },
      { l: 'ch6/donanim', secs: ['compare_and_swap'] },
      { l: 'ch6/donanim', secs: ['Sınırlı bekleme', 'Atomik değişkenler'] },

      { l: 'ch6/semafor', secs: ['', 'Sayan ve ikili semafor', 'Kullanım örnekleri'] },
      { l: 'ch6/semafor', secs: ['Meşgul beklemeden gerçekleştirme', 'Yanlış kullanım'] },

      { l: 'ch6/monitor', secs: ['', 'Koşul değişkenleri'] },
      { l: 'ch6/monitor', secs: ['Semaforlarla gerçekleştirme'] },
      { l: 'ch6/monitor', secs: ['Hangi işlem uyandırılır?'] },

      /* ---------------------------------------------------------- 8. bölüm */
      // tanım ve algoritmalar → çözümlü örnek ve istekler → alıştırma
      { l: 'ch8/banker', secs: ['', 'Veri yapıları (n işlem, m kaynak tipi)', 'Güvenlik algoritması (safety)', 'Kaynak isteği algoritması (P<sub>i</sub> için)'] },
      { l: 'ch8/banker', secs: ['Örnek (slayt 8.26 – 8.27)', 'İstek örnekleri (slayt 8.28)'] },
      { l: 'ch8/banker', secs: ['Kendin çöz'] },

      // tek örnek (bekleme grafı) → çok örnek (algoritma ve örnek) → ne zaman çalıştırılır ve alıştırma
      { l: 'ch8/tespit', secs: ['', 'Her kaynak tipinin tek örneği: bekleme grafı'] },
      { l: 'ch8/tespit', secs: ['Birden çok örnek: tespit algoritması', 'Örnek (slayt 8.35 – 8.36)'] },
      { l: 'ch8/tespit', secs: ['Tespit ne zaman çalıştırılmalı?', 'Kendin çöz'] },

      // kurtarma yolları → bölümün karşılaştırma tablosu
      { l: 'ch8/kurtarma', secs: ['İşlem sonlandırma', 'Kaynak geri alma (resource preemption)'] },
      { l: 'ch8/kurtarma', secs: ['Bölümün özeti'] },

      /* ---------------------------------------------------------- 9. bölüm */
      // kavram ve stratejiler → çözümlü örnek ve alıştırma
      { l: 'ch9/bitisik', secs: ['', 'Değişken bölümler (variable partition)', 'Dinamik depolama tahsis problemi'] },
      { l: 'ch9/bitisik', secs: ['Çözümlü örnek', 'Kendin çöz'] },

      // kavram ve örnek → hesaplar
      { l: 'ch9/sayfalama', secs: ['', 'Adres çevirisi', 'Slayt 9.34 – 9.35: n = 2, m = 4'] },
      { l: 'ch9/sayfalama', secs: ['İç parçalanma hesabı', 'Kendin çöz'] },

      // iki tablo türü → Solaris → ödev soruları (her biri ayrı sayfa)
      { l: 'ch9/hash-ters', secs: ['Hash\'li sayfa tablosu', 'Ters sayfa tablosu (inverted page table)'] },
      { l: 'ch9/hash-ters', secs: ['Oracle SPARC Solaris'] },
      { l: 'ch9/hash-ters', secs: ['Ödev soruları (1 – 3)'], range: [0, 1], title: 'Ödev 1 · base + span' },
      { l: 'ch9/hash-ters', secs: ['Ödev soruları (1 – 3)'], range: [1, 2], title: 'Ödev 2 · TLB, TSB ve çekirdek' },
      { l: 'ch9/hash-ters', secs: ['Ödev soruları (1 – 3)'], range: [2, 3], title: 'Ödev 3a · karşılaştırma' },
      { l: 'ch9/hash-ters', secs: ['Ödev soruları (1 – 3)'], range: [3, 4], title: 'Ödev 3b · neden 64 bit için uygun?' },

      // genel takas → mobil sistemler
      { l: 'ch9/swapping', secs: ['', 'Bağlam değişimi süresi', 'Kısıtlar ve günümüz'] },
      { l: 'ch9/swapping', secs: ['Mobil sistemler', 'Kendin çöz'] },

      // IA-32 → PAE, x86-64 ve ARM → ödev soruları (her biri ayrı sayfa)
      { l: 'ch9/intel-arm', secs: ['', 'IA-32: segmentasyon + sayfalama'] },
      { l: 'ch9/intel-arm', secs: ['PAE ve x86-64', 'ARM'] },
      { l: 'ch9/intel-arm', secs: ['Ödev soruları (4 – 6)'], range: [0, 1], title: 'Ödev 4 · IA-32\'den x86-64\'e' },
      { l: 'ch9/intel-arm', secs: ['Ödev soruları (4 – 6)'], range: [1, 2], title: 'Ödev 5 · IA-32 adres çevirisi' },
      { l: 'ch9/intel-arm', secs: ['Ödev soruları (4 – 6)'], range: [2, 3], title: 'Ödev 6a · section ve iki düzeyli TLB' },
      { l: 'ch9/intel-arm', secs: ['Ödev soruları (4 – 6)'], range: [3, 4], title: 'Ödev 6b · Intel ve ARM karşılaştırması' },
      { l: 'ch9/intel-arm', secs: ['Bölümün özeti'], title: 'Bölüm 9 özeti' },

      /* ---------------------------------------------------------- 10. bölüm */
      // valid-invalid biti ve adımlar → yeniden başlatma, boş çerçeve listesi
      { l: 'ch10/talep', secs: ['', 'Valid-invalid biti', 'Sayfa hatasını işleme adımları'] },
      { l: 'ch10/talep', secs: ['Komutu yeniden başlatma', 'Boş çerçeve listesi'] },

      // 12 aşama → EAT ve örnek → alıştırmalar
      { l: 'ch10/performans', secs: ['En kötü durumda aşamalar'] },
      { l: 'ch10/performans', secs: ['Etkin erişim süresi', 'Örnek (slayt 10.20)'] },
      { l: 'ch10/performans', secs: ['Kendin çöz'] },

      // üç algoritma ve simülatör → LRU'nun gerçekleştirilmesi → alıştırmalar
      { l: 'ch10/algoritmalar', secs: [''] },
      { l: 'ch10/algoritmalar', secs: ['Belady anomalisi', 'Optimal neden kullanılmaz?', 'LRU nasıl gerçekleştirilir?'] },
      { l: 'ch10/algoritmalar', secs: ['Kendin çöz'], range: [0, 1], title: 'FIFO, Optimal ve LRU · ısınma' },
      { l: 'ch10/algoritmalar', secs: ['Kendin çöz'], range: [1, 3], title: 'FIFO, Optimal ve LRU · sayma ve Belady' },

      // referans biti ve saat → sayma, tamponlama, uygulamalar
      { l: 'ch10/lru-yaklasik', secs: ['', 'İkinci şans (saat) algoritması', 'Geliştirilmiş ikinci şans'] },
      { l: 'ch10/lru-yaklasik', secs: ['Sayma algoritmaları', 'Sayfa tamponlama', 'Uygulamalar ve sayfa değiştirme'] },

      // en az ve sabit tahsis → genel/yerel, geri kazanma, NUMA → alıştırma
      { l: 'ch10/cerceve', secs: ['', 'Sabit tahsis', 'Öncelikli tahsis'] },
      { l: 'ch10/cerceve', secs: ['Genel ve yerel değiştirme', 'Sayfaları geri kazanma (reclaiming)', 'NUMA'] },
      { l: 'ch10/cerceve', secs: ['Kendin çöz'] },

      // buddy → slab → alıştırma
      { l: 'ch10/cekirdek-bellek', secs: ['', 'Buddy sistemi'] },
      { l: 'ch10/cekirdek-bellek', secs: ['Slab ayırıcı', 'Linux\'ta slab', 'Kendin çöz'] },

      // thrashing ve yerellik → çalışma kümesi → PFF ve alıştırma
      { l: 'ch10/thrashing', secs: ['', 'Neden olur? Yerellik modeli'] },
      { l: 'ch10/thrashing', secs: ['Çalışma kümesi modeli', 'Çalışma kümesini izlemek'] },
      { l: 'ch10/thrashing', secs: ['Sayfa hatası sıklığı (PFF)', 'Kendin çöz'] },

      // ön sayfalama, sayfa boyu, TLB → program yapısı, kilit, sıkıştırma → alıştırmalar
      { l: 'ch10/diger', secs: ['', 'Ön sayfalama (prepaging)', 'Sayfa boyu', 'TLB erişimi (TLB reach)'] },
      { l: 'ch10/diger', secs: ['Program yapısı', 'G/Ç kilidi (I/O interlock)', 'Bellek sıkıştırma (slayt 10.81 – 10.82)'] },
      { l: 'ch10/diger', secs: ['Kendin çöz'] },

      // Windows ve Solaris → bölüm özeti
      { l: 'ch10/ornekler', secs: ['', 'Windows', 'Solaris'] },
      { l: 'ch10/ornekler', secs: ['Bölümün özeti: sayfa değiştirme algoritmaları'], title: 'Bölüm 10 özeti · algoritmalar' },
      { l: 'ch10/ornekler', secs: ['Bölümün özeti: thrashing\'e karşı', 'Bölümün özeti: formüller'], title: 'Bölüm 10 özeti · thrashing ve formüller' }
    ]
  };
})(window.OSLab = window.OSLab || {});
