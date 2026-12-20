/* Documentação interativa da Central de Segurança Cibernética */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var REDUZ = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function contar(el, para, ms) {
    if (REDUZ) { el.textContent = para.toLocaleString('pt-BR'); return; }
    var t0 = performance.now();
    (function q(t) { var p = Math.min(1, (t - t0) / (ms || 1200)), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(para * e).toLocaleString('pt-BR'); if (p < 1) requestAnimationFrame(q); })(t0);
  }
  function toast(txt) { var t = document.createElement('div'); t.className = 'toast'; t.textContent = txt; $('#toasts').appendChild(t); setTimeout(function () { t.remove(); }, 2200); }
  function dica(e, html) { var tip = $('#tip'); if (!html) { tip.hidden = true; return; } tip.innerHTML = html; tip.hidden = false; tip.style.left = Math.min(e.clientX + 14, innerWidth - 330) + 'px'; tip.style.top = (e.clientY + 16) + 'px'; }
  var F = {}; CC.FUNCOES.forEach(function (f) { F[f.id] = f; });

  /* ---------- números ---------- */
  var NUM = [[6, 'módulos, um por função do NIST CSF 2.0', '#a78bfa'], [27, 'controles cruzando 4 referências', '#38bdf8'], [4, 'normas: NIST, ISO, Anatel e LGPD', '#34d399'], [2, 'coletas diárias no GitHub Actions', '#fbbf24'], [0, 'servidores: tudo roda no navegador', '#f87171'], [7600, 'linhas de HTML, CSS, JS e Python', '#f472b6']];
  $('#numeros').innerHTML = NUM.map(function (n, i) { return '<div class="num" style="--c:' + n[2] + ';animation-delay:' + i * 80 + 'ms"><b data-n="' + n[0] + '">0</b><span>' + n[1] + '</span></div>'; }).join('');
  setTimeout(function () { $$('#numeros b').forEach(function (b) { contar(b, +b.dataset.n, 1400); }); if (true) $$('#numeros b')[5].dataset.mais = 1; }, 200);
  setTimeout(function () { var b = $$('#numeros b')[5]; b.textContent = '~' + b.textContent; }, REDUZ ? 0 : 1700);

  /* ---------- módulos ---------- */
  var MOD = {
    GV: { nome: 'Governar', titulo: 'Conformidade regulatória', fase: 1, link: '../governar/', botao: 'Abrir a autoavaliação',
      resumo: 'Autoavaliação de 27 controles com nota de 0 a 4, que cruza cada resposta com o NIST CSF 2.0, a ISO 27001, a Res. Anatel 740 e a LGPD, e transforma as lacunas num plano de ação em ondas.',
      faz: ['Perfil da empresa: enquadramento na Anatel, tratamento de dados pessoais e nível-meta', 'Maturidade por função e cobertura por norma, com destaque de possíveis não conformidades com a Anatel', 'Plano de ação em ondas de 30, 60 e 90 dias, ordenado por prioridade', 'Exporta e importa JSON e imprime o relatório em PDF'],
      como: ['Prioridade = (meta − nível atual) × peso; o peso ganha +2 se for obrigação da Res. 740 e +1 se houver artigo da LGPD', 'Obrigação da Res. 740 abaixo do nível 2 vira alerta', 'Os outros módulos sugerem níveis, mas nunca alteram as respostas'],
      val: ['Exemplo carregável (?exemplo=1) para ver o painel completo', 'Cálculo compartilhado em assets/controles.js, usado pela Central e pelo Governar'],
      selos: ['NIST CSF 2.0', 'ISO 27001', 'Res. Anatel 740', 'LGPD'] },
    ID: { nome: 'Identificar', titulo: 'Monitor de vulnerabilidades', fase: 3, link: '../identificar/', botao: 'Abrir o monitor',
      resumo: 'O catálogo KEV da CISA, com o EPSS da FIRST, coletado todo dia e cruzado com o inventário de uma operadora fictícia para dizer o que corrigir primeiro.',
      faz: ['Panorama com filtros cruzados por mês, fabricante, CWE, ransomware e EPSS', 'Corrida do catálogo, que reproduz a evolução de 2021 até hoje', 'Nota de prioridade de 0 a 100 por falha e ativo, com SLA interno', 'Quadro de SLA com arrastar e soltar e simulador "e se"'],
      como: ['coletar_kev.py (só biblioteca padrão) roda no GitHub Actions e publica na branch dados-kev', 'Pesos da nota: EPSS 45, ransomware 20, inclusão recente 15, criticidade 12, exposição 8', 'Se a fonte automática falhar, a página usa a cópia local'],
      val: ['Dados reais, atualizados diariamente', 'Sugere ID-3 e ID-4 no Governar'],
      selos: ['CISA KEV', 'FIRST EPSS', 'GitHub Actions', 'CWE'] },
    PR: { nome: 'Proteger', titulo: 'Auditor de cabeçalhos de segurança', fase: 5, link: '../proteger/', botao: 'Abrir o auditor',
      resumo: 'Nota de A+ a F para a proteção web de um site (HTTPS, HSTS, CSP e outros cabeçalhos), com gerador de configuração, laboratório de ataques e monitor diário de 16 sites públicos.',
      faz: ['Audita um site do monitor, um exemplo fictício ou a saída de curl -IL e do DevTools', '"E se" por proteção e por penalidade, com a nota recalculada na hora', 'Gerador para nginx, Apache, Netlify, IIS e meta, com montador de CSP', 'Laboratório: XSS com a CSP real do navegador, clickjacking, SSL stripping, MIME sniffing e Referer'],
      como: ['Pesos: HSTS 20, CSP 25, anti-clickjacking 15, nosniff 10, Referrer 10, Permissions 10, COOP 5, CORP 5', 'Sem HTTPS ou com certificado vencido, a nota é F', 'coletar_cabecalhos.py guarda só cabeçalhos de segurança, TLS e validade do certificado, com 30 dias de histórico'],
      val: ['Exemplo legado vai de F para A+ aplicando o gerador', 'O ataque de XSS roda sem CSP e é bloqueado com CSP, num frame isolado', 'Sugere PR-4 e PR-5 no Governar'],
      selos: ['OWASP', 'CSP', 'HSTS', 'TLS'] },
    DE: { nome: 'Detectar', titulo: 'Mini-SOC', fase: 2, link: '../detectar/', botao: 'Abrir o Mini-SOC',
      resumo: 'Logs de autenticação sintéticos com ataques injetados e 6 regras de detecção ajustáveis, mapeadas ao MITRE ATT&CK, com gabarito de acertos e falsos positivos.',
      faz: ['Gerador de logs de VPN e SSO com semente (o mesmo dia sempre se repete)', 'Força bruta, password spraying, sessão roubada, fadiga de MFA e mais', 'Modo ao vivo com alertas disparando, fila de triagem e gaveta de investigação', 'Importa um CSV próprio, lido só no navegador'],
      como: ['Ruído realista: erro de digitação, MFA negado por engano, viagem, plantão', 'IPs das faixas de documentação (RFC 5737)', 'Ao ajustar um limite, a tela destaca o que entra e o que sai'],
      val: ['45 cenários: 315 de 315 ataques detectados pela regra principal e 0 falso positivo', 'Sugere DE-3 no Governar'],
      selos: ['MITRE ATT&CK', 'SOC', 'Detection engineering'] },
    RS: { nome: 'Responder', titulo: 'Analisador de phishing', fase: 4, link: '../responder/', botao: 'Abrir o analisador',
      resumo: 'Lê o e-mail original, explica cada indicador de golpe com peso e técnica do MITRE ATT&CK e simula uma campanha de phishing ao vivo contra a empresa fictícia.',
      faz: ['Leitor MIME completo: cabeçalhos dobrados, RFC 2047, quoted-printable, base64, anexos com SHA-256', 'Cerca de 30 indicadores: SPF, DKIM, DMARC, domínio parecido, homógrafo, Pix, urgência', 'Campanha ao vivo com 250 e-mails e ações que valem a partir do minuto do clique'],
      como: ['O HTML do e-mail nunca é renderizado: é lido por um DOMParser inerte', 'Nada é enviado nem salvo', 'Nota de 0 a 100 com técnicas T1566, T1598, T1656 e T1534'],
      val: ['10 exemplos fictícios: todos os golpes acima de 60, todos os legítimos em 0', 'Sugere PR-3 e RS-4 no Governar'],
      selos: ['Phishing', 'MIME', 'SPF/DKIM/DMARC', 'MITRE ATT&CK'] },
    RC: { nome: 'Recuperar', titulo: 'Exercício de crise e recuperação', fase: 6, link: '../recuperar/', botao: 'Abrir o exercício',
      resumo: 'Um ransomware às 03:12 de sábado: 8 decisões até a segunda-feira, um plano de RTO e RPO com ordem de restauração, testes de backup e playbooks com os prazos da ANPD.',
      faz: ['Exercício com relógio, sistemas cifrando e voltando, e placar contra o melhor caminho possível', 'Plano de 9 serviços com dependências, estratégia de backup e cópia imutável', 'Testes de restauração com 5 falhas realistas e a regra 3-2-1', 'Playbooks de 5 tipos de incidente com mensagens para clientes, imprensa, ANPD e Anatel'],
      como: ['O melhor caminho é calculado por busca em todas as rotas possíveis', 'Relógio da ANPD em 3 dias úteis, com feriados nacionais (Res. CD/ANPD 15/2024)', 'Anatel citada como procedimento da Res. 740, sem prazo inventado'],
      val: ['Pagar o resgate nunca está no melhor caminho', 'Plano recomendado: 9 de 9 serviços no RTO e no RPO', 'Sugere RC-1, RC-2, RC-3 e PR-6 no Governar'],
      selos: ['NIST RC', 'RTO/RPO', 'ANPD', 'Ransomware'] }
  };
  var SUGERE = { DE: ['DE-3'], ID: ['ID-3', 'ID-4'], PR: ['PR-4', 'PR-5'], RS: ['PR-3', 'RS-4'], RC: ['PR-6', 'RC-1', 'RC-2', 'RC-3'], GV: [] };
  var ORDEM = ['GV', 'ID', 'PR', 'DE', 'RS', 'RC'], sel = 'GV', abaF = 'faz';
  function roda() {
    var cx = 180, cy = 180, r1 = 70, r2 = 160, h = '', n = ORDEM.length;
    var pt = function (r, a) { return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
    ORDEM.forEach(function (id, i) {
      var a0 = -Math.PI / 2 + i * 2 * Math.PI / n + 0.02, a1 = -Math.PI / 2 + (i + 1) * 2 * Math.PI / n - 0.02, f = F[id];
      var p1 = pt(r2, a0), p2 = pt(r2, a1), p3 = pt(r1, a1), p4 = pt(r1, a0), am = (a0 + a1) / 2, pl = pt(115, am);
      h += '<g class="fatia" data-f="' + id + '" tabindex="0" role="button" aria-label="' + f.nome + '"><path d="M' + p1 + ' A' + r2 + ' ' + r2 + ' 0 0 1 ' + p2 + ' L' + p3 + ' A' + r1 + ' ' + r1 + ' 0 0 0 ' + p4 + 'Z" fill="' + f.cor + '" fill-opacity=".22" stroke="' + f.cor + '" stroke-width="1.5"/>' +
        '<text x="' + pl[0] + '" y="' + (pl[1] - 4) + '" text-anchor="middle" font-size="13" font-weight="700" fill="#e6e9ef" font-family="Segoe UI,sans-serif">' + f.nome + '</text><text x="' + pl[0] + '" y="' + (pl[1] + 12) + '" text-anchor="middle" font-size="10.5" fill="' + f.cor + '" font-family="Consolas,monospace">fase ' + MOD[id].fase + '</text></g>';
    });
    h += '<circle class="giro" cx="180" cy="180" r="62" fill="none" stroke="#38bdf8" stroke-opacity=".35" stroke-dasharray="4 8"/><text x="180" y="176" text-anchor="middle" font-size="11" fill="#8b93a7" font-family="Consolas,monospace">NIST CSF 2.0</text><text x="180" y="196" text-anchor="middle" font-size="16" font-weight="700" fill="#e6e9ef" font-family="Segoe UI,sans-serif">6 de 6</text>';
    $('#roda').innerHTML = h;
  }
  function ficha(anim) {
    var m = MOD[sel], f = F[sel], el = $('#ficha');
    el.style.setProperty('--c', f.cor);
    var lista = { faz: m.faz, como: m.como, val: m.val }[abaF];
    var sug = SUGERE[sel].length ? SUGERE[sel].map(function (id) { return '<span class="selo" title="' + esc(ctrl(id).titulo) + '">' + id + '</span>'; }).join('') : '<span class="selo">recebe as sugestões dos outros 5 módulos</span>';
    el.innerHTML = '<div class="topo"><span class="sigla">' + sel + '</span><div><h3>' + m.titulo + '</h3><span class="tag-l">' + m.nome + ' · ' + f.en + ' · fase ' + m.fase + ' de 6</span></div></div>' +
      '<p class="resumo">' + esc(m.resumo) + '</p>' +
      '<div class="abas-f">' + [['faz', 'O que faz'], ['como', 'Como funciona'], ['val', 'Validação']].map(function (a) { return '<button data-a="' + a[0] + '"' + (a[0] === abaF ? ' class="sel"' : '') + '>' + a[1] + '</button>'; }).join('') + '</div>' +
      '<ul>' + lista.map(function (x, i) { return '<li style="animation-delay:' + i * 60 + 'ms">' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<div class="selos">' + m.selos.map(function (s) { return '<span class="selo">' + esc(s) + '</span>'; }).join('') + '</div>' +
      '<p class="mut" style="margin:14px 0 4px">Controles que este módulo sugere no Governar:</p><div class="selos" style="margin-top:0">' + sug + '</div>' +
      '<div class="rodape"><a class="btn small primary" href="' + m.link + '">' + m.botao + ' →</a><button class="btn small ghost" data-filtra="' + sel + '">Ver os controles de ' + m.nome + ' ↓</button></div>' +
      (tourOn ? '<div class="tourbar"><i id="tourI"></i></div>' : '');
    if (anim) { el.classList.remove('troca'); void el.offsetWidth; el.classList.add('troca'); }
    $$('#roda .fatia').forEach(function (g) { g.classList.toggle('sel', g.dataset.f === sel); });
    $('#roda').classList.add('focando');
    if (tourOn) { var i = $('#tourI'); requestAnimationFrame(function () { i.style.transition = 'width ' + TOUR_MS + 'ms linear'; i.style.width = '100%'; }); }
  }
  function escolher(id, doTour) { if (!doTour) pararTour(); sel = id; abaF = 'faz'; ficha(true); }
  $('#roda').addEventListener('click', function (e) { var g = e.target.closest('.fatia'); if (g) escolher(g.dataset.f); });
  $('#roda').addEventListener('keydown', function (e) { var g = e.target.closest('.fatia'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); escolher(g.dataset.f); } });
  $('#roda').addEventListener('mousemove', function (e) { var g = e.target.closest('.fatia'); dica(e, g ? '<b>' + F[g.dataset.f].nome + '</b>' + esc(F[g.dataset.f].desc) : null); });
  $('#roda').addEventListener('mouseleave', function () { dica(null, null); });
  $('#ficha').addEventListener('click', function (e) {
    var a = e.target.closest('[data-a]'); if (a) { pararTour(); abaF = a.dataset.a; ficha(false); return; }
    var fl = e.target.closest('[data-filtra]'); if (fl) { filtro.fn = fl.dataset.filtra; filtro.norma = 'todas'; $('#busca').value = ''; renderTabela(); $('#controles').scrollIntoView({ behavior: REDUZ ? 'auto' : 'smooth' }); }
  });
  var tourOn = false, tourT = 0, TOUR_MS = 5000;
  function pararTour() { if (!tourOn) return; tourOn = false; clearTimeout(tourT); $('#tour').textContent = '▶ Tour pelos módulos'; }
  function passoTour() { if (!tourOn) return; escolher(sel, true); tourT = setTimeout(function () { sel = ORDEM[(ORDEM.indexOf(sel) + 1) % ORDEM.length]; passoTour(); }, TOUR_MS); }
  $('#tour').addEventListener('click', function () { if (tourOn) { pararTour(); ficha(false); return; } tourOn = true; this.textContent = '⏸ Pausar o tour'; passoTour(); });

  /* ---------- experimente ---------- */
  var PROB = [['Preciso saber se a empresa cumpre a Res. Anatel 740 e a LGPD', 'GV', 'A autoavaliação mostra a cobertura por norma, as possíveis não conformidades e um plano em ondas.'],
    ['Há centenas de vulnerabilidades e não sei qual corrigir primeiro', 'ID', 'A nota de prioridade junta a chance de exploração (EPSS), ransomware e a criticidade do ativo.'],
    ['Quero saber se o site da empresa está bem protegido', 'PR', 'O auditor dá uma nota de A+ a F e gera a configuração que falta.'],
    ['Os logs de login estão cheios de falhas e não sei o que é ataque', 'DE', 'O Mini-SOC mostra como regras ajustáveis separam ataque de ruído, com gabarito.'],
    ['Recebi um e-mail suspeito pedindo um Pix urgente', 'RS', 'O analisador lê o e-mail original e explica cada indicador de golpe.'],
    ['Fomos atacados por ransomware: e agora?', 'RC', 'O exercício treina as decisões e os playbooks trazem o relógio da ANPD e as mensagens de crise.']];
  $('#problemas').innerHTML = PROB.map(function (p, i) { return '<button data-p="' + i + '" style="--c:' + F[p[1]].cor + '">' + esc(p[0]) + '</button>'; }).join('');
  $('#problemas').addEventListener('click', function (e) {
    var b = e.target.closest('[data-p]'); if (!b) return; var p = PROB[+b.dataset.p], m = MOD[p[1]];
    $$('#problemas button').forEach(function (x) { x.classList.toggle('sel', x === b); });
    $('#resposta').innerHTML = '<div class="resp" style="--c:' + F[p[1]].cor + '"><b>' + m.nome + ' · ' + m.titulo + '</b><p>' + esc(p[2]) + '</p><a class="btn small" href="' + m.link + '">' + m.botao + ' →</a> <button class="btn small ghost" data-ver="' + p[1] + '">Ver na roda ↑</button></div>';
  });
  $('#resposta').addEventListener('click', function (e) { var b = e.target.closest('[data-ver]'); if (!b) return; escolher(b.dataset.ver); $('#modulos').scrollIntoView({ behavior: REDUZ ? 'auto' : 'smooth' }); });
  var QUIZ = [['Quanto tempo o controlador tem para comunicar à ANPD um incidente com risco relevante aos titulares?', ['24 horas corridas', '3 dias úteis', '30 dias'], 1, 'Res. CD/ANPD nº 15/2024: até 3 dias úteis. O relógio do módulo Recuperar já desconta fins de semana e feriados.'],
    ['Qual cabeçalho mais pesa na nota do auditor do módulo Proteger?', ['Content-Security-Policy', 'X-Content-Type-Options', 'Referrer-Policy'], 0, 'A CSP vale 25 de 100 pontos, porque é a principal defesa contra injeção de script (XSS).'],
    ['O que o EPSS estima?', ['A gravidade técnica de uma falha', 'A chance de uma falha ser explorada nos próximos 30 dias', 'O prazo de correção'], 1, 'Gravidade é o CVSS; o EPSS, da FIRST, estima a probabilidade de exploração e pesa 45 na nota do Identificar.'],
    ['No exercício de ransomware, o que nunca aparece no melhor caminho?', ['Ativar o comitê de crise', 'Comunicar a ANPD no prazo', 'Pagar o resgate'], 2, 'Pagar não garante a devolução dos dados nem evita o vazamento, e torna a empresa alvo de novos ataques.'],
    ['Testar poucas senhas comuns em muitas contas para não bloquear nenhuma é…', ['Força bruta', 'Password spraying', 'Fadiga de MFA'], 1, 'Técnica T1110.003 do MITRE ATT&CK, uma das regras do Mini-SOC.'],
    ['O que a regra 3-2-1 de backup pede?', ['3 cópias, 2 mídias, 1 fora do local', '3 backups por dia, 2 por noite, 1 semanal', '3 servidores, 2 regiões, 1 nuvem'], 0, 'Três cópias, em duas mídias, uma fora do local; o módulo Recuperar exige que essa cópia seja imutável.']];
  var qz = { i: 0, res: [] };
  function renderQuiz() {
    var el = $('#quiz'), ok = qz.res.filter(Boolean).length;
    var bol = '<div class="bolinhas">' + QUIZ.map(function (q, k) { return '<i class="' + (k < qz.res.length ? (qz.res[k] ? 'ok' : 'no') : k === qz.i ? 'at' : '') + '"></i>'; }).join('') + '</div>';
    if (qz.i >= QUIZ.length) {
      var msg = ok === QUIZ.length ? '🏆 Gabaritou!' : ok >= 4 ? '👏 Mandou bem' : ok >= 2 ? '📚 Bom começo' : '🌱 Os módulos explicam tudo';
      el.innerHTML = '<div class="q-topo"><h3>Quiz</h3><span class="pontos">' + ok + '/' + QUIZ.length + '</span></div><div class="final"><div class="big" id="qNota">0</div><p>' + msg + '</p><button class="btn small primary" id="qDeNovo">↺ Jogar de novo</button></div>' + bol;
      contar($('#qNota'), ok, 700); $('#qDeNovo').addEventListener('click', function () { qz = { i: 0, res: [] }; renderQuiz(); }); return;
    }
    var q = QUIZ[qz.i];
    el.innerHTML = '<div class="q-topo"><h3>Quiz rápido</h3><span class="pontos">' + (qz.i + 1) + '/' + QUIZ.length + ' · ' + ok + ' ✓</span></div><p class="pq">' + esc(q[0]) + '</p>' +
      q[1].map(function (a, k) { return '<button class="alt" data-k="' + k + '" style="animation-delay:' + k * 60 + 'ms">' + esc(a) + '</button>'; }).join('') + '<div id="qExpl"></div>' + bol;
  }
  $('#quiz').addEventListener('click', function (e) {
    var b = e.target.closest('.alt'); if (b && !b.disabled) {
      var q = QUIZ[qz.i], k = +b.dataset.k, certo = k === q[2];
      $$('#quiz .alt').forEach(function (x) { x.disabled = true; if (+x.dataset.k === q[2]) x.classList.add('certa'); });
      if (!certo) b.classList.add('errada');
      qz.res.push(certo);
      $('#qExpl').innerHTML = '<p class="expl">' + (certo ? '✅ ' : '❌ ') + esc(q[3]) + '</p><button class="btn small primary" id="qProx" style="margin-top:8px">' + (qz.i < QUIZ.length - 1 ? 'Próxima →' : 'Ver resultado →') + '</button>';
      return;
    }
    if (e.target.id === 'qProx') { qz.i++; renderQuiz(); }
  });
  renderQuiz();

  /* ---------- arquitetura ---------- */
  var NOS = {
    kev: [20, 30, 180, 54, 'CISA KEV', 'catálogo público', 'Catálogo de vulnerabilidades exploradas de verdade, publicado pela agência americana CISA.'],
    epss: [20, 106, 180, 54, 'FIRST EPSS', 'chance de exploração', 'Probabilidade de exploração em 30 dias, calculada pela FIRST para cada CVE.'],
    sites: [20, 182, 180, 54, '16 sites públicos', 'cabeçalhos HTTP', 'Um acesso por dia à página inicial de cada site; só os cabeçalhos de segurança, o TLS e o certificado são guardados.'],
    voce: [20, 300, 180, 64, 'Seus arquivos', 'CSV · .eml · curl -I', 'O que você cola ou importa é lido só no navegador. Nada é enviado.'],
    act: [262, 92, 186, 96, 'GitHub Actions', 'cron diário · Python', 'kev.yml (10:17 UTC) e cabecalhos.yml (10:37 UTC) rodam scripts que usam só a biblioteca padrão do Python.'],
    dados: [510, 40, 186, 64, 'Branches de dados', 'via raw.githubusercontent', 'Cada coleta vira um único commit forçado numa branch órfã, lido via raw.githubusercontent (CORS liberado).'],
    pages: [510, 250, 186, 70, 'GitHub Pages', 'HTML, CSS, JS + cópia local', 'Site estático, sem build. Traz uma cópia local dos dados para quando a fonte automática falhar.'],
    nav: [756, 150, 186, 80, 'Navegador', '6 módulos', 'Todo o cálculo acontece aqui: notas, regras de detecção, cronogramas e simulações.'],
    ls: [756, 300, 186, 60, 'localStorage', 'estado de cada módulo', 'Respostas e progresso ficam só no seu navegador, com chaves centralCiber.*.'],
    gov: [756, 30, 186, 60, 'Governar', 'sugestões de nível', 'Lê o que os módulos registraram e sugere níveis, sem mudar as suas respostas.']
  };
  var ARES = [['kev', 'act', 'diario'], ['epss', 'act', 'diario'], ['sites', 'act', 'diario'], ['act', 'dados', 'diario'], ['dados', 'nav', 'diario'], ['pages', 'nav', 'pagina fallback'], ['voce', 'nav', 'local'], ['nav', 'ls', 'sugestoes'], ['ls', 'gov', 'sugestoes']];
  var FLUXOS = [['diario', '⏱ Coleta diária', 'Todo dia o GitHub Actions busca o KEV, o EPSS e os cabeçalhos, grava numa branch de dados e o navegador lê de lá: dados reais sem servidor próprio.'],
    ['pagina', '🌐 Abrir a página', 'O GitHub Pages entrega HTML, CSS e JS estáticos. Não há build, framework nem backend.'],
    ['fallback', '🛟 Fonte fora do ar', 'Se a branch de dados não responde, a página usa a cópia local publicada junto com o site e avisa de quando são os dados.'],
    ['local', '🔒 Seus dados', 'CSV de logs, e-mail original ou saída do curl são lidos no navegador. Nada sai da sua máquina.'],
    ['sugestoes', '🧭 Sugestões', 'Cada módulo registra o resultado no localStorage; o Governar lê e sugere o nível dos controles ligados.']];
  var fluxo = 'diario', bolas = [], arqAnim = 0;
  function centro(n, lado) { var b = NOS[n]; return lado === 'd' ? [b[0] + b[2], b[1] + b[3] / 2] : lado === 'e' ? [b[0], b[1] + b[3] / 2] : lado === 'c' ? [b[0] + b[2] / 2, b[1]] : [b[0] + b[2] / 2, b[1] + b[3]]; }
  function caminho(a, b) {
    var A = NOS[a], B = NOS[b], p, q;
    if (A[0] === B[0]) { if (A[1] < B[1]) { p = centro(a, 'b'); q = centro(b, 'c'); } else { p = centro(a, 'c'); q = centro(b, 'b'); } return 'M' + p + ' L' + q; }
    p = centro(a, 'd'); q = centro(b, 'e'); var mx = (p[0] + q[0]) / 2; return 'M' + p + ' C' + mx + ' ' + p[1] + ' ' + mx + ' ' + q[1] + ' ' + q;
  }
  function arq() {
    var h = '<defs><marker id="pt" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#5b6478"/></marker></defs>';
    ARES.forEach(function (a, i) { h += '<path class="ar" id="ar' + i + '" data-fl="' + a[2] + '" d="' + caminho(a[0], a[1]) + '" fill="none" stroke="#3a465d" stroke-width="2" marker-end="url(#pt)"' + (a[2].indexOf('fallback') >= 0 ? ' stroke-dasharray="6 5"' : '') + '/>'; });
    h += '<g id="falha" opacity="0"><circle cx="726" cy="134" r="11" fill="#f87171"/><text x="726" y="139" text-anchor="middle" font-size="14" font-weight="700" fill="#1b0606">✕</text></g>';
    Object.keys(NOS).forEach(function (k) { var n = NOS[k]; h += '<g class="no" data-n="' + k + '"><rect x="' + n[0] + '" y="' + n[1] + '" width="' + n[2] + '" height="' + n[3] + '" rx="10" fill="#0f1624" stroke="#2a3550" stroke-width="1.5"/><text x="' + (n[0] + 12) + '" y="' + (n[1] + n[3] / 2 - 3) + '" font-size="14" font-weight="700" fill="#e6e9ef" font-family="Segoe UI,sans-serif">' + n[4] + '</text><text x="' + (n[0] + 12) + '" y="' + (n[1] + n[3] / 2 + 15) + '" font-size="11.5" fill="#8b93a7" font-family="Consolas,monospace">' + n[5] + '</text></g>'; });
    h += '<g id="bolas"></g>';
    $('#arq').innerHTML = h;
    $('#fluxos').innerHTML = FLUXOS.map(function (f) { return '<button data-fl="' + f[0] + '">' + f[1] + '</button>'; }).join('');
    marcarFluxo();
  }
  function marcarFluxo() {
    var svg = $('#arq'), ativos = {}; svg.classList.add('focando');
    $$('#fluxos button').forEach(function (b) { b.classList.toggle('sel', b.dataset.fl === fluxo); });
    var arestas = ARES.map(function (a, i) { return { a: a, i: i }; }).filter(function (x) { return x.a[2].split(' ').indexOf(fluxo) >= 0; });
    if (fluxo === 'fallback') arestas.unshift({ a: ARES[4], i: 4, falha: true });
    $$('#arq .ar').forEach(function (p) { p.classList.remove('ativo'); p.style.stroke = ''; });
    arestas.forEach(function (x) { var p = $('#ar' + x.i); p.classList.add('ativo'); p.style.stroke = x.falha ? '#f87171' : '#38bdf8'; ativos[x.a[0]] = ativos[x.a[1]] = 1; });
    $$('#arq .no').forEach(function (g) { g.classList.toggle('ativo', !!ativos[g.dataset.n]); g.style.setProperty('--c', '#38bdf8'); });
    $('#falha').setAttribute('opacity', fluxo === 'fallback' ? 1 : 0);
    $('#arqLeg').textContent = FLUXOS.filter(function (f) { return f[0] === fluxo; })[0][2];
    bolas = arestas.filter(function (x) { return !x.falha; }).map(function (x, k) { return { p: $('#ar' + x.i), t: k * 0.18, cor: x.a[2] === 'local' ? '#34d399' : x.a[2] === 'sugestoes' ? '#a78bfa' : '#38bdf8' }; });
    $('#bolas').innerHTML = bolas.map(function (b, k) { return '<circle id="b' + k + '" r="5" fill="' + b.cor + '"><animate attributeName="r" values="4;6;4" dur="1s" repeatCount="indefinite"/></circle>'; }).join('');
  }
  function animarArq(t) {
    bolas.forEach(function (b, k) { var L = b.p.getTotalLength(), f = ((t / 1800) + b.t) % 1, pt = b.p.getPointAtLength(f * L), c = $('#b' + k); if (c) { c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y); } });
    arqAnim = requestAnimationFrame(animarArq);
  }
  $('#fluxos').addEventListener('click', function (e) { var b = e.target.closest('[data-fl]'); if (!b) return; fluxo = b.dataset.fl; clearInterval(autoFluxo); marcarFluxo(); });
  $('#arq').addEventListener('mousemove', function (e) { var g = e.target.closest('.no'); dica(e, g ? '<b>' + NOS[g.dataset.n][4] + '</b>' + esc(NOS[g.dataset.n][6]) : null); });
  $('#arq').addEventListener('mouseleave', function () { dica(null, null); });
  var autoFluxo = 0;

  /* ---------- fases ---------- */
  var METODO = ['Checklist aprovado', 'Construção', 'Validação com números', 'Publicação e conferência no ar'];
  $('#metodo').innerHTML = METODO.map(function (m) { return '<span>' + m + '</span>'; }).join('');
  var FASES = [['GV', 'Governar: a espinha dorsal', 'Autoavaliação de 27 controles, roda de maturidade na Central e plano de ação. Tudo o que veio depois aponta para cá.', ['Matriz cruzando NIST, ISO, Anatel e LGPD', 'Cálculo compartilhado por todos os módulos', 'Painel interativo com exemplo carregável']],
    ['DE', 'Detectar: o Mini-SOC', 'Primeiro módulo prático: gerar logs com ataques conhecidos e provar que as regras acham todos.', ['6 regras ajustáveis mapeadas ao MITRE ATT&CK', 'Modo ao vivo com fila de triagem', '315 de 315 ataques detectados, 0 falso positivo']],
    ['ID', 'Identificar: dados reais todo dia', 'Primeiro uso do GitHub Actions como "servidor": o catálogo KEV e o EPSS chegam sozinhos.', ['Coleta diária e branch de dados', 'Nota de prioridade com SLA', 'Corrida do catálogo e simulador "e se"']],
    ['RS', 'Responder: phishing por dentro', 'Ler um e-mail como um analista: do MIME bruto aos indicadores, sem nunca renderizar o HTML.', ['Leitor MIME no navegador', '~30 indicadores com peso explicado', 'Campanha ao vivo com 250 e-mails']],
    ['PR', 'Proteger: a nota do seu site', 'Auditor de cabeçalhos com laboratório de ataques reais num frame isolado e monitor diário de 16 sites.', ['Nota de A+ a F com penalidades', 'Gerador de configuração para 5 formatos', 'Segunda coleta diária no GitHub Actions']],
    ['RC', 'Recuperar: a crise', 'Fechamento: o que fazer quando tudo deu errado, com decisões, plano de recuperação e comunicação regulatória.', ['Exercício de ransomware com melhor caminho calculado', 'Plano de RTO/RPO e testes de restauração', 'Playbooks com relógio da ANPD']]];
  $('#linha').innerHTML = '<i class="trilha" id="trilha"></i>' + FASES.map(function (f, i) {
    return '<li class="fase" style="--c:' + F[f[0]].cor + '"><button><small>FASE ' + (i + 1) + '</small>' + f[1] + '<span class="seta">›</span></button><div class="corpo"><div><p>' + esc(f[2]) + '</p><ul>' + f[3].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><p><a href="' + MOD[f[0]].link + '">' + MOD[f[0]].botao + ' →</a></p></div></div></li>';
  }).join('');
  $('#linha').addEventListener('click', function (e) { var b = e.target.closest('.fase > button'); if (b) b.parentNode.classList.toggle('aberta'); });

  /* ---------- controles ---------- */
  function ctrl(id) { return CC.CONTROLES.filter(function (c) { return c.id === id; })[0]; }
  var MODULO_DE = {}; Object.keys(SUGERE).forEach(function (fn) { SUGERE[fn].forEach(function (id) { MODULO_DE[id] = fn; }); });
  var NORMAS = [['todas', 'Todas as normas'], ['obr', 'Obrigação Anatel'], ['rel', 'Relacionado à Anatel'], ['lgpd', 'Com artigo da LGPD'], ['mod', 'Ligado a um módulo']];
  var filtro = { fn: 'todas', norma: 'todas' };
  function passa(c, q) {
    if (filtro.fn !== 'todas' && c.fn !== filtro.fn) return false;
    if (filtro.norma === 'obr' && c.reg740 !== 'obrigacao') return false;
    if (filtro.norma === 'rel' && c.reg740 !== 'relacionado') return false;
    if (filtro.norma === 'lgpd' && !c.lgpd.length) return false;
    if (filtro.norma === 'mod' && !MODULO_DE[c.id]) return false;
    if (!q) return true;
    return [c.id, c.titulo, c.pergunta, c.acao, c.csf.join(' '), c.iso.join(' '), c.lgpd.join(' ')].join(' ').toLowerCase().indexOf(q) >= 0;
  }
  function marca(txt, q) { txt = esc(txt); if (!q) return txt; var i = txt.toLowerCase().indexOf(q); return i < 0 ? txt : txt.slice(0, i) + '<mark>' + txt.slice(i, i + q.length) + '</mark>' + txt.slice(i + q.length); }
  function renderTabela() {
    var q = $('#busca').value.trim().toLowerCase(), l = CC.CONTROLES.filter(function (c) { return passa(c, q); });
    $('#fFuncao').innerHTML = '<button data-fn="todas"' + (filtro.fn === 'todas' ? ' class="sel"' : '') + '>Todas as funções</button>' + CC.FUNCOES.map(function (f) { return '<button data-fn="' + f.id + '" style="--c:' + f.cor + '"' + (filtro.fn === f.id ? ' class="sel"' : '') + '>' + f.id + ' · ' + f.nome + '</button>'; }).join('');
    $('#fNorma').innerHTML = NORMAS.map(function (n) { return '<button data-no="' + n[0] + '"' + (filtro.norma === n[0] ? ' class="sel"' : '') + '>' + n[1] + '</button>'; }).join('');
    $('#tabela tbody').innerHTML = l.map(function (c, i) {
      var f = F[c.fn], m = MODULO_DE[c.id];
      return '<tr style="animation-delay:' + Math.min(i, 12) * 25 + 'ms"><td style="--c:' + f.cor + '"><span class="id">' + c.id + '</span>' + marca(c.titulo, q) + '<span class="perg">' + marca(c.pergunta, q) + '</span></td>' +
        '<td>' + c.csf.map(function (x) { return '<span class="pill">' + marca(x, q) + '</span>'; }).join('') + '</td><td>' + c.iso.map(function (x) { return '<span class="pill">' + marca(x, q) + '</span>'; }).join('') + '</td>' +
        '<td>' + (c.reg740 === 'obrigacao' ? '<span class="pill obr">obrigação</span>' : c.reg740 === 'relacionado' ? '<span class="pill rel">relacionado</span>' : '<span class="mut">—</span>') + '</td>' +
        '<td>' + (c.lgpd.length ? c.lgpd.map(function (x) { return '<span class="pill">' + marca(x, q) + '</span>'; }).join('') : '<span class="mut">—</span>') + '</td>' +
        '<td>' + (m ? '<a href="' + MOD[m].link + '">' + MOD[m].nome + ' →</a>' : '<span class="mut">autoavaliação</span>') + '</td></tr>';
    }).join('') || '<tr><td colspan="6" class="vazio">Nenhum controle com esse filtro.</td></tr>';
    var isos = {}, csfs = {}; l.forEach(function (c) { c.iso.forEach(function (x) { isos[x] = 1; }); c.csf.forEach(function (x) { csfs[x] = 1; }); });
    var B = [['Obrigações da Res. 740', l.filter(function (c) { return c.reg740 === 'obrigacao'; }).length, l.length, '#f87171'], ['Com artigo da LGPD', l.filter(function (c) { return c.lgpd.length; }).length, l.length, '#a78bfa'], ['Controles ISO citados', Object.keys(isos).length, 93, '#38bdf8'], ['Categorias do NIST CSF', Object.keys(csfs).length, 22, '#34d399']];
    $('#barrasN').innerHTML = B.map(function (b) { return '<div class="bn" style="--c:' + b[3] + '">' + b[0] + '<br><b>' + b[1] + '</b> <span>de ' + b[2] + '</span><div class="tr"><i data-w="' + (b[2] ? b[1] / b[2] * 100 : 0) + '%"></i></div></div>'; }).join('');
    requestAnimationFrame(function () { requestAnimationFrame(function () { $$('#barrasN i').forEach(function (i) { i.style.width = i.dataset.w; }); }); });
    $('#contagem').textContent = l.length + ' de ' + CC.CONTROLES.length + ' controles. ISO: total de controles do Anexo A da 27001:2022 (93). NIST: categorias do CSF 2.0 (22).';
  }
  $('#fFuncao').addEventListener('click', function (e) { var b = e.target.closest('[data-fn]'); if (b) { filtro.fn = b.dataset.fn; renderTabela(); } });
  $('#fNorma').addEventListener('click', function (e) { var b = e.target.closest('[data-no]'); if (b) { filtro.norma = b.dataset.no; renderTabela(); } });
  $('#busca').addEventListener('input', renderTabela);

  /* ---------- decisões ---------- */
  var DEC = [['🖥️', 'Sem servidor', '#38bdf8', 'Tudo no navegador, hospedado no GitHub Pages.', 'Custo zero, nada para manter e privacidade por padrão. A parte que precisaria de servidor (coletar dados todo dia) virou um GitHub Action que grava numa branch de dados.'],
    ['🎭', 'Dados fictícios', '#a78bfa', 'Empresas, pessoas, logs e e-mails inventados.', 'Domínios .example e .test, IPs de documentação (RFC 5737) e uma operadora que não existe. Dados públicos reais só onde fazem sentido: KEV, EPSS e cabeçalhos de sites públicos.'],
    ['🧭', 'Sugerir, nunca alterar', '#34d399', 'Os módulos sugerem níveis ao Governar.', 'A autoavaliação é de quem responde. Cada sugestão mostra o critério e a resposta atual, e o nível 4 nunca é sugerido, porque exige medição contínua que um laboratório não comprova.'],
    ['🎲', 'Determinístico', '#fbbf24', 'Mesma entrada, mesmo resultado.', 'Logs com semente, simulações sem sorteio e o melhor caminho do exercício calculado por busca em todas as rotas. Isso permite validar com números e repetir uma demonstração.'],
    ['⚖️', 'Regulação sem invenção', '#f87171', 'Só prazos e artigos conferidos.', 'ANPD em 3 dias úteis (Res. CD/ANPD 15/2024) e LGPD art. 48. Para a Anatel, o projeto cita o procedimento da Res. 740/2020 sem inventar prazo nem artigo.'],
    ['✨', 'Interativo por padrão', '#f472b6', 'Toda tela tem "e se", modo ao vivo e animação.', 'Filtros, simulações, replays e destaque do que muda. A ideia é que quem visita aprenda mexendo, não lendo.'],
    ['🧱', 'Sem build nem dependências', '#38bdf8', 'HTML, CSS e JavaScript puros; Python só com a biblioteca padrão.', 'Abre em qualquer navegador e qualquer pessoa consegue ler o código. Nenhum pacote de terceiros para atualizar.'],
    ['🔒', 'Nada sai da máquina', '#34d399', 'Arquivos colados ou importados ficam no navegador.', 'O HTML de e-mails nunca é renderizado, o laboratório de XSS roda num frame isolado (sandbox) e o estado fica no localStorage.'],
    ['🚫', 'O que não é', '#8b93a7', 'Não é auditoria, ferramenta de produção nem orientação jurídica.', 'É um portfólio educativo: mostra raciocínio e método. Para uso real, cada módulo precisaria de dados da empresa, processo e revisão especializada.']];
  $('#listaDec').innerHTML = DEC.map(function (d) { return '<div class="dec" style="--c:' + d[2] + '" tabindex="0"><h4><span class="ic">' + d[0] + '</span>' + d[1] + '</h4><p>' + d[3] + '</p><div class="mais"><div><p>' + d[4] + '</p></div></div></div>'; }).join('');
  $('#listaDec').addEventListener('click', function (e) { var d = e.target.closest('.dec'); if (d) d.classList.toggle('aberta'); });
  $('#listaDec').addEventListener('keydown', function (e) { var d = e.target.closest('.dec'); if (d && e.key === 'Enter') d.classList.toggle('aberta'); });

  /* ---------- glossário ---------- */
  var G = [['ANPD', 'Regulação', 'Autoridade Nacional de Proteção de Dados, que fiscaliza a LGPD e recebe a comunicação de incidentes.'], ['ATT&CK', 'Detecção', 'Base do MITRE com táticas e técnicas usadas por atacantes reais, como T1110 (força bruta).'],
    ['Backup imutável', 'Recuperação', 'Cópia que ninguém consegue apagar nem cifrar durante o prazo de retenção, nem o ransomware.'], ['Clickjacking', 'Web', 'Esconder um site dentro de outro para enganar o clique. Evitado com frame-ancestors ou X-Frame-Options.'],
    ['CSP', 'Web', 'Content-Security-Policy: diz ao navegador de onde scripts e outros recursos podem vir. Principal defesa contra XSS.'], ['CVE', 'Vulnerabilidades', 'Identificador público de uma vulnerabilidade, como CVE-2024-0001.'],
    ['CWE', 'Vulnerabilidades', 'Tipo de fraqueza por trás de uma falha, como injeção de SQL (CWE-89).'], ['DKIM', 'E-mail', 'Assinatura digital que prova que o e-mail saiu do domínio informado e não foi alterado.'],
    ['DMARC', 'E-mail', 'Política do domínio que diz o que fazer com e-mails que falham no SPF e no DKIM.'], ['EDR', 'Detecção', 'Endpoint Detection and Response: proteção das estações e servidores que detecta e bloqueia comportamento malicioso.'],
    ['EPSS', 'Vulnerabilidades', 'Probabilidade de uma falha ser explorada nos próximos 30 dias, publicada pela FIRST.'], ['Falso positivo', 'Detecção', 'Alerta disparado por algo que não era ataque. O oposto, ataque sem alerta, é falso negativo.'],
    ['HSTS', 'Web', 'Obriga o navegador a usar sempre HTTPS no site, o que impede o SSL stripping.'], ['KEV', 'Vulnerabilidades', 'Known Exploited Vulnerabilities: catálogo da CISA com falhas exploradas de verdade.'],
    ['LGPD', 'Regulação', 'Lei Geral de Proteção de Dados (Lei 13.709/2018). O art. 48 trata da comunicação de incidentes.'], ['MFA', 'Identidade', 'Autenticação multifator: senha mais um segundo fator. A fadiga de MFA tenta vencer o usuário pelo cansaço.'],
    ['NIST CSF 2.0', 'Governança', 'Framework de cibersegurança do NIST organizado em 6 funções: Governar, Identificar, Proteger, Detectar, Responder e Recuperar.'], ['Password spraying', 'Detecção', 'Testar poucas senhas comuns em muitas contas, para não bloquear nenhuma.'],
    ['Phishing', 'E-mail', 'Mensagem que se passa por alguém confiável para roubar dados, dinheiro ou acesso.'], ['Playbook', 'Resposta', 'Roteiro de passos para um tipo de incidente: conter, erradicar, recuperar, comunicar e aprender.'],
    ['Ransomware', 'Recuperação', 'Malware que cifra os dados e pede resgate; hoje costuma também copiar os dados e ameaçar publicar.'], ['Res. Anatel 740', 'Regulação', 'Regulamento de segurança cibernética aplicada ao setor de telecomunicações (2020).'],
    ['Regra 3-2-1', 'Recuperação', 'Três cópias, em duas mídias diferentes, uma fora do local (e de preferência imutável).'], ['RPO', 'Recuperação', 'Recovery Point Objective: quanto dado é aceitável perder, medido em tempo.'],
    ['RTO', 'Recuperação', 'Recovery Time Objective: em quanto tempo o serviço precisa voltar.'], ['SLA', 'Gestão', 'Prazo combinado para um serviço ou correção, como corrigir falha crítica em 7 dias.'],
    ['SOC', 'Detecção', 'Security Operations Center: equipe que monitora alertas e investiga incidentes.'], ['SPF', 'E-mail', 'Lista de servidores autorizados a enviar e-mail por um domínio.'],
    ['SSL stripping', 'Web', 'Ataque que rebaixa a conexão para HTTP sem criptografia. O HSTS impede.'], ['XSS', 'Web', 'Cross-site scripting: injetar script numa página para rodar no navegador de quem visita.']];
  var CORG = { Regulação: '#a78bfa', Detecção: '#fbbf24', Recuperação: '#f472b6', Web: '#34d399', Vulnerabilidades: '#38bdf8', 'E-mail': '#f87171', Identidade: '#34d399', Governança: '#a78bfa', Resposta: '#f87171', Gestão: '#8b93a7' };
  var letra = null;
  function norm(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function renderG() {
    var q = norm($('#buscaG').value.trim()), tem = {};
    G.forEach(function (g) { tem[norm(g[0])[0].toUpperCase()] = 1; });
    $('#letras').innerHTML = '<button data-l=""' + (!letra ? ' class="sel"' : '') + ' style="width:auto;padding:0 9px">Todas</button>' + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(function (l) { return '<button data-l="' + l + '"' + (letra === l ? ' class="sel"' : '') + (tem[l] ? '' : ' disabled') + '>' + l + '</button>'; }).join('');
    var l = G.filter(function (g) { return (!letra || norm(g[0])[0].toUpperCase() === letra) && (!q || norm(g.join(' ')).indexOf(q) >= 0); });
    $('#gloss').innerHTML = l.map(function (g, i) { return '<div class="termo" style="--c:' + (CORG[g[1]] || '#38bdf8') + ';animation-delay:' + Math.min(i, 9) * 30 + 'ms"><b>' + esc(g[0]) + '</b><small>' + g[1] + '</small><p>' + esc(g[2]) + '</p></div>'; }).join('') || '<p class="vazio">Nenhum termo encontrado.</p>';
  }
  $('#letras').addEventListener('click', function (e) { var b = e.target.closest('[data-l]'); if (!b || b.disabled) return; letra = b.dataset.l || null; renderG(); });
  $('#buscaG').addEventListener('input', function () { letra = null; renderG(); });

  /* ---------- estrutura ---------- */
  var ARV = ['central-ciber', [['index.html', 'Central: roda de maturidade e módulos'], ['README.md', 'documentação técnica resumida'], ['capa.png', 'capa do card no portfólio'],
    ['assets', [['controles.js', '27 controles, funções, níveis e cálculo'], ['estilo.css', 'identidade visual compartilhada']]],
    ['governar', [['index.html', ''], ['governar.js', 'autoavaliação e plano de ação'], ['governar.css', '']]],
    ['identificar', [['coletar_kev.py', 'coleta diária do KEV e do EPSS'], ['identificar.js', 'panorama, prioridade e SLA'], ['dados', [['kev.json', 'cópia local']]]]],
    ['proteger', [['coletar_cabecalhos.py', 'coleta diária de 16 sites'], ['regras.js', 'leitura, nota e gerador'], ['proteger.js', 'auditor, laboratório e monitor'], ['dados', [['cabecalhos.json', 'cópia local']]]]],
    ['detectar', [['gerador.js', 'logs sintéticos com semente'], ['regras.js', '6 regras do MITRE ATT&CK'], ['detectar.js', 'painel, ao vivo e triagem']]],
    ['responder', [['analisador.js', 'leitor MIME e indicadores'], ['responder.js', 'análise e campanha ao vivo']]],
    ['recuperar', [['recuperar.js', 'exercício, plano, testes e playbooks']]],
    ['docs', [['index.html', 'esta página'], ['docs.js', ''], ['docs.css', '']]]]];
  function arvH(no, abre) { if (!Array.isArray(no[1])) return '<div class="arq-f">📄 ' + no[0] + (no[1] ? '<span>' + esc(no[1]) + '</span>' : '') + '</div>'; return '<details' + (abre ? ' open' : '') + '><summary>' + no[0] + '/</summary>' + no[1].map(function (x) { return arvH(x, false); }).join('') + '</details>'; }
  $('#arvore').innerHTML = arvH(ARV, true) + '<details><summary>.github/workflows</summary><div class="arq-f">📄 kev.yml<span>10:17 UTC</span></div><div class="arq-f">📄 cabecalhos.yml<span>10:37 UTC</span></div></details>';
  $$('.copiar').forEach(function (b) { b.addEventListener('click', function () { navigator.clipboard.writeText(b.dataset.copia).then(function () { toast('📋 Comando copiado'); }); }); });

  /* ---------- índice, revelação e progresso ---------- */
  var secs = $$('main section[id]');
  function rolar() {
    var y = scrollY + 140, at = secs[0].id; secs.forEach(function (s) { if (s.offsetTop <= y) at = s.id; });
    $$('#indice a').forEach(function (a) { a.classList.toggle('ativo', a.getAttribute('href') === '#' + at); });
    var max = document.documentElement.scrollHeight - innerHeight; $('#progresso').style.width = (max > 0 ? scrollY / max * 100 : 0) + '%';
  }
  addEventListener('scroll', rolar, { passive: true });
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return; e.target.classList.add('visivel'); io.unobserve(e.target);
      if (e.target.id === 'fases') setTimeout(function () { $('#trilha').style.height = 'calc(100% - 12px)'; }, 200);
      if (e.target.id === 'arquitetura' && !arqAnim && !REDUZ) { arqAnim = requestAnimationFrame(animarArq); var k = 0; autoFluxo = setInterval(function () { k = (k + 1) % FLUXOS.length; fluxo = FLUXOS[k][0]; marcarFluxo(); }, 6000); }
    });
  }, { threshold: 0.12 }) : null;
  $$('.revela').forEach(function (s) { if (io) io.observe(s); else s.classList.add('visivel'); });
  if (!io || REDUZ) { $('#trilha').style.height = 'calc(100% - 12px)'; bolas.length && animarArq(0); }

  roda(); ficha(false); arq(); renderTabela(); renderG(); rolar();
  if (location.hash) setTimeout(function () { var s = document.getElementById(location.hash.slice(1)); if (s) { s.classList.add('visivel'); s.scrollIntoView(); } }, 100);
  window.DOCS_ = { MOD: MOD, filtro: filtro, renderTabela: renderTabela };
})();
