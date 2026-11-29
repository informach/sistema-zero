# LG09 — aparelhos reais e exemplos grandes

**Estado:** bateria remota e roteiro entregues; LG09 integral ainda não concluída.

Bateria remota e roteiro entregues na fonte de produção `f45209fca800525e6e819ce1102ead68dc14278d`: 77 contratos, 14 casos dos motores, 7 do jogo D, duas coletas do mundo de 2 km e seis execuções Python aprovados; o guard dos recibos passou 7 casos. A sessão 2D durou 601281 ms, com 55 voltas e 770 passagens. Toda carga pesada executada no GitHub. Página e arquivo de medição de staging conferidos sem iniciar o jogo nesta estação. A LG09 integral continua aberta: aparelhos físicos, cobertura das 16 regiões, diagnóstico completo de memória de texturas e qualificação das metas ampliadas da auditoria. Nenhum novo deploy, catálogo ou conteúdo foi publicado.

Fonte de produto: f45209fca800525e6e819ce1102ead68dc14278d, a mesma publicada pela LG07. Sem deploy, mudança de catálogo/flags, edição de conta ou execução pesada local.

[Plano](../superpowers/plans/2026-11-29-lg09-aparelhos-e-exemplos.md) · [Roteiro dos aparelhos](lg09/roteiro-aparelhos.md) · [Quadro gradual](../plans/2026-11-23-plano-de-liberacao-gradual.md).

## Execuções atuais

