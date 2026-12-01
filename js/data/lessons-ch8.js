/*
 * lessons-ch8.js — Bölüm 8: Kilitlenmeler (ch08_TR.pdf, Silberschatz 10. baskı).
 * Şekiller (kaynak tahsis grafları, Banker ve tespit adımları) diagrams-mem.js'tedir.
 * "Kendin çöz" alıştırmaları slayttakinden farklı sayılarla yazıldı; cevapları elle hesaplandı.
 */
(function (OSLab) {
  'use strict';

  OSLab.lessons = OSLab.lessons || { chapters: [] };

  OSLab.lessons.chapters.push({
    id: 'ch8',
    num: 8,
    title: 'Kilitlenmeler',
    en: 'Deadlocks',
    source: 'ch08_TR.pdf',
    objectives: [
      'Kilitlenmenin ortaya çıkması için gereken dört koşulu saymak',
      'Kaynak tahsis grafında kilitlenme olup olmadığını söylemek',
      'Önleme, kaçınma ve tespit yaklaşımlarını ayırt etmek',
      'Banker algoritmasıyla güvenli sıra bulmak ve bir isteğin karşılanıp karşılanamayacağına karar vermek',
      'Tespit algoritmasını uygulamak ve kilitlenmeden kurtarma yollarını açıklamak'
    ],
    lessons: [
      {
        id: 'model',
        title: 'Sistem Modeli ve Kilitlenmenin Dört Koşulu',
        en: 'System Model, Deadlock Characterization',
        slides: '8.3 – 8.4',
        minutes: 6,
        blocks: [
          { t: 'p', html: 'Sistem çeşitli <b>kaynak tiplerinden</b> oluşur: R<sub>1</sub>, R<sub>2</sub>, …, R<sub>m</sub> (CPU zamanı, bellek, G/Ç aygıtları…). Her R<sub>i</sub> tipinin W<sub>i</sub> tane <b>örneği (instance)</b> vardır; ör. 2 yazıcı = yazıcı tipinin 2 örneği.' },
          { t: 'p', html: 'Her işlem bir kaynağı şu sırayla kullanır: <b>request</b> (iste) → <b>use</b> (kullan) → <b>release</b> (bırak).' },
          { t: 'h', text: 'Dört gerekli koşul' },
          { t: 'p', html: 'Kilitlenme ancak aşağıdaki dört koşul <b>aynı anda</b> sağlanırsa ortaya çıkabilir:' },
          { t: 'table', head: ['Koşul', 'Anlamı'], rows: [
            ['<b>Mutual exclusion</b><br>Karşılıklı dışlama', 'Kaynağı bir seferde yalnızca bir işlem kullanabilir.'],
            ['<b>Hold and wait</b><br>Tut ve bekle', 'En az bir kaynak tutan işlem, başkalarının tuttuğu ek bir kaynağı bekler.'],
            ['<b>No preemption</b><br>Geri alınamazlık', 'Kaynak elinden zorla alınamaz; tutan işlem onu yalnızca gönüllü bırakır.'],
            ['<b>Circular wait</b><br>Dairesel bekleme', '{P<sub>0</sub>, …, P<sub>n</sub>} kümesinde P<sub>0</sub> P<sub>1</sub>\'in tuttuğunu, P<sub>1</sub> P<sub>2</sub>\'ninkini, …, P<sub>n</sub> de P<sub>0</sub>\'ın tuttuğunu bekler.']
          ] },
          { t: 'note', kind: 'exam', html: 'Dört koşul <b>gereklidir</b>: biri bile yoksa kilitlenme olamaz. Önleme yöntemlerinin hepsi bunlardan birini bozmaya dayanır. Koşullar birbirinden bağımsız da değildir: dairesel bekleme, tut ve bekle koşulunu zaten içerir. Bölüm 6\'daki S ve Q semaforu örneği dört koşulu birden sağlar.' },
          { t: 'note', kind: 'extra', html: '<b>Livelock</b> (kitap 8.3.1): iş parçacıkları bloklanmaz, sürekli bir şey dener, ama denemeleri hep başarısız olduğu için <b>yine ilerleyemez</b>. Örnek: koridorda karşılaşan iki kişinin aynı anda hep aynı tarafa çekilmesi. Kilitlenmede herkes bekler; livelock\'ta herkes hareket eder ama sonuç alamaz. Çözümü genelde yeniden denemeyi <b>rastgele bir süre</b> sonra yapmaktır.' }
        ],
        checks: [
          { q: 'Kilitlenme için gereken dört koşul nedir?', a: 'Karşılıklı dışlama, tut ve bekle, geri alınamazlık (no preemption), dairesel bekleme. Dördü aynı anda sağlanmalıdır.' },
          { q: 'Bir işlem bir kaynağı hangi sırayla kullanır?', a: 'Request (iste), use (kullan), release (bırak).' },
          { q: 'Bölüm 7\'deki beş filozof önce sol çubuğu alırsa dört koşul nasıl sağlanır? Son filozof önce sağ çubuğu alırsa hangi koşul bozulur?', a: 'Çubuğu bir kişi kullanır (karşılıklı dışlama); herkes sol çubuğu tutup sağı bekler (tut ve bekle); çubuk elinden alınamaz (geri alınamazlık); F0 F1\'i, …, F4 F0\'ı bekler (dairesel bekleme). Son filozof ters sırayla alırsa <b>dairesel bekleme</b> bozulur. Bu, kaynaklara sıra numarası verme fikrinin aynısıdır.' },
          { q: 'Kilitlenme ile livelock arasındaki fark nedir?', a: 'Kilitlenmede işlemler bloklanıp birbirini bekler. Livelock\'ta bloklanmazlar, sürekli dener ama denemeleri başarısız olduğu için yine ilerleyemezler.' }
        ]
      },
      {
        id: 'graf',
        title: 'Kaynak Tahsis Grafı',
        en: 'Resource-Allocation Graph',
        slides: '8.5 – 8.9',
        minutes: 7,
        blocks: [
          { t: 'p', html: 'Graf bir düğüm kümesi V ve kenar kümesi E\'den oluşur. Düğümler iki türlüdür: <b>işlemler</b> (daire) ve <b>kaynak tipleri</b> (dikdörtgen; içindeki noktalar örnek sayısı).' },
          { t: 'compare', cols: [
            { title: 'İstek kenarı (request edge)', items: ['P<sub>i</sub> → R<sub>j</sub>', 'İşlem kaynağı istiyor, bekliyor'] },
            { title: 'Atama kenarı (assignment edge)', items: ['R<sub>j</sub> → P<sub>i</sub>', 'Kaynağın bir örneği işleme verilmiş'] }
          ] },
          { t: 'p', html: 'Slayt 8.6\'daki örnek: R1\'in 1, R2\'nin 2, R3\'ün 1, R4\'ün 3 örneği var. T1 bir R2 tutar ve R1 bekler; T2 bir R1 ve bir R2 tutar, R3 bekler; T3 bir R3 tutar. Sekmeler slayt 8.6, 8.7 ve 8.8\'in şekilleridir:' },
          { t: 'dg', id: 'rag' },
          { t: 'h', text: 'Temel kurallar' },
          { t: 'list', items: [
            'Grafta <b>döngü (cycle) yoksa</b> → kilitlenme <b>yoktur</b>.',
            'Döngü varsa ve <b>döngüdeki</b> her kaynak tipinin <b>tek örneği</b> varsa → kilitlenme <b>vardır</b>.',
            'Döngü varsa ama kaynak tiplerinin <b>birkaç örneği</b> varsa → kilitlenme <b>olabilir</b> (olasılık vardır).'
          ] },
          { t: 'note', kind: 'exam', html: 'Sınavda graf verilip "kilitlenme var mı?" diye sorulur. Döngü bulmak yetmez: döngüdeki bir kaynağın fazladan örneği, döngü dışındaki ve <b>hiçbir şey beklemeyen</b> (bitebilen) bir işlemdeyse, o işlem bitip bırakınca döngü çözülür (slayt 8.8\'deki T4 ve T2). Fazladan örneği tutan işlem de bir şey bekliyorsa ona da aynı soruyu sor.' },
          { t: 'h', text: 'Kendin çöz' },
          { t: 'solve', title: 'Graf · kilitlenme var mı?', q: 'R1\'in 2, R2\'nin 1 örneği var. P1 bir R1 tutup R2\'yi bekliyor. P2 R2\'yi tutup R1\'i bekliyor. P3 bir R1 tutuyor ve hiçbir şey beklemiyor. Grafı kafanda çiz: döngü var mı, kilitlenme var mı?', a: 'Döngü var: <b>P1 → R2 → P2 → R1 → P1</b>. Ama R1\'in ikinci örneği P3\'te ve P3 hiçbir şey beklemiyor. P3 bitip R1\'i bırakınca P2 onu alır, biter, R2\'yi bırakır; sonra P1 de biter. <b>Kilitlenme yok.</b> P3 de R2\'yi bekliyor olsaydı kimse ilerleyemez ve kilitlenme olurdu.' }
        ],
        checks: [
          { q: 'İstek kenarı ve atama kenarı hangi yöndedir?', a: 'İstek kenarı işlemden kaynağa (Pi → Rj), atama kenarı kaynaktan işleme (Rj → Pi).' },
          { q: 'Grafta döngü varsa kilitlenme kesin midir?', a: 'Hayır. Döngüdeki kaynak tiplerinin tek örneği varsa kesindir. Birden çok örnek varsa yalnızca kilitlenme olasılığı vardır.' },
          { q: 'Slayt 8.8\'deki grafta döngü olduğu hâlde neden kilitlenme yok?', a: 'T4 bir R2 örneğini, T2 bir R1 örneğini tutuyor ve hiçbir şey beklemiyor. Bitip bıraktıklarında T1 veya T3 bekledikleri örneği alır ve döngü çözülür.' }
        ]
      },
      {
        id: 'onleme',
        title: 'Ele Alma Yöntemleri ve Kilitlenme Önleme',
        en: 'Methods for Handling Deadlocks, Deadlock Prevention',
        slides: '8.10 – 8.13',
        minutes: 7,
        blocks: [
          { t: 'h', text: 'Ele alma yaklaşımları' },
          { t: 'table', head: ['Yaklaşım', 'Fikir'], rows: [
            ['<b>Hiç girmemek</b>: önleme (prevention)', 'Dört koşuldan birinin hiç oluşmamasını garanti et.'],
            ['<b>Hiç girmemek</b>: kaçınma (avoidance)', 'Ön bilgiyle her isteği denetle; sistemi güvensiz duruma sokacak isteği beklet.'],
            ['<b>Girip kurtarmak</b>: tespit ve kurtarma', 'Kilitlenmeye izin ver, sonra tespit edip kurtar.'],
            ['<b>Görmezden gelmek</b>', 'Kilitlenme hiç olmuyormuş gibi davran. Linux ve Windows dahil çoğu işletim sistemi bunu yapar; sorunu uygulama geliştiricisi çözer.']
          ] },
          { t: 'h', text: 'Önleme: koşulları tek tek boz' },
          { t: 'table', head: ['Koşul', 'Nasıl bozulur', 'Sorun'], rows: [
            ['Mutual exclusion', 'Paylaşılabilir kaynaklar (salt okunur dosya) için gerekmez.', 'Paylaşılamayan kaynaklar için kaldırılamaz.'],
            ['Hold and wait', 'İşlem istek yaparken başka kaynak tutmamalı: ya tüm kaynaklarını <b>başlamadan önce</b> ister, ya da ancak <b>hiç kaynağı yokken</b> isteyebilir.', 'Kaynak kullanımı düşük; <b>açlık</b> olabilir.'],
            ['No preemption', 'Kaynak tutan işlem hemen alamayacağı bir kaynak isterse, <b>tuttuğu tüm kaynaklar bırakılır</b> ve beklediği listeye eklenir. Eski ve yeni kaynaklarının hepsini geri alabildiğinde yeniden başlar. (Kitapta ikinci biçim: istenen kaynak, kendisi de bekleyen başka bir işlemdeyse ondan alınıp verilir.)', 'Yalnızca durumu kaydedilip geri yüklenebilen kaynaklarda işe yarar (CPU yazmaçları, veritabanı işlemleri). Mutex ve semafor gibi kilitlere uygulanamaz.'],
            ['Circular wait', 'Tüm kaynak tiplerine bir <b>sıra numarası</b> ver; her işlem kaynakları <b>artan sırada</b> istesin.', 'En yaygın kullanılan yöntemdir. Ama kilitler dinamik alınıyorsa sırayı korumak zordur: ör. iki hesap arasında para transferinde kilitlerin sırası çağırana göre değişir.']
          ] },
          { t: 'note', kind: 'warn', html: 'Slayt 8.11, hold and wait için "işlem kendisine tahsis edilmediğinde" diyor; doğrusu işlemin <b>hiç kaynağı yokken</b> isteyebilmesidir. Slayt 8.12, preempted resources ifadesini "öncelikli kaynaklar" diye çevirmiş; doğrusu <b>elinden alınan (geri alınan) kaynaklar</b>. Burada öncelik (priority) ile bir ilgisi yoktur.' },
          { t: 'h', text: 'Dairesel bekleme: kilit sırası' },
          { t: 'codex', title: 'Slayt 8.13: first_mutex = 1, second_mutex = 5', rows: [
            ['/* thread_one */\npthread_mutex_lock(&first_mutex);\npthread_mutex_lock(&second_mutex);', 'Önce 1, sonra 5: artan sıra, kurala uygun.'],
            ['/* thread_two: YAZILAMAZ */\npthread_mutex_lock(&second_mutex);\npthread_mutex_lock(&first_mutex);', 'Önce 5, sonra 1: azalan sıra. thread_one first\'i, thread_two second\'ı alırsa ikisi de diğerini bekler. Kural bu kodu yasaklar.']
          ] },
          { t: 'p', html: 'Herkes kaynakları artan sırada isterse döngü kurulamaz: döngüdeki her işlem kendi tuttuğundan <b>büyük</b> numaralı kaynağı bekler, döngünün başa dönmesi için bir yerde küçük numaralı kaynağın beklenmesi gerekir. Bölüm 7\'deki sınırlı tamponda "önce sayan semafor, sonra mutex" kuralı da aynı türden bir sıralamadır.' }
        ],
        checks: [
          { q: 'Kilitlenmeyle başa çıkmanın yolları nelerdir?', a: 'Önleme veya kaçınma ile kilitlenmeye hiç girmemek; girmesine izin verip tespit etmek ve kurtarmak; görmezden gelmek (çoğu işletim sistemi).' },
          { q: 'Her işlem tüm kaynaklarını çalışmaya başlamadan önce istiyor. Bu hangi koşulu bozar? Yöntem önleme mi, kaçınma mı?', a: '<b>Tut ve bekle</b> koşulunu bozar: işlem çalışırken hiç yeni istek yapmaz. Yöntem <b>önlemedir</b>; koşul kalıcı olarak bozulur, istekler o anki duruma göre değerlendirilmez.' },
          { q: 'Dairesel bekleme nasıl önlenir?', a: 'Kaynak tiplerine sıra numarası verilir ve her işlem kaynakları artan numara sırasıyla ister.' },
          { q: 'No preemption koşulunu bozmak neden mutex için işe yaramaz?', a: 'Mutex\'i elinden alınan iş parçacığı kritik bölümün ortasında kalır; durumu kaydedilip geri yüklenemez. Bu yöntem yalnızca CPU yazmaçları gibi durumu saklanabilen kaynaklarda işe yarar.' }
        ]
      },
      {
        id: 'kacinma',
        title: 'Kilitlenmeden Kaçınma ve Güvenli Durum',
        en: 'Deadlock Avoidance, Safe State',
        slides: '8.14 – 8.18',
        minutes: 6,
        blocks: [
          { t: 'p', html: 'Kaçınma sistemin <b>ek ön bilgiye</b> sahip olmasını ister. En basit model: her işlem her kaynak tipinden en çok kaç tane isteyebileceğini (<b>maksimum talep</b>) baştan bildirir. Algoritma kaynak tahsis durumunu (mevcut, tahsis edilmiş ve maksimum talepler) dinamik olarak inceler ve dairesel beklemenin hiç oluşamayacağından emin olur.' },
          { t: 'note', kind: 'warn', html: 'Slayt 8.14 bu algoritmayı "kilitlenme <b>önleme</b> algoritması" diye yazıyor; doğrusu <b>kaçınma (avoidance)</b> algoritmasıdır. Önleme koşulları kalıcı olarak bozar, kaçınma her isteği o anki duruma göre değerlendirir.' },
          { t: 'h', text: 'Güvenli durum' },
          { t: 'p', html: 'Bir işlem <b>boşta olan</b> bir kaynağı istediğinde sistem, onu hemen vermenin sistemi güvenli durumda bırakıp bırakmayacağına karar verir. Bu yüzden kaynak boşta olsa bile işlem <b>bekleyebilir</b>: kaçınmanın bedeli düşük kaynak kullanımıdır.' },
          { t: 'def', term: 'Güvenli durum', en: 'Safe state', html: 'Tüm işlemler için öyle bir <b>&lt;P<sub>1</sub>, P<sub>2</sub>, …, P<sub>n</sub>&gt; sırası</b> vardır ki her P<sub>i</sub>\'nin hâlâ isteyebileceği kaynaklar, <b>şu an boşta olanlar + kendinden önceki tüm P<sub>j</sub>\'lerin (j &lt; i) tuttukları</b> ile karşılanabilir.' },
          { t: 'list', items: [
            'P<sub>i</sub>\'nin ihtiyacı hemen karşılanamıyorsa, önceki P<sub>j</sub>\'lerin hepsi bitene kadar bekler.',
            'P<sub>j</sub>\'ler bitince P<sub>i</sub> kaynaklarını alır, çalışır, kaynakları iade eder ve sonlanır.',
            'P<sub>i</sub> bitince P<sub>i+1</sub> kaynaklarını alır ve bu böyle sürer.'
          ] },
          { t: 'note', kind: 'warn', html: 'Slayt 8.15\'te tanımın yarısı çeviride düşmüş, ortada yalnızca "j&lt;i" kalmış. Eksik kısım yukarıdaki tanımda kalın yazılı: <b>boştaki kaynaklar + önceki P<sub>j</sub>\'lerin tuttukları</b>.' },
          { t: 'dg', id: 'safezone' },
          { t: 'note', kind: 'exam', html: 'Güvenli → kilitlenme <b>yok</b>. Güvensiz → kilitlenme <b>olabilir</b> (kesin değil: işlemler maksimumlarını hiç istemeyebilir). Kilitlenme durumları güvensiz durumların <b>alt kümesidir</b>. Kaçınma, sistemin <b>hiç güvensiz duruma girmemesini</b> sağlar.' },
          { t: 'h', text: 'Hangi algoritma?' },
          { t: 'compare', cols: [
            { title: 'Her kaynak tipinin tek örneği', items: ['Kaynak tahsis grafı şeması (sonraki ders)'] },
            { title: 'Birden çok örnek', items: ['<b>Banker algoritması</b>'] }
          ] }
        ],
        checks: [
          { q: 'Güvenli durum nedir?', a: 'Her işlemin kalan ihtiyacının boştaki kaynaklar ile kendinden önceki işlemlerin tuttuklarıyla karşılanabildiği bir işlem sırasının bulunduğu durum.' },
          { q: 'Güvenli durumdaki bir sistem kilitlenmiş olabilir mi? Güvensiz durumdaki bir sistem kilitlenmemiş olabilir mi?', a: 'Birincisi <b>hayır</b>: güvenli durumda kilitlenme olamaz. İkincisi <b>evet</b>: güvensiz durum kilitlenme olasılığıdır; işlemler maksimum taleplerini istemezse kilitlenme hiç olmayabilir.' },
          { q: 'Kaçınmada boşta olan bir kaynak neden verilmeyebilir?', a: 'Vermek sistemi güvensiz duruma sokuyorsa istek bekletilir. Bu yüzden kaçınmada kaynak kullanımı düşer.' }
        ]
      },
      {
        id: 'graf-sema',
        title: 'Kaçınma: Kaynak Tahsis Grafı Şeması',
        en: 'Resource-Allocation-Graph Algorithm',
        slides: '8.18 – 8.21',
        minutes: 4,
        blocks: [
          { t: 'p', html: 'Her kaynak tipinin <b>tek örneği</b> varken kaçınma, kaynak tahsis grafına yeni bir kenar türü eklenerek yapılır:' },
          { t: 'list', items: [
            '<b>Talep kenarı (claim edge)</b> P<sub>i</sub> → R<sub>j</sub>: P<sub>i</sub> ileride R<sub>j</sub>\'yi isteyebilir. <b>Kesikli çizgiyle</b> gösterilir.',
            'İşlem kaynağı isteyince talep kenarı <b>istek kenarına</b> dönüşür.',
            'Kaynak işleme verilince istek kenarı <b>atama kenarına</b> dönüşür.',
            'İşlem kaynağı bırakınca atama kenarı yeniden <b>talep kenarına</b> döner.',
            'Tüm talepler sistemde <b>önceden</b> bildirilmelidir.'
          ] },
          { t: 'note', kind: 'warn', html: 'Slayt 8.19\'daki "uç isteğine dönüşür" ifadesi <b>istek kenarına (request edge)</b> dönüşür demektir; "edge" kelimesi "uç" diye çevrilmiş.' },
          { t: 'p', html: 'Bir istek ancak istek kenarını atama kenarına çevirmek grafta (talep kenarları dahil) <b>döngü oluşturmuyorsa</b> karşılanır. Döngü araması O(n²) sürer (n: işlem sayısı).' },
          { t: 'dg', id: 'rag-avoid' }
        ],
        checks: [
          { q: 'Talep kenarı istek kenarından nasıl ayrılır?', a: 'Talep kenarı işlemin ileride isteyebileceğini gösterir ve kesikli çizilir. İşlem gerçekten isteyince istek kenarına dönüşür.' },
          { q: 'Slayt 8.21\'de R2 boşta olduğu hâlde neden T2\'ye verilmez?', a: 'Verilirse T1\'in talep kenarıyla birlikte T1 ⇢ R2 → T2 → R1 → T1 döngüsü oluşur; durum güvensiz olur. T1 R2\'yi isterse kilitlenme çıkar.' },
          { q: 'Tek örnekli ve çok örnekli kaynaklarda hangi kaçınma algoritması kullanılır?', a: 'Tek örnekte kaynak tahsis grafı (talep kenarlarıyla), çok örnekte Banker algoritması.' }
        ]
      },
      {
        id: 'banker',
        title: 'Banker Algoritması',
        en: 'Banker\'s Algorithm',
        slides: '8.22 – 8.28',
        minutes: 12,
        blocks: [
          { t: 'p', html: 'Kaynak tiplerinin <b>birden çok örneği</b> varken kullanılır. Her işlem maksimum kullanımını <b>önceden</b> bildirir. İstekte bulunan işlem beklemek zorunda kalabilir. Tüm kaynaklarını alan işlem onları <b>sınırlı sürede</b> iade etmelidir.' },
          { t: 'h', text: 'Veri yapıları (n işlem, m kaynak tipi)' },
          { t: 'table', head: ['Yapı', 'Boyut', 'Anlamı'], rows: [
            ['<b>Available</b>', 'm', 'Available[j] = k: R<sub>j</sub>\'den k örnek boşta.'],
            ['<b>Max</b>', 'n × m', 'Max[i,j] = k: P<sub>i</sub> R<sub>j</sub>\'den en çok k örnek isteyebilir.'],
            ['<b>Allocation</b>', 'n × m', 'Allocation[i,j] = k: P<sub>i</sub> şu an R<sub>j</sub>\'nin k örneğini tutuyor.'],
            ['<b>Need</b>', 'n × m', 'Need[i,j] = k: P<sub>i</sub>\'nin işini bitirmek için R<sub>j</sub>\'den k örneğe daha ihtiyacı var.']
          ] },
          { t: 'note', kind: 'exam', html: '<b>Need = Max − Allocation</b>. Sınavda Need matrisini hesaplamak her zaman ilk adımdır. Available verilmemişse: <b>toplam örnek − Allocation sütun toplamı</b>.' },
          { t: 'h', text: 'Güvenlik algoritması (safety)' },
          { t: 'list', ordered: true, items: [
            '<b>Work = Available</b>, tüm i için <b>Finish[i] = false</b>.',
            'Finish[i] == false <b>ve</b> Need<sub>i</sub> ≤ Work olan bir i bul. Yoksa 4. adıma git.',
            '<b>Work = Work + Allocation<sub>i</sub></b> (P<sub>i</sub> biter ve tuttuklarını bırakır), Finish[i] = true. 2. adıma dön.',
            'Tüm i için Finish[i] == true ise sistem <b>güvenlidir</b>.'
          ] },
          { t: 'p', html: 'Need<sub>i</sub> ≤ Work, <b>her kaynak tipi için ayrı ayrı</b> küçük-eşit demektir: (1,2,2) ≤ (3,3,2) doğru, (7,4,3) ≤ (3,3,2) yanlış. Aynı anda birden çok işlem uygunsa hangisinin seçildiği sonucu değiştirmez; <b>güvenli sıra tek değildir</b>.' },
          { t: 'note', kind: 'extra', html: 'Kitaba göre güvenlik algoritması <b>O(m × n²)</b> işlem gerektirir: her turda n işlemin m kaynağı karşılaştırılır ve en çok n tur yapılır.' },
          { t: 'h', text: 'Kaynak isteği algoritması (P<sub>i</sub> için)' },
          { t: 'list', ordered: true, items: [
            'Request<sub>i</sub> ≤ Need<sub>i</sub> mi? Değilse <b>hata</b>: işlem bildirdiği maksimumu aştı.',
            'Request<sub>i</sub> ≤ Available mı? Değilse P<sub>i</sub> <b>bekler</b>: kaynak yok.',
            'Kaynakları <b>veriyormuş gibi</b> yap: Available −= Request<sub>i</sub>, Allocation<sub>i</sub> += Request<sub>i</sub>, Need<sub>i</sub> −= Request<sub>i</sub>. Güvenlik algoritmasını çalıştır: güvenliyse kaynaklar verilir; güvensizse P<sub>i</sub> bekler ve eski durum geri yüklenir.'
          ] },
          { t: 'h', text: 'Örnek (slayt 8.26 – 8.27)' },
          { t: 'p', html: 'P0–P4 işlemleri; A (10 örnek), B (5), C (7). T<sub>0</sub> anındaki durum ve Need hesabı, ardından güvenli sıranın aranması:' },
          { t: 'dg', id: 'banker' },
          { t: 'h', text: 'İstek örnekleri (slayt 8.28)' },
          { t: 'p', html: 'P1 (1,0,2) ister. Request ≤ Need (1,2,2) ve Request ≤ Available (3,3,2). Veriyormuş gibi yapınca Available = (2,3,0) olur; güvenlik algoritması yeniden çalıştırılır:' },
          { t: 'dg', id: 'banker-req' },
          { t: 'solve', title: 'Slayt 8.28 · soru 1', q: 'P1\'in isteği verildikten sonra (Available = 2,3,0) P4 (3,3,0) isterse karşılanabilir mi?', a: 'Request ≤ Need (4,3,1) doğru, ama Request ≤ Available <b>yanlış</b>: B için 3 ≤ 3 olsa da A için 3 &gt; 2. Kaynak yok, <b>P4 bekler</b>. Güvenlik algoritmasına gerek kalmaz.' },
          { t: 'solve', title: 'Slayt 8.28 · soru 2', q: 'Aynı durumda P0 (0,2,0) isterse karşılanabilir mi?', a: 'Request ≤ Need (7,4,3) ve Request ≤ Available (2,3,0) doğru. Veriyormuş gibi yapınca Available = <b>(2,1,0)</b>. Güvenlik algoritması: P0 (7,2,3), P1 (0,2,0), P2 (6,0,0), P3 (0,1,1), P4 (4,3,1) ihtiyaçlarının <b>hiçbiri</b> (2,1,0) ile karşılanamaz (P1 için B: 2 &gt; 1, P3 için C: 1 &gt; 0). Durum <b>güvensiz</b>: istek reddedilir, P0 bekler, eski durum geri yüklenir.' },
          { t: 'h', text: 'Kendin çöz' },
          { t: 'solve', title: 'Banker · yeni sayılarla', q: 'İki kaynak tipi: A (6 örnek), B (4 örnek). Allocation: P0 (1,1), P1 (2,1), P2 (1,0). Max: P0 (3,2), P1 (4,3), P2 (2,1). (a) Available ve Need nedir? (b) Sistem güvenli mi, güvenliyse bir güvenli sıra yaz. (c) P0 (1,1) isterse verilir mi?', a: '(a) Available = (6,4) − (4,2) = <b>(2,2)</b>. Need: P0 (2,1), P1 (2,2), P2 (1,1). (b) Work (2,2): P0 (2,1) ✓ → Work (3,3); P1 (2,2) ✓ → (5,4); P2 (1,1) ✓ → (6,4). <b>Güvenli</b>, sıra &lt;P0, P1, P2&gt; (başka sıralar da olur). (c) Request (1,1) ≤ Need (2,1) ve ≤ Available (2,2). Veriyormuş gibi: Available (1,1), P0 Allocation (2,2), Need (1,0). Work (1,1): P0 (1,0) ✓ → (3,3); P1 (2,2) ✓ → (5,4); P2 ✓ → (6,4). Güvenli: <b>istek verilir</b>.' }
        ],
        checks: [
          { q: 'Need matrisi nasıl hesaplanır?', a: 'Need = Max − Allocation.' },
          { q: 'Request > Need ile Request > Available arasındaki fark nedir?', a: 'Request > Need bir <b>hatadır</b>: işlem bildirdiği maksimumu aşıyor. Request > Available ise yalnızca kaynak yok demektir; işlem <b>bekler</b>.' },
          { q: 'Güvenlik algoritmasında bir işlem seçildiğinde Work nasıl güncellenir?', a: 'Work = Work + Allocation_i: işlem biter ve tuttuğu kaynakları bırakır. Finish[i] = true yapılır.' },
          { q: 'Güvenli sıra tek midir?', a: 'Hayır. Bir adımda birden çok işlem uygunsa herhangi biri seçilebilir. Örnekte P4\'ten sonra P0 da P2 de seçilebilir.' },
          { q: 'Örnekte T0 anındaki güvenli sıra nedir?', a: '<P1, P3, P4, P2, P0> (slaytın sırası).' }
        ]
      },
      {
        id: 'tespit',
        title: 'Kilitlenme Tespiti',
        en: 'Deadlock Detection',
        slides: '8.29 – 8.37',
        minutes: 10,
        blocks: [
          { t: 'p', html: 'Sistemin kilitlenmeye girmesine izin verilir; gerekenler bir <b>tespit algoritması</b> ve bir <b>kurtarma şemasıdır</b>.' },
          { t: 'h', text: 'Her kaynak tipinin tek örneği: bekleme grafı' },
          { t: 'list', items: [
            '<b>Bekleme grafı (wait-for graph)</b> tutulur: düğümler yalnızca işlemlerdir.',
            'P<sub>i</sub> → P<sub>j</sub>: P<sub>i</sub>, P<sub>j</sub>\'nin tuttuğu bir kaynağı bekliyor. Kaynak tahsis grafındaki kaynak düğümleri kaldırılıp kenarlar birleştirilerek elde edilir.',
            'Grafta döngü arayan bir algoritma <b>periyodik</b> çalıştırılır. Döngü varsa kilitlenme vardır.',
            'Döngü arama algoritmasının karmaşıklığı <b>O(n²)</b> (n: düğüm sayısı).'
          ] },
          { t: 'dg', id: 'waitfor' },
          { t: 'h', text: 'Birden çok örnek: tespit algoritması' },
          { t: 'p', html: 'Veri yapıları Banker\'a benzer: <b>Available</b> (m), <b>Allocation</b> (n × m) ve <b>Request</b> (n × m; Request[i][j] = k: P<sub>i</sub> R<sub>j</sub>\'den k örnek daha istiyor). <b>Max ve Need yoktur</b>: tespit geleceği değil, şu anki istekleri inceler.' },
          { t: 'list', ordered: true, items: [
            'Work = Available. Allocation<sub>i</sub> ≠ 0 ise Finish[i] = false, değilse <b>true</b> (hiçbir şey tutmayan işlem kilitlenmeye katılamaz).',
            'Finish[i] == false <b>ve</b> Request<sub>i</sub> ≤ Work olan bir i bul. Yoksa 4. adıma git.',
            'Work = Work + Allocation<sub>i</sub>, Finish[i] = true. 2. adıma dön.',
            'Bir i için Finish[i] == false ise sistem <b>kilitlenmiştir</b> ve o P<sub>i</sub> kilitlenmiş işlemdir.'
          ] },
          { t: 'p', html: 'Algoritma <b>O(m × n²)</b> işlem gerektirir.' },
          { t: 'note', kind: 'exam', html: 'Banker\'ın güvenlik algoritmasıyla aynı iskelet, iki fark: <b>Need yerine Request</b> kullanılır ve sonuç "güvenli mi?" değil, <b>"kimler kilitlenmiş?"</b> sorusunun cevabıdır.' },
          { t: 'h', text: 'Örnek (slayt 8.35 – 8.36)' },
          { t: 'p', html: 'P0–P4; A (7 örnek), B (2), C (6). Available = (0,0,0). Önce T<sub>0</sub> anı, sonra P2\'nin C\'den bir örnek daha istediği durum:' },
          { t: 'dg', id: 'detect' },
          { t: 'h', text: 'Tespit ne zaman çalıştırılmalı?' },
          { t: 'list', items: [
            'Kilitlenme <b>ne sıklıkla</b> oluşabilir?',
            'Kaç işlemin <b>geri alınması</b> gerekecek? Her ayrık döngü için en az bir işlem.',
            'Algoritma keyfi zamanlarda çalıştırılırsa grafta birçok döngü birikmiş olabilir; o zaman kilitlenen işlemlerden hangisinin kilitlenmeye <b>"neden olduğu"</b> söylenemez.'
          ] },
          { t: 'note', kind: 'extra', html: 'Kitabın uç örnekleri: her istek hemen karşılanamadığında çalıştırmak (pahalı ama nedeni bulur) ya da belirli aralıklarla, ör. saatte bir veya CPU kullanımı %40\'ın altına düşünce çalıştırmak.' },
          { t: 'h', text: 'Kendin çöz' },
          { t: 'solve', title: 'Tespit · kim kilitlenmiş?', q: 'İki kaynak tipi: A (3 örnek), B (2 örnek). Available = (0,0). Allocation: P0 (1,1), P1 (1,0), P2 (1,1). Request: P0 (1,1), P1 (0,0), P2 (1,1). Kilitlenme var mı, varsa kimler? P1\'in isteği (1,0) olsaydı ne değişirdi?', a: 'Work (0,0): yalnızca P1\'in isteği (0,0) karşılanır → P1 biter, Work = <b>(1,0)</b>. P0 (1,1) ve P2 (1,1) için B: 1 &gt; 0, ikisi de ilerleyemez. <b>P0 ve P2 kilitlenmiştir</b>, P1 değildir. P1\'in isteği (1,0) olsaydı Work (0,0) ile hiçbir istek karşılanamazdı: <b>üçü de kilitlenmiş</b> olurdu.' }
        ],
        checks: [
          { q: 'Bekleme grafında Pi → Pj ne demektir?', a: 'Pi, Pj\'nin tuttuğu bir kaynağı bekliyor.' },
          { q: 'Tespit algoritması Banker güvenlik algoritmasından nasıl ayrılır?', a: 'Need yerine o anki Request kullanılır; Max yoktur. Allocation\'ı sıfır olan işlem baştan Finish = true sayılır. Sonunda Finish = false kalanlar kilitlenmiştir.' },
          { q: 'Örnekte P2 C\'den bir örnek daha isteyince ne olur?', a: 'Yalnızca P0 bitebilir, Work = (0,1,0) olur ve kalan isteklerin hiçbiri karşılanamaz. P1, P2, P3 ve P4 kilitlenmiştir.' },
          { q: 'Tespit algoritmalarının karmaşıklığı nedir?', a: 'Bekleme grafında döngü arama O(n²), çok örnekli tespit algoritması O(m × n²).' }
        ]
      },
      {
        id: 'kurtarma',
        title: 'Kilitlenmeden Kurtarma',
        en: 'Recovery from Deadlock',
        slides: '8.38 – 8.39',
        minutes: 5,
        blocks: [
          { t: 'h', text: 'İşlem sonlandırma' },
          { t: 'compare', cols: [
            { title: 'Hepsini sonlandır', items: ['Kilitlenmiş tüm işlemler iptal edilir', 'Kesin ama pahalı: yapılan iş kaybolur'] },
            { title: 'Birer birer sonlandır', items: ['Döngü kalkana kadar her seferinde bir işlem iptal edilir', 'Her iptalden sonra tespit algoritması yeniden çalışır'] }
          ] },
          { t: 'p', html: 'Hangi işlem önce iptal edilmeli? Maliyeti en az olan. Ölçütler:' },
          { t: 'list', items: [
            'İşlemin <b>önceliği</b>',
            'Ne kadar süredir çalıştığı ve bitmesine ne kadar kaldığı',
            'Kullandığı kaynaklar ve bitmek için daha ne kadar kaynak gerektiği',
            'Kaç işlemin sonlandırılması gerekeceği',
            'İşlem <b>etkileşimli mi, toplu (batch) mı</b>?'
          ] },
          { t: 'h', text: 'Kaynak geri alma (resource preemption)' },
          { t: 'table', head: ['Konu', 'Açıklama'], rows: [
            ['<b>Kurban seçimi</b> (selecting a victim)', 'Maliyeti en aza indirecek işlem ve kaynaklar seçilir.'],
            ['<b>Geri alma</b> (rollback)', 'Kaynağı elinden alınan işlem normal devam edemez; güvenli bir duruma döndürülür ve oradan yeniden başlatılır.'],
            ['<b>Açlık</b> (starvation)', 'Aynı işlem hep kurban seçilebilir. Çözüm: geri alınma sayısını maliyet faktörüne eklemek.']
          ] },
          { t: 'h', text: 'Bölümün özeti' },
          { t: 'table', head: ['Yaklaşım', 'Ön bilgi', 'Ne zaman çalışır', 'Bedeli', 'Örnek'], rows: [
            ['<b>Önleme</b>', 'Gerekmez', 'Tasarımda, kalıcı kural', 'Düşük kaynak kullanımı, açlık', 'Kaynak sıralaması, tüm kaynakları baştan isteme'],
            ['<b>Kaçınma</b>', '<b>Maksimum talepler</b>', 'Her istekte', 'Boştaki kaynak da bekletilebilir', 'Banker, talep kenarlı graf'],
            ['<b>Tespit + kurtarma</b>', 'Gerekmez', 'Periyodik ya da istek karşılanamayınca', 'Tespit maliyeti, iş kaybı', 'Bekleme grafı, tespit algoritması'],
            ['<b>Görmezden gelme</b>', 'Gerekmez', 'Hiç', 'Kilitlenirse elle müdahale', 'Linux, Windows']
          ] }
        ],
        checks: [
          { q: 'İşlem sonlandırarak kurtarmanın iki yolu nedir?', a: 'Kilitlenmiş tüm işlemleri sonlandırmak ya da döngü kalkana kadar her seferinde bir işlem sonlandırmak.' },
          { q: 'Kaynak geri almada açlık nasıl önlenir?', a: 'Bir işlemin kaç kez geri alındığı maliyet faktörüne eklenir; böylece hep aynı işlem kurban seçilmez.' },
          { q: 'Kilitlenme ile açlık arasındaki fark nedir?', a: 'Kilitlenmede bir grup işlem birbirini bekler ve hiçbiri ilerleyemez. Açlıkta sistem ilerler ama bir işlem sürekli sırasını kaçırır (ör. hep kurban seçilen işlem).' },
          { q: 'Önleme, kaçınma ve tespitten hangisi işlemlerden ön bilgi ister?', a: 'Yalnızca kaçınma: her işlem maksimum talebini önceden bildirmelidir.' }
        ]
      }
    ]
  });
})(window.OSLab = window.OSLab || {});
