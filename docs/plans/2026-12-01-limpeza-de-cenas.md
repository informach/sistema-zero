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
