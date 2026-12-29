/* Laboratório Purple Team · briefing */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); }, CALMO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var R = [['1. Regras cruas', 'sem log de proxy', 58, 39], ['2. Mais um log', 'entra o proxy, regras iguais', 67, 71], ['3. Regras ajustadas', 'reteste do mesmo ataque', 100, 0]];
  function pinta(f) { [].forEach.call(document.querySelectorAll('.tres article'), function (a, i) { a.querySelector('.g').textContent = Math.round(R[i][2] * f) + '%'; a.querySelector('.fa').textContent = Math.round(R[i][3] * f); }); }
  $('#tres').innerHTML = R.map(function (r) { return '<article><span>' + r[0] + '<br>' + r[1] + '</span><b class="g"></b><div class="tri" style="--v:' + r[2] / 100 + '"><i></i></div><span><b class="fa"></b> alarmes falsos</span></article>'; }).join('');
  pinta(1);
  if (!CALMO) { var t0 = performance.now(); (function q(t) { var p = Math.max(0, Math.min(1, (t - t0) / 1100)); pinta(1 - Math.pow(1 - p, 3)); if (p < 1) requestAnimationFrame(q); })(t0); }
  addEventListener('beforeprint', function () { pinta(1); });
  $('#imprimir').onclick = function () { window.print(); };
  addEventListener('scroll', function () { var h = document.documentElement; $('#progresso').style.width = (100 * h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) + '%'; }, { passive: true });
})();
