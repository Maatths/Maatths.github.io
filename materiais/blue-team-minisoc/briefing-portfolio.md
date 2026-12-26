# Mini-SOC de Blue Team

## Briefing de portfólio

**Mini-SOC de Blue Team** é um laboratório interativo para demonstrar triagem, detecção e resposta a eventos de segurança. A interface roda localmente no navegador e o analisador Python processa arquivos JSONL. O conjunto incluído é fictício e serve para treinamento e demonstração.

### Desafio

Mostrar como sinais de identidade, endpoint e rede podem ser analisados em conjunto, convertidos em alertas explicáveis e acompanhados durante a investigação, sem depender de uma plataforma comercial de SIEM.

### Solução

O projeto combina regras determinísticas em Python e JavaScript com uma interface de operação. Cada alerta inclui identificador, severidade, evidência, entidade, orientação de investigação e referência MITRE ATT&CK quando aplicável.

- Seis detecções: rajada de falhas de autenticação, password spraying, PowerShell codificado, grande transferência de saída, varredura de portas e possível interferência em controles de segurança.
- Seis hipóteses de threat hunting para procurar sucesso após falhas, spraying, varredura, tampering, transferência elevada e PowerShell codificado.
- Fila de casos com prioridade, responsável, estado, relógios de SLA e indicadores MTTD, MTTA e MTTR.
- Telemetria sintética de identidade, EDR, firewall/VPN, DNS e auditoria cloud, além de baseline de postura de seis ativos de exemplo.
- Playbooks guiados, simulação de turno, trilha local de ações e exportação de relatório JSON.

### Como explorar

Abra `index.html` para iniciar a demonstração. Use os filtros e a navegação por seções, execute hunts, abra achados como casos, altere os estados demonstrativos de fontes e ativos e exporte um relatório. Para executar o analisador de linha de comando:

```bash
python minisoc.py data/events.jsonl
```

### Indicadores

MTTD representa a média entre ocorrência e detecção nos casos que têm ambos os horários. MTTA mede detecção até reconhecimento; MTTR mede abertura até resolução. Os prazos de SLA e dados de telemetria são valores de exercício, não metas operacionais.

### Escopo e limitações

O painel é uma demonstração local sem backend e sem integração com SIEM, EDR, IAM, cloud ou sistema de tickets. Os eventos, ativos e métricas são sintéticos; regras simples precisam de validação e calibração antes de qualquer uso operacional. O log de auditoria é armazenado no navegador e não é inviolável.

### Tecnologias

HTML, CSS e JavaScript sem dependências para a interface; Python 3 para a análise JSONL; MITRE ATT&CK para contextualização das técnicas.

**Demo:** [abrir Mini-SOC](./) · **Código e instruções:** [README](./README.md)
