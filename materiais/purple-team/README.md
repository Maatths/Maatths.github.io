# Laboratório Purple Team

Laboratório no navegador para atacar, detectar, medir e testar de novo. Um adversário fictício ataca uma operadora de telecom fictícia em 12 passos do MITRE ATT&CK, você escreve as regras de detecção e o placar mostra o que melhorou.

- Laboratório: https://maatths.github.io/materiais/purple-team/
- Documentação interativa: [`docs/`](docs/)
- Benchmark contra referências públicas: [`benchmark/`](benchmark/)
- Briefing de uma página: [`briefing/`](briefing/)
- Carrossel: [`carrossel/`](carrossel/)

| Fase | Pasta | O que faz |
|---|---|---|
| 1. Plano | `./` | Matriz do ATT&CK, atualizada toda semana, e a cadeia de ataque |
| 2. Lado vermelho | `vermelho/` | Gera logs sintéticos em três níveis de furtividade |
| 3. Lado azul | `azul/` | Editor de regras no formato Sigma e motor de detecção |
| 4. Placar | `placar/` | Cobertura, comparação de rodadas e lista de lacunas |
| 5. Fechamento | `relatorio/`, `docs/` | Relatório do exercício, sugestão para o DE-3 da Central e documentação |

O **Modo Duelo**, na página inicial, mostra as três rodadas do exemplo com um clique. Em qualquer página, `?` abre os atalhos de teclado e `M` abre as missões.

## Como rodar
Não há instalação nem build. Sirva a pasta com qualquer servidor de arquivos, por exemplo `python -m http.server`, e abra no navegador.

## Limites
- Os logs, a operadora, as pessoas e os endereços são fictícios. Não há comando nem código de ataque.
- A cobertura vale para os 12 passos deste ataque, não para o ATT&CK inteiro nem para uma rede real.
- O motor aceita uma parte do Sigma e recusa expressões regulares.
- Regras e rodadas ficam salvas só no navegador.

MITRE ATT&CK® é marca registrada da The MITRE Corporation.
