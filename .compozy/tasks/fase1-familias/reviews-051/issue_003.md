---
status: resolved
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
programa, consulta e apresentação dos termos originais.

Corrigido no código: DTO obrigatório com scope/renewal da concessão; AwardTerms
em decisão e histórico, com tokens/componentes do Admin. Mostra benefícios,
perfis contemplados/limite, duração e renovação por análise. Mural/Clube seguem
os vínculos do perfil. Notas não entram no resumo. Recibos antigos recebem os
dois campos somente da concessão congelada, sem alterar hash ou recibo gravado.

RED SQL 0/1; regressão detectou chamada partial no ZodReadonly, corrigida com
unwrap antes de partial. Revisão independente encontrou também texto indevido
de comunidade geral, corrigido. Sem achados remanescentes no delta.
Roteiro de navegador verifica programa alterado, termos originais e cinco
larguras no diálogo. Execução visual/tipos/SQL remoto ainda necessários; não
afirmar aceite completo ou validação visual sem os resultados do GitHub.
