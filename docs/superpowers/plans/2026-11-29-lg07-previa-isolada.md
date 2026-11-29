# LG07 — ativação da prévia isolada do Estúdio

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Execução nesta sessão principal, sem delegação.

**Goal:** ativar a casca existente da prévia do Clássico nos apps adulto e infantil, com runtime/origens alinhados, qualificação dos navegadores atendidos e continuidade dos projetos e aulas.

**Architecture:** reutilizar `classicShellUrlFromEnv`, `StudioPreviewShellProvider`, `PreviewIframe` e a rota `/v1/classic-shell/1.html` do Worker existente. O host entrega o documento à casca por mensagens; o jogo continua no sandbox sem allow-same-origin. Não introduzir outro executor nem alterar o documento autoral.

**Tech Stack:** Bun 1.3.11 e Playwright nos runners GitHub, Next.js/member-shell, Core, Cloudflare Worker e Railway.

**Spec:** [plano gradual](../../plans/2026-11-23-plano-de-liberacao-gradual.md); [isolamento da prévia](../../estudio-evolucao/isolamento-da-previa.md); [Firefox com isolamento por site](../../qa/2026-11-20-studio-firefox-site-isolation.md). Orientação: continuar LG07 após LG06 concluído; manter documento atualizado e uma opção nova padrão de execução.

## Restrições globais

- Nenhum processo pesado local: instalação, build, typecheck, suítes, medição e programas hostis exclusivamente no GitHub Actions. Local: edição/Git, leitura de metadados, transferências e aceite leve publicado.
- Preservar produção LG06: código `7fe1073a8`, release Python `2026-11-28-cenarios-1`, manifesto `cd2b4493…`, Cenários/Regiões e autorizações de Molda/Arquipélago.
- Preservar Funnel `6ca19265-8499-4835-9536-f51baa9c0580` e Referrals `40819834-0d4e-422e-8156-8bf2b56f7d63`, fonte comercial `5400ea1d1`. Não promover entregas concorrentes de famílias/Instituições em produção.
- Não ativar COEP global no host: aulas com vídeos e navegação Next conservam suas políticas. Não abrir domínios, métodos ou permissões além do contrato existente.
- A casca será o padrão configurado, sem seletor de versões para o aluno. A recuperação automática já existente quando a casca não responde conserva aviso e proteções; rollback operacional é a chave do host, sem duplicar autoria/projetos.
- WebKit: qualificar renderização/teclado/Parar, mantendo explícito que iframe não oferece isolamento completo de CPU ali. Não implementar a proposta de janela própria nem declarar homologação de aparelhos físicos.
- Não criar posts, enviar mensagens, editar cursos, conceder produtos/progresso ou alterar perfis. QA próprio, se necessário, terá backup e limpeza.
- Configuração por operações com destino, fonte, valores anteriores, intenção e ACK registrados. Não repetir POST/PUT de resultado desconhecido nem sobrescrever implantação concorrente.

## Estado inicial observado — 29/11/2026, 08:31 UTC

| Ambiente | Apps | Chave da casca | Rota pública |
| --- | --- | --- | --- |
| Staging | Community `3cdb9073…`; Kids `f705293b…`, saudáveis | `1` nos dois | 200; frame-ancestors somente os dois apps de staging |
| Produção | Community `4c5f8c5c…`; Kids `30c4dec6…`, saudáveis | ausente nos dois | 404 |

Runtime público existente em outro site: `sistemazero-studio-runtime[-staging].helena-bcc.workers.dev`. Nenhuma alteração de deploy/variável na LG07 até este registro. A staging do repositório avançou para `378b1a876`, preservando o fechamento LG06 `1d1ba2521`; execução publicada permanece na fonte qualificada anterior. A candidata LG07 parte de main em cópia isolada.

## Tarefa 1 — baseline e configuração declarativa

**Files:** `.railway/variables.ts`; este plano; quadro gradual; recibos privados `.cache/lg07/`.

**Interfaces:** `preservedVariables(environment, service)`; `classicShellUrlFromEnv(env)`.

