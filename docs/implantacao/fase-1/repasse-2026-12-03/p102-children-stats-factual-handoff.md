# Handoff G4 — resumo parental por fonte atual

Unidade congelada para revisão Root. Manifesto `.tmp/p102-children-stats-factual-manifest.json` (27 arquivos; SHA256 `9e62b8f06228beae0eddf65105a223fb4e4cf43f6b27dc13e5e7d002dc05a1ab`). Cópia por caminho em `.tmp/p102-children-stats-factual-frozen`. Não houve commit, push, ambiente, DDL ou chamada externa. Manifestos anteriores intactos.

## Comportamento

A URL antiga continua necessária: Início, Família e página da criança a consomem para perfis legados. Members agora resolve ParentActor e exige `read_progress` atual por perfil pelo GetGuardianDashboardService real. GetGuardianChildrenStatsService valida todos os IDs, conserva cada janela original até o final do lote e nunca devolve recorte parcial ou números financeiros. Query não usa parseProfileIds antigo (que descartava inválidos e truncava50). Entrada limitada explicitamente a100 UUIDs; CSV cabe no DTO. Sem fonte atual,503; recusa atual mantém404; nenhum fallback para conta/creator/assinatura.

GetGuardianDashboardService ganhou prepare interno (value+assertCurrent); execute existente continua com a mesma projeção e cerca. Não há prova/closure no DTO HTTP. GetChildrenStatsService ficou exclusivamente no cron; foi removido de MembersHttpDeps. Seus testes de domínio continuam exercendo o serviço diretamente (serialização JSON para conservar as assertivas), sem alegar autorização HTTP.

BFF extraiu factory parent-children-stats com schema ParentDashboard existente, correlação exata do conjunto, no-store e propagação de erros. Somente lista factual realmente vazia retorna children[]. Não há defaults por campo nem resposta200 vazia para falha.

Kids passou a consumir ParentDashboard nativo. Reutiliza GuardedChildProgress; extração literal ConversationCard/CurriculumProgress evita ciclo de módulos. Preserva habilidades, Jornada, tópicos/recortes, semana, contagens, planos institucionais, controles laterais e resumo semanal. XP not_recorded fica explícito. Ranking, ferramentas e pendências sem fonte são apresentados como não consultados, não como não incluídos. Jogos usam GuardianGamesCard factual separado, com botão Cartão do jogo preservado sobre GameCardDialog existente. Não usa jogo da conta financeira. Frases da semana sem fatos limitam-se ao resumo, sem declarar ausência global de atividade.

## Hunks compartilhados

- Members composition-root: import adapter, instância após guardianDashboard, guardianChildrenStats em httpDeps; retirar childrenStats só da borda, manter cron.
- Members routes: import/tipo adapter, retirar dependência V1, substituir unicamente GET /parents/children-stats; região persona é do peer e deve ser conservada.
- Members dtos: somente comentário/query ChildrenStatsQuery max3700.
- Members tests/helpers: opção/deps guardianChildrenStats, hoist do serviço V1 para retorno legacyChildrenStats; região persona pertence ao peer.
- MemberShell clients: tipo ParentDashboard e getChildrenStats; index: import factory e substituição do bloco childrenStats.
- child-client: career.level→journey.level e nome atual passado ao painel.

Arquivos sharedWip no manifesto contêm outras frentes: não publicar o blob inteiro automaticamente.

## Provas

- RED oficial `.tmp/children-stats-factual-red.log`:0/1,200/vazio sem fonte atual em vez de503.
- Members5arquivos:26pass/0fail/140asserts (`.tmp/children-stats-factual-members-final.log`): atual, revogado, UUID coincidente, janela individual e batch, sessão híbrida/suporte/infantil/IDs inválidos; regressão V1 preservada.
- BFF2arquivos:6/0/65 (`.tmp/children-stats-factual-bff.log`): sem zeros, incompleto/alheio/duplicado/legado negados, status original e lista vazia medida.
- Kids4arquivos:49/0/207 (`.tmp/children-stats-factual-kids-final.log`): semana/habilidades/Jornada, limites, laterais, XP ausente e Cartão do jogo factual.
- Auth real `P102_TEST_DATABASE_URL=...15480/fase1_auth P102_TEST_REQUIRED=1 bun test tests/proposta/p1-02-children-stats-native.test.ts`:1/0/11 em14,16s (`.tmp/children-stats-factual-auth-real-second.log`). Auth+Members+Hub e bancos GUID com migrações reais; A fisicamente removido, B continua, adulto C=UUID do perfil não vira responsável, revogar a mesma SID B recusa. Nenhuma autoridade/reader dublê nesse probe. Transporte confiável do harness é explícito, não prova JWT/browser. GUIDs/processos encerrados. Primeira tentativa falhou só na fixture users.createdAt ausente, preservada como log first; timestamps corrigidos conforme helper real.
- Biome19 exclusivos sem alterações; diff --check do recorte limpo. Sem tipos/build/browser local.

## Integração pendente Root

Publicação conjunta Members+BFF/Kids, pois o contrato de resposta agora é ParentDashboard[], não ChildDashboardView financeiro. Root acrescentará o novo probe aos dois workflows Auth REQUIRED. Snapshot12 de tipos e gates globais continuam obrigatórios; testes acima não são aceite de fase.

Há avisos React act em efeitos assíncronos da suíte parental; testes não foram pulados e todos os dirigidos finais passaram. Nenhum teste final falhando. Cron semanal e sua fonte de finalidade própria permanecem unidade separada Root. Não houve alteração em autorização de cobrança, licenças, aulas ou persona.
