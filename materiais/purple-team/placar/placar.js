/* Laboratório Purple Team · fase 4: matriz de cobertura, rodadas e lacunas */
(function () {
  'use strict';
  var T = window.PT_TEL, M = window.PT_MOTOR, C = window.PT_PLACAR, ADV = window.PT_ADV, INI = window.PT_REGRAS;
  var CENA = 'purpleTeam.vermelho.v1', AZUL = 'purpleTeam.azul.v1', STORE = 'purpleTeam.placar.v1', MAX = 12;
  var TODOS = ADV.passos.map(function (p, i) { return i + 1; }), CALMO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TAT = { 'reconnaissance': 'Reconhecimento', 'initial-access': 'Acesso inicial', 'persistence': 'Persistência', 'execution': 'Execução', 'credential-access': 'Acesso a credenciais', 'stealth': 'Furtividade', 'defense-impairment': 'Enfraquecimento da defesa', 'discovery': 'Descoberta', 'lateral-movement': 'Movimento lateral', 'collection': 'Coleta', 'command-and-control': 'Comando e controle', 'exfiltration': 'Exfiltração' };
  var EST = { detectado: { n: 'Detectado', i: '✓' }, parcial: { n: 'Parcial', i: '~' }, nao: { n: 'Não detectado', i: '✕' }, sem: { n: 'Sem visibilidade', i: '?' }, fora: { n: 'Fora do cenário', i: '–' } };
  var AND = { fazer: 'A fazer', fazendo: 'Fazendo', reteste: 'Pronto para reteste' };
  var FC = { webserver: 'web', authentication: 'auth', process_creation: 'process', process_access: 'process', ps_script: 'process', file_event: 'file', file_access: 'file', dns: 'dns', proxy: 'proxy', network_connection: 'network', system: 'service' };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pl(n, a, b) { return n.toLocaleString('pt-BR') + ' ' + (n === 1 ? a : b); }
  function pct(x) { return x === null ? '—' : Math.round(100 * x) + '%'; }
  function dur(ms) { var m = Math.round(ms / 60000); return ms < 1000 ? 'na hora' : m < 1 ? Math.round(ms / 1000) + ' s' : m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + ('0' + m % 60).slice(-2); }
  function ler(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function tem(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function icone(e) { return '<span class="ic" aria-hidden="true">' + EST[e].i + '</span>'; }

  /* ---------- leitura do que as outras páginas salvaram ---------- */
  function lerCena() {
    var o = ler(CENA) || {}, c = { semente: 'mare-01', passos: TODOS.slice() };
    if (typeof o.semente === 'string' && o.semente.trim()) c.semente = o.semente.trim().slice(0, 24);
    if (Array.isArray(o.passos)) c.passos = TODOS.filter(function (n) { return o.passos.indexOf(n) >= 0; });
    return c;
  }
  function prontas(v) { return INI.map(function (r) { return { k: 'p' + r.passo, base: r.passo, texto: r[v] }; }); }
  function lerRegras() {
    var o = ler(AZUL); if (!o || !Array.isArray(o.regras)) return prontas('crua');
    var v = {}; return o.regras.filter(function (r) { return r && typeof r.k === 'string' && /^[pn]\d+$/.test(r.k) && typeof r.texto === 'string' && r.on !== false && !v[r.k] && (v[r.k] = 1); }).slice(0, 60).map(function (r) { return { k: r.k, base: TODOS.indexOf(r.base) >= 0 ? r.base : null, texto: r.texto }; });
  }
  var est = { rodadas: [], fontes: {}, andamento: {} };
  C.CATS.forEach(function (c) { est.fontes[c] = true; });
  function rodadaValida(r) {
    if (!r || typeof r.id !== 'string' || !/^[a-z0-9]{1,20}$/.test(r.id) || typeof r.nome !== 'string' || typeof r.semente !== 'string' || !r.est || typeof r.est !== 'object') return null;
    var e = {}; for (var p = 1; p <= 12; p++) { if (typeof r.est[p] !== 'string' || !tem(EST, r.est[p])) return null; e[p] = r.est[p]; }
    var d = new Date(r.quando); return { id: r.id, nome: r.nome.slice(0, 40), quando: isNaN(d) ? null : d.toISOString(), semente: r.semente.slice(0, 24), est: e, falsos: Math.max(0, Math.round(+r.falsos) || 0), regras: Math.max(0, Math.round(+r.regras) || 0), logs: Array.isArray(r.logs) ? C.CATS.filter(function (c) { return r.logs.indexOf(c) >= 0; }) : [], ex: r.ex === true };
  }
  (function () {
    var o = ler(STORE); if (!o || !Array.isArray(o.rodadas)) { exemplo(); return; }
    var v = {}; est.rodadas = o.rodadas.map(rodadaValida).filter(function (r) { return r && !v[r.id] && (v[r.id] = 1); }).slice(0, MAX);
    if (o.fontes && typeof o.fontes === 'object') C.CATS.forEach(function (c) { est.fontes[c] = o.fontes[c] !== false; });
    if (o.andamento && typeof o.andamento === 'object') TODOS.forEach(function (p) { if (typeof o.andamento[p] === 'string' && tem(AND, o.andamento[p])) est.andamento[p] = o.andamento[p]; });
  })();
  function salvar() { try { localStorage.setItem(STORE, JSON.stringify(est)); } catch (e) { avisar('O navegador não deixou salvar.'); } }
  function novoId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function resumir(res, cena, fontes, nome, nReg, ex) { var e = {}; TODOS.forEach(function (p) { e[p] = res.passos[p].estado; }); return { id: novoId(), nome: nome, quando: new Date().toISOString(), semente: cena.semente, est: e, falsos: res.falsos, regras: nReg, logs: C.CATS.filter(function (c) { return fontes[c] !== false; }), ex: !!ex }; }
  function exemplo() {
    var cena = { semente: 'mare-01', passos: TODOS.slice() }, tudo = {}, semProxy = { proxy: false };
    var l = [['Regras cruas, sem log de proxy', 'crua', semProxy], ['Regras cruas, com proxy', 'crua', tudo], ['Regras ajustadas', 'ajustada', tudo]];
    est.rodadas = l.map(function (x) { return resumir(C.avaliar({ semente: cena.semente, passos: cena.passos, regras: prontas(x[1]), fontes: x[2] }), cena, x[2], x[0], 12, true); }).concat(est.rodadas.filter(function (r) { return !r.ex; })).slice(0, MAX);
    salvar();
  }

  /* ---------- situação de agora ---------- */
  var cena, regras, R, assinatura = '';
  function calcular() {
    cena = lerCena(); regras = lerRegras();
    R = C.avaliar({ semente: cena.semente, passos: cena.passos, regras: regras, fontes: est.fontes });
    assinatura = (localStorage.getItem(CENA) || '') + (localStorage.getItem(AZUL) || '');
  }
  function agora() { var r = resumir(R, cena, est.fontes, 'Agora', regras.length); r.id = 'agora'; return r; }
  var nAnt = 0, tN;
  function topo() {
    var c = C.conta(R.passos), t = 12 - c.fora, cob = R.cobertura;
    $('#arco').style.strokeDashoffset = 414.7 * (1 - (cob || 0));
    clearInterval(tN); var alvo = Math.round(100 * (cob || 0)), de = nAnt, k = 0; nAnt = alvo;
    if (cob === null) $('#nota').textContent = '—'; else if (CALMO || de === alvo) $('#nota').textContent = alvo + '%'; else tN = setInterval(function () { k++; $('#nota').textContent = Math.round(de + (alvo - de) * Math.min(1, k / 20)) + '%'; if (k >= 20) clearInterval(tN); }, 30);
    $('#legenda').innerHTML = ['detectado', 'parcial', 'nao', 'sem'].map(function (e) { return '<div class="e-' + e + '"><b>' + c[e] + '</b><span class="t">' + icone(e) + EST[e].n + '</span></div>'; }).join('');
    $('#conta').textContent = t ? 'Conta: (' + c.detectado + ' detectados + ' + c.parcial + ' parciais ÷ 2) ÷ ' + t + ' passos = ' + pct(cob) + '.' : 'Nenhum passo ligado no lado vermelho. Ligue pelo menos um para medir.';
    var tp = Object.keys(R.niveis.normal.tempo).map(function (p) { return R.niveis.normal.tempo[p]; }).sort(function (a, b) { return a - b; });
    $('#meta').textContent = 'cenário ' + cena.semente + ' · ' + pl(regras.length, 'regra ligada', 'regras ligadas') + (R.ruins ? ' (' + R.ruins + ' com erro)' : '') + ' · nível normal: ' + pl(R.falsos, 'alarme falso', 'alarmes falsos') + (tp.length ? ', mediana até detectar: ' + dur((tp[(tp.length - 1) >> 1] + tp[tp.length >> 1]) / 2) : '');
    $('#nome').placeholder = 'Rodada ' + (est.rodadas.filter(function (r) { return !r.ex; }).length + 1);
  }
  function fontes() { $('#fontes').innerHTML = C.CATS.map(function (c) { return '<button class="fonte" data-c="' + c + '" aria-pressed="' + est.fontes[c] + '">' + T.CATS[c] + '</button>'; }).join(''); }
  $('#fontes').onclick = function (e) { var b = e.target.closest('button'); if (!b || rodando) return; var c = b.dataset.c; est.fontes[c] = !est.fontes[c]; salvar(); tudo(); $('#fontes [data-c="' + c + '"]').focus(); };
  function matriz() {
    $('#matriz').innerHTML = ADV.passos.map(function (p, i) {
      var n = i + 1, s = R.passos[n];
      return '<button class="cp e-' + s.estado + '" data-p="' + n + '"><small>' + esc(TAT[p.tat]) + '</small><b>' + n + '. ' + esc(p.titulo) + '</b><span class="tt mono">' + p.id + '</span><span class="st">' + icone(s.estado) + EST[s.estado].n + '</span><span class="nv">' + C.NIV.map(function (v) { var on = s.niveis[v] && s.niveis[v].length; return '<i class="' + (on ? 'on' : '') + '" title="' + T.NIVEIS[v].nome + ': ' + (on ? 'detectado' : 'não detectado') + '">' + T.NIVEIS[v].nome[0] + '</i>'; }).join('') + '</span></button>';
    }).join('');
  }
  $('#matriz').onclick = function (e) { var b = e.target.closest('button'); if (b && !rodando) detalhe(+b.dataset.p); };
  function nomeRegra(k) { var n = R.niveis.normal.regras[k]; return n ? n.titulo : k; }
  function detalhe(p) {
    var s = R.passos[p], a = ADV.passos[p - 1];
    var linhas = s.estado === 'fora' ? '' : C.NIV.map(function (v) {
      var ks = s.niveis[v]; return '<tr><td>' + T.NIVEIS[v].nome + '</td><td>' + (ks.length ? ks.map(function (k) { var r = R.niveis[v].regras[k]; return esc(r.titulo) + ' <small class="mono">(' + pl(r.certos, 'certo', 'certos') + ', ' + pl(r.falsos, 'falso', 'falsos') + ')</small>'; }).join('<br>') : 'nenhuma') + '</td><td>' + (ks.length ? dur(R.niveis[v].tempo[p]) : '—') + '</td></tr>'; }).join('');
    gaveta('<div class="e-' + s.estado + '"><span class="tag">passo ' + p + '</span> <span class="tag">' + a.id + '</span> <span class="tag">gravidade ' + a.sev + '</span><h3 id="gTit">' + esc(a.titulo) + '</h3><p style="display:flex;gap:8px;align-items:center">' + icone(s.estado) + '<b>' + EST[s.estado].n + '</b></p>' +
      (s.estado === 'fora' ? '<p>Este passo está desligado no lado vermelho.</p>' : (s.estado === 'detectado' ? '' : '<p>' + esc(acao(p)) + '</p>') + '<h4>Por nível de furtividade</h4><table class="det"><thead><tr><th>Nível</th><th>Regras que pegam</th><th>Tempo</th></tr></thead><tbody>' + linhas + '</tbody></table>' +
      '<h4>Logs que este passo deixa</h4><table class="det"><tbody>' + Object.keys(s.logs).map(function (c) { return '<tr><td>' + T.CATS[c] + '</td><td>' + C.NIV.map(function (v) { return T.NIVEIS[v].nome.toLowerCase() + ' ' + (s.logs[c][v] || 0); }).join(' · ') + ' eventos</td><td>' + (est.fontes[c] ? 'coletado' : '<b>desligado</b>') + '</td></tr>'; }).join('') + '</tbody></table>') +
      '<p style="margin-top:16px"><a class="btn on" href="../azul/?passo=' + p + '">🛡 Abrir a regra no lado azul</a></p></div>');
  }

  /* ---------- lacunas ---------- */
  function cegas(p) {                                    // logs desligados de que a regra do passo depende
    var o = {}; regras.forEach(function (r) { if (r.base !== p) return; var c = M.compilar(r.texto); if (c.ok) c.docs.forEach(function (d) { if (d.fonte) { var f = FC[d.fonte.split(':')[1]]; if (!est.fontes[f]) o[f] = 1; } }); });
    return Object.keys(o);
  }
  function nomes(cs) { return cs.map(function (c) { return T.CATS[c]; }).join(' e '); }
  function donas(p) {                                    // a regra do próprio passo, se ela pega algo; senão, as que pegam
    var s = R.passos[p], d = s.regras.filter(function (k) { return regras.some(function (r) { return r.k === k && r.base === p; }); }); return d.length ? d : s.regras;
  }
  function motivoFalso(p) {
    var mot = {}; donas(p).forEach(function (k) { C.NIV.forEach(function (v) { var m = R.niveis[v].regras[k].motivos; Object.keys(m).forEach(function (x) { mot[x] = (mot[x] || 0) + m[x]; }); }); });
    var x = Object.keys(mot).sort(function (a, b) { return mot[b] - mot[a]; })[0]; return !x ? '' : x === 'rotina' ? 'rotina normal da operadora' : T.LEGITIMOS[x].charAt(0).toLowerCase() + T.LEGITIMOS[x].slice(1);
  }
  function acao(p) {
    var s = R.passos[p], a = ADV.passos[p - 1], cg = cegas(p);
    if (s.estado === 'sem') return 'Voltar a coletar o log de ' + nomes(Object.keys(s.logs)) + '. Sem isso nenhuma regra consegue ver este passo.';
    if (cg.length) return 'Voltar a coletar o log de ' + nomes(cg) + ', de que a regra deste passo depende.';
    if (s.estado === 'nao') return a.deteccao;
    var t = [], ds = donas(p), faltam = C.NIV.filter(function (v) { return !ds.some(function (k) { return s.niveis[v].indexOf(k) >= 0; }); });
    if (faltam.length) t.push('Ajustar a regra para pegar também no nível ' + faltam.map(function (v) { return T.NIVEIS[v].nome.toLowerCase(); }).join(' e ') + '.');
    else if (s.motivo === 'niveis') t.push('Hoje cada nível é pego por uma regra diferente. Fazer uma mesma regra valer para os três.');
    var ruido = C.NIV.some(function (v) { return ds.some(function (k) { var r = R.niveis[v].regras[k]; return r.falsos > r.certos; }); }), m = motivoFalso(p);
    if (ruido && m) t.push('Reduzir alarmes falsos. A maior parte vem de: ' + m + '.');
    return t.join(' ');
  }
  function abertas() {
    return cena.passos.filter(function (p) { return R.passos[p].estado !== 'detectado'; }).map(function (p) { var a = ADV.passos[p - 1]; return { p: p, a: a, estado: R.passos[p].estado, pri: C.prioridade(a.sev, R.passos[p].estado), acao: acao(p), and: est.andamento[p] || 'fazer' }; })
      .sort(function (x, y) { return x.pri - y.pri || x.p - y.p; });
  }
  function lacunas() {
    var ab = abertas(), fp = $('#fPri').value, fe = $('#fEst').value, vis = ab.filter(function (i) { return (!fp || i.pri === +fp) && (!fe || i.estado === fe); });
    $('#itens').innerHTML = vis.map(function (i) {
      return '<div class="it e-' + i.estado + '"><span class="pri p' + i.pri + '">P' + i.pri + '</span><div><b>' + i.p + '. ' + esc(i.a.titulo) + '</b><span class="qual">' + icone(i.estado) + EST[i.estado].n + '</span><p>' + esc(i.acao) + '</p></div><div class="acoes"><select data-p="' + i.p + '" aria-label="Andamento do passo ' + i.p + '">' + Object.keys(AND).map(function (k) { return '<option value="' + k + '"' + (k === i.and ? ' selected' : '') + '>' + AND[k] + '</option>'; }).join('') + '</select><a class="btn" href="../azul/?passo=' + i.p + '">Abrir regra</a></div></div>';
    }).join('') || '<div class="cx vz">' + (ab.length ? 'Nenhuma lacuna com esse filtro.' : cena.passos.length ? 'Nenhuma lacuna aberta neste cenário. Sorteie outro no lado vermelho e rode de novo para confirmar.' : 'Nenhum passo ligado no lado vermelho.') + '</div>';
    var fe2 = cena.passos.filter(function (p) { return R.passos[p].estado === 'detectado' && (est.andamento[p] || est.rodadas.some(function (r) { return !r.ex && r.est[p] !== 'detectado' && r.est[p] !== 'fora'; })); });
    $('#fechadas').innerHTML = fe2.length ? '<h3>✓ Fechadas no reteste (' + fe2.length + ')</h3>' + fe2.map(function (p) { return '<span class="f">' + p + '. ' + esc(ADV.passos[p - 1].titulo) + '</span>'; }).join('') : '';
    $('#csv').disabled = !ab.length;
  }
  $('#itens').onchange = function (e) { if (e.target.dataset.p) { est.andamento[e.target.dataset.p] = e.target.value; salvar(); } };
  $('#fPri').onchange = $('#fEst').onchange = lacunas;
  function csv() {
    var c = function (v) { v = String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    return '\ufeff' + [['Prioridade', 'Passo', 'Técnica', 'Título', 'Gravidade', 'Situação', 'Ação sugerida', 'Andamento', 'Cenário']].concat(abertas().map(function (i) { return ['P' + i.pri, i.p, i.a.id, i.a.titulo, i.a.sev, EST[i.estado].n, i.acao, AND[i.and], cena.semente]; })).map(function (l) { return l.map(c).join(';'); }).join('\r\n') + '\r\n';
  }
  $('#csv').onclick = function () { var a = document.createElement('a'), u = URL.createObjectURL(new Blob([csv()], { type: 'text/csv;charset=utf-8' })); a.href = u; a.download = 'lacunas-purple-team.csv'; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 2000); };

  /* ---------- rodadas ---------- */
  function grafico() {
    var rs = est.rodadas, W = 520, H = 250, b0 = 200, alt = 170;
    if (!rs.length) { $('#grafico').innerHTML = '<p class="sub">Nenhuma rodada gravada.</p>'; $('#listaR').innerHTML = ''; return; }
    var pas = (W - 20) / rs.length, w = Math.min(64, pas - 10), h = '';
    rs.forEach(function (r, i) {
      var c = C.conta(r.est), t = 12 - c.fora, x = 10 + pas * i + (pas - w) / 2, y = b0, d = [];
      h += '<g class="barra-r"><title>' + esc(r.nome) + ': ' + pct(C.cobertura(r.est)) + ' de cobertura. ' + ['detectado', 'parcial', 'nao', 'sem'].map(function (e) { return EST[e].n + ' ' + c[e]; }).join(', ') + '. ' + pl(r.falsos, 'alarme falso', 'alarmes falsos') + '.</title>';
      ['detectado', 'parcial', 'nao', 'sem'].forEach(function (e) { if (!c[e]) return; var a = alt * c[e] / t; y -= a; h += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + Math.max(1, a - 2) + '" rx="3" fill="var(--' + e + ')"/>' + (a > 13 ? '<text x="' + (x + w / 2) + '" y="' + (y + a / 2 + 3) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#08050f">' + EST[e].i + ' ' + c[e] + '</text>' : ''); });
      h += '<text x="' + (x + w / 2) + '" y="' + (b0 - alt - 9) + '" text-anchor="middle" font-size="14" font-weight="700" fill="#ece8f4">' + pct(C.cobertura(r.est)) + '</text><text x="' + (x + w / 2) + '" y="' + (b0 + 18) + '" text-anchor="middle" font-size="12" fill="#9a92b0">' + (i + 1) + '</text></g>';
    });
    $('#grafico').innerHTML = '<svg viewBox="0 0 ' + W + ' ' + (H - 24) + '" role="img" aria-label="Barras com a situação dos passos em cada rodada. Os valores estão na lista abaixo."><line x1="10" x2="' + (W - 10) + '" y1="' + b0 + '" y2="' + b0 + '" stroke="#2a2140"/>' + h + '</svg>';
    $('#listaR').innerHTML = rs.map(function (r, i) { var c = C.conta(r.est); return '<div class="lr"><span class="num">' + (i + 1) + '</span><span>' + esc(r.nome) + '<small>' + (r.ex ? 'exemplo' : r.quando ? new Date(r.quando).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'sem data') + ' · ' + esc(r.semente) + ' · ✓' + c.detectado + ' ~' + c.parcial + ' ✕' + c.nao + ' ?' + c.sem + ' · ' + pl(r.falsos, 'falso', 'falsos') + '</small></span><b>' + pct(C.cobertura(r.est)) + '</b><button data-id="' + r.id + '" aria-label="Apagar a rodada ' + esc(r.nome) + '">✕</button></div>'; }).join('');
  }
  $('#listaR').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; var r = est.rodadas.filter(function (x) { return x.id === b.dataset.id; })[0]; if (!r || !confirm('Apagar a rodada "' + r.nome + '"?')) return; est.rodadas = est.rodadas.filter(function (x) { return x !== r; }); salvar(); grafico(); opcoes(); lacunas(); topo(); };
  $('#limpar').onclick = function () { if (!est.rodadas.length || !confirm('Apagar todas as rodadas gravadas e o andamento das lacunas?')) return; est.rodadas = []; est.andamento = {}; salvar(); tudo(); };
  $('#exemplo').onclick = function () { if (est.rodadas.filter(function (r) { return !r.ex; }).length > MAX - 3) return avisar('O exemplo precisa de 3 espaços. Apague alguma rodada antes.'); exemplo(); opcoes(true); tudo(); avisar('Exemplo recriado com três rodadas.'); };

  /* ---------- comparação ---------- */
  function opcoes(zera) {
    var a = $('#selA'), b = $('#selB'), va = zera ? '' : a.value, vb = zera ? '' : b.value;
    a.innerHTML = b.innerHTML = est.rodadas.map(function (r, i) { return '<option value="' + r.id + '">' + (i + 1) + '. ' + esc(r.nome) + '</option>'; }).join('') + '<option value="agora">Agora (regras atuais)</option>';
    var meus = est.rodadas.filter(function (r) { return !r.ex; }), n = est.rodadas.length;
    a.value = va; if (a.selectedIndex < 0) a.value = meus.length ? meus[meus.length - 1].id : n ? est.rodadas[0].id : 'agora';
    b.value = vb; if (b.selectedIndex < 0) b.value = meus.length || !n ? 'agora' : est.rodadas[n - 1].id;
    comparar(false);
  }
  function pega(id) { return id === 'agora' ? agora() : est.rodadas.filter(function (r) { return r.id === id; })[0]; }
  var tC = [];
  function comparar(anima) {
    tC.forEach(clearTimeout); tC = [];
    var a = pega($('#selA').value), b = pega($('#selB').value); if (!a || !b) return;
    var d = C.comparar(a.est, b.est), av = [], ca = C.cobertura(a.est), cb = C.cobertura(b.est);
    if (a.semente !== b.semente) av.push('os cenários são diferentes (' + a.semente + ' e ' + b.semente + ')'); if (d.fora.length) av.push('nem todos os passos estão ligados nas duas');
    $('#avisoC').hidden = !av.length; $('#avisoC').textContent = av.length ? '⚠ Compare com cuidado: ' + av.join(' e ') + '.' : '';
    var dif = ca === null || cb === null ? null : Math.round(100 * cb) - Math.round(100 * ca);
    $('#placar3').innerHTML = [[dif === null ? '—' : (dif > 0 ? '+' : dif < 0 ? '−' : '') + Math.abs(dif), 'pontos de cobertura (' + pct(ca) + ' → ' + pct(cb) + ')'], [d.melhorou.length, 'melhoraram'], [d.piorou.length, 'pioraram'], [(b.falsos > a.falsos ? '+' : b.falsos < a.falsos ? '−' : '') + Math.abs(b.falsos - a.falsos), 'alarmes falsos (' + a.falsos + ' → ' + b.falsos + ')']].map(function (x) { return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('');
    $('#mudas').innerHTML = TODOS.map(function (p) {
      var x = a.est[p], y = b.est[p], q = d.melhorou.indexOf(p) >= 0 ? ['sobe', '▲ melhorou'] : d.piorou.indexOf(p) >= 0 ? ['desce', '▼ piorou'] : d.fora.indexOf(p) >= 0 ? ['', 'fora'] : ['', 'igual'];
      return '<div class="muda ' + q[0] + (anima ? ' espera' : '') + '"><span class="num">' + p + '</span><span>' + esc(ADV.passos[p - 1].titulo) + '</span><span class="e-' + x + '" title="' + EST[x].n + '" role="img" aria-label="antes: ' + EST[x].n + '">' + icone(x) + '</span><span aria-hidden="true">→</span><span class="dep e-' + y + '" title="' + EST[y].n + '" role="img" aria-label="depois: ' + EST[y].n + '">' + icone(y) + '</span><span class="r">' + q[1] + '</span></div>';
    }).join('');
    if (anima) $$('#mudas .muda').forEach(function (m, i) { tC.push(setTimeout(function () { m.classList.remove('espera'); }, CALMO ? 0 : 200 + i * 220)); });
  }
  $('#selA').onchange = $('#selB').onchange = function () { comparar(false); };
  $('#tocarC').onclick = function () { comparar(true); };

  /* ---------- rodar e gravar ---------- */
  var rodando = false;
  $('#gravar').onclick = function () {
    if (rodando) return; if (!cena.passos.length) return avisar('Ligue pelo menos um passo no lado vermelho.');
    if (est.rodadas.length >= MAX) return avisar('Limite de ' + MAX + ' rodadas. Apague alguma para gravar outra.');
    calcular(); topo(); matriz(); lacunas(); rodando = true; this.disabled = true;
    var cs = $$('#matriz .cp'), i = 0; cs.forEach(function (c) { c.classList.add('espera'); }); $('#cobertura').scrollIntoView({ behavior: CALMO ? 'auto' : 'smooth' });
    (function prox() {
      if (i < 12 && !CALMO) { cs[i].classList.remove('espera'); cs[i].classList.add('pula'); i++; setTimeout(prox, 190); return; }
      cs.forEach(function (c) { c.classList.remove('espera'); }); rodando = false; $('#gravar').disabled = false;
      var meus = est.rodadas.filter(function (r) { return !r.ex; }), ant = meus[meus.length - 1], r = resumir(R, cena, est.fontes, $('#nome').value.trim().slice(0, 40) || $('#nome').placeholder, regras.length);
      est.rodadas.push(r); salvar(); $('#nome').value = ''; topo(); grafico(); opcoes(); $('#selB').value = r.id; $('#selA').value = ant ? ant.id : est.rodadas[Math.max(0, est.rodadas.length - 2)].id; comparar(false); lacunas();
      avisar('"' + r.nome + '" gravada com ' + pct(C.cobertura(r.est)) + ' de cobertura.');
    })();
  };

  /* ---------- gaveta, avisos e atualização ---------- */
  var antes = null;
  function gaveta(h) { antes = document.activeElement; $('#gConteudo').innerHTML = h; $('#gaveta').hidden = false; $('.gaveta-in').scrollTop = 0; $('#gFechar').focus(); }
  function fechar() { $('#gaveta').hidden = true; if (antes && document.contains(antes)) antes.focus({ preventScroll: true }); }
  $('#gFechar').onclick = fechar; $('#gaveta').onclick = function (e) { if (e.target.id === 'gaveta') fechar(); };
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#gaveta').hidden) fechar(); });
  var tA; function avisar(t) { var a = $('#aviso'); a.textContent = t; a.hidden = false; clearTimeout(tA); tA = setTimeout(function () { a.hidden = true; }, 4200); }
  function tudo() { calcular(); topo(); fontes(); matriz(); grafico(); opcoes(); lacunas(); }
  function confere() { if (!rodando && !document.hidden && assinatura !== (localStorage.getItem(CENA) || '') + (localStorage.getItem(AZUL) || '')) { tudo(); avisar('Placar atualizado com as suas regras.'); } }
  addEventListener('focus', confere); document.addEventListener('visibilitychange', confere); addEventListener('pageshow', confere);
  addEventListener('scroll', function () { var h = document.documentElement; $('#progresso').style.width = (100 * h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) + '%'; }, { passive: true });
  window.PTP_ = { est: est, get R() { return R; }, abertas: abertas, csv: csv };
  tudo();
})();
