/* Laboratório Purple Team · fase 4: cálculo da cobertura.
   Roda as regras nos três níveis de furtividade e dá uma situação para cada passo do ataque:
     detectado: uma mesma regra pega o passo nos três níveis, sem mais alarmes falsos do que certos em nenhum
     parcial:   alguma regra pega, mas não em todos os níveis ou com ruído demais
     nao:       o log existe e nenhuma regra pega
     sem:       nenhum log do passo é coletado
     fora:      o passo está desligado no cenário
   Cobertura = (detectados + metade dos parciais) / passos do cenário. */
(function (raiz) {
  'use strict';
  var T = raiz.PT_TEL, M = raiz.PT_MOTOR, NIV = Object.keys(T.NIVEIS), CATS = Object.keys(T.CATS);
  var ORDEM = { sem: 0, nao: 1, parcial: 2, detectado: 3 };
  var guarda = {}, nGuarda = 0;

  function dados(cena, n) {
    var ch = JSON.stringify([cena.semente, n, cena.passos]);
    if (!guarda[ch]) { if (++nGuarda > 24) { guarda = {}; nGuarda = 1; } guarda[ch] = T.gerar({ semente: cena.semente, nivel: n, passos: cena.passos }); }
    return guarda[ch];
  }

  /* cfg: { semente, passos, regras: [{ k, texto }], fontes: { web: true, ... } } */
  function avaliar(cfg) {
    var out = { niveis: {}, passos: {}, ruins: 0 }, comp = [];
    cfg.regras.forEach(function (r) { var c = M.compilar(r.texto); if (c.ok) comp.push({ r: r, c: c }); else out.ruins++; });
    var logs = {}; for (var p = 1; p <= 12; p++) logs[p] = {};
    NIV.forEach(function (n) {
      var d = dados(cfg, n), N = out.niveis[n] = { regras: {}, tempo: {}, certos: 0, falsos: 0 };
      var ev = d.eventos.filter(function (e) { return cfg.fontes[e.categoria] !== false; });
      d.eventos.forEach(function (e) { var g = d.gabarito[e.id]; if (g && g.passo) { var l = logs[g.passo], x = l[e.categoria] || (l[e.categoria] = {}); x[n] = (x[n] || 0) + 1; } });
      comp.forEach(function (x) {
        var m = M.medir(M.rodar(x.c, ev, T.HOSTS), d.gabarito, T.INICIO);
        N.regras[x.r.k] = { titulo: x.c.titulo, certos: m.certos, falsos: m.falsos, motivos: m.motivos, demora: m.demora };
        N.certos += m.certos; N.falsos += m.falsos;
        Object.keys(m.demora).forEach(function (q) { if (N.tempo[q] === undefined || m.demora[q] < N.tempo[q]) N.tempo[q] = m.demora[q]; });
      });
    });
    for (p = 1; p <= 12; p++) out.passos[p] = situacao(p, cfg, out, logs[p]);
    out.cobertura = cobertura(out.passos);
    out.falsos = out.niveis.normal.falsos; out.alertas = out.falsos + out.niveis.normal.certos;
    return out;
  }
  function situacao(p, cfg, out, logs) {
    var s = { logs: logs, niveis: {}, regras: [], motivo: null };
    if (cfg.passos.indexOf(p) < 0) { s.estado = 'fora'; return s; }
    var ks = {};
    NIV.forEach(function (n) {
      var R = out.niveis[n].regras; s.niveis[n] = [];
      Object.keys(R).forEach(function (k) { if (R[k].demora[p] !== undefined) { s.niveis[n].push(k); ks[k] = 1; } });
    });
    s.regras = Object.keys(ks);
    if (!Object.keys(logs).some(function (c) { return cfg.fontes[c] !== false; })) { s.estado = 'sem'; return s; }
    if (!s.regras.length) { s.estado = 'nao'; return s; }
    var todos = s.regras.filter(function (k) { return NIV.every(function (n) { return s.niveis[n].indexOf(k) >= 0; }); });
    var limpa = todos.filter(function (k) { return NIV.every(function (n) { var r = out.niveis[n].regras[k]; return r.falsos <= r.certos; }); });
    s.estado = limpa.length ? 'detectado' : 'parcial';
    if (!limpa.length) s.motivo = todos.length ? 'ruido' : 'niveis';
    s.faltam = NIV.filter(function (n) { return !s.niveis[n].length; });
    return s;
  }
  function conta(passos) { var c = { detectado: 0, parcial: 0, nao: 0, sem: 0, fora: 0 }; Object.keys(passos).forEach(function (p) { c[passos[p].estado || passos[p]]++; }); return c; }
  function cobertura(passos) { var c = conta(passos), t = 12 - c.fora; return t ? (c.detectado + c.parcial / 2) / t : null; }

  function comparar(a, b) {                              // a e b: { passo: estado }
    var r = { melhorou: [], piorou: [], igual: [], fora: [] };
    for (var p = 1; p <= 12; p++) { if (a[p] === 'fora' || b[p] === 'fora') r.fora.push(p); else { var d = ORDEM[b[p]] - ORDEM[a[p]]; r[d > 0 ? 'melhorou' : d < 0 ? 'piorou' : 'igual'].push(p); } }
    return r;
  }
  function prioridade(sev, estado) { return sev === 'alta' && estado !== 'parcial' ? 1 : sev === 'alta' || sev === 'média' && estado !== 'parcial' ? 2 : 3; }

  raiz.PT_PLACAR = { avaliar: avaliar, conta: conta, cobertura: cobertura, comparar: comparar, prioridade: prioridade, NIV: NIV, CATS: CATS, ORDEM: ORDEM };
})(window);
