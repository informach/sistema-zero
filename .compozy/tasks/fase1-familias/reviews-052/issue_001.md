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

02/12 — unidade1 corrigida no código: remove cancelamento por recusa/tempo,
preserva autoria explícita, concilia dinheiro sem depender do GET e confirma
configuração pela projeção estrita e GET posterior ao PUT. RED5/6, regressão
524/1616, SQL219/941, probe3/65; revisão independente sem novos achados.
Permanece pending: unidade2 (regularização consentida da primeira com desconto),
gates do novo SHA, preflight dos pedidos legados e aceite integrado.

Unidade2 também corrigida no código: chargeAmount por ID em intenção/POST,
notificação e confirmação SQL; primeira descontada admite retry explícito com
zero ciclos, fonte do preço futuro e período vigente. Resposta perdida só GET,
sem repetir token/débito. RED21/2→SQL34/130; regressão SQL232/978 e524/1616.
Revisão independente limpa. Status continua pending pelos gates/rollout,
inventário dos pedidos antigos e aceite integrado, não por falta da unidade2.
