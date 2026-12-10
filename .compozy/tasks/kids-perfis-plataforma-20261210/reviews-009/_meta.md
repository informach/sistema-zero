---
provider: manual
pr:
round: 9
created_at: 2026-12-10T18:31:14Z
---

## Summary
- Total: 2
- Resolved: 2
- Unresolved: 0

## Escopo e evidências

Full review do plano L1–8 e da integração de staging no HEAD a5b97daff8, incluindo as correções finais desta rodada no workingtree. Requisitos finais da conversa prevalecem sobre notas históricas de ranking11+ ou espaços por faixa. Explorador obrigatório concluiu Home, navegação, currículo, admissão e acervo; revisor priorizou contratos Core, preferências, autorizações sociais, portfólio, ranking e interação com os contratos publicados dos editores. Rodadas001–008 deduplicadas; nenhum achado antigo foi reaberto.

Verificações independentes frescas: Core65/448; Members19/55 após o último fix civil (e suite anterior29/159); Hub52/792; PostgreSQLHub3/303 com migrations oficiais e portfólio completo; Kids27/97; Família14/39; scripttrilhas12/39; Biome7arquivos; gitdiffcheck. Reproduções antes/depois da corrida de meia-noite preservadas em TEMP e cobertas pelos quatro testes duráveis do implementador. Avisos SQL observados são NOTICE de índices legados já existentes.

Não há bloqueios de código restantes identificados nesta revisão. Esta conclusão não substitui os gates globais de tipos, build, CI e navegador real do lote9, executados pela frente principal. make lint não existe neste ambienteWindows; checagem Biome dirigida foi executada. Nenhuma alteração de fontes de produto pelo revisor.

## Rechecagem dirigida dos ajustes de integração publicados

Delta adicional revisto sem novos achados: Topbar.test remove uma opção não suportada pelo Testing Library sem alterar o nome acessível; EscolaLessonPlayer passa creatorBand Realizador no LessonPlayerContextValue consumido por Pinta/Molda/Studio, preservando os argumentos da nuvem e o namespace adulto da professora. O teste Auth de admissão pendente agora autentica o observador antes de conferir o 404 do alvo pendente. Harness visual acrescenta verificação do atalho móvel liberado e mantém limites explícitos de transporte controlado.

Verificação independente fresca: teste dirigido Topbar1/3; Escola aula-telas9/66; Auth pending1/7; Biome4arquivos; node--check do harness e gitdiffcheck. Não se reabriu a revisão completa nem se criou rodada vazia; execução do harness/navegador e próximos tipos/CI permanecem na frente principal.

## Conferência operacional da futura primeira publicação

Sem deploy nem mudança de configuração. O job deploy-staging exige refs/heads/staging e os gates de CI; a branch feature em qualificação não publica. A IaC declara serviços, sem ordenar sua saúde; os portões de staging-gates são de Escola/Multiplayer, não de admissão Kids. A ordem efetiva está em ci.yml: wrapper Members novo e antigos retirados, depois Auth novo e antigos retirados; Hub/Kids estão na onda restante paralela. O wrapper não confere Hub, e selecionar Members em CSV ainda publica Auth junto. O monitor da onda restante confere SUCCESS/SHA do novo deployment, sem provar a retirada dos antigos.

A mistura não comprova vazamento do Mural/Clube: o contrato real do Hub em a395dd944b usa HubAccessFactsSchema.strictObject sem personalBand, enquanto o Members novo sempre envia o campo, inclusive null na conta adulta. Revisor executou o produtor atual e o parser/gateway reais daquele commit, mudando apenas caminhos de imports em arquivos TEMP: nos dois tipos de ator o parser recusou unrecognized_keys/personalBand e o gateway lançou HUB_ACTOR_IDENTITY_UNAVAILABLE. As consultas protegidas entram em pausa fail-closed; não se deve alegar uma janela de autorização social a partir apenas da ordem dos builds. Isso não prova comportamento de eventuais espaços públicos legados nem estado remoto atual, que não foram consultados nesta conferência.

Recomendação operacional antes da primeira promoção: explicitar a sequência Members novo/antigos retirados → Hub com migration0042 e filtro por faixa, saudável no SHA qualificado e com versões antigas retiradas → Auth com admissão18–24 → apps. Manter o corte prévio do api-gateway institucional quando aplicável. O caminho que solicita Auth sem Hub deve verificar que a versão necessária do Hub já está ativa; uma simples ordem de nomes/CSV ou SUCCESS do novo Hub não comprova essa condição. Cobrir a ordem e a recusa de liberação do Auth quando Hub estiver antigo/pendente na orquestração, sem criar uma flag de produto. A compatibilidade fail-closed reduz risco nesta mistura concreta, mas não substitui essa condição operacional do plano.

Evidência local: scripts/ci/kids-journey-rollout.test.ts e staging-native-autodeploy-guard.test.ts33/134 aprovados; prova cross-version em TEMP/sz-kids-rollout-cross-version.ts. Não foi aberto novo issue, pois não há publicação desta feature autorizada/em curso e a recomendação trata do preparo da integração futura.
