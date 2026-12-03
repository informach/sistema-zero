---
status: resolved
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
backend limpa. Browser46766129843/SHAec2d05dba passou a escolha explícita da
família na segunda página, sem consultar fontes antes da escolha. SQL dos sete
serviços e tipos de identidade passaram. Resolvida no código e prova funcional;
implantação/aceite integrado da P1-02 permanecem abertos.

