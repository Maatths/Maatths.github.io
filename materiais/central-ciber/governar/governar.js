/* Módulo Governar: questionário, cálculo, gráficos e plano de ação. Tudo local, sem rede. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var FN = {}; CC.FUNCOES.forEach(function (f) { FN[f.id] = f; });

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function novoEstado() { return { perfil: { nome: '', porte: 'grande', dadosPessoais: true, alvo: 3 }, respostas: {} }; }
  function clonar(o) { return JSON.parse(JSON.stringify(o)); }

  var estado, modoExemplo = false;
  var params = new URLSearchParams(location.search);
  try { estado = JSON.parse(localStorage.getItem(CC.STORAGE)); } catch (e) { estado = null; }
  if (params.get('exemplo') === '1') { estado = clonar(CC.EXEMPLO); modoExemplo = true; }
  if (!estado || !estado.perfil) estado = novoEstado();

  function salvar() {
    if (modoExemplo) { modoExemplo = false; $('#banner').hidden = true; history.replaceState(null, '', location.pathname); }
    estado.atualizado = new Date().toISOString();
    try { localStorage.setItem(CC.STORAGE, JSON.stringify(estado)); } catch (e) {}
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
      return '<div class="grupo" style="--c:' + f.cor + '">' +
        '<div class="grupo-cab"><span class="fid">' + f.id + '</span><h2>' + f.nome + '</h2><span class="d">' + f.desc + '</span><span class="gp" data-gp="' + f.id + '"></span></div>' +
        lista.map(function (c) {
          return '<div class="q" id="q-' + c.id + '">' +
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
      estado.respostas[e.target.name] = +e.target.value;
      salvar(); render();
    });
  }

  function marcarRespostas() {
    CC.CONTROLES.forEach(function (c) {
      var v = estado.respostas[c.id];
      $$('input[name="' + c.id + '"]').forEach(function (i) { i.checked = +i.value === v; });
      $('#q-' + c.id).classList.toggle('feita', typeof v === 'number');
    });
  }

  /* ---------- Radar ---------- */
  function radar(res) {
    var cx = 210, cy = 195, R = 140, n = res.funcoes.length, h = '';
    function p(i, v) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + R * v * Math.cos(a), cy + R * v * Math.sin(a)]; }
    for (var k = 1; k <= 4; k++) {
      h += '<polygon points="' + res.funcoes.map(function (_, i) { return p(i, k / 4).join(','); }).join(' ') + '" fill="none" stroke="#1f2a3d"/>';
      h += '<text x="' + (cx + 4) + '" y="' + (cy - R * k / 4 + 12) + '" fill="#5b6478" font-size="10" font-family="Consolas,monospace">' + k + '</text>';
    }
    res.funcoes.forEach(function (_, i) { var q = p(i, 1); h += '<line x1="' + cx + '" y1="' + cy + '" x2="' + q[0] + '" y2="' + q[1] + '" stroke="#1f2a3d"/>'; });
    h += '<polygon points="' + res.funcoes.map(function (_, i) { return p(i, res.alvo / 4).join(','); }).join(' ') + '" fill="none" stroke="#8b93a7" stroke-dasharray="5 4"/>';
    h += '<polygon points="' + res.funcoes.map(function (x, i) { return p(i, Math.max(x.media, 0.03) / 4).join(','); }).join(' ') + '" fill="rgba(56,189,248,.22)" stroke="#38bdf8" stroke-width="2"/>';
    res.funcoes.forEach(function (x, i) {
      var q = p(i, x.media / 4), l = p(i, 1.2);
      h += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="4.5" fill="' + x.f.cor + '"/>';
      h += '<text x="' + l[0] + '" y="' + (l[1] - 2) + '" text-anchor="middle" fill="#e6e9ef" font-size="13" font-weight="700">' + x.f.nome + '</text>' +
        '<text x="' + l[0] + '" y="' + (l[1] + 14) + '" text-anchor="middle" fill="' + x.f.cor + '" font-size="12" font-family="Consolas,monospace">' + x.media.toFixed(1) + ' · ' + x.pct + '%</text>';
    });
    $('#radar').innerHTML = h;
  }

  /* ---------- Plano ---------- */
  var filtroPlano = 'todas';
  var ONDAS = [
    { p: 'alta', nome: 'Onda 1 · até 30 dias · prioridade alta' },
    { p: 'media', nome: 'Onda 2 · até 60 dias · prioridade média' },
    { p: 'baixa', nome: 'Onda 3 · até 90 dias · prioridade baixa' }
  ];
  function plano(res) {
    if (!res.lacunas.length) { $('#plano').innerHTML = '<div class="vazio">Todos os controles atingem a meta. 🎉 Considere subir o nível-meta.</div>'; return; }
    var html = ONDAS.filter(function (o) { return filtroPlano === 'todas' || filtroPlano === o.p; }).map(function (o) {
      var itens = res.lacunas.filter(function (l) { return l.prioridade === o.p; });
      if (!itens.length) return '<div class="onda"><h4>' + o.nome + '</h4><div class="vazio" style="padding:8px 0">Nenhuma ação nesta onda.</div></div>';
      return '<div class="onda"><h4>' + o.nome + ' · ' + itens.length + '</h4>' + itens.map(function (l) {
        var f = FN[l.c.fn];
        return '<div class="item"><div class="niv"><span style="color:' + f.cor + '">' + l.c.id + '</span><br>nível <b>' + l.nivel + '</b> → ' + res.alvo + '</div>' +
          '<div><div class="t">' + esc(l.c.titulo) + '</div><p>' + esc(l.c.acao) + '</p></div>' +
          '<div class="mot">' + (l.naoConforme ? '<span class="tag alta">possível não conformidade</span>' : '') +
          l.motivos.map(function (m) { return '<span class="tag ' + (m === 'Anatel' ? 'anatel' : 'lgpd') + '">' + m + '</span>'; }).join('') +
          '<span class="tag ' + l.prioridade + '">' + l.pontos + ' pts</span></div></div>';
      }).join('') + '</div>';
    }).join('');
    $('#plano').innerHTML = html;
  }
  $('#filtrosPlano').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    filtroPlano = b.dataset.p;
    $$('#filtrosPlano button').forEach(function (x) { x.classList.toggle('ativo', x === b); });
    render();
  });

  /* ---------- Mapa de referências ---------- */
  var filtroMapa = null;
  function mapa() {
    var termo = ($('#busca').value || '').toLowerCase();
    var cols = [
      { k: 'csf', nome: 'NIST CSF 2.0' }, { k: 'iso', nome: 'ISO 27001' },
      { k: 'reg740', nome: 'Res. Anatel 740' }, { k: 'lgpd', nome: 'LGPD' }
    ];
    var linhas = CC.CONTROLES.filter(function (c) {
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

  /* ---------- Render geral ---------- */
  function render() {
    var res = CC.calcular(estado);
    marcarRespostas();
    $('#prog').textContent = res.respondidos + '/' + res.total;
    CC.FUNCOES.forEach(function (f) {
      var lista = CC.CONTROLES.filter(function (c) { return c.fn === f.id; });
      var ok = lista.filter(function (c) { return typeof estado.respostas[c.id] === 'number'; }).length;
      $('[data-gp="' + f.id + '"]').textContent = ok + '/' + lista.length + ' respondidos';
    });

    var fx = CC.faixa(res.geral);
    var pior = res.funcoes.slice().sort(function (a, b) { return a.pct - b.pct; })[0];
    $('#kpis').innerHTML =
      '<div class="kpi"><small>Maturidade geral</small><b style="color:' + fx.cor + '">' + res.geral + '%</b><div class="det">' + fx.nome + '</div></div>' +
      '<div class="kpi"><small>Controles respondidos</small><b>' + res.respondidos + '<span style="font-size:16px;color:var(--muted)">/' + res.total + '</span></b><div class="det">' + (res.respondidos < res.total ? 'sem resposta conta como nível 0' : 'avaliação completa') + '</div></div>' +
      '<div class="kpi"><small>Possíveis não conformidades Anatel</small><b style="color:' + (res.naoConformes ? 'var(--bad)' : 'var(--ok)') + '">' + (res.aplica740 ? res.naoConformes : '–') + '</b><div class="det">' + (res.aplica740 ? 'obrigações abaixo do nível 2' : 'Res. 740 não se aplica ao perfil') + '</div></div>' +
      '<div class="kpi"><small>Função mais frágil</small><b style="color:' + pior.f.cor + ';font-size:22px">' + pior.f.nome + '</b><div class="det">' + pior.pct + '% de maturidade</div></div>';

    radar(res);

    $('#frameworks').innerHTML = res.frameworks.map(function (fw) {
      var c = fw.cob, cor = c.pct >= 75 ? 'var(--ok)' : c.pct >= 50 ? 'var(--accent)' : c.pct >= 25 ? 'var(--warn)' : 'var(--bad)';
      return '<div class="fw' + (fw.aplica ? '' : ' na') + '"><div class="l1"><span><b style="font-family:var(--sans)">' + fw.nome + '</b> <small>' + fw.sub + '</small></span><b>' + c.ok + '/' + c.total + ' · ' + c.pct + '%</b></div>' +
        '<div class="barra"><i style="width:' + Math.max(c.pct, 1) + '%;background:' + cor + '"></i></div>' +
        (fw.aplica ? '' : '<small>Não se aplica ao perfil escolhido.</small>') + '</div>';
    }).join('') +
      '<p class="sub" style="margin-top:6px">Meta atual: nível <b style="color:var(--text)">' + res.alvo + ' · ' + CC.NIVEIS[res.alvo].nome + '</b>. ' +
      (estado.perfil.porte === 'pequeno' ? 'Prestadoras de Pequeno Porte têm tratamento diferenciado no regulamento; confira quais obrigações se aplicam no texto vigente.' : '') + '</p>';

    plano(res);
    mapa();

    var nome = estado.perfil.nome || 'Organização não informada';
    $('#printCab').innerHTML = '<h2>Relatório de maturidade cibernética · ' + esc(nome) + '</h2><p class="sub">Gerado em ' + new Date().toLocaleDateString('pt-BR') + ' · Central de Segurança Cibernética · módulo Governar</p>';
  }

  /* ---------- Abas ---------- */
  function abrir(aba) {
    $$('.abas button').forEach(function (b) { b.classList.toggle('ativa', b.dataset.aba === aba); });
    $$('.aba').forEach(function (s) { s.hidden = s.id !== aba; });
    if (history.replaceState) history.replaceState(null, '', location.pathname + location.search + '#' + aba);
  }
  $$('.abas button').forEach(function (b) { b.addEventListener('click', function () { abrir(b.dataset.aba); }); });
  $$('[data-ir]').forEach(function (b) { b.addEventListener('click', function () { abrir(b.dataset.ir); window.scrollTo({ top: $('.abas').offsetTop - 70, behavior: 'smooth' }); }); });

  /* ---------- Ações ---------- */
  $('#btnExemplo').addEventListener('click', function () {
    if (Object.keys(estado.respostas).length && !confirm('Substituir suas respostas pelo exemplo fictício?')) return;
    estado = clonar(CC.EXEMPLO); salvar(); preencherPerfil(); render(); abrir('resultado');
  });
  $('#sairExemplo').addEventListener('click', function () {
    modoExemplo = false; estado = novoEstado(); salvar(); preencherPerfil(); render(); abrir('questionario');
  });
  $('#btnLimpar').addEventListener('click', function () {
    if (!confirm('Apagar todas as respostas deste navegador?')) return;
    estado = novoEstado(); modoExemplo = false;
    try { localStorage.removeItem(CC.STORAGE); } catch (e) {}
    history.replaceState(null, '', location.pathname);
    preencherPerfil(); render(); abrir('questionario');
  });
  $('#btnExportar').addEventListener('click', function () {
    var dados = { ferramenta: 'Central de Segurança Cibernética · Governar', versao: 1, exportado: new Date().toISOString(), perfil: estado.perfil, respostas: estado.respostas };
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' }));
    a.download = 'avaliacao-cibernetica-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
  $('#arquivo').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return;
    var leitor = new FileReader();
    leitor.onload = function () {
      try {
        var d = JSON.parse(leitor.result), resp = {};
        if (!d || typeof d.respostas !== 'object') throw new Error('sem respostas');
        CC.CONTROLES.forEach(function (c) { var v = d.respostas[c.id]; if (v === 0 || v === 1 || v === 2 || v === 3 || v === 4) resp[c.id] = v; });
        var p = d.perfil || {};
        estado = { perfil: {
          nome: String(p.nome || '').slice(0, 60),
          porte: ['grande', 'pequeno', 'fora'].indexOf(p.porte) >= 0 ? p.porte : 'grande',
          dadosPessoais: p.dadosPessoais !== false,
          alvo: [2, 3, 4].indexOf(p.alvo) >= 0 ? p.alvo : 3 }, respostas: resp };
        modoExemplo = false; salvar(); preencherPerfil(); render(); abrir('resultado');
      } catch (e) { alert('Arquivo inválido: use um JSON exportado por esta ferramenta.'); }
    };
    leitor.readAsText(f);
    this.value = '';
  });
  $('#btnImprimir').addEventListener('click', function () { abrir('resultado'); setTimeout(function () { window.print(); }, 50); });

  /* ---------- Início ---------- */
  montarPerguntas();
  preencherPerfil();
  render();
  var inicial = (location.hash || '').slice(1);
  abrir(['questionario', 'resultado', 'mapa'].indexOf(inicial) >= 0 ? inicial : (modoExemplo ? 'resultado' : 'questionario'));
})();
