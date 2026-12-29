---
status: resolved
file: packages/core/src/commerce/family-order.ts
severity: medium
author: codex
provider_ref: p105-320cfa2dc-fff917c90
---

# Meses contratados usam calendário de São Paulo

addCalendarMonths usava somente calendárioUTC, contrariando especificacao-completa.md §comércio: instantesUTC e calendário America/Sao_Paulo. 2027-03-01T01Z equivale28/02 às22h;12meses terminam28/02/2028 às22h local, não29/02 às22h.

Novo helper local preserva hora/milissegundos e reutiliza a aritmética de meses; APIUTClegada intacta. Revisão detectou residual de zero meses na hora repetida de2018; RED0/1, corrigido com cópia imediata após validação. GREEN Core39/173; revisão do delta final limpa.

Fonte de aceite: proposta comercialv7, técnicav1.5 e recorte P1-05. Revisão inicial somente leitura; provas executadas pela coordenadora apenas onde explicitadas. Não é aceite de toda P1-05.

