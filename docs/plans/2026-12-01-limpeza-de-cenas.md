# Limpeza de cenas sem uso — plano de implementação

> Execução nesta sessão com executing-plans. Pedido da usuária: fazer a limpeza, preservando as cenas novas de Meu Jeito. Sem nova rodada de confirmação para o escopo autorizado.

**Goal:** retirar cenas comprovadamente sem vínculo nos manifestos atuais, no catálogo cadastrado, rascunhos e histórico consultado, e promover a versão validada.

**Architecture:** catálogo canônico de cenas e motor/player coerentes, removendo os casos e módulos exclusivos; componentes compartilhados permanecem apenas onde referenciados por cenas mantidas. Os84manifestos de staging984273ef são a referência editorial; nenhuma importação/edição/publicação de curso nos ambientes.

**Tech Stack:** TypeScript, Core, member-shell, Admin, Members, GitHub Actions e controlador Railway.

**Spec:** ../../.audits/architectural-analysis-2026-12-01-cenas-manifestos.md e leituras readonly em .cache/scene-cleanup-20261201.

## Restrições

- Builds, instalações, testes, geração e tipos somente no GitHub. Edição/Git/consultas leves locais.
- Não tocar a aba original do Pinta, WIP compartilhado, campanhas, certificados, Jornada4 ou distribuição Python.
- Base isolada: main d31741126; staging de Famílias não será implantada/substituída.
- Não publicar/importar cursos nem apagar dados dos ambientes. Migração SQL não prevista.
- Preservar copy-vs-original (aula/rascunho ativo na staging) e lives (bloco arquivado), identificados por consulta real.

## Etapas

- [x] Conferir os84manifestos, incluindo Meu Jeito novo:8cenas e24previsões.
- [x] Consultar lesson_blocks (incluindo arquivados), lesson_drafts.document/previous_document, respostas/resultados de learning_attempts e lesson_block_progress e snapshots de course_publication_jobs nos dois ambientes. Nenhuma identidade de aluno lida. Timeout3s por SELECT, conexão readonly.
- [ ] Sincronizar somente os arquivos editoriais remotos limpos de docs/aulas-interativas no workspace compartilhado, preservando hashes dos três arquivos locais alterados. Usar pathspec literal restrito, registrar o arquivo antigo removido e a fonte Git recuperável. Não mesclar a branch local divergente.
- [ ] Integrar a referência dos84manifestos no checkout de trabalho, preservando fontes de certificados, e registrar um inventário de cenas mantidas/removidas com a prova de uso.
- [ ] Remover os29IDs abaixo dos catálogos, mapas, ações específicas, estado, motor, perguntas, DTOs/seletores e componentes exclusivos; retirar os3quizzes jardim sem uso. Atualizar os testes das cenas mantidas e excluir somente casos exclusivos retirados. Não deixar export/stub/flag para cenas removidas.
- [ ] Adicionar prova de catálogo:52cenas (50de manifesto+2compatíveis em uso),67previsões, rejeição dos32IDs retirados e aceitação das cenas novas de Meu Jeito. Provar no GitHub a compilação dos consumidores e o funcionamento dos percursos mantidos.
- [ ] Qualificar testes/tipos dirigidos, CI integral, plano Railway vazio e equivalência na candidata exata. Fazer merge commit com árvore igual à aprovada.
- [ ] Executar ondas canônicas de Gateway, Members/Auth e comunidades, Admin; aguardar saúde e REMOVED dos anteriores. Repetir leituras de preservação e saúde pública.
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

Workflow dirigido novo: .github/workflows/scene-cleanup-qualification.yml. Executar Core/shell/Members/Admin e seus tipos, validação do inventário completo e ensaio de cenas mantidas. Os gates oficiais permanecem integrais. Nenhuma exclusão de lint ou teste de cena mantida.
