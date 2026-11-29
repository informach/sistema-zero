# LG07 — aceite da prévia isolada do Estúdio

Estado em 29/11/2026, 10:12 UTC: **em execução; correção WebKit em qualificação remota; produção ainda não ativada**. A qualificação e a correção dos navegadores rodam exclusivamente no GitHub. Localmente houve edição/Git, consultas/transferências pequenas e aceite leve publicado; a formatação dos dois arquivos editados levou 25 ms, sem suíte/build/typecheck local.

## Problema encontrado no produto real

O aceite leve em staging abriu um projeto JavaScript vazio e confirmou sua gravação na conta. Os containers Community/Kids carregaram a chave 1 e o layout serializou a URL correta, porém o iframe continuou direto, sem requisição à casca. PRIVATE_REGIONAL_PROJECT vinha do perfil conectado mesmo sem materiais; PreviewIframe usava sua presença para recusar a casca.

A correção mantém a admissão canônica de materiais, hashes/pixels, limites, cancelamento por perfil e documento confirmado. Só retira a identidade do perfil do critério de escolha do transporte. A casca recebe o documento autossuficiente por mensagem, sem persistência no Worker. Adaptador de origem e prévia obrigatoriamente isolada mantêm seus contratos.

| Prova | Resultado observado |
| --- | --- |
| [Regressão vermelha 46245126379](https://github.com/informach/sistema-zero/actions/runs/46245126379), produto anterior | Quatro testes regionais anteriores passaram; cinco novos falharam exatamente na ausência do src da casca |
| [Contratos 46245749957](https://github.com/informach/sistema-zero/actions/runs/46245749957), job contracts | Aprovado após corrigir o componente e o ACK inicial do harness; perfil normal/privado, projeto vazio, motores 2D/Avançado e recusa do material corrompido |
| Mesmo run, job ubuntu-contracts | Vermelho esperado: oito testes passaram e três expuseram substituição do espelho EC2 e ausência de recusa de índices incompletos |
| [Qualificação completa 46245963348](https://github.com/informach/sistema-zero/actions/runs/46245963348) | Em andamento: contratos, política Ubuntu e três engines; não considerar aprovada antes do resultado |

A casca de laboratório é a página canônica do Core, na outra origem. A prova pública usa a rota real do Worker e um host de QA interceptado, sem dados/conta; esse recibo registra explicitamente que não substitui o aceite no app conectado. Firefox exige o caso WebDriver de teclado nativo; Juggler não o comprova. WebKit tem aceite funcional, sem promessa de isolamento completo de CPU em iframe.

## Infraestrutura dos runners

Os primeiros CIs falharam antes dos testes: o preparador trocava o espelho regional EC2 pelo arquivo central, cujos índices expiravam por timeout. O APT então continuava com listas antigas e tentava baixar libspeex1 já substituída (404). O [diagnóstico 46245375258](https://github.com/informach/sistema-zero/actions/runs/46245375258), job apt-origins, conservou as fontes assinadas do runner AWS e baixou 13,3 MB de índices em um segundo, inclusive noble-security.

A correção preserva o espelho EC2 e a lista de failover fornecida pelo GitHub; conserva a substituição Azure existente. Configura APT::Update::Error-Mode=any para que atualização incompleta encerre o job, incluindo chamadas do Playwright. Não muda chaves, Signed-By, TLS, suítes ou critérios funcionais. Prova verde Ubuntu aprovada: 11/11 no job 141293360922, run 46245963348. Instalação real dos navegadores e qualificação completa ainda em andamento.

## Publicação e preservação

- [PR 303](https://github.com/informach/sistema-zero/pull/303), candidata isolada sobre main 7fe1073a8. A correção funcional inicial é 5869f91de; planos e recibos identificam a fonte final qualificada antes da promoção.
- Produção: Community 4c5f8c5c e Kids 30c4dec6, fonte LG06 7fe1073a8. Chave criada em 0 nos dois, skipDeploys:true, ACK/readback guardados. Nenhuma implantação funcional LG07 até este registro; Worker 73a68208, rota 404.
- Staging: Community 3cdb9073 e Kids f705293b, fonte publicada e11323a5c. Integração LG07 sobre 378b1a876 conserva famílias/Instituições e espera a fila canônica de CI/publicação; preserva toda a fonte concorrente. O CI falhado 46241936215 foi encerrado somente após confirmar ao menos seis falhas de instalação, ausência de publicação e ancestralidade na sucessora 9a91db6d5; nenhuma implantação foi cancelada.
- Worker: código/handlers, bindings, imagem por digest, pools 5+5 saudáveis, cron e seletores Python capturados antes da alteração. A futura operação configura somente as quatro origens adultas/infantis canônicas e seus aliases Railway; não recompila imagem local.
- LG06 permanece aberta, com Python 2026-11-28-cenarios-1 único ativo. Funnel/Referrals conservam seus deployments e fonte comercial 5400ea1d1, fora do CSV da LG07.
- QA de conta: somente um projeto próprio criado; backup conferido pela leitura selada v2 e lista dos 22 projetos anteriores guardados privadamente. Executar/reabrir e limpar o próprio projeto ainda pendentes. A aba Pinta existente permanece intocada.

## Progresso dos navegadores — 09:18 UTC

Run 46245963348: Firefox aprovado, incluindo programas hostis/teclado WebDriver e prova pública das duas origens; recibo baixado e conferido (página/cabeçalhos canônicos, processos encerrados). WebKit passou os dois casos funcionais locais. A prova pública WebKit e o Chromium expuseram preparo incompleto do operador: faltavam a permissão canônica de foco no iframe e SZ_CHECK_CHROMIUM para cobrar todos os objetivos das aulas. Operador corrigido em 6b5ee849d; nova rodada 46246511053 em execução. Não houve relaxamento de teste ou nova mudança no componente.

Candidata canônica 41b34cdf0, CI 46246319949 e plano Railway 46246319911 aprovado. Integração staging 9a91db6d5, CI 46246321406 em execução; código funcional e contratos idênticos à candidata.

## Foco publicado do WebKit — pendência real

A prova 46247305038 passou em Chromium/Firefox. No WebKit, o documento/entrada/sandbox/ciclo passam, mas não há foco no jogo após Rodar, mesmo com gesto nativo e permissões canônicas. O diagnóstico 46248024258 encontrou host e casca com hasFocus=true e a casca com BODY ativo; chamar o foco do iframe interno diretamente permite ArrowUp nativa/trusted. O requisito continua sem aprovação. Coleta da ordem nativa focus/blur em 34a01a8e6; não ativar produção antes de solucionar e repetir o aceite publicado.

O cliente indicado tem perfil Construtor existente; sessão de suporte isolada somente leitura aberta, baseline de dez projetos guardado. Nenhuma autorização de produto ou progresso alterada.

## Critérios ainda pendentes

Navegadores e CI canônico completos; fonte corrigida publicada em staging e aceite conectado; binding de origens do Worker de produção, plano/merge e publicação dos dois apps; prova pública de produção e aceite de conta com reabertura; backup/limpeza próprios e conferência final LG06/campanhas. Encerrar a LG07 somente após esses resultados.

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

Prova vermelha da seleção por engine: 46250653555, job 141308101554, 17 casos aprovados e quatro Safari/iOS falharam exatamente na origem remota. Correção e novos contratos de resposta/método/origem/CSP seguem em 46250952796. A tentativa de criar QA pela sessão de suporte foi recusada; nenhuma criação com o nome próprio foi encontrada no servidor, modo de edição desativado e sessão novamente somente leitura. Essa sessão não será apresentada como prova de autoria estudantil normal.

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
