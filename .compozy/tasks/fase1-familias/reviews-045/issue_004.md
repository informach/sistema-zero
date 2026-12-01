---
status: pending
file: packages/funnel/src/server/family-order/store.ts
severity: high
author: codex
provider_ref: 20e404b01-commercial-review
---

# Período inicial recorrente precisa de fonte canônica Payments

Ausência de cycleAccess é convertida em paidAt+interval e marcada verified. Isso estima período no Funnel, contrariando contrato Core e proposta técnica. Documentação Efí confirma âncora de próximas cobranças pela criação da primeira cobrança e regra de último dia, não pela captura tardia. Payments deve fornecer período inicial com origem/âncora/identidade da captura; até lá awaiting_period. Provar atraso, fim de mês e continuidade da renovação.

Consumidor corrigido pela root: removido initialCyclePeriod e a inferência
paidAt+interval. RED reproduziu entrega indevida; GREEN SQL34/240 e probe
Funnel+Members2/30 mostram dinheiro preservado, awaiting_period, ausência de
licença e confirmação posterior idempotente sem débito novo. Fixtures positivas
fornecem período explicitamente; o contrato com o produtor atual sem período
continua testado. Review independente final limpo do consumidor.

**Permanece pending:** origem/âncora factual no Payments, calendário Efí,
captura inicial/renovações/recovery e provas de mês/leap/fora de ordem. Não
requalificar períodos antigos estimados só pela instalação deste código.
Todos os ajustes pertencem à coordenadora. Não é aceite da P1-05.

