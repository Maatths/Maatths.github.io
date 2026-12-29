/* Laboratório Purple Team · benchmark: autoavaliação contra referências públicas e medição ao vivo das regras */
(function () {
  'use strict';
  var E = window.PT_ESTADO, C = window.PT_PLACAR, $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var SIT = { sim: ['Cobre', '✓', '#34d399'], parte: ['Cobre em parte', '~', '#fbbf24'], nao: ['Fica de fora', '✕', '#f43f5e'] };
  var N115 = 'https://csrc.nist.gov/pubs/sp/800/115/final', CSF = 'https://nvlpubs.nist.gov/nistpubs/CSWP/NIST.CSWP.29.pdf';
  var IT = [
    ['sim', 'MITRE ATT&CK', 'Técnicas oficiais e cobertura declarada com cuidado', 'Doze técnicas com ID oficial, uma por tática, e base atualizada toda semana. A nota vale só para esses passos, e o projeto diz isso.', 'Cada técnica é testada de um jeito só. A própria MITRE lembra que cobrir todas as variações é irreal.', 'ATT&CK: Design and Philosophy, 2020', 'https://attack.mitre.org/docs/ATTACK_Design_and_Philosophy_March_2020.pdf'],
    ['sim', 'Sigma', 'Regras no formato aberto', 'As regras têm título, fonte de log e condição, os campos obrigatórios. Também foram lidas sem erro pela biblioteca pySigma.', 'Parte dos nomes de campo é deste laboratório e pede mapeamento para usar num SIEM.', 'Sigma Specification 2.1.0', 'https://raw.githubusercontent.com/SigmaHQ/sigma-specification/main/specification/sigma-rules-specification.md'],
    ['parte', 'Sigma', 'Correlações entre eventos', 'O motor aceita contagem de eventos, contagem de valores e eventos diferentes na mesma janela de tempo.', 'São 3 dos 7 tipos da especificação. Faltam ordem temporal, soma, média e percentil.', 'Sigma Correlation Rules 2.1.0', 'https://raw.githubusercontent.com/SigmaHQ/sigma-specification/main/specification/sigma-correlation-rules-specification.md'],
    ['sim', 'NIST SP 800-115', 'Análise e relatório depois do teste', 'O relatório traz resultado por passo, motivo dos alarmes falsos, prioridade e próxima ação.', 'A análise é de um caso simulado, sem ativo real para corrigir.', 'NIST SP 800-115', N115],
    ['parte', 'NIST SP 800-115', 'Planejamento', 'O plano define alvo, objetivo, passos e rastros esperados.', 'Não há aprovação nem regras de engajamento, porque nenhum sistema é tocado.', 'NIST SP 800-115', N115],
    ['parte', 'NIST SP 800-115', 'Execução', 'O ataque anda por uma linha do tempo e gera os logs de cada passo.', 'A execução é simulada. Nada é explorado de verdade.', 'NIST SP 800-115', N115],
    ['parte', 'NIST SP 800-53', 'Exercício de red team, CA-8(2)', 'Simula um adversário e avalia a capacidade de detectar.', 'Faltam pessoas, processo e engenharia social, que fazem parte de um exercício real.', 'NIST SP 800-53 Rev. 5', 'https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final'],
    ['parte', 'NIST CSF 2.0', 'Monitoramento contínuo, DE.CM', 'Oito fontes de log, de rede, servidores, contas e serviços, que podem ser ligadas e desligadas.', 'Não inclui ambiente físico nem provedores externos.', 'NIST CSF 2.0', CSF],
    ['parte', 'NIST CSF 2.0', 'Análise de eventos, DE.AE', 'Correlaciona eventos e separa ataque de rotina, com o motivo de cada alarme falso.', 'Não estima impacto nem declara incidente. Essa parte está na Central de Segurança Cibernética.', 'NIST CSF 2.0', CSF],
    ['parte', 'TIBER-EU', 'Purple teaming no fim do teste', 'A linha do tempo mostra as ações dos dois lados, e dá para testar cenários alternativos.', 'O guia trata de equipes reais trabalhando juntas depois de um red team. Aqui é uma pessoa só.', 'BCE, Purple Teaming Guidance, 2025', 'https://www.ecb.europa.eu/pub/pdf/annex/ecb.tiber_eu_purple_best_practices_2025.en.pdf'],
    ['parte', 'Palantir ADS', 'Documentação de cada alerta', 'Há objetivo, técnica, alarmes falsos medidos e validação por reteste.', 'Faltam plano de resposta por alerta e revisão por outra pessoa.', 'ADS Framework', 'https://github.com/palantir/alerting-detection-strategy-framework/blob/master/ADS-Framework.md'],
    ['parte', 'DeTT&CT', 'Separar ter o log de detectar', 'O placar distingue "sem visibilidade" de "não detectado".', 'Não dá nota à qualidade da fonte, como completude e retenção.', 'DeTT&CT, guia de uso', 'https://github.com/rabobank-cdc/DeTTECT/wiki/How-to-use-the-framework'],
    ['parte', 'Summiting the Pyramid', 'Robustez da detecção', 'Cada regra é testada em três níveis de furtividade, e o editor avisa quando ela só decora um valor deste ataque.', 'Não usa a escala de robustez do projeto.', 'Center for Threat-Informed Defense, 2026', 'https://ctid.mitre.org/blog/2026/09/10/summiting-the-pyramid-2026/'],
    ['parte', 'VECTR', 'Registro e comparação de resultados', 'Até 12 rodadas gravadas, com antes e depois e lista de lacunas.', 'Fica num navegador só, sem equipe nem histórico compartilhado.', 'VECTR, registro de resultados', 'https://docs.vectr.io/user/recording-outcomes/'],
    ['nao', 'Atomic Red Team e Apache Caldera', 'Executar técnicas num ambiente', 'Nenhuma. Foi uma escolha: o projeto é público e não traz comando de ataque.', 'Seria preciso um laboratório isolado e autorizado.', 'Atomic Red Team', 'https://github.com/redcanaryco/atomic-red-team']
  ];
  var esc = E.esc, ord = { sim: 0, parte: 1, nao: 2 };
  function n(k) { return IT.filter(function (i) { return i[0] === k; }).length; }
  $('#placarB').innerHTML = Object.keys(SIT).map(function (k) { return '<div style="--e:' + SIT[k][2] + '"><b>' + n(k) + '</b><span>' + SIT[k][1] + ' ' + SIT[k][0].toLowerCase() + '</span></div>'; }).join('');
  $('#lista').innerHTML = IT.slice().sort(function (a, b) { return ord[a[0]] - ord[b[0]]; }).map(function (i) { var s = SIT[i[0]]; return '<details data-s="' + i[0] + '" style="--e:' + s[2] + '"><summary><span><small>' + esc(i[1]) + '</small><b>' + esc(i[2]) + '</b></span><span class="sel-b"><i aria-hidden="true">' + s[1] + '</i>' + s[0] + '</span></summary><div class="den"><p><b>O que o laboratório tem</b>' + esc(i[3]) + '</p><p><b>O que falta</b>' + esc(i[4]) + '</p><p class="fo">Fonte: <a href="' + i[6] + '" target="_blank" rel="noopener">' + esc(i[5]) + ' ↗</a></p></div></details>'; }).join('');
  $('#filtro').innerHTML = [['', 'Todos', IT.length]].concat(Object.keys(SIT).map(function (k) { return [k, SIT[k][0], n(k)]; })).map(function (f, i) { return '<button class="btn" data-s="' + f[0] + '" aria-pressed="' + !i + '">' + f[1] + ' (' + f[2] + ')</button>'; }).join('');
  $('#filtro').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; $$('#filtro button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); $$('#lista details').forEach(function (d) { d.hidden = !!b.dataset.s && d.dataset.s !== b.dataset.s; }); rot(); };
  function visiveis() { return $$('#lista details').filter(function (d) { return !d.hidden; }); }
  function rot() { $('#abreTudo').textContent = visiveis().every(function (d) { return d.open; }) ? 'Fechar todos' : 'Abrir todos'; }
  $('#abreTudo').onclick = function () { var v = visiveis(), a = !v.every(function (d) { return d.open; }); v.forEach(function (d) { d.open = a; }); rot(); };
  $$('#lista details').forEach(function (d) { d.addEventListener('toggle', rot); });

  $('#tabF').innerHTML = '<thead><tr><th></th><th>Este laboratório</th><th>Atomic Red Team</th><th>Apache Caldera</th><th>VECTR</th></tr></thead><tbody>' + [
    ['Para que serve', 'Aprender e medir o ciclo purple team', 'Biblioteca de testes ligados ao ATT&CK', 'Emulação automatizada de adversários', 'Registro e acompanhamento de testes'],
    ['Executa técnicas de verdade?', 'Não, só simula os rastros', 'Sim', 'Sim, por agentes', 'O foco é registrar, mas gera casos de teste executáveis'],
    ['Mede detecção?', 'Sim, com gabarito e três níveis', 'Registra a execução', 'Registra a operação e gera relatórios', 'Sim, com resultados como bloqueado, alertado ou registrado'],
    ['Precisa instalar?', 'Não, abre no navegador', 'Sim', 'Sim', 'Sim'],
    ['Uso em ambiente real', 'Não', 'Sim, com autorização', 'Sim, com autorização', 'Sim']
  ].map(function (l) { return '<tr>' + l.map(function (c, i) { return i ? '<td>' + c + '</td>' : '<td><b>' + c + '</b></td>'; }).join('') + '</tr>'; }).join('') + '</tbody>';

  /* ---------- medição: 20 cenários sorteados, regras cruas contra ajustadas ---------- */
  var L = [['crua', 'Regras cruas', '#fb923c'], ['ajustada', 'Regras ajustadas', '#38bdf8']], res = { crua: [], ajustada: [] }, rodando = 0, Q = 20;
  function med(v) { var s = v.slice().sort(function (a, b) { return a - b; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  function painel(oy, tit, max, ticks, suf, campo) {
    var x0 = 150, x1 = 720, X = function (v) { return x0 + (x1 - x0) * v / max; }, h = '<text x="0" y="' + (oy + 4) + '" font-size="14" font-weight="600" fill="#ece8f4">' + tit + '</text>';
    ticks.forEach(function (t) { h += '<line x1="' + X(t) + '" x2="' + X(t) + '" y1="' + (oy + 16) + '" y2="' + (oy + 104) + '" stroke="#2a2140"/><text x="' + X(t) + '" y="' + (oy + 122) + '" text-anchor="middle" font-size="12" fill="#9a92b0">' + t + suf + '</text>'; });
    L.forEach(function (l, k) {
      var y = oy + 38 + k * 44, r = res[l[0]], pilha = {}; h += '<text x="0" y="' + (y + 4) + '" font-size="13" fill="#9a92b0">' + l[1] + '</text>';
      r.forEach(function (q, i) { var v = q[campo], c = Math.round(X(v) / 9), z = pilha[c] = (pilha[c] || 0) + 1, dy = (z % 2 ? 1 : -1) * (z >> 1) * 3.4; h += '<circle class="' + (i === r.length - 1 ? 'pt' : '') + '" cx="' + X(v) + '" cy="' + (y + Math.max(-18, Math.min(18, dy))) + '" r="5" fill="' + l[2] + '" stroke="#140f22" stroke-width="1.5"><title>' + q.s + ': ' + v + suf + '</title></circle>'; });
    });
    return h;
  }
  function graf() {
    var mx = Math.max(80, Math.ceil(Math.max.apply(null, [0].concat(res.crua.concat(res.ajustada).map(function (q) { return q.f; }))) / 20) * 20), tk = [0, mx / 4, mx / 2, 3 * mx / 4, mx];
    $('#graf').innerHTML = '<svg viewBox="0 0 750 292" role="img" aria-label="Cobertura e alarmes falsos das regras cruas e ajustadas em cada cenário. O resumo está no texto abaixo.">' + painel(14, 'Cobertura dos 12 passos', 100, [0, 25, 50, 75, 100], '%', 'c') + painel(164, 'Alarmes falsos no nível normal', mx, tk, '', 'f') + '</svg>';
  }
  graf();
  $('#medir').onclick = function () {
    if (rodando) return; rodando = 1; res = { crua: [], ajustada: [] }; var b = this, i = 0; b.disabled = true;
    (function prox() {
      var s = 'bench-' + Math.random().toString(36).slice(2, 8);
      L.forEach(function (l) { var a = C.avaliar({ semente: s, passos: E.TODOS.slice(), regras: E.prontas(l[0]), fontes: {} }); res[l[0]].push({ s: s, c: Math.round(100 * a.cobertura), f: a.falsos }); });
      i++; graf(); $('#medTxt').textContent = 'Cenário ' + i + ' de ' + Q + '…';
      if (i < Q) return setTimeout(prox, 30);
      rodando = 0; b.disabled = false; b.textContent = '↺ Medir de novo';
      var f = function (k, c, u) { var v = res[k].map(function (q) { return q[c]; }), a = Math.min.apply(null, v), z = Math.max.apply(null, v); return a === z ? a + u + ' em todos' : 'de ' + a + u + ' a ' + z + u + ', mediana ' + med(v).toLocaleString('pt-BR') + u; };
      $('#medTxt').textContent = 'Regras cruas: cobertura ' + f('crua', 'c', '%') + '; alarmes falsos ' + f('crua', 'f', '') + '. Regras ajustadas: cobertura ' + f('ajustada', 'c', '%') + '; alarmes falsos ' + f('ajustada', 'f', '') + '. Todos os cenários saem do mesmo gerador, então isso mede estabilidade, não desempenho numa rede real.';
    })();
  };
  addEventListener('scroll', function () { var h = document.documentElement; $('#progresso').style.width = (100 * h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) + '%'; }, { passive: true });
  window.PTB_ = { IT: IT, get res() { return res; } };
})();
