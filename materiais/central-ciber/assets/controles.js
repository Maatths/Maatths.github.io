/* Central de Segurança Cibernética: base de controles do módulo Governar.
   Cada controle se liga a uma função do NIST CSF 2.0 e traz o mapeamento
   para ISO/IEC 27001:2022 (Anexo A), Resolução Anatel nº 740/2020 e LGPD.
   O mapeamento é uma leitura de apoio, não parecer jurídico: confira sempre o texto vigente. */

window.CC = window.CC || {};

CC.FUNCOES = [
  { id: 'GV', nome: 'Governar',     en: 'Govern',   cor: '#a78bfa', modulo: 'governar',    desc: 'Estratégia, políticas, papéis, riscos e cadeia de fornecedores.' },
  { id: 'ID', nome: 'Identificar',  en: 'Identify', cor: '#38bdf8', modulo: 'identificar', desc: 'Ativos, dados, vulnerabilidades e ameaças conhecidas.' },
  { id: 'PR', nome: 'Proteger',     en: 'Protect',  cor: '#34d399', modulo: 'proteger',    desc: 'Identidades, dados, configuração segura e conscientização.' },
  { id: 'DE', nome: 'Detectar',     en: 'Detect',   cor: '#fbbf24', modulo: 'detectar',    desc: 'Logs, monitoramento contínuo e casos de uso de detecção.' },
  { id: 'RS', nome: 'Responder',    en: 'Respond',  cor: '#f87171', modulo: 'responder',   desc: 'Tratamento, análise e comunicação de incidentes.' },
  { id: 'RC', nome: 'Recuperar',    en: 'Recover',  cor: '#f472b6', modulo: 'recuperar',   desc: 'Continuidade, restauração e comunicação de crise.' }
];

CC.NIVEIS = [
  { v: 0, nome: 'Inexistente', desc: 'Não existe ou não se sabe.' },
  { v: 1, nome: 'Inicial',     desc: 'Feito de forma pontual, depende de pessoas.' },
  { v: 2, nome: 'Definido',    desc: 'Documentado e aprovado, mas aplicado de forma parcial.' },
  { v: 3, nome: 'Gerenciado',  desc: 'Aplicado em toda a organização, com responsável e evidências.' },
  { v: 4, nome: 'Otimizado',   desc: 'Medido por indicadores e melhorado continuamente.' }
];

/* reg740: 'obrigacao' = tema tratado como obrigação no regulamento;
           'relacionado' = apoia o cumprimento, sem ser obrigação expressa. */
