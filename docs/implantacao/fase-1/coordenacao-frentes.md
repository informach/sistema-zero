## 04/12 — Revisão de integração do Jogo de Treino (direção)

Revisão solicitada pela direção sobre extensão e recursos gerais, isolada em
`D:/sz-jogo-treino-review-20261204`, branch `review/jogo-treino-20261204`. Base inicial
`46c0f613e`; composição posterior `395d1d480`. Sem produção, novas licenças ou conteúdo publicado.

Corrigidos codecs/ordem, domínio numérico e visual, ciclo de vida, robô, foco/pausa/contraste,
autoria com undo nativo, cartões autorizados e arte oficial. A Ponte guiada fica de leitura
para não perder travas/lacunas/cartões. Evidências e estado da integração em
`docs/qa/2026-12-04-jogo-de-treino.md`. CI completo remoto em acompanhamento.

Player, `ruleRef`, `WorkshopBinding`, conferência server-side e autoria no Admin continuam nas
frentes responsáveis. O repasse foi atualizado com os requisitos de validação/deduplicação dos
avisos de rodada. Não declarar bibliotecas concluídas nem cobertura curricular integral com base
nas 16 peças atuais. Checkout principal e alterações de outras frentes preservados.

## 04/12 — Frente nova: extensão Jogo de Treino do Estúdio (direção)

A direção aprovou em 04/12/2026 a extensão **Jogo de Treino** do Estúdio (jogos educativos de matemática e computação que a criança monta e joga), com plano em `~/.claude/plans/eu-quero-que-voc-frolicking-matsumoto.md` e canvas da proposta. Worktree própria `D:/sz-jogo-treino-20261204`, destacada da `origin/staging` `d53658e92`, branch temporária `feat/jogo-de-treino-20261204` (apagada depois da integração).

Arquivos comuns que esta frente toca:
- Studio: pasta nova `official-extensions/training-game/`, registro `blockly/extensionAreas.ts` (áreas de extensão, aditivo) e ganchos de poucas linhas nas fachadas (`ir/schema.ts`, `generators`, `parsers/js.ts`, `blockly/buildIR.ts`, `blockly/workspaceState.ts`), catálogos de blocos, paleta e `preview/inputBridge.ts` (aviso `sz:round-played`).
- Core: uma condição aditiva em `learning/project-structure.ts` para o objetivo "usou o bloco" contar blocos dentro das áreas de extensão (`sz_frame_<extensão>_<área>`); as áreas do núcleo não mudam.
- Sem migration, sem Gateway, sem Members.

O player de atividades (P1-11), o `ruleRef` (F3) e o `WorkshopBinding` NÃO são tocados por esta frente: o que a biblioteca precisa sai como repasse para a coordenação no fim da frente.

## 03/12 — Frente nova: melhoria do admin (direção)

A direção abriu a frente de melhoria do admin, com plano aprovado em 03/12/2026. Documento da frente: [admin-melhoria](../admin-melhoria/README.md). Trabalho na worktree própria `D:/sz-admin-20261203`, destacada da `origin/staging` `22e046e19`. Publicação por lote na staging depois de fetch e rebase, sem force-push e sem tocar worktree de outra frente.

Arquivos comuns que esta frente toca:
- Core: subpaths novos e aditivos `team-operations` e `editorial`. No último lote, `professor` entra em `USER_ROLES` e nasce a lista `TEACHING_ROLES`; `TEAM_ROLES` não muda.
- Gateway: só arquivos de rota novos em `src/infrastructure/config/`, importados numa linha.
- Members: tabelas novas e composição das rotas novas.
- Auth: rotas novas de leitura da família para a equipe (aditivas, sem alterar os contratos da P1-02).

Ordinais assumidos a partir do journal remoto vigente, sempre conferidos de novo antes de gerar:
- Helpdesk 0023 em diante;
- Members 0235 em diante;
- Auth 0052;
- Payments 0036.

Se outra frente publicar antes no mesmo número, esta frente gera o seguinte pelo gerador oficial. Nenhuma migration publicada é editada. Esta frente não altera o aceite de nenhuma etapa P1.

## 03/12 — Repasse para outra máquina e mudança da base comercial

A direção autorizou integrar o WIP desta frente na staging e enviar ao remoto para continuidade em outra máquina, sem promoção a produção. Proposta vigente:docs/propostas/sistema-zero-familia-2026-12-03/index.html. Ler repasse-2026-12-03/LEIA-PRIMEIRO.md antes de retomar. Etapas continuam abertas; testes parciais não aprovam o conjunto. Preservados manifestos antes locais em .tmp. Fonte comercial nova substitui preços/composição/retirada do adulto do plano antigo; arquitetura e regras técnicas compatíveis permanecem, conforme decisões técnicas preservadas.

## 03/12 — Root: qualificação17, correções e novas reservas de origem

- Diagnóstico17 `5481bf3d32be26cc399d3df56c12c997435a0e04`: tipos47124059218 passou4/4 grupos; SQL47124064959 passou8/9 serviços. Members teve4 falhas. Root corrigiu um adaptador real (callback de histórico recebe tx; budget recebe validUntil) SEM relaxar parser, e três falhas de preparação/closure de fixtures. Focal13/75 verde, `.tmp/native-sql-seventeenth-four-remediation.log`. Novo SQL remoto da composição posterior ainda necessário. Nunca integrar/deploy essa branch diagnóstica.
- Fonte factual da coorte: Root montou Auth/HTTP/helper actual; probe1/31 verde com G3 anterior e P/A/C (A/C removidos), adulto de UUID=P absent. Sem ranking calculado. Campo de coorte Members2A aguarda origem real por domínio; sem DI/rota pública ou positivos por classificação fake.
- Origem por domínio: Root revisou record JSONB reconstruível/hash/correlações, FK4/FK10 e UNIQUE7. **0230** reservada para geração oficial de SOMENTE subject_domain_review_receipts + subject_domain_origins; **0231** para custom oficial INSERT-only UPDATE/DELETE/TRUNCATE. Não há aplicação remota autorizada por esta nota. Fonte guardian_subject_context_v1 passou6/28 em PG/HTTP, admite pending com guarda atual e conserva JWT/janela.
- A reserva **0230 provisória da P1-11 está revogada**: ela fica SEM ordinal reservado até fechar as dependências P1-02. Não gerar/renomear migration na worktree externa. O próximo ordinal real será dado pela coordenação com o journal vigente.
- Identidade recebeu produtor/leitor real e integração de controles/adultos E1/E5/E7; contexto privado nominal, sem DTO/browser/Study inventado. Historical review não pode usar só Auth atual, data, role, audiência ou decisão file-only para atribuir wallet. Sem evidência/decisão auditável, requires_resolution. Nenhum dado remoto alterado.
- C1 fonte/manifesto: quatro tabelas isoladas, extrações V1 literais verificadas,28/144 puros/metadata verdes. Root exigiu retirar retired sem receipt real, ligar header ao recibo da mesma revisão e plano de triggers. Ainda SEM main/DDL/SQL; depende das origens230/231. Importação, bytes, retirement e ativação continuam gates, não itens concluídos.
- Foto do avatar Root: plano `docs/superpowers/plans/2026-12-03-snapshot-avatar-nativo.md`; Core/Domain5/35 puros verdes, duas tabelas ISOLADAS com FK4/FK7 persona/head confirmado. Sem main/ordinal/DB/DI/BFF/R2/worker. Não declarar a foto corrigida: protocolo ainda em construção. Eliminará PUT antes de autoridade, escolha por aparência e limpeza de prefixo por UUID.

Root mantém P1-02/P1-03/P1-05/P1-09 abertas. Staging observada d7b33ee02, avanços só locais. Venda/adult-removal permanecem desligados. Sem produção, cobrança, bolsa ou mensagem real.

## 03/12 — Root: integração dos relatórios, G3 e reserva de migration

Direção vigente: Root conclui P1-02/P1-03/P1-05/P1-09. Nenhuma aceita. Staging permanece d7b33ee02; código recente só na worktree de integração.

- Snapshot15 diagnóstico 28d58774a710a9658bb1a83fb424c4f95c14af32: tipos47110496129 passou nos quatro grupos. Não cobre os deltas posteriores de G3, budget, store de aula e jogos nos relatórios. Snapshot diagnóstico não pode ser integrado/deployado.
- Relatório periódico integrado por guarda atual: Auth/Members/Hub/API Gateway/Messaging/PostgreSQL reais passaram1/9 em `.tmp/parent-report-games-full-stack-second.log`. Jogo publicado factual entrou no resumo; ACK perdido após202 foi recuperado com Message/outbox únicos; segundo ciclo não reenviou. Sem worker/provedor SMTP. Primeira tentativa falhou só na fixture, que convertia geração UTC6 textual para timestamptz antes de inseri-la em campo text; corrigida a fixture, sem afrouxar constraints.
- Focais de relatório21/464 verdes, incluindo indisponibilidade opcional explícita, eco/hash/coorte e menor lease Hub. Parent-controls: fixture apagava SID e o helper o recompunha; agora SID vazio explícito chega ao guard real. Focal conjunto15/69. Não foi alterada regra de autorização.
- G3 entregue para revisão: `.tmp/g3-native-own-gamification-manifest.json` e handoff de mesmo prefixo. Budget SQL usa mínimo acumulado e finalguard, RED0/4→GREEN17/50; probe Auth/Study/Members/PG1/26. Ranking/coorte/league e classificação do histórico cruzado continuam gates; composição WIP não autoriza corte/deploy.
- Unidade B de criação contextual de aula: Root revisou tabelas/FK4/FK9/checks e autorizou ligação mínima ao schema e geração oficial da **0229**. A reserva anterior de0229 para P1-11 era provisória e está substituída: **P1-11 passa a0230 provisória**, sujeita ao journal no momento da geração. Não houve alteração na worktree externa P1-11. Sem renomear migration, editar snapshot/journal manualmente ou deixar lacunas.
- Aprendizagem recebeu janela SQL exclusiva para prova GUID de B e geração oficial. Identidade investiga origem cruzada FREE→âncora→G3 sem SQL até liberação; comércio encerrou Hub jogos e faz levantamento readonly de ranking/coorte. Root integra e corrige todos os blocos.

Sem produção, cobrança, bolsa ou mensagem real. Novas variáveis/migrations de relatórios ainda não aplicadas na staging.

## Coordenação — 03/12/2026 — prova integrada, correções de revisão e snapshot15

- Relatório real: Auth+Members+API Gateway+Messaging+PG passou1/7 (`.tmp/parent-report-acceptance-full-stack-socket.log`). Fixture injeta perda de ACK só depois de receber202 real; cron recupera recibo, há um Message qualificado/QUEUED e um evento, e o segundo ciclo não recria nada. Sem worker/SMTP/provedor. Dois ensaios anteriores usavam Gateway.handle sem listener próprio e eram recusados por IP vazio; Root corrigiu a fixture para subir o servidor Gateway real, preservando a proteção.
- Revisão do cron encontrou uma lacuna da fonte Auth: pedido antigo podia omitir filho elegível surgido depois da enumeração. Root reproduziu em PG (RED0/1) e agora compara cardinalidade+IDs com TODO conjunto elegível do guardian na mesma RR, limitado101 para recusar grupos acima100. GREEN9/40 em `.tmp/parent-report-complete-cohort-green.log`. O snapshot14 não contém essa correção; o15 contém.
- V2: revisão independente encontrou adoção sem âncora de creator_journey_course_grants e mastery_submissions/awards. Root reproduziu os dois primeiros isoladamente (RED2/2), incluiu as três fontes na recusa sem geração e manteve namespace adulto separado. GREEN8/26 completo em `.tmp/materialization-v2-pedagogy-green.log`. Gateway Auth seguia307 com token/comando: REDTCP comprovou segundo listener; redirect:error/no-store, GREEN19/27 em `.tmp/materialization-v2-redirect-green.log`. Manifesto congelado original não incorpora esses quatro ajustes Root posteriores.
- V2 initializing guarda preparação pendente (registry/âncora/operação), sem earned. A atomicidade dos quatro registros é de COMPLETE, não de qualquer retorno not_ready. Sem DDL nessa correção e sem adoção por GET.
- SQL14 run47106477714: oito serviços passaram, Members teve três falhas. Duas fixtures de learning-storage-context ainda chamavam initializeLearnerV1 como writer; Root converteu a V2 sintética explícita com assert ready, GREEN2/36. A terceira é award/publicação concorrente retornando CATALOG_BUSY; focal1/5 passou, arquivo inteiro45 está em execução para investigar, sem mudar NOWAIT ou presumir flake resolvido.
- Tipos14: interfaces verdes; financeiro/Members apontaram resíduos de fixture, corrigidos com DTO parse, guards e tipos contextuais. Auth apontou DOM alcançado por import type/Pick do agregado LearningExecutionService. Root extraiu learning-execution-request/porta backend e reexportou o request para preservar consumidores. Revisão independente confirmou a cadeia original até SectionProgression/Studio e que os probes agora não a alcançam. Não adicionou lib DOM, casts ou supressões ao Auth. Conjunto focal22/459 e HTTP Messaging4/39 passaram.
- Snapshot15 diagnóstico: `28d58774a710a9658bb1a83fb424c4f95c14af32`, branch `codex/fase1-native-types-20261202-adf1bebb`, tipos47110496129. Identidade e financeiro passaram; aprendizagem/interfaces ainda em andamento ao registrar. Inclui DI/lock final do relatório, prova integrada nova e V2 corrigida. NUNCA integrar ou implantar a branch de diagnóstico.
- Coordenação mantém P1-02/P1-03/P1-05/P1-09 abertas, staging emd7b33ee02 e produção intacta. G3 está com a frente interna, com seis SQL iniciais6/22 e baú/TTL/HTTP/coortes ainda pendentes. Não ativar o me nativo enquanto callers ranking=true não tiverem coorte qualificada.

## Coordenação — 03/12/2026 — materialização V2 e integração dos relatórios

- A prioridade continua sendo fechar P1-02/P1-03/P1-05/P1-09. Nenhuma das quatro está aceita. Staging/HEAD seguem em `d7b33ee02`; os avanços abaixo estão na worktree de integração, sem produção, vendas ou mensagens reais.
- Materialização V2 recebida/congelada: `.tmp/learner-materialization-v2-manifest.json` e handoff. Geração UTC6 vem da criação original no Auth; Members grava âncora, operação, registry e Jornada numa TX. V1 só consulta recibo histórico aplicado, sem novos efeitos. Provas informadas:127 casos distintos; revisão independente da coordenação em andamento. Sem DDL. Os sete perfis antigos não foram adotados por GET ou por inferência local. A frente retoma G3 nos arquivos reservados, preservando V2.
- Root fechou a leitura factual periódica: mesma projeção do dashboard, finalidade própria, geração/origem conferidas, opt-out no mesmo RR e orçamento por SQL. SQL4/16 e regressão dashboard9/23 passaram. `observedAt` é fixo para todos os filhos e para a requalificação; nenhuma soma muda de semana durante o percurso.
- Fonte de aceite Members preparada e composta: requalifica Auth, preferências, nomes, versões, gerações, conteúdo e URL configurada; não recebe SID parental fictício. Unit4/29, HTTP3/24, adapter Messaging3/15 e configuração/autenticação Gateway2/27 passaram. Probe Auth→Members/PG reais1/15 passou com A removido, B atual, adulto C=P, opt-out, conteúdo alterado, guarda revogada e Auth indisponível. Primeiro ensaio503 no opt-out era fixture sem atestado factual de expiração da sessão; a fixture passou a usar o RF real, sem flexibilizar a aplicação.
- Messaging recebido/congelado em `.tmp/parent-report-acceptance-manifest.json`:0004 adiciona uma coluna privada,0005 custom gerada oficialmente impõe aceite/imutabilidade/prazo no fechamento da TX. SQL final6/27 passou, incluindo remetente imutável e worker legítimo após o lease. Retenção preserva recibo durante a admissão; não há ledger perpétuo. Essas migrations ainda não foram aplicadas em staging/produção.
- A restrição inicial da coordenação de congelar o candidato após UNKNOWN foi revista: o propósito lógico é responsável+geração+semana. Status aceito encerra; not_found não prova ausência de RPC em voo, mas permite outro candidato válido ao PRIMEIRO aceite. A unique de Message/outbox escolhe um vencedor; o perdedor409 consulta o mesmo locator sem exigir seu próprio hash. Message aceito nunca muda e semana encerrada nunca reabre. Nenhum novo journal/DDL/PII foi criado para impor uma garantia comercial inexistente.
- Cron novo preparado e revisado pela coordenação, substituindo a composição do cron financeiro antigo: candidatos da guarda, grupos completos paginados, varredura além dos200 primeiros e counters accepted/recovered, sem markSent. Root reaproveitou lock de sessão e aguarda o ciclo no stop, sem HTTP numa TX-portão. Conjunto local builder/ciclo/transporte/fonte27/492 passou. Integração completa com Messaging e catálogo de jogos qualificado continua gate; as provas de unidade usam dublês explícitos. O resumo informa quando jogos não estão disponíveis, sem inventar ausência de publicação.
- API Gateway: consumer HMAC `messaging` restrito à única fonte Members; accept/status só para HMAC `members`. Nova configuração `MESSAGING_HMAC_SECRET` (Gateway e Messaging) e `GATEWAY_URL` (Messaging) ainda precisam de implantação controlada. Não registrar em `.railway/variables.ts` como existente antes de conferir/aplicar no ambiente. Sem esses valores a nova aceitação recusa, preservando leitura de recibos. O cron e a fonte exigem a URL pública Kids configurada.
- Snapshot14 de diagnóstico, NUNCA integrar/deploy: `1730cebfff0084a74e5e9b3da375672b86701e13`, branch `codex/fase1-native-types-20261202-e46cb8d1`; tipos47106359877 e SQL47106477714 em andamento no momento desta nota. Agora Messaging participa dos tipos e do SQL antecipado. A troca final da DI/lock do cron é posterior à captura e ainda precisa de tipos remotos. Snapshot13 tinha só seis erros readonly em fixture Members; Root corrigiu sem casts.
- Probe FREE BFF depois da mudança de composição HTTP para seu package proprietário:1/18 verde17.89s (Auth/TCP/SQL/codecs reais; Gateway dispatch/R2/signing são dublês). Isso não fecha corte de lesson-*, recuperação R2, inventário histórico ou ativação219.
- P1-11 segue preservada na worktree externa, sem publicação/aceite. Onze achados e F1/F2/F3/F5 permanecem em `revisao-entrega-p1-11-2026-12-03.md`; reserva0229 é provisória, não licença para copiar schema velho ou gerar migration vazia.

## Coordenação — 03/12/2026 — identidade própria, relatórios e arquivos

- G4 recebido/congelado: children-stats usa guarda atual e ParentDashboard; UI/BFF sem zeros fabricados. Members26/140, BFF6/65, Kids49/207, Auth+Members+Hub reais1/11. Root ajustou somente dois asserts unknown em sua prova, sem casts. Manifesto/handoff em `.tmp/p102-children-stats-factual-*`; probe incluído nos dois workflows.
- G1/G2 persona recebido/congelado: mesmos stores/motores sob identidade/lifecycle/janela atuais. SQL11/50, HTTP23/137 e Auth→Members1/23; RED namespace com restauração SHA. Histórico sem âncora e foto R2 continuam gates, sem aceite de corte. G3 está em plano/extrações; depende também de geração factual na materialização inicial, ainda sem adoção automática de Jornada antiga.
- Snapshot12 `f686c4eb4adad15ec2bcfb7f3b164da073026794`, tipos47093168762: aprendizagem/financeiro passaram. Identidade apontou três resíduos de fixture (headers union e json unknown), corrigidos. Interfaces apontou captura opcional e duas instâncias Elysia de peers diferentes no probe BFF; Root colocou a composição HTTP na fixture proprietária Members e retirou a dependência Elysia do BFF. Revalidação remota pendente.
- SQL12 run47093232009: sete serviços passaram; Members teve uma falha na versão antiga da prova de expiração persona. A versão atual usa bloqueio real testemunhado por pg_blocking_pids e avanço de relógio após INSERT, em vez de60ms/pg_sleep; GREEN11/50 informado pela frente. Não enfraqueceu a política.
- Root integrou cliente FREE ao probe de arquivos: Auth/TCP/SQL+codec reais, Gateway dispatch/R2 explicitamente simulados,1/18 verde13.79s. Corrigiu bug da ponte privateRead que limitava bytes aceitos pela janela2s/JWT; REDs próprios e GREEN24/292. Assinatura/captura continuam2s, bytes seguem ticket600s e confirmação é nova RPC. Revisão independente limpa nesse recorte. Cenários R2 existentes33/178 passaram.
- Fonte periódica Auth preparada/composta com finalidade própria, sem ParentSID fabricado: Core3/16, AuthSQL8/35, HTTP3/10 e consumidor Members4/21. Retirada da projeção do dashboard conservou9/23 SQL +2/16 HTTP. Cache privado aplica só às duas rotas próprias e desde antes do parse. Cron/aceitação no Messaging ainda não cortados.
- Root fechou preferências: somente OwnParent atual; store usa janela/lifecycle e locks existentes. Prova real1/13 verde, incluindo Study P distinto de adulto C=P, conta parental sem filhos, revogação e cerca. RED qualificado mostrou o writer antigo retornando200; SHA restaurado exato. Primeiro ensaio401 era fixture sem headers Study e NÃO conta como reprodução (log unqualified-first preservado). Métodos raw get/set retirados da borda/serviço; cron lê preferências por fonte própria separada.
- Revisão do relatório rejeitou ledger perpétuo desnecessário: admissão finita da semana, retenção até expiry e contexto tipado de Message reutilizam unique/outbox/worker. Desenho atualizado em `.tmp/parent-report-delivery-boundary-review.md`; nenhum DDL de Messaging foi iniciado.
- Revisão do corte219 confirmou que abrange seis stores e lesson-*; writers/readers de aula ainda estão no legado. Plano de adaptação contextual em `.tmp/lesson-canonical-cut-plan.md`, sem licença FREE emprestada. Não há flag FREE segura nem aceite de armazenamento completo.
- Staging permanece d7b33ee02. P1-02/P1-03/P1-05/P1-09 e P1-11 continuam sem aceite. Sem produção, cobrança, concessão, mensagem ou exclusão R2 real.

## Coordenação — 03/12/2026 — rodada SQL11 e revisão P1-11 consolidada

- Recebimento P1-11: revisão consolidada em `revisao-entrega-p1-11-2026-12-03.md`, com onze achados. Root fará os ajustes. F1 reserva provisória0229; F2 bucket privado confirmado sob protocolo contextual; F3 regra executável imutável a resolver; F5 publicação após correções/gates. A worktree externa permanece preservada, sem push/aceite.
- Snapshot diagnóstico11 `d50ded6a7863441f0672c999469e12cf7f612e9c`, branch `codex/fase1-native-types-20261202-0ddaed3e`. SQL run47089283319 passou nos oito serviços. Members:1449 testes/9429 verificações e worker2/24; Auth:554 testes/3044 verificações +34 probes/393 verificações. Nada desse snapshot deve ser integrado ou implantado; não é CI global do SHA final.
- Tipos11 encontrou limite de inferência no controller FREE e dependência indevida do probe Auth em módulos BFF/UI. Controller foi ajustado sem casts/remoção de rotas; probe movido para `member-shell/tests/proposta/p1-02-native-free-files.test.ts`, com dependências de teste declaradas e passo próprio no job SQL Auth. Prova após a mudança:1/18 verde em12.44s. Revalidação remota pendente.
- Transporte HMAC: Root reproduziu com dois servidores reais um307 que encaminhava corpo assinado a outro destino. `gatewayFetchHmac` agora recusa redirecionamentos; RED0/1 e GREEN4/18 em `.tmp/native-hmac-redirect-{red,green}.log`.
- Fechamento paralelo delimitado: identidade corrige persona própria G1/G2 com stores existentes; comércio retira autorização financeira de children-stats e adapta consumidores ativos sem zeros inventados; aprendizagem prepara cliente BFF FREE privado sem ativar rotas públicas. Root mantém revisão, integração e aceite.
- Root prepara fonte própria de relatório semanal, com guarda/permissão atuais e sem ParentSID fabricado. Core3/16 e Auth SQL/HTTP7/34 passaram; cron e integração continuam pendentes. Primeira falha foi fixture de revogação sem endsAt obrigatório, corrigida sem alterar proteção do banco.
- P1-02/P1-03/P1-05/P1-09 continuam em andamento, sem aceite. Staging segue d7b33ee02. Vendas/remoção adulta seguem desligadas; nenhuma alteração de produção, cobrança ou mensagem real.

## Recebimento para revisão — 03/12/2026 — P1-11 externa

- Entrega local `D:/sz-p111-20261203`, commits `747bcfae4..c448dad63`, base `d7b33ee02`; não publicada. Foram identificados 67 arquivos e 9.350 linhas, além de sete tabelas propostas sem migration oficial. P1-11 permanece em andamento, sem aceite.
- Root assume revisão, ajustes e integração. Não há autorização de push/deploy dessa worktree durante a integração; preservar commits para conferência e não gerar migration sobre um prefixo antigo.
- **F1: 0229 fica reservada à P1-11**, depois da 0228 gerada oficialmente na coordenação. A geração será coordenada sobre o schema conjunto revisado, sem renomear SQL/journal/snapshot ou perder as tabelas preparadas entre 0212 e 0228. A reserva ainda não aprova o desenho das sete tabelas.
- **F2:** bucket privado é o destino; `activity-materials/<sha256>` coincide com a autoria P1-10 existente. Acesso limitado ao material de audiência `learner` citado pela revisão. Chaves de tentativa e vínculo à identidade/geração ainda estão sob revisão; não liberar R2 por um prefixo arbitrário recebido do browser.
- **F3:** `ruleRef` precisa apontar uma definição executável publicada e imutável, resolvida pelo servidor e avaliada pelo motor nativo existente. O resolver que sempre responde indisponível é uma pendência, não uma implementação concluída. Root ajustará a fronteira com P1-10 e seus contratos; não usar autodeclaração para substituir um critério automático.
- **F5:** sem janela de publicação até a revisão/conciliação e os gates correspondentes. Navegador com editor dublê não comprova editor/arquivos/Auth reais. Pinta/Molda/Pensa, exportação e demais limites admitidos no guia permanecem critérios de aceite.
- Achados preliminares, ainda em consolidação: catálogo truncado em 24 antes da cobertura e registro de continuidade após o commit sem reparo durável em caso de falha. Revisões independentes comercial/funcional e schema/arquivos estão em curso, somente leitura no checkout externo.
- A entrega não interrompe o fechamento prioritário de P1-02/P1-03/P1-05/P1-09. Arquivos nativos e 0228 seguem com Root; nenhuma etapa recebeu aceite nesta nota.

## Coordenação — 03/12/2026 — revisão integrada e correção de provas

- SQL9 terminou com Auth/Hub/Catalog/Funnel/Institutions/Payments/Atendimento verdes. Members: 1325 passaram, oito falharam; os 295 cenários de `learning-storage-context` passaram remotamente. Remediação dirigida dos oito, sem repetir o conjunto inteiro: três fixtures sem âncora, uma galeria sem discriminator do ator, duas chamadas de ajuda Pinta aposentadas e duas provas de erasure.
- As duas falhas de erasure revelaram um bug produtivo: o leitor de prova aceitava só policy V3, embora o produtor V4 conserve o protocolo de redação. Root acrescentou somente V4 à lista fechada, preservando V3, hashes, finalidade, tempos e todas as correlações. O arquivo inteiro passou6/83; log `.tmp/conversation-erasure-v4-reader-green.log`. Unknown/V2 continuam recusadas. Revisão independente não apontou novo problema.
- Tipos9: identidade/comunidade e financeiro passaram. Aprendizagem apontou somente dois asserts novos sobre RowList; Root passou a comparar `Array.from` sem casts. Interfaces apontou a inferência ampla de audience no novo locator e uma fixture opcional; Root declarou `StudioSealedLocator` e conferiu a presença da parte. Revalidação remota ainda necessária.
- Estúdio: verificador de bytes agora projeta o namespace canônico explicitamente e conserva tickets/codec/hashes existentes. Lookup privado de intenção aceita é conferido na janela curta; trabalho de bytes usa só o ticket e não promove o índice. Confirmação posterior deve consultar fonte atual nova. Provas20/103 com codec/gzip/materiais reais e armazenamento dublê; revisão independente sem achado material. Rotas/DI/R2 ainda não cortadas.
- Worker de retirada → HTTP Members → SQL passou2/24, cobrindo Estúdio e Molda, resposta perdida e recibo sem dupla exclusão. R2 permanece dublê explícito.
- Root autorizou à frente identidade uma unidade completa de intenção numerada Pinta/Molda, sem worker novo: aceite idempotente e confirmação/ACK no mesmo commit dos efeitos, leitura exata atual e prazo original600s. **0228 está reservada para a única tabela desse bloco**; gerar só pelo CLI, em janela coordenada. Não duplicar os tickets existentes do Estúdio/paleta/causal, nem incluir lesson-*.
- Snapshot diagnóstico 9: `a094fcd3549302ca7f82994f380df48e09b5238e`, branch `codex/fase1-native-types-20261202-c38efa41`, tipos run `47075274526`; SQL também solicitado. Inclui 928 arquivos preparados e os cinco resíduos de testes corrigidos após a rodada SQL8. Não equivale a aprovação, integração ou deploy; nunca integrar a branch diagnóstica.
- Baseline P1-02 voltou a passar com Auth/Members/Hub reais: cinco cenários, 24 verificações, 16 segundos. A preparação usa captura comprovadamente vazia → freeze → activate pela API administrativa e sessão real do superadmin antes da remoção do comprador. Proteção produtiva preservada; log `.tmp/p102-baseline-canonical-conversations-first.log`.
- Revisão independente dos objetos encontrou dois problemas reais, reproduzidos e corrigidos por Root: (P1) `fail` reabria promoção de objeto cujo DELETE podia ter ocorrido; a primeira tentativa agora é cerca monotônica. SQL11/55 passou, incluindo retry. (P2) matrícula nova entre dois SELECTs podia conceder sem permanecer travada; o SELECT consumido pela decisão agora aplica SHARE, com o mesmo predicado e mapper V1. Reader/política11/30 passaram; inventário adulto/Molda7/41 passou. REDs e GREENs separados em `.tmp/canonical-retirement-promotion-fence-*` e `.tmp/free-tool-license-phantom-*`.
- Os cinco resíduos da execução completa de conversas/aprendizagem têm confirmação focal posterior: upgrades/purga3/26 e dashboards2/19. Não foi reescrito o ledger para acomodar fixtures. Root removeu import sem uso e formatou o arquivo compartilhado só depois da devolução das duas frentes.
- Novo signer privado de download preparado: correlaciona sujeito/sessão/janela e item/revisão/partes, reutiliza codec do Estúdio e conserva namespace canônico explícito. Contrato5/24 e regressão BFF77/310 passaram. Ainda sem corte de rotas/DI/R2 ou recuperação histórica; `arquivos-proprios-bff-nativo` registra fronteiras.
- O CI completo e o deploy de `d7b33ee025dc7004732e1d87f43a9e424829dd4c` terminaram com sucesso (run `47049405456`). Os blocos locais posteriores ainda não estão implantados. P1-02/P1-03/P1-05/P1-09 continuam em andamento, sem aceite.
- Snapshot diagnóstico 8: `bf88196bc95681e78978f298541b2e4bf314a729`, branch `codex/fase1-native-types-20261202-f87b8398`. Interfaces e financeiro passaram; identidade/aprendizagem apontaram erros em fixtures novas, em correção. SQL passou em Catalog/Payments/Funnel/Atendimento/Institutions. Nunca integrar ou implantar a branch diagnóstica.
- Root corrigiu os três casos SQL Hub: preservar publicação adulta classificada durante remoção, recusar apelante sem identidade atual e transportar o sujeito persistido até a projeção do autor público. Prova dirigida: 23 testes/134 verificações; caso HTTP adicional da mudança institucional: 7/51. Nenhuma inferência de namespace pelo UUID.
- A frente aprendizagem corrigiu isolamento dos bancos de teste, ativação explícita das conversas e tradução de conflitos dentro da fronteira privada do importador. Oito cenários focais passaram (47 verificações), incluindo rollback e sigilo de erro inesperado. Não se permite apagar a âncora imutável por TRUNCATE nem escrever legado após o corte.
- Root integrou em código a política FREE V1 transacional às reservas canônicas: 13 testes/62 verificações. A aplicação nativa preparada pela frente identidade passou também pelo Auth real (1/9), mas DI, rotas, bytes e prova exata de arquivo ainda exigem fechamento.
- Ordinais Members 0225/0226 são do Pensa U3.1; 0227 é a fila canônica Molda, gerada pelo CLI oficial. Histórico Pensa U3.2 ainda não tem ordinal autorizado. Não reutilizar esses números.
- Objetos numerados Pinta/Estúdio/Molda agora têm reserva/retirada por chave exata, proteção de promoção e limpeza aceita que independe da existência posterior do perfil operacional. SQL dirigido: 20/100; contratos de chaves/limpeza: 5/34. Sem exclusão real no R2; revisão independente em curso.
- Inventário somente leitura: staging não tem denúncias antigas; produção tem dois casos resolvidos. Hold protege o caminho comum, mas a destinação protegida desses dois casos ainda precisa desenho e revisão. Nenhuma alteração em produção.
- O repasse P1-11 abaixo permanece proposto até a confirmação da sessão externa. Root conserva revisão, ajustes, integração e aceite. Vendas e remoção adulta V2 permanecem desligadas.

## Repasse preparado — 03/12/2026 — P1-11 para outra sessão externa

A direção pediu uma tarefa adicional enquanto Root fecha P1-02/P1-03/P1-05/P1-09.
Reserva proposta: **P1-11, player de atividades e execução contextual da Jornada**.
Escopo, fronteiras e provas estão em `repasse-p1-11-player-atividades.md`.
A sessão deve confirmar o início e o SHA de staging; não foi presumido aceite ou
início de execução. Auth, finanças, direitos, bolsas, ferramentas/R2, Pensa, purga
 e denúncias continuam com Root. Migrations 0225/0226 reservadas à frente interna
