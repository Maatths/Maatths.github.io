/* Módulo Governar: questionário, cálculo, gráficos animados, simulador e plano de ação.
   Tudo local, sem rede e sem bibliotecas. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var FN = {}; CC.FUNCOES.forEach(function (f) { FN[f.id] = f; });
  var REDUZ = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function novoEstado() { return { perfil: { nome: '', porte: 'grande', dadosPessoais: true, alvo: 3 }, respostas: {}, status: {} }; }
  function clonar(o) { return JSON.parse(JSON.stringify(o)); }
  function corPct(p) { return p >= 75 ? '#34d399' : p >= 50 ? '#38bdf8' : p >= 25 ? '#fbbf24' : '#f87171'; }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }

  /* ---------- Estado ---------- */
  var estado, modoExemplo = false;
  var params = new URLSearchParams(location.search);
  try { estado = JSON.parse(localStorage.getItem(CC.STORAGE)); } catch (e) { estado = null; }
  if (params.get('exemplo') === '1') { estado = clonar(CC.EXEMPLO); modoExemplo = true; }
  if (!estado || !estado.perfil) estado = novoEstado();
  if (!estado.respostas) estado.respostas = {};
  if (!estado.status) estado.status = {};          // avaliações salvas na versão 1 não tinham status

  var filtroFuncao = null;   // função do NIST selecionada (radar, chips, matriz)
  var filtroMapa = null;     // norma selecionada no mapa
  var filtroPlano = 'todas';
  var simOnda = 0;           // 0 = situação atual; 1, 2, 3 = ondas executadas

  function salvar() {
    if (modoExemplo) { modoExemplo = false; $('#banner').hidden = true; history.replaceState(null, '', location.pathname + location.hash); }
    estado.atualizado = new Date().toISOString();
    try { localStorage.setItem(CC.STORAGE, JSON.stringify(estado)); } catch (e) {}
  }

  /* ---------- Animação de números ---------- */
  function contar(el, para, sufixo) {
    sufixo = sufixo || '';
    var de = typeof el._v === 'number' ? el._v : 0;
    el._v = para;
    if (REDUZ || de === para) { el.textContent = para + sufixo; return; }
    var t0 = performance.now(), dur = 650;
    cancelAnimationFrame(el._raf);
    (function passo(t) {
      var k = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(de + (para - de) * ease(k)) + sufixo;
      if (k < 1) el._raf = requestAnimationFrame(passo);
    })(t0);
  }

  /* ---------- Perfil ---------- */
  function preencherPerfil() {
    var p = estado.perfil;
    $('#pNome').value = p.nome || '';
    $('#pPorte').value = p.porte || 'grande';
    $('#pDados').value = p.dadosPessoais === false ? '0' : '1';
    $('#pAlvo').value = String(p.alvo || 3);
    $('#banner').hidden = !modoExemplo;
  }
  $('#pNome').addEventListener('input', function () { estado.perfil.nome = this.value; salvar(); });
  $('#pPorte').addEventListener('change', function () { estado.perfil.porte = this.value; salvar(); render(); });
  $('#pDados').addEventListener('change', function () { estado.perfil.dadosPessoais = this.value === '1'; salvar(); render(); });
  $('#pAlvo').addEventListener('change', function () { estado.perfil.alvo = +this.value; salvar(); render(); });

  /* ---------- Barra de funções (filtro compartilhado) ---------- */
  function montarFnbar() {
    $('#fnbar').innerHTML = '<span class="lbl">Função:</span><button class="chipfn" data-fn="">Todas</button>' +
      CC.FUNCOES.map(function (f) { return '<button class="chipfn" data-fn="' + f.id + '" style="--c:' + f.cor + '">' + f.id + ' · ' + f.nome + '</button>'; }).join('');
    $('#fnbar').addEventListener('click', function (e) {
      var b = e.target.closest('.chipfn'); if (!b) return;
      filtrarFuncao(b.dataset.fn || null);
    });
  }
  function filtrarFuncao(id) {
    filtroFuncao = filtroFuncao === id ? null : id;
    render();
  }

  /* ---------- Escala e perguntas ---------- */
  $('#escala').innerHTML = CC.NIVEIS.map(function (n) { return '<div><b>' + n.v + ' · ' + n.nome + '</b>' + n.desc + '</div>'; }).join('');

  function tags(c) {
    var t = c.csf.map(function (x) { return '<span class="tag" title="NIST CSF 2.0">' + x + '</span>'; }).join('');
    t += '<span class="tag" title="ISO/IEC 27001:2022">ISO ' + c.iso.join(', ') + '</span>';
    if (c.reg740 === 'obrigacao') t += '<span class="tag anatel" title="Tema tratado como obrigação na Res. Anatel nº 740/2020">Anatel 740 · obrigação</span>';
    else if (c.reg740 === 'relacionado') t += '<span class="tag" title="Apoia o cumprimento da Res. Anatel nº 740/2020">Anatel 740 · apoio</span>';
    if (c.lgpd.length) t += '<span class="tag lgpd" title="Lei Geral de Proteção de Dados">LGPD ' + c.lgpd.join(', ') + '</span>';
    if (c.extra) t += '<span class="tag anatel" title="' + esc(c.extra) + '">Ato 77/2021</span>';
    return t;
  }

  function montarPerguntas() {
    $('#perguntas').innerHTML = CC.FUNCOES.map(function (f) {
      var lista = CC.CONTROLES.filter(function (c) { return c.fn === f.id; });
      return '<div class="grupo" data-grupo="' + f.id + '" style="--c:' + f.cor + '">' +
        '<div class="grupo-cab"><span class="fid">' + f.id + '</span><h2>' + f.nome + '</h2><span class="d">' + f.desc + '</span><span class="gp" data-gp="' + f.id + '"></span></div>' +
        lista.map(function (c) {
          return '<div class="q" id="q-' + c.id + '" data-id="' + c.id + '" tabindex="0">' +
            '<div><span class="qid">' + c.id + '</span> <span class="qt">' + esc(c.titulo) + '</span>' +
            '<p>' + esc(c.pergunta) + '</p><div class="refs">' + tags(c) + '</div></div>' +
            '<div class="opcoes" role="radiogroup" aria-label="Nível de ' + esc(c.titulo) + '">' +
            CC.NIVEIS.map(function (n) {
              return '<label title="' + n.nome + ': ' + esc(n.desc) + '"><input type="radio" name="' + c.id + '" value="' + n.v + '"><span>' + n.v + '</span></label>';
            }).join('') + '</div></div>';
        }).join('') + '</div>';
    }).join('');
    $('#perguntas').addEventListener('change', function (e) {
      if (e.target.type !== 'radio') return;
      responder(e.target.name, +e.target.value, false);
    });
  }

  function responder(id, v, avancar) {
    estado.respostas[id] = v;
    salvar(); render();
    var q = $('#q-' + id);
    q.classList.remove('flash'); void q.offsetWidth; q.classList.add('flash');
    if (avancar) focarVizinha(q, 1);
  }

  /* ---------- Atalhos de teclado ---------- */
  function perguntasVisiveis() { return $$('.q').filter(function (q) { return q.offsetParent !== null; }); }
  function focarVizinha(q, dir) {
    var lista = perguntasVisiveis(), i = lista.indexOf(q), alvo = lista[i + dir];
    if (!alvo) return;
    alvo.focus({ preventScroll: true });
    alvo.scrollIntoView({ block: 'center', behavior: REDUZ ? 'auto' : 'smooth' });
  }
  document.addEventListener('keydown', function (e) {
    if ($('#questionario').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    var ativo = document.activeElement;
    if (ativo && (ativo.tagName === 'INPUT' && ativo.type !== 'radio' || ativo.tagName === 'SELECT' || ativo.tagName === 'TEXTAREA')) return;
    var q = ativo && ativo.closest ? ativo.closest('.q') : null;
    if (/^[0-4]$/.test(e.key)) {
      if (!q) {
        q = perguntasVisiveis().filter(function (x) { return typeof estado.respostas[x.dataset.id] !== 'number'; })[0] || perguntasVisiveis()[0];
        if (!q) return;
      }
      e.preventDefault();
      responder(q.dataset.id, +e.key, true);
    } else if (q && (e.key === 'ArrowDown' || e.key === 'ArrowUp') && ativo === q) {
      e.preventDefault();
      focarVizinha(q, e.key === 'ArrowDown' ? 1 : -1);
    }
  });

  function marcarRespostas() {
    CC.CONTROLES.forEach(function (c) {
      var v = estado.respostas[c.id];
      $$('input[name="' + c.id + '"]').forEach(function (i) { i.checked = +i.value === v; });
      $('#q-' + c.id).classList.toggle('feita', typeof v === 'number');
    });
  }

  /* ---------- Simulação ---------- */
  var ONDAS_SIM = { 1: ['alta'], 2: ['alta', 'media'], 3: ['alta', 'media', 'baixa'] };
  function simular(res) {
    if (!simOnda) return null;
    var e2 = clonar(estado), ondas = ONDAS_SIM[simOnda];
    res.lacunas.forEach(function (l) { if (ondas.indexOf(l.prioridade) >= 0) e2.respostas[l.c.id] = res.alvo; });
    return CC.calcular(e2);
  }
  $('#simBtns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    simOnda = +b.dataset.s;
    $$('#simBtns button').forEach(function (x) { x.classList.toggle('ativo', x === b); });
    render();
  });

  /* ---------- Radar animado e interativo ---------- */
  var radarVals = null, radarSim = null, radarRaf;
  var RX = 210, RY = 195, RR = 140;
  function ponto(i, v, n) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; return [RX + RR * v * Math.cos(a), RY + RR * v * Math.sin(a)]; }

  function desenharRadar(res, vals, sims) {
    var n = vals.length, h = '';
    for (var k = 1; k <= 4; k++) {
      h += '<polygon points="' + vals.map(function (_, i) { return ponto(i, k / 4, n).join(','); }).join(' ') + '" fill="none" stroke="#1f2a3d"/>';
      h += '<text x="' + (RX + 4) + '" y="' + (RY - RR * k / 4 + 12) + '" fill="#5b6478" font-size="10" font-family="Consolas,monospace">' + k + '</text>';
    }
    vals.forEach(function (_, i) { var q = ponto(i, 1, n); h += '<line x1="' + RX + '" y1="' + RY + '" x2="' + q[0] + '" y2="' + q[1] + '" stroke="#1f2a3d"/>'; });
    h += '<polygon points="' + vals.map(function (_, i) { return ponto(i, res.alvo / 4, n).join(','); }).join(' ') + '" fill="none" stroke="#8b93a7" stroke-dasharray="5 4"/>';
    if (sims) h += '<polygon points="' + sims.map(function (v, i) { return ponto(i, Math.max(v, 0.03) / 4, n).join(','); }).join(' ') + '" fill="rgba(52,211,153,.14)" stroke="#34d399" stroke-width="2" stroke-dasharray="7 4"/>';
    h += '<polygon points="' + vals.map(function (v, i) { return ponto(i, Math.max(v, 0.03) / 4, n).join(','); }).join(' ') + '" fill="rgba(56,189,248,.22)" stroke="#38bdf8" stroke-width="2"/>';
    res.funcoes.forEach(function (x, i) {
      var q = ponto(i, vals[i] / 4, n), l = ponto(i, 1.2, n), sel = filtroFuncao === x.f.id;
      var apagado = filtroFuncao && !sel;
      h += '<g class="vx' + (sel ? ' sel' : '') + '" data-fn="' + x.f.id + '" opacity="' + (apagado ? '.45' : '1') + '">' +
        '<circle class="hit" cx="' + q[0] + '" cy="' + q[1] + '" r="16" fill="' + x.f.cor + '" fill-opacity="0"/>' +
        '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + (sel ? 7 : 5) + '" fill="' + x.f.cor + '" stroke="#0b111c" stroke-width="2"/>' +
        '<text x="' + l[0] + '" y="' + (l[1] - 2) + '" text-anchor="middle" fill="#e6e9ef" font-size="13" font-weight="700">' + x.f.nome + '</text>' +
        '<text x="' + l[0] + '" y="' + (l[1] + 14) + '" text-anchor="middle" fill="' + x.f.cor + '" font-size="12" font-family="Consolas,monospace">' +
        vals[i].toFixed(1) + ' · ' + Math.round(vals[i] / 4 * 100) + '%' + (sims && sims[i] - vals[i] > 0.05 ? ' → ' + Math.round(sims[i] / 4 * 100) + '%' : '') + '</text>' +
        '<rect x="' + (l[0] - 48) + '" y="' + (l[1] - 18) + '" width="96" height="38" fill="transparent"/></g>';
    });
    $('#radar').innerHTML = h;
  }

  function radar(res, sim) {
    var alvoV = res.funcoes.map(function (x) { return x.media; });
    var alvoS = sim ? sim.funcoes.map(function (x) { return x.media; }) : null;
    var deV = radarVals || alvoV.map(function () { return 0; });
    var deS = radarSim || (alvoS ? deV.slice() : null);
    cancelAnimationFrame(radarRaf);
    if (REDUZ) { radarVals = alvoV; radarSim = alvoS; desenharRadar(res, alvoV, alvoS); return; }
    var t0 = performance.now(), dur = 600;
    (function passo(t) {
      var k = ease(Math.min(1, (t - t0) / dur));
      radarVals = deV.map(function (v, i) { return v + (alvoV[i] - v) * k; });
      radarSim = alvoS ? alvoS.map(function (v, i) { var d = deS ? deS[i] : deV[i]; return d + (v - d) * k; }) : null;
      desenharRadar(res, radarVals, radarSim);
      if (k < 1) radarRaf = requestAnimationFrame(passo);
    })(t0);
  }

  var ultimoRes = null;
  function mostrarTip(id, ev) {
    if (!ultimoRes) return;
    var idx = CC.FUNCOES.findIndex(function (f) { return f.id === id; });
    var x = ultimoRes.funcoes[idx], f = x.f;
    var lac = ultimoRes.lacunas.filter(function (l) { return l.c.fn === id; });
    var piores = CC.CONTROLES.filter(function (c) { return c.fn === id; })
      .map(function (c) { return { c: c, v: estado.respostas[c.id] || 0 }; })
      .sort(function (a, b) { return a.v - b.v; }).slice(0, 2);
    var tip = $('#tip');
    tip.style.setProperty('--c', f.cor);
    tip.innerHTML = '<b style="color:' + f.cor + '">' + f.id + ' · ' + f.nome + '</b>' +
      '<div class="m">média ' + x.media.toFixed(1) + ' de 4 · ' + x.pct + '% · ' + lac.length + ' lacuna' + (lac.length === 1 ? '' : 's') + '</div>' +
      '<ul>' + piores.map(function (p) { return '<li>' + p.c.id + ' ' + esc(p.c.titulo) + ' <span class="m">(' + p.v + ')</span></li>'; }).join('') + '</ul>' +
      '<div class="m" style="margin-top:6px">Clique para filtrar por esta função</div>';
    tip.hidden = false;
    var card = $('.radar-card').getBoundingClientRect();
    var px = ev.clientX - card.left + 14, py = ev.clientY - card.top + 14;
    if (px + tip.offsetWidth > card.width) px = ev.clientX - card.left - tip.offsetWidth - 14;
    if (py + tip.offsetHeight > card.height) py = card.height - tip.offsetHeight - 8;
    tip.style.left = Math.max(6, px) + 'px'; tip.style.top = Math.max(6, py) + 'px';
  }
  $('#radar').addEventListener('mousemove', function (e) {
    var g = e.target.closest('.vx');
    if (g) mostrarTip(g.dataset.fn, e); else $('#tip').hidden = true;
  });
  $('#radar').addEventListener('mouseleave', function () { $('#tip').hidden = true; });
  $('#radar').addEventListener('click', function (e) {
    var g = e.target.closest('.vx'); if (!g) return;
    filtrarFuncao(g.dataset.fn);
    $('#tip').hidden = true;
  });

  /* ---------- Cobertura por norma (barras persistentes para animar) ---------- */
  function frameworks(res, sim) {
    var box = $('#frameworks');
    if (!box.children.length) {
      box.innerHTML = res.frameworks.map(function (fw, i) {
        return '<div class="fw" data-i="' + i + '"><div class="l1"><span><b style="font-family:var(--sans)">' + fw.nome + '</b> <small>' + fw.sub + '</small></span><b class="v"></b></div>' +
          '<div class="barra"><i class="proj" style="width:0"></i><i class="atual" style="width:0"></i></div><small class="na-txt"></small></div>';
      }).join('') + '<p class="sub meta" style="margin-top:6px"></p>';
    }
    res.frameworks.forEach(function (fw, i) {
      var el = box.querySelector('[data-i="' + i + '"]'), c = fw.cob, s = sim ? sim.frameworks[i].cob : null;
      el.classList.toggle('na', !fw.aplica);
      el.querySelector('.v').innerHTML = c.ok + '/' + c.total + ' · ' + c.pct + '%' + (s && s.pct > c.pct ? ' <span style="color:var(--ok)">→ ' + s.pct + '%</span>' : '');
      var at = el.querySelector('.atual');
      requestAnimationFrame(function () {
        at.style.width = Math.max(c.pct, 1) + '%'; at.style.background = corPct(c.pct);
        el.querySelector('.proj').style.width = (s ? s.pct : 0) + '%';
      });
      el.querySelector('.na-txt').textContent = fw.aplica ? '' : 'Não se aplica ao perfil escolhido.';
    });
    box.querySelector('.meta').innerHTML = 'Meta atual: nível <b style="color:var(--text)">' + res.alvo + ' · ' + CC.NIVEIS[res.alvo].nome + '</b>. ' +
      (estado.perfil.porte === 'pequeno' ? 'Prestadoras de Pequeno Porte têm tratamento diferenciado no regulamento; confira quais obrigações se aplicam no texto vigente.' : '');
  }

  /* ---------- Matriz função × norma ---------- */
  var NORMAS = [
    { k: 'csf', nome: 'NIST CSF 2.0', f: function () { return true; } },
    { k: 'iso', nome: 'ISO 27001', f: function (c) { return c.iso.some(function (x) { return x.indexOf('Cl.') !== 0; }); } },
    { k: 'reg740', nome: 'Res. Anatel 740', f: function (c) { return !!c.reg740; } },
    { k: 'lgpd', nome: 'LGPD', f: function (c) { return c.lgpd.length > 0; } }
  ];
  function matriz() {
    var h = '<thead><tr><th>Função</th>' + NORMAS.map(function (n) { return '<th>' + n.nome + '</th>'; }).join('') + '</tr></thead><tbody>';
    h += CC.FUNCOES.map(function (f) {
      var apagado = filtroFuncao && filtroFuncao !== f.id;
      return '<tr style="opacity:' + (apagado ? .4 : 1) + '"><td><span class="mono" style="color:' + f.cor + '">' + f.id + '</span> ' + f.nome + '</td>' +
        NORMAS.map(function (n) {
          var lista = CC.CONTROLES.filter(function (c) { return c.fn === f.id && n.f(c); });
          if (!lista.length) return '<td class="nada">–</td>';
          var soma = lista.reduce(function (s, c) { return s + (estado.respostas[c.id] || 0); }, 0);
          var pct = Math.round(soma / (lista.length * 4) * 100), cor = corPct(pct);
          return '<td class="cel" data-fn="' + f.id + '" data-k="' + n.k + '" title="Ver os ' + lista.length + ' controles no mapa" style="background:' + cor + '26;color:' + cor + '">' +
            pct + '%<small>' + lista.length + ' controle' + (lista.length > 1 ? 's' : '') + '</small></td>';
        }).join('') + '</tr>';
    }).join('');
    $('#matriz').innerHTML = h + '</tbody>';
  }
  $('#matriz').addEventListener('click', function (e) {
    var td = e.target.closest('td.cel'); if (!td) return;
    filtroFuncao = td.dataset.fn;
    filtroMapa = td.dataset.k === 'reg740' || td.dataset.k === 'lgpd' ? td.dataset.k : null;
    render(); abrir('mapa', true);
  });

  /* ---------- Plano com status ---------- */
  var ONDAS = [
    { p: 'alta', nome: 'Onda 1 · até 30 dias · prioridade alta' },
    { p: 'media', nome: 'Onda 2 · até 60 dias · prioridade média' },
    { p: 'baixa', nome: 'Onda 3 · até 90 dias · prioridade baixa' }
  ];
  var STATUS = { afazer: '○ A fazer', andamento: '◐ Em andamento', concluida: '● Concluída' };
  var PROX = { afazer: 'andamento', andamento: 'concluida', concluida: 'afazer' };

  function plano(res, animar) {
    var todas = res.lacunas.filter(function (l) { return !filtroFuncao || l.c.fn === filtroFuncao; });
    var nC = todas.filter(function (l) { return estado.status[l.c.id] === 'concluida'; }).length;
    var nA = todas.filter(function (l) { return estado.status[l.c.id] === 'andamento'; }).length;
    var tot = todas.length || 1;
    $('#progresso').innerHTML = todas.length ?
      '<div class="l1"><span>Andamento do plano' + (filtroFuncao ? ' · ' + FN[filtroFuncao].nome : '') + '</span><span class="mono">' + nC + ' concluída' + (nC === 1 ? '' : 's') + ' · ' + nA + ' em andamento · ' + (todas.length - nC - nA) + ' a fazer</span></div>' +
      '<div class="trilho"><i style="width:' + (nC / tot * 100) + '%;background:var(--ok)"></i><i style="width:' + (nA / tot * 100) + '%;background:var(--warn)"></i></div>' : '';

    if (!todas.length) { $('#plano').innerHTML = '<div class="vazio">' + (filtroFuncao ? 'Nenhuma lacuna nesta função.' : 'Todos os controles atingem a meta. 🎉 Considere subir o nível-meta.') + '</div>'; return; }
    var n = 0;
    $('#plano').innerHTML = ONDAS.filter(function (o) { return filtroPlano === 'todas' || filtroPlano === o.p; }).map(function (o) {
      var itens = todas.filter(function (l) { return l.prioridade === o.p; });
      var sim = simOnda && ONDAS_SIM[simOnda].indexOf(o.p) >= 0;
      if (!itens.length) return '<div class="onda"><h4>' + o.nome + '</h4><div class="vazio" style="padding:8px 0">Nenhuma ação nesta onda.</div></div>';
      return '<div class="onda"><h4>' + o.nome + ' · ' + itens.length + (sim ? ' <span class="tag" style="color:var(--ok);border-color:rgba(52,211,153,.4)">na simulação</span>' : '') + '</h4>' + itens.map(function (l) {
        var f = FN[l.c.fn], st = estado.status[l.c.id] || 'afazer';
        return '<div class="item' + (st === 'concluida' ? ' feito' : '') + (animar ? ' entra' : '') + '" style="animation-delay:' + Math.min(n++ * 25, 400) + 'ms">' +
          '<div class="niv"><span style="color:' + f.cor + '">' + l.c.id + '</span><br>nível <b>' + l.nivel + '</b> → ' + res.alvo + '</div>' +
          '<div><div class="t">' + esc(l.c.titulo) + '</div><p>' + esc(l.c.acao) + '</p></div>' +
          '<div class="mot">' + (l.naoConforme ? '<span class="tag alta">possível não conformidade</span>' : '') +
          l.motivos.map(function (m) { return '<span class="tag ' + (m === 'Anatel' ? 'anatel' : 'lgpd') + '">' + m + '</span>'; }).join('') +
          '<span class="tag ' + l.prioridade + '">' + l.pontos + ' pts</span>' +
          '<button class="st ' + st + '" data-st="' + l.c.id + '" title="Clique para mudar o status">' + STATUS[st] + '</button></div></div>';
      }).join('') + '</div>';
    }).join('');
  }
  $('#plano').addEventListener('click', function (e) {
    var b = e.target.closest('.st'); if (!b) return;
    var id = b.dataset.st, novo = PROX[estado.status[id] || 'afazer'];
    if (novo === 'afazer') delete estado.status[id]; else estado.status[id] = novo;
    salvar(); plano(CC.calcular(estado), false);
  });
  $('#filtrosPlano').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    filtroPlano = b.dataset.p;
    $$('#filtrosPlano button').forEach(function (x) { x.classList.toggle('ativo', x === b); });
    plano(CC.calcular(estado), true);
  });

  /* ---------- Mapa de referências ---------- */
  function mapa() {
    var termo = ($('#busca').value || '').toLowerCase();
    var cols = [
      { k: 'csf', nome: 'NIST CSF 2.0' }, { k: 'iso', nome: 'ISO 27001' },
      { k: 'reg740', nome: 'Res. Anatel 740' }, { k: 'lgpd', nome: 'LGPD' }
    ];
    var linhas = CC.CONTROLES.filter(function (c) {
      if (filtroFuncao && c.fn !== filtroFuncao) return false;
      if (filtroMapa === 'reg740' && !c.reg740) return false;
      if (filtroMapa === 'lgpd' && !c.lgpd.length) return false;
      if (termo && (c.id + ' ' + c.titulo + ' ' + c.pergunta).toLowerCase().indexOf(termo) < 0) return false;
      return true;
    });
    var h = '<thead><tr><th>Controle</th>' + cols.map(function (c) {
      var filtravel = c.k === 'reg740' || c.k === 'lgpd';
      return '<th class="' + (filtravel ? 'filtro' : '') + (filtroMapa === c.k ? ' on' : '') + '" data-k="' + c.k + '">' + c.nome + (filtravel ? ' ⏷' : '') + '</th>';
    }).join('') + '<th>Nível</th></tr></thead><tbody>';
    h += linhas.map(function (c) {
      var v = estado.respostas[c.id];
      var f = FN[c.fn];
      return '<tr><td><span class="mono" style="color:' + f.cor + '">' + c.id + '</span> ' + esc(c.titulo) + '</td>' +
        '<td>' + c.csf.map(function (x) { return '<span class="tag">' + x + '</span>'; }).join('') + '</td>' +
        '<td>' + c.iso.map(function (x) { return '<span class="tag">' + x + '</span>'; }).join('') + '</td>' +
        '<td>' + (c.reg740 === 'obrigacao' ? '<span class="tag anatel">obrigação</span>' : c.reg740 === 'relacionado' ? '<span class="tag">apoio</span>' : '<span style="color:#5b6478">–</span>') +
        (c.extra ? '<br><small style="color:var(--muted)">' + esc(c.extra) + '</small>' : '') + '</td>' +
        '<td>' + (c.lgpd.length ? c.lgpd.map(function (x) { return '<span class="tag lgpd">' + x + '</span>'; }).join('') : '<span style="color:#5b6478">–</span>') + '</td>' +
        '<td class="nv">' + (typeof v === 'number' ? '<b>' + v + '</b> ' + CC.NIVEIS[v].nome : '<span style="color:#5b6478">sem resposta</span>') + '</td></tr>';
    }).join('');
    if (!linhas.length) h += '<tr><td colspan="6" class="vazio">Nenhum controle encontrado.</td></tr>';
    $('#tabela').innerHTML = h + '</tbody>';
  }
  $('#tabela').addEventListener('click', function (e) {
    var th = e.target.closest('th.filtro'); if (!th) return;
    filtroMapa = filtroMapa === th.dataset.k ? null : th.dataset.k;
    mapa();
  });
  $('#busca').addEventListener('input', mapa);

  /* ---------- Mini-painel ao vivo ---------- */
  function mini(res) {
    var box = $('#mini');
    if (!box.children.length) {
      box.innerHTML = '<small>Maturidade ao vivo</small><div class="mg"><b id="mGeral">0%</b><small id="mFaixa"></small></div>' +
        '<svg id="mRadar" viewBox="0 0 200 180"></svg>' +
        '<small id="mResp"></small><div class="trilho" style="margin:4px 0 10px"><i id="mRespBar" style="width:0;background:var(--accent)"></i></div>' +
        CC.FUNCOES.map(function (f) {
          return '<div class="linha" data-fn="' + f.id + '"><span>' + f.nome + '</span><div class="trilho"><i style="width:0;background:' + f.cor + '"></i></div><em></em></div>';
        }).join('');
      box.addEventListener('click', function (e) { var l = e.target.closest('.linha'); if (l) filtrarFuncao(l.dataset.fn); });
      $('#miniBarra').innerHTML = '<b id="bGeral">0%</b><div class="trilho"><i id="bBar" style="width:0;background:var(--accent)"></i></div><span id="bResp"></span>';
    }
    var fx = CC.faixa(res.geral);
    contar($('#mGeral'), res.geral, '%'); $('#mGeral').style.color = fx.cor; $('#mFaixa').textContent = fx.nome;
    contar($('#bGeral'), res.geral, '%'); $('#bGeral').style.color = fx.cor;
    $('#mResp').textContent = res.respondidos + ' de ' + res.total + ' respondidos';
    $('#bResp').textContent = res.respondidos + '/' + res.total;
    var pr = res.respondidos / res.total * 100;
    requestAnimationFrame(function () {
      $('#mRespBar').style.width = pr + '%'; $('#bBar').style.width = res.geral + '%';
      res.funcoes.forEach(function (x) {
        var l = $('#mini .linha[data-fn="' + x.f.id + '"]');
        l.querySelector('i').style.width = Math.max(x.pct, 2) + '%';
        l.querySelector('em').textContent = x.pct + '%';
        l.style.opacity = filtroFuncao && filtroFuncao !== x.f.id ? .45 : 1;
      });
    });
    // mini radar
    var n = res.funcoes.length, cx = 100, cy = 92, R = 70, h = '';
    function p(i, v) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + R * v * Math.cos(a), cy + R * v * Math.sin(a)].join(','); }
    [1, .5].forEach(function (k) { h += '<polygon points="' + res.funcoes.map(function (_, i) { return p(i, k); }).join(' ') + '" fill="none" stroke="#1f2a3d"/>'; });
    h += '<polygon points="' + res.funcoes.map(function (_, i) { return p(i, res.alvo / 4); }).join(' ') + '" fill="none" stroke="#5b6478" stroke-dasharray="3 3"/>';
    h += '<polygon points="' + res.funcoes.map(function (x, i) { return p(i, Math.max(x.media, .04) / 4); }).join(' ') + '" fill="rgba(56,189,248,.25)" stroke="#38bdf8" stroke-width="1.5"/>';
    res.funcoes.forEach(function (x, i) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n;
      h += '<text x="' + (cx + (R + 14) * Math.cos(a)) + '" y="' + (cy + (R + 14) * Math.sin(a) + 4) + '" text-anchor="middle" fill="' + x.f.cor + '" font-size="10" font-family="Consolas,monospace">' + x.f.id + '</text>';
    });
    $('#mRadar').innerHTML = h;
  }

  /* ---------- Render geral ---------- */
  function render(opts) {
    opts = opts || {};
    var res = CC.calcular(estado), sim = simular(res);
    ultimoRes = res;
    marcarRespostas();

    // filtro de função: chips e grupos do questionário
    $$('#fnbar .chipfn').forEach(function (b) { b.classList.toggle('on', (b.dataset.fn || null) === filtroFuncao); });
    $$('.grupo').forEach(function (g) { g.hidden = !!filtroFuncao && g.dataset.grupo !== filtroFuncao; });

    $('#prog').textContent = res.respondidos + '/' + res.total;
    CC.FUNCOES.forEach(function (f) {
      var lista = CC.CONTROLES.filter(function (c) { return c.fn === f.id; });
      var ok = lista.filter(function (c) { return typeof estado.respostas[c.id] === 'number'; }).length;
      $('[data-gp="' + f.id + '"]').textContent = ok + '/' + lista.length + ' respondidos';
    });

    // KPIs
    var fx = CC.faixa(res.geral);
    var pior = res.funcoes.slice().sort(function (a, b) { return a.pct - b.pct; })[0];
    contar($('#kGeral'), res.geral, '%'); $('#kGeral').style.color = fx.cor;
    $('#kGeralDet').innerHTML = fx.nome + (sim ? ' <span class="delta">→ ' + sim.geral + '% (+' + (sim.geral - res.geral) + ' p.p.)</span>' : '');
    contar($('#kResp'), res.respondidos); $('#kTotal').textContent = res.total;
    $('#kRespDet').textContent = res.respondidos < res.total ? 'sem resposta conta como nível 0' : 'avaliação completa';
    if (res.aplica740) {
      contar($('#kNC'), res.naoConformes);
      $('#kNCDet').innerHTML = 'obrigações abaixo do nível 2' + (sim ? ' <span class="delta">→ ' + sim.naoConformes + '</span>' : '');
    } else { $('#kNC')._v = 0; $('#kNC').textContent = '–'; $('#kNCDet').textContent = 'Res. 740 não se aplica ao perfil'; }
    $('#kNC').style.color = res.aplica740 && res.naoConformes ? 'var(--bad)' : 'var(--ok)';
    $('#kPior').textContent = pior.f.nome; $('#kPior').style.color = pior.f.cor;
    $('#kPiorDet').textContent = pior.pct + '% de maturidade';
    $('#legSim').innerHTML = sim ? '<b style="color:var(--ok)">verde tracejado = projeção</b> · ' : '';

    radar(res, sim);
    frameworks(res, sim);
    matriz();
    plano(res, opts.animarPlano);
    mapa();
    mini(res);

    var nome = estado.perfil.nome || 'Organização não informada';
    $('#printCab').innerHTML = '<h2>Relatório de maturidade cibernética · ' + esc(nome) + '</h2><p class="sub">Gerado em ' + new Date().toLocaleDateString('pt-BR') + ' · Central de Segurança Cibernética · módulo Governar</p>';
  }

  /* ---------- Abas ---------- */
  function abrir(aba, rolar) {
    $$('.abas button').forEach(function (b) { b.classList.toggle('ativa', b.dataset.aba === aba); });
    $$('.aba').forEach(function (s) { s.hidden = s.id !== aba; });
    if (history.replaceState) history.replaceState(null, '', location.pathname + location.search + '#' + aba);
    if (aba === 'resultado' && ultimoRes) {          // replay das animações ao entrar no resultado
      radarVals = null; radarSim = null;
      $('#kGeral')._v = 0;
      $$('#frameworks .barra i').forEach(function (i) { i.style.width = '0'; });
      render({ animarPlano: true });
    }
    if (rolar) window.scrollTo({ top: $('.abas').offsetTop - 70, behavior: REDUZ ? 'auto' : 'smooth' });
  }
  $$('.abas button').forEach(function (b) { b.addEventListener('click', function () { abrir(b.dataset.aba); }); });
  $$('[data-ir]').forEach(function (b) { b.addEventListener('click', function () { abrir(b.dataset.ir, true); }); });

  /* ---------- Ações ---------- */
  $('#btnExemplo').addEventListener('click', function () {
    if (Object.keys(estado.respostas).length && !confirm('Substituir suas respostas pelo exemplo fictício?')) return;
    estado = clonar(CC.EXEMPLO); estado.status = {}; salvar(); preencherPerfil(); render(); abrir('resultado');
  });
  $('#sairExemplo').addEventListener('click', function () {
    modoExemplo = false; estado = novoEstado(); salvar(); preencherPerfil(); render(); abrir('questionario');
  });
  $('#btnLimpar').addEventListener('click', function () {
    if (!confirm('Apagar todas as respostas deste navegador?')) return;
    estado = novoEstado(); modoExemplo = false; filtroFuncao = null;
    try { localStorage.removeItem(CC.STORAGE); } catch (e) {}
    history.replaceState(null, '', location.pathname);
    preencherPerfil(); render(); abrir('questionario');
  });
  $('#btnExportar').addEventListener('click', function () {
    var dados = { ferramenta: 'Central de Segurança Cibernética · Governar', versao: 2, exportado: new Date().toISOString(), perfil: estado.perfil, respostas: estado.respostas, status: estado.status };
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' }));
    a.download = 'avaliacao-cibernetica-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
  function importar(d) {
    if (!d || typeof d.respostas !== 'object' || d.respostas === null) throw new Error('sem respostas');
    var resp = {}, st = {};
    CC.CONTROLES.forEach(function (c) {
      var v = d.respostas[c.id]; if (v === 0 || v === 1 || v === 2 || v === 3 || v === 4) resp[c.id] = v;
      var s = d.status && d.status[c.id]; if (s === 'andamento' || s === 'concluida') st[c.id] = s;
    });
    var p = d.perfil || {};
    return { perfil: {
      nome: String(p.nome || '').slice(0, 60),
      porte: ['grande', 'pequeno', 'fora'].indexOf(p.porte) >= 0 ? p.porte : 'grande',
      dadosPessoais: p.dadosPessoais !== false,
      alvo: [2, 3, 4].indexOf(p.alvo) >= 0 ? p.alvo : 3 }, respostas: resp, status: st };
  }
  CC._importar = importar; // exposto para teste
  $('#arquivo').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return;
    var leitor = new FileReader();
    leitor.onload = function () {
      try { estado = importar(JSON.parse(leitor.result)); modoExemplo = false; salvar(); preencherPerfil(); render(); abrir('resultado'); }
      catch (e) { alert('Arquivo inválido: use um JSON exportado por esta ferramenta.'); }
    };
    leitor.readAsText(f);
    this.value = '';
  });
  $('#btnImprimir').addEventListener('click', function () { abrir('resultado'); setTimeout(function () { window.print(); }, 700); });

  /* ---------- Início ---------- */
  montarFnbar();
  montarPerguntas();
  preencherPerfil();
  render();
  var inicial = (location.hash || '').slice(1);
  abrir(['questionario', 'resultado', 'mapa'].indexOf(inicial) >= 0 ? inicial : (modoExemplo ? 'resultado' : 'questionario'));
})();
