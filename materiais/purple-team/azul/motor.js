/* Laboratório Purple Team · fase 3: motor de detecção no formato Sigma.
   Aceita a parte do Sigma que o laboratório usa: seleções, modificadores, condição e correlações
   (event_count, value_count e temporal). O que não é aceito vira erro com a linha, nunca é ignorado.

   compilar(texto)              -> { ok, erros, avisos, titulo, nivel, tags, fonte, valores, docs }
   rodar(regra, eventos)        -> alertas (só olha os eventos; o gabarito nunca entra aqui)
   medir(alertas, gabarito, INICIO) -> classifica os alertas e calcula passos detectados e tempos */
(function (raiz) {
  'use strict';
  var MIN = 60000, JUNTA = 15 * MIN, LIMITE = 20000;

  function Erro(linha, msg) { this.linha = linha; this.msg = msg; }
  function falha(l, m) { throw new Erro(l, m); }
  function mapa(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }

  /* ---------- leitor de YAML (parte usada nas regras) ---------- */
  function semComentario(s) {
    var q = null;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (q) { if (c === '\\' && q === '"') i++; else if (c === q) q = null; }
      else if ((c === '"' || c === "'") && (i === 0 || /[\s\[,:-]/.test(s[i - 1]))) q = c;
      else if (c === '#' && (i === 0 || /\s/.test(s[i - 1]))) return s.slice(0, i);
    }
    return s;
  }
  function escalar(s, l) {
    s = s.trim();
    if (s === '' || s === '~' || s === 'null') return null;
    if (s[0] === "'") { if (!/^'(?:[^']|'')*'$/.test(s)) falha(l, 'Aspas simples sem fechamento ou texto depois delas.'); return s.slice(1, -1).replace(/''/g, "'"); }
    if (s[0] === '"') {
      if (!/^"(?:[^"\\]|\\.)*"$/.test(s)) falha(l, 'Aspas duplas sem fechamento ou texto depois delas.');
      return s.slice(1, -1).replace(/\\(.)/g, function (_, c) {
        if (c === '\\' || c === '"') return c; if (c === 'n') return '\n'; if (c === 't') return '\t';
        falha(l, 'Entre aspas duplas, "\\' + c + '" não é aceito. Use aspas simples para caminhos do Windows.');
      });
    }
    if (s[0] === '[') {
      if (s[s.length - 1] !== ']') falha(l, 'Lista entre colchetes sem fechamento.');
      var itens = [], at = '', q = null, d = s.slice(1, -1);
      for (var i = 0; i < d.length; i++) { var c = d[i]; if (q) { if (c === q) q = null; at += c; } else if (c === "'" || c === '"') { q = c; at += c; } else if (c === '[' || c === '{') falha(l, 'Lista dentro de lista não é aceita.'); else if (c === ',') { itens.push(at); at = ''; } else at += c; }
      if (at.trim() || itens.length) itens.push(at);
      return itens.map(function (x) { if (!x.trim()) falha(l, 'Item vazio na lista.'); return escalar(x, l); });
    }
    if (s[0] === '|' || s[0] === '>') falha(l, 'Texto em várias linhas (| ou >) não é aceito aqui. Escreva em uma linha.');
    if (/^[*&!{}%@`\]]/.test(s)) falha(l, 'Valor começando com "' + s[0] + '" precisa ficar entre aspas simples.');
    if (/:\s/.test(s)) falha(l, 'Dois-pontos no meio do valor: coloque o texto entre aspas simples.');
    if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
    if (s === 'true') return true; if (s === 'false') return false;
    return s;
  }
  var CHAVE = /^('[^']*'|"[^"]*"|[^\s'"\[\]{}#][^:]*?)\s*:(?:\s+(.*))?$/;
  function lerDocs(texto) {
    if (texto.length > LIMITE) falha(1, 'Regra longa demais (limite de ' + LIMITE + ' caracteres).');
    var docs = [[]];
    texto.replace(/\r/g, '').split('\n').forEach(function (cru, i) {
      if (/^---\s*(#.*)?$/.test(cru)) { docs.push([]); return; }
      var s = semComentario(cru).replace(/\s+$/, ''); if (!s.trim()) return;
      var rec = s.match(/^\s*/)[0]; if (rec.indexOf('\t') >= 0) falha(i + 1, 'Use espaços no recuo, não tabulação.');
      docs[docs.length - 1].push({ r: rec.length, s: s.slice(rec.length), l: i + 1 });
    });
    return docs.filter(function (d) { return d.length; }).map(function (L) {
      var p = { i: 0 }, v = bloco(L, p, L[0].r);
      if (p.i < L.length) falha(L[p.i].l, 'Recuo inesperado.');
      if (!mapa(v)) falha(L[0].l, 'A regra precisa começar com campos, como "title: ...".');
      return v;
    });
  }
  function linhasDe(o) { Object.defineProperty(o, '__l', { value: Object.create(null), enumerable: false }); return o; }
  function lin(o, k, pad) { return (o && o.__l && o.__l[k]) || pad || 1; }
  function bloco(L, p, r) { return /^-(\s|$)/.test(L[p.i].s) ? sequencia(L, p, r) : campos(L, p, r); }
  function sequencia(L, p, r) {
    var a = linhasDe([]);
    while (p.i < L.length && L[p.i].r === r && /^-(\s|$)/.test(L[p.i].s)) {
      var t = L[p.i], resto = t.s.slice(1), esp = resto.match(/^\s*/)[0].length; resto = resto.trim(); a.__l[a.length] = t.l;
      if (!resto) { p.i++; if (p.i < L.length && L[p.i].r > r) a.push(bloco(L, p, L[p.i].r)); else a.push(null); }
      else if (CHAVE.test(resto) && !/^['"].*['"]$/.test(resto)) { L[p.i] = { r: r + 1 + esp, s: resto, l: t.l }; a.push(campos(L, p, r + 1 + esp)); }
      else { a.push(escalar(resto, t.l)); p.i++; if (p.i < L.length && L[p.i].r > r) falha(L[p.i].l, 'Recuo inesperado.'); }
    }
    if (p.i < L.length && L[p.i].r > r) falha(L[p.i].l, 'Recuo inesperado.');
    return a;
  }
  function campos(L, p, r) {
    var o = linhasDe(Object.create(null));
    while (p.i < L.length && L[p.i].r === r) {
      var t = L[p.i], m = t.s.match(CHAVE);
      if (!m) { if (/^-(\s|$)/.test(t.s)) break; falha(t.l, 'Esperava "campo: valor". Falta o dois-pontos ou o espaço depois dele?'); }
      var k = m[1].replace(/^(['"])(.*)\1$/, '$2').trim();
      if (k in o) falha(t.l, 'O campo "' + k + '" aparece duas vezes no mesmo bloco.');
      o.__l[k] = t.l; p.i++;
      if (m[2] !== undefined && m[2].trim() !== '') { o[k] = escalar(m[2], t.l); if (p.i < L.length && L[p.i].r > r) falha(L[p.i].l, 'Recuo inesperado.'); }
      else if (p.i < L.length && (L[p.i].r > r || L[p.i].r === r && /^-(\s|$)/.test(L[p.i].s))) o[k] = bloco(L, p, L[p.i].r);
      else o[k] = null;
    }
    if (p.i < L.length && L[p.i].r > r) falha(L[p.i].l, 'Recuo inesperado.');
    return o;
  }

  /* ---------- fontes de log ---------- */
  function cat(c, f) { return function (e) { return e.categoria === c && (!f || f(e)); }; }
  var FONTES = {
    'category:webserver':          { nome: 'Servidor web e borda', t: cat('web') },
    'category:authentication':     { nome: 'Autenticação', t: cat('auth') },
    'category:process_creation':   { nome: 'Criação de processo', t: cat('process', function (e) { return e.EventID === undefined || e.EventID === 1; }) },
    'category:process_access':     { nome: 'Acesso a processo', t: cat('process', function (e) { return e.EventID === 10; }) },
    'category:ps_script':          { nome: 'Script de PowerShell', t: cat('process', function (e) { return e.EventID === 4104; }) },
    'category:file_event':         { nome: 'Arquivo criado ou alterado', t: cat('file', function (e) { return e.acao !== 'lido'; }) },
    'category:file_access':        { nome: 'Arquivo lido', t: cat('file', function (e) { return e.acao === 'lido'; }) },
    'category:dns':                { nome: 'Consulta DNS', t: cat('dns') },
    'category:proxy':              { nome: 'Proxy de saída', t: cat('proxy') },
    'category:network_connection': { nome: 'Conexão de rede', t: cat('network') },
    'service:system':              { nome: 'Serviços do sistema', t: cat('service') }
  };
  function fonteDe(ls, doc) {
    if (!mapa(ls)) falha(lin(doc, 'logsource'), 'Falta o bloco "logsource", que diz em qual log procurar.');
    Object.keys(ls).forEach(function (k) { if (['category', 'service', 'product', 'definition'].indexOf(k) < 0) falha(lin(ls, k), 'Campo "' + k + '" não existe em logsource.'); });
    var ch = ls.category ? 'category:' + ls.category : ls.service ? 'service:' + ls.service : null;
    if (!ch || ls.category && ls.service || !Object.prototype.hasOwnProperty.call(FONTES, ch)) falha(lin(ls, ls.category ? 'category' : 'service', lin(doc, 'logsource')), 'Fonte de log não disponível. Use uma destas: ' + Object.keys(FONTES).map(function (k) { return k.replace(':', ': '); }).join(', ') + '.');
    if (ls.product && ['windows', 'linux'].indexOf(ls.product) < 0) falha(lin(ls, 'product'), 'Produto aceito: windows ou linux.');
    return { chave: ch, so: ls.product ? (ls.product === 'windows' ? 'Windows' : 'Linux') : null };
  }

  /* ---------- comparação de valores ---------- */
  var CORINGA = {}, UM = {};
  function padrao(v) {                                   // * e ? são coringas; \* \? \\ são literais
    var a = []; v = String(v).toLowerCase();
    for (var i = 0; i < v.length; i++) {
      if (v[i] === '\\' && /[*?\\]/.test(v[i + 1] || '')) a.push(v[++i]);
      else a.push(v[i] === '*' ? CORINGA : v[i] === '?' ? UM : v[i]);
    }
    return a;
  }
  function casa(p, s) {
    var i = 0, j = 0, est = -1, marca = 0;
    while (j < s.length) {
      if (i < p.length && p[i] !== CORINGA && (p[i] === UM || p[i] === s[j])) { i++; j++; }
      else if (i < p.length && p[i] === CORINGA) { est = i++; marca = j; }
      else if (est >= 0) { i = est + 1; j = ++marca; }
      else return false;
    }
    while (p[i] === CORINGA) i++;
    return i === p.length;
  }
  function ipn(s) { var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(s)); if (!m) return null; var n = 0; for (var i = 1; i < 5; i++) { if (+m[i] > 255) return null; n = n * 256 + +m[i]; } return n; }
  var MODS = ['contains', 'startswith', 'endswith', 'all', 'cidr', 'lt', 'lte', 'gt', 'gte', 'exists'];
  function teste(mods, v, l) {
    var num = mods.filter(function (m) { return /^[lg]te?$/.test(m); })[0];
    if (num) {
      if (typeof v !== 'number') falha(l, 'O modificador "' + num + '" precisa de um número.');
      return function (x) { if (x === null || x === undefined || x === '' || isNaN(+x)) return false; x = +x; return num === 'lt' ? x < v : num === 'lte' ? x <= v : num === 'gt' ? x > v : x >= v; };
    }
    if (mods.indexOf('exists') >= 0) { if (typeof v !== 'boolean') falha(l, '"exists" aceita true ou false.'); return function (x) { return (x !== undefined) === v; }; }
    if (mods.indexOf('cidr') >= 0) {
      var c = String(v).split('/'), b = ipn(c[0]), n = +c[1]; if (b === null || !/^\d+$/.test(c[1] || '') || n > 32) falha(l, 'Faixa inválida. Exemplo: 10.20.0.0/16.');
      var tam = Math.pow(2, 32 - n); return function (x) { var i = ipn(x); return i !== null && Math.floor(i / tam) === Math.floor(b / tam); };
    }
    if (v === null) return function (x) { return x === null || x === undefined; };
    var p = padrao(v);
    if (mods.indexOf('contains') >= 0) p = [CORINGA].concat(p, [CORINGA]); else if (mods.indexOf('startswith') >= 0) p = p.concat([CORINGA]); else if (mods.indexOf('endswith') >= 0) p = [CORINGA].concat(p);
    return function (x) { return x !== null && x !== undefined && casa(p, String(x).toLowerCase()); };
  }
  function campoTeste(ch, v, l, reg) {
    var pt = ch.split('|'), campo = pt[0], mods = pt.slice(1);
    if (!campo) falha(l, 'Falta o nome do campo antes de "|".');
    mods.forEach(function (m) { if (MODS.indexOf(m) < 0) falha(l, m === 're' ? 'Expressão regular ("re") não é aceita aqui. Use contains, startswith, endswith ou os coringas * e ?.' : 'Modificador "' + m + '" não é aceito. Use: ' + MODS.join(', ') + '.'); });
    if (mods.filter(function (m) { return m !== 'all'; }).length > 1) falha(l, 'Use um modificador por campo (além de "all").');
    if (mapa(v)) falha(l, 'O campo "' + campo + '" precisa de um valor ou de uma lista.');
    var vs = Array.isArray(v) ? v : [v]; if (!vs.length) falha(l, 'Lista vazia no campo "' + campo + '".');
    var ts = vs.map(function (x) { if (x !== null && typeof x === 'object') falha(l, 'A lista de "' + campo + '" só aceita valores simples.'); reg.valores.push(x); return teste(mods, x, l); });
    reg.campos.push({ campo: campo, linha: l });
    var todos = mods.indexOf('all') >= 0;
    return function (e) { var x = campo === 'ts' || campo === 'id' ? undefined : e[campo]; return todos ? ts.every(function (t) { return t(x); }) : ts.some(function (t) { return t(x); }); };
  }
  function selecao(v, l, reg) {
    if (mapa(v)) {
      var ks = Object.keys(v); if (!ks.length) falha(l, 'Seleção vazia.');
      var fs = ks.map(function (k) { return campoTeste(k, v[k], lin(v, k, l), reg); });
      return function (e) { return fs.every(function (f) { return f(e); }); };
    }
    if (Array.isArray(v) && v.length) {
      var gs = v.map(function (x, i) {
        if (mapa(x)) return selecao(x, lin(v, i, l), reg);
        if (x === null || typeof x === 'object') falha(lin(v, i, l), 'Item inválido na seleção.');
        reg.valores.push(x); var p = [CORINGA].concat(padrao(x), [CORINGA]);
        return function (e) { return Object.keys(e).some(function (k) { return k !== 'id' && k !== 'ts' && e[k] != null && casa(p, String(e[k]).toLowerCase()); }); };
      });
      return function (e) { return gs.some(function (g) { return g(e); }); };
    }
    falha(l, 'A seleção precisa ter campos ou uma lista.');
  }
  function condicao(txt, sel, l) {
    if (typeof txt !== 'string') falha(l, 'Falta a "condition". Exemplo: condition: selection and not filter');
    if (txt.indexOf('|') >= 0) falha(l, 'Contagem dentro da condition foi retirada do Sigma. Use um segundo documento com "correlation".');
    var tk = txt.match(/\(|\)|[^\s()]+/g) || [], i = 0, nomes = Object.keys(sel), prof = 0;
    function ou() { var a = [e()]; while (/^or$/i.test(tk[i] || '')) { i++; a.push(e()); } return a.length === 1 ? a[0] : function (x) { return a.some(function (f) { return f(x); }); }; }
    function e() { var a = [nao()]; while (/^and$/i.test(tk[i] || '')) { i++; a.push(nao()); } return a.length === 1 ? a[0] : function (x) { return a.every(function (f) { return f(x); }); }; }
    function nao() { if (/^not$/i.test(tk[i] || '')) { i++; if (++prof > 200) falha(l, 'Condição longa demais.'); var f = nao(); return function (x) { return !f(x); }; } return atomo(); }
    function atomo() {
      var t = tk[i++]; if (t === undefined) falha(l, 'A condition terminou antes da hora.');
      if (t === '(') { if (++prof > 200) falha(l, 'Condição longa demais.'); var f = ou(); if (tk[i++] !== ')') falha(l, 'Parêntese sem fechamento na condition.'); return f; }
      if ((t === '1' || /^(all|any)$/i.test(t)) && /^of$/i.test(tk[i] || '')) {
        i++; var alvo = tk[i++] || falha(l, 'Falta o alvo depois de "of".'), p = padrao(alvo);
        var g = nomes.filter(function (n) { return alvo === 'them' ? n[0] !== '_' : casa(p, n.toLowerCase()); }); if (!g.length) falha(l, 'Nenhuma seleção combina com "' + alvo + '".');
        var fs = g.map(function (n) { return sel[n]; }), todos = /^all$/i.test(t);
        return function (x) { return todos ? fs.every(function (f) { return f(x); }) : fs.some(function (f) { return f(x); }); };
      }
      if (!Object.prototype.hasOwnProperty.call(sel, t)) falha(l, 'A condition cita "' + t + '", que não foi definido em detection.');
      return sel[t];
    }
    var r = ou(); if (i < tk.length) falha(l, 'Não entendi "' + tk[i] + '" na condition. Use and, or, not e parênteses.');
    return r;
  }

  /* ---------- compilação ---------- */
  var TOPO = ['title', 'id', 'name', 'status', 'description', 'references', 'author', 'date', 'modified', 'tags', 'logsource', 'detection', 'correlation', 'falsepositives', 'level', 'fields', 'license', 'related', 'generate'];
  var NIVEIS = ['informational', 'low', 'medium', 'high', 'critical'];
  function tempo(v, l) { var m = /^(\d+)([smhd])$/.exec(String(v)); if (!m || !+m[1]) falha(l, 'timespan inválido. Exemplos: 30s, 5m, 1h, 1d.'); return +m[1] * { s: 1000, m: MIN, h: 60 * MIN, d: 1440 * MIN }[m[2]]; }
  function listaDe(v) { return v === undefined || v === null ? [] : Array.isArray(v) ? v : [v]; }
  function correl(c, d) {
    var l0 = lin(d, 'correlation'); if (!mapa(c)) falha(l0, 'O bloco "correlation" está vazio.');
    Object.keys(c).forEach(function (k) { if (['type', 'rules', 'group-by', 'timespan', 'condition'].indexOf(k) < 0) falha(lin(c, k), 'Campo "' + k + '" não é aceito em correlation.'); });
    if (['event_count', 'value_count', 'temporal'].indexOf(c.type) < 0) falha(lin(c, 'type', l0), 'Tipo de correlação aceito: event_count, value_count ou temporal.');
    var r = { tipo: c.type, regras: listaDe(c.rules).map(String), grupo: listaDe(c['group-by']).map(String), span: tempo(c.timespan, lin(c, 'timespan', l0)), lRegras: lin(c, 'rules', l0), lGrupo: lin(c, 'group-by', l0) };
    if (!r.regras.length) falha(l0, 'Falta "rules" com o "name" da regra base.');
    if (r.tipo === 'temporal') { if (r.regras.length < 2) falha(r.lRegras, 'A correlação temporal precisa de pelo menos duas regras.'); if (c.condition) falha(lin(c, 'condition'), 'A correlação temporal não usa condition aqui.'); return r; }
    var q = c.condition, lq = lin(c, 'condition', l0); if (!mapa(q)) falha(lq, 'Falta a condition da correlação. Exemplo: gte: 10');
    var ops = Object.keys(q).filter(function (k) { return k !== 'field'; });
    if (ops.length !== 1 || ['gte', 'gt', 'eq'].indexOf(ops[0]) < 0) falha(lq, 'Use uma comparação só: gte, gt ou eq.');
    if (typeof q[ops[0]] !== 'number' || q[ops[0]] < 0) falha(lin(q, ops[0], lq), 'O limite precisa ser um número.');
    if (r.tipo === 'value_count' && typeof q.field !== 'string') falha(lq, 'value_count precisa de "field" com o campo a contar.');
    if (r.tipo === 'event_count' && q.field !== undefined) falha(lin(q, 'field', lq), '"field" só vale para value_count.');
    r.op = ops[0]; r.n = q[ops[0]]; r.campo = q.field; return r;
  }
  function compilar(texto, catalogo) {
    var out = { ok: false, erros: [], avisos: [], titulo: '', nivel: 'medium', tags: [], fonte: null, valores: [], docs: [] };
    try {
      var docs = lerDocs(String(texto || '')); if (!docs.length) falha(1, 'A regra está vazia. Comece por um modelo.');
      var nomes = Object.create(null);
      out.docs = docs.map(function (d) {
        var l0 = Math.min.apply(null, Object.keys(d).map(function (k) { return lin(d, k); }));
        Object.keys(d).forEach(function (k) { if (TOPO.indexOf(k) < 0) falha(lin(d, k), 'Campo "' + k + '" não existe no topo de uma regra Sigma.'); });
        if (typeof d.title !== 'string' && typeof d.title !== 'number') falha(lin(d, 'title', l0), 'Falta o "title".');
        if (d.level != null && NIVEIS.indexOf(d.level) < 0) falha(lin(d, 'level'), 'level aceito: ' + NIVEIS.join(', ') + '.');
        var r = { titulo: String(d.title), nivel: d.level || 'medium', nome: d.name == null ? null : String(d.name), gera: d.generate === true, usada: false, tags: listaDe(d.tags).map(String) };
        if (r.nome) { if (nomes[r.nome]) falha(lin(d, 'name'), 'Dois documentos com o mesmo "name".'); nomes[r.nome] = r; }
        if (d.correlation !== undefined) { if (d.detection !== undefined) falha(lin(d, 'correlation'), 'Um documento tem "detection" ou "correlation", não os dois. Separe com ---.'); r.cor = correl(d.correlation, d); return r; }
        if (!mapa(d.detection)) falha(lin(d, 'detection', l0), 'Falta o bloco "detection".');
        var fo = fonteDe(d.logsource, d), sel = {}, reg = { valores: out.valores, campos: [] };
        Object.keys(d.detection).forEach(function (k) { if (k === 'condition') return; if (k === 'timeframe') falha(lin(d.detection, k), '"timeframe" foi retirado do Sigma. Use um documento com "correlation".'); sel[k] = selecao(d.detection[k], lin(d.detection, k), reg); });
        if (!Object.keys(sel).length) falha(lin(d, 'detection'), 'Nenhuma seleção em detection.');
        r.cond = condicao(d.detection.condition, sel, lin(d.detection, 'condition', lin(d, 'detection'))); r.fonte = fo.chave; r.so = fo.so;
        if (catalogo && catalogo[fo.chave]) reg.campos.forEach(function (c) { if (catalogo[fo.chave].indexOf(c.campo) < 0) out.avisos.push({ linha: c.linha, msg: 'O campo "' + c.campo + '" não aparece nesta fonte de log.' }); });
        return r;
      });
      out.docs.forEach(function (r) {
        if (!r.cor) return;
        r.cor.base = r.cor.regras.map(function (n) { var b = nomes[n]; if (!b) falha(r.cor.lRegras, 'Não achei a regra base com name "' + n + '".'); if (b.cor) falha(r.cor.lRegras, 'Correlação de correlação não é aceita aqui.'); b.usada = true;
          if (catalogo) r.cor.grupo.concat(r.cor.campo || []).forEach(function (c) { if (catalogo[b.fonte].indexOf(c) < 0) out.avisos.push({ linha: r.cor.lGrupo, msg: 'O campo "' + c + '" não aparece nesta fonte de log.' }); });
          return b; });
      });
      var prin = out.docs.filter(function (r) { return r.cor; })[0] || out.docs[0], b0 = out.docs.filter(function (r) { return r.fonte; })[0];
      if (!b0) falha(1, 'Falta uma regra base com "logsource" e "detection".');
      out.titulo = prin.titulo; out.nivel = prin.nivel; out.fonte = b0.fonte;
      out.tags = [].concat.apply([], out.docs.map(function (r) { return r.tags; })).filter(function (t, i, a) { return a.indexOf(t) === i; });
      out.ok = true;
    } catch (x) { if (!(x instanceof Erro)) throw x; out.erros.push({ linha: x.linha, msg: x.msg }); }
    return out;
  }

  /* ---------- execução ---------- */
  function batem(r, eventos, hosts) { var f = FONTES[r.fonte].t; return eventos.filter(function (e) { return f(e) && (!r.so || hosts[e.host] && hosts[e.host].so === r.so) && r.cond(e); }); }
  function simples(r, eventos, hosts) {                  // ocorrências seguidas no mesmo host viram um alerta só
    var aberto = Object.create(null), out = [];
    batem(r, eventos, hosts).forEach(function (e) {
      var a = aberto[e.host];
      if (a && e.ts - a.fim <= JUNTA) { a.eventos.push(e); a.fim = e.ts; }
      else out.push(aberto[e.host] = { ts: e.ts, fim: e.ts, titulo: r.titulo, nivel: r.nivel, grupo: e.host, host: e.host, eventos: [e] });
    });
    return out;
  }
  function correlacao(r, eventos, hosts) {
    var c = r.cor, gr = Object.create(null), out = [], todos = [];
    c.base.forEach(function (b, k) { batem(b, eventos, hosts).forEach(function (e) { todos.push({ e: e, k: k }); }); });
    todos.sort(function (a, b) { return a.e.ts - b.e.ts || (a.e.id < b.e.id ? -1 : a.e.id > b.e.id ? 1 : a.k - b.k); });
    todos.forEach(function (x) {
      var v = c.grupo.map(function (g) { return x.e[g]; }); if (v.some(function (y) { return y === undefined || y === null; })) return;
      if (c.tipo === 'value_count' && x.e[c.campo] == null) return;
      var ch = JSON.stringify(v); (gr[ch] = gr[ch] || { v: v, l: [] }).l.push(x);
    });
    Object.keys(gr).forEach(function (ch) {
      var L = gr[ch].l, a = 0, cont = Object.create(null), dist = 0, ult = null, dentro = -1;
      var chave = function (x) { return c.tipo === 'value_count' ? 'v' + x.e[c.campo] : c.tipo === 'temporal' ? 'k' + x.k : null; };
      for (var k = 0; k < L.length; k++) {
        var q = chave(L[k]); if (q) { if (!cont[q]) dist++; cont[q] = (cont[q] || 0) + 1; }
        while (L[k].e.ts - L[a].e.ts > c.span) { q = chave(L[a]); if (q && !--cont[q]) dist--; a++; }
        if (k + 1 < L.length && L[k + 1].e.ts === L[k].e.ts && c.op === 'eq') continue;
        var n = q !== null && c.tipo !== 'event_count' ? dist : k - a + 1;
        var ok = c.tipo === 'temporal' ? dist === c.base.length : c.op === 'gte' ? n >= c.n : c.op === 'gt' ? n > c.n : n === c.n;
        if (!ok) continue;
        if (!ult || a > dentro) { ult = { ts: L[k].e.ts, fim: L[k].e.ts, titulo: r.titulo, nivel: r.nivel, grupo: gr[ch].v.join(' · ') || 'todos', host: L[k].e.host, eventos: [] }; out.push(ult); dentro = a - 1; }
        for (var j = Math.max(a, dentro + 1); j <= k; j++) if (ult.eventos.indexOf(L[j].e, -8) < 0) ult.eventos.push(L[j].e);
        dentro = k; ult.fim = L[k].e.ts;
      }
    });
    return out;
  }
  function rodar(c, eventos, hosts) {
    if (!c.ok) return [];
    var out = []; hosts = hosts || {};
    c.docs.forEach(function (r) { if (r.cor) out = out.concat(correlacao(r, eventos, hosts)); else if (!r.usada || r.gera) out = out.concat(simples(r, eventos, hosts)); });
    return out.sort(function (a, b) { return a.ts - b.ts; });
  }

  /* ---------- medição: só aqui o gabarito aparece ---------- */
  function medir(alertas, gab, INICIO) {
    var m = { total: alertas.length, certos: 0, falsos: 0, passos: {}, motivos: {}, lista: [] };
    alertas.forEach(function (a) {
      var at = 0, prim = {}, mot = {};
      a.eventos.forEach(function (e) { var g = gab[e.id]; if (g && g.passo) { at++; if (prim[g.passo] === undefined) prim[g.passo] = e.ts; } else { var k = g ? g.legitimo : 'rotina'; mot[k] = (mot[k] || 0) + 1; } });
      var certo = at * 2 >= a.eventos.length && at > 0, x = { alerta: a, certo: certo, ataque: at, passos: Object.keys(prim).map(Number), motivos: mot };
      if (certo) { m.certos++; x.passos.forEach(function (p) { var t = Math.max(a.ts, prim[p]); if (m.passos[p] === undefined || t < m.passos[p]) m.passos[p] = t; }); }
      else { m.falsos++; var pr = Object.keys(mot).sort(function (p, q) { return mot[q] - mot[p]; })[0]; x.motivo = pr; m.motivos[pr] = (m.motivos[pr] || 0) + 1; }
      m.lista.push(x);
    });
    m.demora = {}; Object.keys(m.passos).forEach(function (p) { m.demora[p] = m.passos[p] - INICIO[p - 1]; });
    m.precisao = m.total ? m.certos / m.total : null;
    return m;
  }
  function catalogar(conjuntos) {
    var c = {}; Object.keys(FONTES).forEach(function (k) { var s = {}; conjuntos.forEach(function (ev) { ev.forEach(function (e) { if (FONTES[k].t(e)) Object.keys(e).forEach(function (f) { s[f] = 1; }); }); }); ['id', 'ts'].forEach(function (f) { delete s[f]; }); c[k] = Object.keys(s); });
    return c;
  }

  raiz.PT_MOTOR = { compilar: compilar, rodar: rodar, medir: medir, catalogar: catalogar, FONTES: FONTES, MODS: MODS, semComentario: semComentario };
})(window);
