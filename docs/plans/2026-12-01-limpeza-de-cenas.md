# Limpeza de cenas sem uso — plano de implementação

> Execução nesta sessão com executing-plans. Pedido da usuária: fazer a limpeza, preservando as cenas novas de Meu Jeito. Sem nova rodada de confirmação para o escopo autorizado.

**Goal:** retirar cenas comprovadamente sem vínculo nos manifestos atuais, no catálogo cadastrado, rascunhos e histórico consultado, e promover a versão validada.

**Architecture:** catálogo canônico de cenas e motor/player coerentes, removendo os casos e módulos exclusivos; componentes compartilhados permanecem apenas onde referenciados por cenas mantidas. Os84manifestos de staging984273ef são a referência editorial; nenhuma importação/edição/publicação de curso nos ambientes.

**Tech Stack:** TypeScript, Core, member-shell, Admin, Members, GitHub Actions e controlador Railway.

**Spec:** ../../.audits/architectural-analysis-2026-12-01-cenas-manifestos.md e leituras readonly em .cache/scene-cleanup-20261201.

## Restrições

- Builds, instalações, testes, geração e tipos somente no GitHub. Edição/Git/consultas leves locais.
- Não tocar a aba original do Pinta, WIP compartilhado, campanhas, certificados, Jornada4 ou distribuição Python.
- Base isolada original: main d31741126; integrar a promoção do quarto63db485727 antes do CI final. Não copiar a frente inteira de Famílias para produção. A main fica fixa durante as ondas do quarto.
- Não publicar/importar cursos nem apagar dados dos ambientes. Migração SQL não prevista.
- Preservar copy-vs-original (aula/rascunho ativo na staging) e lives (bloco arquivado), identificados por consulta real.

## Etapas

- [x] Conferir os84manifestos, incluindo Meu Jeito novo:8cenas e24previsões.
- [x] Consultar lesson_blocks (incluindo arquivados), lesson_drafts.document/previous_document, respostas/resultados de learning_attempts e lesson_block_progress e snapshots de course_publication_jobs nos dois ambientes. Nenhuma identidade de aluno lida. Timeout3s por SELECT, conexão readonly.
- [x] Conferir a fonte remota por Git, sem substituir arquivos locais em uso. Checkout compartilhado preservado com54 commits exclusivos e alterações locais. Usar checkout isolado para a integração.
- [x] Registrar o inventário dos84manifestos em usage-policy.json. Na candidata de produção, manter63 arquivos e atualizar apenas os8 do Meu Jeito e a aula2 do Jardim que citavam cenas retiradas;21 manifestos novos e18 outras revisões editoriais continuam somente na staging. Isso evita antecipar conteúdo fora do pedido.
- [x] Remover os29IDs abaixo e3quizzes dos catálogos, mapas,50 ações específicas, motor, perguntas, DTOs/seletores e componentes exclusivos. Excluir somente os testes exclusivos das cenas retiradas. Campos serializados de estados antigos permanecem leitores compatíveis; nenhum export/stub/flag reabre cenas retiradas. Relógio preciso do Farol preservado por ter uso atual.
- [x] Adicionar prova de catálogo:52cenas (50de manifesto+2compatíveis em uso),67previsões, rejeição dos32IDs retirados e aceitação das8cenas novas de Meu Jeito. Quatro consumidores tipados e28 percursos de navegador aprovados em46749554644.
- [x] Qualificar a retirada isolada:46757646284 aprovou os quatro consumidores em tipos,10.120 testes e28 percursos de navegador; falhou somente na formatação de duas listas JSON, corrigidas. Sete provas HTTP de rejeição e igualdade entre conexões e consumidores reais. Leitores de estados anteriores preservados.
- [ ] Qualificar a candidata integrada à produção63db485727 e a correção CORS descoberta no aceite Kids. Em46761450174, quatro tipos aprovados,3.545 testes Core,2.524 Members e1.116 Admin aprovados; Shell3.016 aprovados e uma expectativa antiga de URL, corrigida e repetida com19 testes em46762990532. O preparo/estilo passou. O navegador daquela rodada não começou por resolução do binário Playwright no diretório raiz; repetição exclusiva46762226988 usa o workspace correto e a mesma fonte. Não contar as rodadas como integralmente verdes antes desse resultado.
- [ ] Qualificar testes/tipos dirigidos, CI integral, plano Railway vazio e equivalência na candidata exata. Fazer merge commit com árvore igual à aprovada.
- [ ] Integrar o mesmo código na staging antes da promoção produtiva, preservando a frente concorrente e sem publicar cursos. Depois da conclusão da onda do quarto, executar as ondas canônicas necessárias pelos serviços efetivamente afetados; aguardar saúde e REMOVED dos anteriores. Repetir leituras de preservação e saúde pública.
- [ ] Atualizar plano, auditoria e recibo com números efetivos e limitações.