Pensa; a sessão externa precisa combinar o próximo ordinal antes de gerar DDL.
Revisão, ajustes e integração final continuam sendo responsabilidade Root.

## Coordenação — 03/12/2026 04:58 BRT — revisão e fechamento dos consumidores

- P1-02, P1-03, P1-05, P1-09 e P1-14 continuam em andamento. Não atribuir aceite de etapa ao resultado de uma unidade preparada.
- Staging publicada em `d7b33ee02`: testes do CI geral passaram e a implantação automática está em curso. Railway staging tem 23 serviços sem falha ativa; três builds pendentes. Produção não foi alterada.
- Snapshot diagnóstico 7: `6e7101c68839907cc0e98de4433db40004ea296c`, run `47060148548`. Financeiro passou; identidade/Members apontaram os tipos do filtro Sentry, corrigidos pela frente comércio. Interfaces ainda em execução. Branch diagnóstica nunca deve ser integrada ou implantada.
- Root corrigiu bloqueio da limpeza por endereço inválido: tentativa/lease persistem antes da validação, sem emitir capacidade de exclusão. RED/GREEN em `.tmp/canonical-retirement-poison-*`; SQL 9 testes/37 verificações.
- Moderação aceita: nova repetição Auth+Members+Hub reais passou 1/14 após os ajustes de relógio. Nenhum prêmio ou recado real foi enviado. Guia `entregas-moderacao.md` registra fonte, retries e configuração pendente.
- Root atualizou fachada canônica de criações: contexto nominal, âncora Auth 0222, prefixos por sujeito em paleta/Estúdio e proteção contra promoção de objeto reclamado. SQL 8/47, incluindo partes reutilizadas e ACK. Não equivale a recuperação de bytes no R2 ou corte de DI. Plain uploads, orçamento completo por SQL e integração dos arquivos ainda exigem fechamento.
- Frente identidade implementa fonte FREE V1 real + sombra, sem alterar guard para direitos positivos. Probe real 2/13; regra de Jornada preservada. Fonte preparada não conclui revalidação da licença na TX dos escritores.
- Frente aprendizagem recebeu U3.1 do Pensa: contrato/contexto e proposta tipada isolada de tabelas/FKs. Sem DDL/DI; recursos dos participantes exigem propósito durável próprio, sem Study fabricado.
- Frente comércio fecha exposição de denúncias históricas: hold tipado na fila/resolve e retirada de relatos do feedback infantil, com aba isolada. Inventário/coortes/importação protegida seguem desenho próprio; hold não é destinação final. Prova RED oficial preservada.
- Vendas e remoção adulta V2 continuam desligadas. Sem cobrança, bolsa, mensagem real ou exclusão real no R2. Root segue responsável pelos ajustes, revisão, integração, CI e aceite final.

## Coordenação — 03/12/2026 — entregas reais e revisão do conjunto

- Root permanece responsável por concluir P1-02/P1-03/P1-05/P1-09. Todas continuam `in_progress`; P1-14 também permanece sem aceite final.
- Publicado até `d7b33ee02`: ajuste de formatação do teste visual das bibliotecas, corrigindo a única falha do job ci anterior. Os gates específicos passaram; o CI geral desse SHA ainda está em execução. Não houve deploy nesta rodada.
- Root preparou limpeza canônica por chave exata/recibo (221) e entregas aceitas de moderação (224). Fonte real Auth+Members+Hub da moderação passou1/14: A apagado, B revogado antes da aprovação, prêmio único, replay com Auth indisponível. Não houve R2 real, mensagem real ou ativação geral.
- Root corrigiu dois P2 de revisão independente: regressão do relógio entre operações (observer compartilhado até SQL) e registro inválido prendendo a fila (retry durável antes da qualificação). Provas RED/GREEN próprias; revisão final segue em curso.
- Frente comércio: intake protegido da denúncia e telemetria declarativa de rotas protegidas. Probe Auth+Hub+Members+Atendimento passou3/52; SQL Atendimento18/123. Relatos novos não usam a fila comum Hub. Legado de denúncias ainda exige inventário/destinação protegida; não inferir namespace nem liberar staff com base no caminho antigo.
- Frente identidade: grafo/unidades Pinta e geração factual imutável 222/223 entregues para revisão Root, sem DI. Licença FREE, Studio/paleta/cópia/R2, lote máximo e corte inteiro continuam abertos; manifestos em `.tmp/free-native-{creation-generation,pinta-graph}-manifest.json`.
- Frente aprendizagem: agregados privados por sujeito/Overview/guarda. Probe real1/18 e SQL de uso6/15 passaram. Mantém gates explícitos de legacy_private, relatório periódico e Pensa sem binding; indisponibilidade não equivale a zero. A frente fecha sua unidade antes de nova atribuição.
- O bloqueio Windows do executor foi reproduzido: o filho herdava o listener do pai. Root isolou a reserva em processo próprio e aguarda seu encerramento antes do Hub, com prova1/3; os probes3/4DB voltaram a passar sem proxy ou relaxamento de autoridade.
- Snapshot de tipos6: `21b66bb73f9445bb93c571f71067f75c7d3f6dce`, branch `codex/fase1-native-types-20261202-7549d268`, run47055449302. Diagnóstico de823arquivos e lockfile oficial; NUNCA integrar/deployar essa branch.
- Gates canônicos agora enumeram os13probes Auth preparados (incluindo o HubAccess já publicado), habilitam SQL Hub por sujeito e incluem o teste worker→Members HTTP. A prova SQL do canal protegido foi acrescentada sem remover verificações anteriores.
- Vendas e remoção adulta V2 continuam desligadas. Nenhuma alteração de produção, cobrança, bolsa ou envio real. Novas unidades locais ainda precisam integração/revisão/CI do SHA final.

## Coordenação — 03/12/2026 — fechamento em curso, sem aceite de etapa

- Root mantém o fechamento de P1-02, P1-03, P1-05 e P1-09 e a revisão da entrega P1-14. Nenhuma dessas etapas recebe aceite por testes de uma unidade isolada.
- Publicado até `dd4f0f9b1`: catálogo aberto/bibliotecas e produtor privado aditivo de acesso qualificado Hub. Os gates específicos SQL, interfaces e tipos passaram nesse SHA; o CI geral ainda está em execução. Não equivale a deploy nem corte geral dos consumidores.
- Root: publicação/reservas, limpeza nativa de objetos, retenção/purga e efeitos finais de moderação. Worker de limpeza tem protocolo próprio de chave exata e recibo durável; não houve exclusão real no R2 nem ativação geral.
- Frente identidade: grafo/unidades Pinta e âncora de geração Auth, ordinais Members 222/223 reservados e gerados somente pelo CLI oficial. Não modificar 221 nem prefixos publicados. SQL local por janela serial combinada.
- Frente aprendizagem: desenho dos transportes agregados por sujeito e consumidores Members, para revisão prévia; sem publicação, migrations ou alteração das regiões Root de showcase/R2/limpeza.
- Frente comércio: levantamento somente leitura do encaminhamento das denúncias Hub ao canal protegido P1-14. A fila comum de denúncias não está aceita como implementação do canal protegido previsto na proposta.
- As três frentes entregam código/evidências para Root revisar e integrar; não fazem stage, commit, push, deploy ou alterações de variáveis. Propostas comercial/técnica continuam sendo o alvo, com bibliotecas adicionáveis livremente pela administração.
- Vendas e remoção adulta V2 continuam desligadas. Produção, cobranças, concessões e mensagens reais não foram alteradas.

## Coordenação — produtor privado de acesso Hub revisado, 03/12/2026

Unidade aditiva Core/Auth-consumer/Members e clientes Hub preparada e revisada.
Auth+Members+cliente Hub reais:3/25; fronteira/regressões/reproduções:32/133.
O pagador C atestado não é o responsável B, controles são de P, Cnull não assume
A/B, fim de matrícula estreita recibo e SQL bloqueado respeita orçamento original.
Mesma decisão comercial V1; novas fontes positivas não foram ativadas no Clube.

Revisão independente encontrou redirect de credenciais/SID e mistura de registro
privado com custódia institucional. Coordenação corrigiu ambas; reproduções
passaram depois. SQL agora tem TX readonly/RR, timeout remanescente antes de
cada consulta e resposta503 própria. Sem DDL, nova variável, cobrança ou grant.

Publicação seletiva monta somente o produtor privado Members. O Hub geral e o
corte de identidade de aprendizagem continuam em revisão, com consumidores,
retenção, jobs/arquivos e gates próprios. Guia:acesso-qualificado-hub.md. Não
encerrar P1-02/03/05/09/14 por esta unidade. CI remoto ainda precisa aprovar.

## Coordenação — bibliotecas abertas: gestão completa revisada, 03/12/2026

Unidade4 recebida pelo manifesto03ddda0c (37caminhos/hashes conferidos). Revisão
Root de pesquisa/seleção, fonte, paginação de ofertas/aceites, cursor UTC6 e
histórico sem truncamento não encontrou bloqueador nesta unidade. Preservados
9produtos gerais, acervos arbitrários e novas atividades durante a vigência;
preparo/publicação de preço não ativa a venda. Nenhum DDL ou pagamento alterado.

Verificação Root atual: contratos Catalog102/3475 e Admin5/20 (wrapper inclui
5cenáriosReact), além das provas SQL/TCP documentadas no handoff. Não é aceite
de navegador real: tipos/interfaces/global remotos ainda obrigatórios. Publicação
seletiva inclui somente o comando Catalog nos workflows; corte nativo Auth/Hub/
Members permanece em revisão e não foi incluído. P1-02/03/05/09 continuam abertas.

## Coordenação — tipos completos do SHA03d e prova visual, 03/12/2026

Os quatro grupos de tipos do03d859bb1 passaram no run47027355738.
CI completo47027355714 ainda não aprovou: o navegador do catálogo esperava13
ofertas, incluindo as duas bibliotecas fechadas removidas do produto base;
agora são9 condições gerais e bibliotecas selecionadas separadamente.
Corrigido somente o contrato visual da base para9, mantendo todas as provas de
revisão, aceites, retomada, cinco larguras e isolamento. O restante da UI aberta
continua na unidade4 e não entra nesse leaf. O CI já reprovado foi encerrado
para não continuar ocupando dois runners Chromium; novo SHA exige CI próprio.
Houve também retry recuperado no player público móvel; não é causa deste aceite
nem prova do corte nativo, que segue local.

O consumidor Members V2 e a ponte OwnParent/OwnRegular das aulas passaram em
Auth+Members reais4/40, incluindo revogação parental sem renovar JWT. O Hub
preparado já exige origem V2 factual e passou em Auth real4/19 e unidade8/51.
Sem ativação isolada; os consumidores e writers seguem o corte conjunto.

O avanço local de Members218/219 expôs FK sem UNIQUE inline no banco fresco;
a frente está regenerando oficialmente as duas últimas migrations inéditas,
sem enfraquecer a chave. Probes que não chegaram ao corpo não foram aprovados.
Não integrar essas migrations antes de migração fresca/revisão/gates.
P1-02/03/05/09/14 seguem abertas; venda e remoção V2 desligadas, produção intacta.

## Coordenação — vendabilidade e reserva até o efeito final, 03/12/2026

Revisada a unidade3 comercial: nova cotação/reserva reconfere a biblioteca real,
com referências UUID/slug congeladas, fora das travas; depois correlaciona preço
relido e conserva o prazo original. Reserva aceita continua repetível sem fonte
nova, mesmo fora do TTL ou com vendas desligadas. Nada reabre um mandato financeiro.

A revisão encontrou falha após UPDATE: cotação vencida durante a gravação podia
ser reservada. RED SQL real reproduziu; guarda final agora reconfere relógio,
TTL, disponibilidade e elegibilidade, revertendo a TX. Controle RPC já estava
correto e foi mantido. SQL final11/37 e regressão34/161 verdes, mais contratos
Core6/17, Funnel9/41 e Catalog103/3482. Snapshot congelado da unidade3 conferido
por hashes; somente ele foi integrado, sem o produtor/estado da unidade4.

Criados apenas em staging, sem deploy, MEMBERS_BASE_URL e MEMBERS_INTERNAL_TOKEN
do Catalog por referências ao serviço Members; endereço/porta e segredo foram
conferidos sem exibir valores. FAMILY_COMMERCE_ENABLED=false explícito. Nomes
registrados em .railway/variables.ts somente para staging. Produção intocada.

CI c008/47023526042 já tinha typecheck-0 e ci reprovados, mas dois e2e ainda
ocupavam fila; encerrado junto com o CI a85/47024518481 pendente, que continha o
mesmo erro de fixture. Corrigido o campo logger `service` inválido, mantendo nível
error. Novo SHA precisa de CI completo próprio, sem reduzir testes/gates.

Diagnóstico nativo47023611804: interfaces passaram; financeiro só dois loggers
já corrigidos, identidade só fixtures corrigidas, Members três tipos de criações
(corrigidos pela frente) e fixtures Admin corrigidas. Não é aceite do corte.
Histórico administrativo P2 do seletor foi reproduzido e corrigido com namespace
+ID; revisão independente fechou o achado e UI13/44/HTTP14/92 passaram. Esse corte
continua local. Consumidor financeiro Members V2 teve Auth real4/38 verde;
P1-02/03/05/09/14 permanecem abertas até integração/implantação/aceite completos.

## Coordenação — catálogo aberto, preparo e revisões, 03/12/2026

Revisada a unidade2 comercial: seleção factual de biblioteca produz SKU e duas
condições oficiais, sem catálogo fixo de assuntos. Preparo/revisão/publicação
usam a fonte antes da TX, repetem aceites já gravados sem nova dependência e
conferem a janela original antes dos efeitos. Identidade/fingerprint editorial
ficam separados dos centavos aprovados; códigos históricos só são resolvidos
pelo slug congelado no documento, nunca pelo nome/código do produto.

Provas: Members+Catalog reais8/51; regressão SQL34/161; domínio/HTTP103/3482;
Gateway2/40. Revisão não achou novo defeito funcional. Tipos remotos antecipados
encontraram somente dois níveis de logger inválidos nas fixtures desta unidade,
corrigidos para error antes da integração. Todos os gates do SHA publicado
continuam obrigatórios. Estado/paginação e interface administrativa aberta são
unidade4; quote/claim atuais são unidade3 ainda em revisão, não incluída aqui.

Integrado somente snapshot congelado da unidade2, com hashes conferidos; sem
DDL217, corte nativo, venda ou mudanças em produção. Configuração Members do
Catalog em staging ainda será conferida antes do aceite operacional.

## Coordenação — origem financeira privada V2 revisada, 02/12/2026

Revisado o produtor Auth/Core aditivo de origem financeira legada V2. A família
continua usando o pagador histórico C, inclusive ausente/nulo quando esse é o
fato; perfil privado anterior só usa A após o Auth provar registro privado atual,
Study original e ausência de histórico de guarda/cercas globais. Não há fallback
A/B para C no consumidor e nenhum direito é concedido por esse fato.

Core4/17, Auth/SQL/HTTP reais8/55 e regressão V1 SQL3/29 passaram. O contrato V1
literal permanece igual; a implementação factual comum conserva serializer V1.
O probe V2 foi incluído explicitamente nos dois workflows SQL existentes.
A fonte é publicável isoladamente, sem DDL. Consumidores continuam V1 até revisão
do corte e confirmação do rollout; nenhuma ativação é inferida desta publicação.

Terceiro diagnóstico nativo remoto: snapshot2747603cb8, run47023611804,
branch codex/fase1-native-types-20261202-ac5b905e. Nunca integrar/deploy esse
snapshot. Inclui trabalho preparado, inclusive unit3 comercial em edição e
Members217 preparada; falhas intermediárias não são aprovação ou conclusão.
P1-02/03/05/09 continuam abertas. Sem produção, venda ou execução de remoção V2.

## Coordenação — conferência remota da fonte e integrações nativas, 02/12/2026

O SQL remoto do8d8f557c7 passou (run47016998708). Tipos47016998483
identificou `toSorted` no Core consumido por apps ES2022 e nível `silent` não
aceito pelo logger no teste. Correções: ordenar uma cópia e usar `error`;
sem ampliação de lib TS, mudança de contrato ou ocultação de erro.
Novo gate remoto é obrigatório; não declarar deploy/CI geral aprovados.

Recebido o repasse da P1-14/1dd15ccf8, sem aceite. A coordenação mantém os ajustes
e a integração final. A prova atual Auth+Members+Hub real da ajuda nativa já
passou; limpeza na exclusão, escritores, jobs e corte conjunto ainda precisam
fechar. Histórico administrativo nativo teve prova Auth+Members real1/12 verde,
UI/contrato8/28 e borda+autoridade5/29; continua local aguardando corte integrado.
P1-02/03/05/09 e P1-14 permanecem abertas. Sem venda, bolsa, mensagem ou produção.

## Coordenação — fonte de bibliotecas aberta e revisão do corte, 02/12/2026

Fechada para integração independente a primeira unidade do catálogo aberto:
consulta privada de metadados por UUID/slug real do Members e adapter Catalog.
Sem enum de assuntos, limite de inventário, venda ou concessão. O fingerprint
usa identidade/cabeçalho; acervo novo não o invalida, e retirar a última atividade
altera somente a vendabilidade. A integração de preços/revisões é a unidade seguinte.

A revisão da coordenação acrescentou orçamento SQL real à janela original:
TX de leitura, statement/lock timeout restante e503 próprio sem causa SQL.
Banco GUID/migrations oficiais7/33 verdes, incluindo bloqueio real mantido até
o timeout; Core/cliente e HTTP dirigidos também passaram. O CI do novo SHA
continua obrigatório antes de declarar implantação/aceite desta unidade.

O segundo diagnóstico nativo foi o snapshot713d82158/run47013118239. Ele não
é commit de implantação nem merge: financeiro passou; os demais grupos falharam
somente em fixtures, já corrigidas pelas frentes e pela coordenação. Novo gate
completo será necessário para o corte final. Os trabalhos nativos seguintes
continuam locais, incluindo Hub0031, criações/arquivos/jobs e ajuda canônica.
P1-02/03/05/09 continuam abertas. Sem produção, cobrança, bolsa ou mensagem real.

## Coordenação — diagnóstico antecipado e integração em revisão, 02/12/2026

O snapshot de tipos `de7c09ebb`, branch isolada
`codex/fase1-native-types-20261202-cec4b7a6`, run47007627627, é diagnóstico
de trabalho parcial: jamais integrar ou implantar essa branch. Financeiro passou;
os outros grupos apontaram contratos/chamadas/fixtures incompatíveis e foram
distribuídos às frentes donas. Novo snapshot será necessário após as correções.

Correção independente do contrato do Arquipélago: tipos da montagem visual
passam pelo subpath `/browser`, preservando o contrato de serviço sem DOM.
Isso resolve o vazamento de `HTMLElement` para os testes Auth que exercitam o
Members real, sem adicionar DOM ao serviço nem enfraquecer tipos. Os dois
consumidores visuais foram atualizados; contratos/gateway288/11230 passaram.

Em trabalho local, a revisão da interface encontrou invalidação de sessão em
qualquer evento storage. RED1 comprovou que mudar uma preferência em outra aba
interrompia a consulta; agora só o sinal real de sessão invalida. Fixture real
React/HappyDOM9/32 verde, com transportes simulados declarados, sem aceite visual.

Hub nativo: RED real reproduziu publicação adulta após recibo terminal. Protocolo
compartilhado sujeito→conteúdo fecha os cinco escritores da publicação qualificada;
SQL16/65 cobre duas ordens concorrentes, prazo original, UUID adulto igual ao
perfil e regressão dos recibos. Não fecha o restante do Hub, jobs ou046002.
Essas duas últimas unidades ainda não estão publicadas e aguardam integração.
As quatro etapas prioritárias continuam abertas; nenhuma produção ou venda.

## Coordenação — fontes atuais e prova real da ajuda, 02/12/2026

Fechadas para publicação independente as leituras privadas Auth de vínculos
atuais do perfil e do ciclo dos eventos de aprendizagem. Sem migration ou
alteração de direitos: a lista do JWT não comprova ausência de vínculo, e o
registro privado legado exige seus predicados reais. Contratos e operação em
fontes-atuais-ajuda-eventos.md. A fonte de conversas v1 conserva forma e hash.

Revisão independente da lista atual encontrou dois problemas: recuo observado
do relógio e timeout SQL retornando500. Ambos reproduzidos antes da correção;
agora há relógio monotônico observado, orçamento restante por SELECT e503
próprio sem consulta/dados no erro. SQL/HTTP7/23; fonte de eventos4/26; regressão
da projeção de conversas6/36. Novo SHA ainda exige tipos e CI completos.

No corte nativo em trabalho local, Help já passou com Auth, Members e Hub reais,
três bancos GUID,1/17: captura/pausa/ativação pelas APIs com autoridade real;
A removido/cercado e criança com B; entrega/replay; vínculo novo sem novo login;
pedido privado; responsável atual lê/cancela; retirada de communicate bloqueia;
Auth fora503 sem gravar. Fonte de aula/vínculos conserva o prazo até o SQL.
Essa prova não publica nem aceita sozinha o corte nativo ou a P1-14 inteira.

E6/E7 backend entregue internamente para revisão, UI em andamento separadamente.
Purga canônica v3 tem reserva Members0212/0213, sem editar migrations publicadas.
Root segue responsável por Hub, demais escritores/arquivos/jobs, revisão e
integração final. P1-02/03/05/09 permanecem em andamento; vendas e remoção
adulta continuam desligadas. Nenhuma produção, cobrança ou mensagem real.

## Coordenação — entrega P1-14 e origem comercial factual, 02/12/2026

Recebida a P1-14 até1dd15ccf8 para conferência, sem aceite. Integração publicada
em87a926361, junto da fonte privada Auth de origem comercial legada c5c9d49c7.
A origem financeiraC, o criador históricoA e o autorizador StudyB são distintos;
nenhum desses IDs substitui o outro. Esta fonte não liga o corte comercial da
P1-03: cursos/ferramentas/ranking/Mural continuam na decisão sombra aprovada.
SQL e interfaces do87a passaram; tipos/CI global ainda em execução nesta nota.

A coordenação assume os ajustes e a integração da P1-14. Conflitos com o corte
nativo foram preservados em .tmp/integracao-p114-final-1dd-20261202 e resolvidos
sem descartar trabalho. O writer canônico grava conversa, mensagem, pedido,
rota e evento na mesma transação. O novo cancelamento de entrega falha fica
preservado sob os locks de perfil e CAS; não reinserir acquire/finish entre TXs.
Prova de persistência Help pós-integração23/139, com Auth explicitamente simulado;
origem de aula, autoridade atual da equipe e probe Auth real ainda em qualificação.

P1-14 permanece em andamento: purga de pedidos, vínculos atuais/principal,
modelo de e-mail protegido no ambiente e integração final não estão aceitos.
Uma custódiaNULL não prova perfil privado legado: o produtor Auth deve atestar
essa condição factual antes do aceite completo de envios coletivos.

As reservas internas seguem: identidade/aprendizagem E8 entregue para revisão,
depois fixtures Hub do mesmo corte; comércio E6/E7 e consumidores V1; conversas,
Help e broadcasts. Root mantém Hub, arquivos/jobs, revisão e integração final.
P1-02/03/05/09 continuam em andamento. Não houve produção, cobrança, mensagem
real, bolsa real nem ativação de venda ou remoção adulta.

## Coordenação — cotação com catálogo aberto, 02/12/2026

Fechada unidade de escopo de bibliotecas: o teto20 pertence à seleção de cotação,
não ao inventário familiar. Catalog publica leitura mínima quote/context→slugs;
Funnel correlaciona antes/depois claim; Members mede exatamente a seleção. Prova
faltante não vira zero. Comando/hash/preços/mandato e recuperação anteriores mantidos.
Guia: escopo-cotacao-bibliotecas.md. MembersSQL5/10, Catalog33/160, Funnel64/477,
unidades/HTTP90/315, quatro serviços reais+Gateway5/79; revisão independente dos
27 arquivos sem bloqueador. CI do novo SHA ainda necessário; nenhuma etapa concluída.

P1-02: fontes Auth atuais publicadas e quatro grupos de tipos do312878db4 verdes;
CI global cancelado por publicação de outra frente, sem declarar aceite geral.
Help canônico está em revisão: writer/status/rota/evento na mesma TX e origem aceita
com lifecycle do perfil, sem confundir autorizador B com criador A. Frontes E6/E7,
E8 e conversas seguem com reservas específicas. Root assume Hub/free writers e
integração final; a saída para a próxima tarefa não transfere ajustes para Claude.

## Coordenação — fontes Auth e configuração da biblioteca, 02/12/2026

Integrei P1-14 até c27dadc2a e publiquei c1a98a342, incluindo as fontes próprias
regular/parental e de certificado infantil (b4a207380). SQL conjunto 24/157;
P1-02/03/05/09 continuam em andamento, sem aceite final. O CI revelou TS2590 pela
cadeia de plugins opcionais; registro independente por plugin e HTTP146/645
qualificados nesta unidade. Os quatro erros anteriores de tipos e o caso adicional
de tupla no teste do Arquipélago foram corrigidos; conferir CI do próximo SHA.

ADMIN_HMAC_SECRET criado com mesmo valor em Admin/Gateway somente na staging,
sem deploy. CORS testes-privado atualizado/relido com checksum preservando regras
existentes após corrigir o merge que retirava a origem do Admin. Nenhuma cobrança,
bolsa, mensagem ou arquivo real criado. Runtime aguarda deploy com gates e aceite.

Reservas Members: 0208 Help publicada; 0209 rating nativo gerada/qualificada pela
frente E6; 0210 reservada para índices de certificado por namespace, geração oficial
sem DML. A purga v3 só poderá gerar a próxima depois de integrar essas duas.
A coordenação assume captura de origem/autoridade em HelpRequestService; frente de
conversas fecha writer+status+rota+evento na mesma TX e adapta o aceite SQL.

# Coordenação das frentes — fase 1

**03/12 — P1-11 (frente Claude Code ex-P1-14): entregue para conferência, sem aceite.**
Commits locais sobre d7b33ee02, publicados só na janela combinada (F5): reserva 747bcfae4;
Core 165adc8fd; Members e Gateway 1a1c51a5d; telas 6f33e8303; provas e CI 4c2b61914; docs
a2208c29a; correções da revisão 3f0c2a981; controle no commit desta nota. Guia:
player-atividades.md.
Sem migration: as 7 tabelas novas estão só no schema.ts até o ordinal (F1); o SQL da P1-11
no CI só passa com a migration oficial, por isso não publicar antes dela. Provas locais, um
arquivo por vez com Postgres descartável e o DDL gerado fora do repo: Core 14; Members SQL
12 e assertP111 1 (P1-10 e P1-03 reais); Gateway 2; Kids 9; regressão Kids de textos e
menu verde. Sabotagem: 23 casos, 23 acusados. Revisão independente: 12 achados (2 altos), todos
os confirmados corrigidos com teste; concluir em pausa fica permitido. Integração não
concluída: Auth (sessão de estudo, identidade, guarda) por dublê rotulado; editor do Estúdio
por dublê na prova de navegador; R2 do BFF não exercitado (F2). Regiões editadas em
compartilhados: core/package.json (export), members schema.ts (tabelas), composition-root
(1 linha), server.ts (2 ganchos e o teto do corpo da conferência), error-handler (mapa),
gateway.config.ts (1 linha), Kids nav.ts, proxy.ts, Início e /cursos (entrada), workflows
ci/SQL/UI. Pendências: F1 ordinal; F2 bucket privado pelo BFF; F3 ruleRef executável
(native_check responde indisponível); Pinta, Molda e Pensa fora do player; exportação sem rota;
V05 no tablet físico. Sem venda, produção, envio real ou variável alterada.

**03/12 — P1-11 (frente Claude Code ex-P1-14): início e reserva antes de editar.**
Base staging d7b33ee02, worktree D:/sz-p111-20261203 (sem branch). Repasse
repasse-p1-11-player-atividades.md. Decisões da direção: na variante doméstica a
criança declara os critérios não automáticos (com "tive ajuda"); bibliotecas
dentro de Cursos (/bibliotecas) com "Continuar atividade" no Início; dupla de
irmãos completa, criada pelo responsável em /pais. Arquivos próprios, todos
novos: Core activity-attempts; Members activity-attempts, journey-executions e
shared-learning (domínio, aplicação, infraestrutura, rotas), composição própria e
testes; Gateway activity-player-routes.ts; member-shell components/activity-library
e rotas/servidor próprios do player; Kids app/(app)/bibliotecas, app/pais/duplas,
BFF próprio e testes. Regiões mínimas em compartilhados: Core package.json
(export); Members schema.ts (tabelas novas e agregado), composition-root/server
(1–2 linhas), error-handler (ACTIVITY_*/ATTEMPT_*); Gateway gateway.config.ts
(1 linha) e kids-access-policy.ts (caminhos do responsável); Kids nav.ts
(navMatch de Cursos), proxy.ts (/bibliotecas), Início (cartão) e /cursos
(entrada); workflows ci/SQL/UI. Consome sem editar: P1-10 (ActivityLearnerService,
pinnedRevision), P1-03 (LearnerAccessService.decide, WorkContinuityService),
SectionProgressionService.evaluateObjectives (sem alterar o arquivo), Auth
guardian-authorization organize_activities e a P1-14 (ajuda origem activity).
Pedidos à coordenação: (F1) próximo ordinal Members e janela serial de SQL; sem
DDL nem journal até lá. (F2) projeto da tentativa no bucket privado pelo BFF,
prefixo novo activity-attempts/, com os helpers R2 existentes do member-shell e
o padrão de reserva com SHA-256 dos materiais; materiais learner lidos pelo BFF
em activity-materials/<sha256> só depois da autorização do Members; sem tocar em
criações/recuperação. (F3) ruleRef executável do native_check: proposta de
material de regras fixado na revisão (activityMaterialBindings hoje não o cobre);
sem regra resolvível o resultado é technical_unavailable, nunca aprovado. (F4)
dupla autorizada por guardian-authorization organize_activities nos dois perfis,
sem D1. (F5) janela para publicar; commits locais até lá. Sem venda, produção,
envio real ou variável alterada.

**02/12 — P1-14 (frente Claude Code ex-P1-09): entregue para conferência, sem aceite.**
Staging: reserva 749030406; implementação 827826e86, 20f2b42b2, aa934b35d,
1254cf534, 688df3346, 15f065ae3, ff66af1b2, c72a0bdd4, c27dadc2a, 69bef24d7,
0ac58b375; revisão 41069e1f9; docs ae10a8793; testes da sabotagem 00bc1424e.
Migrations: Members 0208_kind_angel (help_requests, help_routes,
help_route_events; nenhuma tabela existente alterada) e Helpdesk
0021_abnormal_veda (expansão de tickets e ticket_access_exclusions). Guia e
roteiro: ajuda-recados-moderacao.md. Provas locais, um arquivo por vez com
Postgres descartável: Core 15; Members SQL 17, probe 1, aula 15, unidade 5;
Helpdesk SQL 11 e assertP114; Hub 5+2; Gateway 4; Kids 7; Messaging 2. GitHub:
SQL e interfaces verdes em ae10a8793, com a prova de navegador da ajuda; tipos
verdes em d01af0068; CI geral cancelado por publicações seguidas, sem verde
completo. Revisão independente: 11 achados, 9 corrigidos com teste e 2
registrados abaixo. Sabotagem: 37 casos, 37 acusados. 00bc1424e só acrescenta
testes, inclusive em tests/db/support-routing.test.ts, que a frente de conversas
vai adaptar ao writer na mesma TX.
Integração não concluída: Auth (sessão de estudo, guardian-authorization
communicate, institution-links/check, consent-state) só por dublês validados
pelos schemas do Core; o adaptador de vínculos rodou por HTTP real contra
servidor local rotulado. Para a coordenação (módulos reservados): expurgo das
help_* no user-data-purge (P1-02); recado geral vazio se o núcleo antigo cair
entre conversa e mensagem; vínculo criado depois do token só entra na
renovação, até a lista S2S do Auth; Hub sem AUTH_BASE_URL/AUTH_INTERNAL_TOKEN
deixa a checagem de publicação desligada (aviso no boot); seed do template
helpdesk-reply-protegido não rodado. Dependências abertas: preferência
principal e lista S2S de vínculos (P1-02/Auth), P1-03, P1-11, oficina oficial
(P1-15/16), lista S2S de responsáveis e destino institucional (F2). Responsável
nominal das filas fica com a direção; prazos só os da proposta comercial. Sem
venda, produção, envio real nem variável alterada.

**02/12 — integração da unidade comercial e coordenação de novas migrations.**
A coordenação integrou a entrega B5 da P1-10 e a reserva da P1-14, preservando
as evidências de ambas. O commit1b624a9d4 contém a unidade comercial revisada,
a fonte Auth de prévia e as correções temporais/diagnósticas. O merge seguinte
publica o conjunto; nenhum aceite final foi marcado. A P1-14 pode seguir na
worktree própria, sem reatribuição. Reservas de núcleo nativo da P1-02 permanecem.

0207_mute_kronos foi gerada oficialmente e entra nesta publicação. A próxima
migration Members não está automaticamente cedida a nenhuma frente: E6/E7
(rating com namespace), P1-14 (help_*) e conversas/purga v3 precisam anunciar
schema e journal atual antes de gerar. A coordenação registra a próxima reserva
concreta e integra o journal sequencialmente; não gerar números concorrentes nem
inventar timestamps. Trabalho em serviços e interfaces pode continuar sem DDL.

Para preservar o CI completo em curso, novas entregas de implementação devem
usar a branch da frente e informar SHA/repasse à coordenação para integração em
lote na staging. Reservas/documentação podem ficar nessa branch até o repasse;
não publicar somente um aviso na staging enquanto uma rodada de validação está
ativa. Isso não dispensa testes, revisão ou gates de implantação.


