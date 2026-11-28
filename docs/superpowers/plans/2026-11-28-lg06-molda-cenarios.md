# LG06 — Molda Cenários para alunos com acesso ao Molda

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Execução nesta sessão principal, sem delegação.

**Goal:** liberar a oficina nova para todo aluno que já tem acesso ao Molda, com continuidade comprovada em JavaScript e Python e recursos do Arquipélago Vagalume exclusivos da equipe.

**Architecture:** usar o domínio, documento v2, compilador e armazenamento existentes. A mesma cena compilada atende o SDK Three/JavaScript e o auxiliar oficial `cenario.py`/Raylib 3D. Members continua sendo a autoridade de acesso, propriedade, faixa, licença e publicação; BFFs preservam a sessão e não concedem permissões por parâmetros do cliente. Uma distribuição Python ativa e qualificada deve alinhar Worker, catálogo Members e aplicativos.

**Tech Stack:** Bun 1.3.11 nos runners, TypeScript, Python/Pyodide/Raylib, Three, Playwright/Chrome, Railway e Cloudflare/R2.

**Spec:** [plano gradual](../../plans/2026-11-23-plano-de-liberacao-gradual.md), regras da reforma em [plano-claude.md](../../plans/2026-11-16-cenarios-reforma/plano-claude.md), orientação da responsável em 28/11/2026: abrir para qualquer aluno que tenha acesso ao Molda; restringir a parte do Arquipélago Vagalume à equipe; completar o necessário para JavaScript e Python.

## Restrições globais

- **Nenhum processo pesado local:** builds, instalação de dependências, suítes, typecheck, Docker, geração de pacotes, recaptura e benchmarks exclusivamente no GitHub Actions. Local: edição, Git, consultas leves, transferência de artefatos e aceite leve nas interfaces publicadas.
- Preservar LG05 em produção (`998851970b1da4ad707528a0fa8d759ca6667a0a`), gravador único 8/nativo 9 e os 121 arquivos das campanhas de `5400ea1d1`.
- Não substituir a staging por uma fonte antiga nem incorporar trabalho concorrente ainda em edição. Candidata isolada `release/lg06-cenarios-20261128`, inicialmente em main.
- Manter compra pelo responsável, produto Molda e faixas da Jornada. Quem não tem acesso ao Molda continua sem Cenários. Acesso ao Molda não concede automaticamente outros produtos ou cursos.
- A orientação nova substitui o piloto por lista: o destino é `CENARIOS_MODO=aberto`, com conferência do produto e da Jornada pelo servidor. Não escolher crianças nem criar `CENARIOS_LISTA`.
- Regiões conserva controle independente, mas sua ativação passa a integrar a conclusão funcional desta etapa após qualificar todos os leitores JavaScript/Python. Prévia isolada e estreia do Arquipélago V2 continuam etapas próprias.
- Acervo restrito, espaço da equipe, campos `arquipelago.*` e publicação no Arquipélago: somente equipe na própria conta, sem suporte e sem perfil infantil.
- Um caminho de autoria/salvamento novo. Arquivos e projetos existentes devem abrir com seus dados preservados; releases anteriores não são novas opções de autoria e continuam disponíveis somente na medida necessária à compatibilidade dos projetos.
- Não publicar posts de QA, enviar mensagens, alterar cursos ou conceder progresso. Dados de QA próprios terão nomes/IDs, backups e limpeza identificados.
- Tetos atuais continuam; testes pequenos não qualificam notebook/GPU integrada nem mundos de 2 km. Não anunciar equivalência visual de shaders entre engines.

## Estado inicial conferido

Leitura readonly de 28/11/2026, 22:00 UTC, por SSH com projeto/ambiente/serviço e nonce conferidos:

| Ambiente | Members | Cenários | Regiões | Python ativo |
| --- | --- | --- | --- | --- |
| Produção | `998851970` | variável ausente, efetivamente desligado | ausente/desligado | `2026-10-25-integrated-games-2`, sem os recursos Molda |
| Staging | `766777e8c` | `aberto` | `true` | `2026-11-23-pinta-regioes-1`, com cenas, regiões e relevo |

Produção: nove serviços saudáveis, uma implantação ativa por serviço, nenhuma operação pendente. Nenhuma variável ou implantação LG06 alterada neste levantamento.

O recibo histórico `docs/plans/evidencias/2026-11-23-python-versao-unica/qualificacao.json` tem `activationQualified:false`: faltam os 95 recibos visuais e `pygame-block-coverage --check`. Não considerar a presença em staging como qualificação completa.

