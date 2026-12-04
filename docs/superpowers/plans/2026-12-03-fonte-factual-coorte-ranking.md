# Fonte factual da coorte de ranking — unidade isolada

Checkpoint Root aprovado em 03/12/2026. Implementar somente a observação Auth; não compor consumidores nem alterar ranking, liga, licenças ou regra em sombra. Base e sete decisões V1: `.tmp/g3-native-cohort-design-review.md`.

1. Extrair literalmente a observação Pensa para `subject-financial-facts.reader.ts` e schemas neutros Core. O wrapper, nomes exportados, resultado, canonicalização e hash Pensa V1 permanecem compatíveis. Nenhum participante fictício.
2. Leaf Core `ranking-cohort-facts`: propósito privado `ranking_cohort_facts_v1`, operationId, 1–50 alvos discriminados, ordenados/únicos por namespace/ID, geração UTC6 e janela original de até2s. Resposta estrita, eco integral, uma observação por alvo na mesma ordem e hash. Known/null, unqualified, not_current e lifecycle terminal são fatos distintos; não são matrícula nem licença.
3. Porta/serviço/repositório Auth: mesma RR readonly, prazo original acumulado, timeout antes de cada SQL, guardas monotônicas até depois da transação. Falha invalida o batch inteiro; sem resposta parcial, rebase por item, nomes, contatos ou SID fabricado.
4. Rota privada exclusiva de Members, token configurado obrigatório, sem headers humanos, query ou aliases. No-store antes de parse apenas nesse path. Sem DI/env/DDL.
5. Provas puras/HTTP, regressão Pensa e SQL em banco GUID descartável. SQL somente na janela serial autorizada pelo Root. Provar A/P/C distintos com A/C removidos, namespaces coincidentes, UTC6, origem alterada, null versus unqualified, terminal, batch50 e falhas de prazo/lock sem dados parciais.

O limite50 é técnico por requisição, nunca inventário total. Esta unidade não qualifica a integração Members/coorte/paginação/ranking/liga e não muda as decisões V1: ranking XP>0, membership de liga pode ter zero factual, opt-out corrente sem reescrever semana encerrada, régua lazy atual, empate1224/semanaSP/mínimo5 e exclusões comerciais existentes. Sem novos SKUs ou grants.
