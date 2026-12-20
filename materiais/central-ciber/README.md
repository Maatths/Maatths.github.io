# Central de Segurança Cibernética

Plataforma de portfólio organizada pelas 6 funções do **NIST CSF 2.0**. Cada função vira um módulo prático, e todos alimentam um painel de maturidade que cruza a **Resolução Anatel nº 740/2020**, a **LGPD** e a **ISO/IEC 27001:2022**.

Documentação interativa (módulos, arquitetura, fases, matriz de controles, decisões e glossário): [`docs/`](docs/).

| Função | Módulo | Status |
|---|---|---|
| GV · Governar | Conformidade regulatória: autoavaliação, cobertura por norma e plano de ação | ✅ Fase 1 |
| DE · Detectar | Mini-SOC: logs sintéticos e regras mapeadas ao MITRE ATT&CK | ✅ Fase 2 |
| ID · Identificar | Monitor de vulnerabilidades (catálogo KEV da CISA) | ✅ Fase 3 |
| RS · Responder | Analisador de phishing | ✅ Fase 4 |
| PR · Proteger | Auditor de cabeçalhos de segurança | ✅ Fase 5 |
| RC · Recuperar | Exercício de crise, plano de recuperação e playbooks | ✅ Fase 6 |

## Módulo Governar
- 27 controles, escala de maturidade de 0 a 4 (Inexistente → Otimizado).
- Cada controle aponta a categoria NIST CSF 2.0, o controle do Anexo A da ISO 27001, o tema da Res. Anatel 740 (obrigação ou apoio) e o artigo da LGPD.
- Perfil: enquadramento na Anatel (porte padrão, PPP ou fora do setor), tratamento de dados pessoais e nível-meta.
- Prioridade de cada lacuna = (meta − nível atual) × peso, em que o peso parte de 1, ganha +2 se o tema for obrigação da Res. 740 e +1 se houver artigo da LGPD ligado. Ondas: ≥ 6 pontos em 30 dias, ≥ 3 em 60 dias, o restante em 90 dias.
- Obrigação da Res. 740 abaixo do nível 2 é sinalizada como possível não conformidade.
- Exporta e importa JSON e imprime o relatório em PDF.

## Módulo Detectar (Mini-SOC)
- Gerador de logs de autenticação (VPN e SSO) com semente: a mesma semente gera sempre o mesmo dia. Usuários, empresa e IPs são fictícios; os IPs vêm das faixas de documentação da RFC 5737.
- Ruído realista: erros de digitação, MFA negado por engano, usuário que esqueceu a senha, viagem doméstica e plantão de administrador.
- Ataques injetados com gabarito: força bruta, password spraying, sucesso após falhas, sessão roubada, fadiga de MFA e conta privilegiada de madrugada.
- 6 regras com limites ajustáveis, mapeadas ao MITRE ATT&CK (T1110.001, T1110.003, T1110, T1078, T1621, T1078.002), com verdadeiros e falsos positivos e ataques perdidos por regra.
- Modo ao vivo que reproduz o dia com alertas disparando, fila com triagem, gaveta de investigação com resposta sugerida e destaque do que entra e sai ao ajustar uma regra.
- Importa um CSV próprio (lido só no navegador) e exporta o cenário.
- Validação: 45 cenários (15 sementes × 50, 300 e 1.000 usuários) com os limites padrão, 315 de 315 ataques detectados pela regra principal e 0 falso positivo.
- Sugere o nível do controle DE-3 no Governar, sem alterar as respostas.

## Módulo Identificar (monitor de vulnerabilidades)
- Dados reais: catálogo KEV (Known Exploited Vulnerabilities) da CISA, enriquecido com o EPSS da FIRST (chance de exploração em 30 dias).
- Coleta automática: `identificar/coletar_kev.py` (só biblioteca padrão do Python) roda todo dia no GitHub Actions (`.github/workflows/kev.yml`) e grava o resultado na branch `dados-kev`, sempre com um único commit. A página lê de lá e, se a fonte falhar, usa a cópia em `identificar/dados/kev.json`.
- Panorama do catálogo com filtros cruzados (mês, fabricante, CWE, ransomware, EPSS), explorador paginado e a "corrida do catálogo", que reproduz 2021 até hoje.
- Inventário editável de uma operadora fictícia; cada falha que afeta um ativo ganha uma nota de 0 a 100 (EPSS 45, ransomware 20, inclusão recente 15, criticidade do ativo 12, exposição à internet 8) e um SLA interno (crítica 7 dias, alta 15, média 30).
- Mapa de prioridade (EPSS × tempo no catálogo), fila de correção, quadro de SLA com arrastar e soltar e simulador "e se" com aplicar e desfazer. O andamento das correções é simulado.
- Sugere o nível dos controles ID-3 e ID-4 no Governar, sem alterar as respostas.

