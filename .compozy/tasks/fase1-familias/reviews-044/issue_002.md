---
status: pending
file: packages/community-kids/src/app/pais/familia/nova/family-profile-creation-client.tsx
severity: medium
author: codex
provider_ref: 0b69c2687-ui-review
---

# Polling precisa sobreviver a uma consulta indisponível

setTimeout é único; no catch só error muda, fora das dependências do efeito. Uma503 interrompe acompanhamento para sempre. Reagendar serialmente com abort/retomada manual e provar503 seguida de admissão.

Revisão independente somente leitura; root executa todos os ajustes. P1-02 aberta.

