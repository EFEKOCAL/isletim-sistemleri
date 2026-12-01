/*
 * exam-scope.js — Yaklaşan sınavın kapsamı.
 * Hocanın işlemediği ve sınava girmeyen dersler burada işaretlenir; site bu derslere,
 * kartlarına, sorularına ve üstteki ilerleme çubuğuna "<label>" uyarısı koyar.
 * Sınavdan sonra "active: false" yapmak tüm uyarıları kaldırır.
 *
 *   lessons:  '<bölüm>/<ders>': true                → dersin tamamı kapsam dışı
 *             '<bölüm>/<ders>': { from: 'Başlık' }  → o başlıktan sonraki kısım kapsam dışı
 *   chapters: '<bölüm>': true                       → bölümün tamamı kapsam dışı
 *
 * Geçmiş — Vize (Kasım 2026): Bölüm 4 slayt 4.26'ya kadar dahildi (ch4/kutuphaneler 'Java'dan
 * itibaren, ch4/ortuk, ch4/sorunlar, ch4/os-thread dışarıdaydı); Bölüm 7'nin tamamı dışarıdaydı.
 * Bunların hepsi finalde var: ilk çalışılacak yerler onlar.
 */
(function (OSLab) {
  'use strict';

  OSLab.examScope = {
    active: true,
    exam: 'Final',
    label: 'Final dışı',
    updated: '1 Aralık 2026',
    reason: {},
    // Final için sitedeki hiçbir ders kapsam dışı değil. Hoca bir konuyu finalden çıkarırsa buraya eklenir.
    lessons: {},
    chapters: {}
  };
})(window.OSLab = window.OSLab || {});
