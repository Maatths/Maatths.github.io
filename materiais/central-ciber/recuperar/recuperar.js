/* Recuperar · exercício de crise, plano de recuperação, testes de restauração e playbooks */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var REDUZ = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STORE = 'centralCiber.recuperar.v1';
  var ROSA = '#f472b6';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return ('0' + n).slice(-2); }
  function fmt(n, d) { return Number(n).toLocaleString('pt-BR', { maximumFractionDigits: d == null ? 1 : d }); }
  function horas(h) { return h < 1 ? Math.round(h * 60) + ' min' : fmt(h) + ' h'; }
  function contar(el, para, ms, dec) {
    var de = typeof el._v === 'number' ? el._v : 0; el._v = para;
    if (REDUZ || de === para) { el.textContent = fmt(para, dec); return; }
    var t0 = performance.now(), dur = ms || 700;
    (function q(t) { var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(de + (para - de) * e, dec); if (p < 1) requestAnimationFrame(q); })(t0);
  }
  function larguras(box) { requestAnimationFrame(function () { requestAnimationFrame(function () { box.querySelectorAll('[data-w]').forEach(function (i) { i.style.width = i.getAttribute('data-w'); }); }); }); }
  function toast(titulo, txt, cor, ms) {
    var box = $('#toasts'), t = document.createElement('div');
    t.className = 'toast'; t.style.setProperty('--c', cor || ROSA); t.innerHTML = '<b>' + titulo + '</b>' + txt; box.appendChild(t);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(function () { t.classList.add('sai'); setTimeout(function () { t.remove(); }, 320); }, ms || 4500);
  }
  function baixar(nome, txt) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/markdown;charset=utf-8' })); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function dica(e, html) { var tip = $('#tip'); if (!html) { tip.hidden = true; return; } tip.innerHTML = html; tip.hidden = false; tip.style.left = Math.min(e.clientX + 14, innerWidth - 330) + 'px'; tip.style.top = (e.clientY + 16) + 'px'; }

  /* =================== dados fictícios =================== */
  // crit: 3 essencial, 2 importante, 1 suporte · rto/rpo alvo em horas (BIA) · rest: horas para restaurar do backup
  var SERV = [
    { id: 'rede', nome: 'Rede interna e DNS', ic: '🌐', crit: 3, dep: [], rto: 1, rpo: 24, rest: 1, cliente: false },
    { id: 'ad', nome: 'Identidades (diretório)', ic: '🔑', crit: 3, dep: [], rto: 2, rpo: 1, rest: 1.5, cliente: false },
    { id: 'core', nome: 'Core de voz e dados', ic: '📡', crit: 3, dep: ['rede', 'ad'], rto: 2, rpo: 4, rest: 2, cliente: true },
    { id: 'bss', nome: 'Cadastro de clientes (CRM)', ic: '🗂️', crit: 2, dep: ['rede', 'ad'], rto: 8, rpo: 1, rest: 3, cliente: true },
    { id: 'sac', nome: 'Atendimento (URA e SAC)', ic: '☎️', crit: 2, dep: ['bss', 'core'], rto: 8, rpo: 24, rest: 2, cliente: true },
    { id: 'portal', nome: 'Portal e app do cliente', ic: '📱', crit: 2, dep: ['bss'], rto: 8, rpo: 4, rest: 2, cliente: true },
    { id: 'fat', nome: 'Faturamento', ic: '🧾', crit: 2, dep: ['bss'], rto: 24, rpo: 4, rest: 5, cliente: false },
    { id: 'email', nome: 'E-mail corporativo', ic: '✉️', crit: 1, dep: ['ad'], rto: 24, rpo: 12, rest: 4, cliente: false },
    { id: 'erp', nome: 'ERP e financeiro', ic: '💼', crit: 1, dep: ['ad'], rto: 48, rpo: 24, rest: 6, cliente: false }
  ];
  var SV = {}; SERV.forEach(function (s) { SV[s.id] = s; });
  var ESTR = {
    semanal: { nome: 'Backup semanal', rpo: 168, fator: 1.2, custo: 1 },
    diario: { nome: 'Backup diário', rpo: 24, fator: 1, custo: 2 },
    horario: { nome: 'Snapshots de hora em hora', rpo: 1, fator: 1, custo: 3 },
    continuo: { nome: 'Replicação contínua', rpo: 0.25, fator: 0.2, custo: 5 }
  };
  var PRESETS = {
    atual: { eq: 2, estr: { rede: 'semanal', ad: 'diario', core: 'diario', bss: 'diario', sac: 'semanal', portal: 'diario', fat: 'semanal', email: 'diario', erp: 'semanal' }, imut: { core: 1 } },
    rec: { eq: 3, estr: { rede: 'diario', ad: 'horario', core: 'continuo', bss: 'horario', sac: 'diario', portal: 'horario', fat: 'horario', email: 'horario', erp: 'diario' }, imut: { rede: 1, ad: 1, core: 1, bss: 1, sac: 1, portal: 1, fat: 1, email: 1, erp: 1 } }
  };
  function copiaPreset(k) { var p = PRESETS[k]; return { eq: p.eq, estr: JSON.parse(JSON.stringify(p.estr)), imut: JSON.parse(JSON.stringify(p.imut)) }; }

  var est = { plano: copiaPreset('atual'), testes: { res: {}, fix: {} }, ex: null, pb: null };
  try { var s0 = JSON.parse(localStorage.getItem(STORE)); if (s0) { ['plano', 'testes', 'ex', 'pb'].forEach(function (k) { if (s0[k]) est[k] = s0[k]; }); } } catch (e) {}
  function salvar() { try { localStorage.setItem(STORE, JSON.stringify(est)); } catch (e) {} }

  /* =================== plano: cronograma por dependências =================== */
  function cronograma(pl) {
    var fim = {}, ini = {}, livres = [], feitos = 0, ord = [];
    for (var i = 0; i < pl.eq; i++) livres.push(0);
    var dur = function (s) { return s.rest * ESTR[pl.estr[s.id]].fator; };
    while (feitos < SERV.length) {
      // próximo serviço: dependências prontas, mais crítico, menor RTO
      var prontos = SERV.filter(function (s) { return !(s.id in ini) && s.dep.every(function (d) { return d in fim; }); });
      prontos.sort(function (a, b) {
        var ta = Math.max.apply(null, [0].concat(a.dep.map(function (d) { return fim[d]; }))), tb = Math.max.apply(null, [0].concat(b.dep.map(function (d) { return fim[d]; })));
        return ta - tb || b.crit - a.crit || a.rto - b.rto;
      });
      var s = prontos[0], pronto = Math.max.apply(null, [0].concat(s.dep.map(function (d) { return fim[d]; })));
      var k = 0; livres.forEach(function (t, j) { if (t < livres[k]) k = j; });
      ini[s.id] = Math.max(pronto, livres[k]); fim[s.id] = ini[s.id] + dur(s); livres[k] = fim[s.id]; feitos++; ord.push(s.id);
    }
    var itens = SERV.map(function (s) { var e = ESTR[pl.estr[s.id]]; return { id: s.id, ini: ini[s.id], fim: fim[s.id], dur: dur(s), rtoOk: fim[s.id] <= s.rto + 1e-9, rpo: e.rpo, rpoOk: e.rpo <= s.rpo, imut: !!pl.imut[s.id] }; });
    var custo = SERV.reduce(function (a, s) { return a + ESTR[pl.estr[s.id]].custo + (pl.imut[s.id] ? 1 : 0); }, 0);
    return { itens: itens, por: itens.reduce(function (o, x) { o[x.id] = x; return o; }, {}), total: Math.max.apply(null, itens.map(function (x) { return x.fim; })), custo: custo, ordem: ord.slice().sort(function (a, b) { return fim[a] - fim[b]; }) };
  }

  var plAnt = null, plAnim = 0;
  function renderPlano(animar) {
    var pl = est.plano, c = cronograma(pl);
    $('#plEq').value = pl.eq; $('#plEqV').textContent = pl.eq;
    var rto = c.itens.filter(function (x) { return x.rtoOk; }).length, rpo = c.itens.filter(function (x) { return x.rpoOk; }).length, crit = c.itens.filter(function (x) { return SV[x.id].crit === 3 && !(x.rtoOk && x.rpoOk); }).length;
    var imut = c.itens.filter(function (x) { return x.imut; }).length;
    var K = [['Dentro do RTO', rto, '/9 serviços voltam no prazo', rto === 9 ? '#34d399' : rto >= 6 ? '#fbbf24' : '#f87171'], ['Dentro do RPO', rpo, '/9 perdem só o aceitável', rpo === 9 ? '#34d399' : rpo >= 6 ? '#fbbf24' : '#f87171'],
      ['Essenciais fora da meta', crit, 'rede, identidades e core', crit ? '#f87171' : '#34d399'], ['Tudo no ar em', c.total, 'horas após o desastre', '#38bdf8'], ['Cópias imutáveis', imut, '/9 serviços protegidos de ransomware', imut >= 7 ? '#34d399' : imut >= 3 ? '#fbbf24' : '#f87171'], ['Custo relativo', c.custo, 'pontos (semanal = 1 por serviço)', '#a78bfa']];
    $('#plKpis').innerHTML = K.map(function (k, i) { return '<div class="kpi" style="--c:' + k[3] + '"><small>' + k[0] + '</small><b id="pk' + i + '">0</b><div class="det">' + k[2] + '</div></div>'; }).join('');
    K.forEach(function (k, i) { var el = $('#pk' + i); el._v = plAnt ? plAnt[i] : 0; contar(el, k[1], 600, 1); if (plAnt && plAnt[i] !== k[1]) { el.parentNode.classList.add('pulse'); } });
    plAnt = K.map(function (k) { return k[1]; });
    $('#plServ').innerHTML = SERV.map(function (s) {
      var x = c.por[s.id], e = pl.estr[s.id];
      return '<div class="srv"><div><b>' + s.ic + ' ' + esc(s.nome) + '</b><small>RTO ' + horas(s.rto) + ' <span class="tag ' + (x.rtoOk ? 'ok' : 'mau') + '">volta em ' + horas(x.fim) + '</span> · RPO ' + horas(s.rpo) + ' <span class="tag ' + (x.rpoOk ? 'ok' : 'mau') + '">perde até ' + horas(x.rpo) + '</span></small></div>' +
        '<select data-estr="' + s.id + '">' + Object.keys(ESTR).map(function (k) { return '<option value="' + k + '"' + (k === e ? ' selected' : '') + '>' + ESTR[k].nome + '</option>'; }).join('') + '</select>' +
        '<label class="imut" title="Cópia que ninguém consegue apagar nem cifrar durante o prazo de retenção"><input type="checkbox" data-imut="' + s.id + '"' + (pl.imut[s.id] ? ' checked' : '') + '>imutável</label>' +
        (e === 'continuo' && !pl.imut[s.id] ? '<div class="aviso-l">⚠ Replicação contínua sem cópia imutável replica também a criptografia do ransomware.</div>' : '') + '</div>';
    }).join('');
    gantt(c, Infinity, animar); dep(c);
    sugestao();
  }
  function gantt(c, agora, animar) {
    var ord = c.itens.slice().sort(function (a, b) { return a.ini - b.ini || a.fim - b.fim; });
    var H = Math.max(8, Math.ceil(c.total * 1.12)), X0 = 190, X1 = 880, RH = 30, Y0 = 26, W = 900, Ht = Y0 + ord.length * RH + 10;
    var x = function (h) { return X0 + Math.min(h, H) / H * (X1 - X0); }, h = '';
    var passo = H <= 12 ? 1 : H <= 24 ? 2 : H <= 48 ? 4 : 8;
    for (var t = 0; t <= H; t += passo) h += '<line x1="' + x(t) + '" x2="' + x(t) + '" y1="' + (Y0 - 6) + '" y2="' + (Ht - 8) + '" stroke="#1f2a3d"/><text x="' + x(t) + '" y="' + (Y0 - 10) + '" text-anchor="middle" font-size="11" fill="#8b93a7" font-family="Consolas,monospace">' + t + 'h</text>';
    ord.forEach(function (it, i) {
      var s = SV[it.id], y = Y0 + i * RH, feito = Math.max(0, Math.min(agora, it.fim) - it.ini), pr = Math.min(1, feito / it.dur);
      var cor = it.rtoOk ? '#34d399' : '#f87171', w = (x(it.ini + it.dur * (agora === Infinity ? 1 : pr)) - x(it.ini));
      h += '<g data-s="' + it.id + '"><text x="' + (X0 - 10) + '" y="' + (y + 18) + '" text-anchor="end" font-size="12.5" fill="#c9cfdb" font-family="Segoe UI,sans-serif">' + s.ic + ' ' + esc(s.nome) + '</text>' +
        '<rect x="' + x(it.ini) + '" y="' + (y + 6) + '" width="' + Math.max(0, x(it.fim) - x(it.ini)) + '" height="17" rx="4" fill="#1f2a3d"/>' +
        '<rect class="bar" x="' + x(it.ini) + '" y="' + (y + 6) + '" width="' + (animar ? 0 : Math.max(0, w)) + '" data-w="' + Math.max(0, w) + '" height="17" rx="4" fill="' + cor + '" fill-opacity=".85"/>' +
        (s.rto <= H ? '<line x1="' + x(s.rto) + '" x2="' + x(s.rto) + '" y1="' + (y + 2) + '" y2="' + (y + 27) + '" stroke="' + ROSA + '" stroke-width="2.5"/>' : '<text x="' + (X1 + 4) + '" y="' + (y + 19) + '" font-size="10" fill="' + ROSA + '" font-family="Consolas,monospace">RTO ' + s.rto + 'h→</text>') +
        (agora === Infinity || pr >= 1 ? '<text x="' + (x(it.fim) + 5) + '" y="' + (y + 19) + '" font-size="11" fill="#8b93a7" font-family="Consolas,monospace">' + (agora === Infinity || pr >= 1 ? fmt(it.fim) + 'h' : '') + '</text>' : '') + '</g>';
    });
    if (agora !== Infinity) h += '<line x1="' + x(agora) + '" x2="' + x(agora) + '" y1="' + (Y0 - 6) + '" y2="' + (Ht - 8) + '" stroke="#38bdf8" stroke-width="2"/>';
    var g = $('#plGantt'); g.setAttribute('viewBox', '0 0 ' + W + ' ' + Ht); g.innerHTML = h;
    if (animar && !REDUZ) requestAnimationFrame(function () { requestAnimationFrame(function () { g.querySelectorAll('.bar').forEach(function (b, i) { setTimeout(function () { b.setAttribute('width', b.getAttribute('data-w')); }, i * 70); }); }); });
  }
  $('#plGantt').addEventListener('mousemove', function (e) {
    var g = e.target.closest('[data-s]'); if (!g) return dica(e, null);
    var c = cronograma(est.plano), it = c.por[g.dataset.s], s = SV[it.id];
    dica(e, '<b>' + s.ic + ' ' + esc(s.nome) + '</b>Começa em ' + horas(it.ini) + (s.dep.length ? ' (espera ' + s.dep.map(function (d) { return SV[d].nome; }).join(' e ') + ')' : '') + ', leva ' + horas(it.dur) + ' e volta em ' + horas(it.fim) + '.<br>RTO ' + horas(s.rto) + ': ' + (it.rtoOk ? '✓ dentro do prazo' : '✗ estoura em ' + horas(it.fim - s.rto)) + '.');
  });
  $('#plGantt').addEventListener('mouseleave', function () { dica(null, null); });
  function dep(c) {
    var nivel = {}; var prof = function (id) { if (id in nivel) return nivel[id]; var s = SV[id]; nivel[id] = s.dep.length ? 1 + Math.max.apply(null, s.dep.map(prof)) : 0; return nivel[id]; };
    SERV.forEach(function (s) { prof(s.id); });
    var cols = {}; SERV.forEach(function (s) { (cols[nivel[s.id]] = cols[nivel[s.id]] || []).push(s.id); });
    var pos = {}, NW = 140, NH = 34, nc = Object.keys(cols).length;
    Object.keys(cols).forEach(function (k) { var l = cols[k]; l.forEach(function (id, i) { pos[id] = { x: 10 + k * ((520 - NW - 20) / Math.max(1, nc - 1)), y: 20 + (i + 0.5) * (300 / l.length) - NH / 2 }; }); });
    var h = '<defs><marker id="ponta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#5b6478"/></marker></defs>';
    SERV.forEach(function (s) { s.dep.forEach(function (d) { var a = pos[d], b = pos[s.id], x1 = a.x + NW, y1 = a.y + NH / 2, x2 = b.x, y2 = b.y + NH / 2, mx = (x1 + x2) / 2; h += '<path class="ar" data-de="' + d + '" data-para="' + s.id + '" d="M' + x1 + ' ' + y1 + ' C' + mx + ' ' + y1 + ' ' + mx + ' ' + y2 + ' ' + (x2 - 2) + ' ' + y2 + '" fill="none" stroke="#3a465d" stroke-width="1.6" marker-end="url(#ponta)"/>'; }); });
    SERV.forEach(function (s) { var p = pos[s.id], it = c.por[s.id]; h += '<g class="no" data-s="' + s.id + '"><rect x="' + p.x + '" y="' + p.y + '" width="' + NW + '" height="' + NH + '" rx="8" fill="#0f1624" stroke="' + (it.rtoOk ? '#2c6e57' : '#7f3a3a') + '" stroke-width="1.5"/><text x="' + (p.x + 8) + '" y="' + (p.y + 21) + '" font-size="11.5" fill="#e6e9ef" font-family="Segoe UI,sans-serif">' + s.ic + ' ' + esc(s.nome.length > 19 ? s.nome.slice(0, 18) + '…' : s.nome) + '</text></g>'; });
    $('#plDep').innerHTML = h;
  }
  $('#plDep').addEventListener('mouseover', function (e) {
    var g = e.target.closest('.no'), svg = $('#plDep');
    svg.querySelectorAll('.foco').forEach(function (x) { x.classList.remove('foco'); });
    if (!g) { svg.classList.remove('focando'); return; }
    var vistos = {}, sobe = function (id) { if (vistos[id]) return; vistos[id] = 1; SV[id].dep.forEach(function (d) { var a = svg.querySelector('.ar[data-de="' + d + '"][data-para="' + id + '"]'); if (a) a.classList.add('foco'); sobe(d); }); };
    sobe(g.dataset.s); Object.keys(vistos).forEach(function (id) { var n = svg.querySelector('.no[data-s="' + id + '"]'); if (n) n.classList.add('foco'); });
    svg.classList.add('focando');
  });
  $('#plDep').addEventListener('mouseleave', function () { var svg = $('#plDep'); svg.classList.remove('focando'); svg.querySelectorAll('.foco').forEach(function (x) { x.classList.remove('foco'); }); });
  $('#plano').addEventListener('change', function (e) {
    var t = e.target, pl = est.plano;
    if (t.dataset.estr) pl.estr[t.dataset.estr] = t.value; else if (t.dataset.imut) { if (t.checked) pl.imut[t.dataset.imut] = 1; else delete pl.imut[t.dataset.imut]; } else return;
    salvar(); renderPlano(false); renderTestes();
  });
  $('#plEq').addEventListener('input', function () { est.plano.eq = +this.value; salvar(); renderPlano(false); });
  $$('[data-preset]').forEach(function (b) { b.addEventListener('click', function () { est.plano = copiaPreset(b.dataset.preset); salvar(); renderPlano(true); renderTestes(); toast(b.dataset.preset === 'rec' ? '✨ Plano recomendado' : '↺ Estado atual', b.dataset.preset === 'rec' ? 'Replicação no core, snapshots nos sistemas de cliente e cópias imutáveis em tudo.' : 'Backups como estão hoje na operadora fictícia.', ROSA, 3000); }); });
  $('#plSimular').addEventListener('click', function () {
    cancelAnimationFrame(plAnim); var c = cronograma(est.plano), t0 = performance.now(), dur = REDUZ ? 1 : 5000, voltou = {};
    (function q(t) {
      var h = Math.min(c.total, (t - t0) / dur * c.total);
      gantt(c, h, false); $('#plRelogio').textContent = 'T+' + fmt(h) + 'h';
      c.itens.forEach(function (it) { if (it.fim <= h && !voltou[it.id]) { voltou[it.id] = 1; if (SV[it.id].crit === 3 || !it.rtoOk) toast((it.rtoOk ? '✅ ' : '⏰ ') + SV[it.id].nome + ' voltou', 'T+' + fmt(it.fim) + 'h · RTO ' + SV[it.id].rto + 'h' + (it.rtoOk ? '' : ': fora do prazo'), it.rtoOk ? '#34d399' : '#f87171', 2600); } });
      if (h < c.total) plAnim = requestAnimationFrame(q); else { gantt(c, Infinity, false); $('#plRelogio').textContent = 'T+' + fmt(c.total) + 'h'; }
    })(t0);
  });

  /* =================== testes de restauração =================== */
  var DEFEITOS = {
    'fat:sec': ['A cópia do faturamento está corrompida: o arquivo não confere com o checksum.', 'Refazer a cópia e validar o checksum'],
    'erp:local': ['A chave de criptografia do backup do ERP não está no cofre: sem ela, nada restaura.', 'Guardar a chave no cofre de senhas'],
    'email:sec': ['Faltam 214 caixas de correio: o job não inclui as caixas criadas este ano.', 'Incluir as caixas novas no job'],
    'portal:imut': ['A retenção da cópia imutável é de 1 dia: um ransomware dormente sobrevive a ela.', 'Aumentar a retenção para 30 dias'],
    'bss:local': ['O snapshot restaura, mas o banco sobe sem o log de transações: perde as últimas vendas.', 'Incluir o log de transações no snapshot']
  };
  function copias() {
    var l = [];
    SERV.forEach(function (s) {
      l.push({ k: s.id + ':local', s: s.id, nome: 'Snapshot local' }, { k: s.id + ':sec', s: s.id, nome: 'Cópia no site secundário' });
      if (est.plano.imut[s.id]) l.push({ k: s.id + ':imut', s: s.id, nome: 'Cópia imutável fora do site' });
    });
    return l;
  }
  function resultadoTeste(cp) {
    var c = cronograma(est.plano), it = c.por[cp.s], s = SV[cp.s], d = DEFEITOS[cp.k];
    if (d && !est.testes.fix[cp.k]) return { ok: false, motivo: d[0], corrige: d[1] };
    if (it.dur > s.rto) return { ok: false, motivo: 'Restaura, mas leva ' + horas(it.dur) + ', acima do RTO de ' + horas(s.rto) + '.', plano: true };
    return { ok: true, motivo: 'Restaurou em ' + horas(it.dur) + ' e os dados conferem.' };
  }
  function regra321(id) { return !!est.plano.imut[id]; }
  function renderTestes() {
    var cps = copias(), R = est.testes.res, testadas = cps.filter(function (c) { return R[c.k]; }), ok = testadas.filter(function (c) { return R[c.k].ok; }).length;
    var abertas = testadas.filter(function (c) { return !R[c.k].ok; }).length, r321 = SERV.filter(function (s) { return regra321(s.id); }).length;
    var taxa = testadas.length ? Math.round(ok / testadas.length * 100) : 0;
    var K = [['Cópias testadas', testadas.length + '/' + cps.length, 'nos últimos testes', '#38bdf8'], ['Restauraram', taxa + '%', 'das cópias testadas', taxa >= 90 ? '#34d399' : taxa >= 70 ? '#fbbf24' : '#f87171'], ['Falhas abertas', abertas, 'precisam de correção', abertas ? '#f87171' : '#34d399'], ['Regra 3-2-1', r321 + '/9', '3 cópias, 2 mídias, 1 fora e imutável', r321 === 9 ? '#34d399' : r321 >= 5 ? '#fbbf24' : '#f87171']];
    $('#tsKpis').innerHTML = K.map(function (k) { return '<div class="kpi" style="--c:' + k[3] + '"><small>' + k[0] + '</small><b>' + k[1] + '</b><div class="det">' + k[2] + '</div></div>'; }).join('');
    $('#tsKpis').style.gridTemplateColumns = 'repeat(4, minmax(0, 1fr))';
    $('#tsLista').innerHTML = SERV.map(function (s) {
      return '<div class="ts-srv"><h4>' + s.ic + ' ' + esc(s.nome) + ' <span class="tag ' + (regra321(s.id) ? 'ok' : 'meio') + '">' + (regra321(s.id) ? '3-2-1 ✓' : '3-2-1: falta cópia imutável fora do site') + '</span></h4>' +
        cps.filter(function (c) { return c.s === s.id; }).map(function (c) {
          var r = R[c.k];
          return '<div class="copia" data-k="' + c.k + '"><span>' + c.nome + '</span><div class="pb"><i style="width:' + (r ? '100%' : '0') + ';background:' + (r ? (r.ok ? 'var(--ok)' : 'var(--bad)') : 'var(--accent)') + '"></i></div>' +
            '<span class="acoes">' + (r ? '<span class="st ' + (r.ok ? 'ok' : 'mau') + '">' + (r.ok ? '✓ ' : '✗ ') + esc(r.motivo) + '</span>' : '<span class="st">não testada</span>') +
            (r && !r.ok && r.corrige ? '<button class="btn small" data-fix="' + c.k + '">🔧 ' + esc(r.corrige) + '</button>' : '') + (r && !r.ok && r.plano ? '<button class="btn small" data-irplano="1">Ajustar no plano →</button>' : '') +
            '<button class="btn small ghost" data-testar="' + c.k + '">▶ Testar</button></span></div>';
        }).join('') + '</div>';
    }).join('');
    $('#contTes').textContent = abertas; $('#contTes').hidden = !abertas;
    sugestao();
  }
  function testar(k, depois) {
    var linha = $('.copia[data-k="' + k + '"]'), cp = copias().filter(function (c) { return c.k === k; })[0]; if (!linha || !cp) { if (depois) depois(); return; }
    var bar = linha.querySelector('.pb i'), st = linha.querySelector('.st'), dur = REDUZ ? 0 : Math.max(500, Math.min(2200, cronograma(est.plano).por[cp.s].dur * 300));
    bar.style.transition = 'none'; bar.style.width = '0'; bar.style.background = 'var(--accent)'; st.className = 'st'; st.textContent = 'restaurando no ambiente de teste…';
    requestAnimationFrame(function () { bar.style.transition = 'width ' + dur + 'ms linear'; bar.style.width = '100%'; });
    setTimeout(function () {
      var r = resultadoTeste(cp); r.quando = new Date().toISOString(); est.testes.res[k] = r; salvar();
      if (!r.ok) toast('✗ Falhou: ' + SV[cp.s].nome, esc(r.motivo), '#f87171', 3500);
      renderTestes(); var l2 = $('.copia[data-k="' + k + '"]'); if (l2 && !r.ok) l2.classList.add('falhou');
      if (depois) depois();
    }, dur + 60);
  }
  $('#tsLista').addEventListener('click', function (e) {
    var t = e.target.closest('[data-testar]'); if (t) { testar(t.dataset.testar); return; }
    var f = e.target.closest('[data-fix]'); if (f) { est.testes.fix[f.dataset.fix] = 1; delete est.testes.res[f.dataset.fix]; salvar(); renderTestes(); toast('🔧 Corrigido', 'Teste de novo para confirmar.', '#38bdf8', 2500); return; }
    if (e.target.closest('[data-irplano]')) abrirAba('plano');
  });
  $('#tsTodos').addEventListener('click', function () {
    var fila = copias().map(function (c) { return c.k; }), ativos = 0, b = this; b.disabled = true;
    var proximo = function () {
      if (!fila.length) { if (!ativos) { b.disabled = false; var R = est.testes.res, l = copias(), ok = l.filter(function (c) { return R[c.k] && R[c.k].ok; }).length; toast('🏁 Testes concluídos', ok + ' de ' + l.length + ' cópias restauraram.', ok === l.length ? '#34d399' : '#fbbf24'); } return; }
      ativos++; testar(fila.shift(), function () { ativos--; proximo(); });
    };
    proximo(); proximo(); proximo();
  });
  $('#tsZerar').addEventListener('click', function () { est.testes = { res: {}, fix: {} }; salvar(); renderTestes(); });

  /* =================== exercício de crise =================== */
  function hd(min) { var d = Math.floor(min / 1440), m = min % 1440; return ['Sáb', 'Dom', 'Seg', 'Ter'][d] + ' ' + pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function planoOk() { return ['core', 'bss', 'fat'].every(function (id) { return est.plano.imut[id]; }); }
  function restauroH() { var c = cronograma(est.plano); return Math.max.apply(null, SERV.filter(function (s) { return s.cliente; }).map(function (s) { return c.por[s.id].fim; })); }
  function rpoDados() { return Math.max(ESTR[est.plano.estr.bss].rpo, ESTR[est.plano.estr.fat].rpo); }
  var ETAPAS = [
    { min: 192, titulo: 'O EDR dispara', sit: 'O antivírus corporativo (EDR) detecta criptografia em massa no servidor de arquivos e no faturamento. Arquivos ganham a extensão .lock2 a cada segundo. O plantonista liga para você.', passivo: 2, ops: [
      { t: 'Isolar os segmentos afetados agora', d: 'Cortar a rede corporativa do resto, mantendo o core de telecom no ar.', ef: function (s) { s.contam = 25; s.custo += 0.5; }, r: ['bom', 'A criptografia parou nos servidores internos', 'O core de voz e dados segue no ar, isolado. Clientes não perceberam nada.'] },
      { t: 'Desligar tudo, inclusive o core de telecom', d: 'Para o ransomware na hora, mas derruba o serviço dos clientes.', ef: function (s) { s.contam = 10; s.desligado = true; s.fora += 6; s.clientes += 1800; s.anatel = true; s.custo += 2; }, r: ['meio', 'O ransomware parou, e o serviço também', '1,8 milhão de clientes ficaram sem linha por 6 horas: um incidente relevante para a Anatel.'] },
      { t: 'Esperar o turno da manhã para confirmar', d: 'Pode ser alarme falso. Melhor não acordar ninguém.', ef: function (s) { s.contam = 75; s.anatel = true; s.fora += 10; s.clientes += 1200; s.custo += 4; }, r: ['mau', 'Em 5 horas o ransomware chegou ao core', 'A maior parte dos sistemas está cifrada e 1,2 milhão de clientes estão sem serviço.'] }] },
    { min: 220, titulo: 'Quem você aciona?', sit: 'Está confirmado: é um ransomware. A equipe de TI do plantão é pequena e o dia ainda não começou.', passivo: 2, ops: [
      { t: 'Ativar o comitê de crise', d: 'TI, segurança, jurídico, encarregado de dados, comunicação e rede, com um líder e horários de reunião.', ef: function (s) { s.comite = true; }, r: ['bom', 'Comitê ativo às 04:00', 'Cada área sabe o que fazer e o jurídico já começa a avaliar as comunicações obrigatórias.'] },
      { t: 'Deixar só a TI resolver', d: 'Evita alarde. Os outros ficam sabendo na segunda.', ef: function (s) { s.fora += 2; }, r: ['meio', 'A TI trabalha sozinha', 'Sem jurídico e comunicação, as decisões regulatórias vão ficar para depois.'] },
      { t: 'Abrir chamado no fornecedor do antivírus e aguardar', d: 'O fornecedor deve saber resolver.', ef: function (s) { s.fora += 4; if (s.contam < 70) s.contam += 10; }, r: ['mau', 'Três horas esperando retorno', 'Enquanto isso, mais máquinas foram cifradas.'] }] },
    { min: 300, titulo: 'A nota de resgate', sit: 'Aparece em todas as telas: "Seus dados foram cifrados e copiados. Pague 50 BTC (cerca de R$ 25 milhões) em 72 horas ou publicaremos os dados dos seus clientes."', passivo: 1, ops: [
      { t: 'Não pagar, preservar evidências e acionar as autoridades', d: 'Guardar a nota, a memória das máquinas e os logs; registrar boletim de ocorrência.', ef: function (s) { }, r: ['bom', 'Evidências preservadas', 'A perícia terá o que precisa e a empresa não financia o crime.'] },
      { t: 'Negociar para ganhar tempo, sem pagar', d: 'Responder ao atacante pedindo prova e prazo.', ef: function (s) { s.custo += 0.2; }, r: ['meio', 'O atacante mandou uma amostra dos dados', 'Ganhou algumas horas, mas a decisão de não pagar continua pendente.'] },
      { t: 'Pagar o resgate', d: 'Resolver logo e evitar o vazamento.', ef: function (s) { s.pago = true; s.custo += 25; s.reput -= 10; }, r: ['mau', 'R$ 25 milhões pagos', 'Não há garantia de que os dados não vazem nem de que o decriptador funcione. E a empresa vira alvo de novos ataques.'] }] },
    { min: 450, titulo: 'De onde restaurar?', sit: function (s) { return 'O atacante tentou apagar os backups antes de cifrar. A equipe confirma o que sobrou.' + (planoOk() ? ' As cópias imutáveis do core, do cadastro e do faturamento estão intactas.' : ' Seu plano não tem cópias imutáveis do core, do cadastro e do faturamento: elas foram apagadas.'); }, passivo: 1, ops: [
      { t: 'Restaurar das cópias imutáveis, na ordem do plano', d: function () { return planoOk() ? 'Perde até ' + horas(rpoDados()) + ' de dados e leva cerca de ' + horas(restauroH()) + ', pelo seu plano.' : 'Indisponível: configure cópias imutáveis para core, cadastro e faturamento na aba Plano de recuperação.'; }, ok: planoOk, ef: function (s) { s.perdidos = rpoDados(); s.fora += restauroH(); s.restaurando = true; }, r: ['bom', 'Restauração limpa em andamento', 'As cópias imutáveis não foram tocadas pelo atacante.'] },
      { t: 'Restaurar o snapshot de 1 hora atrás, sem verificar', d: 'É a cópia mais recente que sobrou na rede.', ef: function (s) { s.perdidos = 72; s.reinfec = true; s.fora += restauroH() * 2 + 48; s.custo += 8; s.reput -= 15; s.restaurando = true; }, r: ['mau', 'Reinfecção', 'O snapshot já tinha o ransomware dormente. Os sistemas restaurados foram cifrados de novo e a equipe recomeçou da cópia de três dias atrás.'] },
      { t: 'Reconstruir do zero a partir da última cópia em fita', d: 'Lento, mas seguro.', ef: function (s) { s.perdidos = 168; s.fora += 40; s.custo += 6; s.restaurando = true; }, r: ['meio', 'Reconstrução manual', 'Seguro, mas a fita é de uma semana atrás e reconstruir leva dois dias.'] },
      { t: 'Usar o decriptador enviado pelo atacante', d: 'Só existe porque o resgate foi pago.', ok: function (s) { return s.pago; }, so: function (s) { return s.pago; }, ef: function (s) { s.fora += 60; s.perdidos = 48; s.custo += 1; s.restaurando = true; }, r: ['meio', 'O decriptador é lento e falha', 'Decifra 1 GB por hora e corrompe parte dos arquivos: dois dias de dados perdidos mesmo assim.'] }] },
    { min: 600, titulo: 'Dados de clientes vazaram', sit: function (s) { return 'Os logs mostram que 2 GB do cadastro de clientes saíram antes da criptografia: nome, CPF, endereço e telefone de cerca de 340 mil pessoas.' + (s.anatel ? ' E o serviço de telecom foi afetado.' : ''); }, passivo: 1, ops: [
      { t: function (s) { return 'Avaliar o risco e comunicar a ANPD e os titulares no prazo' + (s.anatel ? ', e a Anatel' : ''); }, d: 'Até 3 dias úteis (Res. CD/ANPD 15/2024). Comunica o que já se sabe e complementa depois.', ef: function (s) { s.anpd = 'ok'; if (s.anatel) s.anatelCom = true; s.reput -= 5; }, r: ['bom', 'Comunicação no prazo', function (s) { return s.comite ? 'O comitê já tinha o rascunho pronto.' : 'Sem comitê, o jurídico soube só agora: deu tempo, mas no limite.'; }] },
      { t: 'Esperar a perícia completa antes de comunicar', d: 'Comunicar só com todos os números fechados.', ef: function (s) { s.anpd = 'atraso'; s.reput -= 15; }, r: ['mau', 'Prazo estourado', 'A perícia levou 9 dias. A comunicação foi feita fora do prazo.'] },
      { t: 'Não comunicar: não há prova de uso dos dados', d: 'Evitar exposição.', ef: function (s) { s.anpd = 'nao'; s.reput -= 30; s.custo += 5; }, r: ['mau', 'Os dados apareceram num fórum', 'Os titulares souberam pela imprensa. A falta de comunicação agrava o risco de sanção.'] }] },
    { min: 720, titulo: 'A imprensa liga', sit: 'Clientes reclamam nas redes sociais e um jornal pede posicionamento até as 14:00.', passivo: 1, ops: [
      { t: 'Publicar nota transparente', d: 'O que aconteceu, o que se sabe, o que está sendo feito e um canal de atendimento.', ef: function (s) { s.reput = Math.min(100, s.reput + 10); s.imprensa = 'nota'; }, r: ['bom', 'A nota acalmou as redes', 'Os clientes sabem onde buscar informação e a imprensa cita a empresa como fonte.'] },
      { t: '"Sem comentários"', d: 'Esperar o fim da crise para falar.', ef: function (s) { s.reput -= 10; s.imprensa = 'silencio'; }, r: ['meio', 'O silêncio virou a notícia', 'A matéria saiu com a versão dos clientes irritados.'] },
      { t: 'Dizer que é uma "instabilidade técnica"', d: 'Não confirmar o ataque.', ef: function (s) { s.reput -= 25; s.imprensa = 'negou'; }, r: ['mau', 'A versão caiu em horas', 'O próprio atacante publicou a amostra dos dados. A confiança despencou.'] }] },
    { min: 960, titulo: 'Em que ordem os sistemas voltam?', sit: 'A equipe está pronta para religar os serviços restaurados.', passivo: 2, ops: [
      { t: 'Seguir o plano por dependências', d: 'Rede e identidades, depois core e cadastro, depois atendimento, portal e faturamento.', ef: function (s) { s.ordem = 'plano'; }, r: ['bom', 'Tudo voltou na ordem', 'Cada sistema encontrou o que precisava já funcionando.'] },
      { t: 'Faturamento primeiro: é a receita', d: 'O resto pode esperar.', ef: function (s) { s.fora += 6; s.ordem = 'fat'; }, r: ['meio', 'O faturamento subiu e travou', 'Sem identidades e cadastro, ele não funcionou. Atendimento e portal esperaram à toa.'] },
      { t: 'Religar tudo ao mesmo tempo', d: 'Mais rápido, em teoria.', ef: function (s) { s.fora += 10; s.ordem = 'tudo'; }, r: ['mau', 'Efeito cascata', 'Serviços subiram sem suas dependências, caíram e precisaram ser religados um a um.'] }] },
    { min: 3420, titulo: 'Segunda-feira, 09:00', sit: 'Os serviços estão no ar. A diretoria quer "virar a página".', passivo: 1, ops: [
      { t: 'Fazer a reunião de lições aprendidas', d: 'Causa raiz, o que funcionou, o que mudar no plano e nos playbooks.', ef: function (s) { s.licoes = true; s.reput = Math.min(100, s.reput + 5); }, r: ['bom', 'Plano atualizado', 'A porta de entrada (uma VPN sem MFA) foi fechada e o plano ganhou as lições da crise.'] },
      { t: 'Voltar à rotina', d: 'A crise passou.', ef: function (s) { }, r: ['mau', 'A porta de entrada continua aberta', 'Sem análise, a mesma falha pode ser usada de novo.'] }] }
  ];
  function inicial() { return { contam: 0, fora: 0, perdidos: 0, clientes: 0, reput: 80, custo: 0, anpd: null, anatel: false, anatelCom: false, pago: false, comite: false, desligado: false, restaurando: false, reinfec: false, imprensa: null, ordem: null, licoes: false }; }
  function val(v, s) { return typeof v === 'function' ? v(s) : v; }
  function opcoes(i, s) { return ETAPAS[i].ops.map(function (o, k) { return { o: o, k: k, visivel: !o.so || o.so(s), ok: !o.ok || o.ok(s) }; }).filter(function (x) { return x.visivel; }); }
  function nota(s) {
    var s1 = Math.max(0, 1 - s.fora / 96), s2 = Math.max(0, 1 - s.perdidos / 168), s3 = Math.max(0, s.reput) / 100, s4 = { ok: 1, atraso: 0.4, nao: 0 }[s.anpd] || 0, s5 = Math.max(0, 1 - s.custo / 30);
    if (s.anatel && !s.anatelCom) s4 = Math.max(0, s4 - 0.3);
    return Math.max(0, Math.min(100, Math.round(100 * (0.3 * s1 + 0.15 * s2 + 0.2 * s3 + 0.2 * s4 + 0.15 * s5)) - (s.licoes ? 0 : 5)));
  }
  function rodar(esc) { var s = inicial(); esc.forEach(function (k, i) { ETAPAS[i].ops[k].ef(s); }); return s; }
  function caminhos() {
    var melhor = null, n = ETAPAS.length;
    (function busca(i, s, esc) {
      if (i === n) { var v = nota(s); if (!melhor || v > melhor.nota) melhor = { nota: v, esc: esc.slice(), s: s }; return; }
      opcoes(i, s).forEach(function (x) { if (!x.ok) return; var s2 = JSON.parse(JSON.stringify(s)); ETAPAS[i].ops[x.k].ef(s2); esc.push(x.k); busca(i + 1, s2, esc); esc.pop(); });
    })(0, inicial(), []);
    var passivo = rodar(ETAPAS.map(function (e) { return e.passivo; }));
    return { melhor: melhor, passivo: { nota: nota(passivo), s: passivo } };
  }
  var EX = null;
  function exIniciar() { EX = { i: 0, s: inicial(), esc: [], min: 192, feed: [], escolhido: false }; exRender(true); feedAdd('Sáb 03:12', 'Alerta do EDR: criptografia em massa', '#f87171'); }
  function feedAdd(h, txt, cor) { EX.feed.unshift([h, txt, cor]); $('#exFeed').innerHTML = EX.feed.map(function (f) { return '<div style="--c:' + (f[2] || 'var(--border)') + '"><b>' + f[0] + '</b>' + f[1] + '</div>'; }).join(''); }
  var ORD_CIF = ['fat', 'erp', 'email', 'bss', 'portal', 'sac', 'ad', 'rede', 'core'];
  function estadoTiles(s) {
    var n = Math.round(s.contam / 100 * 9), cif = ORD_CIF.slice(0, n).filter(function (id) { return id !== 'core' || s.contam >= 70; }), m = {};
    SERV.forEach(function (x) { m[x.id] = cif.indexOf(x.id) >= 0 ? (s.restaurando ? 'restaurando' : 'cifrado') : s.desligado && !s.ordem ? 'desligado' : 'ok'; });
    if (s.ordem) SERV.forEach(function (x) { m[x.id] = 'ok'; });
    return m;
  }
  var NOME_T = { ok: 'no ar', cifrado: 'cifrado', restaurando: 'restaurando', desligado: 'desligado' }, PLURAL = { cifrado: 'cifrados', desligado: 'desligados' };
  function exKpis(anim) {
    var s = EX.s, K = [['Serviço fora do ar', s.fora, 'horas acumuladas', s.fora > 24 ? '#f87171' : s.fora ? '#fbbf24' : '#34d399', 1], ['Dados perdidos', s.perdidos, 'horas de dados', s.perdidos > 24 ? '#f87171' : s.perdidos ? '#fbbf24' : '#34d399', 0],
      ['Clientes afetados', s.clientes, 'mil', s.clientes ? '#f87171' : '#34d399', 0], ['Sistemas cifrados', s.contam, '%', s.contam > 50 ? '#f87171' : s.contam ? '#fbbf24' : '#34d399', 0], ['Reputação', Math.max(0, s.reput), 'de 100', s.reput >= 70 ? '#34d399' : s.reput >= 45 ? '#fbbf24' : '#f87171', 0], ['Custo', s.custo, 'R$ milhões', s.custo > 10 ? '#f87171' : s.custo > 2 ? '#fbbf24' : '#34d399', 1]];
    if (!$('#ek0')) $('#exKpis').innerHTML = K.map(function (k, i) { return '<div class="kpi" id="ekc' + i + '" style="--c:' + k[3] + '"><small>' + k[0] + '</small><b id="ek' + i + '">0</b><div class="det">' + k[2] + '</div></div>'; }).join('');
    K.forEach(function (k, i) { var el = $('#ek' + i), box = $('#ekc' + i); box.style.setProperty('--c', k[3]); if (el._v !== k[1] && anim) { box.classList.remove('pulse'); void box.offsetWidth; box.classList.add('pulse'); } contar(el, k[1], 800, k[4]); });
    var t = estadoTiles(s);
    $('#exTiles').innerHTML = SERV.map(function (x) { return '<div class="tile ' + t[x.id] + '" title="' + esc(x.nome) + ': ' + NOME_T[t[x.id]] + '"><span class="em">' + x.ic + '</span>' + esc(x.nome) + '</div>'; }).join('');
    $('#exLeg').textContent = Object.keys(NOME_T).map(function (k) { var n = SERV.filter(function (x) { return t[x.id] === k; }).length; return n ? n + ' ' + (n > 1 && PLURAL[k] || NOME_T[k]) : ''; }).filter(Boolean).join(' · ');
    var sel = [];
    sel.push(s.anpd === 'ok' ? ['ok', 'ANPD: no prazo'] : s.anpd === 'atraso' ? ['mau', 'ANPD: fora do prazo'] : s.anpd === 'nao' ? ['mau', 'ANPD: não comunicada'] : ['', 'ANPD: pendente']);
    sel.push(!s.anatel ? ['', 'Anatel: sem impacto em telecom'] : s.anatelCom ? ['ok', 'Anatel: comunicada'] : ['meio', 'Anatel: incidente relevante']);
    sel.push(s.pago ? ['mau', 'Resgate pago'] : ['ok', 'Resgate não pago']);
    if (s.comite) sel.push(['ok', 'Comitê de crise ativo']);
    if (s.reinfec) sel.push(['mau', 'Reinfecção']);
    $('#exSelos').innerHTML = sel.map(function (x) { return '<span class="selo ' + x[0] + '">' + x[1] + '</span>'; }).join('');
  }
  function exRender(anim) {
    var i = EX.i, s = EX.s, e = ETAPAS[i];
    $('#exRelogio').textContent = hd(EX.min);
    exKpis(anim);
    if (!e) return;
    $('#exPalco').innerHTML = '<div class="prog">' + ETAPAS.map(function (x, k) { return '<i class="' + (k < i ? 'feita' : k === i ? 'atual' : '') + '"></i>'; }).join('') + '</div>' +
      '<div class="etapa">Decisão ' + (i + 1) + ' de ' + ETAPAS.length + ' · ' + hd(e.min) + '</div><h2>' + esc(e.titulo) + '</h2><p class="sit">' + esc(val(e.sit, s)) + '</p>' +
      opcoes(i, s).map(function (x, n) { return '<button class="opcao" data-op="' + x.k + '"' + (x.ok ? '' : ' disabled') + ' style="animation-delay:' + n * 80 + 'ms">' + esc(val(x.o.t, s)) + '<small>' + esc(val(x.o.d, s)) + '</small></button>'; }).join('') + '<div id="exCons"></div>';
  }
  $('#exPalco').addEventListener('click', function (e) {
    var b = e.target.closest('.opcao'); if (b && !b.disabled && !EX.escolhido) { escolher(+b.dataset.op, b); return; }
    if (e.target.id === 'exProx') avancar();
  });
  function escolher(k, b) {
    var i = EX.i, o = ETAPAS[i].ops[k], antes = JSON.parse(JSON.stringify(EX.s));
    EX.escolhido = true; EX.esc.push(k); o.ef(EX.s);
    $$('.opcao').forEach(function (x) { x.disabled = true; }); b.classList.add('escolhida'); b.disabled = false;
    var cor = { bom: '#34d399', meio: '#fbbf24', mau: '#f87171' }[o.r[0]], s = EX.s, dif = [];
    var d = function (rot, a, z, un, ruimSobe) { if (a !== z) { var sob = z > a; dif.push('<span style="color:' + ((sob === ruimSobe) ? 'var(--bad)' : 'var(--ok)') + '">' + rot + ' ' + (sob ? '+' : '') + fmt(z - a) + un + '</span>'); } };
    d('fora do ar', antes.fora, s.fora, 'h', true); d('dados perdidos', antes.perdidos, s.perdidos, 'h', true); d('clientes', antes.clientes, s.clientes, ' mil', true); d('cifrados', antes.contam, s.contam, '%', true); d('reputação', antes.reput, s.reput, '', false); d('custo', antes.custo, s.custo, ' mi', true);
    $('#exCons').innerHTML = '<div class="consequencia" style="--c:' + cor + '"><h4>' + esc(o.r[1]) + '</h4><p>' + esc(val(o.r[2], s)) + '</p>' + (dif.length ? '<div class="dif">' + dif.join('') + '</div>' : '') + '</div>' +
      '<button class="btn primary" id="exProx" style="margin-top:12px">' + (i < ETAPAS.length - 1 ? 'Próximo evento →' : 'Ver o resultado →') + '</button>';
    feedAdd(hd(ETAPAS[i].min), (o.r[0] === 'bom' ? '✅ ' : o.r[0] === 'meio' ? '⚠️ ' : '❌ ') + esc(val(o.t, s)), cor);
    exKpis(true);
    if (o.r[0] === 'mau') toast('❌ ' + o.r[1], esc(val(o.r[2], s)), '#f87171', 4000);
  }
  function avancar() {
    EX.escolhido = false; var de = EX.min; EX.i++;
    if (EX.i >= ETAPAS.length) { exFim(); return; }
    var para = ETAPAS[EX.i].min, t0 = performance.now(), dur = REDUZ ? 0 : 1100, rel = $('#exRelogio');
    rel.classList.add('anda'); $('#exPalco').style.opacity = '.4';
    (function q(t) { var p = dur ? Math.min(1, (t - t0) / dur) : 1; EX.min = Math.round(de + (para - de) * p); rel.textContent = hd(EX.min); if (p < 1) requestAnimationFrame(q); else { rel.classList.remove('anda'); $('#exPalco').style.opacity = ''; exRender(true); if (EX.i === 6 && EX.s.restaurando) animarVolta(); } })(t0);
    if (EX.i === 3) feedAdd(hd(para), 'Atacante tentou apagar os backups', '#f87171');
    if (EX.i === 4) feedAdd(hd(para), 'Perícia: 2 GB do cadastro foram copiados', '#f87171');
  }
  function animarVolta() { }
  function exFim() {
    var s = EX.s, v = nota(s), c = caminhos(), pr = $('#exPlacar');
    // religar os serviços na ordem do plano, com animação
    var ord = cronograma(est.plano).ordem; EX.s.ordem = EX.s.ordem || 'plano';
    ord.forEach(function (id, i) { setTimeout(function () { var t = $$('#exTiles .tile')[SERV.indexOf(SV[id])]; if (t) { t.className = 'tile ok volta'; } }, REDUZ ? 0 : i * 180); });
    $('#exPalco').innerHTML = '<div class="prog">' + ETAPAS.map(function () { return '<i class="feita"></i>'; }).join('') + '</div><div class="etapa">Crise encerrada</div><h2>Todos os serviços de volta</h2><p class="sit">Veja abaixo como foi a sua condução comparada com não reagir e com o melhor caminho possível com o seu plano de recuperação atual.</p><button class="btn" id="exDeNovo">↺ Conduzir de novo</button>';
    $('#exDeNovo').addEventListener('click', function () { pr.hidden = true; exIniciar(); });
    var med = v >= 80 ? ['🥇', 'Crise bem conduzida', '#34d399'] : v >= 60 ? ['🥈', 'Boa condução, com perdas', '#38bdf8'] : v >= 40 ? ['🥉', 'Recuperou, mas caro', '#fbbf24'] : ['⚠️', 'A crise conduziu você', '#f87171'];
    var linha = function (rot, voce, pass, mel, un, cor) { var mx = Math.max(voce, pass, mel, 1); return '<div class="comp"><span>' + rot + '</span><div><div class="trilho"><i data-w="' + (voce / mx * 100) + '%" style="background:' + cor + '"></i></div><div class="trilho"><i data-w="' + (mel / mx * 100) + '%" style="background:#34d399;opacity:.55"></i></div><div class="trilho"><i data-w="' + (pass / mx * 100) + '%" style="background:#5b6478"></i></div></div><b>' + fmt(voce) + un + '<br><span class="mut">' + fmt(mel) + ' · ' + fmt(pass) + '</span></b></div>'; };
    pr.hidden = false; pr.style.setProperty('--c', med[2]);
    pr.innerHTML = '<div class="medalha">' + med[0] + '</div><div><h3>' + med[1] + ' · ' + v + ' pontos</h3><p class="mut" style="margin:0 0 10px">Melhor caminho possível com o seu plano: <b style="color:var(--text)">' + c.melhor.nota + '</b> · sem reagir: <b style="color:var(--text)">' + c.passivo.nota + '</b>.' + (planoOk() ? '' : ' Com cópias imutáveis no plano, o melhor caminho subiria: experimente o plano recomendado.') + (s.pago ? ' Pagar o resgate nunca está no melhor caminho.' : '') + '</p>' +
      linha('Horas sem serviço', s.fora, c.passivo.s.fora, c.melhor.s.fora, 'h', '#f472b6') + linha('Dados perdidos', s.perdidos, c.passivo.s.perdidos, c.melhor.s.perdidos, 'h', '#f472b6') + linha('Custo (R$ mi)', s.custo, c.passivo.s.custo, c.melhor.s.custo, '', '#f472b6') + linha('Reputação', Math.max(0, s.reput), Math.max(0, c.passivo.s.reput), c.melhor.s.reput, '', '#f472b6') +
      '<p class="mut" style="margin:6px 0 10px">Barras: você · melhor caminho (verde) · sem reagir (cinza). Pontos: 30% tempo fora do ar, 15% dados perdidos, 20% reputação, 20% comunicação regulatória, 15% custo; −5 sem lições aprendidas.</p>' +
      '<button class="btn small primary" id="exLevar">Levar ao playbook de ransomware →</button></div>';
    larguras(pr);
    var ant = est.ex && est.ex.melhor || 0;
    est.ex = { feito: true, ultima: v, melhor: Math.max(ant, v), comOk: s.anpd === 'ok' && s.imprensa === 'nota' && (!s.anatel || s.anatelCom) || (est.ex && est.ex.comOk) || false }; salvar(); sugestao();
    feedAdd(hd(3420), '🏁 Fim do exercício: ' + v + ' pontos', med[2]);
    toast('🏁 Exercício concluído', med[1] + ': ' + v + ' pontos.' + (v > ant && ant ? ' Novo recorde!' : ''), med[2], 6000);
    setTimeout(function () { window.scrollTo({ top: pr.getBoundingClientRect().top + scrollY - 70, behavior: REDUZ ? 'auto' : 'smooth' }); }, 300);
    $('#exLevar').addEventListener('click', function () {
      var hoje = new Date(), sab = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - ((hoje.getDay() + 1) % 7), 3, 12);
      var em = function (min) { return new Date(sab.getTime() + (min - 192) * 60000).toISOString(); };
      novoPb('ransomware', localDe(sab));
      var P = est.pb.passos, E = EX.esc;
      if (E[0] === 0) P.r_c0 = em(200); if (E[2] === 0) P.r_c1 = em(310); if (E[1] === 0) P.m0 = em(230);
      if (E[3] === 0) P.r_r0 = em(470); if (s.anpd === 'ok') P.m1 = em(620); if (s.anatel) P.m2 = em(630); if (s.imprensa === 'nota') P.m3 = em(740); if (s.licoes) P.l0 = em(3430);
      est.pb.arv = { dados: 'sim', risco: 'sim', telecom: s.anatel ? 'sim' : 'nao' };
      est.pb.campos.dados = { nome: 1, cpf: 1, end: 1, tel: 1 }; est.pb.campos.titulares = '340 mil'; est.pb.campos.serv = s.anatel ? { core: 1, bss: 1, fat: 1 } : { bss: 1, fat: 1 };
      salvar(); abrirAba('playbooks'); toast('🧭 Playbook preenchido', 'As decisões do exercício viraram etapas concluídas, com horário.', ROSA);
    });
  }
  $('#exRecomecar').addEventListener('click', function () { $('#exPlacar').hidden = true; exIniciar(); });

  /* =================== playbooks =================== */
  var TIPOS = [
    { id: 'ransomware', ic: '🔒', nome: 'Ransomware', sub: 'sistemas cifrados', p: 'r', fases: [['Isolar os segmentos afetados e cortar acessos remotos', 'Preservar evidências: memória, logs e a nota de resgate', 'Desativar as contas usadas pelo atacante'], ['Identificar a porta de entrada (VPN, phishing, falha exposta)', 'Remover persistências e ferramentas do atacante', 'Trocar as senhas privilegiadas e as do serviço de backup'], ['Restaurar de cópias imutáveis verificadas, na ordem do plano', 'Validar a integridade dos dados antes de liberar o uso', 'Monitorar reinfecção por 30 dias (veja o Mini-SOC)']] },
    { id: 'vazamento', ic: '📤', nome: 'Vazamento de dados', sub: 'dados expostos ou copiados', p: 'v', fases: [['Fechar o canal de saída (conta, API, bucket público)', 'Levantar quais dados e quantos titulares', 'Preservar os logs de acesso'], ['Corrigir a configuração ou falha que expôs os dados', 'Revogar chaves e tokens expostos', 'Pedir a remoção do conteúdo publicado, quando houver'], ['Reforçar o monitoramento de uso dos dados vazados', 'Orientar os titulares contra golpes com os dados', 'Revisar as permissões de acesso aos dados']] },
    { id: 'ddos', ic: '🌊', nome: 'DDoS', sub: 'serviço sobrecarregado', p: 'd', fases: [['Ativar a mitigação do provedor ou o centro de limpeza', 'Aplicar limites de taxa e bloqueios temporários', 'Priorizar o tráfego dos serviços essenciais'], ['Analisar o vetor (volumétrico, protocolo ou aplicação)', 'Ajustar as regras do WAF e do anti-DDoS', 'Verificar se o ataque esconde uma intrusão'], ['Retirar as restrições temporárias aos poucos', 'Confirmar a normalização dos indicadores de rede', 'Registrar a duração e a área afetada']] },
    { id: 'conta', ic: '👤', nome: 'Conta comprometida', sub: 'login indevido, BEC', p: 'c', fases: [['Encerrar as sessões e redefinir a senha', 'Revogar tokens e regras de encaminhamento criadas', 'Exigir MFA na conta'], ['Revisar o que a conta acessou e alterou', 'Procurar outras contas com o mesmo padrão', 'Corrigir a causa (phishing, senha reutilizada, MFA ausente)'], ['Desfazer as alterações indevidas', 'Reabilitar a conta com privilégio mínimo', 'Avisar quem recebeu mensagens da conta comprometida']] },
    { id: 'fornecedor', ic: '☁️', nome: 'Falha de fornecedor', sub: 'nuvem ou terceiro fora', p: 'f', fases: [['Acionar o contrato e o canal de crise do fornecedor', 'Ativar a contingência (outra região ou provedor)', 'Avisar as áreas que dependem do serviço'], ['Obter do fornecedor a causa e as medidas tomadas', 'Avaliar se dados da empresa foram afetados', 'Revisar as credenciais compartilhadas com o fornecedor'], ['Voltar à operação normal validando os dados', 'Conferir o cumprimento do SLA contratado', 'Reavaliar o risco do fornecedor (veja o Governar)']] }
  ];
  var NOMES_F = ['Conter', 'Erradicar', 'Recuperar'];
  var COMUNS = [['Comunicar', [['m0', 'Acionar o comitê de crise (TI, jurídico, encarregado de dados, comunicação)'], ['m1', 'Decidir sobre a comunicação à ANPD e aos titulares'], ['m2', 'Decidir sobre a comunicação à Anatel'], ['m3', 'Publicar o comunicado aos clientes e preparar o atendimento']]], ['Aprender', [['l0', 'Reunião de lições aprendidas'], ['l1', 'Atualizar o plano de recuperação e os playbooks'], ['l2', 'Aprovar o relatório pós-incidente']]]];
  var DADOS = [['nome', 'Nome e contato'], ['cpf', 'CPF'], ['end', 'Endereço'], ['tel', 'Telefone'], ['pag', 'Dados de pagamento'], ['senha', 'Senhas'], ['uso', 'Uso e localização']];
  var PUBLICOS = [['clientes', 'Clientes'], ['imprensa', 'Imprensa'], ['anpd', 'ANPD'], ['anatel', 'Anatel'], ['colab', 'Colaboradores']];
  function tipo() { return TIPOS.filter(function (t) { return t.id === est.pb.tipo; })[0] || TIPOS[0]; }
  function fasesDe(t) { return t.fases.map(function (l, i) { return [NOMES_F[i], l.map(function (txt, j) { return [t.p + '_' + 'cer'[i] + j, txt]; })]; }).concat(COMUNS); }
  // ids estáveis usados pelo exercício: r_c0, r_c1, r_r0 (ransomware)
  function fasesDeFix(t) { var f = fasesDe(t); f[0][1].forEach(function (x, j) { x[0] = t.p + '_c' + j; }); f[1][1].forEach(function (x, j) { x[0] = t.p + '_e' + j; }); f[2][1].forEach(function (x, j) { x[0] = t.p + '_r' + j; }); return f; }
  function localDe(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function novoPb(t, inicio) { est.pb = { tipo: t || 'ransomware', inicio: inicio || localDe(new Date()), arv: {}, passos: {}, campos: { dados: {}, serv: {}, titulares: '', canal: '0800 000 0000 e telcoexemplo.example/seguranca' }, publico: 'clientes', exportou: false }; salvar(); }
  var FERIADOS = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'], MOVEIS = ['2026-04-03', '2027-03-26', '2028-04-14'];
  function util(d) { var w = d.getDay(), md = pad(d.getMonth() + 1) + '-' + pad(d.getDate()), iso = d.getFullYear() + '-' + md; return w !== 0 && w !== 6 && FERIADOS.indexOf(md) < 0 && MOVEIS.indexOf(iso) < 0; }
  function prazoUteis(ini, n) { var d = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate()); while (n > 0) { d.setDate(d.getDate() + 1); if (util(d)) n--; } d.setHours(23, 59, 59); return d; }
  function dur(ms) { var neg = ms < 0; ms = Math.abs(ms); var d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4); return (neg ? '-' : '') + (d ? d + 'd ' : '') + pad(h) + 'h ' + pad(m) + 'min'; }
  function dataBr(d) { return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function renderPb() {
    if (!est.pb) novoPb();
    var P = est.pb, t = tipo();
    $('#pbTipos').innerHTML = TIPOS.map(function (x) { return '<button class="tipo' + (x.id === t.id ? ' sel' : '') + '" data-tipo="' + x.id + '">' + x.ic + ' ' + x.nome + '<small>' + x.sub + '</small></button>'; }).join('');
    $('#pbInicio').value = P.inicio;
    relogios(); arvore(); etapas(); campos(); mensagem(false);
  }
  function relogios() {
    var P = est.pb, a = P.arv, ini = new Date(P.inicio), agora = new Date(), anpd = a.dados === 'sim' && a.risco === 'sim', pz = prazoUteis(ini, 3), falta = pz - agora;
    $('#pbRelogios').innerHTML = '<div class="rel" style="--c:#38bdf8"><small>⏱️ Desde a detecção</small><b>' + dur(agora - ini) + '</b><span>início ' + dataBr(ini) + '</span></div>' +
      '<div class="rel' + (anpd ? '' : ' inativo') + '" style="--c:' + (falta < 0 ? '#f87171' : falta < 864e5 ? '#fbbf24' : '#a78bfa') + '"><small>🏛️ ANPD e titulares · 3 dias úteis</small><b>' + (anpd ? (falta < 0 ? 'vencido há ' + dur(-falta) : dur(falta)) : 'não se aplica') + '</b><span>' + (anpd ? 'prazo ' + dataBr(pz) + ' (Res. CD/ANPD 15/2024)' : a.dados ? 'sem risco relevante: registrar internamente' : 'responda a árvore') + '</span></div>' +
      '<div class="rel' + (a.telecom === 'sim' ? '' : ' inativo') + '" style="--c:#fbbf24"><small>📡 Anatel · incidente relevante</small><b>' + (a.telecom === 'sim' ? 'comunicar' : 'não se aplica') + '</b><span>' + (a.telecom === 'sim' ? 'seguir o procedimento da Anatel (Res. 740/2020)' : a.telecom ? 'sem impacto em telecom' : 'responda a árvore') + '</span></div>';
  }
  function arvore() {
    var a = est.pb.arv, no = function (k, txt, opc) { return '<div class="no-a"><p>' + txt + '</p><div class="opc">' + opc.map(function (o) { return '<button data-k="' + k + '" data-v="' + o[0] + '"' + (a[k] === o[0] ? ' class="sel"' : '') + '>' + o[1] + '</button>'; }).join('') + '</div></div>'; };
    var fim = function (cor, t, s) { return '<div class="no-a fim" style="--c:' + cor + '"><b>' + t + '</b><p class="mut" style="margin:4px 0 0">' + s + '</p></div>'; };
    var h = no('dados', '1. O incidente envolveu <b>dados pessoais</b>?', [['sim', 'Sim'], ['nao', 'Não'], ['talvez', 'Ainda não sei']]);
    if (a.dados === 'sim') {
      h += '<div class="seta">↓</div>' + no('risco', '2. Pode causar <b>risco ou dano relevante</b> aos titulares? (dados sensíveis, financeiros, de autenticação, muitos titulares…)', [['sim', 'Sim'], ['nao', 'Não']]);
      if (a.risco === 'sim') h += '<div class="seta">↓</div>' + fim('#a78bfa', '🏛️ Comunicar a ANPD e os titulares em até 3 dias úteis', 'Res. CD/ANPD nº 15/2024 e LGPD, art. 48. O relógio acima já está contando.');
      else if (a.risco === 'nao') h += '<div class="seta">↓</div>' + fim('#34d399', '📝 Registrar o incidente internamente', 'Mesmo sem comunicação, o registro deve ser mantido.');
    } else if (a.dados === 'talvez') h += '<div class="seta">↓</div>' + fim('#fbbf24', '🔎 Investigar primeiro', 'O prazo conta da ciência do incidente: não espere a perícia completa para decidir.');
    h += '<div class="seta">·</div>' + no('telecom', '3. Afetou <b>serviços de telecomunicações</b>, a rede ou os sistemas que dão suporte a eles?', [['sim', 'Sim'], ['nao', 'Não']]);
    if (a.telecom === 'sim') h += '<div class="seta">↓</div>' + fim('#fbbf24', '📡 Possível incidente relevante: comunicar à Anatel', 'Conforme o procedimento da agência (Res. nº 740/2020).');
    $('#pbArvore').innerHTML = h;
  }
  $('#pbArvore').addEventListener('click', function (e) {
    var b = e.target.closest('[data-k]'); if (!b) return; var P = est.pb, k = b.dataset.k;
    P.arv[k] = b.dataset.v; if (k === 'dados' && P.arv.dados !== 'sim') delete P.arv.risco;
    if (k === 'risco' || (k === 'dados' && P.arv.dados === 'nao')) P.passos.m1 = P.passos.m1 || new Date().toISOString();
    if (k === 'telecom') P.passos.m2 = P.passos.m2 || new Date().toISOString();
    salvar(); relogios(); arvore(); etapas(); mensagem(false); sugestao();
  });
  var just = null;
  function etapas() {
    var P = est.pb, f = fasesDeFix(tipo()), ids = []; f.forEach(function (x) { x[1].forEach(function (p) { ids.push(p[0]); }); });
    var feitos = ids.filter(function (id) { return P.passos[id]; }).length, C2 = 2 * Math.PI * 18;
    $('#pbAnel').innerHTML = '<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" fill="none" stroke="#1f2a3d" stroke-width="5"/><circle class="arco" cx="22" cy="22" r="18" fill="none" stroke="' + ROSA + '" stroke-width="5" stroke-linecap="round" transform="rotate(-90 22 22)" stroke-dasharray="' + C2 + '" stroke-dashoffset="' + C2 * (1 - feitos / ids.length) + '"/></svg>' + feitos + '/' + ids.length;
    $('#pbEtapas').innerHTML = f.map(function (x) {
      var n = x[1].filter(function (p) { return P.passos[p[0]]; }).length;
      return '<div class="fase"><h4><span>' + x[0] + '</span><span>' + n + '/' + x[1].length + '</span></h4>' + x[1].map(function (p) {
        var t = P.passos[p[0]];
        return '<label class="passo' + (t ? ' ok' : '') + (just === p[0] ? ' just' : '') + '"><input type="checkbox" data-p="' + p[0] + '"' + (t ? ' checked' : '') + '><span>' + esc(p[1]) + '</span><small>' + (t ? new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '') + '</small></label>';
      }).join('') + '</div>';
    }).join('');
    just = null;
  }
  $('#pbEtapas').addEventListener('change', function (e) {
    var id = e.target.dataset.p; if (!id) return; var P = est.pb;
    if (e.target.checked) { P.passos[id] = new Date().toISOString(); just = id; } else delete P.passos[id];
    salvar(); etapas(); sugestao();
  });
  $('#pbTipos').addEventListener('click', function (e) { var b = e.target.closest('[data-tipo]'); if (!b) return; est.pb.tipo = b.dataset.tipo; salvar(); renderPb(); });
  $('#pbInicio').addEventListener('change', function () { if (!this.value) return; est.pb.inicio = this.value; salvar(); relogios(); mensagem(false); });
  $('#pbZerar').addEventListener('click', function () { novoPb(est.pb.tipo); renderPb(); sugestao(); toast('Novo incidente', 'Playbook zerado.', ROSA, 2000); });
  setInterval(function () { if (!$('#playbooks').hidden) relogios(); }, 30000);
  function campos() {
    var c = est.pb.campos;
    $('#pbCampos').innerHTML = '<div class="grupo"><span>Dados pessoais envolvidos</span><div class="chks">' + DADOS.map(function (d) { return '<label><input type="checkbox" data-dado="' + d[0] + '"' + (c.dados[d[0]] ? ' checked' : '') + '>' + d[1] + '</label>'; }).join('') + '</div></div>' +
      '<div class="grupo"><span>Serviços afetados</span><div class="chks">' + SERV.map(function (s) { return '<label><input type="checkbox" data-serv="' + s.id + '"' + (c.serv[s.id] ? ' checked' : '') + '>' + s.ic + ' ' + esc(s.nome) + '</label>'; }).join('') + '</div></div>' +
      '<label class="grupo"><span>Titulares estimados</span><input type="text" data-campo="titulares" value="' + esc(c.titulares) + '" placeholder="ex.: 340 mil"></label>' +
      '<label class="grupo"><span>Canal de atendimento</span><input type="text" data-campo="canal" value="' + esc(c.canal) + '"></label>';
    $('#pbPublicos').innerHTML = PUBLICOS.map(function (p) { return '<button data-pub="' + p[0] + '"' + (est.pb.publico === p[0] ? ' class="sel"' : '') + '>' + p[1] + '</button>'; }).join('');
  }
  $('#pbCampos').addEventListener('change', function (e) { var t = e.target, c = est.pb.campos; if (t.dataset.dado) { if (t.checked) c.dados[t.dataset.dado] = 1; else delete c.dados[t.dataset.dado]; } else if (t.dataset.serv) { if (t.checked) c.serv[t.dataset.serv] = 1; else delete c.serv[t.dataset.serv]; } else return; salvar(); mensagem(true); });
  $('#pbCampos').addEventListener('input', function (e) { var t = e.target; if (!t.dataset.campo) return; est.pb.campos[t.dataset.campo] = t.value; salvar(); mensagem(false); });
  $('#pbPublicos').addEventListener('click', function (e) { var b = e.target.closest('[data-pub]'); if (!b) return; est.pb.publico = b.dataset.pub; salvar(); $$('#pbPublicos button').forEach(function (x) { x.classList.toggle('sel', x === b); }); mensagem(true); });
  function texto(pub) {
    var P = est.pb, c = P.campos, t = tipo(), ini = new Date(P.inicio), quando = ini.toLocaleDateString('pt-BR') + ' às ' + pad(ini.getHours()) + ':' + pad(ini.getMinutes());
    var dados = DADOS.filter(function (d) { return c.dados[d[0]]; }).map(function (d) { return d[1].toLowerCase(); }), serv = SERV.filter(function (s) { return c.serv[s.id]; }).map(function (s) { return s.nome.toLowerCase(); });
    var lista = function (l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0] || ''; };
    var natureza = { ransomware: 'um ataque de ransomware, que cifrou parte dos nossos sistemas', vazamento: 'um acesso indevido que expôs dados', ddos: 'um ataque de negação de serviço (DDoS) contra a nossa rede', conta: 'o acesso indevido a uma conta interna', fornecedor: 'uma falha em um fornecedor de tecnologia' }[t.id];
    var feitas = fasesDeFix(t).slice(0, 3).reduce(function (l, f) { return l.concat(f[1].filter(function (p) { return P.passos[p[0]]; }).map(function (p) { return p[1].charAt(0).toLowerCase() + p[1].slice(1); })); }, []);
    var medidas = feitas.length ? lista(feitas.slice(0, 4)) : 'contenção do incidente, investigação e reforço dos controles';
    var tit = c.titulares || '[número estimado]';
    if (pub === 'clientes') return 'Assunto: Comunicado sobre incidente de segurança\n\nPrezado cliente,\n\nEm ' + quando + ' identificamos ' + natureza + '.' + (serv.length ? ' Os serviços de ' + lista(serv) + ' foram afetados.' : '') + (dados.length ? '\n\nA investigação indica que dados como ' + lista(dados) + ' podem ter sido acessados.' : '') +
      '\n\nO que já fizemos: ' + medidas + '.\n\nO que recomendamos:\n• Desconfie de contatos em nosso nome pedindo senha, código ou pagamento. Nós não pedimos esses dados.' + (c.dados.senha ? '\n• Troque a sua senha no portal assim que possível.' : '') + (c.dados.pag ? '\n• Acompanhe a fatura do cartão e avise o banco sobre lançamentos desconhecidos.' : '') +
      '\n\nDúvidas: ' + c.canal + '.\n\nSeguimos trabalhando e atualizaremos este comunicado.\n\nTelco Exemplo';
    if (pub === 'imprensa') return 'NOTA À IMPRENSA\n\nA Telco Exemplo informa que, em ' + quando + ', identificou ' + natureza + '. A empresa acionou imediatamente seu comitê de crise e adotou as seguintes medidas: ' + medidas + '.' + (serv.length ? '\n\nServiços afetados: ' + lista(serv) + '.' : '') +
      (dados.length ? '\n\nA investigação aponta possível acesso a ' + lista(dados) + ' de cerca de ' + tit + ' clientes, que serão comunicados diretamente.' : '') + (P.arv.dados === 'sim' && P.arv.risco === 'sim' ? ' A Autoridade Nacional de Proteção de Dados (ANPD) será comunicada no prazo regulamentar.' : '') +
      '\n\nA empresa não comenta detalhes técnicos para não prejudicar a investigação. Canal para clientes: ' + c.canal + '.\n\nNovas informações serão divulgadas assim que confirmadas.';
    if (pub === 'anpd') return 'COMUNICAÇÃO DE INCIDENTE DE SEGURANÇA À ANPD (rascunho)\nBase: LGPD, art. 48, e Res. CD/ANPD nº 15/2024. Prazo: até ' + prazoUteis(ini, 3).toLocaleDateString('pt-BR') + ' (3 dias úteis).\n\n1. Controlador: Telco Exemplo (fictícia). Encarregado: [nome e contato].\n2. Data e hora da ciência: ' + quando + '.\n3. Natureza do incidente: ' + natureza + '.\n4. Dados pessoais envolvidos: ' + (dados.length ? lista(dados) : '[a confirmar]') + '.\n5. Titulares afetados (estimativa): ' + tit + '.\n6. Riscos aos titulares: ' + (c.dados.cpf || c.dados.pag ? 'fraudes e golpes de engenharia social com uso dos dados' : 'uso indevido dos dados de contato em golpes') + '.\n7. Medidas adotadas: ' + medidas + '.\n8. Medidas para reduzir os efeitos aos titulares: comunicação direta, orientação contra golpes e canal ' + c.canal + '.\n9. Comunicação aos titulares: [data e meio].\n\nInformações ainda não confirmadas serão complementadas.';
    if (pub === 'anatel') return 'COMUNICAÇÃO À ANATEL (rascunho)\n' + (P.arv.telecom === 'sim' ? 'O incidente afetou serviços de telecomunicações: seguir o procedimento da Anatel para incidentes relevantes (Res. nº 740/2020).' : 'Pela árvore de decisão, o incidente não afetou serviços de telecomunicações. Mantenha este rascunho só se a avaliação mudar.') +
      '\n\n1. Prestadora: Telco Exemplo (fictícia).\n2. Início do incidente: ' + quando + '.\n3. Descrição: ' + natureza + '.\n4. Serviços e sistemas afetados: ' + (serv.length ? lista(serv) : '[a confirmar]') + '.\n5. Usuários afetados (estimativa): ' + tit + '.\n6. Medidas de contenção e recuperação: ' + medidas + '.\n7. Previsão de normalização: [data e hora].\n8. Contato responsável: [nome e telefone].';
    return 'Assunto: [Importante] Incidente de segurança: o que fazer\n\nTime,\n\nEstamos tratando ' + natureza + ', identificado em ' + quando + '.\n\n• Não comente o caso fora da empresa nem nas redes: a comunicação oficial é feita pela área de Comunicação.\n• Desconfie de e-mails, mensagens e ligações pedindo senha, código ou instalação de programas, mesmo que pareçam internos.\n• Viu algo estranho? Avise a segurança pelo canal interno.\n' + (serv.length ? '• Sistemas fora do ar ou com acesso restrito: ' + lista(serv) + '.\n' : '') + '\nObrigado pela colaboração.\nComitê de crise';
  }
  function mensagem(anim) { var m = $('#pbMsg'); m.textContent = texto(est.pb.publico); if (anim) { m.classList.remove('troca'); void m.offsetWidth; m.classList.add('troca'); } }
  function relatorioMd() {
    var P = est.pb, t = tipo(), l = ['# Playbook: ' + t.nome, '', '**Detectado em:** ' + new Date(P.inicio).toLocaleString('pt-BR'), ''];
    fasesDeFix(t).forEach(function (f) { l.push('## ' + f[0]); f[1].forEach(function (p) { l.push('- [' + (P.passos[p[0]] ? 'x' : ' ') + '] ' + p[1] + (P.passos[p[0]] ? ' (' + new Date(P.passos[p[0]]).toLocaleString('pt-BR') + ')' : '')); }); l.push(''); });
    l.push('## Decisões de comunicação', '- Dados pessoais: ' + ({ sim: 'sim', nao: 'não', talvez: 'em apuração' }[P.arv.dados] || 'não avaliado'), '- Risco relevante aos titulares: ' + ({ sim: 'sim → ANPD e titulares até ' + prazoUteis(new Date(P.inicio), 3).toLocaleDateString('pt-BR'), nao: 'não → registro interno' }[P.arv.risco] || 'não avaliado'), '- Impacto em telecomunicações: ' + ({ sim: 'sim → Anatel', nao: 'não' }[P.arv.telecom] || 'não avaliado'), '');
    PUBLICOS.forEach(function (p) { l.push('## Mensagem: ' + p[1], '', '```', texto(p[0]), '```', ''); });
    l.push('_Rascunhos gerados pela Central de Segurança Cibernética (dados fictícios). Revise com o jurídico e o encarregado de dados._');
    return l.join('\n');
  }
  $('#pbCopiar').addEventListener('click', function () { navigator.clipboard.writeText($('#pbMsg').textContent).then(function () { est.pb.exportou = true; salvar(); sugestao(); toast('📋 Copiado', 'Mensagem na área de transferência.', '#34d399', 2200); }); });
  $('#pbBaixar').addEventListener('click', function () { baixar('playbook-' + tipo().id + '.md', relatorioMd()); est.pb.exportou = true; salvar(); sugestao(); });

  /* =================== Governar =================== */
  function sugestao() {
    var c = cronograma(est.plano), crit = c.itens.filter(function (x) { return SV[x.id].crit === 3; }), critOk = crit.every(function (x) { return x.rtoOk && x.rpoOk; });
    var ambos = c.itens.filter(function (x) { return x.rtoOk && x.rpoOk; }).length;
    var rc1 = critOk && ambos >= 8 ? 3 : critOk || ambos >= 6 ? 2 : 1;
    var cps = copias(), R = est.testes.res, test = cps.filter(function (x) { return R[x.k]; }), ok = test.filter(function (x) { return R[x.k].ok; }).length, taxa = test.length ? ok / test.length : 0;
    var essTest = SERV.filter(function (s) { return s.crit === 3; }).every(function (s) { return cps.filter(function (x) { return x.s === s.id; }).every(function (x) { return R[x.k] && R[x.k].ok; }); });
    var rc2 = test.length === cps.length && taxa >= 0.9 && essTest ? 3 : test.length && taxa >= 0.7 ? 2 : test.length ? 1 : 0;
    var ex = est.ex, rc3 = ex && ex.melhor >= 75 && ex.comOk ? 3 : (ex && ex.feito) || (est.pb && est.pb.exportou) ? 2 : est.pb && Object.keys(est.pb.passos).length ? 1 : 0;
    var imut2 = SERV.filter(function (s) { return s.crit >= 2; }).every(function (s) { return est.plano.imut[s.id] && ESTR[est.plano.estr[s.id]].rpo <= 24; });
    var pr6 = imut2 && SERV.every(function (s) { return est.plano.imut[s.id]; }) ? 3 : Object.keys(est.plano.imut).length >= 3 ? 2 : 1;
    var atual = {}; try { var g = JSON.parse(localStorage.getItem(CC.STORAGE)); if (g && g.respostas) atual = g.respostas; } catch (e) {}
    var resp = function (id) { return typeof atual[id] === 'number' ? ' Sua resposta atual no Governar é <b style="color:var(--text)">' + atual[id] + ' · ' + CC.NIVEIS[atual[id]].nome + '</b>.' : ' Você ainda não respondeu o ' + id + ' no Governar.'; };
    var item = function (n, id, nome, txt) { return '<div class="sug"><div class="nv">' + n + '</div><div style="flex:1;min-width:240px"><b>' + id + ' · ' + nome + '</b><p class="mut" style="margin:4px 0 0">' + txt + ' Isso indica nível <b style="color:var(--text)">' + n + ' · ' + CC.NIVEIS[n].nome + '</b>.' + resp(id) + '</p></div></div>'; };
    $('#sugestao').innerHTML = '<h3 style="margin-bottom:8px">Sugestão para o Governar</h3>' +
      item(rc1, 'RC-1', 'Continuidade e recuperação de desastres', 'No plano atual, ' + ambos + ' de 9 serviços cumprem RTO e RPO' + (critOk ? ', incluindo todos os essenciais' : ' e há essencial fora da meta') + ' (3 pede os essenciais e pelo menos 8 de 9).') +
      item(rc2, 'RC-2', 'Testes de restauração', test.length ? test.length + ' de ' + cps.length + ' cópias testadas, ' + Math.round(taxa * 100) + '% restauraram (3 pede todas testadas, 90% de sucesso e os essenciais sem falha).' : 'Nenhuma cópia testada ainda.') +
      item(rc3, 'RC-3', 'Comunicação de crise', ex && ex.feito ? 'Recorde no exercício: ' + ex.melhor + ' pontos' + (ex.comOk ? ', com ANPD no prazo e nota transparente' : '') + '. 3 pede 75 pontos com a comunicação em dia.' : est.pb && est.pb.exportou ? 'Mensagens de crise exportadas; o exercício ainda não foi feito.' : 'Exercício ainda não feito.') +
      item(pr6, 'PR-6', 'Backups protegidos', Object.keys(est.plano.imut).length + ' de 9 serviços com cópia imutável (3 pede todos, com backup ao menos diário nos importantes).') +
      '<p class="mut" style="margin:10px 0 0">A sugestão não altera suas respostas. O nível 4 exige medição contínua, que este laboratório não comprova. <a href="../governar/#questionario">Abrir o Governar →</a></p>';
  }

  /* =================== abas =================== */
  function abrirAba(aba, inicio) {
    if (!document.getElementById(aba) || !$('[data-aba="' + aba + '"]')) aba = 'exercicio';
    $$('#abas button').forEach(function (b) { b.classList.toggle('ativa', b.getAttribute('data-aba') === aba); });
    $$('.aba').forEach(function (s) { s.hidden = s.id !== aba; });
    if (!inicio) history.replaceState(null, '', '#' + aba);
    if (aba === 'plano') renderPlano(true);
    if (aba === 'testes') renderTestes();
    if (aba === 'playbooks') renderPb();
    if (aba !== 'plano') cancelAnimationFrame(plAnim);
  }
  $('#abas').addEventListener('click', function (e) { var b = e.target.closest('[data-aba]'); if (b) abrirAba(b.getAttribute('data-aba')); });

  exIniciar(); renderTestes(); if (!est.pb) novoPb(); sugestao();
  abrirAba((location.hash || '#exercicio').slice(1), true);
  window.RC_ = { est: est, SERV: SERV, cronograma: cronograma, caminhos: caminhos, rodar: rodar, nota: nota, prazoUteis: prazoUteis, copiaPreset: copiaPreset, get EX() { return EX; }, ETAPAS: ETAPAS };
})();
