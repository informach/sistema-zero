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
- [x] Fixar a matriz de JavaScript (motores 3D e Pro) e Python/Raylib (Classic e Pro; blocos, ponte e código conforme o ambiente), incluindo os downloads portáteis.

## Tarefa 2 — qualificar e completar os percursos dos cenários

**Files:** `packages/molda-cenarios/src/studio-library.ts`; `packages/studio/src/core/scene3d/`; `packages/studio/src/runtime/python/raylib/`; `packages/member-shell/src/components/creator/cenarios-client.tsx`; provas existentes de cenas, exportação e acesso.

**Interfaces:** `prepararCenarioParaStudio` → `prepararImportacaoDeCena3D` → store atômico → SDK Three ou `cenario.py`.

- [x] Rodar no GitHub os contratos de acesso e preservação, exportadores e cenários completos: job scenarios 141135421918 aprovado; prova adicional real com textura aprovada em 46202254178.
- [x] Provar em navegador real: objetos/modelos, texturas, transformações, relevo/chão, água, caminhos, colisões, marcadores/propriedades, regiões e descarte; conferir valores autorais e recursos, não somente ausência de erro.
- [ ] Completar na autoridade existente qualquer funcionalidade essencial que falhe, com reprodução e prova correspondente no GitHub.
- [ ] Provar criar → editar → salvar na conta → fechar → reabrir em contexto sem armazenamento local → usar no Estúdio → executar → exportar; publicação/atualização no Mural nos caminhos suportados, sem criar posts remotos de QA.
- [x] Provar que aluno comum não vê nem usa acervo/campos/publicação do Arquipélago, incluindo chamadas diretas ao servidor. Equipe mantém as operações permitidas: contratos unitários e de integração aprovados no GitHub.

## Tarefa 3 — concluir a versão única Python

**Files:** procedimentos existentes em `packages/studio-runtime/scripts/promote-python-runtime.ts`; catálogo imutável Members; seletor no `wrangler.jsonc`; recibos e manifests de galeria gerados pelos scripts oficiais.

**Interfaces:** distribuição Linux por SHA → plano de promoção verificado → upload por conteúdo/complete marker → seletor Worker + catálogo/hosts Members + origens/CSP dos aplicativos.

- [x] Conferir identidade e hashes do artefato Linux exato: imagem 46129084968, distribuição `6c99885a…`, manifesto `cd2b4493…`; entradas runtime idênticas a main. Nenhuma reconstrução local.
- [x] Qualificar no GitHub as famílias Python afetadas, os 95 recibos visuais, cobertura dos blocos e os percursos completos de cenários JS/Python.
- [x] Gerar os recibos e metadados pelo procedimento oficial no runner e incorporar à candidata: 95 recibos + três manifests, job gallery 141135738135 aprovado; integridade dos 98 blobs conferida.
- [x] Preparar promoção de staging e produção com baselines observados em 28/11, 22:34 UTC; workflow 46197668114 aprovado. Uma release nova ativa e os manifestos anteriores preservados. Preparação não significa ativação.
- [ ] Conferir upload completo por hashes, seletores, catálogo, fontes e perfis; testar falhas, cancelamento, nomes autorais e preservação de projetos existentes.
- [ ] Revalidar cursos protegidos e Pinta novo, pois a distribuição e os leitores são compartilhados.

## Tarefa 4 — integrar configuração e qualificar a candidata

**Files:** `.railway/variables.ts`; preservação de `CENARIOS_MODO` e `CENARIOS_REGIOES` para Members em produção; catálogo/hosts Python conforme o plano verificado; documentação.

**Interfaces:** modo `aberto` e regiões somente após leitores qualificados, sem lista ou permissões fornecidas pelo cliente.

- [x] Registrar e criar os dois nomes necessários em produção pelo mecanismo oficial, `skipDeploys:true`: `CENARIOS_MODO=desligado`, `CENARIOS_REGIOES=false`. Só serão abertos após os leitores qualificados.
- [x] Atualizar a definição declarativa para preservar esses nomes. Nenhuma mudança de origem, toggle nativo, volume, cota ou domínio.
- [x] CI completo da candidata `8735519b4` (13/13 em `46203330050`), plano Railway `46203330053`, gerados e provas relevantes aprovados. Staging conserva sua validação separada abaixo.
- [ ] Integrar na staging atual sem sobrescrever outras frentes; acompanhar uma onda canônica e realizar aceite leve nas interfaces publicadas.

## Tarefa 5 — promover e confirmar produção

**Files:** recibos operacionais; este plano; plano gradual; relatório de QA LG06.

**Interfaces:** merge commit aprovado → workflow `deploy-production.yml`, SHA completo/CSV explícito, Members/Auth juntos e barreira canônica.

- [x] Conferir main atual, campanhas preservadas, baseline Python/Worker, todos os toggles nativos desligados e ausência de onda concorrente: gate oficial de `46213194827` aprovado antes do primeiro deploy; flags e catálogo antigo reconferidos no Members novo. A ativação funcional continua pendente.
- [ ] Promover os leitores/runtime/Python alinhados antes de habilitar as ferramentas que dependem deles. Transferir Worker pré-compilado no GitHub com bundling local desabilitado quando necessário.
- [ ] Executar uma única onda canônica por fonte, preservando ACKs e sem repetir POST de resultado desconhecido.
- [ ] Confirmar fonte, saúde, retirada de predecessores, catálogo/hosts/origens, modo aberto para alunos elegíveis e restrições da equipe.
- [ ] Limpar somente os dados próprios de QA após backup, registrar conclusão e atualizar o quadro geral. Não marcar LG06 concluído com Python ou um destino prometido ainda pendente.

## Próxima ação

Qualificar no GitHub as correções de tipos da staging, preservando todas as suítes, asserções e as entregas concorrentes. A rodada `46213048402` passou nos testes, mas foi recusada pelo typecheck; nenhum deploy staging iniciado. Depois da prova antecipada: CI oficial e onda canônica dos 16 serviços, ativação e aceite staging, então ativação de Python/Cenários em produção. O código de produção `7fe1073a8` já está saudável em sete serviços (`46213194827`); recursos novos continuam fechados.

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
