/* Laboratório Purple Team · fase 3: bancada de regras, rodada azul e medição */
(function () {
  'use strict';
  var T = window.PT_TEL, M = window.PT_MOTOR, ADV = window.PT_ADV, INI = window.PT_REGRAS, MOD = window.PT_MODELOS;
  var CENA = 'purpleTeam.vermelho.v1', STORE = 'purpleTeam.azul.v1', MIN = 60000;
  var TODOS = ADV.passos.map(function (p, i) { return i + 1; });
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return Number(n).toLocaleString('pt-BR'); }
  function pl(n, a, b) { return fmt(n) + ' ' + (n === 1 ? a : b); }
  function dur(ms) { var m = Math.round(ms / MIN); return ms < 1000 ? 'na hora' : m < 1 ? Math.round(ms / 1000) + ' s' : m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + ('0' + m % 60).slice(-2); }

  /* ---------- cenário, compartilhado com o lado vermelho ---------- */
  var cena = { semente: 'mare-01', nivel: 'normal', passos: TODOS.slice() };
  try {
    var o = JSON.parse(localStorage.getItem(CENA));
    if (o) { if (typeof o.semente === 'string' && o.semente.trim()) cena.semente = o.semente.trim().slice(0, 24); if (Object.prototype.hasOwnProperty.call(T.NIVEIS, o.nivel)) cena.nivel = o.nivel; if (Array.isArray(o.passos)) cena.passos = TODOS.filter(function (n) { return o.passos.indexOf(n) >= 0; }); }
  } catch (e) {}
  var conj = {}, catalogo = M.catalogar(Object.keys(T.NIVEIS).map(function (n) { return T.gerar({ semente: 'catalogo', nivel: n }).eventos; }));
  function dados(n) { return conj[n] || (conj[n] = T.gerar({ semente: cena.semente, nivel: n, passos: cena.passos })); }
  function trocarCena() { conj = {}; memo = {}; try { localStorage.setItem(CENA, JSON.stringify(cena)); } catch (e) {} montarCena(); tudo(); }
  function montarCena() {
    $$('#nivel button').forEach(function (b) { var on = b.dataset.k === cena.nivel; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('#cenario').textContent = cena.semente;
    var f = 12 - cena.passos.length; $('#avisoCena').hidden = !f;
    $('#avisoCena').textContent = f ? 'Neste cenário o ataque tem ' + pl(cena.passos.length, 'passo ligado', 'passos ligados') + ' de 12. Os outros foram desligados no lado vermelho.' : '';
  }

  /* ---------- regras ---------- */
  function iniciais(v) { return INI.map(function (r) { return { k: 'p' + r.passo, base: r.passo, texto: r[v || 'crua'], on: true }; }); }
  var regras = iniciais(), sel = 'p1', prox = 1;
  try {
    var g = JSON.parse(localStorage.getItem(STORE));
    if (g && Array.isArray(g.regras)) {
      var vistos = {};
      regras = g.regras.filter(function (r) { return r && typeof r.k === 'string' && /^[pn]\d+$/.test(r.k) && typeof r.texto === 'string' && !vistos[r.k] && (vistos[r.k] = 1); }).slice(0, 60)
        .map(function (r) { return { k: r.k, base: TODOS.indexOf(r.base) >= 0 ? r.base : null, texto: r.texto.slice(0, 20001), on: r.on !== false }; });
      regras.forEach(function (r) { if (r.k[0] === 'n') prox = Math.max(prox, +r.k.slice(1) + 1); });
      sel = g.sel;
    }
  } catch (e) {}
  function salvar() { try { localStorage.setItem(STORE, JSON.stringify({ regras: regras, sel: sel })); } catch (e) {} }
  function atual() { return regras.filter(function (r) { return r.k === sel; })[0] || regras[0] || null; }

  var memo = {}, memoC = {};
  function comp(t) { return memoC[t] || (memoC[t] = M.compilar(t, catalogo)); }
  function avaliar(t, nivel) {                           // compila, roda e mede; guarda por texto e nível
    var ch = nivel + '\n' + t; if (memo[ch]) return memo[ch];
    var d = dados(nivel), c = comp(t), al = M.rodar(c, d.eventos, T.HOSTS);
    return (memo[ch] = { c: c, alertas: al, m: M.medir(al, d.gabarito, T.INICIO) });
  }
  function nomeDe(r) { var c = comp(r.texto); return c.titulo || (r.base ? 'Regra do passo ' + r.base : 'Regra com erro'); }

  /* ---------- resultado geral ---------- */
  var G = null;
  function geral() {
    var itens = [], passos = {};
    regras.forEach(function (r) {
      if (!r.on) return; var a = avaliar(r.texto, cena.nivel);
      a.m.lista.forEach(function (x) { itens.push({ r: r, x: x }); });
      Object.keys(a.m.passos).forEach(function (p) { var t = a.m.passos[p]; if (!passos[p] || t < passos[p].ts) passos[p] = { ts: t, r: r }; });
    });
    itens.sort(function (a, b) { return a.x.alerta.ts - b.x.alerta.ts; });
    G = { itens: itens, passos: passos, certos: itens.filter(function (i) { return i.x.certo; }).length };
    G.falsos = itens.length - G.certos;
  }
  function kpis() {
    var n = Object.keys(G.passos).length, tot = cena.passos.length, ds = Object.keys(G.passos).map(function (p) { return G.passos[p].ts - T.INICIO[p - 1]; }).sort(function (a, b) { return a - b; });
    var med = ds.length ? (ds[(ds.length - 1) >> 1] + ds[ds.length >> 1]) / 2 : null, tl = G.itens.length;
    var l = [[n + ' de ' + tot, 'passos detectados', n === tot && tot ? 'bom' : n < tot ? 'ruim' : ''], [fmt(tl), 'alertas na fila', ''], [fmt(G.falsos), 'alarmes falsos', G.falsos ? 'ruim' : 'bom'], [tl ? Math.round(100 * G.certos / tl) + '%' : '—', 'dos alertas são certos', ''], [med === null ? '—' : dur(med), 'mediana até detectar', '']];
    $('#kpis').innerHTML = l.map(function (d) { return '<div class="' + d[2] + '"><b>' + d[0] + '</b><span>' + d[1] + '</span></div>'; }).join('');
  }

  /* ---------- lista ---------- */
  function lista() {
    var cur = atual();
    $('#lista').innerHTML = regras.map(function (r) {
      var a = avaliar(r.texto, cena.nivel), ps = Object.keys(a.m.passos);
      var st = !a.c.ok ? '<span class="f">erro na linha ' + a.c.erros[0].linha + '</span>' : (ps.length ? '<span class="c">pega ' + (ps.length === 1 ? 'o passo ' : 'os passos ') + ps.join(', ') + '</span>' : 'não pega nada') + ' · ' + (a.m.falsos ? '<span class="f">' + pl(a.m.falsos, 'falso', 'falsos') + '</span>' : 'sem falsos');
      return '<div class="item' + (r === cur ? ' sel' : '') + (r.on ? '' : ' off') + '" data-k="' + r.k + '"><button class="chave" role="switch" aria-checked="' + r.on + '" aria-label="Ligar ou desligar: ' + esc(nomeDe(r)) + '"></button><button class="abre-r">' + (r.base ? r.base + '. ' : '') + esc(nomeDe(r)) + '<small>' + st + '</small></button></div>';
    }).join('') || '<p class="sub">Nenhuma regra. Escolha um modelo acima.</p>';
  }
  $('#lista').onclick = function (e) {
    var it = e.target.closest('.item'); if (!it) return; var r = regras.filter(function (x) { return x.k === it.dataset.k; })[0];
    if (e.target.closest('.chave')) { r.on = !r.on; salvar(); tudo(true); var b = $('.item[data-k="' + r.k + '"] .chave'); if (b) b.focus(); }
    else escolher(r.k);
  };
  function escolher(k) { sel = k; salvar(); lista(); abrirEditor(); }

  /* ---------- editor ---------- */
  var ta = $('#txt');
  function cores(t) {
    return t.split('\n').map(function (l) {
      if (/^---\s*$/.test(l)) return '<span class="y-d">' + l + '</span>';
      var m = l.match(/^(\s*(?:-\s+)*)([^\s'"#:][^:#]*?)(\s*:)(?=\s|$)(.*)$/), pre = '', v = l;
      if (m) { var p = m[2].split('|'); pre = esc(m[1]) + '<span class="y-k">' + esc(p[0]) + '</span>' + p.slice(1).map(function (x) { return '|<span class="y-m">' + esc(x) + '</span>'; }).join('') + esc(m[3]); v = m[4]; }
      var util = M.semComentario(l), c = ''; if (util.length < l.length) { c = '<span class="y-c">' + esc(l.slice(util.length)) + '</span>'; v = v.slice(0, Math.max(0, v.length - (l.length - util.length))); }
      v = v.split(/('(?:[^']|'')*'|"[^"]*")/).map(function (x, i) { return i % 2 ? '<span class="y-s">' + esc(x) + '</span>' : esc(x).replace(/(^|[\s\[,])(-?\d+(?:\.\d+)?[smhd]?|true|false|null|and|or|not)(?=$|[\s,\]])/g, '$1<span class="y-n">$2</span>'); }).join('');
      return pre + v + c;
    }).join('\n') + '\n';
  }
  function pintar() {
    var c = comp(ta.value), er = {}, av = {};
    c.erros.forEach(function (x) { er[x.linha] = 1; }); c.avisos.forEach(function (x) { av[x.linha] = 1; });
    $('#cor').innerHTML = cores(ta.value);
    $('#nums').innerHTML = ta.value.split('\n').map(function (_, i) { i++; return er[i] ? '<span class="err">' + i + '</span>' : av[i] ? '<span class="avi">' + i + '</span>' : i + '\n'; }).join('');
    rolar();
  }
  function rolar() { $('#cor').scrollTop = ta.scrollTop; $('#cor').scrollLeft = ta.scrollLeft; $('#nums').scrollTop = ta.scrollTop; }
  ta.onscroll = rolar;
  function abrirEditor() {
    var r = atual(), nada = !r; ta.disabled = nada; ta.value = r ? r.texto : ''; ta.scrollTop = ta.scrollLeft = 0;
    ['#dupl', '#bxUma', '#apaga'].forEach(function (s) { $(s).disabled = nada; });
    $('#verAj').hidden = $('#volta').hidden = !(r && r.base);
    pintar(); detalhes();
  }
  /* valores que só este adversário usa: acertar por eles não é detectar comportamento */
  var MARCAS = ['203.0.113.77', '203.0.113.140', 'cdn-atualiza', 'adm.rede01', 'scanner-generico', 'x9.jsp', 'ajuda2.jsp', 'estilo-antigo', 'ferramenta.exe', 'diagnostico.exe', 'memoria.dmp', 'registro.tmp', 'pacote.arq', '.cache-0310'];
  function decorada(c) { var h = []; c.valores.forEach(function (v) { v = String(v).toLowerCase(); MARCAS.forEach(function (m) { if ((v.indexOf(m) >= 0) && h.indexOf(m) < 0) h.push(m); }); }); return h; }
  function detalhes() {
    var r = atual(); if (!r) { $('#edNome').textContent = ''; $('#msgs').innerHTML = ''; $('#sug').innerHTML = ''; $('#result').innerHTML = '<p class="sub">Crie uma regra para começar.</p>'; return; }
    var c = comp(r.texto), dec = c.ok ? decorada(c) : [];
    $('#edNome').textContent = nomeDe(r);
    $('#msgs').innerHTML = c.erros.map(function (x) { return '<button class="err" data-l="' + x.linha + '">✕ Linha ' + x.linha + ': ' + esc(x.msg) + '</button>'; }).join('') +
      c.avisos.map(function (x) { return '<button class="avi" data-l="' + x.linha + '">⚠ Linha ' + x.linha + ': ' + esc(x.msg) + '</button>'; }).join('') +
      (dec.length ? '<div class="avi">⚠ Regra decorada: "' + esc(dec.join('", "')) + '" só existe neste ataque. Se o adversário trocar isso, a regra para de funcionar.</div>' : '') +
      (c.ok && !c.avisos.length && !dec.length ? '<div class="ok">✓ Regra válida</div>' : '');
    var fo = c.fonte || (r.texto.match(/category:\s*([\w]+)/) ? 'category:' + r.texto.match(/category:\s*([\w]+)/)[1] : /service:\s*system/.test(r.texto) ? 'service:system' : null), cs = Object.prototype.hasOwnProperty.call(catalogo, fo) ? catalogo[fo] : [];
    $('#sug').innerHTML = cs.length ? '<span class="rot">Campos de "' + esc(M.FONTES[fo].nome) + '": clique para inserir</span>' + cs.map(function (f) { return '<button data-c="' + esc(f) + '">' + esc(f) + '</button>'; }).join('') : '';
    resultado(r, c);
  }
  function linhaComp(rot, a, at) {
    var ps = Object.keys(a.m.passos), d = Math.min.apply(null, ps.map(function (p) { return a.m.demora[p]; }));
    return '<tr' + (at ? ' class="at"' : '') + '><td>' + rot + '</td><td>' + (ps.length ? '<span class="bolas">' + ps.map(function (p) { return '<span class="bola" title="' + esc(ADV.passos[p - 1].titulo) + '">' + p + '</span>'; }).join('') + '</span>' : 'nenhum') + '</td><td>' + a.m.falsos + ' de ' + a.m.total + '</td><td>' + (ps.length ? dur(d) : '—') + '</td></tr>';
  }
  function resultado(r, c) {
    if (!c.ok) { $('#result').innerHTML = '<h3>Resultado</h3><p class="sub">Corrija o erro para ver o que a regra pega.</p>'; return; }
    var mot = avaliar(r.texto, cena.nivel).m.motivos;
    $('#result').innerHTML = '<h3>A mesma regra nos três níveis de furtividade</h3><table class="comp"><thead><tr><th>Nível</th><th>Passos detectados</th><th>Alarmes falsos</th><th>Primeiro alerta</th></tr></thead><tbody>' +
      Object.keys(T.NIVEIS).map(function (n) { return linhaComp(T.NIVEIS[n].nome, avaliar(r.texto, n), n === cena.nivel); }).join('') + '</tbody></table>' + motivosHtml(mot);
  }
  function motivoNome(k) { return k === 'rotina' ? 'Rotina normal da operadora' : T.LEGITIMOS[k]; }
  function motivosHtml(mot) { var ks = Object.keys(mot).sort(function (a, b) { return mot[b] - mot[a]; }); return ks.length ? '<p class="sub" style="margin-top:10px">Alarmes falsos vêm de: ' + ks.map(function (k) { return esc(motivoNome(k)) + ' (' + mot[k] + ')'; }).join('; ') + '.</p>' : ''; }

  var tE;
  ta.oninput = function () { pintar(); clearTimeout(tE); tE = setTimeout(aplicar, 160); };
  function aplicar() { clearTimeout(tE); var r = atual(); if (!r || r.texto === ta.value) return; r.texto = ta.value; if (Object.keys(memoC).length > 400) { memoC = {}; memo = {}; } salvar(); tudo(true); detalhes(); }
  ta.onkeydown = function (e) {
    if (e.key === 'Escape') { $('#dupl').focus(); return; }
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); inserir('  '); }
    if (e.key === 'Enter' && !e.ctrlKey) { var l = ta.value.slice(0, ta.selectionStart).split('\n').pop(), rec = l.match(/^\s*/)[0]; e.preventDefault(); inserir('\n' + rec + (/:\s*$/.test(l) ? '  ' : '')); }
  };
  function inserir(t) { ta.focus(); var ok = false; try { ok = document.execCommand('insertText', false, t); } catch (e) {} if (!ok) { ta.setRangeText(t, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); } }
  $('#sug').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var ate = ta.value.slice(0, ta.selectionStart), l = ate.split('\n').pop(), rec = l.match(/^\s*/)[0];
    var ult = (ate.match(/^[^\s#][^:\n]*/gm) || []).pop();         // bloco em que o cursor está
    if (ult === 'detection' && !l.trim()) inserir((rec.length >= 4 ? '' : '    '.slice(rec.length)) + b.dataset.c + ': ');
    else {                                               // fora de uma linha vazia: entra no fim da primeira seleção
      var L = ta.value.split('\n'), i = L.findIndex(function (x) { return /^\s*detection:/.test(x); }); if (i < 0 || !L[i + 1]) return;
      var r0 = L[i + 1].match(/^\s*/)[0].length, j = i + 2; while (j < L.length && L[j].trim() && L[j].match(/^\s*/)[0].length > r0) j++;
      var pos = L.slice(0, j).join('\n').length; ta.focus(); ta.setSelectionRange(pos, pos); inserir('\n' + new Array(r0 + 3).join(' ') + b.dataset.c + ': ');
    }
  };
  $('#msgs').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; var L = ta.value.split('\n'), n = +b.dataset.l - 1, i = L.slice(0, n).join('\n').length + (n ? 1 : 0); ta.focus(); ta.setSelectionRange(i, i + (L[n] || '').length); ta.scrollTop = Math.max(0, n * 20 - 120); };

  /* ---------- ações das regras ---------- */
  function nova(t) { if (regras.length >= 60) return avisar('Limite de 60 regras. Exclua alguma para criar outra.'); var r = { k: 'n' + prox++, base: null, texto: t, on: true }; regras.push(r); sel = r.k; salvar(); tudo(); var it = $('.item.sel'), cx = $('#lista'); if (it) cx.scrollTop = it.offsetTop; }
  $('#modelo').innerHTML = '<option value="">Escolher um modelo…</option>' + MOD.map(function (m, i) { return '<option value="' + i + '">' + esc(m.nome) + '</option>'; }).join('');
  $('#modelo').onchange = function () { if (this.value !== '') { aplicar(); nova(MOD[+this.value].texto); this.value = ''; ta.focus(); } };
  $('#dupl').onclick = function () { aplicar(); var r = atual(); if (r) nova(r.texto.replace(/^title:.*$/gm, function (x) { return /^title: Base de /.test(x) ? x : /["']\s*$/.test(x) ? x : x + ' (cópia)'; })); };
  $('#volta').onclick = function () { var r = atual(); r.texto = INI[r.base - 1].crua; salvar(); tudo(); avisar('Regra de volta à versão crua.'); };
  $('#apaga').onclick = function () { var r = atual(), i = regras.indexOf(r); if (!r || !confirm('Excluir a regra "' + nomeDe(r) + '"?')) return; regras.splice(i, 1); sel = (regras[i] || regras[i - 1] || {}).k; salvar(); tudo(); };
  function trocarTodas(v) {
    aplicar(); if (regras.some(function (r) { return r.base && r.k[0] === 'p' && r.texto !== INI[r.base - 1].crua && r.texto !== INI[r.base - 1].ajustada; }) && !confirm('Isto troca as 12 regras iniciais e apaga as suas edições nelas. Continuar?')) return;
    regras = iniciais(v).concat(regras.filter(function (r) { return r.k[0] !== 'p'; })); if (!atual() || atual().k !== sel) sel = 'p1'; salvar(); tudo();
    avisar(v === 'crua' ? 'As 12 regras voltaram à versão crua.' : 'As 12 regras estão na versão ajustada.');
  }
  $('#todasAj').onclick = function () { trocarTodas('ajustada'); }; $('#todasCr').onclick = function () { trocarTodas('crua'); };
  $('#verAj').onclick = function () {
    aplicar(); var r = atual(), i = INI[r.base - 1], ant = r.texto.split('\n');
    gaveta('<span class="tag">passo ' + r.base + '</span> <span class="tag">' + ADV.passos[r.base - 1].id + '</span><h3 id="gTit">Uma versão ajustada</h3><p>' + esc(i.porque) + '</p><h4>Sua regra e a ajustada, no nível ' + T.NIVEIS[cena.nivel].nome.toLowerCase() + '</h4><table class="comp"><thead><tr><th>Versão</th><th>Passos</th><th>Falsos</th><th>1º alerta</th></tr></thead><tbody>' + linhaComp('Sua', avaliar(r.texto, cena.nivel)) + linhaComp('Ajustada', avaliar(i.ajustada, cena.nivel), true) + '</tbody></table>' +
      '<h4>Texto (em verde, o que muda)</h4><pre class="yml">' + i.ajustada.trimEnd().split('\n').map(function (l) { return ant.indexOf(l) < 0 ? '<span class="novo">' + esc(l) + '</span>' : esc(l) + '\n'; }).join('') + '</pre><button class="btn on" id="usarAj" style="margin-top:12px">Usar esta versão</button>');
    $('#usarAj').onclick = function () { r.texto = i.ajustada; salvar(); fechar(); tudo(); avisar('Versão ajustada aplicada.'); };
  };
  function baixar(nome, txt) { var a = document.createElement('a'), u = URL.createObjectURL(new Blob([txt], { type: 'application/yaml' })); a.href = u; a.download = nome; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 2000); }
  function arq(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'regra'; }
  function pacote() {                                    // junta tudo num arquivo; nomes repetidos ganham número
    var usados = {}, fora = 0, ts = regras.filter(function (r) { if (!r.on) return false; if (!comp(r.texto).ok) { fora++; return false; } return true; }).map(function (r) {
      var t = r.texto.trim(); comp(r.texto).docs.forEach(function (d) {
        if (!d.nome) return; var n = d.nome, k = 2; while (usados[n]) n = d.nome + '_' + k++; usados[n] = 1;
        if (n !== d.nome) t = t.split('\n').map(function (l) { var m = l.match(/^(\s*-\s+|name:\s*|\s*rules:\s*)(['"]?)(.*?)\2\s*$/); return m && m[3] === d.nome ? m[1] + n : l; }).join('\n');
      }); return t; });
    return { txt: ts.join('\n---\n') + '\n', n: ts.length, fora: fora };
  }
  $('#bxUma').onclick = function () { aplicar(); var r = atual(); baixar(arq(nomeDe(r)) + '.yml', r.texto); };
  $('#bxTodas').onclick = function () { aplicar(); var p = pacote(); if (!p.n) return avisar('Nenhuma regra ligada e válida para exportar.'); baixar('regras-purple-team.yml', p.txt); avisar(pl(p.n, 'regra exportada', 'regras exportadas') + (p.fora ? '; ' + pl(p.fora, 'ficou de fora por erro', 'ficaram de fora por erro') : '') + '.'); };

  /* ---------- rodada ---------- */
  var nos = [], total = 0, pb = { p: 1, on: false, vel: 1, ult: 0 };
  function knots() {
    var pts = []; T.JANELAS.forEach(function (j, k) { pts.push({ ts: j.ini, j: k }); cena.passos.forEach(function (n) { var t = T.INICIO[n - 1]; if (t > j.ini && t < j.fim) pts.push({ ts: t, j: k }); }); pts.push({ ts: j.fim, j: k, f: true }); });
    var ac = 0; nos = pts; pts.forEach(function (a, i) { a.t = ac; if (!a.f) ac += 2000 + 5000 * (pts[i + 1].ts - a.ts) / (10 * 60 * MIN); }); total = ac;
  }
  function tsDe(p) { var t = p * total; for (var i = 0; i < nos.length - 1; i++) { if (nos[i].f) continue; if (t <= nos[i + 1].t || i === nos.length - 2) return { ts: nos[i].ts + (nos[i + 1].ts - nos[i].ts) * Math.min(1, (t - nos[i].t) / (nos[i + 1].t - nos[i].t)), j: nos[i].j }; } }
  function posDe(ts) { for (var i = 0; i < nos.length - 1; i++) if (!nos[i].f && ts >= nos[i].ts && ts <= nos[i + 1].ts) return (nos[i].t + (nos[i + 1].t - nos[i].t) * (ts - nos[i].ts) / (nos[i + 1].ts - nos[i].ts)) / total; return 0; }
  function faixas() {
    var pt = function (cl, ts, t, tit) { return '<i class="' + cl + '" data-t="' + ts + '" style="left:' + (100 * posDe(ts)).toFixed(2) + '%" title="' + esc(tit) + '">' + t + '</i>'; };
    var al = function (certo) { return G.itens.filter(function (i) { return i.x.certo === certo; }).map(function (i) { return pt(certo ? 'cer' : 'fal', i.x.alerta.ts, '', T.iso(i.x.alerta.ts).slice(11, 16) + ' ' + nomeDe(i.r)); }).join(''); };
    $('#faixas').innerHTML = '<div class="fx" style="top:16px;height:26px"><small>ataque (número do passo)</small>' + cena.passos.map(function (n) { return pt('atq', T.INICIO[n - 1], n, ADV.passos[n - 1].titulo); }).join('') + '</div><div class="fx" style="top:66px;height:26px"><small>alertas certos</small>' + al(true) + '</div><div class="fx" style="top:116px;height:26px"><small>alarmes falsos</small>' + al(false) + '</div><div class="agulha" id="agulha"></div>';
    $('#passos').innerHTML = ADV.passos.map(function (p, i) { return '<div class="pc" data-n="' + (i + 1) + '"><small>passo ' + (i + 1) + ' · ' + p.id + '</small><b>' + esc(p.titulo) + '</b><span class="est"></span><p></p></div>'; }).join('');
    estados = {};
  }
  var estados = {};
  function irPara(p) {
    pb.p = Math.max(0, Math.min(1, p)); var x = tsDe(pb.p), iso = T.iso(x.ts), fim = pb.p >= 1;
    $('#relogio').textContent = iso.slice(11, 16); $('#janela').textContent = T.JANELAS[x.j].rotulo; $('#pos').value = Math.round(pb.p * 1000); $('#pos').setAttribute('aria-valuetext', T.JANELAS[x.j].nome + ' ' + iso.slice(11, 16)); $('#agulha').style.left = (100 * pb.p) + '%';
    $$('#faixas i').forEach(function (e) { e.classList.toggle('fut', +e.dataset.t > x.ts); });
    var ate = G.itens.filter(function (i) { return i.x.alerta.ts <= x.ts; }), u = ate[ate.length - 1];
    $('#ultimo').textContent = pl(ate.length, 'alerta', 'alertas') + (u && !fim ? ' · último: ' + nomeDe(u.r) : '');
    $$('#passos .pc').forEach(function (c) {
      var n = +c.dataset.n, d = G.passos[n], ini = T.INICIO[n - 1];
      var s = cena.passos.indexOf(n) < 0 ? 'off' : x.ts < ini ? 'fut' : d && x.ts >= d.ts ? 'vis' : fim ? 'per' : 'cor';
      if (estados[n] === s) return; estados[n] = s; c.className = 'pc' + (s === 'vis' || s === 'per' ? ' ' + s : '');
      $('.est', c).textContent = { off: 'desligado no cenário', fut: 'ainda não aconteceu', cor: 'aconteceu, sem alerta', per: '✕ passou batido', vis: '✓ detectado ' + (d ? (d.ts - ini < 1000 ? 'na hora' : 'em ' + dur(d.ts - ini)) : '') }[s];
      $('p', c).innerHTML = s === 'vis' ? 'pela regra: ' + esc(nomeDe(d.r)) : s === 'per' ? esc(ADV.passos[n - 1].deteccao) + '<br><button data-r="' + n + '">Abrir a regra deste passo</button>' : '';
    });
  }
  $('#passos').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; aplicar(); var n = +b.dataset.r, r = regras.filter(function (x) { return x.base === n; })[0]; if (r) escolher(r.k); else { nova(INI[n - 1].crua); } $('#bancada').scrollIntoView(); };
  function quadro(t) { if (!pb.on) return; var dt = Math.min(100, t - pb.ult); pb.ult = t; irPara(pb.p + dt * pb.vel / total); if (pb.p >= 1) { parar(); avisar('Rodada completa: ' + Object.keys(G.passos).length + ' de ' + cena.passos.length + ' passos detectados.'); return; } requestAnimationFrame(quadro); }
  function parar() { pb.on = false; $('#tocar').textContent = '▶ Tocar a rodada'; }
  $('#tocar').onclick = function () { if (pb.on) return parar(); if (pb.p >= 1) irPara(0); pb.on = true; pb.ult = performance.now(); this.textContent = '⏸ Pausar'; requestAnimationFrame(quadro); };
  $('#vel').onclick = function () { pb.vel = pb.vel === 4 ? 1 : pb.vel * 2; this.textContent = pb.vel + 'x'; };
  $('#fim').onclick = function () { parar(); irPara(1); };
  $('#pos').oninput = function () { parar(); irPara(this.value / 1000); };

  /* ---------- fila de alertas ---------- */
  var vis = [], mostrar = 25;
  function fila() {
    var f = $('#fRegra'), v = f.value; f.innerHTML = '<option value="">Todas as regras ligadas</option>' + regras.filter(function (r) { return r.on; }).map(function (r) { return '<option value="' + r.k + '">' + esc(nomeDe(r)) + '</option>'; }).join(''); f.value = v; if (f.selectedIndex < 0) f.value = '';
    var t = $('#fTipo').value, mot = {};
    vis = G.itens.filter(function (i) { return (!t || i.x.certo === (t === 'certo')) && (!f.value || i.r.k === f.value); });
    vis.forEach(function (i) { if (!i.x.certo) mot[i.x.motivo] = (mot[i.x.motivo] || 0) + 1; });
    $('#motivos').innerHTML = Object.keys(mot).sort(function (a, b) { return mot[b] - mot[a]; }).map(function (k) { return '<span><b>' + mot[k] + '</b> ' + esc(motivoNome(k)) + '</span>'; }).join('');
    $('#contagem').textContent = pl(vis.length, 'alerta', 'alertas');
    $('#linhas').innerHTML = vis.slice(0, mostrar).map(function (i, n) { var a = i.x.alerta, h = T.iso(a.ts); return '<tr data-i="' + n + '" tabindex="0"><td>' + h.slice(8, 10) + '/' + h.slice(5, 7) + ' ' + h.slice(11, 19) + '</td><td>' + (i.x.certo ? '<span class="selo cer">passo ' + i.x.passos.join(', ') + '</span>' : '<span class="selo fal">falso</span>') + '</td><td>' + esc(a.titulo) + '</td><td>' + esc(a.grupo) + '</td><td>' + fmt(a.eventos.length) + '</td></tr>'; }).join('') || '<tr><td colspan="5">Nenhum alerta aqui.</td></tr>';
    $('#mais').hidden = vis.length <= mostrar;
  }
  $('#fTipo').onchange = $('#fRegra').onchange = function () { mostrar = 25; fila(); };
  $('#mais').onclick = function () { mostrar += 50; fila(); };
  function abrirAlerta(n) {
    var i = vis[n], a = i.x.alerta, gab = dados(cena.nivel).gabarito; foco = n;
    gaveta('<span class="selo ' + (i.x.certo ? 'cer">certo' : 'fal">alarme falso') + '</span><h3 id="gTit">' + esc(a.titulo) + '</h3><p>' + (i.x.certo ? 'Pegou ' + i.x.passos.map(function (p) { return '<b>passo ' + p + '</b>: ' + esc(ADV.passos[p - 1].titulo); }).join('; ') + '.' : 'Motivo: <b>' + esc(motivoNome(i.x.motivo)) + '</b>. Compare os campos com os de um alerta certo para achar um filtro.') + '</p><p>' + pl(a.eventos.length, 'evento', 'eventos') + ', ' + fmt(i.x.ataque) + ' do ataque. Alerta às ' + T.iso(a.ts).slice(11, 19) + '.</p><button class="btn p" id="irRegra">Editar esta regra</button><h4>Eventos' + (a.eventos.length > 12 ? ' (os 12 primeiros)' : '') + '</h4>' +
      a.eventos.slice(0, 12).map(function (e) { var g = gab[e.id]; return '<div class="ex' + (g && g.passo ? ' atq' : '') + '">' + Object.keys(e).filter(function (k) { return ['ts', 'id', 'categoria'].indexOf(k) < 0; }).map(function (k) { return '<b>' + esc(k) + ':</b> ' + esc(e[k] === null ? 'null' : k === 'hora' ? e[k].slice(11, 19) : e[k]); }).join('<br>') + '</div>'; }).join(''));
    $('#irRegra').onclick = function () { aplicar(); fechar(); escolher(i.r.k); $('#bancada').scrollIntoView(); };
  }
  $('#linhas').onclick = function (e) { var l = e.target.closest('tr[data-i]'); if (l) abrirAlerta(+l.dataset.i); };
  $('#linhas').onkeydown = function (e) { var l = e.target.closest('tr[data-i]'); if (l && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); abrirAlerta(+l.dataset.i); } };

  /* ---------- gaveta e avisos ---------- */
  var foco = null, antes = null;
  function gaveta(h) { antes = document.activeElement; $('#gConteudo').innerHTML = h; $('#gaveta').hidden = false; $('.gaveta-in').scrollTop = 0; $('#gFechar').focus(); }
  function fechar() { $('#gaveta').hidden = true; if (antes && document.contains(antes)) antes.focus({ preventScroll: true }); }
  $('#gFechar').onclick = fechar; $('#gaveta').onclick = function (e) { if (e.target.id === 'gaveta') fechar(); };
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#gaveta').hidden) fechar(); });
  var tA; function avisar(t) { var a = $('#aviso'); a.textContent = t; a.hidden = false; clearTimeout(tA); tA = setTimeout(function () { a.hidden = true; }, 4200); }
  addEventListener('scroll', function () { var h = document.documentElement; $('#progresso').style.width = (100 * h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) + '%'; }, { passive: true });
  addEventListener('pagehide', aplicar);

  function missoes() {                                   // só conta o que o visitante mudou
    var K = window.PT_COMUM; if (!K) return;
    if (cena.passos.length === 12 && Object.keys(G.passos).length === 12) K.feita('doze');
    if (regras.some(function (r) { if (!r.on || r.k[0] !== 'p' || r.texto === INI[r.base - 1].crua) return false; var m = avaliar(r.texto, cena.nivel).m; return m.passos[r.base] !== undefined && !m.falsos && avaliar(INI[r.base - 1].crua, cena.nivel).m.falsos > 0; })) K.feita('regra');
  }
  function tudo(soNumeros) { parar(); geral(); kpis(); lista(); knots(); faixas(); irPara(1); fila(); if (!soNumeros) abrirEditor(); else if (atual()) detalhes(); missoes(); }

  $('#nivel').innerHTML = Object.keys(T.NIVEIS).map(function (k) { return '<button type="button" data-k="' + k + '" title="' + esc(T.NIVEIS[k].desc) + '">' + T.NIVEIS[k].nome + '</button>'; }).join('');
  $('#nivel').onclick = function (e) { var b = e.target.closest('button'); if (b) { aplicar(); cena.nivel = b.dataset.k; trocarCena(); } };
  $('#sortear').onclick = function () { aplicar(); cena.semente = 'mare-' + Math.random().toString(36).slice(2, 7); trocarCena(); };
  window.PTA_ = { cena: cena, pb: pb, get regras() { return regras; }, get G() { return G; }, irPara: irPara, tsDe: tsDe, posDe: posDe, pacote: pacote, avaliar: avaliar };
  /* ?passo=5 abre a regra daquele passo (vem do placar) */
  var pp = +new URLSearchParams(location.search).get('passo'), alvoP = TODOS.indexOf(pp) >= 0 ? regras.filter(function (r) { return r.base === pp; })[0] : null;
  if (alvoP) sel = alvoP.k;
  montarCena(); tudo();
  if (alvoP) { salvar(); $('#bancada').scrollIntoView(); var itP = $('.item.sel'); if (itP) $('#lista').scrollTop = itP.offsetTop - $('#lista').offsetTop; }
})();
