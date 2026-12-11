# Revisão integral da proposta Família e perfis pedagógicos

## Escopo e fontes

- Proposta: `C:/Users/tocha/Downloads/Sistema_Zero_Familia_Proposta_Completa.pdf`, 76 páginas.
- Guia: `C:/Users/tocha/Downloads/Guia_Perfis_Pedagogicos_Sistema_Zero (1).docx`, edição de 06/12/2026.
- A Jornada do Criador foi substituída por faixas. Preservar os direitos e registros históricos; não restaurar travas antigas de progressão.
- Base de revisão: `12fe1e65117c2c9e641e0799536d09bd6f5288b0`, origin/staging em 10/12/2026.
- Revisão e correções em `qa/full-review-familia-20261210`. Arquivos não rastreados encontrados antes do trabalho: `packages/community/` e `packages/studio-runtime/.runtime-release.wrangler.jsonc`; preservar.

## Plano de execução

- [x] Identificar contratos de CI, topologia, documentação e fontes originais.
- [ ] Comparar proposta integral e guia com implementação e pendências anteriores, por requisito.
- [ ] Revisar faixas, capacidades, trilhas, identidade, guarda, fontes de acesso e histórico; reproduzir e corrigir problemas na fonte.
- [ ] Revisar Família/Kids/Escola/Admin, BFFs, bibliotecas, autoria, comunidade, dispositivos e acessibilidade.
- [ ] Revisar financeiro, crédito, extras, consentimento, continuidade e reversões; preservar gates comerciais explícitos da proposta.
- [ ] Remover duplicações e caminhos substituídos comprovadamente sem consumidores, preservando compatibilidade de implantação e dados históricos.
- [ ] Auditar Railway e Cloudflare: estado efetivo, SHAs, variáveis sem valores, migrações, rotas, buckets, CORS, cron e isolamento de ambientes.
- [ ] Medir fluxos afetados em staging e conferir equivalência funcional, incluindo acesso e retomada.
- [ ] Rodar CI remoto e bancos descartáveis; integrar sem perder mudanças concorrentes; publicar staging pelo fluxo oficial.
- [ ] Conferir artefatos implantados e fluxos reais e registrar resultados e limites.

## Critérios de validação

Testes focais leves locais sem `.env`; suítes, builds e perfis pesados no GitHub/serviços remotos, conforme `docs/ambientes-e-fluxo.md`. SQL pulado não conta como validado. Saúde de container não substitui navegação e ações do produto. Toda correção exige reprodução, causa e evidência. Não considerar pendências de conteúdo, revisão pedagógica ou decisão comercial como aprovadas por testes técnicos.

## Infraestrutura inicial

Leitura Railway em 10/12/2026: projeto `415d5a1c-5f75-432c-8445-b395d0977ce3`, ambiente staging `f634cff6-aafb-4804-8b69-172fad4e946e`, 25 serviços com último deployment `SUCCESS`, sem alterações de infraestrutura pendentes. Família usa a chave legada `community`. Essa leitura ainda não qualifica versões, fluxos ou desempenho.

## Achados, correções e evidências

### F01 — faixa de outro dia marcada como atual (corrigido; implantação pendente)

`LearnerBandService` ignorava `today` do Auth e aceitava retratos com instante futuro como frescos. Na virada de São Paulo ou com relógios divergentes, podia persistir uma idade calculada noutro dia, com efeito em ferramentas, IA e ranking. A leitura agora exige o mesmo dia na origem, no início e no fim da consulta; inconsistência conserva o retrato anterior como `stale`, sem escrita. Instante futuro exige nova leitura. Quatro regressões falharam antes da correção e passaram depois.

### F02 — Admin de staging sem bucket UGC (configuração preparada; deploy pendente)

Código exige `R2_UGC_BUCKET` para anexos da moderação, revisão de trabalhos e remoção de dados. A variável existia só na lista de produção e não estava configurada no Admin de staging. Nome movido para a lista comum sem mudar produção. Regressão da declaração falhou antes e passou depois. Em staging foi configurado `testes-ugc`, o mesmo dos apps e do Members, com `skipDeploys=true`; passa a valer no próximo deployment. CORS e operação ainda em conferência.

Focais F01/F02: `bun --no-env-file test packages/members/tests/unit/learner-band.test.ts scripts/ci/railway-config.test.ts`, 78 testes, 425 verificações, zero falhas.

CORS de `testes-ugc`: leitura real confirmou ausência do Admin. Acrescentada regra exclusiva GET/HEAD para Admin de staging e localhost:3005, conservando integralmente a regra anterior. Nova leitura confirmou a política exata. Recibo em investigação operacional, sem alterar buckets de produção.

### F03 — recados canônicos publicados com fonte ainda legada (corrigido em staging)

No navegador real, `GET /api/members/teacher-threads/unread-count` retorna 503 `CONVERSATION_SOURCE_UNAVAILABLE`, repetidamente pelo polling do menu. Consulta SQL somente leitura no Members implantado em `12fe1e6511` confirmou `conversation_source_controls`: `teacher-conversations-v1`, modo `legacy`, versão 0. O leitor canônico exige ativação formal. Investigar captura, classificação, backup, importação e reconciliação antes de ativar; não retirar a guarda nem inventar caixa vazia.

Executado pelo Gateway com JWT próprio e autoridade atual do Auth: captura das seis conversas, revisão individual das identidades originais, freeze versão 1, seis backups com retenção de sete dias, seis importações, reconciliação integral e ativação versão 2. Preservados sete textos e quatro registros de leitura; nenhum conteúdo foi enviado a destinatários ou removido do legado. Manifesto e recibos sem textos privados em `familia-full-review-2026-12-10-conversations.json`. Após a ativação, o Admin lista as seis conversas com HTTP 200; Hoje voltou sem alertas de Recados/Dúvidas e sem erros no console.

Não há aceite final de aderência, deploy ou desempenho.

### F04 — gamificação recusa histórico legítimo depois da ancoragem (corrigido; SQL remoto validado; deploy pendente)

O SQL da base `12fe1e6511` falhou no cenário adulto com XP zero e sem perfil (`48509363357`, job Members): 1.813 testes passaram e um falhou. A revisão histórica já distinguia saldo de marco; `DrizzleNativeOwnGamificationRepository.qualify` ainda tratava qualquer XP/medalha como saldo órfão. `hasGamificationValueSql` passa a ser compartilhado entre revisão e leitor nativo: XP não zero, moeda ou missão resgatada exigem perfil; XP zero, liga e medalha não. A revisão factual e a âncora continuam obrigatórias. A regressão SQL também confere que XP com valor inserido depois da ancoragem permanece recusado. Domínio puro: 7 testes, 17 verificações, zero falhas; isso não substitui SQL real.

### F05 — acompanhamento dos filhos rejeitado no Família (corrigido; deploy pendente)

Reprodução no navegador: Minha família chama `/api/familia/children-stats`, que responde 400 `O acompanhamento parental usa somente a área infantil`. O cliente compartilhado propagava o público do app (`adult` no Família) em vez do público dos dados acompanhados. Corrigido `createMembersClient.getChildrenStats` para enviar sempre `kids`, preservando seleção de alvos e autoridade por criança. Regressão com ambos os apps falhou no caso adulto antes da correção; cliente e rota: 6 testes/51 verificações, zero falhas. Com a consulta correta, o backend real devolveu os dois resumos e trilhas: HTTP 200 em 3.513 ms na primeira leitura e 278/287 ms nas duas aquecidas; falta medir o BFF publicado.

SQL remoto de F04: CI focado `48512677037`, conclusão `success`, incluindo toda a suíte de banco do Members. A bateria separada `48512676390` terminou cancelada no Members após cerca de 20 min; todos os outros onze jobs passaram. Cancelamento não conta como validação dessa bateria.

### F06 — cálculo duplicado de idade aceita datas inexistentes (corrigido; deploy pendente)

`familia/profile-age.ts` usava conta própria sem validar o calendário. Substituída por `ageInFullYears`, do core. Quatro regressões falharam antes; sete testes e quinze verificações passaram depois, incluindo aniversário bissexto, entrada futura e limites. Removidas constantes de Instagram sem consumidores e uma constante de cabeçalhos morta na gestão de perfis.

### F07 — CORS impede uploads com checksum e exclui o app Escola (corrigido no código e no R2 de staging)

Preflights reais retornavam 403: UGC não admitia `x-amz-checksum-sha256`, exigido nos uploads numerados, e Escola não constava nas origens dos três buckets. Extraído merge idempotente de UGC, conservando regras de outras origens e ampliando apenas uploads dos apps selecionados. Escola incluída na lista única de leitura. Dez testes e 42 verificações passaram para merges público, privado e UGC.

Aplicação nos buckets `testes`, `testes-privado` e `testes-ugc`, com releitura contra mudanças concorrentes e conferência posterior. Cinco preflights depois da mudança: 204 com a origem exata. Nenhum bucket de produção foi alterado. Recibos sanitizados em `familia-full-review-2026-12-10-r2.json`.

### F08 — maioridade mantém gestão dos responsáveis (aberto)

A proposta substitui a regra antiga de continuidade infantil. Decisões refinadas e aprovadas pelo usuário em 10/12/2026: vaga familiar e extras conservam preço e permitem filhos até **24 anos completos**, com saída ao fazer **25**; aos **18**, o titular confirma contato próprio a partir do perfil existente e autoriza, se quiser, o acompanhamento parental com permissões revogáveis. Os pais confirmam complementarmente o vínculo do perfil. Fluxo normal automático; equipe somente para divergências, recuperação e suspeita de fraude, sem veto parental à autonomia adulta. Pode permanecer no Kids na faixa Realizador até a mudança de interface para o Família aos 25. Preservar identidade, histórico, projetos e autoria; nenhuma cobrança ou conta duplicada automática. A aprovação manual obrigatória inicialmente discutida foi substituída por esse fluxo.

Revisar autorização canônica e legada, prazos de validade, acesso próprio, sessões de aparelho, consentimento do titular, elegibilidade comercial e mudança de interface antes de encerrar este achado. Não promover apenas uma troca do número 18 por 25 nas validações existentes.

### F09 — estatísticas SQL desabilitadas (corrigido em staging)

Auditoria oficial do Railway: sem bloqueios, transações abandonadas, deadlocks ou índices inválidos; 39 conexões de 500. `pg_stat_statements` não estava instalado no banco, embora `shared_preload_libraries` já o carregasse. Instalada a versão 1.12 pela ferramenta oficial, sem reinício e sem alterar parâmetros do servidor; leitura posterior confirmou a extensão. Não aplicar sugestões genéricas de memória ou remover índices com base apenas em contadores de uso. Índices duplicados encontrados pertencem ao Evolution, fora da mudança Família.

### Conferência comercial em staging

Leitura autenticada pelo BFF do Admin: tabelas preparadas respondem 200; a fonte `proposta-2026-12-03-v8` permanece `hypothesis`. Estado comercial responde 200 com **zero ofertas familiares, zero aprovações e zero cotações**. `FAMILY_COMMERCE_ENABLED=false` conserva a barreira; verificar preparação e requisitos factuais de publicação. Não declarar checkout familiar homologado pela navegação na vitrine antiga.

Preparação executada pelo BFF do Admin, operação `25f68c0a-5c5d-437b-9e1a-a0370032ea0a`: dois produtos e quatro ofertas em rascunho, com os valores exatos da fonte. Nenhuma ativação, aceite, cobrança ou aprovação jurídica inventada. Recibo em `familia-full-review-2026-12-10-catalog.json`. Prosseguir com revisões, termos, qualificação e teste de compra apropriados a staging.

### Desempenho antes do deploy

Observações no navegador autenticado, sem throttling: Minha família TTFB 841 ms/FCP e LCP 992 ms/CLS 0, com erro 400 de F05; Criar TTFB 334 ms/LCP 408 ms/CLS 0, sem erros. São amostras de diagnóstico, não percentis de usuários nem ensaio de carga. `familia-full-review-2026-12-10-performance.json` guarda condições, banco e medidas. DevTools não pôde abrir por perfil ocupado; usada a sessão Playwright existente com Navigation Timing e PerformanceObserver, sem encerrar outro navegador.

### F10 — resumo dos aparelhos exclui segundo responsável autorizado (corrigido; deploy pendente)