## Módulo Proteger (auditor de cabeçalhos de segurança)
- Nota de A+ a F com peso explicado: HSTS 20, CSP 25, anti-clickjacking 15, nosniff 10, Referrer-Policy 10, Permissions-Policy 10, COOP 5, CORP 5. Penalidades para HTTP sem redirecionar, versão do servidor exposta, cookie sem Secure e TLS antigo; sem HTTPS ou com certificado vencido a nota é F.
- Entradas: um site do monitor, três exemplos fictícios ou o texto de `curl -IL` ou do DevTools (várias respostas seguidas, formato nome/valor em linhas separadas).
- "E se" por proteção e por penalidade, gerador de configuração (nginx, Apache, Netlify/Cloudflare Pages, IIS e meta para GitHub Pages) com montador de CSP e nota ao vivo.
- Laboratório: injeção de script com a CSP real do navegador num frame isolado (sandbox), clickjacking, SSL stripping contra HSTS e preload, MIME sniffing e vazamento pelo Referer calculado com as regras de cada política.
- Monitor diário: `proteger/coletar_cabecalhos.py` (só biblioteca padrão) faz um acesso à página inicial de 16 sites públicos, guarda só os cabeçalhos de segurança (cookies sem nome nem valor), TLS e validade do certificado, com 30 dias de histórico sem repetir perfis. Roda em `.github/workflows/cabecalhos.yml` e publica na branch `dados-cabecalhos`; a página cai para `proteger/dados/cabecalhos.json` se a fonte automática falhar.
- Sugere o nível dos controles PR-4 e PR-5 no Governar, sem alterar as respostas.

## Módulo Recuperar (exercício de crise e plano de recuperação)
- Exercício de crise: ransomware na operadora fictícia Telco Exemplo, com 8 decisões em sequência, relógio, sistemas cifrando e voltando, e indicadores de tempo fora do ar, dados perdidos, clientes afetados, reputação e custo. O placar compara a sua condução com não reagir e com o melhor caminho possível (busca em todas as rotas) para o seu plano de recuperação. Pagar o resgate nunca está no melhor caminho.
- Plano de recuperação: 9 serviços com RTO e RPO alvo, dependências entre eles, estratégia de backup por serviço (semanal, diária, de hora em hora ou replicação contínua), cópia imutável e número de equipes. A ordem de restauração respeita as dependências, e o cronograma animado mostra o que cumpre cada RTO.
- Testes de restauração: as cópias saem do plano; os testes revelam falhas realistas (cópia corrompida, chave fora do cofre, caixas fora do job, retenção curta, log de transações ausente) e verificam a regra 3-2-1.
- Playbooks para ransomware, vazamento, DDoS, conta comprometida e falha de fornecedor, com etapas marcadas com horário, relógio da ANPD em 3 dias úteis (Res. CD/ANPD 15/2024, com feriados nacionais), árvore "precisa notificar?" e rascunhos para clientes, imprensa, ANPD, Anatel e colaboradores, exportáveis em Markdown.
- Sugere o nível dos controles RC-1, RC-2, RC-3 e PR-6 no Governar, sem alterar as respostas.

## Módulo Responder (analisador de phishing)
- Leitor de e-mail no navegador: cabeçalhos dobrados, palavras codificadas (RFC 2047), partes múltiplas aninhadas, quoted-printable, base64, charsets como ISO-8859-1 e nomes de anexo codificados; calcula o SHA-256 dos anexos.
- Cerca de 30 indicadores com peso explicado (SPF/DKIM/DMARC, Reply-To, domínio parecido e homógrafo, link com texto diferente do destino, IP, encurtador, anexo perigoso, linguagem de urgência, Pix, senha, fraude do falso executivo), nota de 0 a 100 e técnicas do MITRE ATT&CK (T1566, T1598, T1656, T1534).
- O HTML do e-mail nunca é renderizado: é lido por um DOMParser inerte (sem scripts nem imagens remotas). Nada é enviado nem salvo.
- 10 exemplos fictícios (7 golpes, 3 legítimos) com marcas e domínios inventados (.example, .test). Validação: todos os golpes acima de 60, todos os legítimos em 0.
- Campanha ao vivo: 250 e-mails contra a empresa fictícia; as ações (bloquear remetente, remover das caixas, bloquear link, alertar, redefinir senhas) valem a partir do minuto em que são clicadas; placar comparado com não reagir.
- Treinamento "É phishing?" com cronômetro, roteiro de resposta com árvore de decisão, prazo da ANPD em 3 dias úteis (Res. CD/ANPD 15/2024) e relatório pós-incidente em Markdown.
- Sugere o nível dos controles PR-3 e RS-4 no Governar, sem alterar as respostas.

## Arquitetura
HTML, CSS e JavaScript puro, sem dependências nem servidor. As respostas ficam só no `localStorage` do navegador. `assets/controles.js` é a base de controles e cálculo compartilhada pelos módulos; `detectar/gerador.js` e `detectar/regras.js` concentram o gerador e o motor de regras do Mini-SOC.

> O mapeamento entre normas é uma leitura de apoio, com fins educativos, e não substitui parecer jurídico nem o texto vigente de cada norma.
