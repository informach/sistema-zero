# LG06 — Molda Cenários para alunos com acesso ao Molda

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Execução nesta sessão principal, sem delegação.

**Estado: concluído em produção em 29/11/2026.** Código `7fe1073a8`, uma release Python ativa, Cenários/Regiões abertos aos alunos elegíveis. Aceites de staging e produção aprovados; autoria do Arquipélago só equipe. A promoção prevista na LG08 foi incorporada. Próxima etapa: LG07.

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
- [x] Fixar a matriz de JavaScript (motores 3D e Pro) e Python/Raylib (Classic e Pro; blocos, ponte e código conforme o ambiente), incluindo os downloads portáteis.

## Tarefa 2 — qualificar e completar os percursos dos cenários

**Files:** `packages/molda-cenarios/src/studio-library.ts`; `packages/studio/src/core/scene3d/`; `packages/studio/src/runtime/python/raylib/`; `packages/member-shell/src/components/creator/cenarios-client.tsx`; provas existentes de cenas, exportação e acesso.

**Interfaces:** `prepararCenarioParaStudio` → `prepararImportacaoDeCena3D` → store atômico → SDK Three ou `cenario.py`.

- [x] Rodar no GitHub os contratos de acesso e preservação, exportadores e cenários completos: job scenarios 141135421918 aprovado; prova adicional real com textura aprovada em 46202254178.
- [x] Provar em navegador real: objetos/modelos, texturas, transformações, relevo/chão, água, caminhos, colisões, marcadores/propriedades, regiões e descarte; conferir valores autorais e recursos, não somente ausência de erro.
- [x] Completar na autoridade existente qualquer funcionalidade essencial que falhe, com reprodução e prova correspondente no GitHub.
- [x] Provar criar → editar → salvar na conta → fechar → reabrir em contexto sem armazenamento local → usar no Estúdio → executar → exportar; publicação/atualização no Mural nos caminhos suportados, sem criar posts remotos de QA.
- [x] Provar que aluno comum não vê nem usa acervo/campos/publicação do Arquipélago, incluindo chamadas diretas ao servidor. Equipe mantém as operações permitidas: contratos unitários e de integração aprovados no GitHub.

## Tarefa 3 — concluir a versão única Python

**Files:** procedimentos existentes em `packages/studio-runtime/scripts/promote-python-runtime.ts`; catálogo imutável Members; seletor no `wrangler.jsonc`; recibos e manifests de galeria gerados pelos scripts oficiais.

**Interfaces:** distribuição Linux por SHA → plano de promoção verificado → upload por conteúdo/complete marker → seletor Worker + catálogo/hosts Members + origens/CSP dos aplicativos.

- [x] Conferir identidade e hashes do artefato Linux exato: imagem 46129084968, distribuição `6c99885a…`, manifesto `cd2b4493…`; entradas runtime idênticas a main. Nenhuma reconstrução local.
- [x] Qualificar no GitHub as famílias Python afetadas, os 95 recibos visuais, cobertura dos blocos e os percursos completos de cenários JS/Python.
- [x] Gerar os recibos e metadados pelo procedimento oficial no runner e incorporar à candidata: 95 recibos + três manifests, job gallery 141135738135 aprovado; integridade dos 98 blobs conferida.
- [x] Preparar promoção de staging e produção com baselines observados em 28/11, 22:34 UTC; workflow 46197668114 aprovado. Uma release nova ativa e os manifestos anteriores preservados. Preparação não significa ativação.
- [x] Conferir upload completo por hashes, seletores, catálogo, fontes e perfis; testar falhas, cancelamento, nomes autorais e preservação de projetos existentes.
- [x] Revalidar cursos protegidos e Pinta novo, pois a distribuição e os leitores são compartilhados.

## Tarefa 4 — integrar configuração e qualificar a candidata

**Files:** `.railway/variables.ts`; preservação de `CENARIOS_MODO` e `CENARIOS_REGIOES` para Members em produção; catálogo/hosts Python conforme o plano verificado; documentação.

**Interfaces:** modo `aberto` e regiões somente após leitores qualificados, sem lista ou permissões fornecidas pelo cliente.

- [x] Registrar e criar os dois nomes necessários em produção pelo mecanismo oficial, `skipDeploys:true`: `CENARIOS_MODO=desligado`, `CENARIOS_REGIOES=false`. Só serão abertos após os leitores qualificados.
- [x] Atualizar a definição declarativa para preservar esses nomes. Nenhuma mudança de origem, toggle nativo, volume, cota ou domínio.
- [x] CI completo da candidata `8735519b4` (13/13 em `46203330050`), plano Railway `46203330053`, gerados e provas relevantes aprovados. Staging conserva sua validação separada abaixo.
- [x] Integrar na staging atual sem sobrescrever outras frentes; acompanhar uma onda canônica e realizar aceite leve nas interfaces publicadas.

