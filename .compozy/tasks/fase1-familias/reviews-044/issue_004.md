---
status: pending
file: packages/community-kids/src/app/pais/familia/nova/family-profile-creation-client.tsx
severity: medium
author: codex
provider_ref: 0b69c2687-ui-review
---

# Retomar a admissão pela causa e pela fonte atualizada

needs_action exclui a fonte atual e não atualiza fontes, impedindo retomar quando vaga volta. Toda causa é descrita como falta de vaga, mesmo idade/responsabilidade. Atualizar inventário sem perder tentativa e orientar pela causa factual.

Revisão independente somente leitura; root executa todos os ajustes. P1-02 aberta.

Código ajustado pela root: refresh cancelável do inventário completo, fonte
atual incluída com versão nova e orientação por failureCode. Erros de consulta
de fontes ficam separados dos erros de alteração, sem ocultar um ACK perdido.
Helpers6/26 e revisão independente sem bug funcional residual. **Pending até
prova de integração:** nova fixture React/Chromium no workflow de interfaces
exercita503, atualização, mesma fonte/v2 no POST e resposta antiga cancelada
após remontagem. Não rodar build/browser local; aguardar evidência GitHub e
inspecionar as imagens. 044001/003 continuam abertas.

