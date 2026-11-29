# LG09 — preparação remota e homologação de aparelhos

## Critério vigente — aceite remoto e simulado

Atualizado por orientação da usuária em 2026-11-29T21:15:29.321Z. A LG09 poderá ser encerrada com testes remotos/simulados dos **exemplos atuais**, registrando seus limites. Aparelhos físicos e os tamanhos ampliados da auditoria deixam de ser bloqueios desta etapa e passam a avaliações futuras. Nenhum resultado será apresentado como homologação de notebook/tablet ou garantia de FPS nesses aparelhos.

Critérios restantes para o encerramento simulado: confirmar cobertura das16regiões do mundo existente, observar a memória pelo MemoryInfra oficial do Chromium (sem aprovar zeros do contador parcial), preservar os contratos/estabilidade já qualificados e publicar o relatório com fontes/recibos. Nenhuma mudança de produção ou de tetos é necessária para este aceite.

- [ ] Percorrer todas as16regiões por carga real, repetir a rota e conferir estabilidade dos recursos.
- [ ] Coletar dumps oficiais do processo GPU e qualificar a memória observada no runner, sem confundi-la com VRAM de aparelho real.
- [ ] Consolidar a bateria dos exemplos atuais e encerrar LG09 com escopo simulado explícito.

A preparação de aparelhos registrada abaixo é histórica e permanece como material de uso futuro. O critério físico anterior foi substituído pela decisão acima.


**Preparação remota entregue — 2026-11-29T21:00:57.491Z; LG09 integral em aberto.**

Bateria remota e roteiro entregues na fonte de produção `f45209fca800525e6e819ce1102ead68dc14278d`: 77 contratos, 14 casos dos motores, 7 do jogo D, duas coletas do mundo de 2 km e seis execuções Python aprovados; o guard dos recibos passou 7 casos. A sessão 2D durou 601281 ms, com 55 voltas e 770 passagens. Toda carga pesada executada no GitHub. Página e arquivo de medição de staging conferidos sem iniciar o jogo nesta estação. A LG09 integral continua aberta: aparelhos físicos, cobertura das 16 regiões, diagnóstico completo de memória de texturas e qualificação das metas ampliadas da auditoria. Nenhum novo deploy, catálogo ou conteúdo foi publicado.

> Execução pela sessão principal com a skill executing-plans, sem delegação. Escopo autorizado: adiantar a preparação e os testes no GitHub, deixando a conferência física pendente.

**Objetivo:** preparar referências reproduzíveis e o roteiro para decidir em quais aparelhos os jogos grandes podem ser oferecidos.

**Arquitetura:** reutilizar os testes canônicos dos motores, os geradores do mundo de 2 km, o leitor Python e a página existente /estudio/medida-mundos. As operações desta etapa não publicam aplicativos, catálogo, exemplos ou conteúdo. Produto e fixtures partem da fonte de produção f45209fca800525e6e819ce1102ead68dc14278d; operadores ficam em branch própria.

**Tecnologias:** Bun 1.3.11, Playwright, Chromium/SwiftShader e Python nos runners GitHub.

**Especificação:** [quadro gradual](../../plans/2026-11-23-plano-de-liberacao-gradual.md), [auditoria dos tetos](../../plans/2026-11-23-auditoria-dos-tetos-proposta.md), [mundos de 2km](../../plans/2026-11-23-mundos-de-2km.md). A proibição posterior de processos pesados locais substitui as receitas locais antigas desses documentos.

## Restrições

- Instalações, builds, geradores, suítes, sessões longas e medições: somente GitHub Actions. Local: Git, edição, metadados e downloads de recibos. Não executar a página de medida nesta estação.
- Nenhum deploy, rollback, alteração de flag, catálogo, curso, progresso ou projeto de conta. Preservar campanhas, LG06/LG07 e trabalho concorrente. Não tocar as abas originais do Pinta.
- GPU emulada e CPU limitada são diagnóstico de regressão, nunca homologação de notebook/tablet. Registrar fonte, navegador, renderer, viewport e duração.
- Conservar tetos, assertions e quantidade de voltas dos testes existentes. Ausência de fixture ou teste pulado não qualifica o percurso.
- Não criar uma segunda página/executor/distribuição Python. As medições físicas usarão o caminho existente e a distribuição ativa; diferenças de tamanho ou de cobertura ficam explícitas.

## Tarefa1 — inventário e fonte

**Arquivos:** este plano; docs/qa/2026-11-29-lg09-aparelhos-e-exemplos.md; manifests existentes bigExamples, mundo2kmArquivo e world-measurement-file.

