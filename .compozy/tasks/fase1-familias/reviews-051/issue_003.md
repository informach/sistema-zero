---
status: pending
file: packages/core/src/scholarships/index.ts
line: 284
severity: medium
author: codex
provider_ref: p109-frozen-terms-visible-at-approval
---

# Exibir os termos congelados antes da aprovação

A indicação congela scope/renewal, mas ScholarshipAwardAdminView e o diálogo
não os apresentam. Se o programa mudar depois da indicação, a administração
não consegue conferir o que a aprovação de fato concederá. Incluir somente os
termos congelados necessários (cobertura, duração e renovação), sem notas
restritas; renderizar esses dados no diálogo mantendo a identidade do Admin.

Não reconstruir a partir do programa atual. Provar indicação, mudança do
programa, consulta e apresentação dos termos originais. Correção pendente.
