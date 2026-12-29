---
provider: manual
pr:
round: 8
created_at: 2026-12-10T17:30:08.755Z
---

## Summary
- Total: 3
- Resolved: 3
- Unresolved: 0

## Scope
Lote 8 desde HEAD 5fb5d226bd: ranking mensal e liga semanal por autoridade/coorte atual; fatos Auth de proveniência e profile_allocation restrito ao contrato de ranking; RR final com licenças e controles dos pais; idade pessoal exata; cursor preso ao sujeito/geração/mês/snapshot/faixa; privacidade de fotos e identidade pública; integração de leitura própria e posição no perfil público; remoção de corte11+ e opt-in infantil. Reviews006/007 e comunidades/portfólio L7 não foram duplicados. Qualificação global/browser/CI lote9 fora de escopo.

## Verification
- Explorador independente revisou captura/revalidação, SQL, fotos e política de público; confirmou o mesmo achado de links Kids, sem outro bug material de autorização confirmado.
- Reprodução da projeção CurrentRankingService.league confirmou ausência de profileId para identidades Construtor públicas com publicProfileEligible e publicProfileEnabled=false, como produzido no SQL Kids.
- Reprodução temporal com NativeOwnGamificationService real: dados próprios consumindo1000ms e coorte opcional falhando1500ms depois derrubam /me com CURRENT_LEARNING_ACTOR_UNAVAILABLE, pois o trabalho opcional abriu janela própria e ultrapassou a original. Registrado separadamente; não se recomenda ampliar o prazo nem retornar dados após expiração.
- Members: `bun test tests/integration/native-own-gamification.test.ts tests/integration/journey-ranking-independence.test.ts tests/unit/current-cohort-gateway.test.ts tests/unit/ranking-cursor.test.ts`: 23 pass, 0 fail, 137 expectativas.
- Kids: `bun test tests/ranking-hub.test.tsx tests/ranking-shown.test.ts`: 16 pass, 0 fail, 60 expectativas.
- Core: `bun test src/ranking-cohort-facts/index.test.ts src/kids-platform/kids-platform.test.ts tests/ranking-cohort-facts.test.ts`: 12 pass, 0 fail, 64 expectativas, dois arquivos existentes executados.
- Biome dirigido inicial: Checked32files, No fixes applied, exit0.
- Execução SQL inicial do explorador: 6 pass, 3 fail. Contextos sintéticos de autoridade expiravam pelo relógio monotônico real durante o seed e eram reutilizados; implementador confirmou e corrigiu a fixture para produzir contexto factual novo por RPC, sem ampliar deadline produtivo. Prova de população201 e resultados finais SQL/tipos ainda pendentes nesta etapa; não usar esses tempos de seed como latência da consulta.

## Rechecagem das correções
- SQL Members executado pelo revisor com a fixture de autoridade atual corrigida e fix do link: `bun test tests/db/current-ranking.test.ts`, 9 pass, 0 fail, 118 expectativas, sem skip. Tempo total71.04s inclui criação de bancos, migrations e seed; operação com população201 registrou ranking201_sql_ms242, incluiu201 sujeitos, posição própria201 e página20. Auth nas provas Members é protocolo sintético; isto não mede p95 de rede/produção.
- SQL Auth independente: `bun test tests/db/ranking-cohort-facts.test.ts`, 8 pass, 0 fail, 32 expectativas, sem skip,4.56s. Origem financeira/alocação, UUID em namespaces distintos, RR testemunhada e timeout original exercitados.
- Budget opcional real: leitura própria1s, mensal1.5s ignorando abort; resposta da leitura própria aos1707ms com dados intactos e rankingUnavailable, abort observado e resultado tardio descartado. O assert original não foi relaxado.
- Novo teste durável autorizado: `tests/unit/native-ranking-budget.test.ts`, com orçamento real e meia-noiteSP. `bun test tests/unit/native-ranking-budget.test.ts tests/integration/native-own-gamification.test.ts tests/integration/journey-ranking-independence.test.ts tests/unit/current-cohort-gateway.test.ts tests/unit/ranking-cursor.test.ts`: 25 pass, 0 fail, 151 expectativas.
- Journal e snapshot0318 comparados estruturalmente com HEAD0317: prefixo intacto, somente account_id nullable e colunas/FK/CHECK de proveniência da liga; nenhuma outra alteração estrutural. Exit0.
- Ajustes preventivos da UI e TTL civil foram relidos: frame SSR não combina faixas, hash de contexto reinicia estado, estado restarting retira também posição própria e liga enquanto recarrega; fatos de idade expiram à próxima meia-noiteSP dentro da janela original. Revisor confirmou a expiração com cenário02:59:59.900Z→03:00:00.100Z.
- Uma tentativa de reexecutar UI/Biome não iniciou os comandos: o PowerShell/CoreCLR falhou por OutOfMemory antes do runner, durante pressão de memória das checagens de tipos. Implementador informado; não foi falha de teste nem gerou issue de produto. Verificação posterior sequencial concluiu normalmente.
- Kids final: `bun test tests/ranking-hub.test.tsx tests/ranking-shown.test.ts`: 19 pass, 0 fail, 71 expectativas, incluindo frames SSR divergentes, limpeza do pódio/posição/liga durante reinício e aposentadoria de promessa da instância anterior.
- Biome final: `bunx biome check --no-errors-on-unmatched <39 arquivos TS/TSX alterados>`: Checked39files, No fixes applied, exit0. A formatação transitória dos testes foi corrigida pelo implementador; o revisor só formatou seu arquivo de teste autorizado.
- Revisor alterou apenas artefatos de review e o novo teste explicitamente autorizado; nenhuma fonte de produto foi editada.
- Na rechecagem final do TTL civil, confirmado novo caso de fronteira semanal: operação inicia antes da segunda-feira00hSP, aceita fatos de idade depois e conserva escopo da semana antiga sem historicalBand explícito. Algoritmos reais de serviço/roster/league retornaram colega Visionário com viewerRealizador. Registrado em issue003high; rechecagem da correção pendente.

## Fechamento da fronteira semanal
- Implementador acrescentou guard em league para semana vencida sem historicalBand explícito e guard em enroll para exigir a semana atual antes de escrever. Revisor releu as mudanças e repetiu o cenário de virada com métodos reais de serviço/roster/league/enroll: membership existente recusa o board, membership ausente recusa a inscrição antes de escrita. Ambos CURRENT_COHORT_UNAVAILABLE.
- Revisor executou PostgreSQL real: `bun test tests/db/current-ranking.test.ts --test-name-pattern 'segunda|fechamento da semana'`:2pass,0fail,5expectativas,14.03s,sem skip. Fechamento histórico explícito e banda guardada continuam funcionando.
- Logs do implementador foram lidos: RED SQL da virada antes do fix; GREEN dirigido2/5; completo final10pass,0fail,119expectativas, ranking201_sql_ms230. O revisor já havia executado os9casos anteriores integralmente,9/118, com população201em242ms.
- Implementador informou Members/Kids types exit0 e regressões access-rights/preferências52/227; essas execuções não foram atribuídas ao revisor. Qualificação global do lote9 permanece própria.

## Recommendation
Sem bloqueios pendentes neste review dirigido: high1 e medium2 corrigidos e revalidados; critical/low0. Tipos, pipeline global e navegador permanecem gates próprios do implementador. Não declara a feature inteira pronta para merge/deploy. O ensaio de população201 usa PostgreSQL real e RPC Auth sintética; não equivale a p95 de produção ou prova de capacidade para uma população arbitrariamente maior.
