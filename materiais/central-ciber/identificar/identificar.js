/* Identificar · monitor de vulnerabilidades exploradas (CISA KEV + FIRST EPSS) */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var REDUZ = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DIA = 864e5;
  var FONTE_REMOTA = 'https://raw.githubusercontent.com/Maatths/Maatths.github.io/dados-kev/kev.json';
  var FONTE_LOCAL = 'dados/kev.json';
  var STORE = 'centralCiber.identificar.v1';
  var MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var SEV = {
    critica: { nome: 'Crítica', ic: '▲', cor: '#f87171', sla: 7 },
    alta: { nome: 'Alta', ic: '◆', cor: '#fb923c', sla: 15 },
    media: { nome: 'Média', ic: '●', cor: '#fbbf24', sla: 30 }
  };
  var COLS = [
    { id: 'aberta', nome: 'A corrigir', ic: '📥' },
    { id: 'andamento', nome: 'Em correção', ic: '🔧' },
    { id: 'corrigida', nome: 'Corrigida', ic: '✅' }
  ];
  var CWE_PT = {
    'CWE-78': 'Injeção de comando no sistema', 'CWE-20': 'Validação de entrada falha', 'CWE-787': 'Escrita fora dos limites da memória',
    'CWE-416': 'Uso de memória já liberada', 'CWE-119': 'Estouro de buffer', 'CWE-22': 'Acesso a caminhos proibidos (path traversal)',
    'CWE-502': 'Desserialização insegura', 'CWE-94': 'Injeção de código', 'CWE-287': 'Autenticação falha',
    'CWE-306': 'Função crítica sem autenticação', 'CWE-843': 'Confusão de tipos', 'CWE-79': 'Cross-site scripting (XSS)',
    'CWE-284': 'Controle de acesso falho', 'CWE-89': 'Injeção de SQL', 'CWE-122': 'Estouro de memória heap',
    'CWE-269': 'Gestão de privilégios falha', 'CWE-77': 'Injeção de comando', 'CWE-352': 'Falsificação de requisição (CSRF)',
    'CWE-918': 'Falsificação de requisição no servidor (SSRF)', 'CWE-434': 'Upload de arquivo sem restrição', 'CWE-863': 'Autorização incorreta',
    'CWE-798': 'Credenciais embutidas no código', 'CWE-288': 'Desvio de autenticação', 'CWE-125': 'Leitura fora dos limites da memória',
    'CWE-476': 'Ponteiro nulo', 'CWE-200': 'Exposição de informação', 'CWE-400': 'Consumo de recursos sem controle',
    'CWE-668': 'Recurso exposto à esfera errada', 'CWE-190': 'Estouro de inteiro', 'CWE-362': 'Condição de corrida', 'CWE-74': 'Injeção'
  };
  // inventário de exemplo da operadora fictícia: fabricante + palavras do produto (alternativas com |)
  var INV_PADRAO = [
    { nome: 'Roteadores de borda e agregação', fab: 'Cisco', prod: 'IOS', crit: 'alta', net: true },
    { nome: 'Firewalls do data center', fab: 'Cisco', prod: 'Adaptive Security Appliance|Firepower', crit: 'alta', net: true },
    { nome: 'VPN das lojas e filiais', fab: 'Fortinet', prod: 'FortiOS', crit: 'alta', net: true },
    { nome: 'VPN corporativa', fab: 'Ivanti', prod: 'Connect Secure|Pulse Connect', crit: 'alta', net: true },
    { nome: 'Core IP / backbone', fab: 'Juniper', prod: 'Junos', crit: 'alta', net: false },
    { nome: 'Balanceadores e gateway de acesso', fab: 'Citrix', prod: 'NetScaler|Application Delivery', crit: 'alta', net: true },
    { nome: 'E-mail corporativo', fab: 'Microsoft', prod: 'Exchange', crit: 'media', net: true },
    { nome: 'Estações e servidores Windows', fab: 'Microsoft', prod: 'Windows|Win32k', crit: 'media', net: false },
    { nome: 'Virtualização', fab: 'VMware', prod: 'vCenter|ESXi', crit: 'alta', net: false },
    { nome: 'Wiki interna', fab: 'Atlassian', prod: 'Confluence', crit: 'baixa', net: false },
    { nome: 'Plataforma de billing', fab: 'Oracle', prod: 'WebLogic', crit: 'alta', net: false },
    { nome: 'Aplicações Java', fab: 'Apache', prod: 'Tomcat|Log4j|Struts', crit: 'media', net: true },
    { nome: 'Backup', fab: 'Veeam', prod: 'Backup', crit: 'alta', net: false },
    { nome: 'CPEs de clientes corporativos', fab: 'MikroTik', prod: 'RouterOS', crit: 'media', net: true }
  ];

  var K = { v: [], fabs: [], hoje: 0, fonte: '', pacote: null, porCve: {} };
  var est = { inv: [], st: {}, visto: null };
  var filtro = { fab: null, mes: null, cwe: null, rw: null, epss: null, texto: '' };
  var pagina = 0, POR_PAG = 40, verCorrigidas = false, novasDesde = 0;

  /* ---------- utilitários ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return Number(n).toLocaleString('pt-BR'); }
  function pct(x, d) { return (x * 100).toFixed(d == null ? 1 : d).replace('.', ',') + '%'; }
  function dataBr(t) { var d = new Date(t); return ('0' + d.getUTCDate()).slice(-2) + '/' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '/' + d.getUTCFullYear(); }
  function mesBr(t) { var d = new Date(t); return MESES[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); }
  function chaveMes(s) { return s.slice(0, 7); }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
  function contar(el, para, f) {
    f = f || fmt; var de = typeof el._v === 'number' ? el._v : 0; el._v = para;
    if (de !== para && el.closest && el.closest('.kpi') && el._vis) { var k = el.closest('.kpi'); k.classList.remove('pulse'); void k.offsetWidth; k.classList.add('pulse'); }
    el._vis = true;
    if (REDUZ || de === para) { el.textContent = f(para); return; }
    var t0 = performance.now(), dur = 700;
    (function q(t) { var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = f(Math.round(de + (para - de) * e)); if (p < 1) requestAnimationFrame(q); })(t0);
  }
  function larguras(box) { requestAnimationFrame(function () { requestAnimationFrame(function () { box.querySelectorAll('[data-w]').forEach(function (i) { i.style.width = i.getAttribute('data-w'); }); }); }); }
  function toast(titulo, txt, cor, ms) {
    var box = $('#toasts'), t = document.createElement('div');
    t.className = 'toast'; t.style.setProperty('--c', cor || '#38bdf8');
    t.innerHTML = '<b>' + titulo + '</b>' + txt; box.appendChild(t);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(function () { t.classList.add('sai'); setTimeout(function () { t.remove(); }, 320); }, ms || 5000);
  }
  function salvar() { try { localStorage.setItem(STORE, JSON.stringify(est)); } catch (e) {} }
  function ler() {
    try { var s = JSON.parse(localStorage.getItem(STORE)); if (s && Array.isArray(s.inv)) { est.inv = s.inv; est.st = s.st || {}; est.visto = s.visto || null; return; } } catch (e) {}
    est.inv = JSON.parse(JSON.stringify(INV_PADRAO));
  }

  /* ---------- carga dos dados ---------- */
  function buscar(url, ms) {
    var c = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (c) c.abort(); }, ms);
    return fetch(url, { signal: c ? c.signal : undefined, cache: 'no-cache' }).then(function (r) {
      clearTimeout(t); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json();
    }).then(function (d) {
      if (!d || !Array.isArray(d.v) || d.v.length < 1000 || !Array.isArray(d.colunas)) throw new Error('arquivo inválido');
      return d;
    });
  }
  function carregar() {
    var local = /[?&]fonte=local/.test(location.search);
    var p = local ? Promise.reject(new Error('forçado')) : buscar(FONTE_REMOTA, 7000);
    p.then(function (d) { usar(d, 'auto'); })
      .catch(function () { return buscar(FONTE_LOCAL, 20000).then(function (d) { usar(d, 'copia'); }); })
      .catch(function (e) { $('#carregando').innerHTML = '⚠️ Não foi possível carregar o catálogo (' + esc(e.message) + '). Tente recarregar a página.'; });
  }
  function usar(d, fonte) {
    K.pacote = d; K.fonte = fonte;
    var h = new Date(); K.hoje = Date.UTC(h.getUTCFullYear(), h.getUTCMonth(), h.getUTCDate());
    K.v = d.v.map(function (r, i) {
      return { i: i, cve: r[0], fab: r[1], prod: r[2], nome: r[3], inc: r[4], incT: Date.parse(r[4] + 'T00:00:00Z'), prazoCisa: r[5], rw: !!r[6],
        cwes: r[7] || [], desc: r[8], acao: r[9], epss: r[10] == null ? null : r[10], pct: r[11] };
    });
    K.v.sort(function (a, b) { return a.incT - b.incT || (a.cve < b.cve ? -1 : 1); });
    K.porCve = {}; K.v.forEach(function (v) { K.porCve[v.cve] = v; });
    var c = {}; K.v.forEach(function (v) { c[v.fab] = (c[v.fab] || 0) + 1; });
    K.fabs = Object.keys(c).sort(function (a, b) { return c[b] - c[a]; });
    K.ultima = K.v[K.v.length - 1].inc;
    // novidades desde a última visita
    if (est.visto) novasDesde = K.v.filter(function (v) { return v.inc > est.visto; }).length;
    K.v.forEach(function (v) { v.novo = est.visto ? v.inc > est.visto : (K.hoje - v.incT) <= 7 * DIA; });
    est.visto = K.ultima; salvar();

    var bar = $('#fonteBar');
    bar.classList.toggle('copia', fonte !== 'auto');
    $('#fonteTxt').innerHTML = (fonte === 'auto' ? '<b>Atualizado automaticamente</b>' : '<b>Cópia guardada no site</b> (a fonte diária não respondeu)') +
      ' · catálogo KEV versão <b class="mono">' + esc(d.versao) + '</b> · EPSS de <b class="mono">' + esc(d.epssData) + '</b> · coletado em ' + esc((d.gerado || '').slice(0, 10));
    if (novasDesde) { var s = document.createElement('span'); s.className = 'novas'; s.textContent = '+' + novasDesde + ' nova' + (novasDesde > 1 ? 's' : '') + ' desde sua última visita'; bar.appendChild(s); }

    $('#listaFab').innerHTML = K.fabs.map(function (f) { return '<option value="' + esc(f) + '">'; }).join('');
    $('#carregando').hidden = true;
    recalcular();
    corrida.t = corrida.fim(); renderCorrida(true);
    abrirAba((location.hash || '#panorama').slice(1), true);
    if (novasDesde) toast('🆕 Catálogo atualizado', novasDesde + ' falha(s) entraram no KEV desde sua última visita. Elas aparecem com a etiqueta NOVA.', '#34d399', 7000);
  }

  /* ---------- cruzamento com o inventário e prioridade ---------- */
  var OP = { lista: [], porCve: {} };
  function casa(item, v) {
    if (v.fab.toLowerCase() !== String(item.fab).toLowerCase()) return false;
    var p = v.prod.toLowerCase();
    return String(item.prod).split('|').some(function (k) { k = k.trim().toLowerCase(); return k && (k === '*' || p.indexOf(k) >= 0); });
  }
  var PESO_CRIT = { alta: 12, media: 6, baixa: 0 };
  function nota(v, it) {
    var idade = (K.hoje - v.incT) / DIA;
    var p = { epss: (v.epss || 0) * 45, rw: v.rw ? 20 : 0, novo: idade <= 30 ? 15 : idade <= 90 ? 8 : 0, ativo: PESO_CRIT[it.crit] || 0, net: it.net ? 8 : 0 };
    p.total = Math.round(p.epss + p.rw + p.novo + p.ativo + p.net);
    return p;
  }
  function sevDe(n) { return n >= 60 ? 'critica' : n >= 35 ? 'alta' : 'media'; }
  function statusPadrao(o) {
    // andamento simulado e determinístico da operadora fictícia
    var h = hash(o.v.cve), idade = (K.hoje - o.v.incT) / DIA, sla = SEV[o.sev].sla;
    var s = idade > 90 ? (h < 0.97 ? 'corrigida' : h < 0.985 ? 'andamento' : 'aberta')
      : idade > sla ? (h < 0.8 ? 'corrigida' : h < 0.93 ? 'andamento' : 'aberta')
      : (h < 0.2 ? 'corrigida' : h < 0.55 ? 'andamento' : 'aberta');
    var em = s === 'corrigida' ? Math.min(K.hoje, o.v.incT + Math.round(hash(o.v.cve + 'x') * sla * 1.1) * DIA) : null;
    return { s: s, em: em };
  }
  function recalcular() {
    OP.lista = []; OP.porCve = {};
    K.v.forEach(function (v) {
      var its = est.inv.filter(function (it) { return casa(it, v); });
      if (!its.length) return;
      var melhor = null, n = null;
      its.forEach(function (it) { var x = nota(v, it); if (!n || x.total > n.total) { n = x; melhor = it; } });
      var o = { v: v, itens: its, ativo: melhor, n: n, sev: sevDe(n.total) };
      o.prazo = v.incT + SEV[o.sev].sla * DIA;
      var st = est.st[v.cve] || statusPadrao(o);
      o.s = st.s; o.em = st.em;
      OP.lista.push(o); OP.porCve[v.cve] = o;
    });
    OP.lista.sort(function (a, b) { return b.n.total - a.n.total || b.v.incT - a.v.incT; });
    renderTudo();
  }
  function aberta(o) { return o.s !== 'corrigida'; }
  function atrasada(o) { return aberta(o) && K.hoje > o.prazo; }
  function exposicao(lista) { return lista.filter(aberta).reduce(function (s, o) { return s + o.n.total; }, 0); }
  function noPrazo(o) { return o.s === 'corrigida' ? o.em <= o.prazo : K.hoje <= o.prazo; }

  function renderTudo() {
    var ab = OP.lista.filter(aberta).length;
    $('#contAbertas').textContent = ab; $('#contAbertas').hidden = !ab;
    renderPanorama(); renderPrioridade(); renderSla(); renderInv();
  }

  /* ---------- Panorama ---------- */
  function filtrados(exceto) {
    var t = filtro.texto.toLowerCase();
    return K.v.filter(function (v) {
      if (exceto !== 'fab' && filtro.fab && v.fab !== filtro.fab) return false;
      if (exceto !== 'mes' && filtro.mes && chaveMes(v.inc) !== filtro.mes) return false;
      if (exceto !== 'cwe' && filtro.cwe && v.cwes.indexOf(filtro.cwe) < 0) return false;
      if (exceto !== 'rw' && filtro.rw !== null && v.rw !== filtro.rw) return false;
      if (exceto !== 'epss' && filtro.epss && !((v.epss || 0) >= 0.5)) return false;
      if (exceto !== 'texto' && t && (v.cve + ' ' + v.fab + ' ' + v.prod + ' ' + v.nome).toLowerCase().indexOf(t) < 0) return false;
      return true;
    });
  }
  function renderPanorama() {
    var f = filtrados();
    kpisCatalogo(f); chips(); grafMes(); grafFab(); grafCwe(); grafRw(); tabela(f);
  }
  function kpisCatalogo(f) {
    var box = $('#kpisCat');
    if (!box.children.length) box.innerHTML = ['Falhas exploradas', 'Novas em 30 dias', 'Usadas por ransomware', 'Fabricantes', 'EPSS ≥ 50%'].map(function (t, i) {
      return '<div class="kpi"><small>' + t + '</small><b id="c' + i + '">0</b><div class="det" id="cd' + i + '"></div></div>';
    }).join('');
    var n30 = f.filter(function (v) { return K.hoje - v.incT <= 30 * DIA; }).length, rw = f.filter(function (v) { return v.rw; }).length;
    var fabs = {}; f.forEach(function (v) { fabs[v.fab] = 1; });
    var alto = f.filter(function (v) { return (v.epss || 0) >= 0.5; }).length;
    contar($('#c0'), f.length); $('#cd0').textContent = f.length === K.v.length ? 'catálogo inteiro' : 'de ' + fmt(K.v.length) + ' no catálogo';
    contar($('#c1'), n30); $('#cd1').textContent = 'última inclusão em ' + dataBr(Date.parse(K.ultima));
    contar($('#c2'), rw); $('#cd2').textContent = f.length ? pct(rw / f.length) + ' do total' : '';
    contar($('#c3'), Object.keys(fabs).length); $('#cd3').textContent = 'com ao menos uma falha';
    contar($('#c4'), alto); $('#cd4').textContent = f.length ? pct(alto / f.length) + ' com alta chance nos próximos 30 dias' : '';
  }
  function chips() {
    var c = [];
    if (filtro.fab) c.push(['fab', 'Fabricante: ' + filtro.fab]);
    if (filtro.mes) c.push(['mes', 'Mês: ' + mesBr(Date.parse(filtro.mes + '-01T00:00:00Z'))]);
    if (filtro.cwe) c.push(['cwe', filtro.cwe + ' · ' + (CWE_PT[filtro.cwe] || '')]);
    if (filtro.rw !== null) c.push(['rw', filtro.rw ? 'Usada por ransomware' : 'Sem ransomware conhecido']);
    if (filtro.epss) c.push(['epss', 'EPSS ≥ 50%']);
    if (filtro.texto) c.push(['texto', 'Busca: ' + filtro.texto]);
    $('#filtrosAtivos').innerHTML = c.length ? '<span class="mut">Filtros:</span>' + c.map(function (x) { return '<button class="fchip" data-f="' + x[0] + '">' + esc(x[1]) + ' ✕</button>'; }).join('') +
      (c.length > 1 ? '<button class="fchip limpar" data-f="tudo">Limpar tudo</button>' : '') : '';
  }
  $('#filtrosAtivos').addEventListener('click', function (e) {
    var b = e.target.closest('.fchip'); if (!b) return;
    var k = b.getAttribute('data-f');
    if (k === 'tudo') filtro = { fab: null, mes: null, cwe: null, rw: null, epss: null, texto: '' };
    else filtro[k] = k === 'rw' ? null : k === 'texto' ? '' : null;
    if (k === 'texto' || k === 'tudo') $('#busca').value = '';
    pagina = 0; renderPanorama();
  });
  function setFiltro(k, val) { filtro[k] = filtro[k] === val ? (k === 'rw' ? null : null) : val; pagina = 0; renderPanorama(); }

  var gm = null, primeiraVez = true;
  function grafMes() {
    var f = filtrados('mes'), ini = Date.UTC(2021, 10, 1), d0 = new Date(K.hoje), meses = [];
    for (var y = 2021, m = 10; Date.UTC(y, m, 1) <= K.hoje; m++) { if (m > 11) { m = 0; y++; } if (Date.UTC(y, m, 1) > K.hoje) break; meses.push({ k: y + '-' + ('0' + (m + 1)).slice(-2), t: Date.UTC(y, m, 1), n: 0, rw: 0 }); }
    var idx = {}; meses.forEach(function (x, i) { idx[x.k] = i; });
    f.forEach(function (v) { var x = meses[idx[chaveMes(v.inc)]]; if (x) { x.n++; if (v.rw) x.rw++; } });
    var max = Math.max.apply(null, meses.map(function (x) { return x.n; }).concat([1]));
    var X0 = 40, X1 = 994, Y0 = 14, Y1 = 190, bw = (X1 - X0) / meses.length, h = '';
    [0, .5, 1].forEach(function (k) { var yy = Y1 - (Y1 - Y0) * k; h += '<line x1="' + X0 + '" x2="' + X1 + '" y1="' + yy + '" y2="' + yy + '" stroke="#1f2a3d"/><text x="' + (X0 - 6) + '" y="' + (yy + 4) + '" text-anchor="end" fill="#5b6478" font-size="11" font-family="Consolas,monospace">' + Math.round(max * k) + '</text>'; });
    meses.forEach(function (x, i) {
      var xx = X0 + i * bw, hn = (Y1 - Y0) * (x.n - x.rw) / max, hr = (Y1 - Y0) * x.rw / max, sel = filtro.mes === x.k, apag = filtro.mes && !sel;
      var gap = x.rw && x.n - x.rw ? 2 : 0;
      h += '<g class="col" data-i="' + i + '"><rect class="fundo" x="' + xx + '" y="' + Y0 + '" width="' + bw + '" height="' + (Y1 - Y0) + '" fill="' + (sel ? 'rgba(56,189,248,.12)' : 'transparent') + '"/>' +
        '<g class="cresce" style="' + (primeiraVez && !REDUZ ? 'animation-delay:' + i * 8 + 'ms' : 'animation:none') + '" opacity="' + (apag ? .35 : 1) + '">' +
        '<rect x="' + (xx + 1) + '" y="' + (Y1 - hn) + '" width="' + Math.max(bw - 2, 1) + '" height="' + hn + '" fill="#38bdf8" rx="1.5"/>' +
        '<rect x="' + (xx + 1) + '" y="' + (Y1 - hn - hr - gap) + '" width="' + Math.max(bw - 2, 1) + '" height="' + hr + '" fill="#a78bfa" rx="1.5"/></g></g>';
      if (x.t && new Date(x.t).getUTCMonth() === 0) h += '<text x="' + xx + '" y="' + (Y1 + 18) + '" fill="#8b93a7" font-size="11" font-family="Consolas,monospace">' + new Date(x.t).getUTCFullYear() + '</text>';
    });
    $('#grafMes').innerHTML = h; gm = { meses: meses, X0: X0, bw: bw }; primeiraVez = false;
  }
  $('#grafMes').addEventListener('mousemove', function (e) {
    var g = e.target.closest('.col'), tip = $('#tip'); if (!g || !gm) { tip.hidden = true; return; }
    var x = gm.meses[+g.getAttribute('data-i')], r = this.getBoundingClientRect(), w = this.parentNode.getBoundingClientRect();
    tip.innerHTML = '<b>' + mesBr(x.t) + '</b>' + fmt(x.n) + ' falha' + (x.n === 1 ? '' : 's') + ' incluída' + (x.n === 1 ? '' : 's') + '<br><span style="color:#c4b5fd">' + x.rw + ' usada' + (x.rw === 1 ? '' : 's') + ' por ransomware</span><br><span class="mut">Clique para filtrar</span>';
    tip.hidden = false;
    var left = e.clientX - w.left + 14; if (left > w.width - 200) left -= 220;
    tip.style.left = left + 'px'; tip.style.top = (e.clientY - r.top - 10) + 'px';
  });
  $('#grafMes').addEventListener('mouseleave', function () { $('#tip').hidden = true; });
  $('#grafMes').addEventListener('click', function (e) { var g = e.target.closest('.col'); if (g) setFiltro('mes', gm.meses[+g.getAttribute('data-i')].k); });

  function barras(box, itens, sel, chave) {
    var max = Math.max.apply(null, itens.map(function (x) { return x.n; }).concat([1]));
    box.innerHTML = itens.map(function (x, i) {
      return '<div class="b' + (sel === x.k ? ' sel' : '') + '" data-k="' + esc(x.k) + '" style="animation-delay:' + i * 25 + 'ms" title="' + esc(x.t || x.k) + '"><span>' + esc(x.rot) + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</span>' +
        '<div class="trilho"><i data-w="' + (x.n / max * 100).toFixed(1) + '%"' + (chave === 'cwe' ? ' style="background:#a78bfa"' : '') + '></i></div><em>' + fmt(x.n) + '</em></div>';
    }).join('') || '<p class="mut">Nada com estes filtros.</p>';
    larguras(box);
  }
  function grafFab() {
    var c = {}; filtrados('fab').forEach(function (v) { c[v.fab] = (c[v.fab] || 0) + 1; });
    var it = Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).slice(0, 12).map(function (k) { return { k: k, rot: k, n: c[k] }; });
    if (filtro.fab && !it.some(function (x) { return x.k === filtro.fab; })) it.push({ k: filtro.fab, rot: filtro.fab, n: c[filtro.fab] || 0 });
    barras($('#grafFab'), it, filtro.fab, 'fab');
  }
  function grafCwe() {
    var c = {}; filtrados('cwe').forEach(function (v) { v.cwes.forEach(function (w) { c[w] = (c[w] || 0) + 1; }); });
    var it = Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).slice(0, 10).map(function (k) { return { k: k, rot: CWE_PT[k] || k, sub: k, n: c[k], t: k + ' · ' + (CWE_PT[k] || '') }; });
    barras($('#grafCwe'), it, filtro.cwe, 'cwe');
  }
  $('#grafFab').addEventListener('click', function (e) { var b = e.target.closest('.b'); if (b) setFiltro('fab', b.getAttribute('data-k')); });
  $('#grafCwe').addEventListener('click', function (e) { var b = e.target.closest('.b'); if (b) setFiltro('cwe', b.getAttribute('data-k')); });
  function grafRw() {
    var f = filtrados('rw'), rw = f.filter(function (v) { return v.rw; }).length, no = f.length - rw;
    var g = filtrados('epss'), alto = g.filter(function (v) { return (v.epss || 0) >= 0.5; }).length;
    var tot = Math.max(f.length, 1);
    $('#grafRw').innerHTML = '<div class="blocos">' +
      '<div class="bloco' + (filtro.rw === true ? ' sel' : '') + '" data-b="rw1"><b style="color:#c4b5fd">' + fmt(rw) + '</b><small>🔒 usadas em campanhas de ransomware (' + pct(rw / tot) + ')</small><div class="trilho"><i data-w="' + (rw / tot * 100) + '%" style="background:#a78bfa"></i></div></div>' +
      '<div class="bloco' + (filtro.rw === false ? ' sel' : '') + '" data-b="rw0"><b>' + fmt(no) + '</b><small>sem uso conhecido por ransomware</small><div class="trilho"><i data-w="' + (no / tot * 100) + '%"></i></div></div>' +
      '<div class="bloco' + (filtro.epss ? ' sel' : '') + '" data-b="epss"><b style="color:var(--bad)">' + fmt(alto) + '</b><small>🎯 EPSS ≥ 50%: mais de metade de chance de exploração em 30 dias</small><div class="trilho"><i data-w="' + (alto / Math.max(g.length, 1) * 100) + '%" style="background:var(--bad)"></i></div></div></div>';
    larguras($('#grafRw'));
  }
  $('#grafRw').addEventListener('click', function (e) {
    var b = e.target.closest('.bloco'); if (!b) return; var k = b.getAttribute('data-b');
    if (k === 'epss') { filtro.epss = !filtro.epss || null; pagina = 0; renderPanorama(); }
    else { var val = k === 'rw1'; filtro.rw = filtro.rw === val ? null : val; pagina = 0; renderPanorama(); }
  });

  function epssHtml(v) {
    if (v.epss == null) return '<span class="mut">sem nota</span>';
    var cor = v.epss >= 0.5 ? 'var(--bad)' : v.epss >= 0.1 ? 'var(--warn)' : 'var(--accent)';
    return '<span class="epss"><span class="trilho"><i style="width:' + Math.max(2, v.epss * 100) + '%;background:' + cor + '"></i></span>' + pct(v.epss, v.epss >= 0.1 ? 0 : 1) + '</span>';
  }
  function tabela(f) {
    var ord = $('#ordem').value, l = f.slice();
    if (ord === 'inc') l.sort(function (a, b) { return b.incT - a.incT || (a.cve < b.cve ? 1 : -1); });
    else if (ord === 'epss') l.sort(function (a, b) { return (b.epss || 0) - (a.epss || 0); });
    else l.sort(function (a, b) { return a.cve < b.cve ? 1 : -1; });
    var pags = Math.max(1, Math.ceil(l.length / POR_PAG)); pagina = Math.min(pagina, pags - 1);
    var p = l.slice(pagina * POR_PAG, (pagina + 1) * POR_PAG);
    $('#infoTab').textContent = fmt(l.length) + ' falha' + (l.length === 1 ? '' : 's') + ' · clique numa linha para ver o detalhe';
    $('#tabCat').innerHTML = '<thead><tr><th>CVE</th><th>Fabricante</th><th class="esc-m">Produto</th><th class="esc-m">Incluída</th><th>EPSS</th><th class="esc-m">Ransomware</th></tr></thead><tbody>' +
      p.map(function (v, i) {
        var op = OP.porCve[v.cve];
        return '<tr data-cve="' + esc(v.cve) + '" style="animation-delay:' + i * 8 + 'ms"><td class="mono">' + esc(v.cve) + (v.novo ? '<span class="novo">NOVA</span>' : '') + (op ? ' <span title="Afeta o inventário">🏢</span>' : '') + '</td><td>' + esc(v.fab) + '</td><td class="esc-m">' + esc(v.prod) + '</td><td class="mono esc-m">' + dataBr(v.incT) + '</td><td>' + epssHtml(v) + '</td><td class="esc-m">' + (v.rw ? '<span class="rw">🔒 sim</span>' : '<span class="mut">—</span>') + '</td></tr>';
      }).join('') + '</tbody>';
    $('#pag').innerHTML = '<span>Página ' + (pagina + 1) + ' de ' + pags + ' · 🏢 = afeta o inventário da operadora</span><span><button class="btn small" data-p="-1"' + (pagina ? '' : ' disabled') + '>← Anterior</button> <button class="btn small" data-p="1"' + (pagina < pags - 1 ? '' : ' disabled') + '>Próxima →</button></span>';
  }
  $('#pag').addEventListener('click', function (e) { var b = e.target.closest('[data-p]'); if (!b) return; pagina += +b.getAttribute('data-p'); tabela(filtrados()); $('#tabCat').scrollIntoView({ block: 'nearest' }); });
  $('#tabCat').addEventListener('click', function (e) { var r = e.target.closest('tr[data-cve]'); if (r) abrirDetalhe(r.getAttribute('data-cve')); });
  var tBusca = 0;
  $('#busca').addEventListener('input', function () { var v = this.value.trim(); clearTimeout(tBusca); tBusca = setTimeout(function () { filtro.texto = v; pagina = 0; renderPanorama(); }, 180); });
  $('#ordem').addEventListener('change', function () { pagina = 0; tabela(filtrados()); });

  /* ---------- Corrida do catálogo ---------- */
  var corrida = { t: 0, rodando: false, raf: 0, ultimo: 0, quadro: 0, ini: Date.UTC(2021, 10, 1), fim: function () { return K.hoje; }, els: {} };
  function renderCorrida(forcar) {
    var box = $('#corrida'), c = {}, total = 0, ult = [];
    for (var i = 0; i < K.v.length && K.v[i].incT <= corrida.t; i++) { c[K.v[i].fab] = (c[K.v[i].fab] || 0) + 1; total++; ult.push(K.v[i]); }
    var top = Object.keys(c).sort(function (a, b) { return c[b] - c[a] || (a < b ? -1 : 1); }).slice(0, 10), max = top.length ? c[top[0]] : 1;
    var H = 30;
    Object.keys(corrida.els).forEach(function (f) { if (top.indexOf(f) < 0) { var el = corrida.els[f]; el.style.opacity = 0; el.style.transform = 'translateY(' + (10 * H) + 'px)'; } });
    top.forEach(function (f, r) {
      var el = corrida.els[f];
      if (!el) {
        el = document.createElement('div'); el.className = 'lin'; el.style.transform = 'translateY(' + (10 * H) + 'px)'; el.style.opacity = 0;
        el.innerHTML = '<span>' + esc(f) + '</span><div class="bar"><i></i><b></b></div>'; box.appendChild(el); corrida.els[f] = el; void el.offsetWidth;
      }
      el.classList.toggle('lider', r === 0);
      el.style.opacity = 1; el.style.transform = 'translateY(' + (r * H) + 'px)';
      el.querySelector('i').style.width = (c[f] / max * 88) + '%';
      el.querySelector('b').textContent = c[f];
    });
    $('#dataCorrida').textContent = mesBr(corrida.t);
    $('#totCorrida').textContent = fmt(total);
    $('#scrubCorrida').value = Math.round((corrida.t - corrida.ini) / (corrida.fim() - corrida.ini) * 1000);
    var u = ult.slice(-1)[0];
    $('#ticker').innerHTML = u ? 'Última inclusão até aqui: <b>' + esc(u.cve) + '</b> · ' + esc(u.nome) : '';
  }
  function passoCorrida(t) {
    if (!corrida.rodando) return;
    var dt = Math.min(t - corrida.ultimo, 100); corrida.ultimo = t;
    corrida.t += dt * (corrida.fim() - corrida.ini) / +$('#velCorrida').value;
    if (corrida.t >= corrida.fim()) { corrida.t = corrida.fim(); pararCorrida(); renderCorrida(); toast('🏁 Fim da corrida', 'Hoje o catálogo tem ' + fmt(K.v.length) + ' falhas exploradas, de ' + fmt(K.fabs.length) + ' fabricantes. Líder: ' + esc(K.fabs[0]) + '.', '#a78bfa'); return; }
    if (t - corrida.quadro > 90) { corrida.quadro = t; renderCorrida(); }
    corrida.raf = requestAnimationFrame(passoCorrida);
  }
  function pararCorrida() { corrida.rodando = false; cancelAnimationFrame(corrida.raf); $('#playCorrida').textContent = corrida.t >= corrida.fim() ? '↺ Reproduzir de novo' : '▶ Continuar'; }
  $('#playCorrida').addEventListener('click', function () {
    if (corrida.rodando) { pararCorrida(); return; }
    if (corrida.t >= corrida.fim()) corrida.t = corrida.ini;
    corrida.rodando = true; corrida.ultimo = performance.now(); this.textContent = '⏸ Pausar';
    renderCorrida(); corrida.raf = requestAnimationFrame(passoCorrida);
  });
  $('#scrubCorrida').addEventListener('input', function () {
    corrida.t = corrida.ini + (corrida.fim() - corrida.ini) * (+this.value / 1000);
    if (!corrida.rodando) $('#playCorrida').textContent = corrida.t >= corrida.fim() ? '▶ Reproduzir de 2021 até hoje' : '▶ Continuar';
    renderCorrida();
  });

  /* ---------- Prioridade ---------- */
  function renderPrioridade() {
    var box = $('#kpisOp'), l = OP.lista, ab = l.filter(aberta), atr = l.filter(atrasada);
    if (!box.children.length) box.innerHTML = ['Falhas que afetam o inventário', 'Abertas', 'Fora do SLA', 'Críticas abertas', 'Índice de exposição'].map(function (t, i) {
      return '<div class="kpi"><small>' + t + '</small><b id="o' + i + '">0</b><div class="det" id="od' + i + '"></div></div>';
    }).join('');
    var crit = ab.filter(function (o) { return o.sev === 'critica'; }).length, ativos = {};
    l.forEach(function (o) { o.itens.forEach(function (it) { ativos[it.nome] = 1; }); });
    contar($('#o0'), l.length); $('#od0').textContent = 'em ' + Object.keys(ativos).length + ' de ' + est.inv.length + ' ativos do inventário';
    contar($('#o1'), ab.length); $('#od1').textContent = l.length ? pct(ab.length / l.length, 0) + ' ainda sem correção concluída' : '';
    contar($('#o2'), atr.length); $('#o2').style.color = atr.length ? 'var(--bad)' : 'var(--ok)'; $('#od2').textContent = atr.length ? 'passaram do prazo interno' : 'tudo dentro do prazo';
    contar($('#o3'), crit); $('#o3').style.color = crit ? 'var(--bad)' : 'var(--ok)'; $('#od3').textContent = 'SLA de 7 dias';
    contar($('#o4'), exposicao(l)); $('#od4').textContent = 'soma das notas das falhas abertas';
    dispersao(); ranking();
  }
  function dispersao() {
    var W = 1000, Hh = 420, X0 = 56, X1 = 984, Y0 = 20, Y1 = 376, maxD = Math.max(1, (K.hoje - Date.UTC(2021, 10, 1)) / DIA);
    var lx = function (d) { return X0 + Math.log10(Math.max(1, d)) / Math.log10(maxD) * (X1 - X0); };
    var ly = function (e) { return Y1 - Math.sqrt(e) * (Y1 - Y0); };
    var h = '';
    // quadrantes
    var xq = lx(90), yq = ly(0.5);
    h += '<rect x="' + X0 + '" y="' + Y0 + '" width="' + (xq - X0) + '" height="' + (yq - Y0) + '" fill="rgba(248,113,113,.06)"/>';
    h += '<rect x="' + xq + '" y="' + Y0 + '" width="' + (X1 - xq) + '" height="' + (yq - Y0) + '" fill="rgba(251,146,60,.04)"/>';
    [0, 0.1, 0.25, 0.5, 0.75, 1].forEach(function (e) { var y = ly(e); h += '<line x1="' + X0 + '" x2="' + X1 + '" y1="' + y + '" y2="' + y + '" stroke="#1f2a3d"/><text x="' + (X0 - 8) + '" y="' + (y + 4) + '" text-anchor="end" fill="#5b6478" font-size="11" font-family="Consolas,monospace">' + Math.round(e * 100) + '%</text>'; });
    [1, 7, 30, 90, 365, 1000].forEach(function (d) { if (d > maxD) return; var x = lx(d); h += '<line x1="' + x + '" x2="' + x + '" y1="' + Y0 + '" y2="' + Y1 + '" stroke="#1f2a3d"/><text x="' + x + '" y="' + (Y1 + 18) + '" text-anchor="middle" fill="#5b6478" font-size="11" font-family="Consolas,monospace">' + (d < 365 ? d + ' d' : (d / 365).toFixed(d === 365 ? 0 : 1).replace('.', ',') + ' ano' + (d === 365 ? '' : 's')) + '</text>'; });
    h += '<line x1="' + xq + '" x2="' + xq + '" y1="' + Y0 + '" y2="' + Y1 + '" stroke="#5b6478" stroke-dasharray="4 4"/><line x1="' + X0 + '" x2="' + X1 + '" y1="' + yq + '" y2="' + yq + '" stroke="#5b6478" stroke-dasharray="4 4"/>';
    var rot = function (x, y, t, a, cor) { return '<text x="' + x + '" y="' + y + '" text-anchor="' + a + '" fill="' + cor + '" font-size="12" font-weight="700" font-family="Segoe UI,sans-serif" stroke="#111827" stroke-width="4" paint-order="stroke">' + t + '</text>'; };
    var rotulos = rot(X0 + 8, Y0 + 16, 'Nova e provável: corrigir já', 'start', '#f87171') + rot(X1 - 8, Y0 + 16, 'Antiga e provável: dívida perigosa', 'end', '#fb923c') +
      rot(X0 + 8, Y1 - 8, 'Nova, menos provável: acompanhar', 'start', '#8b93a7') + rot(X1 - 8, Y1 - 8, 'Antiga, pouco provável: rotina', 'end', '#8b93a7');
    h += '<text x="' + ((X0 + X1) / 2) + '" y="' + (Hh - 4) + '" text-anchor="middle" fill="#8b93a7" font-size="12" font-family="Segoe UI,sans-serif">Tempo desde a inclusão no catálogo (escala log)</text>' +
      '<text transform="translate(14 ' + ((Y0 + Y1) / 2) + ') rotate(-90)" text-anchor="middle" fill="#8b93a7" font-size="12" font-family="Segoe UI,sans-serif">EPSS · chance de exploração em 30 dias</text>';
    var pts = OP.lista.filter(function (o) { return verCorrigidas || aberta(o); }).slice().reverse(), n = 0;
    pts.forEach(function (o) {
      var d = (K.hoje - o.v.incT) / DIA, x = lx(d + 1) + (hash(o.v.cve + 'j') - .5) * 6, y = ly(o.v.epss || 0), atraso = REDUZ ? 0 : Math.min(n++ * 4, 900);
      var cor = SEV[o.sev].cor, st = 'animation-delay:' + atraso + 'ms', a = ' class="pt" data-cve="' + esc(o.v.cve) + '" style="' + st + '"';
      if (!aberta(o)) h += '<circle' + a + ' cx="' + x + '" cy="' + y + '" r="4.5" fill="none" stroke="#5b6478" stroke-width="2"/>';
      else if (o.sev === 'critica') h += '<path' + a + ' d="M' + x + ' ' + (y - 7) + 'L' + (x + 6.5) + ' ' + (y + 5) + 'L' + (x - 6.5) + ' ' + (y + 5) + 'Z" fill="' + cor + '" stroke="#111827" stroke-width="2"/>';
      else if (o.sev === 'alta') h += '<path' + a + ' d="M' + x + ' ' + (y - 6.5) + 'L' + (x + 6.5) + ' ' + y + 'L' + x + ' ' + (y + 6.5) + 'L' + (x - 6.5) + ' ' + y + 'Z" fill="' + cor + '" stroke="#111827" stroke-width="2"/>';
      else h += '<circle' + a + ' cx="' + x + '" cy="' + y + '" r="5" fill="' + cor + '" stroke="#111827" stroke-width="2"/>';
    });
    $('#dispersao').innerHTML = h + '<g style="pointer-events:none">' + rotulos + '</g><g id="dispTip"></g>';
  }
  $('#dispersao').addEventListener('click', function (e) { var p = e.target.closest('.pt'); if (p) abrirDetalhe(p.getAttribute('data-cve')); });
  $('#dispersao').addEventListener('mouseover', function (e) {
    var p = e.target.closest('.pt'), g = $('#dispTip'); if (!g) return;
    if (!p) { g.innerHTML = ''; return; }
    var o = OP.porCve[p.getAttribute('data-cve')], bb = p.getBBox(), x = bb.x + bb.width / 2, y = bb.y;
    var t1 = o.v.cve + ' · ' + o.v.fab, t2 = 'EPSS ' + pct(o.v.epss || 0, 0) + ' · nota ' + o.n.total + ' · ' + SEV[o.sev].nome;
    var w = Math.max(t1.length, t2.length) * 6.6 + 20, bx = Math.min(Math.max(x - w / 2, 4), 996 - w), by = y - 50 < 4 ? y + 18 : y - 50;
    g.innerHTML = '<rect x="' + bx + '" y="' + by + '" width="' + w + '" height="40" rx="8" fill="#0b111c" stroke="#1f2a3d"/><text x="' + (bx + 10) + '" y="' + (by + 17) + '" fill="#e6e9ef" font-size="12" font-weight="700" font-family="Consolas,monospace">' + esc(t1) + '</text><text x="' + (bx + 10) + '" y="' + (by + 32) + '" fill="#8b93a7" font-size="11" font-family="Consolas,monospace">' + esc(t2) + '</text>';
  });
  $('#dispersao').addEventListener('mouseleave', function () { var g = $('#dispTip'); if (g) g.innerHTML = ''; });
  $('#verCorrigidas').addEventListener('change', function () { verCorrigidas = this.checked; dispersao(); });

  var PARTES = [['epss', 'EPSS', '#f87171'], ['rw', 'Ransomware', '#a78bfa'], ['novo', 'Entrou há pouco', '#34d399'], ['ativo', 'Ativo crítico', '#38bdf8'], ['net', 'Exposto à internet', '#fbbf24']];
  function decomp(n) { return '<div class="decomp" title="' + PARTES.map(function (p) { return p[1] + ': ' + Math.round(n[p[0]]); }).join(' · ') + '">' + PARTES.map(function (p) { return n[p[0]] ? '<i style="width:' + n[p[0]] + '%;background:' + p[2] + '"></i>' : ''; }).join('') + '</div>'; }
  function selo(o) { return o.s === 'corrigida' ? '<span class="selo corr">✓ Corrigida</span>' : '<span class="selo ' + o.sev + '">' + SEV[o.sev].ic + ' ' + SEV[o.sev].nome + '</span>'; }
  function ranking() {
    var l = OP.lista.filter(aberta).slice(0, 15);
    $('#ranking').innerHTML = (l.length ? l.map(function (o, i) {
      return '<div class="rk" data-cve="' + esc(o.v.cve) + '" style="animation-delay:' + i * 30 + 'ms"><span class="pos">' + (i + 1) + '</span><div><b class="mono" style="font-size:13px">' + esc(o.v.cve) + '</b> ' + selo(o) + (o.v.rw ? ' <span class="rw">🔒</span>' : '') +
        '<small>' + esc(o.v.fab + ' · ' + o.v.prod) + ' → ' + esc(o.ativo.nome) + '</small></div>' + decomp(o.n) + '<span class="nota" style="color:' + SEV[o.sev].cor + '">' + o.n.total + '</span></div>';
    }).join('') : '<p class="mut">Nenhuma falha aberta. 🎉</p>') +
      '<div class="legenda" style="margin-top:10px">' + PARTES.map(function (p) { return '<span><i style="background:' + p[2] + '"></i>' + p[1] + '</span>'; }).join('') + '</div>';
  }
  $('#ranking').addEventListener('click', function (e) { var r = e.target.closest('.rk'); if (r) abrirDetalhe(r.getAttribute('data-cve')); });

  /* ---------- Quadro de SLA ---------- */
  var mostrar = { aberta: 12, andamento: 12, corrigida: 12 }, chegaram = {};
  function prazoTxt(o) {
    if (o.s === 'corrigida') return { t: 'corrigida em ' + dataBr(o.em) + (o.em <= o.prazo ? ' · no prazo' : ' · com atraso'), atraso: o.em > o.prazo, p: 1 };
    var falta = Math.round((o.prazo - K.hoje) / DIA), sla = SEV[o.sev].sla, p = Math.min(1, Math.max(0, (K.hoje - o.v.incT) / DIA / sla));
    return falta >= 0 ? { t: 'faltam ' + falta + ' dia' + (falta === 1 ? '' : 's') + ' (SLA ' + sla + ' d)', atraso: false, p: p } : { t: 'atrasada há ' + fmt(-falta) + ' dia' + (falta === -1 ? '' : 's'), atraso: true, p: 1 };
  }
  function renderSla() {
    var box = $('#kanban');
    box.innerHTML = COLS.map(function (c, ci) {
      var l = OP.lista.filter(function (o) { return o.s === c.id; });
      if (c.id === 'corrigida') l.sort(function (a, b) { return (chegaram[b.v.cve] ? 1 : 0) - (chegaram[a.v.cve] ? 1 : 0) || b.em - a.em; });
      else l.sort(function (a, b) { return (chegaram[b.v.cve] ? 1 : 0) - (chegaram[a.v.cve] ? 1 : 0) || atrasada(b) - atrasada(a) || b.n.total - a.n.total; });
      var vis = l.slice(0, mostrar[c.id]);
      return '<div class="col-k" data-col="' + c.id + '"><h4>' + c.ic + ' ' + c.nome + ' <b>' + fmt(l.length) + '</b></h4>' +
        vis.map(function (o, i) {
          var pz = prazoTxt(o), cor = o.s === 'corrigida' ? '#34d399' : SEV[o.sev].cor;
          return '<div class="kc' + (chegaram[o.v.cve] ? ' chegou' : '') + '" draggable="true" data-cve="' + esc(o.v.cve) + '" style="--c:' + cor + ';animation-delay:' + Math.min(i * 20, 300) + 'ms">' +
            '<div class="top"><b>' + esc(o.v.cve) + '</b>' + selo(o) + '</div><div class="prod">' + esc(o.v.fab + ' ' + o.v.prod) + ' · nota ' + o.n.total + '</div>' +
            '<div class="prazo' + (pz.atraso ? ' atraso' : '') + '"><span>' + (pz.atraso && o.s !== 'corrigida' ? '⏰ ' : '') + pz.t + '</span></div>' +
            '<div class="trilho"><i data-w="' + (pz.p * 100).toFixed(0) + '%" style="background:' + (pz.atraso ? 'var(--bad)' : pz.p > .7 ? 'var(--warn)' : 'var(--ok)') + '"></i></div>' +
            '<div class="mover">' + (ci > 0 ? '<button data-m="' + COLS[ci - 1].id + '">← ' + COLS[ci - 1].nome + '</button>' : '') + (ci < 2 ? '<button data-m="' + COLS[ci + 1].id + '">' + COLS[ci + 1].nome + ' →</button>' : '') + '</div></div>';
        }).join('') + (l.length > vis.length ? '<button class="btn small mais" data-mais="' + c.id + '">Mostrar mais ' + Math.min(24, l.length - vis.length) + ' de ' + fmt(l.length - vis.length) + '</button>' : '') +
        (!l.length ? '<p class="mut" style="text-align:center;margin-top:30px">Arraste um cartão para cá</p>' : '') + '</div>';
    }).join('');
    larguras(box); chegaram = {};
    sugestao();
  }
  function mover(cve, para) {
    var o = OP.porCve[cve]; if (!o || o.s === para) return;
    est.st[cve] = { s: para, em: para === 'corrigida' ? K.hoje : null }; o.s = para; o.em = est.st[cve].em; chegaram[cve] = 1;
    salvar(); simAtual = null; $('#simRes').innerHTML = ''; $$('#simBotoes .btn').forEach(function (b) { b.classList.remove('ativo'); });
    renderTudo();
  }
  $('#kanban').addEventListener('click', function (e) {
    var m = e.target.closest('[data-m]'); if (m) { e.stopPropagation(); mover(m.closest('.kc').getAttribute('data-cve'), m.getAttribute('data-m')); return; }
    var mais = e.target.closest('[data-mais]'); if (mais) { mostrar[mais.getAttribute('data-mais')] += 24; renderSla(); return; }
    var k = e.target.closest('.kc'); if (k) abrirDetalhe(k.getAttribute('data-cve'));
  });
  $('#kanban').addEventListener('dragstart', function (e) { var k = e.target.closest('.kc'); if (k) e.dataTransfer.setData('text/plain', k.getAttribute('data-cve')); });
  $('#kanban').addEventListener('dragover', function (e) { var c = e.target.closest('.col-k'); if (c) { e.preventDefault(); $$('.col-k').forEach(function (x) { x.classList.toggle('alvo', x === c); }); } });
  $('#kanban').addEventListener('dragleave', function (e) { if (!e.relatedTarget || !this.contains(e.relatedTarget)) $$('.col-k').forEach(function (x) { x.classList.remove('alvo'); }); });
  $('#kanban').addEventListener('drop', function (e) { var c = e.target.closest('.col-k'); if (!c) return; e.preventDefault(); $$('.col-k').forEach(function (x) { x.classList.remove('alvo'); }); mover(e.dataTransfer.getData('text/plain'), c.getAttribute('data-col')); });

  // simulador "e se"
  var SIMS = {
    top10: { nome: 'as 10 falhas abertas de maior nota', sel: function (ab) { return ab.slice(0, 10); } },
    rw: { nome: 'todas as falhas usadas por ransomware', sel: function (ab) { return ab.filter(function (o) { return o.v.rw; }); } },
    internet: { nome: 'as falhas em ativos expostos à internet', sel: function (ab) { return ab.filter(function (o) { return o.itens.some(function (it) { return it.net; }); }); } },
    atrasadas: { nome: 'todas as falhas fora do SLA', sel: function (ab) { return ab.filter(atrasada); } }
  };
  var simAtual = null, desfazer = null;
  $('#simBotoes').addEventListener('click', function (e) {
    var b = e.target.closest('[data-sim]'); if (!b) return;
    $$('#simBotoes .btn').forEach(function (x) { x.classList.toggle('ativo', x === b); });
    var s = SIMS[b.getAttribute('data-sim')], ab = OP.lista.filter(aberta), alvo = s.sel(ab);
    var antes = exposicao(OP.lista), depois = antes - alvo.reduce(function (t, o) { return t + o.n.total; }, 0);
    var atrAntes = ab.filter(atrasada).length, atrDepois = atrAntes - alvo.filter(atrasada).length;
    var critAntes = ab.filter(function (o) { return o.sev === 'critica'; }).length, critDepois = critAntes - alvo.filter(function (o) { return o.sev === 'critica'; }).length;
    simAtual = alvo;
    var queda = antes ? (1 - depois / antes) : 0;
    $('#simRes').innerHTML = '<div class="sim-barra"><span>Exposição hoje</span><div class="trilho"><i data-w="100%" style="background:var(--bad)"></i></div><b>' + fmt(antes) + '</b></div>' +
      '<div class="sim-barra"><span>Depois</span><div class="trilho"><i data-w="' + (antes ? depois / antes * 100 : 0).toFixed(1) + '%" style="background:var(--ok)"></i></div><b id="simDepois">' + fmt(antes) + '</b></div>' +
      '<div class="sim-resumo"><span class="queda">−' + pct(queda, 0) + '</span><span>de exposição corrigindo <b>' + fmt(alvo.length) + '</b> falha' + (alvo.length === 1 ? '' : 's') + ' (' + s.nome + '). Fora do SLA: ' + atrAntes + ' → <b>' + atrDepois + '</b>. Críticas abertas: ' + critAntes + ' → <b>' + critDepois + '</b>.</span>' +
      (alvo.length ? '<button class="btn small primary" id="simAplicar">Aplicar ao quadro</button>' : '') + '</div>';
    larguras($('#simRes'));
    var el = $('#simDepois'); el._v = antes; contar(el, depois);
  });
  $('#simRes').addEventListener('click', function (e) {
    if (e.target.id === 'simAplicar' && simAtual) {
      desfazer = {}; simAtual.forEach(function (o) { desfazer[o.v.cve] = est.st[o.v.cve] ? JSON.parse(JSON.stringify(est.st[o.v.cve])) : null; est.st[o.v.cve] = { s: 'corrigida', em: K.hoje }; chegaram[o.v.cve] = 1; });
      var n = simAtual.length; simAtual = null; salvar(); recalcularSoStatus();
      $('#simRes').innerHTML = '<div class="sim-resumo"><span>✅ ' + n + ' falha' + (n === 1 ? '' : 's') + ' movida' + (n === 1 ? '' : 's') + ' para "Corrigida".</span><button class="btn small" id="simDesfazer">Desfazer</button></div>';
      $$('#simBotoes .btn').forEach(function (b) { b.classList.remove('ativo'); });
    } else if (e.target.id === 'simDesfazer' && desfazer) {
      Object.keys(desfazer).forEach(function (c) { if (desfazer[c]) est.st[c] = desfazer[c]; else delete est.st[c]; });
      desfazer = null; salvar(); recalcularSoStatus(); $('#simRes').innerHTML = '';
    }
  });
  function recalcularSoStatus() {
    OP.lista.forEach(function (o) { var st = est.st[o.v.cve] || statusPadrao(o); o.s = st.s; o.em = st.em; });
    renderTudo();
  }

  function sugestao() {
    var l = OP.lista, ok = l.filter(noPrazo).length, tx = l.length ? ok / l.length : 0;
    var n3 = !est.inv.length ? 0 : !l.length ? 1 : tx >= 0.95 ? 3 : tx >= 0.8 ? 2 : 1;
    var n4 = K.fonte === 'auto' ? (est.inv.length ? 3 : 2) : 2;
    var atual = {};
    try { var g = JSON.parse(localStorage.getItem(CC.STORAGE)); if (g && g.respostas) atual = g.respostas; } catch (e) {}
    var resp = function (id) { return typeof atual[id] === 'number' ? 'Sua resposta atual no Governar é <b style="color:var(--text)">' + atual[id] + ' · ' + CC.NIVEIS[atual[id]].nome + '</b>.' : 'Você ainda não respondeu o ' + id + ' no Governar.'; };
    $('#sugestao').innerHTML = '<h3 style="margin-bottom:8px">Sugestão para o Governar</h3>' +
      '<div class="sug"><div class="nv">' + n3 + '</div><div style="flex:1;min-width:240px"><b>ID-3 · Ciclos de avaliação de vulnerabilidades</b><p class="mut" style="margin:4px 0 0">' + pct(tx, 0) + ' das ' + fmt(l.length) + ' falhas que afetam o inventário foram tratadas dentro do SLA (ou ainda estão no prazo). Isso indica nível <b style="color:var(--text)">' + n3 + ' · ' + CC.NIVEIS[n3].nome + '</b> (3 exige 95% ou mais; 2, 80% ou mais). ' + resp('ID-3') + '</p></div></div>' +
      '<div class="sug"><div class="nv">' + n4 + '</div><div style="flex:1;min-width:240px"><b>ID-4 · Inteligência de ameaças</b><p class="mut" style="margin:4px 0 0">' + (K.fonte === 'auto' ? 'O catálogo de ameaças chega todo dia de forma automática e é cruzado com o inventário' : 'O catálogo foi lido de uma cópia, sem a coleta diária automática') + ', o que indica nível <b style="color:var(--text)">' + n4 + ' · ' + CC.NIVEIS[n4].nome + '</b>. O nível 4 exige indicadores de efetividade e melhoria contínua, que este laboratório não comprova. ' + resp('ID-4') + '</p></div></div>' +
      '<p class="mut" style="margin:10px 0 0">A sugestão não altera suas respostas. <a href="../governar/#questionario">Abrir o Governar →</a></p>';
  }

  /* ---------- Inventário ---------- */
  function renderInv(piscar) {
    var cont = est.inv.map(function (it) { var n = 0, ab = 0; OP.lista.forEach(function (o) { if (o.itens.indexOf(it) >= 0) { n++; if (aberta(o)) ab++; } }); return { n: n, ab: ab }; });
    $('#tabInv').innerHTML = '<thead><tr><th>Ativo</th><th>Fabricante</th><th>Produto (palavras)</th><th>Criticidade</th><th>Internet</th><th title="Falhas do KEV que afetam este ativo">No KEV</th><th>Abertas</th><th></th></tr></thead><tbody>' +
      est.inv.map(function (it, i) {
        return '<tr data-i="' + i + '"' + (piscar === i ? ' class="piscou"' : '') + ' style="animation-delay:' + i * 20 + 'ms"><td>' + esc(it.nome) + '</td><td>' + esc(it.fab) + '</td><td class="mono" style="font-size:12px">' + esc(it.prod) + '</td>' +
          '<td><select data-k="crit">' + ['alta', 'media', 'baixa'].map(function (c) { return '<option value="' + c + '"' + (it.crit === c ? ' selected' : '') + '>' + { alta: 'Alta', media: 'Média', baixa: 'Baixa' }[c] + '</option>'; }).join('') + '</select></td>' +
          '<td><label class="chk"><input type="checkbox" data-k="net"' + (it.net ? ' checked' : '') + '> sim</label></td>' +
          '<td class="n">' + cont[i].n + '</td><td class="n" style="color:' + (cont[i].ab ? 'var(--bad)' : 'var(--ok)') + '">' + cont[i].ab + '</td><td><button class="rm" data-rm="' + i + '" title="Remover">✕</button></td></tr>';
      }).join('') + '</tbody>';
  }
  function mudouInv(msg, piscar) {
    var antes = OP.lista.length, abAntes = OP.lista.filter(aberta).length, expAntes = exposicao(OP.lista);
    salvar(); recalcular(); renderInv(piscar);
    var d = OP.lista.length - antes, dExp = exposicao(OP.lista) - expAntes;
    toast(msg, (d ? (d > 0 ? '+' : '') + d + ' falha(s) do KEV ' + (d > 0 ? 'passaram a afetar' : 'deixaram de afetar') + ' o inventário. ' : 'Mesmas falhas afetando o inventário. ') +
      'Abertas: ' + abAntes + ' → ' + OP.lista.filter(aberta).length + '. Exposição: ' + (dExp >= 0 ? '+' : '') + fmt(dExp) + '.', dExp > 0 ? '#f87171' : '#34d399');
  }
  $('#tabInv').addEventListener('change', function (e) {
    var tr = e.target.closest('tr[data-i]'); if (!tr) return; var i = +tr.getAttribute('data-i'), k = e.target.getAttribute('data-k');
    if (k === 'crit') est.inv[i].crit = e.target.value; else if (k === 'net') est.inv[i].net = e.target.checked; else return;
    mudouInv('🏢 ' + esc(est.inv[i].nome) + ' atualizado', i);
  });
  $('#tabInv').addEventListener('click', function (e) {
    var b = e.target.closest('[data-rm]'); if (!b) return; var i = +b.getAttribute('data-rm'), nome = est.inv[i].nome;
    est.inv.splice(i, 1); mudouInv('🗑️ ' + esc(nome) + ' removido');
  });
  $('#restaurarInv').addEventListener('click', function () { est.inv = JSON.parse(JSON.stringify(INV_PADRAO)); est.st = {}; mudouInv('↺ Inventário de exemplo restaurado'); });
  function previa() {
    var it = { fab: $('#invFab').value.trim(), prod: $('#invProd').value.trim() };
    var prods = {}; K.v.forEach(function (v) { if (v.fab.toLowerCase() === it.fab.toLowerCase()) prods[v.prod] = 1; });
    $('#listaProd').innerHTML = Object.keys(prods).slice(0, 60).map(function (p) { return '<option value="' + esc(p) + '">'; }).join('');
    if (!it.fab || !it.prod) { $('#previaInv').textContent = it.fab && !Object.keys(prods).length ? 'Este fabricante não aparece no catálogo KEV.' : ''; return; }
    var n = K.v.filter(function (v) { return casa(it, v); }).length;
    $('#previaInv').innerHTML = n ? '🔎 Este ativo casaria com <b style="color:var(--text)">' + n + '</b> falha' + (n === 1 ? '' : 's') + ' do catálogo.' : 'Nenhuma falha do catálogo casa com esse produto (ainda bem!).';
  }
  ['#invFab', '#invProd'].forEach(function (s) { $(s).addEventListener('input', previa); });
  $('#formInv').addEventListener('submit', function (e) {
    e.preventDefault();
    var it = { nome: $('#invNome').value.trim(), fab: $('#invFab').value.trim(), prod: $('#invProd').value.trim(), crit: $('#invCrit').value, net: $('#invNet').checked };
    if (!it.nome || !it.fab || !it.prod) return;
    var exato = K.fabs.filter(function (f) { return f.toLowerCase() === it.fab.toLowerCase(); })[0]; if (exato) it.fab = exato;
    est.inv.push(it); this.reset(); $('#previaInv').textContent = '';
    mudouInv('➕ ' + esc(it.nome) + ' adicionado', est.inv.length - 1);
  });

  /* ---------- Detalhe ---------- */
  function abrirDetalhe(cve) {
    var v = K.porCve[cve]; if (!v) return; var o = OP.porCve[cve];
    $('#gTitulo').innerHTML = '<span class="mono">' + esc(v.cve) + '</span>' + (v.novo ? '<span class="novo">NOVA</span>' : '');
    var e = v.epss || 0, C = 2 * Math.PI * 60 / 2;
    var cor = e >= 0.5 ? '#f87171' : e >= 0.1 ? '#fbbf24' : '#38bdf8';
    var h = '<p style="font-weight:600;color:var(--text)">' + esc(v.nome) + '</p>' +
      '<div class="medidor"><svg viewBox="0 0 150 90" aria-label="EPSS"><path d="M15 80 A60 60 0 0 1 135 80" fill="none" stroke="#1f2a3d" stroke-width="12" stroke-linecap="round"/>' +
      '<path class="arco" d="M15 80 A60 60 0 0 1 135 80" fill="none" stroke="' + cor + '" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '" data-off="' + (C * (1 - e)) + '"/>' +
      '<text x="75" y="72" text-anchor="middle" fill="#e6e9ef" font-size="22" font-weight="700" font-family="Consolas,monospace">' + (v.epss == null ? '—' : pct(e, e >= 0.1 ? 0 : 1)) + '</text></svg>' +
      '<div><b>EPSS</b><p class="mut" style="margin:2px 0 0">Chance estimada de exploração nos próximos 30 dias' + (v.pct != null ? '. Maior que a de ' + pct(v.pct, 0) + ' de todas as CVEs publicadas.' : '.') + '</p></div></div>' +
      '<h4>Descrição (CISA)</h4><p>' + esc(v.desc) + '</p>' +
      '<div class="fatos"><div><small>Fabricante · produto</small><b>' + esc(v.fab) + ' · ' + esc(v.prod) + '</b></div><div><small>Incluída no KEV</small><b>' + dataBr(v.incT) + ' (há ' + fmt(Math.round((K.hoje - v.incT) / DIA)) + ' dias)</b></div>' +
      '<div><small>Uso por ransomware</small><b' + (v.rw ? ' style="color:#c4b5fd"' : '') + '>' + (v.rw ? '🔒 conhecido' : 'não conhecido') + '</b></div><div><small>Prazo CISA (órgãos federais dos EUA)</small><b>' + dataBr(Date.parse(v.prazoCisa + 'T00:00:00Z')) + '</b></div></div>' +
      (v.cwes.length ? '<h4>Tipo de falha</h4><p>' + v.cwes.map(function (w) { return '<span class="tag">' + esc(w) + '</span> ' + esc(CWE_PT[w] || ''); }).join('<br>') + '</p>' : '') +
      '<h4>Ação exigida (CISA)</h4><p>' + esc(v.acao) + '</p>';
    if (o) {
      var pz = prazoTxt(o);
      h += '<h4>Na operadora fictícia</h4><p>Afeta: ' + o.itens.map(function (it) { return '<b>' + esc(it.nome) + '</b>' + (it.net ? ' 🌐' : ''); }).join(', ') + '</p>' +
        '<div class="fatos"><div><small>Nota de prioridade</small><b style="color:' + SEV[o.sev].cor + '">' + o.n.total + ' · ' + SEV[o.sev].ic + ' ' + SEV[o.sev].nome + '</b></div><div><small>Prazo interno</small><b' + (pz.atraso ? ' style="color:var(--bad)"' : '') + '>' + dataBr(o.prazo) + ' · ' + pz.t + '</b></div></div>' +
        '<h4>Como a nota foi calculada</h4>' + decomp(o.n) + '<p class="mut" style="margin-top:6px">' + PARTES.map(function (p) { return p[1] + ' ' + Math.round(o.n[p[0]]); }).join(' · ') + '</p>' +
        '<h4>Andamento</h4><div class="sim-botoes">' + COLS.map(function (c) { return '<button class="btn small' + (o.s === c.id ? ' primary' : '') + '" data-st="' + c.id + '">' + c.ic + ' ' + c.nome + '</button>'; }).join('') + '</div>';
    } else h += '<h4>Na operadora fictícia</h4><p class="mut">Esta falha não afeta nenhum ativo do inventário.</p>';
    h += '<h4>Saiba mais</h4><p><a href="https://nvd.nist.gov/vuln/detail/' + encodeURIComponent(v.cve) + '" target="_blank" rel="noopener">NVD (NIST) →</a> · <a href="https://www.cisa.gov/known-exploited-vulnerabilities-catalog?search_api_fulltext=' + encodeURIComponent(v.cve) + '" target="_blank" rel="noopener">Catálogo KEV →</a></p>';
    $('#gCorpo').innerHTML = h; $('#gCorpo').setAttribute('data-cve', cve); $('#gCorpo').scrollTop = 0;
    $('#gaveta').hidden = false; $('#veu').hidden = false;
    requestAnimationFrame(function () { requestAnimationFrame(function () { var a = $('#gCorpo .arco'); if (a) a.style.strokeDashoffset = a.getAttribute('data-off'); }); });
  }
  $('#gCorpo').addEventListener('click', function (e) { var b = e.target.closest('[data-st]'); if (!b) return; var c = this.getAttribute('data-cve'); mover(c, b.getAttribute('data-st')); abrirDetalhe(c); });
  function fechar() { $('#gaveta').hidden = true; $('#veu').hidden = true; }
  $('#fecharGaveta').addEventListener('click', fechar); $('#veu').addEventListener('click', fechar);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fechar(); });

  /* ---------- Abas ---------- */
  function abrirAba(aba, inicio) {
    if (!document.getElementById(aba) || !$('[data-aba="' + aba + '"]')) aba = 'panorama';
    $$('#abas button').forEach(function (b) { b.classList.toggle('ativa', b.getAttribute('data-aba') === aba); });
    $$('.aba').forEach(function (s) { s.hidden = s.id !== aba; });
    if (!inicio) history.replaceState(null, '', '#' + aba);
    if (aba === 'prioridade') { $$('#kpisOp b').forEach(function (b) { b._v = 0; b._vis = false; }); renderPrioridade(); }
    if (aba === 'sla') renderSla();
    if (aba === 'panorama') larguras(document.getElementById('panorama'));
  }
  $('#abas').addEventListener('click', function (e) { var b = e.target.closest('[data-aba]'); if (b && K.v.length) abrirAba(b.getAttribute('data-aba')); });

  ler();
  carregar();
  window.ID_ = { K: K, OP: OP, est: est, filtro: filtro, recalcular: recalcular };
})();
