---
status: resolved
file: packages/community-kids/src/components/kids/profile-management.tsx
line: 367
severity: medium
author: codex
provider_ref: a7-legacy-archive-capability
---

# Não oferecer arquivamento financeiro legado no editor canônico

O formulário canônico mostrava Arquivar perfil, chamava DELETE/api/profiles e
oferecia diálogo que promete liberar a vaga e ocultar o perfil globalmente.
archiveOwned recusa custódia/guardas deliberadamente. A proposta distingue
revogar responsável, encerrar fonte, excluir adulto e pedido verificado de
exclusão da criança; não concede arquivamento global unilateral ao principal.

Corrigida a superfície: ação/dialog/comando legados só ficam disponíveis após
prova de legado; no canônico não são oferecidos. Mantida a cerca do backend.
Testes conferem ação ausente no canônico e presente no legado; Kids20/80 passou.
Botões quebram linha em telas estreitas, sem ocultar transbordo artificialmente.

Isso não implementa arquivamento global de identidade compartilhada. Qualquer
função futura desse tipo exige contrato próprio e efeitos sobre outros guardiões
e fontes; não substituir principalidade por poder universal. Diretório003,
regularização etária e os demais gates continuam abertos.