As entradas Python, os exportadores Pinta e os contratos Core relevantes são idênticos entre a fonte da imagem Linux qualificada `05ec5d86292bbd9389929bda00aa36606a903beb` e main atual. Reaproveitar esse artefato GitHub quando suas identidades e hashes forem conferidos; não compilar outra cópia local.

## Tarefa 1 — fixar fonte, configuração e matriz

**Files:** este plano; plano gradual; recibos privados em `.cache/lg06/`.

**Interfaces:** `podeUsarCenarios(AberturaDosCenarios, Ator)`, `CenariosService.acesso(Ator)`, `criarConferenciaDoMolda`.

- [x] Registrar fonte e saúde atuais, configurações efetivamente carregadas e catálogos Python dos dois ambientes.
- [x] Criar cópia isolada a partir de main sem modificar os arquivos de outras sessões.
- [x] Conferir as recusas existentes de produto/Jornada, suporte, irmãos e conta alheia; provas de acesso/publicações passaram no job scenarios de 46195427017, fonte funcional 998851970.
- [x] Fixar a matriz: canais públicos de preview/export JS; cena completa no Three; importação e execução Python Classic/Pro, preservando módulos autorais; famílias Pinta/Pygame/Pygame Zero/Raylib e contratos portáteis existentes. CI integrado ainda precisa concluir.

## Tarefa 2 — qualificar e completar os percursos dos cenários

**Files:** `packages/molda-cenarios/src/studio-library.ts`; `packages/studio/src/core/scene3d/`; `packages/studio/src/runtime/python/raylib/`; `packages/member-shell/src/components/creator/cenarios-client.tsx`; provas existentes de cenas, exportação e acesso.

**Interfaces:** `prepararCenarioParaStudio` → `prepararImportacaoDeCena3D` → store atômico → SDK Three ou `cenario.py`.

- [x] Rodar no GitHub os contratos de acesso e preservação, exportadores e cenários completos: job scenarios 141135421918 aprovado; prova adicional real com textura em andamento.
- [x] Provar em navegador real: workflow 46198163802 aprovado, uma cena compilada pelos caminhos reais com PNG de biblioteca, água, relevo, caminhos, colisões, dados autorais e regiões; três ciclos JS, execução Python Classic/Pro e liberação de texturas. Os dois TODOs antigos agora apontam para essas provas reais.
- [ ] Completar na autoridade existente qualquer funcionalidade essencial que falhe, com reprodução e prova correspondente no GitHub.
- [ ] Provar criar → editar → salvar na conta → fechar → reabrir em contexto sem armazenamento local → usar no Estúdio → executar → exportar; publicação/atualização no Mural nos caminhos suportados, sem criar posts remotos de QA.
- [x] Provar que aluno comum não vê nem usa acervo/campos/publicação do Arquipélago, incluindo chamadas diretas ao servidor. Equipe mantém as operações permitidas: contratos unitários e de integração aprovados no GitHub.

## Tarefa 3 — concluir a versão única Python

**Files:** procedimentos existentes em `packages/studio-runtime/scripts/promote-python-runtime.ts`; catálogo imutável Members; seletor no `wrangler.jsonc`; recibos e manifests de galeria gerados pelos scripts oficiais.

**Interfaces:** distribuição Linux por SHA → plano de promoção verificado → upload por conteúdo/complete marker → seletor Worker + catálogo/hosts Members + origens/CSP dos aplicativos.

- [x] Conferir identidade e hashes do artefato Linux exato: imagem 46129084968, distribuição `6c99885a…`, manifesto `cd2b4493…`; entradas runtime idênticas a main. Nenhuma reconstrução local.
- [x] Qualificar no GitHub as famílias Python afetadas, 95 recibos visuais, cobertura dos blocos e cena completa JS/Python; fontes e limitações discriminadas abaixo.
- [x] Gerar os recibos e metadados pelo procedimento oficial no runner e incorporar à candidata: 95 recibos + três manifests, job gallery 141135738135 aprovado; integridade dos 98 blobs conferida.
- [x] Preparar promoção de staging e produção com baselines observados em 28/11, 22:34 UTC; workflow 46197668114 aprovado. Uma release nova ativa e os manifestos anteriores preservados. Preparação não significa ativação.
- [ ] Conferir upload completo por hashes, seletores, catálogo, fontes e perfis; testar falhas, cancelamento, nomes autorais e preservação de projetos existentes.
- [ ] Revalidar cursos protegidos e Pinta novo, pois a distribuição e os leitores são compartilhados.

## Tarefa 4 — integrar configuração e qualificar a candidata