## Tarefa 5 — promover e confirmar produção

**Files:** recibos operacionais; este plano; plano gradual; relatório de QA LG06.

**Interfaces:** merge commit aprovado → workflow `deploy-production.yml`, SHA completo/CSV explícito, Members/Auth juntos e barreira canônica.

- [x] Conferir main atual, campanhas preservadas, baseline Python/Worker, todos os toggles nativos desligados e ausência de onda concorrente: gate oficial de `46213194827` aprovado antes do primeiro deploy; flags e catálogo antigo reconferidos no Members novo. A ativação funcional continua pendente.
- [x] Promover os leitores/runtime/Python alinhados antes de habilitar as ferramentas que dependem deles. Transferir Worker pré-compilado no GitHub com bundling local desabilitado quando necessário.
- [x] Executar uma única onda canônica por fonte, preservando ACKs e sem repetir POST de resultado desconhecido.
- [x] Confirmar fonte, saúde, retirada de predecessores, catálogo/hosts/origens, modo aberto para alunos elegíveis e restrições da equipe.
- [x] Limpar somente os dados próprios de QA após backup, registrar conclusão e atualizar o quadro geral. Não marcar LG06 concluído com Python ou um destino prometido ainda pendente.

## Próxima ação

LG06 concluído: abrir LG07, a prévia isolada, em uma etapa própria. A promoção da distribuição Python prevista na LG08 foi concluída nesta liberação. LG03 permanece parcial; LG09 exige aparelhos reais e LG10 mantém sua estreia independente. As fontes, provas, configuração aplicada e limpeza estão no fechamento ao final deste documento.

## Qualificação — 28/11/2026

