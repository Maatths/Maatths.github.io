# Mini-SOC de Blue Team

Laboratório local para demonstrar triagem de eventos de segurança com Python. O projeto lê logs JSONL sintéticos, aplica regras transparentes e gera alertas com severidade, evidência e recomendação de investigação.

## Interface web

Abra `index.html` no navegador para usar a versão visual. Ela carrega uma demonstração ao abrir e também aceita arquivos JSONL locais; a análise acontece no navegador, sem enviar os eventos a um servidor.

### O que dá para fazer no painel

- Filtrar alertas por severidade e status, buscar por regra, host, IP ou evidência e ordenar por horário ou severidade.
- Abrir cada alerta para ler evidência, referência MITRE ATT&CK e próximo passo de investigação.
- Acompanhar a triagem como **Novo**, **Em análise** ou **Resolvido**. O status fica salvo no armazenamento local do navegador quando disponível.
- Injetar sete cenários: brute force, password spraying, varredura de portas, interferência em endpoint, PowerShell suspeito, transferência elevada e autenticação normal. O cenário normal serve de controle para demonstrar um caso sem alerta.
- Selecionar barras da atividade ou linhas da tabela para inspecionar eventos e contexto.
- Exportar alertas, status de triagem e progresso dos playbooks como um relatório JSON, reanalisar ou limpar o conjunto carregado.
- Simular password spraying, varredura de portas e tentativa de interferência em controles de endpoint.
- Usar quatro checklists de resposta adaptados para identidade, endpoint, transferência atípica e varredura; o progresso fica salvo localmente.
- Expandir quatro princípios operacionais: reduzir superfície, melhorar telemetria, conter com contexto e fechar o ciclo de aprendizado.
- Navegar pelas áreas com a barra fixa e iniciar o tour guiado para descobrir os fluxos principais.
- Iniciar, pausar e ajustar o intervalo da simulação de turno; cada lote sintético atualiza eventos, alertas e indicadores.
- Clicar nos KPIs para abrir a fila de casos já filtrada. Os controles principais também podem ser usados por teclado.
- Acompanhar estado, frescor, EPS e cobertura sintética de identidade, EDR, firewall/VPN, DNS e auditoria cloud; alterar o estado das fontes para simular perda de visibilidade.
- Revisar baseline por ativo para EDR, MFA e idade de patch; alterar controles para demonstrar lacunas e exportar o inventário sintético.
- Executar seis hunts no conjunto carregado: sucesso após falhas, password spraying, varredura de portas, interferência em defesas, transferência elevada e PowerShell codificado. Achados podem virar casos.
- Consultar uma trilha local das ações do analista: mudanças de casos, controles, hunts, playbooks, simulações e exportações.

### Casos e indicadores

A fila usa casos demonstrativos com prioridade P1–P4, responsável, estado, criação e contagem regressiva de SLA. É possível mudar o responsável e o estado ou abrir um caso direto de um alerta. Esses dados ficam salvos no armazenamento local do navegador quando disponível.

| Indicador | Cálculo no laboratório |
|---|---|
| Casos abertos | Casos cujo estado não é Resolvido |
| SLA vencido / risco | Caso aberto com SLA vencido ou a menos de 15 minutos do vencimento |
| MTTD | Média de `detectado_em - ocorrido_em` nos casos com os dois horários |
| MTTA | Média de `reconhecido_em - detectado_em` nos casos reconhecidos |
| MTTR | Média de `resolvido_em - aberto_em` nos casos resolvidos |

Os alvos usados para exercitar o relógio são P1: 15 min, P2: 1 h, P3: 4 h e P4: 8 h. São valores fictícios configuráveis para o laboratório; não representam política ou compromisso operacional de uma organização.

### Telemetria e ativos

O painel usa cinco fontes fictícias e seis ativos de exemplo. O indicador de fontes saudáveis conta estados `Normal`; cobertura é a média dos percentuais demonstrativos; EPS é a soma estimada de ingestão. O baseline de ativo considera protegido quando EDR e MFA não estão ausentes e a idade de patch é de até 30 dias. Esses valores são editáveis e persistem localmente no navegador.