## Cenas a remover

- `aim`
- `axis-z`
- `camera`
- `camera-3d`
- `circle-collision`
- `contact`
- `cooldown`
- `delta-time`
- `diagonal`
- `enemy-type`
- `entity-state`
- `fill-stroke`
- `frames`
- `group-loop`
- `hold-vs-press`
- `mesh`
- `motion-amount`
- `onion-skin`
- `pick-ray`
- `pixel-vector`
- `pool`
- `published-copy`
- `same-rules-new-skin`
- `shading`
- `sheet-vs-sprite`
- `symmetry`
- `tilemap`
- `two-clocks`
- `unique-names`

Previsões: `jardim-height`, `jardim-memory`, `jardim-view`.

## Arquivos e verificações

Core: src/learning/scene/{actions,catalog,cast,engine,evaluate,index,questions,readout,state,nucleo}.ts e módulos auxiliares atingidos, manifest-quiz.ts. Shell: componentes scene-*, scene-livre e quiz-jardim/prediction-quiz. Admin/Members: seletores e contratos de cenas/ações. Alterações a verificar por referências reais, não pela coincidência de nomes como camera em motores do Studio/Molda.

Qualificação remota na branch operacional ops/scene-pruning-20261201, workflow scene-pruning.yml: Core/Shell/Members/Admin e seus tipos, inventário completo e28 ensaios das cenas mantidas. Os gates oficiais permanecem integrais. Nenhuma exclusão de lint ou teste de cena mantida.

Consulta readonly repetida às22:15UTC:297 cursos em produção e304 na staging; zero referências aos32IDs retirados em aulas ativas/arquivadas, rascunhos/revisões, respostas/resultados e snapshots. Nenhuma escrita, truncagem ou mudança nas cargas/metadados comparados. Recibo local .cache/scene-cleanup-20261201/current-usage-gate.json. Repetir se houver intervalo relevante antes da promoção.


### Cobertura Kids atualizada

Qualificação46768137826 aprovada: tipos Kids, suíte completa1.723 testes/9.659 asserções e estilo integral. A rodada46766961719 tinha1.722 aprovados e uma contagem antiga de conexões: agora o teste exige exatamente13, contando duplicatas entre cenas, e continua verificando todos os controles abertos/fechados e seus motivos acessíveis. Fixtures genéricos de HUD, escolha de valor, slider, indicador de tempo e tamanho de toque usam cenas mantidas. Testes exclusivos das cenas retiradas e o módulo de testes inteiramente aposentado foram removidos. Sem aliases, reabertura dos IDs antigos ou exclusões de gates.

O CI integral anterior46764119675 terminou com os14 demais grupos aprovados; typecheck-2 e E2E Kids falharam pelos fixtures retirados e o agregado ci foi barrado pelo gate de tipos. A nova candidata corrige esses fixtures e precisa passar uma rodada integral nova antes da promoção. A prova CORS de navegador46764390386 passou; o aceite publicado ainda será repetido após o deploy.


### Candidata final e paridade confirmada

PR312 atualizado para9abf2a3f7d7216172616a59ac6e46ff61aed5cf6, árvore323104bd1def09747946774310e678fb52591834. CI integral46769361177 em execução. Plano Railway46769361183 aprovado, zero mudanças e nenhum passo destrutivo.

PR314 integrado à staging em611f1a1d75f00643e2a3804c2755f33b2d3e4e20, preservando a frente concorrente e5017b870. O código e os testes Kids da candidata já estão na staging antes da promoção. Migrations e manifestos dessa staging ficaram inalterados pela integração. A única diferença no conjunto de cenas é o fixture editorial existente:51 manifestos no escopo do teste produtivo e70 na staging; textos/asserções restantes são idênticos. Nenhuma publicação de cursos.


### Última validação integral: ajuste de teste editorial

CI46769361177 concluiu16 grupos especializados e o passo de testes web/serviços com sucesso. O grupo geral falhou em um único teste do Studio: toolboxRestrict ainda esperava zero objetivos do projeto no Meu Jeito antigo. Os oito manifestos novos contêm objetivos válidos; eles não serão revertidos. A staging25ddf8361 já tem a prova correta: quatro aulas de Estúdio com os blocos exigidos disponíveis na paleta e quatro aulas de Pinta sem objetivos de Estúdio. A correção está sendo qualificada no GitHub antes de uma nova rodada integral; não há promoção desta candidata vermelha.

