# Conferência dos requisitos aprovados

Escopo: plataforma Kids. Os editores são consumidos pelos contratos publicados da frente própria. Implementação dos lotes 1–8 e revisão de código concluídas; o lote 9 continua em qualificação. Produção não faz parte desta entrega.

## Apresentação por faixa

| Faixa | Menu principal | Orientação de aprendizagem |
| --- | --- | --- |
| Faísca, 5–6 | Início, Aprender, Criar, Meu espaço; destinos diretos e Me ajuda | Composição do Início refeita, escolhas visuais, Ouvir quando disponível; mapa inicial com três etapas |
| Explorador, 7–8 | Início, Aprender, Criar, Mural, Meu espaço; destinos diretos e Me ajuda | Exemplo, pequena mudança e teste; mapa inicial com quatro etapas |
| Construtor, 9–10 | Início, Aprender, Criar, Comunidade, Meu espaço; destinos agrupados | Projeto em partes, teste de uma regra e revisão; mapa inicial com cinco etapas |
| Inventor, 11–12 | Acrescenta Oficinas à estrutura Construtor | Hipótese, teste e registro; mapa inicial com seis etapas |
| Arquiteto, 13–14 | Início, Aprender, Criar, Oficinas, Comunidade, Meu espaço | Comparação e integração; lista inicial, com opção de mapa |
| Visionário, 15–17 | Mesma estrutura de destinos, textos próprios | Propósito, público e versão viável; fundamentos e ajuda acessíveis |
| Realizador, 18–24 | Mesma estrutura de destinos, textos próprios | Objetivo real, versão possível e retomada dos fundamentos; ajuda permanece disponível |

Recados e ajuda continuam acessíveis. Ranking fica em Meu espaço quando permitido pela regra parental; não desaparece da plataforma nas faixas iniciais. Arquipélago mantém a liberação existente e o atalho móvel quando liberado. Destinos de criação e Mural respeitam as capacidades e licenças existentes. Menus do tablet escolar mantêm seu contrato próprio. Mostrar ou omitir um item não substitui autorização de serviço.

Todas as etapas publicadas recebidas podem ser expandidas. A exposição inicial não cria pré-requisitos, bloqueios ou conteúdo. Preferências permitem mapa/lista, controles maiores e menos movimento; não concedem permissão nem pressupõem habilidade pela idade. Baloo, Nunito, tokens e identidade Zappy permanecem.

## Rastreabilidade

| Requisito da conversa | Implementação / evidência | Limite de qualificação |
| --- | --- | --- |
| Sete apresentações, Faísca reconstruída | Core kids-platform, navegação, HomeEntry/FaiscaHome; matriz remota 84 casos | Matriz usa transporte controlado; candidata publicada ainda pendente |
| Primeiro acesso sem trabalho anterior | Agregação de cursos, atividades e metadados; ausência confirmada vira start | Falha não comprova estreia; teste cobre fonte incompleta e trabalhos locais |
| Retomar, concluir e voltar | Estados resume/review/return com destinos reais | Sem progresso ou conclusão inventados |
| Prévia da equipe separada do estudo | Discriminante da coleção antes de fanout pessoal; review010 | RED→GREEN dirigido e SSR; CI completo033ebb2127 aprovado |
| Trilhas inspiradas na apresentação sequencial | TrackExplorer e curso mapa/lista, exposição progressiva, preferência persistida | Sem copiar identidade visual ou impor trava artificial |
| Páginas internas por faixa | Core pages, Criar, Meu espaço, Oficinas, Recados, Ajuda, Certificados e Quarto | Componentes e testes dirigidos; não há sete sessões publicadas de alunos de teste |
| Apoios sem excluir pessoas mais velhas | Ouvir/exemplos/ajuda, largeControls/reducedMotion por perfil | Controle Ouvir acionado no navegador; saída audível não qualificada |
| Kids até 24 completos | Auth/Família, Realizador Kids na autoria, migration0317 | 25+ existente mantém acesso/acervo; não converte identidade |
| Aviso aos 25 dispensável | Fato próprio com data civil SP e preferência confirmada pelo servidor | Teste conserva aviso antes do ACK; sem envio de e-mail durante execução |
| Um Mural, compra antes de saber idade | Mesmo espaço/licença; filtro SQL pela faixa pessoal atual | Sem novos SKUs; instituições conservam contrato próprio |
| Um Clube com a mesma lógica | Mesma autoridade e filtro de servidor; posts carimbados | Comentários, anexos, reservas e replay também autorizados |
| Só jogos/publicações da faixa no feed | Faixa exata atual antes de pinned/LIMIT/cursor | /jogar mantém contrato público anterior; aniversário não reclassifica post antigo |
| Portfólio de toda a vida no perfil público | SQL por data precisa/ID; ano e faixa histórica comprovada | Somente aprovado e ainda público; legado sem faixa não recebe dado inventado |
| Ranking em todas as faixas, pais desligam | CurrentRankingService: mensal XP, liga semanal, true/false/null | XP/histórico preservados; preferência infantil não concede participação |
| Separação adulto/menor e aniversários | Fatos Auth atuais, prazo original, meia-noite SP, cursores/coortes | Tests HTTP/SQL/reviews; não há inferência pela faixa curricular |
| Lotes sequenciais, review entre eles, full review | Lotes1–8, reviews001–016,25achados resolvidos | Fechamento final depende dos gates do lote9 |
| Manter rapidez e trabalhos existentes | Baseline autenticado de sete rotas, SQL real e testes de acervo | Comparação publicada da candidata e conferência final pendentes |

## Condições para fechar o lote 9

- CI completo verde na árvore candidata, sem remover ou enfraquecer gates.
- Publicação de staging pelo fluxo canônico, com versões e migrations conferidas.
- Conferência autenticada dos fluxos disponíveis e preservação de dados existentes.
- Comparação diagnóstica de desempenho em condições equivalentes, sem tratar amostra única como p95.
- Relatório final com limites explícitos e atualização do estado dos lotes.

CI completo da candidata033ebb2127: 31 gates aprovados em48662584457. PR342 integrada como a61e0cc88e, árvore completa idêntica. CI/deploy canônico48669828649 concluído SUCCESS com32jobs; versão e retirada de réplicas conferidas em deployment-verification.json, migradores em deployment-migration-proof.json. Conferência autenticada/comparação permanecem abertas: janela isolada preparada após bloqueio dos controles compartilhados. Referência anterior: baseline-v3.json/3adf; identidade comercial e números do perfil em commercial-baseline.json e progress-baseline.json.
