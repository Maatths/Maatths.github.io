/* Laboratório Purple Team · fase 1: base ATT&CK, plano de emulação e matriz */
(function () {
  'use strict';
  var FONTE_REMOTA = 'https://raw.githubusercontent.com/Maatths/Maatths.github.io/dados-attack/attack.json';
  var FONTE_LOCAL = 'dados/attack.json';
  var STORE = 'purpleTeam.v1';
  var ADV = window.PT_ADV;
  var CAPA = /[?&]capa=1/.test(location.search);

  var TAT = {
    'reconnaissance':       { pt: 'Reconhecimento', cor: '#fb7185' },
    'resource-development': { pt: 'Preparação de recursos', cor: '#f472b6' },
    'initial-access':       { pt: 'Acesso inicial', cor: '#f43f5e' },
    'execution':            { pt: 'Execução', cor: '#fb923c' },
    'persistence':          { pt: 'Persistência', cor: '#fbbf24' },
    'privilege-escalation': { pt: 'Escalada de privilégio', cor: '#facc15' },
    'stealth':              { pt: 'Furtividade', cor: '#a3e635' },
    'defense-impairment':   { pt: 'Enfraquecimento da defesa', cor: '#34d399' },
    'credential-access':    { pt: 'Acesso a credenciais', cor: '#2dd4bf' },
    'discovery':            { pt: 'Descoberta', cor: '#22d3ee' },
    'lateral-movement':     { pt: 'Movimento lateral', cor: '#38bdf8' },
    'collection':           { pt: 'Coleta', cor: '#60a5fa' },
    'command-and-control':  { pt: 'Comando e controle', cor: '#818cf8' },
    'exfiltration':         { pt: 'Exfiltração', cor: '#a78bfa' },
    'impact':               { pt: 'Impacto', cor: '#e879f9' }
  };
  var CENTRAL = { identificar: 'Identificar (vulnerabilidades)', detectar: 'Detectar (Mini-SOC)', responder: 'Responder (incidentes)', recuperar: 'Recuperar (crise)' };
  var FASES = [
    { t: 'Fundação e plano', d: 'Base do ATT&CK atualizada toda semana, adversário fictício, cadeia de ataque e matriz navegável.', ar: true },
    { t: 'Lado vermelho', d: 'Telemetria sintética por técnica e uma rodada de ataque rodando ao vivo numa linha do tempo.', ar: true, url: 'vermelho/' },
    { t: 'Lado azul', d: 'Editor de regras no estilo Sigma, motor que roda as regras na telemetria e gabarito com falsos positivos.', ar: true, url: 'azul/' },
    { t: 'Placar purple', d: 'Matriz com detectado, parcial ou sem visibilidade, backlog de lacunas e antes e depois entre rodadas.', ar: true, url: 'placar/' },
    { t: 'Fechamento', d: 'Relatório do exercício, ligação com a Central e documentação interativa.', ar: true, url: 'relatorio/' }
  ];

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function urlMitre(id) { return 'https://attack.mitre.org/techniques/' + id.replace('.', '/') + '/'; }
  function corTat(t) { return (TAT[t] || {}).cor || '#a855f7'; }
  function nomeTat(t) { return (TAT[t] || {}).pt || t; }

  var B = { fonte: null, taticas: [], t: [], porId: {}, subs: {}, versao: '', gerado: '' };
  var est = { passo: 0, tat: '', tocando: null };
  try { var s0 = JSON.parse(localStorage.getItem(STORE)); if (s0) { est.passo = Math.max(0, Math.min(ADV.passos.length - 1, s0.passo | 0)); if (ADV.passos.some(function (p) { return p.tat === s0.tat; })) est.tat = s0.tat; } } catch (e) {}
  function salvar() { try { localStorage.setItem(STORE, JSON.stringify({ passo: est.passo, tat: est.tat })); } catch (e) {} }

  /* ---------- carga ---------- */
  function buscar(url, ms) {
    var c = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (c) c.abort(); }, ms);
    return fetch(url, { signal: c ? c.signal : undefined, cache: 'no-cache' }).then(function (r) {
      clearTimeout(t); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json();
    }).then(function (d) {
      if (!d || !Array.isArray(d.t) || d.t.length < 500 || !Array.isArray(d.taticas) || d.taticas.length < 10) throw new Error('arquivo inválido');
      return d;
    });
  }
  function carregar() {
    var local = /[?&]fonte=local/.test(location.search);
    (local ? Promise.reject(new Error('forçado')) : buscar(FONTE_REMOTA, 7000))
      .then(function (d) { usar(d, 'auto'); })
      .catch(function () { return buscar(FONTE_LOCAL, 20000).then(function (d) { usar(d, 'copia'); }); })
      .catch(function (e) { $('#base').innerHTML = '<span class="ponto"></span>Não foi possível carregar a base do ATT&amp;CK (' + esc(e.message) + '). Recarregue a página.'; });
  }
  function usar(d, fonte) {
    B.fonte = fonte; B.versao = d.versao; B.gerado = d.gerado;
    B.taticas = d.taticas.map(function (x) { return { id: x[0], curto: x[1], nome: x[2] }; });
    B.t = d.t.map(function (r) {
      return { id: r[0], nome: r[1], tats: r[2], sub: !!r[3], plats: r[4] || [], fontes: r[5] || [], resumo: r[6] || '', logs: r[7] || [], estr: r[8] || 0 };
    });
    B.porId = {}; B.subs = {};
    B.t.forEach(function (t) {
      B.porId[t.id] = t;
      if (t.sub) { var p = t.id.split('.')[0]; (B.subs[p] = B.subs[p] || []).push(t); }
    });
    B.t.forEach(function (t) { t.busca = norm([t.id, t.nome, t.fontes.join(' '), t.logs.join(' '), (B.subs[t.id] || []).map(function (s) { return s.id + ' ' + s.nome; }).join(' ')].join(' ')); });
    ADV.passos.forEach(function (p, i) { p.n = i + 1; p.base = B.porId[p.id] || null; });
    window.PT_.B = B;
    statusBase(); contar(); montarFiltros(); montarCadeia(); montarMatriz(); montarFontes();
  }
  function dataBR(iso) { var d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }); }
  function statusBase() {
    var el = $('#base');
    el.className = 'base mono ' + (B.fonte === 'auto' ? 'ok' : 'copia');
    el.innerHTML = '<span class="ponto"></span>ATT&amp;CK v' + esc(B.versao) + ' · base de ' + dataBR(B.gerado) + ' · ' +
      (B.fonte === 'auto' ? 'atualizada toda semana pelo GitHub Actions' : 'cópia local de segurança');
    $('#rodBase').textContent = 'MITRE ATT&CK Enterprise v' + B.versao + ' (' + dataBR(B.gerado) + ')';
  }

  /* ---------- números ---------- */
  function contar() {
    var alvo = { nTat: B.taticas.length, nTec: B.t.filter(function (t) { return !t.sub; }).length, nSub: B.t.filter(function (t) { return t.sub; }).length, nAdv: ADV.passos.length };
    Object.keys(alvo).forEach(function (k) {
      var el = document.getElementById(k), fim = alvo[k], t0 = performance.now();
      if (CAPA) { el.textContent = fim; return; }
      (function passo(t) { var p = Math.min(1, (t - t0) / 1200), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(fim * e); if (p < 1) requestAnimationFrame(passo); })(t0);
    });
  }

  /* ---------- ciclo do hero ---------- */
  function ciclo() {
    var nos = ['cR', 'cB', 'cP'], i = 0, r = 1, bola = $('#bola'), trilha = $('#trilhaCiclo');
    var ang = [-90, 30, 150];
    function pos(a) { var rad = a * Math.PI / 180; return [150 + 112 * Math.cos(rad), 150 + 112 * Math.sin(rad)]; }
    var atual = -90, t0 = null, de = -90, ate = -90;
    function marca() {
      nos.forEach(function (n, j) { document.getElementById(n).classList.toggle('ativo', j === i); });
    }
    function anima(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / 900), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      atual = de + (ate - de) * e;
      var xy = pos(atual); bola.setAttribute('cx', xy[0]); bola.setAttribute('cy', xy[1]);
      var volta = ((atual + 90) % 360 + 360) % 360;
      trilha.style.strokeDashoffset = 704 - 704 * (volta / 360);
      if (p < 1) requestAnimationFrame(anima); else marca();
    }
    function proximo() {
      i = (i + 1) % 3; if (i === 0) { r = r % 3 + 1; $('#rodada').textContent = r; }
      nos.forEach(function (n) { document.getElementById(n).classList.remove('ativo'); });
      de = atual; ate = atual + 120; t0 = null; requestAnimationFrame(anima);
    }
    var xy = pos(-90); bola.setAttribute('cx', xy[0]); bola.setAttribute('cy', xy[1]); marca();
    if (!CAPA && !matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(proximo, 2600);
  }

  /* ---------- adversário e cadeia ---------- */
  function montarAdv() {
    $('#adv').innerHTML = '<div class="selo">' + esc(ADV.codigo) + '<br>fictício</div><div><h3>' + esc(ADV.nome) + '</h3><p>' + esc(ADV.perfil) + '</p>' +
      '<dl><div><dt>Motivação</dt><dd>' + esc(ADV.motivacao) + '</dd></div><div><dt>Alvo</dt><dd>' + esc(ADV.alvo) + '</dd></div>' +
      '<div><dt>Porta de entrada</dt><dd>' + esc(ADV.porta) + '</dd></div><div><dt>Ambiente</dt><dd>' + esc(ADV.plataformas.join(' · ')) + '</dd></div></dl></div>';
  }
  function montarFiltros() {
    var usadas = [];
    ADV.passos.forEach(function (p) { if (usadas.indexOf(p.tat) < 0) usadas.push(p.tat); });
    var h = '<button class="chip' + (est.tat ? '' : ' on') + '" data-tat="">Todas</button>';
    usadas.forEach(function (t) { h += '<button class="chip' + (est.tat === t ? ' on' : '') + '" data-tat="' + t + '" style="--c:' + corTat(t) + '">' + esc(nomeTat(t)) + '</button>'; });
    var box = $('#filtroTat'); box.innerHTML = h;
    box.onclick = function (e) {
      var b = e.target.closest('.chip'); if (!b) return;
      est.tat = b.dataset.tat; salvar();
      $$('.chip', box).forEach(function (c) { c.classList.toggle('on', c === b); });
      aplicarFiltroTat();
      if (est.tat) { var p = ADV.passos.filter(function (x) { return x.tat === est.tat; })[0]; if (p) selecionar(p.n - 1); }
    };
  }
  function aplicarFiltroTat() {
    $$('.passo').forEach(function (li, i) { li.classList.toggle('apagado', !!est.tat && ADV.passos[i].tat !== est.tat); });
  }
  function montarCadeia() {
    var h = '<li class="linha" aria-hidden="true"></li>';
    ADV.passos.forEach(function (p, i) {
      h += '<li class="passo" style="--c:' + corTat(p.tat) + '"><button type="button" data-i="' + i + '" aria-label="Passo ' + p.n + ': ' + esc(p.titulo) + '">' +
        '<span class="bol">' + p.n + '</span><span class="tid">' + esc(p.id) + '</span><span class="tt">' + esc(p.titulo) + '</span></button></li>';
    });
    var ol = $('#cadeia'); ol.innerHTML = h;
    ol.onclick = function (e) { var b = e.target.closest('button[data-i]'); if (b) { parar(); selecionar(+b.dataset.i); } };
    aplicarFiltroTat();
    selecionar(Math.min(est.passo, ADV.passos.length - 1), true);
  }
  function selecionar(i, inicial) {
    est.passo = i; salvar();
    var lis = $$('.passo');
    lis.forEach(function (li, j) { li.classList.toggle('sel', j === i); li.classList.toggle('feito', j < i); });
    var linha = $('.cadeia .linha'), alvo = lis[i];
    if (linha && alvo) linha.style.width = Math.max(0, alvo.offsetLeft + alvo.offsetWidth / 2 - 20) + 'px';
    if (alvo && !inicial) { var w = $('.trilha-wrap'); w.scrollTo({ left: alvo.offsetLeft - w.clientWidth / 2 + alvo.offsetWidth / 2, behavior: 'smooth' }); }
    ficha(ADV.passos[i]);
  }
  function ficha(p) {
    var b = p.base || {}, c = corTat(p.tat), outras = (b.tats || []).filter(function (t) { return t !== p.tat; });
    var f = $('#ficha');
    f.style.setProperty('--c', c);
    f.innerHTML =
      '<div class="topo-f"><span class="tag c">Passo ' + p.n + ' de ' + ADV.passos.length + '</span><h3>' + esc(p.titulo) + '</h3>' +
      '<span class="tag c">' + esc(nomeTat(p.tat)) + '</span><span class="tag ' + norm(p.sev) + '">severidade ' + esc(p.sev) + '</span>' +
      '<span class="tag mono">' + esc(p.hora) + '</span><span class="tag mono">host: ' + esc(p.alvo) + '</span></div>' +
      '<div><h4>Objetivo do adversário</h4><p>' + esc(p.objetivo) + '</p>' +
      '<h4>O que ele faz</h4><p>' + esc(p.acao) + '</p>' +
      '<h4>Técnica no ATT&amp;CK</h4><p><a href="' + urlMitre(p.id) + '" target="_blank" rel="noopener">' + esc(p.id) + ' · ' + esc(b.nome || '') + ' ↗</a>' +
      (outras.length ? ' <span class="en">(também em ' + outras.map(nomeTat).join(', ') + ')</span>' : '') + '</p>' +
      (b.resumo ? '<p class="en">' + esc(b.resumo) + '</p>' : '') + '</div>' +
      '<div><h4>Rastros esperados</h4><ul>' + p.rastros.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
      '<div class="det" style="margin-top:12px"><h4>Ideia de detecção</h4><p>' + esc(p.deteccao) + '</p></div>' +
      (b.logs && b.logs.length ? '<h4>Fontes de log citadas pelo ATT&amp;CK</h4><div class="logs">' + b.logs.map(function (l) { return '<span>' + esc(l) + '</span>'; }).join('') + '</div>' : '') +
      '<h4>Na Central</h4><p><a href="../central-ciber/' + p.central + '/">' + esc(CENTRAL[p.central]) + ' →</a></p></div>' +
      '<div class="nav-f"><button type="button" id="fAnt"' + (p.n === 1 ? ' disabled' : '') + '>← passo anterior</button>' +
      '<button type="button" id="fMat">ver na matriz</button>' +
      '<button type="button" id="fProx"' + (p.n === ADV.passos.length ? ' disabled' : '') + '>próximo passo →</button></div>';
    $('#fAnt').onclick = function () { parar(); if (p.n > 1) selecionar(p.n - 2); };
    $('#fProx').onclick = function () { parar(); if (p.n < ADV.passos.length) selecionar(p.n); };
    $('#fMat').onclick = function () { parar(); $('#busca').value = p.id; filtrarMatriz(); $('#matriz').scrollIntoView({ behavior: 'smooth' }); };
  }
  function tocar() {
    if (est.tocando) { parar(); return; }
    var btn = $('#tocar'); btn.classList.add('on'); btn.textContent = '⏸ Pausar';
    if (est.tat) { est.tat = ''; salvar(); $$('#filtroTat .chip').forEach(function (c, j) { c.classList.toggle('on', j === 0); }); aplicarFiltroTat(); }
    var i = est.passo >= ADV.passos.length - 1 ? 0 : est.passo;
    selecionar(i);
    est.tocando = setInterval(function () {
      i++;
      if (i >= ADV.passos.length) { parar(); return; }
      selecionar(i);
    }, 2600);
  }
  function parar() {
    if (!est.tocando) return;
    clearInterval(est.tocando); est.tocando = null;
    var btn = $('#tocar'); btn.classList.remove('on'); btn.textContent = '▶ Tocar o ataque';
  }

  /* ---------- matriz ---------- */
  function passosDe(id) {
    return ADV.passos.filter(function (p) { return p.id === id || p.id.split('.')[0] === id; }).map(function (p) { return p.n; });
  }
  function montarMatriz() {
    var plats = {};
    B.t.forEach(function (t) { t.plats.forEach(function (p) { plats[p] = 1; }); });
    $('#plat').innerHTML = '<option value="">Todas as plataformas</option>' + Object.keys(plats).sort().map(function (p) { return '<option>' + esc(p) + '</option>'; }).join('');
    var h = '';
    B.taticas.forEach(function (ta) {
      var lista = B.t.filter(function (t) { return !t.sub && t.tats.indexOf(ta.curto) >= 0; }).sort(function (a, b) { return a.nome.localeCompare(b.nome); });
      h += '<div class="col" style="--c:' + corTat(ta.curto) + '"><h5>' + esc(nomeTat(ta.curto)) + '<small>' + esc(ta.id) + ' · ' + lista.length + ' técnicas</small></h5>';
      lista.forEach(function (t) {
        var ps = passosDe(t.id), ns = (B.subs[t.id] || []).length;
        h += '<button type="button" class="cel' + (ps.length ? ' adv' : '') + '" data-id="' + t.id + '">' +
          '<span class="i">' + t.id + '</span><span class="n">' + esc(t.nome) + '</span>' +
          (ps.length ? '<span class="q">#' + ps.join(' #') + '</span>' : (ns ? '<span class="q">' + ns + '</span>' : '')) + '</button>';
      });
      h += '</div>';
    });
    var g = $('#grade'); g.innerHTML = h;
    g.onclick = function (e) { var c = e.target.closest('.cel'); if (c) gaveta(c.dataset.id); };
    $('#busca').oninput = filtrarMatriz; $('#plat').onchange = filtrarMatriz; $('#soAdv').onchange = filtrarMatriz;
    filtrarMatriz();
  }
  function marcar(txt, q) {
    var e = esc(txt); if (!q) return e;
    var n = norm(txt), i = n.indexOf(q); if (i < 0) return e;
    return esc(txt.slice(0, i)) + '<mark>' + esc(txt.slice(i, i + q.length)) + '</mark>' + esc(txt.slice(i + q.length));
  }
  function filtrarMatriz() {
    var q = norm($('#busca').value.trim()), pl = $('#plat').value, so = $('#soAdv').checked, vis = 0, total = 0, vistos = {};
    $$('#grade .cel').forEach(function (c) {
      var t = B.porId[c.dataset.id], ok = true;
      if (q && t.busca.indexOf(q) < 0) ok = false;
      if (pl && t.plats.indexOf(pl) < 0) ok = false;
      if (so && !c.classList.contains('adv')) ok = false;
      c.classList.toggle('fora', !ok);
      $('.n', c).innerHTML = marcar(t.nome, q);
      if (!vistos[t.id]) { vistos[t.id] = 1; total++; if (ok) vis++; }
    });
    $('#contagem').textContent = vis + ' de ' + total + ' técnicas';
  }
  function gaveta(id) {
    var t = B.porId[id]; if (!t) return;
    var ps = ADV.passos.filter(function (p) { return p.id === id || p.id.split('.')[0] === id; });
    var subs = B.subs[id] || [];
    $('#gConteudo').innerHTML =
      '<span class="tag mono">' + esc(t.id) + '</span> ' + t.tats.map(function (x) { return '<span class="tag c" style="--c:' + corTat(x) + '">' + esc(nomeTat(x)) + '</span>'; }).join(' ') +
      '<h3 id="gTit">' + esc(t.nome) + '</h3><p class="en">' + esc(t.resumo) + '</p>' +
      (ps.length ? '<div class="aviso-adv">Usada pelo adversário ' + esc(ADV.nome) + ' em ' + ps.map(function (p) { return '<a href="#plano" data-passo="' + (p.n - 1) + '">passo ' + p.n + (p.id !== id ? ' (' + esc(p.id) + ')' : '') + '</a>'; }).join(', ') + '.</div>' : '') +
      '<h4>Plataformas</h4><div class="logs">' + (t.plats.length ? t.plats.map(function (p) { return '<span>' + esc(p) + '</span>'; }).join('') : '<span>não informado</span>') + '</div>' +
      '<h4>Componentes de dados para detectar</h4>' + (t.fontes.length ? '<div class="logs">' + t.fontes.map(function (p) { return '<span>' + esc(p) + '</span>'; }).join('') + '</div>' : '<p class="en">O ATT&amp;CK não lista telemetria interna para esta técnica, porque ela costuma acontecer fora do ambiente da empresa.</p>') +
      (t.logs.length ? '<h4>Fontes de log citadas</h4><div class="logs">' + t.logs.map(function (p) { return '<span>' + esc(p) + '</span>'; }).join('') + '</div>' : '') +
      '<h4>Estratégias de detecção no ATT&amp;CK</h4><p>' + t.estr + '</p>' +
      (subs.length ? '<h4>Subtécnicas (' + subs.length + ')</h4><ul class="subs">' + subs.map(function (s) { return '<li><b>' + esc(s.id) + '</b>' + esc(s.nome) + '</li>'; }).join('') + '</ul>' : '') +
      '<h4>Fonte</h4><p><a href="' + urlMitre(t.id) + '" target="_blank" rel="noopener">Abrir no site do MITRE ATT&amp;CK ↗</a></p>';
    var g = $('#gaveta'); if (g.hidden) antes = document.activeElement; g.hidden = false; $('.gaveta-in').scrollTop = 0; $('#gFechar').focus();
    $$('#gConteudo [data-passo]').forEach(function (a) { a.onclick = function () { fecharGaveta(); selecionar(+a.dataset.passo); }; });
  }
  var antes = null;
  function fecharGaveta() { $('#gaveta').hidden = true; if (antes && document.contains(antes)) antes.focus({ preventScroll: true }); }

  /* ---------- fontes de dados ---------- */
  function montarFontes() {
    var c = {};
    B.t.forEach(function (t) { t.fontes.forEach(function (f) { c[f] = (c[f] || 0) + 1; }); });
    var top = Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).slice(0, 10), max = c[top[0]] || 1;
    var cobertas = B.t.filter(function (t) { return t.fontes.length; }).length;
    $('#fontes').innerHTML = '<h3>Onde a defesa precisa olhar</h3><p class="sub" style="margin-bottom:12px">Os 10 componentes de dados que mais aparecem nas estratégias de detecção do ATT&amp;CK. ' +
      cobertas + ' de ' + B.t.length + ' técnicas e subtécnicas têm ao menos um. Clique numa barra para filtrar a matriz.</p>' +
      top.map(function (f) { return '<button type="button" class="barra" data-f="' + esc(f) + '"><span>' + esc(f) + '</span><div><i data-w="' + (100 * c[f] / max).toFixed(1) + '"></i></div><b>' + c[f] + '</b></button>'; }).join('');
    $$('#fontes .barra').forEach(function (b) { b.onclick = function () { $('#busca').value = b.dataset.f; filtrarMatriz(); $('#matriz').scrollIntoView({ behavior: 'smooth' }); }; });
    observar($('#fontes'), function () { $$('#fontes i').forEach(function (i) { i.style.width = i.dataset.w + '%'; }); });
  }

  /* ---------- fases, revelar, progresso ---------- */
  function montarFases() {
    $('#listaFases').innerHTML = FASES.map(function (f, i) {
      return '<li class="' + (f.ar ? 'no-ar' : '') + '"><div class="st">fase ' + (i + 1) + ' · ' + (f.ar ? 'no ar' : 'próxima') + '</div><h3>' + esc(f.t) + '</h3><p>' + esc(f.d) + '</p>' + (f.url ? '<a class="abre-fase" href="' + f.url + '">Abrir →</a>' : '') + '</li>';
    }).join('');
  }
  function observar(el, fn) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { fn(); io.disconnect(); } }); }, { threshold: .15 });
    io.observe(el);
  }
  function revelar() {
    $$('.revela').forEach(function (el) { observar(el, function () { el.classList.add('visivel'); }); });
    var bar = $('#progresso');
    addEventListener('scroll', function () { var h = document.documentElement; bar.style.width = (100 * h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) + '%'; }, { passive: true });
  }

  /* ---------- teclado e eventos ---------- */
  addEventListener('keydown', function (e) {
    if (!$('#gaveta').hidden) { if (e.key === 'Escape') fecharGaveta(); return; }
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    var r = $('#plano').getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    if (e.key === 'ArrowRight' && est.passo < ADV.passos.length - 1) { parar(); selecionar(est.passo + 1); }
    if (e.key === 'ArrowLeft' && est.passo > 0) { parar(); selecionar(est.passo - 1); }
  });
  $('#gFechar').onclick = fecharGaveta;
  $('#gaveta').onclick = function (e) { if (e.target.id === 'gaveta') fecharGaveta(); };
  $('#tocar').onclick = tocar;
  addEventListener('resize', function () { selecionar(est.passo, true); });

  window.PT_ = { B: B, ADV: ADV, est: est, selecionar: selecionar, gaveta: gaveta, filtrarMatriz: filtrarMatriz };
  montarAdv(); montarFases(); revelar(); ciclo(); carregar();
})();
