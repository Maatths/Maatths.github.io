# Benchmark de cobertura e maturidade — Red Team Operations Lab

**Tipo:** avaliação documental de um artefato demonstrativo de portfólio
**Data:** 2026-12-29
**Escopo:** conteúdo e fluxos descritos no painel; nenhum teste foi executado contra sistemas.

## Resultado executivo

O painel apresenta um ciclo organizado de planejamento, hipóteses, superfície sintética, campanha narrativa, Purple Team, evidências, achados, remediação e comunicação. A cobertura documental é **forte para governança e gestão do ciclo**, **parcial para validação técnica** e **intencionalmente ausente para exploração operacional**.

Este benchmark compara os recursos representados no projeto com as fases de referências públicas. **Não é nota de maturidade de uma empresa, atestado de conformidade, resultado de pentest nem evidência de eficácia de controles.** A matriz é uma autoavaliação de cobertura do protótipo.

## Método

- Revisei os módulos, textos, dados sintéticos e interações descritos pelo projeto.
- Classifiquei cada item como **Representado**, **Parcial** ou **Não demonstrado**.
- “Representado” significa que há uma seção ou fluxo demonstrativo correspondente; não prova execução ou eficácia.
- “Parcial” indica que o tema aparece, mas falta evidência de validação operacional ou rastreabilidade completa.
- “Não demonstrado” é uma limitação deliberada deste painel de portfólio.

## Comparação por referência

| Referência e etapa | Cobertura no projeto | Evidência observável | Lacuna / próximo passo |
|---|---|---|---|
| NIST SP 800-115 — planejamento | Representado | ROE cenográfica, objetivo, escopo, janela, papéis e stop-work | Substituir dados de exemplo por plano aprovado somente em exercício autorizado |
| NIST SP 800-115 — execução e coordenação | Parcial | Campanha narrativa com precondições e checkpoints | Não há execução técnica, coordenação real nem registro de impacto |
| NIST SP 800-115 — análise pós-teste | Representado no modelo | Evidências, achados, risco, recomendações, remediação e relatório | Não há resultados reais, análise de causa validada nem reteste técnico |
| PTES — pré-engajamento | Representado | Governança, regras de engajamento e limites | Campos são fictícios e não constituem autorização |
| PTES — inteligência e modelagem de ameaças | Representado | Hipóteses e contexto do cenário sintético | Não há coleta real nem inteligência ligada a uma organização |
| PTES — análise de vulnerabilidades | Parcial | Registro e priorização de achados demonstrativos | Achados não foram descobertos ou confirmados em ativos reais |
| PTES — exploração e pós-exploração | Não demonstrado | O painel não implementa essas ações | Fora do escopo técnico do protótipo; não inferir capacidade operacional |
| PTES — relatório | Representado no modelo | Briefing executivo e trilha de recomendações | Conteúdo é cenográfico; não contém evidência de uma avaliação real |
| MITRE ATT&CK — hipóteses e observabilidade | Parcial | Matriz Purple Team relaciona comportamentos simulados a sinais e detecções | Os IDs T-01…T-10 são internos ao cenário; não são IDs oficiais ATT&CK. Mapear IDs oficiais, fontes de dados e critérios de validação numa próxima versão |

## Leitura de maturidade do artefato

Esta escala é **proposta para descrever o próprio protótipo**, não é uma escala publicada pelo NIST, PTES ou MITRE.

| Nível do artefato | Descrição | Situação observada |
|---|---|---|
| Conceitual | Ideias e objetivos ainda sem fluxo organizado | Superado |
| Estruturado | Módulos, papéis e fases ligados num processo compreensível | **Atingido** |
| Rastreável | Evidência, hipótese, achado, owner e reteste ligados por identificadores consistentes | Parcial; há relações demonstrativas, mas não uma trilha real ponta a ponta |
| Validado em operação | Exercício autorizado executado, medido, revisado e retestado | **Não demonstrado** |

## O que fortaleceria o benchmark

1. Definir IDs MITRE ATT&CK oficiais para cada hipótese aplicável, sem forçar um mapeamento quando não houver correspondência.
2. Relacionar cada hipótese com fonte de dados, sinal esperado, critério de sucesso, responsável e evidência minimizada.
3. Validar o fluxo em laboratório isolado e autorizado, registrando escopo, versão, janela, resultados e limitações.
4. Separar métricas do painel (exemplos sintéticos) de resultados medidos em exercício.
5. Fazer reteste documentado e registrar se a detecção e a correção atenderam ao critério definido.

## Referências

- NIST, [SP 800-115 — Technical Guide to Information Security Testing and Assessment](https://csrc.nist.gov/pubs/sp/800/115/final). O guia aborda planejamento, execução, análise, mitigação e relatório de avaliações técnicas.
- PTES, [The Penetration Testing Execution Standard](https://pentest-standard.readthedocs.io/en/master/). Estrutura as fases de pré-engajamento, inteligência, modelagem de ameaças, análise, exploração, pós-exploração e relatório.
- MITRE, [ATT&CK Enterprise Matrix](https://attack.mitre.org/matrices/enterprise/) e [Enterprise tactics](https://attack.mitre.org/tactics/). ATT&CK é referência para descrever objetivos e comportamentos adversários; este projeto ainda não afirma mapeamento oficial completo.

## Limitações

O benchmark foi feito por inspeção documental do protótipo. Não foram executados testes de segurança, exercícios de emulação, medições de desempenho ou validações em ambiente real. Os números e nomes do painel são sintéticos.
