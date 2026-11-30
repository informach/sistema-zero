# Famílias e Escolas: controle

> **Nova autorização da direção, 29/11/2026:** implementar a fase 1 completa da nova proposta, conforme o planejamento e o levantamento da staging corrigida. A pausa histórica abaixo não impede essa execução. O controle vigente é [Execução da fase 1](../implantacao/fase-1/README.md), com [21 tarefas e provas](../implantacao/fase-1/execucao.json). Não retomar o lote 20 automaticamente. O quadro antigo permanece como histórico dos lotes 1–19.

> Atualize este arquivo a cada tarefa concluída, e não só no fim do lote. Ele vai no mesmo commit do código.
> Detalhe de cada lote (arquivos, peças a reaproveitar, cuidados): [PLANO.md](PLANO.md), seção 6.

## Como retomar

### Revisão posterior autorizada pela direção · 29/11/2026

**Fechamento da análise:** 13 achados de código, infraestrutura e QA corrigidos e integrados na staging; os quatro grupos de tipos dos 14 pacotes passaram no GitHub (`46306415376`). O [relatório](revisao-staging-fase1/relatorio.md), o [leitor](revisao-staging-fase1/index.html) e a matriz das 21 tarefas P1 registram provas, reaproveitamento, substituições, migrações e aceite. As notas abaixo preservam a cronologia; não representam o estado final de cada commit. Aprovação global e implantação devem ser conferidas no [CI canônico da staging](https://github.com/informach/sistema-zero/actions/workflows/ci.yml?query=branch%3Astaging).

**Complementos da validação global:** o toggle nativo de Institutions estava ativo; foi desligado com leitura posterior e a nova guarda real conferiu os 21 serviços. O workflow exige essa condição antes de configurar e publicar; a fonte literal foi preservada e o plano real teve zero alterações. O scanner dos cursos passou a respeitar snapshots privados, mantendo texto público, 70 manifestos e timeout. Os testes focados passaram; nova aprovação global continua necessária.

**Integrações finais:** expectativa SQL do calendário financeiro alinhada a `fundingBusy:false`, mantendo comparação exata (9 testes, 0 falhas, 21 verificações); gerador do leitor corrigido para preservar CSS/JavaScript, com validação de HTML/JSON incluída no verificador documental. Código de aplicações permanece congelado desde `dac9c0929`; os ajustes seguintes são de testes/documentação. Nenhuma tarefa nova da fase 1 é declarada implementada por esta revisão. Manter a pausa da sequência antiga e usar o levantamento P1 para o trabalho seguinte.

O pedido posterior é revisar/corrigir os lotes1–19 e levantar o delta da staging para a nova fase1 familiar. Não iniciar o lote20 antigo. As correções oficiais18/19 (`618c2ce37`/`becc5f75f`) e a staging posterior `a6ac0178f` foram incorporadas à revisão em checkout isolado, preservando a árvore compartilhada.

Primeiro conjunto de correções: protocolo institucional versionado por fonte, fila/reconciliação, autorização nominal por criança e tratamento do legado, escopo/ordem de locks na moderação, evidência incompleta e contrato do cartãoKids. Provas locaisSQL: Auth9/9, Institutions49/49, Hub6/6 e Members0071/1; regressões de aplicação/HTTP/BFF/UI registradas na rodada. A compilação e a suíte completa ficam com o CI, ainda sem resultado deste conjunto nesta edição. Integração financeira da revisão continua em andamento em commit separado; nenhuma fase1 nova foi liberada.

Consultar `.compozy/tasks/familias-escolas-staging-fase1/reviews-001/` e o relatório/levantamento local em `docs/familias-e-escolas/revisao-staging-fase1/`. A implantação Auth/Institutions/Gateway exige a troca coordenada documentada nosCLAUDEs. Somente staging; produção não foi autorizada. O histórico original abaixo fica preservado.

Primeiro conjunto publicado em `6d2df72f7`; CI `46301850494` encontrou um teste da área ainda
interceptando a antiga RPC. A revisão corrigiu também a retomada do Mural após retirada503;
regressão da área13/13, matrícula41/41 e SQL49/49 verdes. O conjunto financeiro seguinte fecha
cancelamento antigo incerto, vaga extra, estorno confirmado e exclusão mútua de crédito/estorno
na captura. Provas finais: crédito21/21, estorno10/10, primeira cobrança8/8, Funnel40/40,
Admin2/2 e arquivoSQL16/16. O workflow complementar de tipos antecipa erros nos14 pacotes
afetados em runners separados; não cancela a validação em andamento nem substitui o CI
completo. Nenhuma venda nova ou promoção de produção foi liberada por esses testes focados.

### Histórico da frente dos lotes

- **Lote atual:** 19 no push. ⚠️⚠️ **PAUSA pedida pela Helena em 29/11/2026:** depois do Lote 19 com o CI verde, a frente PARA; ela vai ajustar a parte da família antes de seguir. NÃO começar o Lote 20 sem ela pedir.
- **Situação:** Lotes 0 a 11 na staging com o CI VERDE (run `46220919006`). Lote 12 no ar (`e76051e37`); o CI dele caiu SÓ num teste do Admin do Lote 11 (`institutions-bff.test.ts`), por vazamento de `mock.module` entre arquivos, consertado em `2b940d0f1`. Lote 13 revisado, indo para o push junto com este controle. O serviço `institutions` existe SÓ na staging do Railway (`3c791a84-6eff-49a1-b282-8953447eab9b`), com `RAILWAY_INSTITUTIONS_SERVICE_ID` no GitHub; a produção não tem o serviço nem as variáveis. ⚠️ Os runs são cancelados quando chega outro push (inclusive de outras sessões): conferir o run do último sha. ⚠️ A staging LOCAL fica atrás da remota (commits de outras sessões, com documentos delas sem commit na árvore): os pushes desta frente são montados sobre `origin/staging` com índice temporário e `commit-tree` (procedimento em `LEIA-PRIMEIRO.md`; no Git Bash, `MSYS_NO_PATHCONV=1` nos `git show origin/staging:.caminho`).
- **Próximo passo exato:** conferir o CI do push do Lote 19 (que leva também o conserto do Lote 18, `618c2ce37`) e consertar o que for desta frente até ficar verde. Depois, PARAR (pausa pedida pela Helena). Pendências que continuam valendo quando ela liberar: com o deploy da staging feito depois de um CI verde, rodar o seed do catálogo DENTRO do serviço, sem tirar a credencial do Railway (`railway ssh -s catalog -e staging -- sh -c 'cd /app/packages/catalog && bun scripts/seed.ts plan'` e, sem bloqueio, `apply`; a imagem do catálogo na staging, de 29/11 01:53, ainda não tinha as definições do Lote 13); conferir a marca do Mural dos Criadores depois da `0027` do hub; o teste de ponta a ponta na staging dos Lotes 11 e 14 a 19; e as decisões em aberto da Helena (seções dos lotes). O Lote 20 só quando ela pedir.
- **Trabalho sem commit:** nenhum desta frente depois do push do Lote 19.
- **Última atualização:** 28/11/2026.

## Legenda

`a fazer` · `em andamento` · `revisado` (testes, Biome e code-review feitos) · `commit` · `push` · `CI verde`

## Quadro dos lotes

| Lote | Nome | Estado | Commit | CI | Ressalvas |
|---|---|---|---|---|---|
| 0 | Preparação e registro | push | `de893bf4a` | verde | Só documentos; o push levou junto 18 commits de outras sessões (docs da LG05 e `palco-gravacao`, testes do pacote verdes). |
| 1 | Papéis em um lugar só | push | `2e04fa2bb` | verde | Typecheck de core, auth e api-gateway fica com o CI. Cerca de 90 arquivos ainda têm cópia da lista e migram quando o pacote for mexido. |
| 2 | Chaves dos pais e interruptor da IA | push | `4a36ab61d` | verde | Typecheck de core, members, api-gateway, member-shell e community-kids fica com o CI. |
| 3 | Sequência sem perda, conversas e aviso | push | `f5f99588c` | verde | A lista de conversas foi para o Lote 20; as chaves do ranking e do Clube, para os lotes 12 e 17. Typecheck de core, members, member-shell, community-kids, community e api-gateway fica com o CI. Telas não conferidas no navegador (exigem login e banco). |
| 4 | Tempo de uso com limite (B12) | push | `00ec0af8d` | verde | O tempo conta na área da criança e nos jogos do Mural (`/jogar`); o Arquipélago tem o tempo livre dele. O limite fecha a tela (o servidor não recusa as outras rotas). Typecheck de core, members, member-shell, community-kids e api-gateway fica com o CI. Telas não conferidas no navegador (exigem login e banco). |
| 5 | Habilidades no manifesto | push | `72a307f46` | verde | Typecheck de core, members e Admin fica com o CI. O campo do Admin não foi conferido no navegador (exige login e banco). Objetivos e questões ainda sem seletor no editor (entra no Lote 6). |
| 6 | Soma e habilidades da semana (B5, B6) | push | `a311e925f` | verde | Typecheck de core, members, member-shell, Kids, Admin e borda fica com o CI. Telas da área dos pais e do Admin não conferidas no navegador (exigem login e banco). A dica de cada habilidade aponta uma aula do curso para pais: proposta para a Helena conferir. |
| 7 | Moderação com retorno e recurso | push | `ba002a14f` | verde | Suítes inteiras, typecheck e e2e ficam com o CI. Telas não conferidas no navegador (exigem login e banco). ⚠️ O teste `community-kids/tests/kids-space-content.test.tsx` quebrou com os avisos da equipe no Clube e no Mural (as fixtures não respondiam `/api/hub/my-moderation`); outra sessão consertou em `d90c1db25`. |
| 8 | Promessa nova nas páginas | push | `585171837` | verde | Só texto. Testes de navegador e typecheck ficam com o CI. Páginas não conferidas no navegador. |
| 9 | Serviço `institutions`, isolamento e bateria | push | `0dd6434e3` | verde | Bateria verde em Postgres 16 descartável (provada por mutação). Typecheck e suítes ficam com o CI. Rotas só da equipe; o espaço da instituição ganha rotas no lote 10. |
| 10 | Vínculos, claim e cabeçalho | push | `59017f10f` | verde | Teste de banco verde em Postgres descartável; typecheck e suítes ficam com o CI. As rotas internas do auth entram na borda no lote 11. O motivo do "entrar como" ainda não é guardado (lote 11). |
| 11 | Admin, grupo Instituições (A1, A8) | push | `1866412f1` | verde | Bateria verde em Postgres descartável; typecheck, suítes e e2e ficam com o CI. O e-mail do convite só sai depois do deploy do Messaging rodar o seed. Telas não conferidas no navegador (staging). |
| 12 | Degrau da família e travas | push | `e76051e37` + `2b940d0f1` | testes verdes; typecheck no push do Lote 14 | Trava negativa (ninguém perde acesso: 24 tipos de matrícula no teste). Os testes passaram no run `46232644666` (inclui o conserto `2b940d0f1` do Admin); o typecheck recusou um tipo no `ranking-not-in-plan.test.ts`, consertado no push do Lote 14. Telas do Kids ainda mostram Arquipélago e Mural (recusa no clique; lotes 15 e 17). |
| 13 | Catálogo e compra | push | `7ea8d54ef` | testes e e2e verdes; typecheck no push do Lote 14 | Nenhuma oferta de hoje mudou (o teste do seed congela as 13 anteriores). Run `46232644666`: suítes e e2e verdes; o typecheck recusou dois `toEqual` do `catalog-seed.test.ts`, consertados no push do Lote 14. Seed NÃO aplicado na staging (o deploy não roda seed). |
| 14 | Página do código e inscrição (B1, B3, B4, E1) | push | `378b1a876` | testes verdes; typecheck a conferir | E1, B3 e B4; B1 fica para o Lote 28. Os testes passaram no run `46247189900` (no `94c46cf67`, que inclui o lote); os runs seguintes foram cancelados por pushes de outras sessões antes de o typecheck terminar. O build do Kids recusou um tipo do member-shell (`source.enrollment` opcional), consertado por outra sessão em `94c46cf67`. Bateria de isolamento verde em Postgres descartável. Termo do plano pelo código para a Helena conferir. |
| 15 | Conta e Planos (B8, B9) | push | `3d321857c` | a conferir no push do Lote 16 | Lote de dinheiro. Troca na hora só para subir; o resto vira pedido guardado. O run `46253036145` foi cancelado nas suítes por pushes de outras sessões; o e2e do Kids recusou um tipo em `conta-planos.test.tsx`, consertado por outra sessão (`c51f0a8c6`). Termos do plano pelo código e do perfil extra para a Helena conferir. |
| 16 | Cortesia e contagem (E6) | push | `40bff7974` + `fffc5d54b` | a conferir no push do Lote 17 | A instituição vê só o número de famílias que pagam pelo código; a cada 20, uma cortesia. O run `46261705727` caiu no build do Kids por um tipo no `codigo-cortesia.test.tsx` (consertado em `fffc5d54b`) e por erros de outra sessão (bloco de aula do Molda: `MOLDA_GATE_NOT_SUBMITTED`, conformidade do Molda e o contrato Python do studio-runtime). Os runs seguintes foram cancelados por pushes de outras sessões. `KIDS_COMMUNITY_URL` criada no `institutions` da staging. |
| 17 | Mural da instituição (C4) | push | `f57a6a577` | a conferir no push do Lote 18 | Um servidor do hub por instituição, acesso pelo vínculo, um jogo em um mural só, a instituição tira do ar, a chave dos pais do Clube no hub. Migrations `0026`/`0027`/`0028` (hub) e `0007`/`0008` (institutions). |
| 18 | Conjuntos de aulas e motor de tarefa e plano | push | `1c9abfc38` + `618c2ce37` | vermelho no run `53c465612` (1 teste do Kids), consertado em `618c2ce37` | Conjuntos no members (Admin › Conteúdo › Conjuntos); a rota das evidências de vários perfis, só leitura; tarefa e plano no institutions com RLS, o resultado no fim do prazo com três fatos. Só API: a criança e os pais não veem nada novo. Migrations `0180` (members, em cima da `0179` de outra sessão) e `0009`/`0010`/`0011` (institutions). O CI pegou uma arrow genérica (`<T>(value: T) =>`) em `core/src/institutions/assignments.ts` que o `scanImports` em modo TSX do teste `mural-cards-no-runtime` do Kids lia como JSX; virou função comum. Nesse run o e2e do Kids (com `next build`) passou; o typecheck geral não chegou a rodar. |
| 19 | Área das instituições (D6, E2–E5, B10 e a E6) | revisado | | | Contrato em `contratos/lote-19-area.md`. Sem migration e sem variável nova. A área das clínicas e dos projetos na comunidade adulta (`/instituicao`), a D6 no site (`/entrar`), a B10, "Quem acompanha", o plano na aba Progresso e o cartão do plano no Início da criança no Kids, e o link da visita da equipe no Admin. Bateria de isolamento 45 de 45 num Postgres descartável. |
| 20 | Recados da instituição (B11, C6, D5) | a fazer | | | |
| 21 | Computador da instituição e crachá (A4, C1) | a fazer | | | |
| 22 | Curso para educadores e visualizador (D1) | a fazer | | | |
| 23 | Site: clínicas e parceiras | a fazer | | | |
| 24 | Turmas, sala do professor e recados por turma (D2) | a fazer | | | |
| 25 | Tarefas com prazo e resultado (D3, D4, C2, C3, C5) | a fazer | | | |
| 26 | IA por ano escolar e botão do professor (A10) | a fazer | | | |
| 27 | Gestão da escola e Para escolas (A2, A6, B7) | a fazer | | | |
| 28 | Cadastro do aluno (A3, A5, B2) | a fazer | | | |
| 29 | Vagas pagas pela instituição | a fazer | | | |
| 30 | Contrato da grade e cobrança (A7) | a fazer | | | |
| 31 | Relatório da BNCC, nota e programa próprio (A9) | a fazer | | | |
| 32 | Ranking da escola (C7) | a fazer | | | |
| Final | Full review | a fazer | | | |

## Tarefas por lote

Marque `[x]` ao concluir. Toda tarefa de código inclui os testes dela. Todo lote termina com as tarefas de fechamento:

> **Fechamento de cada lote:** testes dos pacotes mexidos, um por vez · `bun run ci` · `code-review` em `high` no diff do lote · correções · telas conferidas no navegador · controle atualizado · commit por caminho · push conferindo o mesmo sha · CI acompanhado.

### Lote 0: preparação e registro
- [x] Especificação copiada para `especificacao/` (53 textos + anexo da BNCC de computação)
- [x] Fonte do Canvas e geradores copiados para `canvas/`, com os caminhos relativos ao repositório
- [x] Geradores conferidos do novo lugar (`texto.mjs` reproduz a especificação igual; `arrumar.mjs` não muda nada)
- [x] `canvas/` fora do Biome (`biome.json`)
- [x] `PLANO.md`, `REGRAS-DE-NEGOCIO.md`, `LEVANTAMENTO-DO-CODIGO.md`, `LEIA-PRIMEIRO.md`, `CONTROLE.md`, `canvas/README.md`
- [x] Memória local aponta para o controle
- [x] `bun run ci` (sem erro)
- [x] Commit (`de893bf4a`) e push

### Lote 1: papéis em um lugar só
- [x] Lista e grupos exportados de `packages/core/src/identity/index.ts` (`USER_ROLES`, `TEAM_ROLES`, `TEAM_ADMIN_ROLES`, `SUPERADMIN_ONLY`, `isUserRole`, `isTeamRole`), com teste
- [x] `packages/core/src/staff/index.ts` passa a importar dali
- [x] `packages/auth/src/domain/user/user.role.ts` reexporta do core; teste de que o enum do banco segue igual à lista
- [x] `gateway.config.ts`, `arquipelago-routes.ts` e `subscription-recovery-routes.ts` usam as constantes (153 trocas)
- [x] Teste da borda: nenhuma lista literal nos arquivos de rotas e todo papel citado existe (`tests/unit/role-lists.test.ts`)
- [x] Prova de que nenhuma rota mudou de regra: as 591 rotas resolvidas (com o Arquipélago) têm os mesmos papéis e situações antes e depois
- [x] Testes: core 3.669, auth 310 (88 de banco pulados), api-gateway 338, sem falha
- [x] `bun run ci` (sem erro)
- [x] `code-review` em `high`: 1 importante (o tipo de retorno do `staffRoles` ficou estreito e quebraria o typecheck do auth; corrigido com `string[]`) e 2 menores (comentário que dizia "lista única" cedo demais; teste ampliado para a pasta inteira e para lista guardada em variável), todos corrigidos e testados de novo
- [x] Commit (`2e04fa2bb`) e push

### Lote 2: chaves dos pais e interruptor da IA
- [x] Contrato `@sistemazero/core/parent-controls` (chaves, padrão, régua do limite, leitura do pedido), com teste
- [x] Tabela `parent_controls` no members (migration `0177` gerada; o `ALTER TYPE` repetido da 0176 foi tirado do SQL; carimbo `when` conferido acima da 0176), com todas as chaves da B12
- [x] Posse do perfil conferida em `kids_journey_earned`; o perfil-padrão das contas antigas (id = conta) também funciona
- [x] Política única `aiChatAllowed`, sem atalho por id; falha de leitura recusa
- [x] Aplicada no consumo (`scope: 'parent'`, sem gastar crédito), na pergunta nova ao Zappy (403), na reserva e no despacho de `studio-ai/usage` (403) e no `canGenerate` do Pensa
- [x] A descrição do jogo no Kids passa pela reserva de `studio-ai/usage` (403, cai no texto escrito pela criança); não precisou de mudança no BFF
- [x] A gamificação Kids traz `parentControls` e não mexe nas conquistas; as portas de IA do BFF (`readKidsCapabilities`, `isStudioZappyAllowed`) e o Estúdio do Kids (`aiChatOff`) conferem a chave: o Zappy e a descrição com ele somem, e o Pensa mostra o recado próprio (`KidsPensaAiOff`), nunca o de posto que falta
- [x] Rotas `GET|PUT /members/parents/children/:profileId/controls` (só a conta; suporte só lê) e as duas na borda (a política Kids já deixava só o responsável)
- [x] BFF `parentChildControls` (posse pela lista da conta e pedido pela régua do core) e a rota fina no Kids
- [x] Aba **Limites** na página do filho com a chave "Deixar <nome> conversar com o Zappy"
- [x] Testes: core 3.674, api-gateway 339, members 2.541, member-shell 2.941, Kids 1.764 (sem falha); SQL da 0177 provado num Postgres descartável (contêiner removido depois)
- [x] Biome sem erro nos arquivos do lote
- [x] `code-review` em `high`: 1 importante (tirar `ai` das capacidades fazia a Jornada pedir de novo um prêmio já ganho; agora as conquistas ficam e as portas conferem a chave) e 3 menores (a descrição com o Zappy continuava no Estúdio; o escopo dos pais virava "acabou por hoje" no BFF; perfil sem registro na Jornada dava 404 com "tente de novo": agora o auth decide a posse e a tela tem recado próprio), todos corrigidos e testados
- [x] Commit e push (`4a36ab61d`, montado sobre a staging remota sem tocar na árvore, porque outra sessão tinha documentos em andamento)

Arquivos do lote: `packages/core/src/parent-controls`, `packages/core/package.json`, `packages/core/tests/parent-controls.test.ts`; no members, `schema.ts`, `migrations/0177_parent_controls.sql`, `meta/0177_snapshot.json`, `meta/_journal.json`, a porta, o repositório, `application/parent-controls`, `members.routes.ts`, `studio-ai-usage.routes.ts`, `pensa.routes.ts`, `dtos.ts`, `server.ts`, `composition-root.ts`, `get-gamification.service.ts`, `mappers/views.ts`, `CLAUDE.md` e os testes (`helpers.ts`, `fakes/parent-controls-in-memory.ts`, `integration/parent-controls.test.ts`, `unit/studio-ai-usage-parent-controls.test.ts`, `db/parent-controls.repository.test.ts`); na borda, `gateway.config.ts` e dois testes; no member-shell, `clients.ts`, `lib/types.ts`, `routes/index.ts`, `CLAUDE.md` e o teste da rota; no Kids, `parent-routes.ts`, `crianca/[id]/child-client.tsx`, `_components/child-limits.tsx`, `api/parents/children/[id]/controls`, `components/kids/kids-pensa-ai-off.tsx`, `(app)/pensa/page.tsx`, `kids-journey-locked-product.tsx` (erro de digitação "suos"), `CLAUDE.md` e os testes `child-limits.test.tsx` e `parents-area.test.tsx`.

### Lote 3: sequência sem perda, conversas e aviso
- [x] Sai a compra do protetor: o members responde 410 `STREAK_FREEZE_RETIRED` (a rota fica para o app antigo receber a recusa clara), o serviço, o método do repositório, o preço e o erro de máximo saíram; o Kids e a comunidade adulta perderam o botão e a rota do BFF. Os protetores já guardados seguem valendo, sem devolução (regra 9 mudou, ver decisões)
- [x] Sequência como contador simples, sem perda: o domínio já não tirava nada (faltar recomeça a contagem; XP, moedas, conquistas e o recorde ficam); a frase "para manter o fogo aceso" virou convite ("o fogo ganha mais um dia") e o cartão do protetor diz que faltar não tira nada
- [x] Chave dos pais "Dias seguidos" na aba Limites ("Mostrar a sequência de dias para <nome>"); desligada, o fogo some do menu (computador e celular), do cartão da Jornada, do recorde em Meu perfil, do cartão do protetor e da comemoração da aula, e as conquistas de dias seguidos somem da vitrine, da comemoração e do quiz (`parentShowsStreak` no core: só `streak === false` esconde; `isStreakBadge` no member-shell)
- [ ] ~~Lista de com quem cada filho conversa~~: foi para o Lote 20 (hoje a criança só conversa com a equipe; a lista da tela é dos professores e profissionais das instituições)
- [x] Aviso para a criança no Início ("Seus responsáveis acompanham. Eles veem o que você faz aqui. É para ajudar você."), só em sessão de criança; na aba Limites, "<nome> sabe que você acompanha". O tempo de uso entra na frase no Lote 4
- [x] Corrigido também o erro de digitação "Suos próximos cursos" no Início
- [x] Testes: core 5 do arquivo, members 2.538, member-shell 2.941, Kids 1.775, comunidade adulta 125, `route-registry` da borda 29 (sem falha)
- [x] Biome sem erro nos arquivos do lote
- [x] `bun run ci` (sem erro; só os avisos que já existiam)
- [x] `code-review` em `high`: 2 importantes (duas chaves gravando juntas podiam deixar a tela diferente do salvo, agora uma grava por vez; a comemoração anunciaria "Semana em chamas" com a sequência escondida, agora as conquistas de dias seguidos somem também da vitrine e do quiz) e 3 menores (a barra do celular ficava sem número sem o fogo, agora o XP fica; "não tira nada" virou "a contagem recomeça, e nada do que você ganhou sai"; o comentário da borda dizia que a compra existia), todos corrigidos e testados
- [x] Commit e push (`f5f99588c`)

Arquivos do lote: `packages/core/src/parent-controls/index.ts` e o teste; no members,
`gamification.errors.ts`, `error-handler.ts`, `members.routes.ts`, `composition-root.ts`, `coins.ts`,
`gamification-repository.port.ts`, `gamification.repository.ts`, `buy-streak-freeze.service.ts`
(apagado), `CLAUDE.md` e os testes (`helpers.ts`, `fakes/in-memory.ts`, `integration/gamification`,
`integration/privileged-coins`, `unit/catalog-conformance`); no member-shell, `streak-widget.tsx`,
`celebration.tsx`, `routes/index.ts`, `server/clients.ts`, `lib/types.ts`, `lesson-player-context.tsx`, `lesson-ui/quiz.tsx`, `lib/badge-info.ts` e `CLAUDE.md`;
na borda, o comentário em `gateway.config.ts`; no Kids, `streak-protection.tsx`, `creator-journey-card.tsx`, `badge-showcase.tsx`, `family-watch-notice.tsx`
(novo), `(app)/page.tsx`, `(app)/perfil/page.tsx`, a página e o cliente da aula, `child-limits.tsx`,
`lib/gamification-prices.ts` e `api/members/gamification/streak-freeze/buy` (apagados), `CLAUDE.md`
e os testes (`parent-streak.test.tsx` novo, `child-limits`, `journey-canonical-ui`); na comunidade
adulta, `progresso/progress-client.tsx`, a rota `api/members/gamification/streak-freeze/buy` (apagada)
e `CLAUDE.md`.

### Lote 4: tempo de uso com limite (B12)
- [x] Contrato no core (`@sistemazero/core/usage-time`): batimento de 15 s, concessão de 20 s, um relógio por perfil com o id da aba (duas abas não contam em dobro, só a pausa da aba que bateu por último para o relógio, aba fechada conta no máximo 20 s), divisão pela meia-noite de São Paulo, `usageStatus` (aviso nos últimos 5 min, fecha em 0), os últimos 7 dias e "4 h 10 min"
- [x] Tabelas `usage_time_days` (segundos por perfil e dia, teto de 86400) e `usage_time_clocks` (o relógio, a aba que bateu por último e a trava), migration `0178`, carimbo acima da `0177`; SQL provado num Postgres descartável (trava com dois batimentos juntos, meia-noite, pausa de outra aba, teto, CHECK)
- [x] Rotas no members: `POST /members/usage/heartbeat` (só a criança na sessão dela conta; equipe e suporte recebem o estado neutro), `GET /members/usage/today` e `GET /members/parents/children/:profileId/usage` (posse pela régua das chaves); na borda, três rotas novas (a política Kids já cobria os caminhos; teste acrescentado)
- [x] A exclusão de conta apaga também `parent_controls` (lacuna do Lote 2) e as duas tabelas do tempo; provado no teste de purga em banco real
- [x] BFF: `usageHeartbeat`, `parentChildUsage` e `getUsageTodayReadonly`; rotas finas no Kids
- [x] Área da criança: `UsageGuard` (pela peça `UsageChrome`) no layout e na página dos jogos do Mural (`/jogar`), batimento com a área visível, pausa ao esconder (com `keepalive`), aviso uma vez por dia nos últimos minutos e "O tempo de hoje acabou" num diálogo do topo (acima de qualquer janela aberta, sai da tela cheia, Esc não fecha; os editores ficam montados e salvam sozinhos), que confere o dia a cada minuto e na volta da aba
- [x] Aba Limites: "Tempo de uso" com os 7 dias e hoje, o "Limite por dia" (de 15 min a 12 h) e "Avisar <nome> 5 minutos antes de o tempo acabar"; o aviso para a criança passa a citar o tempo
- [x] Testes: core 17 (novo), members 2.545, member-shell 2.944, Kids 1.783, borda 340 (sem falha); `tests/db` do tempo e da purga num Postgres descartável
- [x] Biome sem erro nos arquivos do lote
- [x] `bun run ci` (sem erro; só os avisos que já existiam)
- [x] `code-review` em `high`: 3 importantes (a pausa de uma aba escondida parava o relógio da aba em uso, agora só a pausa da aba que bateu por último para; os jogos do Mural escapavam do limite, agora contam e fecham; a promessa "o trabalho é salvo" ficou como está porque todos os editores da área da criança salvam sozinhos e continuam montados) e 4 menores (a tela fechada pelo batimento não parava o relógio; a aba escondida fechava sozinha pelo prazo local; a tela de fim ficava atrás de janelas abertas e da tela cheia; um comentário fora do lugar), corrigidos e testados
- [x] Commit e push (`00ec0af8d`)

Arquivos do lote: no core, `src/usage-time/index.ts` (novo), `package.json` e
`tests/usage-time.test.ts`; no members, `schema.ts`, `migrations/0178_usage_time.sql`,
`meta/0178_snapshot.json`, `meta/_journal.json`, `usage-time-repository.port.ts`,
`usage-time.repository.ts`, `application/usage-time/usage-time.service.ts`, `dtos.ts`,
`members.routes.ts`, `composition-root.ts`, `user-data-purge.repository.ts`, `CLAUDE.md` e os testes
(`helpers.ts`, `fakes/usage-time-in-memory.ts`, `integration/usage-time.test.ts`,
`db/usage-time.repository.test.ts`, `db/user-data-purge.test.ts`); na borda, `gateway.config.ts`,
`CLAUDE.md` e os testes `route-registry` e `kids-access-policy`; no member-shell, `clients.ts`,
`routes/index.ts`, `CLAUDE.md` e `tests/usage-time-routes.test.ts`; no Kids, `usage-guard.tsx`,
`usage-chrome.tsx`, `family-watch-notice.tsx`, `(app)/layout.tsx`, `jogar/[id]/page.tsx`, `child-limits.tsx`, `server/members.ts`, as rotas
`api/usage/heartbeat` e `api/parents/children/[id]/usage`, `CLAUDE.md` e os testes
`usage-time.test.tsx` e `parent-streak.test.tsx`.

### Lote 5: habilidades no manifesto
- [x] Habilidades e códigos da BNCC em `packages/core/src/skills` (`SKILL_IDS`, `SKILLS` com as três faces e os códigos, `isSkillList`; teste `core/tests/skills.test.ts`)
- [x] Campo `skills` opcional na seção (`LessonSection`), no objetivo (JavaScript e Python) e na questão do quiz, com os validadores do core (`validateLessonSections`, `isLearningManifest`, `isSectionCompletion`, o esquema do objetivo Python, `isManifestQuiz`) e a régua do members (`validateQuizAuthoring`); o manifesto exportado leva a marcação da parte
- [x] Import (`learning-import.service.ts`) e DTOs (`learning.dtos.ts` e `dtos.ts`: sem declarar, o Elysia apagaria o campo do rascunho e a promoção para a produção o recusaria)
- [x] Vista da criança sem o campo (provado pelo caminho real: importar, publicar e abrir como aluno)
- [x] As revisões não dependem da marcação: a impressão do quiz, a revisão do bloco e a revisão da parte tiram `skills` (marcar não apaga tentativa nem resultado guardado); sem marcação, o JSON das revisões é o de antes
- [x] Cadê, Chave e Ilha do Farol: os manifestos não têm `skills` e a importação sem o campo é a de antes; os testes de importação desses cursos passam sem mudança
- [x] Admin: o campo "Habilidades que esta parte pratica" no editor da parte (`section-skills-field.tsx`), o tipo da questão e a importação de quiz em JSON com `skills`
- [x] Testes: core 3.698, members 2.547, Admin 1.121 (sem falha)
- [x] Biome sem erro nos arquivos do lote
- [x] `bun run ci` (sem erro; só os avisos que já existiam)
- [x] `code-review` em `high`: nenhum bug; 4 detalhes de mensagem para quem monta a aula. Corrigidos 3: a recusa da questão diz qual questão (`A questão q1: …`); o objetivo com habilidade errada recebe o recado das habilidades, não "Critérios de conclusão inválidos" (também no objetivo Python); o quiz em JSON do Admin recusa em português e nomeia o campo ("Pergunta 1 > habilidades"). O quarto fica como está: o rascunho aceita a lista vazia (o esquema do rascunho é solto de propósito) e a publicação a recusa dizendo a questão. Testes de novo verdes
- [x] Commit e push (`72a307f46`)

Arquivos do lote: no core, `src/skills/index.ts` (novo), `package.json`, `src/learning/index.ts`,
`section-progression.ts`, `python-project-checks.ts`, `manifest-quiz.ts`,
`authoring-manifest-projection.ts`, `CLAUDE.md` e os testes `tests/skills.test.ts` e
`src/learning/skills-marking.test.ts`; no members, `learning.dtos.ts`, `dtos.ts`,
`learning-import.service.ts`, `section-progression.service.ts`, `domain/course/lesson-block.ts`,
`quiz.ts`, `block-revision.ts`, `CLAUDE.md` e `tests/integration/skills-marking.test.ts`; no Admin,
`section-skills-field.tsx` (novo), `lesson-section-authoring.tsx`, `lib/types.ts`,
`lib/lesson-block-import.ts`, `CLAUDE.md` e `tests/section-skills.test.tsx`.

### Lote 6: soma e habilidades da semana (B5, B6)
- [x] Marcar as habilidades no editor do Admin também nos objetivos (JavaScript e Python) e nas questões do quiz (o mesmo `SectionSkillsField`, com o rótulo de cada lugar)
- [x] Soma por criança lida dos registros: partes de aula concluídas (`lesson_section_progress.completed_at`) e objetivos cumpridos (o resultado de cada objetivo nas verificações, `lesson_evidence` `section_project`, só `payload->'results'` sai do banco), com a marcação da estrutura publicada de agora (`DrizzleLearningRepository.skillFacts` e a conta pura `childSkillsView`); cada objetivo conta só na PRIMEIRA vez que passa (`passedBefore`: o que já tinha passado antes do que foi lido não conta de novo), e as leituras guardam as linhas mais novas quando passam do teto de 2.000
- [x] Item novo no `GetChildrenStatsService`: `skills` (semana, mês civil de São Paulo e o fato da habilidade da semana); leitura falha vira `null` e nunca derruba a área dos pais nem o e-mail
- [x] Área dos pais: a frase "Esta semana" de cada filho ganha "Praticou …" (Início e Família), o cartão "Habilidade da semana de <nome>" no Início (o fato, "Como apoiar" e a aula do curso para pais) e "O que <nome> praticou neste mês" em barras na aba Progresso; e-mail semanal com "Praticou …", a habilidade da semana e a dica
- [x] Tela "Mapa de habilidades" em Conteúdo, no Admin (`/admin/mapa-de-habilidades`): as seis habilidades com as três faces, os códigos da BNCC e a dica; e a marcação de cada curso da comunidade escolhida (partes, objetivos e questões marcados das aulas publicadas e as marcas por habilidade), pela rota nova `GET /members/admin/skills/coverage` (equipe, na borda `members-admin-skills-coverage`)
- [x] Core: a dica "Como apoiar" e a aula do curso para pais de cada habilidade (`support`, `parentLesson`), os tipos da vista (`ChildSkillsView`) e as frases (`skillPracticeText`, `skillHighlightSentence`, `skillTimesLabel`)
- [x] Testes: core 3.700, members 2.557, Admin 1.122, Kids 1.788, borda 343, member-shell 2.948 (sem falha); o SQL da soma e o da cobertura em Postgres 16 descartável (`tests/db/learning-migrations.test.ts`, 2 casos novos)
- [x] `bun run ci` (sem erro; só os avisos que já existiam)
- [x] `code-review` em `high`: 4 importantes, todos corrigidos e testados (inclusive o SQL de novo no Postgres): a rota do Admin morava numa pasta `coverage`, que o `.gitignore` da raiz ignora, e nunca entraria no commit (virou `/api/members/skills/marcacao`); reabrir um projeto antigo e verificar contava de novo objetivos já cumpridos e o fato da semana somava tentativas antigas (agora o objetivo conta só na primeira vez que passa); e as leituras com teto cortavam as linhas MAIS NOVAS (agora as mais novas ficam). E 3 menores: o link da dica abre a aula do curso para pais (o id pelo número, na página do Início, só nos cursos que a família tem), e dois comentários fora do lugar
- [x] Commit e push (`a311e925f`, montado sobre a staging remota sem tocar na árvore: outra sessão tinha subido `c6e21fab7` com os três documentos dela que estavam sem commit aqui, de conteúdo igual)
- [x] CI: faltou importar `getMyCourse` no `app/pais/page.tsx` do Kids (a página não tem teste; o typecheck acusaria). Outra sessão consertou em `e0dbd3377`. No CI desse commit (run 46199967516), "Testes dos pacotes web e serviços" passou (as suítes inteiras com os Lotes 5 e 6); o job parou antes do typecheck numa conferência de OUTRA frente (`check:pgzero-games` do Estúdio, "Qualification block catalog differs", da liberação gradual lg06). Typecheck dos Lotes 5 a 7 pendente até essa conferência voltar a passar

Arquivos do lote: no core, `src/skills/index.ts`, `tests/skills.test.ts` e `CLAUDE.md`; no members,
`domain/learning/skill-practice.ts` e `skills-coverage.ts` (novos), `domain/ports/learning-repository.port.ts`,
`drizzle/learning.repository.ts`, `drizzle/skills-coverage.repository.ts` (novo),
`application/children-stats/get-children-stats.service.ts`, `application/parent-report/send-parent-reports.service.ts`,
`interfaces/http/routes/admin.routes.ts`, `composition-root.ts`, `CLAUDE.md` e os testes
`tests/fakes/learning-in-memory.ts`, `tests/helpers.ts`, `tests/unit/skill-practice.test.ts`,
`tests/unit/skills-coverage.test.ts`, `tests/unit/parent-report.test.ts`, `tests/integration/children-stats.test.ts` e
`tests/db/learning-migrations.test.ts`; na borda, `gateway.config.ts` e `tests/unit/route-registry.test.ts`; no
member-shell, `src/lib/types.ts` e `CLAUDE.md`; no Kids, `app/pais/_components/child-skills.tsx` (novo),
`use-children-stats.ts`, `child-card.tsx`, `child-progress.tsx`, `parents-client.tsx`, `page.tsx`, `CLAUDE.md` e
`tests/parent-skills.test.tsx`; no Admin, `section-skills-field.tsx`, `section-completion-editor.tsx`,
`python-section-objectives.tsx`, `quiz-builder.tsx`, `lib/types.ts`, `server/members.ts`,
`app/api/members/skills/marcacao/route.ts` e `app/admin/mapa-de-habilidades/` (novos), `components/admin/nav.ts`,
`CLAUDE.md` e os testes `tests/section-skills.test.tsx` e `tests/nav.test.ts`.

### Lote 7: moderação com retorno e recurso
O que existia (levantamento de 28/11/2026): quem denunciava não recebia retorno nenhum; esconder, recusar ou
apagar não fechava a denúncia; o motivo não era gravado (só o recado do jogo do Mural Kids com motivo); o
autor não via a publicação removida (404) e não havia como pedir revisão.

Desenho (sem `ALTER TYPE`: vocabulário novo em texto com CHECK):
- hub, migration: `moderated_at` e `moderation_reason` em `threads` e `comments`; tabela `appeals` (um
  recurso por publicação, `open|accepted|denied`, nota da equipe); tabela `moderation_seen` (a última vez
  que a pessoa viu os avisos); índice de `reports` por quem denunciou.
- hub, regra: esconder, recusar ou apagar grava o motivo e a data e fecha as denúncias abertas daquele
  conteúdo; o desfecho para quem denunciou sai do status da denúncia e do estado do conteúdo (em análise,
  tiramos do ar, a equipe cuidou, não vai contra as regras); recurso só de publicação escondida ou recusada
  (apagada é final); aceitar volta o conteúdo ao ar.
- hub, rotas do aluno: `GET /hub/my-moderation` (denúncias com o desfecho, publicações tiradas do ar com o
  motivo e o recurso, e quantos avisos novos), `POST /hub/my-moderation/seen`, `POST /hub/{threads,comments}/:id/appeal`;
  rotas da equipe: `GET /hub/admin/appeals`, `POST /hub/admin/appeals/:id/resolve` (curingas da borda).
- borda, BFF e as duas comunidades: botão "Avisos da equipe" no Clube e no Mural (bolinha com novidade).
- Admin: aba "Recursos" na moderação e o motivo ao esconder ou recusar.

- [x] Hub: migration `0025_moderation_feedback` (gerada, sem drift, reescrita com `IF NOT EXISTS`; `when` 1795903277881, acima da 0024), porta e repositório (`recordContentModeration`, `resolveOpenReportsForTarget`, `listReportsByReporter`, `listModeratedByAuthor`, `createAppeal`, `listAppeals`, `findAppealById`, `resolveAppeal`, `getModerationSeenAt`, `markModerationSeen`), `ModerationService` (esconder, recusar e apagar gravam o motivo e fecham as denúncias; `listAppeals` e `resolveAppeal`), `ModerationFeedbackService` (os avisos da pessoa e o pedido de revisão) e as rotas; erros `APPEAL_NOT_FOUND` (404), `APPEAL_EXISTS` e `APPEAL_NOT_ALLOWED` (409). Testes: `tests/integration/moderation-feedback.test.ts` e o SQL em `tests/db/moderation-repository.test.ts` (Postgres 16 descartável)
- [x] Borda: `hub-my-moderation`, `hub-my-moderation-seen`, `hub-thread-appeal` e `hub-comment-appeal` (conta ativa, sem papel); a fila dos pedidos cai nos curingas `hub-admin-read` (staff+) e `hub-admin-write` (admin+); a criança alcança, os pais não (a política infantil já liberava `/hub/*`)
- [x] BFF e as duas comunidades: `hubMyModeration`, `hubMyModerationSeen`, `hubThreadAppeal` e `hubCommentAppeal` (sessão de suporte só de leitura recusada), os atalhos nos dois apps e o componente `ModerationNotices` ("Avisos da equipe", com a bolinha de novidade): no herói do Clube e ao lado da ordem do Mural, no Kids, e na faixa do espaço, na comunidade adulta. O aviso de denúncia do Kids diz que o resultado aparece em Avisos da equipe
- [x] Admin: aba "Pedidos de revisão" na moderação (voltar ao ar ou manter fora, com recado opcional) e o motivo opcional ao esconder ou recusar (`ReasonField` dentro da confirmação)
- [x] Testes dos arquivos mexidos verdes (hub: integração de moderação e retorno, 25; o SQL em Postgres 16 descartável, 6; borda: registro de rotas e política infantil; member-shell: o repasse; Kids: o botão; Admin: a aba) e Biome nos 43 arquivos do lote. As suítes inteiras, o typecheck e os e2e ficam com o CI: a suíte inteira do Kids foi interrompida aqui por falta de memória, e a Helena decidiu em 28/11/2026 que o pesado roda no GitHub
- [x] `code-review` em `high`: 4 importantes e 4 menores, todos corrigidos e testados (o SQL de novo no Postgres). Importantes: o motivo do comentário não chegava ao hub (a rota do Admin ignorava o corpo); decidir o pedido não era atômico (agora o pedido é reservado ANTES de o conteúdo mudar, e se o conteúdo sumiu no meio o pedido vira negado); aceitar o pedido de algo recusado antes de publicar não fazia o que a aprovação faz (agora sobe na lista e dá a recompensa do Clube); a exclusão da conta deixava os pedidos e a marca de visto. Menores: apagar sem motivo apagava o motivo dado antes (agora fica); apagar deixava o pedido aberto (agora fecha negado); o desfecho de quem denunciou mudava com o estado do conteúdo (agora a decisão fica gravada em `reports.outcome`, coluna nova na 0025, refeita); a fila de pedidos não seguia o filtro de espaço. E dois comentários fora do lugar
- [x] Commit e push (`ba002a14f`, montado sobre a staging remota com índice temporário e `commit-tree`: a remota tinha commits de outras sessões, e a árvore tem documentos delas sem commit que esses commits também mudam)

Arquivos do lote: no hub, a migration `0025` (com o snapshot e o journal), `schema.ts`,
`moderation.repository.ts`, a porta de moderação, `hub-errors.ts`, `error-handler.ts`, `dtos.ts`,
`moderation.service.ts`, `feedback.service.ts` (novo), `moderation.routes.ts`, `report.routes.ts`,
`composition-root.ts`, `CLAUDE.md`, os falsos e o `helpers.ts` dos testes, `tests/integration/moderation-feedback.test.ts`
(novo) e `tests/db/moderation-repository.test.ts`; na borda, `gateway.config.ts`, `route-registry.test.ts` e
`kids-access-policy.test.ts`; no member-shell, `routes/hub.ts`, `server/clients.ts`, `lib/types.ts`,
`components/hub/moderation-notices.tsx` (novo), `CLAUDE.md` e `tests/hub-moderation-feedback-routes.test.ts` (novo);
no Kids, os atalhos `api/hub/my-moderation`, `api/hub/my-moderation/seen`, `api/hub/{threads,comments}/[id]/appeal`,
`kids-space-sections.tsx`, `kids-space-content.tsx`, `CLAUDE.md` e `tests/moderation-notices.test.tsx` (novo); na
comunidade adulta, os mesmos atalhos e `comunidade/[slug]/space-view-client.tsx`; no Admin, `lib/hub-types.ts`,
`server/hub.ts`, `api/hub/admin/appeals` (novos), `moderacao/moderation-client.tsx`, `moderacao/reason-field.tsx` (novo),
`CLAUDE.md`, `tests/moderation-appeals.test.ts` e `tests/fixtures/moderation-appeals.fixture.tsx` (novos).

### Lote 8: promessa nova nas páginas
- [x] Textos do funil com "aprender a pensar criando jogos" (escritos pelo agente `copywriter` com as regras do lote, revisados aqui): home (subtítulo e meta) e compartilhamento; Desafio Kids (SEO, selo, subtítulo, seções do Farol e das habilidades, título da oferta, dúvidas, botão "Conhecer o Desafio"); Comunidade Kids (SEO, subtítulo, "Aprender a pensar, uma parte de cada vez."); presente; leitura do resultado do quiz (título "Aprender a pensar com escolhas, tentativas e orientação", botão pelo produto, frases sem "treinamento"; os 58 resultados conferidos por hash: desfazendo só essas trocas, cada um volta ao hash antigo); `docs/marketing/kids/posicionamento.md` (a promessa e as seis habilidades); `packages/funnel/CLAUDE.md`. Os h1 das ofertas e a copy adulta não mudaram
- [x] Guardas de copy do funil verdes (rodados aqui um arquivo por vez: `bio`, `comunidade-funnel`, `comunidade-offer-copy`, `desafio-offer-copy`, `referral-gift-copy`, `share-image`, `copy-vocabulario`, `copy-jornada`, `kids-vida`, `desafio-quiz`, `comunidade-quiz`); espelhos em Markdown regenerados; os testes de navegador ficam com o CI
- [x] `code-review` em `high`: nenhum bug; 4 menores corrigidos: sobrava "treinar a previsão" num resultado da Comunidade (virou "praticar"); `kids-vida` passou a reprovar a promessa antiga na leitura do resultado; `comunidade-funnel` passou a conferir o corpo inteiro da página e todos os textos de compartilhamento; a nota do `CLAUDE.md` do funil descreve a troca inteira e perdeu a frase antiga "continuam 9 a 17"
- [x] Commit e push (`585171837`, montado sobre a staging remota)
Levantamento (28/11/2026): a promessa antiga ("desenvolver/treinar habilidades cognitivas", "treinamento",
"funções executivas") aparece em ~30 pontos da copy Kids: home e compartilhamento, ofertas do Desafio e da
Comunidade, presente, leitura do resultado do quiz e `docs/marketing/kids/posicionamento.md:9`. Os h1 das
ofertas (autonomia, resolver problemas) ficam; a copy ADULTA não muda; nos 58 resultados aprovados do quiz sai
todo "treinamento/treinar/treino" (título da seção, botão, frases do formato e do fim), e o resto fica igual. Testes que fixam as frases antigas: `bio`,
`comunidade-funnel`, `desafio-offer-copy`, `referral-gift-copy` e os de navegador `comunidade-oferta` e
`presente`; espelhos em Markdown regenerados pelos scripts do funil.

### Lote 9: serviço `institutions`, isolamento e bateria
Levantamento (28/11/2026, molde `packages/referrals`): nenhum serviço usa ainda política de linha (RLS) nem papel sem
login; o mais próximo é a "cerca" por `set_config` + trigger do members (`pinta-causal-leases.ts:27`). Criar o
serviço no Railway não passa pelo apply automático (`scripts/ci/railway-config.mjs` só aceita atualização): o
serviço é provisionado à parte e o ID entra por variável do repositório (`RAILWAY_INSTITUTIONS_SERVICE_ID`, como o
helpdesk em `ci.yml`). Porta livre: 3016 (a 3012 colide entre referrals e marketing-app).

Desenho:
- Pacote `packages/institutions` (`@sistemazero/institutions`), porta 3016, schema `institutions`, tabela de
  migrations `institutions_migrations`; estrutura, env (Zod, produção exige `INTERNAL_API_TOKEN`), servidor
  (`/healthz`, `/readyz`, erro central, teto de corpo) e Dockerfile no molde do referrals.
- Isolamento: a migration cria o papel `institutions_tenant` (NOLOGIN, sem posse; `GRANT` de uso no schema e de
  leitura/escrita nas tabelas, `ALTER DEFAULT PRIVILEGES`) e dá o papel ao usuário que migra (o da aplicação).
  Toda tabela de instituição tem `institution_id`, `ENABLE` + `FORCE ROW LEVEL SECURITY` e a política
  `institution_id = nullif(current_setting('app.institution_id', true), '')::uuid` (USING e WITH CHECK).
  Ajudante único `withInstitution(db, institutionId, fn)`: transação com `set_config('app.institution_id', id,
  true)` e `SET LOCAL ROLE institutions_tenant`; nenhuma chamada HTTP dentro dela. As leituras da equipe do
  Sistema Zero (Admin) rodam fora do papel.
- Tabelas do lote: `institutions` (tipo escola|clinica|parceira, nome, slug, situação, modelo de contrato
  grade|codigo|programa), `institution_codes` (código da instituição), `invitations` (convite por e-mail com
  papel, token guardado só como hash, prazo), `staff_entries` (entrada da equipe no espaço, com motivo).
  Vocabulário em texto com CHECK.
- Rotas do lote: só as da equipe (criar, listar e ler instituição; criar código) e as de saúde; as rotas de quem
  trabalha na instituição chegam com os vínculos (Lote 10). Borda: módulo opcional no molde de
  `arquipelago-routes.ts` (sem `INSTITUTIONS_URL`, a borda fica igual; fora de `PROD_REQUIRED_SECRETS`).
- Bateria de isolamento (`tests/db`, `INSTITUTIONS_TEST_DATABASE_URL`, banco descartável): com o papel e a
  instituição B, nada de A aparece, gravar com `institution_id` de A é recusado e atualizar ou apagar A não
  afeta nada; sem instituição definida, o papel não vê nada. Roda no CI (passo próprio com banco criado antes).
- Railway: `.railway/services/institutions.json`, `variables.ts` (`common`, `extra.staging` e
  `extra.production`), `railway.ts`, `production-sources.ts`, `scripts/ci/railway-config.mjs`; CI: lista de
  serviços, `SVC_ID` por variável, redeploy quando o core muda, passo de testes de banco. Raiz: scripts
  `dev:institutions`/`test:institutions`, `scripts/dev.ts` e a tabela de portas do README.
- Na staging, esta sessão cria o serviço, o banco já existe (um Postgres, um schema por serviço), as variáveis
  (`DATABASE_URL`, `INTERNAL_API_TOKEN`, `APP_ENV`) e, no gateway, `INSTITUTIONS_URL` e
  `INSTITUTIONS_INTERNAL_TOKEN`; depois confere `rolsuper`/`rolbypassrls` do usuário (o isolamento só vale com
  o `SET LOCAL ROLE`).

- [x] Pacote, env, servidor, Dockerfile e CLAUDE.md (`packages/institutions`; vocabulário em `@sistemazero/core/institutions`: tipos escola|clinica|parceira, modos grade|codigo|vagas|programa com a grade só na escola, situações preparando|em_uso|pausada|encerrada, papéis gestao|coordenacao|professor|profissional, código da instituição e CNPJ conferido)
- [x] Migration com o papel, as políticas e as quatro tabelas; ajudante `withInstitution` (`0000` gerada; `0001_tenant_isolation` à mão: DOIS papéis, `institutions_tenant` e `institutions_staff` (a equipe, `USING (true)`), FORCE em todas; `withStaff` para o Admin; o espaço só ganha permissão tabela a tabela, a equipe por `ALTER DEFAULT PRIVILEGES`)
- [x] Repositórios, serviços e rotas da equipe, com testes (rotas `/institutions/admin/institutions`: listar, criar, ler, editar, código e entrada da equipe com motivo; o repositório do espaço não filtra por instituição de propósito: quem filtra é a política)
- [x] Bateria de isolamento em banco de verdade (`tests/db/isolation.test.ts`, 11 casos, verde num Postgres 16 descartável; provada por mutação: abrir a política dos convites derruba 5)
- [x] Borda: módulo opcional, com o teste de que sem a variável nada muda (`api-gateway/src/infrastructure/config/institutions-routes.ts` + `tests/unit/institutions-config.test.ts`: leitura pela equipe, escrita só admin, entrada da equipe pela equipe; URL ausente, inválida ou loopback em produção, ou token curto, desligam só estas rotas, a borda nunca cai)
- [x] Railway, CI e raiz (scripts, dev.ts, README) (`.railway/staging-services/institutions.json`, NUNCA `services/`: essa é a lista de produção; variáveis só da staging; o gate do Railway aceita o serviço; CI com o banco `institutions_ci`, `INSTITUTIONS_TEST_DATABASE_REQUIRED=1` para a bateria não se pular calada, `SVC_ID` por `RAILWAY_INSTITUTIONS_SERVICE_ID` e redeploy quando o core muda; raiz com `dev:institutions`/`test:institutions` e README. O serviço ficou FORA do `dev:up` padrão, como referrals e helpdesk)
- [x] Provisionar na staging (serviço, variáveis, gateway) e conferir o papel do usuário do banco (serviço `institutions` `3c791a84-6eff-49a1-b282-8953447eab9b` criado SÓ na staging, região us-west2, branch `staging`, build e deploy iguais ao arquivo; variáveis `NODE_ENV`, `APP_ENV`, `PORT`, `DATABASE_URL`, `INTERNAL_API_TOKEN`, `METRICS_TOKEN`; no gateway `INSTITUTIONS_URL` e `INSTITUTIONS_INTERNAL_TOKEN`, tudo com `--skip-deploys`; o primeiro build, antes do push, falhou como esperado. O papel do usuário do banco se confere no primeiro deploy: a migration `0001` cria os papéis e só passa com permissão para isso)
- [x] Commit e push (`0dd6434e3`, montado sobre a staging remota; o `.railway/variables.ts` juntado em três vias com a mudança de outra sessão)
- [x] No ar na staging (28/11/2026): deploy `82c892f7` SUCCESS com o `0dd6434e3`, migrations `0000` e `0001` aplicadas, `/readyz` verde. Conferido no banco da staging (só leitura, pelo container): o usuário da aplicação é o `postgres`, SUPERUSUÁRIO (o isolamento vale dentro dos papéis, como desenhado); `institutions_tenant` e `institutions_staff` sem login, sem superusuário e sem BYPASSRLS; as 4 tabelas com RLS e FORCE; as 8 políticas; no papel do espaço sem instituição marcada, 0 linha
- [x] `code-review` em `high`: 1 importante e 9 menores, todos corrigidos. O importante: o CNPJ alfanumérico da Receita (desde julho de 2026) era recusado, e agora `normalizeCnpj` o aceita, com o CHECK `^[0-9A-Z]{12}[0-9]{2}$` (a `0000` ainda não tinha ido a banco nenhum). Os menores: o token interno é aparado dos dois lados; token curto ou URL loopback no gateway desligam só as rotas; o teste da borda não depende de `.env` local; a bateria não se pula calada no CI; o código da instituição tira os hífens das pontas; o CLAUDE.md aponta `staging-services/`; o serviço saiu do `dev:up` padrão; a lista de variáveis é igual à do painel (o `SENTRY_DSN` entra quando for criado)

### Lote 10: vínculos, claim e cabeçalho
- [x] Tabela `institution_links` no auth (migration `0028_institution_links`, tabela nova; `subject_kind` account|profile, papéis do core com `aluno`, ano `ef1`…`ef9`/`em1`…`em3` só no aluno, estado `pending|active|ended`; único parcial entre os não encerrados; CHECK do prazo). Vocabulário novo em `@sistemazero/core/institutions` (`INSTITUTION_LINK_ROLES`, `INSTITUTION_GRADES`, `INSTITUTION_LINK_STATUSES`, a claim e o formato do cabeçalho)
- [x] Leitura na renovação, claim, `toClaims` (em TODA emissão, pelo `AuthTokenService`: login, renovação, entrada da criança, troca de perfil; claim `inst`, no máximo 10; leitura que falha não derruba o login)
- [x] Cabeçalho em `IDENTITY_HEADERS` e no resolver (`x-auth-institutions`, `id:tipo:papel[:ano]`; o que vem do navegador é removido; o aluno também leva)
- [x] Sessão do member-shell expõe os vínculos (`SessionUser.institutions`, lista vazia sem a claim)
- [x] Rotas internas: gravar, encerrar, checar na hora (`/auth/internal/institution-links*`; ⚠️ ainda FORA da borda: o consumidor `institutions`, por HMAC, nasce no lote 11)
- [x] Motivo no "entrar como" (`reason` opcional, 10 a 500; em branco vale como ausente; o texto não vai ao log, só o tamanho; guardar o texto na auditoria fica para o lote 11)
- [x] Implementado por um agente e revisado aqui; teste de banco dos vínculos verde num Postgres 16 descartável (8 casos)
- [x] Commit e push (`59017f10f`, montado sobre a staging remota)
- [x] `code-review` em `high`: 4 importantes e 2 menores, todos corrigidos. Regravar um vínculo apagava o estado e o fim (um aluno pendente virava ativo antes do bilhete; o fim do contrato sumia): agora regravar conserva o que não veio e `null` apaga de propósito. O fim podia ficar antes do início gravado: CHECK `institution_links_period_ck` (a `0028` foi gerada de novo, nada aplicado ainda). Arquivar o perfil não encerrava os vínculos e a checagem seguia dizendo "ativo": `archiveOwned` encerra na mesma transação e a checagem só vale para conta ativa e perfil não arquivado. A sessão de suporte levava os papéis do alvo (no modo escrita agiria como a gestora): agora não leva vínculo nenhum. Os menores: o motivo saiu do log; motivo em branco vale como ausente

### Lote 11: Admin, grupo Instituições (A1, A8)
Contrato da API combinado entre o serviço, a borda e as telas: `docs/familias-e-escolas/contratos/lote-11-api.md` (pessoas, convidar, reenviar, cancelar/retirar, consulta pública do convite e aceite com o e-mail igual ao do convite). Duas metades em paralelo, cada uma com um agente: o backend (serviço, consumidor HMAC `institutions` na borda, as rotas internas do auth na borda, o e-mail `institutions-staff-invite` no Messaging, variáveis do Railway) e as telas (grupo "Instituições" no Admin com lista, nova instituição e página da instituição; página `/convite/instituicao` na comunidade adulta). ⚠️ Sem push enquanto o CI dos Lotes 7 a 10 roda (um push novo cancela o run).

- [x] Grupo novo no menu do Admin ("Instituições" › "Escolas e parceiras", `/admin/instituicoes`; o tipo do id do grupo foi estendido)
- [x] Criar o espaço (lista com filtro por tipo e "Nova instituição": nome, tipo, como contrata em caixas de marcar só com os modos do tipo, CNPJ opcional e o e-mail de quem cuida, que recebe o convite de gestão na escola ou de coordenação na clínica e na parceira; se o convite falha, o recado leva à página da instituição). Ficaram fora da prancha A1: a coluna "Crianças" (o serviço ainda não conta) e o "Termo assinado" (ainda não há onde guardar o arquivo)
- [x] Convidar pessoas e aceitar o convite (serviço: convidar, reenviar com token novo, cancelar, retirar encerrando o vínculo no auth, consulta pública por POST e aceite com o e-mail igual ao do convite; migration `0002_invitation_people`; consumidor HMAC `institutions` na borda, restrito a 4 rotas por `allowedRouteIds`: as 3 de vínculo do auth e o envio do Messaging; e-mail `institutions-staff-invite` no seed do Messaging; página `/convite/instituicao` na comunidade adulta com entrar, criar a conta só com convite válido e aceitar)
- [x] Lista de pessoas; entrar no espaço com motivo (página da instituição no Admin: situação, códigos, pessoas com convidar, reenviar, cancelar e retirar, e "Entrar no espaço" com motivo de 10 a 500, registrada; a área das instituições ainda não existe)
- [x] Variáveis na staging (só staging, criadas antes do push, com `--skip-deploys`): no `institutions`, `GATEWAY_URL`, `COMMUNITY_URL` e `INSTITUTIONS_HMAC_SECRET`; no gateway, o MESMO `INSTITUTIONS_HMAC_SECRET` (conferido por impressão digital, sem mostrar). `.railway/variables.ts` igual ao painel
- [x] Commit e push (`1866412f1`, montado sobre a staging remota; o `.railway/variables.ts` juntado em três vias de novo)
- [x] Implementado por dois agentes em paralelo sobre o contrato `contratos/lote-11-api.md` e revisado aqui; bateria de isolamento com os convites (15 casos) verde num Postgres 16 descartável
- [x] `code-review` em `high`: 2 importantes e 5 menores, todos corrigidos (o contrato ganhou a seção "Acertos da revisão"). Importantes: convidar e aceitar numa instituição pausada ou encerrada (agora 409 `INSTITUTION_UNAVAILABLE` e estado público `unavailable`; regra `institutionReceivesPeople` no core); retirar uma pessoa podia encerrar o vínculo que outro convite aceito da mesma conta usava (agora só encerra o último, e a corrida do aceite só encerra o vínculo que ela criou). Menores: e-mail com acento decodificado e normalizado; quem cancela ou retira fica no log e o aceite tem auditoria na borda; quem foi retirado vê "este convite não vale mais" (estado `ended`); o token saiu do caminho (consulta por POST); o "Reenviar o convite" relê a lista. A metade das telas achou e consertou um defeito a mais: sem login, a página não conseguia ler o convite (a consulta exigia sessão)
- [x] No ar na staging (29/11/2026): o `institutions` subiu com o `1866412f1` (deploy `e3d33adf` SUCCESS, migration `0002` aplicada, boot com as variáveis novas). Outra sessão juntou o Lote 11 com o trabalho dela num merge (`b406ac8eb`, os mesmos consertos de tipo dos testes, por outro caminho) e consertou os tipos de dois testes do lote (`institution-people.service` e `people-routes`, em `e11323a5c`)
- [x] Conferência pela borda pública da staging (29/11/2026): `POST /institutions/invitations/lookup` com um token inventado responde 404 `INVITATION_NOT_FOUND`, e `GET /institutions/admin/institutions` sem login responde 401 (a borda chega ao serviço e a autenticação vale). O fluxo inteiro do convite no navegador segue pendente
- ⚠️ Resto conhecido: se a MESMA conta aceitar um segundo convite no mesmo instante em que alguém retira o primeiro, o segundo pode ficar aceito com o vínculo já encerrado (janela de milissegundos; registrado no CLAUDE.md do serviço)
- ⚠️ Fica para a dona decidir: hoje encerrar ou pausar a instituição não retira quem já está ativo

### Lote 12: degrau da família e travas
Implementado por um agente (29/11/2026) e revisado aqui. Régua pura em `@sistemazero/core/family-tier`: degraus `nenhum`, `instituicao`, `plano-pelo-codigo`, `completo`; só os dois do meio fecham Arquipélago, ranking/liga gerais e Mural dos Criadores (trava NEGATIVA: qualquer outra matrícula ativa abre). Constantes: `INSTITUTION_SOURCE_PREFIX = 'institution:'`, `CODE_PLAN_PRODUCT_SKU = 'plano-familia-codigo'` e `CODE_PLAN_OFFER_SLUG_PREFIX = 'plano-familia-codigo-'`. ⚠️ Para o lote 13: as ofertas do plano pelo código PRECISAM se chamar `plano-familia-codigo-mensal` e `plano-familia-codigo-6-meses` (o combo grava no snapshot os SKUs dos componentes, iguais aos do plano de R$ 97; quem distingue é o slug da oferta), nenhuma oferta de outro produto pode usar esse prefixo, e o perfil extra precisa entrar como neutro na régua. A visita permanente ao Mural é neutra (não abre nada, como hoje). Arquipélago: rota interna nova `/members/internal/arquipelago/degrau` (cache de 60 s, falha aberta), motivo de bloqueio REUTILIZADO `publico-desligado` (o contrato do jogo compilado não mudou). Hub: `fullPlan` no access-check. Teste de não regressão com 24 tipos de matrícula de hoje e 10 casos novos.

⚠️ Decisões para a dona ver: (a) a régua vale para a CONTA inteira, então qualquer outra matrícula ativa (até uma ferramenta avulsa ou a Comunidade adulta do responsável) abre as três coisas do Kids; (b) o motivo do Arquipélago para o plano pelo código é o mesmo "ainda não chegou nesta comunidade" de hoje; um recado próprio pede frase aprovada e a mudança do contrato do jogo.

- [x] Resolvedor do degrau no core
- [x] Trava do ranking geral e da liga
- [x] Chave dos pais "Deixar <nome> aparecer no ranking" na aba Limites (coluna `parent_controls.ranking`, já criada no Lote 2), valendo no ranking e na liga: feita depois da primeira revisão (o agente tinha deixado de fora). Desligada, a criança sai do ranking geral e da liga da semana corrente para todos, inclusive para ela (403 `RANKING_HIDDEN_BY_PARENT`, recado neutro "O ranking está desligado para você agora", sem "Tentar de novo"); só no Kids (o perfil-padrão antigo tem o id da conta); XP, sequência, conquistas e moedas seguem; a semana JÁ FECHADA não muda quando os pais mexem depois; área dos pais, perfil público e Meu perfil sem a posição. Paginação do ranking com a chave trocada no meio: deriva aceita (documentada no CLAUDE.md do members)
- [x] Trava do Arquipélago
- [x] Trava do Mural dos Criadores (fim da passagem livre da chave-mestra)
- [x] Teste: nenhum tipo de matrícula de hoje perde acesso
- [x] `code-review` em `high`: 1 importante e 4 menores, todos corrigidos. O importante: a família só com a instituição ou só com o código via o ranking e a liga como falha passageira, com um "Tentar de novo" eterno; agora o members responde 403 `RANKING_NOT_IN_PLAN`, o member-shell distingue (`readScoreboard`: `ok`, `not-in-plan`, `unavailable`) e a página `/ranking` do Kids diz "O ranking geral não faz parte deste espaço" (sem plano, preço ou compra para a criança). Menores: a resposta do `/degrau` aceita campo a mais (um campo novo reabriria o jogo para todos pela falha aberta); `/arquipelago/acesso/` com barra cai na isenção; o degrau vale também na semana da família e nas visitas de amigos; o SQL da régua só lê SKU e oferta quando são texto, como o TypeScript
- [x] Segunda revisão (só a chave e o recado do ranking): 1 importante e 4 menores, corrigidos. O importante: Meu perfil da conta só com instituição ou código prometia "Continue praticando para entrar no ranking!" (agora `rankingNotInPlan` na leitura da gamificação e o recado neutro); menores: a semana fechada da liga, a deriva da paginação documentada, `RANKING_NOT_IN_PLAN` só quando a conta teria acesso àquela vitrine (senão `ACCESS_DENIED`), a faixa "XP é o que move o placar" some com qualquer leitura fora
- [x] Commit e push (`e76051e37`, montado sobre a staging remota). O CI dele (run `46228197106`) caiu SÓ em `admin/tests/institutions-bff.test.ts` (Lote 11, "corpo estranho vira genérico"): os testes de ajuda e do hub do Admin trocavam o `forwardUpstream` por um repasse cru, e o `mock.module` vaza para os arquivos seguintes do mesmo processo (na ordem do Linux eles rodaram antes; no CI do Lote 11, não). Conserto `2b940d0f1`: o double deles normaliza o erro como o real. Provado com um arquivo provisório de repasse cru, que reproduz a falha, depois apagado
- [x] CI do conserto e do Lote 13 (run `46232644666`, no `7ea8d54ef`): suítes verdes, inclusive o `institutions-bff.test.ts` do Admin. O typecheck recusou o ajudante `get` do `members/tests/integration/ranking-not-in-plan.test.ts` (o parâmetro `headers` herdava o tipo exato do cabeçalho do Kids); consertado com `Record<string, string>` no push do Lote 14
- Não feito: as telas do Kids ainda mostram a entrada do Arquipélago e o botão do Mural para quem não tem o degrau (a criança recebe a recusa); fica para os lotes das telas (15 e 17)


### Lote 13: catálogo e compra
Implementado por um agente (29/11/2026) e revisado aqui. Sem migration: os campos novos moram no `content` JSONB da oferta. O payments não mudou (recebe meio e valor do funil).
- [x] Combo do plano pelo código e as duas ofertas (seed)
- [x] Campo de meio de pagamento na oferta (6 meses só no Pix)
- [x] Perfil extra que soma
- [x] Trava por grupo de planos (funil e member-shell)
- [x] Textos de plano para oferta de compra única
- Seed (`catalog/scripts/catalog-seed-definitions.ts`): combo `plano-familia-codigo` (Kids, molde da Comunidade: `todos-os-cursos-kids` principal, que já traz os cursos para pais, mais `estudio-completo`, `pensa`, `pinta` e `molda`; sem Mural e sem Clube). Ofertas `plano-familia-codigo-mensal` (assinatura R$ 69,90/mês, `maxProfiles: 2`, só cartão) e `plano-familia-codigo-6-meses` (avulsa R$ 399, prazo fixo de 6 meses, `maxProfiles: 2`, só Pix), ligadas por `altOffer`, garantia de 7 dias. Produto `perfil-extra` (Kids, `kind: 'service'`) com a oferta `perfil-extra-mensal` (assinatura R$ 39,90/mês, `extraProfiles: 1`, só cartão). Nenhuma tem `pageSellable` nem é principal de produto: nada as vende até o lote 14
- Meio de pagamento: `content.paymentMethods` opcional (`pix`, `card`, `boleto`; ausente = todos, como antes). Régua em `@sistemazero/core/commerce`; o catálogo recusa lista inválida, repetida, sem Pix nem cartão, e assinatura não anual sem cartão. Quem COBRA é o funil (`paymentMethodError` em `server/checkout.ts`, antes de cotar, nos quatro caminhos: Pix, boleto, cartão e assinatura): 409 `PAYMENT_METHOD_NOT_ALLOWED`. O mini checkout desliga o meio recusado; o checkout público só recusa no servidor
- Perfil extra: as matrículas com `extraProfiles` SOMAM por cima do teto de sempre (o maior `maxProfiles`): Comunidade + 1 perfil extra = 3. É neutro na régua do degrau (sozinho ou com o plano pelo código não abre Arquipélago, ranking nem Mural), no TypeScript e na cópia SQL do `gamification.repository.ts`
- Grupo de planos: `FAMILY_PLAN_PRODUCT_SKUS` em `@sistemazero/core/family-tier` (`comunidade-dos-criadores` e `plano-familia-codigo`; o perfil extra fica fora). No funil, a trava e a reivindicação da compra usam a chave do GRUPO (uuid fixo); no member-shell, a conta com o OUTRO plano recebe `manage` com a frase "Sua família já tem o outro plano". O plano sai da OFERTA de cada acesso (o acesso guarda o produto do componente)
- Copy do commerce: a oferta de prazo fixo mostra "Plano de 6 meses", "Acesso por 6 meses, sem renovação · só no Pix", sem nenhum "null"; o cartão do plano diz "R$ 69,90 por mês ou 6 meses por R$ 399"
- [x] `code-review` em `high`: 3 importantes, 1 antigo e 4 menores; os importantes e os menores corrigidos. Importantes: (1) com um Pix da Comunidade pendente, pagar o plano pelo código devolvia o checkout da Comunidade (agora 409 `PAYMENT_IN_PROGRESS`, e as origens nunca passam de um produto ao outro); (2) a trava contava o PRÓPRIO plano como "o outro" e impedia comprar o período seguinte antes de vencer (agora só o outro produto do grupo trava); (3) o funil lia o catálogo em série, uma oferta por vez, com a trava da conta presa no banco (agora lê antes da trava, em paralelo, com prazo total de 3 s; sem resposta, 503 `CATALOG_UNAVAILABLE` e nada é cobrado). Menores: a reivindicação da Comunidade gravada antes do deploy é enxergada e apagada na transição; só boleto é recusado; a escolha de plano não aparece entre duas avulsas; o esquema do core recusa meio repetido e `extraProfiles` fora de 1..10
- ⚠️ Antigo, NÃO consertado de propósito: a checagem "já é dono" por `productId` nunca casa com combos (o acesso guarda o produto do componente). Consertar agora bloquearia a renovação antecipada do plano de 6 meses e da Comunidade anual paga no Pix
- ⚠️ Fica para o lote 15: comprar a mensal do MESMO plano com o de 6 meses ainda valendo é cobrado (como já acontecia com a Comunidade); um segundo perfil extra esbarra na trava de "mesmo produto" do mini checkout; o Admin preserva `paymentMethods` e `extraProfiles` ao editar a oferta, mas não tem campo para eles
- ⚠️ Limite da transição: o funil não toma também o advisory lock antigo (pelo id do produto da Comunidade); só uma réplica antiga, durante o próprio deploy, escaparia da trava
- [x] Commit e push (`7ea8d54ef`, montado sobre a staging remota, junto com este controle). CI (run `46232644666`): suítes e e2e verdes; o typecheck recusou dois `toEqual` do `catalog/tests/application/catalog-seed.test.ts` (listas esperadas com `status: string` contra a união do seed), consertados no push do Lote 14 com o retorno do ajudante `commercial` declarado como `Record<string, unknown>`
- [ ] Seed aplicado na staging (depois do CI verde)

### Lote 14: página do código e inscrição (B1, B3, B4, E1)
Contrato em `contratos/lote-14-codigo.md` (escrito por um agente, revisado aqui, com os "Acertos da revisão" no fim). Implementado por dois agentes em paralelo (A: core, institutions, auth e borda; B: funil, member-shell, Kids e uma linha do Admin) e revisado aqui. Regras adotadas 10 a 22 em `REGRAS-DE-NEGOCIO.md`, seção 17.
- [x] Core: inscrição, autorização, consulta do código, plano ativo e a origem nova (`@sistemazero/core/institutions`, `family-tier` `activeFamilyPlan`/`isCodePlanOffer`, origem `institution-enrollment` no commerce, `PARENT_ENTRY_COURSE`)
- [x] Instituições: tabelas `enrollments` e `enrollment_plans` com RLS (migrations `0003` gerada e `0004` `--custom`; FORCE nas duas; o espaço da instituição NÃO tem permissão em `enrollment_plans`), consulta do código, inscrição, conferir e confirmar (idempotente; criança nova criada só depois do pagamento)
- [x] Auth: `POST /auth/internal/profiles` (o mesmo `CreateProfileService`, dentro do teto, idempotente pelo `requestId`); a conferência do dono do perfil devolve também `fullName` (o nome que os pais cadastraram)
- [x] Borda: rotas novas no módulo opcional `institutions-routes.ts` e a política Kids do responsável; a rota `member-commerce` ganhou `timeoutMs: 45_000`
- [x] Funil: páginas `/codigo` e `/codigo/[codigo]`, termo `/termos/plano-pelo-codigo`, guardas do mini checkout antes da trava (o plano pelo código só pela origem da inscrição), confirmação depois do pagamento (`afterGrant`, antes do `membersGrantedAt`: falha passageira repete, 4xx é registrado e a compra segue), `enroll-existing-plan`
- [x] Member-shell: origem nova, cadastro com o código (registro e entrada no Kids), BFF da inscrição
- [x] Kids: conta pelo código (`/codigo/[codigo]`), inscrição (`/pais/codigo/[codigo]`), B4 e situação da inscrição (`/pais/inscricao/[id]`), aviso no Início dos pais
- [x] Bateria de isolamento com as duas tabelas, em banco de verdade (21 casos; prova por mutação: abrir a política derruba 5)
- [x] `code-review` em `high`: 4 importantes e 1 menor, todos corrigidos. (1) reenviar a inscrição pendente por outro código da mesma instituição não trocava o código gravado (com o antigo desativado, a família nunca pagava); (2) 404/403 genérico da borda (deploy fora de ordem) parava a inscrição paga em `aguardando_crianca`: agora só recusa com código conhecido do auth é definitiva; (3) a confirmação reconhecia o plano pelo código só pelo slug e o guarda pelo SKU (uma oferta do Admin com outro slug seria cobrada sem confirmar): agora a mesma régua, pelo SKU do produto do checkout; (4) a Comunidade concedida à mão (sem `offerId`) não contava como plano: agora acesso manual sem oferta com a chave-mestra Kids é o plano completo; menor: prazos (rota `member-commerce` com 45 s, confirmações em paralelo com 15 s cada)
- ⚠️ Renovar o plano pelo código não tem caminho até o Lote 15: com o plano ativo, o mini checkout responde 409 `FAMILY_PLAN_ACTIVE`, e a inscrição já confirmada não abre outro pagamento (o de 6 meses que vence, a mensal cancelada)
- ⚠️ Lote 29: a regra "acesso manual sem oferta com a chave-mestra Kids = plano completo" vai precisar excluir as vagas pagas pela escola (`sourceId` `institution:`); o `/commerce/access` terá de expor a origem
- ⚠️ O termo do plano pelo código (`funnel/src/content/termos-plano-codigo.ts`) só diz o que existe; a Helena confere antes da produção
- ⚠️ Ressalvas do contrato (seção 12): turma, horário e professor do contraturno (24); IA por ano escolar na B3 (26); crachá na B4 (21); bilhete e irmão na grade (28, 29); "Ver a lista completa" (19, 27); o vínculo e o preço não terminam sozinhos com o plano (15, 16); a instituição tirar uma família (19); nenhum e-mail novo; inscrições abandonadas não são limpas; `member_checkouts.lead_id` sem índice (uma consulta a mais por concessão)
- [ ] Na staging (depois do CI e do seed do Lote 13): clínica `em_uso` com código e uma profissional, escola com `codigo`; família nova até a B4 no Pix e no cartão; família com a Comunidade inscrevendo sem pagar; conferir no banco o vínculo `aluno` e a linha do plano

### Lote 15: Conta e Planos (B8, B9)
Contrato em `contratos/lote-15-planos.md` (escrito por um agente, revisado aqui, com os "Acertos da revisão" no fim). Implementado em quatro rodadas de agentes: o core primeiro, depois três em paralelo sem arquivos em comum (A1: payments, institutions, members, borda e messaging; A2: funil; B: member-shell, Kids e uma linha do Admin). Regras adotadas 23 a 41 em `REGRAS-DE-NEGOCIO.md` (a 22 foi aposentada: as frases da troca voltaram).
- [x] Core: origens novas `family-plan` e `extra-profile` e a régua da troca (`@sistemazero/core/family-plan`: `resolveFamilyPlanCurrent`, `planTargetQuote`, `planChangeCredit`, 71 testes)
- [x] Payments: origem `PLAN_CHANGE` (migration `0029`, só troca o CHECK), `POST /subscriptions/:id/cancel` só do funil, e `billing` (ciclo pago) e `pendingOperation` na leitura da assinatura
- [x] Funil: `plan_changes` (migration `0025`, índice único parcial de um pedido aberto por conta), ações `plan-options` e `plan-change`, guardas antes da trava, troca na hora (a nova paga primeiro, a antiga cancelada depois), pedido guardado e o ciclo de 10 em 10 min (`FOR UPDATE SKIP LOCKED` com lease, provado em Postgres), renovação antecipada dos 6 meses (empilha o período), perfil extra por vaga numerada, termos do perfil extra e do plano pelo código
- [x] Members: período que começa no fim do atual (`stackOnActiveSameOffer`), `grantedAt` no `/commerce/access`, o lembrete dos 6 meses leva à tela Planos (antes ia à página inicial: defeito que já existia), lembrete cortado para quem já renovou, aviso `code-plan-ended`
- [x] Institutions: elegibilidade ao preço do código (rota interna do funil) e `institutionSellsCodePlan` na view da inscrição
- [x] Borda: rota de cancelar da troca e a de elegibilidade (política Kids sem mudança)
- [x] Messaging: `plan-change-ready` e `code-plan-ended`
- [x] Member-shell: origens no mini checkout, BFF de Planos e do código, valor da troca no painel
- [x] Kids: Conta (B8), Planos (B9, com "Anual no Pix" calculada pela régua do core), frases de troca de volta, perfil extra no teto, a frase da regra 31 ao encerrar a última inscrição
- [x] `code-review` em `high`: 6 importantes e 2 menores, todos corrigidos. (1) a compra do pedido guardado passava com o cancelamento da antiga só pedido (cobrança dobrada): agora espera a confirmação; (2) falha definitiva ao parar a renovação devolvia "pedido guardado" com a antiga cobrando: agora fecha o pedido e responde 424 `PLAN_CHANGE_CANCEL_FAILED` (424 e não 502: 5xx conta no disjuntor da borda); (3) prazos: o cancelar da troca dentro da requisição tem 12 s e, se estourar, o ciclo termina; (4) "Cancelar o plano" com uma troca em pagamento deixava a nova renovando: agora recusa com `PLAN_CHANGE_BUSY`; (5) a renovação antecipada no cartão não empilhava o período; (6) a linha da troca reaproveitada guardava os valores antigos. Menores: a frase da mensal já cancelada e o recado do teto que mandava comprar perfil extra sem poder
- ⚠️ **Decisão para a Helena (regra adotada 31):** encerrar a última inscrição NÃO cancela a mensal do plano pelo código (a regra 6 vence a 4.6); fica com o Lote 19
- ⚠️ **Melhoria possível para a Helena decidir:** a Efí aceita `trial_days` na assinatura no cartão (https://dev.efipay.com.br/docs/api-cobrancas/assinatura); com ele, o pedido guardado poderia virar uma assinatura que começa sozinha no fim do período pago, sem a família precisar clicar no link. Não usado agora (mexeria no ciclo inteiro da primeira cobrança)
- ⚠️ Ressalvas do contrato (seção 14): seed do catálogo ainda não aplicado na staging; Lote 16 conta pagantes pela conta; Lote 19 (fim do vínculo com o plano, a instituição tirando a família, a frase do contraturno, filtrar pelo plano ativo); Lote 28 (bilhete no botão da Conta); Lote 29 (cobertura por criança, vagas da escola, a origem da matrícula no `/commerce/access`); o Admin sem campo para `paymentMethods`/`extraProfiles`; o checkout público da Comunidade sem trava de grupo (já existia); a janela de segundos entre pagar a nova e cancelar a antiga (o ciclo grava `old_renewed_after_switch` como erro); termos para a Helena conferir
- [ ] Na staging (com o seed): B8 e B9 no navegador, a troca na hora com o crédito, o pedido guardado com os textos do acerto 2, "Assinar agora", o perfil extra nas vagas 1 e 2, cancelar com e sem os perfis extras

### Lote 16: cortesia e contagem (E6)
Contrato em `contratos/lote-16-cortesia.md` (escrito por um agente, revisado aqui, com os "Acertos da revisão" no fim). Implementado em três rodadas: o core primeiro, depois dois agentes em paralelo (A: institutions, members, borda, funil, messaging e `.railway/variables.ts`; B: Admin, member-shell e Kids). Regras adotadas 42 a 57 em `REGRAS-DE-NEGOCIO.md`.
- [x] Core: contagem (`isPaidCodePlanEntitlement`, `attributeCodePlanPayers`), vagas (`courtesySlots`: 1 a cada 20, até 50), mês e validade (`courtesyAccessUntil`, com 2 dias de folga), renovação (`courtesyRenewalDecision`), origem da matrícula (`institutionEntitlementOrigin`), cortesia no estado do plano (`manual` com `courtesy`) e `courtesyPlanEnding`
- [x] Instituições: tabelas com RLS (`0005` gerada, com o UNIQUE movido para antes da FK composta que depende dele, porque o `drizzle-kit` gerou fora de ordem; `0006` `--custom`), serviço, rotas da equipe, do espaço (pelo vínculo de gestão ou coordenação) e da família, ciclo diário com trava de sessão
- [x] Members: `origin` no `/commerce/access` e a rota interna dos pagantes pelo código (espelho SQL da régua do core, provado em Postgres)
- [x] Borda: rotas novas no módulo das instituições, `institutions` entre os consumidores do `grant-manual`, a política Kids do responsável (o aceite da cortesia)
- [x] Funil: `origin` na leitura do plano; a trava do grupo ignora a cortesia
- [x] Messaging: `institutions-courtesy-invite` e `institutions-courtesy-ending`
- [x] Admin: bloco "Plano de cortesia" na página da instituição (contagem, vagas, contar de novo, indicar com motivo, cancelar, parar a renovação)
- [x] Member-shell e Kids: aceite da cortesia na inscrição pelo código; Conta e Planos com a cortesia (e a compra liberada no fim dela)
- [x] Bateria de isolamento com as três tabelas, em banco de verdade (27 casos; prova por mutação: abrir a política derruba 4)
- [x] `code-review` em `high`: 4 importantes e 5 menores, corrigidos. Importantes: (1) um mês pendente era liberado mesmo depois de parar a renovação (agora a régua é refeita antes); (2) o mês recusado pelo members deixava a cortesia ativa sem acesso, sem aviso e com erro a cada volta (agora segue o caminho do fim e o erro sai uma vez); (3) o e-mail de fim mandava assinar na tela Planos, que recusava tudo com a cortesia (agora o core libera a compra do último dia do mês até vencer, a trava do grupo ignora a cortesia e a tela troca o recado); (4) a indicação presa a uma conta nunca vencia. Menores: `COURTESY_STATE`/`COURTESY_INVALID` viravam "tente de novo"; a contagem não registrava o dia sem instituição com `codigo`; a entrada da equipe era gravada antes da indicação; corrigir a criança depois de uma falha reaproveitava a inscrição antiga; as renovações da janela estourariam o limite da borda (agora em lotes por volta)
- ⚠️ **Decisões para a Helena:** (a) com poucas famílias inscritas, o número exato pode revelar quem paga (a regra 3 aprovou o número; a alternativa é "menos de 5"); (b) a cortesia cobre a conta (até 2 crianças), não só a criança indicada, até o Lote 29
- ⚠️ Ressalvas do contrato (seção 15): a E6 na área das instituições, "Quem entrou pelo código" e "Tirar do espaço" (19); a A8 (27); o "Escolher o aluno" da grade (28, 29); o resumo da A7 (30); o aviso na B4 de que o plano vem da cortesia (19); Lote 29 distingue `institution:<id>:cortesia:` da vaga paga; o e-mail da indicação sem "reenviar"; revogar um mês da cortesia pelo Admin do members não é o caminho (é "Parar a renovação"); seed do catálogo ainda não aplicado na staging
- [ ] Na staging (com o seed): uma clínica com 20 pagantes (ou a contagem forçada), indicar, aceitar pelo código, a renovação e o fim

### Lote 17: mural da instituição (C4)
Contrato em `contratos/lote-17-mural.md` (escrito por um agente, revisado aqui). Implementado em três rodadas: o core primeiro, depois dois agentes em paralelo (A: hub, institutions, members e borda; B: member-shell, Kids, studio e Admin). Regras adotadas 58 a 72 em `REGRAS-DE-NEGOCIO.md`.
- [x] Core: segmentos, slug, papéis, sincronização, murais da criança e os textos do mural (`@sistemazero/core/institutions` por `walls.ts`), `mural?` na vista da inscrição, a frase do Clube
- [x] Hub: a marca do mural (`0026` gerada, `0027` `--custom`; a lista `SHOWCASE_WALL_SLUGS` em variável saiu), um servidor por instituição e a sincronização pelo `institutions`
- [x] Hub: acesso pelo vínculo (segmento na escola, clínica com mural ligado e autorização), também na publicação; `GET /hub/my-walls`; fora do perfil público e do desafio
- [x] Hub: trocar de mural move o post (mesmo link, jogadas, capa e versões; comentários escondidos com marca própria, que não volta por recurso); "jogo novo" só no mural de agora
- [x] Hub: a instituição tira do ar; `removedBy` em "Avisos da equipe" e nos pedidos de revisão
- [x] Members e hub: a chave dos pais do Clube valendo no hub (numa verificação separada: falha nas chaves só afeta o Clube)
- [x] Instituições: interruptor e autorização (`0007` gerada, `0008` `--custom` com FORCE RLS), rotas da família, da equipe e do espaço, o ciclo de sincronização
- [x] Borda: rotas novas, o módulo das instituições e a política Kids
- [x] Member-shell e studio: o Compartilhar com a escolha do mural e a troca (sem murais de instituição, o diálogo é o de hoje); BFF sem o nome fixo
- [x] Kids: a página do mural (C4), o menu, a Comunidade e o Início; a autorização na inscrição; a chave do Clube na aba Limites
- [x] Admin: o bloco "Mural" e o `removedBy` nos pedidos
- [x] Bateria de isolamento: o mural no hub caminho por caminho (12 casos, A contra B e C) e as colunas novas do `institutions` em banco de verdade (33 casos; a mutação pegou um defeito real no subselect das famílias autorizadas, corrigido)
- [x] `code-review` em `high`: 4 importantes e 3 menores, corrigidos. Importantes: (1) trocar de mural com o jogo igual perdia o título, a descrição e a capa novos; (2) o comentário escondido na troca podia voltar por recurso no mural novo; (3) a troca acontecia antes de saber se a atualização daria certo (agora as recusas sem efeito vêm antes, e a falha depois da troca devolve `moved: true` com um aviso); (4) a falha ao ler as chaves dos pais trancava todos os espaços da criança. Menores: a leitura dos murais da criança fora do cache, o `removedBy` fixo na criação do recurso, a lista vazia com filtro
- ⚠️ **Decisões para a Helena:** (a) regra 66: o `/jogar` do jogo publicado no mural da instituição continua abrindo para quem tem o link; (b) regra 72: o isolamento do mural é da aplicação do hub, provado pela bateria, e não de uma política do banco (a regra 14.2 pede que o banco recuse); (c) regra 64: os comentários não acompanham o jogo na troca de mural
- ⚠️ Achado da implementação: no Elysia, `t.Optional(t.UnionEnum([...]))` em QUERY chega preenchido com o primeiro valor quando o campo não vem. A frente não usa esse padrão em query (os `UnionEnum` ficam dentro de `t.Array` em corpo, e os filtros de query usam união de literais), conferido em 29/11/2026
- ⚠️ Resto da revisão: um comentário que a EQUIPE já tinha escondido antes da troca de mural continua com o recurso de sempre; se a equipe aceitar, ele volta no post, agora no mural novo (marcar esses também tiraria o aviso da criança). Migration `0028_comment_move_source` no hub (a marca `troca`).
- ⚠️ Ressalvas do contrato (seção 18): a E6 e a B10 desenhadas (19); a tela de quem cuida do mural (19); "Ver os jogos do mural" (27); a turma no cartão (24); o Início C2 com o mural e o menu do espaço da escola, o Arquipélago e o Clube por degrau (25); o crachá (21); a auto-publicação antiga só com o Mural dos Criadores; cliente antigo sem `sourceProjectId` pode deixar o mesmo jogo em dois murais; trocar de mural um post da oficina ao vivo não é barrado; conferir na staging a marca do Mural dos Criadores depois da `0027`
- [ ] Na staging: uma escola e uma clínica em uso, a criança de cada uma vendo só o seu mural, publicar, trocar de mural, a clínica com a autorização da família, a instituição tirando do ar

### Lote 18: conjuntos de aulas e motor de tarefa e plano
Contrato em `contratos/lote-18-tarefas.md` (escrito por um agente, revisado aqui). Implementado em duas rodadas: o core primeiro, depois dois agentes em paralelo (A: members, institutions e borda; B: Admin). Regras adotadas 73 a 89 em `REGRAS-DE-NEGOCIO.md`.
- [x] Core: conjuntos e evidências (`@sistemazero/core/lesson-sets`), o motor de tarefa e plano (`institutions/assignments.ts`), as réguas, os fatos, a nota e os textos
- [x] Members: conjuntos (`0180` gerada em cima da `0179_molda_block` de outra sessão, trazida da remota para a árvore antes de gerar), autoria pelo Admin, as leituras internas e a rota das evidências de vários perfis, só leitura
- [x] Instituições: tarefa e plano com RLS (`0009` gerada, `0010` `--custom`, FORCE), quem passa pelo vínculo, as rotas do espaço e a lista da equipe
- [x] Instituições: andamento lido das evidências; resultado no fim do prazo com os três fatos, pelo ciclo com trava de sessão; atraso; sem prazo; nota
- [x] Borda: rotas de autoria dos conjuntos, as do espaço, as internas do members no módulo e o consumidor `institutions`
- [x] Admin: "Conteúdo › Conjuntos" e o bloco "Tarefas e planos" na página da instituição (só a lista, sem nomes, objetivo nem fatos)
- [x] Bateria de isolamento das instituições com as tabelas novas em banco de verdade (39 casos, duas vezes; ela pegou um defeito do próprio agente: um `Date` cru num `sql` que falhava calado); o teste de banco do members confere que o ledger da gamificação, as conquistas e as matrículas não mudam com as leituras
- [x] `code-review` em `high`: 2 importantes e 6 menores, corrigidos. Importantes: (1) prorrogar o prazo no meio da gravação deixava o resultado preso ao prazo antigo (agora a gravação é uma transação só, com a tarefa travada, e só grava se o prazo é o lido); (2) a tarefa que falha sempre ficava na frente da fila do ciclo (agora espera dobrada a cada falha, até 24 h, migration `0011_assignment_retry`). Menores: o corte do andamento antes da gravação, a criança que sai e volta, o rascunho sem inscrição pendente ou cancelada, a contagem do Admin no SQL, 20 s na rota de mudar a tarefa, aula de módulo arquivado fora do ar em todo lugar
- ⚠️ **Decisões para a Helena:** (a) regra 85: a nota nos casos de borda (sem quiz, sem objetivo, uma casa decimal, não muda no atraso); (b) regra 83: "aceitar com atraso" ligado por padrão e a janela de 30 dias; (c) regra 79: a coordenação da clínica e da parceira não vê os fatos nem o objetivo do plano, e a mesma pessoa não pode ser coordenação e profissional da mesma clínica; (d) regra 86: o plano no Início da criança (C5) só chega no Lote 25 (a alternativa é trazer só esse cartão para o Lote 19); (e) "Já tinha feito, em agosto" no lugar do "Fez em casa" da D4, porque a plataforma não sabe onde a aula foi feita
- ⚠️ Ressalvas do contrato (seção 17): as telas E3, E4, E2, a ficha da criança e a B10 (19); D2 e a sala do professor (24); D3, D4, C2, C3, C5, "Baixar a lista", "Onde a turma mais travou" e "ainda no posto Faísca" (25); a caixa da nota e o relatório da BNCC (31); turmas (24); os "fatos desta semana" (19); o apagamento dos 90 dias da grade (30); a exclusão de conta não alcança o `institutions`; reimportar um curso trocando os ids das aulas esvazia o conjunto; `saoPauloMidnight` lança no dia em que a meia-noite não existe (se o horário de verão voltar)

### Lote 19: área das instituições (D6, E2–E5, B10 e a E6)
Contrato em `contratos/lote-19-area.md` (escrito por um agente, revisado aqui). Sem migration e sem variável nova. Duas rodadas: o core primeiro; depois A (institutions, members, auth, borda), B (comunidade adulta e o lado adulto do member-shell) e C (funil, Kids e Admin). Regras adotadas 90 a 114 (seção 16 do contrato) entram em `REGRAS-DE-NEGOCIO.md` no fechamento.
- [x] Core: a área (`institutions/area.ts`: quem tem área, menus, vistas, idades, postos, frases, fatos da semana, habilidades em foco, resumo, cartão da criança, B10) e os campos novos das evidências (`lesson-sets`)
- [x] Members: `journey-levels` e a linha do tempo e as habilidades na rota das evidências, só leitura
- [x] Auth: idades dos perfis por rota interna
- [x] Instituições: identidade da área e da visita, convite aceito conferido no banco, as rotas do espaço (início, crianças, ficha, profissionais, convites, quem atende, tirar do espaço), o cartão da criança e o acompanhamento da família; sem migration
- [x] Borda: as rotas novas no módulo, os dois consumidores novos e a política Kids
- [x] Comunidade e member-shell: menu por vínculo, `/instituicao` com a escolha e a moldura, E2, Crianças, Profissionais, Vagas, Início do profissional, E4 com a ficha e a exportação, E3, Planos combinados, login com volta e o aceite com a renovação
- [x] Kids: a B10, "Quem acompanha", o plano na aba Progresso e o cartão do plano no Início da criança
- [x] Funil: `/entrar` (D6) e o link no rodapé
- [x] Admin: a entrada da equipe abre o espaço
- [x] Bateria de isolamento com os casos da área, em banco de verdade; o aluno adulto sem nada novo provado
- [ ] Para os Lotes 24, 25 e 27: voltar o texto da D6 com escola e o botão da área no aceite de escola
- Implementação: rodada 1 (core: `core/src/institutions/area.ts` e os campos novos de `core/src/lesson-sets`; testes `institution-area` 39 e `lesson-sets` 30) e rodada 2 com três agentes em paralelo (A: institutions, members, auth e borda, com a bateria de isolamento 45 de 45 num Postgres 16 descartável, duas vezes, e os testes de banco do members; B: a comunidade adulta e o lado adulto do member-shell, 14 rotas BFF; C: o funil, o Kids, o lado Kids do member-shell e o Admin). Todos os testes rodados um arquivo por vez, verdes.
- Revisão (`code-review` em high, 29/11/2026), consertos: (1) o cartão do plano no Início da criança sem objetivo usa o nome do conjunto como título (`child-plan-card.tsx`); (2) o Início da criança só consulta `/institutions/me/plans` com um vínculo de aluno numa clínica ou num projeto no token (`readsChildPlans`); (3) o aceite do convite devolve `institutionKind` (`InvitationAcceptedView.institutionKind?` no core, o serviço das pessoas e o BFF), e a tela decide o botão da área por ele (sem ele, pelo convite lido e, por fim, pelo papel); (4) `/instituicao` com uma sessão que não é a conta adulta ativa mostra o recado "Esta área é de quem trabalha numa instituição parceira" em vez de mandar ao login (que devolvia para lá, sem fim). O apontamento do journal do members com a `0179` só da remota não afeta o push (o commit é montado sobre a remota); a staging local ganha os dois arquivos da `0179` num commit só local.
- Desvios dos agentes aceitos: tirar do espaço dá 404 na inscrição pendente ou esperando a criança (o espaço não as mostra) e 409 na cancelada; o e-mail torto no convite pelo espaço é o 400 `INSTITUTION_INVALID` do Lote 11; na escola, os passos do "pronto" continuam sempre (o `?pronto=1` vale para clínica e projeto); a frase da saudação da criança com plano substitui a de sempre, como na C5; o prazo do cartão da criança é 2,5 s e o do acompanhamento 5 s; textos novos que a 12.2 não tinha ("Convite cancelado.", "<nome> saiu da equipe.", "Rascunho · Salvo em <data>", a coluna "Ações").
- ⚠️ **Decisões para a Helena** (seção 17 do contrato): (a) regra 113, o fim do acompanhamento quando o plano da família acaba fica para o Lote 29; (b) regra 96, a coordenação também troca quem atende; (c) regra 106, o cartão do plano no Início da criança em casa entra já (muda a decisão (d) do Lote 18, seguindo a E5 da proposta); (d) regra 109, a visita da equipe por 2 horas, com a própria conta, só olhando; (e) regra 110, a D6 deste lote fala só das instituições parceiras; (f) regra 97, tirar do espaço não mexe no plano da família (a mensal pelo código segue a regra 31, pendente); (g) regra 103, a coordenação vê a idade da criança; (h) a página `/entrar` vai à produção na próxima promoção.
- ⚠️ Ressalvas do contrato (seção 17): itens de outros lotes (Aparelhos 21; Formação 22; página da clínica 23; escola 24, 25, 27; recados e Famílias 20; vagas pagas 29, 30); "pediu uma pista" da E5 fica de fora (não é registrado); o posto é o guardado; linha do tempo com os 200 registros mais novos; lista até 200 crianças; resumo em `.txt`; nenhum e-mail novo.

### Lote 20: recados da instituição (B11, C6, D5)
- [ ] Conversas da instituição
- [ ] "Com quem eles conversam" na área dos pais (tela B6) e na aba Limites, lido das conversas da instituição e de `teacher_threads` (veio do Lote 3)
- [ ] Profissional fala com a família, nunca com a criança
- [ ] Gestão abre conversas com registro
- [ ] Recados na bateria de isolamento

### Lote 21: computador da instituição e crachá (A4, C1)
- [ ] Tabelas de computador e crachá
- [ ] Limite de tentativas por computador
- [ ] Sair confirma o salvamento; saída sozinha em 10 minutos

### Lote 22: curso para educadores e visualizador (D1)
- [ ] Tipo de curso liberado pelo vínculo
- [ ] Formação de mediador libera as turmas
- [ ] Visualizador de entregas na área das instituições

### Lote 23: site, clínicas e parceiras
- [ ] Entrada Para clínicas e projetos educativos
- [ ] Página das instituições parceiras

### Lote 24: turmas, sala do professor e recados por turma (D2)
- [ ] Turmas e participantes
- [ ] Sala do professor
- [ ] Caixa por turma e recado para a turma inteira

### Lote 25: tarefas com prazo e resultado (D3, D4, C2, C3, C5)
- [ ] Tarefa para a turma
- [ ] Tarefa no Início da criança
- [ ] Resultado por aluno
- [ ] Menu curto no espaço da escola

### Lote 26: IA por ano escolar e botão do professor (A10)
- [ ] Regra por ano escolar empurrada para o members
- [ ] Botão do professor com validade
- [ ] Ensino médio decidido pela gestão

### Lote 27: gestão da escola e Para escolas (A2, A6, B7)
- [ ] Primeiros passos, computadores, crachás, pessoas
- [ ] O que a escola vê, na área dos pais
- [ ] Entrada Para escolas no site

### Lote 28: cadastro do aluno (A3, A5, B2)
- [ ] Importação da planilha
- [ ] Conta criada ou encontrada (`ensure-buyer` com consumidores permitidos)
- [ ] Rota interna de criar o perfil do aluno
- [ ] Bilhete e primeiro acesso
- [ ] Escolha do perfil que segue; conta provisória; aviso à família cliente

### Lote 29: vagas pagas pela instituição
- [ ] Rota interna de liberação com prazo no members
- [ ] Número de perfis como união e cobertura por criança
- [ ] 30 dias depois do fim; apagamento em 90 dias

### Lote 30: contrato da grade e cobrança (A7)
- [ ] Contrato e alunos ativos no dia 1º
- [ ] Lançamento mensal, Pix e número da nota

### Lote 31: relatório da BNCC, nota e programa próprio (A9)
- [ ] Relatório em arquivo
- [ ] Nota opcional da tarefa
- [ ] Programa próprio das parceiras

### Lote 32: ranking da escola (C7)
- [ ] Coorte por instituição
- [ ] Desligado por padrão; primeiros lugares e a posição da criança

### Lote final: full review
- [ ] `code-review` em `high` no diff inteiro da frente
- [ ] Revisor independente sem contexto
- [ ] Bateria de isolamento completa
- [ ] Lista do que vai para a produção e em que ordem

## Ressalvas

Abertas:
- **Lote 1:** cerca de 90 arquivos (admin 26, members 19, member-shell 15, community 8...) ainda têm a lista de papéis escrita à mão; a borda já usa o core e o teste `role-lists.test.ts` impede lista nova na borda. Cada pacote migra quando um lote mexer nele.
- **Typecheck:** não roda na máquina original; fica com o CI depois do push. Anotar aqui cada CI vermelho e o conserto.
  - 28/11/2026, lotes 2 e 3 (`0eed891ca`): o build do e2e do Kids parou no tipo (`player` pode ser nulo no quiz, linha das conquistas de dias seguidos do Lote 3). Consertado com `player?.` no commit seguinte.
- **Regras adotadas sem confirmação da Helena:** as nove de [REGRAS-DE-NEGOCIO.md](REGRAS-DE-NEGOCIO.md), seção 17.
- **Validação pedagógica:** a ligação de cada código da BNCC com as habilidades e as aulas é proposta; a equipe pedagógica valida antes de publicar o relatório (lote 31).

## Decisões tomadas durante a implementação

| Data | Lote | Decisão | Por quê |
|---|---|---|---|
| 28/11/2026 | 0 | `docs/familias-e-escolas/canvas` fora do Biome | São geradores e páginas do Canvas, não código do produto. |
| 28/11/2026 | 0 | Push no fim de cada lote (antes, esta frente só commitava local) | Pedido da Helena: outra sessão, em outro computador, precisa continuar. |
| 28/11/2026 | 1 | A sessão implanta e configura a staging inteira (Railway pela CLI e pelos MCPs), inclusive o serviço `institutions`; produção, nada até a Helena decidir a promoção | Decisão da Helena: "primeiro nós vamos implantar tudo em staging e só depois que tiver tudo muito bem testado é que a gente faz a promoção para produção". |
| 28/11/2026 | 1 | Os grupos se chamam `TEAM_ROLES` (equipe inteira), `TEAM_ADMIN_ROLES` (superadmin e admin) e `SUPERADMIN_ONLY` | O Admin já usa `ADMIN_ROLES` para a equipe inteira; outro nome evita confusão quando ele passar a importar do core. |
| 28/11/2026 | 1 | O enum `auth.user_role` do schema do auth continua escrito à mão, com teste de igualdade | É histórico de migration; importar do core no schema arriscaria o `drizzle-kit`. |
| 28/11/2026 | 2 (desenho) | A tabela `parent_controls` (members) nasce com todas as chaves da tela B12: conversa com o Zappy, Clube, ranking, sequência, limite por dia e aviso antes do fim. Sem linha = tudo como hoje (ligado, sem limite) | Os lotes 3 e 4 só passam a usar as colunas, sem outra migration. |
| 28/11/2026 | 2 (desenho) | A posse do perfil para os pais mudarem as chaves é conferida em `kids_journey_earned` (perfil + conta, gravado na admissão do perfil) | O members não pode confiar no id que vem do navegador; perfil ainda não admitido responde 404. |
| 28/11/2026 | 2 (desenho, mudada no review) | Com a conversa desligada, a gamificação Kids devolve `parentControls` e NÃO mexe nas conquistas; as portas de IA (members e BFF) conferem a chave | Tirar `ai` das capacidades fazia a Jornada pedir de novo um prêmio já ganho. |
| 28/11/2026 | 3 | Os protetores de sequência já guardados continuam valendo e as moedas NÃO voltam (a regra 9 adotada no plano dizia que voltavam) | O protetor guardado não força o retorno; só a VENDA pressiona. Devolver mexeria em saldo de todas as crianças sem pedido. Muda a regra 9; a Helena pode pedir a devolução. |
| 28/11/2026 | 3 | A compra do protetor sai também da comunidade adulta | O servidor é o mesmo para os dois públicos; o botão adulto passaria a dar erro. O protetor grátis do mês e a pausa continuam nos dois. |
| 28/11/2026 | 3 | O Lote 3 fica com a sequência sem compra e sem aviso de perda, a chave dos pais da sequência e o aviso de que os pais acompanham. As chaves do ranking e do Clube vão para os lotes 12 e 17, e a lista "com quem conversa" para o Lote 20 | Ranking e Clube dependem das travas do degrau e do mural da instituição; a lista mostra professores e profissionais, que só existem a partir das instituições. |
| 28/11/2026 | 3 | A sequência continua contando dias SEGUIDOS (faltar recomeça a contagem); "não tira nada" quer dizer que XP, moedas, conquistas e o recorde ficam, e a frase diz isso | Trocar por um total de dias mudaria o sentido das conquistas de 7, 30, 60, 180 e 365 dias e dos bônus de marco. Se a Helena quiser o total, vira tarefa própria. |
| 28/11/2026 | 3 | Com a sequência escondida, as conquistas de dias seguidos também somem (vitrine, comemoração e quiz); continuam guardadas e voltam quando a chave liga | "Semana em chamas: 7 dias seguidos" traria de volta a contagem que os pais esconderam. |
| 28/11/2026 | 7 | Esconder, recusar ou apagar fecha as denúncias abertas daquele conteúdo | Antes a equipe precisava resolver a denúncia à mão depois de esconder, e quem denunciou nunca soube. |
| 28/11/2026 | 7 | Quem denunciou vê só as próprias palavras e o desfecho (em análise, tiramos do ar, a equipe cuidou, não vai contra as regras), nunca o conteúdo da outra pessoa | O desfecho sai do status da denúncia e do estado de agora do conteúdo, sem coluna nova. |
| 28/11/2026 | 7 | Um pedido de revisão por publicação, só de escondida ou recusada; apagada é final; post de vitrine recusado não volta | A recusa de um jogo do Mural já aposenta o jogo publicado (apaga os arquivos), então aceitar não teria o que mostrar. |
| 28/11/2026 | 6 | As barras da criança contam partes concluídas e objetivos cumpridos; questões de quiz não entram | O post-it da tela B6 diz "A contagem de habilidades vem das partes de aula e dos objetivos marcados". A marcação das questões fica para o relatório da escola (Lote 31). |
| 28/11/2026 | 6 | A marcação é lida da estrutura publicada de agora, não da definição congelada na evidência | Marcar uma aula depois também conta o que a criança já fez (os cursos de hoje ainda não têm marcação). |
| 28/11/2026 | 6 | O fato da habilidade da semana usa o nome da criança e só o que a plataforma sabe | "Conseguiu sozinho" e "o centro do curso que está fazendo", da proposta, não saem dos registros; ficaram de fora. A dica de cada habilidade aponta uma aula do curso Transformando o vilão em aliado (planejar e dividir: aula 6; passos: 4; testar e persistir: 5; criar: 2), proposta para a Helena conferir. |
| 28/11/2026 | 5 | Os ids das habilidades são curtos e em português (`planejar`, `dividir`, `passos`, `testar`, `persistir`, `criar`) e nunca mudam | Viajam nos manifestos e nas aulas publicadas. |
| 28/11/2026 | 5 | Marcar habilidade não muda revisão nenhuma (quiz, bloco, parte) | Senão marcar uma questão publicada apagaria as tentativas e marcar um objetivo zeraria o resultado guardado de quem já passou. |
| 28/11/2026 | 4 | O tempo de uso é um relógio por perfil (o último batimento de qualquer aba) e não uma tabela de eventos | Duas abas abertas não contam em dobro e não há linhas de evento para limpar; o molde do Arquipélago faz o mesmo com uma concessão por perfil. |
| 28/11/2026 | 4 | O limite fecha a área da criança pela tela (servidor diz `blocked`), sem recusar as outras rotas no servidor | A tela é a porta da criança; recusar no servidor quebraria salvamentos em andamento. Fica para o full review decidir se alguma rota precisa recusar também. |
| 28/11/2026 | 4 | O Arquipélago não conta no tempo de uso da plataforma; os jogos do Mural (`/jogar`) contam | O jogo já tem o "Tempo livre no Arquipélago" da família, com limite próprio. Os jogos do Mural ficam fora da área da criança, e sem o relógio lá a criança fechada por tempo seguiria jogando. |
| 28/11/2026 | 4 (review) | "O trabalho é salvo" (texto da tela B12) fica, sem mandar um "salvar" ao fechar | Estúdio, Pinta, Molda, Pensa, quarto, avatar e a aula salvam sozinhos; a tela de fim não desmonta nada, então o que estava salvando termina. |
| 28/11/2026 | 3 | O aviso para a criança diz "Seus responsáveis acompanham" (a tela diz "Sua mãe acompanha") e só fala do tempo de uso quando ele passar a ser gravado (Lote 4) | A plataforma não sabe quem é o responsável; a frase não promete o que os pais ainda não veem. |

## O que depende da Helena

- A promoção para a produção, quando tudo estiver muito bem testado na staging. A staging é da sessão (criar o serviço `institutions`, variáveis, banco e conferências, pela CLI e pelos MCPs do Railway).
- Confirmar ou mudar as nove regras adotadas (a 9 mudou no Lote 3: protetores guardados seguem valendo, sem devolução das moedas) e a leitura do Lote 3 de que a sequência segue contando dias seguidos (o que não sai é o que foi ganho).

## Fora do código

- Gravar as aulas: posto Faísca completo (fase 1), formação de mediador (fase 2), posto Construtor e trilha Ensinar a pensar (fase 3), posto Inventor e os módulos de Mundo Digital e Cidadania Digital (fase 4).
- Três documentos para o advogado: termo de parceria (com anexo de vagas), termo do contraturno com acordo de dados, contrato da grade.
- Conversas: com a primeira clínica parceira, sobre o painel; com uma escola próxima, sobre a turma de contraturno de maio.
- Validação pedagógica dos códigos da BNCC.

## Histórico das sessões

| Data | Sessão | O que fez |
|---|---|---|
| 28/11/2026 | Proposta e plano | Canvas versão 3.0 aprovado, levantamento do código, plano aprovado, Lote 0. |
