/*
 * quiz-view.js — Sınav Pratiği: hocanın sınav biçiminde kısa, kesin cevaplı sorular.
 *
 *   Doğru / Yanlış · Boşluk doldurma · Çoktan seçmeli (test)
 *
 * Sorular js/data/quiz-questions.js'ten gelir. Her sorunun cevabından sonra kısa bir açıklama ve
 * ilgili derse bağlantı çıkar. Yanlış yapılan sorular "Yanlışlarım" havuzuna girer; üst üste iki
 * kez doğru yapılınca havuzdan çıkar.
 *
 * Rota: #/test
 * İlerleme localStorage'da (oslab.quiz.v1) tutulur; erişilemezse sayfa yine çalışır.
 */
(function (OSLab) {
  'use strict';

  const TYPES = { tf: 'Doğru / Yanlış', fill: 'Boşluk doldurma', mc: 'Test' };
  const SIZES = [10, 20, 40, 0];

  const Store = {
    key: 'oslab.quiz.v1',
    data: { q: {}, sessions: 0 },
    load() {
      try {
        const raw = JSON.parse(localStorage.getItem(this.key));
        if (raw) Object.assign(this.data, raw);
      } catch (e) { /* gizli pencere vb. */ }
    },
    save() {
      try { localStorage.setItem(this.key, JSON.stringify(this.data)); } catch (e) { /* yok say */ }
    }
  };
  Store.load();

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const all = () => OSLab.quiz || [];
  const chapters = () => OSLab.lessons.chapters;
  const chOf = (q) => q.lesson.split('/')[0];
  const st = (id) => Store.data.q[id] || null;
  // "Yanlışlarım": son cevabı yanlış olanlar veya yanlıştan sonra henüz iki kez doğru yapılmamışlar
  const isWeak = (id) => { const s = st(id); return !!s && (s.last === 'bad' || (s.streak || 0) < 2 && s.bad > 0); };

  // Boşluk cevabını karşılaştırmak için: küçük harf, Türkçe harfler ASCII karşılığına çevrilir
  // (klavyesi Türkçe olmayan da yazabilsin), noktalama, eksi işaretleri ve boşluklar atılır.
  // Rakam içeren cevaplarda "/" ve "," anlam taşır (1/3 ≠ 13, 8,2 ≠ 82); bunlar korunur, ondalık
  // nokta virgüle çevrilir.
  const TR = { 'ı': 'i', 'ş': 's', 'ğ': 'g', 'ü': 'u', 'ö': 'o', 'ç': 'c', 'â': 'a', 'î': 'i', 'û': 'u' };
  const low = (s) => String(s).toLocaleLowerCase('tr-TR').replace(/i̇/g, 'i').replace(/[ışğüöçâîû]/g, (c) => TR[c]);
  const norm = (s) => low(s).replace(/[\s.,;:!?'"’()\-–−_/]+/g, '');
  const normNum = (s) => low(s).replace(/(\d)\.(?=\d)/g, '$1,').replace(/[\s;:!?'"’()\-–−_]+/g, '').replace(/\.$/, '');
  // 420.940 gibi binlik ayraçlı yazımlar da kabul edilir
  const same = (x, given) => (/\d/.test(x)
    ? normNum(x) === normNum(given) || normNum(x) === normNum(String(given).replace(/\.(?=\d{3}(\D|$))/g, ''))
    : norm(x) === norm(given));

  const S = {
    screen: 'setup',          // setup | run | done
    chs: null,                // seçili bölümler (Set)
    types: new Set(Object.keys(TYPES)),
    size: 20,
    mode: 'mix',              // mix | weak | new
    list: [],
    i: 0,
    answers: [],              // { id, ok, given }
    answered: false
  };

  /* ------------------------------------------------------------ soru seçimi */

  function shuffle(a) {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [r[i], r[j]] = [r[j], r[i]];
    }
    return r;
  }

  // Karıştırırken "Hiçbiri", "İkisi de" gibi şıklar her zaman sonda kalır
  const LASTOPT = /^(hiçbiri|hiçbirine|[iİ]kisi|hepsi|tümü)/i;
  function mcOrder(q) {
    const idx = q.opts.map((_, k) => k);
    const tail = idx.filter((k) => LASTOPT.test(q.opts[k].replace(/<[^>]+>/g, '').trim()));
    return shuffle(idx.filter((k) => !tail.includes(k))).concat(tail);
  }
  const prep = (q) => (q.type === 'mc' ? Object.assign({}, q, { order: mcOrder(q) }) : q);

  function pool() {
    return all().filter((q) => S.chs.has(chOf(q)) && S.types.has(q.type)).filter((q) => {
      if (S.mode === 'weak') return isWeak(q.id);
      if (S.mode === 'new') return !st(q.id);
      return true;
    });
  }

  // Karışık denemede önce hiç çözülmemiş ve yanlış yapılmış sorular gelir, sonra diğerleri
  function pick() {
    const p = pool();
    let ordered;
    if (S.mode === 'mix') {
      const rank = (q) => (isWeak(q.id) ? 0 : !st(q.id) ? 1 : 2);
      ordered = shuffle(p).sort((a, b) => rank(a) - rank(b));
    } else ordered = shuffle(p);
    const n = S.size || ordered.length;
    // Seçilenler bölüm sırasına göre değil, karışık sorulur
    return shuffle(ordered.slice(0, n)).map(prep);
  }

  // Önceki seriyi döndürür; "Cevabım aslında doğru" seriyi bununla geri kurar
  function record(id, ok) {
    const s = Object.assign({ ok: 0, bad: 0, streak: 0 }, st(id));
    const prev = s.streak || 0;
    if (ok) { s.ok++; s.streak = (s.streak || 0) + 1; } else { s.bad++; s.streak = 0; }
    s.last = ok ? 'ok' : 'bad';
    s.day = new Date().toISOString().slice(0, 10);
    Store.data.q[id] = s;
    Store.save();
    return prev;
  }

  /* ------------------------------------------------------------ ekranlar */

  function lessonLink(q) {
    const [c, l] = q.lesson.split('/');
    const ch = chapters().find((x) => x.id === c);
    const ls = ch && ch.lessons.find((x) => x.id === l);
    return ls ? `<a class="qz-lesson" href="#/learn/${c}/${l}">Bölüm ${ch.num} · ${ls.title} ↗</a>` : '';
  }

  function stats() {
    const qs = all();
    const done = qs.filter((q) => st(q.id));
    const weak = qs.filter((q) => isWeak(q.id)).length;
    const ok = done.reduce((a, q) => a + st(q.id).ok, 0);
    const tot = done.reduce((a, q) => a + st(q.id).ok + st(q.id).bad, 0);
    return { total: qs.length, done: done.length, weak, pct: tot ? Math.round((ok / tot) * 100) : null };
  }

  function pageSetup() {
    const s = stats();
    const n = pool().length;
    const chs = chapters().filter((c) => all().some((q) => chOf(q) === c.id));
    const cnt = (filter) => all().filter(filter).length;
    return `
      <section class="card l-chhead">
        <span class="tag">Hocanın sınav biçimi · ${s.total} soru</span>
        <h2>Sınav Pratiği</h2>
        <p>Vizede olduğu gibi <b>doğru / yanlış</b>, <b>boşluk doldurma</b> ve <b>test</b> soruları. Ayrıntıyı yoklar: terimin tam adı, sayılar, "hangisi değildir", doğruya çok benzeyen yanlış ifadeler. Her cevaptan sonra kısa açıklama ve ilgili ders çıkar.</p>
        <div class="qx-stats">
          <div class="mini-stat"><span>Çözülen soru</span><b>${s.done} / ${s.total}</b></div>
          <div class="mini-stat b3"><span>Doğru oranı</span><b>${s.pct === null ? '—' : '%' + s.pct}</b></div>
          <div class="mini-stat b1"><span>Yanlışlarım</span><b>${s.weak}</b></div>
          <div class="mini-stat"><span>Deneme</span><b>${Store.data.sessions || 0}</b></div>
        </div>
      </section>
      <section class="card qz-setup">
        <h3>Bölümler</h3>
        <div class="qz-chips">
          ${chs.map((c) => `<button type="button" class="qz-chip${S.chs.has(c.id) ? ' on' : ''}" data-ch="${c.id}"><b>B${c.num}</b> ${esc(c.title)} <small>${cnt((q) => chOf(q) === c.id)}</small></button>`).join('')}
        </div>
        <div class="btn-row"><button class="btn btn-sm btn-ghost" type="button" data-all="1">Hepsini seç</button><button class="btn btn-sm btn-ghost" type="button" data-all="0">Hiçbirini seçme</button></div>
        <h3>Soru türü</h3>
        <div class="qz-chips">
          ${Object.entries(TYPES).map(([k, t]) => `<button type="button" class="qz-chip${S.types.has(k) ? ' on' : ''}" data-type="${k}">${t} <small>${cnt((q) => q.type === k)}</small></button>`).join('')}
        </div>
        <h3>Hangi sorular?</h3>
        <div class="qz-chips">
          <button type="button" class="qz-chip${S.mode === 'mix' ? ' on' : ''}" data-mode="mix">Karışık deneme <small>önce yeni ve yanlışlar</small></button>
          <button type="button" class="qz-chip${S.mode === 'weak' ? ' on' : ''}" data-mode="weak">Yanlışlarım <small>${s.weak}</small></button>
          <button type="button" class="qz-chip${S.mode === 'new' ? ' on' : ''}" data-mode="new">Hiç çözmediklerim <small>${s.total - s.done}</small></button>
        </div>
        <h3>Kaç soru?</h3>
        <div class="qz-chips">
          ${SIZES.map((k) => `<button type="button" class="qz-chip${S.size === k ? ' on' : ''}" data-size="${k}">${k || 'Tümü'}</button>`).join('')}
        </div>
        <div class="qz-start">
          <button class="btn btn-primary" type="button" data-act="start"${n ? '' : ' disabled'}>Başla ▶</button>
          <span class="hint">${n ? `Bu seçimde ${n} soru var${S.size && n > S.size ? `; ${S.size} tanesi sorulacak` : ''}.` : S.mode === 'weak' && !s.weak ? 'Henüz yanlışın yok. Önce bir karışık deneme çöz.' : S.mode === 'new' && s.done === s.total ? 'Bütün soruları en az bir kez çözdün.' : 'Bu seçimde soru yok.'}</span>
        </div>
      </section>`;
  }

  function qBody(q) {
    const a = S.answered ? S.answers[S.i] : null;
    if (q.type === 'tf') {
      const btn = (v, t, key) => {
        let cls = '';
        if (a) cls = v === q.ans ? ' right' : a.given === v ? ' wrong' : ' dim';
        return `<button type="button" class="qz-opt${cls}" data-tf="${v}"${a ? ' disabled' : ''}><kbd class="qz-kh">${key}</kbd>${t}</button>`;
      };
      return `<p class="qz-q">${q.q}</p><div class="qz-tf">${btn(true, 'Doğru', 'D')}${btn(false, 'Yanlış', 'Y')}</div>`;
    }
    if (q.type === 'mc') {
      return `<p class="qz-q">${q.q}</p><div class="qz-opts">${q.order.map((k, n) => {
        let cls = '';
        if (a) cls = k === q.ans ? ' right' : a.given === k ? ' wrong' : ' dim';
        return `<button type="button" class="qz-opt${cls}" data-mc="${k}"${a ? ' disabled' : ''}><kbd>${'ABCDE'[n]}</kbd><span>${q.opts[k]}</span></button>`;
      }).join('')}</div>`;
    }
    // boşluk: ___ yerine giriş kutusu
    const parts = q.q.split('___');
    const box = a
      ? `<span class="qz-blank ${a.ok ? 'right' : 'wrong'}">${esc(a.given || '—')}</span>`
      : '<input class="qz-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-label="Boşluğa yazılacak cevap">';
    return `<p class="qz-q">${parts[0]}${box}${parts.slice(1).join('___')}</p>
      ${a ? '' : '<div class="btn-row"><button class="btn btn-primary btn-sm" type="button" data-act="check">Kontrol et</button><button class="btn btn-sm btn-ghost" type="button" data-act="skip">Bilmiyorum</button></div>'}`;
  }

  const chNum = (q) => { const ch = chapters().find((x) => x.id === chOf(q)); return ch ? ch.num : '?'; };

  function pageRun() {
    const q = S.list[S.i];
    const a = S.answered ? S.answers[S.i] : null;
    const okN = S.answers.filter((x) => x && x.ok).length;
    const last = S.i === S.list.length - 1;
    return `
      <section class="card qz-run">
        <header class="qz-top">
          <span class="q-num">${S.i + 1} / ${S.list.length}</span>
          <span class="pill qz-type-${q.type}">${TYPES[q.type]}</span>
          <span class="qz-ch">Bölüm ${chNum(q)}</span>
          <span class="qz-score">✓ ${okN}</span>
          <button class="btn btn-sm btn-ghost" type="button" data-act="quit">Bitir</button>
        </header>
        <div class="qz-bar"><i style="width:${((S.i + (a ? 1 : 0)) / S.list.length) * 100}%"></i></div>
        ${qBody(q)}
        ${a ? `<div class="qz-fb ${a.ok ? 'ok' : 'bad'}">
            <b>${a.ok ? '✓ Doğru' : '✗ Yanlış'}</b>
            ${q.type === 'fill' ? `<span>Cevap: <b>${esc(q.ans[0])}</b>${q.ans.length > 1 ? ` <small>(kabul edilenler: ${q.ans.map(esc).join(', ')})</small>` : ''}</span>` : ''}
            ${q.type === 'tf' && !a.ok ? `<span>İfade <b>${q.ans ? 'doğru' : 'yanlış'}</b>.</span>` : ''}
            <p>${q.why}</p>
            ${lessonLink(q)}
            ${q.type === 'fill' && !a.ok && a.given ? '<button class="btn btn-sm btn-ghost" type="button" data-act="accept">Cevabım aslında doğru, doğru say</button>' : ''}
          </div>
          <div class="btn-row"><button class="btn btn-primary" type="button" data-act="next">${last ? 'Sonucu gör' : 'Sonraki soru'} ▶</button><span class="hint qz-kh">Enter</span></div>` : ''}
      </section>`;
  }

  function pageDone() {
    const asked = S.answers.filter(Boolean);
    const skipped = S.list.length - asked.length;
    const ok = asked.filter((x) => x.ok).length;
    const pct = asked.length ? Math.round((ok / asked.length) * 100) : 0;
    const byCh = {};
    asked.forEach((x) => {
      const c = chOf(all().find((q) => q.id === x.id));
      byCh[c] = byCh[c] || [0, 0];
      byCh[c][x.ok ? 0 : 1]++;
    });
    const wrong = asked.filter((x) => !x.ok).map((x) => ({ q: all().find((q) => q.id === x.id), given: x.given }));
    const ansText = (q, v) => (q.type === 'tf' ? (v ? 'Doğru' : 'Yanlış') : q.type === 'mc' ? q.opts[v] : esc(v));
    const order = chapters().map((c) => c.id);
    return `
      <section class="card l-chhead">
        <span class="tag">Deneme bitti</span>
        <h2>${ok} / ${asked.length} doğru · %${pct}</h2>
        ${skipped ? `<p class="hint">${skipped} soru cevaplanmadan bırakıldı; sonuca katılmadı.</p>` : ''}
        <div class="qz-bychap">${Object.entries(byCh).sort((x, y) => order.indexOf(x[0]) - order.indexOf(y[0])).map(([c, [o, b]]) => {
          const ch = chapters().find((x) => x.id === c);
          return `<div class="mini-stat${b ? ' b1' : ' b3'}"><span>B${ch.num} · ${esc(ch.title)}</span><b>${o} / ${o + b}</b></div>`;
        }).join('')}</div>
        <div class="btn-row">
          ${wrong.length ? '<button class="btn btn-primary" type="button" data-act="retry">Yanlışları yeniden çöz</button>' : ''}
          <button class="btn" type="button" data-act="again">Yeni deneme</button>
          <button class="btn btn-ghost" type="button" data-act="setup">Ayarlara dön</button>
        </div>
      </section>
      ${wrong.length ? `<section class="card"><h3>Yanlış yaptıkların</h3>${wrong.map(({ q, given }) => `
        <div class="qz-review">
          <p class="qz-q">${q.type === 'fill' ? q.q.replace('___', '<span class="qz-blank right">' + esc(q.ans[0]) + '</span>') : q.q}</p>
          <p class="qz-given"><b>Senin cevabın:</b> ${given === '' ? '<i>boş bıraktın</i>' : ansText(q, given)}</p>
          ${q.type !== 'fill' ? `<p><b>Doğru cevap:</b> ${ansText(q, q.ans)}</p>` : ''}
          <p class="qz-why">${q.why}</p>${lessonLink(q)}
        </div>`).join('')}</section>` : ''}`;
  }

  /* ------------------------------------------------------------ olaylar */

  let root = null;

  function draw(focus) {
    if (!root) return;
    root.innerHTML = `<div class="qz">${S.screen === 'run' ? pageRun() : S.screen === 'done' ? pageDone() : pageSetup()}</div>`;
    if (focus !== false) {
      const inp = root.querySelector('.qz-in');
      if (inp && window.matchMedia('(min-width: 700px)').matches) inp.focus({ preventScroll: true });
    }
  }

  function start(list, retry) {
    S.list = list;
    S.i = 0;
    S.answers = [];
    S.answered = false;
    S.screen = list.length ? 'run' : 'setup';
    if (list.length && !retry) { Store.data.sessions = (Store.data.sessions || 0) + 1; Store.save(); }
    root.scrollTop = 0;
    draw();
  }

  function answer(given) {
    if (S.answered) return;
    const q = S.list[S.i];
    let ok;
    if (q.type === 'fill') ok = given !== '' && q.ans.some((x) => same(x, given));
    else ok = given === q.ans;
    S.answers[S.i] = { id: q.id, ok, given };
    S.answered = true;
    S.answers[S.i].prev = record(q.id, ok);
    draw();
    const fb = root.querySelector('.qz-fb');
    if (fb) fb.scrollIntoView({ block: 'nearest' });
  }

  function next() {
    if (S.i < S.list.length - 1) { S.i++; S.answered = false; draw(); root.querySelector('.qz-run').scrollIntoView({ block: 'start' }); }
    else { S.screen = 'done'; draw(); root.scrollTop = 0; }
  }

  function onClick(e) {
    const t = e.target;
    const c = t.closest('[data-ch]');
    if (c) { S.chs.has(c.dataset.ch) ? S.chs.delete(c.dataset.ch) : S.chs.add(c.dataset.ch); draw(); return; }
    const al = t.closest('[data-all]');
    if (al) { S.chs = new Set(al.dataset.all === '1' ? chapters().map((x) => x.id) : []); draw(); return; }
    const ty = t.closest('[data-type]');
    if (ty) { S.types.has(ty.dataset.type) ? S.types.delete(ty.dataset.type) : S.types.add(ty.dataset.type); draw(); return; }
    const md = t.closest('[data-mode]');
    if (md) { S.mode = md.dataset.mode; draw(); return; }
    const sz = t.closest('[data-size]');
    if (sz) { S.size = Number(sz.dataset.size); draw(); return; }
    const tf = t.closest('[data-tf]');
    if (tf) { answer(tf.dataset.tf === 'true'); return; }
    const mc = t.closest('[data-mc]');
    if (mc) { answer(Number(mc.dataset.mc)); return; }
    const act = t.closest('[data-act]');
    if (!act) return;
    const a = act.dataset.act;
    if (a === 'start' || a === 'again') start(pick());
    if (a === 'check') answer(root.querySelector('.qz-in').value.trim());
    if (a === 'skip') answer('');
    if (a === 'next') next();
    if (a === 'quit') { S.screen = 'done'; draw(); }
    if (a === 'setup') { S.screen = 'setup'; draw(); }
    if (a === 'retry') {
      const ids = S.answers.filter((x) => x && !x.ok).map((x) => x.id);
      start(shuffle(all().filter((q) => ids.includes(q.id))).map(prep), true);
    }
    if (a === 'accept') {
      const x = S.answers[S.i];
      x.ok = true;
      const s = st(x.id);
      s.bad--; s.ok++; s.last = 'ok'; s.streak = (x.prev || 0) + 1;
      Store.save();
      draw();
    }
  }

  function onKey(e) {
    if (!root || S.screen !== 'run' || e.ctrlKey || e.metaKey || e.altKey) return;
    const q = S.list[S.i];
    const typing = document.activeElement && document.activeElement.classList.contains('qz-in');
    if (e.key === 'Enter') {
      // Odak bir düğme veya bağlantıdaysa Enter onu çalıştırsın
      if (e.target.closest && e.target.closest('button, a')) return;
      e.preventDefault();
      if (S.answered) next();
      else if (typing) answer(document.activeElement.value.trim());
      return;
    }
    if (S.answered || typing) return;
    const k = e.key.toLocaleLowerCase('tr-TR');
    if (q.type === 'tf' && (k === 'd' || k === 'y')) answer(k === 'd');
    if (q.type === 'mc') {
      const n = 'abcde'.indexOf(k) >= 0 ? 'abcde'.indexOf(k) : '12345'.indexOf(k);
      if (n >= 0 && n < q.order.length) answer(q.order[n]);
    }
  }

  function mount(container) {
    root = container;
    if (!S.chs) S.chs = new Set(chapters().map((c) => c.id));
    root.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    OSLab.app.setStatus('ready');
    draw(false);
  }

  function unmount() {
    if (root) root.removeEventListener('click', onClick);
    document.removeEventListener('keydown', onKey);
    root = null;
  }

  OSLab.modules = OSLab.modules || {};
  OSLab.modules.test = {
    num: 'S',
    title: 'Sınav Pratiği',
    subtitle: 'Doğru-yanlış · boşluk doldurma · test',
    mount,
    unmount,
    navigate() { draw(false); }
  };
})(window.OSLab = window.OSLab || {});
