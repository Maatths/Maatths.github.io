/* Laboratório Purple Team · Modo Duelo: as três rodadas do exemplo, calculadas na hora pelo mesmo motor do placar.
   A tela é uma função da posição (rodada, passo, fração), por isso dá para pausar, pular e voltar. */
(function () {
  'use strict';
  var ADV = window.PT_ADV, E = window.PT_ESTADO, C = window.PT_PLACAR;
  var $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var CALMO = matchMedia('(prefers-reduced-motion: reduce)').matches, esc = E.esc;
  var RD = [
    { n: 'Regras cruas', s: 'sem log de proxy', v: 'crua', f: { proxy: false }, fala: 'A defesa começa com regras simples e não coleta o log de proxy.' },
    { n: 'Mais um log', s: 'entra o proxy, regras iguais', v: 'crua', f: {}, fala: 'Entrou o log de proxy. As regras continuam as mesmas.' },
    { n: 'Regras ajustadas', s: 'reteste do mesmo ataque', v: 'ajustada', f: {}, fala: 'As regras foram ajustadas e o mesmo ataque roda de novo.' }
  ];
  var POS = { atacante: [85, 120], c2: [85, 300], 'vpn-borda-01': [245, 90], 'web-portal-02': [245, 205], 'ws-noc-12': [440, 90], 'jump-01': [440, 205], 'mon-01': [440, 310], 'oss-core-01': [657, 90], 'oss-gerencia-03': [657, 205], 'bkp-01': [657, 310] };
  var FIOS = [['atacante', 'vpn-borda-01'], ['vpn-borda-01', 'web-portal-02'], ['web-portal-02', 'ws-noc-12'], ['ws-noc-12', 'jump-01'], ['jump-01', 'oss-core-01'], ['jump-01', 'oss-gerencia-03'], ['mon-01', 'jump-01'], ['bkp-01', 'oss-gerencia-03'], ['oss-gerencia-03', 'c2']];
  var MOV = { 1: 0, 2: 0, 3: 1, 4: 2, 6: 3, 8: 4, 9: 5, 11: 8, 12: 8 };
  var T0 = 1700, TP = 950, T1 = 1500, TR = T0 + 12 * TP + T1, TOTAL = TR * 3;
  var IC = { detectado: '✓', parcial: '~', nao: '✕', sem: '?' }, COR = { detectado: '#34d399', parcial: '#fbbf24', nao: '#f43f5e', sem: '#f43f5e' };
  var R = null, pb = { t: 0, on: false, vel: 1, ult: 0, viu: 0 }, fios;

  function calcular() {
    if (R) return; var tudo = E.TODOS.slice();
    R = RD.map(function (r) {
      var regras = E.prontas(r.v), a = C.avaliar({ semente: 'mare-01', passos: tudo, regras: regras, fontes: r.f }), N = a.niveis.normal;
      return { cob: Math.round(100 * a.cobertura), falsos: a.falsos, p: tudo.map(function (p) {
        var k = 'p' + p, s = a.passos[p], q = s.niveis.normal.slice().sort(function (x, y) { return N.regras[x].demora[p] - N.regras[y].demora[p]; })[0];
        return { e: s.estado, m: s.motivo, falsos: N.regras[k] ? N.regras[k].falsos : 0, regra: q ? N.regras[q].titulo : null, t: q ? N.regras[q].demora[p] : null }; }) };
    });
    $$('.d-rod b span').forEach(function (s, i) { s.textContent = R[i].cob + '%'; });
  }

  /* ---------- montagem ---------- */
  function montar() {
    $('#dRod').innerHTML = RD.map(function (r, i) { return '<button class="d-rod" data-i="' + i + '"><b>' + (i + 1) + '. ' + r.n + ' <span></span></b>' + r.s + '<i></i></button>'; }).join('');
    $('#dPassos').innerHTML = ADV.passos.map(function (p, i) { return '<button data-n="' + i + '" title="' + esc(p.titulo) + '" aria-label="Passo ' + (i + 1) + ': ' + esc(p.titulo) + '">' + (i + 1) + '<small aria-hidden="true"></small></button>'; }).join('');
    var h = '<rect class="d-zona" x="168" y="42" width="154" height="205" rx="12"/><text class="zt" x="178" y="60">borda</text><rect class="d-zona" x="363" y="42" width="154" height="305" rx="12"/><text class="zt" x="373" y="60">corporativo</text><rect class="d-zona" x="575" y="42" width="165" height="305" rx="12"/><text class="zt" x="585" y="60">núcleo</text>';
    FIOS.forEach(function (f) { var a = POS[f[0]], b = POS[f[1]]; h += '<path class="d-fio" d="' + (f[1] === 'c2' ? 'M657 205 C 560 395, 200 395, 85 300' : 'M' + a + ' L' + b) + '"/>'; });
    Object.keys(POS).forEach(function (k) { var fora = k === 'atacante' || k === 'c2', w = k === 'c2' ? 156 : fora ? 124 : 144; h += '<g class="d-host' + (fora ? ' fora' : '') + '" data-h="' + k + '" transform="translate(' + POS[k] + ')"><rect x="' + -w / 2 + '" y="-19" width="' + w + '" height="38" rx="9"/><text y="5">' + (k === 'atacante' ? 'MARÉ CINZA' : k === 'c2' ? 'servidor externo' : k) + '</text></g>'; });
    h += '<circle class="d-onda" id="dOnda" r="0" opacity="0"/><circle class="d-pac" id="dPac" r="7" opacity="0"/><g class="d-selo" id="dSelo" opacity="0"><circle r="15"/><text y="6"></text></g>';
    $('#dMapa').innerHTML = h; fios = $$('#dMapa .d-fio');
  }

  /* ---------- desenho ---------- */
  var chA = '', chF = '';
  function pinta(t) {
    pb.t = Math.max(0, Math.min(TOTAL, t));
    var fim = pb.t >= TOTAL, r = fim ? 2 : Math.floor(pb.t / TR), x = fim ? TR : pb.t - r * TR, y = (x - T0) / TP;
    var i = Math.floor(y), f = y - i, intro = y < 0, acabou = y >= 12, d = R[r];     // i: passo de 0 a 11
    var feitos = intro ? 0 : acabou ? 12 : i + (f >= .55 ? 1 : 0), cob = 0, fal = 0;
    d.p.forEach(function (p, n) { if (n < feitos) { cob += p.e === 'detectado' ? 1 : p.e === 'parcial' ? .5 : 0; fal += p.falsos; } });
    $('#dCob').textContent = (acabou ? d.cob : Math.round(100 * cob / 12)) + '%'; $('#dFal').textContent = acabou ? d.falsos : fal; $('#dFalC').classList.toggle('zero', acabou && !d.falsos);
    $$('.d-rod').forEach(function (b, n) { b.classList.toggle('on', n === r); b.setAttribute('aria-pressed', n === r); b.querySelector('i').style.transform = 'scaleX(' + (n < r ? 1 : n > r ? 0 : x / TR) + ')'; });
    var ch = r + '|' + feitos + '|' + (intro || acabou ? '' : i); if (ch !== chA) {
      chA = ch;
      $$('#dPassos button').forEach(function (b, n) { var e = n < feitos ? d.p[n].e : ''; b.className = e + (!intro && !acabou && n === i ? ' at' : ''); b.lastChild.textContent = e ? IC[e] : ''; });
      var usa = {}, hs = {}, ate = intro ? -1 : Math.min(11, i); for (var n = 0; n <= ate; n++) { if (MOV[n + 1] !== undefined) usa[MOV[n + 1]] = 1; var a = ADV.passos[n].alvo; if (n < feitos) hs[a] = d.p[n].e === 'detectado' ? 'visto' : 'tomado'; }
      fios.forEach(function (p, n) { p.setAttribute('class', 'd-fio' + (usa[n] ? ' usado' : '')); });
      $$('#dMapa .d-host').forEach(function (g) { var k = g.dataset.h; g.setAttribute('class', 'd-host' + (k === 'atacante' || k === 'c2' ? ' fora' : '') + (hs[k] ? ' ' + hs[k] : '')); });
    }
    fala(r, i, f, intro, acabou, d);
    var pac = $('#dPac'), on = $('#dOnda'), se = $('#dSelo'), meio = !intro && !acabou;
    if (meio) {
      var alvo = POS[ADV.passos[i].alvo], w = MOV[i + 1], q = Math.min(1, f / .5), s = q * q * (3 - 2 * q), pt = { x: alvo[0], y: alvo[1] };
      if (w !== undefined) pt = fios[w].getPointAtLength(fios[w].getTotalLength() * s);
      pac.setAttribute('cx', pt.x); pac.setAttribute('cy', pt.y); pac.setAttribute('r', w === undefined ? 5 + 4 * Math.sin(q * Math.PI * 3) : 7); pac.setAttribute('opacity', f < .52 ? 1 : 0);
      var e = d.p[i].e, z = Math.max(0, (f - .55) / .45); on.setAttribute('cx', alvo[0]); on.setAttribute('cy', alvo[1]); on.setAttribute('stroke', COR[e]); on.setAttribute('r', 18 + 70 * z); on.setAttribute('opacity', z ? 1 - z : 0);
      se.setAttribute('transform', 'translate(' + (alvo[0] + 62) + ' ' + (alvo[1] - 22) + ') scale(' + (z ? Math.min(1, z * 5) : 0) + ')'); se.setAttribute('opacity', z ? 1 : 0); se.firstChild.setAttribute('fill', COR[e]); se.lastChild.textContent = IC[e];
    } else [pac, on, se].forEach(function (g) { g.setAttribute('opacity', 0); });
    $('#dFim').hidden = !fim;
  }
  function fala(r, i, f, intro, acabou, d) {
    var ch = r + '|' + (intro ? 'i' : acabou ? 'f' : i + (f >= .55 ? 'b' : 'a')); if (ch === chF) return; chF = ch;
    var V = $('#dVer'), A = $('#dAzu');
    if (intro) { V.innerHTML = '<small>Rodada ' + (r + 1) + ' de 3</small><b>' + RD[r].n + '</b><p>' + RD[r].fala + '</p>'; A.innerHTML = '<small>Defesa</small><b>Esperando o ataque</b>'; return; }
    if (acabou) { V.innerHTML = '<small>Fim da rodada ' + (r + 1) + '</small><b>' + d.cob + '% de cobertura</b><p>' + E.pl(d.falsos, 'alarme falso', 'alarmes falsos') + ' no nível normal.</p>'; A.innerHTML = '<small>O que muda agora</small><b>' + ['Ligar o log que faltava', 'Ajustar as regras e testar de novo', 'Repetir com outro cenário'][r] + '</b>'; return; }
    var a = ADV.passos[i], p = d.p[i];
    V.innerHTML = '<small>Ataque · passo ' + (i + 1) + ' de 12 · ' + a.id + '</small><b>' + esc(a.titulo) + '</b><p>' + esc(E.TAT[a.tat]) + ' em ' + a.alvo + '</p>';
    if (f < .55) A.innerHTML = '<small>Defesa</small><b>Olhando os logs…</b>';
    else A.innerHTML = '<small>Defesa</small><b style="color:' + COR[p.e] + '">' + IC[p.e] + ' ' + E.EST[p.e].n + '</b><p>' + (p.e === 'sem' ? 'O log deste passo não é coletado.' : p.e === 'nao' ? 'O log existe, mas nenhuma regra pega.' : p.e === 'detectado' ? 'Pego ' + (p.t < 1000 ? 'na hora' : 'em ' + E.dur(p.t)) + '. Regra: ' + esc(p.regra) + '.' : p.m === 'ruido' ? 'A regra pega, mas gera mais alarmes falsos do que certos.' : 'A regra não pega nos três níveis de furtividade.') + '</p>';
  }

  /* ---------- controle ---------- */
  function rotulo() { $('#dTocar').textContent = pb.on ? '⏸ Pausar' : pb.t >= TOTAL ? '↺ Ver de novo' : pb.t > 0 ? '▶ Continuar' : '▶ Tocar o duelo'; }
  function parar() { pb.on = false; rotulo(); }
  function quadro(t) {
    if (!pb.on) return; var dt = Math.min(100, t - pb.ult) * pb.vel; pb.ult = t; pb.viu += dt; pinta(pb.t + dt);
    if (pb.t >= TOTAL) { parar(); if (pb.viu >= TOTAL * .8 && window.PT_COMUM) window.PT_COMUM.feita('duelo'); return; }
    requestAnimationFrame(quadro);
  }
  function preparar(fn) { if (R) return fn(); $('#dIni p').textContent = 'Rodando as regras contra o ataque…'; setTimeout(function () { calcular(); fn(); }, 40); }
  function tocar() {
    if (pb.on) return parar();
    preparar(function () { $('#dIni').hidden = true; if (pb.t >= TOTAL) { pb.t = 0; pb.viu = 0; } pb.on = true; pb.ult = performance.now(); rotulo(); requestAnimationFrame(quadro); });
  }
  function saltar(t) { preparar(function () { $('#dIni').hidden = true; pinta(t); rotulo(); }); }
  montar(); rotulo();
  $('#dTocar').onclick = $('#dComeca').onclick = tocar;
  $('#dProx').onclick = function () { preparar(function () { var r = Math.floor(pb.t / TR); saltar(r >= 2 ? (pb.t >= TOTAL ? 0 : TOTAL) : (r + 1) * TR); if (pb.t >= TOTAL) parar(); }); };
  $('#dVel').onclick = function () { pb.vel = pb.vel === 1 ? 2 : pb.vel === 2 ? 4 : 1; this.textContent = pb.vel + 'x'; };
  $('#dRod').onclick = function (e) { var b = e.target.closest('button'); if (b) saltar(+b.dataset.i * TR); };
  $('#dPassos').onclick = function (e) { var b = e.target.closest('button'); if (b) { parar(); saltar((pb.t >= TOTAL ? 2 : Math.floor(pb.t / TR)) * TR + T0 + (+b.dataset.n + .8) * TP); } };
  if (CALMO) $('#dIni p').textContent = 'Use os números dos passos e as rodadas para ver o resultado sem animação.';
  if (new URLSearchParams(location.search).get('duelo') === '1') setTimeout(function () { $('#duelo').scrollIntoView(); tocar(); }, 400);
  window.PTD_ = { pb: pb, get R() { return R; }, calcular: calcular, pinta: pinta, saltar: saltar, TR: TR, T0: T0, TP: TP, TOTAL: TOTAL };
})();
