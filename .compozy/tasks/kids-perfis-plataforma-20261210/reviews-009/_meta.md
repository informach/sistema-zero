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

## Atualização do full review na árvore209ae9a113

Revisão final de código atualizada sobre209ae9a1130d2afaff533e1ff043ae2e4a8650b9, usando esta rodada como base e deduplicando010–013. As13rodadas somam22achados, todos resolvidos. Nenhum novo defeito comprovado nesta atualização; nenhuma rodada vazia criada. Nenhuma fonte de produto alterada pelo revisor.

Foram reconferidos os contratos das sete apresentações, navegação desktop/móvel e tablet escolar, Início com ausência confirmada/retomada/revisão/retorno/falha, trilhas e mapa/lista sem bloqueios artificiais, preferências privadas por perfil e aviso dispensável aos25. A Faísca usa composição própria; desconhecimento da idade conserva apresentação neutra. A idade pessoal seleciona apresentação e coortes; a faixa curricular continua selecionando currículo e recursos. Admissão18–24 e continuidade25+ não convertem identidade. Ajuda e fundamentos permanecem disponíveis ao Realizador.

Explorador obrigatório revalidou Mural e Clube únicos, mesmas licenças, carimbo histórico imutável e filtro da faixa pessoal atual antes da paginação e dos caminhos diretos. A autorização civil termina na virada correta; reservas, comentários e anexo direto não reabrem outra faixa. Portfólio vitalício continua aprovado/público, paginado e separado do feed/conversa; o legado sem faixa não recebe classificação inventada. Ranking mantém true/false/null dos pais, XP e histórico, coortes privadas, cursor vinculado à identidade/geração/faixa e liga histórica distinta da semana atual. Preferência infantil não substitui autorização.

Deltas produtivos desde d905a471d8 foram relidos prioritariamente: discriminação da prévia antes de abrir leitores pessoais do Início; status adulto preservado no Showcase com pré-moderação Kids;0042gerada com enum novo nullable, sem CHECK de varredura histórica; filtro institucional anterior à autorização da lista mista do sino; remoção exclusiva do schema runtime na entrada do playground Studio; quadros Pensa declarados como retidos, sem mover sujeito/geração/versões. Os testes ajustados mantêm licenças, identidade atual, prévia administrativa explícita e estudo próprio da equipe; não restauram bypass de papel. Integração staging3adf não mudou esses contratos; alterações independentes de autoridade/exclusão de outras frentes não foram atribuídas à entrega sem interferência demonstrada.

Verificação leve fresca nesta árvore: Kids40pass/0fail/170asserts (HomeModel/HomeData/HomeEntry/PlatformNav/PlatformContext/TrackExplorer/PlatformSupports); Core10/0/58; Auth13/0/30. Explorador executou Members kids-social-calendar+kids-peer-access8/0/19 e Hub integration/kids-cohorts7/0/548; os logs foram conferidos pelo revisor. Total78testes/825asserts nesta atualização. As provas SQL, orçamento do Studio e rechecagens específicas010–013 permanecem vinculadas aos seus artefatos anteriores, sem alegar nova execução completa. gitdiffcheck passou.

### Evidência remota e gates separados

A frente principal informou sucesso do diagnóstico48646314132@019b8dbdc0: Pinta60/0 desktop+touch e Molda art-slot1/0. O helper usa somente cliques normais e leitura do estado do painel; não troca idade, direitos ou documentos para fazer o cenário passar. Essa evidência cobre o diagnóstico indicado, não substitui a qualificação da aplicação publicada.

O pipeline completo48646522600@209 está sob acompanhamento da frente principal; esta revisão não o declara verde. Permanecem separados do parecer de código: terminar CI na candidata final, retirar o workflow diagnóstico temporário, conferir aplicação autenticada e dados existentes após o fluxo canônico de staging e comparar desempenho publicado em condições equivalentes. A matriz de sete faixas usa transporte controlado; não equivale a sete sessões publicadas. A reprodução de voz comprova acionamento quando disponível, sem certificar saída audível em aparelhos. Bytes de bundle e uma medida SQL não são p95 de produção. Nenhum deploy ocorreu nesta revisão.

O inventário autenticado informado pela frente principal encontrou exatamente os dois espaços Kids globais Mural/Clube, ambos community_gated/requiresApprovaltrue. Isso qualifica a mistura concreta Membersnovo/Hubantigo como pausa fail-closed pelo contrato strict, sem comprovar janela de autorização antiga para a nova admissão. Não se infere ausência de instituições dessa listagem, que exclui espaços contidos. Não se abriu defeito presumido nem se exigiu alteração do wrapper canônico com base apenas nessa ordem.
