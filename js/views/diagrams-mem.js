/*
 * diagrams-mem.js — Bölüm 8 (Kilitlenmeler), 9 (Ana Bellek) ve 10 (Sanal Bellek) şekilleri.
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
  /* =============================================================== Bölüm 9: Ana Bellek */

  const bx = (k, title, sub, cls) => `<div class="dg-b${cls ? ' ' + cls : ''}" data-k="${k}"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const rowOf = (...xs) => `<div class="dg-row">${xs.join('')}</div>`;
  const arr = (t) => `<div class="dg-ar">${t || '→'}</div>`;

  /* ------------------------------------------------------------ first / best / worst fit */

  const HOLES = [100, 500, 200, 300, 600];
  const REQS = [212, 417, 112, 426];
  const ALG = {
    first: { label: 'First-fit', pick: (free, r) => free.findIndex((f) => f >= r) },
    best: { label: 'Best-fit', pick: (free, r) => free.reduce((b, f, i) => (f >= r && (b < 0 || f < free[b]) ? i : b), -1) },
    worst: { label: 'Worst-fit', pick: (free, r) => free.reduce((b, f, i) => (f >= r && (b < 0 || f > free[b]) ? i : b), -1) }
  };

  reg('fit', {
    kind: 'custom',
    render() {
      return `<figure class="dg dg-fit" data-dg="fit">
        <div class="dg-tabs">${Object.entries(ALG).map(([k, a], i) => `<button type="button" class="dg-tab${i === 0 ? ' active' : ''}" data-alg="${k}">${a.label}</button>`).join('')}</div>
        <div class="dg-stage"><div class="fit-holes"></div><div class="fit-q"></div></div>
        <div class="dg-ctrl"><button class="btn btn-sm btn-primary" type="button" data-act="next">Sonraki isteği yerleştir ▶</button><button class="btn btn-sm btn-ghost" type="button" data-act="reset" title="Başa al">↺</button></div>
        <figcaption class="dg-caption"></figcaption>
      </figure>`;
    },
    init(el) {
      let alg = 'first';
      let free;
      let parts;
      let step;
      const reset = () => { free = HOLES.slice(); parts = HOLES.map(() => []); step = 0; };
      const draw = (msg) => {
        const max = Math.max(...HOLES);
        el.querySelector('.fit-holes').innerHTML = HOLES.map((h, i) => `<div class="fit-hole"><span class="fit-name">${h} KB</span><div class="fit-track"><div class="fit-bar" style="width:${(h / max) * 100}%">${parts[i].map((p) => `<i class="fit-used" style="flex:${p}">${p}</i>`).join('')}${free[i] ? `<i class="fit-free" style="flex:${free[i]}">${free[i]}</i>` : ''}</div></div></div>`).join('');
        el.querySelector('.fit-q').innerHTML = `<small>İstekler:</small> ${REQS.map((r, i) => `<span class="fit-req${i < step ? ' done' : i === step ? ' cur' : ''}">${r}</span>`).join(' ')}`;
        el.querySelector('[data-act="next"]').disabled = step >= REQS.length;
        el.querySelector('.dg-caption').innerHTML = msg || `<b>${ALG[alg].label}</b>: ${alg === 'first' ? 'yeterince büyük <b>ilk</b> delik' : alg === 'best' ? 'yeterince büyük <b>en küçük</b> delik' : '<b>en büyük</b> delik'}. Önce kendin tahmin et, sonra yerleştir. Mavi: ayrılan, gri: kalan boşluk.`;
      };
      el.addEventListener('click', (ev) => {
        const t = ev.target.closest('[data-alg],[data-act]');
        if (!t) return;
        if (t.dataset.alg) {
          alg = t.dataset.alg;
          el.querySelectorAll('[data-alg]').forEach((b) => b.classList.toggle('active', b === t));
          reset();
          draw();
          return;
        }
        if (t.dataset.act === 'reset') { reset(); draw(); return; }
        const r = REQS[step];
        const i = ALG[alg].pick(free, r);
        step++;
        if (i < 0) {
          draw(`<b>${r} KB</b>: hiçbir delik yeterince büyük değil (boşluklar ${free.join(', ')} KB). İstek <b>bekler</b>. Toplam boşluk ${free.reduce((a, b) => a + b, 0)} KB olduğu hâlde: <b>dış parçalanma</b>.`);
          return;
        }
        const before = free[i];
        free[i] -= r;
        parts[i].push(r);
        draw(`<b>${r} KB</b> → ${HOLES[i]} KB\'lık deliğe (boşluğu ${before} KB idi). Kalan <b>${free[i]} KB</b>.${step === REQS.length ? ` Bitti: <b>${ALG[alg].label}</b> sonucu bu.` : ''}`);
      });
      reset();
      draw();
    }
  });

  /* ------------------------------------------------------------ sayfalama örneği (slayt 9.35) */

  const PT = [5, 6, 1, 2];
  const LETTERS = 'abcdefghijklmnop';

  reg('paging', {
    kind: 'custom',
    render() {
      const logical = Array.from({ length: 16 }, (_, a) => `<i data-la="${a}"><small>${a}</small>${LETTERS[a]}</i>`).join('');
      const table = PT.map((f, p) => `<div class="pg-row" data-p="${p}"><span>${p}</span><b>${f}</b></div>`).join('');
      const phys = Array.from({ length: 8 }, (_, f) => {
        const p = PT.indexOf(f);
        return `<div class="pg-frame" data-f="${f}"><span class="pg-fn">${f}</span>${Array.from({ length: 4 }, (_, d) => `<i data-pa="${f * 4 + d}"><small>${f * 4 + d}</small>${p >= 0 ? LETTERS[p * 4 + d] : ''}</i>`).join('')}</div>`;
      }).join('');
      return `<figure class="dg dg-paging" data-dg="paging">
        <label class="dg-range pg-ctl">Mantıksal adres: <b data-o="la">0</b><span class="pg-res" data-o="res"></span><input type="range" min="0" max="15" value="0" data-i="la" aria-label="Mantıksal adres"></label>
        <div class="pg-wrap">
          <div><div class="dg-colhead">mantıksal bellek</div><div class="pg-cells pg-log">${logical}</div></div>
          <div><div class="dg-colhead">sayfa tablosu</div><div class="pg-table"><div class="pg-row pg-head"><span>p</span><b>f</b></div>${table}</div></div>
          <div><div class="dg-colhead">fiziksel bellek</div><div class="pg-phys">${phys}</div></div>
        </div>
        <figcaption class="dg-caption"></figcaption>
      </figure>`;
    },
    init(el) {
      const input = el.querySelector('[data-i="la"]');
      const draw = () => {
        const a = Number(input.value);
        const p = a >> 2;
        const d = a & 3;
        const f = PT[p];
        const pa = f * 4 + d;
        el.querySelector('[data-o="la"]').textContent = `${a} (ikili ${a.toString(2).padStart(4, '0')})`;
        el.querySelector('[data-o="res"]').textContent = `p = ${p}, d = ${d} → çerçeve ${f} → fiziksel ${pa}`;
        el.querySelectorAll('[data-la]').forEach((n) => n.classList.toggle('on', Number(n.dataset.la) === a));
        el.querySelectorAll('[data-p]').forEach((n) => n.classList.toggle('on', Number(n.dataset.p) === p));
        el.querySelectorAll('[data-f]').forEach((n) => n.classList.toggle('on', Number(n.dataset.f) === f));
        el.querySelectorAll('[data-pa]').forEach((n) => n.classList.toggle('on', Number(n.dataset.pa) === pa));
        el.querySelector('.dg-caption').innerHTML = `${a} = <b>${a.toString(2).padStart(4, '0').slice(0, 2)}</b>|${a.toString(2).padStart(4, '0').slice(2)}: üst 2 bit <b>p = ${p}</b>, alt 2 bit <b>d = ${d}</b>. Sayfa tablosu: sayfa ${p} → çerçeve <b>${f}</b>. Fiziksel adres = ${f} × 4 + ${d} = <b>${pa}</b> (harf "${LETTERS[a]}").`;
      };
      input.addEventListener('input', draw);
      draw();
    }
  });

  /* ------------------------------------------------------------ etkin erişim süresi */

  reg('eat', {
    kind: 'custom',
    render() {
      return `<figure class="dg dg-eat" data-dg="eat">
        <label class="dg-range">TLB hit oranı α: <b data-o="h">%80</b><input type="range" min="0" max="100" value="80" data-i="h" aria-label="Hit oranı"></label>
        <label class="dg-range">Bellek erişimi t: <b data-o="t">10 ns</b><input type="range" min="10" max="200" step="10" value="10" data-i="t" aria-label="Bellek erişim süresi"></label>
        <label class="dg-range">TLB arama ε: <b data-o="e">0 ns</b><input type="range" min="0" max="20" value="0" data-i="e" aria-label="TLB arama süresi"></label>
        <div class="dg-row dg-vars"><div class="dg-b dg-mini"><small>hit</small><b data-o="hit"></b></div><div class="dg-b dg-mini"><small>miss</small><b data-o="miss"></b></div><div class="dg-b dg-mini eat-main"><small>EAT</small><b data-o="eat"></b></div><div class="dg-b dg-mini"><small>yavaşlama</small><b data-o="slow"></b></div></div>
        <figcaption class="dg-caption"></figcaption>
      </figure>`;
    },
    init(el) {
      const v = (k) => Number(el.querySelector(`[data-i="${k}"]`).value);
      const o = (k, s) => { el.querySelector(`[data-o="${k}"]`).innerHTML = s; };
      const r = (x) => Math.round(x * 100) / 100;
      const draw = () => {
        const a = v('h') / 100;
        const t = v('t');
        const e = v('e');
        const hit = e + t;
        const miss = e + 2 * t;
        const eat = r(a * hit + (1 - a) * miss);
        o('h', `%${v('h')}`); o('t', `${t} ns`); o('e', `${e} ns`);
        o('hit', `${hit} ns`); o('miss', `${miss} ns`); o('eat', `${eat} ns`); o('slow', `%${r(((eat - t) / t) * 100)}`);
        el.querySelector('.dg-caption').innerHTML = `EAT = ${a.toFixed(2)} × ${hit} + ${(1 - a).toFixed(2)} × ${miss} = <b>${eat} ns</b>. Yavaşlama, TLB\'siz tek erişime (${t} ns) göre ölçülür.`;
      };
      el.querySelectorAll('input').forEach((i) => i.addEventListener('input', draw));
      draw();
    }
  });

  /* ------------------------------------------------------------ adres bit bölmeleri */

  const bits = (fields, total) => `<div class="bits">${fields.map(([name, n, desc, cls]) => `<div class="bit-f ${cls || ''}" style="flex:${n}"><b>${name}</b><span>${n} bit</span>${desc ? `<small>${desc}</small>` : ''}</div>`).join('')}</div><p class="dg-note">toplam ${total} bit</p>`;

  reg('addrsplit', {
    kind: 'tabs',
    panes: [
      { label: '32 bit · tek düzey', html: bits([['p', 20, 'sayfa numarası', 'b-p'], ['d', 12, 'ofset (4 KB)', 'b-d']], 32), text: '4 KB sayfa: ofset 12 bit, sayfa numarası 20 bit. Tek tabloda <b>2<sup>20</sup></b> giriş.' },
      { label: '32 bit · iki düzey (9.48)', html: bits([['p₁', 12, 'dış tabloda indeks', 'b-p'], ['p₂', 10, 'iç tabloda konum', 'b-p2'], ['d', 10, 'ofset (1 KB)', 'b-d']], 32), text: '1 KB sayfa: d = 10 bit. 22 bitlik sayfa numarası p<sub>1</sub> = 12 ve p<sub>2</sub> = 10 bite bölünür (kitaptaki şekil). TLB miss\'te <b>3 bellek erişimi</b>: dış tablo, iç tablo, veri.' },
      { label: '64 bit · iki düzey', html: bits([['p₁', 42, 'dış tablo: 2⁴² giriş', 'b-p'], ['p₂', 10, '', 'b-p2'], ['d', 12, '4 KB', 'b-d']], 64), text: 'İç tablolar 2<sup>10</sup> girişle bir sayfaya sığar; ama dış tablo <b>2<sup>42</sup> giriş = 2<sup>44</sup> bayt</b> olur. Kabul edilemez.' },
      { label: '64 bit · üç düzey', html: bits([['p₁', 32, '2. dış tablo: 2³⁴ bayt', 'b-p'], ['p₂', 10, '', 'b-p2'], ['p₃', 10, '', 'b-p3'], ['d', 12, '4 KB', 'b-d']], 64), text: 'Bir dış tablo daha eklense de en dıştaki tablo <b>2<sup>34</sup> bayt</b> (16 GB) kalır ve bir çeviri <b>4 bellek erişimi</b> gerektirebilir. 64 bitte bu yüzden başka yapılar gerekir.' },
      { label: 'x86-64 (9.72)', html: bits([['—', 16, 'kullanılmaz', 'b-x'], ['L4', 9, '', 'b-p'], ['L3', 9, '', 'b-p2'], ['L2', 9, '', 'b-p3'], ['L1', 9, '', 'b-p4'], ['d', 12, '4 KB', 'b-d']], 64), text: 'Uygulamada <b>48 bit</b> sanal adres: dört düzey × 9 bit + 12 bit ofset. L4: page map level 4, L3: sayfa dizini işaretçi tablosu, L2: sayfa dizini, L1: sayfa tablosu. Üst 16 bit kullanılmaz; bit 47\'nin kopyası olmalıdır (<b>canonical adres</b>).' }
    ]
  });

  /* ------------------------------------------------------------ Solaris: TLB → TSB → çekirdek */

  reg('solaris', {
    kind: 'stepper',
    intro: 'Slayt 9.57: bir sanal adres referansı. İleri ile önce hızlı yol, sonra en kötü durum.',
    html: rowOf(bx('va', 'sanal adres', 'CPU üretir'), arr(), bx('tlb', 'TLB', 'TTE önbelleği, donanım'), arr(), bx('tsb', 'TSB', 'bellekte TTE önbelleği, donanım gezer'), arr(), bx('ker', 'çekirdek', 'iki hash tablosu: base + span')) + '<div class="dg-ar dg-ar-down">↓</div>' + rowOf(bx('pa', 'fiziksel adres', 'çeviri tamam', 'dg-mem')),
    steps: [
      { on: ['va', 'tlb'], text: 'Sanal adres referansı önce <b>TLB</b>\'de aranır. Hit olursa çeviri hemen biter (en sık durum).' },
      { on: ['tlb', 'tsb'], text: '<b>TLB miss</b>: donanım bellekteki <b>TSB\'yi gezer</b> ve adrese karşılık gelen TTE\'yi arar. Çekirdek henüz devrede değil.' },
      { on: ['tsb', 'tlb', 'pa'], text: 'TSB\'de bulunursa CPU TSB girişini <b>TLB\'ye kopyalar</b>, çeviri tamamlanır. Miss\'in çoğu böyle donanımda çözülür.' },
      { on: ['tsb', 'ker'], text: '<b>TSB\'de de yoksa</b>: çekirdek kesilir ve ilgili <b>hash tablosunda</b> (çekirdek ya da kullanıcı) adresi kapsayan base + span girişini arar.' },
      { on: ['ker', 'tsb'], text: 'Çekirdek bu girişten bir <b>TTE oluşturur</b> ve <b>TSB\'ye yazar</b>. Sonraki miss\'ler artık TSB\'de bulunacak.' },
      { on: ['ker', 'tlb', 'pa'], text: 'Kesme işleyicisi kontrolü <b>MMU\'ya geri verir</b>; MMU TTE\'yi TLB\'ye alır ve çeviriyi tamamlar. Pahalı yol yalnızca ilk erişimde ödenir.' }
    ]
  });

  /* ------------------------------------------------------------ IA-32 adres çevirisi */

  reg('ia32', {
    kind: 'stepper',
    intro: 'Slayt 9.68 – 9.70: mantıksal adres → doğrusal adres → fiziksel adres.',
    html: rowOf(bx('sel', 'seçici (16 bit)', 's 13 · g 1 · p 2'), bx('off', 'ofset (32 bit)')) + '<div class="dg-ar dg-ar-down">↓</div>' +
      rowOf(bx('dt', 'tanımlayıcı tablosu', 'g = 0: GDT · g = 1: LDT'), arr(), bx('desc', 'segment tanımlayıcısı', 'taban + limit + koruma'), arr(), bx('lin', 'doğrusal adres = taban + ofset', 'p₁ 10 · p₂ 10 · d 12', 'dg-mem')) + '<div class="dg-ar dg-ar-down">↓</div>' +
      rowOf(bx('cr3', 'CR3', 'sayfa dizininin yeri'), arr(), bx('pd', 'sayfa dizini', 'p₁ ile giriş'), arr(), bx('pt', 'sayfa tablosu', 'p₂ ile çerçeve'), arr(), bx('pa', 'fiziksel adres', 'çerçeve + d', 'dg-mem')),
    steps: [
      { on: ['sel', 'off'], text: 'CPU <b>mantıksal adres</b> üretir: 16 bitlik seçici ve 32 bitlik ofset. Seçicide s = segment numarası, g = GDT mi LDT mi, p = koruma.' },
      { on: ['sel', 'dt', 'desc'], text: 'Seçici, g bitine göre <b>GDT</b> (paylaşılan) ya da <b>LDT</b> (işleme özel) tablosunda s. girişi seçer: 8 baytlık <b>segment tanımlayıcısı</b> (taban, limit, koruma).' },
      { on: ['off', 'desc'], text: 'Ofset <b>limitle</b> karşılaştırılır; aşarsa trap. Bu segmentasyonun koruma işidir.' },
      { on: ['desc', 'off', 'lin'], text: '<b>Doğrusal adres = taban + ofset</b> (32 bit). Segmentasyon birimi işini bitirdi.' },
      { on: ['lin', 'cr3', 'pd'], text: 'Sayfalama birimi: 4 KB sayfada doğrusal adres 10 | 10 | 12. <b>CR3</b> sayfa dizinini gösterir; <b>p<sub>1</sub></b> dizindeki girişi seçer. (4 MB sayfada bu giriş doğrudan çerçeveyi gösterir, alt 22 bit ofset olur.)' },
      { on: ['pd', 'pt'], text: 'Dizin girişi bir <b>sayfa tablosunu</b> gösterir; <b>p<sub>2</sub></b> o tablodaki girişi seçer ve çerçeve numarasını verir.' },
      { on: ['pt', 'pa'], text: '<b>Fiziksel adres = çerçeve + d</b>. Sayfalama birimi IA-32\'de MMU\'nun karşılığıdır.' }
    ]
  });
  /* =============================================================== Bölüm 10: Sanal Bellek */

  /* ------------------------------------------------------------ sayfa hatası adımları (slayt 10.14) */

  reg('pagefault', {
    kind: 'stepper',
    intro: 'Slayt 10.14: <code>load M</code> komutu, bellekte olmayan bir sayfaya başvuruyor.',
    html: rowOf(bx('cpu', 'load M', 'komut'), arr(), bx('pt', 'sayfa tablosu', 'M\'nin girişi: <b data-v="bit">i</b>'), arr(), bx('os', 'işletim sistemi', 'trap işleyicisi')) +
      '<div class="dg-ar dg-ar-down">↓</div>' +
      rowOf(bx('disk', 'yedek depolama', 'sayfa burada'), arr(), bx('frame', 'boş çerçeve', 'fiziksel bellek', 'dg-mem')),
    initSet: { bit: 'i' },
    steps: [
      { on: ['cpu', 'pt'], text: '<b>1.</b> Komut M sayfasına başvurur. MMU sayfa tablosunda valid-invalid bitinin <b>i</b> olduğunu görür.' },
      { on: ['pt', 'os'], text: '<b>2.</b> <b>Trap</b>: sayfa hatası. İS başka bir tabloya bakar: başvuru geçersizse işlem <b>iptal</b> edilir; burada sayfa yasal ama bellekte değil.' },
      { on: ['os', 'disk'], text: '<b>3.</b> Sayfa yedek depolamada bulunur.' },
      { on: ['disk', 'frame'], text: '<b>4.</b> Boş çerçeve listesinden bir çerçeve alınır ve sayfa diskten bu çerçeveye okunur. Bu sırada CPU başka işleme verilir.' },
      { on: ['pt', 'frame'], set: { bit: 'v' }, text: '<b>5.</b> Sayfa tablosu güncellenir: girişe çerçeve numarası yazılır, bit <b>v</b> olur.' },
      { on: ['cpu'], text: '<b>6.</b> Sayfa hatasına yol açan komut <b>yeniden başlatılır</b>; bu kez sayfa bellektedir.' }
    ]
  });

  /* ------------------------------------------------------------ talep sayfalamada EAT */

  const PF_N = [100, 1000, 10000, 100000, 400000, 1000000];

  reg('pfeat', {
    kind: 'custom',
    render() {
      return `<figure class="dg dg-eat dg-pfeat" data-dg="pfeat">
        <div class="dg-tabs pf-n"><small>Sayfa hatası: her</small>${PF_N.map((n, i) => `<button type="button" class="dg-tab${n === 1000 ? ' active' : ''}" data-n="${n}">${n.toLocaleString('tr-TR')}</button>`).join('')}<small>erişimde bir</small></div>
        <label class="dg-range">Bellek erişimi: <b data-o="m">200 ns</b><input type="range" min="50" max="300" step="50" value="200" data-i="m" aria-label="Bellek erişimi"></label>
        <label class="dg-range">Sayfa hatası hizmeti: <b data-o="s">8 ms</b><input type="range" min="1" max="20" value="8" data-i="s" aria-label="Sayfa hatası hizmet süresi"></label>
        <div class="dg-row dg-vars"><div class="dg-b dg-mini"><small>p</small><b data-o="p"></b></div><div class="dg-b dg-mini eat-main"><small>EAT</small><b data-o="eat"></b></div><div class="dg-b dg-mini"><small>yavaşlama</small><b data-o="slow"></b></div></div>
        <figcaption class="dg-caption"></figcaption>
      </figure>`;
    },
    init(el) {
      let n = 1000;
      const v = (k) => Number(el.querySelector(`[data-i="${k}"]`).value);
      const o = (k, s) => { el.querySelector(`[data-o="${k}"]`).innerHTML = s; };
      const tr = (x, d) => x.toLocaleString('tr-TR', { maximumFractionDigits: d });
      const draw = () => {
        const m = v('m');
        const sNs = v('s') * 1e6;
        const p = 1 / n;
        const eat = (1 - p) * m + p * sNs;
        const factor = eat / m;
        o('m', `${m} ns`); o('s', `${v('s')} ms`);
        o('p', `1/${tr(n)}`);
        o('eat', eat >= 1000 ? `${tr(eat / 1000, 2)} µs` : `${tr(eat, 1)} ns`);
        o('slow', factor >= 1.995 ? `${tr(factor, 1)} kat` : `%${tr((factor - 1) * 100, 1)}`);
        el.querySelector('.dg-caption').innerHTML = `EAT = (1 − p) × ${m} + p × ${tr(sNs)} = ${m} + p × ${tr(sNs - m)} = <b>${tr(eat, 1)} ns</b>. %10 yavaşlama sınırı: p &lt; ${tr((0.1 * m) / (sNs - m), 9)} (her ${tr(Math.ceil((sNs - m) / (0.1 * m)))} erişimde birden az hata).`;
      };
      el.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-n]');
        if (!b) return;
        n = Number(b.dataset.n);
        el.querySelectorAll('[data-n]').forEach((x) => x.classList.toggle('active', x === b));
        draw();
      });
      el.querySelectorAll('input').forEach((i) => i.addEventListener('input', draw));
      draw();
    }
  });

  /* ------------------------------------------------------------ copy-on-write (slayt 10.22 – 10.23) */

  reg('cow', {
    kind: 'stepper',
    intro: 'Slayt 10.22 – 10.23: <code>fork()</code>\'tan sonra iki işlem A, B, C sayfalarını paylaşıyor.',
    html: rowOf(bx('p1', 'işlem 1', 'sayfa tablosu: A, B, <b data-v="p1c">C</b>')) +
      '<div class="dg-ar dg-ar-down">↓ ↑</div>' +
      rowOf(bx('a', 'sayfa A', 'paylaşılan', 'dg-mem'), bx('b', 'sayfa B', 'paylaşılan', 'dg-mem'), bx('c', 'sayfa C', '<span data-v="cstat">paylaşılan</span>', 'dg-mem'), bx('c2', 'C\'nin kopyası', 'yalnızca işlem 1', 'dg-mem')) +
      '<div class="dg-ar dg-ar-down">↑ ↓</div>' +
      rowOf(bx('p2', 'işlem 2', 'sayfa tablosu: A, B, C')),
    initSet: { p1c: 'C', cstat: 'paylaşılan' },
    initHide: ['c2'],
    steps: [
      { on: ['p1', 'p2', 'a', 'b', 'c'], text: '<code>fork()</code> sayfaları <b>kopyalamaz</b>: iki işlemin sayfa tablosu da aynı çerçeveleri gösterir. Sayfalar <b>copy-on-write</b> işaretlenir (yazmaya karşı korunur).' },
      { on: ['p1', 'c'], text: 'İşlem 1, C sayfasına <b>yazmak</b> ister. Sayfa yazmaya karşı korunduğu için trap oluşur; İS bunun bir COW sayfası olduğunu görür.' },
      { on: ['c', 'c2'], hide: [], text: 'İS boş çerçeve havuzundan bir çerçeve alır ve C\'yi <b>kopyalar</b>.' },
      { on: ['p1', 'c2'], hide: [], set: { p1c: 'C\'nin kopyası', cstat: 'yalnızca işlem 2' }, text: 'İşlem 1\'in sayfa tablosu kopyayı gösterir ve yazma ona yapılır. A ve B hâlâ <b>paylaşılıyor</b>: yalnızca değişen sayfa kopyalandı.' }
    ]
  });

  /* ------------------------------------------------------------ sayfa değiştirme simülatörü */

  const REF_SETS = {
    book: { label: 'Kitap dizisi', ref: [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1] },
    belady: { label: 'Belady dizisi', ref: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5] },
    ex: { label: 'Alıştırma dizisi', ref: [1, 2, 3, 4, 2, 1, 5, 6, 2, 1, 2, 3, 7, 6, 3, 2, 1, 2, 3, 6] }
  };
  const REPL = { FIFO: 'FIFO', OPT: 'Optimal', LRU: 'LRU' };

  // Bir algoritmayı baştan sona çalıştırır; her başvuru için çerçevelerin hâlini ve açıklamayı döndürür
  function replTrace(ref, n, alg) {
    const frames = Array(n).fill(null);
    const loaded = [];   // FIFO sırası
    const out = [];
    ref.forEach((p, t) => {
      if (frames.includes(p)) { out.push({ frames: frames.slice(), fault: false, text: `<b>${p}</b> zaten bellekte: hata yok.` }); return; }
      const empty = frames.indexOf(null);
      if (empty >= 0) {
        frames[empty] = p; loaded.push(p);
        out.push({ frames: frames.slice(), fault: true, slot: empty, text: `<b>${p}</b> bellekte değil: <b>hata</b>. Boş çerçeveye yüklenir.` });
        return;
      }
      let victim;
      let why;
      if (alg === 'FIFO') {
        victim = loaded.shift();
        why = `${victim} en önce girmişti`;
      } else if (alg === 'OPT') {
        const next = (x) => { const i = ref.indexOf(x, t + 1); return i < 0 ? Infinity : i; };
        victim = frames.slice().sort((a, b) => next(b) - next(a) || frames.indexOf(a) - frames.indexOf(b))[0];
        why = next(victim) === Infinity ? `${victim} bir daha hiç kullanılmayacak` : `${victim} en geç, ${next(victim) + 1}. başvuruda kullanılacak`;
      } else {
        const lastUse = (x) => { let i = t - 1; while (i >= 0 && ref[i] !== x) i--; return i; };
        victim = frames.slice().sort((a, b) => lastUse(a) - lastUse(b))[0];
        why = `${victim} en uzun süredir kullanılmadı (son: ${lastUse(victim) + 1}. başvuru)`;
      }
      const slot = frames.indexOf(victim);
      frames[slot] = p;
      if (alg === 'FIFO') loaded.push(p);
      out.push({ frames: frames.slice(), fault: true, slot, text: `<b>${p}</b> bellekte değil: <b>hata</b>. Kurban <b>${victim}</b>: ${why}.` });
    });
    return out;
  }

  reg('repl', {
    kind: 'custom',
    render() {
      return `<figure class="dg dg-repl" data-dg="repl">
        <div class="dg-tabs">${Object.entries(REPL).map(([k, l], i) => `<button type="button" class="dg-tab${i === 0 ? ' active' : ''}" data-alg="${k}">${l}</button>`).join('')}</div>
        <div class="rp-opts"><span><small>çerçeve:</small> ${[3, 4, 5].map((n) => `<button type="button" class="btn btn-sm${n === 3 ? ' on' : ''}" data-fr="${n}">${n}</button>`).join('')}</span>
          <span><small>dizi:</small> ${Object.entries(REF_SETS).map(([k, s], i) => `<button type="button" class="btn btn-sm${i === 0 ? ' on' : ''}" data-set="${k}">${s.label}</button>`).join('')}</span></div>
        <div class="dg-stage"><div class="table-wrap rp-wrap"><table class="rp-grid"></table></div></div>
        <div class="dg-ctrl"><button class="btn btn-sm" type="button" data-act="prev">◀ Geri</button><span class="dg-count"></span><button class="btn btn-sm btn-primary" type="button" data-act="next">İleri ▶</button><button class="btn btn-sm btn-ghost" type="button" data-act="all">Tümü</button><button class="btn btn-sm btn-ghost" type="button" data-act="reset" title="Başa al">↺</button></div>
        <figcaption class="dg-caption"></figcaption>
      </figure>`;
    },
    init(el) {
      let alg = 'FIFO';
      let n = 3;
      let set = 'book';
      let step = 0;
      let trace = [];
      const ref = () => REF_SETS[set].ref;
      const rebuild = () => { trace = replTrace(ref(), n, alg); step = 0; draw(); };
      const draw = () => {
        const r = ref();
        const shown = trace.slice(0, step);
        const faults = shown.filter((x) => x.fault).length;
        const cell = (i, k) => {
          if (i >= step) return '<td></td>';
          const s = trace[i];
          if (!s.fault) return '<td class="rp-hit"></td>';
          const v = s.frames[k];
          return `<td class="rp-f${s.slot === k ? ' rp-new' : ''}">${v === null ? '' : v}</td>`;
        };
        el.querySelector('.rp-grid').innerHTML =
          `<thead><tr><th></th>${r.map((p, i) => `<th class="${i === step - 1 ? 'rp-cur' : ''}">${p}</th>`).join('')}</tr></thead><tbody>` +
          Array.from({ length: n }, (_, k) => `<tr><th>ç${k}</th>${r.map((_, i) => cell(i, k)).join('')}</tr>`).join('') +
          `<tr class="rp-mark"><th></th>${r.map((_, i) => `<td>${i < step && trace[i].fault ? '●' : ''}</td>`).join('')}</tr></tbody>`;
        // Dar ekranda geçerli sütun görünür kalsın (yalnızca tablo kaydırılır, sayfa değil)
        const wrap = el.querySelector('.rp-wrap');
        const cur = el.querySelector('th.rp-cur');
        if (!cur) wrap.scrollLeft = 0;
        else {
          const wr = wrap.getBoundingClientRect();
          const cr = cur.getBoundingClientRect();
          wrap.scrollLeft += cr.left + cr.width / 2 - (wr.left + wr.width / 2);
        }
        el.querySelector('.dg-count').textContent = `${step} / ${r.length} · hata: ${faults}`;
        el.querySelector('[data-act="prev"]').disabled = step === 0;
        el.querySelector('[data-act="next"]').disabled = step >= r.length;
        el.querySelector('.dg-caption').innerHTML = step === 0
          ? `<b>${REPL[alg]}</b>, ${n} çerçeve. Sütunlar başvurular; yalnızca hata olan sütunlarda çerçevelerin içeriği gösterilir (kitaptaki gibi); kırmızı hücre yeni yüklenen sayfa, ● sayfa hatası. Kurbanı tahmin et, sonra İleri.`
          : step === r.length
            ? `${trace[step - 1].text} <br>Bitti: <b>${REPL[alg]}</b>, ${n} çerçeve → <b>${faults} sayfa hatası</b>.`
            : `${step}. başvuru: ${trace[step - 1].text}`;
      };
      el.addEventListener('click', (ev) => {
        const t = ev.target.closest('[data-alg],[data-fr],[data-set],[data-act]');
        if (!t) return;
        if (t.dataset.alg) { alg = t.dataset.alg; el.querySelectorAll('[data-alg]').forEach((b) => b.classList.toggle('active', b === t)); rebuild(); return; }
        if (t.dataset.fr) { n = Number(t.dataset.fr); el.querySelectorAll('[data-fr]').forEach((b) => b.classList.toggle('on', b === t)); rebuild(); return; }
        if (t.dataset.set) { set = t.dataset.set; el.querySelectorAll('[data-set]').forEach((b) => b.classList.toggle('on', b === t)); rebuild(); return; }
        const a = t.dataset.act;
        if (a === 'next' && step < trace.length) step++;
        if (a === 'prev' && step > 0) step--;
        if (a === 'all') step = trace.length;
        if (a === 'reset') step = 0;
        draw();
      });
      rebuild();
    }
  });

  /* ------------------------------------------------------------ ikinci şans (saat) */

  const CLK = ['A', 'B', 'C', 'D', 'E'];
  reg('clock', {
    kind: 'stepper',
    intro: 'Dairesel kuyrukta beş sayfa; her kutuda sayfanın referans biti. <b>▲</b> saat kolunun yeri: kol A\'da. Yeni sayfa F için kurban aranıyor.',
    html: `<div class="dg-row clk-ring">${CLK.map((p, i) => `<div class="dg-b" data-k="k${i}"><b data-v="n${i}">${p}</b><small>ref = <span data-v="r${i}"></span></small><span class="clk-h" data-v="h${i}"></span></div>`).join('')}</div><p class="dg-note">↻ kuyruk dairesel: E\'den sonra yeniden A · ✱ yeni yüklenen sayfa</p>`,
    initSet: { n0: 'A', n1: 'B', n2: 'C', n3: 'D', n4: 'E', r0: '1', r1: '1', r2: '0', r3: '1', r4: '0', h0: '▲', h1: '', h2: '', h3: '', h4: '' },
    steps: [
      { on: ['k0'], set: { r0: '0', h0: '', h1: '▲' }, text: 'A\'nın biti <b>1</b>: biti 0 yapılır, A bellekte kalır (<b>ikinci şans</b>). Kol B\'ye geçer.' },
      { on: ['k1'], set: { r1: '0', h1: '', h2: '▲' }, text: 'B\'nin biti de <b>1</b>: 0 yapılır, kol C\'ye geçer.' },
      { on: ['k2'], set: { n2: 'F ✱', r2: '1', h2: '', h3: '▲' }, text: 'C\'nin biti <b>0</b>: <b>kurban C</b>. F onun yerine yüklenir (başvurulduğu için biti 1). Kol D\'ye geçer.' },
      { on: ['k3'], set: { r3: '0', h3: '', h4: '▲' }, text: 'Yeni bir hata: G gelsin. D\'nin biti 1: 0 yapılır, kol E\'ye geçer.' },
      { on: ['k4'], set: { n4: 'G ✱', r4: '1', h4: '', h0: '▲' }, text: 'E\'nin biti <b>0</b>: <b>kurban E</b>, yerine G. Kol yeniden A\'ya döner. Biti 1 olan sayfalar bir tur daha bellekte kalabildi.' }
    ]
  });

  /* ------------------------------------------------------------ thrashing grafiği (slayt 10.52) */

  reg('thrash', {
    kind: 'explorer',
    hint: 'Slayt 10.52. Eğrinin iki bölümüne tıkla.',
    html: `<div class="dg-rag"><svg viewBox="0 0 420 220" role="img" aria-label="CPU kullanımı ve çoklu programlama derecesi">
      <line class="th-ax" x1="40" y1="190" x2="405" y2="190"/><line class="th-ax" x1="40" y1="190" x2="40" y2="15"/>
      <text class="th-t" x="222" y="212" text-anchor="middle">çoklu programlama derecesi</text>
      <text class="th-t" x="16" y="105" text-anchor="middle" transform="rotate(-90 16 105)">CPU kullanımı</text>
      <g class="th-seg" data-k="up" tabindex="0" role="button" aria-label="Artan bölüm"><path d="M45 185 C 120 120, 170 50, 245 40"/><text x="150" y="150">ekledikçe artar</text></g>
      <g class="th-seg th-bad" data-k="down" tabindex="0" role="button" aria-label="Thrashing bölümü"><path d="M245 40 C 290 35, 320 150, 400 180"/><text x="335" y="85">thrashing</text></g>
    </svg></div>`,
    info: {
      up: 'Az işlem varken yenisini eklemek CPU\'nun boş kaldığı zamanı doldurur: <b>CPU kullanımı artar</b>.',
      down: 'Bir noktadan sonra işlemlerin çalışma kümeleri belleğe sığmaz: hata oranı fırlar, herkes disk bekler, <b>CPU kullanımı çöker</b>. İS boş CPU\'yu görüp daha çok işlem eklerse durum kötüleşir. Çözüm çoklu programlama derecesini <b>düşürmektir</b>.'
    }
  });

  /* ------------------------------------------------------------ buddy sistemi (slayt 10.61 – 10.62) */

  // Etiketler sabit; C_L'nin dolu kısmı (21/32) ayrı bir çubukla gösterilir
  const bud = (k, label, w) => `<div class="dg-b bd-b" data-k="${k}" style="flex:${w}">${k === 'cl' ? '<i class="bd-fill" data-k="clfill"></i>' : ''}<b>${label}</b></div>`;
  const gap = (w) => `<div class="bd-gap" style="flex:${w}"></div>`;

  reg('buddy', {
    kind: 'stepper',
    intro: 'Slayt 10.61: 256 KB\'lık bitişik parça boşta; çekirdek 21 KB istiyor.',
    html: `<div class="bd">
      <div class="bd-row">${bud('s', '256 KB', 256)}</div>
      <div class="bd-row" data-k="r1">${bud('al', 'A<sub>L</sub> 128', 128)}${bud('ar', 'A<sub>R</sub> 128', 128)}</div>
      <div class="bd-row" data-k="r2">${bud('bl', 'B<sub>L</sub> 64', 64)}${bud('br', 'B<sub>R</sub> 64', 64)}${gap(128)}</div>
      <div class="bd-row" data-k="r3">${bud('cl', 'C<sub>L</sub> 32', 32)}${bud('cr', 'C<sub>R</sub> 32', 32)}${gap(192)}</div>
    </div><p class="dg-note">Kırmızı çubuk: bloğun kullanılan kısmı</p>`,
    initHide: ['r1', 'r2', 'r3', 'clfill'],
    steps: [
      { on: ['s'], text: '21 KB bir üst 2\'nin kuvvetine yuvarlanır: <b>32 KB</b> gerekir. 256 KB çok büyük.' },
      { on: ['al', 'ar'], hide: ['r2', 'r3', 'clfill'], text: '256 KB iki <b>eşe (buddy)</b> bölünür: A<sub>L</sub> ve A<sub>R</sub>, 128\'er KB.' },
      { on: ['bl', 'br'], hide: ['r3', 'clfill'], text: 'A<sub>L</sub> da bölünür: B<sub>L</sub> ve B<sub>R</sub>, 64\'er KB.' },
      { on: ['cl', 'cr'], hide: ['clfill'], text: 'B<sub>L</sub> bölünür: C<sub>L</sub> ve C<sub>R</sub>, 32\'şer KB. Artık uygun boy var.' },
      { on: ['cl'], hide: [], text: 'C<sub>L</sub> isteğe verilir; 21 KB dolu (kırmızı çubuk). 32 − 21 = <b>11 KB iç parçalanma</b>: buddy sisteminin eksisi.' },
      { on: ['cl', 'cr'], hide: ['clfill'], text: 'Çekirdek belleği bırakır. C<sub>L</sub> ve eşi C<sub>R</sub> ikisi de boş.' },
      { on: ['bl', 'br'], hide: ['r3', 'clfill'], text: 'C<sub>L</sub> + C<sub>R</sub> <b>birleşir (coalescing)</b> → B<sub>L</sub>. Eşi B<sub>R</sub> de boş.' },
      { on: ['al', 'ar'], hide: ['r2', 'r3', 'clfill'], text: 'B<sub>L</sub> + B<sub>R</sub> → A<sub>L</sub>. Eşi A<sub>R</sub> de boş.' },
      { on: ['s'], hide: ['r1', 'r2', 'r3', 'clfill'], text: 'A<sub>L</sub> + A<sub>R</sub> → yeniden <b>256 KB</b>. Eşlerin adresleri hesaplanabildiği için birleşme <b>hızlıdır</b>: buddy sisteminin artısı.' }
    ]
  });
})(window.OSLab = window.OSLab || {});
