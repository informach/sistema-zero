# G3 — gamificação própria por sujeito

## Unidade atual autorizada

Fechar cinco caminhos: `GET /members/gamification/me`, férias, missões próprias, claim de missão e baú de unidade. Não mudar regras, catálogo, recompensas, datas civis, teto diário ou DTOs. Nenhuma tabela/carteira/motor novo. Histórico sem geração/origem comprovada permanece classificação explícita. Ranking geral continua subunidade obrigatória aberta, nunca uma coorte ou zero fabricados.

Fonte única antes de SQL: `CurrentLearningActorAuthority`/Auth atual, capturada nominalmente com a janela original, geração UTC6 e observer. Origem A vem de `identity`; B só autoriza a sessão; C vem de `financialOrigin` comprovada (inclusive null conhecido). Study usa kids e não escolhe adult. Conta regular na interface Kids continua adult. Papel virtual de equipe só vem do Auth atual, não do claim. Persona e XP não dependem de compra; uma operação comercial continua exigindo V1 real. Não ativar direitos positivos nos cursos/ferramentas.

## Reuso factual

- `GetGamificationService`: compartilhar projeção de XP/streak/badges/Jornada, separando explicitamente dono A e conta financeira C. Jornada infantil lê `KidsJourneyQueryService` com `{P,A}`, sobre `readKidsJourneySnapshot` existente. Não materializar criança na leitura. Jornada adulta conserva sua projeção e freezes monotônicos existentes dentro de TX qualificada; não inventar currículo vazio em falha.
- `SetVacationService`: preservar integralmente validação de calendário/30 dias/limpeza. Reutilizar upsert de férias, agora sob trava/lifecycle/geração e origem A; não recriar adulto removido.
- `GetMissionsService`/`ClaimMissionService`: compartilhar atribuição determinística, contagens do ledger, filtros de oportunidades, metas e respostas. Separar A (Jornada/fatos) de C (AccessCheck V1). Cnull não consulta A/B como pagador. Missões sem gate comercial seguem suas regras. A presença de vaga ao vivo precisa vir do leitor factual de vaga já preparado, não de comunidade/curso fictício.
- `claimMission` em `gamification.repository.ts`: extrair literalmente a operação transacional existente, mantendo claim+XP+moedas/teto/badges na mesma TX. A recontagem e a validação da missão também ficam sob a trava de gamificação; falha reverte todos os efeitos. Não converter claim sem perfil agregado comprovado em prêmio/zero sintético.
- Baú: `LearningCourseAuthorization` e `readQualifiedLearningCourseProgress` existentes, com A/P corretos e guard V1 de C. Nenhuma licença FREE. Equipe em `content_preview` não recebe prêmio de aluno. Mesma política `awardUnitChest` extraída literalmente e `awardForSubjectInTransaction` na TX do baú. Curso/módulo/publicação/lesson bindings atuais, recontados no snapshot qualificado; vazio/incompleto não paga. Replay permanece idempotente no ledger.
- Licença comercial lida antes e consumida novamente `FOR SHARE` na TX de claim/baú por `readActiveEntitlementsForReservation` (mesmo predicate/mapper V1). Sem mutex C após quota e sem HTTP sob lock. Conservar o prazo original e o vencimento real até o final; revogação antes impede, durante aguarda e rollback não deixa claim órfão. Comparação de sombra é observação, nunca decisão positiva.

## Arquivos/hunks

Novos `application/gamification/native-own-gamification.service.ts`, `infrastructure/persistence/drizzle/native-own-gamification.repository.ts`, factory e testes próprios. Helpers puros/SQL novos somente quando extraem as regras existentes para uso dos dois caminhos.

Parciais mínimos: tipos/entrada qualificada ou projeção pura dos cinco serviços antigos; `gamification.repository.ts` para leitores compartilhados/budget e extração literal do claim/férias; `gamification-profile-read`, `kids-journey.repository` e dependências factuais para callback de orçamento antes de cada SQL; primitivas de progresso/oportunidades existentes para namespace explícito; plano puro do baú compartilhado com AwardGamificationService. Toda instância ligada à TX recebe budget explícito e imutável; sem Proxy/cast/estado de budget compartilhado entre pedidos.

Compartilhados reservados: `members.routes.ts` somente esses cinco grupos, `composition-root.ts` somente import/novo deps G3; montagem de teste em `tests/helpers.ts` na mesma região. Não tocar foto R2, cron, lesson-freecut219, children-stats ou schema/DDL. Reutilizar o extrator de ator próprio de G1/G2, com mensagem apropriada se necessário sem afrouxar seu predicado.

## Provas e sequência

1. RED com A/B/C distintos e UUID adulto/perfil coincidente; leitura própria não usa B/C como origem nem devolve dados do outro namespace. Indisponibilidade, SID revogado, adulto terminal e geração divergente recusam.
2. Me/Jornada e férias: preservar DTO/regras, adulto atual e criança com B após A removido, Cnull legítimo, readonly sem registro sintético; duas ordens de cerca/escritor e expiração sob espera/efeito.
3. Missões: atribuição/progresso iguais, produto real em C (A/B sem compra não substituem), Cnull sem gate inventado; concorrência/replay; erro entre claim e prêmio reverte claim, ledger e saldo; expiração/revogação comercial antes/durante impede efeito.
4. Baú: curso nativo real, todos os bindings/publicações na mesma identidade; incompleto/módulo estrangeiro/preview não premiam; replay/duas abas1x, falha no prêmio/TTL reverte, C real com A removido/B atual e fonte indisponível.
5. HTTP dirigidos e probe Auth→Members real separados dos dublês; manifestar exatamente arquivos, logs, RED/GREEN, limitações e gates do corte conjunto. SQL sempre em janela serial combinada.

## Subunidades obrigatórias fora desta implementação

`getRanking` checa a matrícula do viewer pela conta recebida, mas calcula a coorte inteira com `gamification_profiles.account_id`. Esse campo agora é A histórico. C do viewer não qualifica o C dos demais; pode produzir posição1/total0. Enquanto não há fonte de coorte factual qualificada, pedido de ranking em me precisa indisponibilidade explícita compatível com a UI. Não omitir silenciosamente, copiar A→C, produzir coorte personalizada ou tratar indisponibilidade como ausência de posição.

Proposta separada de fonte: propósito próprio, candidatos discriminados kind/id/A/geração, echo/hash do pedido inteiro, C atual conhecido/null conhecido versus não qualificado, lifecycle/registro/custódia e janela original<=2s. Captura de candidatos Members, RPC fora de lock, confirmação do mesmo conjunto/fatos no snapshot final; limite/continuação completos sem somar páginas incompatíveis. O bootstrap Auth `/auth/internal/kids-journey/profile-cohort` só atesta pares profile/account históricos e não supre esse contrato financeiro atual.

Inventário restante a coordenar: league (inclui escrita lazy de membership), ranking global/paginação/hidratação, challenge, Studio unlocks, remix e activity. São consumidores reais, alguns gravam por IDs genéricos e outros chamam Hub. Não são declarados corrigidos por estes cinco caminhos nem adiados para outra fase; precisam corte P1-02 conjunto com fontes e efeitos próprios, preservando os mesmos motores e as fronteiras de Root.
