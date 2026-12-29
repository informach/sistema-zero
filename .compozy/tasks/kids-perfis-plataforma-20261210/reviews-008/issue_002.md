---
status: resolved
file: packages/members/src/application/gamification/native-own-gamification.service.ts
line: 164
severity: medium
author: claude-code
provider_ref:
---

# Issue 002: Limitar a coorte opcional ao prazo restante da leitura própria

## Review Comment

Depois de qualificar e carregar a leitura própria, me() aguarda ranking.monthly(), que resolve outra autoridade com nova janela de até dois segundos. expectedSubjectKey impede trocar sujeito/geração, mas não transmite o prazo restante da leitura original. O assertCurrent original só roda quando a consulta opcional acaba ou falha.

Uma leitura própria que gastou um segundo ainda pode retornar normalmente sem ranking. Se a coorte opcional falhar um segundo e meio depois, dentro da nova janela dela, o catch executa o assert da janela original já vencida e derruba /me inteiro. A reprodução com NativeOwnGamificationService real e fixture temporal retornou CURRENT_LEARNING_ACTOR_UNAVAILABLE aos2500ms, em vez de conservar a resposta própria com rankingUnavailable. Isso prejudica a independência da Jornada em caso de lentidão/queda da coorte.

Restringir o trabalho opcional ao orçamento restante original antes de aguardá-lo, com margem suficiente para devolver a leitura própria ainda válida. Propagar prazo/cancelamento pela leitura de ranking ou encerrar o enriquecimento antes de consumir essa janela. Não relaxar o assert e não devolver resposta própria depois de expirada. Cobrir leitura própria já parcialmente consumida, coorte lenta/indisponível e ausência de alteração de XP/recompensas.

## Triage

- Decision: `VALID`
- Notes: Corrigido pelo implementador: NativeOwn calcula o restante da janela original menos300ms, disputa a resposta opcional com timer, transmite validUntil e signal, cancela ao concluir e conserva o assert final original. A coorte estreita seu prazo e verifica cancelamento, sem renovar autoridade. Revisor executou prova com RELÓGIO REAL: leitura própria de1s e porta mensal de1.5s que ignora abort resultaram em resposta aos1707ms com XP100/moedas7/rankingUnavailable; signal abortado, deadline original-300ms e resultado tardio descartado. Teste durável autorizado criado pelo revisor em tests/unit/native-ranking-budget.test.ts; suite Members25/25,151expectativas passou, incluindo encerramento dos fatos de idade à meia-noiteSP. Nenhuma fonte de produto editada pelo revisor.