- Fonte funcional inicial: main `998851970`; runtime Linux fixado, sem build local.
- Workflow [46195427017](https://github.com/informach/sistema-zero/actions/runs/46195427017): contratos de cenários e famílias Pygame/Pygame Zero/Pinta regional aprovados; 95 recibos e cobertura dos blocos aprovados. As falhas iniciais foram investigadas.
- Publicação JS: [46197154019](https://github.com/informach/sistema-zero/actions/runs/46197154019), job Pinta 2D, 32/32 testes aprovados. O probe precisava habilitar o endpoint real de publicação.
- Raylib: [46197517518](https://github.com/informach/sistema-zero/actions/runs/46197517518), 28/28 testes aprovados, zero ignorados/flaky, com contraprovas de forma, posição, cor e dimensões. O comparador nativo original confirmou os seis casos no limiar preexistente de 0,5%/48; nenhuma referência PNG alterada. O E2E foi alinhado à regra existente e o carregamento JSON corrigido.
- Planos e catálogos: [46197668114](https://github.com/informach/sistema-zero/actions/runs/46197668114), gerador canônico e testes de todos os catálogos aprovados. Staging: política `293ffdef…`, Worker `791b5c53…`; produção: política `1d2224e2…`, Worker `c961f52c…`. Release `2026-11-28-cenarios-1`, manifesto `cd2b4493…`, uma ativa em cada ambiente.
- Conta em staging: cena própria editada, guardada na revisão 1 e reaberta em contexto sem armazenamento local, com documento idêntico; backup e IDs privados em `.cache/lg06/private-acceptance`. Limpeza própria ainda pendente.
- Produção: serviços saudáveis e sem onda pendente; Cenários continua fechado. Foram criados somente os dois controles em estado desligado, sem deploy.

## Acompanhamento operacional local

Atualização de 28/11, 23:11 UTC. Candidata `3e6301bcf`, [PR #302](https://github.com/informach/sistema-zero/pull/302); CI `46198620156` em andamento e plano Railway `46198620188` aprovado. Os 121 arquivos das campanhas de `5400ea1d1` são idênticos na candidata.

Staging integrada sem substituir entregas alheias. O smoke encontrou uma importação ausente de `getMyCourse` na área dos pais de uma entrega anterior; corrigida isoladamente em `e0dbd3377`, CI `46199967516` em andamento. A rodada anterior `46198836306` foi encerrada após essa falha, antes de qualquer deploy. A validação obsoleta `46189467922`, cuja fonte é ancestral da integração, também foi encerrada antes de existir job de deploy.

Upload imutável: a rodada `46198962679` parou no estabelecimento da conexão remota do Wrangler sob Bun, sem objetos observados no prefixo novo; foi encerrada. A segunda rodada usa operador compilado no GitHub e Node 24 (`46200084480`); a conexão/leitura nativa dos dois buckets passou, upload/readback em andamento. Nenhum seletor foi ativado. Credencial temporária de Actions deve ser removida ao finalizar esta operação.

A configuração pública do Worker foi capturada novamente: mesmo código, perfil `7c1ad83a…` e imagem `8a7bef4a…`; Stage pools 48/25, produção 17/10. Só os dois seletores Python mudarão; o upload público será sem bundling local. Produção ainda fechada, sem implantação LG06.

**23:15 UTC — upload concluído:** workflow `46200084480`, fonte `cd9c7a87d`, aprovado. 129 arquivos, marcador e catálogo: 131 objetos em cada ambiente, checksums/tamanhos nativos conferidos; 26.482.116 bytes por distribuição. Nenhuma ativação realizada. A credencial temporária de Actions foi removida e sua ausência conferida.

**23:35 UTC — CI integrado:** a candidata inicial passou em 12/13 gates; o job geral falhou exclusivamente na medição global de memória do mundo esparso do Pinta (diferença 2.661.988 bytes contra 2 MiB). A prova está sendo isolada em processos novos, mantendo 8 MiB totais/2 MiB de diferença e incluindo uma alocação real de 12 MiB como contraprova. Quatro repetições passaram no workflow `46201859064`; suíte inteira ainda em execução. As tentativas anteriores da coleta da prova foram corrigidas para transmitir somente medidas e SHA dos pixels, sem buffers de imagem.

A checagem antecipada `46201706170` aprovou tipos do Pinta e detectou seis erros de tipos nas novas provas do Studio. Foram corrigidos os tipos do iframe, o evento real `failed`, a leitura da dimensão da textura, o acesso após a verificação dos ciclos e a separação entre documento serializado e projeto editável. O workflow `46202254178` confere tipos e repete a cena completa JS/Python antes da próxima candidata. Nenhuma implantação LG06 foi iniciada.

**23:46 UTC — provas corrigidas aprovadas:** `46201859064` concluiu quatro repetições isoladas e a suíte inteira do Pinta: 3.024 aprovados, 18 ignorados, zero falhas. Mesmos tetos de 8 MiB/2 MiB; alocação real de 12 MiB detectada. `46202254178` aprovou tipos do Studio e cenas completas JS/Python Classic e Pro, incluindo textura real, regiões e descarte.

O CI da staging `46199967516` também terminou com 12/13 gates aprovados. A falha restante foi localizada no leitor compartilhado de recibos visuais: faltavam os codecs de cenas Pinta do PGZero e Raylib 2D, já usados pelo editor e qualificador. Correção na autoridade do leitor; nenhum recibo, áudio, PNG ou limiar reescrito. A conferência integral do passo oficial dos kits roda em `46203093437`. Produção continua fechada e nenhuma implantação LG06 foi iniciada.

### Matriz funcional qualificada

| Percurso | Evidência no GitHub |
| --- | --- |
| Produto Molda/Jornada e isolamento da conta; Arquipélago exclusivo da equipe | `46195427017`, job scenarios |
| Cena autoral completa → importação → preservação do projeto/transporte/exports | `46195427017`, contratos reais do compilador e importador |
| Cena/textura/regiões → JavaScript Three, dados autorais, colisões e descarte | `46202254178`, navegador real, três ciclos |
| Mesmo pacote → Python Raylib 3D Classic e Pro; módulo próprio preservado, regiões e descarte | `46202254178`, dois projetos do importador real na distribuição Linux exata |
| Pinta 2D/Phaser + publicação JavaScript | `46197154019`, 32/32 |
| Python PGZero, Pygame-ce e Pinta regional | `46195427017`, famílias correspondentes |
| Python Raylib 2D/3D e contraprovas visuais | `46197517518`, 28/28 |
| 95 exemplos visuais e cobertura de blocos | `46195427017`, job gallery; leitura integrada em conferência |
| Conta: editar/guardar/fechar/reabrir sem armazenamento local | Aceite leve em staging, revisão 1 idêntica; repetir após publicação e limpar dados próprios |

Os ajustes seguintes ao artefato Python são somente provas (`*.test.ts`, helpers E2E) e leitura operacional de metadados em `scripts/python`; não alteram os módulos Python, codecs, fontes ou entradas de construção da distribuição. A identidade funcional será reconferida no SHA final; o recibo não alegará igualdade de arquivos de teste/ferramentas alterados.

**23:48 UTC — leitor de metadados conferido:** `46203093437` aprovou leitura dos recibos e verificações de gerados de todos os kits, além dos testes de recusa de recibos inválidos. Parou posteriormente nos testes de navegador do Canvas por Chromium ausente no runner auxiliar. Workflow corrigido para instalar o navegador; nova rodada completa em andamento. Nenhum conteúdo gerado foi alterado.

**23:52 UTC — candidata integrada:** candidata `8735519b4`, CI completo `46203330050`, plano Railway `46203330053` aprovado. Staging `6cca55c14` preserva integralmente a entrega concorrente de moderação (`4d16989fa`); CI `46203349126` aguardando a fila canônica. Campanhas 121/121 reconferidas. A prova auxiliar dos kits passou em todos os gerados, 53 testes Canvas e 13 Grid; o export Grid revelou dependências ausentes somente nesse runner auxiliar. As duas preparações já presentes no CI oficial (npm ci do runtime e navegador da versão fixada) foram acrescentadas à prova. Sem alterações adicionais de produto.

**23:56 UTC — kits integralmente aprovados:** workflow `46203592670`, fonte `8a3d4a5da`, concluiu o passo oficial inteiro, incluindo exports Canvas/Grid e seus navegadores fixados. Os gerados e recibos permaneceram intactos. A validação obsoleta de staging `46202758075` foi encerrada após conferir que a fonte é ancestral da atual e que não existia job de deploy; sua substituta `46203349126` está rodando com todo o trabalho alheio preservado. A candidata passou no lint e segue no CI completo.

**29/11, 00:18 UTC (28/11 local) — onda explícita de staging:** a outra frente acrescentou o lote 8 do funil em `25a798f41`, preservado por fast-forward; nenhum módulo funcional dos cenários/runtime mudou. O seletor canônico considera a última onda concluída, não somente o último push. Como o intervalo acumulado inclui `.railway/variables.ts` e acionaria o Fiscal fora deste escopo, foi solicitado o workflow oficial `46205694892` com CSV explícito dos 16 serviços de aplicação, excluindo Fiscal conforme o runbook. A tentativa automática `46203349126` foi encerrada somente após conferir ausência de job de deploy e a substituta explícita já pendente; nenhum deploy disparado. A automática pendente `46204787203` foi substituída pela fila do GitHub. Candidata de produção permanece `8735519b4`, 12/13 gates; sua campanha real em produção continua `5400ea1d1`, conferida pelo deployment do Funnel. Não incorporar a copy nova de staging à produção nesta entrega.

**29/11, 00:28 UTC — operadores de aceite conferidos:** workflow `46206376237`, fonte `41807b8f1`, compilou os operadores canônicos no GitHub e aprovou o preflight dos planos de staging/produção com Node `24.22.0`. Os dois recibos confirmam três casos, manifesto/distribuição exatos e nenhuma qualificação/execução remota durante o preflight. O CLI de entrega recusou parâmetros ausentes antes da rede. O aceite público será executado separadamente em cada ambiente logo após sua ativação, com conferência dos recibos e limpeza lógica confirmada. Nenhum processo pesado local. Candidata em 12/13; staging explícita em 7/13.

**2026-11-29 01:03 UTC — validação final da candidata:** todos os testes de `8735519b4` passaram, incluindo Studio, kits/exports, SQL Members e Pensa com API/Postgres. O último job está no typecheck global; 12/13 gates concluídos. O plano Railway continua aprovado. Staging explícita `25a798f41` também tem 12/13 gates e segue nas suítes gerais. Nenhum deploy LG06 disparado e nenhum seletor ativado. O PR não exige revisão humana adicional; merge aguarda somente o CI.

**2026-11-29 01:21 UTC — candidata aprovada e integrada:** `46203330050` concluiu 13/13 gates, tentativa 1; plano `46203330053` aprovado. Preflight reconferiu main anterior e os 121 arquivos de campanha. PR 302 integrado em `7fe1073a8f918782aa55369b885a5bfe5d4441fe`; árvore exatamente igual a `8735519b4`. Nenhum deploy de produção disparado. Staging `46205694892` foi encerrada com 12 gates aprovados, sem job de deploy, após a suíte geral ficar em 45,5 minutos (14 na candidata). Ler o log completo assim que o runner encerrar para localizar a causa, sem remover testes ou relaxar asserções.

**2026-11-29 01:30 UTC — causa da staging localizada:** o primeiro erro relevante do Kids é `view.reports.length` em `ModerationNotices`. O fixture antigo de `kids-space-content.test.tsx` devolvia `{items:[]}` para qualquer consulta, inclusive a nova `/api/hub/my-moderation`, e parte dos casos não instalava transporte de teste. A correção `1b197d565` fornece o contrato tipado dos avisos, prepara o transporte em cada caso e desmonta o DOM antes de restaurar o fetch. Nenhum componente de produto ou asserção foi removido. Workflow `46211350653` reproduz o erro original e confere o boundary e a suíte inteira do Kids, com logs limitados para evitar o despejo de objetos DOM. Somente GitHub Actions.

**2026-11-29 01:39 UTC — correção comprovada:** `46211350653` reproduziu o erro com o fixture original e aprovou o corrigido: boundary 8/8, Kids completo 1.792 aprovados, zero falhas. Fonte da prova `30844e348`; correção funcional só no teste, `1b197d565`, incorporada sobre a staging atual. As entregas de Instituições/ligações no token (`ff10423cd`) foram preservadas. O serviço `institutions` da outra frente já está saudável e fica fora da onda LG06, preservando seu deployment.

A execução geral aprovada da candidata levou 89min55s; o typecheck sequencial levou 37 minutos. A nova rodada de staging recebe teto de 120 minutos para o job geral, conservando todas as suítes, suas asserções, os deadlines individuais e o compilador único com 6 GiB. Builds/testes continuam somente em workflows remotos. Isso evita recomeçar uma qualificação válida por poucos segundos de variação do runner. O teto não aumenta a duração de uma rodada que termina antes.

**2026-11-29 01:43 UTC — CI oficial reiniciado:** staging `18d183578`, workflow explícito `46212363473`, com correção de teste idêntica ao blob aprovado `5b674376…`, margem de 120 minutos e CSV de 16 serviços. A rodada ancestral `46210770827` foi encerrada após conferir ausência de job de deploy e a substituta explícita já pendente. Todos os commits da outra frente foram preservados. Entradas funcionais do Worker reconferidas: só `wrangler.jsonc` difere do leitor pré-compilado; nenhuma reconstrução local.


**2026-11-29 01:54 UTC — contrato de orçamento corrigido:** a rodada `46212363473` recusou a barreira inicial de manutenção porque a expectativa de `staging-deploy-workflow.test.ts` ainda fixava 90 minutos, enquanto o workflow foi atualizado para 120. Ajuste somente do valor esperado para o novo orçamento já documentado; todos os deadlines individuais e demais asserções permanecem. A falha ocorreu antes do deploy. A expectativa será validada no primeiro passo da nova rodada oficial; nenhum teste pesado local.


**2026-11-29 — preparação de código em paralelo, abertura ainda condicionada à staging:** a onda de produção de sete serviços pode antecipar exclusivamente as imagens da main `7fe1073a8`, árvore da candidata `8735519b4` aprovada em 13/13 gates. O diff com a produção LG05 contém provas/recibos, metadados de exemplos, catálogos inativos e preservação dos nomes de configuração; não muda as implementações de autorização/armazenamento dos serviços. Permanecem `CENARIOS_MODO=desligado`, `CENARIOS_REGIOES=false`, catálogo/hosts Members e seletores Worker anteriores. Essa preparação substitui a espera pela staging somente para o código já qualificado; a ativação funcional nova, Worker/Python e abertura aos alunos exigem aceite da staging. O controlador oficial continua exigindo SHA exato, plano sem deriva, triggers desligados, Members/Auth juntos, V1 e retirada dos predecessores. Funnel/Referrals não entram nesta onda; campanhas preservadas. Não há build local.


**2026-11-29 01:59 UTC — preparação de produção em andamento:** workflow `46213194827`, fonte main `7fe1073a8`, publicou Members `92def714-2782-48d2-a259-ced0f580814b`; predecessor LG05 observado `REMOVED`. Leitura SSH readonly confirmou fonte/deployment, arquivo da política nova `1d2224e2…` e seu SHA, mas seletor efetivo continua `022e5b54…`, modo `desligado` e regiões `false`. Nenhuma ativação Python/Cenários. Auth e aplicativos seguem pela barreira canônica, sem POST manual adicional. A staging `46213048402` aprovou a barreira de manutenção corrigida e prossegue nas suítes completas.


**2026-11-29 02:12 UTC — código em produção concluído:** `46213194827` aprovado, estado `PRODUCTION_WAVE_PASSED`, Jornada versão 4 preservada. Sete serviços conferidos por metadados nativos: fonte exata `7fe1073a8`, `SUCCESS`, predecessor de cada um `REMOVED`; sem alterações de configuração pendentes. Funnel/Referrals conservam os mesmos deployments. Members continua com seletor `022e5b54…`, dois hosts, `desligado`/`false`, sem lista. A API publicada confirma `{aberto:false,regioes:false}`. Worker sem deriva nos dois ambientes e pools saudáveis. **LG06 continua incompleto:** faltam CI/deploy/aceite da staging e a ativação coordenada e aceite de produção.


**2026-11-29 02:18 UTC — staging 12/13:** o workflow oficial `46213048402` concluiu os 12 gates paralelos e a suíte geral de pacotes web/serviços, agora sem a falha do fixture de moderação. O job geral continua nos testes do Studio e nas verificações finais; nenhum deploy staging foi iniciado. A definição nativa do serviço Instituições também foi comparada à declaração atual: build/deploy/source correspondentes, saudável e sem configuração pendente. Produção de código permanece concluída e fechada funcionalmente.


**2026-11-29 02:34 UTC — somente tipos restantes:** staging `46213048402` concluiu testes Studio, fontes/exports dos kits, autorizações Python e Members com PostgreSQL, Pensa integrado e sessões Auth/desktop/navegador. Job geral no typecheck de todos os pacotes, mantendo compiladores sequenciais e 6 GiB; demais 12 gates aprovados. Ainda sem deploy staging ou ativação nova. Nenhuma suíte/build/typecheck local.


**2026-11-29 03:06 UTC — tipos bloquearam a staging:** `46213048402` terminou em 12/13, sem job de deploy. Todas as suítes passaram; o typecheck encontrou incompatibilidades das entregas integradas de habilidades, moderação, uso de tempo e Instituições. Correção isolada: enum de habilidades a partir da lista canônica (sem inferir `never[]`), fixture de moderação derivado da porta real, tuplas/índices/headers tipados, linhas SQL comparadas como valores, quiz completo tipado pelo esquema e validação real do quiz importado. O caso intencionalmente inválido de habilidades continua negativo e explícito. Nenhuma regra de acesso, asserção ou deadline removida. Conferir tipos dos seis pacotes afetados, HTTP/fixtures e SQL descartável no GitHub antes da próxima rodada oficial. Produção continua saudável, com catálogo anterior e Cenários fechado.


**2026-11-29 03:14 UTC — correções de tipos aprovadas:** workflow `46218849492`, fonte da prova `9a0109f62`, correção `ec352fada`. Tipos dos seis pacotes aprovados; 177 testes aprovados, zero falhas, incluindo HTTP e PostgreSQL real de Members (107) e Instituições (11). Biome conferiu os nove arquivos sem modificações; seus SHA-256 são idênticos aos efetivamente executados no runner. Retomar o CI oficial dos 16 serviços com esses contratos corrigidos. Nenhuma implantação ou ativação feita pela prova.


**2026-11-29 03:20 UTC — lote 11 preservado e CI retomado:** antes do push, a staging avançou para `1866412f1` (correções de tipos da outra frente + Admin/convites/pessoas das Instituições). A integração `b406ac8eb` preserva essa linhagem e LG06. Os cinco conflitos eram representações de tipos/fixtures: mantido o contrato da porta de moderação e os guards explícitos, e preservado o fixture SQL parcial intencional da outra frente. Workflow oficial `46219754419`, CSV 16 e Instituições independente excluída. A rodada ancestral `46218602525` foi encerrada só após comprovar ancestralidade, ausência de job de deploy e substituta explícita pendente. A prova ampliada `46219867068`, fonte `31e5954da`, confere nove pacotes, testes novos e SQL sobre a integração atual, em paralelo com o CI. Aceite público preparado `67cacb29b`, ainda sem push, agora fixado em `b406ac8eb`. Produção permanece no código saudável `7fe1073a8`, Python anterior e Cenários fechado.


**2026-11-29 03:35 UTC — falhas novas do lote 11 antecipadas e corrigidas:** `46219867068` aprovou sete dos nove pacotes, mas encontrou o contrato de ref do Input no Admin e cinco incompatibilidades dos fixtures de convites. Fonte `e11323a5c` corrige o tipo compartilhado para as props nativas do React 19 (o componente já encaminha as props ao input), exige vínculo existente nos fixtures e tipa os contextos HTTP de recusa. Nenhuma asserção/limiar removido. CI oficial `46220919006`; a ancestral `46219754419` foi encerrada sem job de deploy após a substituta explícita ficar pendente. Prova ampliada `46220970963`, fonte `6be91d13f`, inclui dez pacotes, testes novos e SQL. Instituições observada em implantação independente da mesma fonte `e11323a5c`, preservada fora do CSV. Aceite preparado, ainda sem push, também fixado nessa fonte. Produção continua saudável e funcionalmente fechada para LG06.


**2026-11-29 03:45 UTC — integração completa aprovada antecipadamente:** `46220970963`, fonte `6be91d13f`, aprovou tipos dos dez pacotes, 455 testes, zero falhas, incluindo HTTP, interfaces, UI e SQL real de Members (107) e Instituições (15). Biome conferiu 12 arquivos sem modificá-los; SHA-256 dos 12 idênticos à fonte oficial `e11323a5c`. A árvore da prova só acrescenta seu próprio workflow de diagnóstico à árvore oficial. A rodada oficial `46220919006` continua na mesma fonte; nenhum novo ajuste ou reinício necessário. Produção ainda com catálogo anterior e Cenários fechado.


**2026-11-29 04:41 UTC — CI oficial aprovado em 13/13:** `46220919006`, tentativa 1, fonte `e11323a5c`, concluiu todas as suítes e o typecheck global. A etapa `deploy-staging` começou na mesma rodada, com CSV dos 16 serviços e Instituições independente preservada. Não antecipar os seletores Worker/Members: aguardar fonte, saúde e retirada dos predecessores na onda. Produção já tem código saudável `7fe1073a8`; Python novo/Cenários continuam sem ativação.


### 29/11, 05:13 UTC — onda de staging aprovada; ativação iniciada

O CI `46220919006` terminou aprovado, incluindo a onda canônica de 16 serviços. Leitura nativa posterior confirmou todos na fonte `e11323a5c`, estado SUCCESS, com os 16 predecessores REMOVED e sem configuração pendente. Instituições foi preservada fora do CSV.

Worker de staging atualizado para `4ca855ce-1b05-4ba4-a8c0-3a2463933780` a partir do artefato pré-compilado no GitHub, sem bundling local: mudaram apenas os dois seletores; pools, imagem, cron e subdomínio preservados, cinco instâncias saudáveis em cada pool. Members recebeu os quatro controles verificados e reinicia a mesma fonte aprovada em `348a90c9-f175-4d59-ba6b-97d0aa001617`. Aceite público e ativação funcional de produção continuam pendentes.


**2026-11-29T05:21:05.068Z — aceite de staging aprovado; ativação funcional de produção:** [46228282769](https://github.com/informach/sistema-zero/actions/runs/46228282769), fonte do operador `10307393e`, aprovou entrega pública por hashes/representações/CSP e os três casos Python, com limpeza lógica confirmada e nenhum resultado remoto desconhecido. Recibos preservados em `.cache/lg06/public-acceptance-staging/`. Worker de produção promovido para `73a68208-68c2-4062-9721-5d95fa688b34`, somente seletores alterados, pools/imagem/cron/subdomínio preservados, 5+5 saudáveis. Configuração Members aplicada: política `1d2224e2…`, três hosts, modo aberto/regiões true, sem lista. Reinício da mesma fonte `7fe1073a8` em `1c0583b1-3952-48d1-9d97-2c995e856475` ainda em andamento; aceite final e limpeza de produção pendentes.


**2026-11-29 05:29 UTC — aceite de conta de produção e CORS corrigido:** fonte Members `7fe1073a8`, deployment `1c0583b1-3952-48d1-9d97-2c995e856475` saudável e predecessor `92def714…` REMOVED. API de acesso retorna aberto/regiões true; catálogo publicado tem exatamente uma release Python ativa `2026-11-28-cenarios-1`, anteriores retired para compatibilidade. Mundo/cena próprios criados pela interface, editados, salvos na revisão 1 e reabertos em contexto sem armazenamento local: documento/revisão idênticos ao backup.

O aceite identificou CORS ausente para o cabeçalho `if-none-match` no bucket UGC de produção, já corrigido em staging pelo procedimento existente `packages/member-shell/qa/cenarios-cors-staging.mjs`. Reprodução mínima: preflight somente content-type 204, com if-none-match 403 nos apps adulto/infantil. Aplicado exclusivamente esse cabeçalho à regra production, preservando as quatro origens, métodos, regra do Admin e bucket privado. Readback exato aprovado; preflights adulto/infantil passaram a 204; origem alheia continua 403. Retrato autoral passou a salvar e carregar na galeria (640×464), inclusive no contexto sem armazenamento local. Nenhuma mudança de código/rebuild necessária. Provas leves de configuração e interface, sem suíte pesada local. [Contrato CORS R2](https://developers.cloudflare.com/r2/buckets/cors/).

Cena e mundo de QA próprios removidos após backup, ambos 404; conta voltou ao estado inicial sem mundos. Limpeza lógica confirmada; não alegar remoção física imediata dos blobs sujeitos à política de coleta. Aceite público GitHub de produção `46228967184` ainda em execução. Nenhum post, recado, curso ou progresso alterado.


**2026-11-29 05:35 UTC — encerramento do operador de QA:** a primeira prova pública de produção `46228967184` aprovou entrega, todos os três oráculos, recusa de anônimo/release alheia, callbacks, captura PNG e todas as confirmações de limpeza. O resultado global FAILED é preservado: a limpeza final terminou após 240 s de trabalho (dentro do teto total de 300 s), e o checkpoint seguinte usou o prazo de trabalho já vencido. Nenhum resultado remoto desconhecido; prévia 404 e inputs 410 confirmados. Correção restrita ao operador QA: separar a última retirada no orçamento independente de 60 s de limpeza, sem alterar 240/60/300 s ou prazo das requisições; impedir novo trabalho após o prazo. Reprodução vermelha, teste completo e contraprovas de vencimento antes da captura/prazo total preparados na fonte `1ec4b77e0`, exclusivamente no GitHub. Não refazer deploy de produto para corrigir o operador, nem repetir execução sem limpar/conferir a anterior. LG06 aguarda a prova corrigida.


**2026-11-29 05:40 UTC — operador corrigido aprovado:** [46229992619](https://github.com/informach/sistema-zero/actions/runs/46229992619), fonte `33e942479`, reproduziu a falha original no checkpoint final (0/1) e aprovou os 29 testes com a correção (zero falhas, 964 asserções), também após formatação. Contraprovas recusam trabalho vencido antes da captura e prazo total vencido na limpeza. Os limites 240/60/300 s e os oráculos não mudaram. Arquivos conferidos pelos SHA-256 exatos. A fonte final do operador `2e925aa0e` iniciou o novo aceite público `46230138854`; a rodada anterior foi mantida como falha e não tinha recursos remotos pendentes.


**2026-11-29T05:48:10.146Z — LG06 concluído em produção; LG08 incorporada:** código `7fe1073a8f918782aa55369b885a5bfe5d4441fe`, Members `1c0583b1-3952-48d1-9d97-2c995e856475`, Worker `73a68208-68c2-4062-9721-5d95fa688b34`. Cenários aberto para quem já tem Molda, Regiões true, sem lista; autoria do Arquipélago Vagalume exclusiva da equipe, preservando produto/Jornada/perfis. Uma release Python ativa para novas criações, `2026-11-28-cenarios-1`; projetos existentes conservam seus manifestos e leitores compatíveis.

O [aceite público de produção](https://github.com/informach/sistema-zero/actions/runs/46230138854) passou na tentativa 1, fonte do operador `2e925aa0e`: 129 arquivos, 16 representações gzip, três oráculos Python, PNG/callbacks e limpeza lógica confirmados; zero falhas ou resultados remotos desconhecidos. A prova de regressão dessa mesma fonte [46230138824](https://github.com/informach/sistema-zero/actions/runs/46230138824) também passou. A falha anterior e sua reprodução permanecem registradas; nenhum prazo/oráculo foi relaxado. Os percursos completos JavaScript/Python, importação/execução/exportação e restrições foram qualificados nos workflows funcionais; o aceite de conta publicado confirmou criação, edição, salvamento, retrato e reabertura sem dados locais.

Conferência final: sete serviços LG06 na fonte exata e saudáveis, nove serviços conferidos incluindo as campanhas; predecessores retirados. Funnel e Referrals mantêm seus deployments da fonte comercial `5400ea1d1`, e os 121 arquivos comerciais permanecem preservados. Worker conserva configuração, imagem, pools, cron e subdomínio; Members usa política `1d2224e2…` e três hosts. CORS UGC corrigido apenas para if-none-match, origens/métodos/regra do Admin preservados; adulto/infantil 204 e origem alheia 403. QA próprio dos dois ambientes limpo logicamente após backup, conteúdo anterior preservado. Nenhum post, recado, curso ou progresso alterado; nenhuma execução pesada local.

A promoção Python definida na LG08 foi integralmente atendida pela LG06 e não exige outra promoção ou segunda opção de autoria. Próxima etapa: LG07, prévia isolada. LG03 segue parcial conforme a última leitura registrada; LG09 depende dos aparelhos reais e LG10 continua a estreia própria do Arquipélago V2.
