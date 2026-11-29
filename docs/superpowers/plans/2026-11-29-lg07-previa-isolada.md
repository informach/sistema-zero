# LG07 — ativação da prévia isolada do Estúdio

**LG07 concluída em produção — 2026-11-29T20:09:45.019Z**

LG07 concluída em produção na fonte `f45209fca800525e6e819ce1102ead68dc14278d` (PR303). A [onda canônica 46303384020](https://github.com/informach/sistema-zero/actions/runs/46303384020) terminou com sucesso: Community e Kids saudáveis, chave1 carregada e os dois predecessores retirados. A [prova pública 46304194646](https://github.com/informach/sistema-zero/actions/runs/46304194646) passou em Chromium, Firefox e WebKit nos quatro endereços. As contas normais adulta e Kids salvaram, executaram, pararam, reiniciaram e reabriram os mesmos projetos pela nuvem em contextos novos, sem armazenamento local copiado; teclado nativo aprovado no adulto. Há um único caminho novo padrão, sem seletor de versão. Campanhas, Python único ativo, Cenários e configurações preservados. Os quatro projetos próprios de QA foram removidos pela interface após backup; os 53 registros alheios anteriores e as quatro abas originais, inclusive Pinta, permanecem preservados. Testes pesados somente no GitHub. Próxima etapa técnica: LG09 (aparelhos reais); LG03 permanece parcial conforme a última leitura registrada.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Execução nesta sessão principal, sem delegação.

**Goal:** ativar a casca existente da prévia do Clássico nos apps adulto e infantil, com runtime/origens alinhados, qualificação dos navegadores atendidos e continuidade dos projetos e aulas.

**Architecture:** reutilizar `classicShellUrlFromEnv`, `StudioPreviewShellProvider`, `PreviewIframe` e a página canônica do Core. Chromium/Firefox recebem `/v1/classic-shell/1.html` do Worker existente; WebKit recebe os mesmos bytes pelo caminho fixo `/v1/classic-shell/1.html` do host, devido à política de foco da engine. O host entrega o documento à casca por mensagens; o jogo continua no sandbox sem allow-same-origin. Não introduzir outro executor nem alterar o documento autoral.

**Tech Stack:** Bun 1.3.11 e Playwright nos runners GitHub, Next.js/member-shell, Core, Cloudflare Worker e Railway.

**Spec:** [plano gradual](../../plans/2026-11-23-plano-de-liberacao-gradual.md); [isolamento da prévia](../../estudio-evolucao/isolamento-da-previa.md); [Firefox com isolamento por site](../../qa/2026-11-20-studio-firefox-site-isolation.md). Orientação: continuar LG07 após LG06 concluído; manter documento atualizado e uma opção nova padrão de execução.

## Situação atual

LG07 concluída em produção na fonte `f45209fca800525e6e819ce1102ead68dc14278d` (PR303). A [onda canônica 46303384020](https://github.com/informach/sistema-zero/actions/runs/46303384020) terminou com sucesso: Community e Kids saudáveis, chave1 carregada e os dois predecessores retirados. A [prova pública 46304194646](https://github.com/informach/sistema-zero/actions/runs/46304194646) passou em Chromium, Firefox e WebKit nos quatro endereços. As contas normais adulta e Kids salvaram, executaram, pararam, reiniciaram e reabriram os mesmos projetos pela nuvem em contextos novos, sem armazenamento local copiado; teclado nativo aprovado no adulto. Há um único caminho novo padrão, sem seletor de versão. Campanhas, Python único ativo, Cenários e configurações preservados. Os quatro projetos próprios de QA foram removidos pela interface após backup; os 53 registros alheios anteriores e as quatro abas originais, inclusive Pinta, permanecem preservados. Testes pesados somente no GitHub. Próxima etapa técnica: LG09 (aparelhos reais); LG03 permanece parcial conforme a última leitura registrada.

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
- [x] Incorporar as correções funcionais e aprovar integralmente a candidata (13/13, CI 46252398620 e plano Railway 46252398483).
- [x] Qualificar as novas imagens publicadas de staging antes da promoção; configuração e fixture sozinhas não encerram LG07.

## Tarefa 2 — qualificação remota do caminho existente

**Files:** contratos existentes em `packages/core/src/studio/classic-shell.test.ts`, `packages/studio-runtime/tests/classic-shell.test.ts`, `packages/community-kids/tests/classic-shell-csp.test.ts`; E2E em `packages/studio/e2e/preview-shell*.spec.ts`, `preview-focus-policy.spec.ts`, `preview-security.spec.ts`, `protected-lessons.spec.ts` e `run-save-revision.spec.ts`.

**Interfaces:** ready/load/loaded com sequência; origem/window de mensagens; foco e sandbox do jogo; gravação confirmada antes de Rodar.

- [x] Executar no GitHub contratos de configuração, CSP, origem/mensagens e ciclo/gravação, fixando a fonte (job contracts de 46245749957 aprovado); aulas protegidas seguem na qualificação de navegador.
- [x] Executar a suíte de casca nas três engines; programas hostis apenas em Chromium/Firefox, como determina a especificação. Firefox com fission.webContentIsolationStrategy=1.
- [x] Provar Parar/recomeçar, teclado, rejeição de mensagens forjadas, descarte de documentos/recursos, salvamento antes de execução e proteção de vídeos nos runners; aceite das novas imagens publicadas permanece pendente.
- [x] Conferir o endpoint real de staging em navegador remoto e fazer aceite leve no app conectado; não executar programas hostis localmente.
- [x] Reproduzir e corrigir as falhas funcionais na autoridade existente, com prova vermelha/verde no GitHub, sem relaxar CSP, sandbox, tetos ou critérios.

## Tarefa 3 — ativação coordenada de produção

**Files:** configuração do Worker existente e dos dois apps; recibos operacionais.

**Interfaces:** binding `STUDIO_CLASSIC_SHELL_PARENT_ORIGINS` e chave `STUDIO_CLASSIC_SHELL_ENABLED`.

Origens de produção conferidas no Railway: `https://comunidade.sistemazero.com.br`, `https://kids.sistemazero.com.br`, `https://community-production-4149.up.railway.app`, `https://community-kids-production.up.railway.app`.

- [x] Capturar Worker/configuração/imagem/pools/cron/subdomínio/seletores Python; conferir imediatamente antes da alteração.
- [x] Configurar exclusivamente o binding das quatro origens no Worker de produção, pelo mecanismo de secret já usado em staging; sem bundling/Docker local ou alteração dos seletores Python.
- [x] Confirmar 200, cabeçalhos e lista exata; métodos/embutimento não autorizado continuam recusados.
- [x] Após staging qualificada, promover a fonte corrigida e qualificada pelo pipeline canônico, com a chave `1` em cada app e nova imagem correspondente. Reler configuração, fonte e ausência de alteração concorrente imediatamente antes de publicar.
- [x] Confirmar fonte/saúde/retirada de predecessores e declaração incorporada em main; nenhuma onda de backend ou de campanhas.
- Contingência, somente em falha comprovada: registrar e restaurar a chave anterior nos apps pela mesma operação controlada; conservar a casca inacessível a origens não autorizadas e sem apagar dados.

## Tarefa 4 — aceite público e fechamento

**Files:** relatório `docs/qa/2026-11-29-lg07-previa-isolada.md`; plano gradual; este plano.

- [x] Qualificar publicamente a casca de produção em Chromium/Firefox/WebKit no GitHub, com origem real/recebida conferida e fonte/pins registrados.
- [x] Aceite leve nos apps publicados: caminho novo padrão, executar/parar/recomeçar/teclado, salvar e reabrir; aulas e vídeos preservados.
- [x] Confirmar LG06, Python único ativo, campanhas e configurações preservados; limpar apenas QA próprio após backup.
- [x] Registrar fontes/CI/ACKs/aceites/limites, atualizar o quadro e encerrar LG07 somente com critérios atendidos.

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

- Fila canônica: o CI anterior 46241936215 já tinha pelo menos seis dependências falhadas e nenhum job de publicação iniciado/possível. Após provar ancestralidade e preservar toda a fonte 378b1a876 na integração 9a91db6d5, foi solicitado encerrar somente essa validação falhada, para executar o CI completo da sucessora com o APT corrigido. Intenção/ACK guardados; nenhuma implantação foi cancelada.

### Situação posterior — 09:41 UTC

- Candidata de produção 41b34cdf0: CI 46246319949 com 12/13 jobs aprovados; global ainda em testes. Plano Railway 46246319911 aprovado. Campanhas: nenhuma diferença em Funnel/Referrals contra main LG06 e fonte comercial 5400ea1d1 preservada como ancestral.
- A integração de staging revelou TS18048 no código pré-existente de inscrições (lote 14, commerce.ts:425). Correção mínima só em staging 94c46cf67: capturar enrollment opcional e ler seu código com encadeamento opcional; nenhuma alteração dessa frente na candidata de produção. A sucessora roda CI completo 46247189900. A validação 46246321406 já falhada foi encerrada sem implantação iniciada.
- Fonte funcional local da casca qualificada em 46246511053: Chromium e Firefox completos, WebKit nos dois casos de render/teclado/Parar. Prova pública 46247305038 aprovada em Chromium/Firefox. WebKit publicado continua vermelho: host e casca têm foco, mas o jogo não. Documento, sandbox, entrada por mensagens e rejeição de ciclo forjado funcionam.
- Diagnóstico remoto 46248024258 preserva o Worker real. Chamar diretamente a função equivalente de foco no iframe interno faz ArrowUp nativa/trusted funcionar; clique real no palco também funciona. Portanto a pendência é a transferência automática do foco; não remover o critério nem exigir clique extra do aluno. Operador 34a01a8e6 coleta a ordem nativa de focus/blur, antes de alterar a autoridade Core. Qualquer ajuste necessário no runtime exigirá atualizar este plano e qualificar/publicar os bytes novos, preservando a imagem Python e as demais configurações.
- Usuário indicou administradora e cliente. Sessão de suporte criada em contexto separado para a conta cliente e perfil já Construtor; sem concessão ou edição de progresso. Baseline privado: dez projetos anteriores, nenhum QA infantil criado ainda. Conta administradora: QA próprio continua guardado e os 22 anteriores preservados. Aba Pinta original intocada.
- Operador de ativação do binding preparado, nunca executado; exige aprovação efetiva da staging e baseline fresco. Se o Core mudar, revisar suas premissas de código imutável antes de usar.

## Próxima ação

LG07 encerrada. A próxima etapa técnica do quadro é LG09: homologação dos jogos/exemplos grandes em notebook com GPU integrada e aparelhos móveis reais, sob autorização própria. LG03 segue sua pendência editorial; LG08 já foi incorporada à LG06. Não iniciar outra implantação neste fechamento.

### Diagnóstico consolidado — 10:01 UTC

- Instrumentação remota 46249290822: listener original de focus executado e timer 0 disparado; ainda assim o WebKit deixa BODY ativo. Não se trata de listener ausente ou timeout não executado.
- Experimento controlado 46249907943: rede publicada, resposta interceptada idêntica e quatro alternativas (estado DOM, requestAnimationFrame, MessageChannel, captura) falharam igualmente. Recibo FOCUS_EXPERIMENT_ONLY não é aceite nem ativação. Nenhum byte do Worker foi alterado.
- Causa compatível com a implementação oficial do WebKit: Element::focus recusa frames de outra origem sem interação anterior ou gesto em processamento; navigator.userActivation e foco do documento não bastam. Referência: [Element.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/dom/Element.cpp), função Element::focus; [posição do WebKit](https://github.com/WebKit/standards-positions/issues/406). Nova comparação remota testa delegação nativa antecipada/síncrona e entrega dos mesmos bytes canônicos na origem do host. A decisão de correção aguarda esse resultado; sem remover o requisito de teclado.
- CI staging 46247189900: typecheck/build Kids aprovados; 270 de 271 cenas passaram. A falha 320px não encontrou colisão ou overflow: a asserção síncrona de img.complete/naturalWidth rodou antes de terminar o carregamento. Trace guardado; alteração mínima preparada só em staging para aguardar a condição real e listar imagens pendentes, mantendo todas as verificações de geometria e sem retries/espera fixa.
- A sessão de suporte do cliente elegível não representa autenticação estudantil normal para free-options (403 pelo contrato de identidade Members). Não relaxar o contrato. Nenhuma edição, concessão ou ativação de dispositivo realizada. Os dez projetos do cliente e 22 anteriores da administradora permanecem preservados.
- Produção segue chave 0/0, sem deploy LG07. CI da candidata 46246319949 continua 12/13; job global avançou para banco real. Campanhas e runtime Python permanecem inalterados.

### Ajuste escolhido para WebKit — 10:06 UTC

A comparação 46250229516 confirmou a restrição da engine: nove casos na outra origem falharam, inclusive delegação antecipada no gesto nativo e callbacks síncrono/microtask. Os mesmos bytes canônicos na origem do host receberam foco em 64 ms e ArrowUp isTrusted=true, sem intervenção no foco por protocolo. Isso é prova de desenho em fixture, ainda não aceite publicado.

Decisão: manter uma única página/executor canônicos do Core. No WebKit (incluindo navegadores iOS), o host entrega a página fixa em /v1/classic-shell/1.html; Chromium/Firefox conservam a origem do Worker, necessária ao isolamento de CPU. O jogo continua em srcdoc opaco, sem allow-same-origin, e usa as mesmas mensagens, sequência, admissão e gravação. Não criar seletor, formato de projeto ou cópia da implementação. A origem é escolha automática de compatibilidade, não alegação de isolamento de CPU em WebKit.

Alternativas descartadas pela prova: alterar timers/listeners não remove a regra da engine; exigir clique adicional quebra o teclado após Rodar; conservar execução direta só no WebKit manteria dois percursos de execução. A entrega local usa a mesma função buildClassicShellPage e a chave operacional existente; o endpoint só aceita GET/HEAD, fica 404 com a chave desligada, e aceita ser embutido somente pela própria origem. CSP/COEP específicos ficam estritamente nessa página fixa, sem mudar aulas/vídeos ou os adaptadores de publicação isolada obrigatória.

Arquivos adicionais: Core (seleção de origem/cabeçalhos/resposta fixa e contratos), layouts e rota fina dos dois apps, regra exata de headers nos next.config, validação somente do caminho fixo no PreviewIframe, testes do componente/CSP e documentação. A validação de URLs autorais continua exigindo outra origem. Nenhuma mudança nos bytes da página Worker, imagem/pools Python ou catálogo. A operação de binding de produção mantém sua premissa de código Worker imutável.

Qualificação: vermelho de seleção por engine no GitHub; contratos verdes de URL/métodos/origem/cabeçalhos e rejeição de URL local arbitrária; navegador remoto com página canônica e gesto nativo, rodar/parar/recomeçar; endpoint real dos dois apps após staging publicada; CI canônico completo antes da produção. Todos os processos pesados permanecem no GitHub.

### Correção qualificada em fixture — 10:15 UTC

- Run 46250952796: 131 contratos aprovados (Core 26, Worker 4, CSP 5, regional/perfil 13, prévia 50, gravação 15, tripwire 7, preparação 11); Ubuntu 11/11.
- WebKit job 141309037139 aprovado: dois E2Es anteriores e a mesma casca canônica pela entrega local nos dois hosts de QA, com render/Parar/recomeçar, ArrowUp nativa/trusted, entrada, sandbox opaco e recusa de ciclo forjado. Recibo HOST_SHELL_FIXTURE_PASSED, hostedShellQualifiedHere=false: ainda exige endpoint e apps publicados em staging antes de produção.
- Chromium/Firefox da rodada completa ainda executam; a página Worker não mudou. Correção Core só acrescenta seleção de entrega e resposta fixa do host; script canônico/bytes da casca remota permanecem idênticos.
- A tentativa de QA infantil pela sessão de suporte foi recusada. Nenhum projeto próprio com o nome LG07 foi encontrado no servidor; modo de edição desativado, confirmado somente leitura. A sessão de suporte não substitui autenticação estudantil normal e não foi usada para alterar produto/progresso/perfil.
- Consolidação em candidata isolada e staging: incluir só a LG07; preservar inscrições/famílias preexistentes da staging e a correção de tipo já publicada no Git. Ajuste de espera de imagens pertence somente à staging. Nenhuma edição da frente de campanhas/famílias em produção. Todos os processos pesados continuam exclusivamente no GitHub.

Revisão de entrega antes da publicação: a página fixa do host usa o MESMO caminho /v1/classic-shell/1.html do Worker. Fica fora das APIs de conta para não acionar rotação de sessão, prova estudantil ou CSRF de mutações; só serve a página pública fixa e recusa métodos não GET/HEAD. A política do proxy para qualquer API permanece intacta. A fixture anterior usou um endereço provisório interceptado; o endpoint definitivo ainda será qualificado publicado.

### Fronteira host/runtime conferida pelo CI — 10:23 UTC

O CI 46251617472 encontrou perfil imutável desatualizado antes de construir a imagem Pro: o gerador assina todo Core src/studio. A configuração de entrega por navegador havia sido colocada indevidamente nesse módulo do executor. Correção de arquitetura: seleção UA, resposta e headers da entrega fixa passam ao utilitário puro member-shell/lib/studio-classic-shell-host.ts; layouts/configs/rotas usam classicShellUrlForHost. Core classic-shell.ts e seus testes voltam aos bytes exatos de main LG06; PreviewIframe só usa a constante já existente CLASSIC_SHELL_PATH para a página fixa confiável. Não excluir arquivos da assinatura nem regenerar imagem/seletores Python por configuração do host. Não foi alterado nenhum mecanismo de verificação.

Os 14 novos contratos de host migram para member-shell/tests/studio-classic-shell-host.test.ts; os 12 contratos originais Core continuam intactos (total dirigido permanece 131). Nova qualificação remota inclui check:validation-profile antes dos contratos e WebKit com o endpoint definitivo /v1/classic-shell/1.html em fixture. CI canônico completo e aceite real ainda obrigatórios; produção continua sem LG07.

### Consolidação para o CI canônico — 10:26 UTC

- Operador 84b073635, run 46252067450 concluído com sucesso: check:validation-profile aprovado sem regeneração; contratos dirigidos e Ubuntu aprovados; WebKit aprovado no caminho definitivo da mesma casca em fixture. Configuração de navegador agora pertence ao member-shell; Core/página/runtime seguem nos bytes LG06. Falta repetir o aceite dos endpoints publicados, sem interceptar a casca.
- Usuário entrou na aba isolada de teste pela autenticação normal. Perfil Construtor existente, free-options 200, sem suporte/alteração de produto ou progresso. Baseline real da conta: 15 registros de criações no servidor (dez cartões apresentados na galeria). Projeto próprio lg07-qa-kids-stage-20261129 criado, id 01M8KDEDP5GMQ9FQ23CN2XKCK0, revisão 1, 587 bytes; download selado próprio conferido e backup privado guardado. Reabrir e executar no caminho novo aguardam a imagem corrigida. Preservar todos os registros anteriores.
- Candidata e integração seguem separadas; publicar só Community/Kids em produção após o CI completo e staging real qualificada. O CI anterior falhado por perfil imutável será substituído por fonte com essa fronteira corrigida, sem pular checks. Produção permanece LG06, chave 0/0; Worker/imagem/pools/seletores Python relidos e preservados.

### Acompanhamento — 10:34 UTC

Candidata final 4ee6245d522fc887e5c8d9154e458a6b97954ec8, CI 46252398620; plano Railway 46252398483 aprovado. Integração 8e6ce29f12c7c7bb195620745efc0d9eba3a2bdb, CI 46252401040 em execução. O CI anterior de staging 46251667231 já falhara no perfil e foi encerrado sem deploy, preservado integralmente na descendente. O CI novo da candidata passou construção de imagem/perfil, sandbox sem rede e lint; suíte completa ainda pendente. Não publicar LG07 antes da aprovação integral.

Rodada 46250952796 concluída integralmente com sucesso em Chromium/Firefox/WebKit; WebKit em fixture do endereço provisório. Rodada 46252067450 concluída com perfil imutável, 131 contratos, Ubuntu 11 e WebKit no endereço definitivo da casca em fixture. As duas provas públicas reais ainda serão repetidas após a nova staging: Worker remoto para Chromium/Firefox e host para WebKit.

Projeto próprio adulto 01M8K7VF854C0NE8YP3VVDAWB8: programa mínimo de teclado digitado pela Ponte, sem laço ou carga, revisão 3/1010 bytes na nuvem; backup selado próprio confirmado. Projeto próprio infantil 01M8KDEDP5GMQ9FQ23CN2XKCK0: revisão 1/587 bytes já confirmada pela sessão estudantil normal. Ambos aguardam executar/reabrir com a imagem nova e depois limpar somente esses ids. A sessão de suporte temporária foi encerrada (logout 200) e contextos redundantes fechados; sessão normal do usuário e abas originais preservadas. Sem processo pesado local.

### Typecheck da integração — 2026-11-29T11:54:00.543Z

CI 46252401040, job 141313592975: três TS2345 no pacote Institutions, dois no patch da fixture de isolamento sem codeId/childName e um na inferência da lista de headers (membros opcionais undefined). Mesmos trechos ainda presentes na sucessora concorrente 3d321857c. Produção candidata não contém essa frente e passou integralmente. Correção restrita aos testes de staging: patch completo tipado com o código real da inscrição semeada e nome de tentativa, mais array Record<string, string>[] explícito, sem casts, mudança de contrato, SQL ou autorização. Prova dirigida e CI integral serão feitos nos runners. Nenhum deployment iniciado/cancelado por esta falha; não contar 12/13 como qualificação.

### Prova dirigida aprovada e outra asserção de staging — 2026-11-29T12:03:39.759Z

Run 46259650416 aprovado: reproduziu exatamente os três TS2345 em 3d321857c; a correção 2f2c758e3 passou typecheck e 32 testes (HTTP e Postgres real, zero falha). A nova integração preserva também a9fcfe12d/curso A Tartaruga, sem mudanças nas quatro autoridades funcionais LG07. CI 46253036145 da outra frente falhou no build Kids por TS2531 em conta-planos.test.tsx:325: childAccessLine retorna string | null e a asserção chamava replace sem guardar null. Ajuste mínimo usa ?.replace e conserva a comparação exata, sem alterar a função ou regras do plano. Fonte corretiva cfdce094b na branch de integração; prova Kids dirigida em runner pendente. CI 46259977473 (8cfeab41e, anterior a esse último ajuste) permanece pendente atrás da fonte já sabidamente inválida. Não publicar essas fontes incompletas; encerrar só validações substituídas sem deployment iniciado, após comprovar sucessora/preservação.

### Nova dependência gerada na integração — 2026-11-29T12:16:38.257Z

CI 46260669589, global 141339554632, bloqueado em check:validation-profile antes do Docker: Contrato playtest Python desatualizado. A entrega concorrente f24bdf0c9 introduziu moldaContentFingerprint no módulo compartilhado e um new Set global. Hipótese a provar: essa inicialização impede a eliminação da função não usada no bundle Python. Diagnóstico remoto 43ad8d491 conserva o gerador/entradas/perfil e troca temporariamente só esse conjunto por literal readonly para comparar os bytes exatos e testar as impressões digitais existentes. É experimento, ainda sem correção de produto ou liberação. Não excluir arquivos do fingerprint, não anunciar perfil aprovado e não alterar o Worker/imagem Python de produção.

### Estratégia após a dependência concorrente — 2026-11-29T12:26:45.276Z

O diagnóstico de restauração de um único módulo (46261656554, job 141342496531) passou o verificador inteiro, sem alterar perfil/arquivos gerados. A tentativa anterior só com array (46261388975) continuou vermelha: não tratá-la como correção. Solução de fronteira em a3fc0c6b2: manter a função nova do Molda num módulo próprio/subpath, atualizar seu consumidor de teste e documentação, e restaurar content-fingerprint.ts exatamente ao blob 9d7fd0863b6e4f505688dec3305cd4e8da004465. Uma função Molda, sem alias no barrel compartilhado ou cópia do algoritmo. CanonicalJson/sha256Hex permanecem únicos.

Para evitar descobrir tipos só no fim da suíte longa, a qualificação dirigida da fonte real verifica primeiro os contratos/perfil sem regenerar e as impressões digitais; em runners separados, checa core, members, molda, studio, member-shell, community, community-kids, admin, institutions, api-gateway e funnel. Isso complementa o CI integral obrigatório, não o substitui. Todos os builds/typechecks/testes seguem exclusivamente no GitHub. O lote 16 concorrente foi preservado na integração; nenhuma alteração dessa frente entra na candidata de produção LG07.

### Coordenação confirmada pela usuária — 2026-11-29T12:37:12.674Z

A outra sessão ainda conclui o bloco de aula do Molda no Admin e nas comunidades. Não completar essa mesma frente aqui nem relaxar seus testes de conformidade. O preflight de a3fc0c6b2 encontrou: mapa de estados sem MOLDA_GATE_NOT_SUBMITTED no member-shell; conformidade Admin ainda sem o tipo molda; conformidade Kids ainda sem lesson-molda. São dependências da frente concorrente, não da candidata LG07. Manter os fixes independentes em integration/lg07-institutions-types-20261129 (b121159a4), qualificar a anotação da fixture de cortesia e aguardar a conclusão/integração das telas antes da nova rodada canônica. Sem merge/ativação de produção até o aceite real.

Provas independentes: 46262650629 tem Institutions e Funnel aprovados (80 e 45 testes, zero falha), mas o job contracts falhou apenas no probe executado em pacote sem dependência Core; perfil imutável e 18 fingerprints passaram. Não chamar o workflow inteiro de aprovado. Probe corrigido separado 46262974560 aprovado, consumidor member-shell com dependência Core declarada e um único export público da função Molda. Nenhuma imagem/perfil/critério modificado.

Pontos de integração para retomar após a outra frente: member-shell/src/components/lesson-section-status.tsx precisa representar MOLDA_GATE_NOT_SUBMITTED; conformidades Admin/Kids devem acompanhar a implementação real do tipo molda e do armazenamento lesson-molda, sem apenas afrouxar expectativas. O cálculo novo de conteúdo é importado unicamente de @sistemazero/core/creations/molda-content-fingerprint. As correções independentes e recibos estão em integration/lg07-institutions-types-20261129, cabeça documentada 65c891670; nenhum desses trabalhos concorrentes entra na candidata de produção 4ee6245d5.

### Telas recebidas e integração retomada — 2026-11-29T13:06:41.909Z

Admin 71542e817 e comunidades 1336eadb2 chegaram à staging, junto com Minha primeira peça e o ajuste de vagas de arte; preservados até fffc5d54b. Merge em 6322ad49a: todos os commits conservados, um conflito só na anotação de courtesyAnswer resolvido adotando o tipo explícito equivalente da sessão responsável. Três consumidores novos de moldaContentFingerprint foram atualizados ao subpath próprio (lesson-molda-draft.ts, molda-block.tsx e molda-lesson.test.ts), sem reexport paralelo no barrel. Nenhuma funcionalidade da outra frente foi reimplementada.

A qualificação dirigida da integração recebida verifica perfil sem regeneração, impressões digitais e consumidores Molda/BFF; tipos de core, members, molda, studio, member-shell, community, community-kids, admin e api-gateway em runners separados. Depois segue CI canônico integral, sem dispensar nenhum gate ou aceite publicado. Candidata de produção e Worker/imagem Python continuam intactos.

### Integração completa no CI canônico — 2026-11-29T13:19:21.876Z

Fonte `aba6fa633d5ed131e095479e77e641f34b3027d8`, [CI 46266385789](https://github.com/informach/sistema-zero/actions/runs/46266385789), tentativa 1. Preserva fffc5d54b e todas as entregas concorrentes recebidas. Os dez grupos dirigidos de 46265669279 passaram. A validação substituída 46263978023 já falhara no perfil Python e no tipo de fixture da cortesia; foi encerrada apenas após confirmar sucessora enfileirada, ancestralidade integral e ausência de implantação. Ambos os pontos estão corrigidos e qualificados; nenhum deployment cancelado. Publicação de staging e produção continuam condicionadas ao CI integral e aceite real.

### Lint isolado e prova concorrente preservada — 2026-11-29T13:27:48.991Z

O CI 46266385789 bloqueou antes da publicação por um erro de formatação. Diagnóstico remoto [46267167464](https://github.com/informach/sistema-zero/actions/runs/46267167464), job 141359597897, identificou somente a asserção de art-slots-course.test.ts:296. Correção 9962ba075 altera apenas quebras de linha; comparação e regra mantidas. Conferência leve de um único arquivo, com biome.json e .gitignore exatos, aprovada em 19 ms; nenhuma suíte/build/typecheck local. Integração 5b1cd0084 preserva também a prova de navegador Molda → jogo recebida em 159c7f688/5cc082396. Nova rodada canônica integral obrigatória antes de qualquer publicação.

### Diagnóstico da suíte e ensaio Molda — 2026-11-29T13:56:41.765Z

CI staging 46267585687 bloqueado por dois testes: timeout de 15 s no wrapper de ajuda ao vivo (inalterado) e seletor ambíguo no novo ensaio Molda. Quatro comparações isoladas de 46269735834 passaram nas duas fontes, sem alterar prazos/asserts. Correção c89ee0fa3 usa o título exato do manifesto no seletor e preserva a atualização de gravidade recebida em 1a5970a23. Prova dirigida 46270018738 executa a suíte canônica de pacotes com rastreamento do filho e os três percursos reais de vagas de arte. Produção permanece LG07 desligada, candidata 4ee6245d5 aprovada 13/13.

### Cabeçalho composto confirmado no artefato — 2026-11-29T14:01:33.168Z

A correção inicial c89ee0fa3 falhou na prova 46270018738, job 141368597731: o nome acessível completo é a aula, uma vírgula e o título da parte. Fonte b7cc8b8ab usa regex ancorada conferindo Conhecer o Molda e fazer a peça e Faça a sua peça, com espaços flexíveis apenas na separação. Sem first(), remoção de asserções ou alteração de prazos. Pinta passou nos dois percursos dessa rodada; Molda é repetido integralmente com eles em 46270468331. A prova de serviços/timeout da mesma rodada continua independente em execução.

### Vagas de arte aprovadas e ordem de alternativas — 2026-11-29T14:06:40.583Z

Os três ensaios reais Pinta/Molda → Estúdio passaram em 46270468331 (3/3, job 141370012811), com cabeçalho composto corrigido em b7cc8b8ab. O timeout de rascunhos não reapareceu nas quatro comparações nem na suíte instrumentada (Kids 1901/0; wrapper 761 ms). Essa suíte falhou no Core pela proporção de alternativas corretas após a revisão de gravidade (37/124). Fonte 352ce6226 conserva a alternativa correta na primeira posição da questão altura, com mesmos textos/explicação e fonte/manifesto correspondentes; verificação dos gerados e suíte canônica sem instrumentação em 46270940283. CI completo/publicação/aceites LG07 ainda pendentes. Produção segue desligada, candidata 4ee6245d5 aprovada 13/13. O ajuste de alternativas está restrito aos arquivos de autoria e manifesto; nenhuma aula foi importada, editada ou publicada no Admin. A proporção exigida e todas as asserções/prazos são mantidos. A instrumentação existiu somente no checkout de diagnóstico do runner, sem entrar na fonte do produto.

### Prova original e preparo corrigido do operador — 2026-11-29T14:14:43.055Z

46270940283 confirmou gerados exatos, 11 testes de distribuição e 18 contratos da aula. No job de serviços, Kids 1901/0 (wrapper original 676 ms) e Core 3961/0 passaram; não há correção de produto ou prazo no wrapper. A parada em live-recorder foi executável Chromium ausente no workflow dirigido, omitido ao preparar essa prova. Operador 802a212c5, run 46271617889, inclui o Node 24 e o preparo canônico de mídia/Chromium, com sandbox mantido. O CI de produto já continha esse preparo. Nenhum deployment iniciado/cancelado por essas falhas; todas as fontes concorrentes preservadas.

### CI consolidada e substituição confirmada — 2026-11-29T14:18:36.135Z

Fonte consolidada `c3af84825b051bf694f48ac90d90287cc05e1280`, [CI integral 46271756573](https://github.com/informach/sistema-zero/actions/runs/46271756573), tentativa 1. A predecessora 46268618767 falhou efetivamente no Core (37/124), conforme log do job 141369235974; encerrada somente após conferir fonte integral preservada, sucessora enfileirada, provas de conteúdo/fluxos e ausência de implantação iniciada. Intenção/ACK privados registrados; nenhum deployment cancelado.

### Escopo da prova suplementar — 2026-11-29T14:32:24.796Z

A prova dirigida 46271617889 aprovou 45 pacotes, incluindo os alterados, e falhou depois no studio-runtime: 426 testes passaram e 25 falharam porque runtime/node_modules não fora instalado no operador (Three, Vite e TypeScript ausentes). O CI canônico já contém npm ci pinado e instalação do Chromium próprio do executor. A prova complementar 393531c51 executa só studio-runtime, tui e ui com essas dependências, sem repetir os 45 pacotes, mudar versões ou desabilitar testes. Não chamar o workflow anterior inteiro de aprovado. A rodada canônica c3af84825/46271756573 continua obrigatória.

### Provas dirigidas dos pacotes completadas — 2026-11-29T14:36:49.099Z

Provas dirigidas da integração concluídas: 45 pacotes aprovados em 46271617889 e os três restantes em 46273293958 (runtime 451/0, TUI 7/0, UI 135/0; skips padrão preservados). O primeiro workflow inteiro permanece falhado por preparo incompleto do operador; não o contar como CI aprovado. Gerados exatos e 11+18 contratos em 46270940283; vagas de arte Pinta/Molda 3/3 em 46270468331. CI canônico 46271756573 da fonte c3af84825 continua em execução, com 12 grupos paralelos aprovados; o job geral está nos testes do Estúdio, sem falhas na leitura de 14:58 UTC. Publicação e aceites ainda pendentes. Candidata de produção 4ee6245d5 aprovada 13/13; LG07 desligada, campanhas e Python preservados. O resultado do runtime inclui 54 skips já definidos pelo escopo padrão; Docker, Python real, banco e plataformas são conferidos nos passos próprios do pipeline obrigatório, sem novos skips/relaxamentos.

### Encerramento do operador de tipos — 2026-11-29T15:22:42.211Z

Preflight de tipos: a primeira execução 46277608269 comprovou 13 scripts sem erro no grupo 3, mas o operador falhou ao interpretar seu terminador heredoc; não é workflow aprovado. O encerramento foi corrigido e conferido após roundtrip YAML em 0d3fda835. A execução 46278048051 repete somente os 52 scripts de tipos em quatro grupos, preservando a prova DB original em andamento e o CI canônico obrigatório. Nenhuma mudança de produto, asserção ou prazo.

### Bancos reais antecipados — 2026-11-29T15:27:14.300Z

A sequência completa dos bancos reais do CI passou na fonte 2cb60e9ff, job 141392295335 da execução 46277608269: 1229 testes Bun e um ensaio Pensa nativo aprovados, zero falha, com os 100 skips padrão preservados. Members teve 598/0; a expectativa de restauração Molda está corrigida. Migrações, transações, isolamento de instituições, catálogo/pagamentos, Helpdesk, Marketing e Auth rodaram em PostgreSQL descartável no GitHub. O workflow inteiro não está aprovado: seus jobs de tipos pertencem ao operador com heredoc incorreto; a rodada corrigida 46278048051 é independente. CI canônico/publicação/aceites continuam obrigatórios.

### Tipos antecipados: fixtures e capacidade do runner — 2026-11-29T15:36:55.209Z

A antecipação de tipos encerrou em 46278048051: 50 dos 52 scripts passaram; Hub apontou três erros nas fixtures novas e Members excedeu o heap de 6 GiB do CI. Não chamar essa rodada de aprovada. Correção Hub 09907b9e4 usa tuplas literais, exige o mural parceiro criado e tipa os cinco cabeçalhos restritos; mesmas asserções e regras. Verificação leve apenas dos dois arquivos passou (40/26 ms); tipos e Postgres real estão no GitHub 46279331976. A medição Members compara c3af84825 e 2cb60e9ff com estatísticas do compilador e pico de memória; a prova anterior 46265669279 já usava 8 GiB, enquanto o CI canônico reserva 6 GiB. Medir antes de ajustar a capacidade; sem excluir arquivos, desativar verificação ou alterar testes.

### Tipos e memória medidos — 2026-11-29T15:40:33.238Z

46279331976 concluiu com sucesso: Hub 09907b9e4 passou typecheck, sete integrações e seis casos PostgreSQL real, sem falhas. Members passou integralmente nas fontes c3af84825 e 2cb60e9ff com estatísticas: RSS máximo 7.215.168/7.218.484 KiB, heap usado 7.031.193/7.025.967 KiB; 1,32 milhão de tipos e 5,36/5,38 milhões de instanciações. O diagnóstico usou teto 10 GiB para medir; a configuração canônica passa de 6 para 8 GiB (capacidade já usada em 46265669279), mantendo um compilador por vez no runner de 16 GB. Nenhuma exclusão, relaxamento de tipos, prazo ou asserção. O CI integral da fonte corrigida permanece obrigatório antes de publicar.

### Nova validação canônica após prova antecipada — 2026-11-29T15:42:01.839Z

Nova fonte c4f4f76b06f2bc51af1cf099412e3e00988d7e55, CI canônico 46279748756: contém todos os commits de 2cb60e9ff, fixtures Hub 09907b9e4 aprovadas e capacidade medida do runner (8 GiB). A execução anterior 46276043006 foi encerrada apenas após comprovar os três erros de tipos na mesma fonte pelo preflight 46278048051, sucessora enfileirada, ancestralidade integral e ausência de deployment iniciado. Não houve falha canônica de tipos nessa rodada anterior: ela foi substituída antes desse passo; o erro foi antecipado na prova equivalente. Intenção/ACK privados registrados. Nenhum deployment cancelado e nenhum gate dispensado.

### Comando exato do Members aprovado — 2026-11-29T15:45:22.009Z

O comando exato do Members, sem flags diagnósticas, passou na fonte c4f4f76b0 com o heap canônico de 8 GiB: 46279875909, job 141399390848, conclusão success. Assim os 52 scripts de tipos têm provas dirigidas aprovadas (50 de 2cb60e9ff, Hub corrigido e Members c4); são provas em rodadas distintas e não substituem o CI integral de c4. O workflow 46278048051 continua falhado no registro histórico. Novas revisões das telas e cursos recebidas em 2cb motivam repetição dirigida dos três percursos de arte e dos cinco passos canônicos de conteúdo, sempre nos runners.

### Fluxos e conteúdos da fonte atual aprovados — 2026-11-29T15:48:51.866Z

Fonte c4f4f76b0: 46280070776 (job 141400003561) aprovou novamente os três percursos reais Pinta/Molda → Studio após o full review das telas. 46280150461 (job 141400255919) aprovou os cinco passos de cursos copiados exatamente do CI: manifestos, falas ElevenLabs --check, roteiros, testes/guardas e tutoriais. Mesmos preparos de navegador/mídia e asserções. São provas dirigidas em fixtures/arquivos versionados; não são aceite do aplicativo publicado. Nenhuma aula importada/publicada, nenhum curso/progresso real alterado. CI canônico 46279748756 segue obrigatório.

### Conflito de posição na fixture real — 2026-11-29T16:28:31.033Z

O CI 46279748756 encerrou com 12 grupos paralelos aprovados e uma falha no DB Members: a fixture acrescentada pelo Molda ocupa sort_order=3, mas o caso de herança do responsável ainda tentava criar outro bloco ativo na mesma posição. Erro real 23505 em lesson_blocks_lesson_sort_order_uq, antes de executar a restauração. A prova DB antecipada passara porque o banco compartilhado nem sempre tinha esse índice naquele ponto; a ordem dos arquivos não é contrato. Correção ba43f5c79 muda o bloco adicional para posição 5 e reproduz na própria preparação o índice parcial real da migration 0081 (archived_at is null), com a coluna nullable correspondente. Sem alteração no serviço, migration, banco remoto ou asserções. Workflow dirigido de vermelho/verde e sequência DB inteira usa PostgreSQL descartável no GitHub; nova CI canônica obrigatória. Candidata de produção 4ee6245d5 continua 13/13 e desligada; nenhuma publicação de staging/produção pela LG07.

### Retomada canônica e preparo completo do executor — 2026-11-29T16:37:28.495Z

A cópia exata da fixture inválida também estava em bfe1d98b7. Após prova 23505 isolada, sucessora 6062c44f2 enfileirada, ancestralidade integral e ausência de deployment de provedor, a validação 46282583753 foi encerrada; intenção/ACK privados preservados. A nova CI 46284221561 iniciou. A pasta DB Members passou 598/0 com o índice real; o workflow inteiro 46284113807 falhou depois porque o operador omitiu a revisão Chromium1248 do Pensa. Instalação copiada exatamente do passo canônico Preparar o Chromium exato do executor Pro fora da imagem; nova sequência completa 46284957392, sem alterar produto, deadline ou asserção. Novas cenas Meu Jeito/Palco recebidas motivam tipos 52/4 grupos e arte na fonte606; cursos/Palco passaram1186/0 com21 skips já definidos.

### Provas dirigidas atuais concluídas — 2026-11-29T16:46:55.321Z

Fonte 6062c44f2: todos os 52 scripts de tipos passaram em 46284368509 (quatro grupos, heap8GiB, mesmos checks). A sequência DB inteira passou em 46284957392: 1229 testes Bun e Pensa nativo1, zero falha, 100 skips padrão; Members598/0 com índice real garantido. Arte3/3 passou em 46284735282 e cursos/Palco em 46284273202 (1186/0,21 skips padrão). Todos são workflows concluídos com success na fonte atual. O workflow anterior 46284113807 segue falhado por omissão do Chromium exato no operador, embora Members já estivesse verde; não apagar esse resultado. CI canônico46284221561, implantação e aceites de endpoint/conta continuam obrigatórios, separados dessas provas dirigidas.


### Tipos finais canônicos — 2026-11-29T17:28 UTC

O CI canônico 46284221561 passou todas as etapas de banco, incluindo a restauração Members corrigida e o Pensa com API/PostgreSQL reais; o job geral está no typecheck final de todos os pacotes, sequencial e com 8 GiB, e os outros 12 grupos estão aprovados. A prova dirigida adicional de cenas compartilhadas passou 32/32 em 46286280769. Leitura somente de produção às 17:26 UTC confirmou Cenários aberto, Regiões ligadas e uma única distribuição Python ativa (2026-11-28-cenarios-1), catálogo 1d2224e29fd44e80811c276ba597807017b43b3541d8763a74808719e839c38d. Publicação e aceites reais da LG07 ainda pendentes; nenhum processo pesado local.


### Validação integral aprovada, publicação iniciada — 2026-11-29T18:01 UTC

A fonte integrada 6062c44f270d4d55e4e0d5356cf3d3dbb13b80c2 passou os 13 grupos de validação do CI canônico 46284221561, tentativa 1. O job geral concluiu todas as suítes, bancos e o typecheck sequencial dos 52 pacotes. A onda automática de implantação em staging iniciou no job 141439802446; o workflow inteiro ainda está em andamento e não deve ser marcado como sucesso antes de terminar a publicação. Provas dirigidas atuais também aprovadas: tipos 52, bancos 1229 + Pensa nativo, arte 3/3, cursos/Palco 1186 e cenas compartilhadas 32. Candidata de produção 4ee6245d5 aprovada em 13/13, base main 7fe1073a8 reconferida às 17:57 UTC. LG07 ainda desligada em produção. Faltam publicação e aceites reais de staging, promoção dos dois apps e aceite/limpeza finais. Nenhum processo pesado local.


### Falha do reconciliador de caminhos — 2026-11-29T18:13 UTC

CI 46284221561: os 13 grupos de validação passaram na fonte6062c44f2; o workflow inteiro terminou em failure no job de publicação141439802446. Falha reproduzida no código: watchPathsPatch rejeita o Members porque falta seu ID na lista fixa, embora a IaC agora acrescente /packages/molda/** aos caminhos de build. O plano tinha somente Admin/Members build.watchPatterns; a falha ocorreu antes de qualquer commit de configuração ou deploy de aplicativo e a consulta remota confirmou staged=null. Correção mínima prevista: reconhecer o ID já existente do Members, mantendo todos os guards de ambiente/árvore/base e mudanças exclusivas de watchPatterns; prova vermelha/verde e reconciliação de configuração exclusivamente no GitHub, skipDeploys=true, com intenção/ACK. Retomar apenas a publicação da mesma fonte qualificada após ler o estado real; os 13 grupos aprovados permanecem prova válida dessa fonte. Produção LG07 continua0/0, sem promoção.


### Reconciliação concluída e retomada em fila — 2026-11-29T18:24 UTC

A prova 46294006996 reproduziu a recusa na fonte antiga e passou na correção. A seleção inicial do Bun incluiu as cópias do teste no checkout qualificado e na pasta do operador: 16 execuções correspondem a oito casos distintos. A seleção por caminho exato foi corrigida; 46294847406 passou os oito casos, zero falha, 24 asserções, sem nova escrita de configuração. O operador 46294244821 confirmou a operação commitChanges/f634cff6-aafb-4804-8b69-172fad4e946e/e2ea184d-cc16-4223-8266-1377e5a2b0d7, somente dois build.watchPatterns, skipDeploys=true, plano final com zero mudanças. A tentativa 2 de 46284221561 retoma apenas o job de publicação; os 13 grupos da tentativa 1 continuam preservados na mesma fonte. Se a integração mais nova iniciar uma publicação antes dessa retomada, encerrar somente a retomada própria ainda pendente e qualificar a fonte nova, evitando regressão de staging. Nenhuma outra sessão foi cancelada.


### Qualificação por responsabilidade após substituição externa — 2026-11-29T19:17 UTC

A tentativa 2 de 46284221561 falhou exclusivamente quando o monitor viu f97d736e de Instituições ser retirado por uma publicação externa mais nova. Não repetir essa onda para sobrescrever a outra sessão. O workflow 46299659680, fonte f218753d2, executou a leitura dos ACKs originais: vinte deployments próprios em6062c44f2 e Instituições6f247e01 em a6ac0178f, descendente da fonte qualificada. O monitor canônico foi usado por coorte, seguido de leitura de uma única instância ativa por serviço e confirmação dos predecessores dos dois apps e do deployment antigo de Instituições como REMOVED. Prazo original dos apps mantido até19:50:04UTC; nenhuma escrita de provedor. Os 13 grupos aprovados e a barreira publicada versão3 foram conferidos no histórico original. O gate dessa liberação exige essa prova completa e seu workflow aprovado se o CI histórico estiver falhado; outros serviços, erros, fontes, ausência de testes ou instâncias antigas continuam recusados pelos testes do qualificador. Não se declara o workflow histórico aprovado nem se promove código de Instituições para produção. Aceites públicos e das contas continuam obrigatórios antes de ativar produção.