O preparo de mídia terminou após downloads lentos do mirror Ubuntu EC2: um pacote de13,6MB levou212s entre registros. O diagnóstico auxiliar46775502593 foi encerrado quando o CI principal avançou. Nenhum timeout/gate foi relaxado, e nenhum processo pesado rodou localmente.


### Correção do teste do Studio qualificada

Workflow46778584607 aprovado:1.363 testes Blockly em114 arquivos,41.417 asserções, tipagem e estilo do Studio. A correção existente na staging foi copiada byte a byte; os oito manifestos Meu Jeito usados pela prova são idênticos nos dois ramos. Commit96f5fc5d331c565892c08e39ff2ff070d85d78b0 altera somente toolboxRestrict.test.ts, sem mudança de runtime ou conteúdo. CI integral46779384119 e plano46779383942 iniciados na árvore4aa4916dfafff4a67dbd74a7e30ca84b59c6fae4.

A staging25ddf8361 já contém todo o runtime da base9abf2a3f7 e o arquivo corrigido do Studio; também conserva as asserções extras e a limpeza de helpers da outra frente. A paridade será conferida pelo ancestral de runtime e pelo blob exato desse único teste adicional, sem adiantar um merge vazio durante a janela de CD concorrente. O merge de metadados/documentação pode acompanhar o encerramento após a janela. Nenhuma funcionalidade produtiva fica ausente da staging.


### Estado atual: fontes e derivados sincronizados; qualificação pendente

A prova dirigida46783709059 confirmou25 falhas de autoria: os manifestos novos ainda conviviam com o gerador e roteiros antigos. O CI46779384119 foi encerrado sem promoção após esse diagnóstico. A prova complementar46780058842 aprovou a suíte completa do Studio e parou nas convenções dos manifestos; o trecho SQL não chegou a executar.

Sincronizados101 arquivos da staging6bc2e4312: fontes, roteiros, vozes e derivados dos dois cursos existentes Meu Jeito e Jardim, suas dependências de autoria e o teste editorial do Studio. Retirados os geradores/dados antigos substituídos. O corpus continua com63 manifestos,51 no escopo da QA: dez manifestos atualizados (oito Meu Jeito e as duas aulas do Jardim), sem incorporar os21 manifestos adicionais da staging. O validador conserva51 no inventário e a prova genérica não importa os cinco Poderes ainda ausentes de produção; as asserções aplicáveis foram preservadas. A regra Pinta permite confirmação posterior somente pela entrega atualizada do mesmo workspace na mesma aula.

Qualificação abrangente46786756384 no GitHub: manifestos, falas, roteiros, toda a autoria, estilo integral, Core, Blockly e tipagem do Studio. Nenhuma importação/publicação de curso ou escrita em dados reais. Depois de aprovada: nova candidata e CI oficial integral, paridade de código, promoção canônica, preservação das casas e aceite real dos modelos no navegador com cache normal.


### Autoria qualificada e integrada à staging

Qualificação46788204728 aprovada integralmente:1.022 testes de autoria/136.167 asserções,3.545 testes Core/201.762 asserções,1.369 Blockly/41.505 asserções e tipagem do Studio;51 manifestos válidos, zero avisos,305 clipes em63 aulas, zero erros de roteiro, falas conferidas e estilo integral. Os188 arquivos incluem as dependências e recursos necessários à geração nova. Dois snapshots de projeto foram apenas formatados, com JSON idêntico à staging; nenhuma exclusão de formatação foi adicionada.

A prévia independente do Jardim, seu quiz, arte gerada, exportação e comandos antigos foram retirados: oito arquivos e o teste exclusivo da prévia, preservando as verificações das duas missões atuais. Essa retirada passou na staging em46787666381:1.232 testes/311.790 asserções, manifestos, falas, roteiros e estilo. PR315 integrado em77c270ea931fbb7b57e5b4e8d7970e4accb50435; a integração local limpa está no worktree sistema-zero-staging-parity. Frentes concorrentes preservadas.

Conferidas as188 fontes contra essa staging: apenas o inventário51/70, cinco cursos ausentes de produção na prova genérica e a formatação dos dois snapshots diferem. Os dados e o código funcional são os mesmos. Faltam o novo CI canônico17/17 e plano vazio, promoção em ondas pelo controlador, prova readonly das casas/uso e aceites publicados. Nenhum curso importado, editado ou publicado; nenhum teste pesado local.


### CI canônico: inventário derivado de repertório

