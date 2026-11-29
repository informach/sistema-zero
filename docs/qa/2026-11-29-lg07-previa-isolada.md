# LG07 — aceite da prévia isolada do Estúdio

Estado em 2026-11-29T11:54:00.543Z: **candidata de produção aprovada 13/13; integração de staging bloqueada por três erros de tipos em dois testes preexistentes de Instituições; LG07 ainda desligada em produção**. Correção mínima preparada sobre a sucessora concorrente, com provas dirigidas/CI completo pendentes. Nenhuma imagem nova LG07 foi publicada.

[Plano de execução](../superpowers/plans/2026-11-29-lg07-previa-isolada.md) · [quadro de liberações](../plans/2026-11-23-plano-de-liberacao-gradual.md).

## Execução e limites

- Instalações, builds, typecheck, suítes e programas hostis exclusivamente no GitHub Actions. Nesta máquina: edição/Git, metadados/transferências e aceite leve dos aplicativos publicados. Nenhum processo pesado local nesta etapa.
- Uma página/executor canônicos do Core, sem seletor de versão. Chromium/Firefox recebem a página pelo Worker; WebKit, incluindo navegadores iOS, recebe os mesmos bytes no caminho fixo /v1/classic-shell/1.html do host. O jogo continua no sandbox opaco, sem allow-same-origin.
- WebKit qualificado funcionalmente para renderização, teclado e Parar; iframe não oferece isolamento completo de CPU nessa engine. Não houve homologação de aparelhos físicos: pertence à LG09.
- Sem COEP global, mudança de política de aulas/vídeos, formato de projeto, catálogo ou distribuição Python. A entrega do host usa a chave operacional existente, não outra opção autoral.
- Nenhum curso, post, mensagem, acesso, perfil ou progresso alterado. Só quatro projetos próprios de QA, com backup; limpeza final pendente. Aba original do Pinta preservada.

## Correções comprovadas

**Perfil conectado.** StudioCore fornece PRIVATE_REGIONAL_PROJECT a todo perfil conectado, inclusive projeto vazio. PreviewIframe recusava a casca ao receber esse escopo; o playground sem perfil não expunha o defeito. A correção separa identidade/admissão do transporte: preserva hashes/pixels, limites, cancelamento por perfil, documento confirmado e restrições do adaptador/publicação isolada obrigatória. A casca recebe o documento autossuficiente por mensagem e não o guarda no Worker.

**Foco WebKit.** Na entrega entre origens diferentes, o listener canônico de foco e seu timer executavam, mas a engine recusava focar o jogo sem interação anterior. Timers, captura, callbacks síncronos e delegação antecipada não resolveram. A comparação real HTTPS comprovou que os mesmos bytes na origem do host recebem foco automaticamente e ArrowUp nativa/trusted. A solução escolhe a origem de entrega automaticamente, mantendo o executor, sandbox e protocolo existentes; não exige clique adicional do aluno.

**Fronteira imutável.** Seleção por user-agent, headers e resposta pública fixa pertencem ao member-shell. Core src/studio e studio-runtime foram restaurados aos bytes exatos da main LG06. A checagem de perfil imutável passou sem regeneração, exclusão de arquivos da assinatura ou troca da imagem Python. A rota só serve a página pública fixa; fora de /api, não provoca rotação de sessão ou gates de mutação estudantil. Políticas das APIs permanecem intactas.

**Preparação Ubuntu.** O preparador removia um espelho EC2 saudável; timeouts na origem substituta mantinham índices antigos e causavam libspeex1 404. A correção conserva o espelho/failover do runner e exige APT::Update::Error-Mode=any. Não relaxa assinaturas, chaves, TLS ou critérios de testes.

## Evidências dirigidas no GitHub

