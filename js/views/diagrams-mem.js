/*
 * diagrams-mem.js — Bölüm 8 (Kilitlenmeler) ve sonrasının şekilleri.
 * Kaynak tahsis grafları SVG olarak koordinattan çizilir. Banker ve tespit adımları
 * algoritma burada çalıştırılarak üretilir: tablodaki sayılar ve adım metinleri elle yazılmaz.
 */
(function (OSLab) {
  'use strict';

  const reg = OSLab.diagrams.register;

  /* ------------------------------------------------------------ kaynak tahsis grafı */

  const PR = 21;                 // işlem dairesinin yarıçapı
  const RH = 34;                 // kaynak kutusunun yüksekliği
  const rw = (n) => 26 + n * 16; // kaynak kutusunun genişliği (örnek sayısına göre)

  // Düğümün sınırında, hedef noktaya bakan noktayı bulur (kenar ok ucu düğüme girmesin)
  function edgePoint(n, tx, ty) {
    const dx = tx - n.x;
    const dy = ty - n.y;
    const len = Math.hypot(dx, dy) || 1;
    if (n.type === 'p') return [n.x + (dx / len) * (PR + 2), n.y + (dy / len) * (PR + 2)];
    const hw = rw(n.n) / 2 + 2;
    const hh = RH / 2 + 2;
    const s = Math.min(hw / Math.abs(dx || 1e-9), hh / Math.abs(dy || 1e-9));
    return [n.x + dx * s, n.y + dy * s];
  }

  /*
   * nodes: { T1: { type: 'p', x, y }, R1: { type: 'r', x, y, n: örnek sayısı } }
   * edges: [from, to, tür] — tür: 'req' (istek), 'asg' (atama), 'claim' (talep, kesikli); 'cyc' eklenirse döngüde, 'hyp' eklenirse "verilseydi" (noktalı)
   */
  function rag(nodes, edges, w, h, label) {
    const lines = edges.map(([a, b, kind]) => {
      const A = nodes[a];
      const B = nodes[b];
      const [x1, y1] = edgePoint(A, B.x, B.y);
      const [x2, y2] = edgePoint(B, A.x, A.y);
      const cyc = kind.includes('cyc');
      const cls = ['rg-e', kind.includes('claim') ? 'claim' : '', kind.includes('hyp') ? 'hyp' : '', cyc ? 'cyc' : ''].filter(Boolean).join(' ');
      return `<line class="${cls}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" marker-end="url(#${cyc ? 'rg-arr-c' : 'rg-arr'})"/>`;
    }).join('');
    const shapes = Object.entries(nodes).map(([id, n]) => {
      if (n.type === 'p') return `<g class="rg-p"><circle cx="${n.x}" cy="${n.y}" r="${PR}"/><text x="${n.x}" y="${n.y + 4}" text-anchor="middle">${id}</text></g>`;
      const W = rw(n.n);
      const dots = Array.from({ length: n.n }, (_, i) => `<circle class="rg-dot" cx="${n.x - W / 2 + 21 + i * 16}" cy="${n.y + 5}" r="3.6"/>`).join('');
      return `<g class="rg-r"><rect x="${n.x - W / 2}" y="${n.y - RH / 2}" width="${W}" height="${RH}" rx="4"/><text x="${n.x - W / 2 + 6}" y="${n.y - 6}" class="rg-rl">${id}</text>${dots}</g>`;
    }).join('');
    return `<div class="dg-rag"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}"><defs>
      <marker id="rg-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z"/></marker>
      <marker id="rg-arr-c" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z"/></marker>
      </defs>${lines}${shapes}</svg></div>`;
  }

  const LEGEND = '<p class="dg-note">○ işlem · ▭ kaynak tipi (noktalar örnek sayısı) · işlem → kaynak: <b>istek</b> · kaynak → işlem: <b>atama</b>. Kırmızı kenarlar döngüdür.</p>';
  const LEGEND_AV = '<p class="dg-note">○ işlem · ▭ kaynak · düz ok: istek ya da atama · kesikli ok: <b>talep (claim)</b>, ileride isteyebilir · noktalı ok: <b>verilseydi</b>. Kırmızı kenarlar döngüdür.</p>';
  const LEGEND_WF = '<p class="dg-note">Bekleme grafında yalnızca işlemler vardır: P<sub>i</sub> → P<sub>j</sub>, P<sub>i</sub> P<sub>j</sub>\'yi bekliyor. Kırmızı kenarlar döngüdür.</p>';

  const N86 = {
    R1: { type: 'r', x: 120, y: 34, n: 1 }, R3: { type: 'r', x: 300, y: 34, n: 1 },
    T1: { type: 'p', x: 50, y: 128 }, T2: { type: 'p', x: 210, y: 128 }, T3: { type: 'p', x: 370, y: 128 },
    R2: { type: 'r', x: 120, y: 222, n: 2 }, R4: { type: 'r', x: 300, y: 222, n: 3 }
  };
  const E86 = [['T1', 'R1', 'req'], ['R1', 'T2', 'asg'], ['T2', 'R3', 'req'], ['R3', 'T3', 'asg'], ['R2', 'T1', 'asg'], ['R2', 'T2', 'asg']];
  const E87 = [['T1', 'R1', 'req cyc'], ['R1', 'T2', 'asg cyc'], ['T2', 'R3', 'req cyc'], ['R3', 'T3', 'asg cyc'], ['R2', 'T1', 'asg cyc'], ['R2', 'T2', 'asg cyc'], ['T3', 'R2', 'req cyc']];
  const N88 = {
    T2: { type: 'p', x: 370, y: 34 }, R1: { type: 'r', x: 210, y: 34, n: 2 },
    T1: { type: 'p', x: 50, y: 128 }, T3: { type: 'p', x: 300, y: 128 },
    R2: { type: 'r', x: 210, y: 222, n: 2 }, T4: { type: 'p', x: 370, y: 222 }
  };
  const E88 = [['T1', 'R1', 'req cyc'], ['R1', 'T3', 'asg cyc'], ['T3', 'R2', 'req cyc'], ['R2', 'T1', 'asg cyc'], ['R1', 'T2', 'asg'], ['R2', 'T4', 'asg']];

  reg('rag', {
    kind: 'tabs',
    panes: [
      { label: '8.6 · Örnek', html: rag(N86, E86, 420, 250, 'Kaynak tahsis grafı örneği') + LEGEND, text: 'Döngü <b>yok</b>, bu yüzden kilitlenme yok. T3 hiçbir şey beklemiyor; bitince R3\'ü bırakır, T2 onu alıp biter ve R1\'i bırakır, sonra T1 de biter.' },
      { label: '8.7 · Kilitlenme', html: rag(N86, E87, 420, 250, 'Kilitlenme durumu olan graf') + LEGEND, text: 'T3 bir R2 örneği ister; iki örneğin ikisi de dolu (T1 ve T2\'de). İki döngü oluşur: <b>T1 → R1 → T2 → R3 → T3 → R2 → T1</b> ve <b>T2 → R3 → T3 → R2 → T2</b>. Herkes döngüdeki birini bekliyor, bırakacak kimse yok: <b>kilitlenme</b>.' },
      { label: '8.8 · Döngü var, kilitlenme yok', html: rag(N88, E88, 420, 250, 'Döngülü ama kilitlenmesiz graf') + LEGEND, text: 'Döngü var: <b>T1 → R1 → T3 → R2 → T1</b>. Ama R1\'in ikinci örneği T2\'de, R2\'nin ikinci örneği T4\'te ve bu ikisi hiçbir şey beklemiyor. T4 bitip R2\'yi bırakınca T3 onu alır ve döngü kırılır. Birden çok örnek varken döngü yalnızca <b>olasılıktır</b>.' }
    ]
  });

  const NAV = {
    R1: { type: 'r', x: 210, y: 34, n: 1 },
    T1: { type: 'p', x: 60, y: 125 }, T2: { type: 'p', x: 360, y: 125 },
    R2: { type: 'r', x: 210, y: 216, n: 1 }
  };

  reg('rag-avoid', {
    kind: 'tabs',
    panes: [
      { label: '8.20 · Durum', html: rag(NAV, [['R1', 'T1', 'asg'], ['T1', 'R2', 'claim'], ['T2', 'R1', 'req'], ['T2', 'R2', 'claim']], 420, 245, 'Talep kenarlı kaynak tahsis grafı') + LEGEND_AV, text: 'R1 T1\'de; T2 R1\'i bekliyor. İkisi de ileride R2\'yi isteyebilir (talep kenarları). Şimdi <b>T2 R2\'yi isterse</b> ne olmalı? Sonraki sekmeye bak.' },
      { label: '8.21 · Güvensiz', html: rag(NAV, [['R1', 'T1', 'asg cyc'], ['T1', 'R2', 'claim cyc'], ['T2', 'R1', 'req cyc'], ['R2', 'T2', 'asg cyc hyp']], 420, 245, 'Güvensiz durum') + LEGEND_AV, text: 'R2 T2\'ye verilseydi (noktalı ok) talep kenarıyla birlikte döngü oluşurdu: <b>T1 ⇢ R2 → T2 → R1 → T1</b>. Henüz kilitlenme yok, ama T1 R2\'yi isterse olur: durum <b>güvensizdir</b>. Bu yüzden R2 boşta olsa da T2\'nin isteği <b>bekletilir</b>.' }
    ]
  });

  /* ------------------------------------------------------------ güvenli / güvensiz / kilitlenme */

  reg('safezone', {
    kind: 'explorer',
    hint: 'Slayt 8.17. Bir bölgeye tıkla.',
    html: `<div class="dg-rag"><svg viewBox="0 0 420 200" role="img" aria-label="Güvenli, güvensiz ve kilitlenme durumları">
      <g class="sz" data-k="unsafe"><ellipse cx="210" cy="100" rx="200" ry="92"/><text x="300" y="44" text-anchor="middle">güvensiz</text><text x="300" y="58" text-anchor="middle" class="s">unsafe</text></g>
      <g class="sz sz-dead" data-k="dead"><ellipse cx="300" cy="118" rx="70" ry="42"/><text x="300" y="116" text-anchor="middle">kilitlenme</text><text x="300" y="130" text-anchor="middle" class="s">deadlock</text></g>
      <g class="sz sz-safe" data-k="safe"><ellipse cx="118" cy="100" rx="100" ry="80"/><text x="118" y="98" text-anchor="middle">güvenli</text><text x="118" y="112" text-anchor="middle" class="s">safe</text></g>
    </svg></div>`,
    info: {
      safe: '<b>Güvenli durum</b>: her işlemi bitirebilecek bir sıra var. Burada kilitlenme <b>olamaz</b>. Kaçınma algoritmaları sistemi hep bu bölgede tutar.',
      unsafe: { text: '<b>Güvensiz durum</b>: böyle bir sıra yok. Kilitlenme <b>olabilir</b> ama kesin değil: işlemler maksimum taleplerini hiç istemeyebilir.', hl: ['dead'] },
      dead: { text: '<b>Kilitlenme</b> durumları güvensiz durumların <b>alt kümesidir</b>: her kilitlenme güvensizdir, her güvensiz durum kilitlenme değildir.', hl: ['unsafe'] }
    }
  });

  /* ------------------------------------------------------------ Banker ve tespit adımları */

  const fmt = (v) => `(${v.join(',')})`;
  const le = (a, b) => a.every((x, j) => x <= b[j]);
  const add = (a, b) => a.map((x, j) => x + b[j]);
  const RES = ['A', 'B', 'C'];

  // İhtiyacı karşılanamayan ilk kaynak tipini söyler: "B: 2 > 1"
  const why = (need, work) => {
    const j = need.findIndex((x, k) => x > work[k]);
    return `${RES[j]}: ${need[j]} &gt; ${work[j]}`;
  };

  /*
   * Güvenlik (needKey: 'Need') ya da tespit (needKey: 'Request') algoritmasını verilen sırayla çalıştırır.
   * order: denenecek işlemlerin sırası (slaytın verdiği sıra). Algoritma kurala uymayan bir sıra kabul etmez.
   * Dönüş: adımlar ve bitmeyen işlemler.
   */
  function run({ alloc, need, avail, order, needKey, skipZero }) {
    const n = alloc.length;
    let work = avail.slice();
    const fin = alloc.map((a) => (skipZero ? a.every((x) => x === 0) : false));
    const steps = [];
    const fset = () => Object.fromEntries(fin.map((f, i) => [`f${i}`, f ? 'true' : 'false']));
    steps.push({
      on: ['work'],
      set: Object.assign({ work: fmt(work) }, fset()),
      text: `<b>Work = Available = ${fmt(work)}</b>. ${skipZero ? 'Allocation\'ı sıfır olmayan her işlem için Finish = false.' : 'Tüm işlemler için Finish = false.'}`
    });
    order.forEach((i) => {
      if (fin[i] || !le(need[i], work)) throw new Error(`diagrams-mem: P${i} bu sırada seçilemez`);
      const skipped = [];
      // Sıradaki işlemden önce gelip o an karşılanamayan işlemler (en çok iki tane) gösterilir
      for (let k = 0; k < i && k < n; k++) if (!fin[k] && !le(need[k], work) && skipped.length < 2) skipped.push(k);
      const others = [];
      for (let k = 0; k < n; k++) if (k !== i && !fin[k] && le(need[k], work)) others.push(`P${k}`);
      const before = work;
      work = add(work, alloc[i]);
      fin[i] = true;
      const pre = skipped.length ? `${skipped.map((k) => `P${k}: ${fmt(need[k])} ≤ ${fmt(before)} değil (${why(need[k], before)}).`).join(' ')} ` : '';
      steps.push({
        on: [`r${i}`, 'work'],
        set: Object.assign({ work: fmt(work) }, fset()),
        text: `${pre}<b>P${i}</b>: ${needKey} ${fmt(need[i])} ≤ Work ${fmt(before)} ✓. P${i} biter, tuttuğunu bırakır: Work = ${fmt(before)} + ${fmt(alloc[i])} = <b>${fmt(work)}</b>.${others.length ? ` <small>(${others.join(' ve ')} de seçilebilirdi; slaytın sırası izleniyor.)</small>` : ''}`
      });
    });
    const left = fin.map((f, i) => (f ? -1 : i)).filter((i) => i >= 0);
    return { steps, left, work, fin };
  }

  function bankTable(rows, cols) {
    return `<div class="table-wrap l-table dg-bank"><table><thead><tr><th>İşlem</th>${cols.map((c) => `<th>${c.head}<br><small>A B C</small></th>`).join('')}<th>Finish</th></tr></thead><tbody>
      ${rows.map((_, i) => `<tr data-k="r${i}"><td><b>P${i}</b></td>${cols.map((c) => `<td data-v="${c.key}${i}">${c.init ? c.init(i) : '–'}</td>`).join('')}<td data-v="f${i}">–</td></tr>`).join('')}
      </tbody></table></div>
      <div class="dg-row dg-vars"><div class="dg-b dg-mini" data-k="work"><small>Work</small><b data-v="work">–</b></div><div class="dg-b dg-mini" data-k="seq"><small>sıra</small><b data-v="seq">–</b></div></div>`;
  }

  // Tablonun başlangıç metinleri: Geri ve ↺ düğmeleri tabloyu bunlara döndürür
  function bankInit(n, cols) {
    const set = { work: '–', seq: '–' };
    for (let i = 0; i < n; i++) {
      cols.forEach((c) => { set[`${c.key}${i}`] = c.init ? c.init(i) : '–'; });
      set[`f${i}`] = '–';
    }
    return set;
  }

  const sp = (v) => v.join(' ');
  const withSeq = (steps, order) => steps.forEach((s, k) => { s.set.seq = k === 0 ? '–' : `<${order.slice(0, k).map((i) => `P${i}`).join(', ')}>`; });

  // Slayt 8.26 – 8.27
  const ALLOC = [[0, 1, 0], [2, 0, 0], [3, 0, 2], [2, 1, 1], [0, 0, 2]];
  const MAX = [[7, 5, 3], [3, 2, 2], [9, 0, 2], [2, 2, 2], [4, 3, 3]];
  const AVAIL = [3, 3, 2];
  const NEED = MAX.map((m, i) => m.map((x, j) => x - ALLOC[i][j]));
  {
    const order = [1, 3, 4, 2, 0];
    const r = run({ alloc: ALLOC, need: NEED, avail: AVAIL, order, needKey: 'Need' });
    withSeq(r.steps, order);
    const needStep = { on: [], set: Object.fromEntries(NEED.map((v, i) => [`n${i}`, sp(v)])), text: '<b>Need = Max − Allocation</b>, satır satır: ör. P0 için (7,5,3) − (0,1,0) = (7,4,3).' };
    const last = { on: [], set: {}, text: `Tüm Finish = true: sistem <b>güvenli</b>, güvenli sıra <b>&lt;P1, P3, P4, P2, P0&gt;</b>. Son Work ${fmt(r.work)} = toplam kaynak (10,5,7). P4\'ten sonra P0 da seçilebilirdi; güvenli sıra tek değildir.` };
    const steps = [needStep].concat(r.steps, [last]);
    steps.forEach((s) => { s.set = Object.assign({}, s.set); });
    const cols = [
      { head: 'Allocation', key: 'a', init: (i) => sp(ALLOC[i]) },
      { head: 'Max', key: 'm', init: (i) => sp(MAX[i]) },
      { head: 'Need', key: 'n' }
    ];
    reg('banker', {
      kind: 'stepper',
      intro: 'T<sub>0</sub> anı: Available = (3,3,2). İleri\'ye basmadan önce Need\'i ve ilk seçilecek işlemi kendin bul.',
      html: bankTable(ALLOC, cols),
      initSet: bankInit(ALLOC.length, cols),
      steps
    });
  }

  // Slayt 8.28: P1 (1,0,2) istedikten sonra
  {
    const alloc = ALLOC.map((v) => v.slice());
    const need = NEED.map((v) => v.slice());
    const req = [1, 0, 2];
    alloc[1] = add(alloc[1], req);
    need[1] = need[1].map((x, j) => x - req[j]);
    const avail = AVAIL.map((x, j) => x - req[j]);
    const order = [1, 3, 4, 0, 2];
    const r = run({ alloc, need, avail, order, needKey: 'Need' });
    withSeq(r.steps, order);
    r.steps.push({ on: [], set: {}, text: 'Hepsi bitebiliyor: durum <b>güvenli</b>, sıra <b>&lt;P1, P3, P4, P0, P2&gt;</b>. P1\'in isteği <b>verilir</b>.' });
    const cols = [
      { head: 'Allocation', key: 'a', init: (i) => sp(alloc[i]) },
      { head: 'Need', key: 'n', init: (i) => sp(need[i]) }
    ];
    reg('banker-req', {
      kind: 'stepper',
      intro: `P1 (1,0,2) istedi. Veriyormuş gibi: Allocation<sub>1</sub> = (3,0,2), Need<sub>1</sub> = (0,2,0), Available = ${fmt(avail)}.`,
      html: bankTable(alloc, cols),
      initSet: bankInit(alloc.length, cols),
      steps: r.steps
    });
  }

  // Slayt 8.35 – 8.36: tespit algoritması
  {
    const alloc = [[0, 1, 0], [2, 0, 0], [3, 0, 3], [2, 1, 1], [0, 0, 2]];
    const req1 = [[0, 0, 0], [2, 0, 2], [0, 0, 0], [1, 0, 0], [0, 0, 2]];
    const avail = [0, 0, 0];
    const order1 = [0, 2, 3, 1, 4];
    const a = run({ alloc, need: req1, avail, order: order1, needKey: 'Request', skipZero: true });
    withSeq(a.steps, order1);

    const req2 = req1.map((v) => v.slice());
    req2[2] = [0, 0, 1];
    const b = run({ alloc, need: req2, avail, order: [0], needKey: 'Request', skipZero: true });
    withSeq(b.steps, [0]);
    b.steps[0].set.r2 = sp(req2[2]);
    b.steps[0].on = ['r2', 'work'];
    b.steps[0].resetDone = true;
    b.steps[0].text = `<b>P2 C\'den bir örnek daha ister</b>: Request<sub>2</sub> = (0,0,1). Algoritma baştan: ${b.steps[0].text}`;
    const stuck = b.left.map((i) => `P${i} ${fmt(req2[i])} (${why(req2[i], b.work)})`).join(', ');
    b.steps.push({
      on: b.left.map((i) => `r${i}`),
      set: {},
      text: `Work = ${fmt(b.work)} ile kalan isteklerin hiçbiri karşılanamaz: ${stuck}. Finish = false kalan <b>P1, P2, P3, P4 kilitlenmiştir</b>. P0\'ın bıraktığı kaynaklar onlara yetmez.`
    });

    const cols = [
      { head: 'Allocation', key: 'a', init: (i) => sp(alloc[i]) },
      { head: 'Request', key: 'r', init: (i) => sp(req1[i]) }
    ];
    reg('detect', {
      kind: 'stepper',
      intro: 'T<sub>0</sub> anı: Available = (0,0,0). Önce bu durumda tespit, ardından P2\'nin yeni isteği.',
      html: bankTable(alloc, cols),
      initSet: bankInit(alloc.length, cols),
      steps: a.steps.concat([{ on: [], set: {}, text: 'Tüm Finish = true: <b>kilitlenme yok</b>. Sıra &lt;P0, P2, P3, P1, P4&gt;.' }], b.steps)
    });
  }

  /* ------------------------------------------------------------ bekleme grafı */

  const NW = {
    P1: { type: 'p', x: 60, y: 34 }, R2: { type: 'r', x: 210, y: 34, n: 1 }, P2: { type: 'p', x: 360, y: 34 },
    R1: { type: 'r', x: 60, y: 175, n: 1 }, P3: { type: 'p', x: 210, y: 175 }, R3: { type: 'r', x: 360, y: 175, n: 1 },
    P4: { type: 'p', x: 360, y: 290 }
  };
  const NWF = { P1: NW.P1, P2: NW.P2, P3: NW.P3, P4: NW.P4 };

  reg('waitfor', {
    kind: 'tabs',
    panes: [
      { label: 'Kaynak tahsis grafı', html: rag(NW, [['R1', 'P1', 'asg cyc'], ['P1', 'R2', 'req cyc'], ['R2', 'P2', 'asg cyc'], ['P2', 'R3', 'req cyc'], ['R3', 'P3', 'asg cyc'], ['P3', 'R1', 'req cyc'], ['P4', 'R3', 'req']], 420, 320, 'Tek örnekli kaynak tahsis grafı') + LEGEND, text: 'Sade bir örnek (slayt 8.31\'deki şeklin yerine): her kaynağın tek örneği var. P1 R1\'i tutup R2\'yi, P2 R2\'yi tutup R3\'ü, P3 R3\'ü tutup R1\'i bekliyor. P4 de R3\'ü bekliyor.' },
      { label: 'Bekleme grafı', html: rag(NWF, [['P1', 'P2', 'req cyc'], ['P2', 'P3', 'req cyc'], ['P3', 'P1', 'req cyc'], ['P4', 'P3', 'req']], 420, 320, 'Bekleme grafı') + LEGEND_WF, text: 'Kaynak düğümleri kaldırılır: P<sub>i</sub> → R → P<sub>j</sub> yolu <b>P<sub>i</sub> → P<sub>j</sub></b> olur. Döngü <b>P1 → P2 → P3 → P1</b>: kaynaklar tek örnekli olduğu için <b>kilitlenme vardır</b>. P4 döngüde değil ama P3\'ü beklediği için o da hiç ilerleyemez.' }
    ]
  });
})(window.OSLab = window.OSLab || {});