As duas páginas de Minha família filtravam crianças por `role=principal` e usavam essa mesma lista para fotos e aparelhos. Isso omitia o resumo do acompanhante autorizado e consultava aparelhos para o principal sem a permissão própria. Extraída seleção compartilhada: fotos pela vitrine Kids, aparelhos por `organize_activities`; papel não substitui permissão. Três regressões e testes do serviço de consultas: seis testes/14 verificações, zero falhas. A autoridade de cada consulta continua sendo revalidada no servidor.

### F11 — erro transitório prende edição do Pinta até recarregar (corrigido; deploy pendente)

Teste real com um desenho exclusivo de QA: criação, PUT R2, verificação e commit iniciais passaram. O gesto seguinte recebeu 503 `{reason:unavailable}` no BFF em 3.753 ms (10:16:07 UTC). O arquivo permaneceu no aparelho; recarregar retomou a MESMA unidade, verificou e confirmou, sem nova edição. A fila causal só agendava retomada para `source-migrating`; `unavailable` ficava em erro até nova ação. Não presumir uma falha permanente do R2 a partir desse único 503.

Retomada agora usa a unidade durável e consulta seu estado no protocolo existente, com três intervalos (1/3/10 s), teto de cinco minutos para Retry-After e cancelamento ao trocar sessão/descartar o espelho. 401/403, conflitos e provas inválidas não entram em repetição automática. O recibo exato continua obrigatório; esgotar tentativas conserva o trabalho e mostra erro. Teste integrado com persistência local real e transporte remoto falso comprovou a retomada da mesma operação sem novas reservas; três arquivos focais passaram (nove testes externos, incluindo a fixture isolada de 36 casos). Regressão também confere Retry-After sem confundi-lo com itemId. Recibos operacionais serão conferidos de novo após publicação.

### Infraestrutura e CI intermediários

- Guarda oficial readonly conferiu **23** aplicações de staging: todos os toggles nativos desligados.
- Plano Railway com Escola declarado: zero mudanças, sem operações destrutivas; árvore `.railway` `aef43867230d693944e60a37ece8a970a1884571`.
- Bindings de runtime/language/reconciliação apontam para staging; crons conferidos: limpeza */5, reconciliação * e runtime */15. Worker compartilhado com produção não foi republicado.
- CI completo `48517529948` do SHA `ee0e4a6cc76eca02bc1db11f863b5518f9e095f6`: **success**. Interfaces `48517535349`, cinco partições de tipos `48517540984` e CI focado `48517531275`: **success**. Isso não valida mudanças posteriores nem substitui o deploy.
- Incorporado `origin/staging` `f27cbc29f6` por merge `53ab8cc617`, preservando a correção concorrente equivalente e o SQL compartilhado de F04.
- Há alterações simultâneas não commitadas de outra frente em Pinta/ferramentas/aulas/Escola. Preservar e não incluí-las nos commits desta revisão.

### F12 — leitura dos desafios transporta outra cópia integral para comparar publicações (corrigido; SQL de regressão e deploy pendentes)

O diagnóstico SQL mostrou leitura frequente do catálogo do Arquipélago. `listar`/`ler` liam os cadastros e depois buscavam todo o conteúdo da publicação para comparar JSON no processo. A comparação agora é feita por igualdade estrutural de jsonb no mesmo snapshot do cadastro, trazendo só os blocos congelados e o indicador de alteração. A escrita continua enriquecendo a linha exata devolvida pelo CAS, sem reler uma revisão concorrente. A expressão dos metadados é única na publicação e na comparação.

Prova somente leitura no container Members de staging, transação RR e 240 cadastros: três comparações produziram o mesmo resultado; payload das leituras caiu de 26.250.468 para 14.676.801 bytes (44%). Tempos incluindo SQL/transporte/comparação: antes 662,10/414,48/421,61 ms; depois 217,57/258,41/258,74 ms. São três amostras diagnósticas, não carga nem percentis de usuários. Recibo em `familia-full-review-2026-12-10-desafios-performance.json`. Testes de domínio e HTTP com repositório falso: 37 testes/139 verificações passaram; regressão PostgreSQL adicionada para rascunho, revisão sem mudança, ordem de propriedades JSON, conteúdo e posição alterados, preservando a publicação. Ainda precisa rodar no banco descartável do CI e ser medida após a publicação.

### Cobertura e verificações complementares

`familia-full-review-2026-12-10-cobertura.md` organiza as 26 decisões e as regras do guia sem declarar aceite. Focais comerciais (elegibilidade + crédito): 42 testes/153 verificações; identidade pública + continuidade: 21 testes/73 verificações, todos passaram. Aprender, Mural e Conta responderam 200 sem falhas HTTP/erros de página na sessão disponível de equipe; isso não comprova o direito de comprador nem o fluxo do professor.

O CI `48525722030` encontrou a fixture antiga das páginas parentais (corrigida em `84ce9a3f76`) e uma falha de verificação da versão Node no teste nativo Windows. A execução foi substituída pela nova após o push, com SQL/E2E ainda em curso: partes canceladas não foram qualificadas. CI completo `48529073563`, candidato `97098139dbd55ae86b9aaa94967ad418724ee414`, em andamento; o job Windows passou nesta execução sem mudança no runtime. Não atribuir causa conclusiva à falha anterior nem ignorar o job na agregação.

O job `arquipelago` do CI completo `48530718036` passou, incluindo SQL real, tipos e build do jogo, no candidato `c0074c5208`. O job de pacotes apontou outra expectativa antiga de F11: `creation-source-migrating` exigia descartar `Retry-After` do erro transitório. Corrigido em `10dd92733f`, preservando a distinção entre migração (espera própria sem consumo do teto) e falha transitória (teto de retomadas). Pausa e retomada: 11 testes/62 verificações passaram. Os demais jobs desse CI ainda estavam em curso nesta leitura.

F08 está em desenvolvimento isolado em `qa/familia-continuidade-20261210`, base `66cf872d49`: política/contratos, persistência e comandos transacionais preparados, sem composição nem publicação. Sete focais/29 verificações passaram; testes SQL locais foram explicitamente pulados, e a prova PostgreSQL foi solicitada no GitHub (`48533979850`); tipos `48534038513`. O plano lista os consumidores, estudo próprio, corte financeiro, telas e remoção/recuperação ainda necessários. Não declarar autonomia ou saída aos 25 implementadas somente por essa preparação.

### Publicação do conjunto validado

CI completo `48534405316`, SHA `09dc51bb38f4bce287a48de792cf80fe78287116`: **success**, incluindo SQL, tipos, Windows e os três shards Chromium. Nenhum gate foi removido. A falha anterior do probe Windows não reapareceu; a causa não foi presumida. A integração `121841d3eaa1a3ec36f4fd8b2d96d3cbee0362ac` incorporou `origin/staging` e preservou exatamente a árvore validada (`68b908b90b9f83aad86e57bb8133fce57a9c9796`). Publicada na branch staging; workflow oficial `48542297949` na fila da publicação anterior. Não equivale a deploy concluído.

F08 continua isolado: preparação `57d627d185` passou no Auth SQL `48536839600` e nos tipos `48536845854`. A etapa posterior acrescenta cercas etárias/delegações e leitura própria do histórico na sessão regular; permanece em validação e sem rotas públicas. Não está incluída em `121841d3ea`.

### F13 — fila vazia disputa a política global de suporte (correção em validação)

Auditoria atual do banco: zero bloqueios/transações abandonadas/deadlocks/índices inválidos, 46 conexões de 500. A maior consulta por tempo acumulado foi o `SELECT ... automation_policy ... FOR UPDATE`: 8.437.265 chamadas, 79.034.897,71 ms acumulados, média 9,367 ms e máximo histórico 15.436,76 ms. A fila estava vazia e a política desligada. O worker chama `claim` e `expire` a cada segundo; ambos inseriam a política por conflito e a travavam antes de descobrir que não havia trabalho.

Teste PostgreSQL com outra conexão segurando a política confirmou a espera indevida: job Helpdesk `149141683686`, workflow `48543566535`, falhou exclusivamente no novo caso após 1.094 ms. A correção faz uma leitura mínima de existência de trabalho ativo antes de abrir a transação. Quando há trabalho, todas as releituras, locks, ordem política/chamado/tarefa, versões, leases e verificações de publicação permanecem no mesmo caminho. Uma tarefa criada depois da leitura vazia entra no próximo ciclo de um segundo, sem cache ou perda de fila.

Impacto 3 × confiança 5 / esforço 1 = 15. Ordenação e desempates preservados pelo caminho transacional original; sem mudança de ponto flutuante ou aleatoriedade. Reversão pelo commit da correção. Prova após a correção, CI e comparação operacional posterior ainda obrigatórios; estatísticas históricas não são percentis atuais de usuários.

Após `0387a9b5de`, job Helpdesk `149144046426` do workflow SQL `48544245827`: **success**. A suíte de automação passou com 38 testes/135 asserções; o novo caso concluiu em 95 ms com a política ainda travada pela outra conexão. Os demais casos mantêm a prova de claim/publicação únicos e intervenção humana concorrente. CI focado `48544247582`: **success**, incluindo lint, tipos e testes do pacote; banco Members corretamente fora do alcance desta alteração. Deploy e medida operacional continuam pendentes.

### F14 — PostgreSQL de staging sem backups automáticos (corrigido em staging)

Inventário oficial confirmou volume de 50.000 MB, imagem PostgreSQL suportada, um backup manual de 07/12 e nenhum agendamento. Ativados DAILY/WEEKLY/MONTHLY pela ferramenta oficial, preservando o backup anterior. Criado e depois listado o snapshot `a9d0057f-1ef3-490b-9815-9f53d3721e5d`, 1.421 MB, em 10/12 às 12:37:15 UTC. Nenhum reinício ou restauração do serviço.