**02/12 — preview da equipe e sequência interna da aprendizagem.**
A coordenação reserva Core staff/learning-preview e fonte Auth privada
staff-learning-preview (repo/serviço/rota/DI), staff-session-state e os testes
novos na família: propósito próprio, alvo course/lesson e papel/SID atuais.
SQL14/80; a prova do refresh250ms reproduziu janela indevida2s e agora limita
à sessão realmente viva. O consumidor Members está com a frente de aprendizagem.
Não criar licença nem sessão fictícia para prévia. Guia previa-equipe.md.
Após congelar a unidade comercial qualificada, o apoio de comércio passa a E6/E7
(leitores de curso/progresso/certificados/downloads) em composição separada;
o apoio de aprendizagem mantém E4/E5 e E8 final. Recados, inbox, histórico e
broadcasts continuam com o apoio próprio, sob review/integração da coordenação.
As quatro etapas permanecem abertas e não há nova liberação de venda/V2.


**02/12 — P1-14 preparando worktree; conferência das quatro etapas continua.**
A P1-10 já tem sessão externa. A tarefa destinada à nova sessão é P1-14, no
repasse-p1-14-ajuda-recados-moderacao.md, preservando a reserva do núcleo nativo
de recados da P1-02 com a coordenação. A usuária confirmou que a nova sessão está preparando a worktree da P1-14;
implementação ainda não confirmada. Manter a tarefa e as reservas do repasse.
Tipos e interfaces da correção0314add5d passaram; CI geral falhou somente na
formatação do JSON de evidência de classificação, já corrigida sem alterar dados.
A coordenação qualificou correções de validade após auditoria, transporte e
antes do recibo Hub (decisão36/130, Arquipélago38/110 e HubSQL4/20).
Os arquivos dessas correções e o checkpoint de fechamento ficam reservados
à coordenação; não há novo corte, oferta ou ativação V2. A unidade comercial
foi congelada com SQL Members80/338, Funnel64/477 e probe4DB5/79; a coordenação
assumiu revisão final, ajustes e publicação. Isso não encerra as etapas.


**02/12 — P1-14 (frente Claude Code ex-P1-09): reserva antes de editar.**
Base staging 63ab8d7da. Arquivos próprios, todos novos: Core support-routing;
Members domain/application/infrastructure support-routing, rotas e composição
próprias e testes; Gateway support-routing-routes.ts; Helpdesk casos protegidos
(expansão de tickets e ticket_access_exclusions na 0021 pelo CLI, relato protegido
da criança, filtro admin/superadmin, IA desligada e aviso neutro); helpdesk-app;
Hub (dono do espaço na fila e consent-state social_publication só nos espaços SZ);
telas de ajuda do Kids, member-shell e Admin; template helpdesk-reply-protegido no
seed, sem rodar. Ganchos mínimos em compartilhados: Members schema.ts (tabelas
help_* e agregado), composition-root/server (1–2 linhas), error-handler (HELP_*),
learning.service.ts (só extrair helpOrigin público do help(), sem mudar regra),
gateway.config.ts (1 linha), kids-access-policy.ts (estudante: relato protegido
liberado; section-help negado, pois a ajuda da criança passa a /members/help-requests),
core/package.json e workflows ci/SQL/UI. Consome sem editar o núcleo de recados
(studentPostByContext e leituras) e o Auth (guardian-authorization communicate,
learner-storage, institution-links/check, consent-state). Migration Members: a
próxima livre depois da 0207 reservada, gerada só após a 0207 publicada. Sem tocar
P1-02/03/05/09/10. Dependências abertas registradas, sem simular: preferência
principal e lista S2S de vínculos (Auth), destino institucional (F2), P1-11,
oficina oficial (P1-15/16) e lista S2S de responsáveis.

**02/12 — reservas atuais: P1-02 recados nativos e 0207 para ponte de direitos legados.**
A coordenação assume o núcleo de identidade/persistência dos recados da P1-02:
TeacherThreads (assinaturas com contexto nativo, sem alterar regras comerciais
de destinatário), conversas aprendiz/equipe, histórico/importação/ativação e
broadcasts/jobs. A frente externa P1-14 mantém ajuda/roteamento/moderação, deve
consumir esse núcleo e registrar na coordenação antes de editar os mesmos arquivos.
Não criar uma segunda caixa nem concluir integração por dublê. Composição de
conversas ficará em módulo próprio, com alterações mínimas nas regiões TeacherThreads
e Broadcast, distintas das regiões de aprendizagem e comércio.
Próxima migration Members reservada à ponte explícita matrícula → fonte `legacy`:
campo aditivo `legacyEntitlementVersion` em access_grant_sources, com geração
oficial sobre journal atualizado (local e remoto ainda0206 nesta reserva).
Fonte vencida/revogada ou cuja versão não corresponda à matrícula não autoriza
o corte. Preservar o histórico e conferir o journal novamente antes de gerar.
As provas P1-05/P1-10 agora compartilham a fixture editorial real da410d7e068;
a coordenação integrou essa publicação e preservou as alterações Jardim externas.
Testes próprios de bolsas: SQL31/197, rotas/Gateway8/122; interface Admin16/77
e Kids8/38. Prova nova Auth+Members reais1/30, incluindo renovação, replay,
compra independente preservada e perda atual de autoridade; falta a nova asserção
de indisponibilidade e a qualificação remota do conjunto. As etapas continuam abertas.


**02/12 — P1-10 B5 (fechamento): reserva e entrega para conferência.**
Reservados e editados só arquivos desta frente: packages/admin bibliotecas (telas,
BFF src/server/activity-library.ts, src/lib/activity-library.ts), src/server/r2.ts
(opção nova checksumSha256 no presign privado, sem mudar as chamadas existentes;
o corpo de objeto grande demais agora é fechado), scripts/r2-cors-private.ts (só
acrescenta x-amz-checksum-sha256 à regra admin-direct-upload; nunca tira), testes
do Admin, docs bibliotecas.md/contratos-runtime.md, CLAUDE.md de Core/Members/
Gateway/Funil/Admin (seções P1-10 novas no topo; nota antiga do funil corrigida),
comentário do consumidor em members activity-library.composition.ts, execucao.json
(evidência P1-10) e checkpoint. Conferido antes: sem entregas não publicadas nesses
arquivos (staging em e4e4336d5). Revisão independente do B4 9d83180d7: 9 achados,
todos com RED/GREEN. Pedido à coordenação, na staging: (1) criar ADMIN_HMAC_SECRET
(24+ caracteres, mesmo valor) no Admin e no Gateway e então registrar em
.railway/variables.ts; (2) em packages/admin, `bun scripts/r2-cors-private.ts`
(confere) e `--apply` por bucket privado para liberar x-amz-checksum-sha256. Sem (2)
o envio de material é barrado no preflight; sem (1) a confirmação responde 503.
Aviso: `biome ci .` acusa formatação em
docs/implantacao/fase-1/evidencias/2026-12-02-classificacao-aprendizagem.json
(arquivo da coordenação, não tocado). P1-10 continua in_progress.

