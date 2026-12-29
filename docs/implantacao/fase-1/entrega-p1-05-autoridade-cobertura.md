# Unidade P1-05 — autoridade, cobertura e qualificação inequívoca do legado

Congelada para revisão/integração da coordenação em02/12/2026, no worktree `C:/Users/tocha/projects/sistema-zero-fase1-20261129`. Sem commit, push, deploy, chamadas Efí reais, ativação de vendas ou migração de clientes. Não significa encerramento da P1-05/P1-03.

Lista congelada de62arquivos mantida pela coordenação no repasse original; o commit de integração também inclui as correções e fontes próprias da coordenação descritas no checkpoint de fechamento. Há arquivos compartilhados com ajustes root: Auth composition/error-handler e Funnel checkout/gateway-adapters/testeSQL. Os módulos de diagnóstico da root e suas outras reservas não estão reivindicados como autoria desta frente.

## Entrega

- Core: `checkout_scope`/`selection_scope`, janela2s correlacionada, cobertura estrita e envelope externo `{accountId,command}`. Comandos, recibos e hashes anteriores preservados.
- Auth: permissões/família/perfis em RR; seleção de B em recuperação sem promovê-lo a pagador; `legacyAccountIds` apenas da ligação histórica factual, sem atribuir compras pessoais de membros.
- Members: cobertura comercial por fontes positivas/alocações, incluindo base sem perfis; bibliotecas publicadas reais; seleção com autorização atual inclusive no replay, depois de locks e até a resposta. Instante de alocação é relido após espera.
- Gateway/Funnel: produtor/consumidor reais, HMAC somente Funnel e credencial comercial exclusiva. Novo pedido/dispatch/replay interativo conferem autoridade atual; workers conservam mandato financeiro aceito e conciliação idempotente, sem novo pedido/cotação/dispatch.
- Migração0207_mute_kronos gerada oficialmente: coluna nullable+CHECK, sem DML. Writer admin de matrícula inequívoca tem fonte/grants/alocações/recibo na mesmaTX; fonte→matrícula é a ordem compartilhada com admissão/continuidade. Namespace não é inferido por UUID e origem mista exige revisão.
- V1alterada/desconhecida não oferece nova vaga nem licença/continuidade. Revogação sem causa congelada retorna `revocation_cause_unresolved` sem inventar segurança, evento comercial ou graça; testes exercem os dois produtores reais V1.
- Query rawV1 só usa `legacyAccountIds` factuais, sem procurar usuário adulto por igualdade com IDs de crianças. Grants positivos tipados por perfil permanecem na união. MatriculaV1pessoal/giftsemnamespace provado é coorte P1-20 da prévia, não ausência comprovada de direito.

## Provas finais locais dirigidas

- MembersSQL:80pass/0fail/338asserts em `commerce-fulfillment`, `legacy-entitlement-migration`, `family-commerce-coverage`, `access-rights.repository`, `family-profile-sources`. Log `.tmp/commerce-members-sql-final.log`.
- Último ajuste rawV1: `family-commerce-coverage` completo4/0/6; antes RED0/1 para perfilP=adultoC. Log `.tmp/commerce-coverage-final.log`.
- FunnelSQL completo:64/0/477, incluindo privacidade root e lote/fairness intacto. Log `.tmp/commerce-funnel-sql-final.log`.
- Probe integrado final pósFF/ajustes:5/0/79, quatro bancosGUID Auth/Funnel/Members/Payments e pipeline Gateway real, cadastros sintéticos, EfíFake. Publicação editorial P1-10 real. Casos Bgestor≠Apagador, família própria/compra pessoalB, recuperação, replay revogado, ID estrangeiro, indisponibilidade real de Auth, captura/calendário/renovação e entrega única. Log `.tmp/p105-authority-4db-final.log`.
- AuthSQL4/0/10 (`.tmp/commerce-auth-final.log`); Core2/0/6; Membersunit/HTTP8/0/46; Gatewayconfig+HMAC10/0/243; Funneladapter/HTTP/diagnóstico10/0/41.
- Biome54arquivos: sem alterações necessárias. `git diff --check` na lista da unidade: exit0.
- Nenhum processo de teste ativo no handoff. DBsGUID dos harnesses encerrados; nenhuma operação em banco/cliente real.

Comandos executados com `bun test` no cwd normal do pacote, Bun1.3.11. SQL usa exclusivamente `postgres://phase1:phase1-local-only@127.0.0.1:15480/fase1_auth` como conexão local de criação dos bancosGUID; cada harness aplica migrations reais e apaga seu próprio banco. Fonte/fixtures não foram substituídas por positivos para contornar falhas.

## CI e limites

`ci.yml` e `familias-escolas-sql.yml` já incluem Auth/Members `tests/db` com REQUIRED e URL local; Funnel chama os dois arquivos SQL/probe explicitamente com ambas URLs+REQUIRED. Novos testes entram nesses comandos; não foi necessário duplicar suítes ou introduzir opt-in que ficaria desligado. Sem tipos/build/browser locais: ficam nos gates GitHub.

O probe qualifica identidade/cobertura/entrega, não todo o catálogo/preço/oficinas. A UI/BFF de seleção de criança existente a partir de `sourceRef` é P1-18: lista D2 já fornece fonte/capacidade/recursos, mas não locator order/component. BFF deve resolver locator sob manage_family e nunca buscar pedido de A para expor dinheiro a B. Criação mínima por fonte D2/P1-02 segue existente.

Coortes legadas com pool/default/extras/instituição/namespace/período/origem sem prova continuam abertas para prévia P1-20 e qualificação coletiva; nenhum lote real pode ser considerado aceito por estes testes. Contrato e alternativas, sem novaDDL, em `docs/superpowers/plans/2026-12-02-previa-qualificacao-legado-p1-05.md`. Plano/limites da unidade em `2026-12-02-autoridade-cobertura-checkout-p1-05.md`.

Rollout técnico: aplicar0207antes do binário Members que lê a coluna; Auth novo antes do consumidor novo; Members/Gateway com credencial exclusiva antes de Funnel. Versão ausente/incompatível falha fechada, sem cobertura zero nem concessão fictícia. A coordenação continua revisão, CI e fechamento do aceite comercial.