CC.CONTROLES = [
  // ---------- GOVERNAR ----------
  { id: 'GV-1', fn: 'GV', titulo: 'Política de segurança cibernética',
    pergunta: 'Existe uma política de segurança cibernética aprovada pela alta direção e revisada periodicamente?',
    acao: 'Aprovar a política na diretoria, publicar internamente e fixar ciclo de revisão anual.',
    csf: ['GV.PO'], iso: ['5.1'], reg740: 'obrigacao', lgpd: ['art. 50'] },
  { id: 'GV-2', fn: 'GV', titulo: 'Responsáveis formais',
    pergunta: 'Há um responsável formal pela segurança cibernética e um encarregado de dados pessoais (DPO) nomeado?',
    acao: 'Nomear formalmente o responsável por segurança cibernética e o encarregado, com papéis e suplentes definidos.',
    csf: ['GV.RR'], iso: ['5.2', '5.3'], reg740: 'obrigacao', lgpd: ['art. 41'] },
  { id: 'GV-3', fn: 'GV', titulo: 'Gestão de riscos cibernéticos',
    pergunta: 'Os riscos cibernéticos são avaliados com metodologia definida, apetite de risco e reporte à diretoria?',
    acao: 'Adotar metodologia de risco (ex.: ISO 27005), definir apetite de risco e levar o mapa de riscos à diretoria a cada trimestre.',
    csf: ['GV.RM', 'GV.OV'], iso: ['Cl. 6.1', 'Cl. 8.2'], reg740: 'relacionado', lgpd: [] },
  { id: 'GV-4', fn: 'GV', titulo: 'Requisitos legais e regulatórios',
    pergunta: 'As obrigações legais, regulatórias e contratuais de segurança (Anatel, LGPD, contratos) estão mapeadas e acompanhadas?',
    acao: 'Criar matriz de obrigações com dono, prazo e evidência; revisar a cada nova norma publicada.',
    csf: ['GV.OC'], iso: ['5.31'], reg740: 'relacionado', lgpd: ['art. 50'] },
  { id: 'GV-5', fn: 'GV', titulo: 'Segurança na cadeia de fornecedores',
    pergunta: 'Fornecedores e equipamentos passam por requisitos de segurança em contrato, avaliação e certificação?',
    acao: 'Incluir cláusulas de segurança nos contratos, avaliar fornecedores críticos e exigir equipamentos homologados com requisitos de segurança.',
    csf: ['GV.SC'], iso: ['5.19', '5.20', '5.21', '5.22'], reg740: 'obrigacao', lgpd: ['art. 39'],
    extra: 'Ato Anatel nº 77/2021 (requisitos de segurança para equipamentos CPE)' },

  // ---------- IDENTIFICAR ----------
  { id: 'ID-1', fn: 'ID', titulo: 'Inventário de ativos',
    pergunta: 'Existe inventário atualizado de hardware, software e sistemas, com dono e criticidade?',
    acao: 'Implantar inventário automatizado (descoberta de rede + CMDB) com dono e criticidade de cada ativo.',
    csf: ['ID.AM'], iso: ['5.9'], reg740: 'relacionado', lgpd: [] },
  { id: 'ID-2', fn: 'ID', titulo: 'Infraestrutura crítica mapeada',
    pergunta: 'A infraestrutura crítica de telecom (núcleo, transporte, data centers) e suas dependências estão mapeadas?',
    acao: 'Mapear elementos críticos de rede, dependências e pontos únicos de falha, com plano de resiliência para cada um.',
    csf: ['ID.AM', 'ID.RA'], iso: ['5.9', '5.30'], reg740: 'obrigacao', lgpd: [] },
  { id: 'ID-3', fn: 'ID', titulo: 'Ciclos de avaliação de vulnerabilidades',
    pergunta: 'São feitos ciclos periódicos de avaliação de vulnerabilidades (varreduras e testes de intrusão)?',
    acao: 'Agendar varreduras mensais, pentest anual nos sistemas críticos e SLA de correção por gravidade (CVSS).',
    csf: ['ID.RA'], iso: ['8.8'], reg740: 'obrigacao', lgpd: ['art. 46'], liga: 'identificar' },
  { id: 'ID-4', fn: 'ID', titulo: 'Inteligência de ameaças',
    pergunta: 'A organização acompanha fontes de inteligência de ameaças (CISA KEV, CERT.br, CTIR Gov, alertas de fabricantes)?',
    acao: 'Assinar fontes de inteligência e cruzar o catálogo KEV com o inventário para priorizar correções.',
    csf: ['ID.RA'], iso: ['5.7'], reg740: 'relacionado', lgpd: [], liga: 'identificar' },
  { id: 'ID-5', fn: 'ID', titulo: 'Registro das operações com dados pessoais',
    pergunta: 'Existe registro das operações de tratamento de dados pessoais (finalidade, base legal, sistemas)?',
    acao: 'Montar o registro das operações de tratamento por área e manter atualizado a cada novo sistema ou processo.',
    csf: ['ID.AM'], iso: ['5.34'], reg740: null, lgpd: ['art. 37'] },

  // ---------- PROTEGER ----------
  { id: 'PR-1', fn: 'PR', titulo: 'Autenticação multifator',
    pergunta: 'Acessos remotos, e-mail e sistemas críticos exigem autenticação multifator (MFA)?',
    acao: 'Exigir MFA em acesso remoto, e-mail, nuvem e sistemas críticos, começando pelas contas privilegiadas.',
    csf: ['PR.AA'], iso: ['5.15', '8.5'], reg740: 'relacionado', lgpd: ['art. 46'] },
  { id: 'PR-2', fn: 'PR', titulo: 'Acessos privilegiados',
    pergunta: 'Acessos privilegiados seguem o mínimo privilégio, com cofre de senhas e revisão periódica?',
    acao: 'Implantar cofre de senhas (PAM), remover administradores locais e revisar acessos a cada trimestre.',
    csf: ['PR.AA'], iso: ['5.18', '8.2'], reg740: 'relacionado', lgpd: ['art. 46'] },
  { id: 'PR-3', fn: 'PR', titulo: 'Conscientização e treinamento',
    pergunta: 'Colaboradores recebem treinamento de segurança e simulações de phishing periódicas?',
    acao: 'Criar trilha anual obrigatória e campanhas trimestrais de simulação de phishing com indicador de cliques.',
    csf: ['PR.AT'], iso: ['6.3'], reg740: 'relacionado', lgpd: ['art. 50'], liga: 'responder' },
  { id: 'PR-4', fn: 'PR', titulo: 'Criptografia de dados',
    pergunta: 'Dados sensíveis são criptografados em trânsito e em repouso, com gestão de chaves?',
    acao: 'Padronizar TLS 1.2+ em todos os serviços, criptografar bases com dados pessoais e centralizar a gestão de chaves.',
    csf: ['PR.DS'], iso: ['8.24'], reg740: null, lgpd: ['art. 46'], liga: 'proteger' },
  { id: 'PR-5', fn: 'PR', titulo: 'Configuração segura e atualizações',
    pergunta: 'Sistemas seguem padrões de configuração segura (hardening) e recebem atualizações dentro de prazos definidos?',
    acao: 'Adotar baselines (ex.: CIS Benchmarks), verificar desvios automaticamente e cumprir SLA de patches.',
    csf: ['PR.PS'], iso: ['8.8', '8.9'], reg740: 'relacionado', lgpd: ['art. 46'], liga: 'proteger' },
  { id: 'PR-6', fn: 'PR', titulo: 'Backups protegidos',
    pergunta: 'Backups são feitos com regra 3-2-1, com cópia isolada ou imutável contra ransomware?',
    acao: 'Aplicar regra 3-2-1 com uma cópia offline ou imutável e acesso separado das credenciais do domínio.',
    csf: ['PR.DS'], iso: ['8.13'], reg740: null, lgpd: ['art. 46'] },

  // ---------- DETECTAR ----------
  { id: 'DE-1', fn: 'DE', titulo: 'Logs centralizados',
    pergunta: 'Logs de segurança são centralizados (SIEM), protegidos contra alteração e retidos por prazo definido?',
    acao: 'Centralizar logs de autenticação, rede e sistemas críticos em SIEM, com retenção mínima definida em política.',
    csf: ['DE.CM'], iso: ['8.15'], reg740: 'relacionado', lgpd: ['art. 46'], liga: 'detectar' },
  { id: 'DE-2', fn: 'DE', titulo: 'Monitoramento contínuo',
    pergunta: 'Existe monitoramento de segurança 24x7 (SOC próprio ou contratado) com tempo de resposta definido?',
    acao: 'Contratar ou estruturar SOC 24x7 com SLA de triagem e escalonamento por gravidade.',
    csf: ['DE.CM'], iso: ['8.16'], reg740: 'relacionado', lgpd: [], liga: 'detectar' },
  { id: 'DE-3', fn: 'DE', titulo: 'Casos de uso de detecção',
    pergunta: 'As regras de detecção são mapeadas às técnicas do MITRE ATT&CK e testadas periodicamente?',
    acao: 'Mapear regras ao MITRE ATT&CK, medir cobertura das técnicas prioritárias e testar com simulação de ataques.',
    csf: ['DE.AE'], iso: ['8.16'], reg740: null, lgpd: [], liga: 'detectar' },
  { id: 'DE-4', fn: 'DE', titulo: 'Proteção de endpoints',
    pergunta: 'Estações e servidores têm proteção contra malware com detecção e resposta (EDR)?',
    acao: 'Implantar EDR em 100% das estações e servidores, com alerta integrado ao SOC.',
    csf: ['DE.CM'], iso: ['8.7'], reg740: null, lgpd: ['art. 46'] },

  // ---------- RESPONDER ----------
  { id: 'RS-1', fn: 'RS', titulo: 'Plano de resposta a incidentes',
    pergunta: 'Existe plano de resposta a incidentes com papéis, playbooks e exercícios simulados?',
    acao: 'Publicar plano com equipe de resposta, playbooks por tipo de incidente e exercício simulado semestral.',
    csf: ['RS.MA'], iso: ['5.24', '5.26'], reg740: 'relacionado', lgpd: ['art. 50'], liga: 'recuperar' },
  { id: 'RS-2', fn: 'RS', titulo: 'Notificação de incidentes à Anatel',
    pergunta: 'Incidentes relevantes são notificados à Anatel e compartilhados com o setor, com critérios e fluxo definidos?',
    acao: 'Definir critério de "incidente relevante", fluxo de notificação à Anatel e ponto de contato para troca de informações no setor.',
    csf: ['RS.CO'], iso: ['5.24', '5.5'], reg740: 'obrigacao', lgpd: [] },
  { id: 'RS-3', fn: 'RS', titulo: 'Comunicação de incidentes à ANPD',
    pergunta: 'Incidentes com dados pessoais que possam causar risco ou dano relevante são comunicados à ANPD e aos titulares no prazo?',
    acao: 'Criar fluxo de avaliação de risco ao titular e comunicação à ANPD em até 3 dias úteis (Res. CD/ANPD nº 15/2024).',
    csf: ['RS.CO'], iso: ['5.34', '5.26'], reg740: null, lgpd: ['art. 48'] },
  { id: 'RS-4', fn: 'RS', titulo: 'Análise e lições aprendidas',
    pergunta: 'Após cada incidente há análise de causa raiz, preservação de evidências e registro de lições aprendidas?',
    acao: 'Padronizar relatório pós-incidente com causa raiz, cadeia de custódia das evidências e ações corretivas com prazo.',
    csf: ['RS.AN'], iso: ['5.27', '5.28'], reg740: null, lgpd: [], liga: 'responder' },

  // ---------- RECUPERAR ----------
  { id: 'RC-1', fn: 'RC', titulo: 'Continuidade e recuperação de desastres',
    pergunta: 'Há plano de continuidade e de recuperação de desastres com RTO e RPO definidos para serviços críticos?',
    acao: 'Definir RTO e RPO por serviço crítico e documentar o plano de recuperação de cada um.',
    csf: ['RC.RP'], iso: ['5.29', '5.30'], reg740: 'relacionado', lgpd: [], liga: 'recuperar' },
  { id: 'RC-2', fn: 'RC', titulo: 'Testes de restauração',
    pergunta: 'A restauração de backups e a recuperação dos serviços críticos são testadas periodicamente?',
    acao: 'Testar restauração dos sistemas críticos a cada trimestre e registrar o tempo real versus o RTO.',
    csf: ['RC.RP'], iso: ['5.30', '8.13'], reg740: null, lgpd: ['art. 46'] },
  { id: 'RC-3', fn: 'RC', titulo: 'Comunicação de crise',
    pergunta: 'Existe plano de comunicação de crise com clientes, imprensa e órgãos reguladores?',
    acao: 'Preparar modelos de comunicado, porta-vozes e fluxo de aprovação para clientes, imprensa e reguladores.',
    csf: ['RC.CO'], iso: ['5.24', '5.29'], reg740: 'relacionado', lgpd: ['art. 48'], liga: 'recuperar' }
];

