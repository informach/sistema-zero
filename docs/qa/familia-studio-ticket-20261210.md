# Releitura da intenção nativa do Estúdio

F41. No navegador autenticado, quatro confirmações do mesmo projeto receberam409/STUDIO_SEALED_TICKET_INVALID depois de reservas200. As respostas foram lidas sem extrair cookies, credenciais, URLs de upload ou conteúdo do projeto. Kids e Members estavam no SHAa61e0cc88e (deployments03e0b0d5 e8e66fe2b, ambos SUCCESS), confirmado pelo Railway. Essa saúde não comprovava o salvamento.

O repositório nativo passa as coordenadas SQL do sujeito ao leitor do tíquete. Elas incluem `subjectKind`; o scope do tíquete contém o viewer de armazenamento. A comparação JSON do objeto inteiro recusava o campo extra, mesmo com nonce, prazo e revisão corretos. A confirmação direta nos testes antigos pulava essa releitura feita pelo BFF.

RED e64a9890a9/48691878460/job149669087517: o caso SQL real passou a consultar a intenção depois da reserva, antes de confirmar os bytes. Reproduziu `ticket-invalid` em50ms;7casos passaram e1falhou, sem erro de preparação. A correção compara a intenção com `storageViewer` derivado do próprio contexto autorizado, como a reserva e a confirmação já fazem. Conserva a proveniência institucional de perfis sem conta criadora e todas as verificações de identidade/audiência, nonce, prazo, base e revisão.

A regressão também consulta o recibo confirmado e recusa nonce diferente. A prova de bytes desta suíte é sintética e declarada; R2/BFF e salvamento real ainda precisam de conferência depois da publicação. A rodada274eba84b2/48692310500 passou a primeira releitura, mas encontrou um erro no teste novo de nonce: o helper da suíte recebe uma função e recebeu uma Promise. A rejeição não aguardada interferiu no caso seguinte. Corrigida a chamada para o helper existente em4e5d7d2bf5, sem mudar o produto. Nova rodada GREEN em andamento. Não há alteração de schema ou migração de dados nesta correção.

GREEN4e5d7d2bf5/48692635380/job149671690689:8testes passaram,50asserções, zero falhas,13,39s. O caso completo de Estúdio, com as consultas e negativas acrescentadas, passou265ms. Log `studio-ticket-green-4e5d7d.log`. Workflow temporário retirado após guardar os recibos. CI final, implantação e salvamento real ainda necessários.

Revisão pedagógica relacionada: o guia inclui representação manual de ideias em Faísca/Explorador. O quadro manual do Pensa pode abrir com licença; sua capacidade de planejador e a conversa com IA permanecem sujeitas à idade. O perfil Explorador real mostrou apenas studio/pinta/molda em `tools.capabilities`, e pensa/ai como futuras no Construtor. A disponibilidade do quadro não foi classificada como falha. Comentários antigos que confundiam quadro e planejador foram esclarecidos.13testes focais do core e Kids passaram.

Medida disponível no segundo conector: navegação documental inicial do Kids em `/`, iniciada2026-12-11T01:05:35.994Z, TTFB647ms, FCP1372ms, DOMContentLoaded/load1582ms. O caminho atual era `/criar` por navegação cliente; estes tempos não são atribuídos ao Criar nem ao editor. Os recursos acumulados incluem navegações posteriores e não medem o bundle inicial. Uma amostra existente, sem medição de LCP/INP/p95 ou uso completo do editor.

## Conferência real em11/12,04:44–04:47 UTC

Kids e Members estavam em4b66a87166f8e11069a8c949c3b3387612d34de0, ambos SUCCESS, respectivamente37bec621-6654-4c7d-a6ce-a5d9092b77f7 e6529779d-5924-4703-a70c-d45453cd3ff0. O antecessor4ce estava REMOVED nos dois serviços. A correção F41 é ancestral desse SHA.