**02/12 — P1-10 B4 (Admin): reserva de arquivos antes de editar.**
Frente Claude Code reserva: packages/admin src/server/activity-library.ts (BFF novo),
src/server/admin-hmac.ts (assinatura HMAC admin-bff para a confirmação interna de
material), src/app/api/activity-library/* (rotas finas novas), src/app/admin/bibliotecas/*
(telas novas), src/lib/activity-library.ts (modelo puro), a entrada "Bibliotecas" no
grupo conteudo de src/components/admin/nav.ts, uma exportação nova de leitura em fluxo
do bucket privado em src/server/r2.ts (sem mudar as existentes), lib/env.ts com
ADMIN_HMAC_SECRET opcional (Railway: criar no painel antes de .railway/variables.ts),
tests novos do Admin, passo do navegador no ci.yml e o CLAUDE.md do Admin. Nada de
bolsas (P1-09), comércio (P1-05) ou P1-14. Conferido: sem entregas locais não
publicadas nesses arquivos; nav.ts/r2.ts sem mudança desde 3075ad251/141e71cde.
Entrega do B4 (sem aceite): BFF com 15 rotas finas (private, no-store; Zod do Core;
confirmação de material relendo o objeto e assinando admin-bff), tela /admin/bibliotecas
(lista, dados e publicar/arquivar da biblioteca, rascunho em seções com versão esperada,
prévia com diagnóstico por caminho, revisão por critério, publicação da prévia aprovada,
retirada com motivo e impacto, envio de material com hash no navegador e licença
completa). Testes: BFF 8, tela em processo isolado 5 (wrapper 1), nav 20, navegador
activity-library-browser.mjs (cinco larguras, capturas em .cache/fase1-familias/bibliotecas)
no ci.yml e no familias-escolas-ui.yml. Pendente com a coordenação: criar
ADMIN_HMAC_SECRET no Railway (Admin) e o consumidor admin-bff no Gateway antes de
registrar em .railway/variables.ts; sem ela a confirmação de material responde 503.

**02/12 — P1-10: probe P1-05 entrega com biblioteca publicada pelo fluxo real.**
O B3 531d91d45 fez a entrega recusar biblioteca não publicada e o SQL/Funnel
caiu (grantCount 0≠1: o probe usava UUID inventado). Toque mínimo registrado na
P1-05: o Members de teste (tests/support/serve-members-for-p105.ts) publica uma
biblioteca pelo fluxo real de autoria (material confirmado, prévia sem
diagnóstico, aprovação de outro revisor, publicação) e devolve libraryId na
linha P105_MEMBERS_READY; funnel tests/proposta/p1-05.test.ts usa esse id.
Montagem extraída para members tests/support/activity-library-fixture.ts,
compartilhada com p1-10.test.ts. Sem mudança de produção nem autoridade falsa.
Local: P1-05 3/3, P1-10 9/9, tipos funnel/members limpos.

**02/12 — etapa 2 A1+A2, área E0 (seções e action-check) entregue para conferência.**
Commit f6df83f23 na staging. Sem migration nova (journal
Members segue em 0206). Arquivos: Members learner-subject.ts, lesson-section-gate.ts,
learning-storage-request.ts (supportRefusal), learning/members/internal routes,
composition-root (LearnerSectionProgressionService composto), serviços de aula/ebook/
carryover/art-slots/showcase/entrega própria/certificado/conclusão; member-shell BFF
learning.ts e section-platform-action.tsx. Retirados: PlatformActionService e a gravação
de seção dentro do SectionProgressionService.read. Issue reviews-021/001 marcada
resolved pela frente (aceite com a coordenação). Provas locais: SQL storage-context
274/0, Members unit+HTTP 2925/0, member-shell BFF 11/0 e componente RED/GREEN,
typecheck members/member-shell. Writers das demais fontes seguem legados até E1–E7:
recapturar fatos tardios a cada deploy, conforme o roteiro. Pela direção posterior
(coordenação fecha P1-02), esta frente para na E0: E1–E8 NÃO iniciadas, sem trabalho
local pendente; plano por área (atividades/material, conclusão/posição/certificado,
quiz, project-check, entregas/galeria/Pinta, bindings/ao vivo, leitores, retirada e
teste de guarda) no repasse e em persistencia-sujeito.md. Ramo legado transitório do
LessonSectionGate (showcase-eligibility) sai com E5/E8. A frente volta à P1-10 (B4).
P1-02 aberta.

**02/12 — fechamento em execução; reservas de arquivos e primeira correção integrada.**
Coordenação mantém autoria das correções e o aceite final. No mesmo checkout,
apoio de implementação reservado por domínio: aprendizagem A1+A2 (Members,
regiões correspondentes da composição/rotas/wrappers); autoridade e cobertura
comercial (Funnel, Auth família-comércio, Core contratos e novo módulo Members
de cobertura fora de aprendizagem); interface de bolsas (Admin e cartão Kids).
Não há autorização para publicar trabalho parcial dessas frentes. A coordenação
faz integração, revisão e publicação após os cenários pertinentes.
Correção Auth: o escopo P1-03 agora compartilha a regra de estudo da família
`recovery_pending` com principal NULL, preservando a autoridade atual de B após
remoção de A. Custódia de perfil em recuperação continua recusada; família
encerrada ou recuperação com principal também. RED SQL reproduzido, GREEN
1 teste/8 verificações; probe com Auth/Members/Hub reais passou 1/19 incluindo
a leitura de B após a remoção real de A. Sem DDL, operação real ou produção.
Em bolsas, a coordenação reserva scholarship-library-state/repository/service,
Core scholarships, rota de opções e Gateway scholarship-routes. No módulo da
P1-10 activity-library.repository, somente exportar o predicado de publicação
existente para reutilizá-lo, sem alterar a regra nem a autoria. P1-10 continua
com a sessão externa. As quatro etapas seguem abertas até o aceite completo.


**02/12 — nova direção: coordenação fecha P1-02/P1-03/P1-05/P1-09; outra frente P1-14.**
A usuária pediu terminar implementação, conferência, entrega e conclusão das
quatro etapas. A coordenação assume as pendências, preserva trabalho entregue
e registra aceite somente com provas integradas. A usuária confirmou uma
sessão já na P1-10; a suspensão anterior foi superada por essa orientação.
Para outra sessão, fica o repasse P1-14 em
repasse-p1-14-ajuda-recados-moderacao.md: ajuda, recados e moderação, sem tocar
identidade, direitos, checkout, bolsas ou autoria das demais frentes. Reservar
arquivos compartilhados antes de editar. A P1-14 pode avançar nos contratos
reais disponíveis; dependências P1-02/P1-03/P1-11 exigem aceite integrado, sem
destinatários fictícios ou autorização fabricada. Não há nova liberação de
venda ou produção. Ajustes, integração e aceite seguem com a coordenação.

**02/12 — esclarecimento da usuária: bibliotecas formam um catálogo aberto.**
Escolar e Autonomia/Convivência eram exemplos, não dois tipos obrigatórios nem
uma lista fechada. O Sistema Zero deve poder criar novas bibliotecas pelo Admin,
como cursos: Matemática, Português, Socioemocional e Questões bíblicas também são
exemplos. Identidade estável por biblioteca; temas configuráveis, sem enumeração
fixa em contratos ou necessidade de mudança de código para adicionar um tema.
As ofertas identificam as bibliotecas contratadas; todas as atividades publicadas
nessas bibliotecas e as novas atividades durante a vigência estão incluídas.
Criar outra biblioteca não a inclui automaticamente em uma compra anterior.
Os 128 valores numéricos da tabela proposta foram preservados. Propostas comercial
e técnica, contratos documentais, diretrizes e plano da fase 1 foram ajustados;
HTML/PDF/ZIP passam pela verificação integrada documental antes da entrega.
Na revisão da P1-10, conferir também seletor administrativo, catálogo comercial,
concessões de bolsa e demais consumidores: os nomes antigos podem servir como
exemplos ou registros iniciais, nunca como restrição estrutural. Este registro
não declara a implementação pronta nem muda a prioridade: a frente externa
continua na etapa 2 A1+A2 da P1-02; P1-10 parcial preservada e aguardando.

**02/12 — P1-10 B3 guardado e P1-10 parada; frente Claude Code passa à etapa 2 A1+A2.**
O B3 (HTTP Members/Gateway/funil) já estava pronto e verificado quando a direção
de retomar a etapa 2 chegou; foi só preservado em commits pequenos, sem abrir B4/B5.
- Members: rotas /members/admin/activity-*, internas HMAC
  /members/internal/activity-libraries/{materials/confirm (consumer admin-bff),
  published (funnel)}, DI activity-library.composition.ts. Sem DDL nova.
- Gateway: activity-library-routes.ts (members-admin-activity-libraries-*), consumer
  HMAC admin-bff condicional (ADMIN_HMAC_SECRET/ADMIN_ALLOWED_CIDRS). **Variável nova:
  criar no painel do Railway (Gateway e, no B4, Admin) antes de entrar em
  .railway/variables.ts**; sem ela o consumer não existe e a confirmação de material
  fica indisponível (nada mais muda).
- Toque P1-05 (commit isolado): funil gatewayLibraryDirectory substitui o
  pendingLibraryDirectory (que segue exportado, sem uso) e responde "indisponível",
  nunca null, a qualquer resposta fora do schema/slug. Members purchase-fulfillment
  recusa (ENTITLEMENT_CONFLICT/409) grant activity_library cujo id não seja biblioteca
  publicada com atividade vigente, sob FOR SHARE da biblioteca depois das travas do
  ledger; replay preserva o recibo já entregue (RED com o guard desligado, GREEN 9/9).
- Lacunas: rota infantil espera P1-11; preço no catálogo só cobre as bibliotecas de
  exemplo (P1-05/catalog); Admin (B4) e fechamento (B5) parados até a entrega da etapa 2.
- Provas locais: p1-10 9/9 e commerce-fulfillment + rotas 21/21 (PostgreSQL 16 real),
  Gateway 429, funil unit 687, typecheck core/members/gateway/funnel e Biome limpos.

**02/12 — fechamento após reconciliação tardia (18:26 UTC).**
Uma navegação nova apareceu depois da classificação inicial. Captura 79f4ee4b-975f-4134-b13c-553836720948:
mesma criança ativa e já canônica, uma aula nova; confirmação explícita e CAS
do recibo anterior, sem novo perfil ou origem preenchida. Consolidado verificado
no PostgreSQL: 72 bindings únicos,20 decisões,19 heads,7 canônicas distintas e 8 origens
de evidências. Cobertura voltou a 3 inativos/20 vínculos, todos justificados.
A etapa 2 está liberada; conferir fatos tardios novamente no corte.

**02/12 — direção posterior da usuária: retomar agora A1+A2 etapa 2 da P1-02.**
Após a qualificação da cobertura, a usuária escolheu retomar imediatamente a
etapa 2 e preservar o trabalho parcial da P1-10. Manter os commits 7d579dd29,
26ea8b8c5 e 3cb0e8f1e de contratos e persistência de bibliotecas; não desfazer, sobrescrever ou tratá-los
como aceitos. A qualificação operacional abaixo vale para ceba6c387, não para
essas publicações posteriores. Repasse técnico e prioridade de execução em
repasse-p1-02-a1-a2-etapa-2.md. A frente externa retoma a P1-02; revisão e ajustes
seguem com a coordenação. Não abrir outro bloco da P1-10 antes dessa entrega.

**02/12 — etapa 1 A1+A2 qualificada na staging; repasse da etapa 2 registrado.**
Fonte ceba6c387. CI 46924502736 completo e deploy 143645940837 aprovados; 18 jobs
verdes. Members/Gateway/Auth/Admin confirmados SUCCESS no mesmo SHA.0204/0205
conferidas por hash/carimbo, tabelas e restrições. Operação por sessão regular
do Admin: 19 pessoas/91 vínculos pendentes →9 adultos/16 vínculos e 7 crianças/55 vínculos
classificados. Confirmação explícita das crianças com aviso de até 5 famílias.
Restam3 cadastros inativos/20 vínculos, todos com decisão needs_review e motivo;
nenhum acesso/perfil concedido a eles. Conferência PostgreSQL readonly:19 decisões,
19 heads,71 vínculos esperados/únicos/encontrados,7 canônicas coerentes,8 preenchimentos
de origem em evidências e zero em entregas, zero selos inválidos/motivos ausentes.
Todos os27 pedidos administrativos observados foram200; coorte real 19, prévia370 ms.
Não é benchmark de200 pessoas. Evidência: evidencias/2026-12-02-classificacao-aprendizagem.json.

**Liberada à frente P1-02 somente a implementação da etapa 2 A1+A2.** Repasse
concreto: repasse-p1-02-a1-a2-etapa-2.md. Preservar0204/0205 e as três revisões;
reconferir fatos tardios antes do corte, pois os writers antigos continuam ativos.
Ajustes/revisão/integração/aceite continuam com a coordenação. P1-02 aberta e
P1-10 parada até a entrega integral. Nenhum corte de licenças, remoção V2 ou produção.

**02/12 — ceba6c387 qualificado no código; implantação em execução.**
Tipos 46924502504 (quatro), SQL 46924502481 (sete), interfaces 46924503031 e
17 jobs do CI 46924502736, incluindo ci, aprovados. Conferidos os logs: prova
P1-02 com os cinco cenários e P102_TEST_REQUIRED=1 executada; adulterações
do recibo e corrida do escritor real recusadas no PostgreSQL. Deploy-staging
job 143645940837 começou pelo fluxo oficial. Não publicar durante a onda nem
presumir rollout por checks verdes. Baseline Node readonly conferiu9376, sem
acesso ao Railway. Prévia preparatória readonly conta19sujeitos/91aulas;
isso não substitui cobertura, conferência e decisões pelas rotas administrativas.
Nenhuma classificação remota. Etapa2/P1-10 continuam aguardando cobertura.

**02/12 — P1-10 B2: Members0206_milky_microbe (frente Claude Code ex-P1-10).**
Journal da staging conferido (terminava em0205_soft_jocasta); db:generate criou
só as dez tabelas novas da biblioteca (activity_libraries/operations/activities/
drafts/draft_authors/previews/materials/editorial_reviews/revisions/
revision_withdrawals), FKs com nomes ≤63 e dois índices; nenhuma tabela anterior
alterada. Assume também members/schema.ts (agregado), error-handler (códigos da
autoria) e o passo SQL Members do ci.yml/familias-escolas-sql.yml
(tests/proposta/p1-10.test.ts). Ainda sem DI/rotas/Gateway/funil (B3).

**02/12 — frente Claude Code (ex-P1-10) retoma a P1-10 por ordem da usuária.**
A usuária mandou seguir para a P1-10 enquanto a coordenação confere a A1+A2
etapa1; etapa2 da A1+A2 continua parada. Decisões da usuária: bibliotecas livres
criadas no Admin (Escolar/Autonomia eram exemplos), venda só depois de a equipe
publicar a biblioteca com ≥1 atividade vigente, uma aprovação editorial de
revisor ≠ autor por hash, alcance ponta a ponta e adaptador do funil ligado por
esta frente. Assume: Core activity-library (slug livre no lugar do enum de dois
tipos); commit pequeno e isolado nos consumidores comerciais da P1-05
(family-commerce/benefits, family-quote, commerce/family-order, Members
family-benefit-grants, funil family-order/ports+wiring+gateway-adapters); a
próxima migration Members depois de0205 (conferir journal antes do db:generate);
Gateway activity-library-routes; Admin app/admin/bibliotecas. Nada em staging.

**02/12 — root corrigiu053 na fonte; classificação continua suspensa até gates.**
Comando reconstruído/request_hash e result_hash versionado completo, efeitos
UUIDs/conjunto único ligados à captura. SQL pré-binding calcula hash real e
esperado no mesmo snapshot; somente NULL→origem em duas fontes. Comparação
pós-efeito não adota writer concorrente como baseline.0205_soft_jocasta gerada
só colunaNOTNULL/CHECK, sem backfill/default;0204 e journal prefixo preservados.
RED SQL10/5→16/111; regressão armazenamento+classificação290/1331, Members14/114,
Admin7/45 e Gateway2/48 verdes. Revisão independente do delta limpa. Frase do
Admin sobre ACK perdido corrigida com prova51adultos/dois lotes. Sessão regular
superadmin disponível no navegador; nenhuma classificação remota executada.
Gates do novo SHA, deploy verificado e cobertura continuam pendentes. Não reabrir
etapa2/P1-10 nem devolver ajustes à implementadora. P1-02 não concluída.

**02/12 — entrega formal A1+A2 etapa1 recebida; root corrige reviews053.**
f4216447a integrado FF no checkout da coordenação.16 jobs+ci aprovados em
46896331611; deploy502 no baseline antes de Railway, log conferido. SQLlocal10/91,
Members14/114, Admin7/45 e Gateway2/48 verdes. Revisão achou dois residuais:
recibo sem integridade completa e writer de vídeo concorrente aceito como
baseline. Quatro adulterações+barreira/escritor real dão REDSQL10/5. Root é dona
dos ajustes; não devolver implementação à frente. Members0205 reservada apenas
para selo próprio result_hash, por gerador oficial;0204 imutável. Preflight
readonly confirma Members9376, tabelas0204 ausentes/zero decisões. Etapa2/P1-10
permanecem paradas até correção, gates, implantação e cobertura qualificada.

**02/12 — conferência operacional somente leitura após9376b8f14.**
Evidência: evidencias/2026-12-02-conferencia-comercial.json. SSH com RRreadonly,
statement_timeout8s e lock_timeout2s, sem API Efí/mutação/PII. Members0203 confere
hash/carimbo e tabelas de bolsas. Messaging f1e tem os quatro templates ativos,
email/v0/variáveis corretas: o db:deploy já executou templates:seed automaticamente.
Logo o cadastro na staging deixa de ser pendência; nenhuma bolsa ou mensagem
criada (programas/concessões/avisos/mensagens=0). Produção não foi alterada.
Payments staging vazio;0033 confere,0034/35 e colunas ainda ausentes. Runtimef1e
não é a fonte9376. Inventário de produção apenas totais: dois contratos Efí em
curso, zero identidade de origem/pricing/recibo cruzável pelo leitor novo.
Não inferir primeiraID de menor charge/datas/contador. Qualificar evidência
original desses dois antes do corte, preservando contratos/direitos existentes.
Nenhum pedido legado system:first-charge-* nas duas bases. P1-05 continua aberta.
9376 passou sete SQL46889007250; três tipos46889007109 verdes, interfaces ainda
em execução na consulta. CI geral46889007134 já está executando, sem falhas
registradas na consulta; isso não é aprovação. P1-02 permanece externa.

**02/12 — credencial comercial: fonte revisada e par staging criado sem deploy.**
RED0/2→Members3/30, Gateway130/778, probe3bancos3/65 exit0; revisão independente
sem achados. DI e duas rotas usam somente MEMBERS_COMMERCE_DELIVERY_TOKEN;
geral/Bearer/identidade/ausência recusados. Gateway remove forjados antes de
injetar exclusivo. Env recusa segredo curto/vazio/reutilizado; sem fallback/DDL.
Par criado apenas staging com skipDeploys=true, sem reinício: segredo96hex no
Members e referência no Gateway. Nomes confirmados; valores não expostos.
Manifesto só staging; produção intocada. Fonte nova precisa tipos/SQL/CI/rollout.
050c847a7 passou quatro tipos46886191503 e sete SQL46886191544; CI geral na fila
da execução fe7/46880606700. Não cancelar/burlar a fila. f1e2417e6 passou
CI46866229637 e deploy; Railway confirma esse SHA SUCCESS em Members fb656595,
Gateway c0f42fcc, Payments b1a84d20 e Funnel80bb1848. Portanto045/052 e credencial
ainda não estão nos binários; não declarar homologação por presença de variável.
P1-02 externa, P1-05 em andamento. P1-09 também permanece em andamento.

**P1-09 — qualificação remota posterior à entrega, sem aceite integrado.**
f1e2417e6 tem CI completo verde46866229637, incluindo correções051/e906;
Railway confirma SUCCESS nesse SHA também em Admin70457d0c e Messaging39a48c2b.
Isso atualiza a limitação de CI cancelado do repasse. Não executou seed dos
quatro templates, concessão/e-mail real ou corte P1-03. Mantido503 quando a
dependência está indisponível, conforme contrato Members; não trocar por424
apenas para contornar circuit breaker. Erros genéricos já sanitizados pela
coordenação. Cortesia institucional continua separada, inalterada e fora da
oferta familiar desta fase; revisar na fase2. Aceite P1-02/P1-03/P1-10 pendente.

**02/12 — reserva root: credencial exclusiva de entrega da P1-05.**
052 unidades1/2 publicadas ec5f1377d e050c847a7; gates novos em andamento.
Próximo ajuste é a pendência de segurança já registrada: Members entrega ainda
aceita token genérico compartilhado. Reservados somente commerce.composition,
commerce-fulfillment.routes/test, nova propriedade opcional do env Members,
family-order-routes/config Gateway e manifesto Railway. Sem migration nem
mudanças na composição principal/autoridade da P1-02. Token exclusivo
MEMBERS_COMMERCE_DELIVERY_TOKEN, sem fallback, só Gateway/Members. Provas e
implantação no plano2026-12-02-credencial-entrega-comercial-p1-05.md.

**02/12 — root:052 unidade2 revisada no código.**
Retry explícito da mesma primeira cobrança de4850, renovação9700 e cycles0;
chargeAmount em todas as cercas, inclusive confirmação transacional. Exige
preço futuro correto na fonte, período canônico vigente e consentimento;
UNKNOWN não reutiliza token/POST, conferência só GET com audit existente.
RED SQL21/2→34/130, regressão PaymentsSQL232/978 e unit/app/HTTP524/1616 verdes.
Sete fontes inválidas, duas abas e alterações pósconsentimento cobertas;
revisão independente limpa. Sem DDL/efeitos reais. ec5f1377d/unidade1 publicada,
gates ainda em execução; unidade2 exige novo SHA/gates.052/P1-05 permanecem
abertas até qualificação, preflight legado e aceite real. P1-02 segue externa.

ec5f1377d: sete SQL46885121044 verdes e tipos financeiro/identidade/aprendizagem
46885121072 verdes; interfaces ainda em execução. Probe atualizado3/65 e exit0,
com limpeza dos três bancos. CI geral pendente, sem aprovação presumida.

**02/12 — root:052 unidade1 corrigida; unidade2 continua pendente.**
Preparação preserva assinatura/cobrança em recusa HTTP400/422, FAILED/PENDING
e após24h. Preço futuro tem projeção explícita; PUT absoluto com resposta
perdida é confirmado por GET. Sem configuração ou valor, pendência/alerta;
dinheiro real é observado independentemente desse GET. Pedido ADMIN durante
PUT preserva autoria e impede confirmação do setup. Sem DDL/cobrança real.
RED5/6; regressão524/1616, PaymentsSQL219/941 e probe3serviços3/65 verdes.
Revisão independente limpa. Antes do corte, inventariar cancelamentos legados
system:first-charge-*; não reclassificar nem executar automaticamente no teste.
336692137 passou os sete SQL46883296102. Tipos46883296230 falharam só em
asserção RowList no probe Funnel; root corrige copiando linhas, sem supressão.
Novo SHA precisa gates próprios. Próximo bloco052 unidade2: retry consentido
da primeira cobrança descontada, com mesmo ID e fonte canônica, sem novo débito
por resposta incerta. P1-05/reviews052 abertas, venda desligada.
P1-09 formalmente entregue à conferência, continua em andamento; não autorizar
nova etapa à frente. P1-02 permanece externa até entrega; não editar/revisar.

**02/12 — fe7d74e4a: prova da fila passa a ter banco exclusivo.**
SQL46880606586 apontou outra linha elegível deixada por uma suíte no banco
compartilhado: claim3+3 está correto/global, a fixture supunha seis linhas só
suas. Root cria banco GUID exclusivo para canonical-subscription-period, com
loopback explícito, migrations reais e fechamento/drop sem força. Não filtrar
fila de produção por consumidor, aumentar limite ou apagar dados de outra suíte.
Hub desse run expirou na instalação após8min; não executou seus testes. Não é
falha de código nem prova verde. Nova publicação qualificará a fixture isolada.
P1-02 permanece externa. Setup052 está em WIP separado, sem publicação aqui.

**02/12 — da3bc2b3e: sete SQL aprovados; ajuste de tipo de fixture.**
SQL46879114642 passou os sete serviços, inclusive o probe dos três bancos.
Tipos46879114461: aprendizagem e identidade passaram; financeiro apontou
TS2769 em canonical-subscription-period.test.ts:297, comparação RowList/array.
Root tipa as colunas e compara somente as linhas, sem cast/supressão; lógica
de produto inalterada. Demais tipos/CI/rollout seguem pendentes, sem aceite.

**02/12 — fonte045004 completa, aguardando publicação/qualificação remota.**
Origem0034/12eddbefc: quatro tipos46870938325 e sete SQL46870938253 verdes.
Unidade2 usa0035_cultured_epoch gerada, somente carimbo/índice operacional.
PrimeiraID factual nos dois produtores; calendário estrito original, retomada
PAID/NULL/review independente do inbox/pai ativo, sem segundo recebimento.
SQLprova CAS contraestorno, réplica3+3 e retomada5+1 apósreinício. Fonteunit/app
513/1553, PaymentsSQL215/912, Funnelcontratos219/962 eSQL60/460, probe3DB3/65:
1010 testes/3952 asserções verdes. Efí simulada; nenhuma cobrança/mensagem real.
Revisão apontou formato oficial de criação, NULL no coordenador, autoancoragem
versus versão do audit e limpeza de filhos: corrigidos. Encerramento stdin
permite cleanup no Windows; erros de todos os filhos/bancos são preservados.
Três GUIDs Payments próprios de runs anteriores foram conferidos/removidos sem
força; nova execução encerrou banco corretamente. Não apagar dados de outra frente.
045004 mantém aceite remoto pendente; P1-05 fica em andamento. Próximo ajuste
root: reviews052, cancelamento de primeira cobrança recuperável/24h no setup.
Token de entrega e qualificação de legados continuam gates operacionais.
P1-02 externa permanece intocada até entrega; P1-09 em andamento e sem aceite.

**02/12 — reserva root unidade2 de045004: Payments0035.**
Origem0034 publicada12eddbefc.0035 reservada somente para carimbo operacional
payments.period_next_attempt_at e índice parcial dos ciclos PAID sem período.
Claim curto SKIP LOCKED antes de GET, lote máximo5 e recência durável; não usa
updatedAt/paidAt nem muda estado/versão financeira para agendar. Produtores,
conferência e reconciliação em ajuste local; ainda sem aceite ou gates próprios.

**02/12 — unidade1 de045004 preparada pela coordenação; sem aceite do período.**
0034_wide_wither gerada, somente subscriptions.billing_origin nullable;
snapshot/journal conferidos, sem backfill. Domínio conserva identidade/âncora
imutáveis e regra original EOM/numérica em SP. GET Efí traz projeção estrita
independente da leitura tolerante. SQL4/16 e regressão90/291, revisão encontrou
dois problemas corrigidos/testados (TZ em frações e comandos divergentes),
revisão posterior limpa. Produtores/retomada da unidade2 ainda NÃO cortados;
045004/P1-05 continuam abertas. Nenhuma cobrança real, venda ou produção.

**02/12 — reserva root045004: origem e calendário da assinatura.**
Plano: docs/superpowers/plans/2026-12-02-periodo-original-assinatura-p1-05.md.
Payments0034 reservada para billing_origin nullable da assinatura; geração pelo
script oficial após conferir journal0033 e origin/staging=f1e2417e6. Nenhuma
outra frente deve gerar esse avanço ou editar produtores financeiros. Sem
backfill estimado, cobrança real ou alteração de produção. O escopo inclui
produtores e retomada de PAID sem período; não basta trocar um helper de datas.
P1-02 continua externa e P1-09 continua em andamento. f1e2417e6 passou os quatro
tipos46866229618 e os sete SQL46866229720; CI geral46866229637 ainda em andamento.

**02/12 — root conclui no código o achado de avulsos pagos sem aviso.**
Produtor7ba5c3510: quatro tipos46862475699 e sete SQL46862475626 aprovados.
Consumidor correlaciona fonte canônica e reutiliza a cobrança/ledger existentes;
ausência/erro/mismatch não provam ausência de execução. Fila própria do timer,
limite5 e recência sob SKIP LOCKED;0030_brief_eddie_brock gerada só para índice.
SQL59/450, contratos112/484, legado107/478:278 testes sem falhas/skips, revisão
independente sem achados. Código do consumidor aguarda publicação/gates/rollout.
Sete achados complementares corrigidos no código;045004/período inicial e
aceite integrado continuam abertos, P1-05/venda não liberadas. P1-02 externa.

**P1-09 — CI geral encontrado e ajuste da coordenação registrado.**
5ba passou quatro tipos, sete SQL e interfaces; CI46860527928 reprovou
Messaging/tests/scholarship-copy.test.ts:29 por captura regex opcional.
Root corrigiu sem cast eme906da72e, teste2/61 verde; tipos globais aguardados.
O mesmo CI reprovou dois testes desktop-windows: transfer/extract com worker
Node22 e autenticação mútua por ACL de pipe. Fora do delta das bolsas/finanças;
não remover jobs, cancelar runs ou declarar CI completo/rollout homologados.
Repasse e quatro correções051 mantidos, P1-09 continua em andamento.

**02/12 — reserva root da unidade2 financeira: Funnel0030.**
Produtor lookup publicado7ba5c3510. Retomada de avulsos no Funnel com lote5,
recência SQL e fila independente de crédito/entrega. Próxima migration livre
0030 reservada somente para índice updated_at/id das cobranças avulsas tentadas
não pagas, gerada pelo script oficial. Não alterar0028/0029 nem gerarDDL por
outra frente. RED SQL confirmou pedido pago sem aviso permanecendo pendente.
Código e provas adversariais ainda em andamento; P1-05 não concluída.

**02/12 — root prepara fonte Payments para reconciliar avulsos (unidade1).**
Reserva: GetPaymentService, POST /payments/lookup e rota Gateway payments-lookup.
Somente leitura por consumidor/chave já existentes, HMAC/resign e consumidor
funnel na borda. Não chama Efí nem escreve pagamento/recibo/outbox. RED0/1;
HTTP94/346, SQL real1/4 e Gateway66/848,161 testes sem falhas/skips; revisão
readonly sem achados. Sem DDL. Consumidor/agendamento/correlação ainda faltam
na unidade2 do plano2026-12-02-reconciliacao-avulsos-p1-05.md; não fechar o achado
ou P1-05. Nenhuma outra sessão deve corrigir essa recuperação financeira.

Bolsas5ba73e5d4: sete SQL46860527933 e interfaces46860527952 verdes. Artefatos
inspecionados1024/768/390/320, com leitura e ações sem corte.1440 está no meio
da transição e não é prova final visual. Tipos46860527983 tem três grupos
verdes e interfaces em andamento. CI geral e rollout ainda não concluídos.
P1-09 continua in_progress, dependências/seed/aceite mantidos. P1-02 externa.

**02/12 — repasse externo P1-09 recebido; quatro ajustes da root preparados/publicados.**
Entrega geral permanece in_progress, sem CI completo/aceite integrado presumido.
Privacidade96d38f80a, autorizaçãoe0805666e e avisosa3d6d5b4e publicados. Último
ajuste (051/003) apresenta termos congelados na decisão/histórico, com visual do
Admin, sem notas privadas. Recibo antigo não é regravado; enriquecimento só com
termos da mesma concessão. SQL28/180, HTTP/SDK34/153, Core7/34, Admin7/46:
76 testes verdes. Roteiro visual ampliado em cinco larguras; novo SHA requer
tipos/SQL/interfaces/CI e conferência dos artefatos. Não há bolsa/envio real.

CI46857659616 apontou uma chamada de teste ainda com Date em vez de prova:
corrigida, agora exige SQLSTATE23514 para comprovar falha real da nota no banco.
SQL46858118708 apontou detector privado de quatro dígitos hexadecimais. UUID
público determinístico reproduziu RED0/1; marcadores inequívocos mantêm a prova
de privacidade. Fixtures agora isolam fila/logs/relógio no banco GUID exclusivo;
o lote20 do produto não foi ampliado para fazer testes passarem.

O repasse confirma templates não cadastrados e nenhuma bolsa/mensagem real;
dependências P1-02/P1-03/P1-10 e aceite integrado continuam. Não mudar cortesia
institucional legada por esta revisão.503 continua como contrato atual; eventual
padronização de dependências no Gateway requer revisão própria, sem alterar a
P1-02 antes da entrega externa. Commit P1-05 antigo preservado em
D:/sz-p105-preservado, sem integração. Todos os ajustes seguem com a root.

**02/12 — root corrige aviso obsoleto de bolsa renovada (051/002).**
Reivindicação compara índice histórico e atual; expiring superado persiste
skipped pela cerca existente, preservando renewed. RED0/1, SQL/probe27/363 e
HTTP7/39, sem falhas/skips. Sem DDL/e-mail real. Resta051/003 (termos).
Autorização publicadae0805666e; novo bloco ainda requer tipos/SQL remotos.
SQL46856331287: seis serviços passaram; Members falhou num timeout5s do teste
"reabertura do ensaio espera desconexão real" em learning-storage-context.
Registrar pendência sem reabrir implementação P1-02 antes da entrega externa.

**02/12 — root conclui no código a proteção transacional das bolsas.**
Revisão051/001 usa a prova original até a checagem final da TX e o mesmo relógio
na DI. Efeito calculado após locks, orçamento civil revalidado, revogação sem
devolver período iniciado enquanto espera. Replay mantém recibo e exige prova
atual. RED 0/1; SQL/probe/P1-03 46/450 e HTTP/contratos 26/106, revisão limpa.
Sem DDL; helper compartilhado mudou só para expor a janela no callback, mantendo
seus consumidores. Tipos/SQL remotos ainda necessários. Restam051/002 e003.
Privacidade96d38f80a publicada. P1-02 não retomada; P1-05 permanece aberta.

**02/12 — root assume os quatro ajustes da revisão051 da entrega P1-09.**
Não devolver correções à implementadora. Privacidade HTTP corrigida no código:
mesmo erro seguro para logger/Sentry, sem SQL/params/cause; SDK/HTTP34/153 e
SQL/probe18/243 (52 testes, zero falhas/skips), revisão independente limpa.
Faltam001 autorização/relógio após locks,002 avisos obsoletos e003 termos
congelados na aprovação. Tipos/SQL remotos deste bloco ainda necessários.
Sem bolsa/email/cobrança real ou aceite integrado; P1-02 permanece externa.
P1-05/55d9ddb6e: quatro tipos46851462320 e sete SQL46851462396 aprovados;
não pressupõe CI geral ou implantação. Pendências financeiras mantidas.

**02/12 — ciclos pagos sem operação: observabilidade P1-05 corrigida.**
Cycle-attention projeta paymentId/paidAt/período/componentes com
requires_review/no_incremental_operation. Atenção inclui o fato após5min de
registro, vinculado ao mesmo pedido/cobrança/componente. Não chama "já coberto"
pela maior data final, não invalida entregas boas nem cria licença/estorno/ACK.
Destinação financeira real fica para P1-07; o caso continua visível até então.
SQL RED0/1→GREEN49/384; contratos152/646,201 testes sem falhas/skips. Revisão
readonly sem achados. Sem DDL/P1-02; novo SHA requer tipos/SQL/CI/rollout.
Das sete pendências adicionais P1-05, seis têm correção no código; falta leitura
canônica de pagamentos cujo aviso se perdeu.045004 produtor também continua
aberta. P1-05 ainda depende do aceite integrado e não está concluída.

58cf45fb2 publicou os ajustes de teste P1-09. Tipos46848104833 aprovou os
QUATRO grupos; não significa full review/aceite das bolsas ou implantação.

**02/12 — P1-09: tipos de teste corrigidos e verificados localmente.**
Os quatro testes assumidos abaixo foram ajustados sem casts novos ou suppressions;
SQL Members/probe13/210, Kids3/22 e Admin4/15,20 testes sem falhas/skips. A espera
arbitrária20ms do fixture Kids foi trocada por act; sem aviso React no novo run.
Revisão independente readonly sem achados. Não mudou runtime/schema/API das bolsas
ou P1-02. Controle P1-09 agora registra implementação publicada, ainda in_progress
com full review/aceite integrado pendentes, em vez de não iniciada. Tipos do SHA
corrigido ainda requerem GitHub; não afirmar correção da compilação por teste Bun.

P1-05 filas5cf8b062a publicada: SQL46846390426 aprovou os SETE serviços. Tipos
financeiro/identidade46846390339 aprovados; aprendizagem ainda falhou nos mesmos
testes P1-09, interfaces em andamento. CI completo/rollout ainda pendentes.
Sem inferir implantação a partir de push ou aprovação SQL.

**02/12 — coordenação assume correções de tipos nos testes P1-09.**
CI46844545776 apontou quatro arquivos de teste: Members scholarships.test.ts e
proposta/p1-09.test.ts, Kids family-scholarships.test.tsx e Admin
scholarships-bff.test.ts. A coordenação assume somente esses ajustes de tipos,
sem runtime/schema/rotas das bolsas: RowList não é tupla/array simples de
matcher; handle do servidor composto não deve ser anotado como Elysia vazio;
helpers de params preservam chaves específicas e aceitam entradas negativas.
Não é full review nem aceite P1-09. P1-02 continua aguardando entrega externa.

**02/12 — filas P1-05 independentes prontas localmente, sem DDL.**
runCycle só entrega; runFinancialCycle retoma até5 créditos. O timer30s inicia
as duas filas com flags independentes, entrega primeiro; falha/espera no
Payments não ocupa o controle de entrega. claimCreditDue marca a recência
sob FOR UPDATE SKIP LOCKED antes de sair ao RPC, sem lock durante HTTP.
Recência agenda novas tentativas, não prova execução/liberação de dinheiro.
SQL RED0/1 (6tentativas, deveria5), GREEN48/369; contratos+fila152/646.
SQL inclui duas reivindicações3+3 disjuntas; unitário com promessas controladas
prova independência e ausência de sobreposição por fila. Review sem novos
achados; novo SHA ainda precisa tipos/SQL/CI/rollout. wiring.ts mudou apenas
o agendamento, mantendo portas familiares pendentes. P1-02 continua externa.

Paginação9b6883f26 publicada: SQL46844545534 aprovou Funnel/Payments e quatro
outros; Members falhou na mesma fixture até202. Tipos46844545776 financeiro e
identidade aprovados, aprendizagem falhou em testes novos P1-09 (scholarships
561/682 e probe97); interfaces ainda em execução. fe9f03e46 publicou correção
da fixture de linhagem por outra frente, ainda sem qualificação presumida.
Nenhuma falha externa foi silenciada ou tomada como aceite financeiro geral.

**02/12 — alertas P1-05: paginação integral com a coordenação.**
Crédito17ae7af32 publicado,293 testes locais e revisão independente sem novos
achados. Quatro grupos de tipos e SQL Funnel/Payments remotos aprovados; restante
do CI/rollout pendente. Runtime Railway ainda d560c24, não afirmar implantado.
Paginação100+1, rota interna e índice de ordem prontos localmente: SQL47/337,
contratos149/637; revisão achou ano0000, RED0/1 e GREEN dirigido2/24 após
correção. Funnel0029_sweet_squadron_supreme gerada sobre0028 oficial, somente
índice created_at/id. Novo SHA ainda requer tipos/SQL/CI/rollout.
Sem alterações na P1-02 ou P1-09.045004 continua aberta: âncora factual da
primeira cobrança e calendário Efí exigem resolvedor comum e qualificação de
legados; contador/data de pagamento/menor histórico não provam primeiraID.
Diagnóstico/reprodução do calendário0/2 e caminho factual de recibo legado
registrados no plano financeiro2026-12-01. Não implementado esse produtor.

SQL46841447131/Members falhou somente no teste journal-historical-lineage:163,
lista fixa195..202 não contempla0203 publicada pela P1-09. Não tratar como
falha do runtime financeiro nem como SQL geral aprovado. Nenhuma alteração
na P1-02 pela coordenação: sua revisão permanece após entrega da outra sessão.

**02/12 — foco da coordenação corrigido pela direção: P1-05.**
A implementação P1-02 continua com a outra sessão. A coordenação aguardará sua
entrega para revisar e integrar; não retoma sua implementação agora. A frente
ex-P1-05 recebeu P1-09. O trabalho ativo desta coordenadora é a recuperação
financeira P1-05, começando por recusas/recibos/retomada/alerta de crédito no
Funnel, conforme plano2026-12-02-recusa-recuperacao-credito-p1-05.md. Sem
alterar0028 e sem tocar a P1-02. UNKNOWN e assinatura recuperável continuam
preservados; período inicial depende do Payments canônico. Todos os ajustes
P1-05 permanecem com a coordenação. Nenhuma venda ou cobrança real autorizada.

**02/12 — recusa de crédito durável: Payments0033 com a coordenação.**
Fetch readonly confirmou staging c8ce62b4d: outra frente assumiu Members0203;
Payments continua na0032. A coordenação reserva somente a próxima0033 Payments,
gerada pelo Drizzle, para ampliar o CHECK de credit_applications com refused.
É a própria operação financeira, sem razão paralelo ou débito: recusa de saldo
e reserva positiva passam a ser mutuamente exclusivas e duráveis pela operação.
Código novo CREDIT_RESERVATION_REFUSED distingue a decisão gravada da resposta
antiga CREDIT_NOT_AVAILABLE, que não prova ausência de reserva concorrente.
Produtor e migration precisam estar implantados antes do consumidor; não
conviver com binários antigos de reserva. Sem ativação comercial ou produção.

**02/12 — repasse publicado e regressões do CI em correção pela coordenação.**
115087e59 publica o repasse P1-09 e mantém a P1-05 financeira com root. P1-03
está entregue para integração, ainda sem aceite real D1–D4/P1-02; os controles
agora distinguem esses estados. Nenhuma etapa foi marcada concluída.

O CI707/run46822230141 passou browser e quatro tipos, mas falhou no teste Kids
que ainda exigia o link da oferta adulta já removida. SQL2d0/run46825276723
passou seis serviços e falhou em três casos Members: dois schemas parciais sem
adult_removal_peer_receipts e uma mensagem antiga de recusa. Tipos2d0/run46825276853
passou três grupos e achou duas inferências genéricas no teste de concorrência.
Correção sem mudar runtime: fixtures adultas agora usam bancos próprios/cadeia
oficial; teste de acesso confere ForbiddenError, formulário confere bloqueio e
não envio; outcomes tipados por ramo. SQL15/102, upgrade111/723 e UI10/27 locais
sem falhas/skips; URL vazia deve falhar, nunca virar skip. Novo SHA precisa CI.
Nenhuma implantação, ativaçãoV2, remoçãoA→B ou limpeza remota presumida.

**02/12 — nova tarefa da frente P1-05: implementação geral P1-09.**
A direção pediu a próxima tarefa. A frente que implementou P1-05 pode assumir
**P1-09 — bolsas próprias do Sistema Zero**, conforme o repasse
[repasse-implementacao-p1-09.md](repasse-implementacao-p1-09.md). Escopo completo
de programas/orçamento/aprovação/concessão/painel, sem instituição obrigatória,
em módulos próprios Core/Members/Admin. Registrar hooks compartilhados e próxima
migration livre antes de editar/gerar; não reservar0203 cegamente nem reescrever
schema/composição/Gateway. Aceite depende dos produtores reais P1-02/P1-03/P1-04.

Correções P1-05 e recuperação financeira continuam exclusivamente com a
coordenação; não integrar6bfa7a7f4 inteiro. Funnel0028 já publicada é imutável.
O aviso f52ba9f1e já faz parte da staging;045001/002/003/005 foram corrigidas,
e o consumidor não estima primeiro período.045004 ainda precisa da fonte
canônica Payments. Os achados adicionais do commit suspenso serão tratados
pela coordenação, preservando UNKNOWN e assinatura recuperável. A nova tarefa
não autoriza P1-06/07/08 nem retomar os arquivos financeiros. Bolsa não simula
pagamento e não libera oferta. P1-09 ainda não foi iniciada/aceita por este registro.

**02/12 — P1-09 entregue para conferência da coordenação (não concluída).**
Guia [bolsas.md](bolsas.md). Commits 064d17026 (Core), c8ce62b4d (Members 0203), cf7381c7e
(Members), e152464aa (Gateway), 141e71cde (Admin), 586f40043 (Kids e templates), 8ab3d7eb0 (CI),
fe9f03e46 e c1b9fc49d (correções). Ganchos fora da reserva inicial, só para as bolsas:
`members/src/interfaces/http/error-handler.ts` (códigos das bolsas no mapa), `admin/tests/nav.test.ts`
(rótulo do menu) e `members/tests/db/journal-historical-lineage.test.ts`: a prova da coordenação
fixava as pendentes em 195–202 e quebrou com a 0203; agora deriva a cadeia do journal oficial,
mantendo 195–202 como início. Provas locais: SQL 16/219, probe 1/8, 29 sabotagens acusadas;
revisão independente com 13 achados, 12 corrigidos. Para decidir: dependência fora responde 503
(padrão de STAFF/PARENT_AUTHORITY_UNAVAILABLE; 424 evitaria o disjuntor do Gateway) e o
`error-handler` global ainda registra a mensagem de `DrizzleQueryError` com parâmetros em outros
módulos (as bolsas já trocam o erro por um sem parâmetros). Pendentes: P1-03 sombra, aceite P1-02,
P1-10, P2-04, seed dos templates, cortesia do Lote 16 e CI completo verde.

**02/12 — registro da frente P1-09 (sessão ex-P1-05, checkout D:/sz-p104-20261201).**
Iniciada sobre `e2e6a79e2`. O commit local `6bfa7a7f4` da P1-05 saiu do HEAD e
está preservado em `D:/sz-p105-preservado/` (bundle verificado + patch); não entra
na P1-09. Decisões da direção: quem indica não aprova (aprovação só admin/superadmin
e sempre outra pessoa); revogar devolve ao orçamento só o período ainda não iniciado.

- **Migration reservada:** Members **0203** (última publicada 0202; sem outra reserva
  neste documento), somente pelo gerador oficial, com tabelas novas `scholarship_*`.
  Nenhum DDL nas tabelas de direitos (`access_grant_sources` já aceita `scholarship`).
- **Módulos próprios:** `packages/core/src/scholarships/`, `packages/members/src/{domain,application}/scholarships/`,
  repositório/rotas/composição próprios das bolsas no Members,
  `packages/api-gateway/src/infrastructure/config/scholarship-routes.ts`,
  `packages/admin/src/app/admin/bolsas/` (dentro do guarda de papel do admin, em vez de
  `src/app/scholarships`), BFF `admin/src/{server,app/api}/scholarships`, testes e guia `bolsas.md`.
- **Ganchos em arquivos compartilhados (só para as bolsas):** `members/.../schema.ts`
  (tabelas novas), `members/src/composition-root.ts` e `interfaces/http/server.ts`
  (1–2 linhas cada, mais o ciclo), `api-gateway/gateway.config.ts` (1 linha),
  `core/package.json` (export `./scholarships`), `admin/.../nav.ts` (1 item),
  `community-kids/src/app/pais/conta` (cartão e BFF da família),
  `messaging/scripts/seed-templates.ts` (4 templates, sem rodar seed) e
  `.github/workflows/{ci,familias-escolas-sql,familias-escolas-ui}.yml` (provas).
- **Contratos consumidos sem alteração:** Auth `legacy-family-bridge` (perfil → família,
  Members direto) e `family-authority` (`manage_family`), Core `benefitDelivery`/
  `FamilyOfferBenefits` e as funções em processo da P1-03. Nenhuma mudança em Auth,
  Funnel, Payments, Referrals ou Institutions; a cortesia do Lote 16 fica para decisão.

**02/12 — perfil e Jornada adulta cercados; captura coletiva corrigida.**
O save do perfil adulto e freezeGranted agora consultam o mesmo predicado
terminal adulto do armazenamento nativo. Captura exclui encerrados antes da
paginação, mesmo com matrícula financeira retida. Sua primeira barreira é SHARE
dos recibos; a purga toma ROW EXCLUSIVE antes de conta/quota/dados, sem tomar
contas por participante na captura. RED4 → peer12/80, nativo274/1220 e
Jornada/captura14/76:300 testes/1376 asserções, sem falhas/skips. Dois bancos de
Jornada próprios foram removidos após desconexão. Review independente sem novos
achados. Novo delta exige CI; não é aceite de046002/003/A7/A8/A1+A2/P1-02.

SQL b8b9a538b/run46823702615 passou os sete serviços; tipos46823702382 com três
grupos aprovados e interfaces em execução na consulta. Global707/run46822230141
passou quatro tipos e continua suas suítes. Não cancelar ou dispensar o global.
Demais escritores046002, destinação046003 e consumidoresA1+A2 seguem pendentes;
não ativarV2 nem executarA→B/limpeza antes da qualificação/implantação integrada.

**02/12 — núcleo da cerca adulta corrigido; roteiro remoto ainda bloqueado.**
Members agora compartilha operação → conta → quota entre purga e armazenamento
nativo; o recibo local é cerca somente de adult_account. Criança com UUIDigualA,
origemA e autorizadorB continua gravando. RED3 → GREEN8/51 no PostgreSQL real,
incluindo as duas ordens de concorrência e propósito expirado durante espera;
regressão nativa274/1220, sem skips. Revisão independente sem achado no delta.
Tipos/SQL do novo SHA ainda necessários. Não encerra046002: legados/jobs/R2/Hub
e corteA1+A2 continuam necessários;046003 e A7/A8/P1-02 também abertos.

Readiness remoto reconferido06:14UTC: Auth/Members/Hub continuam d560c24;
Auth0048/0049, Members0202 e Hub0030 ausentes por hash/timestamp/tabela. Gateway
últimoSUCCESS tambémd560c24. Variáveis presentes, tokens cruzados correspondem,
V2false. Nenhuma remoçãoA→B ou limpeza remota executada. Tipos46820491077 passaram
os quatro grupos; SQL46820491087/sete e imagem46820954545 aprovados. O global
707b4d3e6/run46822230141 está em execução; não substituído por esses suplementos.

**02/12 — qualificação operacional e correção do lint integrado.**
Imagem Members/operadores46820954545 aprovada, incluindo CLI e arquivos históricos;
SQL46820491087 passou as sete suítes. Tipos46820491077 têm três grupos aprovados e
interfaces ainda em execução na conferência. O CI global46816115656 falhou no lint
do relatório scene-cleanup integrado da PR317; corrigida somente sua formatação,
com igualdade do JSON antes/depois. Lint global local:20321 arquivos, zero erros.
Oito evidências com CRLF local foram normalizadas sem diferença no Git ou no JSON.
O CI global do próximo SHA continua obrigatório; nenhum deploy ou aceite inferido.
O teste remotoA→B, limpeza,046002/003 e corteA1+A2 permanecem pendentes.

**02/12 — qualificação antecipada da imagem operacional.**
c54500566 publica reconciliação ensaiada; tipos46820491077 eSQL46820491087 em
execução, CIgeral46820491072 pendente. O workflow Members—imagem e operadores
reusa o build/smoke real do job members-image para validar o empacotamento em
paralelo quando Docker/CLI/artefatos mudam. Sem banco/rede no smoke, somente
contents:read e concorrência porSHA sem cancelamento. O CIgeral e o aceite de
implantação seguem obrigatórios. Não adicionar credenciais nem executar reparos
de journal para acelerar o roteiro. Esse workflow ainda precisa sua execução.

**02/12 — reconciliação histórica preparada e ensaiada, sem escrita em staging.**
0059 original+carimbo corrigido e0091 retirada têm arquivos brutos/tuplas/âncoras
exatas fora da cadeia ativa. O CLI conserva strict e appliedKnown reais, mostra
recognized/rejected e recusa outros desconhecidos. Reader usa journal+pg_catalog
no mesmo RRreadonly/8s, com default integral e sem ausência filtrada por privilégios.
Unit16/53 e SQL5/26: CLI real, papel restrito, sentinelaZappy preservada, aplicação
195–202 e retomada pelo migrador oficial com hashes históricos intactos. DoisP2
independentes reproduzidos REDSQL2falhas e corrigidos; revisão final limpa.
Docker/smoke incluem grafo e artefatos. Tipos/SQL/imagem do novo SHA e preflight
readonly real continuam obrigatórios; não alterar journal/SQL/carimbo aplicado.
Guia [reconciliação do journal](reconciliacao-journal-members.md); reviews050.

ab6137c0f passou quatro tipos46816115730 e interfaces46816115705. Capturas finais
320/1280 do cadastro baixadas/inspecionadas; artifact15572363901/hash
83399dbe4cd1c3533995c4a24ac5ad6cb5d28cf7333fd9b0cbf253f255d947c2 conferido.
CI global46816115656 em andamento. Essa qualificação antecede o novo delta de
operações; não comprova implantação. A7/A8/A1+A2/046002/003/P1-02, testeA→B e
limpeza remota permanecem abertos. Produção0177 continua bloqueada separadamente.

**02/12 — interface012 aprovada; journal Members exige reconciliação histórica.**
SQL46813740659: sete suítes aprovadas. ImagemAuth46813740625 aprovada.
Interfaces46813740596/job143230101482 aprovada; artifact15572811861/hash
7641bb7a00c92233cbf7e69dcfd97bb566821b24c58359552c6bbd3b131854a1 conferido,
capturas cadastro320/1280 e declaração registrada320 inspecionadas. Ajustado
depois título do cartão à tipografia existente e copy do editor à reconferência
atual; removida oferta adulta fora da proposta. Regressão33/138. FixturesCore
tipados3/22. Novo SHA precisa qualificação; não encerrar A7/A8/P1-02.

Preflight oficial readJournal/classifyJournal executado com metadados SSH em
RRREADONLY05:05–05:07UTC: Auth/Hub sem skips; Members tem0059_wouldSkip e dois
hashes desconhecidos. Evidência:
[staging-journal-preflight-20261202.json](evidencias/staging-journal-preflight-20261202.json).
Revisão Git identificou exatamente0059 original em452e1a86f (SQL/carimbo
corrigidos historicamente por73b02d57e) e0091_sai_o_apoio_das_secoes em5572ba3fc,
depois retirada emcfd6fd600. Não são CRLF. A0091 antiga só remove support_block_ids
e NÃO substitui a0091 atual, que também cria zappy_student_notebook. Conferir
efeitos atuais e ensaiar linhagem antes de aceitar reconciliação. Não editar
journal/SQL aplicado nem reexecutar0059 destrutiva. Gate0177 de produção separado.

**02/12 — roteiro remoto reconferido às05:01–05:04UTC; não liberado.**
SSH com snapshot RRREADONLY confirmou Auth/Members/Hub ainda emd560c24; Gateway
SUCCESS tambémd560c24. Auth0048/0049, Members0202 e Hub0030 não estão no journal
nem têm as tabelas esperadas. Evidência sanitizada em
[staging-remocao-readiness-20261202.json](evidencias/staging-remocao-readiness-20261202.json).
Variáveis verificadas por leitura privada: chaves presentes, tokens cruzados
correspondem e ADULT_REMOVAL_V2_ENABLED=false. Nenhum valor secreto exposto.
Não executar A→B/limpeza antes de deploy e critérios046002/003/A1+A2.

012d8a408 publicado após integrar sem conflito os nove commits externos até
269302610 (delta líquido documental, runtime preservado). CI de imagemAuth
46813740625 aprovado; SQL46813740659 em andamento, Auth e cinco outras suítes
aprovadas na consulta. Tipos46813740652 acharam duas inferências largas nos
fixtures Core, agora anotados pelos contratos reais, sem casts. Core3/22/Biome
aprovados; próxima publicação exige novos tipos. Interfaces46813740596 e CI
global46813740734 ainda não qualificam a entrega. Nenhum aceite de fase presumido.

**02/12 — A7: regularização etária parental preparada, sem aceite de implantação.**
Percurso Core/Auth/DI/GET+POST/Gateway/BFF/Kids na ficha privada: principal+ação,
SID atual e login recente; declaração educativa insuficiente, sem admissão,
licença ou consentimentos automáticos. Recibo histórico separado do estado
atual; revisão humana e revogação preservadas; substituição declaratória
atômica. Sem migration nova ou publicação de política remota. SQL dirigido12/61,
regressões345/1949 e criação62/298; UI40/155, transportes34/254, Core3/22,
domínio18/48 e Gateway3/170. Review independente achou404 de rota interpretado
como recusa; corrigido/coberto nos dois métodos. Browser responsivo preparado
no ensaio do cadastro, ainda precisa CI/inspeção do novo SHA. Guia
[regularização etária parental](regularizacao-etaria-parental.md).

4f2d7f412 passou quatro grupos de tipos46808351728 e interfaces46808351767.
O global554/run46806963938 falhou em quatro testes Kids: três fixtures ainda
tratavam a leitura nova do menu como comando comercial; corrigidas mantendo
payloads financeiros exatos,23/88. O quarto expôs bug real: retirar escopo
Pinta no Molda criava espelho legado. Sem escopo agora é persistência local;
CAS só com escopo. Ensaio com resposta CAS retida reproduz RED e preserva
paleta/modelo após correção; nenhum prazo ou gate foi ampliado/dispensado.
O global4f2/run46808351638 continua exigido e seu código antecede essas correções.
Auth READONLY segue d560c24. A7/A8/A1+A2/046002/003/P1-02, teste remotoA→B e
limpeza continuam abertos. Não ativar V2 ou remover dados por ter variáveis.

**02/12 — conferência visual e correção de indisponibilidade parental.**
5547762a4 passou a etapa de navegador do percurso por guarda em320/390/768/1280.
Artifact15568299058/hash67c16a578eeaf5672b44358e88e9c4587b937f96d3cfdc7635f9459fb8ea177c
baixado; inspecionadas Família320/1280, Progresso320/768, Permissões390 e Início1280,
mantendo fontes/CSS/identidade e sem transbordo. O workflow46806963926 falhou
depois na fixture de criação, que ainda recusava o novo GET/api/parents/learners;
fixture atualizada explicitamente, mantendo recusa de rotas inesperadas. Novo
workflow obrigatório, sem confundir a etapa visual aprovada com suíte inteira.

Revisão das fontes confirmou que o jogo parental ainda filtra por conta/grade
legada; não reutilizar isso para B. Também achou queda de cobertura convertida
em família sem jogo: unavailable parcial ou SID ausente agora produz null;
semana/limite propagam DireitoIndisponivelError424. Ausência confirmada continua
Set vazio, sem alterar a licença/decisão de uso. RED3falhas→GREEN37/133, incluindo
dois HTTPreais424; revisão independente limpa. Não encerra P1-03/P1-02 ou qualifica
o relatório do jogo para B. Nenhuma migration, ativaçãoV2 ou remoção remota.

**02/12 — páginas parentais por guarda preparadas; aceite integrado pendente.**
Início/Família/ficha/acompanhamento/menu usam diretório atual. B sem compra
alcança o relatório local sem lista financeira, privado só principal+ação,
abas por permissões e contagem de guardas separada da capacidade. Menu sem
cache global e sem resposta tardia após troca de sessão. Formulário/nonce
isolados por kind+perfil; revisão encontrou ACK de PATCH antigo navegando
sobre o perfil seguinte, reproduzido RED e corrigido. Review final limpo.
Regressão conjunta85/316; teste isolado adicional exercita5 páginas/cenários
com doubles (não somar às85). Navegador visual preparado no workflow, não
executado localmente. Guia diretorio-parental.md. Fontes externas, seleção,
prova Auth/Next ponta a ponta e048003/A7/A8/A1+A2/P1-02 continuam abertos.

65b216fb7 passou SQL46804215823/sete, tipos46804215938/quatro e interfaces
46804215974. Isso antecede este delta de páginas. CI global46804215903 aguarda
o46799775544 ativo, sem dispensa/cancelamento manual. Railway READONLY03:58UTC:
Auth/Members/Hub/Gateway continuam d560c24. Sem rollout novo, teste A→B ou limpeza.

**02/12 — PR316 integrada e fixtures SQL conferidas pela coordenação.**
Integração a7806cbf1 preserva a83e1793b e staging21589713c. Os três bancos de
ensaio agora são distintos, sem alteração de runtime/migration. A regressão
conjunta revelou timeout5s do beforeAll de avatar-swap: ele agora aplica toda a
cadeia num banco novo. Corrigido para120s somente nesse hook, como as outras
suítes; nenhum timeout de comportamento alterado. RED53pass/1fail; GREEN56/1269
com deadline padrão dos testes e limpeza dos três bancos próprios. Isso não
substitui CI, implantação, A7/A8 ou o roteiro remoto A→B.

**02/12 — dashboard local público composto; correção do boot Next em validação.**
Members/Gateway/BFF/SSR agora projetam fatos mínimos de read_progress, com
not_recorded/recortes explícitos e sem origem/ator/SID/prova. SQL17/57,
transporte12/89, HTTP7/61, Gateway65/844, Core23/104; revisão final limpa.
Guia [acompanhamento](progresso-parental.md). Páginas e048003 continuam pendentes.
25cf8aff2 passou tipos46799775141/quatro grupos e SQL46799775027/sete serviços;
CI global Kids recusou o boot por [id] vs[profileId] dos novos shims. Corrigido
para[id], com contexts/factories consistentes. Preflight rápido RED1fail→GREEN1/1.
Não é aceite de Next/E2E: novo SHA precisa do CI inteiro. Nenhuma implantação,
remoção A→B, limpeza remota ou ativaçãoV2 foi presumida.

**02/12 — fatos locais do dashboard preparados e contagem corrigida.**
Jornada/gamificação/cursos/entregas/semana/tópicos/habilidades compartilham
snapshot por guarda; fatos adultos e infantis não se misturam pelo UUID ou pela
audiência atual. Fonte ainda sem DI/HTTP/DTO público do dashboard. Revisão achou
aula/módulo arquivado contando indevidamente como conclusão: corrigidos leitor
novo e contadores legados, com predicado comum e RED/GREEN real. SQL15/40,
SQL legado2/22 e regressão de projeção10/45. Guia progresso-parental.md.
dbac7f9e8 passou SQL7/46797312976; tipos encontrou só dois parâmetros de fixture
novos estreitos demais, corrigidos sem cast. Novo SHA obrigatório. Leitura atual
Railway: Auth/Members/Hub/Gateway seguem d560c24. Variáveis já preparadas em
staging; roteiro remoto A→B/limpeza ainda não executado. P1-02/048003 abertos.

**02/12 — canal de progresso parental composto; dashboard ainda pendente.**
Relatório próprio Members/Gateway/BFF Kids exige read_progress atual, sujeito
infantil e janela original até SQL/projeção. SQL6/20, HTTP+controles17/85,
BFF6/46 e Gateway64/840; revisão independente limpa. Guia
[progresso parental](progresso-parental.md). Não liga ainda as páginas ou fecha048003.
ecc5e6b3a passou SQL46796252059 e imagemAuth46796252136; tipos detectou somente
duas asserções de teste (literal alargado e hash opcional), corrigidas sem cast.
Novo SHA exigido. Interfaces/CI globais ainda em curso no momento do registro.

**02/12 — fonte do diretório parental preparada; percurso ainda aberto.**
Auth/Gateway/BFF/SSR agora têm fonte discriminada por guarda atual, com legado
estritamente separado. SQL11/137, transporte15/87 e revisão independente final
sem achados; páginas e acompanhamento ainda não consomem a fonte. Detalhes em
[diretório parental](diretorio-parental.md). 048003/A7/A8/P1-02 continuam abertas.
cf4866aeb passou interfaces46790612301, tipos46790612197 e SQL46790612230.
O job principal do CI global recusou a formatação dos três originais JSON
arquivados. Correção9946a4b2d conserva bytes/hash em arquivos .json.raw, sem
dispensa de validação do código ou alteração de migração ativa. Novo CI exigido.
Nenhum teste remoto A→B/limpeza ou mudança do gate V2 foi executado.

**Próximo ajuste da coordenação: diretório parental completo (048003).**
FamilyPage e ChildPage ainda usam a lista Auth legada, que exclui custódia/guardas;
o perfil canônico não alcança a página real. Corrigir diretório, navegação e
capacidades como unidade, preservando privacidade do acompanhante e cercas
legadas. Não é um pedido para devolver correções às implementadoras.
Navegador6df detectou transbordo390 no formulário: quebra dos botões corrigida.
Tipos6df apontou uma asserção restante, também ajustada. SQL7 e imagem Auth
daquele SHA passaram; novo navegador/tipos/CI obrigatórios. Reviews048 registra
três corrigidas e uma aberta. Arquivamento global não foi inventado: removida
somente a ação legada incompatível do editor canônico. A7/A8/P1-02 continuam abertas.

**02/12 — correção da cadeia Auth integrada; revisão complementar A7.**
O commit `9d15a14da` integra a entrega externa A7 (`f092`) e a regeneração
oficial da cadeia Auth não aplicada. Passaram SQL dos sete serviços
(`46787310608`), interfaces (`46787310434`) e imagem real Auth (`46787310514`).
Tipos apontou duas incompatibilidades no novo script/teste: corrigidas com
milissegundos numéricos e comparação do array de linhas. Novo SHA obrigatório.
O ajuste `e6a4042cb` encerra o pool após perder a conexão, impedindo reconexão
sem lock. SQL: 9 testes e 33 asserções, com RED/GREEN por encerramento do backend. Guia:
[migração operacional](migracao-auth-indices-operacionais.md). A reserva do trecho
0049/0050 está encerrada: gerar o próximo número sobre staging atual; não editar
a nova0049 nem usar os originais arquivados. Registros abaixo preservam contexto
anterior e não substituem esta instrução vigente.

A entrega A7 recebeu revisão independente e ajustes da coordenadora: legado
exige prova positiva do Auth para perfil próprio ativo, sem custódia ou histórico
de guarda. Um404 não abre o editor antigo. Autorizações não aguardam o Members
nem remontam quando os limites chegam. Passaram BFF (9/69), Kids (20/78), SQL
parental (13/79) e HTTP/scanner (148/614), em testes/asserções.
Prova de navegador integrada com identidade, CSS e fontes reais preparada no
GitHub. Tipos, navegador e CI do SHA final continuam obrigatórios; A7/A8/P1-02 abertos.

**Contexto da regeneração do trecho Auth0049/0050 não aplicado.**
Preflight READ ONLY de02/12,01:08UTC comprovou ambas ausentes nos journals de
staging e produção; tabelas alvo vazias em staging e ausentes em produção.
CI recusou índices transacionais da0049. A coordenadora preserva os originais
auditáveis e regenera esse trecho pelo Drizzle, mantendo0000–0048 intactas;
os índices passam ao fluxo operacional CONCURRENTLY. Nenhuma frente deve
gerar ou aplicar migration Auth enquanto essa correção não for integrada.
Não reescrever histórico aplicado nem desabilitar o guard. Ambientes externos
que tenham aplicado o trecho substituído deverão falhar fechados, sem falso ACK.

Entrega A7cd05e81d1/6bc2e4312 recebida e integrada pela coordenação com revisão
do código, correção das fixtures semnevers e prova conjunta real do roteador.
RED de colisãoMemoirist confirmado, GREENHTTP+scanner147/614, SQLparental33/197,
review final limpo. Não equivale a A7 completo ou implantação. Detalhes em
[revisão da integração A7](revisao-integracao-a7.md). Todos os ajustes continuam
com a coordenadora. Interfaces/tipos/CI do conjunto seguinte ainda obrigatórios.

## Roteiro A6 conferido pela coordenação —01/12,21:25BRT

Direção reiterou roteiro de staging e próximos blocosA7/A8/corte conjuntoA1+A2.
Conferidos viaRailway e SSHREADONLY: Auth/Members/Hub/Gateway continuamd560c24.
Auth0048,Members0202,Hub0030 (e posterioresAuth0049/0050) não estão aplicadas;
journal e tabelas ausentes. Evidências e contexto:
[namespace histórico e roteiro real](namespace-historico-remocao.md).

Criadas em staging, sem deploy, as referênciasAUTH_* noHub eHUB_* noAuth;
leitura privada confirmou URLs/tokens corretos eADULT_REMOVAL_V2_ENABLED=false.
Valores não foram guardados em documentos/logs. NomesHub registrados noIaC.
Sem teste remotoA→B nem limpezaQA ainda: dependem de implantação atualizada,
cercas046002, política046003 e consumidoresA1+A2. Não ativar por ter credenciais.
Os ajustes são da coordenadora; implementadoras seguem a fila autorizada e
suas entregas continuam sujeitas à revisão e ao aceite comercial por fase.

046001 corrigida no código/SQL descartável; demais detalhes no guia.047001
aguarda browserGitHub/tipos próprios após separar DTO decryptoNode. Nenhuma
declaração deP1-02 completa. Auth0050 já publicada eme879117af; próximo número
deve ser escolhido sobre staging atual, sem editar0048/0049/0050.

Reserva da coordenação01/12: Auth0050 para metadados de agendamento das
operações adultas já confirmadas (046005), sobre0049 publicada. Nenhuma frente
deve gerar outra0050 até integrar essa unidade. Plano em
docs/superpowers/plans/2026-12-01-agendamento-remocao-adulta.md. Gate destrutivo
continua desabilitado; demais achados046 não são requalificados pelo agendamento.

## Direção vigente — implementação transferida, coordenação central

**Alvo de aceite:** as propostas indicadas pela direção em
output/proposta-familias-escolas-2026-11-29 e
output/proposta-tecnica-familias-escolas-2026-11-29, principalmente a comercial,
recortadas pela fase. Ler [critérios de revisão](criterios-revisao-propostas.md)
e o manifesto de fontes. Plano/código não substituem a promessa de produto.

Em01/12 a direção pediu integrar o estado atual na staging e passar a
implementação da P1-02 à sessão Claude Code que estava na P1-10. Esta sessão
fica na coordenação, revisão, validações, correções e integração. As duas sessões
externas são Claude Code e não estão acessíveis pelos canais Codex desta sessão.
A direção encaminha mensagens; decisões e bloqueios ficam neste documento.

**Esclarecimento posterior da direção:** todos os ajustes pertencem à sessão
coordenadora. As sessões Claude Code fazem a implementação geral e seguem para
a próxima tarefa do plano; não recebem de volta a fila de correções. A coordenação
revisa, corrige e ajusta diretamente, inclusive divergências com a oferta comercial.
Entrega inicial pode avançar de fila sem ser marcada completed: aceite técnico/
comercial e ativação continuam condicionados às provas e dependências reais.

| Frente | Responsabilidade atual | Limite |
|---|---|---|
| Claude Code anteriormente P1-10 | Implementação geral P1-02 como prioridade; depois próxima tarefa do plano | Preservar P1-10 e entregar SHA/escopo/evidências; não declarar aceite da coordenação |
| Claude Code P1-05, checkout D:/sz-p104-20261201 | Checkout/compra/entrega comercial | Não fabricar D1–D4 nem fechar dependências da P1-02/P1-03 |
| Esta sessão Codex | Todas as correções e ajustes, revisão, integração, testes e aderência comercial | Não devolver ajustes às implementadoras; aceitar etapas só após provas reais |

**[Repasse completo e mensagem para a P1-02](repasse-implementacao-p1-02.md).**
WIP integrado em40d90efad; merge1828706d6 preserva P1-05 atéfff917c90. Conflito
de imports Members resolvido mantendo módulos nativo e comercial. Nenhum aceite
ou deploy é presumido. P1-02/P1-03 continuam abertas; P1-01/P1-04 concluídas.

P1-02 cuida de Auth/identidade/consumidores nativos; P1-05 cuida de comércio.
Core compartilhado, Gateway, Members/schema/composition-root/server e journals
exigem coordenação antes de alterações concorrentes. Cada frente registra o
arquivo/número de migration que assume. Atualizar staging antes de publicar,
preservar ambas as mudanças e não editar worktree/índice/HEAD de outra frente.
Migrations publicadas atéAuth0047/Members0200/Payments0031 são imutáveis; consultar
o remoto vigente antes do próximo número. A coordenadora revisa P1-05 incorporada.

### Ajustes assumidos pela coordenação — P1-05, 01/12

Publicados em df536fbd5/3606c44ef: vigência/calendário comercial e tipos de
integração. A coordenadora assume agora `application/commerce`,
`commerce.composition.ts`, nova porta/repositório de fulfillment e os testes
SQL do comércio. Não altera os consumidores de aprendizagem assumidos na P1-02.

Para corrigir recibos/replay e lote atômico, assume somente a coluna JSON de
resultado em `access_rights_operations` e o avanço oficial Members **0201**
(próximo livre na staging3606c44ef). P1-02 mantém Auth0048+/Hub e os demais
campos Members; deve incorporar este avanço antes de gerar sua próxima
migration Members0202+. Nenhuma migration publicada será editada. Antes de
gerar/publicar, conferir novamente staging e preservar avanços concorrentes;
colisão ainda não publicada será resolvida pela coordenadora pelo gerador.
Não é aceite da P1-05 nem liberação de D1–D4/financiamento.

### Ajustes da coordenação sobre c16aa05ef — fontes de perfil P1-02

Incorporada a entrega c16aa05ef/3077c6fe2. A coordenadora assume os ajustes em
`family-profile-sources.service.ts`, reader/rota/teste de fontes, gateway D2
Members e somente os contratos de paginação em Core/profile-admission.
Recorte: fonte futura elegível, limite depois da elegibilidade com continuação
e janela D2 conferida depois de RPC/SQL/projeção, sem aceitar relógio futuro ou
recuado. Sem DDL. Os demais produtores/escritores/UX permanecem na implementação
geral da P1-02; a coordenadora não devolve estes ajustes à implementadora.
Crédito corrigido em095362188; migration Members0201 já publicada por912e680e0.

### Recuperação financeira assumida pela coordenação

Reviews045 da entrega20e404b01: cinco achados (4altos/1médio). Todos os ajustes
ficam com root. Plano2026-12-01-recuperacao-financeira-p1-05.md: ledger de
execução Payments/TTL/UNKNOWN, expiração segura do pedido, recusa inicial
persistida, hash antes da cobrança e fonte canônica do período inicial.
A coordenadora assume Payments0032 (próxima livre após0031) e Funnel0028
(após0027), somente via gerador oficial e conferência do remoto. Não editar
estes journals concorrentemente. Sem cobrança real, produção ou ativação.
Os arquivos financeiros da correção são da coordenação até publicar o delta;
nenhuma fila de ajustes é devolvida à implementadora. P1-05 permanece aberta.

As seções abaixo registram o histórico e não substituem esta direção vigente.

### Recuperação durável da criação — coordenação, reviews044001

Root assume Core/profile-admission, Auth preparação/troca e recuperação de
intenção própria, BFF/Gateway e tela Kids de criação para fechar044001/003.
Reserva Auth **0049** (próxima após0048 da staging1fcc90f29), exclusivamente
via gerador oficial: reconhecimento nullable nos recibos existentes e tabela
pequena de nonces encerrados sem efeito. Não gerar journal Auth concorrente.
Os recibos continuam canônicos; nenhum formulário/PII será guardado no browser.
Leitura/lista/ACK não acionam worker; encerramento negativo usa a mesma cerca
de ator dos comandos e jamais cancela perfil/troca já gravados. Escopo detalhado
no plano2026-12-01-recuperacao-criacao-perfis.md. Não é aceite da P1-02.

### Revisão adulta V2 — ajustes assumidos pela coordenação

Entregas8e07b9730/298bb73dd/1f8a58afb integradas para ajuste, sem aceite.
Reviews046 registra três achados altos e dois médios: classificação por catálogo mutável,
ausência de cerca compartilhada com escritores, finalização sem destinação
qualificada do que fica, inversão de locks e starvation da fila no Auth. A coordenação assume os
peers, seus testes, finalização e orquestração até publicar as correções.
Não executar purgas. ADULT_REMOVAL_V2_ENABLED permanece false por padrão:
credenciais dos pares não autorizam ativar um protocolo ainda não qualificado.
Esse corte é mitigação operacional;046 continua aberta. Não trocar preservação
Kids por bloqueio indiscriminado de retained. Auth0048 e Members0202/Hub0030
já publicados são imutáveis; avanços novos exigem reserva do próximo número.
Funnel0028 da coordenação foi gerada e commitada emc94a557fd; não integrar o
commit local6bfa7a7f4 citado pela outra frente, pois contraria decisões vigentes.

## Histórico da primeira indicação: P1-03

Confirmação da direção: a outra frente executa somente a P1-03 descrita na
mensagem de encaminhamento. Ao terminar, aguarda definição do próximo escopo;
não assume automaticamente P1-05 ou outras etapas. A frente atual deve revisar
a entrega inteira, conferir evidências e testes, corrigir os achados e integrar
sem perder o trabalho preservado. Depois desse fechamento a direção decide o
que mais encaminhar.

Após o registro de conclusão da P1-04, a direção pediu a próxima etapa para a
outra sessão e aceitou seguir. A indicação é P1-03 inteira: direitos positivos,
contexto e recursos nativos. A frente atual continua P1-02; concluir e revisar
a própria etapa antes de assumir outra continua sendo a regra.

A implementação da P1-03 pode avançar sobre os contratos reais já publicados,
mas o aceite integrado aguarda a P1-02. Não substituir a dependência por fake de
identidade, permissão ampla, pagamento simulado ou flags de aprovação. P1-05
depende de P1-03/P1-04 e fica para depois. Não declarar a P1-03 concluída apenas
pelos componentes isolados.

Usar outro checkout; coordenar Core/identidade, Members/schema/composition-root,
Gateway e migrations antes de alterar contratos compartilhados. Há trabalho
local preservado da frente P1-02 nesses arquivos: não substituir seus bytes,
índice ou HEAD. Cada frente publica apenas seu delta revisado. Members<=0197 e
Auth<=0045 publicados são imutáveis nesta fotografia; números seguintes exigem
consultar a staging atual e o dono do schema. Não gerar dois journals divergentes.

P1-03 é dona das regras de licença/fonte/beneficiário/recurso/ação/vigência e
continuidade30/90dias, não da identidade, origem histórica ou autorização atual
do responsável. Avatar/quarto permanecem nativos. O gate de reconciliação do
journal Members e a qualificação conjunta não são dispensados pelo paralelismo.

### Registro da frente P1-05 (sessão da P1-04/P1-03, 01/12/2026)

Pedido da direção: P1-05 completa em checkout próprio, concentrada em Funnel, Payments,
contratos comerciais e no módulo de entrega do Members; coordenar antes o que for compartilhado.
Mudanças compartilhadas, cada uma em commit pequeno e separado:

- **Gateway:** arquivo próprio `family-order-routes.ts` e uma linha no `gateway.config.ts`;
  rotas HMAC só do consumer `funnel` para `/members/internal/commerce/*` e
  `/payments/credit-applications*`, com os transforms de token interno existentes.
- **Composição do Members:** módulo `commerce.composition.ts` e uma ou duas linhas no
  `composition-root.ts`/`server.ts`. Direitos da P1-03 só por chamada em processo, sem alterar
  o módulo `access-rights` (em revisão pela frente principal).
- **Migrations:** Payments `0031` (crédito: `credit_ledger_entries`, `credit_applications`) e
  Funnel `0026` (pedido V2). Nenhuma migration do Members e nada no Auth.
- **Dependências registradas, sem simulação:** família de quem compra com `manage_billing` e
  `manage_family` para escolher perfis (P1-02), perfis admitidos (P1-02), id publicado de cada
  biblioteca (P1-10), ocorrência/participação da oficina (P1-16), emissão de crédito
  (P1-06/P1-07) e venda ativada (P1-21).
- Observação: o CI de tipos de `e194579ad` falhou em `tests/guardian-coverage-deadline.test.ts` e
  `tests/db/access-rights-p103.test.ts:870` (revisão da P1-03 pela frente principal); esta
  frente não alterou esses arquivos.
- **Atualização depois da direção vigente (01/12, tarde):** checkout avançado para `cc95be349`
  sem conflito. Assumida a migration **Funnel `0026_silky_doctor_strange`** (6 tabelas novas do
  pedido V2; nenhuma tabela existente muda), gerada pelo drizzle-kit com a `0025` como última.
  Nenhuma outra migration além da Payments `0031` já publicada.
- **Arquivos de teste compartilhados do Members (aditivo):** `tests/db/access-rights-database.ts`
  passa a devolver também a `url` do banco novo (nenhum chamador existente muda) e o script novo
  `tests/support/serve-members-for-p105.ts` sobe o Members completo para o probe da P1-05. Nada em
  `composition-root.ts`, `server.ts`, `access-rights` ou Auth depois do merge `1828706d6`.
- A P1-05 não fabrica D1–D4: família de quem compra, escolha de perfis e cobertura ficam em portas
  que recusam com 503 e o nome da dependência até a P1-02 publicar o contrato.
- **Revisão independente da entrega inicial (01/12, até `3e4aac46b`): 13 achados, 3 altos.** A entrega
  da P1-05 ainda **não** foi passada para conferência. Divisão para não haver edição concorrente:
  - **Funnel, com esta frente** (parte da implementação, fora do recorte da reviews-041): o
    primeiro `payment.paid` da assinatura não traz `cycleAccess` no Payments real, então o plano
    mensal pago ia para `needs_review` sem entrega (o teste mandava um período que o Payments não
    envia); geração consumida sem chegar ao Members; retomada do pedido após falha parcial;
    financiamento e operação em passos separados; recusa/expiração sem encerrar o pedido nem liberar
    o crédito; renovação pendente invisível; trava da família contornada por pagamento parcial;
    lease sem cerca. Arquivos: `packages/funnel/**` da P1-05. Migration assumida: **Funnel `0027`**
    (só o pedido V2; a `0026` publicada não muda).
  - **Com a coordenação** (áreas que ela assumiu; esta frente não altera `application/commerce`,
    `commerce.composition.ts`, testes SQL do comércio, Members `0201` nem o crédito do Payments):
    (a) a rota interna de entrega aceita o `INTERNAL_API_TOKEN` geral, que Auth e Hub também têm, e
    o `x-consumer-id` é só um cabeçalho: avaliar token próprio, como o da P1-03 (exige variável nova
    no Railway, portanto decisão da direção); (b) `allocationId` fixo por fonte e perfil: depois de
    um `release`, o mesmo perfil não volta para aquela compra, e reenviar a lista com um perfil já
    alocado falha no meio (soma-se às issues 004 e 005); (c) nada confere se os perfis escolhidos
    são da família; a porta do Funnel passa a receber a lista para a P1-02 validar.
- **Entrega inicial da P1-05 para conferência (01/12):** os achados do Funnel foram corrigidos sobre
  `1ba76dcc7`, com a migration Funnel `0027_foamy_shen`. Guia:
  [checkout-entrega.md](checkout-entrega.md). Situação dos itens da coordenação:
  - (b) resolvido em `912e680e0`;
  - (c) `FamilyAuthority.canSelectProfiles(accountId, familyId, profileIds)` já recebe a lista. A
    P1-02 precisa conferir a autoridade **e** que todos os perfis são da família ao ligar a porta;
  - (a) continua em aberto: token próprio da rota de entrega, que exige variável nova no Railway;
  - **decisão pedida:** vigência do primeiro ciclo da assinatura. O Payments não envia período na
    captura inicial. O Funnel usa a regra aceita na compra: um intervalo a partir do financiamento
    confirmado. Conferir com a regra de não estimar ciclo em `ajustes-entrega-comercial.md`.
  - Nenhuma alteração em Auth, Members (código), Gateway, Core ou Payments nesta correção. Esta
    frente aguarda a conferência e não assume outra etapa.
- **Segunda revisão da P1-05 (01/12, sobre `20e404b01`): a entrega volta para correção e ainda não
  está pronta para conferência.** Oito dos onze achados do Funnel estão resolvidos. Há 11 novos, 4
  altos: repetir a chave cobra o avulso com o plano recusado; a primeira cobrança recusada prende a
  família; pedido misto nunca vence; e cobrança registrada depende de um único aviso. Esta frente
  assume, só para isso:
  - **Funnel `0028`** (colunas e restrições das tabelas do pedido V2) e os arquivos `family-order/**`,
    `checkout-components.ts`, `webhook.ts`, `gateway-client.ts` e os testes do pedido.
  - **Gateway:** uma rota em `family-order-routes.ts` (arquivo da P1-05), `DELETE /subscriptions/:id`,
    HMAC só do consumer `funnel`, re-assinada para o cancelamento que o Payments já oferece ao
    consumidor (origem `CONSUMER`). O Funnel só a usa na assinatura **nunca paga** cuja primeira
    cobrança foi recusada, e só encerra o pedido depois que o Payments confirma. A troca de plano
    continua com a rota e a origem próprias. O cancelamento de assinatura paga é da P1-06.
  - **Adaptador do Funnel para `/auth/internal/family-commerce-authority`** (`fd66e2900`, entregue
    sem essa ligação): `buyer_family`, `select_profiles` e `admitted_profiles`. A escolha confere
    cada perfil contra a lista de admitidos. A `coverage` continua fechada: faltam o plano legado
    (P1-03/D3) e a relação entre biblioteca e id publicado (P1-10). Sem ela, `create` segue com 503.
- **Registro acima SUSPENSO (01/12).** Ele saiu às 17:50; a "Recuperação financeira assumida pela
  coordenação", às 17:53, sobre os mesmos arquivos e a mesma Funnel `0028`. **Nada daquela correção
  foi publicado.** Até a direção decidir, esta frente não gera nem publica Funnel `0028`, não altera
  os arquivos do pedido e não cria a rota `DELETE /subscriptions/:id`. A coordenação pode usar a `0028`.
  - O trabalho está só no commit local `6bfa7a7f4` (checkout `D:/sz-p104-20261201`). **Não integrar
    inteiro:** ele contraria as decisões de não vencer cobrança incerta (`c98a2bb47`), não cancelar
    assinatura recuperável (045/003) e não calcular o primeiro período (045/004). Também não trata o
    snapshot inválido antes da cobrança (045/005).
  - Achados da segunda revisão além da 045, para a coordenação avaliar: `payment.paid` avulso vira
    DEAD no Payments, e o pedido não tem outra fonte; dinheiro confirmado com o crédito travado não
    aparece em `attention()`; o crédito trata 4xx sem código próprio como recusa definitiva; crédito
    retido é chamado a cada ciclo; Payments lento atrasa as entregas; ciclo pago e já coberto some
    sem decisão; 100 casos antigos escondem os novos; e o hash do snapshot é calculado depois do
    parse. O commit local traz provas para esses pontos.
  - O adaptador de `/auth/internal/family-commerce-authority` não contraria essas decisões, mas
    também está só no commit local. Será publicado à parte só se a direção pedir.

### Registro da frente P1-02 (sessão Claude Code ex-P1-10, 01/12/2026)

Base `3e4aac46` (fast-forward, sem mudanças locais). Ordem do repasse: reviews021/001 e
consumidores nativos → admissão/D4 → D1–D3 → autoridade administrativa (reviews039/002) →
remoção adulta V2 → UX/corte → probe P1-02. P1-10 preservada, sem desenvolvimento paralelo.

- **Áreas compartilhadas assumidas, em commits pequenos por bloco:** Members
  `composition-root.ts`/`server.ts` (consumidores de aprendizagem, sem tocar `commerce.composition.ts`),
  `learning.routes.ts`/`members.routes.ts` e BFF `member-shell`; Auth `composition-root.ts`/`server.ts`;
  Gateway `family-identity-routes.ts` (factory própria da identidade familiar).
- **Contrato com a P1-05:** D1/D2/D4 entram como produtores Auth + portas Members reais; a troca das
  portas 503 da P1-05 pelos produtores será um commit pequeno e separado, sem alterar o fluxo comercial.
- **Migrations:** próximas Auth `0048+`, Members `0201+` e Hub (próxima livre) são desta frente
  enquanto nenhum outro registro aparecer aqui. Sempre `db:generate` sobre a staging atual; cada número
  efetivamente gerado será anotado nesta seção antes do push.
- Passos no staging real (SHA implantado, backfill, sessão real) vão em roteiro para a coordenação.

- **Entregas P1-02 de 01/12 (tarde) para a coordenação conferir:**
  - `c16aa05e`: admissão canônica composta no worker do Auth, criação por fonte, rotas públicas
    (termos, criação, consulta, troca), D2 `/auth/internal/family-authority` e leitura de fontes
    no Members (ajustes já assumidos pela coordenadora).
  - `0b69c268`: BFF member-shell e tela Kids `/pais/familia/nova`.
  - Bloco seguinte: `/auth/internal/family-commerce-authority` (S2S por conta, Gateway só
    `funnel`): `buyer_family` (manage_billing; principal primeiro, ambiguidade = null),
    `select_profiles` (manage_family) e `admitted_profiles` (ready + custódia familiar). Atende as
    portas `buyerFamily`/`canSelectProfiles` da P1-05 e o número de admitidos da `coverage`; a
    cobertura de licenças continua com P1-03/P1-05. O adaptador do Funnel não foi ligado aqui.
  - D3 `/auth/internal/legacy-family-bridge` (S2S direto do Members, sem Gateway): custódia,
    família, principal, dono histórico e último backfill por perfil, na ordem pedida.
  - D1: sem produtor novo. O ator adulto já é atestado por `guardian-authorization` (ação sobre
    um perfil) e `family-authority` (ação sobre a família); consumidores devem usar um dos dois.
  - `211eecc5` (A5): autoridade da equipe composta nos direitos de acesso do Members.
  - A6, primeiro trecho (remoção adulta V2): rotas internas Auth
    `/auth/internal/adult-removal-operations/{confirm,read}` sobre o repositório já preparado
    (fora do Gateway; só a cerca da conta como efeito). Serviço de encerramento dos vínculos Auth
    sem rota HTTP (só o worker do Auth chama). Contrato Core `account-removal/peer`. Par Members
    `/members/internal/adult-removal/peer` (token `INTERNAL_API_TOKEN`, sem variável nova) com a
    regra `members-adult-namespace-v1`: apaga só tabelas exclusivas de adulto, linhas
    `audience='adult'` da conta, fatos de aulas de cursos adultos e sujeitos `adult_account`;
    CONTA (não apaga) criações, Pensa, conversas e o que tem arquivo no armazenamento.
    **Migration Members `0202_talented_loners` (só a tabela de recibos) assumida por esta frente.**
    O par lê o propósito no Auth antes da transação; enquanto o produtor do propósito não estiver
    implantado, a rota responde 503 (falha fechada).
  - A6, par Hub: `/hub/internal/adult-removal/peer` (token `INTERNAL_API_TOKEN` do Hub) com a regra
    `hub-adult-namespace-v1`: apaga reações, leitura, silenciamentos e pedidos de revisão da conta
    só em espaços ADULTOS; conta (não apaga) tópicos/comentários publicados e `moderation_seen`.
    **Migration Hub `0030_outstanding_ender_wiggin` (só a tabela de recibos) assumida por esta frente.**
    A rota só existe com `AUTH_BASE_URL` e `AUTH_INTERNAL_TOKEN` no Hub (opcionais, ainda NÃO
    criados no Railway nem em `.railway/variables.ts`: a coordenação cria no painel primeiro).
  - A6, finalização e worker no Auth: `DrizzleAdultRemovalFinalizationRepository` só apaga o login
    adulto (e as credenciais dele) com a operação confirmada, o encerramento dos vínculos gravado e
    um recibo íntegro de cada par (Members e Hub, hash recalculado). Perfis não têm FK para
    `users`: a criança fica, a família vai a `recovery_pending` sem principal e B mantém guarda e
    estudo. **Migration Auth `0048_magenta_jane_foster` (só a tabela de finalizações) assumida.**
    O worker (`AdultRemovalWorker`, 60 s) só sobe com `HUB_BASE_URL`, `HUB_INTERNAL_TOKEN` e
    `MEMBERS_INTERNAL_TOKEN` no Auth; `HUB_*` são opcionais novos, ainda não criados no Railway.
    Par fora do ar deixa a operação pendente (nunca finaliza sem os dois recibos).
  - A6, painel: rotas Auth `/auth/admin/adult-removal/{preflight,cases,cases/:id,cases/:id/cancel,
    operations,operations/:id}` (ator = `x-auth-user-id` + sessão regular injetada pelo Gateway;
    corpos estritos) e as seis rotas do Gateway só para superadmin, escritas auditadas. No Admin,
    a exclusão comum que recebe `ACCOUNT_REMOVAL_REQUIRED` abre o diálogo da remoção V2 (análise,
    motivo, confirmação e acompanhamento); o BFF tira a conta do caminho, nunca do corpo.
  - **Roteiro do staging para a coordenação (A6):** (1) confirmar o SHA implantado do Auth, do
    Members, do Hub e do Gateway e as migrations Auth `0048`, Members `0202` e Hub `0030`; (2) criar
    no painel do Railway `AUTH_BASE_URL`/`AUTH_INTERNAL_TOKEN` no Hub e `HUB_BASE_URL`/
    `HUB_INTERNAL_TOKEN` no Auth (o token do Hub = `INTERNAL_API_TOKEN` do Hub) e só então incluí-las
    em `.railway/variables.ts`; (3) com uma conta de teste A (principal) e B (responsável convidado)
    de uma criança, remover A pelo Admin e conferir: criança e estudo com B, família em
    `recovery_pending`, recibos nas três tabelas e o login de A apagado; (4) apagar os dados de
    teste conforme a regra de limpeza de QA do Admin.
  - **Correção urgente (A7, antes do deploy da `staging` atual):** o roteador do Elysia monta a
    árvore no primeiro pedido e falha quando o mesmo trecho tem nomes de parâmetro diferentes no
    MESMO método. As rotas de admissão da A3 (`/auth/profiles/:profileId/admission`, GET e POST)
    conviviam com `/auth/profiles/:id/...`: com o Auth da `staging` composto, TODO pedido falharia
    na montagem. As rotas passaram a usar `:id` (as URLs não mudam; o Gateway não muda). O teste
    `tests/unit/route-param-names.test.ts` varre os caminhos e falha nessa divergência (RED com a
    versão anterior, GREEN agora). Nada disso foi implantado: os serviços seguem em `d560c24`.
  - A7, Auth: `parentConsentsRoutes` (`GET /auth/profiles/:id/consents/review`, `POST
    /auth/profiles/:id/consents`) e `parentProfileDetailsRoutes` (`GET|PATCH
    /auth/parents/profiles/:id/details`) montados no bloco da família, com DI real
    (`ParentProfileDetailsService` sobre `DrizzleProfileAdministrationRepository`). O teste HTTP do
    painel da remoção V2 ganhou o serviço de recuperação que a coordenação passou a exigir.
  - A7, Gateway e Kids (02/12): rotas de consentimento e cadastro no `family-identity-routes.ts`
    (`9f4631364`); autorizações por finalidade na aba Limites (`1f9f31c65`); cadastro canônico na
    aba Perfil, com 404 mantendo o PATCH antigo e conflito relendo (`40e15806a`, `a9e2fe538`).
    Sem migration nova.
  - A7, corte (`8e750f2a9`): [roteiro do backfill em staging](roteiro-backfill-familias-staging.md)
    e `bun run --cwd packages/members db:journal-preflight --environment <alvo>` (somente leitura;
    código 2 = migration seria pulada ou hash desconhecido). Ficou em `packages/members/scripts/`,
    não em `scripts/ops/`, para usar o journal e o `postgres` do pacote. A coordenação roda os dois.
  - Pendências abertas da A7: regularização etária de perfis antigos sem produtor parental (só
    revisão da equipe e orientação da admissão), arquivamento canônico, seleção para responsáveis
    secundários e a troca de `voiceInputEnabled` pelo consentimento (decisão de corte).
  - **A8, migration Auth `0050_consent_support_withdrawal` assumida (02/12).** Gerada por
    `db:generate` depois de conferir o journal da `staging` (termina em `0049` regenerada pela
    coordenação em `56aff7932`). Só acrescenta a coluna nullable `support_actor_user_id` em
    `profile_consent_decisions` e o CHECK `support_actor_user_id IS NULL OR decision IN ('deny',
    'withdraw')`; sem índice, sem backfill. A P1-05 não toca no Auth; o próximo número Auth livre é
    `0051`.
  - **A8, mudança de regra que pede o aceite da coordenação (cenário 5).** Decisão da usuária:
    o suporte pode **recusar ou retirar** uma autorização, nunca concedê-la. Antes, o Auth recusava
    qualquer `x-auth-impersonator-id` nas rotas de consentimento. Agora, com impersonação **sem**
    contexto Kids, perfil, desktop ou SID parental, o `GET .../consents/review` responde com
    `canAllow: false` e `reauthenticationRequired: true` (autorizar exige o login recente do próprio
    responsável), e o `POST` aceita só `deny`/`withdraw` (`allow` → 403
    `CONSENT_SUPPORT_ALLOW_FORBIDDEN`). O repositório confere a família de impersonação viva, em
    escrita, do par alvo/operador, com operador ativo `superadmin|admin`; a decisão fica com o
    `userId` do responsável (a FK da autoridade é dele) e o ator real em `support_actor_user_id`,
    também no `impersonatorId` da auditoria. O BFF do member-shell e a UI Kids continuam recusando
    o suporte: expor isso no produto é decisão da coordenação.
  - **A8, prova de aceite (02/12).** `packages/auth/tests/proposta/p1-02.test.ts` e o suporte
    `tests/proposta/support/p102-stack.ts` (Auth), mais dois arquivos novos só de teste em pacotes de
    outras frentes: `packages/members/tests/support/serve-members-for-p102.ts` e
    `packages/hub/tests/support/serve-hub-for-p102.ts` (sobem o `createApplication` real em processo
    próprio, sem tocar `src/`). Sem migration nova (próximo Auth livre continua `0051`). CI: o
    arquivo entra nos passos SQL do Auth de `ci.yml` e `familias-escolas-sql.yml`, com
    `P102_TEST_DATABASE_URL` no servidor 15439 e `P102_TEST_REQUIRED=1`. Local: 1/18, dois
    controles negativos reprovando. Execução remota, staging e aceite seguem com a coordenação.
  - **A1+A2 etapa 1, migration Members `0204` assumida (02/12).** O journal da `staging` termina em
    `0203_medical_goliath` (P1-09). A `0204_naive_sphinx` cria só as quatro tabelas novas da classificação
    qualificada dos fatos de aula antigos (`learning_history_plans`, `_items`, `_decisions`,
    `_heads`), gerada por `db:generate`. Arquivos assumidos: Members `schema.ts` (tabelas no fim),
    `server.ts` e `composition-root.ts` (uma montagem `learning-history.composition.ts`), Gateway
    (entradas admin novas) e Admin (BFF e página novos). Nenhuma rota de aluno muda nesta etapa.

### Registro da frente P1-03 (sessão da P1-04, 01/12/2026)

Assumida pela sessão que concluiu a P1-04, no checkout `D:/sz-p104-20261201`. A
sessão da P1-02 não é alcançável por mensagem; a coordenação é feita aqui.

- Migration Members `0198_orange_joshua_kane` (commit `a964ba5c7`), gerada pelo
  drizzle-kit sobre a staging com 0197 como última. Só tabelas novas
  (`access_source_endings`, `access_work_starts`, `access_work_continuity`,
  `access_manual_sources`, `access_shadow_observations`) e um índice em
  `access_decision_audit`. Nenhuma tabela existente muda; o gate de reconciliação
  do journal continua valendo. Migration local inédita da P1-02 deve ser gerada
  de novo sobre a staging (drop oficial e `db:generate`).
- Sem mudança no Auth nem migration do Auth. Identidade só pelas portas já
  publicadas (`access-identity`, `learner-storage` com `verifiedActor`,
  `guardian-authorization`), conferidas como implantadas na staging.
- Members: DI em módulo próprio (`access-rights.composition.ts`) e poucas linhas no
  `composition-root.ts` (antes do `createServer`, no `start/stop` e na dep do jogo),
  longe das regiões da P1-02. `learning.routes.ts`, `platform-action.service.ts`,
  avatar/quarto e o bloco de rotas familiares do `gateway.config.ts` não são tocados.
- `access_grant_sources`/`profile_allocations` continuam compartilhadas com a
  reserva de capacidade: a P1-03 não muda suas colunas; a revogação passa a gravar
  o primeiro encerramento (`access_source_endings`) na mesma transação.
- Contratos da P1-02 de que o aceite integrado depende: D1 ator adulto atestado
  pelo Auth; D2 autoridade familiar (`manage_family`) para escolher perfis cobertos;
  D3 leitura perfil → família durável → conta dona antiga para migrar direitos
  antigos; D4 admissão `ready` dos perfis novos. Detalhe em `direitos-acesso.md`.

Decisão da direção em 01/12/2026: outra sessão pode executar a P1-04 enquanto a
sessão atual continua a P1-02. Cada frente conclui a própria etapa, revisa e
corrige os achados antes de assumir outra. Continua obrigatório o full review
integrado ao final. Paralelismo não altera critérios de aceite ou libera venda.

## Integração em 01/12/2026

Os commits P1-04 `3c15ddc2d` e `f0b43a29c` foram incorporados por fast-forward
pela sessão P1-02, sem conflito com seu trabalho local. O CI de tipos do commit
integrado `85d530e82` (run `46609368261`) identificou pendências da P1-04 no
Catalog: `tests/family-pricing-schedules.test.ts:229` recebe `number | undefined`;
`tests/proposta/p1-04.test.ts:145,180,184,185` usa respostas `unknown` sem validar
os respectivos contratos. A frente P1-04 deve corrigir e qualificar esses testes;
esta sessão não alterou os arquivos comerciais. O mesmo CI apontou três IDs de
fixture possivelmente ausentes no teste de inbox Members, tratados na P1-02.
Esses registros não constituem aceite ou fechamento de nenhuma das etapas.

Após integrar as correções P1-04 `474f9431f` e publicar o componente parental
`bea5ad62b`, os grupos de tipos aprendizagem, identidade/comunidade e financeiro
passaram no run `46612746818`; interfaces ainda em andamento na consulta. Isso
qualifica a correção dos erros citados nesses três grupos, sem presumir o aceite
integral da P1-04. A publicação Morada `1ecf3ae13` foi incorporada sem conflito;
esta frente não alterou sua implementação.

| Frente | Escopo autorizado | Limite |
|---|---|---|
| Sessão atual | P1-02: família durável, responsáveis, admissão e separação entre aprendiz, origem e autorizador | Integração completa dos consumidores e remoção preservando o perfil; P1-02 permanece aberta. |
| Outra sessão | P1-04: preço versionado, catálogo e cotações | Aproveitar código parcial; concluir o contrato Catalog/Core, persistência, APIs, provas e review previstos no plano. Sem iniciar checkout ou cobrança. |
| Próxima etapa da outra sessão | P1-03: direitos positivos, contexto e recursos nativos | Implementação/review completos; integração e aceite dependem da P1-02. Coordenar contratos e arquivos compartilhados; sem permissões ou fontes fictícias. |

## Trabalho separado e integração

Entrega aditiva inicial P1-03 a964ba5c7 foi revisada independentemente: cinco
tabelas novas, índice de access_decision_audit, journal0198 bem encadeado e sem
serviço novo ativado. Dois CHECKs têm escape SQL NULL (work sem kind e revogação
sem motivo), registrados em reviews-036 e pendentes de correção por avanço e
prova SQL. A tabela de auditoria vem da0181 e não está em origin/main; não houve
evidência para classificar o índice como intervenção em tabela produtiva ativa.
Verificar condição operacional da staging antes da aplicação. Integração aditiva
não fecha P1-03. Não editar0198 publicada nem gerar journal concorrente enquanto
a frente proprietária continua; a revisão final cobrará as correções.

- Usar um checkout/worktree próprio. A sessão P1-02 trabalha em
  `C:/Users/tocha/projects/sistema-zero-fase1-20261129`; não alterar seus arquivos,
  índice, HEAD ou trabalho local. Os checkouts original e de revisão também
  não devem ser usados para descartar ou sobrescrever trabalho preservado.
- A base da execução é a staging atualizada. O plano compara a proposta com a
  main congelada, mas o levantamento já identifica o que existe na staging.
  Ler plano, proposta, levantamento e evidências da P1-04 antes de implementar.
- A P1-04 é dona do Catalog e dos contratos comerciais específicos em
  `core/family-commerce`. Mudanças em contratos de identidade, autorização,
  aprendizagem, configuração do Gateway ou composição do Members exigem
  coordenação com a P1-02; não alterar esses arquivos para fabricar dependências.
- Registrar migrations somente pelo gerador oficial do serviço dono. Não
  sobrescrever journal/snapshot com versões antigas nem alterar migration
  publicada. Alteração necessária em outro serviço precisa de coordenação.
- A P1-04 ainda não publica ofertas reais, aceita hipóteses financeiras pela
  direção nem executa cobrança/seed comercial em produção. Modela preços e
  condições explícitos conforme a proposta; registra aceites pendentes.
- Antes de integrar na staging, atualizar referências, conferir se a outra
  frente publicou mudanças e integrar sem perder trabalho. Publicar somente o
  delta revisado, sem force-push ou inclusão de arquivos da outra sessão.
- Cada frente registra seus testes, commits e limitações. Nos arquivos comuns
  de acompanhamento, preservar as evidências da outra frente e atualizar apenas
  sua etapa. Nenhum estado `completed` por preparação interna isolada.

O plano completo permanece em
`docs/superpowers/plans/2026-11-29-fase-1-familias.md`; o controle dos aceites,
em `execucao.json`. A P1-03 continua dependente da P1-02. A P1-10 continua
dependente da P1-03. Preparação editorial da P1-19 pode ser feita à parte, mas
não constitui autorização para nova frente de implementação ou publicação.


## Apoio comércio — denúncia Hub no canal protegido (03/12/2026)

Unidade local entregue para revisão, sem publicação pelo apoio: plano
`docs/superpowers/plans/2026-12-03-denuncia-hub-canal-protegido-p1-14.md`.
Helpdesk0022 foi gerada oficialmente; novo intake com namespace, evidência e afastamento
inicial atômicos, recibo infantil e nenhum writer produtivo de denúncia comum no Hub.
Gateway/BFF/UI encaminham o relato protegido e preservam intenção no retry. Telemetria
explícita elimina identidade/conteúdo dos logs e da auditoria comum; quotas administrativas
mantêm os buckets anteriores, com validação de grupo no boot. O operador de outras
mutações administrativas continua no trace anterior.

Provas locais dirigidas: 4DB3/56; Helpdesk18/123; Gateway160/1369; BFF5/22; Kids9/39;
fonte HTTP3/16. Manifesto `.tmp/protected-hub-intake-manifest.json`. Sem SQL ativo ao
encerrar. Nenhum commit/push/typecheck/build/global local. Não é aceite da P1-14 ou corte:
histórico `hub.reports`, gates remotos e review final continuam da coordenação. Os vinte
fixtures institucionais que falham antes da denúncia permanecem reportados separadamente.

## Coordenação — revisão integral do Admin (04/12/2026)

A direção solicitou revisar e corrigir a entrega dos Lotes 0–16 e integrar na staging local
e remota. A execução desta revisão usa `C:/Users/tocha/projects/sistema-zero-fase1-20261129`,
branch `staging`. A worktree da entrega, `D:/sz-admin-20261203`, e os outros checkouts foram
preservados. Esta revisão não encerra etapas pendentes do Família nem altera main/produção.

A base foi atualizada sucessivamente para `203d3ef07`, `348d7de2b` e `634ee7ea7`, preservando
as correções locais. O último avanço contém Família 1.6 no BFF e não tinha arquivos em comum
com o delta da revisão. Detalhes e provas: `../admin-melhoria/revisao-2026-12-04.md`.

Reservas internas desta revisão:

- Coordenação: integração, Caixa sem cache de autorização, filtros exatos de cobranças e
  chamados da família, remoção da API editorial obsoleta e aceite dos conjuntos revisados.
- Identidade: fonte factual Auth de operação da equipe, Gateway privado e roteamento de
  donos protegidos conforme papel atual e afastamentos do caso. Sem nova migration Auth.
- Comércio: procedência dos sinais semanais, populações e privacidade dos indicadores,
  capacidade histórica e horas pessoais do professor cadastrado, sem ampliar TEAM_ROLES.
- Aprendizagem: qualificação e publicação na mesma transação, fatos nativos na Saúde do curso
  e paginação da triagem de perguntas.

Helpdesk 0027 (`cool_random`, tabela de capacidade semanal) e 0028
(`team_week_capacity_guards`, custom oficial) estão reservadas para esta revisão, geradas
pelo CLI após conferir o journal até 0026. Não alterar migrations publicadas nem reconstruir
semanas antigas a partir da equipe atual. As outras frentes devem pedir o ordinal seguinte
e preservar esses snapshots/journal. As provas locais SQL são seriais e usam bancos por GUID.

As três unidades de apoio foram entregues e congeladas para a coordenação. A coordenação
revisou os deltas e fez os ajustes adicionais R13, R16 e R17; o relatório registra 17 grupos
de achados. Os arquivos foram formatados e os testes focais, inclusive read only real de
Saúde/Trilhas, passaram. Publicação e aceite remoto ficam a cargo da coordenação; nenhum apoio
publicou este delta. Provas focais não equivalem a aceite geral: conferir tipos, interfaces,
SQL e CI do commit composto no GitHub Actions antes de declarar aceite da integração.

### Orientação adicional da direção — Jornada compartilhada (04/12/2026)

Uma única autoria da Jornada do Criador atende Kids, Família (adultos responsáveis) e Escola
(formação dos professores). Curso, aula, vídeo e demais materiais são os mesmos registros;
progresso e autorização são individuais. Cursos fora da Jornada são específicos do público
do aplicativo. O Admin precisa tornar essa distinção explícita e publicar a Jornada uma vez.

A coordenação está levantando configuração, catálogo e autorização atuais antes de alterar
essa fronteira. Não criar três cópias, sincronizar uploads ou conceder acesso com tag enviada
pelo navegador. Os 17 grupos de correções Admin podem ser integrados enquanto esse levantamento
é concluído; sua publicação não declara a Jornada compartilhada implementada. Reservas de
análise, sem edição adicional: aprendizagem (fonte/leitores), identidade (sujeitos/acesso) e
comércio (autoria/Admin/distribuição). O desenho deve preservar o trabalho da frente Família.

Levantamento concluído, sem editar o runtime da Jornada:
`docs/implantacao/admin-melhoria/jornada-compartilhada.md`. Confirmados seed duplicado,
currículos independentes, autorização/leitores acoplados a audience e chaves sem namespace
completo. A correção exige uma fonte curricular única, distribuição explícita, licença atual
e persistência por sujeito qualificado. O papel Professor de autoria não concede licença escolar.
Coordenar esse corte com a frente Família antes de ativar compartilhamento; nenhuma liberação
por tag, cópia de curso ou inferência do aluno pelo pagador. Progresso da mesma pessoa deve
ser preservado entre aplicativos autorizados; identidade infantil permanece separada.

### Qualificação remota da revisão Admin

O primeiro envio da coordenação é `cf19cb6e0`, seguido de correções tipadas de fixtures em
`fa2ff6644` e `7575b8c80`. Os quatro grupos antecipados de tipos e o browser passaram em 7575;
o CI geral encontrou ainda a fronteira ORM no probe Auth/Helpdesk, tratada por um helper
pertencente ao Auth, sem alteração de dependência/produção. Helpdesk passa a integrar também
o retorno antecipado de tipos.

SQL completo exigiu alinhar dois harnesses Members: observação histórica 190 com projeção
compatível e setup de readiness com bytes oficiais da 0235. REDs reais foram reproduzidos e
os focais passaram. A geração do caderno foi alinhada ao SVG canônico compartilhado, corrigindo
o caminho removido encontrado pelo CI predecessor. O teste Phaser touch que falhou no primeiro
CI foi preservado. Não declarar aceite global até a nova composição passar integralmente.

### Repasse autorizado — Jornada única (04/12/2026)

A direção decidiu passar a implementação da Jornada compartilhada para outra sessão externa.
O nome e a worktree dessa sessão ainda não foram informados. A execução fica reservada a ela;
a coordenação não iniciou essa implementação e continua na revisão e qualificação do Admin.

- Fonte do repasse: `docs/implantacao/admin-melhoria/jornada-compartilhada.md`, disponível na
  staging remota desde `fa2ff6644`, com o ajuste de autorização vigente em `d981911ff`.
- Partir da `origin/staging` atualizada, preservando os deltas das frentes Família e Admin.
  Inventariar os arquivos e registrar a reserva e os próximos ordinais de migrations antes de
  alterar as fronteiras compartilhadas. Não reutilizar nem editar migrations publicadas.
- Implementar autoria e fonte curricular únicas, distribuição por aplicativo, persistência
  qualificada por sujeito e os leitores/gravadores/efeitos associados. Não limitar a entrega
  ao seletor do Admin, à cópia de cursos ou à sincronização de uploads.
- Integrar Kids e Família e preparar o contrato do futuro Escola sem inventar licença escolar
  nem declarar o aplicativo Escola entregue. Cursos exclusivos continuam fora dos outros apps.
  Preservar a autorização vigente, inclusive V1+sombra até seu corte comercial qualificado.
- Entregar SHAs, migrations, conversão histórica, provas com serviços reais, limites e guia de
  operação. Os critérios de aceite do documento são obrigatórios; dublês não provam integração.
- A coordenação revisará a entrega, fará os ajustes necessários e cuidará da integração final
  na staging. Nenhum aceite da Jornada decorre da publicação da revisão Admin.

### Complemento do repasse — compradores adultos de avulsos (04/12/2026)

A direção reafirmou a substituição da comunidade adulta pelo app Família e esclareceu que
**não há assinantes da comunidade adulta em produção: somente cursos avulsos**. A coorte real,
as ofertas e seus prazos devem ser inventariados; não fixar a estimativa antiga de quatro
pessoas ou trinta dias. Nenhuma conta, assinatura ou cobrança é criada pela transição.

Requisitos, divisão e aceite estão em
`docs/implantacao/admin-melhoria/transicao-comunidade-adulta.md`, vinculados também à Jornada
única e às decisões preservadas da proposta. A sessão da Jornada deve conservar equivalências,
direitos e fatos individuais; a frente Família cuida da entrada, navegação e endereços.
A coordenação revisa e integra o conjunto. O corte exige continuidade dos avulsos no Família,
sem filho nem assinatura obrigatórios, preservando prazos reais e arquivos. Não confundir a
retirada do aplicativo antigo com os fluxos de exclusão de conta chamados `remocao-adulta`.

Nenhum inventário de cliente, envio de mensagem, alteração de DNS ou migração em produção foi
feito neste registro. A estrutura antiga só pode ser retirada depois do aceite do novo percurso.

Na atualização desta nota, a staging local incorporou por fast-forward `b32ab9432`, com a
entrega externa Família 1.7 de passagem do aparelho à criança. O novo fetch solicitado pela
direção confirmou o mesmo SHA remoto; a qualificação de `57639e785` não cobre esse novo delta.

## 04/12 — Reserva: Jornada única + Sistema Zero Escola (sessão externa)

A direção passou a esta sessão a implementação da Jornada única (repasse acima, `3b747c3fc`,
`d981911ff`, `107d810c0`) e, em seguida, o Sistema Zero Escola do canvas de 04/12/2026 (gestão,
professores, Kids e Família com escola). Documento da frente:
[escola](../escola/README.md). Worktree `D:/sz-escola-20261204`, destacada da `origin/staging`
`107d810c0`. A Jornada vem antes; a coordenação revisa e faz a integração final dela.

Arquivos comuns que esta frente toca (inventário antes de alterar fronteiras):

- **Members:**
  - aprendizagem: autorização de curso e aula, contexto de aula, leitores de progresso, seção,
    certificado e avaliação, fatos de aula e entregas;
  - acesso: `CheckAccessService`, guarda V1, sombra;
  - gamificação e namespace de recompensa;
  - Jornada: seed, políticas Kids e adulto, preparação e revisões;
  - cópia de curso (`course-sync`), equivalências, distribuição de cursos;
  - rotas internas novas para vagas escolares;
  - `lesson_curriculum_refs` (BNCC).
- **Core:** `journey` (currículo único, `courseState` por destino), `course`, `access-rights`,
  `security/kids-session` (variante `school`), `institutions` (só escola), subpath novo
  `school-pricing`.
- **Auth:** claim `app` (kids, familia, escola), perfil com guarda `institutional_provisional`,
  bilhete, tablet e crachá da escola.
- **Gateway:** arquivos de rota novos importados numa linha; cabeçalho `x-auth-app` vindo do
  claim; ramo da sessão `school` na política do Kids; rotas do aluno da escola.
- **Institutions:** retirada de clínica, parceira, código, cortesia e plano combinado; turma,
  ano letivo, contrato, cobranças, importação, recados e aula em sala.
- **Apps:** member-shell (login com app, Zappy pela regra da escola), Kids (Jornada canônica,
  tablet da escola, Para fazer), Família (Jornada do adulto canônica, bilhete, aba Escola),
  Admin (um editor da Jornada, origem do curso, Escolas) e o app novo `packages/escola`.

Ordinais assumidos, conferidos de novo antes de cada geração: **Members 0239+, Auth 0054+,
Institutions 0014+**; Hub 0033+ e Catalog 0020+ só se precisar. Nenhuma migration publicada é
editada. Se outra frente publicar antes no mesmo número, esta frente gera o seguinte pelo CLI.

Divisão com a frente Família na transição da comunidade adulta: esta sessão entrega a
correspondência curricular, as equivalências e a conversão qualificada dos fatos e direitos;
entrada sem filho, telas, endereços e DNS, comunicação e retirada do app antigo continuam com a
frente Família. Arquivos de Minha família e da Conta são combinados aqui antes de cada lote que
os toca. Sem produção, cobrança, mensagem real ou consulta a dado de cliente.

### Conferência da coordenação — passagem ao Kids (04/12/2026)

A coordenação verifica a entrega Família 1.7 incorporada em `b32ab9432`. Reserva limitada:
`member-shell/src/routes/study-access.ts`, sua prova `tests/kids-study-bff.test.ts`,
`community-kids/src/components/kids/student-entry.tsx` e `community-kids/tests/study-entry.test.tsx`.
A sessão parental antiga do próprio Kids permanecia aberta na tela da criança depois de o
Família encerrar sua sessão regular; a revogação do Kids só ocorria em `studyEnter`.

Três REDs reproduziram cookie parental preservado e resposta 200 inclusive quando o Auth
recusava logout ou ficava indisponível. `studyPrepare` passou a conferir a sessão e encerrar
somente a parental local, com confirmação antes de preparar a entrada. Preserva aparelho,
sessão infantil e outros dispositivos; a UI avisa as outras abas do Kids após confirmação.
A regressão de `studyEnter` conserva o caso de um novo login parental entre preparar e entrar.
A prova BFF dirigida passou com 23 testes/119 verificações. Fonte Auth foi dublê controlado;
isso não é aceite publicado nem comprovação da integração real entre os dois aplicativos.
A UI passou em 13/45; rota Família em 9/34 e botão em 4/15. Duas regressões existentes do
logout Auth passaram no PostgreSQL real (2/5), em banco por GUID já removido. Qualificam a
primitiva de revogação; não são uma prova composta de login humano ou BFF ligado ao SQL.

Nova atualização incorporada por fast-forward `5839b972d`: boas-vindas Família 1.8a, curso para
pais e reserva da frente Jornada/Escola. Foi preservada; somente o arquivo de coordenação
coincidia com a nota local, reaplicada depois do avanço. Esta correção não implementa a Jornada
única nem altera login, currículo, licenças, ordinais ou os módulos reservados à frente Escola.

### Conferência da coordenação — boas-vindas e troca de conta (04/12/2026)

A coordenação assumiu o ajuste da entrega Família 1.8a: `familia/src/server/welcome.ts`,
`app/boas-vindas/{page,welcome-client}.tsx` e suas provas `tests/welcome*`/fixture. Dois REDs
demonstraram que uma aba antiga podia escrever seu nome na conta de quem entrou depois.
O formulário passa a conta original em `x-sz-viewer`, e o BFF recusa 409 antes das duas escritas
se a conta atual for outra ou a prova faltar. Regra alinhada à edição de perfil adulto existente.

O arquivo BFF passou completo (8 testes/39 verificações). A prova de navegador verifica o
cabeçalho da tela real no GitHub, com transporte controlado; não declarar integração Auth real
por esses testes. Não altera Auth, identidade escolar, currículo nem as reservas da Jornada.

### Qualificação da coordenação — relógio das fixtures de conversa (04/12/2026)

O SQL Members de `5839b972d` (job `144988259420`) reprovou em Saúde por uma janela de autoridade
de 2001 ms. A fixture chamava o relógio duas vezes. A coordenação reproduziu o RED no PostgreSQL
com avanço de 1 ms por leitura; passou a derivar ambas as datas de um instante, preservando o
limite de dois segundos e a validação de expiração. Ajuste limitado a
`members/tests/support/conversation-{cutover,erasure}-fixture.ts` e ao setup de
`members/tests/db/course-health.test.ts`. Não altera código de produção nem migrations.

Saúde anterior 1/4, Saúde nativa 1/15, ativação de fonte 6/20 e exclusão de conversas 6/83:
14 testes SQL/122 verificações, seriais, com bancos por GUID removidos. Guard de produção e
provas de expiração/concorrência mantidos. Atualização externa `8523145fa` incorporada por FF,
sem interseção com o ajuste; J1 e as novas capas dos cursos continuam sendo entregas externas.
Esse resultado não é aceite da Jornada/Escola nem substitui o CI global do commit composto.

### Qualificação da coordenação — tema gerado do Família (04/12/2026)

O CI `47319427270` de `2aa2c25fd` teve 16 jobs auxiliares verdes e falhou no principal
(`144999303474`): `ui/tests/lesson-theme.test.ts:85` encontrou CSS gerado desatualizado.
Aliases de nível e regras de impressão do cartão estavam na fonte desde a área dos pais,
mas faltavam na saída compilada. RED local reproduzido; a coordenação regenerou somente
`familia/src/app/globals.generated.css` pelo script oficial, sem editar a fonte, o gerador ou
o teste. O arquivo de regressão passou com 8 testes/30 verificações.

Melhoria de retorno antecipado em `.github/workflows/familias-escolas-ui.yml`: o mesmo
`lesson-theme.mjs ... --check` roda após instalar dependências, antes das provas Chromium.
Mantidos os gates globais e de igualdade. `78605edd1` teve SQL 9/9 e tipos 5/5 verdes;
o CI completo da composição ainda precisa passar. Novos avanços de conteúdo foram
incorporados até `ad94615a6`, sem interseção com esse ajuste.

### Qualificação da coordenação — alcance dos testes por aplicativo (04/12/2026)

O CI de `6d9de2c18` passou tipos, interfaces, 16 auxiliares e baterias de pacotes/Estúdio,
mas reprovou no antigo alcance Kids: quatro críticos parentais migraram para o Família.
O RED local foi reproduzido. A implementação única agora fica em
`scripts/ci/report-test-reachability.ts`, com registros de Kids e Família; resolve `@/` pelo
aplicativo de origem do arquivo e mantém os 25 críticos (21 Kids, quatro Família).
Os relatórios reais passaram, sem tratar esse grafo estático como cobertura de linhas.

O arquivo `scripts/ci/report-test-reachability.test.ts` verifica os limites entre aplicativos,
um crítico ausente e resolução de módulos com ponto/índice. Gate global mantido e antecipado
também no workflow de interfaces. Scripts dos dois pacotes apontam para a implementação única;
o script antigo saiu, sem cópia ou wrapper permanente. Não há alteração de recurso de produto,
licença, migração ou código reservado da Jornada. Integrações externas foram preservadas até
`fc4ef816b`, cujo merge de main manteve a árvore anterior de staging. Produção não foi alterada
por esta frente.

### Qualificação da coordenação — carregadores 3D e perfil da imagem (04/12/2026)

O CI `47336031583` de `55825710e` aprovou os 16 auxiliares, tipos e interfaces e falhou
no `check:scene3d-runtime`. O RED local confirmou os dois SDKs gerados desatualizados.
A coordenação regenerou apenas os artefatos pelos scripts oficiais com Bun 1.3.11:
`studio/src/three/scene3d{,Pro}Runtime.generated.ts`, o contrato
`studio-runtime/runtime/scene3d-pro.generated.mjs` que incorpora o SDK Pro e seu
`validation-profile.json`. Fontes e geradores preservados, assim como projetos e inventários.

Passaram os `--check` de Molda, SDKs, perfil, Phaser, adaptadores regionais, declarações,
inventário dos motores e factory portátil. Exportação, materialização Pro e contrato do
verificador: 9 testes/49 verificações. O CI antecipa Molda/SDK/perfil no grupo 0 de tipos,
antes de compilar, sem remover as provas globais. O fingerprint alterado aciona a qualificação
Linux da imagem; ainda é necessário acompanhar esse workflow. Não houve build Docker local,
implantação manual, alteração de produção nem aceite da frente Jornada. Avanços externos
incorporados até `622df1791`, incluindo a expansão J2, ainda sujeitos à revisão integrada.

### Qualificação da coordenação — fixtures Python após expansão J2 (04/12/2026)

Fast-forward incorporado até `7993937af`, com as correções externas de tipos do Members.
A coordenação assumiu somente os dois fixtures compartilhados que o CI `47342112538`,
grupo 3/job `145073130195`, recusou por ausência de `StudioLessonOwner.subjectKind`:
`member-shell/tests/fixtures/zappy-python.ts` e `tests/studio-python-publish.test.ts`.
O primeiro deriva o tipo da sessão simulada efetiva. O segundo declara o ator pelo contrato
do serviço com `satisfies` e cria perfil na sessão apenas quando esse ator é infantil.
Não alterar a obrigatoriedade do campo nem o runtime reservado da Jornada.

As baterias completas de assistência e publicação Python passaram, respectivamente
13/135 e 94/672: 107 testes/807 verificações. Biome limpo. Tipos e aceite integrado continuam
dependentes do CI da composição. O workflow de imagem C06 `47342112433` terminou verde,
com recibo final, contratos, cenas regionais e Python/Three reais sem rede. Não foi feita
implantação manual do Worker nem alteração em produção.

### Qualificação da coordenação — quatro fixtures restantes de aprendizagem (04/12/2026)

A tipagem dedicada `47344454711` de `f6804f3dc`, job `145080401033`, encontrou quatro
pontos de teste. A coordenação assumiu `members/tests/fakes/{live-workspace-in-memory,
native-learning-lesson-assets}.ts`, `tests/integration/profiles-overview.test.ts` e
`tests/unit/parent-report.test.ts`, sem mudar o runtime reservado da Jornada ou seus ports.
O helper de workspace passa apenas os campos aceitos. O leitor nativo recebe o tipo do
contexto de armazenamento, com contrato `StudioLessonOwner` explícito; os dois fatos de
teste declaram os tipos correspondentes.

Cinco arquivos completos passaram, seriais: relatório parental 9/33, perfis 3/12, ao vivo
8/66, continuidade Pinta 4/26 e entregas Estúdio 9/47; total 33 testes/184 verificações.
Biome limpo. São provas com o harness simulado, não integração SQL/Auth real. O SQL
`47343850756` de `7993937af` passou 9/9; o delta posterior até `f6804f3dc` foi limitado
a fixtures member-shell e documentação. Interfaces `47344454706` de `f6804f3dc` verdes.
O aceite final exige os tipos e CI da composição corrigida.

Antes de publicar estes ajustes, novo fast-forward incorporou `c3c994fca`, incluindo o
pacote familiar v2 e suas regras de catálogo/proporcionalidade. Não houve interseção com os
quatro fixtures corrigidos. Os 33 testes/184 verificações foram repetidos depois do avanço,
e os checks oficiais de SDK 3D e perfil continuaram verdes, com os mesmos hashes qualificados.
A incorporação preserva a entrega externa; não é aceite integral do novo pacote comercial.

O primeiro push foi recusado porque `feb791297` acabara de publicar as mesmas quatro correções.
Feita a comparação, a coordenação preservou ambos os commits em merge normal: consulta ao vivo
com os dois campos do port; leitor nativo com `StudioLessonOwner` e tipo do contexto;
uma única declaração de tipo em cada fato. Foram conferidos também os trechos que o Git
mesclou automaticamente, evitando campo `subjectKind` duplicado na entrega de perfil.

### Qualificação da coordenação — navegador do catálogo v2 (04/12/2026)

A coordenação assumiu `admin/tests/family-catalog-browser.mjs`. Interfaces `47345979222`
do pacote v2 (`c3c994fca`, job `145085673898`) falharam em `annual.code`: os dois códigos
v1 não existem mais na fonte real. RED isolado confirmado. A seleção usa a chave do produto
e a vigência, com assertiva explícita de existência e catálogo digital; a contagem base é
quatro ofertas e o texto responsivo é o de dois adultos/duas crianças. Todas as demais provas
de revisão, aceites, retomada, biblioteca, identidade visual e cinco larguras foram mantidas.

Preparação com a fonte real, sintaxe Node e Biome passaram; o navegador completo fica no CI,
sem build ou browser pesado local. Quinze testes/82 verificações dos modelos/BFFs de bolsas e
catálogo também passaram na composição atualizada. O grupo dedicado de aprendizagem de
`a393b5498` aprovou as quatro fixtures C08; a qualificação global continua aberta.

### Qualificação da coordenação — fixture de contagem de materiais (04/12/2026)

A coordenação assumiu `members/tests/unit/record-material-download-count.test.ts`.
O CI `47347497397` de `573685be9`, principal `145096740650`, falhou nos dois casos
desse arquivo: o fake parcial de cursos não oferecia `findCourseById`, acrescentado ao
serviço na expansão J2. O cast `as never` impedia o compilador de apontar a lacuna.
RED local repetido antes de alterar. Agora usa os repositórios completos do harness, curso
publicado, concessão e `GetAttachmentDownloadService` real em memória. Foram removidos
todos os `as never` do arquivo. Asserções preservam quem baixou, curso, aula, horário e
agora também o tipo do sujeito, para criança e adulto; falha de contador segue sem bloquear.

Três testes/seis verificações passaram, com Biome e diff limpos. Não é prova Auth/SQL/R2:
os repositórios do harness são simulados. Não houve mudança de runtime, port ou migration.
O CI anterior aprovou os 16 auxiliares, tipos 5/5 e interfaces; Members teve 3459 verdes
e estes dois erros, e member-shell 3327 verdes. Deploy foi corretamente pulado; novo CI
necessário para aceitar a composição corrigida.

Antes do push, chegaram `89201ddc8` (J3, currículo único, Members 0246/0247) e `d53658e92`
(correção equivalente do teste de download). A coordenação comparou as três linhas externas
com o fixture tipado, preservou ambos os históricos em merge e manteve a consulta de curso
e a asserção do tipo na versão com repositórios completos e três cenários. Os três testes/
seis verificações e o Biome foram repetidos após a composição com J3. Os novos arquivos de
currículo foram preservados; sua incorporação não constitui aceite da Jornada nem qualifica
as migrations novas pelo SQL anterior.

### Qualificação da coordenação — entrada da prévia adulta na autoria J3 (04/12/2026)

A coordenação assumiu somente o botão de `admin/.../jornada-adulta/journey-editor.tsx`
e as provas `tests/{adult-journey-editor.test.ts,fixtures/adult-journey-editor.tsx}`.
Revisão independente confirmou: navegar à rota Kids mantendo lente adulta retorna à prévia.
RED React reproduzido. O botão usa o `setPlatform('kids')` oficial; o efeito já existente
faz a navegação preservando `?preparacao=...`. Guards, hook e BFF Kids permanecem intactos.
Não há novo estado de autorização, política duplicada ou alteração dos arquivos reservados
à J5. A autoria independente da lente continua sendo requisito da J5, ainda sem aceite.

Dois cenários do componente passaram com 20 verificações: planejamento legado e entrada no
currículo compartilhado. Runner isolado, navegação e editor Kids existentes também verdes;
Biome limpo. O transporte e a navegação são controlados; não é prova de browser/servidor real.
O happy-dom recebeu origem HTTP válida para que history e cookie representem o contexto.

Novo avanço `885da5f84` (uma base por família no pedido) foi incorporado por fast-forward,
sem interseção com este delta Admin. Tipos 5/5, interfaces e SQL 9/9 de `0260fbbdf` passaram;
isso não qualifica automaticamente o delta financeiro posterior ou a nova correção de UI.

### Qualificação da coordenação — caminhos de build do Família (04/12/2026)

O CI completo `47354101427` de `d53658e92` aprovou os 17 jobs de validação. Só o deploy
`145152340647` falhou: o plano real tem uma alteração `community.build`, com Dockerfile
Community → Família e watch patterns correspondentes. O helper anterior recusava a troca
de Dockerfile. A falha aconteceu antes do PATCH de caminhos e do rollout de aplicativos.

A coordenação assume `scripts/ci/staging-build-paths.{mjs,test.ts}` (renomeados de
`staging-watch-paths`), sua chamada em `ci.yml` e o stub de integração. A regra agora aceita
apenas os dois caminhos iguais ao manifesto `.railway/services/<nome>.json` do tree pinado;
todos os outros campos before/after devem permanecer iguais. IDs fixos, builder intacto,
ambiente staging, base fresca, patch único `skipDeploys: true` e confirmação após ACK dos
dois caminhos e builder. Nada de source, segredos, comandos ou deploys nesta preparação.
Leitura fresca continua sem CAS contra um escritor externo no intervalo GET/POST.

RED com o plano real reproduzido; GREEN 13 testes/44 verificações do helper, mais 22/144
do shell do workflow. Preservadas as recusas anteriores; acrescentadas provas de destino
não aprovado, campo escondido, Dockerfile isolado, base concorrente e readback divergente.
Biome, Node, YAML e diff limpos; revisão independente sem achado material. O helper tem
teste antecipado no primeiro grupo de tipos, mantendo a bateria global. Nenhuma mutação
manual no Railway ou cancelamento do CI saudável de `37be316c9`.

A staging local incorporou até `37be316c9`; os tipos e SQL dedicados dessa fonte passaram
5/5 e 9/9. J4a/J4b e as etapas comerciais externas continuam sem aceite integral por
esta revisão do Admin. O sucesso do CI de d536 não é prova das migrations posteriores.

Antes de publicar C12, novo fast-forward incorporou `3b2808542`/`0e7e812f3`, com a
expansão J2b-1 de chaves tipadas (Members 0252/0253) e sua correção de teste. Não houve
interseção com os scripts de preparação. Os 13 testes/44 verificações do reconciliador
foram repetidos depois do avanço. Nenhuma aceitação dessas migrations pelo CI anterior.

Após C12 publicado, leitura direta do serviço Community no ambiente staging confirmou
Dockerfile `packages/community/Dockerfile`, watch patterns Community e nenhuma alteração
pendente. O CI ativo de `37be316c9` ainda usa o helper antigo que já recusou esse plano real.
A coordenação prioriza a composição com C12 e interrompe essa execução sem aceitar seus
resultados parciais como CI completo. Não há alteração manual de configuração, bypass de
validação ou mutação em produção; a nova rodada deverá refazer a validação integrada.

### Jornada única — lotes entregues na staging até a J4b (04/12/2026, sessão externa)

Entregues para revisão, sem aceite, cada um com Biome, testes focados e a revisão de código do
lote; as suítes, o typecheck e o SQL ficam com o CI. Detalhes, provas e limites:
[escola](../escola/README.md).

| Lote | Commits | Migrations |
| --- | --- | --- |
| J1, equivalências provadas | `799e920ad` | Members 0239, 0245 |
| J2, tipo do sujeito nos fatos (expansão) | `b9dc17c63`, `622df1791`, `7993937af`, `feb791297`, `d53658e92` | Members 0241–0244 |
| J3, fonte única do currículo | `89201ddc8` | Members 0246, 0247 |
| J4a, distribuição de cada curso | `049aef55d` | Members 0249–0251 |
| J4b, app da sessão atestado pelo Auth | (este registro) | Auth 0054 |

Ordem obrigatória na produção, cada passo num deploy próprio, com o anterior já rodando:

1. J2 (expansão), J3, J4a e J4b. As migrations destes lotes valem para a versão anterior.
2. J2b-1: chaves novas com o tipo do sujeito, ao lado das antigas, com os gravadores mirando nas
   novas.
3. J2b-2: saem as chaves antigas.
4. J4c: o curso canônico passa a servir adulto e criança. Antes do J2b-2, adulto e perfil com o
   mesmo UUID colidiriam na mesma aula.

Ordinais usados por outras frentes no meio do caminho: Members 0240 e 0248 (Família). As
migrations desta frente foram geradas de novo depois delas, com `when` posterior.

### Coordenação — plano real de build e avanço remoto (04/12/2026)

Fast-forward até `853bcde49`, incluindo o bloco de carência/recuperação familiar
`5e997c30c`, sem conflito com os ajustes da coordenação. Nenhum aceite automático desse bloco.

A consulta readonly ao CLI 5.62.1 revelou que `config plan` inclui o campo remoto não gerenciado
`buildEnvironment: V3` no before, mas o omite do after. Isso ainda bloqueava a proteção C12.
O comparador agora distingue a projeção do manifesto de uma remoção: continua recusando
qualquer mudança nos campos declarados no destino/manifesto; campos remotos omitidos são
preservados pelo patch parcial. Todos os campos não relacionados a caminhos são conferidos
na leitura fresca e após ACK, inclusive os não gerenciados. Nenhum comando, builder ou
buildEnvironment é escrito. Não há exceção específica para o Família ou para um campo remoto.

RED com a forma real do plano; GREEN 14 testes/53 verificações, incluindo alteração concorrente
antes do POST e confirmação divergente depois do ACK; shell 22/144. O plano real inteiro
passou na validação readonly e gerou somente Dockerfile/watch paths aprovados. Não houve
PATCH manual nem rollout. A preparação e a implantação continuam dependentes do CI.

A revisão independente do complemento C12 não encontrou regressão material. Publicado em
`7562e833b`. O CI de `7d25afbe1` foi interrompido pela coordenação porque ainda usa a comparação
que recusa o plano real; seus resultados parciais não representam aceite. O gate antecipado
atualizado passou no CI `47375863033` de `7562e833b`.

### Coordenação — C13, seed de avisos e provas de carência (04/12/2026)

O SQL de `853bcde49` (`47373486385`) passou sete serviços e falhou em dois: Messaging
`145182323180` e Funnel `145182323257`. A coordenação assume os ajustes em
`messaging/scripts/recovery-template-seed.ts`, sua prova SQL e `funnel/tests/proposta/p1-05.test.ts`.
Reproduzidas as quatro falhas em PostgreSQL local descartável. Nenhuma mudança na cobrança.

O seed restrito usa a lista fechada dos doze modelos atuais (Kids/adult/family × quatro avisos),
com cardinalidade e unicidade conferidas antes de qualquer escrita. Preserva modelos alheios,
desativação intencional e o sinalizador explícito para aposentar o aviso antigo. SQL 3/51 verde,
com testes de cada chave ausente, duplicata, canal e chave extra, inclusive quantidade correta;
contrato de copy 1/96 verde. Não executado seed em ambiente remoto nem enviado e-mail.

As duas provas de ciclo do Funil passam a conferir acesso até fim pago + sete dias e, também,
os registros de período pago do Members, que permanecem iguais ao calendário confirmado pelo
Payments no início e na renovação. Probe completo com Auth, Members, Payments e PostgreSQL
reais: 5/83 verdes, sem débito real, com operadora simulada. Tipos e SQL final ficam no CI;
isso não aceita integralmente o novo bloco de recuperação nem ativa venda.

### Recebimento da frente Jornada/Escola — 04/12/2026

Repasse conferido em Git e no worktree externo `D:/sz-escola-20261204` (HEAD `32fcc262f`).
Nenhum lote da frente recebeu aceite. Escola E/G/A/K/F não começou. J2b-2a (`a66023ddd`),
J2b-2b (`47d8b0adf`) e os passos locais da J4c permanecem fora da staging e não foram
liberados neste recebimento. A ordem exige a versão anterior implantada e conferida.
J2b-3 está bloqueado pelo redesenho da classificação do histórico; patch preservado em
`D:/sz-escola-patches/`. O limite adulto/criança de UUID igual continua aberto e impede
aceite integral da Jornada. Numeração vigente: J5 histórico, J6 Admin, J7 leitores, J8 entrega.

Registro detalhado, pendências, commits e sequência:
[recebimento da coordenação](../escola/recebimento-coordenacao-2026-12-04.md).

A staging local foi atualizada por fast-forward até `46c0f613e`. A composição qualificada
`ca04242aa` aprovou 17 jobs do CI `47377565174` e SQL dedicado 9/9. Seu deploy
`145236338331` passou inclusive a aplicação da configuração e chegou ao rollout; ainda não
é confirmação de SHA em execução. Preservar esta rodada até a conclusão. Nenhuma integração
dos contratos seguintes nem operação em produção foi feita por este recebimento.
## 04/12 — Revisão da proposta Família pela coordenação

Fonte: `Sistema_Zero_Familia_Proposta_Completa.pdf`, SHA-256 e matriz D01–D26 em
`docs/implantacao/revisao-familia-2026-12-04/README.md`. Revisão **em andamento**, sem
aceite integral, venda nova ou produção. Worktree exclusiva
`D:/sz-familia-proposta-review-20261204`; não editar worktree das frentes.

Correções locais qualificadas: FAM-00 health do Auth (publicado isoladamente); FAM-01
apelidos públicos canônicos; FAM-06 anexos da comunidade parental; FAM-08/09/10 estados
de catálogo, retomada e acompanhamento. FAM-07 é migração explícita da Etapa 3: a ponte
dos cursos parentais continua preservada, não converter audiência ou duplicar cursos.

O crédito recebido em `b489e19f1` gerou FAM-15: **ausência de pagamento, mesmo após
120 segundos, e cartão FAILED de assinatura recuperável não liberam crédito**. A
coordenação assume o ajuste no `course-credit.service.ts`, a remoção da janela no
domínio, testes do serviço/SQL e a instrução do Payments. Provas verdes, sem provedor.
As próximas integrações do crédito devem manter essa regra e a reserva em caso incerto.

Subtarefas isoladas da revisão (sem push autônomo nem docs compartilhados): FAM-02
autoridade administrativa atual no Auth; FAM-03/04 transação/prazo/retirada no player;
FAM-11/12/13/14 aceitação comercial e bônus/avisos Funnel/Referrals. A coordenação
revisa e incorpora os commits. Não publicar os contratos locais J2b/J4c/J5 em conjunto
nem antecipar a ordem de deployment da Jornada para concluir esta revisão.

## 04/12 — Revisão Família: integração seguinte da coordenação

FAM-02/03/04/05/11/12/13/14/15/16/17/19 integradas e com provas dirigidas verdes na worktree
exclusiva. Relatório e limites em `revisao-familia-2026-12-04/achados.md`. Preservados remoto
`f442cc3a4` e `386ae0b38` (mensalidade com crédito, autorização do titular e estorno acompanhado).
A revisão independente desses ajustes não substitui o CI do SHA integrado.

Reservations: Payments0040/0041 da FAM-16 integradas; Funnel0033/0034 já vieram do remoto;
Funnel0035 reservada pela frente FAM-20 (tentativas duráveis de aviso anual), sem push autônomo.
Frente de atividades prossegue somente FAM-18 (catálogo paginado, commit separado). Coordenação
assume a revisão final dos novos caminhos de consentimento e estorno e a composição geral.

CI096: SQL dedicado9/9 e tipos5/5 verdes; global falhou apenas na expectativa antiga de nome
público no teste adulto. Corrigida e qualificada em454af8170. Não foi aprovação de deploy.
Nenhuma produção, cobrança real, email real ou integração em massa dos contratos locais da Jornada.

## 04/12 — continuação da revisão da proposta completa

Worktree da coordenação: D:/sz-familia-proposta-review-20261204. FAM18 integrada com os
complementos de ACK/escopo e validade após commit; FAM25 alinha o calendário de base+extras.
FAM28 corrige o consumidor financeiro da primeira cobrança com crédito, sem alias de dados.
Gateway real + Payments TCP e serviços:111 testes/531 verificações verdes; Efí/bancos dessa
prova são dublês. Nenhuma cobrança ou mensagem real.

Reservas atuais das frentes: FAM24 retorno factual da pausa (Funnel/Payments/Gateway, sem DDL);
FAM26 aceite da comunidade (Hub0033, Core/Hub/Gateway/member-shell/Família; backend e UI juntos);
FAM27 paginação de autoria (Core/Members/Admin/Gateway, sem DDL prevista). Root assume revisão
da saída anual recebida no remoto0a00874a5, Funnel0036, sem editar os arquivos reservados dessas
frentes. Payments0040/0041 e Funnel0035 da revisão já estão integradas. CI saudável d6b622c21
permanece executando; não cancelar para adiantar pushes. Não publicar contratos locais da Jornada.

## 04/12 — revisão: acervo, retorno e saídas anuais

Integrações da coordenação: FAM24(ab590661a+7278229), FAM27(cf82a358e+fe0a06c32),
FAM37(d3bf6c580). Contratos/BFF/UI e PG repetidos; detalhes no relatório. Remotosf084282a2 e
b057e4c61 (valor recorrente/extra por ciclo) preservados no merge5e18e8368. FAM39 corrige sua
corrida de payload; FAM40 é da coordenação (execução única do PUT, sem retry financeiro incerto).

Reservas das frentes na revisão: identidade33–35/36B com Funnel0038(aceite e primeira tentativa;0037 é a extra recorrente remota),
bônus/refund38 com Payments0042 e Referrals0017/0018, indicadores41 em repositórios de leitura
Payments sem DDL. Contratos de fontes/GUI privadas sem novas variáveis. A divisão permanece por
arquivos e manifests; não misturar migrações nem branch local da Jornada. A lista de achados
não representa aceite da oferta inteira ou de produção. Fiscal, domínio e aceites humanos mantêm
gates próprios explícitos. Não houve alteração em produção, cobrança/estorno ou mensagem real.

CI d6b622c21 falhou no antigo contador de exemplos do Studio; Hub26972f413 apontou recibo e
JSON unknown de fixtures. Corrigidos em1dc8e8643 com provas17/235 e20/104, respectivamente;
Mural V2 e fonte de retorno entraram explicitamente nas listas CI, sem declarar verde por skip.


## 04/12 — revisão da mensalidade de extras recebida em683d/b01a

Coordenação integrou a UI/portas de conta remotas. FAM43 mantém a autoridade de cobrança atual
até o SQL/commit; FAM44 filtra encerradas sem vigência antes do limite e recusa truncamento;
FAM45 distingue retirada pendente de confirmada. PG completo91/715 e Família12/98 locais verdes.
Fonte Auth/Payments nessas provas são dublês declarados; não afirmar fatura alterada real.
FAM41 caixa de devoluções parciais repetido pela coordenação9/70 em PG próprio. Frente40 detém
executor único recorrente e SDK;33–35/36B mantém0038;38 detém atribuição/ledger do bônus e0042.
CI683d já registra falha nos tipos Hub antigos corrigidos em1dc8e8643 (dez JSON unknown);
isso é evidência de falha, não motivo para cancelar uma execução saudável.


Push composto fd284e302 publicado na staging; CI47439812645 e gates específicos iniciados.
CI anterior683d/47433861341 foi cancelado pela coordenação SOMENTE após typecheck-3 e jobci
já reprovados (dez erros Hub antigos, corrigidos localmente/publicados em1dc8e8643). Não era
uma execução saudável; as provas parciais dela não viram aceite do SHA composto.


## 04/12 — composição das correções da saída anual

A coordenação integrou FAM33–35/36B (bc4cecd17), preservando0037 remota e0038 oficial;
conciliou http-errors B01, atribuição38 e remainingMs43. A integração real de três bancos1/48
foi repetida, junto a Funnel9/77, Members5/26 (before+deferred) e contratos23/97. FAM47 em71f8ae5c6
usa relógio monotônico e não reabre a janela; constraints diferidas executam antes da guarda final.
O probe real entrou explicitamente nos dois gates SQL com a variável do Auth.

FAM48 corrige o outbox paid/refunded que silenciava falha na busca de inscritos; prova4/11.
FAM38 bloco1 está local em2e6de0973, com fixture41 compatível com0042 (bcc091feb). Ledger/UI e
0017/0018 continuam reservados à frente financeira até congelar a entrega; não aceitar38 parcial.
FAM46 integradaf42997c13, com5/9 PostgreSQL repetidos. FAM49 integrada para extras/crédito
emd3eb2c795; prova real Auth+crédito6/61 e contratos36/153. Consumidor Referrals da fonte Auth
exercitado separadamente via HMAC Gateway real2/54. Não confundir essa prova com integração
composta do ledger inteiro.

O CI fd284 teve SQL e Interfaces verdes; tipos apontaram fetch.preconnect40 e import ausente de
EarlyExitCandidateFacts, ambos corrigidos na composição. Tipos ainda não requalificados: não
há CI global verde nem deploy aprovado por essa rodada.

## 04/12 — assinatura na Conta e componentes individuais

Remotos6f07c92ee/eb66c896d integrados emb737c6321. FAM51 entrou em52b3f1d99: extras individuais
na cotação e riders iniciais, sem DDL; revisão independente em andamento. FAM52 liga o aceite
visual dos termos à cotação, com18/131 BFF/UI verdes. A frente de identidade reserva a extensão49
nos arquivos account-subscribe.ts, checkout-components.ts e store.ts (hunks de aceite/leitura),
mais testes. A coordenação detém account-http.ts, a interface e integração final. A capacidade
atual precisa alcançar o commit do aceite durável; execução posterior é do pedido exato aceito.
Não publicar novos lotes de checkout nesses arquivos enquanto essa reserva estiver ativa.
Nenhum pagamento, estorno, e-mail real, produção ou variável foi alterado nesta revisão.


## 04/12 — revisão da entrada pública429a51ee5

Remoto429a51ee5 preservado no merge2bc7a. Coordenação corrigiu FAM53 (request dos aceites),
FAM54 (retomada do polling e falha visível) e FAM55 (isolamento do estado/ACK entre adultos),
com23/304 BFF/UI verdes e REDs registrados. A frente de aprendizagem reserva FAM56: novo setup
explícito de família e hunk da página /conta/assinar, sem editar SubscribeClient ou serviço
financeiro reservado à identidade. O writer continua POST /auth/families, com sessão atual,
requestId estável e nenhum efeito em GET. Família existente/pendente/ambígua não vira ausência.

CI remoto eb66/47446892860 teve typecheck-1, typecheck-3 e ci obrigatório já reprovados. Só então
foi cancelado o restante, para liberar a fila; defeitos de tipos são os dois já corrigidos pela
coordenação. O CI saudável/pending429a não foi cancelado. Ainda falta requalificar o SHA composto.


Remotofe6d4771c preservado no mergef4d54bb87; revisão do cadeado corrigiu distinção mensal/anual
(FAM57),36/137 mais5/23 isolado verdes. Para adiantar verificações sem deploy, a coordenação
pode publicar a branch de revisão e disparar workflows nela. Isso não atualiza staging, não
aceita38/49/56 ainda abertos e não substitui CI do SHA composto final. A condição do deploy do
CI exige refs/heads/staging; nenhuma execução da branch de revisão deve alterar o Railway.


## 05/12 — integração do bônus e assinatura, sem abertura comercial

FAM38 bloco2 integrado17b15aac8; delta de constraints/isolamento eme28e4c008. Guia versionado:
`docs/implantacao/revisao-familia-2026-12-04/bonus-e-devolucoes.md`.0017/0018 são oficiais; não
houve novaDDL no delta. Root repetirá o full Referrals na mesma base externa, com os testes
nativos em GUIDs internos. Matrizes CI agora qualificam Referrals explicitamente, com URL exigida.

FAM49 assinatura entrou em09ef8c53b; Root compôs o HTTP obrigatório e obteve105/807 PG+46/230
contratos. FAM36B+batch tiveram RED e cleanup correto, sem alterar lote5. FAM24 repetida12/33.
Root2/60 agora inclui o CLIENTE nominal Referrals real pelo Auth/Gateway, não só o produtor.

CI antecipado da branch de revisão779: interfaces47450580743 (inclusive build real das portas e
cinco larguras) verde; tipos identidade/aprendizagem/operação/interfaces verdes. Financeiro
145451012147 reprovou por tipos de integração, corrigidos na composição; SQL Funnel145451012318
identificou fixtures36B/24 antigas, já requalificadas localmente. Isso ainda não é CI global verde.
Novo browser da assinatura (componentes/CSS/fontes reais, API controlada) entrou no gate; pendente
executar. Não é prova Auth/Payments ou autorização de venda.

Reservas: aprendizagem finaliza FAM56 (setup explícito atômico de família, Auth/Gateway+BFF/UI).
Identidade corrige o novo remotob3c1c8cff, FAM59/60 (fechamento manual da mensalidade), sem tocar
as migrations0042 ou0017/18. Root detém a allowlist Payments na fonte OwnRegular e integração
final/CI. Frente financeira faz somente revisão independente49 após o freeze38. Não publicar
novos lotes nesses arquivos durante a reserva. Nenhuma produção ou ação financeira real.


## 05/12 — orientação da direção: incorporar os próximos lotes

Resposta explícita da direção: "Ela precisa continuar publicando; incorpore os próximos lotes".
A revisão acompanha o remoto sem exigir pausa da implementação. Cada recebimento mantém estados
de implementação, revisão e validação separados; merge/push não é aceite. Recebidos até7ed8be17f.

Coordenação integrou56/61/63 e59/60; assume62/64, fixture/browsers e gates. Aprendizagem detém65–68
em rider-review/Funnel/Admin, com expansão oficial do CHECK para preservar pendingChange em review
(ordinal a reservar após journal atualizado). Não reconstruir comandos antigos apagados por inferência.
Financeiro detém produtor Payments de consulta SOMENTE leitura do recibo recorrente66, Core e rota
Gateway Funnel HMAC; change/request não serve como consulta. Não há RPC sob trava SQL. Coordenação
revisa697c34e56 (inclusive colisão Referrals0017) e7ed8be17f e fará a composição/CI/deploy final.
Nenhuma produção, cobrança, estorno, mensagem real ou variável foi alterada.


Composição7ed: migração Referrals remota0017 preservada; review0018/19 regeneradas pelo CLI oficial
após ela (schema + customguard), porque revisão ainda não foi implantada em staging. FAM69 remove
cálculo paralelo sobre bruto e conecta evento novo ao ledger38. Aprendizagem gerou Funnel0039
rider_review_intent: último era0038, não0042 (0042 é Payments). Financeiro entregou706d5710c:
produtor readonly66; fará revisão independente readonly de Fiscal697. Nenhum provider acessado.


Coordenação recebeu706d5710c em08f2546d0 e repetiu lookup66 SQL7/29 e cliente59/60 através de
Auth/Gateway reais2/74. SQL47460141618 e UI47460147256 verdes na composição08f. Fixtures de tipos
corrigidas1dc2594a4; aguardam repetição. Root72 assume apenas invoice-detail-dialog e testes do Admin:
body explícito adjustToNetPaid:true, sem valor do navegador; FiscalAPI72/70/71 com financeiro.
Root73 corrigiu retomada da trilha editorial,20/68 verdes. Aprendizagem65–68 mantém reserva e
0039_rider_review_intent; reviewReceipts será dependência obrigatória separada de change().
Continua valendo incorporar os próximos lotes remotos; último recebido7ed8be17f, sem nova pausa.


05/12: Fiscal70/71/API72 entrou em b0d828a84 (ac8f014c); Rootqualificou88/247 unidades/API/crypto,
16/75 PG e tipos0. BFF72corrigido (flag era descartado), Admin38/110. Root74produtor emd211716aa,
revisão independente sem novo defeito além do consumer reservado. Aprendizagem pode regenerar
0039 (ainda não aplicada) com aceites manuais append-only e0040customguard; eventos na mesmaTX,
semnovoexecutor/fila, worker não apaga histórico. TRUNCATE só permitido em tabela vazia (nenhum
fato perdido), semflagsdebypass. Prova nova6/43 Auth+Funnel privados verde, regressões emfechamento.

CI global47461384716: depois da falha de typecheck-3 e ci obrigatório, restante cancelado para
liberar fila. Tipos671financeiro também falhou por fake49já corrigido, cancelado; tipos08f tinha
terminado falho por fixturesActClaimsem mode. Rootcorrigiu modo tipado sem casts e repetiu11/106.
SQL08f e UI08f continuam verdes, mas não são aceite dos deltas seguintes nem do runtime.


Recebidos9eca4a796(bibliotecasFamília+Members0254) e282ce5475(KidsAtividades), conformecontinuidade
publicadaautorizadapeladireção. Rootmergou9ecaem9bb24d75d, corrige75(viewerBFF/UI), revisaráKids.
Financeiro assumiu Members76/77 em worktree isolada: leiturascomJWToriginal/guardatual, orçamentoSQL
econstraintsdiferidasantesdaguardafinal. Nãoaltera0254nemCore. RootdetémFamília/member-shell/Gateway.
Aprendizagemcongelou65–68/Admin74emb24ed84a1; coordenaçãofarácherrydoDELTAapós5525, semcherry7e.
Funnel0039/0040oficiais, nãoenvolvemMembers0254. Nenhumprovedorreal/produção/aberturadevenda.


## 05/12 — composição da revisão e repasses encerrados em código

Mantida a orientação da direção de incorporar os próximos lotes sem pausar a frente externa.
Recebidos9eca4a796 e282ce5475, incluindo Members0254. Branch de revisão remota:
`review/familia-proposta-completa-20261204`, código6904a4691. Ainda sem aceite ou deploy.

- Aprendizagem entregou65–68 e consumidor Admin74 em b24ed84a1; integrado5a84ff1a2.
  Funnel0039/0040 preservadas. Execução financeira única, recibo de aceite append-only, autoridade
  atual do operador e encerramento só com prova positiva do Payments. Os comandos antigos não
  são reconstruídos por inferência. Root repetiu Funnel109/920, mais provas focadas e Admin.
- Financeiro entregou Members76/77/78/81 em376e70596; integrado4d48da6da. JWT/orçamento originais,
  constraints antes da guarda final, paginação de sugestões e progresso por atividade da página.
  Root compôs o contrato Core78 e repetiu20/297 em SQL real (fonte Auth controlada).
- Aprendizagem entregou o delta Kids34ee81d5f; integrado1fc93ac53. Não integrar881b5ec4d, que
  contém apenas preparação local. Retornos antigos, validação pendente, variante e transporte
  foram corrigidos. Root qualificou40/143 UI,2/5 SSR e4/23 HTTP/proxy, em processos separados.
- Coordenação assumiu75/85/86: isolamento adulto+filho, layout e prova da sessão na biblioteca
  parental, transporte canônico do player compartilhado. Root12/71 Família e8/30 BFF verdes.
  Corrigiu também os wrappers Kids para não herdar preload DOM duplicado.

Novos gates do código6904: CI47467971564, tipos47467971987, SQL47467971590 e interfaces47467971602.
Todos em execução no registro. A frente financeira só atualiza achados.md; a aprendizagem faz
revisão independente somente leitura dos deltas75/78/85. Sem sobreposição de implementações.
Não há produção, abertura da venda, fornecedor financeiro ou envio real nesta rodada.


Complemento: SQL6904 passou nos11 grupos, UI nos2 jobs; guia768/catálogo390 inspecionados.
65ded5510 corrige inferência dos testes Funnel/Members; SQL7/45 e4/202 repetidos, tiposFunnel0.
Tipos65ded já aprovaram financeiro/aprendizagem/identidade/operação; interfaces pendente no registro.
CIglobal6904 e tipos6904 já reprovados foram cancelados como obsoletos. Root corrigiu as outras
2fixtures85 (SID factual obrigatório, Headers nativo), BFF8/30 verde. Não são novos direitos de acesso.

Repasse87: aprendizagem implementa a proteção da sessão nas duplas parentais, retorno de UI e
estado de erro, em sua worktree sobre6904; semSQL/migrations. Bibliotecas não perdem a guarda85.
A coordenação integra o delta e qualifica a composição. Financeiro só escreve o roteiro de rollout
Fiscal, sem mutações: Payments deve entrar antes e Fiscal antigo deve parar antes do writer novo.
O Fiscal atual da staging também continua emd7b33ee, deployment09ed55bd... SUCCESS; não presumir
certificado vencido pelo texto de uma implantação histórica. Venda segue desligada e produção intocada.


FAM87 recebidaeb29515b4, integrada53236770f. Root repetiu BFF14/48, HTTP4/44, UI8/68 e Kids27/100.
Segunda revisão confirmou cleanup passivo na desmontagem total; REDno layout da tela seguinte,
fixuseLayoutEffect e9/70 verdes. Copy do convite aponta para Atividades. SemSQL/migrations.

Preparação operacional Fiscal: Root validou identidades dos dois runtimes e consultou somente
contagens RR readonly; todos os contadores Fiscal0 e nenhuma entrega/outbox fiscal PENDING/DEAD
no Payments. Evidência versionada staging-fiscal-filas-2026-12-05.json, sem dados de compradores.
Roteiro em implantacao-financeira.md. Não houve parada ou deploy por essa leitura.

Coordenação reserva a troca operacional do Fiscal na onda da staging, depois dos gates e da
confirmação de autodeploy nativo desligado: revalidar único LIVE antigo e filas, parar somente
esse deployment antes de iniciar a nova versão, confirmar REMOVED. Payments entra antes do novo
Fiscal pela wavecommercial existente. Não é autorização para emissão, estorno, e-mail, retry
manual ou limpeza de filas. Outras frentes podem continuar publicando os lotes da proposta.


Recebimento88: aa3b84d56 integrado emc4552c3c1, semDDL. Root repetiu12/45 PG de prazo/lista e6/33
com Auth/Gateway/Members reais em2GUIDs. Password hasher é sintético, contas/grants são explícitos;
lista real vazia não qualifica títulos preenchidos, que têm prova PG própria com Auth controlado.
Core50/223 verde. Fonte original/JWT, mesmoexecutor/budget e retorno apósTX protegidos.

CI67d: SQL11/UI2/Authimage/SSH verdes; tipos e ci obrigatório falharam na inferência do teste87.
Rootcorrigiu eme62bfb641 (tuplefactual, controle DOM guardado, observação booleana), UI9/70 e
TSC semântico focado0 em5s. Restante do CI reprovado foi cancelado; não há deploy/aceite.

Reserva89: aprendizagem confirmou51duplas abertas criadas porAPI, parent e mine só devolvem50
semcursor. Implementa páginas20/UTC6/perfil e consumidores reais; sem quotas falsas, mudança de
banco ou produção. Root reserva os2workflows SQL e inclui o novo probe88 no grupoMembers.
A worktree local da branch staging tem39commits Jornada/Escola não publicados; ff-only recusou
sem alterações. Não antecipar esses contratos. Código enviado67d está na worktree da revisão.


## 05/12 — fechamento da composição89 e protocolo de materiais

89 congelada3f1b0f62c, integrada761f9c67f, semDDL. Revisão independente não confirmou outro bug.
Root repetiu SQL22/114+Study9/47, Família17/94, Kids50/180, BFF17/62 e Core/Gateway3/16. Tipos
semânticos do teste parental terminaram0, heaplimitado1GB. Tipos325d9e252 passaram nos5grupos,
ainda antes89; haverá gate completo da composição publicada. Não publicar frames internos
c014e2578/881b5ec4d nem integrar39commits locais Jornada/Escola retidos na outra worktree.

Materiais: protocolo R2 real testado exclusivamente emtestes-privado, pelo runtimeAdmin validado.
PUT correto200, mesma assinatura combytesdiferentes400/BadDigest, hashoriginalmantido, objeto
apagado eHEAD404. Preflight daorigemAdminstaging204 comorigem/PUT/headerscorretos. CORSjáestava
configurado epermaneceumesmofingerprint. ChavesADMIN_HMAC_SECRET Admin/Gatewayconferidas por
provaHMACderivada, semexportarvaloresnemregistrartags. Tudoemevidências sanitizadas; sembucketprod.

A próxima etapa da coordenação é enviar a composição e acompanhar CI+deploy. A venda continua
fechada. Troca do Fiscal exige reconferir únicoLIVE/filas e remover o writer antigo na onda
apósosgates, antesdo novo. Nenhuma parada/emissão/enviodemensagem foi feita naqualificação.
Outrasfrentescontinuampublicando; coordenação incorpora novoslotesremotos sem pausar a frente.

## 05/12 — conferência da composição b65552664

O SQL passou nos onze grupos e as duas provas de interfaces passaram, incluindo a navegação
até a 51ª dupla. A revisão visual das capturas de tablet não mostrou corte de controles.
O CI completo recusou a composição por uma inferência de tipo no teste do cursor do Core:
o literal `guardian_sessions` tinha sido ampliado para `string`. A coordenação anotou o
objeto com o contrato `SharedLearningSessionCursor`, sem alterar produção nem reduzir
asserções. A reprodução semântica passou de exit 2 para exit 0, e os dois testes mantêm
onze asserções verdes. O CI anterior continua reprovado; a correção exige nova rodada.
Não houve implantação, parada de serviço, cobrança ou abertura de venda nesta rodada.

## 05/12 — rodada 6ea991d13 e regressão de configuração do Gateway

SQL 47479814830 passou nos onze grupos, interfaces 47479814781 nos dois jobs e tipos
47479814884 nos cinco grupos. Os quatro shards de tipos do CI global 47479814812 passaram;
o passo geral de testes falhou no boot do Gateway, cuja expectativa antiga não incluía
a consulta de retorno da pausa familiar concedida ao Payments. A coordenação confirmou
a restrição real por HMAC, método, destino e limite de corpo, reproduziu a falha e corrigiu
apenas o teste, acrescentando essas verificações. Arquivo: 64 testes/427 verificações verdes.
O CI global segue reprovado, sem deploy. Há uma conferência sequencial dos serviços seguintes
para evitar nova rodada longa por expectativas antigas. A frente continua autorizada a
publicar seus próximos lotes; não se integra o trabalho local ainda reservado da Jornada/Escola.

A conferência seguinte encontrou mais duas fixtures antigas, corrigidas pela coordenação:
`hub/tests/integration/seeded-clubs-access.test.ts` agora exige e faz o aceite HTTP explícito
dos combinados para adulto e equipe; `members/tests/commerce-fulfillment-routes.test.ts` usa
a intenção aceita V2, mantendo a recusa de V1 e de provas divergentes. Sem mudanças em produção.
Provas focais: Hub 3/39 e Members 4/66; não são testes de banco nem atestados de autoridade real.

## 05/12 — isolamento dos testes de atividades e rodada 62e4d364e

SQL 47483735036 e tipos 47483735110 passaram integralmente. A rodada global 47483734916 foi
cancelada quando a conferência local confirmou contaminação entre módulos do Kids. Não recebe
aceite nem declara deploy. A coordenação moveu os quatro testes de catálogo/continuidade/ficha/
Para fazer para fixtures isoladas, preservando todas as asserções. Um helper comum controla
preload único, deadline, término do filho e logs limitados; os wrappers exigem testes executados.
RED: o mock do catálogo retirava o nome do botão Voltar de outro arquivo. GREEN: composição
de dez arquivos, 39 cenários/150 verificações externas, sem regressões nas telas afetadas.
O code review independente confirmou paths, isolamento e preservação dos quatro corpos.
A suíte completa está sendo repetida; resultados locais com timeout não são apresentados como
baterias aprovadas. Não há alteração de serviço de produto, banco, variável, venda ou produção.

Resultado da repetição: Kids 1.848 aprovados/um timeout, sem erro de asserção/export nem dump;
focal da oficina aprovado em 844 ms com os 15 s originais. Família teve três timeouts na
bateria e os três focais passaram depois sem relaxamento. Helper/wrappers com TSC focal exit 0;
Biome dos nove arquivos aprovado; composição final de dez arquivos 39/150 aprovada novamente.
Próximo passo: publicar o isolamento e obter o CI completo, seguido do deploy e leitura real
dos serviços. Esses resultados locais não autorizam abrir venda nem qualificam a implantação.

## 05/12 — reserva FAM-90: continuação do Mural da família

A revisão confirmou que a própria aba Da minha família termina em 48 jogos, sem página
seguinte. Não é uma amostra da home: com 49 jogos distintos e visíveis, o último não pode ser
alcançado pela lista. A margem de 96 linhas antes da deduplicação também não garante jogos
distintos quando há muitas republicações. Os objetos e suas URLs públicas não foram perdidos.

A coordenação assumiu a correção, implementada em frente interna isolada na worktree
`D:/sz-fam90-family-showcase-20261205`, branch `fix/fam90-family-showcase-pagination-20261205`,
base 5c68fae3a. Reserva: contrato family-showcase do Core, serviço/reader/port/fake/rota do Hub,
client e BFF específicos do member-shell e página/componente/rota do Mural no Família, com testes.
Sem schema, migration, preço, variável ou produção. Não sobrepor esses arquivos nesta janela.

O tamanho de página permanece limitado; a continuação usa keyset UTC6 e sentinela, com a
deduplicação por jogo antes do cursor. Toda página confere novamente a sessão regular própria
e o roster atual, sem estender a autoridade original. A interface deve descartar respostas
após troca de viewer/SID ou desmontagem e conservar retry/continuação sem transformar falha
em lista vazia. A coordenação fará a revisão independente, os ajustes e a integração do delta.
A base 5c68fae3a continua no CI; não há aceite final da revisão ou da proposta por esses gates.

Atualização da coordenação: a base 5c68fae3a terminou o CI com tipos/interfaces aprovados,
mas o teste antigo do worker fiscal descartava `dispatch/beforeSend`. A correção é somente
na fixture e passou 8/25, pacote fiscal 166 aprovados/18 skips PG/0 falhas, TSC focal exit 0,
Biome e revisão independente. A rodada documental b0da0a686 foi cancelada para não repetir
essa falha já qualificada. A coordenação aguardará o delta congelado da FAM-90 e publicará
a composição com essa fixture corrigida; não considerar essas versões implantadas.

O certificado A1 do runtime Fiscal staging foi lido e validado em memória: vigente, série902,
produção restrita e identidade completa do deployment antigo conferida. Nenhum segredo saiu
do processo, e não houve consulta ao provedor. Essa qualificação não executa a parada do worker.

## 05/12 — integração FAM-90 e conferência própria da coordenação

Recebido bf9ab69f6, 26 arquivos, integrado em f8d78dc4d sem conflito. Sem DDL/env/preço.
Comércio encerrou sua reserva de implementação; a coordenação assumiu todos os ajustes.
Repetição Root: SQL + Auth/Hub TCP 11/43 em GUIDs limpos; Core/BFF + documento 7/42 externos.
As provas de páginas/corridas usam Auth de protocolo; a prova TCP usa Auth/Hub reais e tem
seus próprios limites. Não declarar toda a paginação como login/nomes/provedores reais.

A coordenação corrigiu ainda SSR novo de conteúdo idêntico que mantinha o ACK antigo:
prova pós-JSON RED 7/1; vida passa a considerar a referência do seed, viewer e SID, com
geração e cleanup síncrono. UI/presenter 15/42 verdes e TSC focal estrito exit 0. SSR sem
prova regular local não consulta o Mural. Revisão independente readonly confirmou os hunks;
não foi alegado bypass Auth real nem houve afrouxamento de guards. As quatro memórias dos
pacotes foram atualizadas, substituindo o texto antigo de 48/96 jogos e SQL só em memória.
Próximo: publicar a composição incluindo o teste fiscal 1398f68e6, CI completo e implantação.


## 05/12 — composição69 e correção de isolamento SQL do bônus

69b6b9115 está em staging remoto: FAM-90, teste fiscal e ajuste final do seed SSR.
Tipos47492851493 (5/5) e interfaces47492851291 (2/2) passaram. SQL47492851323
falhou no teste de prazo do bônus: rejeição observada tarde deixava a continuação
atravessar a fixture seguinte. Coordenação corrigiu exclusivamente o teste com
handler imediato e settle no finally; mesmo prazo200ms depois da preparação e
mesmas assertions financeiras. PostgreSQL local71/433 verde, GUID próprio limpo;
Biome e revisão estática independente verdes. Nenhuma regra financeira alterada.
O CI global69 segue acompanhado; nenhuma implantação nova ou parada Fiscal feita.


## 05/12 — FAM-91, composição do catálogo da extensão Jogo de Treino

SQL47494277501 e tipos47494277473 de3bf fecharam verdes (11 e5grupos). Global69
passou em todos os outros16jobs e nos testes dos pacotes web/serviços, mas a suíte
Studio acusou40blocos sem palettePath e3frames não cobertos pela fixture. A categoria
oficial estava ausente nos arrays do mapa e da toolbox do teste. Coordenação incluiu
a mesma trainingGameToolboxCategory nos dois,4linhas, sem alterar gates/asserts.
REDlocal3/2/6 e GREEN5/6, Biome2 verde, revisão independente estática sem achado.
A execução3bf ainda contém o defeito e não deve consumir outro ciclo completo.
Nenhuma parada/deploy Fiscal feita. Qualificado por SELECT RR readonly que Payments
consegue conferir os contadores Fiscal, sem exportar credenciais; será o caminho
de observação após a retirada do processo antigo. Todos os contadores eram zero.


## 05/12 — FAM-92 e executor Studio que reúne as falhas

Global47496500146:16outrosjobs verdes, tipos completos e serviços verdes, mas Studio
reprovou o contador antigo185 diante das191receitas (seis Jogo de Treino). Mantido
o baseline185semJT, chavesJT conferidas pela fonte e igualdade do gerado preservada.
RED1/1/2 e GREEN2/576. Sem alteração de catálogo ou regeneração oportunista.

Para evitar ciclos de uma falha por rodada, o runner mantém os mesmos1035arquivos,
189processos, ordem e isolamento e reúne falhas de grupos; qualquer erro/sinal mantém
exit1, erro de spawn continua throw. Quatro testes Node antes da suíte, duas mutações
pegas (2/4cada), Biome5 verde e revisão independente readonly sem achado. Nenhum
gate, workflow ou timeout foi reduzido. Não houve suíte pesada local, parada Fiscal
ou deploy. A coordenação assume os próximos ajustes e a implantação após CI verde.


## 05/12 — FAM-93, último resultado da suíte Studio completa

Global47501422008 percorreu todos189gruposStudio e reuniu somente src/state como
reprovado. A única falha foi a fixture de conflitos que ainda enumerava cinco
runtimes, sem Jogo de Treino. A fonte central e manifests já estavam corretos.
Corrigida enumeração independente de seis e reforçados30pares bidirecionais de
instalação recusada semwrite: RED7/1/668; GREEN8/733; Biome1verde. Nenhuma regra
de produção alterada. Todos os outros gruposStudio, serviços e16jobs passaram.

O Clássico10mil blocos47501422013 passou. O global47continua reprovado, deploy
foi bloqueado e Fiscal antigo segue ligado. Coordenação assumiu publicar a prova
corrigida, repetir os gates obrigatórios e implantar com a barreira financeira.


## 05/12 — lotes novos e fechamento da demonstração adulta

A coordenação incorporou 937af931d, 4866cdc75 e 8b4d81d6e. Os novos envios continuam
permitidos, conforme orientação expressa da direção; incorporar e revisar cada delta.
Nenhum desses lotes recebe aceite por publicação ou por testes isolados.

Reservas Members: **0256** para origem e continuidade nativa da demonstração adulta;
**0257** para autorização de upload e limpeza do armazenamento privado. A frente
Comércio tem exclusividade do schema/journal até gerar 0256 e liberar a frente
Aprendizagem. Não reutilizar nem reescrever a 0255 já publicada. Ambas trabalham
na worktree da coordenação, sem push independente; a coordenação assume revisão,
integração, ajustes e implantação. Members permanece sem credenciais R2.

Achados confirmados em 937: fonte antiga do editor podia salvar no destino seguinte;
ACK antigo podia confirmar outro destino; adapter retido podia escrever após modo
somente leitura; respostas após troca de sessão podiam reabrir a demonstração ou
iniciar download. Correções locais preservam o flush final exclusivamente da obra
original. Ainda em fechamento: origem comercial factual, continuidade 30/90 do
trabalho adulto, retenção após o último fim aplicável e limpeza privada confirmada.
A intenção enfileirada não comprova remoção dos bytes. Não fabricar histórico.

CI global47505615964: todos os testes obrigatórios passaram no SHA61c448e45;
implantação iniciou com gates, antes dos lotes de demonstração. A barreira Fiscal
é executada somente em staging, sem cobrança, nota, mensagem ou produção.


## Coordenação — revisão contínua da proposta Família (2026-12-05T12:49:22.347096+00:00)

Direção confirmou continuidade de publicações; incorporado remoto59ca96370, sem
pausa da outra frente. Correções94–103 consolidadas nesta worktree de revisão.
Reservas0256naive_hellion/0257acoustic_storm mantidas, geradas oficialmente e
ainda não publicadas. Revisores entregaram seus manifestos sem commit/push;
coordenação assume integração, CI completo e implantação. SID do checkout
conferido no helper comum, sem mudar operações financeiras.

Base61c: global47505615964 e deploy-staging concluídos; serviços principais
coerentes noSHA e processos anteriores retirados. Fiscal antigo foi retirado
com contagens zeradas antes da onda financeira; Fiscal novo está normal, sem
emissão real. R2CAS e cron foram conferidos; corte de demos continua pendente
do novo deploy. Nenhuma mudança na produção, venda ou envio real.

Trinta e nove commits locais da Jornada/Escola e árvores originais da direção
continuam preservados, fora deste envio. Revisão não assume aceite da Escola,
conteúdo comercial, domínio/migração produtiva ou tablet físico.


### Gates da composição3a4b4f2cb

SQL Catalog/Funnel/Payments/Hub/Helpdesk/Fiscal/Messaging/Referrals/Institutions
passaram. Tipos encontraram o parâmetro Drizzle readOnly e três expectativas
de fixture, corrigidos localmente; sem aceite global ainda. O global59ca foi
relançado por outra frente (attempt2) e a coordenação o cancelou antes de
qualquer job deploy: ele não contém as cercas privadas nem as correções103.
Não relançar59ca para implantação; qualificar a composição atual da revisão.
Os novos envios de lotes continuam permitidos, conforme decisão da direção.


### Fechamento de tipos/fixtures e entrada operacional

Coordenação recebeu todos os manifestos e as revisões cruzadas; nenhum novo
achado de regra foi confirmado na revisão estática adicional de continuidade,
aviso e exclusão seletiva. Corrigidos DTO discriminado do BFF, expectativa DOM
do botão de exportar e fixture HTTP paginada. Testes anteriores de remoção
passam a exigirV5 e privateCleanup confirmado; recibos históricos mantidos.
Os quatro cenários SQL reprovados passaram em nova execução local4/70.

Leitura do runtime Members61c confirmou ausência de APP_ENV no contrato nativo.
O inicializador passa a usar somente metadados reais Railway já conferidos,
sem criar variável paralela. Negativas de contexto continuam antes doSQL2/18.
A imagem Members inclui explicitamente os dois scripts. Nenhum corte foi
executado e nenhuma variável foi alterada.


### FAM105 — achado da conferência operacional automática

Cron observado pelo tail oficial às13:30UTC: staging200, filas vazias, flag
de falha da compactação antiga. Corrigido registro faltante da rota no Gateway
com HMAC member-shell, sem mudar worker, política, SQL ou produção. Teste de
chamada literal reproduziu404 e passou após a inclusão, junto com as cinco
rotas privadas. O globalcb142bc45 está saudável e continua; não cancelá-lo.
A correção estreita seguinte deve cumprir seus próprios gates e implantação.

## 05/12 — frente Serviço de IA único (`packages/ai` + `packages/ai-contracts`)

Pedido da dona: tirar os seis clientes de OpenRouter escritos à mão (Zappy e montador do
Estúdio, Pensa, descrição do Mural, voz, helpdesk e marketing) e usar os créditos mensais da
OpenAI e da Anthropic, com o OpenRouter só de reserva. Serviço novo `ai` (Elysia, schema `ai`,
migrations próprias): único lugar com as chaves, a fila por uso, a tabela de preços, o contador
central e o teto mensal por fornecedor; ordem, modelo por uso e tetos editáveis na página IA do
Admin. Consumidores falam com ele pelo gateway (HMAC: helpdesk, marketing, member-shell). Rotas
`/ai/*` só existem com `AI_URL` no gateway. Worktree `D:/sz-ia-servico-20261205`, branch
`feat/ia-servico-20261205`. Fica com a frente de implantação: criar o serviço no Railway da
staging (repasse em `docs/implantacao/fase-1/repasse-servico-ia.md`) antes dos consumidores novos.

Entrega em duas etapas (decisão da dona, 05/12): **etapa 1** (este envio) = serviço `ai`,
`ai-contracts`, rotas `/ai/*` no gateway (só com `AI_URL`), Members (fornecedor e modelo por
tentativa, migration aditiva) e a página do Admin. Os consumidores seguem no OpenRouter: nada muda
para ninguém. **Etapa 2** (Zappy, montador, descrição, Pensa, voz, helpdesk e marketing pelo
serviço) só depois que a frente de implantação criar o serviço `ai` no Railway da staging.


### Coordenação — 05/12 — novos lotes continuam durante o review

Orientação da dona: incorporar os próximos lotes sem pausar a outra sessão.
Revisão AI etapa1 b5ef761d3: correções FAM106–109 compostas na worktree de review,
com AI0001/0002 oficiais, CAS, orçamento fail-closed e identidade nominal pelo Auth
existente. Não integrar etapa2 por inferência. A frente publicou depois788e4e30c
com o serviço ai na staging; coordenação verificou sua existência e configurou
apenas AI_HMAC_SECRET pareado AI/Gateway e GATEWAY_URL no AI, sem redeploy, sem
mudar chaves dos fornecedores. Declarar os nomes após incorporar esse lote.
Aplicação cb142bc45 passou o job obrigatório ci; deploy-staging está em curso.
Novos lotes de bibliotecas atée52a276a2 entram na próxima integração/revisão.
Não há aceite comercial nem confirmação do corte privado enquanto a implantação
e o roteiro operacional não forem conferidos. Nenhuma mudança em produção.


### Coordenação — integração b92 e bloqueio de implantação anterior

b92e67ed6 publicado nas branches staging/review: AI0001–0002, correções106–109,
merge bibliotecas atée52 e registro dos três nomes novos de autoridade no IaC.
GitHub RAILWAY_AI_SERVICE_ID conferido: f8d45a72-17da-4c04-aef5-ffa2baf2e770.
47523291513 passou ci, mas deploy recusou plano que excluía variáveis AI criadas
após aquele SHA; nenhuma exclusão aplicada. A execução global e52/47529671432 foi
cancelada pela coordenação: já tinha interface vermelha e não continha as correções
AI nem preservava a nova fonte no IaC. Liberou a composição corrigida, sem pular
gates. CI b92 iniciou; SQL AI passou. Ajustes de tipo do teste, rótulo acessível e
rodadas da biblioteca seguem na próxima publicação. O serviço AI ainda estava
sem deployment na última conferência; etapa2 não integrada/ativada.


### Coordenação — fechamento das correções111–112

e01e6c0c9 incorporou b82114892. Gates47531884175 (5 grupos tipos),47531884225
(12 SQL) e47531884274 (2 interfaces) verdes; capturas AI1024 e player768 inspecionadas.
CI global47531884326 ainda em curso. Não declarar implantado pelo push.
A revisão corrigiu prazo nominal até o INSERT de medição, fase por item, soma90dias
sem int32 e rótulo honesto de tempo visível;0259/schema/journal intocados. Root repetiu
PG6/27 no GUID descartável. Retirada usa lock canônico; sem novo teste concorrente.
Também corrigidos custo factual STT ignorado e estimativa inválida que perdia o texto:
Root76/306 em seis arquivos com fornecedores simulados. Removidos helpers JWT-only
sem uso da IA, mantendo a fonte atual nominal. Sem novos preços/chaves de fornecedor.

Foi observado bootstrap AI externo b89899ea… iniciado15:04UTC no SHAe01e6c0c9,
com fonte repo sem branch e sem domínio público. Fonte/configuração lidas, banco alvo
comparado em memória ao Members staging. A coordenação não o iniciou nem dá aceite
antes do CI; etapa2 dos consumidores continua ausente. Não repetir bootstrap de AI
nem o corte privado de demos por inferência. Próxima publicação reúne111–112 e deve
passar seus próprios gates. Produção e cobrança real continuam fora do escopo.


### Coordenação — lote parental aa31 e composição d308

0ba7c1a2d2 reuniu111/112; aa31bd1f6d chegou no instante do push, foi incorporado
por merge d3084ab963 e publicado atomicamente em staging/review. A execução global
e01/47531884326 foi cancelada e depois force-cancelada (job always continuava),
pois continha a falha nominal de medição reproduzida em PG. Libera d308 sem pular
seus gates. d308 passou47534690718(5 tipos),47534690646(12SQL) e47534690786(2UI);
global47534690921 ainda em curso na última conferência.

Frente Aprendizagem corrigiu backendParentCatalog usando OwnIdentity existente;
front foi entregue à coordenação, que concluiu estados/ID/guard de contrato do pacote.
Auth+PG10/58 e frontend25/69 repetidos pela Root; GUIDs encerrados. Nova prova de
headersGateway declarados não é prova JWT/Gateway completa. Comércio assumiu o
achado independente de namespace dos rascunhos/entregas parentais e seus consumidores,
sem editar Membersroute ou course-executioncomposição reservadas à primeira frente.
No controle antigo não se marcou fase ou lote concluído por inferência. O bootstrap
AI externo e01 foi observado SUCCESS; ainda não é aceite da composição final.


### Coordenação — incorporações contínuas e fonte atual dos rascunhos adultos

Orientação da direção: a outra frente continua publicando; incorporar os próximos
lotes. Root incorporou c44dbec42c e4a2167d920 (oficina online/presencial e salas).
Não pedir pausa nem declarar aceite por push. d308/global47534690921 terminou com
falha: ponte Faísca1/299 e duas fixtures Family sem listParentCourses. Correções
conferidas, sem alterar políticas, prazos ou gates. FAM113/114 congelados separados
do trabalho ativo115; Auth/PG10/58, frontend25/69 e Members64/429 repetidos pela Root.

FAM115 aprovado pela coordenação: Comércio Core/Members e fechamento legado adulto;
Aprendizagem BFF privado/3codecs; Root Gateway e UI SID/epoch+inventário real. Plano
em docs/superpowers/plans/2026-12-05-parent-lesson-current-owned.md. Não criar Auth
purpose ou ativar canonical. Inventário real readonly confirmou47itens adultos sem
bindings, incluindo2rascunhos de aula; classificação operacional explícita é gate.
Nada apagado, enviado, cobrado ou classificado por suposição. Staging executa61,
AI bootstrap externo executa e01; nenhuma dessas observações aprova o código novo.


### Coordenação — qualificação parcial1f e reserva presencial

1f0585101c publicado atomicamente após incorporar os lotes presenciais recebidos.
Interfaces47542492082 verdes; tipos/SQL/global continuam em curso. A coordenação
encerrou47538900341 (base4a sem as correções de fixtures já reproduzidas), liberando
o CI da composição corrigida; nenhum gate virou skip ou sucesso. FAM115 ainda ativo.
Root reservou ajuste visual116 em lesson-sections, slot live e salas dos três apps:
aviso presencial compacto, sem moldura/fixação/flutuação; régua adaptativa existente.
Não disputa autorização/SQL/BFF115 das outras duas frentes. Provas locais verdes
registradas em achados; sem aceite de oficina, carga ou tablet físico.


### Coordenação — FAM115/116 congelados; gravação recebida e reservas117

Root commit77545c2d23 contém UI documental/SID/epoch e presencial compacto; merge
e4efb7c06b incorporou73c888fd30/ad9c8d4e09. ec004febbd contém37arquivos congelados
115/Core/Members/BFF e borda/testeCI; fontes117 ficaram fora do commit. Root corrigiu
também toast tardio confirmado na revisão cruzada, com RED3/3 e GREENwrapper1/1.
113SQL/UI1f verdes; tipos e global1f falharam pelo null da fixture Pro, porta já
corrigida em775. Não houve deploy posterior a61c nem corte de emissão privada.

117: Comércio assume Members/live, autoridade atual/guarda, CAS da política vista,
ordenação de comandos e snapshot imutável; Aprendizagem assume Core/policy helper,
BFF/UI/eco/TTL e documento SID. Root assume fachada S2S Auth da enumeração existente,
Coreleaf guarded-profile-discovery e Gateway. Essa enumeração só descobre IDs;
manage_consents continua fonte canônica por perfil, nunca o pagador ou UUID inferido.
Reutilizar own_parent_session e GuardianService; nenhum propósito Auth novo.
FAM115 preserva V1, não30/90adultlesson. Coorte47sem binding e nova continuidade
comercial continuam gates. Funnelstaging61 foi lido17:10UTC: venda desligada.
Sem aulas, gravações, cobrança, mensagens ou provedores reais nesta revisão.

### Encerramento solicitado — revisão Família115–121,05/12/2026

A direção pediu concluir o bloco em curso e parar; depois corrigiu o destino para
staging REMOTA, deixando a staging LOCAL como está. Não mover/renomear/resetar essa
branch nem incorporar seus lotes inéditos Jornada/Escola. A prévia isolada apresentou
44 caminhos em conflito (incluindo migrations), sem alterar qualquer árvore.

Root fechou115tipos/fachada/fixture,117autoridade/gravação e complementos119;118
memória já foi revisado e commitado.120Helpdesk tem37/134PG,121Pensa/Zappy89/654;
Root repetiu15/61 e fixture2/14. SemnovoAuthpurpose, DDL, inferência real ou ativação.
As duas frentes encerraram suas reservas; nenhuma tarefa seguinte foi iniciada.

Última composição publicada antes do fechamento:824eef5416; SQL47552816970 passou
12serviços, incluindo3casos Auth/Members115. Tipos/interface falharam e foram
ajustados no código, exigindo nova execução. A repetição local Auth115 morreu no
boot do Hub aos120s antes dos casos; não foi marcada verde nem teve prazo ampliado.
Último runtime conjunto verificado:61c; sem nova implantação manual pela coordenação.

Integração remota de encerramento recebe também c02a3e6e46 e ancestrais (limpeza das
gravações/navegação) para preservar o remoto. Não constitui fullreview desses lotes.
Revisão remanescente da etapa2AI/financeiro/Marketing, CI completo, desempenho,
aceite operacional e os cortes privados devem ser retomados expressamente depois.
Relatório e ponto de retomada:docs/implantacao/revisao-familia-2026-12-04/README.md.

Integração de encerramento485f7a3737 preserva policySnapshot e guard de replay117
junto com purge recebido no remoto. Os três conflitos foram conciliados; fixtures
novas declaram admissão real antes do ACK e fonte de papel controlada, sem fallback.
Provas focais18/47Members e12/63Core passaram; SQL da limpeza e CI completos seguem
pendentes. A branch staging local não foi movida, renomeada, resetada ou mesclada
pela coordenação. Outras frentes continuam trabalhando nessa branch separadamente.

## Frente Família final (05/12/2026, noite): aviso de coordenação

- **Oficinas da escola (Fase 4 do plano da frente) esperando a junção.** Elas usam o que a Etapa 4
  publicou na `origin/staging` (venda, grupo, escopo de educador, plano de conteúdo). A `staging`
  local (`f7cac71985`) está 322 commits atrás da remota e tem 194 próprios. A frente não juntou por
  conta própria: espera a junção da coordenação, com as migrations renumeradas.
- **Migrations desta frente na remota:** members `0260_windy_steve_rogers`, `0261_watery_lightspeed`,
  `0262_hot_king_cobra`, `0263_salty_magik`. Colidem em número com as 0260+ da Escola local. Vale quem
  publicou primeiro.
- **Corte do ramo dos pais do Kids, fase 1** (`4a2ec1fa`): saíram do Kids as telas e o BFF da área
  dos pais, e os endereços antigos levam ao Família. A fase 2 (tipo de sessão `parent`) vem depois
  das 12 h.
- **Railway:** `STUDIO_AI_CALLBACK_ORIGINS` (members) precisa incluir a origem do Família.

## Junção da origin/staging na staging local (06/12/2026, frente Família final, com autorização dela)

- A `staging` local avançou por fast-forward até `6efc49f122`. O merge `91eb61c528` traz a
  `origin/staging` até `c00ce7c39e`; o commit seguinte renumera as migrations da Escola.
- **Migrations renumeradas** (o número publicado na remota fica; o SQL não mudou):
  - members: as locais 0254 a 0275 viraram 0264 a 0285;
  - hub: as 0033 e 0034 `school_hub_origin` viraram 0034 e 0035.
  - Os `when` ficaram acima do maior remoto.
  - A tabela está em `docs/implantacao/escola/README.md`, seção "Renumeração na junção".
- **Provas:** `db:generate` não gera nada; o Postgres do zero aplica tudo (286 no members, 36 no
  hub); na ordem de produção (remota primeiro) nenhuma migration é pulada e o schema fica igual ao
  do zero.
- **Pontos para revisão:**
  - a regra de público da aula combinada (Jornada única J4c com o curso dos pais do Família);
  - a F6 (fonte Escola por perfil na Conta dos pais do Kids) não foi levada ao Família;
  - `live-review-round2` tem 1 falha que já existia na remota.
- O CI completo da staging local não rodou (ela não vai à remota). Typecheck e suítes ficam para
  a próxima publicação pela coordenação.

## Oficinas da escola, E-1 (06/12/2026, frente Família final, staging local)

- O módulo Oficinas do contrato da escola entrou na `staging` local em `056b95186e` (ff-only, sem
  push).
- **Migration:** a Institutions `0025_school_workshop_limits` (gerada) fica com este número. Ela
  acrescenta `contract_modules.workshop_limits` e a CHECK `contract_modules_workshop_limits_check`.
- **Provas:**
  - `tests/db/isolation` passou com a migration num Postgres descartável (66 testes);
  - os testes de serviço, rota, Core e Admin passaram;
  - typecheck e suítes inteiras ficam para o CI da próxima publicação.
- **Core:** `SCHOOL_MODULE_LIBRARY_SLUGS` agora cobre só os módulos que são biblioteca
  (`SchoolLibraryModule`).
- **Detalhe:** `packages/institutions/CLAUDE.md`, seção "O módulo Oficinas no contrato da escola".
- **E-2 (delegação de educador), em `9cbf9596fd`:** migrations Institutions `0026_e2_educator_delegations`
  (gerada) e `0027_e2_educator_delegations_rls` (custom). Rota interna nova no gateway:
  `POST /institutions/internal/school-workshops/authority`, só do HMAC `members`.
- **E-3 (escolha do conteúdo), em `f62ad0538b`:** migrations Institutions `0028_e3_workshop_offerings`
  (gerada) e `0029_e3_workshop_offerings_rls` (custom). Rotas internas novas no Members, só do HMAC
  `institutions`: `GET /members/internal/school-content/workshop-courses[/:courseId]`.
- **E-4 (agenda com reserva), em `c21a98a229`:** migrations Institutions `0030_e4_workshop_offerings_institution`
  (índice único, gerado à parte porque no mesmo arquivo a FK vinha antes do índice),
  `0031_e4_workshop_schedules` (gerada) e `0032_e4_workshop_schedules_rls` (custom).
- **E-5 (turma do live da escola), em `89536363c1`:** migrations Institutions
  `0033_e5_schedule_materialization` (gerada) e `0034_e5_schedule_materialization_rls` (custom).
  Members sem migration (o dono mora no documento da turma). Rotas internas novas no Members, só do
  HMAC `institutions`: `POST /members/internal/school-workshops/materialize|cancel`.
- **E-6 a E-10 (06/12/2026), até `1b416402a7` e o teste de carga:** sem migration nova. Members:
  quem conduz pelo app Escola (delegação conferida no Institutions, 5 s), a vaga da escola pelo
  perfil, a sala de aula online (câmera trancada, vez com prazo), o projeto por escola e turma e a
  ajuda por `/members/live/school/workspaces`. member-shell: o escopo `school` da sala. Escola: a
  área Oficinas e a sala de quem conduz. Gravação nas turmas da escola: desligada até a decisão de
  quem autoriza (a família, recomendada, ou a escola).

## Hub, achados 1 e 2 (06/12/2026, frente Família final, origin/staging)

- O Estúdio livre e a oficina gravam quem publicou (`general_content_subjects`, na transação do
  tópico); o autor do jogo escondido volta a pedir revisão. Detalhe no `packages/hub/CLAUDE.md`.
- **Migration Hub `0034_general_subjects_studio_backfill` (custom, só dados): COLIDE em número com
  as Hub 0034 e 0035 `school_hub_origin` da Escola na staging local** (renumeradas na junção de
  06/12). Vale quem publicou primeiro: na próxima junção, as da Escola passam a 0035 e 0036, com o
  `when` acima do maior remoto, como na junção anterior.
