# LG07 — aceite da prévia isolada do Estúdio

**LG07 concluída em produção — 2026-11-29T20:09:45.019Z**

LG07 concluída em produção na fonte `f45209fca800525e6e819ce1102ead68dc14278d` (PR303). A [onda canônica 46303384020](https://github.com/informach/sistema-zero/actions/runs/46303384020) terminou com sucesso: Community e Kids saudáveis, chave1 carregada e os dois predecessores retirados. A [prova pública 46304194646](https://github.com/informach/sistema-zero/actions/runs/46304194646) passou em Chromium, Firefox e WebKit nos quatro endereços. As contas normais adulta e Kids salvaram, executaram, pararam, reiniciaram e reabriram os mesmos projetos pela nuvem em contextos novos, sem armazenamento local copiado; teclado nativo aprovado no adulto. Há um único caminho novo padrão, sem seletor de versão. Campanhas, Python único ativo, Cenários e configurações preservados. Os quatro projetos próprios de QA foram removidos pela interface após backup; os 53 registros alheios anteriores e as quatro abas originais, inclusive Pinta, permanecem preservados. Testes pesados somente no GitHub. Próxima etapa técnica: LG09 (aparelhos reais); LG03 permanece parcial conforme a última leitura registrada.

**Estado final — 2026-11-29T20:09:45.019Z**

LG07 concluída em produção na fonte `f45209fca800525e6e819ce1102ead68dc14278d` (PR303). A [onda canônica 46303384020](https://github.com/informach/sistema-zero/actions/runs/46303384020) terminou com sucesso: Community e Kids saudáveis, chave1 carregada e os dois predecessores retirados. A [prova pública 46304194646](https://github.com/informach/sistema-zero/actions/runs/46304194646) passou em Chromium, Firefox e WebKit nos quatro endereços. As contas normais adulta e Kids salvaram, executaram, pararam, reiniciaram e reabriram os mesmos projetos pela nuvem em contextos novos, sem armazenamento local copiado; teclado nativo aprovado no adulto. Há um único caminho novo padrão, sem seletor de versão. Campanhas, Python único ativo, Cenários e configurações preservados. Os quatro projetos próprios de QA foram removidos pela interface após backup; os 53 registros alheios anteriores e as quatro abas originais, inclusive Pinta, permanecem preservados. Testes pesados somente no GitHub. Próxima etapa técnica: LG09 (aparelhos reais); LG03 permanece parcial conforme a última leitura registrada.

[Plano de execução](../superpowers/plans/2026-11-29-lg07-previa-isolada.md) · [quadro de liberações](../plans/2026-11-23-plano-de-liberacao-gradual.md).

## Execução e limites

- Instalações, builds, typecheck, suítes e programas hostis exclusivamente no GitHub Actions. Nesta máquina: edição/Git, metadados/transferências e aceite leve dos aplicativos publicados. Nenhum processo pesado local nesta etapa.
- Uma página/executor canônicos do Core, sem seletor de versão. Chromium/Firefox recebem a página pelo Worker; WebKit, incluindo navegadores iOS, recebe os mesmos bytes no caminho fixo /v1/classic-shell/1.html do host. O jogo continua no sandbox opaco, sem allow-same-origin.
- WebKit qualificado funcionalmente para renderização, teclado e Parar; iframe não oferece isolamento completo de CPU nessa engine. Não houve homologação de aparelhos físicos: pertence à LG09.
- Sem COEP global, mudança de política de aulas/vídeos, formato de projeto, catálogo ou distribuição Python. A entrega do host usa a chave operacional existente, não outra opção autoral.
- Nenhum curso, post, mensagem, concessão de acesso, perfil ou progresso alterado diretamente. Só quatro projetos próprios de QA, com backup e limpeza final confirmados. Aba original do Pinta preservada.

## Correções comprovadas

**Perfil conectado.** StudioCore fornece PRIVATE_REGIONAL_PROJECT a todo perfil conectado, inclusive projeto vazio. PreviewIframe recusava a casca ao receber esse escopo; o playground sem perfil não expunha o defeito. A correção separa identidade/admissão do transporte: preserva hashes/pixels, limites, cancelamento por perfil, documento confirmado e restrições do adaptador/publicação isolada obrigatória. A casca recebe o documento autossuficiente por mensagem e não o guarda no Worker.

**Foco WebKit.** Na entrega entre origens diferentes, o listener canônico de foco e seu timer executavam, mas a engine recusava focar o jogo sem interação anterior. Timers, captura, callbacks síncronos e delegação antecipada não resolveram. A comparação real HTTPS comprovou que os mesmos bytes na origem do host recebem foco automaticamente e ArrowUp nativa/trusted. A solução escolhe a origem de entrega automaticamente, mantendo o executor, sandbox e protocolo existentes; não exige clique adicional do aluno.

**Fronteira imutável.** Seleção por user-agent, headers e resposta pública fixa pertencem ao member-shell. Na candidata de produção, Core src/studio e todo studio-runtime têm os bytes exatos da main LG06. Na staging, os bytes do engine (runtime/, src/, Dockerfile e Core src/studio) também estão preservados; duas diferenças anteriores ficam somente no script de qualificação Python e em seu teste. A checagem de perfil imutável passou sem regeneração, exclusão de arquivos da assinatura ou troca da imagem Python. A rota só serve a página pública fixa; fora de /api, não provoca rotação de sessão ou gates de mutação estudantil. Políticas das APIs permanecem intactas.

**Preparação Ubuntu.** O preparador removia um espelho EC2 saudável; timeouts na origem substituta mantinham índices antigos e causavam libspeex1 404. A correção conserva o espelho/failover do runner e exige APT::Update::Error-Mode=any. Não relaxa assinaturas, chaves, TLS ou critérios de testes.

## Evidências dirigidas no GitHub

| Prova | Resultado final observado |
| --- | --- |
| [Perfil, vermelho 46245126379](https://github.com/informach/sistema-zero/actions/runs/46245126379), job 141290646538 | Quatro testes anteriores passaram; os cinco novos falharam exatamente na ausência da casca |
| [Preparação Ubuntu, vermelho 46245749957](https://github.com/informach/sistema-zero/actions/runs/46245749957), job 141292609667 | Oito passaram/três falharam antes da correção; contratos do componente já verdes |
| [Ubuntu, verde 46245963348](https://github.com/informach/sistema-zero/actions/runs/46245963348), job 141293360922 | 11/11; instalação real dos navegadores voltou a funcionar nos runners |
| [Comparação WebKit 46250229516](https://github.com/informach/sistema-zero/actions/runs/46250229516) | Nove variantes entre origens falharam; mesmos bytes na origem do host passaram, foco em 64 ms e ArrowUp isTrusted=true. Diagnóstico, não aceite publicado |
| [Três engines 46250952796](https://github.com/informach/sistema-zero/actions/runs/46250952796), fonte 35c54224e | Concluída com sucesso: contratos, Ubuntu e Chromium/Firefox/WebKit. Chrome 141309037115; Firefox 141309037134; WebKit 141309037139 |
| [Fronteira e endereço finais 46252067450](https://github.com/informach/sistema-zero/actions/runs/46252067450), fonte 84b073635 | Concluída com sucesso: perfil imutável sem regeneração, 131 contratos, Ubuntu e WebKit no endereço definitivo. Contratos 141312497484; WebKit 141312497431 |

Os 131 contratos dirigidos cobrem Core 12, host 14, Worker 4, CSP 5, regional/perfil 13, prévia 50, gravação 15, tripwire 7 e preparação 11. Os testes de navegador cobrem Parar/recomeçar, teclado, mensagens forjadas, descarte de documentos/recursos, gravação antes de Rodar e aulas protegidas. Programas hostis rodam somente nas engines previstas pela especificação, nos runners.

O WebKit final usa fixture da página canônica no host: recibo HOST_SHELL_FIXTURE_PASSED, hostedShellQualifiedHere=false. Não é prova do endpoint ou aplicativo publicado. Chromium/Firefox já passaram na rota real do Worker em rodadas anteriores; a rodada pública final repetirá as três engines com as imagens novas. Firefox usa fission.webContentIsolationStrategy=1; teclado nativo é comprovado pelo caso WebDriver existente, não pelo Juggler da fixture pública.

## Integração com as entregas concorrentes

A staging preserva famílias/Instituições, A Tartaruga, Minha primeira peça e o bloco Molda recebido no Admin/comunidades. A confirmação da usuária de que a outra sessão ainda trabalhava nessa frente foi respeitada: aguardamos as telas, sem reimplementá-las. A fonte atual inclui também o ensaio Molda → jogo de 159c7f688/5cc082396.

| Prova remota | Resultado e limite |
| --- | --- |
| [Instituições 46259650416](https://github.com/informach/sistema-zero/actions/runs/46259650416) | Reproduziu os três TS2345 da fonte anterior; correção passou tipos e 32 testes HTTP/Postgres real |
| [Kids conta 46260246880](https://github.com/informach/sistema-zero/actions/runs/46260246880) | Typecheck e 22 testes aprovados, zero falha; guarda nula na normalização, mesma comparação |
| [Instituições/Funnel 46262650629](https://github.com/informach/sistema-zero/actions/runs/46262650629) | Jobs Institutions e Funnel aprovados: tipos e 80/45 testes, zero falha. Workflow inteiro falhou somente no probe executado num pacote sem dependência Core; não chamá-lo de integralmente aprovado |
| [Subpath 46262974560](https://github.com/informach/sistema-zero/actions/runs/46262974560) | Consumidor MemberShell real resolveu o subpath; uma implementação Molda, sem reexport no barrel antigo |
| [Kids cortesia 46263158242](https://github.com/informach/sistema-zero/actions/runs/46263158242) | 16 testes aprovados, zero falha |
| [Molda completo 46265669279](https://github.com/informach/sistema-zero/actions/runs/46265669279) | Integração 6322ad49a: dez grupos aprovados; perfil imutável sem regeneração, 18 fingerprints, 29 testes dos consumidores/BFF e tipos dos nove pacotes |
| [Lint isolado 46267167464](https://github.com/informach/sistema-zero/actions/runs/46267167464) | Diagnóstico vermelho identificou somente a formatação de art-slots-course.test.ts:296; correção 9962ba075 muda só quebras de linha. Conferência leve desse único arquivo, com configuração exata, passou em 19 ms. CI integral seguinte obrigatório |

O cálculo Molda adicionado pela outra frente alterava o bundle Python quando colocado no módulo compartilhado de fingerprints. O diagnóstico 46261656554 provou que restaurar somente esse módulo preservava os bytes; a tentativa anterior 46261388975 só com array não resolveu. Correção: módulo dedicado em @sistemazero/core/creations/molda-content-fingerprint, reutilizando canonicalJson/sha256Hex, sem alias no barrel. O módulo Studio/Pinta foi restaurado ao blob 9d7fd0863b6e4f505688dec3305cd4e8da004465. Três imports das telas recebidas usam o subpath único. Perfil, entradas, gerados e imagem não foram alterados.

Outros ajustes de integração preservam as asserções: tipos completos de fixtures/cabeçalhos; cause no tipo já percorrido por pg-errors; retorno explícito da união do lock em schedulePlanChange; anotação da fixture de cortesia adotada da própria sessão responsável. Contratos, SQL, regras de compra e comportamento de cobrança mantidos. Não promovidos pela candidata isolada LG07.

CIs falhados e substituídos só foram encerrados após comprovar a falha real, sucessora enfileirada, ancestralidade integral e ausência de implantação iniciada. Intenções/ACKs privados preservados. Nenhum deployment foi cancelado; nenhum gate foi dispensado.

## Fontes e publicação atual

| Item | Fonte / estado |
| --- | --- |
| [PR 303](https://github.com/informach/sistema-zero/pull/303) | Candidata isolada 4ee6245d522fc887e5c8d9154e458a6b97954ec8, sobre main 7fe1073a8; aberta e sem conflitos na leitura de 13:42 UTC |
| [CI candidata 46252398620](https://github.com/informach/sistema-zero/actions/runs/46252398620) | Tentativa 1 concluída com sucesso, 13/13; job global 141313452007 aprovado |
| [Plano Railway 46252398483](https://github.com/informach/sistema-zero/actions/runs/46252398483) | Aprovado para a candidata final |
| [CI integração 46267585687](https://github.com/informach/sistema-zero/actions/runs/46267585687) | Fonte c52653a0c8d974f6897c9738c0bbaf74a36f7687, tentativa 1 bloqueada por timeout de wrapper e seletor ambíguo. Lint e perfil/imagem passaram; investigação e prova dirigida 46270018738 em execução |
| [CI anterior 46271756573](https://github.com/informach/sistema-zero/actions/runs/46271756573) | c3af84825, tentativa 1, falhou na expectativa antiga do teste DB de restauração; corrigida pela sessão responsável em 52d101474. Nenhuma publicação |
| [CI substituída 46276043006](https://github.com/informach/sistema-zero/actions/runs/46276043006) | 2cb60e9ff, encerrada após prova antecipada de erros de tipos na mesma fonte e sucessora preservando tudo. Doze grupos paralelos passaram; job geral cancelado antes dos tipos. Job deploy-staging cancelado com steps=[]; nenhum deploy de provedor executado |
| [CI 46279748756](https://github.com/informach/sistema-zero/actions/runs/46279748756) | c4f4f76b0, tentativa 1, falhou em DB Members por posição 3 repetida na fixture; 12 grupos paralelos aprovados. Deploy skipped. Correção ba43f5c79 + prova do índice real; nova CI integral pendente |
| [CI atual 46284221561](https://github.com/informach/sistema-zero/actions/runs/46284221561) | 6062c44f270d4d55e4e0d5356cf3d3dbb13b80c2; preserva bfe1d98b7, corrige a fixture e exige índice real; validação e publicação em andamento |
| Staging ainda publicada | e11323a5c; Community 3cdb9073… e Kids f705293b…, saudáveis. Chave 1/1; ainda contém o defeito do perfil conectado |
| Produção atual | 7fe1073a8; Community 4c5f8c5c… e Kids 30c4dec6…, saudáveis. LG07 configurada 0/0, sem implantação nova |

A integração conserva ainda a leitura opcional de enrollment e a espera da condição real de decodificação da imagem no teste Kids de 320 px. O trace mostrou geometria correta e imagem 200 ainda não decodificada; não foram retiradas verificações de layout, adicionados retries ou espera fixa. A candidata de produção não promove essas entregas concorrentes.

## Preservação operacional

- Produção LG06: Python 2026-11-28-cenarios-1 é a única release ativa; manifesto cd2b449386dfcc7975b29faac0a378f8ce8c4daf222ce02e6de334e721a4a07e e distribuição 6c99885a25325e5abf19af70d46fbee7d91bc8fbc5904791376c987a846a9d31. Cenários/Regiões, elegibilidade Molda e Arquipélago restrito à equipe preservados.
- Worker produção 73a68208-68c2-4062-9721-5d95fa688b34, rota 404 e binding das origens ausente. Worker/imagem/pools/cron/handlers/seletores capturados; operação preparada, ainda não executada. Só poderá acrescentar o binding das quatro origens após staging efetivamente qualificada.
- Código Worker inalterado, etag 396d8ffd2b3bd1dd3e4a6a14e4479ca4b727776c3a646887b179493310a2ce20. Imagem Python/Pro por digest 8a7bef4a…, cinco instâncias saudáveis em cada um dos dois pools. Não há necessidade de novo bundle/imagem para a LG07.
- Campanhas: Funnel 6ca19265-8499-4835-9536-f51baa9c0580 e Referrals 40819834-0d4e-422e-8156-8bf2b56f7d63, fonte comercial 5400ea1d1 ancestral da candidata. Diff da candidata em Funnel/Referrals, runtime e Core src/studio: nenhum.
- A futura onda de produção seleciona somente community,community-kids, por merge commit e workflow canônicos, com SHA completo, CI integral e plano conferidos. Intenção/ACK/readback antes e depois de cada mutação; não repetir resultado desconhecido.

## Aceite conectado e limpeza

Autenticação normal fornecida pela usuária em quatro sessões próprias: adulto/Kids de staging e produção. Perfis já elegíveis, free-options 200; nenhuma concessão. A sessão temporária de suporte foi recusada para autoria, encerrada com logout 200 e não é contada como prova estudantil normal. Contextos redundantes fechados; sessão original preservada.

| Ambiente / perfil | Projeto próprio | Gravação confirmada antes da nova imagem |
| --- | --- | --- |
| Staging adulto | lg07-qa-stage-20261129 | Revisão 3, 1010 bytes; programa mínimo JS com cor/texto e teclado, sem laços |
| Staging Kids | lg07-qa-kids-stage-20261129 | Revisão 1, 587 bytes; JavaScript de blocos |
| Produção adulto | lg07-qa-adulto-producao-20261129 | Revisão 2, 1024 bytes; programa mínimo JS com cor/texto e teclado, sem laços |
| Produção Kids | lg07-qa-kids-producao-20261129 | Revisão 1, 589 bytes; JavaScript de blocos |

Downloads selados próprios foram conferidos e guardados privadamente em .cache/lg07/private-acceptance/. Baselines: staging adulto 22 ids anteriores registrados; Kids staging 15 registros reais (dez cartões visíveis); produção adulto zero e Kids 13 registros anteriores. Contagens de cartões não equivalem à lista completa do servidor. Acréscimos de outras sessões não autorizam limpeza: remover somente os quatro ids próprios registrados, depois do aceite e backup final.

A reabertura sem dados locais usará contextos próprios, sem copiar IndexedDB/localStorage. Em sessões exclusivas, fechar o contexto antigo antes de transferir somente cookies em memória, evitando duplicar a família de refresh. O adulto de staging compartilha a sessão original: não cloná-la, encerrar a sessão ou fechar o contexto inteiro. Nunca recarregar a aba original do Pinta.

## Critérios de fechamento

- [x] Candidata de produção com CI integral 13/13 e plano Railway aprovados.
- [x] Qualificação funcional dirigida nas três engines; perfil imutável preservado.
- [ ] CI integral da staging e publicação canônica da fonte qualificada, saúde e predecessores conferidos.
- [ ] Endpoints reais das novas imagens em três engines no GitHub: página/headers/métodos, seleção SSR e dpl exatos; nenhuma interceptação da casca.
- [ ] Staging conectada no caminho novo: Rodar/Parar/recomeçar/teclado, salvar e reabrir; registrar STAGING_QUALIFIED com provas reais.
- [ ] Baseline fresco, binding exclusivo do Worker e flags 1/1; merge e onda de produção só dos dois aplicativos, com recibos e readback.
- [ ] Aceite público de produção nas três engines e nas contas normais, incluindo reabertura sem armazenamento local.
- [ ] Limpeza só dos quatro projetos próprios após backup; preservação dos registros anteriores, Python e campanhas; fechamento dos contextos próprios.
- [ ] Atualizar plano/quadro com fontes, deployments e provas finais; encerrar LG07 somente então. Próxima frente pendente: LG09; LG08 concluída com LG06.

### Diagnóstico da suíte e ensaio Molda — 2026-11-29T13:56:41.765Z

CI staging 46267585687 bloqueado por dois testes: timeout de 15 s no wrapper de ajuda ao vivo (inalterado) e seletor ambíguo no novo ensaio Molda. Quatro comparações isoladas de 46269735834 passaram nas duas fontes, sem alterar prazos/asserts. Correção c89ee0fa3 usa o título exato do manifesto no seletor e preserva a atualização de gravidade recebida em 1a5970a23. Prova dirigida 46270018738 executa a suíte canônica de pacotes com rastreamento do filho e os três percursos reais de vagas de arte. Produção permanece LG07 desligada, candidata 4ee6245d5 aprovada 13/13.

### Cabeçalho composto confirmado no artefato — 2026-11-29T14:01:33.169Z

A correção inicial c89ee0fa3 falhou na prova 46270018738, job 141368597731: o nome acessível completo é a aula, uma vírgula e o título da parte. Fonte b7cc8b8ab usa regex ancorada conferindo Conhecer o Molda e fazer a peça e Faça a sua peça, com espaços flexíveis apenas na separação. Sem first(), remoção de asserções ou alteração de prazos. Pinta passou nos dois percursos dessa rodada; Molda é repetido integralmente com eles em 46270468331. A prova de serviços/timeout da mesma rodada continua independente em execução.

### Vagas de arte aprovadas e ordem de alternativas — 2026-11-29T14:06:40.583Z

Os três ensaios reais Pinta/Molda → Estúdio passaram em 46270468331 (3/3, job 141370012811), com cabeçalho composto corrigido em b7cc8b8ab. O timeout de rascunhos não reapareceu nas quatro comparações nem na suíte instrumentada (Kids 1901/0; wrapper 761 ms). Essa suíte falhou no Core pela proporção de alternativas corretas após a revisão de gravidade (37/124). Fonte 352ce6226 conserva a alternativa correta na primeira posição da questão altura, com mesmos textos/explicação e fonte/manifesto correspondentes; verificação dos gerados e suíte canônica sem instrumentação em 46270940283. CI completo/publicação/aceites LG07 ainda pendentes. Produção segue desligada, candidata 4ee6245d5 aprovada 13/13. O ajuste de alternativas está restrito aos arquivos de autoria e manifesto; nenhuma aula foi importada, editada ou publicada no Admin. A proporção exigida e todas as asserções/prazos são mantidos. A instrumentação existiu somente no checkout de diagnóstico do runner, sem entrar na fonte do produto.

### Prova original e preparo corrigido do operador — 2026-11-29T14:14:43.055Z

46270940283 confirmou gerados exatos, 11 testes de distribuição e 18 contratos da aula. No job de serviços, Kids 1901/0 (wrapper original 676 ms) e Core 3961/0 passaram; não há correção de produto ou prazo no wrapper. A parada em live-recorder foi executável Chromium ausente no workflow dirigido, omitido ao preparar essa prova. Operador 802a212c5, run 46271617889, inclui o Node 24 e o preparo canônico de mídia/Chromium, com sandbox mantido. O CI de produto já continha esse preparo. Nenhum deployment iniciado/cancelado por essas falhas; todas as fontes concorrentes preservadas.

### CI consolidada e substituição confirmada — 2026-11-29T14:18:36.138Z

Fonte consolidada `c3af84825b051bf694f48ac90d90287cc05e1280`, [CI integral 46271756573](https://github.com/informach/sistema-zero/actions/runs/46271756573), tentativa 1. A predecessora 46268618767 falhou efetivamente no Core (37/124), conforme log do job 141369235974; encerrada somente após conferir fonte integral preservada, sucessora enfileirada, provas de conteúdo/fluxos e ausência de implantação iniciada. Intenção/ACK privados registrados; nenhum deployment cancelado.

### Escopo da prova suplementar — 2026-11-29T14:32:24.798Z

A prova dirigida 46271617889 aprovou 45 pacotes, incluindo os alterados, e falhou depois no studio-runtime: 426 testes passaram e 25 falharam porque runtime/node_modules não fora instalado no operador (Three, Vite e TypeScript ausentes). O CI canônico já contém npm ci pinado e instalação do Chromium próprio do executor. A prova complementar 393531c51 executa só studio-runtime, tui e ui com essas dependências, sem repetir os 45 pacotes, mudar versões ou desabilitar testes. Não chamar o workflow anterior inteiro de aprovado. A rodada canônica c3af84825/46271756573 continua obrigatória.

### Provas dirigidas dos pacotes completadas — 2026-11-29T14:36:49.099Z

Provas dirigidas da integração concluídas: 45 pacotes aprovados em 46271617889 e os três restantes em 46273293958 (runtime 451/0, TUI 7/0, UI 135/0; skips padrão preservados). O primeiro workflow inteiro permanece falhado por preparo incompleto do operador; não o contar como CI aprovado. Gerados exatos e 11+18 contratos em 46270940283; vagas de arte Pinta/Molda 3/3 em 46270468331. CI canônico 46271756573 da fonte c3af84825 continua em execução, com 12 grupos paralelos aprovados; o job geral está nos testes do Estúdio, sem falhas na leitura de 14:58 UTC. Publicação e aceites ainda pendentes. Candidata de produção 4ee6245d5 aprovada 13/13; LG07 desligada, campanhas e Python preservados. O resultado do runtime inclui 54 skips já definidos pelo escopo padrão; Docker, Python real, banco e plataformas são conferidos nos passos próprios do pipeline obrigatório, sem novos skips/relaxamentos.

### Encerramento do operador de tipos — 2026-11-29T15:22:42.212Z

Preflight de tipos: a primeira execução 46277608269 comprovou 13 scripts sem erro no grupo 3, mas o operador falhou ao interpretar seu terminador heredoc; não é workflow aprovado. O encerramento foi corrigido e conferido após roundtrip YAML em 0d3fda835. A execução 46278048051 repete somente os 52 scripts de tipos em quatro grupos, preservando a prova DB original em andamento e o CI canônico obrigatório. Nenhuma mudança de produto, asserção ou prazo.

### Bancos reais antecipados — 2026-11-29T15:27:14.300Z

A sequência completa dos bancos reais do CI passou na fonte 2cb60e9ff, job 141392295335 da execução 46277608269: 1229 testes Bun e um ensaio Pensa nativo aprovados, zero falha, com os 100 skips padrão preservados. Members teve 598/0; a expectativa de restauração Molda está corrigida. Migrações, transações, isolamento de instituições, catálogo/pagamentos, Helpdesk, Marketing e Auth rodaram em PostgreSQL descartável no GitHub. O workflow inteiro não está aprovado: seus jobs de tipos pertencem ao operador com heredoc incorreto; a rodada corrigida 46278048051 é independente. CI canônico/publicação/aceites continuam obrigatórios.

### Tipos antecipados: fixtures e capacidade do runner — 2026-11-29T15:36:55.209Z

A antecipação de tipos encerrou em 46278048051: 50 dos 52 scripts passaram; Hub apontou três erros nas fixtures novas e Members excedeu o heap de 6 GiB do CI. Não chamar essa rodada de aprovada. Correção Hub 09907b9e4 usa tuplas literais, exige o mural parceiro criado e tipa os cinco cabeçalhos restritos; mesmas asserções e regras. Verificação leve apenas dos dois arquivos passou (40/26 ms); tipos e Postgres real estão no GitHub 46279331976. A medição Members compara c3af84825 e 2cb60e9ff com estatísticas do compilador e pico de memória; a prova anterior 46265669279 já usava 8 GiB, enquanto o CI canônico reserva 6 GiB. Medir antes de ajustar a capacidade; sem excluir arquivos, desativar verificação ou alterar testes.

### Tipos e memória medidos — 2026-11-29T15:40:33.238Z

46279331976 concluiu com sucesso: Hub 09907b9e4 passou typecheck, sete integrações e seis casos PostgreSQL real, sem falhas. Members passou integralmente nas fontes c3af84825 e 2cb60e9ff com estatísticas: RSS máximo 7.215.168/7.218.484 KiB, heap usado 7.031.193/7.025.967 KiB; 1,32 milhão de tipos e 5,36/5,38 milhões de instanciações. O diagnóstico usou teto 10 GiB para medir; a configuração canônica passa de 6 para 8 GiB (capacidade já usada em 46265669279), mantendo um compilador por vez no runner de 16 GB. Nenhuma exclusão, relaxamento de tipos, prazo ou asserção. O CI integral da fonte corrigida permanece obrigatório antes de publicar.

### Nova validação canônica após prova antecipada — 2026-11-29T15:42:01.839Z

Nova fonte c4f4f76b06f2bc51af1cf099412e3e00988d7e55, CI canônico 46279748756: contém todos os commits de 2cb60e9ff, fixtures Hub 09907b9e4 aprovadas e capacidade medida do runner (8 GiB). A execução anterior 46276043006 foi encerrada apenas após comprovar os três erros de tipos na mesma fonte pelo preflight 46278048051, sucessora enfileirada, ancestralidade integral e ausência de deployment iniciado. Não houve falha canônica de tipos nessa rodada anterior: ela foi substituída antes desse passo; o erro foi antecipado na prova equivalente. Intenção/ACK privados registrados. Nenhum deployment cancelado e nenhum gate dispensado.

### Comando exato do Members aprovado — 2026-11-29T15:45:22.011Z

O comando exato do Members, sem flags diagnósticas, passou na fonte c4f4f76b0 com o heap canônico de 8 GiB: 46279875909, job 141399390848, conclusão success. Assim os 52 scripts de tipos têm provas dirigidas aprovadas (50 de 2cb60e9ff, Hub corrigido e Members c4); são provas em rodadas distintas e não substituem o CI integral de c4. O workflow 46278048051 continua falhado no registro histórico. Novas revisões das telas e cursos recebidas em 2cb motivam repetição dirigida dos três percursos de arte e dos cinco passos canônicos de conteúdo, sempre nos runners.

### Procedimento do Worker revisado — 2026-11-29T15:46:56.693Z

Procedimento Cloudflare conferido com a skill cloudflare e a referência oficial vigente: PUT /accounts/{account_id}/workers/scripts/{script_name}/secrets cria uma nova versão com um único secret_text e retorna name/type. Referência: https://developers.cloudflare.com/api/resources/workers/subresources/scripts/subresources/secrets/methods/update/ . Será alterado somente STUDIO_CLASSIC_SHELL_PARENT_ORIGINS após staging real aprovada; conferir imediatamente versão, hash de código/configuração, pools/imagem e cron antes e depois. Nenhuma mutação de produção executada nesta conferência.

### Fluxos e conteúdos da fonte atual aprovados — 2026-11-29T15:48:51.866Z

Fonte c4f4f76b0: 46280070776 (job 141400003561) aprovou novamente os três percursos reais Pinta/Molda → Studio após o full review das telas. 46280150461 (job 141400255919) aprovou os cinco passos de cursos copiados exatamente do CI: manifestos, falas ElevenLabs --check, roteiros, testes/guardas e tutoriais. Mesmos preparos de navegador/mídia e asserções. São provas dirigidas em fixtures/arquivos versionados; não são aceite do aplicativo publicado. Nenhuma aula importada/publicada, nenhum curso/progresso real alterado. CI canônico 46279748756 segue obrigatório.

### Conflito de posição na fixture real — 2026-11-29T16:28:31.033Z

O CI 46279748756 encerrou com 12 grupos paralelos aprovados e uma falha no DB Members: a fixture acrescentada pelo Molda ocupa sort_order=3, mas o caso de herança do responsável ainda tentava criar outro bloco ativo na mesma posição. Erro real 23505 em lesson_blocks_lesson_sort_order_uq, antes de executar a restauração. A prova DB antecipada passara porque o banco compartilhado nem sempre tinha esse índice naquele ponto; a ordem dos arquivos não é contrato. Correção ba43f5c79 muda o bloco adicional para posição 5 e reproduz na própria preparação o índice parcial real da migration 0081 (archived_at is null), com a coluna nullable correspondente. Sem alteração no serviço, migration, banco remoto ou asserções. Workflow dirigido de vermelho/verde e sequência DB inteira usa PostgreSQL descartável no GitHub; nova CI canônica obrigatória. Candidata de produção 4ee6245d5 continua 13/13 e desligada; nenhuma publicação de staging/produção pela LG07.

### Retomada canônica e preparo completo do executor — 2026-11-29T16:37:28.495Z

A cópia exata da fixture inválida também estava em bfe1d98b7. Após prova 23505 isolada, sucessora 6062c44f2 enfileirada, ancestralidade integral e ausência de deployment de provedor, a validação 46282583753 foi encerrada; intenção/ACK privados preservados. A nova CI 46284221561 iniciou. A pasta DB Members passou 598/0 com o índice real; o workflow inteiro 46284113807 falhou depois porque o operador omitiu a revisão Chromium1248 do Pensa. Instalação copiada exatamente do passo canônico Preparar o Chromium exato do executor Pro fora da imagem; nova sequência completa 46284957392, sem alterar produto, deadline ou asserção. Novas cenas Meu Jeito/Palco recebidas motivam tipos 52/4 grupos e arte na fonte606; cursos/Palco passaram1186/0 com21 skips já definidos.

### Provas dirigidas atuais concluídas — 2026-11-29T16:46:55.321Z

Fonte 6062c44f2: todos os 52 scripts de tipos passaram em 46284368509 (quatro grupos, heap8GiB, mesmos checks). A sequência DB inteira passou em 46284957392: 1229 testes Bun e Pensa nativo1, zero falha, 100 skips padrão; Members598/0 com índice real garantido. Arte3/3 passou em 46284735282 e cursos/Palco em 46284273202 (1186/0,21 skips padrão). Todos são workflows concluídos com success na fonte atual. O workflow anterior 46284113807 segue falhado por omissão do Chromium exato no operador, embora Members já estivesse verde; não apagar esse resultado. CI canônico46284221561, implantação e aceites de endpoint/conta continuam obrigatórios, separados dessas provas dirigidas.


### Tipos finais canônicos — 2026-11-29T17:28 UTC

O CI canônico 46284221561 passou todas as etapas de banco, incluindo a restauração Members corrigida e o Pensa com API/PostgreSQL reais; o job geral está no typecheck final de todos os pacotes, sequencial e com 8 GiB, e os outros 12 grupos estão aprovados. A prova dirigida adicional de cenas compartilhadas passou 32/32 em 46286280769. Leitura somente de produção às 17:26 UTC confirmou Cenários aberto, Regiões ligadas e uma única distribuição Python ativa (2026-11-28-cenarios-1), catálogo 1d2224e29fd44e80811c276ba597807017b43b3541d8763a74808719e839c38d. Publicação e aceites reais da LG07 ainda pendentes; nenhum processo pesado local.


### Validação integral aprovada, publicação iniciada — 2026-11-29T18:01 UTC

A fonte integrada 6062c44f270d4d55e4e0d5356cf3d3dbb13b80c2 passou os 13 grupos de validação do CI canônico 46284221561, tentativa 1. O job geral concluiu todas as suítes, bancos e o typecheck sequencial dos 52 pacotes. A onda automática de implantação em staging iniciou no job 141439802446; o workflow inteiro ainda está em andamento e não deve ser marcado como sucesso antes de terminar a publicação. Provas dirigidas atuais também aprovadas: tipos 52, bancos 1229 + Pensa nativo, arte 3/3, cursos/Palco 1186 e cenas compartilhadas 32. Candidata de produção 4ee6245d5 aprovada em 13/13, base main 7fe1073a8 reconferida às 17:57 UTC. LG07 ainda desligada em produção. Faltam publicação e aceites reais de staging, promoção dos dois apps e aceite/limpeza finais. Nenhum processo pesado local.


### Falha do reconciliador de caminhos — 2026-11-29T18:13 UTC

CI 46284221561: os 13 grupos de validação passaram na fonte6062c44f2; o workflow inteiro terminou em failure no job de publicação141439802446. Falha reproduzida no código: watchPathsPatch rejeita o Members porque falta seu ID na lista fixa, embora a IaC agora acrescente /packages/molda/** aos caminhos de build. O plano tinha somente Admin/Members build.watchPatterns; a falha ocorreu antes de qualquer commit de configuração ou deploy de aplicativo e a consulta remota confirmou staged=null. Correção mínima prevista: reconhecer o ID já existente do Members, mantendo todos os guards de ambiente/árvore/base e mudanças exclusivas de watchPatterns; prova vermelha/verde e reconciliação de configuração exclusivamente no GitHub, skipDeploys=true, com intenção/ACK. Retomar apenas a publicação da mesma fonte qualificada após ler o estado real; os 13 grupos aprovados permanecem prova válida dessa fonte. Produção LG07 continua0/0, sem promoção.


### Reconciliação concluída e retomada em fila — 2026-11-29T18:24 UTC

A prova 46294006996 reproduziu a recusa na fonte antiga e passou na correção. A seleção inicial do Bun incluiu as cópias do teste no checkout qualificado e na pasta do operador: 16 execuções correspondem a oito casos distintos. A seleção por caminho exato foi corrigida; 46294847406 passou os oito casos, zero falha, 24 asserções, sem nova escrita de configuração. O operador 46294244821 confirmou a operação commitChanges/f634cff6-aafb-4804-8b69-172fad4e946e/e2ea184d-cc16-4223-8266-1377e5a2b0d7, somente dois build.watchPatterns, skipDeploys=true, plano final com zero mudanças. A tentativa 2 de 46284221561 retoma apenas o job de publicação; os 13 grupos da tentativa 1 continuam preservados na mesma fonte. Se a integração mais nova iniciar uma publicação antes dessa retomada, encerrar somente a retomada própria ainda pendente e qualificar a fonte nova, evitando regressão de staging. Nenhuma outra sessão foi cancelada.


### Retomada efetiva e preservação da outra frente — 2026-11-29T18:34 UTC

A tentativa 2 do CI46284221561 entrou em execução no job141449201798, preservando os 13 grupos já aprovados na fonte6062c44f2. A rodada concorrente46292210837 da fonte53c465612 concluiu em failure: 12 grupos passaram e deploy-staging foi skipped. O job geral falhou na inspeção de imports dos cards do Mural com AggregateError: Failed to scan imports, antes da asserção de isolamento; isso não demonstra alcance indevido de runtime. A antecipação de tipos46295209115 comprovou Core, Gateway e member-shell, mas encontrou TS2345 em Members lesson-evidence.ts:110, TS2769 na fixture Admin institutions-bff.test.ts:566 e TS4104 em Institutions institution-assignment.service.ts:365. Members teve pico7.073.228KiB; não houve OOM. Esses novos trabalhos não integram a candidata de produção LG07. A correção independente do reconciliador e seus testes foram integrados a2f6f8502 sobre53c465612, preservando tudo; somente dois arquivos de CI mudaram. O código desse guard é byte a byte o aprovado em46294847406. A publicação e os aceites continuam fixados em6062c44f2. Nenhuma rodada externa foi cancelada.


### Qualificação por responsabilidade após substituição externa — 2026-11-29T19:17 UTC

A tentativa 2 de 46284221561 falhou exclusivamente quando o monitor viu f97d736e de Instituições ser retirado por uma publicação externa mais nova. Não repetir essa onda para sobrescrever a outra sessão. O workflow 46299659680, fonte f218753d2, executou a leitura dos ACKs originais: vinte deployments próprios em6062c44f2 e Instituições6f247e01 em a6ac0178f, descendente da fonte qualificada. O monitor canônico foi usado por coorte, seguido de leitura de uma única instância ativa por serviço e confirmação dos predecessores dos dois apps e do deployment antigo de Instituições como REMOVED. Prazo original dos apps mantido até19:50:04UTC; nenhuma escrita de provedor. Os 13 grupos aprovados e a barreira publicada versão3 foram conferidos no histórico original. O gate dessa liberação exige essa prova completa e seu workflow aprovado se o CI histórico estiver falhado; outros serviços, erros, fontes, ausência de testes ou instâncias antigas continuam recusados pelos testes do qualificador. Não se declara o workflow histórico aprovado nem se promove código de Instituições para produção. Aceites públicos e das contas continuam obrigatórios antes de ativar produção.


### Ativação inicial do Worker e metadados de versão — 2026-11-29T19:42 UTC

PUT único confirmado201 às19:37:12, nova versão b2905d22, código etag396d8ffd e imagem8a7bef4a inalterados, dois pools com cinco instâncias saudáveis cada. A comparação inicial de configurações recusou a alteração em annotations: a versão anterior73a68208 mantém workers/message sobre a LG06 e triggered_by=upload; a nova tem triggered_by=secret. Os bindings anteriores são byte a byte idênticos e nenhum foi removido. A [documentação do Cloudflare](https://developers.cloudflare.com/api/resources/workers/subresources/scripts/subresources/script_and_version_settings/methods/get/) define essas anotações como metadados da versão, que não são herdados em atualizações de configuração. O comparador será ajustado para validar os hashes dessas anotações observadas e continuar exigindo igualdade de todos os demais campos operacionais; oito casos remotos cobrem alteração de campos, versão incorreta e anotações inesperadas. Nenhum PUT será repetido. O readback só será concluído depois dessa prova e de uma leitura nova do Worker.


### Fila antiga e implantação canônica — 19:53–19:57 UTC

A API GitHub listava a execução42515719650 de8/11 como queued, sem nenhum job. Cancelamento comum e force-cancel retornaram409 com a mesma mensagem: Cannot cancel a workflow run that has not been queued yet. Não houve ACK de cancelamento. O disparador excluiu somente esse ID/fonte/data/tentativa exatos após releitura de jobs vazios e ambos os409; qualquer outra execução ativa mantém o bloqueio. O workflow canônico conserva concurrency deploy-production com cancel-in-progress:false e o gate da fonte atual. Disparo único reconhecido às19:53:17Z; nova execução46303384020 efetivamente in_progress e dois deployments identificados, sem republicar backend ou campanhas.

Limpeza de staging: backups atuais adulto revisão4 e Kids revisão2 guardados privadamente antes da exclusão pelos menus canônicos. A API de sincronização retém lápides deletedAt, por contrato; ambos ausentes da lista viva e download404. Todos os40 IDs anteriores alheios continuam no índice. Fechados somente página/contexto exclusivos de QA; quatro abas originais preservadas, inclusive Pinta. Nenhuma segunda exclusão foi enviada após observar a lápide. Uma sondagem com query desconhecida retornou400 e foi descartada; não conta como prova de ausência.


## Fechamento de produção — 2026-11-29T20:09:45.019Z

| Verificação | Evidência final |
| --- | --- |
| Fonte e candidata | PR303 integrada em f45209fca800525e6e819ce1102ead68dc14278d; árvore igual à4ee6245d5 aprovada em 13/13 (46252398620) |
| Onda canônica | 46303384020, job141473145906, success; somente Community e Kids |
| Community | 3fbeb220-36cd-4493-8141-7f1036c8824c SUCCESS/f452; predecessor4c5f8c5c REMOVED; chave1/endereço do runtime carregados |
| Kids | 1d67a438-b059-4ee1-9300-9ae03346565f SUCCESS/f452; predecessor30c4dec6 REMOVED; chave1/endereço do runtime carregados |
| Worker | b2905d22-9cf7-481b-93b7-d04a0b9e7cb4; GET/HEAD200, POST405, quatro origens exatas; código/imagem/configuração/pools preservados, cinco instâncias saudáveis em cada grupo |
| Público real | 46304194646, operador12522a164, success; três engines × quatro origens, fonte f452 real, bytes Core/cabeçalhos exatos, sem interceptar a casca, render/Parar/recomeçar/entrada/sandbox opaco/mensagens forjadas recusadas |
| Conta adulta | Programa JavaScript salvo na revisão3; marcador production, ArrowUp nativa, Parar/recomeçar e reabertura em contexto novo só com cookies. Sem IndexedDB/localStorage copiados |
| Conta Kids | Mesmo projeto renomeado e salvo na revisão2, executar/Parar/recomeçar e reabertura em contexto novo só com cookies; perfil Construtor, sem concessão. Aviso inicial de novidades fechado pelo botão Continuar |
| Limpeza própria | Quatro projetos com backup antes da exclusão canônica, todos com deletedAt e download404; ausentes da biblioteca viva. API conserva lápides para sincronização. Os 53 IDs anteriores alheios permanecem no índice, incluindo suas lápides anteriores |
| Preservação | Funnel6ca19265 e Referrals40819834 permanecem SUCCESS na fonte5400ea1d1; Members conserva7fe1073a8, Cenários aberto, Regiões true e somente Python2026-11-28-cenarios-1 ativo; nenhum patch de produção pendente |
| Navegador local | Encerrados somente página/contextos próprios de QA; quatro abas originais preservadas, inclusive Pinta sem recarga |

Os recibos públicos provam a casca publicada, usando uma página hospedeira mínima de QA: hostedLoggedAppQualifiedHere=false é intencional. O aceite de contas publicado foi realizado separadamente e está nos recibos privados. Teclado nativo público nesta rodada comprovado em Chromium/WebKit; Firefox usa a prova WebDriver46250952796 da mesma implementação funcional. Não declarar homologação física nem isolamento completo de CPU no WebKit: LG09 permanece própria. Nenhum teste/build/typecheck pesado foi executado localmente.

A leitura de limpeza adulta de produção encontrou lápide revisão4 após backup da revisão3 observado antes da exclusão; o arquivo com marcador foi preservado nesse backup. Não restaurar/recriar QA nem apagar lápides para forçar ausência física no índice. O critério de exclusão é ausência da biblioteca viva e download404, confirmado nos quatro casos.