- [x] Conferir main de produção f45209fca e localizar testes, geradores e medição existentes.
- [x] Registrar tamanhos reais das referências disponíveis e diferenças das metas da auditoria.
- [x] Fixar fonte no operador e provar que packages/ não mudou em relação à produção.

## Tarefa2 — testes existentes dos motores e aventura2D

**Interface:** workflow studio-engines.yml, ref main fixada por recibo; testes existentes inalterados.

- [x] Disparar uma única execução após conferir que não há execução ativa dessa receita.
- [x] Conferir geração real do cenário/oficina, importação no Estúdio, ciclos de GPU, carga/descarte de regiões e eventos.
- [x] Conferir o jogo D, incluindo sessão de 600000 ms, estado após reabrir e destino quebrado.
- [x] Baixar os artefatos e registrar resultados/renderer sem transferir promessa de FPS para hardware físico.

## Tarefa3 — contratos e mundo de 2 km nos runners

**Arquivos novos de operação:** .github/workflows/lg09-readiness.yml; scripts/qa/lg09/request.json; scripts/qa/lg09/inventory.mjs; scripts/qa/lg09/prepare-worlds.sh.

- [x] No workflow exclusivo da branch ops/lg09-readiness-20261129, conferir equivalência de todos os arquivos de produto com f45209fca.
- [x] Executar contratos existentes: bigExamples, mundoGrande, scene3dCampo, compartilhamento dos cenários, relevo/campo/regiões Python e rota de medição do member-shell.
- [x] Gerar o mundo de 2 km pela oficina e pelo importador existentes, sem publicar o resultado.
- [x] Rodar grande-gpu.spec.ts sob Xvfb/SwiftShader com MUNDO_GPU_EMULADA=1 e duração90s nos dois perfis. Essa opção apenas permite conferir a coleta; os próprios relatórios preservam renderer e o veredito físico permanece pendente.
- [x] Guardar medidas, screenshots e projetos como artefatos de QA no GitHub, com fonte e limites explícitos.

## Tarefa4 — leitor Python 3D real

**Interfaces:** build-python-runtime.ts e playwright.python-regions.config.ts; casos existentes de regiões e relevo no Raylib.

- [x] Preparar a distribuição em cache do runner pela receita canônica, sem promover nem substituir a ativa.
- [x] Executar os casos reais de regiões e relevo; registrar que o cenário do ensaio Raylib tem1,6km e o percurso anda2km, sem chamá-lo de mundo de 2 km idêntico ao JavaScript.
- [x] Guardar resultados e identificar separadamente contrato unitário e execução no navegador.

## Tarefa5 — pacote para aparelhos físicos

**Arquivos:** docs/qa/2026-11-29-lg09-aparelhos-e-exemplos.md; docs/qa/lg09/roteiro-aparelhos.md.

- [x] Documentar como a equipe entra em /estudio/medida-mundos, identifica o aparelho, inicia, interrompe e baixa o JSON. Não iniciar o teste nesta estação.
- [x] Incluir tabela de aparelhos, energia, navegador, resolução/DPR, renderer, fonte, rede/cache e evidência; cada resultado físico começa como não executado.
- [x] Incluir percurso manual: abrir, editar, salvar, reabrir em outro aparelho, executar/Parar/recomeçar, toque/teclado e preservar progresso. Publicação/Mural somente em ambiente de QA e com autorização própria para conteúdo.
- [x] Conservar metas da auditoria: notebook 8 GB/GPU integrada, 2D mediana55 fps/p95≤25 ms;3D mediana30 fps/p95≤45 ms;tablet2D50 fps/3D24 fps. Telefone é conferência de abrir/jogar/salvar e não segura o lote. Aparelhos e medidas continuam pendentes.

## Tarefa6 — registro final desta preparação

- [x] Conferir conclusões completas, número de testes realmente executados, skips e artefatos. Corrigir causas comprovadas no operador sem alterar os critérios do produto.
- [x] Atualizar quadro gradual e QA, distinguindo preparação remota, lacunas de referências e homologação física.
- [x] Encerrar somente a preparação autorizada; LG09 integral só conclui com aparelhos físicos e todas as referências escolhidas qualificadas.


## Limitações que permanecem para a LG09 integral

- Nenhum notebook/tablet/celular físico foi medido.
- A coleta2km de 90 s não percorre todas as 16 regiões; ampliar a rota de aceite conforme o aparelho e registrar cobertura real.
- A estimativa bytesDeTexturas omite samplers personalizados do MaterialDoSolo. O orçamento de texturas não fica aprovado por esse número; requer diagnóstico completo.
- Os sete tamanhos-alvo ampliados da auditoria não foram declarados construídos ou homologados. O QA relaciona os exemplos existentes e seus limites; preparar medições não publica novos cursos ou exemplos.
