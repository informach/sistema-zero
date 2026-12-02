---
status: pending
file: packages/payments/src/application/create-subscription/first-charge-setup.service.ts
severity: high
author: codex
provider_ref: coordination-first-charge-recovery
---

# Preparação promocional cancela assinatura recuperável por recusa/tempo

`resume` exclui firstFailed do ajuste de preço e solicita cancelamento quando
firstFailed ou overdue24h. O teste de aplicação atual inclusive espera CANCELED
em cartão recusado. Contraria a decisão financeira da direção: conservar a
mesma assinatura/cobrança recuperáveis; tempo não comprova ausência de efeito.

Separar recusa de cartão/resultado desconhecido da divergência comprovada na
configuração do preço futuro e do pedido explícito de cancelar. Reutilizar a
reconciliação durável, sem repetir o POST de ativação, apagar o pagamento ou
liberar outra compra/crédito. Manter proteção do preço contratado na renovação
e autoridade da troca de plano. Não inventar consentimento para novo débito.

Provar RED→GREEN: primeira FAILED após24h mantém mesma identidade e retomada;
PENDING/UNKNOWN após24h não são canceladas pelo tempo; captura posterior grava
dinheiro/período uma vez; falha comprovada de preço e cancelamento explícito
conservam suas proteções. Revisão independente e gates antes de aceite.