No navegador autenticado foi criado um projeto novo de QA, `QA revisão Família 2026-12-11` (01M9HPRB66FRTS4DBCMAXBBV49). Reserva e confirmação nativa passaram200; a interface mostrou «Salvo · Guardado na sua conta». O nome foi alterado pela interface, a página foi recarregada e o projeto apareceu na galeria e reabriu com o mesmo nome e jogo rodando. Após o recarregamento, `seal/head` e `seal/commit` voltaram a200. Não foram apagados dados locais ou projetos anteriores, nem lidos cookies, credenciais ou URLs assinados.

Esta é prova de gravação pelo BFF/R2 e reabertura pela interface com o cache normal do aparelho. Uma recuperação em outro aparelho sem cache não foi exercitada. A versão562719 com as demais correções operacionais ainda aguarda o CI/deploy oficial; conferir a versão final e medir o fluxo utilizável depois. Não atribuir métricas de uma navegação documental anterior ao editor.


Base de desempenho em4b66, aparelho/cache normais, mesmo projeto de QA, três aberturas em05:08–05:09 UTC. Medição armada antes do clique e encerrada automaticamente após título + árvore de blocos visível com13 itens e dois `requestAnimationFrame`:571/468/496ms (mediana496ms). O indicador do host «Rodando» apareceu em679/586/537ms (mediana586ms); esse indicador não prova por si só a renderização completa do jogo. Navegação documental da primeira amostra: TTFB464ms, DOMContentLoaded1058ms, load1128ms. Repetir o mesmo protocolo na versão final; amostra pequena e quente, sem LCP/INP/p95 nem simulação móvel.

Na navegação anterior, de04:47:04.151 UTC em`/estudio`, TTFB622ms, DOMContentLoaded1354ms, load1355ms; recursos de gravação nativa observados no navegador: head485ms, reserve492ms, commit1286ms. São durações do transporte de cada operação, sem somar ou atribuir ao tempo até editar. Nenhum URL assinado foi registrado.

## Conferência após implantação de72f13 (11/12,08:43–08:53 UTC)

O CI oficial48734254266 concluiu com sucesso. Kids e Members publicaram72f13af680ca84d94a0b4f7c049b53de46d401d0
nos deploymentsc8b038ea-4bf5-4dd9-9da1-f2cdca7f2574 e5fc08858-be6c-45d7-a052-9d948cdfa867.
O Gateway conservoueb1a1ed6: não havia alteração em Gateway/Core entre esse SHA e72f13.

No mesmo projeto exclusivo de QA, a troca temporária do nome recebeu head/reserve/commit200,
e a restauração do nome original também:424/506/1324ms, respectivamente. Após navegação
documental, galeria e reabertura, a interface confirmou nome original,13 itens e «Guardado na
sua conta». Cache normal preservado; recuperação sem cache em outro aparelho não exercitada.

As primeiras três medidas de controles/host foram2995/1570,1995/272 e1967/248ms. A investigação
observou requestAnimationFrame nativo com intervalos de991/1000/1000ms, apesar de documento
visível e foco informado. Selecionar a aba no conector restabeleceu intervalos de17ms. Os dados
iniciais foram preservados; não sustentam uma regressão do produto isoladamente.

Três aberturas quentes posteriores, com aba selecionada e cadência conferida em17ms, deram
113/249,92/140 e107/147ms, medianas107/147ms. A base anterior não registrou cadência dos frames;
estas amostras pequenas não provam ganho causal, p95, LCP, INP ou desempenho móvel. O host
«Rodando» continua sendo apenas seu indicador, sem equivaler à renderização completa do jogo.

No desligamento natural do Members anterior740c82fa, o Railway registrou app.shutdown com
SIGTERM e app.stopped em2026-12-11T08:24:43.162Z; o deployment ficou REMOVED. Não foi observado
código de saída do contêiner. Recibo operacional local:staging-editor-after-72f13.json.
