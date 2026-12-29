/* Laboratório Purple Team · documentação interativa */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); }, CALMO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var V = '#f43f5e', A = '#38bdf8', R = '#a855f7';
  var NOS = [
    { c: V, r: 'vermelho', t: 'Plano do ataque', d: 'Doze passos de um adversário fictício, um por tática, com técnicas reais do MITRE ATT&CK. Cada passo traz objetivo, rastros esperados e uma ideia de detecção.', e: 'Um GitHub Action atualiza a base do ATT&CK toda semana.', u: '../#plano', b: 'Ver o plano' },
    { c: V, r: 'vermelho', t: 'Gerador de logs', d: 'A partir de um nome de cenário, cria a rotina da operadora e os rastros do ataque em três níveis: barulhento, normal e furtivo. O mesmo nome gera sempre os mesmos logs.', e: 'A rotina inclui situações legítimas que parecem ataque, como o backup noturno e a varredura contratada.', u: '../vermelho/', b: 'Rodar o ataque' },
    { c: A, r: 'azul', t: 'Regras de detecção', d: 'Regras no formato Sigma, editadas na própria página. Cada passo tem uma versão crua, que erra de propósito, e uma ajustada.', e: 'O editor aponta a linha com erro e sugere campos do log.', u: '../azul/', b: 'Escrever regras' },
    { c: A, r: 'azul', t: 'Motor de detecção', d: 'Lê as regras e as roda sobre os logs, inclusive correlações que contam eventos numa janela de tempo. O motor não vê o gabarito.', e: 'O gabarito fica separado e só entra depois, para dizer o que foi acerto e o que foi alarme falso.', u: '../azul/', b: 'Ver os alertas' },
    { c: R, r: 'roxo', t: 'Placar', d: 'Roda as regras nos três níveis, dá uma situação a cada passo, compara rodadas e monta a lista de lacunas por prioridade.', e: 'Uma lacuna só fecha quando a detecção passa no reteste.', u: '../placar/', b: 'Abrir o placar' },
    { c: R, r: 'roxo', t: 'Relatório', d: 'Junta tudo num resumo para a gestão, com linha do tempo, antes e depois e próximos passos. Também sai em PDF.', e: 'Sugere um nível para o controle DE-3 da Central de Segurança Cibernética, sem mudar as respostas.', u: '../relatorio/', b: 'Ver o relatório' }
  ];
  var sel = 0, tT = null;
  $('#fluxo').innerHTML = NOS.map(function (n, i) { return '<button class="no-f" style="--c:' + n.c + '" data-i="' + i + '"><small>' + (i + 1) + ' · ' + n.r + '</small><b>' + n.t + '</b></button>'; }).join('');
  function no(i) {
    sel = i; var n = NOS[i]; [].forEach.call($('#fluxo').children, function (b, k) { b.classList.toggle('sel', k === i); b.setAttribute('aria-pressed', k === i); });
    $('#no').innerHTML = '<h3>' + (i + 1) + '. ' + n.t + '</h3><p>' + n.d + '</p><p>' + n.e + '</p><p><a href="' + n.u + '">' + n.b + ' →</a></p>';
    $('#no').style.borderLeft = '4px solid ' + n.c; $('#no').style.animation = 'none'; void $('#no').offsetWidth; $('#no').style.animation = '';
  }
  function parar() { clearInterval(tT); tT = null; $('#tocar').textContent = '▶ Percorrer'; }
  $('#fluxo').onclick = function (e) { var b = e.target.closest('button'); if (b) { parar(); no(+b.dataset.i); } };
  $('#tocar').onclick = function () { if (tT) return parar(); no(0); this.textContent = '■ Parar'; tT = setInterval(function () { if (sel >= NOS.length - 1) return parar(); no(sel + 1); }, 2600); };
  no(0);

  /* calculadora */
  var EST = [['detectado', 'Detectado', '✓', '#34d399'], ['parcial', 'Parcial', '~', '#fbbf24'], ['nao', 'Não detectado', '✕', '#f43f5e'], ['sem', 'Sem visibilidade', '?', '#7c7299']], q = { detectado: 4, parcial: 8, nao: 0, sem: 0 };
  $('#ctrl').innerHTML = EST.map(function (e) { return '<div style="--e:' + e[3] + '"><span><span class="ic" aria-hidden="true">' + e[2] + '</span>' + e[1] + '</span><button class="btn" data-e="' + e[0] + '" data-d="-1" aria-label="Menos ' + e[1] + '">−</button><output></output><button class="btn" data-e="' + e[0] + '" data-d="1" aria-label="Mais ' + e[1] + '">+</button><i></i></div>'; }).join('');
  function conta() {
    [].forEach.call($('#ctrl').children, function (l, i) { var v = q[EST[i][0]], b = l.querySelectorAll('button'); l.querySelector('output').textContent = v; l.querySelector('i').style.width = 100 * v / 12 + '%'; b[0].disabled = !v; b[1].disabled = v === 12; });
    $('#cNota').textContent = Math.round(100 * (q.detectado + q.parcial / 2) / 12) + '%'; $('#cTexto').textContent = '(' + q.detectado + (q.detectado === 1 ? ' detectado + ' : ' detectados + ') + q.parcial + (q.parcial === 1 ? ' parcial ÷ 2)' : ' parciais ÷ 2)')+ ' ÷ 12 passos';
  }
  /* o total fica em 12: o que entra numa situação sai de outra */
  $('#ctrl').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return; var k = b.dataset.e, d = +b.dataset.d, ordem = EST.map(function (x) { return x[0]; }).filter(function (x) { return x !== k; }), o;
    if (d > 0) o = ordem.sort(function (x, y) { return q[y] - q[x]; })[0]; else o = k === 'nao' ? 'parcial' : 'nao';
    q[k] += d; q[o] -= d; conta();
  };
  conta();

  var FASES = [
    ['Fundação e plano', 'Matriz completa do ATT&CK, adversário fictício e cadeia de 12 passos.', 'Atualização semanal da base rodando sozinha no GitHub Actions.'],
    ['Lado vermelho', 'Gerador de logs e rodada de ataque numa linha do tempo ao vivo.', '7.113 conferências em 40 cenários e três níveis, sem falha na versão final.'],
    ['Lado azul', 'Editor de regras Sigma, motor de detecção e gabarito.', '4.455 conferências contra uma contagem feita à parte, sem falha. As regras prontas também foram lidas sem erro pelo pySigma.'],
    ['Placar purple', 'Cobertura, comparação de rodadas e lista de lacunas.', '90 combinações de cenário, regras e fontes de log bateram com um cálculo independente.'],
    ['Fechamento', 'Relatório do exercício, ligação com a Central e esta documentação.', '198 conferências em 16 cenários e em casos com defeito, sem falha. Os números batem com os do placar e as respostas da Central não mudam.']
  ];
  FASES.push(['Revisão e interação', 'Modo Duelo, missões, atalhos de teclado, benchmark, briefing e carrossel.', 'Os números do duelo batem com os do placar, e cada atalho e cada missão foi acionado nas páginas.']);
  $('#fs').innerHTML = FASES.map(function (f, i) { return '<article class="cx"><span class="n">' + (i + 1) + '</span><div><h3>' + f[0] + '</h3><p>' + f[1] + '</p></div><p class="teste"><b>Teste</b>' + f[2] + '</p></article>'; }).join('');

  var DEC = [
    ['Logs sintéticos em vez de ataque real', 'Dá para publicar e repetir sem risco, e o gabarito diz com certeza o que era ataque.', 'Rodar ferramentas ofensivas num ambiente de teste.'],
    ['O mesmo cenário nos três níveis', 'Uma regra que só pega o atacante barulhento passa uma falsa segurança. Exigir os três níveis mostra se ela resiste.', 'Medir só o nível normal.'],
    ['Formato Sigma', 'É um formato aberto que vários produtos de SIEM aceitam por conversão. O que se aprende aqui serve fora daqui.', 'Criar uma linguagem própria, mais simples.'],
    ['Regras cruas que erram', 'O exercício é melhorar. Começar com regras perfeitas esconderia o trabalho de reduzir alarmes falsos.', 'Entregar só as regras ajustadas.'],
    ['Lacuna só fecha no reteste', 'Marcar como feito não prova nada. Quem fecha o item é a detecção funcionando.', 'Um botão de concluir.'],
    ['Sugerir sem alterar', 'A autoavaliação da Central é de quem responde. O relatório mostra o nível sugerido e o critério, nada mais.', 'Preencher o DE-3 automaticamente.'],
    ['Tudo no navegador', 'Sem servidor não há custo, manutenção nem dado do visitante saindo da máquina.', 'Uma API com banco de dados.'],
    ['Sem expressão regular nas regras', 'Uma expressão mal escrita pode travar a página. Os modificadores aceitos já cobrem os 12 passos.', 'Aceitar o modificador re do Sigma.']
  ];
  $('#ds').innerHTML = DEC.map(function (d, i) { return '<article class="cx"><button aria-expanded="false" aria-controls="d' + i + '">' + d[0] + '</button><div id="d' + i + '" hidden><p>' + d[1] + '</p><p><b>Alternativa descartada:</b> ' + d[2] + '</p></div></article>'; }).join('');
  $('#ds').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; var a = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', a); b.nextElementSibling.hidden = !a; };

  var GL = [
    ['Purple team', 'Forma de trabalho em que quem ataca e quem defende testam juntos e melhoram a detecção a cada rodada.'],
    ['Red team', 'Time vermelho: faz o papel do atacante.'], ['Blue team', 'Time azul: cuida da defesa e da detecção.'],
    ['MITRE ATT&CK', 'Base pública que descreve táticas e técnicas usadas em ataques reais.'], ['Tática', 'O objetivo do atacante numa etapa, como roubar credenciais.'], ['Técnica', 'O modo de alcançar esse objetivo, com um código como T1003.'],
    ['Sigma', 'Formato aberto para escrever regras de detecção sem depender de um produto.'], ['Correlação', 'Regra que junta vários eventos numa janela de tempo, por exemplo muitos erros do mesmo IP.'],
    ['Alarme falso', 'Alerta disparado por uma atividade legítima. Também chamado de falso positivo.'], ['Gabarito', 'Lista separada que diz quais eventos são do ataque. Só entra depois que as regras rodam.'],
    ['Furtividade', 'O quanto o atacante evita chamar atenção. Aqui há três níveis: barulhento, normal e furtivo.'], ['Sem visibilidade', 'Situação em que nenhum log daquele passo é coletado.'],
    ['Reteste', 'Rodar o mesmo ataque de novo depois de ajustar a regra.'], ['Semente', 'Nome do cenário. A mesma semente gera sempre os mesmos logs.'], ['DE-3', 'Controle da Central que pergunta se as regras são mapeadas ao ATT&CK e testadas periodicamente.']
  ];
  function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function gl() { var t = norm($('#busca').value.trim()), l = GL.filter(function (g) { return norm(g[0] + ' ' + g[1]).indexOf(t) >= 0; }); $('#gl').innerHTML = l.map(function (g) { return '<div><dt>' + g[0] + '</dt><dd>' + g[1] + '</dd></div>'; }).join('') || '<p class="sub">Nenhum termo encontrado.</p>'; }
  $('#busca').oninput = gl; gl();

  $('#arq').innerHTML = [['adversario.js', 'Plano do ataque: 12 passos, rastros e ideia de detecção.'], ['coletar_attack.py · dados/', 'Coleta semanal do ATT&CK e cópia local da base.'], ['vermelho/telemetria.js', 'Gerador de logs e gabarito.'], ['azul/motor.js', 'Leitura das regras Sigma e motor de detecção.'], ['azul/regras.js', 'Regras cruas, ajustadas e modelos.'], ['placar/calculo.js', 'Situação de cada passo, cobertura e comparação.'], ['placar/estado.js', 'Leitura do que foi salvo e texto das lacunas, usados pelo placar e pelo relatório.'], ['relatorio/', 'Relatório do exercício e versão para impressão.'], ['duelo.js', 'Modo Duelo: as três rodadas do exemplo, animadas.'], ['comum.js', 'Barra de páginas, atalhos de teclado, ajuda e missões.'], ['benchmark/ · briefing/ · carrossel/', 'Comparação com referências públicas, resumo de uma página e carrossel.'], ['docs/', 'Esta documentação.']].map(function (l) { return '<tr><td>' + l[0] + '</td><td>' + l[1] + '</td></tr>'; }).join('');
  /* atalhos: a mesma lista que a ajuda usa */
  function tecla(t) { return '<kbd>' + t + '</kbd>'; }
  $('#teclas').innerHTML = [[['?', 'H'], 'Abre a ajuda com os atalhos da página aberta. Aperte uma tecla lá dentro para ver o que ela faz.'], [['1', '9'], 'De 1 a 9, vai direto a uma das nove páginas.'], [['J', 'K'], 'Próxima seção e seção anterior.'], [['T'], 'Volta ao topo.'], [['P'], 'Toca ou pausa a animação principal da página.'], [['B', '/'], 'Vai para a busca, onde houver.'], [['M'], 'Abre as missões.'], [['Esc'], 'Fecha a janela aberta ou sai do editor.']].map(function (l) { return '<div><dt>' + l[0].map(tecla).join(' ') + '</dt><dd>' + l[1] + '</dd></div>'; }).join('');
  $('#abreAj').onclick = function () { window.PT_COMUM.ajuda(); };
  addEventListener('scroll', function () { var h = document.documentElement; $('#progresso').style.width = (100 * h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) + '%'; }, { passive: true });
})();
