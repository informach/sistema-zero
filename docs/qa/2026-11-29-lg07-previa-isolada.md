# LG07 — aceite da prévia isolada do Estúdio

Estado em 29/11/2026, 09:10 UTC: **em execução; produção ainda não ativada**. A qualificação e a correção dos navegadores rodam exclusivamente no GitHub. Localmente houve edição/Git, consultas/transferências pequenas e aceite leve publicado; a formatação dos dois arquivos editados levou 25 ms, sem suíte/build/typecheck local.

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
- Staging: Community 3cdb9073 e Kids f705293b, fonte publicada e11323a5c. Integração LG07 sobre 378b1a876 conserva famílias/Instituições e espera a fila canônica de CI/publicação; não cancela nem substitui a onda de outra sessão.
- Worker: código/handlers, bindings, imagem por digest, pools 5+5 saudáveis, cron e seletores Python capturados antes da alteração. A futura operação configura somente as quatro origens adultas/infantis canônicas e seus aliases Railway; não recompila imagem local.
- LG06 permanece aberta, com Python 2026-11-28-cenarios-1 único ativo. Funnel/Referrals conservam seus deployments e fonte comercial 5400ea1d1, fora do CSV da LG07.
- QA de conta: somente um projeto próprio criado; backup conferido pela leitura selada v2 e lista dos 22 projetos anteriores guardados privadamente. Executar/reabrir e limpar o próprio projeto ainda pendentes. A aba Pinta existente permanece intocada.

## Critérios ainda pendentes

Navegadores e CI canônico completos; fonte corrigida publicada em staging e aceite conectado; binding de origens do Worker de produção, plano/merge e publicação dos dois apps; prova pública de produção e aceite de conta com reabertura; backup/limpeza próprios e conferência final LG06/campanhas. Encerrar a LG07 somente após esses resultados.
