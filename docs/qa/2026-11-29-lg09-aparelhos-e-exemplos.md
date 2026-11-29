# LG09 — qualificação simulada dos exemplos atuais

**Estado: concluída no escopo simulado**, em 2026-11-29T21:54:44.426Z. Escopo escolhido pela usuária em 29/11/2026: exemplos atuais, com limites registrados, por testes remotos e simulação. Aparelhos reais e metas ampliadas ficam fora do aceite desta etapa.

Fonte de produto: `f45209fca800525e6e819ce1102ead68dc14278d`, publicada pela LG07. As branches de QA mantêm `packages/`, `.railway/` e `scripts/ci/` iguais a essa fonte. Não houve deploy, mudança de catálogo/flags, edição de contas ou execução pesada local.

[Plano da LG09](../superpowers/plans/2026-11-29-lg09-aparelhos-e-exemplos.md) · [Quadro gradual](../plans/2026-11-23-plano-de-liberacao-gradual.md) · [Avaliação física futura](lg09/roteiro-aparelhos.md).

## Provas dos exemplos atuais

| Frente | Resultado | Evidência |
| --- | --- | --- |
| Contratos de exemplos, medidas, relevo e regiões | 77 testes: 43+9+16+9, zero falhas | [46306510922](https://github.com/informach/sistema-zero/actions/runs/46306510922), job 141482968907 |
| Motores e Jogo D | 14+7 casos, sem alterar a receita canônica | [46306176829](https://github.com/informach/sistema-zero/actions/runs/46306176829), fonte f45209fca |
| Mundo JavaScript de 2 km | Duas coletas de 90 s, CPU1 e CPU4, SwiftShader; diagnóstico guardado | [46306510922](https://github.com/informach/sistema-zero/actions/runs/46306510922) |
| Python 3D | Dois casos × Chrome/Edge/Chromium = seis execuções aprovadas, sem retry ou skip | [Leitura qualificada46307414272](https://github.com/informach/sistema-zero/actions/runs/46307414272) |
| Python 2D atual | 20/20: nove jogos e update(None) × Chrome/Chromium | [46311453655](https://github.com/informach/sistema-zero/actions/runs/46311453655), job 141498557698 success |
| Reino Zero e Pro atuais | 12/12: Reino Zero, dois casos Ultra e nove kits Pro; sem skip/retry | [Recuperação46311940083](https://github.com/informach/sistema-zero/actions/runs/46311940083), fonte 03a4943df |
| Mundo completo e inventário lógico de texturas | Aprovado: cinco voltas pelas 16 regiões, inventário 6/6 nos retornos e estimativa lógica estável de 84,02 MiB | [46313645015](https://github.com/informach/sistema-zero/actions/runs/46313645015), fonte 7158c0a75 |

A [leitura final46313943606](https://github.com/informach/sistema-zero/actions/runs/46313943606), fonte 42e54a1b4, terminou success e confirmou fontes, jobs, matriz executada, contagens, cobertura e ausência de pulos. Cinco casos do cálculo de texturas passaram tanto na coleta quanto na leitura. São execuções de naturezas diferentes, não uma contagem de jogos únicos.

Galeria Python 2D: pong, space-shooter, platformer, monster-battle, pirate-maker, vampire-survivor, pydew-valley, python-monsters e super-pirate-world. Kits Pro: canvas-puzzle, canvas-survival, phaser-arcade, phaser-platformer, three-exploration, canvas-grid-arena, phaser-tactics, three-tactics e three-action.

Python usa a distribuição ativa exata `6c99885a25325e5abf19af70d46fbee7d91bc8fbc5904791376c987a846a9d31`. Build em cache de runner não é promoção: nenhuma segunda distribuição foi ativada.

## Continuidade e estabilidade

O workflow canônico dos motores fez dez reinícios em cinco configurações 3D e dez voltas no cenário E com e sem regiões. Os casos verificam carga, descarte e eventos existentes.

A sessão do Jogo D durou **601281 ms**, com **55 voltas e 770 passagens**. Pior passagem12,5ms; trabalho por quadro p95 de1,3ms/p99 de1,8ms. São resultados do runner. Os casos de reabrir e destino quebrado também passaram.

O primeiro percurso completo de 2 km terminou cinco voltas por todas as16 regiões, com91 geometrias, 6 texturas, 9 programas e três regiões carregadas no retorno, iguais nas cinco voltas. Nenhum erro de página foi registrado. A gravação longa de memória perdeu eventos; por isso seu workflow ficou failure e essa gravação não qualifica memória.

A rodada final 46313645015 repetiu as cinco voltas e aprovou o inventário: inicialmente 4/4 texturas e 83.888.132 bytes lógicos; após cada volta 6/6 texturas e 88.099.860 bytes (84,02 MiB), abaixo dos 96 MiB. As quatro voltas aquecidas mantiveram os mesmos contadores e bytes, sem erro de página. O shader do solo foi incluído por seus uniforms compilados; os alvos de sombras também entraram no inventário. Renderer: ANGLE/Vulkan SwiftShader, Chromium 159, viewport 1366×768/DPR 1.

## Tamanhos e limites da afirmação

| Frente da auditoria | Referência atual | Limite |
| --- | --- | --- |
| Aventura 2D | Jogo D/Mundo das Portas | Tamanho atual e sessão de 10 min; sem inferir metas ampliadas |
| Plataforma 2D | Reino Zero e Ultra, referência histórica de 7297 blocos | Sem qualificar a ampliação para 9 mil blocos |
| Exploração 3D | Terra das Seis Regiões e Mundo das Dezesseis Regiões de 2 km | Mundo2km atual tem cerca de 1200 objetos; não os 5 mil propostos |
| Plataforma 3D | Referências Ilha do Farol/Poderes e motores existentes | Ampliação para 8 fases fica futura |
| Python 2D | Nove jogos atuais da galeria | Sem inferir projeto ampliado de 20 arquivos/6 mapas/60 personagens |
| Python 3D | Raylib com regiões e relevo | Fixture de relevo de 1,6 km e percurso de 2 km; distinta da cena JavaScript |
| Pro | Nove kits atuais com objetivo real, entrada e reinício | Sem inferir a meta ampliada de 60 arquivos/20 MB |

Nenhuma referência ampliada, curso ou exemplo novo foi criado ou publicado pela LG09. A escolha pelos exemplos atuais substitui os tamanhos ampliados como requisito de encerramento.

## Medidas de software e alcance da memória

As coletas anteriores de 90 s visitaram apenas Vila e Floresta. Medianas de 3,4/2,6 fps e p95 de 500,4/528 ms são do SwiftShader no runner, sem aprovação ou reprovação da régua física. Os contadores3D marcados `judged:false` continuam diagnóstico de software; assertions e tetos não foram relaxados.

O estimador antigo `bytesDeTexturas` da página varre propriedades diretas dos materiais. Os samplers do MaterialDoSolo são injetados por `onBeforeCompile`; quatro texturas com zero bytes nesse estimador não provam consumo nulo.

Tentativas de MemoryInfra:
- A gravação longa perdeu eventos e foi rejeitada.
- O JSON do Perfetto usa IDs internos dos snapshots, diferentes dos GUIDs do pedido CDP.
- Gravações curtas eliminaram a ambiguidade de correlação, mas o teste com textura conhecida de 4 MiB não qualificou a categoria GPU como sensor das texturas. O aumento registrado foi de buffers de transferência, mantidos após excluir a textura.
- Essas tentativas permanecem failure; não há aprovação do orçamento físico de 96 MiB por MemoryInfra.

O inventário vigente lê a cena, os materiais, os uniforms compilados e os alvos de sombras, deduplicando pelos handles de textura do renderer. Ele exige cobertura igual à contagem do renderer e tipos/dimensões válidos. Calcula um limite lógico conservador de quatro componentes por pixel, tamanho do tipo e mipmaps, sem custo do driver. É **estimativa lógica da simulação**, sem certificação de VRAM física. As seis coletas foram feitas no ponto inicial e nos retornos ao mesmo ponto; não medem o pico entre quadros nem cada instante de travessia. A aprovação dos 96 MiB se limita à estimativa lógica nesses pontos. Não altera shaders, WebGL, materiais nem arquivos de produto.

Fontes do método oficial e do limite constatado: [Tracing/CDP](https://chromedevtools.github.io/devtools-protocol/tot/Tracing/), [GPU MemoryInfra](https://chromium.googlesource.com/chromium/src/+/master/docs/memory-infra/probe-gpu.md), [exportador de snapshots Perfetto](https://github.com/google/perfetto/blob/main/src/trace_processor/export_json.cc). A prova do consumo conhecido foi usada para recusar o sensor, não para estimar memória por buffers de transferência.

## Falhas do operador e recuperações

- **46306510922 permanece failure:** os seis casos Python passaram, mas o guard esperava dois. A leitura46307414272 verificou dois títulos × três projetos, zero retry/skip e os artefatos originais; sete casos do guard passaram. Nenhuma suíte pesada foi repetida para corrigir essa contagem.
- **46311453655 permanece failure:** Python 2D20/20 e percurso regional completados; a gravação longa perdeu eventos, e nove kits Pro falharam antes de executar por faltar o Vite isolado canônico. Os três casos Reino Zero/Ultra passaram. Instalar `npm ci --prefix packages/studio-runtime/runtime` permitiu a recuperação dos 12 casos originais em46311940083, mantendo assertions.
- Os metadados originais da galeria usaram `Object.keys` em um array e guardaram índices numéricos. A leitura final extrai e confere os nomes dos títulos realmente executados; a quantidade original estava correta. Não repetir a suíte pesada apenas para corrigir nomes.
- **46312585657 e46313198637 permanecem failure:** calibração do sensor oficial não qualificada. Nenhum resultado dessas tentativas é declarado orçamento de texturas aprovado.
- O leitor final anterior46313856431 foi cancelado antes da qualificação para corrigir a interpretação dos projetos declarados no relatório Playwright. O aceite deve conferir os projetos efetivamente executados por caso.

## Página de staging e preservação

Às 20:30 UTC, a página de equipe `/estudio/medida-mundos` abriu com título e botão, sem iniciar o jogo nesta estação. Fonte6062c44f270d4d55e4e0d5356cf3d3dbb13b80c2. Arquivo real: HTTP 200, 13.741.319 bytes, SHA2568049fdcf02cf78278f664088292ce76dea409e59f5e8a747cc54e47972fab0dc. Isso prova acesso/disponibilidade em staging, não desempenho ou disponibilidade em produção. Página própria fechada; quatro abas originais preservadas, inclusive Pinta.

Toda carga pesada ficou nos runners GitHub. Produção, campanhas, catálogos, dados das contas e distribuição Python ativa não foram alterados. Nenhum dispositivo físico foi medido.

## Recibos

[Inventário/fonte](lg09/recibos/inventario-fonte.json), [contratos](lg09/recibos/contratos.json), [duas coletas emuladas](lg09/recibos/mundo-2km-emulado.json), [Python 3D qualificado](lg09/recibos/python-recebido-qualificado.json), [motores/Jogo D](lg09/recibos/motores-e-jogo-d.json). Recibos finais: [aceite simulado](lg09/recibos/aceite-simulado.json), [cinco voltas/16 regiões](lg09/recibos/mundo-16-regioes.json), [inventário lógico das texturas](lg09/recibos/inventario-texturas-logico.json), [sensor oficial recusado](lg09/recibos/sensor-oficial-rejeitado.json), [Python2D atual](lg09/recibos/python2d-atual.json) e [Reino Zero/Pro atuais](lg09/recibos/reino-e-pro-atuais.json). Capturas e projetos grandes permanecem nos artefatos GitHub; nenhum arquivo de sessão ou credencial é incluído.


## Encerramento

LG09 concluída pela qualificação simulada dos exemplos atuais, conforme escolha da usuária, com limites documentados. Nenhuma promessa física ou meta ampliada é inferida. Ordem revista depois do aceite, por orientação da usuária em 29/11: **integrar e implantar primeiro o que depende só de código**. LG03 e LG10 ficam na fase final, por dependerem de elaboração e construção de conteúdo; Arquipélago por último, quando estiver pronto para integração. A próxima frente é retomar as funcionalidades faltantes do levantamento original pela fila [CT01–CT05](../plans/2026-11-29-retomada-tecnica-do-levantamento.md), começando pelo código existente de apelido e voz. A LG09 não publicou aulas; seus resultados de qualificação permanecem os mesmos.
