# Central de Segurança Cibernética

Plataforma de portfólio organizada pelas 6 funções do **NIST CSF 2.0**. Cada função vira um módulo prático, e todos alimentam um painel de maturidade que cruza a **Resolução Anatel nº 740/2020**, a **LGPD** e a **ISO/IEC 27001:2022**.

| Função | Módulo | Status |
|---|---|---|
| GV · Governar | Conformidade regulatória: autoavaliação, cobertura por norma e plano de ação | ✅ Fase 1 |
| DE · Detectar | Mini-SOC: logs sintéticos e regras mapeadas ao MITRE ATT&CK | Fase 2 |
| ID · Identificar | Monitor de vulnerabilidades (catálogo KEV da CISA) | Fase 3 |
| RS · Responder | Analisador de phishing | Fase 4 |
| PR · Proteger | Auditor de cabeçalhos de segurança | Fase 5 |
| RC · Recuperar | Playbooks de incidente | Fase 6 |

## Módulo Governar
- 27 controles, escala de maturidade de 0 a 4 (Inexistente → Otimizado).
- Cada controle aponta a categoria NIST CSF 2.0, o controle do Anexo A da ISO 27001, o tema da Res. Anatel 740 (obrigação ou apoio) e o artigo da LGPD.
- Perfil: enquadramento na Anatel (porte padrão, PPP ou fora do setor), tratamento de dados pessoais e nível-meta.
- Prioridade de cada lacuna = (meta − nível atual) × peso, em que o peso parte de 1, ganha +2 se o tema for obrigação da Res. 740 e +1 se houver artigo da LGPD ligado. Ondas: ≥ 6 pontos em 30 dias, ≥ 3 em 60 dias, o restante em 90 dias.
- Obrigação da Res. 740 abaixo do nível 2 é sinalizada como possível não conformidade.
- Exporta e importa JSON e imprime o relatório em PDF.

## Arquitetura
HTML, CSS e JavaScript puro, sem dependências nem servidor. As respostas ficam só no `localStorage` do navegador. `assets/controles.js` é a base de controles e cálculo compartilhada pelos módulos.

> O mapeamento entre normas é uma leitura de apoio, com fins educativos, e não substitui parecer jurídico nem o texto vigente de cada norma.
