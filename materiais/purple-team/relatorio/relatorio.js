/* Laboratório Purple Team · fase 5: relatório do exercício. Só lê o que as outras páginas salvaram; a única coisa que marca é a missão de leitura (comum.js). */
(function () {
  'use strict';
  var T = window.PT_TEL, M = window.PT_MOTOR, C = window.PT_PLACAR, ADV = window.PT_ADV, E = window.PT_ESTADO;
  var esc = E.esc, pl = E.pl, pct = E.pct, dur = E.dur, EST = E.EST, CENTRAL = 'centralCiber.governar.v1';
  var NOMES = ['Inexistente', 'Inicial', 'Definido', 'Gerenciado', 'Otimizado'];
  var CALMO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  function sit(e) { return '<span class="sit e-' + e + '">' + E.icone(e) + EST[e].n + '</span>'; }

  /* ---------- dados ---------- */
  var x, modo, nivel = 'normal', rodadas, marca = '';
  function dados(m) {
    var g = E.carregar(), meus = g.est.rodadas.filter(function (r) { return !r.ex; }), o;
    if (m === 'exemplo') o = { cena: { semente: 'mare-01', passos: E.TODOS.slice() }, regras: E.prontas('ajustada'), fontes: {}, andamento: {}, rodadas: E.exemplos() };
    else o = { cena: E.lerCena(), regras: E.lerRegras(), fontes: g.est.fontes, andamento: g.est.andamento, rodadas: meus };
    o.R = C.avaliar({ semente: o.cena.semente, passos: o.cena.passos, regras: o.regras, fontes: o.fontes });
    o.meus = meus.length; return o;
  }
  /* Nível sugerido para o DE-3: cada nível exige todos os critérios dele e dos anteriores. Vai até 3. */
  function de3(o) {
    var c = C.conta(o.R.passos), comp = o.regras.map(function (r) { return M.compilar(r.texto); }).filter(function (r) { return r.ok; });
    var mapa = comp.length > 0 && comp.every(function (r) { return r.tags.some(function (t) { return /^attack\.t\d{4}/i.test(t); }); });
    var cob = o.R.cobertura || 0, n = o.R.niveis.normal, p1 = E.abertas(o).filter(function (i) { return i.pri === 1; }).length;
    var cr = [
      { nv: 1, ok: c.detectado + c.parcial > 0, t: 'Pelo menos um passo do ataque é pego por alguma regra.' },
      { nv: 2, ok: mapa, t: 'Todas as regras válidas apontam uma técnica do MITRE ATT&CK.' },
      { nv: 2, ok: cob >= .5, t: 'Cobertura de pelo menos 50% (hoje ' + pct(o.R.cobertura) + ').' },
      { nv: 3, ok: cob >= .8, t: 'Cobertura de pelo menos 80%.' },
      { nv: 3, ok: p1 === 0, t: 'Nenhuma lacuna de prioridade P1.' },
      { nv: 3, ok: n.certos > 0 && n.falsos <= n.certos, t: 'No nível normal, não há mais alarmes falsos do que certos.' },
      { nv: 3, ok: o.cena.passos.length === 12, t: 'Os 12 passos do ataque estão no cenário.' },
      { nv: 3, ok: o.rodadas.length >= 2, t: 'Pelo menos duas rodadas gravadas, o que mostra reteste.' }
    ], v = 0;
    for (var k = 1; k <= 3; k++) { if (cr.every(function (q) { return q.nv !== k || q.ok; })) v = k; else break; }
    return { nivel: v, criterios: cr };
  }
  function respostaCentral() { var g = E.ler(CENTRAL), r = g && g.respostas && typeof g.respostas === 'object' ? g.respostas['DE-3'] : null; return [0, 1, 2, 3, 4].indexOf(r) >= 0 ? r : null; }

  /* ---------- capa e resumo ---------- */
  var tK;
  function capa() {
    var c = C.conta(x.R.passos), t = 12 - c.fora, ab = E.abertas(x), p1 = ab.filter(function (i) { return i.pri === 1; }).length, med = E.mediana(x.R.niveis.normal.tempo), ruido = x.R.falsos;
    $('#faixa').className = 'faixa' + (modo === 'exemplo' ? '' : ' ok');
    $('#faixa').textContent = modo === 'exemplo' ? 'Relatório de exemplo, com as regras ajustadas do laboratório. Grave as suas rodadas no placar para gerar o seu.' : 'Relatório com as suas regras, o seu cenário e ' + pl(x.rodadas.length, 'rodada gravada', 'rodadas gravadas') + ' neste navegador.';
    $('#titulo').textContent = !t ? 'Nenhum passo do ataque está ligado' : c.detectado === t ? 'A defesa detecta todos os ' + t + ' passos do ataque' : 'A defesa detecta ' + c.detectado + ' de ' + pl(t, 'passo', 'passos') + ' do ataque';
    $('#lead').textContent = !t ? 'Ligue pelo menos um passo no lado vermelho para gerar o relatório.' : ab.length ? (p1 ? 'O mais urgente: ' + pl(p1, 'lacuna de prioridade P1', 'lacunas de prioridade P1') + ' em aberto.' : 'Não há lacuna de prioridade P1, mas ' + pl(ab.length, 'passo ainda pede ajuste.', 'passos ainda pedem ajuste.')) : 'Nenhuma lacuna aberta neste cenário. O próximo passo é repetir o teste com outro cenário para confirmar.';
    $('#meta').textContent = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }) + ' · adversário fictício ' + ADV.nome + ' · cenário ' + x.cena.semente + ' · ' + pl(x.regras.length, 'regra ligada', 'regras ligadas') + (x.R.ruins ? ' (' + x.R.ruins + ' com erro)' : '');
    var k = [[x.R.cobertura === null ? null : Math.round(100 * x.R.cobertura), '%', 'de cobertura'], [ab.length, '', ab.length === 1 ? 'lacuna aberta' : 'lacunas abertas'], [ruido, '', (ruido === 1 ? 'alarme falso' : 'alarmes falsos') + ' no nível normal'], [med === null ? '—' : dur(med), '', 'mediana até detectar, no nível normal']];
    function pinta(f) { $('#kpis').innerHTML = k.map(function (i) { return '<div><b>' + (i[0] === null ? '—' : typeof i[0] === 'number' ? Math.round(i[0] * f) + i[1] : i[0]) + '</b><span>' + i[2] + '</span></div>'; }).join(''); }
    clearInterval(tK); var q = CALMO ? 20 : 0; pinta(q / 20); if (!CALMO) tK = setInterval(function () { q++; pinta(q / 20); if (q >= 20) clearInterval(tK); }, 30);
    if (!t) { $('#resumo').innerHTML = '<li>Sem passos ligados não há o que avaliar.</li>'; return; }
    var l = [], fu = x.R.niveis.furtivo, pegF = Object.keys(fu.tempo).length, a = x.rodadas[0], b = x.rodadas[x.rodadas.length - 1];
    var pt = [[c.detectado, 'é detectado', 'são detectados'], [c.parcial, 'é parcial', 'são parciais'], [c.nao, 'não é detectado', 'não são detectados'], [c.sem, 'está sem visibilidade', 'estão sem visibilidade']].filter(function (i) { return i[0]; }).map(function (i) { return pl(i[0], i[1], i[2]); });
    l.push(c.detectado === t ? 'Cada passo do cenário é pego por uma mesma regra nos três níveis de furtividade, sem mais alarmes falsos do que certos.' : pt.length === 1 ? 'Dos ' + t + ' passos, ' + pt[0] + '.' : 'Dos ' + t + ' passos, ' + pt.slice(0, -1).join(', ') + ' e ' + pt[pt.length - 1] + '.');
    l.push('Quando o ataque é mais discreto, no nível furtivo, alguma regra ainda pega ' + pegF + ' de ' + pl(t, 'passo', 'passos') + '.');
    if (x.rodadas.length > 1) l.push('Da primeira para a última rodada gravada, a cobertura foi de ' + pct(C.cobertura(a.est)) + ' para ' + pct(C.cobertura(b.est)) + ' e os alarmes falsos, de ' + a.falsos + ' para ' + b.falsos + '.' + (a.semente !== b.semente ? ' Os cenários são diferentes, então a comparação é aproximada.' : ''));
    if (ab.length) l.push('Primeira ação recomendada: passo ' + ab[0].p + ', ' + ab[0].a.titulo.charAt(0).toLowerCase() + ab[0].a.titulo.slice(1) + '. ' + ab[0].acao);
    $('#resumo').innerHTML = l.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
  }

  /* ---------- linha do tempo ---------- */
  var tL = [];
  function linha() {
    parar();
    $('#niveis').innerHTML = C.NIV.map(function (n) { return '<button class="btn" data-n="' + n + '" aria-pressed="' + (n === nivel) + '">' + T.NIVEIS[n].nome + '</button>'; }).join('');
    var tp = x.R.niveis[nivel].tempo, pri = x.cena.passos.filter(function (p) { return tp[p] !== undefined; })[0];
    $('#linhaSub').textContent = 'Nível ' + T.NIVEIS[nivel].nome.toLowerCase() + '. ' + (pri ? 'O primeiro passo pego é o ' + pri + (tp[pri] < 1000 ? ', na hora.' : ', ' + dur(tp[pri]) + ' depois de começar.') : 'Nenhum passo é pego.');
    $('#lt').innerHTML = ADV.passos.map(function (p, i) {
      var n = i + 1, s = x.R.passos[n], fora = s.estado === 'fora', peg = tp[n] !== undefined, e = fora ? 'fora' : peg ? 'detectado' : s.estado === 'sem' ? 'sem' : 'nao';
      var rg = peg ? s.niveis[nivel].slice().sort(function (a, b) { return x.R.niveis[nivel].regras[a].demora[n] - x.R.niveis[nivel].regras[b].demora[n]; })[0] : null;
      return '<li class="e-' + e + '"><span class="h">' + esc(p.hora) + '</span><span class="n">' + n + '</span><span class="t"><b>' + esc(p.titulo) + '</b><small>' + esc(E.TAT[p.tat]) + ' · ' + p.id + ' · ' + esc(p.alvo) + (rg ? ' · regra: ' + esc(x.R.niveis[nivel].regras[rg].titulo) : '') + '</small></span><span class="q"><span class="sit">' + E.icone(e) + (fora ? 'Fora do cenário' : peg ? (tp[n] < 1000 ? 'Pego na hora' : 'Pego em ' + dur(tp[n])) : EST[e].n) + '</span></span></li>';
    }).join('');
  }
  function parar() { tL.forEach(clearTimeout); tL = []; $$('#lt .espera').forEach(function (l) { l.classList.remove('espera'); }); $('#tocar').textContent = '▶ Reproduzir'; }
  $('#niveis').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; nivel = b.dataset.n; linha(); $('#niveis [data-n="' + nivel + '"]').focus(); };
  $('#tocar').onclick = function () {
    if (tL.length) return parar(); if (CALMO) return;
    var l = $$('#lt li'); l.forEach(function (i) { i.classList.add('espera'); }); this.textContent = '■ Parar';
    l.forEach(function (i, n) { tL.push(setTimeout(function () { i.classList.remove('espera'); if (n === l.length - 1) parar(); }, 250 + n * 420)); });
  };

  function porNivel() {
    var t = x.cena.passos.length;
    $('#porNivel').innerHTML = '<thead><tr><th>Nível</th><th>Passos pegos</th><th>Alertas certos</th><th>Alarmes falsos</th><th>Mediana até detectar</th></tr></thead><tbody>' + C.NIV.map(function (n) {
      var r = x.R.niveis[n], q = Object.keys(r.tempo).length, m = E.mediana(r.tempo);
      return '<tr><td>' + T.NIVEIS[n].nome + '</td><td>' + q + ' de ' + t + '<span class="trilho"><i style="width:' + (t ? 100 * q / t : 0) + '%"></i></span></td><td>' + r.certos + '</td><td>' + r.falsos + '</td><td>' + (m === null ? '—' : dur(m)) + '</td></tr>'; }).join('') + '</tbody>';
  }

  /* ---------- antes e depois ---------- */
  function agora() { var r = E.resumir(x.R, x.cena, x.fontes, 'Agora', x.regras.length); r.id = 'agora'; return r; }
  function opcoes() {
    rodadas = modo === 'exemplo' ? x.rodadas.slice() : x.rodadas.concat([agora()]);
    var h = rodadas.map(function (r, i) { return '<option value="' + i + '">' + (r.id === 'agora' ? 'Agora (regras atuais)' : (i + 1) + '. ' + esc(r.nome)) + '</option>'; }).join('');
    $('#selA').innerHTML = $('#selB').innerHTML = h; $('#selA').value = 0; $('#selB').value = rodadas.length - 1;
    $('#escolha').hidden = rodadas.length < 2; comparar();
  }
  function comparar() {
    if (rodadas.length < 2) { $('#comp').innerHTML = '<p class="sub">Ainda não há rodada sua gravada para comparar. <a class="nao-imprime" href="../placar/">Gravar uma rodada no placar</a></p>'; return; }
    var a = rodadas[+$('#selA').value], b = rodadas[+$('#selB').value], d = C.comparar(a.est, b.est), ca = C.cobertura(a.est), cb = C.cobertura(b.est), av = [];
    if (a.semente !== b.semente) av.push('os cenários são diferentes (' + a.semente + ' e ' + b.semente + ')'); if (d.fora.length) av.push('nem todos os passos estão ligados nas duas');
    function sinal(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n); }
    $('#comp').innerHTML = '<p class="sub" style="margin-bottom:10px"><b>' + esc(a.nome) + '</b> → <b>' + esc(b.nome) + '</b></p>' + (av.length ? '<p class="alerta">⚠ Compare com cuidado: ' + esc(av.join(' e ')) + '.</p>' : '') +
      '<div class="dif">' + [[ca === null || cb === null ? '—' : sinal(Math.round(100 * cb) - Math.round(100 * ca)), 'pontos de cobertura (' + pct(ca) + ' → ' + pct(cb) + ')'], [d.melhorou.length, 'melhoraram'], [d.piorou.length, 'pioraram'], [sinal(b.falsos - a.falsos), 'alarmes falsos (' + a.falsos + ' → ' + b.falsos + ')']].map(function (i) { return '<div><b>' + i[0] + '</b><span>' + i[1] + '</span></div>'; }).join('') + '</div><div class="mudas">' +
      E.TODOS.map(function (p) { var s = d.melhorou.indexOf(p) >= 0 ? ['sobe', '▲ melhorou'] : d.piorou.indexOf(p) >= 0 ? ['desce', '▼ piorou'] : ['', d.fora.indexOf(p) >= 0 ? 'fora' : 'igual'];
        return '<div class="' + s[0] + '"><span>' + p + '. ' + esc(ADV.passos[p - 1].titulo) + '</span>' + [a, b].map(function (r) { return '<span class="e-' + r.est[p] + '" role="img" aria-label="' + EST[r.est[p]].n + '" title="' + EST[r.est[p]].n + '">' + E.icone(r.est[p]) + '</span>'; }).join('<span aria-hidden="true">→</span>') + '<em>' + s[1] + '</em></div>'; }).join('') + '</div>';
  }
  $('#selA').onchange = $('#selB').onchange = comparar;

  /* ---------- lacunas e Central ---------- */
  function lacunas() {
    var ab = E.abertas(x);
    $('#lac').innerHTML = ab.length ? '<div class="rola"><table class="tab"><thead><tr><th>Prior.</th><th>Passo</th><th>Situação</th><th>O que fazer</th><th>Andamento</th></tr></thead><tbody>' + ab.map(function (i) { return '<tr><td class="pri">P' + i.pri + '</td><td>' + i.p + '. ' + esc(i.a.titulo) + '</td><td>' + sit(i.estado) + '</td><td>' + esc(i.acao) + '</td><td>' + E.AND[i.and] + '</td></tr>'; }).join('') + '</tbody></table></div>'
      : '<ul class="resumo">' + (x.cena.passos.length ? '<li>Nenhuma lacuna aberta neste cenário.</li>' : '') + ['Sortear outro cenário no lado vermelho e rodar de novo.', 'Desligar uma fonte de log no placar para saber quais passos dependem só dela.', 'Repetir o teste sempre que uma regra mudar.'].map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>';
  }
  function central() {
    var d = de3(x), r = respostaCentral();
    $('#de3').innerHTML = '<div class="nv"><b>' + d.nivel + '</b><span>nível sugerido<br>' + NOMES[d.nivel] + '</span></div><div><b>DE-3 · Casos de uso de detecção</b><ul>' + d.criterios.map(function (c) { return '<li class="' + (c.ok ? '' : 'nao') + '"><span class="e-' + (c.ok ? 'detectado' : 'sem') + '">' + '<span class="ic" role="img" aria-label="' + (c.ok ? 'atendido' : 'não atendido') + '">' + (c.ok ? '✓' : '–') + '</span></span><span>Nível ' + c.nv + ': ' + esc(c.t) + '</span></li>'; }).join('') + '</ul>' +
      '<p>' + (r === null ? 'Você ainda não respondeu o DE-3 na Central neste navegador.' : 'A sua resposta na Central é <b>' + r + ' · ' + NOMES[r] + '</b>.') + ' A sugestão não muda as suas respostas.</p>' +
      '<p class="sub">' + (modo === 'exemplo' ? 'Aqui ela usa os dados de exemplo e só ilustra o critério. ' : '') + 'Uma simulação não prova a maturidade de uma empresa, e o nível 4 exige testes contínuos em ambiente real, por isso a sugestão para no 3.</p>' +
      '<p class="nao-imprime"><a class="btn" href="../../central-ciber/governar/#questionario">Abrir o Governar →</a></p></div>';
  }

  /* ---------- montagem ---------- */
  function assinar() { return [E.CENA, E.AZUL, E.STORE, CENTRAL].map(function (k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }).join('|'); }
  function montar(m) {
    modo = m; x = dados(m); marca = assinar();
    $('#mEx').setAttribute('aria-pressed', m === 'exemplo'); $('#mMeu').setAttribute('aria-pressed', m !== 'exemplo');
    capa(); linha(); porNivel(); opcoes(); lacunas(); central();
    if (m !== 'exemplo' && x.meus && window.PT_COMUM) window.PT_COMUM.feita('relatorio');
  }
  $('#mEx').onclick = function () { montar('exemplo'); }; $('#mMeu').onclick = function () { montar('meu'); };
  $('#imprimir').onclick = function () { window.print(); };
  addEventListener('beforeprint', function () { parar(); clearInterval(tK); if (x) { var c = CALMO; CALMO = true; capa(); CALMO = c; } });
  function confere() { if (!document.hidden && marca !== assinar()) montar(modo); }
  addEventListener('focus', confere); document.addEventListener('visibilitychange', confere); addEventListener('pageshow', confere);
  addEventListener('scroll', function () { var h = document.documentElement; $('#progresso').style.width = (100 * h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) + '%'; }, { passive: true });
  window.PTR_ = { get x() { return x; }, de3: de3, dados: dados, montar: montar };
  montar(E.carregar().est.rodadas.some(function (r) { return !r.ex; }) ? 'meu' : 'exemplo');
})();
