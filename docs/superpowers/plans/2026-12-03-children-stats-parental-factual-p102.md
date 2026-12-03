# G4 — retirar acesso financeiro do resumo parental antigo

Escopo aprovado: somente rota antiga de children-stats e consumidores ativos. Cron semanal e GetChildrenStatsService legado permanecem inalterados. Sem schema/DDL, ambiente ou publicação.

Há consumidores reais do BFF em três telas para legacy_profile. O contrato antigo inclui campos sem fonte no dashboard nativo; não inventar ranking, ferramentas, jogos, XP ou ausência de atividade para conservá-lo. A resposta reutiliza `{children: ParentDashboard[]}` com schema do Core existente. UI usa o relatório parental nativo já disponível, preservando mapa, semana, Jornada, contagens, estados de falha e blocos laterais; extras não qualificados são indicados como indisponíveis, não negativos comerciais.

1. RED oficial HTTP: callback financeiro não pode ser chamado; guardião atual B distinto do criador A obtém fatos nativos; revogado recebe recusa; childUUID=adultUUID não é descartado; fonte fora/retorno incompleto nunca vira coleção vazia.
2. Adapter novo GetGuardianChildrenStatsService valida IDs e delega ao GetGuardianDashboardService. Extrair prepare interno `{value,assertCurrent}` sem mudar execute: o batch conserva todas as janelas até retornar, sem frames públicos nem renovação.
3. Compor adapter junto ao guardianDashboard; alterar somente import/tipo e bloco exato da rota. Resolver ParentActor atual. Serviço legado continua sendo dependência do cron, não da borda.
4. BFF/client/hook usam ParentDashboardSchema; resposta divergente/missing/indisponível falha. Não preencher estatísticas ausentes com zeros. Componentes antigos reutilizam GuardedChildProgress e dados nativos para cartões/resumo; conservar outros controles/planos/laterais.
5. Prova SQL/Auth real existente ampliada quando houver janela serial combinada; identidade e SQL são reais quando possível, dublês explicitamente rotulados. Testes unitários/HTTP/UI dirigidos e Biome, nenhum tipo/build global local.
6. Manifesto congelado e handoff antes de integração Root. Nenhum commit/push.
