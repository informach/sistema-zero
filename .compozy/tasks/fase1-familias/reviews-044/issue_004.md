---
status: resolved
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

Provas recebidas: primeiro browser1fcc90f29/run46755483320 passou a consulta
503→refresh→fonte atual v2 e resposta antiga cancelada. Após integração da
recuperação durável, browserec2d05dba/run46766129843 passou a mesma causa,
invalidação da seleção antiga no refresh e fonte atual v3 enviada na troca,
além da recarga/ACK perdido. Quatro capturas foram inspecionadas: identidade
ParentShell/fontes/ações preservada, mobile sem overflow horizontal. Captura
do pedido incerto reteve scroll anterior; fixture foi ajustada para fotografar
do topo, sem mudar produto. Revisão funcional resolvida; CI/rollout globais e
P1-02 continuam abertos.