Plano oficial de IaC após a alteração: zero mudanças, árvore `.railway` `aef43867230d693944e60a37ece8a970a1884571`; os agendamentos não são removidos pela definição atual. Nenhum apply executado. [Documentação oficial dos backups](https://docs.railway.com/volumes/backups#backup-schedules): retenção automática de 6/27/89 dias. A existência do snapshot foi conferida; restauração funcional não foi executada e não é alegada. Recibo em `familia-full-review-2026-12-10-backups.json`. Produção não foi alterada.

O pipeline anterior `48532971172` terminou **success**. O candidato acumulado `be09bb420aa4fe57ba85e4535a7167381bbf6bee` substituiu apenas o candidato pendente `121841d3ea`, acrescentando F13 e evidências. Seu CI completo `48544878315` está em andamento; o cancelamento de `48542297949` não vale como qualificação.

### F15 — seleção da versão anterior consulta todo o histórico em sequência (correção em validação)

O deploy `149172872464` qualificou sua versão anterior entre 13:06:39 e 13:11:21 UTC: 282 segundos antes de acessar os provedores. A consulta oficial encontrou 555 pushes bem-sucedidos. O código aguardava cada consulta de jobs terminar para começar a seguinte, fazendo a latência crescer com todo o histórico. A seleção precisa conferir esse histórico completo, inclusive reruns antigos com conclusão recente; não é correto limitar à primeira página ou ao último push.

As consultas independentes agora usam quatro trabalhadores. Todas as páginas, identidades, tentativas, heads, ancestralidade e conclusões continuam conferidas; a redução respeita a ordem original, inclusive a prioridade da recusa por ambiguidade. Uma falha interrompe o início de novas consultas. O transporte espaça os inícios em 100 ms, compartilhados entre páginas e retries, e cancela inícios pendentes ao receber 401/403/429. [Limites oficiais da API](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) continuam sendo recusados, sem reutilizar evidência incompleta.

Teste focal primeiro reproduziu a execução estritamente serial (máximo 1, esperado 4). Após a correção, 126 testes/411 asserções passaram nos quatro arquivos de baseline, transporte, backlog e workflow, incluindo execução real dos scripts Node/Bash das guardas. Não mudou o número de consultas necessárias nem os gates de deploy. A redução de tempo real ainda precisa ser medida numa publicação que contenha esta mudança. Impacto 3 × confiança 5 / esforço 2 = 7,5; reversão pelo commit da correção.

O CI completo do candidato `be09bb420a` terminou a validação com sucesso e iniciou o deploy oficial. Esse candidato ainda usa a seleção serial anterior; F15 permanece na branch de integração para qualificação antes de publicar.

### Observabilidade e conferência de runtime

O runtime do Admin após `2ccf999076` confirmou os três buckets de staging: `testes`, `testes-privado`, `testes-ugc`. A correção F02 já está efetiva nesse serviço, além da declaração no código. Conferir novamente no candidato final.

Sentry foi consultado sem emitir eventos artificiais. Ausência de eventos não prova ausência de falhas: DSN está ausente em 15 dos 16 serviços consultados de staging; Referrals está configurado e usa `APP_ENV=staging`. O diagnóstico do Pinta continua apoiado nas requisições e nos logs do Railway. Nenhum DSN ou outro segredo foi impresso ou alterado nesta conferência.

### Conferência F13 após deploy

Helpdesk `278c30e4-49cf-430e-ac91-01af5e844196` ficou SUCCESS em staging no SHA `be09bb420a`. Na mesma consulta histórica do PostgreSQL, com fila vazia: antes foram 12 locks em 8,970 s e 3.041,98 ms acumulados adicionais; depois o contador permaneceu em 8.446.900 chamadas e 79.509.513,61 ms durante 13,436 s. O polling vazio deixou de disputar a política global. Não houve reset, carga artificial ou envio de mensagem. A prova de trabalho/concorrência continua na suíte SQL. Recibo em `familia-full-review-2026-12-10-helpdesk-performance.json`. Os demais aplicativos ainda estão no deploy em ondas; não declarar a publicação completa.

### Deploy acumulado e conferência funcional

CI completo `48544878315` e deploy `149172872464` concluídos com sucesso. As 23 aplicações de staging estão SUCCESS no SHA `be09bb420a`, sem trabalho pendente no Railway. Runtime do Admin relido por SSH: mesmo SHA e buckets `testes`, `testes-privado`, `testes-ugc`. F02 está efetiva.

F05: Minha família e suas quatro APIs responderam 200, sem erro de página; o resumo mostra as faixas. Primeira navegação após rollout: TTFB 2.707 ms/LCP 3.388 ms; seguintes: TTFB 362/344 ms e FCP 496/400 ms. API de estatísticas: 354/374 ms. Não omitir a primeira amostra lenta nem chamar essas amostras de p95.

F11: 503 simulado no navegador, exclusivamente no desenho QA. A MESMA operação `a4e661a7-852d-46fa-91a2-446aea50bf75` fez verify 503→200 e commit 200, sem recarregar, novo gesto ou segunda reserva. Nova verificação concluiu 3.731 ms depois. Exclusão apenas do item QA confirmada pela operação `e264b9bd-5038-4ac1-879f-056c77a81c7d` committed, tombstone SQL e galeria vazia após reabrir.

F12: nova comparação RR readonly após deploy manteve equivalência em 240 linhas e 44% menos payload. Antes: 589/451/480 ms; depois: 226/280/406 ms, sem carga induzida. Recibos específicos atualizados.

Railway aponta 25 serviços, nenhum deploy falho na última hora nem réplica caída, e um aviso ainda não identificado no Postgres. O banco está online, 42/500 conexões, sem bloqueios/idle-in-transaction/deadlocks, CPU ~0,007 vCPU, memória ~0,38 GB, volume 1.422/50.000 MB e backups DAILY/WEEKLY/MONTHLY confirmados. Não equiparar esse aviso à falta de backup já corrigida; identificar sua causa antes de encerrar a infra.

F15 permanece em qualificação no CI `48558231371`. O job Windows falhou ao atingir o teto de 10 s da verificação de ACL. Reexecução do job foi recusada enquanto o workflow ainda está rodando; preservar o limite e a checagem até ter diagnóstico/reprodução. Não promover candidato com check vermelho. F08 continua isolado e ainda exige as etapas restantes do plano.

### Falhas adicionais de runtime no candidato posterior, em investigação

O CI `48558231371` terminou com falhas em Windows (ACL alcançou 10 s) e Estúdio (`WebAssembly.instantiate` sem memória no teste de cem reinícios); as demais etapas passaram. Não há evidência de que F15 cause essas falhas. O candidato não foi publicado.

O diagnóstico `48565858482` repetiu os dois testes em três runners independentes cada, com Bun 1.3.11 e o kernel canônico certificado da mesma fonte. Seis jobs passaram: Multiplayer 100 ciclos em ~15–17 s, crescimento RSS de -2,14/+8,60/+15,08 MiB (teto original 64 MiB), máximos ~435–456 MiB; Windows quatro testes em 8,68/9,69/22,64 s, mantendo o prazo original de cada ACL. A causa ainda não está estabelecida. O teste agora registra as últimas amostras de memória em caso de falha; executar novamente o contexto completo com esse diagnóstico antes de propor mudança no runtime. O estoque de instâncias WASM `fb50dc9f8c` já foi revertido em `c6044235b9` por ausência de ganho comprovado; não restaurá-lo por hipótese.

O aviso do PostgreSQL continua sem texto na ferramenta de status. Descrição do banco confirma saúde e backups; leitura direta das entregas de notificações foi recusada com Not Authorized, e o navegador disponível não está autenticado no Railway. Isso não prova falha do banco nem autoriza descartar o aviso. Nenhuma configuração do banco foi alterada nessa investigação.

### F16 — patch de segurança do PostgreSQL pendente (corrigido em staging)

A leitura autorizada dos eventos do projeto identificou o aviso `PostgresVuln`, gravidade HIGH, agendado para 12–13/12. O banco executava 18.6. Apliquei a operação oficial de correção imediata do provedor, sem editar manualmente a imagem gerenciada e sem alterar a versão principal. Deploy `e78ed79a-6e20-4b5b-9b14-671224b1cb5d` SUCCESS às 14:42:12 UTC; consulta SQL pela conexão real do Members confirmou PostgreSQL 18.7, início às 14:42:10 UTC e `pg_stat_statements` 1.12 preservado.

Após o reinício: 25 serviços, zero avisos/erros ativos, zero falhas recentes e nenhum trabalho pendente; 44 conexões e zero idle-in-transaction. Os dois snapshots manuais e os agendamentos DAILY/WEEKLY/MONTHLY permanecem listados. A operação oficial prevê backup antes de redeploy, mas não alego um terceiro snapshot: a listagem só mostra os dois existentes. Nenhuma restauração ou alteração em produção.

Minha família respondeu 200 sem erro de página (TTFB 403 ms; DOM interativo 570 ms), e a API real de estatísticas respondeu 200 em 336 ms após a atualização. Amostras de diagnóstico de reconexão, sem carga ou percentis. Recibo `familia-full-review-2026-12-10-postgres-security.json`. O aviso anteriormente não identificado foi resolvido; F08, qualificação geral posterior e demais critérios da matriz continuam abertos.

### Requalificação e preservação de mudanças concorrentes

O CI completo `48568791853` do candidato `becc179b37` passou nos jobs Windows e Estúdio. O teste isolado de cem ciclos no próprio job canônico `149234632076` terminou em 16,30 s, com RSS aquecido 329.964.748,8 bytes, final 335.339.929,6 e crescimento 5,13 MiB, mantendo o teto original de 64 MiB. Não há correção especulativa no runtime nem prova da causa da falha anterior. Na consulta, só Chromium 1 ainda estava em andamento.

A staging remota avançou para `e363186c2e`, incluindo Multiplayer 6.5–6.6 e ajuda das oficinas da escola E-7. Essas mudanças foram incorporadas sem conflito ao worktree de revisão geral, merge `c105817c4a`, e depois à preparação isolada F08. Nenhuma substituição do HEAD remoto ou deploy direto desses merges foi executado. A qualificação de becc não é alegada como qualificação da árvore posterior: revalidar o candidato final acumulado e conferir o SHA implantado.

O CI completo `48568791853` terminou **success** para `becc179b37902a8a7fe65dbb13485e87aaf38a41`; o deploy foi pulado corretamente por ser branch QA. Retirado o workflow temporário datado de diagnóstico (seis repetições e evidências preservadas nos recibos/GitHub). Permanecem os diagnósticos úteis do teste canônico. O candidato acumulado com as mudanças concorrentes ainda precisa de CI próprio antes da próxima promoção.

### F17 — gestão equivalente dos responsáveis ainda contém barreiras por papel histórico (em revisão)

A proposta, páginas 14–15 e 19, exige a mesma gestão para os dois responsáveis com vínculo confirmado, preservando restrições por criança. A leitura encontrou verificações de `role === principal` além das permissões factuais no cadastro privado, regularização de idade, gestão de vínculos e remoção. A interface também esconde a edição de cadastro do acompanhante com permissões completas. F10 corrigiu fotos/aparelhos, mas não prova esses outros controles. Conferir e corrigir por finalidade/permissão, preservando restrições reais, provas nominais, privacidade adulta e as referências históricas do principal. Não encerrar D10 por causa de F10.

Primeiro recorte: SQL RED `48585276853`, job Auth `149289881603`, falhou exclusivamente nos dois casos novos (675 passaram): acompanhante com organização não consegue ler o cadastro nem a declaração etária. Removida a barreira extra por papel nesses dois repositórios e no editor, mantendo a mesma prova nominal corrente, permissão, SID, recência, CAS, auditoria e revalidação no replay. Testes também conferem retirada da prova e manutenção do comprador histórico. A interface passou 26 testes/103 asserções; o caso de abrir o cadastro pelo acompanhante falhou antes da mudança. O nome da permissão explicita cadastro no convite; retirada a lista de nomes duplicada na página do filho. SQL GREEN e tipos posteriores ainda necessários. Gestão de vínculos, remoção e tratamento protegido de conflito continuam em revisão; esse recorte não encerra F17.

### F18 — porta fixa impede o PostgreSQL descartável de iniciar (correção em qualificação)

A rodada `48580779870`, job Fiscal `149273627930`, parou no início do container: a porta 55432 do host já estava ocupada. Nenhum teste fiscal executou nesse job. O workflow SQL auxiliar publicava a mesma porta estática por suíte; agora o Docker escolhe uma porta livre e os passos usam a porta informada pelo serviço do próprio job, conforme a [documentação oficial](https://docs.github.com/en/actions/tutorials/use-containerized-services/use-docker-service-containers).

O vinculador conserva bancos, protocolo, credenciais de fixture, flags obrigatórias e comandos; só troca a porta. Recusa destinos remotos, porta incorreta e quebras de linha no arquivo de ambiente. Quatro provas focais/82 asserções passaram, incluindo a CLI Node real sem impressão de valores e todos os contratos da matriz. Biome 2.4.16 fixado no projeto passou; não usar o pacote homônimo resolvido sem dependências no worktree. A suíte SQL real com porta dinâmica ainda precisa passar. O CI canônico e seus gates não foram relaxados ou substituídos.

Após o patch e a integração concorrente, o plano oficial da configuração Railway voltou a confirmar zero mudanças, árvore `57426801c6f57b67c25f67ae2f1b808923736592`. Escola permanece declarada; Multiplayer permanece fora da IaC porque seu portão não está aberto. Nenhum apply ou criação automática de Redis/Multiplayer foi executado.

O CI completo `48577347193`, candidato `2615178c81`, terminou **success** em todos os gates, incluindo banco, navegadores, Windows e tipos. O workflow SQL posterior `48583289880` passou a inicialização dos serviços com portas livres, inclusive Fiscal. A suíte AI revelou uma dependência adicional: o bootstrap do banco GUID aceitava apenas a porta fixa. Reproduzido em teste focal, corrigido para receber explicitamente a porta alocada, mantendo loopback, base exata e criação/migração/exclusão somente no banco GUID próprio. Sete testes/101 asserções passaram, incluindo CLI real e recusa de destinos/portas/base indevidos; a suíte PostgreSQL posterior ainda é obrigatória.

### F19 — prova de expiração de cotação pode encerrar a observação antes da contenção (em qualificação)

O CI de staging `48572654640`, job banco `149280270867`, falhou em `family-pricing.test.ts`: a cotação foi corretamente recusada, mas o teste não observou a espera (`waiting=false`, caso concluído em 466 ms). O observador esgotava cem consultas, sem prazo de sincronização, e aceitava qualquer lock no banco como evidência. O ajuste espera uma dependência real do PID da conexão que detém a oferta, com prazo de dois segundos e consultas espaçadas; só então avança o relógio sintético antes de liberar a trava. Nenhum prazo ou comportamento do checkout foi alterado, nem a exigência de observar contenção. O teste continua exigindo expiração, uma leitura do relógio após os locks e ausência de reserva. Formatação conferida; execução PostgreSQL remota ainda necessária.

A rodada SQL `48586486200` passou Catalog e AI, com o teste de contenção e o bootstrap de porta livre. Auth passou os dois novos casos de F17; falhou somente uma fixture anterior que ainda dava organização ao acompanhante e esperava recusa. O caso de isolamento legado agora usa acompanhamento sem organização, preservando sua finalidade e a recusa; os casos positivos próprios mantêm edição, declaração, revogação, auditoria e CAS. Foram 676 testes aprovados e essa única expectativa antiga; requalificar após o ajuste, sem alegar suíte verde por essa execução.

### Nova publicação geral em andamento

CI completo `48588401023`, SHA `d233ea009974beda54ff4864413f88fe10d6460e`: **success**, incluindo SQL, tipos, navegadores, Windows e os gates. O candidato foi enviado por fast-forward à staging, após reler a branch e confirmar ancestralidade. Pipeline oficial `48597296733` em andamento; a promoção da branch não prova deploy concluído. F15, cadastro/declaração etária de F17 e os ajustes F18/F19 estão nesse candidato. F08 permanece isolado.

### F20 — confirmação de acesso não vinculava o pedido ao documento aberto (correção em qualificação)

As rotas de pedir código e confirmar senha/OTP conferiam a sessão atual do navegador, mas não o `x-sz-session` do documento. Um teste local reproduziu confirmação indevida com prova de documento ausente ou de outra sessão: retornava200. Agora ambas recusam409 antes de enviar a prova ao Auth, emitir código ou gravar access; sem conta própria utilizável, continuam recusadas. O transporte JSON do Família usa a sessão do documento, preservando o fluxo público quando não há meta de sessão.

O formulário cancela a requisição e ignora a resposta após troca da sessão/desmontagem, limpa senha/código e impede nova ação nesse documento. Não gira o refresh e não repete senha/código automaticamente. O prazo de rede é20s. Respostas seguem contratos comuns do Core; resposta inválida do emissor deixa de virar sucesso com `sent:false`. Cooldown continua permitindo usar código já recebido, sem anunciar um novo envio nem inventar hora de envio.

Sete provas de BFF/44 asserções e22 provas de interface/121 asserções passaram, incluindo login, convite e bilhete escolar, após RED da barreira do documento e do anúncio de envio incorreto. Fixtures são sintéticas; nenhum código/e-mail real foi enviado. O conjunto ainda precisa de tipos/CI e conferência no ambiente após publicação. Não está no SHA d233 já promovido.

### F21 — confirmação da rodada pode ultrapassar a captura inicial do checkpoint (em qualificação)

O pipeline oficial da staging `48597296733`, Multiplayer `149334513872`, passou213 casos e falhou no caso de truncamento do checkpoint: o primeiro estado chegou aos jogadores, a fixture derrubou o processo, e ainda não existia checkpoint no banco. A hipótese é corroborada pelo fluxo: `#unconfirmed` era preenchido antes de aguardar `authority.capture()`, mas a barreira da fila só nascia depois dessa captura. Durante essa espera, o tick podia executar `commit()` vazio e entregar o estado inicial. O mesmo SHA passou antes no CI completo; isso não elimina a corrida nem autoriza repetir o deploy até passar.

Preparada reprodução isolada com captura real do kernel atrasada500ms, armazenamento privado, PostgreSQL e sockets reais, candidato RED `20461fa993`. Workflow temporário `48601069935` ainda aguardava runner na conferência. Ele usa o artefato do kernel já reproduzido de793, validando fonte/lock/ABI no consumidor; não gera kernel pela fixture. Não altera o pipeline obrigatório nem publica serviço.

A correção preparada transfere a captura para dentro da fila de durabilidade. A chamada reserva a barreira antes do primeiro await; commits posteriores esperam captura, releitura do objeto e gravação no banco. Captura obrigatória que falha permanece pendente, enquanto captura periódica continua dispensável. Se a captura já ocorreu e a persistência falha, reutiliza o mesmo retrato. Consumidores de início/fase, checkpoint periódico e drenagem usam a mesma porta; nenhuma espera artificial entrou no runtime. Três provas focais/13 asserções passaram sem WASM, usando promessas controladas e a cifragem real. A reprodução com processo/banco/sockets e os tipos ainda precisam executar remotamente; nenhuma alegação de correção implantada.

O workflow SQL oficial de d233 `48597296794` terminou success nos12 serviços, incluindo AI e Catalog. Tipos da correção F20 `48597770141` também terminaram success. Esses resultados não substituem o gate global nem removem a falha Multiplayer. Railway continua com25 serviços conferidos, zero problemas/falhas recentes e nenhuma operação pendente na leitura.

Reprodução RED `48601069935`, job `149347375269`, confirmou o mecanismo: o novo teste recebeu o primeiro estado e encontrou zero checkpoints. GREEN `48601658791`, job `149349667186`, candidato `bfeba713c1`: os218 testes da fundação passaram, incluindo a mesma captura atrasada, a prova original de truncamento e os três casos da fila. Retirado o workflow temporário após essa qualificação; CI completo/tipos do candidato final e deploy continuam obrigatórios.

Conferência adicional de Cloudflare: o OAuth inicial estava vencido e foi renovado pela CLI oficial, sem novo login. A zona `sistemazero.com.br` está ativa, não pausada, e não há rotas Workers na zona. A credencial autenticada contém `zone:read`/permissões Workers, mas as leituras de DNS e configurações TLS continuam403; painel conectado redireciona ao login e não há token API no processo. Solicitado acesso de leitura enquanto o restante segue. O recibo sanitizado está em `tmp/revisao-familia-2026-12-10/cloudflare-zone-audit.json`. Não alegar DNS/TLS validados nem alterar a zona compartilhada com produção para satisfazer staging.

A usuária disponibilizou o painel Cloudflare autenticado. Leituras pelo próprio painel confirmaram21 registros DNS, nenhuma entrada de staging, zero domínios personalizados Workers e apenas regras gerenciadas listadas. A correlação readonly no Railway confirmou que `admin`, `kids` e `comunidade.sistemazero.com.br` pertencem a produção; as três aplicações de staging não têm domínio personalizado. A zona usa SSL `full`, mínimoTLS1.0, HTTPS obrigatório desligado, HTTP/2/3 ligados, Brotli ligado, cache de navegador14400s e zeroRTT desligado. Configuração compartilhada com produção foi somente inventariada. Os cinco hosts reais de staging (Família, Kids, Admin, Escola e Gateway) validaram certificado/hostname e negociaram TLS1.3/HTTP2; certificado observado até24/02/2027. Isso não mede versões mínimas aceitas pelo provedor. Recibos: `cloudflare-zone-panel-audit.json`, `railway-domain-correlation.json`, `staging-tls-audit.json`, no mesmo diretório operacional. O acesso adicional foi resolvido; não continua pendente de login.

CI completo `48602873018` passou para `a395dd944bf2a063a5173c517fce477043789251`, incluindo F20 e F21. Após conferir o SHA, todos os gates e ancestralidade, a staging avançou por fast-forward. Pipeline oficial `48613572920` aguarda a onda anterior `48572654640`, cujo job `149382849365` já implanta e363; essa implantação ativa foi preservada. O antigo CI QA793 `48597761973` terminou cancelado no último Chromium, sem prova de causa nos logs; não é alegado como suíte aprovada. O candidato posterior a395 passou integralmente. Não alegar a395 implantado só por promover a branch.

### F22 — exclusão parental continuava autorizada após o fim da prova nominal (em qualificação)

A preparação isolada F08 identificou que o propósito e o finalizador não revalidavam a responsabilidade atual. O reparo foi trazido também à revisão geral para não depender da transição adulta. RED geral `48616239354`, Auth `149401807168`, SHA `fca2d14cbb`:677 aprovados e exclusivamente quatro casos novos falharam. Foram reproduzidos propósito ainda positivo após revogação em pedido agendado/em apagamento, prazo maior que o fim da prova e finalização indevida depois de recibo sintético. Os testes usam banco GUID descartável; não apagaram dados de staging nem chamaram pares reais.

Preparada revalidação pelo MESMO predicado nominal corrente do leitor geral, sem relaxar suas permissões. Propósito, trabalhador, finalizador, consulta, desistência e replay verificam relação/prova/política e seus prazos. Prova nova posterior ao pedido não ratifica consentimento anterior; pedido novo exige vigência nominal suficiente para os sete dias. A janela factual continua limitada a2s e aos términos reais. O trabalhador seleciona encerramentos antecipados por EXISTS, cancela/restaura só pedidos não iniciados/sem recibos e envia apagamento iniciado para revisão. Nenhuma consulta por responsável foi acrescentada à leitura por lote.

O JSON de recibos persistidos também passa por formato, namespace, operação, alvo, propósito e hash antes de liberar retomada/finalização; retirados casts que o tratavam como prova pronta. Sete casos SQL preparados incluem substituição de prova, prazo inicial insuficiente e recibo de outro perfil; precisam executar. As fixtures antigas foram corrigidas para usar prova/consentimento válidos; a de admissão passa pelo pedido real e avança o relógio, em lugar de fabricar pedido sem a permissão. Quatro testes focais/16 asserções e Biome passaram; ainda faltam SQL/tipos/CI do candidato acumulado.

Consulta operacional simplificada em staging encontrou três pedidos agendados, primeiro prazo em15/12, e nenhum sem prova atualmente válida. Não substitui o novo predicado completo. Nenhum pedido foi alterado manualmente. A autonomia aos18, titularidade própria e delegações continuam no F08 isolado; F22 não ativa essas partes nem encerra a governança F17.

Qualificação SQL do SHA `6a5fa9fa7f0a988a1a52860177e526fa01cf2817`: workflow `48618881167`, job Auth `149411385122`, 684 testes de banco aprovados/4.039 asserções, mais61 testes da proposta/587 asserções e um teste nativo/18 asserções, zero falhas. Inclui os sete novos casos. Tipos `48618887079`: quatro grupos concluídos com sucesso e interfaces ainda em andamento na consulta; CI completo acumulado ainda necessário.

### F23 — produtor duplicado de benefícios sem consumidores (removido)

`members/domain/access-rights/family-benefit-grants.ts` só era importado pelos próprios três testes, sem ligação ao runtime, DI ou export público do pacote privado. Removidos módulo e testes exclusivos dessa cópia (156 linhas). O produtor efetivo é `benefitDelivery` em Core, consumido pelo construtor de pedidos do Funnel e pelas bolsas; os testes de pedido já cobrem benefícios congelados, bibliotecas, extras e catálogo digital. A política efetiva de fulfillment é `family-purchase-fulfillment-v1`; o identificador da cópia retirada não identifica compras reais para a futura transição financeira F08.

Busca global confirmou ausência de referências residuais. Conferência focal após remoção: 27 testes/107 asserções aprovados nos contratos de acesso do Members e pedidos Core, sem falha. Sem alegação de ganho de latência: o módulo não era carregado em produção. O candidato acumulado seguirá para CI completo.

O pipeline oficial anterior `48572654640`, SHA `e363186c2e6b09956a72875aef67c56b7f70d41b`, concluiu com sucesso, incluindo deploy `149382849365`. O pipeline de a395 `48613572920` iniciou sua própria validação; ainda não é prova de implantação de a395.

Leitura direta posterior do Railway confirmou23 aplicações SUCCESS no SHA e363, mais Postgres e Redis saudáveis:25 serviços, zero problemas/falhas recentes e nenhum trabalho pendente. O resolver F15 ainda não está nesse SHA (ancestralidade conferida); os292,56s da etapa antiga neste deploy não medem a implementação paralela. Medir F15 somente numa implantação que o contenha. Tipos F22 `48618887079` concluídos com sucesso nos cinco grupos.

### F24 — teste de ajuda ao vivo perde diagnóstico quando o processo filho trava (em investigação)

No CI completo `48621449578` do candidato384349, `ci-pacotes`/`149420542779`: Kids1.731 testes aprovados e exclusivamente `live workspace handoff and durable drafts through the real UI` excedeu15s. O wrapper aguardava EOF dos dois pipes antes de mostrar qualquer saída, escondendo o último caso executado; não terminava o filho ao esgotar seu prazo. Ainda não há evidência da causa do travamento da fixture; não atribuir às mudanças F22/F23 nem tratar o candidato como aprovado.

Preparado diagnóstico por saída imediata e término nativo do filho aos14s, dentro dos15s originais; usa o mesmo executável Bun e oculta a janela Windows. Workflow temporário executa a fixture isolada, o wrapper e o contexto completo Kids, somente no GitHub, sem deploy. Remover o workflow após colher as evidências; manter a investigação até comprovar a causa. Nenhuma ampliação do prazo ou alteração especulativa do runtime do produto.

Diagnóstico `48625054608`, job `149433382590`, SHA4ae12c: três execuções diretas da fixture passaram (quatro casos,638–712ms por processo), três do wrapper passaram (657–680ms para o filho) e o contexto Kids completo passou1.732 testes/9.872 asserções em85,51s; o filho levou630ms nesse contexto. O primeiro diagnóstico751d usou filtro em vez de caminho explícito e não executou a fixture; corrigido o comando para `./tests/fixtures/...`, sem interpretar essa recusa como falha do produto. A causa original do timeout não foi reproduzida. Workflow temporário removido após colher os dados; preservado encerramento/diagnóstico no teste canônico.

A inspeção encontrou também uma espera que entregava o elemento happy-dom ao `expect(...).toBeNull()`, contrariando a regra documentada de não serializar o DOM nas tentativas. Trocada pela mesma comparação booleana, sem mudar o que a prova exige. Não alegar que essa mudança, sozinha, demonstra a causa dos15s anteriores. O candidato acumulado exige nova bateria completa; nenhuma alteração especulativa no workspace do produto.

### F25 — cartão de consentimentos conservava a sessão anterior (corrigido; qualificação acumulada pendente)

Três provas novas reproduziram o problema: texto/escolha/comandos continuavam visíveis após evento de troca de sessão ou aviso por storage, e a leitura pendente não era cancelada. RED focal: seis casos existentes aprovados e exclusivamente os três novos falharam. O BFF já recusava documento divergente, mas essa recusa não retirava a informação local nem encerrava o transporte antigo.

O cartão usa agora o ciclo compartilhado de instância da sessão: invalida a leitura, aborta o transporte, elimina comando de repetição/escolhas/recibo/erro anterior e mostra somente a orientação para reabrir. Resposta atrasada não reinstala texto ou opções. Não muda a regra de consentimento ou o estado persistido. GREEN focal: nove testes/30 asserções, zero falhas. A fixture passou a aguardar o toggle nativo de details sob act, retirando a emissão duplicada e os avisos React sem suprimir console. Biome e diff check obrigatórios antes do commit; tipos/navegador/CI do candidato acumulado ainda necessários.

### F26 — seletor não recuperava transporte transitório e bloqueava o event loop durante HTTP (em qualificação)

Todos os gates de a395 passaram, mas o deploy `149443044832` do pipeline `48613572920` recusou antes de qualquer provedor: `github-unavailable`, tentativa GitHub39866163200/1, página1, requestCount116. A mesma consulta respondeu200 pela CLI e por Node local, sem redirecionamento. Conferidos SHA remoto ainda a395 e todos os gates; uma reexecução oficial `149447873457` repetiu exatamente endpoint/contador. Não executar outras repetições cegas nem alegar a395 implantado. As23 aplicações permanecem no último e363 confirmado.

O adapter repetia502/503/504, mas não interrupção de socket/timeout. RED focal: cinco casos novos falharam e cinco de falha permanente passaram. Preparada recuperação do MESMO GET com teto comum de três tentativas, mesmo pacing e250/1000ms já existentes. Corpo interrompido por falha conhecida de transporte também pode ser relido; JSON malformado, certificados, redirecionamento, cancelamento, erros desconhecidos, autenticação e limites continuam recusados. Diagnóstico usa somente categoria fechada e número da leitura, sem causa, URL privada, resposta ou credencial. Referência de códigos: documentação primária do [Undici RetryHandler](https://github.com/nodejs/undici/blob/main/docs/docs/api/RetryHandler.md); timeouts têm tratamento explícito neste leitor idempotente.

A inspeção identificou também `spawnSync(git merge-base)` dentro dos quatro leitores paralelos, impedindo progresso de sockets/timers durante a ancestralidade. A prova com Git real descartável falhou antes: a leitura já estava concluída antes da primeira microtask do chamador. Preparada execução assíncrona do MESMO comando/argumentos, prazo15s e interpretação estrita de códigos0/1; demais erros recusam. A prova passou depois. Isso demonstra o bloqueio local; a causa de transporte original foi apagada pelo catch anterior, então a contribuição ao timeout observado ainda requer comparação remota.

Quatro suítes leves do baseline:136 testes/456 asserções aprovados, zero falhas; Node syntax e Biome limpos. Workflow temporário readonly comparará a395 e o candidato no GitHub/Node24, com o mesmo histórico real e medida do atraso do event loop. Não possui credenciais Railway/Cloudflare nem faz deploy. Remover depois da evidência. F15 ainda não tem medida válida da execução inteira nova, pois a primeira etapa recusou.

Comparação real `48630976439` / job `149454497122`, SHAa67b2c, concluída com sucesso no GitHub/Node24, sem credenciais dos provedores. Mesmo checkout/histórico/token: a395 recusou novamente na leitura116, execução39866163200/1, após91.372ms; atraso máximo medido do event loop40.198ms, maior que o prazo HTTP15s. O candidato concluiu todo o histórico em64.336ms, atraso máximo30ms, e selecionou exatamente e363 / CI48572654640 / tentativa2 / deploy149382849365, ainda ancestral ao checkout. O teste Git descartável e esta comparação demonstram o bloqueio síncrono e seu desaparecimento; não houve truncamento, mudança de bootstrap ou bypass da baseline. Workflow temporário removido após a coleta.

F15 passa a ter medida real do resolvedor novo (64,336s nesta amostra). As293s anteriores pertencem a outro histórico/onda e à implementação serial: não são comparação controlada de latência nem p95. A publicação continua pendente do CI completo do candidato final F22–F26; a395 ainda não foi implantado. A preparação adulta permanece isolada.

### F27 — interface de exclusão confundia falha com ausência e perdia a operação original (em qualificação)

Cinco provas RED reproduziram:503 de consulta liberando novo pedido, resposta de outro perfil oferecendo desistência, resposta perdida gerando outro UUID na repetição, troca de sessão sem abortar leitura e fila indisponível ocultando o erro. No BFF, outro caso RED mostrou200 com remoção nula aceito como confirmação de escrita; a fixture de desistência também retornava incorretamente estado scheduled.

Substituído o fluxo por cliente de protocolo, ciclo de requisição e painel compartilháveis, sem ator parental artificial. Leitura inválida fica indisponível; somente ausência validada libera a solicitação. O mesmo requestId persiste numa repetição explícita após resposta perdida. Contratos strict em Core são comuns ao BFF e cliente: respostas conferem perfil, operação e estado cancelado; fila limitada a20 não aceita perfil/operação repetidos nem estado encerrado. A confirmação não escolhe ator nem prazo. O cancelamento confere o prazo novamente no clique.

Transporte com cancelamento da instância/sessão e limite20s; respostas antigas não atualizam estado ou mensagens. Retirados casts, catch silencioso e versão artificial com supressão de dependências. A fila mantém dados anteriores quando a atualização falha, mostra o erro e exige conferência após cancelamento incerto. Somente recibo cancelado retira o item; não anuncia cancelamento por payload vazio. Os alvos de toque permanecem44px. O aviso distingue sete dias de espera, início irreversível e eventual conferência escolar, sem prometer apagamento exatamente no sétimo dia.

GREEN focal: dez testes de interface/aviso/data (29 asserções) e onze de Core/BFF (52 asserções), zero falhas. Inclui pedido/desistência completos por transporte simulado, preservação da fila e recusa local de cancelamento no limite. Não apagou dados reais nem qualificou os quatro pares. Tipos, navegador, CI acumulado e publicação ainda necessários. F17, equivalência de gestão dos responsáveis, continua aberto; este ajuste conserva a autorização atual do Auth.

Tipos `48636404803` no SHAd2f284: quatro grupos aprovados; interfaces recusou dois pontos novos. A consulta por chave dinâmica ao dicionário de erros pode ser indefinida sob noUncheckedIndexedAccess, apesar de hasOwn; agora o fallback cobre explicitamente esse resultado. A fixture inferia o tipo estreito de randomUUID no parâmetro de um contrato que recebe string validada: anotação explícita sem cast. Os dez testes focais/29 asserções continuam aprovados; nova qualificação remota necessária.

O candidato9761bf segue em tipos/interfaces/CI completo. Acrescentada prova Chromium dedicada ao painel F27 no workflow de interfaces: estilos/fontes/Dialog reais em1280/768/390/320px, escrita bloqueada sem reconhecimento, resposta perdida repetindo o mesmo UUID, recibo de outro perfil recusado, fila preservada em503 e resposta atrasada sem reinstalar dados após a troca de sessão. Somente transporte sintético; não qualifica purga, Auth ou staging. Execução remota pendente.

### F28 — contrato da interface de exclusão importava criptografia de servidor

Interfaces `48640277456`/job149487652792, SHA9761bf: o componente parental falhou ao compilar para navegador porque os novos imports de runtime de learner.ts alcançaram o barrel security e node:crypto/timingSafeEqual. O componente anterior só importava o tipo. Isso bloqueia a entrega F27; não foi publicado em staging.

Os contratos portáteis (pedido, alvo, estados, resposta, lista e prazo/cancelamento) passaram a learner-view.ts, uma única definição reexportada pelo módulo original. Os quatro consumidores de navegador usam esse subpath explícito. Confirmação, propósito e recibos criptográficos ficam no módulo servidor, com a mesma implementação SHA256 nativa e os mesmos bytes; nenhum polyfill ou algoritmo alternativo foi introduzido. O teste compila de fato a entrada portátil para browser e confere identidade do schema reexportado e paridade dos bytes/hash. Oito testes Core/38 asserções passaram. A prova Chromium e os tipos acumulados precisam ser repetidos após esta correção.

Interfaces `48643640618`, SHA93382c, ambos os jobs aprovados. Chromium executou a nova prova F27 nas quatro larguras e todas as demais interfaces; compilação sem erro Node. Tipos identidade/comunidade recusou apenas a opção write:false do novo teste Bun.build, ausente no BuildConfig da versão fixada. Removida essa opção: sem outdir a API já retorna os artefatos em memória. A prova focal continua aprovada; repetir tipos no novo SHA. O CI antigo9761bf foi cancelado por nós depois de confirmar SHA e falha de navegador conhecida, para priorizar a versão corrigida; não é aprovação do candidato.

O CI oficial de staging48640895066, SHA3adf1b, ainda está em andamento e não implantou. O job149489821490 falhou numa ACL de pipe Windows que excedeu10s durante verify, enquanto o mesmo SHA havia passado na qualificação48632162984. O GitHub recusou repetir o job enquanto o workflow não terminar (403/already running). Não houve alteração de prazo, remoção do teste nem acesso a produção.

### F29 — duas compilações no mesmo processo de testes invalidavam o resolver do Bun

CI93382c/job149499721909:4.968 testes Core aprovados e o novo teste de bundle falhou com EISDIR ao ler zod/index.js. Reprodução mínima local, Bun1.3.11: somente os testes de bundle activity-pieces + learner-removal; o primeiro passou e o segundo falhou com Unexpected reading file na mesma dependência. O módulo isolado passava; o problema aparece na sequência das compilações, sem mocks no pacote.

Ambas as provas usam agora um helper de compilação em processo próprio, mesmo process.execPath/Bun fixado, alvo browser e minificação; sem shell, sem artefato no checkout, com limite nativo4s/4MiB. O erro de compilação continua reprovando o teste. As verificações de conteúdo privado e de ausência de criptografia Node foram mantidas, e os testes não compartilham o resolver de builds. A sequência mínima passou (2/82); os três arquivos completos passaram (16/434). Nenhum runtime do produto foi alterado. O Windows do CI93382c também passou, com os mesmos arquivos agent-runtime de3ad; a ocorrência da onda oficial ainda exige repetição do job após seu término.

### F30 — leitura de sessão carregava handlers e editores na primeira abertura (em qualificação)

O Railway confirmou demora na aplicação, além do DNS do cliente: Escola /login11.005ms totais/10.983ms upstream; Família /login4.737/4.715ms e API4014.703/4.688ms. Perfil isolado na imagem real3ad do Escola, sem cookies nem reinício do serviço: Node22.24.0, startup663ms; respostas200 em17.541/111/55ms, RSS48.316.416→573.333.504B. Compilação CommonJS/coleta de lixo dominam; catálogo Python do Estúdio foi carregado. Não atribuir tudo ao transporte nem declarar p95.

Preparado contexto único de configuração/cookies/sessão/clientes, com composição dos handlers/mídia somente para quem os utiliza.86 consumidores de leitura migrados nos três apps; as mesmas funções de autorização e o mesmo objeto de sessão alimentam a composição completa. A prova de grafo recusa a entrada completa e aceita o contexto sem handlers/mídia/Estúdio. Focais:42/258 shell,48/960 Escola,3/9 Família, todos aprovados. Biome117 arquivos e diff check limpos. Comparação de builds reais no GitHub, tipos, interfaces, CI completo e posterior staging ainda necessários; nenhum ganho de runtime alegado antes dessa medição. Plano detalhado em docs/superpowers/plans/2026-12-10-shell-carregamento.md.

Atualização de entrega:3ad concluiu o CI oficial48640895066/tentativa2 e deploy149520292667:22 apps afetadas atualizadas; LiveRecorder não alcançado permaneceu e363. A repetição única do Windows passou após o término da tentativa1, sem ampliar prazo ou alterar ACL. O candidato a76 passou CI completo48646768862/tipos48646763027; F30 bloqueia sua promoção até resolver a demora observada. A revisão geral e F08/F17 continuam abertos.

### F31 — bateria SQL antecipada do Members não comportava a seleção canônica (em qualificação)

No SQL48654447693/149538317938, a seleção terminou1.816 casos aprovados,14.631 asserções,zero falhas em1.138,88s; instalação/preparação consumiram o restante dos20min e o job foi cancelado antes do contrato seguinte de aposentadoria. Não é bateria aprovada nem erro da migração. O CI canônico mantém seu SQL45min e a ordem original.

Preparada divisão somente da bateria antecipada em dois runners/Postgres independentes, com o mesmo teto20min e os mesmos opt-ins. Os seletores vêm diretamente do passo canônico de ci.yml, sem lista paralela.245 arquivos são distribuídos em123/122, preservando a ordem relativa; o contrato de aposentadoria executa uma vez no grupo0. Os outros11 serviços continuam uma execução cada, com a mesma configuração. Prova de cobertura para2/3/4 grupos, duplicação, ordem e recusa de índice inválido; junto da régua de portas,6 testes/109 asserções aprovados. A economia de tempo ainda exige execução remota; não aumentar timeout nem remover provas para fazê-la passar.

O primeiro diagnóstico frio32fce4 recusou no boot por ausência da configuração obrigatória de QA; não produziu comparação. Corrigido no fd5357 com chaves efêmeras, issuer/audience de QA e Gateway/JWKS local que conta e recusa qualquer acesso inesperado. Preservado boot estrito e exigência de zero consultas na entrada anônima. Nova comparação48663126829; interfaces48661694239 do runtime32fce4 passaram.

### F32 — as novas portas Família ainda vendiam a Jornada de oito postos (corrigido; qualificação acumulada pendente)

Em familia-portas.ts, as duas páginas da nova proposta ainda prometiam Jornada individual e a porta Kids descrevia8 postos do Faísca à Lenda. Substituída essa promessa por trilhas por faixa e progresso individual; Pensa explicado a partir do Construtor, coerente com a regra das duas primeiras faixas. Não se atribui controle parental sobre adulto. Preservados preços/quadro comuns, CTA, destino, noindex e gate comercial fechado. A mensagem COURSE_MOVED deixa de apontar para a Jornada já retirada: curso/aula e redirecionamento históricos não mudam.

Sete testes existentes/284 asserções passaram; Biome/diff limpos. Copy pública extraída e conferida com a skill revisao-copy: zero ocorrências mecânicas; revisão editorial comparou o guia fornecido e as permissões implementadas, sem promessa científica ou de resultado. Não é teste de conversão. Interfaces/build/browser remotos ainda necessários após o ajuste. Referências em termos e ofertas legadas foram inventariadas separadamente: documentos aceitos não serão sobrescritos por substituição global.

Primeira comparação F30 válida: Escola, diagnóstico48661634189/job149563784250, Node22.24.0, mesmo runner/builds separados. Baseline3ad:3.247/23/13ms; candidata32fce4:718/15/15ms. RSS908.476.416→259.977.216B. Status200,13.331B, SHA256 do conteúdo principal e cache privados idênticos nas seis leituras. É amostra de startup anônimo, não LCP/p95/autenticação. O workflow inteiro falhou por configuração ausente nos outrosdois apps; repetição corrigida48663126829 em execução.

### F33 — prova de autoria do ORM dependia do schema deixado por outra suíte (em qualificação)

A divisão SQL b7eb84/48663738253 preservou todos245 arquivos e expôs3 falhas em journey-readiness.test.ts: Postgres42703, courses.origin ausente. Grupo0 passou986 casos/9.160 asserções em406,37s, mais2/24 do contrato de aposentadoria; grupo1 passou827, falhou3,107 opt-ins pulados na soma, em508,31s. Não publicar a bateria como aprovada. As falhas estão na preparação parcial compartilhada, que não cria os campos que o ORM atual sempre usa; outro arquivo no grupo0 os vinha acrescentando antes.

A suíte de autoria agora abre banco GUID próprio pelo harness já existente de migrações oficiais completas e idempotentes. Retirados preparo parcial, aplicação manual só da0235 e limpeza manual de listas; o banco pertence à suíte e é descartado pelo mesmo harness. Os três cenários/asserts de criação, edição, clone e publicação continuam iguais. Orçamento60s de preparação é o padrão desse harness completo, sem mexer no prazo do produto nem no teto20min da bateria. Biome/diff limpos; RED real registrado acima, GREEN remoto ainda necessário.

F30 Kids, repetição com boot completo fd5357/48663126829/job149569041791: baseline3ad3.833/23/15ms, RSS628.838.400B; candidata1.028/21/18ms, RSS293.408.768B. Node22.24.0, mesmo runner, builds separados;21.151B, status200, hash do conteúdo principal e cache privados idênticos. Gateway de QA não foi consultado. Não comprova p95/LCP/fluxo autenticado. Família ainda em execução.

F30: diagnóstico completo48663126829/fd5357 aprovado nos3 apps,18 respostas200 com conteúdo principal por SHA256, bytes e cache privados idênticos por par. Família5.998→1.665ms/RSS715.120.640→308.461.568B; Escola3.028→698ms/RSS902.635.520→235.675.648B; Kids3.833→1.028ms/RSS628.838.400→293.408.768B. Mesma máquina em cada comparação, Node22.24.0/Bun1.3.11, sem cookies e sem consulta ao Gateway de QA. Amostras de startup, não p95/LCP/autenticação. Workflow temporário removido após colher os recibos, comando de QA preservado. Publicação e medidas posteriores ainda necessárias.

Cancelado por nós o CI obsoleto48661698728 do32fce4, depois de conferir SHA e ausência de falha, substituído pela qualificação acumulada que contém tambémF32. Não tratar cancelamento como aprovação. Tipos48661689385 e interfaces48661694239 passaram no32fce4; tipos48663742249 passaram na preparaçãoF08 b7eb84. SQL b7eb84/Auth149571235186 passou713/4366+61/587+1/18; somenteF33 do Members impediu aprovação da bateria inteira.

### F34 — janela do snapshot Auth podia sobreviver ao prazo físico (preparação F08; em qualificação)

Reprodução mínima com Postgres real, eacd64/48670741817/job149595789136: SELECT1 e espera real2.100ms entre instruções, relógio civil mantido no instante inicial. O statement_timeout não mede esse intervalo; o helper devolveu snapshot em vez de recusar. Caso falhou exatamente por operação não recusada, sem erro de schema ou transporte. Nenhum dado de produção foi alterado.

Preparado relógio único no Core: o menor orçamento civil/monotônico, origem herdada sem novos2s, estreitamento irreversível e falha terminal que não ressuscita ao repetir. Snapshot Auth, fonte financeira e confirmação de saída reutilizam a regra, conservando propósitos, hashes, comando e erros de domínio. Focais25/63 Core e7/33 Members aprovados; SQL posterior ainda necessário. A alteração permanece na preparação F08 e não altera o candidato geral99d8eb.

### Integração concorrente — PR342 recebido antes da promoção do99d8eb

O99d8eb passou CI completo48667041105 (29 gates, deploy QA pulado), SQL48667045598 (13 jobs) e interfaces48665326663 da mesma árvore de produto1b8a7c. Antes de promover, fetch mostrou staging avançada para a61e0cc88e pelo PR342 (perfis Kids), com544 arquivos diferentes desde3ad. Nenhum push para sobrescrever esse avanço foi feito. A qualificação anterior não cobre a árvore combinada.

Merge preservou a implementação recebida. Três conflitos eram exclusivamente imports: curso, Início e acervo; mantidos os novos leitores/componentes e shell-context. Sete leitores novos passaram ao mesmo contexto leve: home-data, own-creation-index, platform-context, platform-preferences, public-portfolio, platform-frame e Trilhas. Acrescentada verificação das entradas de leitura dos3 apps para impedir reintrodução do compositor completo. Focais após integração:42/258 shell e7/113 CI/partição/portas aprovados, zero falhas. Banco, tipos, navegador, CI completo e medição da combinação ainda necessários. A continuidade própria continua isolada e sua migração inédita deve ser regenerada depois das novas0315–0317 recebidas; não alterar o histórico aplicado.

### F35 — produtor factual do ranking não limitava a duração física do snapshot (em qualificação)

Reprodução SQL real8af04f/48679329687/job149625690267: pausa local2100ms antes de transmitir o primeiro set_config, com relógio civil fixo. statement_timeout ainda não mede essa espera; a leitura retornou sucesso e o teste falhou após2129ms, exclusivamente por ausência de recusa. Fonte usa agora o mesmo createAuthorityWindow do Core, iniciado antes da conexão, herdando o prazo original e conferido em cada SQL e após commit. Removidos o relógio civil duplicado e o schema duplicado da janela. O consumidor já conserva sua cerca monotônica da identidade; não alegamos vazamento observado. GREEN SQL posterior, tipos e CI acumulado ainda necessários.

A comparação de desempenho após integração passou nos três apps:48677807148/f07c66. Recibos e limites em docs/qa/familia-shell-integracao-20261210.md. SQL655ff6/48675975573 passou todos13grupos; tipos48675979297 e interfaces48675983652 passaram. O CI completo655ff6 ainda em andamento. F08regenerado1d4c91 passou SQL48677306068 e tipos48677309843; correção financeira posterior1e9fc1 exige requalificação. Ambos os navegadores foram liberados; a sessão Família está sem login e a conferência autenticada aguarda entrada do usuário na conta de teste. Decisão F17 confirmada e registrada no plano de governança; não representa encerramento da implementação.

F35 GREEN:6daaf3/48679963854/job149627890089 passou o mesmo caso SQL físico2117ms. Focais acumulados27/123 de Core/coortes/orçamento passaram. Workflows temporários do relógio e da medição retirados após colher os artefatos. Prova e limites em docs/qa/familia-ranking-prazo-20261210.md; a árvore consolidada ainda exige qualificação completa antes da publicação.

Integração adicional PR340/47772c189a:57arquivos apósa61, sem conflito; código de celebração por curso, vocabulário leve e correções Pensa preservados. Focais136/560 passaram. Cobertura incremental separada em familia-integracao-ferramentas-2026-12-10.md. Cancelado por nós somente o CI próprio655ff6/48675971688, sem falhas na última leitura, depois de conferir o novo CI66c38e/48680465260 no SHA exato; cancelamento não é aprovação. Nenhum CI/deploy da outra frente foi cancelado. O66c38e foi iniciado antes do novo avanço477 e não qualifica sozinho a combinação atual.

### F36 — preparação institucional podia deixar dados parciais entre casos (em qualificação)

SQL66c38e/48680469145/Institutions149629679006:74casos passaram; um beforeEach ultrapassou5s e continuou gravando. O próximo preparo recebeu seed ausente e a instrução antiga continuou como erro fora dos casos. Não foi negativa RLS inesperada. Reprodução mínima66fa37/48682401841/job149636365993: interromper a preparação depois das inserções apagou as duas escolas anteriores; caso falhou692ms com conjunto recebido vazio. Preparação agora em uma transação, com os mesmos repositórios/papéis reais por savepoints; IDs só são publicados após commit. Falha reverte TRUNCATE e todas as inserções. O preparo de duas escolas completas tem orçamento próprio30s; os prazos/asserções dos casos e políticas de produção permanecem iguais. SQL completo institucional e tipos posteriores ainda necessários.

### F37 — teste de estudo normal declarava o consumidor do Admin (em qualificação)

SQL1af5ef/48681039377/Auth149631647827:686casos DB passaram; proposta60/61, falhou só o novo caso de equipe no Família. O corpo retornou content_preview porque a própria fixture enviou x-consumer-id=admin-bff. Reprodução mínima66fa37/48682401841/job149636366612 confirmou a mesma falha59ms. A fixture passa a enviar member-shell como o BFF real; o trecho de prévia continua explicitamente admin-bff. Não alterar a autorização produtiva para satisfazer a fixture. GREEN da coleção e estudo real ainda necessário.

F36/F37 GREEN4e155b/48682939134:Institutions149638230293 passou77casos/22,84s e tipos; Auth149638230759 passou os10casos do arquivo/16,21s. Regressões de rollback e origem real aprovadas. Workflow temporário retirado após coleta. Prova em docs/qa/familia-fixtures-20261210.md.

### F38 — referências de runtime flutuantes trocavam a base do mesmo código (em qualificação)

Sondas SSH readonly guardadas observaram os12serviços Bun flutuantes em1.4.5, enquanto Auth/Members preservam suas bases1.4.4 fixadas. Família/Kids/Escola responderamNode22.24.0; todos no SHAa61e0cc88e. Fixados os19Dockerfiles flutuantes pelas versões observadas e digests do índice oficial verificados contra SHA256 dos bytes. Sem alteração dos runtimes específicos previamente fixados. Smoke remoto dos digests/instruções, CI acumulado e publicação ainda necessários; não há deploy desta correção por enquanto. Recibos/limites em docs/qa/familia-imagens-staging-20261210.md.

O deploy oficiala61/48669828649/tentativa2 terminou SUCCESS, job149616481331. A primeira falha SSH foi recuperada pela retomada da outra frente; não alegar mudança de código para corrigir transporte sem evidência da causa. A nova staging47772c está integrada na revisão e tem seu próprio CI/deploy. Produção continua somente leitura.

F38 GREEN99ad2c/48685574133/job149647306785:as duas imagens executaram as versões esperadas e os19Dockerfiles passaram no check sem avisos. O primeiro smoke394c6d/48684818796 recusou o nome do booleano de exigência do portão; renomeado para PARENT_GATE_REQUIRED, preservando o segredo separado e sua exigência. Quatro testes/14asserções do launcher passaram. Não houve supressão de regra Docker. Workflow temporário retirado após prova; build/deploy da árvore consolidada ainda necessário.

### F39 — cenários Pinta pressupunham controles fechados para todas as faixas (em qualificação)

CI1af5ef/48681034778/149633653177 apresentou18falhas: nas faixas com mapa já completo não há botão Mais opções do mapa; três fluxos também tentavam abrir ferramentas já expandidas. Artefatos DOM/traces confirmaram a grade e checkbox avançado presentes e a barra Recolher ferramentas expandida. Helper agora confere o estado real e uma opção avançada; expansão da barra é idempotente. Asserções de pixels/persistência, prazos e ausência de retries mantidos. Prova completa desktop/toque48685871885/b5e405a em andamento; detalhes em docs/qa/familia-pinta-cenarios-20261210.md.

O painel Cloudflare foi reaberto, mas voltou ao login; solicitada autenticação da aba, sem coleta de credenciais. A conferência anterior da zona não se torna leitura fresca por essa tentativa. A sessão Família também continua pendente de entrada do usuário. A revisão geral, F08 e governança F17 seguem abertas.

F39 GREENb5e405/48685871885/job149648345486:60cenários passaram2,6min em desktop/toque, zero retries; pixels, histórico, importação, cancelamento, reabertura e pacote Phaser foram preservados. Verificador oficial confirmou kernel/ABI/fontes atuais antes dos casos. Workflow temporário retirado após prova. O CI completo1af5ef/48681034778 terminou reprovado exclusivamente por ci-banco/F37 e chromium1/F39, com o agregadorci acompanhando a negativa; não é qualificação da árvore final. Nova rodada consolidada necessária antes da promoção.

### F40 — Início sem a sessão documental exigida pelos resumos dos filhos (em qualificação)

Navegação autenticada real: quatro leituras de uso/limites retornaram409. A meta da sessão existia apenas em layouts internos. Publicação centralizada no layout autenticado, com a régua parental existente e sem leitura remota extra; quatro publicações repetidas retiradas. Reprodução pelo layout/cartão/transporte reais falhou antes e passou depois. A troca de sessão continua recusada409; suporte e sessão sem sid não recebem prova. Sete testes focais externos aprovados, incluindo três casos no subprocesso. CI acumulado, deploy e reconferência autenticada ainda necessários. Recibo: docs/qa/familia-documento-inicio-20261210.md.

### F41 — releitura da intenção do Estúdio compara coordenadas SQL com o viewer (em qualificação)

Navegador autenticado: reservas200 e quatro confirmações409/STUDIO_SEALED_TICKET_INVALID, Kids/Membersa61. A coordenada interna subjectKind não pertence ao scope do tíquete, mas participava da comparação JSON inteira. RED e64a9890a9/48691878460/job149669087517 reproduziu o erro no PostgreSQL real,50ms. Comparação agora usa o mesmo storageViewer autorizado da reserva/confirmação; não remove nonce, janela, revisão, audiência ou proveniência. A regressão cobre consulta antes da prova, recibo depois de confirmar e nonce diferente. GREEN, CI final, publicação e salvamento real continuam necessários. Recibo: docs/qa/familia-studio-ticket-20261210.md.

F41 GREEN4e5d7d2bf5/48692635380/job149671690689:8casos/50asserções, zero falhas,13,39s; cenário Estúdio265ms. A rodada intermediária274eba falhou por uso incorreto do helper do teste novo; chamada corrigida sem relaxar a negativa. Workflow temporário retirado após coleta. A conferência de salvamento pelo BFF/R2 publicado continua necessária.

### F42 — catálogo integral não reconhecido como plano base (em qualificação)

`isFamilyBaseDelivery` ainda exigia Jornada Kids. Uma base só com o catálogo integral não gravava período e o extra posterior retornava `needs_review`. Reprodução real em PostgreSQL:8b10a321ea/48699243396/job149694340113,86 aprovados e1 falha; Core independente14 aprovados e1 falha. Identificação corrigida na origem compartilhada, preservando compras históricas e a distinção de biblioteca avulsa. Focais31/93 aprovados; acrescentada regressão SQL da base e do extra coterminal. SQL, tipos, CI e publicação do novo lote pendentes. Recibo: docs/qa/familia-base-catalogo-20261211.md.

O candidato anterior3b5a202ba0 passou CI completo(31 jobs aprovados), SQL, tipos e UI e avançou staging sem reescrever o histórico. CI de publicação48698957752 aguardava a onda anterior. Isso não conclui a auditoria nem qualifica F08/F17 ou o lote F42.

### F43 — processos intermediários impedem o shutdown dos servidores (em qualificação)

O conserto de partida do Multiplayer recebido de staging motivou a inspeção das demais entradas. Onze configurações ainda usavam `bun run --filter ... start`. Reprodução Docker real49a2bf3c89/48703960972/job149710277602: nas imagens Bun1.4.4,1.4.5 e1.3.11, o workspace deixou o servidor no PID8 e perdeu o SIGTERM, terminando137; a entrada direta executou no PID1, registrou o encerramento e saiu0. Os onze comandos e seus Dockerfiles foram alinhados; o Dockerfile do Arquipélago foi conciliado com o launcher já configurado e o Multiplayer recebeu digest para a mesma versão. Regressões permanentes no contrato de lançamento e no `ci-sandbox`; focais22/470 aprovados. GREEN remoto, CI e rollout pendentes. Recibo: docs/qa/familia-servicos-sigterm-20261211.md.

Staging recebeu4b66a87166 (cartões do Pensa e partida do Multiplayer), preservado pela integração293b2dd48d. O CI pendente de3b5a20 foi substituído pelos pushes seguintes da própria fila, sem cancelamento por esta revisão. A onda4cece7 concluiu com sucesso; isso ainda não publica as correções F40/F41 desta revisão.

O usuário confirmou que entrará na conta de teste. Aba Família foi trazida à frente; não navegar nem atualizar durante a digitação. A resposta não significa que a sessão já está autenticada.


### F44 — comandos de partida sem fase própria antes da onda (em qualificação)

O CI562719/48711186135 passou nas verificações, mas o job de publicação149759845056 recusou as11 alterações de `deploy.startCommand` do F43 no conciliador restrito a build. O apply comum também não pode antecipar o Auth; não afrouxar esses portões. Acrescentada projeção própria de partida com destino exato do manifesto, leitura estável, patch parcial único `skipDeploys`, confirmação sem reenvio e reconferência; planos frescos entre fases. Transporte e IDs comuns centralizados. Focais118/948 aprovados; conferência readonly do plano real, gates completos e rollout pendentes. Recibo: docs/qa/familia-partida-configuracao-20261211.md.

Conferência real F41 em4b66, Kids/Members SUCCESS com antecessores REMOVED: projeto novo de QA salvo/renomeado/reaberto pela interface; `seal/commit`200, status «Guardado na sua conta». Cache normal do aparelho conservado; recuperação sem cache ainda não exercitada. Três amostras de abertura do mesmo projeto mostraram os13 itens da paleta em571/468/496ms, mediana496ms, antes da nova onda. Protocolo e limites em docs/qa/familia-studio-ticket-20261210.md na branch de continuidade; recolher na integração final.


### F45 — leitura em lote fazia consultas por conversa (em qualificação)

Perfil real em PostgreSQL descartável: lotes1/10/50 faziam18/108/508 SQL.
Duas correções isoladas: dono escolar na leitura conjunta; mensagens, watermarks e
gravando cortes em um comando atômico. Resultado15/69/309 SQL, hashes dos recibos
normalizados iguais nas três versões. Negativas48742237698 e48745013485; positivas
48742797422 e48745820203, com41 regressões SQL aprovadas. Ordenação, microssegundos,
watermarks monotônicos, travas, validade e recusa de lote escolar misto preservados.
Detalhes e limites estatísticos em docs/qa/familia-conversas-desempenho-20261211.md.

A revisão72f13 passou nos testes globais e iniciou o deploy oficial48734254266.
Members5fc08858/72f13 ficouSUCCESS; a anterior740c82fa/eb1a foiREMOVED e registrou
app.shutdown comSIGTERM e app.stopped em08:24:43,162UTC, observados no RailQL.
Isso prova encerramento da aplicação nessa troca; não inventa código de saída do container.
Auth e aplicativos seguem sendo acompanhados até o término da onda. A atualização
concorrente8b757b/PR348 só acrescentou recibos e fechamento do escopo Kids, preservada
por merge; não conclui esta revisão integral nem F08/F17.


### F46 — snapshot antigo sobrescreve lease de outra réplica (em qualificação)

O job SQL da frente de continuidade encontrou dois claims da mesma operação.
Reprodução isolada real48746522564/b7a614: uma barreira de SELECT fixa o snapshot
antes de outro worker publicar o lease; o upsert antigo o sobrescreveu. CAS agora
reconfere o lease vigente, estado, vencimento, contador e finalização e retorna
as tentativas efetivamente gravadas. Seleção seguinte é fresca, limitada e exclui
candidatos disputados. GREEN isolado e cadeia em48747391305/622391; transplante
independente para a árvore geral em qualificação, sem publicar F08/F17 ou migrations.
Detalhes: docs/qa/familia-agendamento-concorrente-20261211.md.

### F47 — renovação familiar restrita ao comprador (em implementação isolada)

A proposta, capítulo7, permite que ambos os adultos financeiros administrem a renovação,
sem expor cartão/dados fiscais do titular. A rota existente só atende o comprador por e-mail.
Correção na branch qa/familia-renovacao-20261211: contratos separados, fatos em lote e executor
reutilizando o Payments; três tipos completos, SQL e HTTP passaram em48754005444/c0231057d9.
Intenção durável e autoridade financeira em implementação; não publicadas, sem migration
aplicada. Plano: docs/superpowers/plans/2026-12-11-gestao-renovacao-familiar.md nessa branch.

### F48 — filtro de avisos anuais exigia Jornada (qualificado focalmente)

SQL exigia journey/kids e omitia a base digital_catalog/family reconhecida pelo Core.
RED48754648312/a207b8; GREEN48755258398/f57f4e com20 casos e98 asserções no PostgreSQL real.
Predicado compartilhado aplicado antes do limite, preservando as bases históricas e recusando
biblioteca avulsa/sem capacidade. Seleção, lease, rechecagem e recibo conferidos; snapshot
intacto, sem reintroduzir Jornada. Sem migrations. Recibo: docs/qa/familia-avisos-anuais-catalogo-20261211.md.

### Conferência operacional após72f13

CI oficial48734254266 e deploy concluídos. Consulta atual do Railway:27 serviços SUCCESS,
nenhuma alteração pendente. Auth, Members, Família, Kids, Admin e Escola em72f13; Gateway
conservoueb1a porque os fontes Gateway/Core não mudaram nesse intervalo. PID1 conferido e
desligamento natural do Members anterior observado comSIGTERM/app.stopped, sem código de
saída inventado. Salvamento e reabertura real do QA no Kids foram reconferidos após a publicação;
protocolo e limites em docs/qa/familia-studio-ticket-20261210.md.

Nova sondagem pública sem login:Gateway/health e páginas de login Família/Kids/Escola tiveram
200 nas três amostras de cada destino; interfaces retornam private/no-store. Primeiras amostras
levaram3,3–5,6s e posteriores264–539ms; conservar os dados frios, sem atribuir causalidade ou p95.
Recibo local:public-health-after-72f13.json. Usuário autorizou continuar sem login: fluxos próprios
da Família e nova inspeção DNS/TLS no painel Cloudflare permanecem sem essa prova atual.

### F49 — benefícios do pacote ainda exigiam Jornada (em qualificação)

A prova nova de F47 revelou rejeição anterior ao SQL: FamilyOfferBenefitsSchema recusava
capacidade familiar com digitalCatalog=true e journey=false. Regressão dirigida confirmou a
falha; corrigida a exigência central para cobertura atual ou histórica, sem acrescentar Jornada
fictícia nem aceitar capacidade sem cobertura. Os demais benefícios obrigatórios permanecem.
Recibo e cuidados de implantação: docs/qa/familia-beneficios-sem-jornada-20261211.md.

### Qualificação global de F48/F49 — correções de teste e instalação

CI48759377023/a4e07db: typecheck-3 recusou a comparação do fixture anual com literais
ampliados para string. A prova de preservação agora compara o hash canônico da entrega
persistida com o original, sem coerção de tipos nem igualdade dependente da ordem do JSONB.
Multiplayer parou antes das suítes: o feed Microsoft herdado do runner respondeu403;
APT reportou também InRelease sem assinatura. A configuração seleciona a fonte Ubuntu
deb822 já assinada pelo keyring original e um diretório de partes vazio, preservando os
arquivos dos fornecedores. Nenhuma validação de assinatura foi relaxada. Contratos locais:
RED2 falhas; GREEN21 testes/476 asserções. A instalação real e os tipos globais aguardam
a próxima execução completa; estes contratos locais não qualificam as suítes remotas.

### Qualificação posterior e publicação recebida

a3b5385ce6 passou no CI completo48772134761, tipos48772145780 e interfaces48772151735.
O SQL adicional48772140288 falhou durante a preparação de25 revisões do teste histórico de
Catalog. O caso agora mede a leitura separadamente do preparo real, sem aumentar seus5s:
c8dffaa9cc/48779872497 aprovou todos os grupos SQL; Catalog67/340, duas leituras25,29ms.
O CI completo desse checkpoint foi substituído/cancelado após indexar os quatro gates da
correção seguinte. Não confundir esses recibos com qualificação global da HEAD atual.

O CI oficial48767178001 publicou b4998a4700. Na leitura posterior,27 serviços SUCCESS e
nenhuma operação pendente. Kids66b8fcf8 está nessa fonte. Reabertura do projeto próprio de QA
confirmou13 itens, execução e indicador de salvamento após autosave normal; nenhum conteúdo
editado. Medição em documento novo com cache normal:primeira513/568ms, reaberturas96/139,
95/135,192/234ms (controles/execução), mediana96/139 versus91/133 do recibo3e9f. Conservadas
a primeira abertura anterior2731/2224, as demais amostras e uma medida incompleta; não são
p95, LCP/INP nem prova de causalidade. Recibo local staging-editor-after-b499.json.

### F50 — resposta da Faísca simulava clique por classe CSS (corrigido, qualificação isolada)

Composição com a ação real de LessonSections substitui a procura global de botões. Preserva
salvamento, bloqueios e conclusão; mudança efetiva de seção fecha a resposta. Regressão
local falhou antes e passou depois. Navegador cobre503, recuperação por Enter e trava final.
Detalhes:docs/qa/familia-faisca-navegacao-20261211.md. Não publicado por esta revisão.

### F51 — celebração sem foco modal/Escape (corrigido, qualificação isolada)

Reutiliza useModalA11y e rolagem do conteúdo sem perder o topo. Elimina o link duplicado.
e3f0b47871/48783293407 aprovou os três jobs, incluindo67/241 e84 estados+21 trilhas.
O harness não copiava os posters reais do build; agora usa sync-assets.ts e exige decode
da imagem.5a3636fc4e/48784803189 aprovou novamente navegador e dois tipos. Arte de celebração
em staging respondeu200/image-webp,17258bytes e hash igual ao manifesto. Nada foi alterado
no acervo remoto. Detalhes:docs/qa/familia-faisca-celebracao-20261211.md.

### F52 — duas consultas periódicas de recados no Kids (corrigido, qualificação isolada)

Menus desktop/móvel mantinham dois pollings mesmo com um escondido. KidsTeacherUnreadProvider
centraliza a fonte por perfil/documento, oculta e encerra após mudança da sessão e não usa
cache global entre pessoas. Regressão local esperava1 e recebeu2; conjunto69/253 passou
após a correção. ba021765bd/48785418235 aprovou navegador e dois tipos; prova nativa conta
um GET na montagem e um no refresh para ambos os selos. Detalhes:docs/qa/familia-recados-polling-20261211.md.

F47:b2252414a4/48782323307 passou nos12jobs, oito tipos e SQL35/203. Comprador que saiu,
dois adultos atuais, pausa e alertas após persistência estão conectados na branch isolada.
Fila/inspeção nominal e avisos factuais de encerramento operacional continuam em implementação.
F08/F17 e a concordância para exclusão/união de perfis continuam abertos e não publicados.
A inspeção atual de Cloudflare e fluxos próprios da Família continuam sem login, conforme a
orientação do usuário de prosseguir nas demais verificações. A revisão integral segue aberta.

### F53/F54 — Apoios excedia a janela; heróis recortavam ações (corrigidos, isolados)

Reprodução negativa48786547226: Apoios381/282px. A grade responsiva resolveu o excedente.
A inspeção revelou recorte de Meu personagem e sobreposição de adesivos não detectados pelo
scrollWidth global. O teste ampliado48790341194 reprovou também Ouvir no herói em375px.
Quebra natural dos balões/botões e colunas calculadas dos adesivos corrigem a origem.
52ca844f5f/48791413995 aprovou navegador e dois tipos, incluindo50 capturas adicionais,
conferidas visualmente nas telas afetadas. Detalhes:docs/qa/familia-faisca-responsividade-20261211.md.
A candidata ainda exige quatro gates globais e conferência após publicação.

### F55 — concordância ultrapassava o cartão em320px (corrigido na candidata privada)

A prova nativaeccddd3df4/48809462315/job150068643060 mostrou o botão de concordância
ultrapassando o cartão. A base dos quatro estilos de botão Família permite quebra de linha,
largura máxima do recipiente e padding vertical. c7716563d8/48810212099 passou os13jobs,
incluindo navegador com320–1280px, reautenticação explícita, resposta perdida, mesmas escolhas
e encerramento na troca de sessão. As capturas320px antes/depois foram inspecionadas.
O tema foi regenerado pelo script oficial; ainda não foi publicado em staging.

### F56 — fatos de sessão própria sem contexto/autenticação suficientes (em qualificação)

REDf2798d1500/48813915751/job150084350700:475pass/2fail/3154assert. A fonteOwnRegular
aceitava portadorEscola; o pedido não comportava fatos de autenticação persistida. A correção
recusa Escola/autenticação futura, compartilha o snapshot/prazo monotônico original e permite
pedido opt-in de autenticação sem mudar a resposta antiga. b18e1c06be passou o jobSQL;
a rodada inteira reprovou os tipos de uma fixtureKids nova, corrigida depois.
O Funil passa a exigir autenticação factual nas ações já sensíveis e também no serviço/store
da renovação, antes de replay. Focais87/402 e8/31 passaram. Continua na candidata privada,
com SQL/tipos da composição e a revisãoF08/F17/F47 ainda pendentes.

### F57 — cartão Conheça bloqueia o avanço real em tela estreita (correção em qualificação)

Prova87277639ae/48816104968/job150092120805, com MainContainer/LessonSections reais:
o cartãofinal intercepta o clique em Próxima parte. A captura mostra uma coluna de texto
espremida entre mascote/áudio; o fallback de posição sobrepunha o alvo quando a altura não
cabia acima ou abaixo. A correção distribui cabeçalhos em grade, mede conteúdo por
ResizeObserver e escolhe uma região livre acima/abaixo/lados. Conteúdo alto rola nessa região;
o alvo permanece fora do cartão. A janela acompanha redimensionamento.
Dois casos locais de geometria/experiência,13assert, passaram. A prova nativa reforçada
confere interseção, clique real,320×568 e redimensionamento. GREEN remoto ainda pendente.

A captura atômica863d5c2140 e o diagnósticoeccb82f14f/48823684704 revelaram outra causa:
o reset global de movimento reduzido cria transições CSS de top/max-height com duração
positiva em elementos cujo transition-property inicial é all. O cartão calculado em491px
ainda aparecia em601px, sobre o botão, com duas transições ativas. A geometria do passeio
passa a declarar transition-property:none; as animações próprias do dedo/anel permanecem.
Não foi adicionado atraso à prova nem removida a verificação de interseção.

GREENf90cdef795/48824680577/job150122566901: a prova do player real passou nas três
faixas, quatro tamanhos (incluindo320×568), redimensionamento, gravação única, clique real
na ajuda/avanço e trava de conclusão. CapturasFaísca/Explorador320×568 foram inspecionadas:
cartão dentro da janela, próximo controle livre e conteúdo alto com rolagem.
O workflow temporário foi retirado; a prova permanece no CI e na suíteUI oficiais.
Isso ainda não qualifica a composição inteira nem confirma publicação em staging.

### F58 — continuação do Construtor buscava/cliqueava botão no DOM (candidata privada)

O lotec04dcc7b7f foi integrado com309 arquivos adicionais, inventariados em
familia-integracao-explorador-construtor-2026-12-11.md. Na junção, a continuação por
seletor do Construtor foi substituída pela ação real do player, junto com Faísca e
Explorador, sem duplicar o banner. RED no componente original:0pass/1fail; corrigido:
1pass/5assert. A composição focal passou70testes/263assert. Prova nativa ampliada para
as três faixas, ainda pendente. O provider único de recados e a voz nova foram preservados.
A migration privadaF08 ausente no banco foi regenerada oficialmente como0322, após a
0321 de Mural recebida; SQL idêntico e snapshot/journal conferidos. Nada foi aplicado por
esta revisão no banco de staging. O inventário309 e a revisão geral continuam abertos.
