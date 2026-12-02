---
status: pending
file: packages/community-kids/src/app/pais/crianca/[id]/page.tsx
line: 35
severity: high
author: codex
provider_ref: a7-parent-directory-cutover
---

# As páginas parentais ainda excluem perfis canônicos

FamilyPage e ChildPage usam server/profiles.listReadonly, shim do member-shell
para GET/auth/profiles. AuthListProfilesService chama listLegacyForSession,
que exige custódiaNULL e ausência de histórico de guarda. Um perfil criado
pelo fluxo familiar canônico fica fora dessa lista; ChildPage redireciona para
Família antes de montar o editor. Um acompanhante sem propriedade financeira
também não ganha o percurso por ter uma guarda atual.

O editor isolado e seu BFF funcionam, mas não qualificam essa navegação real.
Não retirar os filtros legados nem juntar genericamente listas financeiras:
integrar diretório parental por guarda atual e capacidades, com os leitores/
seleção/abas afetados como unidade. Respeitar privacidade do acompanhante,
admissão pendente, paginação, ausência de compra e revogação com sessão aberta.
Qualificar a página real até Auth, além dos componentes com transporte controlado.

Evidência atual é revisão de código: FamilyPage:35, ChildPage:35,
Authlist-profiles.service.ts:16 e profile.repository.ts:70–86. Não houve teste
remoto ou ativação para afirmar comportamento implantado. A7 e P1-02 abertas.
