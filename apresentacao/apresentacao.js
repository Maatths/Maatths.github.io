/* Apresentação "Matheus Oliveira em 8 slides". Conteúdo tirado do portfólio (index.html). */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const CALMO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slides = $$('.slide'), N = slides.length;

  /* ---------- conteúdo ---------- */
  const FACETAS = [
    ['Dados regulatórios', 'Analista de Dados Regulatórios na Vivo. Acompanho as normas da Anatel e transformo dados em decisões.'],
    ['BI', 'Dashboards e KPIs em Power BI, Excel e Python, com rastreabilidade das informações.'],
    ['Cibersegurança', 'Desenvolvo projetos de defesa, ataque simulado e conformidade, todos com dados fictícios.'],
    ['IA', 'Crio agentes que pesquisam, automatizam rotinas e atualizam painéis.']
  ];
  const DEGRAUS = [
    ['2020', 'Manutenção Elétrica', 'GRU Airport', 'dez 2020 a mar 2021', 'Manutenção preventiva e corretiva de sistemas elétricos prediais, seguindo normas de segurança.'],
    ['2021', 'Planejador de Manutenção', 'GRU Airport', 'dez 2020 a dez 2021', 'Indicadores de manutenção e dashboards em Power BI, ordens de serviço no SAP e controle de CAPEX/OPEX.'],
    ['2022', 'Assistente Administrativo', 'GRU Airport', 'dez 2021 a set 2022', 'Conferência de relatórios, preparação de dados para banco de dados e acompanhamento de contratos.'],
    ['2022', 'Assistente Técnico Eletroeletrônico', 'Doremus', 'out 2022 a mar 2023', 'Instalação e manutenção de equipamentos, diagnósticos, testes e relatórios técnicos.'],
    ['2023', 'Analista de Suporte de Redes e Sistemas', 'Doremus', 'abr 2023 a jan 2024', 'Hardware, software, redes e chamados, além da criação de políticas de segurança da informação.'],
    ['2024', 'Analista de Marketing Analytics', 'Vivo', 'jun 2024 a dez 2025', 'Coleta e análise de dados com Excel, SQL, Python e Power BI. Dashboards de funil, churn, faturamento e SLA.'],
    ['2026', 'Analista de Dados Regulatórios', 'Vivo', 'desde jan 2026', 'KPIs regulatórios, análise de impacto das normas da Anatel, auditorias e automação de rotinas com Python.']
  ];
  const t = (d, i, c = '') => `<path class="tr ${c}" pathLength="1" style="--d:${i}" d="${d}"/>`;
  const barra = (x, y, h, i, c = '') => `<rect class="bl ${c}" style="--d:${i}" x="${x}" y="${y}" width="22" height="${h}" rx="4"/>`;
  const desenho = m => `<svg viewBox="0 0 240 150">${m}</svg>`;
  const PASSOS = [
    ['Norma', 'Acompanho a regra', 'Monitoro as normas da Anatel e de outros órgãos reguladores e analiso o impacto de cada uma.',
      desenho(t('M70 12h72l30 30v96H70z', 0) + t('M142 12v30h30', 1) + t('M88 62h66', 2, 'leve') + t('M88 80h66', 3, 'roxo') + t('M88 98h66', 4, 'leve') + t('M88 116h40', 5, 'leve'))],
    ['Dados', 'Trato as bases', 'Reúno e confiro bases, licenças, autorizações e obrigações de editais, com Python e Power Query nas rotinas.',
      desenho(t('M60 32c0-22 120-22 120 0s-120 22-120 0', 0) + t('M60 32v36c0 22 120 22 120 0V32', 1) + t('M60 68v36c0 22 120 22 120 0V68', 2, 'roxo') + t('M80 62h.1M80 98h.1', 4))],
    ['Painel', 'Mostro o indicador', 'Crio dashboards e KPIs em Power BI e Excel, em que cada número pode ser rastreado até a origem.',
      desenho(t('M40 12v126h170', 0, 'leve') + barra(60, 92, 44, 1) + barra(96, 70, 66, 2) + barra(132, 82, 54, 3, 'roxo') + barra(168, 38, 98, 4))],
    ['Decisão', 'Apoio quem decide', 'Dou suporte a auditorias e relatórios técnicos, com foco em governança de dados e eficiência.',
      desenho(t('M120 14a61 61 0 1 0 .1 0', 0) + t('M90 76l22 22 42-46', 4, 'ok'))]
  ];
  const PROJ = { soc: 'Mini-SOC de Blue Team', red: 'Red Team Operations Lab', purple: 'Laboratório Purple Team', central: 'Central de Cibersegurança', spot: 'Organizador de Spotify', insta: 'Painel do Instagram', link: 'Painel do LinkedIn', jarvis: 'J.A.R.V.I.S', mkt: 'Agente de Marketing', fin: 'Agente de Mercado Financeiro', recl: 'Panorama de Reclamações', comp: 'Compromissos Regulatórios', com: 'Dashboard Comercial', conf: 'Conformidade Regulatória', mini: 'Miniguia de Storytelling' };
  const USOS = [['Power BI', 'recl comp com'], ['Python', 'soc spot fin'], ['SQL', 'com'], ['Excel', 'comp conf'], ['JavaScript', 'soc red purple insta link jarvis recl comp conf'], ['Agentes de IA', 'spot insta link jarvis mkt fin'], ['MITRE ATT&CK', 'soc red purple central']];
  const VITRINE = [
    ['Central de Segurança Cibernética', 'Da regulação ao SOC: NIST CSF, Anatel 740 e LGPD.', '../materiais/central-ciber/', '../materiais/central-ciber/capa.png'],
    ['Laboratório Purple Team', 'Ataque simulado e detecção na mesma mesa.', '../materiais/purple-team/', '../materiais/purple-team/capa.png'],
    ['Panorama de Reclamações em Telecom', '9 milhões de reclamações da Anatel desde 2021.', 'https://maatths.github.io/painel-reclamacoes-anatel/dashboard-web/', 'https://maatths.github.io/painel-reclamacoes-anatel/dashboard-web/og.png'],
    ['Organizador de Spotify', '7 mil músicas por gênero, com API e agentes de IA.', '../materiais/spotify-organizador/', '../materiais/spotify-organizador/capa.png'],
    ['Painel do meu LinkedIn', 'Demonstração com dados fictícios, automação e IA.', '../materiais/painel-linkedin/', '../materiais/painel-linkedin/capa.png']
  ];
  const ESTUDO = [
    ['Formação', [['Pós em AI Application for Data Analysis', 'FIAP, em andamento (jul 2026 a ago 2027)'], ['CST em Gestão de TI e Sistemas da Informação', 'Universidade Cruzeiro do Sul, 2023 a 2026'], ['Técnico em Tecnologia da Informação', 'Senac São Paulo, 2021 a 2022'], ['Eletricista de Manutenção Eletroeletrônica', 'Senai São Paulo, 2020 a 2022'], ['Eletricista Instalador', 'Senai São Paulo, 2019']]],
    ['Certificações', [['Power BI Data Analyst Associate', 'Microsoft, PL-300'], ['Fabric Analytics Engineer Associate', 'Microsoft, DP-600'], ['Google Cloud', ''], ['Boas Práticas de Cibersegurança', 'Cybersecurity Awareness'], ['Agile Scrum', '']]]
  ];

  const CICLO = [
    ['Governar', '27', 'controles', 'Central de Segurança Cibernética', 'Liga NIST CSF 2.0, Anatel 740, LGPD e ISO 27001 em um só painel, com um laboratório para cada função.', '../materiais/central-ciber/'],
    ['Atacar', '10', 'módulos', 'Red Team Operations Lab', 'Mostra o ciclo de uma operação autorizada: escopo, regras, campanha, evidências e reteste.', '../materiais/red-team-operations-lab/'],
    ['Testar', '58 a 100%', 'de cobertura', 'Laboratório Purple Team', 'Em 12 passos simulados do MITRE ATT&amp;CK, a detecção chega a 100% em três rodadas e os alarmes falsos caem de 39 para zero.', '../materiais/purple-team/'],
    ['Responder', '6', 'regras de detecção', 'Mini-SOC de Blue Team', 'Alertas viram casos com prazo, busca por ameaças e roteiro de resposta.', '../materiais/blue-team-minisoc/']
  ];
  const PEDIDOS = [
    ['Acompanhar obrigações da Anatel', [['Painel de Compromissos Regulatórios', 'Cerca de 7 mil obrigações em mais de 3 mil municípios, com prazos recalculados todo dia.', 'https://maatths.github.io/painel-compromissos-anatel/'], ['Painel de Conformidade Regulatória', 'Cerca de 1,5 mil processos de fiscalização e demandas desde 2013.', '']]],
    ['Enxergar vendas e metas', [['Dashboard Comercial Executivo', 'Do SQL Server ao Power BI, com mais de 50 medidas DAX e acesso por regional.', 'https://maatths.github.io/case-powerbi-comercial/'], ['Galeria de painéis', 'Telas de churn, vendas e SLA de atendimento.', '../index.html#galeria']]],
    ['Automatizar uma rotina com IA', [['Organizador de Spotify', '6.920 músicas separadas em 8 playlists, com aprovação em cada etapa.', '../materiais/spotify-organizador/'], ['J.A.R.V.I.S', 'Assistente por voz com mais de 15 conexões e agentes especialistas.', '../materiais/jarvis/']]],
    ['Entender o que o cliente reclama', [['Panorama de Reclamações em Telecom', '9 milhões de reclamações da Anatel, por operadora, motivo e estado.', 'https://maatths.github.io/painel-reclamacoes-anatel/dashboard-web/']]]
  ];

  /* ---------- escolhas de cada slide ---------- */
  const escolhas = [];                                         // por slide: {botoes, i, ir(n)}
  function escolha(k, botoes, mostrar) {
    const e = escolhas[k] = { botoes, i: 0, ir(n) {
      e.i = (n + botoes.length) % botoes.length;
      botoes.forEach((b, j) => { b.setAttribute('aria-pressed', String(j === e.i)); (b.closest('li') || b).classList.toggle('feito', j <= e.i); });
      mostrar(e.i);
    } };
    botoes.forEach((b, j) => b.addEventListener('click', () => { tocar(false); e.ir(j); }));
  }
  const botao = (pai, classe, html) => { const b = document.createElement('button'); b.type = 'button'; b.className = classe; b.innerHTML = html; pai.append(b); return b; };
  const trocar = (el, html) => { el.innerHTML = html; el.classList.remove('troca'); void el.offsetWidth; el.classList.add('troca'); };

  const faceta = $('#faceta'); faceta.style.display = 'block';
  escolha(0, FACETAS.map(f => botao($('#facetas'), 'op', f[0])), i => trocar(faceta, FACETAS[i][1]));

  escolha(1, DEGRAUS.map((d, i) => { const b = botao($('#escada'), 'degrau', `<span>${d[0]}</span>`); b.style.setProperty('--h', 28 + i * 11 + '%'); b.setAttribute('aria-label', d[1] + ', ' + d[2]); b.title = d[1]; return b; }),
    i => { const d = DEGRAUS[i]; trocar($('#degrau'), `<small>${d[2]}, ${d[3]}</small><h3>${d[1]}</h3><p>${d[4]}</p>`); });

  escolha(2, PASSOS.map((p, i) => { const li = document.createElement('li'); $('#fluxo').append(li); return botao(li, 'passo', `<i aria-hidden="true">${i + 1}</i>${p[0]}`); }),
    i => { const p = PASSOS[i]; $('#desenho').innerHTML = p[3]; trocar($('#etapa'), `<h3>${p[1]}</h3><p>${p[2]}</p>`); });

  const usos = new Map(Object.entries(PROJ).map(([k, nome]) => { const li = document.createElement('li'); li.textContent = nome; $('#usos').append(li); return [k, li]; }));
  const btFerr = USOS.map(u => botao($('#ferramentas'), 'op', u[0].replace('&', '&amp;')));
  function ligar(i) {                                          // linhas entre a ferramenta e os projetos
    const svg = $('#liga svg'), base = $('#liga').getBoundingClientRect(), a = btFerr[i].getBoundingClientRect();
    svg.innerHTML = USOS[i][1].split(' ').map((k, d) => {
      const li = usos.get(k), r = li.getBoundingClientRect(), x = a.right - base.left, y = a.top + a.height / 2 - base.top, X = r.left - base.left, Y = r.top + r.height / 2 - base.top, m = Math.min(70, (X - x) / 2);
      return `<path pathLength="1" style="--d:${d}" d="M${x} ${y}C${x + m} ${y} ${x + m} ${Y} ${x + 2 * m} ${Y}H${X}"/>`;
    }).join('');
  }
  escolha(3, btFerr, i => {
    const l = USOS[i][1].split(' '); usos.forEach((li, k) => li.classList.toggle('usa', l.includes(k)));
    $('#conta').textContent = l.length + (l.length > 1 ? ' projetos com ' : ' projeto com ') + USOS[i][0] + '.'; ligar(i);
  });
  addEventListener('resize', () => ligar(escolhas[3].i));

  const cartas = VITRINE.map(v => { const b = botao($('#leque'), 'carta', `<img src="${v[3]}" alt="" loading="lazy">`); b.setAttribute('aria-label', v[0]); return b; });
  escolha(4, CICLO.map((c, i) => botao($('#roda'), 'no no' + i, c[0])), i => {
    const c = CICLO[i]; $('#roda').style.setProperty('--v', (i + 1) * 25); $('#roda').style.setProperty('--g', i * 90 + 'deg');
    trocar($('#nucleo'), `<b${c[1].length > 3 ? ' class="longo"' : ''}>${c[1]}</b><span>${c[2]}</span>`);
    trocar($('#ciber'), `<h3>${c[3]}</h3><p>${c[4]}</p><a class="cta" href="${c[5]}" target="_blank" rel="noopener">Abrir projeto</a>`);
  });

  escolha(6, PEDIDOS.map(p => botao($('#perguntas'), 'op', p[0])), i => {
    $('#provas').innerHTML = PEDIDOS[i][1].map((p, k) => `<div class="prova" style="--i:${k}"><h3>${p[0]}</h3><p>${p[1]}</p>${p[2] ? `<a href="${p[2]}" target="_blank" rel="noopener">Abrir →</a>` : '<small>Projeto corporativo, sem demonstração pública.</small>'}</div>`).join('');
  });

  escolha(5, cartas, i => {
    const n = cartas.length; cartas.forEach((c, j) => { let p = j - i; if (p > n / 2) p -= n; if (p < -n / 2) p += n; c.style.setProperty('--p', p); c.style.setProperty('--a', Math.abs(p)); });
    const v = VITRINE[i]; trocar($('#legenda'), `<div><h3>${v[0]}</h3><p>${v[1]}</p></div><a class="cta" href="${v[2]}" target="_blank" rel="noopener">Abrir projeto</a>`);
  });

  escolha(7, ESTUDO.map(e => botao($('#abasEst'), 'op', e[0])), i => { $('#listaEst').innerHTML = ESTUDO[i][1].map((x, k) => `<li style="--i:${k}">${x[0]}${x[1] ? `<small>${x[1]}</small>` : ''}</li>`).join(''); });

  /* ---------- navegação ---------- */
  slides.forEach(s => s.addEventListener('scroll', () => { s.scrollLeft = 0; }, { passive: true }));     // foco num cartão lateral não desloca o slide
  slides.forEach(s => $$('.sobe', s).forEach((e, i) => e.style.setProperty('--i', i)));
  const LUZ = [['22vw', '22vh', '88vw', '85vh'], ['85vw', '10vh', '12vw', '90vh'], ['50vw', '0vh', '80vw', '95vh'], ['10vw', '70vh', '92vw', '18vh'], ['50vw', '95vh', '50vw', '5vh'], ['80vw', '85vh', '15vw', '15vh'], ['12vw', '15vh', '85vw', '60vh'], ['75vw', '20vh', '20vw', '85vh']];
  const pontos = slides.map((s, i) => { const b = botao($('#pontos'), '', '<i></i>'), nome = s.getAttribute('aria-label'); b.title = nome; b.setAttribute('aria-label', 'Slide ' + (i + 1) + ': ' + nome); b.onclick = () => { tocar(false); ir(i); }; return b; });
  let atual = -1;
  function ir(n) {
    n = Math.max(0, Math.min(N - 1, n)); if (n === atual) return; atual = n;
    slides.forEach((s, i) => { s.classList.toggle('ativo', i === n); s.classList.toggle('passou', i < n); });
    pontos.forEach((b, i) => { b.toggleAttribute('aria-current', i === n); if (i === n) b.setAttribute('aria-current', 'step'); });
    ['--ax', '--ay', '--bx', '--by'].forEach((v, i) => $('#luz').style.setProperty(v, LUZ[n][i]));
    $('#ant').disabled = n === 0; $('#prox').disabled = n === N - 1; $('#num').textContent = n + 1 + '/' + N;
    $('#fala').textContent = 'Slide ' + (n + 1) + ' de ' + N + ': ' + slides[n].getAttribute('aria-label');
    slides[n].scrollTop = 0; escolhas[n].ir(n === 1 && !toca ? DEGRAUS.length - 1 : 0); if (n === 0) contar();
    try { history.replaceState(null, '', '#' + (n + 1)); } catch (e) {}
  }
  function contar() {
    if (CALMO) return; const l = $$('.fatos b'), t0 = performance.now();
    (function passo(a) { const p = Math.max(0, Math.min(1, (a - t0) / 1200)); l.forEach(b => { b.textContent = Math.round(b.dataset.n * (1 - Math.pow(1 - p, 3))); }); if (p < 1) requestAnimationFrame(passo); })(t0);
  }

  /* ---------- automático: passa pelas escolhas do slide e segue ---------- */
  const TEMPO = 2900; let toca = false, feito = 0, ant = 0, laco = 0;
  function tocar(s) {
    if (s && atual === N - 1) { toca = true; ir(0); }
    toca = s; feito = 0; const b = $('#auto'); b.setAttribute('aria-pressed', String(s)); $('i', b).textContent = s ? '❚❚' : '▶'; b.setAttribute('aria-label', s ? 'Pausar' : 'Avançar sozinho');
    document.body.style.setProperty('--anda', s ? 0 : 1);
    if (s) { escolhas[atual].ir(0); if (!laco) { ant = performance.now(); laco = requestAnimationFrame(andar); } }
  }
  function andar(a) {
    laco = 0; if (!toca) return; if (!$('dialog[open]')) feito += Math.min(100, a - ant); ant = a;
    let e = escolhas[atual];
    if (feito >= TEMPO) {
      feito = 0; if (e.i < e.botoes.length - 1) e.ir(e.i + 1); else if (atual < N - 1) { ir(atual + 1); e = escolhas[atual]; } else return tocar(false);
    }
    document.body.style.setProperty('--anda', ((e.i + feito / TEMPO) / e.botoes.length).toFixed(3)); laco = requestAnimationFrame(andar);
  }

  /* ---------- comandos ---------- */
  const mover = d => { tocar(false); ir(atual + d); };
  $('#ant').onclick = () => mover(-1); $('#prox').onclick = () => mover(1); $('#recomeca').onclick = () => { tocar(false); ir(0); };
  $('#auto').onclick = () => tocar(!toca);
  const tela = $('#tela'); if (!document.documentElement.requestFullscreen) tela.hidden = true;
  tela.onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); };
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || $('dialog[open]')) return;
    const f = { ArrowRight: () => mover(1), PageDown: () => mover(1), ArrowLeft: () => mover(-1), PageUp: () => mover(-1), Home: () => mover(-N), End: () => mover(N), ArrowDown: () => { tocar(false); escolhas[atual].ir(escolhas[atual].i + 1); }, ArrowUp: () => { tocar(false); escolhas[atual].ir(escolhas[atual].i - 1); } };
    if (e.key === ' ' && !e.target.closest('button, a')) f[' '] = () => mover(1);
    if (f[e.key]) { e.preventDefault(); f[e.key](); }
  });
  let x0 = null, y0 = 0; const palco = $('#palco');
  palco.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  palco.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) mover(dx < 0 ? 1 : -1); }, { passive: true });
  addEventListener('hashchange', () => { const n = parseInt(location.hash.slice(1), 10); if (n) ir(n - 1); });
  ir((parseInt(location.hash.slice(1), 10) || 1) - 1);
})();
