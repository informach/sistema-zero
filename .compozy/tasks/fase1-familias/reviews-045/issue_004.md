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

**02/12 — corrigida no código; pending somente qualificação remota/rollout.**
0034/12eddbefc persiste origem imutável;0035_cultured_epoch agenda a retomada,
ambas geradas oficialmente, sem backfill estimado. PrimeiraID da criação ou
preparação; legado só pelo fato pricing/COMPLETED cruzado, nunca history mínimo.
Mesma resolução estrita em criação/notificação/retry/recovery/conferência,
EOM original/dia numérico, política civil SP versionada. PAID/NULL/review são
confirmáveis sem segundo payment.paid, inclusive inbox consumido/pai cancelado.
Audit usa versão atestada depois das próprias escritas, preservando CAS externo.

Payments513/1553 +SQL215/912, Funnel219/962 +SQL60/460, probe3serviços/DBs3/65:
1010 testes/3952 asserções sem falhas/skips nos conjuntos citados; opt-in de
business-audience é separado no CI canônico. Probeusa serviços/repos/outbox
reais e somente Efí simulada, sem API financeira real. Revisões independentes
corrigidas. Não requalificar VERIFIED histórico nem inferir datas de origem.
Fonte12ed passou quatro tipos46870938325 e seteSQL46870938253; unidade2 ainda
exige novo SHA/gates/rollout. Isso não aceita P1-05 nem fecha reviews052/001.

