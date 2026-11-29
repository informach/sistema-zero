---
status: valid
file: packages/payments/src/application/create-subscription/create-subscription.service.ts
line: 120
severity: high
author: claude-code
provider_ref:
---

# Issue011: mesma captura financia crédito de troca e estorno integral

## Review Comment

O ciclo pago que alimenta o crédito da troca não possui reserva financeira na captura. A correção009 mantém corretamente o pagamentoPAID durante EXECUTING/PENDING/UNKNOWN do refund, mas o leitor de billing ainda oferece esse ciclo como fonte de crédito. No sentido inverso, depois de financiar desconto na primeira cobrança da assinatura nova, a captura antiga continua integralmente estornável.

Filtrar a leitura não resolve a concorrência: a troca pode obter cotação, o estorno reservar a captura, e a criação da assinatura consumir a cotação anterior. O mesmo agregadoPayment/CAS precisa arbitrar ambas as decisões antes dos efeitos externos. A fonte não pode financiar crédito e devolver integralmente a mesma quantia. Resultado de rede desconhecido conserva reserva; crédito aplicado não pode ser liberado apenas porque a assinatura foi criada ou cancelada.

## Triage

- Decision: `VALID`
- Notes: Integração do fluxo legado de troca com o estorno integral, não construção da razão parcial geral daP1-07. Três reproduções de comportamento: refundUNKNOWN antes da troca, crédito aplicado antes do refund e refund durante criação da assinatura alvo. Teste `packages/payments/tests/application/plan-change-credit-review009.test.ts`:0pass/3fail,4asserts,80ms emBun1.3.11, antes de alterar código produtivo. O arquivo mantém009 no nome por ter surgido na revisão independente daquela correção; esta issue registra a causa distinta de conservação da captura.