**Files:** `.railway/variables.ts`; preservação de `CENARIOS_MODO` e `CENARIOS_REGIOES` para Members em produção; catálogo/hosts Python conforme o plano verificado; documentação.

**Interfaces:** modo `aberto` e regiões somente após leitores qualificados, sem lista ou permissões fornecidas pelo cliente.

- [x] Registrar e criar os dois nomes necessários em produção pelo mecanismo oficial, `skipDeploys:true`: `CENARIOS_MODO=desligado`, `CENARIOS_REGIOES=false`. Só serão abertos após os leitores qualificados.
- [x] Atualizar a definição declarativa para preservar esses nomes. Nenhuma mudança de origem, toggle nativo, volume, cota ou domínio.
- [ ] CI completo, plano Railway, gerados e provas relevantes no GitHub, vinculados ao SHA exato da candidata.
- [ ] Integrar na staging atual sem sobrescrever outras frentes; acompanhar uma onda canônica e realizar aceite leve nas interfaces publicadas.

## Tarefa 5 — promover e confirmar produção

**Files:** recibos operacionais; este plano; plano gradual; relatório de QA LG06.

**Interfaces:** merge commit aprovado → workflow `deploy-production.yml`, SHA completo/CSV explícito, Members/Auth juntos e barreira canônica.

- [ ] Conferir main atual, campanhas preservadas, baseline Python/Worker, todos os toggles nativos desligados e ausência de onda concorrente.
- [ ] Promover os leitores/runtime/Python alinhados antes de habilitar as ferramentas que dependem deles. Transferir Worker pré-compilado no GitHub com bundling local desabilitado quando necessário.
- [ ] Executar uma única onda canônica por fonte, preservando ACKs e sem repetir POST de resultado desconhecido.
- [ ] Confirmar fonte, saúde, retirada de predecessores, catálogo/hosts/origens, modo aberto para alunos elegíveis e restrições da equipe.
- [ ] Limpar somente os dados próprios de QA após backup, registrar conclusão e atualizar o quadro geral. Não marcar LG06 concluído com Python ou um destino prometido ainda pendente.

## Próxima ação

Integrar os catálogos e controles na staging atual, conferir CI/plano e promover pelo CD canônico. Não há lista piloto pendente.

## Qualificação — 28/11/2026

- Fonte funcional inicial: main `998851970`; runtime Linux fixado, sem build local.
- Workflow [46195427017](https://github.com/informach/sistema-zero/actions/runs/46195427017): contratos de cenários e famílias Pygame/Pygame Zero/Pinta regional aprovados; 95 recibos e cobertura dos blocos aprovados. As falhas iniciais foram investigadas.
- Publicação JS: [46197154019](https://github.com/informach/sistema-zero/actions/runs/46197154019), job Pinta 2D, 32/32 testes aprovados. O probe precisava habilitar o endpoint real de publicação.
- Raylib: [46197517518](https://github.com/informach/sistema-zero/actions/runs/46197517518), 28/28 testes aprovados, zero ignorados/flaky, com contraprovas de forma, posição, cor e dimensões. O comparador nativo original confirmou os seis casos no limiar preexistente de 0,5%/48; nenhuma referência PNG alterada. O E2E foi alinhado à regra existente e o carregamento JSON corrigido.
- Planos e catálogos: [46197668114](https://github.com/informach/sistema-zero/actions/runs/46197668114), gerador canônico e testes de todos os catálogos aprovados. Staging: política `293ffdef…`, Worker `791b5c53…`; produção: política `1d2224e2…`, Worker `c961f52c…`. Release `2026-11-28-cenarios-1`, manifesto `cd2b4493…`, uma ativa em cada ambiente.
- Conta em staging: cena própria editada, guardada na revisão 1 e reaberta em contexto sem armazenamento local, com documento idêntico; backup e IDs privados em `.cache/lg06/private-acceptance`. Limpeza própria ainda pendente.
- Cena completa: [46198163802](https://github.com/informach/sistema-zero/actions/runs/46198163802), fonte de prova `6f266590a`, entradas funcionais do runtime `998851970`. JS: textura de biblioteca real, 14 chamadas de desenho, sete árvores de colisão e três ciclos com memória estável após descarte. Python: 2/2, Classic e Pro, conteúdo do importador real, módulo autoral preservado, percurso Oeste/Centro/Leste/Oeste e texturas liberadas. A prova não qualifica desempenho em aparelhos físicos.
- Produção: serviços saudáveis e sem onda pendente; Cenários continua fechado. Foram criados somente os dois controles em estado desligado, sem deploy.
