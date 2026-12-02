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

## Ajuste preparado pela coordenação —02/12

Fonte Auth/Gateway/BFF/SSR e páginas Início/Família/ficha/acompanhamento/menu
agora usam diretório discriminado. B alcança o relatório nativo sem consulta
financeira; campos privados só principal+organize_activities. Menu sem cache
global, consultas tardias descartadas. Capacidade financeira não é o total de
guardas. Relatório local mínimo explícito; fontes externas/seletores ainda
pendentes. Formulário e nonces isolados por namespace+perfil, continuação de
PATCH tardio corrigida com RED/GREEN; review final sem residual.

Há testes das páginas reais com doubles de transporte e prova visual preparada
em320/390/768/1280. Não são prova integrada contra Auth real/Next implantados.
**Status permanece pending** até qualificação ponta a ponta, fronteiras de
seleção e aceite do relatório completo. Guia diretorio-parental.md e plano
docs/superpowers/plans/2026-12-02-diretorio-parental-canonico.md.
