---
status: pending
file: packages/funnel/src/server/family-order/store.ts
severity: high
author: codex
provider_ref: 20e404b01-commercial-review
---

# Período inicial recorrente precisa de fonte canônica Payments

Ausência de cycleAccess é convertida em paidAt+interval e marcada verified. Isso estima período no Funnel, contrariando contrato Core e proposta técnica. Documentação Efí confirma âncora de próximas cobranças pela criação da primeira cobrança e regra de último dia, não pela captura tardia. Payments deve fornecer período inicial com origem/âncora/identidade da captura; até lá awaiting_period. Provar atraso, fim de mês e continuidade da renovação.

Achado confirmado por revisão independente de código; reprodução adversarial ainda a executar pela root. Todos os ajustes pertencem à coordenadora. Não é aceite da P1-05.

