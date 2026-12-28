/* Laboratório Purple Team · fase 3: 12 regras iniciais, uma por passo do MARÉ CINZA.
   "crua" é a primeira tentativa e erra de propósito; "ajustada" é uma solução possível. */
(function () {
  'use strict';
  function topo(titulo, tag, extra) { return ['title: ' + titulo].concat(extra || [], ['status: experimental', 'tags:', '  - attack.' + tag]); }
  function simples(titulo, tag, fonte, det, nivel) { return topo(titulo, tag).concat(['logsource:'], fonte.map(function (f) { return '  ' + f; }), ['detection:'], det.map(function (d) { return '  ' + d; }), ['level: ' + nivel]).join('\n') + '\n'; }
  function conta(titulo, tag, nome, fonte, det, cor, nivel) {
    return ['title: Base de ' + nome, 'name: ' + nome, 'logsource:'].concat(fonte.map(function (f) { return '  ' + f; }), ['detection:'], det.map(function (d) { return '  ' + d; }),
      ['---'], topo(titulo, tag), ['correlation:'], cor.map(function (c) { return '  ' + c; }), ['level: ' + nivel]).join('\n') + '\n';
  }

  window.PT_REGRAS = [
    { passo: 1, crua: conta('Muitos erros 4xx do mesmo IP', 't1595.002', 'erro_4xx', ['category: webserver'],
        ['selection:', '  status:', '    - 403', '    - 404', 'condition: selection'],
        ['type: event_count', 'rules:', '  - erro_4xx', 'group-by:', '  - src_ip', 'timespan: 5m', 'condition:', '  gte: 20'], 'medium'),
      ajustada: conta('Muitos erros 4xx do mesmo IP', 't1595.002', 'erro_4xx', ['category: webserver'],
        ['selection:', '  status:', '    - 403', '    - 404', 'filter_varredura_contratada:', '  src_ip: 192.0.2.50', 'condition: selection and not filter_varredura_contratada'],
        ['type: event_count', 'rules:', '  - erro_4xx', 'group-by:', '  - src_ip', 'timespan: 1h', 'condition:', '  gte: 15'], 'medium'),
      porque: 'A janela de 1 hora pega a varredura lenta, e o IP da varredura contratada sai por um filtro com nome claro.' },

    { passo: 2, crua: simples('Erro 500 no portal da borda', 't1190', ['category: webserver'],
        ['selection:', "  host: 'vpn-borda-01'", '  status: 500', 'condition: selection'], 'medium'),
      ajustada: simples('Serviço web da borda abrindo outro processo', 't1190', ['category: process_creation'],
        ['selection:', "  ParentImage|endswith: '/vpn-web'", 'condition: selection'], 'high'),
      porque: 'Erro 500 acontece todo dia. O serviço da VPN abrir outro processo não faz parte da rotina, então o sinal fica limpo.' },

    { passo: 3, crua: simples('Página nova em pasta publicada', 't1505.003', ['category: file_event', 'product: linux'],
        ['selection:', "  TargetFilename|startswith: '/var/www/'", "  TargetFilename|endswith: '.jsp'", 'condition: selection'], 'medium'),
      ajustada: simples('Página criada pelo próprio servidor web', 't1505.003', ['category: file_event', 'product: linux'],
        ['selection:', "  Image|endswith: '/httpd'", "  TargetFilename|startswith: '/var/www/'", 'condition: selection'], 'high'),
      porque: 'Quem publica página é a ferramenta de publicação. O próprio servidor web gravar uma página é o comportamento estranho.' },

    { passo: 4, crua: simples('PowerShell com comando codificado', 't1059.001', ['category: process_creation', 'product: windows'],
        ['selection:', "  Image|endswith: '\\powershell.exe'", "  CommandLine|contains: '-EncodedCommand'", 'condition: selection'], 'medium'),
      ajustada: simples('PowerShell codificado com pai incomum', 't1059.001', ['category: process_creation', 'product: windows'],
        ['selection:', "  Image|endswith: '\\powershell.exe'", "  CommandLine|contains: ' -enc'", 'filter_inventario:', "  ParentImage|endswith: '\\gestao-endpoint.exe'", 'condition: selection and not filter_inventario'], 'high'),
      porque: 'A forma abreviada -enc também entra, e a ferramenta de inventário sai pelo processo pai.' },

    { passo: 5, crua: simples('Acesso à memória do LSASS', 't1003.001', ['category: process_access', 'product: windows'],
        ['selection:', "  TargetImage|endswith: '\\lsass.exe'", 'condition: selection'], 'high'),
      ajustada: simples('Acesso ao LSASS por processo não confiável', 't1003.001', ['category: process_access', 'product: windows'],
        ['selection:', "  TargetImage|endswith: '\\lsass.exe'", 'filter_protecao:', "  SourceImage|startswith: 'C:\\Program Files\\Protecao\\'", "  GrantedAccess: '0x1000'", 'condition: selection and not filter_protecao'], 'critical'),
      porque: 'A proteção de endpoint consulta o LSASS o tempo todo, com permissão mínima. O filtro exige o caminho e essa permissão.' },

    { passo: 6, crua: simples('Logon remoto de administrador de rede', 't1078', ['category: authentication'],
        ['selection:', "  user|startswith: 'adm.'", '  LogonType: 10', 'condition: selection'], 'medium'),
      ajustada: simples('Logon remoto de administrador sem segundo fator', 't1078', ['category: authentication'],
        ['selection:', "  user|startswith: 'adm.'", '  LogonType: 10', '  mfa: false', 'condition: selection'], 'high'),
      porque: 'O plantonista entra com segundo fator. A conta roubada, não.' },

    { passo: 7, crua: simples('Agente de segurança parado', 't1685', ['service: system'],
        ['selection:', "  servico: 'protecao-endpoint'", "  estado: 'parado'", 'condition: selection'], 'high'),
      ajustada: simples('Agente de segurança parado sem atualização', 't1685', ['service: system'],
        ['selection:', "  servico: 'protecao-endpoint'", '  estado|contains:', "    - 'parado'", "    - 'desativada'", 'filter_atualizacao:', '  user: SYSTEM', "  motivo|startswith: 'atualizacao'", 'condition: selection and not filter_atualizacao'], 'critical'),
      porque: 'Pega também a mudança para desativado e libera só a parada feita pelo sistema numa atualização.' },

    { passo: 8, crua: conta('Um host falando com muitos destinos', 't1018', 'conexao_interna', ['category: network_connection'],
        ['selection:', '  dst_ip|cidr: 10.0.0.0/8', 'condition: selection'],
        ['type: value_count', 'rules:', '  - conexao_interna', 'group-by:', '  - src_ip', 'timespan: 10m', 'condition:', '  field: dst_ip', '  gte: 15'], 'medium'),
      ajustada: conta('Um host falando com muitos destinos', 't1018', 'conexao_interna', ['category: network_connection'],
        ['selection:', '  dst_ip|cidr: 10.0.0.0/8', 'filter_monitoramento:', '  host: mon-01', '  dst_port: 9100', 'condition: selection and not filter_monitoramento'],
        ['type: value_count', 'rules:', '  - conexao_interna', 'group-by:', '  - src_ip', 'timespan: 1h', 'condition:', '  field: dst_ip', '  gte: 10'], 'high'),
      porque: 'Contar destinos diferentes por 1 hora pega o mapeamento lento. O monitoramento sai só na porta que ele usa.' },

    { passo: 9, crua: simples('SSH em servidor do núcleo', 't1021.004', ['category: authentication', 'product: linux'],
        ['selection:', "  host|startswith: 'oss-'", '  metodo: ssh', 'condition: selection'], 'medium'),
      ajustada: simples('SSH no núcleo sem mudança aprovada', 't1021.004', ['category: authentication', 'product: linux'],
        ['selection:', "  host|startswith: 'oss-'", '  metodo: ssh', 'sem_mudanca:', '  mudanca: null', 'condition: selection and sem_mudanca'], 'high'),
      porque: 'O acesso do plantão traz o número da mudança. O do adversário, não.' },

    { passo: 10, crua: simples('Compactação com senha', 't1560.001', ['category: process_creation', 'product: linux'],
        ['selection:', "  CommandLine|contains: '--senha'", 'condition: selection'], 'medium'),
      ajustada: simples('Compactação com senha fora do backup', 't1560.001', ['category: process_creation', 'product: linux'],
        ['selection:', "  CommandLine|contains: '--senha'", 'filter_backup:', '  host: bkp-01', '  user: svc-backup', 'condition: selection and not filter_backup'], 'high'),
      porque: 'O backup compacta com senha toda noite, sempre no mesmo servidor e com a mesma conta. O filtro exige os dois.' },

    { passo: 11, crua: conta('Conexões repetidas para o mesmo domínio', 't1071.001', 'saida_web', ['category: proxy'],
        ['selection:', "  dominio: '*'", 'condition: selection'],
        ['type: event_count', 'rules:', '  - saida_web', 'group-by:', '  - src_ip', '  - dominio', 'timespan: 1h', 'condition:', '  gte: 6'], 'low'),
      ajustada: conta('Conexões repetidas para domínio novo', 't1071.001', 'saida_dominio_novo', ['category: proxy'],
        ['selection:', '  idade_dominio_dias|lt: 30', 'condition: selection'],
        ['type: event_count', 'rules:', '  - saida_dominio_novo', 'group-by:', '  - src_ip', '  - dominio', 'timespan: 1h', 'condition:', '  gte: 3'], 'high'),
      porque: 'Repetição sozinha é normal. Repetição para um domínio criado há poucos dias não é, e aí dá para baixar o limite.' },

    { passo: 12, crua: simples('Envio grande para fora', 't1041', ['category: proxy'],
        ['selection:', '  bytes_out|gte: 52428800', 'condition: selection'], 'medium'),
      ajustada: simples('Envio grande para fora do cofre de backup', 't1041', ['category: proxy'],
        ['selection:', '  bytes_out|gte: 5242880', 'filter_backup:', '  host: bkp-01', "  dominio: 'cofre-backup.example'", 'condition: selection and not filter_backup'], 'high'),
      porque: 'O limite cai de 50 MB para 5 MB e pega o envio fatiado. O backup sai pelo par servidor e destino.' }
  ];

  window.PT_MODELOS = [
    { nome: 'Regra simples', texto: simples('Minha regra', 't1078', ['category: authentication'], ['selection:', '  resultado: falha', 'condition: selection'], 'low') },
    { nome: 'Com exceção (filter)', texto: simples('Minha regra com exceção', 't1059', ['category: process_creation'], ['selection:', "  Image|endswith: '/compactador'", 'filter_conhecido:', '  user: svc-backup', 'condition: selection and not filter_conhecido'], 'medium') },
    { nome: 'Contar eventos', texto: conta('Muitas falhas de logon do mesmo usuário', 't1110', 'falha_logon', ['category: authentication'], ['selection:', '  resultado: falha', 'condition: selection'], ['type: event_count', 'rules:', '  - falha_logon', 'group-by:', '  - user', 'timespan: 1h', 'condition:', '  gte: 3'], 'medium') },
    { nome: 'Contar valores diferentes', texto: conta('Um host consultando muitos nomes', 't1018', 'consulta_dns', ['category: dns'], ['selection:', '  tipo: PTR', 'condition: selection'], ['type: value_count', 'rules:', '  - consulta_dns', 'group-by:', '  - host', 'timespan: 30m', 'condition:', '  field: query', '  gte: 10'], 'medium') },
    { nome: 'Dois sinais juntos', texto: ['title: Login sem segundo fator', 'name: login_sem_mfa', 'logsource:', '  category: authentication', 'detection:', '  selection:', '    mfa: false', '  condition: selection', '---', 'title: Agente parado', 'name: agente_parado', 'logsource:', '  service: system', 'detection:', '  selection:', "    servico: 'protecao-endpoint'", "    estado: 'parado'", '  condition: selection', '---', 'title: Login sem segundo fator e agente parado no mesmo host', 'status: experimental', 'tags:', '  - attack.t1685', 'correlation:', '  type: temporal', '  rules:', '    - login_sem_mfa', '    - agente_parado', '  group-by:', '    - host', '  timespan: 30m', 'level: critical'].join('\n') + '\n' }
  ];
})();
