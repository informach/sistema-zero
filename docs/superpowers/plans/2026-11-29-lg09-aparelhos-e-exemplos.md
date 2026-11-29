# LG09 — preparação remota e homologação de aparelhos

> Execução pela sessão principal com a skill executing-plans, sem delegação. Escopo autorizado: adiantar a preparação e os testes no GitHub, deixando a conferência física pendente.

**Objetivo:** preparar referências reproduzíveis e o roteiro para decidir em quais aparelhos os jogos grandes podem ser oferecidos.

**Arquitetura:** reutilizar os testes canônicos dos motores, os geradores do mundo de 2 km, o leitor Python e a página existente /estudio/medida-mundos. As operações desta etapa não publicam aplicativos, catálogo, exemplos ou conteúdo. Produto e fixtures partem da fonte de produção f45209fca800525e6e819ce1102ead68dc14278d; operadores ficam em branch própria.

**Tecnologias:** Bun1.3.11, Playwright, Chromium/SwiftShader e Python nos runners GitHub.

**Especificação:** [quadro gradual](../../plans/2026-11-23-plano-de-liberacao-gradual.md), [auditoria dos tetos](../../plans/2026-11-23-auditoria-dos-tetos-proposta.md), [mundos de2km](../../plans/2026-11-23-mundos-de-2km.md). A proibição posterior de processos pesados locais substitui as receitas locais antigas desses documentos.

## Restrições

- Instalações, builds, geradores, suítes, sessões longas e medições: somente GitHub Actions. Local: Git, edição, metadados e downloads de recibos. Não executar a página de medida nesta estação.
- Nenhum deploy, rollback, alteração de flag, catálogo, curso, progresso ou projeto de conta. Preservar campanhas, LG06/LG07 e trabalho concorrente. Não tocar as abas originais do Pinta.
- GPU emulada e CPU limitada são diagnóstico de regressão, nunca homologação de notebook/tablet. Registrar fonte, navegador, renderer, viewport e duração.
- Conservar tetos, assertions e quantidade de voltas dos testes existentes. Ausência de fixture ou teste pulado não qualifica o percurso.
- Não criar uma segunda página/executor/distribuição Python. As medições físicas usarão o caminho existente e a distribuição ativa; diferenças de tamanho ou de cobertura ficam explícitas.

## Tarefa1 — inventário e fonte

**Arquivos:** este plano; docs/qa/2026-11-29-lg09-aparelhos-e-exemplos.md; manifests existentes bigExamples, mundo2kmArquivo e world-measurement-file.

- [x] Conferir main de produção f45209fca e localizar testes, geradores e medição existentes.
- [ ] Registrar tamanhos reais das referências disponíveis e diferenças das metas da auditoria.
- [ ] Fixar fonte no operador e provar que packages/ não mudou em relação à produção.

## Tarefa2 — testes existentes dos motores e aventura2D

**Interface:** workflow studio-engines.yml, ref main fixada por recibo; testes existentes inalterados.

- [ ] Disparar uma única execução após conferir que não há execução ativa dessa receita.
- [ ] Conferir geração real do cenário/oficina, importação no Estúdio, ciclos de GPU, carga/descarte de regiões e eventos.
- [ ] Conferir o jogoD, incluindo sessão de600000ms, estado após reabrir e destino quebrado.
- [ ] Baixar os artefatos e registrar resultados/renderer sem transferir promessa de FPS para hardware físico.

## Tarefa3 — contratos e mundo2km nos runners

**Arquivos novos de operação:** .github/workflows/lg09-readiness.yml; scripts/qa/lg09/request.json; scripts/qa/lg09/inventory.mjs; scripts/qa/lg09/prepare-worlds.sh.

- [ ] No workflow exclusivo da branch ops/lg09-readiness-20261129, conferir equivalência de todos os arquivos de produto com f45209fca.
- [ ] Executar contratos existentes: bigExamples, mundoGrande, scene3dCampo, compartilhamento dos cenários, relevo/campo/regiões Python e rota de medição do member-shell.
- [ ] Gerar o mundo2km pela oficina e pelo importador existentes, sem publicar o resultado.
- [ ] Rodar grande-gpu.spec.ts sob Xvfb/SwiftShader com MUNDO_GPU_EMULADA=1 e duração90s nos dois perfis. Essa opção apenas permite conferir a coleta; os próprios relatórios preservam renderer e o veredito físico permanece pendente.
- [ ] Guardar medidas, screenshots e projetos como artefatos de QA no GitHub, com fonte e limites explícitos.

## Tarefa4 — leitor Python3D real

**Interfaces:** build-python-runtime.ts e playwright.python-regions.config.ts; casos existentes de regiões e relevo no Raylib.

- [ ] Preparar a distribuição em cache do runner pela receita canônica, sem promover nem substituir a ativa.
- [ ] Executar os casos reais de regiões e relevo; registrar que o cenário do ensaio Raylib tem1,6km e o percurso anda2km, sem chamá-lo de mundo2km idêntico ao JavaScript.
- [ ] Guardar resultados e identificar separadamente contrato unitário e execução no navegador.

## Tarefa5 — pacote para aparelhos físicos

**Arquivos:** docs/qa/2026-11-29-lg09-aparelhos-e-exemplos.md; docs/qa/lg09/roteiro-aparelhos.md.

- [ ] Documentar como a equipe entra em /estudio/medida-mundos, identifica o aparelho, inicia, interrompe e baixa o JSON. Não iniciar o teste nesta estação.
- [ ] Incluir tabela de aparelhos, energia, navegador, resolução/DPR, renderer, fonte, rede/cache e evidência; cada resultado físico começa como não executado.
- [ ] Incluir percurso manual: abrir, editar, salvar, reabrir em outro aparelho, executar/Parar/recomeçar, toque/teclado e preservar progresso. Publicação/Mural somente em ambiente de QA e com autorização própria para conteúdo.
- [ ] Conservar metas da auditoria: notebook8GB/GPU integrada,2D mediana55fps/p95≤25ms;3D mediana30fps/p95≤45ms;tablet2D50fps/3D24fps. Telefone é conferência de abrir/jogar/salvar e não segura o lote. Aparelhos e medidas continuam pendentes.

## Tarefa6 — registro final desta preparação

- [ ] Conferir conclusões completas, número de testes realmente executados, skips e artefatos. Corrigir causas comprovadas no operador sem alterar os critérios do produto.
- [ ] Atualizar quadro gradual e QA, distinguindo preparação remota, lacunas de referências e homologação física.
- [ ] Encerrar somente a preparação autorizada; LG09 integral só conclui com aparelhos físicos e todas as referências escolhidas qualificadas.