| Prova | Fonte | Estado |
| --- | --- | --- |
| [Motores e jogo D, 46306176829](https://github.com/informach/sistema-zero/actions/runs/46306176829) | Produção f45209fca | Aprovado: 14 casos dos motores+7 do jogo D, sem alterar a receita |
| [Contratos, mundo de 2 km e Python 3D, 46306510922](https://github.com/informach/sistema-zero/actions/runs/46306510922) | Operador 23d670001, produto f45209fca | Workflow final falhou somente na contagem do operador: contratos 77/77 e coleta 2 km 2/2 passaram; Python 6/6 passou, mas o guard esperava 2 |

## Cobertura das referências

| Frente da auditoria | Referência existente selecionada | Limite da afirmação |
| --- | --- | --- |
| Aventura 2D | Jogo D/Mundo das Portas, testes canônicos com sessão de 10 min e estado | O teste usa o tamanho atual, não comprova sozinho todas as metas ampliadas da proposta |
| Plataforma 2D | Reino Zero Ultra, referência histórica 7297 blocos | Medição física e meta ampliada de 9 mil blocos ainda não qualificadas nesta rodada |
| Exploração 3D | Terra das Seis Regiões e Mundo das Dezesseis Regiões2km | Contratos e coleta remota não homologam GPU integrada; mundo de 2km existente tem cerca de 1200 objetos, não os 5 mil da proposta |
| Plataforma 3D | Referências Ilha do Farol/Poderes existentes | Não duplicar nem publicar cursos; expansão para 8 fases é meta da auditoria, não resultado desta preparação |
| Aventura Python 2D | Exemplos Pygame/galeria já existentes | A proposta de 20 arquivos/6 mapas/60 personagens não tem prova física nesta rodada |
| Python 3D | Raylib com regiões e relevo, testes reais existentes | O ensaio de relevo usa cenário1,6km e percurso2km; não é a mesma cena JavaScript nem mede hardware físico |
| Pro | Kits e projetos grandes existentes | Não criar outra distribuição; tamanho-alvo60 arquivos/20 MB e desempenho físico não inferidos de testes da LG07 |

A LG09 integral continua aberta enquanto faltarem aparelhos e a qualificação das referências escolhidas. Os tamanhos-alvo da auditoria são metas; esta preparação não declara construídos jogos, artes ou fases que ainda não tenham evidência.

## Critérios de prova remota

- Fixar a fonte e conferir que nenhum arquivo de produto diverge da produção.
- Executar os testes existentes, sem relaxar asserts, duração ou tetos.
- Geração do mundo pela oficina e importador reais; fixture ausente/skipped não qualifica.
- Coleta2km: duas rodadas90s, renderer emulado explicitamente, números arquivados como diagnóstico.
- Python: distribuição em cache com hash exato6c99885a25325e5abf19af70d46fbee7d91bc8fbc5904791376c987a846a9d31; nenhuma promoção.
- Guardar resultado completo, contagem de casos e diferenças entre validação estrutural, execução no navegador e aceite físico.


## Página publicada conferida sem medir nesta máquina

Em 20:30UTC, a página de equipe de staging /estudio/medida-mundos abriu com o título e o botão Começar a medida, na fonte6062c44f270d4d55e4e0d5356cf3d3dbb13b80c2. O arquivo real foi baixado apenas para conferir integridade: HTTP200,13.741.319bytes, SHA2568049fdcf02cf78278f664088292ce76dea409e59f5e8a747cc54e47972fab0dc. Nenhum iframe de jogo foi criado e a medição não foi iniciada. A transferência e conferência de integridade são inspeção leve, não benchmark. Página própria fechada; quatro abas originais preservadas, inclusive Pinta. Isso prova acesso da equipe e disponibilidade do arquivo em staging, não desempenho nem disponibilidade em produção.

Contratos do job141482968907 concluídos:43+9+16+9=77 testes aprovados, zero falhas. Renderer e medições físicas são conferidos nos percursos separados.


## Python: contagem corrigida sem repetir testes pesados

A configuração playwright.python-regions herda os projetos chrome/edge e acrescenta chromium; os dois casos rodam em cada um, seis execuções no total. Todas passaram, sem retry, skip ou erro global, usando a distribuição exata6c99885a… (129 arquivos), sem promover nada. O workflow46306510922 continua historicamente failure: somente Recusar casos ausentes ou pulados falhou ao comparar6 com 2. A correção do operador mantém exatamente os dois títulos e os três projetos, rejeitando matriz incompleta, projeto duplicado, skip, retry ou erro global. A [leitura remota dos recibos46307414272](https://github.com/informach/sistema-zero/actions/runs/46307414272), fonte6fbdd4856, confere artefatos e metadados originais sem reinstalar browsers, gerar mundos ou repetir suítes pesadas. A leitura terminou em success, com os sete casos do guard aprovados e os recibos originais qualificados. O failure histórico de 46306510922 foi preservado; nenhuma suíte pesada foi repetida.

## Medidas remotas do mundo de 2 km

GPU: ANGLE/SwiftShader emulado. Duas coletas de 90 s terminaram sem erro: perfil nativo1280×720/CPU1 e perfil notebook1366×768/CPU4. O nome notebook nesse teste significa emulação deCPU; não é aparelho físico. Medianas3,4/2,6 fps e p95 de quadro500,4/528 ms são números do renderer de software do runner; não são aprovação ou reprovação da meta em GPU integrada. A coleta passou porque executou e guardou números válidos, não porque atingiu30 fps.

Nessas coletas foram visitadas somente Vila e Floresta: a duração de 90 s não comprova percurso nas 16 regiões nem estabilidade nelas. Essa cobertura fica explícita para os aparelhos. O teste canônico de regiões usa o jogoE menor e dez voltas; não transferir sua cobertura para o mundo de 2 km.


## Recibos preservados no repositório

[Inventário/fonte](lg09/recibos/inventario-fonte.json), [contratos 77/77](lg09/recibos/contratos.json), [coleta emulada do mundo de 2 km](lg09/recibos/mundo-2km-emulado.json) e [Python qualificado por leitura dos recibos](lg09/recibos/python-recebido-qualificado.json). As capturas e projetos completos permanecem nos artefatos dos workflows; os resumos não contêm sessões, credenciais ou dados de contas.


### Alcance do contador de texturas

A soma bytesDeTexturas de mundoGrande.ts é uma estimativa das texturas encontradas diretamente nas propriedades dos materiais da cena. O MaterialDoSolo injeta samplers por onBeforeCompile; esses mapas não entram nessa varredura direta. Os recibos registram quatro texturas no renderer e zero bytes nessa estimativa. Assim, o zero registrado nesta coleta não prova consumo nulo de GPU e não homologa o orçamento de 96 MiB. A aprovação física desse orçamento requer diagnóstico que cubra também as texturas do shader; manter esse item pendente, mesmo se a tabela da página indicar dentro. Nenhuma mudança de renderer/material ou relaxamento de teto foi feita nesta preparação.


## Fechamento da bateria remota — 2026-11-29T21:00:57.491Z

O [workflow canônico46306176829](https://github.com/informach/sistema-zero/actions/runs/46306176829), job141481899896, terminou success na fonte f45209fca. Logs confirmam14 testes na configuração dos motores e7 no jogo D, sem falhas. Artefatos de ciclos, custo das ferramentas e regiões repetem essa fonte; a árvore de produto estava limpa. Cinco configurações 3D fizeram dez reinícios; a prova do jogoE fez dez voltas com e sem regiões.

A sessão do jogo D durou 601281 ms (mais de dez minutos), com 55 voltas, 770 passagens e pior passagem de 12,5ms; o teste de desempenho registrou p95 de 1,3ms/p99 de 1,8ms de trabalho por quadro. Esses números são do runner. O recibo completo está em [motores/jogo D](lg09/recibos/motores-e-jogo-d.json), incluindo contadores de GPU e custos de ferramentas. Nos casos 3D, judged:false indica que o custo percentual não é um aceite físico em GPU emulada; esse comportamento existente não foi relaxado nesta etapa.

Preparação entregue com 77 contratos+14 casos de motores+7 jogo D+2 perfis de coleta+6 execuções Python+7 casos do guard. São execuções de naturezas diferentes, não uma contagem de jogos únicos. O workflow inicial46306510922 permanece failure apenas pelo guard2vs6, com recuperação de leitura success46307414272; não reescrever esse histórico nem chamar o workflow inicial inteiro de aprovado.

A LG09 integral permanece aberta pelas pendências listadas no plano. Não há prova de aparelho físico, meta ampliada, orçamento integral de texturas ou publicação nova a inferir desses resultados.
