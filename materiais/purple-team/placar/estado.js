/* Laboratório Purple Team: leitura do que as páginas salvam e textos usados pelo placar e pelo relatório.
   Só lê o localStorage; quem grava é cada página. */
(function (raiz) {
  'use strict';
  var T = raiz.PT_TEL, M = raiz.PT_MOTOR, C = raiz.PT_PLACAR, ADV = raiz.PT_ADV, INI = raiz.PT_REGRAS;
  var CENA = 'purpleTeam.vermelho.v1', AZUL = 'purpleTeam.azul.v1', STORE = 'purpleTeam.placar.v1', MAX = 12;
  var TODOS = ADV.passos.map(function (p, i) { return i + 1; });
  var TAT = { 'reconnaissance': 'Reconhecimento', 'initial-access': 'Acesso inicial', 'persistence': 'Persistência', 'execution': 'Execução', 'credential-access': 'Acesso a credenciais', 'stealth': 'Furtividade', 'defense-impairment': 'Enfraquecimento da defesa', 'discovery': 'Descoberta', 'lateral-movement': 'Movimento lateral', 'collection': 'Coleta', 'command-and-control': 'Comando e controle', 'exfiltration': 'Exfiltração' };
  var EST = { detectado: { n: 'Detectado', i: '✓' }, parcial: { n: 'Parcial', i: '~' }, nao: { n: 'Não detectado', i: '✕' }, sem: { n: 'Sem visibilidade', i: '?' }, fora: { n: 'Fora do cenário', i: '–' } };
  var AND = { fazer: 'A fazer', fazendo: 'Fazendo', reteste: 'Pronto para reteste' };
  var FC = { webserver: 'web', authentication: 'auth', process_creation: 'process', process_access: 'process', ps_script: 'process', file_event: 'file', file_access: 'file', dns: 'dns', proxy: 'proxy', network_connection: 'network', system: 'service' };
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
  function rodadaValida(r) {
    if (!r || typeof r.id !== 'string' || !/^[a-z0-9]{1,20}$/.test(r.id) || typeof r.nome !== 'string' || typeof r.semente !== 'string' || !r.est || typeof r.est !== 'object') return null;
    var e = {}; for (var p = 1; p <= 12; p++) { if (typeof r.est[p] !== 'string' || !tem(EST, r.est[p])) return null; e[p] = r.est[p]; }
    var d = new Date(r.quando); return { id: r.id, nome: r.nome.slice(0, 40), quando: isNaN(d) ? null : d.toISOString(), semente: r.semente.slice(0, 24), est: e, falsos: Math.max(0, Math.round(+r.falsos) || 0), regras: Math.max(0, Math.round(+r.regras) || 0), logs: Array.isArray(r.logs) ? C.CATS.filter(function (c) { return r.logs.indexOf(c) >= 0; }) : [], ex: r.ex === true };
  }
  function carregar() {                                  // novo: nunca houve placar salvo neste navegador
    var est = { rodadas: [], fontes: {}, andamento: {} }; C.CATS.forEach(function (c) { est.fontes[c] = true; });
    var o = ler(STORE); if (!o || !Array.isArray(o.rodadas)) return { est: est, novo: true };
    var v = {}; est.rodadas = o.rodadas.map(rodadaValida).filter(function (r) { return r && !v[r.id] && (v[r.id] = 1); }).slice(0, MAX);
    if (o.fontes && typeof o.fontes === 'object') C.CATS.forEach(function (c) { est.fontes[c] = o.fontes[c] !== false; });
    if (o.andamento && typeof o.andamento === 'object') TODOS.forEach(function (p) { if (typeof o.andamento[p] === 'string' && tem(AND, o.andamento[p])) est.andamento[p] = o.andamento[p]; });
    return { est: est, novo: false };
  }
  function novoId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function resumir(res, cena, fontes, nome, nReg, ex) { var e = {}; TODOS.forEach(function (p) { e[p] = res.passos[p].estado; }); return { id: novoId(), nome: nome, quando: new Date().toISOString(), semente: cena.semente, est: e, falsos: res.falsos, regras: nReg, logs: C.CATS.filter(function (c) { return fontes[c] !== false; }), ex: !!ex }; }
  function exemplos() {
    var cena = { semente: 'mare-01', passos: TODOS.slice() }, tudo = {}, semProxy = { proxy: false };
    var l = [['Regras cruas, sem log de proxy', 'crua', semProxy], ['Regras cruas, com proxy', 'crua', tudo], ['Regras ajustadas', 'ajustada', tudo]];
    return l.map(function (x) { return resumir(C.avaliar({ semente: cena.semente, passos: cena.passos, regras: prontas(x[1]), fontes: x[2] }), cena, x[2], x[0], 12, true); });
  }

  /* ---------- lacunas. x = { cena, regras, fontes, andamento, R } ---------- */
  function cegas(x, p) {                                    // logs desligados de que a regra do passo depende
    var o = {}; x.regras.forEach(function (r) { if (r.base !== p) return; var c = M.compilar(r.texto); if (c.ok) c.docs.forEach(function (d) { if (d.fonte) { var f = FC[d.fonte.split(':')[1]]; if (x.fontes[f] === false) o[f] = 1; } }); });
    return Object.keys(o);
  }
  function nomes(cs) { return cs.map(function (c) { return T.CATS[c]; }).join(' e '); }
  function donas(x, p) {                                    // a regra do próprio passo, se ela pega algo; senão, as que pegam
    var s = x.R.passos[p], d = s.regras.filter(function (k) { return x.regras.some(function (r) { return r.k === k && r.base === p; }); }); return d.length ? d : s.regras;
  }
  function motivoFalso(x, p) {
    var mot = {}; donas(x, p).forEach(function (k) { C.NIV.forEach(function (v) { var m = x.R.niveis[v].regras[k].motivos; Object.keys(m).forEach(function (q) { mot[q] = (mot[q] || 0) + m[q]; }); }); });
    var z = Object.keys(mot).sort(function (a, b) { return mot[b] - mot[a]; })[0]; return !z ? '' : z === 'rotina' ? 'rotina normal da operadora' : T.LEGITIMOS[z].charAt(0).toLowerCase() + T.LEGITIMOS[z].slice(1);
  }
  function acao(x, p) {
    var s = x.R.passos[p], a = ADV.passos[p - 1], cg = cegas(x, p);
    if (s.estado === 'sem') return 'Voltar a coletar o log de ' + nomes(Object.keys(s.logs)) + '. Sem isso nenhuma regra consegue ver este passo.';
    if (cg.length) return 'Voltar a coletar o log de ' + nomes(cg) + ', de que a regra deste passo depende.';
    if (s.estado === 'nao') return a.deteccao;
    var t = [], ds = donas(x, p), faltam = C.NIV.filter(function (v) { return !ds.some(function (k) { return s.niveis[v].indexOf(k) >= 0; }); });
    if (faltam.length) t.push('Ajustar a regra para pegar também no nível ' + faltam.map(function (v) { return T.NIVEIS[v].nome.toLowerCase(); }).join(' e ') + '.');
    else if (s.motivo === 'niveis') t.push('Hoje cada nível é pego por uma regra diferente. Fazer uma mesma regra valer para os três.');
    var ruido = C.NIV.some(function (v) { return ds.some(function (k) { var r = x.R.niveis[v].regras[k]; return r.falsos > r.certos; }); }), m = motivoFalso(x, p);
    if (ruido && m) t.push('Reduzir alarmes falsos. A maior parte vem de: ' + m + '.');
    return t.join(' ');
  }
  function abertas(x) {
    return x.cena.passos.filter(function (p) { return x.R.passos[p].estado !== 'detectado'; }).map(function (p) { var a = ADV.passos[p - 1]; return { p: p, a: a, estado: x.R.passos[p].estado, pri: C.prioridade(a.sev, x.R.passos[p].estado), acao: acao(x, p), and: x.andamento[p] || 'fazer' }; })
      .sort(function (i, j) { return i.pri - j.pri || i.p - j.p; });
  }
  function mediana(tempo) {
    var t = Object.keys(tempo).map(function (p) { return tempo[p]; }).sort(function (a, b) { return a - b; });
    return t.length ? (t[(t.length - 1) >> 1] + t[t.length >> 1]) / 2 : null;
  }

  raiz.PT_ESTADO = { CENA: CENA, AZUL: AZUL, STORE: STORE, MAX: MAX, TODOS: TODOS, TAT: TAT, EST: EST, AND: AND, esc: esc, pl: pl, pct: pct, dur: dur, ler: ler, tem: tem, icone: icone, mediana: mediana,
    lerCena: lerCena, prontas: prontas, lerRegras: lerRegras, carregar: carregar, resumir: resumir, exemplos: exemplos, acao: acao, abertas: abertas };
})(window);
