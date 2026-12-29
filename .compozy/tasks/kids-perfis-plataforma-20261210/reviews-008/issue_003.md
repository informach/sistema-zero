---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/current-ranking.repository.ts
line: 307
severity: high
author: claude-code
provider_ref:
---

# Issue 003: Recusar board atual quando a semana muda durante a leitura

## Review Comment

CurrentRankingService.league calcula weekKey antes de ownLeagueState e da preparação da coorte. Se a operação atravessa a segunda-feira à meia-noiteSP antes de aceitar os fatos de idade, o serviço conserva o escopo da semana anterior, mas CurrentRankingAges aceita fatos do dia novo. A janela continua válida por até dois segundos.

Nessa combinação, roster() reconhece o escopo como semana fechada e devolve participantes sem o filtro da idade atual. league() só aplica a seleção pela banda histórica se historicalBand foi explicitamente passado. A chamada final da rota usa esse parâmetro ausente, pois pretendia montar o board atual. Logo, nenhum dos dois filtros separa os pares.

A reprodução com o serviço e os algoritmos reais de roster/league, substituindo somente IOs, iniciou domingo23:59:59.900SP e avançou200ms no lookup do estado próprio. A resposta conservou weekKeyw:2026-12-07, declarou bandRealizador e trouxe também nome/XP de colega Visionário. Isso permite mostrar menores e adultos no mesmo board por uma virada de calendário, contrariando a separação exigida.

Distinguir explicitamente a leitura histórica de fechamento da leitura atual: uma operação destinada ao board atual precisa falhar/reiniciar se scope.weekKey não for mais a semana civil atual. Nunca executar o caminho histórico sem a banda histórica explícita. A inscrição/enroll também precisa recusar escopo semanal vencido, para não persistir participação histórica com fatos de idade do dia seguinte quando ainda não havia linha. Preservar o fechamento lazy com a banda guardada, que só calcula tier e não é devolvido como placar atual. Cobrir a virada entre viewer/ownLeagueState e a aceitação dos fatos, além da virada depois deles.

## Triage

- Decision: `VALID`
- Notes: Corrigido pelo implementador: league rejeita scope semanal vencido quando historicalBand não foi explicitamente informado; enroll exige a semana civil atual antes de qualquer escrita. Revisor releu os dois guards, repetiu a reprodução com os algoritmos reais nos casos de membership existente e ausente e confirmou CURRENT_COHORT_UNAVAILABLE, sem devolução do board e sem escrita de nova inscrição. SQL real reexecutado pelo revisor:2pass,0fail,5expectativas,14.03s, cobrindo virada semanal e fechamento histórico explícito preservado. O implementador também demonstrou RED SQL antes do fix e execução completa final10/119; logs foram lidos. Nenhuma fonte de produto editada pelo revisor.
