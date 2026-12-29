/* Laboratório Purple Team · fase 2: rodada ao vivo e explorador de logs */
(function () {
  'use strict';
  var T = window.PT_TEL, ADV = window.PT_ADV, STORE = 'purpleTeam.vermelho.v1';
  var TODOS = ADV.passos.map(function (p, i) { return i + 1; });
  var CALMO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return Number(n).toLocaleString('pt-BR'); }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

  var cfg = { semente: 'mare-01', nivel: 'normal', passos: TODOS.slice() };
  var D = null, revelado = false, filtro = { rastro: null }, mostrar = 50, lista = [];
  var pb = { p: 0, on: false, vel: 1, ult: 0, nos: [], total: 0, tempo: 0 };

  /* ---------- configuração (link > navegador > padrão) ---------- */
  function limpa(o) {
    if (!o) return;
    if (typeof o.semente === 'string' && o.semente.trim()) cfg.semente = o.semente.trim().slice(0, 24);
    if (Object.prototype.hasOwnProperty.call(T.NIVEIS, o.nivel)) cfg.nivel = o.nivel;
    if (Array.isArray(o.passos)) cfg.passos = TODOS.filter(function (n) { return o.passos.indexOf(n) >= 0; });
  }
  try { limpa(JSON.parse(localStorage.getItem(STORE))); } catch (e) {}
  (function () {
    var q = new URLSearchParams(location.search), o = {};
    if (q.has('semente')) o.semente = q.get('semente');
    if (q.has('nivel')) o.nivel = q.get('nivel');
    if (q.has('passos')) o.passos = q.get('passos').split(',').map(Number);
    limpa(o);
  })();
  function salvar() { try { localStorage.setItem(STORE, JSON.stringify(cfg)); } catch (e) {} }

  /* ---------- montagem ---------- */
  function montarControles() {
    $('#nivel').innerHTML = Object.keys(T.NIVEIS).map(function (k) { return '<button type="button" data-k="' + k + '">' + T.NIVEIS[k].nome + '</button>'; }).join('');
    $('#liga').innerHTML = ADV.passos.map(function (p, i) { return '<button type="button" data-n="' + (i + 1) + '"><i>' + (i + 1) + '</i><span>' + esc(p.titulo) + '</span></button>'; }).join('');
    $('#nivel').onclick = function (e) { var b = e.target.closest('button'); if (b) { cfg.nivel = b.dataset.k; gerar(); } };
    $('#liga').onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return; var n = +b.dataset.n;
      cfg.passos = TODOS.filter(function (x) { return x === n ? cfg.passos.indexOf(x) < 0 : cfg.passos.indexOf(x) >= 0; }); gerar();
    };
    $('#todos').onclick = function () { cfg.passos = TODOS.slice(); gerar(); };
    $('#nenhum').onclick = function () { cfg.passos = []; gerar(); };
    $('#semente').onchange = function () { cfg.semente = this.value.trim() || 'mare-01'; gerar(); };
    $('#sortear').onclick = function () { cfg.semente = 'mare-' + Math.random().toString(36).slice(2, 7); gerar(); };
    $('#copiar').onclick = function () {
      var u = location.origin + location.pathname + '?semente=' + encodeURIComponent(cfg.semente) + '&nivel=' + cfg.nivel + '&passos=' + cfg.passos.join(',');
      (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { avisar('Link copiado: quem abrir vê exatamente este cenário.'); }, function () { prompt('Copie o link do cenário:', u); });
    };
  }
  function sincronizar() {
    $$('#nivel button').forEach(function (b) { var on = b.dataset.k === cfg.nivel; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $$('#liga button').forEach(function (b) { var on = cfg.passos.indexOf(+b.dataset.n) >= 0; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('#semente').value = cfg.semente; $('#nivelDesc').textContent = T.NIVEIS[cfg.nivel].desc;
  }

  function gerar() {
    parar(); salvar(); sincronizar();
    D = T.gerar(cfg); D.busca = null;
    if (filtro.rastro && cfg.passos.indexOf(filtro.rastro.p) < 0) filtro.rastro = null;
    ultimoPasso = -1;                                      // o mapa se refaz mesmo que o passo atual seja o mesmo
    knots(); kpis(); rastros(); filtrar(); linhaDoTempo(); irPara(Math.min(pb.p, 1));
  }
  function marca(e) { return D.gabarito[e.id] || null; }

  function kpis() {
    var a = 0, l = 0, hosts = {};
    D.eventos.forEach(function (e) { var m = marca(e); if (!m) return; if (m.passo) { a++; hosts[e.host] = 1; } else l++; });
    var n = D.eventos.length;
    var dados = [[fmt(n), 'eventos na rodada'], [fmt(a), 'são do ataque'], [(100 * a / n).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%', 'do total'], [Object.keys(hosts).length, 'hosts com rastro do ataque'], [fmt(l), 'legítimos que parecem ataque']];
    $('#kpis').innerHTML = dados.map(function (d) { return '<div><b>' + d[0] + '</b><span>' + d[1] + '</span></div>'; }).join('');
  }

  /* ---------- tempo: a posição 0..1 anda por trechos, com pausa em cada passo ---------- */
  function knots() {
    var pts = [];
    T.JANELAS.forEach(function (j, k) {
      pts.push({ ts: j.ini, j: k });
      cfg.passos.forEach(function (n) { var ts = T.INICIO[n - 1]; if (ts > j.ini && ts < j.fim) pts.push({ ts: ts, j: k, n: n }); });
      pts.push({ ts: j.fim, j: k, fimJ: true });
    });
    var ac = 0; pb.nos = [];
    pts.forEach(function (a, i) {
      a.t = ac; pb.nos.push(a);
      var b = pts[i + 1]; if (!b || a.fimJ) return;
      ac += 2200 + 5200 * (b.ts - a.ts) / (10 * 3600000);
    });
    pb.total = ac;
  }
  function tsDe(p) {
    var t = p * pb.total, N = pb.nos;
    for (var i = 0; i < N.length - 1; i++) { if (N[i].fimJ) continue; if (t <= N[i + 1].t || i === N.length - 2) { var d = N[i + 1].t - N[i].t; return { ts: N[i].ts + (N[i + 1].ts - N[i].ts) * Math.min(1, d ? (t - N[i].t) / d : 0), j: N[i].j }; } }
    return { ts: N[0].ts, j: 0 };
  }
  function posDe(ts) {
    var N = pb.nos;
    for (var i = 0; i < N.length - 1; i++) if (!N[i].fimJ && ts >= N[i].ts && ts <= N[i + 1].ts) return (N[i].t + (N[i + 1].t - N[i].t) * (ts - N[i].ts) / Math.max(1, N[i + 1].ts - N[i].ts)) / pb.total;
    return 0;
  }

  /* ---------- mapa ---------- */
  var POS = { atacante: [80, 120], c2: [80, 300], 'vpn-borda-01': [245, 90], 'web-portal-02': [245, 200], 'ws-noc-12': [440, 90], 'jump-01': [440, 200], 'mon-01': [440, 310], 'oss-core-01': [655, 90], 'oss-gerencia-03': [655, 200], 'bkp-01': [655, 310] };
  var FIOS = [['atacante', 'vpn-borda-01'], ['vpn-borda-01', 'web-portal-02'], ['web-portal-02', 'ws-noc-12'], ['ws-noc-12', 'jump-01'], ['jump-01', 'oss-core-01'], ['jump-01', 'oss-gerencia-03'], ['mon-01', 'jump-01'], ['bkp-01', 'oss-gerencia-03'], ['c2', 'oss-gerencia-03']];
  var MOV = { 1: ['atacante|vpn-borda-01'], 2: ['atacante|vpn-borda-01'], 3: ['vpn-borda-01|web-portal-02'], 4: ['web-portal-02|ws-noc-12'], 5: [], 6: ['ws-noc-12|jump-01'], 7: [], 8: ['jump-01|oss-core-01', 'jump-01|oss-gerencia-03'], 9: ['jump-01|oss-gerencia-03'], 10: [], 11: ['c2|oss-gerencia-03'], 12: ['c2|oss-gerencia-03'] };
  function montarMapa() {
    var h = '<rect class="zona" x="170" y="42" width="150" height="205" rx="12"/><text class="zona-t" x="180" y="60">borda</text>' +
      '<rect class="zona" x="365" y="42" width="150" height="315" rx="12"/><text class="zona-t" x="375" y="60">corporativo</text>' +
      '<rect class="zona" x="575" y="42" width="165" height="315" rx="12"/><text class="zona-t" x="585" y="60">núcleo da rede</text>';
    FIOS.forEach(function (f) {
      var a = POS[f[0]], b = POS[f[1]], d = f[0] === 'c2' ? 'M80 300 C 200 395, 560 395, 655 200' : 'M' + a[0] + ' ' + a[1] + ' L' + b[0] + ' ' + b[1];
      h += '<path class="fio" data-f="' + f[0] + '|' + f[1] + '" d="' + d + '"/>';
    });
    Object.keys(POS).forEach(function (k) {
      var p = POS[k], fora = k === 'atacante' || k === 'c2', nome = k === 'atacante' ? 'MARÉ CINZA' : k === 'c2' ? 'servidor de comando' : k, w = fora ? (k === 'c2' ? 148 : 110) : 128;
      h += '<g class="host' + (fora ? ' fora' : '') + '" data-h="' + k + '" transform="translate(' + p[0] + ' ' + p[1] + ')"><rect x="' + (-w / 2) + '" y="-20" width="' + w + '" height="40" rx="9"/><text y="-2">' + nome + '</text><text class="ip" y="13">' + (fora ? 'internet' : T.HOSTS[k].ip) + '</text></g>';
    });
    $('#mapa').innerHTML = h;
  }

  /* ---------- quadro da rodada ---------- */
  var ultimoPasso = -1, ultimoFeed = '';
  function idxAte(ts) { var a = 0, b = D.eventos.length; while (a < b) { var m = (a + b) >> 1; if (D.eventos[m].ts <= ts) a = m + 1; else b = m; } return a; }
  function irPara(p) {
    pb.p = Math.max(0, Math.min(1, p)); pb.tempo = pb.p * pb.total;
    var x = tsDe(pb.p), feitos = cfg.passos.filter(function (n) { return T.INICIO[n - 1] <= x.ts + 1; }), atual = feitos[feitos.length - 1] || 0;
    var iso = T.iso(x.ts);
    $('#relogio').textContent = iso.slice(11, 16); $('#janela').textContent = T.JANELAS[x.j].rotulo;
    $('#pos').value = Math.round(pb.p * 1000); $('#pos').setAttribute('aria-valuetext', T.JANELAS[x.j].nome + ' ' + iso.slice(11, 16));
    if (atual !== ultimoPasso) {
      ultimoPasso = atual;
      var usados = {}, tomados = {};
      feitos.forEach(function (n) { MOV[n].forEach(function (f) { usados[f] = 1; }); if (n > 1) tomados[ADV.passos[n - 1].alvo] = 1; });
      $$('.fio').forEach(function (f) { f.setAttribute('class', 'fio' + (usados[f.dataset.f] ? ' usado' : '') + (atual && MOV[atual].indexOf(f.dataset.f) >= 0 ? ' vivo' : '')); });
      $$('.host').forEach(function (g) { var k = g.dataset.h; g.classList.toggle('tomado', !!tomados[k]); g.classList.toggle('vivo', !!atual && ADV.passos[atual - 1].alvo === k); });
      agora(atual); seguirMapa(atual);
    }
    feed(idxAte(x.ts)); desenhar();
  }
  function seguirMapa(n) {                              // no celular o mapa rola junto com o ataque
    var m = $('.mapa'); if (m.scrollWidth <= m.clientWidth) return;
    var x = n ? POS[ADV.passos[n - 1].alvo][0] / 750 * $('#mapa').clientWidth : 0;
    m.scrollTo({ left: x - m.clientWidth / 2, behavior: CALMO ? 'auto' : 'smooth' });
  }
  function agora(n) {
    if (!n) { $('#agora').innerHTML = '<span class="tag">aguardando</span><h3>' + (cfg.passos.length ? 'Rotina normal da operadora' : 'Nenhum passo ligado') + '</h3><p>' + (cfg.passos.length ? 'O adversário ainda não agiu. Os logs mostram só o dia a dia.' : 'Este cenário só tem rotina e atividades legítimas. É bom para medir falsos positivos.') + '</p>'; return; }
    var p = ADV.passos[n - 1];
    $('#agora').innerHTML = '<span class="tag alta">passo ' + n + '</span><span class="tag">' + esc(p.id) + '</span><span class="tag">' + esc(p.hora) + '</span><h3>' + esc(p.titulo) + '</h3><p>' + esc(p.acao) + '</p><p>Alvo: <b class="mono">' + esc(p.alvo) + '</b></p>';
  }
  function feed(ate) {
    var h = '';
    for (var i = ate - 1; i >= Math.max(0, ate - 10); i--) { var e = D.eventos[i], m = marca(e); h += '<div' + (m && m.passo ? ' class="atq"' : '') + '>' + e.hora.slice(11, 19) + ' ' + esc(e.host) + ' · ' + esc(resumo(e)) + '</div>'; }
    if (h !== ultimoFeed) { ultimoFeed = h; $('#feed').innerHTML = h; }
  }
  function quadro(agoraMs) {
    if (!pb.on) return;
    var dt = Math.min(100, agoraMs - pb.ult); pb.ult = agoraMs; pb.tempo += dt * pb.vel;
    irPara(pb.tempo / pb.total);
    if (pb.p >= 1) { parar(); avisar('Rodada completa. Agora procure o ataque nos logs.'); return; }
    requestAnimationFrame(quadro);
  }
  function tocar() { if (pb.on) return parar(); if (pb.p >= 1) irPara(0); pb.on = true; pb.ult = performance.now(); $('#tocar').textContent = '⏸ Pausar'; requestAnimationFrame(quadro); }
  function parar() { pb.on = false; $('#tocar').textContent = '▶ Tocar a rodada'; }

  /* ---------- linha do tempo ---------- */
  var hist = null;
  function linhaDoTempo() {
    var N = 150; hist = { n: new Array(N).fill(0), a: new Array(N).fill(0), N: N };
    D.eventos.forEach(function (e) { var i = Math.min(N - 1, Math.floor(posDe(e.ts) * N)); hist.n[i]++; var m = marca(e); if (m && m.passo) hist.a[i]++; });
    $('#marcos').innerHTML = cfg.passos.map(function (n) { return '<button type="button" style="left:' + (100 * posDe(T.INICIO[n - 1])).toFixed(2) + '%" data-n="' + n + '" title="' + esc(ADV.passos[n - 1].titulo) + '" aria-label="Ir ao passo ' + n + '">' + n + '</button>'; }).join('');
    $('#rotJ').innerHTML = T.JANELAS.map(function (j) { return '<span style="left:' + (100 * posDe(j.ini + 1)).toFixed(2) + '%">' + j.nome + '</span>'; }).join('');
    desenhar();
  }
  function desenhar() {
    var c = $('#tl'); if (!hist || !c.clientWidth) return;
    var w = c.clientWidth, h = 120, dpr = Math.min(2, devicePixelRatio || 1);
    if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = h * dpr; }
    var g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    var mx = Math.max.apply(null, hist.n) || 1, bw = w / hist.N;
    for (var i = 0; i < hist.N; i++) {
      var on = i / hist.N <= pb.p, hn = Math.sqrt(hist.n[i] / mx) * (h - 6), ha = hist.n[i] ? hn * hist.a[i] / hist.n[i] : 0;
      g.fillStyle = on ? '#6d5a9c' : '#2c2344'; g.fillRect(i * bw, h - hn, bw - 1, hn - ha);
      if (ha) { g.fillStyle = on ? '#f43f5e' : '#6b2138'; g.fillRect(i * bw, h - Math.max(2, ha), bw - 1, Math.max(2, ha)); }
    }
    g.fillStyle = '#fff'; g.fillRect(Math.min(w - 2, pb.p * w), 0, 2, h);
  }

  /* ---------- rastros por passo ---------- */
  function rastros() {
    var c = {};
    D.eventos.forEach(function (e) { var m = marca(e); if (m && m.passo) m.rastros.forEach(function (r) { var k = m.passo + '.' + r; c[k] = (c[k] || 0) + 1; }); });
    $('#rast').innerHTML = ADV.passos.map(function (p, i) {
      var n = i + 1, on = cfg.passos.indexOf(n) >= 0;
      return '<article class="' + (on ? '' : 'off') + '"><span class="tid">passo ' + n + ' · ' + esc(p.id) + '</span><h3>' + esc(p.titulo) + '</h3>' +
        p.rastros.map(function (r, k) { var aus = n === 7 && k === 1; return '<button type="button" data-p="' + n + '" data-r="' + k + '"' + (on ? '' : ' disabled') + '><span>' + esc(r) + '</span><b>' + (!on ? '0' : aus ? 'silêncio' : fmt(c[n + '.' + k] || 0)) + '</b></button>'; }).join('') + '</article>';
    }).join('');
  }
  $('#rast').onclick = function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    var p = +b.dataset.p, r = +b.dataset.r; zerarFiltros();
    if (p === 7 && r === 1) { $('#busca').value = 'sinal de vida'; $('#fHost').value = 'jump-01'; $('#fJan').value = '1'; avisar('Aqui o rastro é a falta: veja o intervalo sem sinal de vida depois das 04:22.'); }
    else { filtro.rastro = { p: p, r: r }; revelar(true); }
    filtrar(); $('#logs').scrollIntoView({ behavior: CALMO ? 'auto' : 'smooth' });
  };

  /* ---------- explorador ---------- */
  function resumo(e) {
    switch (e.categoria) {
      case 'web': return e.method + ' ' + e.path + ' → ' + e.status + ' (' + e.user_agent + ')';
      case 'auth': return e.privilegio ? 'privilégio ' + e.privilegio + ' ' + e.resultado : 'login ' + (e.metodo || 'tipo ' + e.LogonType) + ' ' + e.resultado + ' a partir de ' + e.origem;
      case 'process': return e.EventID === 10 ? e.SourceImage + ' acessou ' + e.TargetImage : e.ScriptBlockText ? 'bloco de script ' + e.ScriptBlockText : e.CommandLine === '[rotina]' ? e.Image : e.Image + ' · ' + e.CommandLine;
      case 'file': return e.acao + ' ' + e.TargetFilename + ' (' + fmt(e.tamanho_mb) + ' MB)';
      case 'service': return e.servico + ': ' + e.estado;
      case 'dns': return 'consulta ' + e.tipo + ' ' + e.query + ' → ' + e.resposta;
      case 'proxy': return e.method + ' ' + e.dominio + ' · saída ' + tam(e.bytes_out);
      default: return e.src_ip + ' → ' + e.dst_ip + ':' + e.dst_port;
    }
  }
  function tam(b) { return b >= 1048576 ? fmt(Math.round(b / 1048576)) + ' MB' : b >= 1024 ? fmt(Math.round(b / 1024)) + ' KB' : b + ' B'; }
  function opcoes() {
    var o = function (v, t) { return '<option value="' + esc(v) + '">' + esc(t) + '</option>'; };
    $('#fCat').innerHTML = o('', 'Todas as categorias') + Object.keys(T.CATS).map(function (k) { return o(k, T.CATS[k]); }).join('');
    $('#fHost').innerHTML = o('', 'Todos os hosts') + Object.keys(T.HOSTS).map(function (k) { return o(k, k); }).join('');
    $('#fJan').innerHTML = o('', 'Todo o período') + T.JANELAS.map(function (j, i) { return o(i, j.rotulo); }).join('');
    $('#fTipo').innerHTML = o('', 'Todos os eventos') + o('atq', 'Só o ataque') + o('leg', 'Só legítimos suspeitos') + o('rot', 'Só a rotina');
  }
  function filtrar() {
    var q = norm($('#busca').value.trim()), c = $('#fCat').value, h = $('#fHost').value, j = $('#fJan').value, t = revelado ? $('#fTipo').value : '', R = filtro.rastro;
    if (q && !D.busca) D.busca = D.eventos.map(function (e) { return norm(Object.keys(e).map(function (k) { return e[k]; }).join(' ') + ' ' + resumo(e)); });
    var J = j === '' ? null : T.JANELAS[+j];
    lista = D.eventos.filter(function (e, i) {
      if (c && e.categoria !== c || h && e.host !== h || J && (e.ts < J.ini || e.ts >= J.fim) || q && D.busca[i].indexOf(q) < 0) return false;
      var m = marca(e);
      if (R && !(m && m.passo === R.p && m.rastros.indexOf(R.r) >= 0)) return false;
      if (t === 'atq' && !(m && m.passo) || t === 'leg' && !(m && m.legitimo) || t === 'rot' && m) return false;
      return true;
    });
    mostrar = 50; tabela();
  }
  function tabela() {
    $('#contagem').textContent = fmt(lista.length) + ' de ' + fmt(D.eventos.length) + ' eventos' + (filtro.rastro ? ' · passo ' + filtro.rastro.p + ', rastro ' + (filtro.rastro.r + 1) : '');
    $('#linhas').innerHTML = lista.slice(0, mostrar).map(function (e) {
      var m = revelado ? marca(e) : null, cl = m ? (m.passo ? 'atq' : 'leg') : '';
      return '<tr class="' + cl + '" data-id="' + e.id + '" tabindex="0"><td>' + e.hora.slice(8, 10) + '/' + e.hora.slice(5, 7) + ' ' + e.hora.slice(11, 19) + '</td><td>' + T.CATS[e.categoria] + '</td><td>' + esc(e.host) + '</td><td>' + esc(e.user || e.src_ip || '—') + '</td><td>' + (m ? '<span class="selo">' + (m.passo ? 'passo ' + m.passo : 'legítimo') + '</span>' : '') + esc(resumo(e)) + '</td></tr>';
    }).join('') || '<tr><td colspan="5">Nenhum evento com esses filtros.</td></tr>';
    $('#mais').hidden = lista.length <= mostrar;
  }
  function zerarFiltros() { $('#busca').value = ''; ['#fCat', '#fHost', '#fJan', '#fTipo'].forEach(function (s) { $(s).value = ''; }); filtro.rastro = null; }
  function revelar(v) {
    revelado = v; var b = $('#revelar'); b.classList.toggle('on', v); b.setAttribute('aria-pressed', v); b.textContent = v ? '🙈 Esconder o ataque' : '👁 Revelar o ataque';
    $('#fTipo').hidden = !v; if (!v) { $('#fTipo').value = ''; filtro.rastro = null; }
  }
  function abrir(id) {
    var e = D.eventos.filter(function (x) { return x.id === id; })[0]; if (!e) return;
    var m = revelado ? marca(e) : null, g = '', mm = marca(e);
    if (!revelado && mm && mm.passo && window.PT_COMUM) window.PT_COMUM.feita('cacador');
    if (m && m.passo) { var p = ADV.passos[m.passo - 1]; g = '<div class="marca-g atq"><b>Passo ' + m.passo + ': ' + esc(p.titulo) + '</b><br>' + m.rastros.map(function (r) { return esc(p.rastros[r]); }).join('; ') + '.<br><br><b>Ideia de detecção:</b> ' + esc(p.deteccao) + '</div>'; }
    else if (m) g = '<div class="marca-g leg"><b>Legítimo, mas parece ataque</b><br>' + esc(T.LEGITIMOS[m.legitimo]) + '.</div>';
    else if (revelado) g = '<div class="marca-g">Evento de rotina.</div>';
    $('#gConteudo').innerHTML = '<span class="tag mono">' + e.id + '</span> <span class="tag">' + T.CATS[e.categoria] + '</span><h3 id="gTit">' + esc(resumo(e)) + '</h3>' + g +
      '<h4>Campos do evento</h4><table class="campos">' + Object.keys(e).filter(function (k) { return k !== 'ts'; }).map(function (k) { return '<tr><td>' + esc(k) + '</td><td>' + esc(e[k] === null ? 'nenhuma' : e[k]) + '</td></tr>'; }).join('') + '</table>';
    $('#gaveta').hidden = false; $('#gFechar').focus(); voltaFoco = id;
  }
  var voltaFoco = null;
  function fechar() { $('#gaveta').hidden = true; var l = $('#linhas tr[data-id="' + voltaFoco + '"]'); if (l) l.focus({ preventScroll: true }); }

  /* ---------- exportar e avisos ---------- */
  function baixar(nome, txt, tipo) { var a = document.createElement('a'), u = URL.createObjectURL(new Blob([txt], { type: tipo })); a.href = u; a.download = nome; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 2000); }
  function nomeArq() { return cfg.semente.replace(/[^\w-]+/g, '_') + '-' + cfg.nivel; }
  function jsonl() { return D.eventos.map(function (e) { var o = {}; Object.keys(e).forEach(function (k) { if (k !== 'ts') o[k] = e[k]; }); return JSON.stringify(o); }).join('\n') + '\n'; }
  function gabaritoTxt() { return JSON.stringify({ semente: D.semente, nivel: D.nivel, passos: D.passos, tecnicas: D.passos.map(function (n) { return { passo: n, id: ADV.passos[n - 1].id, titulo: ADV.passos[n - 1].titulo, rastros: ADV.passos[n - 1].rastros }; }), legitimos: T.LEGITIMOS, eventos: D.gabarito }, null, 1); }
  var tAviso; function avisar(t) { var a = $('#aviso'); a.textContent = t; a.hidden = false; clearTimeout(tAviso); tAviso = setTimeout(function () { a.hidden = true; }, 4200); }

  /* ---------- eventos da tela ---------- */
  $('#tocar').onclick = tocar;
  $('#zerar').onclick = function () { parar(); irPara(0); };
  $('#vel').onclick = function () { pb.vel = pb.vel === 1 ? 2 : pb.vel === 2 ? 4 : 1; this.textContent = pb.vel + 'x'; };
  $('#pos').oninput = function () { parar(); irPara(this.value / 1000); };
  $('#marcos').onclick = function (e) { var b = e.target.closest('button'); if (b) { parar(); irPara(posDe(T.INICIO[b.dataset.n - 1]) + 1e-6); } };
  var tb; $('#busca').oninput = function () { clearTimeout(tb); tb = setTimeout(filtrar, 150); };
  ['#fCat', '#fHost', '#fJan', '#fTipo'].forEach(function (s) { $(s).onchange = filtrar; });
  $('#limpar').onclick = function () { zerarFiltros(); filtrar(); };
  $('#mais').onclick = function () { mostrar += 100; tabela(); };
  $('#revelar').onclick = function () { revelar(!revelado); filtrar(); };
  $('#linhas').onclick = function (e) { var l = e.target.closest('tr[data-id]'); if (l) abrir(l.dataset.id); };
  $('#linhas').onkeydown = function (e) { var l = e.target.closest('tr[data-id]'); if (l && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); abrir(l.dataset.id); } };
  $('#gFechar').onclick = fechar; $('#gaveta').onclick = function (e) { if (e.target.id === 'gaveta') fechar(); };
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#gaveta').hidden) fechar(); });
  $('#bxEv').onclick = function () { baixar('eventos-' + nomeArq() + '.jsonl', jsonl(), 'application/x-ndjson'); };
  $('#bxGab').onclick = function () { baixar('gabarito-' + nomeArq() + '.json', gabaritoTxt(), 'application/json'); };
  addEventListener('resize', desenhar);
  addEventListener('scroll', function () { var h = document.documentElement; $('#progresso').style.width = (100 * h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) + '%'; }, { passive: true });

  window.PTV_ = { cfg: cfg, pb: pb, get D() { return D; }, get lista() { return lista; }, gerar: gerar, irPara: irPara, posDe: posDe, tsDe: tsDe, jsonl: jsonl, gabaritoTxt: gabaritoTxt };
  montarControles(); montarMapa(); opcoes(); gerar();
})();
