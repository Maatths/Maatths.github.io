/* Laboratório Purple Team: barra de páginas, atalhos de teclado com ajuda e missões. Usado em todas as páginas. */
(function () {
  'use strict';
  var RAIZ = new URL('.', document.currentScript.src).href, PAG = document.documentElement.dataset.pagina || 'lab';
  var TEC = 'purpleTeam.teclas.v1', MIS = 'purpleTeam.missoes.v1';
  var CALMO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ler(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function gravar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var PAGINAS = [
    ['lab', '', 'Laboratório', '#a855f7'], ['vermelho', 'vermelho/', 'Lado vermelho', '#f43f5e'], ['azul', 'azul/', 'Lado azul', '#38bdf8'],
    ['placar', 'placar/', 'Placar', '#a855f7'], ['relatorio', 'relatorio/', 'Relatório', '#e879f9'], ['docs', 'docs/', 'Documentação', '#34d399'],
    ['benchmark', 'benchmark/', 'Benchmark', '#fbbf24'], ['briefing', 'briefing/', 'Briefing', '#fb923c'], ['carrossel', 'carrossel/', 'Carrossel', '#60a5fa']
  ];

  /* ---------- ações ---------- */
  function rolar(el) { if (el) el.scrollIntoView({ behavior: CALMO ? 'auto' : 'smooth', block: 'start' }); }
  function clicar(s, alvo) { return function () { var b = $(s); if (!b || b.disabled || b.hidden) return false; if (alvo) { var r = $(alvo).getBoundingClientRect(); if (r.bottom < 200 || r.top > innerHeight * .4) rolar($(alvo)); } b.click(); }; }
  function focar(s) { return function () { var b = $(s); if (!b) return false; b.scrollIntoView({ behavior: CALMO ? 'auto' : 'smooth', block: 'center' }); b.focus({ preventScroll: true }); }; }
  function girar(s) { return function () {                 // passa para a próxima opção de um grupo de botões
    var bs = $$(s), i = bs.findIndex(function (b) { return b.getAttribute('aria-pressed') === 'true'; }); if (!bs.length) return false; bs[(i + 1) % bs.length].click(); }; }
  function secao(d) { return function () {
    var topo = ($('.topo') || {}).offsetHeight || 0, l = $$('main section').filter(function (s) { return s.offsetParent && s.offsetHeight > 60; }).map(function (s) { return { s: s, y: s.getBoundingClientRect().top - topo }; });
    var a = d > 0 ? l.filter(function (x) { return x.y > 24; })[0] : l.filter(function (x) { return x.y < -24; }).pop();
    if (a) rolar(a.s); else scrollTo({ top: d > 0 ? document.documentElement.scrollHeight : 0, behavior: CALMO ? 'auto' : 'smooth' }); }; }
  function vizinho(s, sel, clique) { return function (d) { return function () { var l = $$(s), i = l.findIndex(function (x) { return x.classList.contains(sel); }), n = l[Math.max(0, Math.min(l.length - 1, i + d))]; if (!n) return false; (clique ? $(clique, n) : n).click(); }; }; }

  var regraViz = vizinho('#lista .item', 'sel', '.abre-r');
  function passoRodada(d) { return function () { var p = +$('#pos').value, l = $$('#marcos button').map(function (b) { return { b: b, v: parseFloat(b.style.left) * 10 }; }); var a = d > 0 ? l.filter(function (x) { return x.v > p + 2; })[0] : l.filter(function (x) { return x.v < p - 2; }).pop(); if (!a) return false; a.b.click(); }; }

  /* [teclas, descrição, ação]. Sem ação: a própria página já trata a tecla. */
  var DA_PAGINA = {
    lab: [[['D'], 'Tocar ou pausar o Modo Duelo', clicar('#dTocar', '#duelo')], [['R'], 'Ir para a próxima rodada do duelo', clicar('#dProx', '#duelo')], [['V'], 'Mudar a velocidade do duelo', clicar('#dVel', '#duelo')], [['P'], 'Tocar ou pausar a cadeia de ataque', clicar('#tocar', '#plano')], [['←', '→'], 'Passo anterior ou próximo da cadeia, com ela na tela'], [['B', '/'], 'Buscar na matriz do ATT&CK', focar('#busca')], [['A'], 'Mostrar só as técnicas do adversário', clicar('#soAdv', '#matriz')]],
    vermelho: [[['P'], 'Tocar ou pausar a rodada', clicar('#tocar', '#rodada')], [['V'], 'Mudar a velocidade', clicar('#vel', '#rodada')], [['[', ','], 'Voltar ao passo anterior do ataque', passoRodada(-1)], [[']', '.'], 'Pular para o próximo passo do ataque', passoRodada(1)], [['I'], 'Voltar ao início da rodada', clicar('#zerar', '#rodada')], [['F'], 'Trocar o nível de furtividade', girar('#nivel button')], [['N'], 'Sortear um cenário novo', clicar('#sortear')], [['R'], 'Revelar ou esconder o ataque nos logs', clicar('#revelar', '#logs')], [['B', '/'], 'Buscar nos logs', focar('#busca')]],
    azul: [[['E'], 'Escrever na regra aberta (Esc sai)', focar('#txt')], [['[', ','], 'Abrir a regra anterior', regraViz(-1)], [[']', '.'], 'Abrir a próxima regra', regraViz(1)], [['A'], 'Ver uma versão ajustada da regra', clicar('#verAj', '#bancada')], [['P'], 'Tocar ou pausar a rodada', clicar('#tocar', '#rodada')], [['V'], 'Mudar a velocidade', clicar('#vel', '#rodada')], [['F'], 'Trocar o nível de furtividade', girar('#nivel button')], [['N'], 'Sortear um cenário novo', clicar('#sortear')]],
    placar: [[['G'], 'Rodar e gravar uma rodada', clicar('#gravar')], [['P'], 'Ver a mudança entre duas rodadas', clicar('#tocarC', '#rodadas')], [['C'], 'Baixar as lacunas em CSV', clicar('#csv')]],
    relatorio: [[['P'], 'Reproduzir ou parar a linha do tempo', clicar('#tocar', '#linha')], [['F'], 'Trocar o nível de furtividade', girar('#niveis button')], [['X'], 'Trocar entre o exemplo e as suas rodadas', girar('.barra-r .troca button')], [['I'], 'Imprimir ou salvar em PDF', clicar('#imprimir')]],
    docs: [[['P'], 'Percorrer o caminho dos dados', clicar('#tocar', '#caminho')], [['B', '/'], 'Procurar no glossário', focar('#busca')]],
    benchmark: [[['P'], 'Medir as regras em 20 cenários', clicar('#medir', '#medido')], [['F'], 'Filtrar por situação', girar('#filtro button')], [['A'], 'Abrir ou fechar todos os itens', clicar('#abreTudo', '#itens')]],
    briefing: [[['I'], 'Imprimir ou salvar em PDF', clicar('#imprimir')]],
    carrossel: [[['←', '→'], 'Slide anterior ou próximo'], [['Home', 'End'], 'Primeiro ou último slide'], [['1', '8'], 'Ir direto a um slide, de 1 a 8'], [['P'], 'Avançar sozinho ou pausar'], [['F'], 'Entrar ou sair da tela cheia'], [['L'], 'Voltar ao laboratório', function () { location.href = RAIZ; }]]
  };
  function ir(u) { return function () { location.href = RAIZ + u; }; }
  var GRUPOS = [['Nesta página', DA_PAGINA[PAG] || []]];
  if (PAG !== 'carrossel') GRUPOS.push(
    ['Mover-se na página', [[['J'], 'Próxima seção', secao(1)], [['K'], 'Seção anterior', secao(-1)], [['T'], 'Voltar ao topo', function () { scrollTo({ top: 0, behavior: CALMO ? 'auto' : 'smooth' }); }]]],
    ['Ir para outra página', PAGINAS.map(function (p, i) { return [[String(i + 1)], p[2], ir(p[1])]; })]);
  GRUPOS.push(['Geral', [[['?', 'H'], 'Abrir ou fechar esta ajuda', function () { ajuda(); }], [['M'], 'Ver as missões', function () { missoes(); }], [['Esc'], 'Fechar a janela aberta']]]);
  var MAPA = {}; GRUPOS.forEach(function (g) { g[1].forEach(function (a) { a[0].forEach(function (t) { MAPA[t.toLowerCase()] = a; }); }); });
  if (PAG === 'carrossel') '1234567'.split('').forEach(function (n) { MAPA[n] = MAPA['1']; });

  /* ---------- janelas ---------- */
  function janela(id, titulo, sub) {
    var d = document.createElement('dialog'); d.className = 'dlg'; d.id = id; d.setAttribute('aria-labelledby', id + 'T');
    d.innerHTML = '<header><div><h2 id="' + id + 'T">' + titulo + '</h2><p>' + sub + '</p></div><button class="x" aria-label="Fechar">✕</button></header><div class="corpo"></div><footer></footer>';
    d.onclick = function (e) { if (e.target === d || e.target.closest('.x')) d.close(); };
    document.body.appendChild(d); return d;
  }
  var ligados = ler(TEC) !== false, dA = null, dM = null;
  function kb(ts) { return ts.map(function (t) { return '<kbd>' + esc(t) + '</kbd>'; }).join(''); }
  function ajuda() {
    if (dA && dA.open) return dA.close(); if (dM && dM.open) dM.close();
    if (!dA) {
      dA = janela('dAjuda', 'Atalhos de teclado', 'Aperte uma tecla para ver o que ela faz. Para usar daqui, clique na linha.');
      $('.corpo', dA).innerHTML = '<div class="colunas">' + GRUPOS.map(function (g, i) { return '<section><h3>' + g[0] + '</h3>' + g[1].map(function (a, k) { return '<button class="at" data-g="' + i + '" data-k="' + k + '"' + (a[2] ? '' : ' data-info') + '><span>' + kb(a[0]) + '</span><span>' + esc(a[1]) + '</span></button>'; }).join('') + '</section>'; }).join('') + '</div>';
      $('footer', dA).innerHTML = '<label><input type="checkbox" id="tecLiga"> Atalhos ligados</label><span>Eles não funcionam enquanto você digita num campo.</span>';
      $('.corpo', dA).onclick = function (e) { var b = e.target.closest('.at'); if (!b) return; var a = GRUPOS[b.dataset.g][1][b.dataset.k]; if (!a[2]) return lido(a); dA.close(); if (a[1].indexOf('esta ajuda') < 0) a[2](); };
      $('#tecLiga').onchange = function () { ligados = this.checked; gravar(TEC, ligados); };
      dA.addEventListener('keydown', function (e) {
        if (e.ctrlKey && !e.altKey || e.metaKey || e.key === 'Tab' || e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') return;
        var k = nome(e); if (k === '?' || k === 'h') { e.preventDefault(); e.stopPropagation(); return dA.close(); }
        if (MAPA[k]) { e.preventDefault(); lido(MAPA[k]); }
      });
    }
    $('#tecLiga').checked = ligados; $$('.at.lido', dA).forEach(function (b) { b.classList.remove('lido'); }); dA.showModal();
  }
  function lido(a) { GRUPOS.forEach(function (g, i) { g[1].forEach(function (x, k) { var b = $('.at[data-g="' + i + '"][data-k="' + k + '"]', dA); b.classList.toggle('lido', x === a); if (x === a) b.scrollIntoView({ block: 'nearest' }); }); }); }

  /* ---------- teclado ---------- */
  function nome(e) { return { ArrowLeft: '←', ArrowRight: '→', Escape: 'esc' }[e.key] || e.key.toLowerCase(); }
  function digitando(el) { return !!el && (el.isContentEditable || /^(TEXTAREA|SELECT)$/.test(el.tagName) || el.tagName === 'INPUT' && !/^(checkbox|radio|range|button)$/.test(el.type)); }
  addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.isComposing || !ligados || digitando(e.target)) return;
    var k = nome(e), simbolo = k.length === 1 && !/[a-z0-9]/.test(k);          // no teclado ABNT2 "?" e "/" podem usar AltGr
    if (e.metaKey || (e.ctrlKey || e.altKey) && !(simbolo && e.ctrlKey && e.altKey)) return;
    if ($('dialog[open]')) { if (k === 'm' && dM && dM.open) dM.close(); else if ((k === '?' || k === 'h') && dM && dM.open) ajuda(); return; }
    if ($$('.gaveta').some(function (g) { return !g.hidden; })) return;
    var a = MAPA[k]; if (!a || !a[2] || e.repeat) return;
    e.preventDefault(); var r = a[2](); if (r !== false && k !== '?' && k !== 'h' && k !== 'm') mostrar(k === '/' ? '/' : k.toUpperCase(), a[1]);
  });
  var elT = null, tT;
  function mostrar(t, txt, ok) {
    if (!elT) { elT = document.createElement('div'); elT.className = 'tecla'; elT.setAttribute('role', 'status'); document.body.appendChild(elT); }
    elT.innerHTML = (t ? '<kbd>' + esc(t) + '</kbd>' : '') + '<span>' + esc(txt) + '</span>'; elT.classList.toggle('ok', !!ok);
    elT.classList.add('on'); clearTimeout(tT); tT = setTimeout(function () { elT.classList.remove('on'); }, ok ? 4200 : 1500);
  }

  /* ---------- missões ---------- */
  var MISSOES = [
    ['duelo', 'Ver o duelo até o fim', 'As três rodadas do Modo Duelo.', '#duelo'],
    ['cacador', 'Achar o ataque sem revelar', 'Abra nos logs um evento que seja do ataque.', 'vermelho/#logs'],
    ['regra', 'Consertar uma regra', 'Mude uma das 12 regras até ela pegar o passo sem alarme falso.', 'azul/#bancada'],
    ['doze', 'Pegar os 12 passos', 'Todos os passos do ataque com pelo menos um alerta certo.', 'azul/'],
    ['escuro', 'Deixar a defesa no escuro', 'Desligue um log e veja um passo ficar sem visibilidade.', 'placar/#cobertura'],
    ['cem', 'Chegar a 100% de cobertura', 'Todos os passos detectados nos três níveis.', 'placar/'],
    ['gravar', 'Gravar uma rodada', 'Ela fica no placar para comparar depois.', 'placar/'],
    ['relatorio', 'Ler o relatório das suas rodadas', 'Precisa de uma rodada gravada por você.', 'relatorio/']
  ];
  function feitas() { var f = ler(MIS); return Array.isArray(f) ? MISSOES.map(function (m) { return m[0]; }).filter(function (m) { return f.indexOf(m) >= 0; }) : []; }
  function feita(id) {
    var f = feitas(), m = MISSOES.filter(function (x) { return x[0] === id; })[0]; if (!m || f.indexOf(id) >= 0) return;
    f.push(id); gravar(MIS, f); anel(); if (dM) listar();
    mostrar('', f.length === MISSOES.length ? '🏆 Todas as ' + f.length + ' missões cumpridas!' : '🎯 Missão cumprida: ' + m[1] + ' (' + f.length + ' de ' + MISSOES.length + ')', true); confete(f.length === MISSOES.length ? 160 : 60);
  }
  function anel() { var n = feitas().length, a = $('#mAnel'); if (!a) return; a.style.strokeDashoffset = 44 * (1 - n / MISSOES.length); $('#mConta').textContent = n + '/' + MISSOES.length; $('#btMis').setAttribute('aria-label', 'Missões: ' + n + ' de ' + MISSOES.length + ' cumpridas'); }
  function listar() { var f = feitas(); $('.mis', dM).innerHTML = MISSOES.map(function (m, i) { var ok = f.indexOf(m[0]) >= 0; return '<li class="' + (ok ? 'ok' : '') + '"><i aria-hidden="true">' + (ok ? '✓' : i + 1) + '</i><div><b>' + m[1] + '</b><small>' + (ok ? 'Cumprida. ' : '') + m[2] + '</small></div><a href="' + RAIZ + m[3] + '">' + (ok ? 'Rever' : 'Ir agora') + ' →</a></li>'; }).join(''); }
  function missoes() {
    if (dM && dM.open) return dM.close(); if (dA && dA.open) dA.close();
    if (!dM) {
      dM = janela('dMissoes', 'Missões do laboratório', 'Oito desafios para passar pelo ciclo inteiro: atacar, detectar, medir e melhorar.');
      $('.corpo', dM).innerHTML = '<ol class="mis"></ol>'; $('footer', dM).innerHTML = '<span>O progresso fica só neste navegador.</span><button class="lk-d">Recomeçar</button>';
      $('.lk-d', dM).onclick = function () { gravar(MIS, []); anel(); listar(); };
      $('.mis', dM).onclick = function (e) { if (e.target.closest('a')) dM.close(); };
    }
    listar(); dM.showModal();
  }
  function confete(n) {
    if (CALMO) return; var c = document.createElement('canvas'); c.id = 'confete'; c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
    var g = c.getContext('2d'), cor = ['#f43f5e', '#a855f7', '#38bdf8', '#34d399', '#fbbf24'], ps = [], t0 = performance.now(), ant = t0;
    for (var i = 0; i < n; i++) ps.push({ x: innerWidth - 60 - Math.random() * 220, y: innerHeight - 40, vx: -260 * Math.random() + 60, vy: -520 - Math.random() * 420, r: Math.random() * 6, c: cor[i % 5] });
    (function q(t) { var d = Math.min(.05, (t - ant) / 1000); ant = t; g.clearRect(0, 0, c.width, c.height); g.globalAlpha = Math.max(0, 1 - (t - t0) / 1900); ps.forEach(function (p) { p.vy += 980 * d; p.x += p.vx * d; p.y += p.vy * d; p.r += 6 * d; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-4, -2.5, 8, 5); g.restore(); }); if (t - t0 < 1900) requestAnimationFrame(q); else c.remove(); })(t0);
  }

  /* ---------- barra de páginas ---------- */
  var topo = $('header.topo');
  if (topo) {
    var b = document.createElement('div'); b.className = 'paginas';
    b.innerHTML = '<div class="dentro"><ol aria-label="Páginas do laboratório">' + PAGINAS.map(function (p, i) { return '<li><a href="' + RAIZ + p[1] + '" style="--pc:' + p[3] + '" title="' + p[2] + ' (tecla ' + (i + 1) + ')"' + (p[0] === PAG ? ' aria-current="page"' : '') + '><i></i>' + p[2] + '</a></li>'; }).join('') + '</ol>' +
      '<button class="bt" id="btMis" title="Missões (tecla M)"><svg class="anel" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7"/><circle cx="9" cy="9" r="7" id="mAnel"/></svg><span class="rotulo">Missões</span><span id="mConta" class="mono"></span></button>' +
      '<button class="bt" id="btTec" title="Atalhos de teclado (tecla ?)" aria-label="Atalhos de teclado">⌨<span class="rotulo">Atalhos</span></button></div>';
    topo.appendChild(b); $('#btMis').onclick = missoes; $('#btTec').onclick = ajuda; anel();
    var at = $('.paginas [aria-current]'), ol = $('.paginas ol'); if (at) ol.scrollLeft = at.offsetLeft - ol.offsetLeft - ol.clientWidth / 2 + at.offsetWidth / 2;
  }
  addEventListener('storage', function (e) { if (e.key === MIS) { anel(); if (dM) listar(); } if (e.key === TEC) ligados = ler(TEC) !== false; });

  /* ---------- chegada das seções ---------- */
  if (!CALMO && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('surge'); io.unobserve(e.target); } }); }, { threshold: .05 });
    $$('main section.secao, main section.sec').forEach(function (s) { if (!s.classList.contains('revela') && s.getBoundingClientRect().top > innerHeight) io.observe(s); });
  }
  window.PT_COMUM = { feita: feita, feitas: feitas, ajuda: ajuda, missoes: missoes, mostrar: mostrar, ligados: function () { return ligados; }, GRUPOS: GRUPOS, MAPA: MAPA };
})();