### Threat hunting e auditoria

Os seis hunts executam hipóteses determinísticas no conjunto JSONL ou na simulação de turno. Eles exibem evidências, origem/ativo, horário e referência ATT&CK. O botão **Abrir caso** cria um caso de exercício ligado ao achado. A trilha local mantém até 120 ações recentes e pode ser limpa no painel. Ela não é inviolável e não deve ser usada como registro de conformidade.

## Cenário

Uma empresa fictícia de telecomunicações acompanha autenticação, execução de processos e tráfego de rede. O conjunto de exemplo mistura atividade normal com quatro comportamentos que merecem triagem:

- brute force: cinco falhas para a mesma conta, vindas de uma origem;
- password spraying: falhas distribuídas por cinco contas distintas, vindas de outra origem;
- execução de PowerShell com parâmetros frequentemente associados a conteúdo codificado;
- volume elevado de dados enviado para fora da rede.

Os eventos são inteiramente fictícios. Os indicadores são pistas para investigação, não prova de comprometimento.

## Executar

Requer Python 3.10 ou superior; não usa dependências externas.

```bash
python minisoc.py data/events.jsonl
python minisoc.py data/events.jsonl --json-out reports/alerts.json
```

O resumo aparece no terminal. `--json-out` grava os mesmos alertas em JSON e cria a pasta de destino se necessário.

## Regras incluídas

| ID | Detecção | Severidade | Lógica | MITRE ATT&CK (referência) |
|---|---|---:|---|---|
| AUTH-001 | Rajada de falhas de autenticação | Alta | 5 ou mais falhas do mesmo IP para a mesma conta em 10 minutos | T1110 — Brute Force |
| PROC-001 | PowerShell com conteúdo codificado | Média | Processo PowerShell contém `-enc` ou `-encodedcommand` | T1059.001 — PowerShell |
| NET-001 | Grande envio para destino externo | Alta | Evento de saída com pelo menos 50 MB | T1041 — Exfiltration Over C2 Channel |
| AUTH-002 | Password spraying | Alta | 5 ou mais contas distintas atacadas pela mesma origem em 10 minutos | T1110.003 — Password Spraying |
| NET-002 | Varredura de portas | Média | 8 portas distintas em tentativas da mesma origem em 5 minutos | T1046 — Network Service Discovery |
| DEF-001 | Interferência em controles de segurança | Alta | Comando de limpeza de logs ou desativação de proteção reconhecido | T1562.001 — Impair Defenses |

As seis regras estão implementadas no painel web e na CLI Python. Os mapeamentos MITRE são referências para classificação e não afirmam que um evento isolado confirma a técnica.

## Formato de evento

Um objeto JSON por linha. Campos obrigatórios: `timestamp` (ISO 8601 com fuso), `event_type` e `src_ip` quando aplicável. Exemplos de tipos: `auth_failure`, `process_start` e `network_connection`.

Exemplo:

```json
{"timestamp":"2026-12-01T09:07:00-03:00","event_type":"auth_failure","src_ip":"198.51.100.24","user":"backup","host":"srv-ssh-01"}
```

## Estrutura

```text
blue-team-minisoc/
├── data/events.jsonl     # conjunto sintético para demonstração
├── index.html            # painel interativo sem dependências
├── minisoc.py            # analisador CLI em Python
└── README.md
```

## Limites do laboratório

Regras, casos, SLAs, métricas, fontes e ativos são exemplos didáticos; não há conexão com SIEM, EDR, IAM, ticketing, inventário real ou fontes externas. MTTD/MTTA/MTTR são calculados a partir dos horários sintéticos dos casos carregados e servem para demonstrar o método, não para representar desempenho real. A trilha é local e editável pelo usuário; não é imutável. Volume alto de saída, parâmetros codificados e comandos de administração também podem ser atividade autorizada; valide o contexto antes de conter. Checklists são guias de exercício, não procedimentos aprovados para uma organização. O mapeamento ATT&CK deve ser lido como referência aproximada. Para demonstração pública, use apenas dados fictícios ou sanitizados e nunca publique telemetria interna.
