---
status: resolved
file: packages/community-kids/src/app/pais/familia/nova/family-profile-creation-client.tsx
severity: medium
author: codex
provider_ref: 0b69c2687-ui-review
---

# Correlacionar resposta da operação no BFF

Schema válido de outra família/nonce/perfil era aceito. Root vinculou resposta de criação à família e requestId e admissão/troca ao perfil; fontes à família. Provas negativas com estruturas válidas e IDs divergentes agora retornam503. BFF/helper8 testes37asserções passaram. Independente confirmou ponte de paginação; não fecha UI toda.

Revisão independente somente leitura; root executa todos os ajustes. P1-02 aberta.

