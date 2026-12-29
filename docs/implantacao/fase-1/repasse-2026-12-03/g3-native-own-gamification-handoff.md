# G3 próprio — congelado para revisão Root

Unidade implementada: me, férias, missões, claim e baú. Manifesto `.tmp/g3-native-own-gamification-manifest.json` contém arquivos exatos, hashes e seleção parcial dos compartilhados. Nenhuma DDL, carteira, motor, Study, matrícula ou papel foi inventado. Root montou a factory real no worktree; isso permanece retido para o corte conjunto, sem liberação de deploy.

A identidade factual nominal vem de CurrentActor/Auth antes de SQL. A continua origem dos fatos/Jornada; B autoriza Study; C atual conhecido/null é origem V1. Regular na Kids continua adulto e Study não escolhe adult. Papel do JWT não dá preview ou saldo virtual. O extrator próprio também recusa impersonation-mode isolado (Root aprovou, regressão preservada).

Claim reconta o ledger e grava claim/XP/moedas/teto/badges na mesma TX sob lifecycle/geração/trava de gamificação. Baú reconta publicação/módulo/progresso qualificado; consome matrícula real de C FOR SHARE e prêmio na mesma TX, com o plano puro original. Live conserva somente sua regra já vigente de licença positiva + vaga de P; não foi ofertado produto novo. Missões conservam V1 e controles atuais, com shadow observacional. O bool comunitário adulto não é licença/identidade: A=C factual, RPC fora de TX com signal original; false conserva a regra e null/erro/prazo/recuo são indisponibilidade.

A ordem dos writers G3 é conta/perfil/quota, gamification:user, tabela xp_events ROW EXCLUSIVE e depois política/freeze/efeitos. Isso evita tomar política SHARE antes de tentar inserir XP enquanto o publicador espera a política após sua cerca de tabela. Os demais motores preservados não foram declarados globalmente cortados por esta mudança.

## Orçamento central aditivo

`learning-storage-context.ts`: LearningStorageSqlBudget(validUntil?: string) preserva o prazo original e todos os menores limites em closure exclusiva da TX. ISO inválido envenena a janela; chamada posterior maior ou sem argumento não reabre. O guard pós-set_config, lifecycle e final da TX usam o mesmo mínimo. Não houve rebasing para now+2s. G3 chama budget(context.validUntil) antes de cada SQL; isso inclui vencimento comprado, vagas, grant e restrições atuais. Os callers antigos sem novo argumento conservam o contrato.

RED PostgreSQL0/4 em `.tmp/native-own-gamification-budget-red.log`; GREEN17/50 em `.tmp/native-own-gamification-budget-green.log`. Trigger real verifica statement_timeout <= prazo V1, sem corrida artificial de60ms; finalguard comprova rollback de INSERT sem outra chamada budget. Regressão original central2/7 em `.tmp/native-own-gamification-shared-budget-regression.log` comprova bloqueio real de lifecycle e rearmamento antes da segunda SQL.

## Provas separadas

- Auth/Study/Members/PostgreSQL reais1/26: `.tmp/p102-own-gamification-actual-final.log`. A e C perdem login; B usa os cinco caminhos; a fonte positiva da admissão não vira matrícula; baú/claim pagam1x; SID revogado nega os cinco; Auth parado503. Papel real staff→customer perde infinito mesmo com claim antigo.
- HTTP com dublês declarados65/239: `.tmp/native-own-gamification-http-final.log`; reforço do erro tipado no clock7/53 contido nesse conjunto: `.tmp/native-own-gamification-http-guards-final.log`.
- Consumidores Jornada/equipe31/162: `.tmp/native-own-gamification-consumers-second.log`. Fixtures agora declaram a fonte atual privilegiada e Study explícito; não promovem pelo header.
- Extrações/regras26/1718: `.tmp/native-own-gamification-extraction-second.log`.
- RED HTTP de origem anterior0/1: `.tmp/native-own-gamification-origin-red.log`.
- O primeiro SQL12/13 falhou apenas por Date na fixture raw de live; correção toISOString, focal1/3 e consolidado17/50 posteriores estão separados. Não é RED de produto.

## Gates concretos

1. Ranking/coorte/league continuam obrigatórios. /me?ranking=true ordinário retorna503 explícito. Muitos callers Kids/adulto pedem true para cache compartilhado; não ativar como corte isolado nem converter indisponibilidade em zero/null. `.tmp/g3-native-cut-inventory.md` lista ranking, league lazy write, remix, activity, challenge e unlocks com métodos/efeitos. Coorte por gamification_profiles.account_id=A não é qualificada por C somente do viewer. Proposta de fonte factual própria consta no plano G3.
2. Histórico sem222 não é adotado. Porém222 compartilhada não é prova automática de classificação de todo histórico: veja percurso estático abaixo. Este gate permanece antes do corte conjunto; não foi resolvido por timestamp, papel ou cópia.
3. A prova live é de SQL de fonte+vaga com fixtures factuais explícitas, não aceite de nova operação comercial das oficinas. Nenhum R2/browser foi executado.
4. Tipos snapshot15 passaram até a captura; budget e últimos hunks precisam próxima onda remota. Não houve tsc/build local.
5. Fora de escopo, regressão observada: tests/integration/parent-controls.test.ts, caso “papel de equipe ou dono antigo sem SID não substitui a sessão parental”, perto284. A fixture apaga SID, withLearnerTestHeaders repõe o default para parent e o port lança503 em vez de rejeitar403 antes da chamada. Root foi avisado; rota/helper/teste não foram enfraquecidos ou editados por este bloco.

## Âncora cruzada: percurso estático de risco, sem afirmar RED SQL ainda

`NativeFreeCreationsService.reserve` → reader FREE (`free-tool-access.reader.ts:52`) chama qualifyCreationSubjectGeneration em leitura. Sem âncora, esse helper verifica apenas os seis stores de criações (não XP/carteira). Se licença/Jornada/estado da fonte permitirem a reserva, `creations.repository.ts` no writer canônico chama qualifyCreationSubjectGeneration(...,true) antes da operação. Essa primitiva insere222 quando ausente, sem testar histórico G3. Mais tarde `native-own-gamification.repository.ts:97` aceita histórico porque anchored é true e só compara as origens que existem nas linhas agregadas.

Portanto uma âncora criada num domínio não comprova a geração de fatos antigos de outro domínio. A materialização V2 já inspeciona carteira/XP/grants/mastery antes de ancorar, mas não é o único produtor222. É necessário impedir essa adoção cruzada no protocolo comum de primeira âncora/corte ou exigir prova específica de classificação do histórico; não inferir pelo accepted_at/created_at. Não foi ampliada implementação para esse protocolo sem checkpoint Root. Estado atual permanece preparado/retido, não aceite global de dados históricos.

Nenhum processo SQL ativo; GUIDs dos testes foram limpos. Bloco congelado: Root pode revisar e integrar os hunks listados, preservando alterações dos demais agentes.