- [x] Conferir runtime público, chave/endereço dos quatro apps, domínios reais, saúde e ausência de alteração de configuração pendente.
- [x] Isolar candidata em `release/lg07-preview-20261129`, a partir da main qualificada.
- [x] Criar a chave de produção inicialmente `STUDIO_CLASSIC_SHELL_ENABLED=0`, só nos dois apps, com skipDeploys:true.
- [x] Preservar essa chave também em extra.production de community/community-kids; não copiar variáveis das entregas concorrentes.
- [x] Abrir PR 303 da candidata isolada e acompanhar o plano Railway (46243476358 aprovado).
- [ ] Incorporar a correção funcional descoberta no aceite e qualificar novas imagens dos dois apps antes da promoção; configuração sozinha não encerra LG07.

## Tarefa 2 — qualificação remota do caminho existente

**Files:** contratos existentes em `packages/core/src/studio/classic-shell.test.ts`, `packages/studio-runtime/tests/classic-shell.test.ts`, `packages/community-kids/tests/classic-shell-csp.test.ts`; E2E em `packages/studio/e2e/preview-shell*.spec.ts`, `preview-focus-policy.spec.ts`, `preview-security.spec.ts`, `protected-lessons.spec.ts` e `run-save-revision.spec.ts`.

**Interfaces:** ready/load/loaded com sequência; origem/window de mensagens; foco e sandbox do jogo; gravação confirmada antes de Rodar.

- [x] Executar no GitHub contratos de configuração, CSP, origem/mensagens e ciclo/gravação, fixando a fonte (job contracts de 46245749957 aprovado); aulas protegidas seguem na qualificação de navegador.
- [ ] Executar a suíte de casca nas três engines; programas hostis apenas em Chromium/Firefox, como determina a especificação. Firefox com fission.webContentIsolationStrategy=1.
- [ ] Provar Parar/recomeçar, teclado, rejeição de mensagens forjadas, descarte de documentos/recursos, salvamento antes de execução e proteção de vídeos.
- [ ] Conferir o endpoint real de staging em navegador remoto e fazer aceite leve no app conectado; não executar programas hostis localmente.
- [ ] Se aparecer falha funcional, reproduzir e corrigir na autoridade existente, com prova vermelha/verde no GitHub; não relaxar CSP, sandbox, tetos ou critérios.

## Tarefa 3 — ativação coordenada de produção

**Files:** configuração do Worker existente e dos dois apps; recibos operacionais.

**Interfaces:** binding `STUDIO_CLASSIC_SHELL_PARENT_ORIGINS` e chave `STUDIO_CLASSIC_SHELL_ENABLED`.

Origens de produção conferidas no Railway: `https://comunidade.sistemazero.com.br`, `https://kids.sistemazero.com.br`, `https://community-production-4149.up.railway.app`, `https://community-kids-production.up.railway.app`.

- [ ] Capturar Worker/configuração/imagem/pools/cron/subdomínio/seletores Python; conferir imediatamente antes da alteração.
- [ ] Configurar exclusivamente o binding das quatro origens no Worker de produção, pelo mecanismo de secret já usado em staging; sem bundling/Docker local ou alteração dos seletores Python.
- [ ] Confirmar 200, cabeçalhos e lista exata; métodos/embutimento não autorizado continuam recusados.
- [ ] Após staging qualificada, promover a fonte corrigida e qualificada pelo pipeline canônico, com a chave `1` em cada app e nova imagem correspondente. Reler configuração, fonte e ausência de alteração concorrente imediatamente antes de publicar.
- [ ] Confirmar fonte/saúde/retirada de predecessores e declaração incorporada em main; nenhuma onda de backend ou de campanhas.
- [ ] Retorno operacional em falha comprovada: registrar e restaurar a chave anterior nos apps pela mesma operação controlada; conservar a casca inacessível a origens não autorizadas e sem apagar dados.

## Tarefa 4 — aceite público e fechamento

**Files:** relatório `docs/qa/2026-11-29-lg07-previa-isolada.md`; plano gradual; este plano.

