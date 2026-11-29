# LG07 — aceite da prévia isolada do Estúdio

Estado em 2026-11-29T13:14:12.578Z: **telas Molda recebidas; integração 6322ad49a aprovada nos dez grupos dirigidos de perfil/consumidores e tipos (GitHub 46265669279). Candidata LG07 4ee6245d5 aprovada 13/13. CI canônico integral, publicação e aceites ainda pendentes; produção LG07 desligada e Python preservado.**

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

A prova dirigida [46259650416](https://github.com/informach/sistema-zero/actions/runs/46259650416) concluiu com sucesso: três erros reproduzidos na fonte anterior, typecheck corrigido e 32 testes HTTP/Postgres aprovados, zero falha. Outra asserção da entrega concorrente impedia o build Kids (job 141334437578 de 46253036145, TS2531 em conta-planos.test.tsx:325): a normalização do texto agora guarda o retorno nulo e mantém a comparação exata. Função produtiva e réguas de compra intactas; validação Kids dirigida e CI integral da fonte final ainda pendentes. Curso A Tartaruga recebido em a9fcfe12d preservado na integração; não promovido por esta etapa a produção.

## Fonte final retomada — 2026-11-29T12:09:18.459Z

Integração 9dccdc991f79f83b5c7e178854d64a1c006738ea, CI 46260669589 (tentativa 1). Preserva integralmente a fonte concorrente 3d321857c, o curso A Tartaruga de a9fcfe12d e o bloco de aula Molda de f24bdf0c9. Somente staging recebe essas entregas. Candidata de produção 4ee6245d5 continua aprovada 13/13, sem diferença em runtime/Core src/studio, Funnel/Referrals ou Instituições. A prova Kids [46260246880](https://github.com/informach/sistema-zero/actions/runs/46260246880), job 141338024312, aprovou typecheck completo e 22 testes, zero falha. A validação 46253036145, já inelegível para deploy por falha comprovada, foi encerrada após conferir ancestralidade e provas dirigidas; intenção/ACK privados. Nenhum deployment foi cancelado. Aguarda-se CI integral e publicação da fonte final, sem alegar equivalência a aceite publicado.

## Fronteira do módulo Molda e Python

[46261388975](https://github.com/informach/sistema-zero/actions/runs/46261388975): substituir só a coleção global por array não preservou o contrato; hipótese descartada, nenhum produto alterado por esse experimento. [46261656554](https://github.com/informach/sistema-zero/actions/runs/46261656554): restaurar somente content-fingerprint.ts aos bytes anteriores fez passar todo check:validation-profile, sem regeneração. Isso comprovou a fronteira do acoplamento.

Correção real a3fc0c6b2ce86c555270d675caad8e195048d7c3, sobre 40bff7974 (lote 16 preservado): a função Molda tem uma única implementação em creations/molda-content-fingerprint.ts, subpath próprio, reaproveitando canonicalJson/sha256Hex. O módulo Studio/Pinta fica no blob exato anterior; nenhum arquivo gerado, critério ou imagem alterado. Atualizados consumidor de teste e documentação. A validação dirigida da fonte real e os tipos de 11 pacotes afetados rodam em runners separados antes de retomar o CI integral. Não equivale ainda a qualificação de staging/publicação.

## Dependência externa confirmada

A usuária confirmou que outra sessão ainda conclui as telas do bloco Molda. Os erros de conformidade Admin/Kids e mapa do estado MOLDA_GATE_NOT_SUBMITTED pertencem a essa frente; não foram escondidos nem implementados em duplicidade. A candidata de produção LG07 permanece 4ee6245d5, aprovada 13/13. A integração corretiva b121159a4 fica disponível em branch própria, aguardando as telas antes do CI/publicação.

[46262650629](https://github.com/informach/sistema-zero/actions/runs/46262650629): Institutions job 141345573981 aprovou typecheck e 80 testes HTTP/SQL; Funnel 141345573728 aprovou Astro/typecheck e 45 testes de troca/ciclo. O workflow como um todo ficou vermelho por um probe de import no contexto errado; perfil/contratos exatos e 18 fingerprints já passaram. [Probe separado 46262974560](https://github.com/informach/sistema-zero/actions/runs/46262974560), job 141346573213, aprovado a partir do consumidor member-shell que declara Core; nova função tem um único ponto de importação. Sem novas imagens ou arquivos gerados. Fixture Kids final anotada com ReturnType do simulador: [46263158242](https://github.com/informach/sistema-zero/actions/runs/46263158242), job 141347145421, 16/16 e zero falha. O typecheck do pacote continua pendente das telas Molda; não tratar a prova isolada como aprovação do pacote.

## Integração das telas recebida

Fonte 6322ad49a664a794ac39ee158583ce33f347b99a preserva até fffc5d54b, incluindo Admin/comunidades Molda e os cursos extras. Único conflito: anotação de uma fixture de cortesia; adotado o ajuste equivalente da sessão responsável. Três imports dos consumidores Molda passam ao módulo específico, sem duplicar a implementação ou mexer no contrato gerado. Qualificação dirigida e CI integral/publicação ainda pendentes; nenhum aceite global presumido pela simples chegada do código.

### Integração completa no CI canônico — 2026-11-29T13:19:21.877Z

Fonte `aba6fa633d5ed131e095479e77e641f34b3027d8`, [CI 46266385789](https://github.com/informach/sistema-zero/actions/runs/46266385789), tentativa 1. Preserva fffc5d54b e todas as entregas concorrentes recebidas. Os dez grupos dirigidos de 46265669279 passaram. A validação substituída 46263978023 já falhara no perfil Python e no tipo de fixture da cortesia; foi encerrada apenas após confirmar sucessora enfileirada, ancestralidade integral e ausência de implantação. Ambos os pontos estão corrigidos e qualificados; nenhum deployment cancelado. Publicação de staging e produção continuam condicionadas ao CI integral e aceite real.

### Lint isolado e prova concorrente preservada — 2026-11-29T13:27:48.993Z

O CI 46266385789 bloqueou antes da publicação por um erro de formatação. Diagnóstico remoto [46267167464](https://github.com/informach/sistema-zero/actions/runs/46267167464), job 141359597897, identificou somente a asserção de art-slots-course.test.ts:296. Correção 9962ba075 altera apenas quebras de linha; comparação e regra mantidas. Conferência leve de um único arquivo, com biome.json e .gitignore exatos, aprovada em 19 ms; nenhuma suíte/build/typecheck local. Integração 5b1cd0084 preserva também a prova de navegador Molda → jogo recebida em 159c7f688/5cc082396. Nova rodada canônica integral obrigatória antes de qualquer publicação.
