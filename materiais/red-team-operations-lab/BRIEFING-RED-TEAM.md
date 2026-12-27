# Briefing de portfólio — Red Team Operations Lab

**Projeto:** Red Team Operations Lab
**Formato:** painel local, interativo e autocontido em HTML
**Cenário:** exercício fictício Northstar, com dados sintéticos
**Demo:** [abrir o painel](./index.html) · [ver o benchmark](./BENCHMARK-DE-COBERTURA.md) · [ler o roteiro](./ROTEIRO-DEMONSTRACAO.md) · [ver carrossel e legenda](./CARROSSEL-LINKEDIN.md)

## Resumo

Um laboratório demonstrativo que organiza o ciclo de uma operação Red Team autorizada — da governança e definição de escopo até evidências, achados, remediação, reteste e lições aprendidas. O painel também conecta hipóteses ofensivas a sinais de detecção e atividades Purple Team.

## Desafio

Apresentar a operação Red Team como um processo controlado e comunicável, mantendo objetivos, limites, owners, evidências e ações corretivas ligados ao mesmo ciclo. Uma demonstração de portfólio precisa deixar explícito o que está modelado e o que exigiria validação em laboratório autorizado.

## Solução

O painel reúne dez áreas: visão geral; governança e regras de engajamento; inteligência e modelagem de ameaças; superfície sintética; campanha narrativa; Purple Team e detecção; evidências; achados e risco; remediação e reteste; relatórios e lições. O tour guiado percorre o fluxo, e os filtros, checklists, abas, modais e exportação local tornam o material navegável.

## Benchmark

A avaliação documental compara a cobertura do protótipo com NIST SP 800-115, PTES e MITRE ATT&CK. O resultado indica um modelo bem estruturado para governança e ciclo de gestão, cobertura parcial para validação técnica e nenhuma execução operacional. O benchmark **não é uma certificação nem uma avaliação de maturidade organizacional**.

## Destaques demonstráveis

- Regras de engajamento, janela, escopo, exclusões e critérios stop-work.
- Hipóteses, inventário fictício e campanha por checkpoints.
- Matriz Purple Team, sinais esperados e lacunas de detecção.
- Evidências minimizadas, achados, owners, recomendações e reteste.
- Indicadores cenográficos, tour interativo e briefing exportável localmente.
- Efeitos visuais com suporte à preferência de movimento reduzido.

## Limites

O HTML não realiza reconhecimento, varredura, exploração, persistência, movimentação lateral ou acesso a sistemas. Não há teste real nem evidência de eficácia de controles. Qualquer exercício real exige autorização escrita, escopo, janela, contatos e critérios de parada aprovados.

## Tecnologias e referências

HTML · CSS · JavaScript · NIST SP 800-115 · PTES · MITRE ATT&CK

## Identidade visual

Capa e cinco slides PNG do carrossel estão disponíveis em `assets/` e `carousel/`; o texto alternativo e a legenda estão em [`CARROSSEL-LINKEDIN.md`](CARROSSEL-LINKEDIN.md).

## Fala curta para entrevista

“Estruturei um laboratório visual para mostrar como governança, hipóteses, detecção, evidências, risco e remediação se conectam numa operação Red Team. O cenário é totalmente sintético; o benchmark documenta cobertura do artefato, sem alegar execução ou certificação.”