- [ ] Qualificar publicamente a casca de produção em Chromium/Firefox/WebKit no GitHub, com origem real/recebida conferida e fonte/pins registrados.
- [ ] Aceite leve nos apps publicados: caminho novo padrão, executar/parar/recomeçar/teclado, salvar e reabrir; aulas e vídeos preservados.
- [ ] Confirmar LG06, Python único ativo, campanhas e configurações preservados; limpar apenas QA próprio após backup.
- [ ] Registrar fontes/CI/ACKs/aceites/limites, atualizar o quadro e encerrar LG07 somente com critérios atendidos.

## Achados e ajuste de execução — 29/11, 08:58 UTC

- O aceite leve criou somente o projeto próprio lg07-qa-stage-20261129 e confirmou salvamento na conta. O layout entrega a URL da casca e os containers têm a chave 1, porém o PreviewIframe recusa a casca sempre que recebe PRIVATE_REGIONAL_PROJECT. StudioCore fornece esse escopo a todo perfil conectado, inclusive projetos vazios. A qualificação histórica no playground sem perfil não cobria esse percurso.
- Correção escolhida: separar a identidade/capacidade de leitura da escolha do transporte. A casca deve transportar o mesmo documento já admitido pelo percurso canônico, incluindo projeção regional autossuficiente; não armazenar material no Worker nem introduzir outro leitor. Preservar a conferência dos pixels/hash, os limites, cancelamento do perfil, a retenção do documento válido e os bloqueios do adaptador/publicação isolada obrigatória. Comparadas: manter o bloqueio impediria LG07 no produto real; criar outro executor duplicaria autoria e não foi escolhido.
- Prova vermelha remota: ops d8eb08cb9 contém testes com perfil real e privado, projeto vazio, motores 2D/Avançado e material corrompido, antes de alterar o produto. Run 46245126379: quatro casos anteriores passaram e os cinco novos falharam exatamente na ausência do src da casca; log do job 141290646538 guardado. A correção e a prova verde seguem no mesmo PreviewIframe existente. Arquivos adicionais: PreviewIframe.tsx, PreviewIframe.regional.test.tsx e CLAUDE.md do Studio.
- Infraestrutura remota: vários jobs falharam antes dos testes, na instalação de navegadores. O apt-get update não obteve os índices Ubuntu noble (timeouts) e prosseguiu com listas antigas; depois a dependência libspeex1 antiga retornou 404. Outros runners instalaram normalmente. Não contar isso como aprovação ou defeito do produto; verificar recuperação de índices assinados e repetir a qualificação necessária no GitHub, sem instalação/testes locais.
- O primeiro job de contratos 46243946867 passou; navegadores e aceite real ainda pendentes. Não ativar produção até fonte corrigida e qualificada. Produção permanece com chave 0 nos dois apps, sem implantação LG07.

### Qualificação posterior — 09:10 UTC

- Contratos do componente aprovados no job contracts de 46245749957, incluindo os cinco casos novos; o harness passou a confirmar a sequência do documento parado inicial, como a casca real. Não foi necessário mudar o executor ou a admissão regional.
- Diagnóstico apt-origins de 46245375258: runner AWS us-west-2, espelho EC2 original com Signed-By intacto; 13,3 MB em um segundo, inclusive noble-security. O preparador comum estava substituindo também esse caminho saudável. Ajuste em scripts/ci/configure-ubuntu-apt.mjs e teste: conservar EC2/failover e escrever APT::Update::Error-Mode=any. Manter tratamento Azure existente e todas as assinaturas. Prova vermelha Ubuntu: job 141292609667, oito casos aprovados/três falhas esperadas. Prova verde Ubuntu: 11/11 aprovados no job 141293360922 (46245963348). Instalação real e navegadores seguem no mesmo run.
- CIs de PR substituídos são cancelados automaticamente pelo controlador. O CI anterior de staging 46241936215, de outra frente, continua ativo; a integração LG07 aguarda a fila, sem interrompê-lo.
- Relatório vivo: [QA LG07](../../qa/2026-11-29-lg07-previa-isolada.md). Produção ainda com chave 0/0 e sem deploy LG07.

## Próxima ação

Obter a falha vermelha remota do perfil conectado, corrigir a seleção da casca sem mudar a admissão dos materiais e qualificar a fonte corrigida no GitHub. Publicar essa mesma fonte em staging, concluir o aceite e só então ativar produção.