| Prova | Resultado final observado |
| --- | --- |
| [Perfil, vermelho 46245126379](https://github.com/informach/sistema-zero/actions/runs/46245126379), job 141290646538 | Quatro testes anteriores passaram; os cinco novos falharam exatamente na ausência da casca |
| [Preparação Ubuntu, vermelho 46245749957](https://github.com/informach/sistema-zero/actions/runs/46245749957), job 141292609667 | Oito passaram/três falharam antes da correção; contratos do componente já verdes |
| [Ubuntu, verde 46245963348](https://github.com/informach/sistema-zero/actions/runs/46245963348), job 141293360922 | 11/11; instalação real dos navegadores voltou a funcionar nos runners |
| [Comparação WebKit 46250229516](https://github.com/informach/sistema-zero/actions/runs/46250229516) | Nove variantes entre origens falharam; mesmos bytes na origem do host passaram, foco em 64 ms e ArrowUp isTrusted=true. Diagnóstico, não aceite publicado |
| [Três engines 46250952796](https://github.com/informach/sistema-zero/actions/runs/46250952796), fonte 35c54224e | Concluída com sucesso: contratos, Ubuntu e Chromium/Firefox/WebKit. Chrome 141309037115; Firefox 141309037134; WebKit 141309037139 |
| [Fronteira e endereço finais 46252067450](https://github.com/informach/sistema-zero/actions/runs/46252067450), fonte 84b073635 | Concluída com sucesso: perfil imutável sem regeneração, 131 contratos, Ubuntu e WebKit no endereço definitivo. Contratos 141312497484; WebKit 141312497431 |

Os 131 contratos dirigidos cobrem Core 12, host 14, Worker 4, CSP 5, regional/perfil 13, prévia 50, gravação 15, tripwire 7 e preparação 11. Os testes de navegador cobrem Parar/recomeçar, teclado, mensagens forjadas, descarte de documentos/recursos, gravação antes de Rodar e aulas protegidas. Programas hostis rodam somente nas engines previstas pela especificação, nos runners.

O WebKit final usa fixture da página canônica no host: recibo HOST_SHELL_FIXTURE_PASSED, hostedShellQualifiedHere=false. Não é prova do endpoint ou aplicativo publicado. Chromium/Firefox já passaram na rota real do Worker em rodadas anteriores; a rodada pública final repetirá as três engines com as imagens novas. Firefox usa fission.webContentIsolationStrategy=1; teclado nativo é comprovado pelo caso WebDriver existente, não pelo Juggler da fixture pública.

## Fontes e publicação atual

| Item | Fonte / estado |
| --- | --- |
| [PR 303](https://github.com/informach/sistema-zero/pull/303) | Candidata isolada 4ee6245d522fc887e5c8d9154e458a6b97954ec8, sobre main 7fe1073a8 |
| [CI candidata 46252398620](https://github.com/informach/sistema-zero/actions/runs/46252398620) | Tentativa 1 concluída com sucesso, 13/13; job global 141313452007 aprovado |
| [Plano Railway 46252398483](https://github.com/informach/sistema-zero/actions/runs/46252398483) | Aprovado para a candidata final |
| [CI staging 46252401040](https://github.com/informach/sistema-zero/actions/runs/46252401040) | Integração 8e6ce29f12c7c7bb195620745efc0d9eba3a2bdb; tentativa 1 falhou no typecheck de Instituições (três TS2345, dois arquivos de teste). Outros 12 grupos aprovados; publicação recusada |
| Outra sessão em staging | 3d321857c é descendente integral da LG07, preservada como base da correção. CI 46253036145 conserva os mesmos trechos com erro de tipos; não sobrescrever sua fonte |
| Staging ainda publicada | e11323a5c; Community 3cdb9073… e Kids f705293b…, saudáveis. Chave 1/1; ainda contém o defeito do perfil conectado |
| Produção atual | 7fe1073a8; Community 4c5f8c5c… e Kids 30c4dec6…, saudáveis. LG07 configurada 0/0, sem nova implantação. /login dos dois confirma dpl=7fe1073a8 |

A integração conserva famílias/Instituições anteriores. Duas correções pertencem só à staging: leitura opcional de enrollment no commerce.ts (TS18048 pré-existente), e espera da condição real de imagens na cena Kids de 320 px. O trace mostrou geometria correta e imagem 200 ainda não decodificada; a asserção agora aguarda prontidão e informa imagens pendentes, sem retries ou espera fixa. A candidata de produção não promove essas entregas concorrentes.

CIs substituídos já falhados foram encerrados apenas após conferir ancestralidade, preservação da fonte e ausência de implantação iniciada. Nenhum deployment foi cancelado. Falha de perfil intermediária foi corrigida restaurando a fronteira imutável, sem contornar a verificação.

## Preservação operacional

- Produção LG06: Python 2026-11-28-cenarios-1 é a única release ativa; manifesto cd2b449386dfcc7975b29faac0a378f8ce8c4daf222ce02e6de334e721a4a07e e distribuição 6c99885a25325e5abf19af70d46fbee7d91bc8fbc5904791376c987a846a9d31. Cenários/Regiões, elegibilidade Molda e Arquipélago restrito à equipe preservados.
- Worker produção 73a68208-68c2-4062-9721-5d95fa688b34, rota 404 e binding das origens ausente. Worker/imagem/pools/cron/handlers/seletores capturados; operação preparada, ainda não executada. Só poderá acrescentar o binding das quatro origens após staging efetivamente qualificada.
- Código Worker inalterado, etag 396d8ffd2b3bd1dd3e4a6a14e4479ca4b727776c3a646887b179493310a2ce20. Imagem Python/Pro por digest 8a7bef4a…, cinco instâncias saudáveis em cada um dos dois pools. Não há necessidade de novo bundle/imagem para a LG07.
- Campanhas: Funnel 6ca19265-8499-4835-9536-f51baa9c0580 e Referrals 40819834-0d4e-422e-8156-8bf2b56f7d63, fonte comercial 5400ea1d1 ancestral da candidata. Diff da candidata em Funnel/Referrals, runtime e Core src/studio: nenhum.
- A futura onda de produção seleciona somente community,community-kids, por merge commit e workflow canônicos, com SHA completo, CI integral e plano conferidos. Intenção/ACK/readback antes e depois de cada mutação; não repetir resultado desconhecido.

## Aceite conectado e limpeza

Autenticação normal fornecida pela usuária em quatro sessões próprias: adulto/Kids de staging e produção. Perfis já elegíveis, free-options 200; nenhuma concessão. A sessão temporária de suporte foi recusada para autoria, encerrada com logout 200 e não é contada como prova estudantil normal. Contextos redundantes fechados; sessão original preservada.

| Ambiente / perfil | Projeto próprio | Gravação confirmada antes da nova imagem |
| --- | --- | --- |
| Staging adulto | lg07-qa-stage-20261129 | Revisão 3, 1010 bytes; programa mínimo JS com cor/texto e teclado, sem laços |
| Staging Kids | lg07-qa-kids-stage-20261129 | Revisão 1, 587 bytes; JavaScript de blocos |
| Produção adulto | lg07-qa-adulto-producao-20261129 | Revisão 2, 1024 bytes; programa mínimo JS com cor/texto e teclado, sem laços |
| Produção Kids | lg07-qa-kids-producao-20261129 | Revisão 1, 589 bytes; JavaScript de blocos |

Downloads selados próprios foram conferidos e guardados privadamente em .cache/lg07/private-acceptance/. Baselines: staging adulto 22 ids anteriores registrados; Kids staging 15 registros reais (dez cartões visíveis); produção adulto zero e Kids 13 registros anteriores. Contagens de cartões não equivalem à lista completa do servidor. Acréscimos de outras sessões não autorizam limpeza: remover somente os quatro ids próprios registrados, depois do aceite e backup final.

A reabertura sem dados locais usará contextos próprios, sem copiar IndexedDB/localStorage. Em sessões exclusivas, fechar o contexto antigo antes de transferir somente cookies em memória, evitando duplicar a família de refresh. O adulto de staging compartilha a sessão original: não cloná-la, encerrar a sessão ou fechar o contexto inteiro. Nunca recarregar a aba original do Pinta.

## Critérios ainda pendentes

- [ ] CI integral da candidata e staging; publicação canônica da fonte qualificada, saúde e predecessores conferidos.
- [ ] Endpoint real das novas imagens em três engines no GitHub: página e headers exatos, métodos, seleção SSR por navegador e dpl correspondente; nenhuma interceptação da casca.
- [ ] Staging conectada no caminho novo: Rodar/Parar/recomeçar/teclado, salvar e reabrir; registrar STAGING_QUALIFIED com provas reais.
- [ ] Baseline fresco, binding exclusivo do Worker e flags 1/1; merge e onda de produção só dos dois aplicativos, com recibos e readback.
- [ ] Aceite público de produção nas três engines e conectado nas contas normais, incluindo reabertura sem armazenamento local.
- [ ] Limpar só QA próprio após backup, comprovar preservação dos registros anteriores, Python e campanhas; fechar contextos próprios.
- [ ] Atualizar plano/quadro com fontes, deployments e provas finais; marcar LG07 concluída somente então. Próxima frente ainda pendente depois dela: LG09; LG08 já concluída com LG06.

## Retomada corretiva da integração

A falha 46252401040 pertence às fixtures de Instituições, não à candidata LG07. PendingEnrollmentPatch exige codeId e childName; a fixture agora fornece o código real da inscrição e um nome de tentativa, mantendo as negativas por instituição/conta e a conferência de que a criança ficou intacta. A lista de cabeçalhos recusados recebe Record<string, string>[] explícito, sem relaxar o contrato ou fazer cast. Correção só da integração sobre 3d321857c; contrato, código produtivo, autorização e SQL intactos. Typecheck dirigido vermelho/verde, testes HTTP existentes e isolamento Postgres descartável serão executados no GitHub antes do CI integral da sucessora. Nenhum processo pesado local.
