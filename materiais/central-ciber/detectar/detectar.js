/* Mini-SOC · interface: cenário, visão geral, fila de alertas, ajuste de regras, ATT&CK e logs. */
(function () {
  'use strict';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var REDUZ = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CHAVE = 'centralCiber.detectar.v1';
  var MIN = SOC.MIN;

  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return Number(n).toLocaleString('pt-BR'); }
  function clonar(o) { return JSON.parse(JSON.stringify(o)); }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  var rodando = false, relogio = null, recentes = {};
  function contar(el, para, suf) {
    suf = suf || ''; var de = typeof el._v === 'number' ? el._v : 0; el._v = para;
    if (de !== para && !rodando && el.parentNode) {                 // pulso no cartão quando o número muda
      var pn = el.parentNode.classList.contains('kpi') || (el.parentNode.parentNode && el.parentNode.parentNode.classList.contains('metricas')) ? el.parentNode : null;
      if (pn) { pn.classList.remove('pulse'); void pn.offsetWidth; pn.classList.add('pulse'); }
    }
    if (REDUZ || rodando || de === para) { el.textContent = fmt(para) + suf; return; }
    var t0 = performance.now(); cancelAnimationFrame(el._raf);
    (function p(t) { var k = Math.min(1, (t - t0) / 600); el.textContent = fmt(Math.round(de + (para - de) * ease(k))) + suf; if (k < 1) el._raf = requestAnimationFrame(p); })(t0);
  }

  /* ---------- Estado ---------- */
  var salvo = {};
  try { salvo = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) {}
  var cfg = salvo.cfg && salvo.cfg.ataques ? salvo.cfg : clonar(SOC.CONFIG_PADRAO);
  var P = SOC.paramsPadrao();
  if (salvo.P) SOC.REGRAS.forEach(function (r) {
    if (!salvo.P[r.id]) return;
    P[r.id].ativa = salvo.P[r.id].ativa !== false;
    r.params.forEach(function (x) { var v = +salvo.P[r.id][x.k]; if (v >= x.min && v <= x.max) P[r.id][x.k] = v; });
  });
  var triagem = salvo.triagem || {};
  var mostrarGab = salvo.gabarito !== false;
  var dados = null, alertas = [], met = null, arquivoNome = null;
  var filtroStatus = 'todos';
  var fLogs = { texto: '', resultado: '', soAtaque: false, ataque: null, ini: null, fim: null, pag: 0 };

  function persistir() {
    try { localStorage.setItem(CHAVE, JSON.stringify({ cfg: cfg, P: P, triagem: triagem, gabarito: mostrarGab })); } catch (e) {}
  }

  /* ---------- Cenário ---------- */
  function montarCenario() {
    $('#semente').value = cfg.semente;
    $('#usuarios').value = cfg.usuarios; $('#usuariosV').textContent = cfg.usuarios;
    $('#ataquesCfg').innerHTML = Object.keys(SOC.TIPOS).map(function (k) {
      var t = SOC.TIPOS[k];
      return '<div class="atq-cfg"><span>' + t.nome + '<small>' + t.tecnica + '</small></span><span class="qtd" data-k="' + k + '">' +
        '<button data-d="-1" aria-label="Menos">−</button><b>' + (cfg.ataques[k] || 0) + '</b><button data-d="1" aria-label="Mais">+</button></span></div>';
    }).join('');
    $('#gabarito').checked = mostrarGab;
  }
  var tGerar;
  function agendarGerar() { clearTimeout(tGerar); tGerar = setTimeout(gerar, 180); }
  $('#ataquesCfg').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var k = b.parentNode.dataset.k, v = Math.max(0, Math.min(3, (cfg.ataques[k] || 0) + +b.dataset.d));
    cfg.ataques[k] = v; b.parentNode.querySelector('b').textContent = v; agendarGerar();
  });
  $('#usuarios').addEventListener('input', function () { cfg.usuarios = +this.value; $('#usuariosV').textContent = this.value; agendarGerar(); });
  $('#semente').addEventListener('change', function () { cfg.semente = this.value.trim() || 'soc-2026'; gerar(); });
  $('#sortear').addEventListener('click', function () {
    cfg.semente = 'soc-' + Math.random().toString(36).slice(2, 7); $('#semente').value = cfg.semente; gerar();
  });
  $('#gerar').addEventListener('click', function () { cfg.semente = $('#semente').value.trim() || 'soc-2026'; gerar(); });
  $('#gabarito').addEventListener('change', function () { mostrarGab = this.checked; persistir(); renderTudo(); });

  function gerar() {
    arquivoNome = null; $('#bannerArquivo').hidden = true;
    dados = SOC.gerar(cfg);
    limparFiltros();
    persistir(); analisar(true);
  }
  function limparFiltros() { fLogs = { texto: '', resultado: '', soAtaque: false, ataque: null, ini: null, fim: null, pag: 0 }; $('#busca').value = ''; $('#fResultado').value = ''; $('#fAtaque').checked = false; }

  function analisar(animar, origem) {
    var antes = alertas;
    pararReplay();
    alertas = SOC.detectar(dados, P);
    met = SOC.avaliar(dados, alertas);
    prefixos();
    if (origem === 'ajuste') diferenca(antes, alertas);
    else $('#diff').innerHTML = '';
    renderTudo(animar);
  }

  /* ---------- Recorte no tempo (modo ao vivo) ---------- */
  var prefFalhas = [0], metV = null;
  function prefixos() {
    prefFalhas = [0];
    dados.eventos.forEach(function (e, i) { prefFalhas.push(prefFalhas[i] + (e.resultado === 'falha' ? 1 : 0)); });
  }
  function idxAte() {                                   // quantos eventos já aconteceram no relógio atual
    var ev = dados.eventos;
    if (relogio === null) return ev.length;
    var lo = 0, hi = ev.length;
    while (lo < hi) { var m = (lo + hi) >> 1; if (ev[m].ts <= relogio) lo = m + 1; else hi = m; }
    return lo;
  }
  function alertasVis() { return relogio === null ? alertas : alertas.filter(function (a) { return a.disparo <= relogio; }); }
  function metVis() {
    if (relogio === null) return met;
    return SOC.avaliar({ ataques: (dados.ataques || []).filter(function (at) { return at.ini <= relogio; }), rotulado: dados.rotulado }, alertasVis());
  }

  /* ---------- O que mudou ao ajustar uma regra ---------- */
  function diferenca(antes, depois) {
    var velhas = {}, novas = {}, porRegraAntes = {}, porRegraDepois = {};
    antes.forEach(function (a) { velhas[a.chave] = a; porRegraAntes[a.regra] = (porRegraAntes[a.regra] || 0) + 1; });
    depois.forEach(function (a) { novas[a.chave] = a; porRegraDepois[a.regra] = (porRegraDepois[a.regra] || 0) + 1; a.entrou = !velhas[a.chave]; });
    var entraram = depois.filter(function (a) { return a.entrou; }), sairam = antes.filter(function (a) { return !novas[a.chave]; });
    var g = gabAtivo(), h = '';
    var fpE = entraram.filter(function (a) { return a.vp === false; }).length, vpS = sairam.filter(function (a) { return a.vp === true; }).length;
    if (entraram.length) h += '<span class="mais">＋ ' + entraram.length + ' alerta' + (entraram.length > 1 ? 's entraram' : ' entrou') +
      (g ? ' (' + fpE + ' falso' + (fpE === 1 ? '' : 's') + ' positivo' + (fpE === 1 ? '' : 's') + ')' : '') + '</span>';
    if (sairam.length) h += '<span class="menos">－ ' + sairam.length + ' alerta' + (sairam.length > 1 ? 's saíram' : ' saiu') +
      (g ? ' (' + vpS + (vpS === 1 ? ' era ataque real' : ' eram ataques reais') + ')' : '') + '</span>';
    if (!h) h = '<span class="neutro">Nenhum alerta entrou ou saiu com este ajuste</span>';
    $('#diff').innerHTML = h;
    SOC.REGRAS.forEach(function (r) {
      if ((porRegraAntes[r.id] || 0) === (porRegraDepois[r.id] || 0) && !entraram.some(function (a) { return a.regra === r.id; })) return;
      var c = $('.regra[data-r="' + r.id + '"]'); if (!c) return;
      c.classList.remove('pisca'); void c.offsetWidth; c.classList.add('pisca');
    });
  }
  function gabAtivo() { return mostrarGab && dados && dados.rotulado; }

  function renderTudo(animar) {
    metV = metVis();
    document.body.classList.toggle('sem-gab', !gabAtivo());
    kpis(); timeline(animar); gabaritoLista(); topIps(); fila(); metricasRegras(); attack(); logs();
    $('#contAlertas').textContent = alertasVis().length;
  }

  /* ---------- KPIs ---------- */
  function kpis() {
    var box = $('#kpis');
    if (!box.children.length) {
      box.innerHTML = ['Eventos', 'Falhas de login', 'Alertas', 'Ataques detectados', 'Falsos positivos'].map(function (t, i) {
        return '<div class="kpi"><small>' + t + '</small><b id="k' + i + '">0</b><div class="det" id="kd' + i + '"></div></div>';
      }).join('');
    }
    var vis = alertasVis(), lim = idxAte(), falhas = prefFalhas[lim], m = metV || met;
    contar($('#k0'), lim);
    $('#kd0').textContent = relogio !== null ? 'até ' + SOC.hora(relogio) + ', de ' + fmt(dados.eventos.length) : (dados.origem === 'arquivo' ? 'do seu arquivo' : dados.usuarios + ' usuários + ' + dados.admins + ' contas admin');
    contar($('#k1'), falhas); $('#kd1').textContent = (lim ? (falhas / lim * 100).toFixed(1) : 0) + '% dos eventos';
    contar($('#k2'), vis.length);
    var porSev = { critica: 0, alta: 0, media: 0 }; vis.forEach(function (a) { porSev[a.sev]++; });
    $('#kd2').innerHTML = Object.keys(porSev).map(function (s) { return '<span style="color:' + SOC.SEV[s].cor + '">' + porSev[s] + ' ' + SOC.SEV[s].nome.toLowerCase() + (porSev[s] === 1 ? '' : 's') + '</span>'; }).join(' · ');
    if (gabAtivo()) {
      var tot = m.ataques.length;
      $('#k3').innerHTML = m.detectados + '<span style="font-size:15px;color:var(--muted)">/' + tot + '</span>';
      $('#k3').style.color = m.detectados === tot ? 'var(--ok)' : relogio !== null ? 'var(--warn)' : 'var(--bad)';
      $('#kd3').textContent = relogio !== null ? (tot ? 'ataques iniciados até agora' : 'nenhum ataque começou ainda') : tot ? (m.detectados === tot ? 'nenhum ataque escapou' : (tot - m.detectados) + ' escaparam') : 'nenhum ataque injetado';
      contar($('#k4'), m.fp); $('#k4').style.color = m.fp ? 'var(--bad)' : 'var(--ok)';
      $('#kd4').textContent = m.precisao === null ? 'sem alertas' : 'precisão de ' + m.precisao + '%';
    } else {
      $('#k3').textContent = '–'; $('#k3').style.color = ''; $('#kd3').textContent = dados.rotulado ? 'gabarito oculto' : 'arquivo sem gabarito';
      $('#k4')._v = 0; $('#k4').textContent = '–'; $('#k4').style.color = ''; $('#kd4').textContent = dados.rotulado ? 'gabarito oculto' : 'arquivo sem gabarito';
    }
  }

  /* ---------- Linha do tempo ---------- */
  var tl = null;
  function faixa() {
    var ev = dados.eventos;
    if (dados.origem !== 'arquivo') return { ini: SOC.DIA, passo: 15 * MIN, n: 96 };
    var ini = Math.floor(ev[0].ts / 3600000) * 3600000, fim = Math.ceil((ev[ev.length - 1].ts + 1) / 3600000) * 3600000;
    var passo = Math.max(15 * MIN, Math.ceil((fim - ini) / 96 / MIN / 15) * 15 * MIN);
    return { ini: ini, passo: passo, n: Math.ceil((fim - ini) / passo) };
  }
  function timeline(animar) {
    var f = faixa(), bins = [], lim = idxAte(), ev = dados.eventos, vis = alertasVis();
    for (var i = 0; i < f.n; i++) bins.push({ s: 0, f: 0, a: 0, ini: f.ini + i * f.passo });
    for (var j = 0; j < lim; j++) { var e = ev[j], b0 = bins[Math.floor((e.ts - f.ini) / f.passo)]; if (b0) b0[e.resultado === 'sucesso' ? 's' : 'f']++; }
    vis.forEach(function (a) { var b = bins[Math.floor((a.ini - f.ini) / f.passo)]; if (b) b.a++; });
    // a escala usa o dia inteiro, para as barras não "pularem" durante o modo ao vivo
    if (!tl || tl.dados !== dados) {
      var tot = bins.map(function () { return 0; });
      ev.forEach(function (e) { var k = Math.floor((e.ts - f.ini) / f.passo); if (k >= 0 && k < tot.length) tot[k]++; });
      tl = { maxDia: Math.max.apply(null, tot.concat([1])), dados: dados };
    }
    var max = tl.maxDia;
    var X0 = 44, X1 = 992, Y0 = 40, Y1 = 200, bw = (X1 - X0) / f.n, h = '';
    [0, .5, 1].forEach(function (k) {
      var y = Y1 - (Y1 - Y0) * k;
      h += '<line x1="' + X0 + '" x2="' + X1 + '" y1="' + y + '" y2="' + y + '" stroke="#1f2a3d"/>' +
        '<text x="' + (X0 - 6) + '" y="' + (y + 4) + '" text-anchor="end" fill="#5b6478" font-size="11" font-family="Consolas,monospace">' + Math.round(max * k) + '</text>';
    });
    var marcas = Math.max(1, Math.round(f.n / 8)), anima = animar && !REDUZ && relogio === null;
    bins.forEach(function (b, i) {
      var x = X0 + i * bw, hs = (Y1 - Y0) * b.s / max, hf = (Y1 - Y0) * b.f / max;
      var sel = fLogs.ini === b.ini;
      h += '<g class="bin" data-i="' + i + '"><rect class="fundo" x="' + x + '" y="' + Y0 + '" width="' + bw + '" height="' + (Y1 - Y0) + '" fill="' + (sel ? 'rgba(251,191,36,.12)' : 'transparent') + '"/>' +
        '<g class="cresce" style="animation-delay:' + (anima ? i * 5 : 0) + 'ms' + (anima ? '' : ';animation:none') + '">' +
        '<rect x="' + (x + 1) + '" y="' + (Y1 - hs) + '" width="' + Math.max(bw - 2, 1) + '" height="' + hs + '" fill="#38bdf8" fill-opacity=".75"/>' +
        '<rect x="' + (x + 1) + '" y="' + (Y1 - hs - hf) + '" width="' + Math.max(bw - 2, 1) + '" height="' + hf + '" fill="#f87171"/></g></g>';
      if (i % marcas === 0) h += '<text x="' + x + '" y="' + (Y1 + 18) + '" fill="#8b93a7" font-size="11" font-family="Consolas,monospace">' + (dados.origem === 'arquivo' && f.passo > 15 * MIN ? SOC.dataHora(b.ini).slice(0, 11) : SOC.hora(b.ini)) + '</text>';
    });
    if (relogio !== null) {
      var px = X0 + (relogio - f.ini) / f.passo * bw;
      h += '<rect x="' + px + '" y="' + Y0 + '" width="' + Math.max(0, X1 - px) + '" height="' + (Y1 - Y0) + '" fill="rgba(7,11,18,.45)"/>' +
        '<line x1="' + px + '" x2="' + px + '" y1="10" y2="' + Y1 + '" stroke="#38bdf8" stroke-width="2"/>' +
        '<circle cx="' + px + '" cy="' + Y1 + '" r="4" fill="#38bdf8"/>';
    }
    vis.forEach(function (a) {
      var x = X0 + (a.ini - f.ini) / f.passo * bw, cor = SOC.SEV[a.sev].cor;
      h += '<g class="mk' + (recentes[a.n] ? ' pulso' : '') + '" data-n="' + a.n + '"><path d="M' + (x - 6) + ' 14 L' + (x + 6) + ' 14 L' + x + ' 26 Z" fill="' + cor + '" stroke="#0b111c"/><line x1="' + x + '" x2="' + x + '" y1="26" y2="' + Y1 + '" stroke="' + cor + '" stroke-opacity=".25" stroke-dasharray="2 3"/></g>';
    });
    $('#timeline').innerHTML = h;
    tl.bins = bins; tl.f = f; tl.X0 = X0; tl.bw = bw;
  }
  $('#timeline').addEventListener('mousemove', function (e) {
    var tip = $('#tipTl'), mk = e.target.closest('.mk'), bin = e.target.closest('.bin'), html = '';
    if (mk) { var a = alertas[+mk.dataset.n - 1]; html = '<b style="color:' + SOC.SEV[a.sev].cor + '">#' + a.n + ' · ' + esc(SOC.REGRA[a.regra].nome) + '</b>' + esc(a.resumo) + '<br><span class="mut">clique para investigar</span>'; }
    else if (bin) { var b = tl.bins[+bin.dataset.i]; html = '<b>' + SOC.hora(b.ini) + '–' + SOC.hora(b.ini + tl.f.passo) + '</b>' + fmt(b.s) + ' sucessos · <span style="color:var(--bad)">' + fmt(b.f) + ' falhas</span>' + (b.a ? '<br>' + b.a + ' alerta(s) iniciado(s)' : '') + '<br><span class="mut">clique para ver os logs</span>'; }
    if (!html) { tip.hidden = true; return; }
    tip.innerHTML = html; tip.hidden = false;
    var box = $('.tl-wrap').getBoundingClientRect(), x = e.clientX - box.left + 12;
    if (x + tip.offsetWidth > box.width) x = e.clientX - box.left - tip.offsetWidth - 12;
    tip.style.left = Math.max(0, x) + 'px'; tip.style.top = Math.max(0, e.clientY - box.top - 70) + 'px';
  });
  $('#timeline').addEventListener('mouseleave', function () { $('#tipTl').hidden = true; });
  $('#timeline').addEventListener('click', function (e) {
    var mk = e.target.closest('.mk'); if (mk) { abrirAlerta(+mk.dataset.n); return; }
    var bin = e.target.closest('.bin'); if (!bin) return;
    var b = tl.bins[+bin.dataset.i];
    limparFiltros(); fLogs.ini = b.ini; fLogs.fim = b.ini + tl.f.passo;
    abrirAba('logs'); logs(); timeline(false);
  });

  /* ---------- Gabarito e top IPs ---------- */
  function gabaritoLista() {
    var box = $('#gabaritoLista'), m = metV || met;
    if (!dados.rotulado) { box.innerHTML = '<p class="mut">Este arquivo não tem a coluna <code>rotulo</code>, então não há gabarito. Os alertas continuam funcionando.</p>'; return; }
    if (!mostrarGab) { box.innerHTML = '<p class="mut">Gabarito oculto. Tente achar os ataques só pelos alertas e depois marque "Mostrar gabarito".</p>'; return; }
    var futuros = relogio === null ? 0 : (dados.ataques || []).filter(function (at) { return at.ini > relogio; }).length;
    if (!m.ataques.length) { box.innerHTML = '<p class="mut">' + (futuros ? '⏳ ' + futuros + ' ataque' + (futuros > 1 ? 's' : '') + ' ainda vão começar neste dia.' : 'Nenhum ataque injetado neste cenário. Os alertas que aparecerem são falsos positivos.') + '</p>'; return; }
    box.innerHTML = m.ataques.map(function (x) {
      var t = SOC.TIPOS[x.at.tipo], agora = relogio !== null && !x.detectado;
      return '<div class="gab entra' + (agora ? ' ao-vivo' : '') + '" data-a="' + esc(x.at.id) + '"><span class="ic">' + (x.primaria ? '✅' : x.detectado ? '🟡' : agora ? '⏳' : '❌') + '</span>' +
        '<div><b>' + esc(x.at.id) + ' · ' + esc(t ? t.nome : x.at.tipo) + '</b><small>' + esc(x.at.alvo) + ' · ' + esc(x.at.ip) + ' (' + esc(x.at.cidade) + ') · ' + SOC.hora(x.at.ini) + '</small></div>' +
        '<small>' + (x.regras.length ? x.regras.map(function (r) { return '<span class="tag">' + r + '</span>'; }).join(' ') : agora ? '<span style="color:var(--warn)">em andamento</span>' : '<span style="color:var(--bad)">não detectado</span>') + '</small></div>';
    }).join('') + (futuros ? '<p class="mut" style="margin:8px 0 0">⏳ mais ' + futuros + ' ataque' + (futuros > 1 ? 's' : '') + ' ainda vão começar.</p>' : '') +
      '<p class="mut" style="margin:8px 0 0">✅ pego pela regra principal · 🟡 pego só por outra regra · ' + (relogio !== null ? '⏳ em andamento · ' : '') + '❌ escapou</p>';
  }
  $('#gabaritoLista').addEventListener('click', function (e) {
    var g = e.target.closest('.gab'); if (!g) return;
    limparFiltros(); fLogs.ataque = g.dataset.a; abrirAba('logs'); logs();
  });
  function topIps() {
    var c = {}, lim = idxAte();
    for (var i = 0; i < lim; i++) { var e = dados.eventos[i]; if (e.resultado === 'falha') c[e.ip] = (c[e.ip] || 0) + 1; }
    var lista = Object.keys(c).map(function (ip) { return { ip: ip, n: c[ip] }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 7);
    var max = lista.length ? lista[0].n : 1;
    var cid = {}; dados.eventos.forEach(function (e) { if (!cid[e.ip]) cid[e.ip] = e.cidade; });
    $('#topIps').innerHTML = lista.length ? lista.map(function (x) {
      var ext = /^203\.0\.113\./.test(x.ip);
      return '<div class="ipl" data-ip="' + esc(x.ip) + '"><span>' + esc(x.ip) + '<br><small>' + esc(cid[x.ip] || '') + '</small></span><div class="trilho"><i style="width:' + (x.n / max * 100) + '%;background:' + (ext ? 'var(--bad)' : 'var(--accent)') + '"></i></div><b class="mono">' + x.n + '</b></div>';
    }).join('') : '<p class="mut">Nenhuma falha registrada.</p>';
  }
  $('#topIps').addEventListener('click', function (e) {
    var l = e.target.closest('.ipl'); if (!l) return;
    limparFiltros(); fLogs.texto = l.dataset.ip; $('#busca').value = l.dataset.ip; abrirAba('logs'); logs();
  });

  /* ---------- Fila de alertas ---------- */
  function statusDe(a) { return triagem[a.chave] || 'novo'; }
  function fila() {
    var lista = alertasVis().filter(function (a) { return filtroStatus === 'todos' || statusDe(a) === filtroStatus; });
    var h = '<thead><tr><th>#</th><th>Severidade</th><th>Regra</th><th>O que aconteceu</th><th>Início</th><th>Eventos</th><th>Status</th><th class="col-gab">Gabarito</th></tr></thead><tbody>';
    h += lista.map(function (a) {
      var r = SOC.REGRA[a.regra], s = SOC.SEV[a.sev], st = statusDe(a);
      return '<tr data-n="' + a.n + '" class="' + st + (a.entrou || recentes[a.n] ? ' entrou' : '') + '"><td class="mono">' + a.n + '</td>' +
        '<td><span class="sev" style="color:' + s.cor + '"><i style="background:' + s.cor + '"></i>' + s.nome + '</span></td>' +
        '<td><b>' + esc(r.nome) + '</b><br><span class="mono mut">' + r.tecnica + '</span></td>' +
        '<td>' + esc(a.resumo) + '</td><td class="mono">' + SOC.hora(a.ini) + '</td><td class="mono">' + a.eventos.length + '</td>' +
        '<td><span class="stt ' + st + '">' + st + '</span></td>' +
        '<td class="col-gab">' + (a.vp === true ? '<span class="ver vp">verdadeiro</span>' : a.vp === false ? '<span class="ver fp">falso positivo</span>' : '–') + '</td></tr>';
    }).join('');
    if (!lista.length) h += '<tr><td colspan="8" class="mut" style="text-align:center;padding:24px">' + (alertas.length ? 'Nenhum alerta com este status.' : 'Nenhum alerta. Ajuste as regras ou injete ataques no cenário.') + '</td></tr>';
    $('#fila').innerHTML = h + '</tbody>';
  }
  $('#fila').addEventListener('click', function (e) { var tr = e.target.closest('tr[data-n]'); if (tr) abrirAlerta(+tr.dataset.n); });
  $('#filtroStatus').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    filtroStatus = b.dataset.f; $$('#filtroStatus button').forEach(function (x) { x.classList.toggle('ativo', x === b); }); fila();
  });

  /* ---------- Gaveta de investigação ---------- */
  var alertaAberto = null;
  var EXPLICA_FP = {
    BF: 'Provavelmente um usuário que esqueceu a senha e insistiu. Limite baixo demais pega comportamento humano normal.',
    PS: 'Vários usuários errando a senha atrás do mesmo IP (por exemplo, o NAT do escritório).',
    SF: 'Usuário que errou a senha várias vezes e acertou depois: comportamento comum com limite baixo.',
    VI: 'Deslocamento real, como um voo doméstico. Com velocidade máxima baixa, viagens legítimas viram alerta.',
    MF: 'Notificações negadas por engano pelo próprio usuário.',
    PH: 'Acesso administrativo legítimo, como um plantão. Confirme se havia mudança aprovada.'
  };
  function abrirAlerta(n) {
    var a = alertas[n - 1]; if (!a) return;
    alertaAberto = a;
    var r = SOC.REGRA[a.regra], s = SOC.SEV[a.sev], st = statusDe(a), ev = dados.eventos;
    $('#gTitulo').innerHTML = '<span style="color:' + s.cor + '">#' + a.n + ' · ' + s.nome + '</span> · ' + esc(r.nome);
    var gab = '';
    if (gabAtivo()) {
      gab = a.vp ? '<div class="caixa vp">✅ <b>Verdadeiro positivo.</b> Eventos do ataque ' + a.ataques.map(function (id) {
          var at = dados.ataques.filter(function (x) { return x.id === id; })[0]; return esc(id) + ' (' + esc(at && SOC.TIPOS[at.tipo] ? SOC.TIPOS[at.tipo].nome : '') + ')';
        }).join(', ') + '.</div>'
        : '<div class="caixa fp">⚠️ <b>Falso positivo.</b> Nenhum evento deste alerta pertence a um ataque injetado. ' + EXPLICA_FP[a.regra] + '</div>';
    }
    var lista = a.eventos.slice(0, 80).map(function (id) { return ev[id]; });
    $('#gCorpo').innerHTML =
      '<p style="margin-top:0">' + esc(a.resumo) + '</p>' +
      '<p class="mut" style="margin:0">' + esc(r.desc) + '</p>' +
      '<p style="margin:8px 0 0"><a href="https://attack.mitre.org/techniques/' + r.tecnica.replace('.', '/') + '/" target="_blank" rel="noopener">MITRE ATT&amp;CK ' + r.tecnica + ' · ' + esc(r.tecnicaNome) + ' ↗</a></p>' +
      '<h4>Triagem</h4><div class="triagem" id="gTriagem">' + ['novo', 'investigando', 'fechado'].map(function (x) {
        return '<button class="btn small' + (x === st ? ' ativo' : '') + '" data-s="' + x + '">' + x + '</button>';
      }).join('') + '</div>' +
      (gab ? '<h4>Gabarito</h4>' + gab : '') +
      '<h4>Resposta sugerida</h4><ol>' + r.resposta.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' +
      '<h4>Eventos que dispararam o alerta (' + a.eventos.length + ')</h4>' +
      '<div class="tabela-wrap"><table class="mini-tab logs"><thead><tr><th>Horário</th><th>Usuário</th><th>IP</th><th>Cidade</th><th>Resultado</th><th>Detalhe</th></tr></thead><tbody>' +
      lista.map(function (e) {
        return '<tr class="' + (gabAtivo() && e.ataque ? 'atq' : '') + '"><td>' + SOC.dataHora(e.ts).slice(6) + '</td><td>' + esc(e.usuario) + '</td><td>' + esc(e.ip) + '</td><td>' + esc(e.cidade) + '</td><td class="' + e.resultado + '">' + e.resultado + '</td><td>' + esc(e.motivo || e.mfa) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      (a.eventos.length > 80 ? '<p class="mut">Mostrando 80 de ' + a.eventos.length + '.</p>' : '') +
      '<p style="margin-top:14px"><button class="btn small" id="gLogs">Ver o contexto nos logs →</button></p>';
    $('#gaveta').hidden = false; $('#veu').hidden = false;
    $('#fecharGaveta').focus();
  }
  function fecharGaveta() { $('#gaveta').hidden = true; $('#veu').hidden = true; alertaAberto = null; }
  $('#fecharGaveta').addEventListener('click', fecharGaveta);
  $('#veu').addEventListener('click', fecharGaveta);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#gaveta').hidden) fecharGaveta(); });
  $('#gCorpo').addEventListener('click', function (e) {
    var b = e.target.closest('#gTriagem button');
    if (b && alertaAberto) {
      if (b.dataset.s === 'novo') delete triagem[alertaAberto.chave]; else triagem[alertaAberto.chave] = b.dataset.s;
      persistir(); $$('#gTriagem button').forEach(function (x) { x.classList.toggle('ativo', x === b); }); fila(); return;
    }
    if (e.target.id === 'gLogs' && alertaAberto) {
      var a = alertaAberto; limparFiltros();
      fLogs.texto = a.regra === 'PS' || a.regra === 'BF' || a.regra === 'SF' ? a.ip : a.usuario;
      fLogs.ini = a.ini - 30 * MIN; fLogs.fim = a.fim + 30 * MIN;
      $('#busca').value = fLogs.texto; fecharGaveta(); abrirAba('logs'); logs();
    }
  });

  /* ---------- Regras ---------- */
  function montarRegras() {
    var cores = { BF: '#fbbf24', PS: '#fb923c', SF: '#f87171', VI: '#38bdf8', MF: '#a78bfa', PH: '#f472b6' };
    $('#listaRegras').innerHTML = SOC.REGRAS.map(function (r) {
      return '<div class="card regra" data-r="' + r.id + '" style="--c:' + cores[r.id] + '">' +
        '<div class="topo"><div><span class="tec" style="color:' + cores[r.id] + '">' + r.id + ' · ' + r.tecnica + '</span><h3>' + esc(r.nome) + '</h3>' +
        '<span class="sev" style="color:' + SOC.SEV[r.sev].cor + '"><i style="background:' + SOC.SEV[r.sev].cor + '"></i>' + SOC.SEV[r.sev].nome + '</span></div>' +
        '<label class="switch" title="Ativar ou desativar a regra"><input type="checkbox" data-ativa="' + r.id + '"><span></span></label></div>' +
        '<p>' + esc(r.desc) + '</p>' +
        r.params.map(function (x) {
          return '<div class="param" data-p="' + x.k + '"><span>' + esc(x.nome) + '</span><input type="range" min="' + x.min + '" max="' + x.max + '" step="' + x.passo + '" data-r="' + r.id + '" data-k="' + x.k + '"><b></b></div>';
        }).join('') +
        '<div class="metricas"><div><small>Alertas</small><b data-m="alertas">0</b></div><div><small>Verdadeiros</small><b data-m="vp">0</b></div><div><small>Falsos positivos</small><b data-m="fp">0</b></div><div><small>Ataques pegos</small><b data-m="cob">0</b></div></div>' +
        '</div>';
    }).join('');
    sincronizarRegras();
  }
  function sincronizarRegras() {
    SOC.REGRAS.forEach(function (r) {
      var card = $('.regra[data-r="' + r.id + '"]');
      $('[data-ativa]', card).checked = P[r.id].ativa; card.classList.toggle('off', !P[r.id].ativa);
      r.params.forEach(function (x) {
        var linha = $('.param[data-p="' + x.k + '"]', card);
        $('input', linha).value = P[r.id][x.k]; $('b', linha).textContent = P[r.id][x.k];
        linha.classList.toggle('mudou', P[r.id][x.k] !== x.padrao);
      });
    });
  }
  var tRegras;
  $('#listaRegras').addEventListener('input', function (e) {
    var t = e.target;
    if (t.dataset.ativa) { P[t.dataset.ativa].ativa = t.checked; }
    else if (t.type === 'range') {
      var r = SOC.REGRA[t.dataset.r], x = r.params.filter(function (p) { return p.k === t.dataset.k; })[0];
      P[t.dataset.r][t.dataset.k] = +t.value;
      if (t.dataset.r === 'PH' && P.PH.fim <= P.PH.ini) { P.PH.fim = P.PH.ini + 1; }
      void x;
    } else return;
    sincronizarRegras(); persistir();
    clearTimeout(tRegras); tRegras = setTimeout(function () { analisar(false, 'ajuste'); }, 60);
  });
  $('#restaurar').addEventListener('click', function () { P = SOC.paramsPadrao(); sincronizarRegras(); persistir(); analisar(false, 'ajuste'); });
  function metricasRegras() {
    SOC.REGRAS.forEach(function (r) {
      var card = $('.regra[data-r="' + r.id + '"]'), m = met.porRegra[r.id];
      contar($('[data-m="alertas"]', card), m.alertas);
      if (gabAtivo()) {
        contar($('[data-m="vp"]', card), m.vp);
        var fp = $('[data-m="fp"]', card); contar(fp, m.fp); fp.style.color = m.fp ? 'var(--bad)' : 'var(--ok)';
        var cob = $('[data-m="cob"]', card); cob.textContent = m.esperados ? m.detectados + '/' + m.esperados : '–';
        cob.style.color = !m.esperados ? '' : m.detectados === m.esperados ? 'var(--ok)' : 'var(--bad)';
      } else {
        ['vp', 'fp', 'cob'].forEach(function (k) { var el = $('[data-m="' + k + '"]', card); el._v = 0; el.textContent = '–'; el.style.color = ''; });
      }
    });
  }

  /* ---------- ATT&CK ---------- */
  var TECNICAS = [
    { id: 'T1078', nome: 'Valid Accounts', regra: 'VI', taticas: ['TA0001', 'TA0003', 'TA0004', 'TA0005'] },
    { id: 'T1078.002', nome: 'Domain Accounts', regra: 'PH', taticas: ['TA0001', 'TA0003', 'TA0004', 'TA0005'] },
    { id: 'T1110', nome: 'Brute Force', regra: 'SF', taticas: ['TA0006'] },
    { id: 'T1110.001', nome: 'Password Guessing', regra: 'BF', taticas: ['TA0006'] },
    { id: 'T1110.003', nome: 'Password Spraying', regra: 'PS', taticas: ['TA0006'] },
    { id: 'T1621', nome: 'MFA Request Generation', regra: 'MF', taticas: ['TA0006'] },
    { id: 'T1110.004', nome: 'Credential Stuffing', taticas: ['TA0006'] },
    { id: 'T1539', nome: 'Steal Web Session Cookie', taticas: ['TA0006'] },
    { id: 'T1556', nome: 'Modify Authentication Process', taticas: ['TA0006', 'TA0003', 'TA0005'] },
    { id: 'T1133', nome: 'External Remote Services', taticas: ['TA0001', 'TA0003'] },
    { id: 'T1098', nome: 'Account Manipulation', taticas: ['TA0003', 'TA0004'] },
    { id: 'T1136', nome: 'Create Account', taticas: ['TA0003'] }
  ];
  function statusTecnica(t) {
    if (!t.regra || !P[t.regra].ativa) return 'sem';
    var m = met.porRegra[t.regra];
    if (gabAtivo() && m.esperados && m.detectados === m.esperados) return 'ok';
    return 'parcial';
  }
  function attack() {
    var ordem = ['TA0001', 'TA0006', 'TA0003', 'TA0004', 'TA0005'];
    $('#matrizAttack').innerHTML = ordem.map(function (ta) {
      return '<div class="tatica"><h4>' + SOC.TATICAS[ta] + '<br><span style="opacity:.6">' + ta + '</span></h4>' +
        TECNICAS.filter(function (t) { return t.taticas.indexOf(ta) >= 0; }).map(function (t) {
          var st = statusTecnica(t);
          return '<div class="tec-card ' + st + '"><a href="https://attack.mitre.org/techniques/' + t.id.replace('.', '/') + '/" target="_blank" rel="noopener"><b>' + t.id + '</b>' + esc(t.nome) + '</a>' +
            (t.regra ? '<div class="mut">regra ' + t.regra + (st === 'sem' ? ' (desativada)' : '') + '</div>' : '<div class="mut">sem regra</div>') + '</div>';
        }).join('') + '</div>';
    }).join('');
    sugestao();
  }
  function sugestao() {
    var box = $('#sugestao');
    if (!gabAtivo()) { box.innerHTML = '<div class="mut">A sugestão para o Governar usa o gabarito do cenário sintético. Ative "Mostrar gabarito" num cenário gerado para ver.</div>'; return; }
    var ok = SOC.REGRAS.filter(function (r) {
      var m = met.porRegra[r.id];
      return P[r.id].ativa && m.esperados > 0 && m.detectados === m.esperados && (m.alertas ? m.vp / m.alertas >= 0.8 : false);
    }).length;
    var nivel = ok >= 5 ? 3 : ok >= 3 ? 2 : ok >= 1 ? 1 : 0;
    var atual = null;
    try { var g = JSON.parse(localStorage.getItem(CC.STORAGE)); if (g && g.respostas && typeof g.respostas['DE-3'] === 'number') atual = g.respostas['DE-3']; } catch (e) {}
    box.innerHTML = '<div class="nv">' + nivel + '</div><div style="flex:1;min-width:240px"><b>Sugestão para o Governar · DE-3 Casos de uso de detecção</b>' +
      '<p class="mut" style="margin:4px 0 0">' + ok + ' de 6 regras pegam todos os ataques do seu tipo com precisão de pelo menos 80%. Isso indica nível <b style="color:var(--text)">' + nivel + ' · ' + CC.NIVEIS[nivel].nome + '</b>. ' +
      'O nível 4 exige testes contínuos e automatizados das regras, o que este laboratório não comprova. ' +
      (atual === null ? 'Você ainda não respondeu o DE-3 no Governar.' : 'Sua resposta atual no Governar é <b style="color:var(--text)">' + atual + ' · ' + CC.NIVEIS[atual].nome + '</b>.') + ' A sugestão não altera suas respostas.</p></div>' +
      '<a class="btn small" href="../governar/#questionario">Abrir o Governar →</a>';
  }

  /* ---------- Logs ---------- */
  var POR_PAG = 100;
  function logsFiltrados() {
    var t = fLogs.texto.toLowerCase();
    return dados.eventos.filter(function (e) {
      if (fLogs.resultado && e.resultado !== fLogs.resultado) return false;
      if (fLogs.soAtaque && !e.ataque) return false;
      if (fLogs.ataque && e.ataque !== fLogs.ataque) return false;
      if (fLogs.ini !== null && (e.ts < fLogs.ini || e.ts >= fLogs.fim)) return false;
      if (t && (e.usuario + ' ' + e.ip + ' ' + e.cidade).toLowerCase().indexOf(t) < 0) return false;
      return true;
    });
  }
  function logs() {
    $('#fAtaque').disabled = !gabAtivo(); $('#fAtaque').parentNode.style.opacity = gabAtivo() ? 1 : .4;
    var l = logsFiltrados(), pags = Math.max(1, Math.ceil(l.length / POR_PAG));
    fLogs.pag = Math.min(fLogs.pag, pags - 1);
    var chips = [];
    if (fLogs.ini !== null) chips.push('<button class="chip-int" data-limpa="int">' + SOC.hora(fLogs.ini) + '–' + SOC.hora(fLogs.fim) + ' ✕</button>');
    if (fLogs.ataque) chips.push('<button class="chip-int" data-limpa="atq">ataque ' + esc(fLogs.ataque) + ' ✕</button>');
    $('#fIntervalo').innerHTML = chips.join(' ');
    $('#logsInfo').textContent = fmt(l.length) + ' de ' + fmt(dados.eventos.length) + ' eventos' + (arquivoNome ? ' · arquivo ' + arquivoNome : ' · cenário "' + cfg.semente + '"');
    var g = gabAtivo();
    var h = '<thead><tr><th>Horário</th><th>Usuário</th><th>IP</th><th>Cidade</th><th>App</th><th>Resultado</th><th>Motivo</th><th>MFA</th><th class="col-gab">Rótulo</th></tr></thead><tbody>';
    h += l.slice(fLogs.pag * POR_PAG, (fLogs.pag + 1) * POR_PAG).map(function (e) {
      return '<tr class="' + (g && e.ataque ? 'atq' : '') + '"><td>' + SOC.dataHora(e.ts) + '</td><td>' + esc(e.usuario) + (e.priv ? ' <span class="tag anatel">adm</span>' : '') + '</td><td>' + esc(e.ip) + '</td><td>' + esc(e.cidade) + (e.pais ? ' · ' + esc(e.pais) : '') + '</td><td>' + esc(e.app) + '</td>' +
        '<td class="' + (e.resultado === 'falha' ? 'falha' : 'sucesso') + '">' + esc(e.resultado) + '</td><td>' + esc(e.motivo) + '</td><td>' + esc(e.mfa) + '</td><td class="col-gab">' + (e.ataque ? '<span class="ver fp">' + esc(e.ataque) + '</span>' : '') + '</td></tr>';
    }).join('');
    if (!l.length) h += '<tr><td colspan="9" class="mut" style="text-align:center;padding:24px">Nenhum evento com estes filtros.</td></tr>';
    $('#tabLogs').innerHTML = h + '</tbody>';
    $('#pag').innerHTML = '<span>Página ' + (fLogs.pag + 1) + ' de ' + pags + '</span><span><button class="btn small" data-pg="-1"' + (fLogs.pag ? '' : ' disabled') + '>← Anterior</button> <button class="btn small" data-pg="1"' + (fLogs.pag < pags - 1 ? '' : ' disabled') + '>Próxima →</button></span>';
  }
  $('#busca').addEventListener('input', function () { fLogs.texto = this.value; fLogs.pag = 0; logs(); });
  $('#fResultado').addEventListener('change', function () { fLogs.resultado = this.value; fLogs.pag = 0; logs(); });
  $('#fAtaque').addEventListener('change', function () { fLogs.soAtaque = this.checked; fLogs.pag = 0; logs(); });
  $('#fIntervalo').addEventListener('click', function (e) {
    var b = e.target.closest('[data-limpa]'); if (!b) return;
    if (b.dataset.limpa === 'int') { fLogs.ini = null; fLogs.fim = null; timeline(false); } else fLogs.ataque = null;
    fLogs.pag = 0; logs();
  });
  $('#pag').addEventListener('click', function (e) { var b = e.target.closest('[data-pg]'); if (!b) return; fLogs.pag += +b.dataset.pg; logs(); $('#logs').scrollIntoView({ behavior: REDUZ ? 'auto' : 'smooth' }); });

  /* ---------- CSV: exportar, modelo e importar ---------- */
  var COLS = ['timestamp', 'usuario', 'ip', 'cidade', 'pais', 'lat', 'lon', 'aplicacao', 'resultado', 'motivo', 'mfa', 'privilegiado', 'rotulo'];
  function csvCampo(v) { v = v === null || v === undefined ? '' : String(v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function iso(ts) { var d = new Date(ts); return d.toISOString().slice(0, 19).replace('T', ' '); }
  function baixarArquivo(nome, txt) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + txt], { type: 'text/csv;charset=utf-8' }));
    a.download = nome; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  $('#baixar').addEventListener('click', function () {
    var tipos = {}; (dados.ataques || []).forEach(function (a) { tipos[a.id] = a.tipo; });
    var linhas = [COLS.join(',')].concat(dados.eventos.map(function (e) {
      return [iso(e.ts), e.usuario, e.ip, e.cidade, e.pais, e.lat, e.lon, e.app, e.resultado, e.motivo, e.mfa, e.priv ? 'sim' : 'nao', e.ataque ? e.ataque + ':' + tipos[e.ataque] : ''].map(csvCampo).join(',');
    }));
    baixarArquivo((arquivoNome ? 'analise-' : 'cenario-' + cfg.semente + '-') + 'logs.csv', linhas.join('\n'));
  });
  $('#modelo').addEventListener('click', function () {
    baixarArquivo('modelo-logs-autenticacao.csv', COLS.join(',') + '\n' +
      '2026-12-15 08:01:12,ana.silva,198.51.100.10,São Paulo,BR,-23.55,-46.63,SSO,sucesso,,aprovado,nao,\n' +
      '2026-12-15 08:03:40,bruno.costa,192.0.2.15,Recife,BR,,,VPN,falha,senha incorreta,,nao,\n' +
      '2026-12-15 03:10:05,adm.ana.silva,203.0.113.50,Frankfurt,DE,50.11,8.68,VPN,sucesso,,aprovado,sim,\n');
  });

  function parseCSV(txt) {
    var linhas = [], campo = '', linha = [], aspas = false;
    for (var i = 0; i < txt.length; i++) {
      var c = txt[i];
      if (aspas) {
        if (c === '"') { if (txt[i + 1] === '"') { campo += '"'; i++; } else aspas = false; } else campo += c;
      } else if (c === '"') aspas = true;
      else if (c === ',' || c === ';') { linha.push(campo); campo = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; linha.push(campo); linhas.push(linha); linha = []; campo = ''; }
      else campo += c;
    }
    if (campo !== '' || linha.length) { linha.push(campo); linhas.push(linha); }
    return linhas.filter(function (l) { return l.some(function (x) { return x.trim() !== ''; }); });
  }
  function importarCSV(txt, nome) {
    txt = txt.replace(/^﻿/, '');
    var linhas = parseCSV(txt);
    if (linhas.length < 2) throw new Error('o arquivo não tem linhas de dados.');
    if (linhas.length > 50001) throw new Error('o limite é de 50 mil linhas.');
    var cab = linhas[0].map(function (h) { return h.trim().toLowerCase(); });
    var idx = {}; cab.forEach(function (h, i) { idx[h] = i; });
    ['timestamp', 'usuario', 'ip', 'resultado'].forEach(function (c) { if (idx[c] === undefined) throw new Error('falta a coluna obrigatória "' + c + '".'); });
    var temRotulo = idx.rotulo !== undefined, eventos = [], ataques = {}, semGeo = 0;
    function val(l, c) { return idx[c] === undefined ? '' : String(l[idx[c]] || '').trim(); }
    for (var i = 1; i < linhas.length; i++) {
      var l = linhas[i], m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(val(l, 'timestamp'));
      if (!m) throw new Error('linha ' + (i + 1) + ': data inválida (use AAAA-MM-DD HH:MM:SS).');
      var res = val(l, 'resultado').toLowerCase();
      res = /^(sucesso|success|ok|aprovado)$/.test(res) ? 'sucesso' : /^(falha|failure|fail|erro|negado)$/.test(res) ? 'falha' : null;
      if (!res) throw new Error('linha ' + (i + 1) + ': resultado deve ser "sucesso" ou "falha".');
      var usuario = val(l, 'usuario').slice(0, 80), ip = val(l, 'ip').slice(0, 45);
      if (!usuario || !ip) throw new Error('linha ' + (i + 1) + ': usuário e IP são obrigatórios.');
      var cidade = val(l, 'cidade').slice(0, 60), ref = SOC.CIDADES[cidade];
      var lat = parseFloat(val(l, 'lat')), lon = parseFloat(val(l, 'lon'));
      if (isNaN(lat) || isNaN(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) { lat = ref ? ref.lat : null; lon = ref ? ref.lon : null; }
      if (lat === null) semGeo++;
      var motivo = val(l, 'motivo').slice(0, 60);
      if (/mfa/i.test(motivo) && /neg|den|recus/i.test(motivo)) motivo = 'MFA negado';
      var rot = val(l, 'rotulo').slice(0, 60), atqId = null;
      if (temRotulo && rot) {
        var partes = rot.split(':'); atqId = partes[0];
        if (!ataques[atqId]) ataques[atqId] = { id: atqId, tipo: SOC.TIPOS[partes[1]] ? partes[1] : 'desconhecido', alvo: usuario, ip: ip, cidade: cidade, ini: 0, fim: 0 };
      }
      eventos.push({
        ts: Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)), usuario: usuario, ip: ip, cidade: cidade || '?',
        pais: val(l, 'pais').slice(0, 3) || (ref ? ref.pais : ''), lat: lat, lon: lon,
        app: val(l, 'aplicacao').slice(0, 20) || '–', resultado: res, motivo: motivo, mfa: val(l, 'mfa').slice(0, 40),
        priv: /^(sim|true|1|yes|s)$/i.test(val(l, 'privilegiado')), ataque: atqId
      });
    }
    eventos.sort(function (a, b) { return a.ts - b.ts; });
    eventos.forEach(function (e, i2) { e.id = i2; });
    var lista = Object.keys(ataques).map(function (k) {
      var a = ataques[k], ev = eventos.filter(function (e) { return e.ataque === k; });
      a.ini = ev[0].ts; a.fim = ev[ev.length - 1].ts; return a;
    }).filter(function (a) { return a.tipo !== 'desconhecido'; });
    return { eventos: eventos, ataques: lista, rotulado: temRotulo, origem: 'arquivo', semGeo: semGeo, nome: nome };
  }
  SOC._importarCSV = importarCSV; // exposto para teste
  $('#arquivo').addEventListener('change', function () {
    var f = this.files[0]; this.value = ''; if (!f) return;
    if (f.size > 10 * 1024 * 1024) { alert('Arquivo grande demais: o limite é 10 MB.'); return; }
    var leitor = new FileReader();
    leitor.onload = function () {
      try {
        var d = importarCSV(String(leitor.result), f.name);
        dados = d; arquivoNome = f.name; limparFiltros();
        var b = $('#bannerArquivo');
        b.innerHTML = '📄 Analisando <b>' + esc(f.name) + '</b>: ' + fmt(d.eventos.length) + ' eventos, só no seu navegador.' +
          (d.semGeo ? ' ' + fmt(d.semGeo) + ' eventos sem coordenadas ficam fora da regra de viagem impossível.' : '') +
          ' <button class="btn small" id="voltarCenario">Voltar ao cenário sintético</button>';
        b.hidden = false;
        $('#voltarCenario').addEventListener('click', gerar);
        analisar(true); abrirAba('visao');
      } catch (e) { alert('Não foi possível ler o arquivo: ' + e.message); }
    };
    leitor.readAsText(f, 'utf-8');
  });

  /* ---------- Modo ao vivo: reproduz o dia ---------- */
  var rafR = 0, ultimoT = 0, ultimoQuadro = 0, nVis = 0;
  function duracaoDia() { var f = faixa(); return f.n * f.passo; }
  function quadro(completo) {
    var f = faixa();
    metV = metVis();
    kpis(); timeline(false); feed(); topIps();
    $('#relogio').textContent = dados.origem === 'arquivo' && f.passo > 15 * MIN ? SOC.dataHora(relogio).slice(0, 11) : SOC.hora(relogio);
    $('#scrub').value = Math.round((relogio - f.ini) / duracaoDia() * 1000);
    var v = alertasVis().length;
    if (completo || v !== nVis) { nVis = v; fila(); gabaritoLista(); $('#contAlertas').textContent = v; }
  }
  function feed() {
    var lim = idxAte(), ev = dados.eventos, linhas = [], usados = {};
    var dispar = alertas.filter(function (a) { return a.disparo <= relogio && a.disparo > relogio - 20 * MIN; });
    for (var i = lim - 1; i >= 0 && linhas.length < 7; i--) {
      var e = ev[i];
      dispar.forEach(function (a) {
        if (a.disparo >= e.ts && !usados[a.n] && linhas.length < 7) {
          usados[a.n] = 1;
          linhas.push('<div class="al" style="--c:' + SOC.SEV[a.sev].cor + '"><span>' + SOC.hora(a.disparo) + '</span><span>🚨 #' + a.n + ' ' + esc(SOC.REGRA[a.regra].nome) + ' · ' + esc(a.resumo) + '</span></div>');
        }
      });
      if (linhas.length < 7) linhas.push('<div class="' + (e.resultado === 'falha' ? 'f' : '') + '"><span>' + SOC.dataHora(e.ts).slice(6) + '</span><span>' + esc(e.usuario) + '</span><span>' + esc(e.ip) + '</span><span>' + esc(e.cidade) + ' · ' + e.resultado + (e.motivo ? ' · ' + esc(e.motivo) : '') + '</span></div>');
    }
    $('#feed').innerHTML = linhas.join('');
  }
  function toast(a) {
    var box = $('#toasts'), s = SOC.SEV[a.sev];
    var t = document.createElement('div');
    t.className = 'toast'; t.style.setProperty('--c', s.cor);
    t.innerHTML = '<b>🚨 ' + s.nome + ' · ' + SOC.hora(a.disparo) + ' · #' + a.n + '</b>' + esc(SOC.REGRA[a.regra].nome) + ': ' + esc(a.resumo);
    t.addEventListener('click', function () { abrirAlerta(a.n); t.remove(); });
    box.appendChild(t);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(function () { t.classList.add('sai'); setTimeout(function () { t.remove(); }, 320); }, 5500);
  }
  function passo(t) {
    if (!rodando) return;
    var f = faixa(), dt = Math.min(t - ultimoT, 100); ultimoT = t;
    var antes = relogio;
    relogio += dt * duracaoDia() / +$('#vel').value;
    if (relogio >= f.ini + duracaoDia()) { encerrarReplay(true); return; }
    alertas.forEach(function (a) {
      if (a.disparo > antes && a.disparo <= relogio) {
        recentes[a.n] = true; toast(a);
        setTimeout(function () { delete recentes[a.n]; }, 2500);
      }
    });
    if (t - ultimoQuadro > 70) { ultimoQuadro = t; quadro(false); }
    rafR = requestAnimationFrame(passo);
  }
  function uiReplay(ativo) {
    $('#play').textContent = rodando ? '⏸ Pausar' : relogio !== null ? '▶ Continuar' : '▶ Reproduzir o dia ao vivo';
    ['#irFim', '#relogio', '#scrub', '#feed'].forEach(function (s) { $(s).hidden = !ativo; });
  }
  function iniciarReplay() {
    if (relogio === null) { relogio = faixa().ini; nVis = -1; $('#toasts').innerHTML = ''; fLogs.ini = null; fLogs.fim = null; }
    rodando = true; ultimoT = performance.now(); uiReplay(true); quadro(true);
    rafR = requestAnimationFrame(passo);
  }
  function pausarReplay() { rodando = false; cancelAnimationFrame(rafR); uiReplay(true); quadro(true); }
  function pararReplay() { rodando = false; cancelAnimationFrame(rafR); relogio = null; recentes = {}; uiReplay(false); }
  function encerrarReplay(fimNatural) {
    var resumo = gabAtivo() ? met.detectados + ' de ' + met.ataques.length + ' ataques detectados, ' + met.fp + ' falso(s) positivo(s).' : alertas.length + ' alertas no dia.';
    pararReplay(); metV = met; renderTudo(false);
    if (fimNatural) {
      var t = document.createElement('div'); t.className = 'toast'; t.style.setProperty('--c', '#34d399');
      t.innerHTML = '<b>🏁 Fim do dia simulado</b>' + resumo; $('#toasts').appendChild(t);
      setTimeout(function () { t.classList.add('sai'); setTimeout(function () { t.remove(); }, 320); }, 6000);
    }
  }
  $('#play').addEventListener('click', function () { if (rodando) pausarReplay(); else iniciarReplay(); });
  $('#irFim').addEventListener('click', function () { encerrarReplay(false); });
  $('#scrub').addEventListener('input', function () {
    if (relogio === null) return;
    relogio = faixa().ini + duracaoDia() * (+this.value / 1000);
    recentes = {}; quadro(true);
  });

  function abrirAba(aba) {
    $$('.abas button').forEach(function (b) { b.classList.toggle('ativa', b.dataset.aba === aba); });
    $$('.aba').forEach(function (s) { s.hidden = s.id !== aba; });
    if (history.replaceState) history.replaceState(null, '', location.pathname + '#' + aba);
    if (aba === 'visao' && dados && relogio === null) { $$('#kpis b').forEach(function (b) { b._v = 0; }); kpis(); timeline(true); }
  }
  $$('.abas button').forEach(function (b) { b.addEventListener('click', function () { abrirAba(b.dataset.aba); }); });

  /* ---------- Início ---------- */
  montarCenario();
  montarRegras();
  dados = SOC.gerar(cfg);
  analisar(true);
  var h = (location.hash || '').slice(1);
  abrirAba(['visao', 'alertas', 'regras', 'attack', 'logs'].indexOf(h) >= 0 ? h : 'visao');
  window.SOC._estado = function () { return { cfg: cfg, P: P, alertas: alertas, met: met, dados: dados }; };
})();