A candidata7af52355d iniciou CI46788949647; plano46788949662 aprovado e vazio. O grupo Arquipélago encontrou uma diferença no inventário derivado docs/desafios-do-jogo/repertorio-local.json: a lista de blocos da fonte Meu Jeito ainda era a anterior. A geração está sendo repetida no GitHub em46789418710, com recusa de qualquer mudança fora dessa única fonte; o job canônico completo do Arquipélago foi preservado. Contratos/API e bancos passaram após a regeneração; as verificações restantes continuam. Os demais grupos do CI oficial seguem para detectar outras pendências antes da candidata seguinte. Sem enfraquecer asserções nem alterar desafios/cursos publicados.


### Repertório derivado corrigido e qualificado

Prova46789418710 aprovada com o job canônico completo do Arquipélago:274 testes de contratos,318 API,72 banco e2.206 cliente; tipos/build e navegador reais aprovados, incluindo IndexedDB, conflito, duas abas, física pausada e construção com confirmar/cancelar/desfazer. O inventário foi regenerado no GitHub: somente a fonte Meu Jeito muda (11 linhas acrescentadas/9 retiradas),128 atividades preservadas e relatório Markdown idêntico. SHA-256 do JSON: dab6c455d546ee373ead28f2fce9aa1b5d261a1e19f8c6c63a67a31c4ce55df6. A fonte correspondente já é idêntica na staging.

O CI46788949647 da candidata anterior mantém a falha desse inventário; os quatro grupos de tipos, Python, Windows, macOS, WebKit, Firefox e imagem Members já passaram. A correção exige nova rodada integral na fonte atualizada. Uma prova independente do grupo geral com todos os passos canônicos também foi iniciada, sem autoridade de publicação; ela não substitui o CI oficial. Nenhum teste/gate enfraquecido ou processo pesado local; nenhuma publicação de curso.


### Banco real: correção do isolamento dos fixtures

O CI46790493784 aprovou16 grupos, todas as suítes web/serviços e Studio, autoria e verificações anteriores ao banco. O grupo geral falhou nos testes DB Members; a prova antecipada46790287667 reproduziu duas causas: reutilização de kids_journey_ci por três suítes (a conexão anterior ainda aparecia no servidor) e um fixture de restauração com sort_order3 já ocupado pelo bloco Molda.

Correção em qualificação no GitHub: cada uma das três suítes deriva um banco próprio do URL descartável validado; entradas explícitas inválidas continuam falhando e a proteção contra clientes conectados permanece intacta. A restauração usa a posição livre5 e a mesma unicidade parcial dos blocos ativos, já corrigida na staging. Nenhuma asserção, timeout ou trava de segurança removida, nenhuma mudança de runtime e nenhum banco real de usuário acessado. A sequência canônica completa de banco, inclusive Pensa, comercial, Helpdesk, Marketing e Auth, será conferida antes da próxima candidata. A primeira prova parou somente numa formatação de linha, já corrigida; não executou SQL.


A prova46798344203 passou os casos corrigidos de Jornada, recusa de cliente conectado e restauração por account_id. Ela parou em10 hooks de outras suítes porque o operador isolado não tinha incluído os três bancos de apoio criados antes no CI canônico. O operador foi corrigido para executar toda a seção canônica SQL, desde Fiscal, com todas as criações de bancos e pré-requisitos. Nova prova46799385324; a fonte dos quatro fixtures permanece940377193214108c23fa41eaa375d84e2e3d8a20, com estilo/tipos aprovados. Nenhum ajuste no workflow oficial.


### Fixtures qualificados em banco real

Prova46799385324, na fonte940377193214108c23fa41eaa375d84e2e3d8a20: estilo/tipos dos quatro fixtures e a suíte completa de banco Members passaram; Fiscal, Payments, Messaging e entregas Python também passaram. Três suítes usam bancos descartáveis próprios e preservam a recusa de clientes conectados. O fixture de restauração ocupa a posição livre5 e exige a unicidade real dos blocos ativos. Nenhuma asserção, timeout ou proteção removida; nenhuma mudança de runtime ou escrita em dados reais.

A prova isolada parou depois na abertura do Pensa, porque precisava do Chromium exato daquele pacote; sua tipagem passou. O operador terá esse preparo e repetirá toda a seção SQL restante. Isso não altera o workflow oficial. A candidata anterior99042dafc passou os16 grupos especializados e todas as suítes gerais anteriores ao banco. Somente os quatro fixtures e os recibos/planos mudam agora; será exigido CI oficial integral novo e plano vazio na fonte final, antes do merge e controlador de produção.
