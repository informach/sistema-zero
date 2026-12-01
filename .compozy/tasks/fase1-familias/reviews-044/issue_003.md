---
status: pending
file: packages/community-kids/src/app/pais/familia/nova/family-profile-creation-client.tsx
severity: medium
author: codex
provider_ref: 0b69c2687-ui-review
---

# Escolher família administrável sem truncar inventário

UI escolhe primeira família ativa, mas listForUser inclui associação só financeira. BFF limita famílias25 sem cursor. Uma família sem manage_family pode ocultar a administrável. Percorrer famílias e oferecer seleção identificada, sem promover permissões.

Revisão independente somente leitura; root executa todos os ajustes. P1-02 aberta.

Diretório canônico próprio filtra manage_family/vigência/família ativa antes
do limite; BFF/Gateway preservam cursor/contrato privado. UI percorre todas
as páginas e exige escolha entre múltiplas famílias, sem fallback financeiro
ou promoção de permissões. AuthSQL62/298 e BFF/Gateway13/196 passaram; revisão
backend limpa. Browser ampliado ainda pendente; não marcar aceite por código.

