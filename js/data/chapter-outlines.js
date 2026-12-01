/*
 * chapter-outlines.js — Bölümlerin giriş sayfası: hocanın PDF'inin ilk sayfasındaki konu listesi
 * (aynı sırayla) ve bölümde öğrenilecek temel kavramlar. Her konu, onu anlatan derslere bağlanır.
 * slide: konu listesinin bulunduğu slayt. note: konunun sitede nasıl karşılandığı.
 */
(function (OSLab) {
  'use strict';

  OSLab.chapterOutlines = {
    ch1: {
      slide: '1.11',
      topics: [
        ['İşletim sistemi ne yapar?', ['nedir']],
        ['Bilgisayar sistem organizasyonu', ['organizasyon', 'kesme', 'io', 'depolama']],
        ['Bilgisayar sistem mimarisi', ['mimari']],
        ['İşletim sistemi yapısı ve operasyonları', ['coklu-program', 'islemler']],
        ['Kaynak, işlem, bellek ve depolama yönetimi', ['bilesenler', 'depolama-yonetimi']],
        ['Koruma ve güvenlik', ['koruma-guvenlik']],
        ['Dağıtık sistemler', ['ortamlar']],
        ['Bilgi işlem ortamları (Computing Environments)', ['ortamlar']],
        ['Ücretsiz ve açık kaynak işletim sistemleri', ['ortamlar']]
      ],
      concepts: ['işletim sistemi', 'çekirdek (kernel)', 'bootstrap', 'kesme ve kesme vektörü', 'trap / exception', 'DMA', 'depolama hiyerarşisi', 'önbellekleme', 'SMP ve NUMA', 'çoklu programlama', 'çoklu görev', 'çift mod ve mod biti', 'zamanlayıcı (timer)', 'sanallaştırma', 'bulut: SaaS, PaaS, IaaS']
    },
    ch2: {
      slide: '2.2',
      topics: [
        ['İşletim sistemi servisleri', ['servisler']],
        ['Kullanıcı ve işletim sistemi arayüzü', ['arayuz']],
        ['Shell programlama (lab dokümanı)', ['shell-temel', 'shell-izin', 'shell-script', 'shell-akis', 'shell-metin', 'shell-pipe', 'shell-awk']],
        ['Sistem çağrıları', ['sistem-cagrisi', 'parametre']],
        ['Sistem servisleri', ['sistem-programlari']],
        ['Bağlayıcılar ve yükleyiciler (Linkers and Loaders)', ['baglayici']],
        ['Uygulamalar neden işletim sistemine özgüdür?', ['abi']],
        ['Tasarım ve uygulama', ['tasarim']],
        ['İşletim sistemi yapısı', ['yapilar']],
        ['Bir işletim sisteminin oluşturulması ve önyüklenmesi', ['boot']],
        ['İşletim sistemi hata ayıklama', ['debug']]
      ],
      concepts: ['CLI, GUI ve kabuk', 'sistem çağrısı', 'API', 'parametre geçişi', 'sistem programları', 'linker ve loader', 'relocation', 'DLL / dinamik bağlama', 'ABI', 'policy ve mechanism', 'monolitik, katmanlı, mikroçekirdek', 'modüler ve hibrit yapı', 'GRUB, BIOS, UEFI', 'core dump ve crash dump', 'strace, perf, BCC', 'chmod ve izinler', 'pipe', 'awk']
    },
    ch3: {
      slide: '3.2',
      topics: [
        ['İşlem kavramı', ['kavram', 'durumlar', 'pcb']],
        ['İşlem planlama (Scheduling)', ['planlama']],
        ['İşlemlerle ilgili işlemler', ['olusturma']],
        ['İşlemler arası iletişim (IPC)', ['ipc']],
        ['Paylaşımlı bellek sistemlerinde IPC', ['paylasilan-bellek']],
        ['Mesaj geçiş sistemlerinde IPC', ['mesaj']],
        ['IPC sistemlerine örnekler', ['ipc-ornek']],
        ['İstemci-sunucu sistemlerinde iletişim', ['istemci-sunucu']]
      ],
      concepts: ['işlem ve program', 'işlem durumları', 'PCB', 'bağlam değişimi', 'hazır ve bekleme kuyrukları', 'fork, exec, wait', 'zombie ve orphan', 'IPC', 'paylaşılan bellek', 'üretici-tüketici', 'yarış durumu', 'mesaj geçişi', 'posta kutusu', 'pipe', 'soket', 'RPC']
    },
    ch4: {
      slide: '4.2',
      topics: [
        ['Overview (genel bakış)', ['kavram']],
        ['Multicore Programming (çok çekirdekli programlama)', ['cok-cekirdek']],
        ['Multithreading Models (modeller)', ['modeller']],
        ['Thread Libraries (kütüphaneler)', ['kutuphaneler']],
        ['Implicit Threading (örtük iş parçacığı)', ['ortuk']],
        ['Threading Issues (sorunlar)', ['sorunlar']],
        ['Operating System Examples (örnekler)', ['os-thread']]
      ],
      concepts: ['iş parçacığı', 'eşzamanlılık ve paralellik', 'veri ve görev paralelliği', 'Amdahl yasası', 'kullanıcı ve çekirdek iş parçacığı', 'çoktan-bire, bire-bir, çoktan-çoğa', 'Pthreads', 'Java Executor', 'iş parçacığı havuzu', 'fork-join', 'OpenMP ve GCD', 'iş parçacığı iptali', 'TLS', 'LWP']
    },
    ch5: {
      slide: '5.2',
      topics: [
        ['Temel kavramlar', ['temel']],
        ['Planlama kriterleri', ['temel']],
        ['Planlama algoritmaları', ['fcfs', 'sjf', 'srtf', 'oncelik', 'rr', 'coklu-kuyruk', 'karsilastirma', 'odev']],
        ['Thread planlama', ['thread-planlama']],
        ['Multiple-processor planlama', ['coklu-islemci']],
        ['Gerçek zamanlı planlama (slaytlarda, listede yok)', ['gercek-zamanli']],
        ['İşletim sistemi örnekleri', ['os-planlama']],
        ['Algoritma değerlendirilmesi', ['degerlendirme']]
      ],
      concepts: ['CPU burst', 'zamanlayıcı ve dağıtıcı', 'kesmeli ve kesmesiz', 'bekleme, turnaround, yanıt süresi', 'FCFS ve konvoy etkisi', 'SJF ve SRTF', 'öncelik, açlık, yaşlandırma', 'Round Robin ve kuantum', 'çok düzeyli kuyruk', 'PCS ve SCS', 'yük dengeleme ve yakınlık', 'Rate Monotonic ve EDF', 'CFS', 'Little formülü']
    },
    ch6: {
      slide: '6.2',
      topics: [
        ['Background (arka plan)', ['kritik-bolum']],
        ['The Critical-Section Problem (kritik bölüm problemi)', ['kritik-bolum']],
        ['Peterson\'s Solution (Peterson çözümü)', ['peterson', 'bellek-bariyeri']],
        ['Hardware Support for Synchronization (donanım desteği)', ['donanim']],
        ['Mutex Locks', ['mutex']],
        ['Semaphores (semaforlar)', ['semafor']],
        ['Monitors (monitörler)', ['monitor']],
        ['Liveness (canlılık)', ['canlilik']],
        ['Evaluation (değerlendirme: slaytlarda içeriği yok)', []]
      ],
      concepts: ['yarış durumu', 'kritik bölüm', 'karşılıklı dışlama, ilerleme, sınırlı bekleme', 'Peterson çözümü', 'bellek bariyeri', 'test_and_set', 'compare_and_swap', 'atomik değişken', 'mutex ve spinlock', 'semafor: wait ve signal', 'monitör', 'koşul değişkeni', 'kilitlenme', 'açlık', 'öncelik tersinmesi ve kalıtımı']
    },
    ch7: {
      slide: '7.2',
      topics: [
        ['Sınırlı tampon problemi (bounded-buffer)', ['sinirli-tampon']],
        ['Okuyucular-yazarlar problemi (readers-writers)', ['okuyucu-yazar']],
        ['Yemek yiyen filozoflar (dining-philosophers)', ['filozoflar']],
        ['Linux ve Windows\'un senkronizasyon araçları', ['cekirdek-sync']],
        ['POSIX ve Java ile senkronizasyon', ['posix-sync', 'java-sync']],
        ['Alternatif yaklaşımlar (slaytlarda, listede yok)', ['alternatif']]
      ],
      concepts: ['sınırlı tampon: mutex, empty, full', 'okuyucu-yazar ve read_count', 'filozoflar ve kilitlenme', 'dispatcher nesnesi', 'atomic_t', 'POSIX mutex ve semafor', 'POSIX koşul değişkeni', 'Java synchronized', 'wait ve notify', 'ReentrantLock', 'işlemsel bellek']
    },
    ch8: {
      slide: '8.2',
      topics: [
        ['Sistem modeli', ['model']],
        ['Kilitlenmelerin karakterizasyonu', ['model', 'graf']],
        ['Kilitlenmeleri ele alma yöntemleri', ['onleme']],
        ['Kilitlenme önleme (prevention)', ['onleme']],
        ['Kilitlenmeden kaçınma (avoidance)', ['kacinma', 'graf-sema', 'banker']],
        ['Kilitlenme tespiti (detection)', ['tespit']],
        ['Kilitlenmeden kurtarma (recovery)', ['kurtarma']]
      ],
      concepts: ['request, use, release', 'dört koşul: karşılıklı dışlama, tut ve bekle, geri alınamazlık, dairesel bekleme', 'kaynak tahsis grafı', 'istek, atama ve talep kenarı', 'döngü ve kilitlenme', 'kaynak sıralaması', 'güvenli durum ve güvenli sıra', 'Banker: Available, Max, Allocation, Need', 'güvenlik algoritması', 'kaynak isteği algoritması', 'bekleme grafı', 'tespit algoritması', 'kurban seçimi ve rollback', 'livelock']
    },
    ch9: {
      slide: '9.2',
      topics: [
        ['Geçmiş bilgiler (background)', ['temel', 'mmu']],
        ['Bitişik bellek tahsisi (contiguous memory allocation)', ['bitisik', 'parcalanma']],
        ['Sayfalama (paging)', ['sayfalama', 'tlb', 'koruma']],
        ['Sayfa tablosunun yapısı', ['hiyerarsik', 'hash-ters']],
        ['Takas (swapping)', ['swapping']],
        ['Örnek: Intel 32 ve 64 bit mimarileri', ['intel-arm']],
        ['Örnek: ARM mimarisi', ['intel-arm']]
      ],
      concepts: ['base ve limit yazmacı', 'adres bağlama: derleme, yükleme, yürütme zamanı', 'mantıksal ve fiziksel adres', 'MMU ve relocation yazmacı', 'dinamik yükleme ve bağlama', 'first-fit, best-fit, worst-fit', 'iç ve dış parçalanma', '%50 kuralı ve sıkıştırma', 'sayfa ve çerçeve', 'sayfa numarası ve ofset', 'PTBR ve TLB', 'etkin erişim süresi', 'valid-invalid biti', 'paylaşılan sayfalar', 'hiyerarşik, hash\'li ve ters sayfa tablosu', 'TSB ve TTE', 'takas ve backing store', 'LDT, GDT, PAE', 'ARM section ve micro TLB']
    },
    ch10: {
      slide: '10.2',
      topics: [
        ['Geçmiş bilgiler (background)', ['temel']],
        ['Talep sayfalama (demand paging)', ['talep', 'performans']],
        ['Yazınca kopyala (copy-on-write)', ['cow']],
        ['Sayfa değiştirme (page replacement)', ['degistirme', 'algoritmalar', 'lru-yaklasik']],
        ['Çerçeve tahsisi (allocation of frames)', ['cerceve']],
        ['Thrashing', ['thrashing']],
        ['Bellek eşlemeli dosyalar (slaytlarda yok)', ['diger']],
        ['Çekirdek belleği ayırma', ['cekirdek-bellek']],
        ['Diğer etkenler', ['diger']],
        ['İşletim sistemi örnekleri', ['ornekler']]
      ],
      concepts: ['sanal bellek ve sanal adres alanı', 'talep sayfalama ve lazy swapper', 'sayfa hatası adımları', 'zero-fill-on-demand', 'talep sayfalamada EAT', 'copy-on-write ve vfork', 'kirli (modify) bit', 'başvuru dizisi', 'FIFO, OPT, LRU', 'Belady anomalisi ve yığın algoritmaları', 'referans biti ve ikinci şans', 'LFU ve MFU', 'eşit, orantılı ve öncelikli tahsis', 'genel ve yerel değiştirme', 'thrashing ve yerellik', 'çalışma kümesi ve PFF', 'buddy ve slab', 'ön sayfalama, sayfa boyu, TLB erişimi', 'G/Ç kilidi']
    }
  };
})(window.OSLab = window.OSLab || {});