/* Exemplo fictício para demonstração: "Operadora Exemplo", porte grande. */
CC.EXEMPLO = {
  perfil: { nome: 'Operadora Exemplo (fictícia)', porte: 'grande', dadosPessoais: true, alvo: 3 },
  respostas: {
    'GV-1': 3, 'GV-2': 3, 'GV-3': 2, 'GV-4': 2, 'GV-5': 1,
    'ID-1': 2, 'ID-2': 2, 'ID-3': 2, 'ID-4': 1, 'ID-5': 3,
    'PR-1': 2, 'PR-2': 1, 'PR-3': 3, 'PR-4': 3, 'PR-5': 2, 'PR-6': 1,
    'DE-1': 2, 'DE-2': 1, 'DE-3': 0, 'DE-4': 3,
    'RS-1': 2, 'RS-2': 1, 'RS-3': 2, 'RS-4': 1,
    'RC-1': 2, 'RC-2': 0, 'RC-3': 1
  }
};

CC.STORAGE = 'centralCiber.governar.v1';

/* Cálculos compartilhados (usados pelo módulo e pela página inicial). */
CC.calcular = function (estado) {
  var r = estado.respostas || {};
  var perfil = estado.perfil || {};
  var alvo = perfil.alvo || 3;
  var aplica740 = perfil.porte !== 'pequeno' && perfil.porte !== 'fora';
  var aplicaLGPD = perfil.dadosPessoais !== false;

  var porFuncao = {};
  CC.FUNCOES.forEach(function (f) { porFuncao[f.id] = { soma: 0, n: 0, respondidos: 0 }; });

  var lacunas = [];
  var respondidos = 0;
  CC.CONTROLES.forEach(function (c) {
    var v = r[c.id];
    var pf = porFuncao[c.fn];
    pf.n++;
    if (typeof v === 'number') { pf.soma += v; pf.respondidos++; respondidos++; }
    var nivel = typeof v === 'number' ? v : 0;
    var gap = Math.max(0, alvo - nivel);
    if (gap > 0) {
      var peso = 1, motivos = [];
      if (c.reg740 === 'obrigacao' && aplica740) { peso += 2; motivos.push('Anatel'); }
      if (c.lgpd.length && aplicaLGPD) { peso += 1; motivos.push('LGPD'); }
      var pontos = gap * peso;
      lacunas.push({
        c: c, nivel: nivel, gap: gap, pontos: pontos, motivos: motivos,
        prioridade: pontos >= 6 ? 'alta' : pontos >= 3 ? 'media' : 'baixa',
        naoConforme: c.reg740 === 'obrigacao' && aplica740 && nivel < 2
      });
    }
  });
  lacunas.sort(function (a, b) { return b.pontos - a.pontos || a.nivel - b.nivel; });

  var funcoes = CC.FUNCOES.map(function (f) {
    var pf = porFuncao[f.id];
    return { f: f, media: pf.n ? pf.soma / pf.n : 0, pct: pf.n ? Math.round(pf.soma / (pf.n * 4) * 100) : 0 };
  });
  var geral = Math.round(funcoes.reduce(function (s, x) { return s + x.pct; }, 0) / funcoes.length);

  function cobertura(filtro) {
    var lista = CC.CONTROLES.filter(filtro);
    if (!lista.length) return null;
    var ok = lista.filter(function (c) { return (r[c.id] || 0) >= alvo; }).length;
    return { ok: ok, total: lista.length, pct: Math.round(ok / lista.length * 100) };
  }
  var frameworks = [
    { nome: 'Res. Anatel nº 740/2020', sub: 'temas tratados como obrigação', aplica: aplica740,
      cob: cobertura(function (c) { return c.reg740 === 'obrigacao'; }) },
    { nome: 'LGPD', sub: 'controles ligados a artigos da lei', aplica: aplicaLGPD,
      cob: cobertura(function (c) { return c.lgpd.length > 0; }) },
    { nome: 'NIST CSF 2.0', sub: '6 funções, ' + CC.CONTROLES.length + ' controles', aplica: true,
      cob: cobertura(function () { return true; }) },
    { nome: 'ISO/IEC 27001:2022', sub: 'controles do Anexo A', aplica: true,
      cob: cobertura(function (c) { return c.iso.some(function (x) { return x.indexOf('Cl.') !== 0; }); }) }
  ];

  return {
    alvo: alvo, aplica740: aplica740, aplicaLGPD: aplicaLGPD,
    respondidos: respondidos, total: CC.CONTROLES.length,
    funcoes: funcoes, geral: geral, lacunas: lacunas, frameworks: frameworks,
    naoConformes: lacunas.filter(function (l) { return l.naoConforme; }).length
  };
};

CC.faixa = function (pct) {
  if (pct >= 75) return { nome: 'Avançado', cor: '#34d399' };
  if (pct >= 50) return { nome: 'Intermediário', cor: '#38bdf8' };
  if (pct >= 25) return { nome: 'Básico', cor: '#fbbf24' };
  return { nome: 'Crítico', cor: '#f87171' };
};
