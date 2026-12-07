import type { AgeBand } from '@sistemazero/core/age-bands'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { CourseAudience } from '../course/course'
import type { QualifyingByTier } from '../gamification/levels'
import type { MissionGoalType } from '../gamification/missions'

/**
 * Origem de um evento de XP — par (sourceType, sourceId) é a chave de
 * idempotência. `course_complete`/`quiz_perfect` são MARCOS (amount 0): só
 * contam p/ badges (cursos 100% e quizzes com nota 100); marcos NÃO movem
 * XP nem streak (streak só avança com evento novo de amount > 0).
 */
export type XpSourceType =
  | 'lesson_complete'
  | 'quiz_passed'
  | 'unit_complete'
  | 'course_complete'
  | 'quiz_perfect'
  // Atividade do Estúdio aprovada (auto-correção, fase 2). XP igual ao quiz.
  | 'studio_passed'
  // MARCO (amount 0): projeto do curso publicado no Mural dos Criadores
  // (sourceId = courseId). Gravado pelo webhook hub→members; combinado com
  // `course_complete` define o curso "qualificado" p/ o nível do aluno.
  | 'course_showcased'
  // Stable financial categories: functional milestones and final verification.
  | 'pensa_stage_complete'
  | 'pensa_cycle_complete'
  // Desafio MENSAL (game jam, 07/2026): publicou no Mural com a tag do mês
  // (sourceId = uuid determinístico do monthKey — `challengeSourceId`). XP real.
  | 'challenge_entry'
  // Clube dos Criadores (07/2026): tópico/comentário APROVADO pela equipe (sourceId =
  // id do conteúdo → idempotente; premiar só na aprovação bloqueia farm/rejeitado).
  | 'clube_thread'
  | 'clube_comment'
  // Prêmio de missão já creditado diretamente no perfil. A linha no ledger permite
  // reconstruir o ranking e compõe métricas semanais; o claim NÃO move o streak.
  | 'mission_reward'
  // MARCOS de missão (amount 0 — só contam p/ o progresso da missão; o prêmio vem do
  // claim). Idempotentes pelo sourceId natural (anti-farm): `studio_submitted` (bloco —
  // entregar ao professor), `course_rated` (curso — classificar), `room_item_buy`/
  // `avatar_part_buy` (item — comprar cosmético, sem circularidade de moeda) e
  // `mural_comment` (comentário APROVADO no Mural).
  | 'studio_submitted'
  | 'course_rated'
  | 'room_item_buy'
  | 'avatar_part_buy'
  | 'mural_comment'
  // Estúdio standalone no Mural (retenção pós-cursos, 07/2026):
  // `studio_published` = MARCO (amount 0) por publicação standalone (sourceId =
  // playId do post; um post novo = marco novo (republicar o mesmo projeto ATUALIZA o post e não notifica) — alimenta as
  // missões semanais/mensais gated por estudio-completo). `studio_publish_day` =
  // XP REAL (move streak/liga — a âncora diária de quem já acabou os cursos e só
  // CRIA), 1×/dia pelo sourceId determinístico do dia civil SP
  // (`studioPublishDaySourceId`) — spam de republicação não infla XP.
  | 'studio_published'
  | 'studio_publish_day'
  // CRIOU/editou no Estúdio Completo (retenção pós-cursos, 07/2026): XP REAL (move
  // streak/liga), 1×/dia pelo sourceId determinístico do dia civil SP
  // (`studioActivityDaySourceId`) — a âncora de quem já terminou os cursos e cria
  // SEM publicar. Sem moeda (não é torneira). Disparado pelo autosave do editor.
  | 'studio_activity_day'
  // MARCO (amount 0): remixou um jogo de colega do Mural ("Fazer a minha versão").
  // sourceId = playId do jogo ORIGINAL → re-remixar o mesmo jogo não conta de novo.
  | 'studio_remix'
  // MARCOS (amount 0): um jogo do AUTOR cruzou 10/100 jogadas no /jogar público
  // (sourceId = playId; crossing exato detectado no hub). Só destravam as badges
  // plays-10/plays-100 (+ troféu) — anti-farm natural: exige volume real de outros.
  | 'play_milestone_10'
  | 'play_milestone_100'
  // Cursos AO VIVO (14/10/2026) — MARCOS (amount 0; nada de XP por presença, o XP vem das
  // rotas de aula de sempre): `live_encounter` = a criança foi recebida num encontro (sourceId =
  // ocorrência; conquista `live-first-encounter` + missão semanal `live_encounter`) e
  // `live_course_complete` = concluiu TODAS as aulas publicadas de um curso ao vivo (sourceId =
  // curso; conquista `live-course-complete` + troféu). Nenhum dos dois é marco da Jornada.
  | 'live_encounter'
  | 'live_course_complete'
  // Objetivo EXTRA da parte cumprido pela primeira vez (18/10/2026): XP puro, sem moeda;
  // sourceId = uuid determinístico de aula + parte + objetivo.
  | 'objective_extra'
  // Trilhas por faixa (G2, 07/12/2026), todas com XP real e moedas no teto diário:
  // `activity_complete` = atividade da biblioteca concluída (sourceId = atividade; vale como uma
  // aula); `track_complete` = trilha completa (sourceId = trilha; a da faixa atual, de faixas
  // anteriores ou livre); `challenge_bonus` = o item feito como desafio (sourceId = o curso ou a
  // atividade) rende de novo o XP e as moedas que rendeu. Detectados no próprio award.
  | 'activity_complete'
  | 'track_complete'
  | 'challenge_bonus'
  // O complemento do desafio: o conteúdo do curso feito como desafio pago DEPOIS da conclusão (o
  // baú da última unidade, um quiz ou projeto aprovado depois) conta de novo; sourceId = a fonte.
  | 'challenge_extra'

export interface XpEventInput {
  sourceType: XpSourceType
  /** lessonId | blockId | moduleId | courseId | eventId | claimId — snapshot, sem FK. */
  sourceId: string
  amount: number
  /**
   * Moedas Zappy (faucet de rotina) que ESTE evento de aprendizado concede —
   * só faz sentido em eventos de XP real (amount > 0). Ausente/0 nos marcos
   * (course_complete/quiz_perfect não dão moeda). O repo aplica o teto diário;
   * o `coin_event` reusa o MESMO `(sourceType, sourceId)` (idempotência alinhada ao XP).
   */
  coins?: number
}

/**
 * Fontes que podem entrar no motor de award. `mission_reward` é deliberadamente
 * excluído: o claim registra o ledger sem mover streak nem conceder moedas outra vez.
 */
export type AwardXpSourceType = Exclude<XpSourceType, 'mission_reward'>

export interface AwardXpEventInput extends Omit<XpEventInput, 'sourceType'> {
  sourceType: AwardXpSourceType
}

export interface GamificationProfileRecord {
  userId: string
  /** CONTA dona do perfil (elo da coorte do ranking) — usada p/ ranquear o perfil público. */
  accountId: string | null
  xp: number
  streakCurrent: number
  streakBest: number
  /** Data civil SP (`YYYY-MM-DD`) da última atividade que rendeu XP. */
  lastActivityDate: string | null
  /** Saldo da carteira Zappy Coins (0 sem perfil/atividade). */
  coinBalance: number
  /** Protetores de sequência disponíveis (streak-freeze). */
  streakFreezes: number
  /**
   * Mês civil (`YYYY-MM`) em que o freeze GRÁTIS já foi concedido — `null`/ausente =
   * ainda não neste mês. Só o caminho de LEITURA (`getProfile`) preenche; o display do
   * streak projeta o freeze grátis prestes a ser concedido p/ casar com o `award`.
   */
  freezeGrantedMonth?: string | null
  /** Janela de FÉRIAS (data civil SP) — `null` = sem férias agendadas. */
  vacationFrom: string | null
  vacationTo: string | null
}

/** Motivo (= source_type do `coin_event`) de um gasto de moeda — sempre cosmético. */
export type CoinSpendReason = 'spend_cosmetic' | 'spend_room' | 'spend_streak_freeze'

export interface SpendCoinsInput {
  userId: string
  audience: CourseAudience
  /** Valor a debitar; zero somente para uma concessão autorizada da equipe. */
  amount: number
  reason: CoinSpendReason
  /** Chave estável da compra → `coin_event.source_id` (idempotência: duplo-clique não cobra 2×). */
  idempotencyKey: string
  now: Date
  /**
   * Item cosmético a CONCEDER na MESMA transação do débito (compra atômica). Sem isto, débito
   * e posse eram 2 transações separadas: um crash entre elas cobrava sem entregar (a criança
   * pagava e não recebia, só recuperável re-comprando o MESMO item). O grant é idempotente
   * (`onConflictDoNothing`) e roda TAMBÉM no caminho `ALREADY_SPENT` (recupera uma tentativa
   * anterior que debitou mas não chegou a conceder). Ausente = gasto puro (sem item).
   */
  grantInventory?: { scope: 'avatar' | 'room'; itemId: string }
}

export type SpendCoinsResult =
  | { ok: true; balanceAfter: number }
  // Gasto sem saldo é erro de negócio (fail-CLOSED). `ALREADY_SPENT` = a MESMA
  // compra (reason+key) já debitou, ou o item já é possuído → sucesso idempotente.
  | { ok: false; code: 'INSUFFICIENT_BALANCE' | 'ALREADY_SPENT'; balance: number }

export interface AwardInput {
  /** Atomic guard for a standalone publication: an existing marker suppresses the entire reward batch. */
  standalonePublicationId?: string
  userId: string
  /**
   * CONTA do responsável (sessão de perfil estilo Netflix). Em sessão normal = o
   * próprio `userId`. Snapshot no perfil — usado SÓ pela coorte do ranking.
   */
  accountId: string | null
  /**
   * Vitrine da ação (audiência do CURSO que gerou o award) — TODA a
   * gamificação é segregada por audiência: perfil/streak/badges/contagens.
   */
  audience: CourseAudience
  /** Eventos CANDIDATOS — o ledger dedupa por (userId, sourceType, sourceId). */
  events: AwardXpEventInput[]
  /** Data civil SP do instante da ação (o service calcula com o clock). */
  today: string
  now: Date
  /**
   * Ator é equipe (superadmin/admin/staff — `isPrivilegedActor` da rota)?
   * Gravado no perfil: rankings contam SÓ clientes (`privileged = false`).
   */
  privileged: boolean
}

export interface AwardResult {
  /** Soma dos eventos realmente NOVOS (0 = tudo já premiado antes). */
  xpAwarded: number
  totalXp: number
  streak: { current: number; best: number; extended: boolean }
  /** Eventos que entraram no ledger NESTA chamada (p/ o caller sinalizar baú etc). */
  newEvents: XpEventInput[]
  badgesUnlocked: { slug: string; unlockedAt: Date }[]
  /** Moedas Zappy concedidas NESTA ação (já com teto diário aplicado). */
  coinsAwarded: number
  /** Saldo da carteira após a ação. */
  coinBalance: number
  /** `true` quando o teto diário cortou parte do ganho (feedback gentil). */
  coinsCapped: boolean
}

export interface GamificationRanking {
  /** Competition ranking: nº de alunos da coorte com XP ESTRITAMENTE maior + 1 (empate divide). */
  position: number
  /** Tamanho da coorte (alunos elegíveis com XP positivo). */
  totalStudents: number
}

/** Linha interna do ranking geral — ids ficam restritos ao Members/Admin. */
export interface GamificationRankingEntry {
  userId: string
  accountId: string | null
  /** Competition ranking: empates dividem a posição. */
  position: number
  xp: number
  /** Data civil SP (`YYYY-MM-DD`) da última atividade que rendeu XP. */
  lastActivityDate: string | null
}

/** Página consistente do ranking geral, sempre calculada sobre a coorte completa. */
export interface GamificationRankingPage {
  entries: GamificationRankingEntry[]
  /** Total de participantes elegíveis com XP positivo. */
  totalParticipants: number
  /** Total depois do filtro opcional de ids; sem filtro, igual a `totalParticipants`. */
  totalMatches: number
  /** Linha do solicitante mesmo quando está fora da página; `null` sem XP/coorte. */
  me: GamificationRankingEntry | null
  /** Snapshot opaco capturado/reutilizado pela paginação pública; `null` no admin. */
  snapshot: string | null
}

export type RankingSnapshotInput = { kind: 'capture' } | { kind: 'replay'; value: string }

export interface ListGamificationRankingInput {
  audience: CourseAudience
  now: Date
  limit: number
  offset: number
  /** Snapshot MVCC do PostgreSQL usado exclusivamente pela paginação pública. */
  snapshot?: RankingSnapshotInput
  /** Keyset público: próxima linha depois de `(xp DESC, userId ASC)`. */
  after?: { xp: number; userId: string }
  /** Filtro administrativo aplicado DEPOIS de calcular a posição global. */
  userIds?: string[]
  /** Solicita a própria linha fora da paginação, sem inseri-la artificialmente. */
  viewerUserId?: string
  /**
   * Trilhas por faixa (G1): o XP do período (o ranking do mês), somado no ledger, no lugar do XP
   * total do perfil. Ausente = o XP total (a lista do admin).
   */
  period?: { from: Date; to: Date }
  /**
   * Trilhas por faixa (G1): só os perfis Kids desta faixa no retrato guardado (`null` = sem faixa
   * conhecida). Ausente = todos (o adulto e a lista do admin).
   */
  band?: AgeBand | null
}

/**
 * Os dois marcos de curso do aluno, POR CURSO. É o mesmo par que a jornada
 * cruza (`course_complete` ∩ `course_showcased`) — só que aqui vem separado,
 * porque a vitrine precisa distinguir "concluiu" de "concluiu e publicou".
 */
export interface CourseMilestones {
  completed: boolean
  showcased: boolean
}

/** Estado de jornada derivado de uma única leitura consistente do ledger. */
export interface JourneyCourseState {
  qualified: QualifyingByTier
  milestones: Map<string, CourseMilestones>
}

export interface GamificationRepository {
  /** Remaining one-time content events in courses already accessible to this learner. */
  listContentMissionOpportunities(
    userId: string,
    audience: CourseAudience,
    courseSlugs: string[],
  ): Promise<Map<MissionGoalType, number>>
  /**
   * Concede XP/streak/badges numa transação serializada POR ALUNO (advisory
   * xact-lock). Sem evento novo, streak/lastActivityDate ficam INTOCADOS (só
   * atividade que rende XP conta) — mas badges candidatas ainda concedem.
   */
  award(input: AwardInput): Promise<AwardResult>
  /** Authenticated subject/provenance and original window; a creator's fence is not a child fence. */
  awardForSubject(context: LearningStorageContext, input: AwardInput): Promise<AwardResult>
  /**
   * Debita moeda da carteira numa transação serializada POR ALUNO (mesmo advisory
   * lock do award). Fail-CLOSED em saldo insuficiente. Idempotente por
   * `(reason, idempotencyKey)`: a MESMA compra nunca debita 2× (duplo-clique/retry).
   * É o primitivo que as lojinhas de avatar/quarto consomem. Com `grantInventory`, a
   * posse do item é gravada na MESMA transação (compra atômica — ver `SpendCoinsInput`).
   */
  spendCoins(input: SpendCoinsInput): Promise<SpendCoinsResult>
  /** Saldo da carteira Zappy da vitrine (0 sem perfil). Leitura para a lojinha. */
  getBalance(userId: string, audience: CourseAudience): Promise<number>
  /**
   * O ledger tem o evento (user, audience, sourceType, sourceId)? Leitura pontual
   * (ex.: `entered` do Desafio do mês — sourceId = uuid determinístico do monthKey).
   */
  hasXpEvent(
    userId: string,
    audience: CourseAudience,
    sourceType: XpSourceType,
    sourceId: string,
  ): Promise<boolean>
  /**
   * Módulos cujo baú JÁ foi aberto. A linha `unit_complete` do ledger É o carimbo
   * de resgate: quem ganhou o XP no modelo antigo (automático, ao concluir a
   * última aula) nasce com o baú aberto, sem migration de backfill nenhuma.
   */
  listClaimedUnits(
    userId: string,
    audience: CourseAudience,
    moduleIds: string[],
  ): Promise<Set<string>>
  getProfile(userId: string, audience: CourseAudience): Promise<GamificationProfileRecord | null>
  listBadges(
    userId: string,
    audience: CourseAudience,
  ): Promise<{ badgeSlug: string; unlockedAt: Date }[]>
  /**
   * Cursos "qualificados" do aluno por DEGRAU (dificuldade × eixo 2D/3D) —
   * concluídos (`course_complete`) E publicados no Mural (`course_showcased`) —
   * para derivar o NÍVEL do aluno. É a INTERSEÇÃO dos dois marcos no ledger da
   * vitrine. A dificuldade/eixo vêm do SNAPSHOT (`source_level`/`source_track`)
   * com fallback no `courses.level`/`courses.track` ao vivo (linhas legadas sem
   * snapshot; track legado sem curso → `'2d'`). Curso sem ambos os marcos não
   * conta; degrau ausente do resultado = 0.
   */
  listQualifyingJourneySlots(userId: string, audience: CourseAudience): Promise<QualifyingByTier>
  /**
   * Qualificação e marcos por curso calculados sobre o MESMO snapshot do ledger.
   * Os marcos vêm separados (`completed`/`showcased`) para o selo e o contador;
   * a qualificação cruza ambos para a trava da jornada.
   *
   * ⚠️ A fonte é o LEDGER, não `progress`: progresso ao vivo pode regredir quando
   * uma aula nova é publicada, mas o marco é congelado. Curso sem marco não entra
   * no mapa; marco órfão é inofensivo porque o chamador consulta pelos cursos que
   * já tem em mãos. Um único contrato impede duas implementações da mesma
   * derivação e evita misturar eventos de snapshots diferentes.
   */
  listJourneyCourseState(userId: string, audience: CourseAudience): Promise<JourneyCourseState>
  /** Raw ledger badges only; no qualification, rank or pedagogical gate. */
  listCourseMilestones(
    userId: string,
    audience: CourseAudience,
  ): Promise<Map<string, CourseMilestones>>
  /**
   * Blocos do Estúdio que os cursos ELEGÍVEIS do aluno liberam AGORA, POR CURSO.
   * Gravado Kids com posição exige `course_complete` + `course_showcased`; bônus Kids
   * e Adult exigem `course_complete`. Oficina exige `live_course_complete`, sem Mural.
   * Lê `metadata.studioUnlockBlocks` de cada curso publicado da mesma audiência.
   * É a parte atual da paleta: acrescentar um bloco ao JSON de um curso
   * chega sozinho em quem já atende ao critério atual.
   * Vem POR CURSO (não achatado) porque é essa a chave do snapshot que impede a
   * revogação. ⚠️ Curso APAGADO não aparece aqui (join interno, sem metadata para
   * ler) — quem garante que nada se perde é o snapshot (`StudioUnlockRepository`).
   */
  listStudioUnlocksByCourse(
    userId: string,
    audience: CourseAudience,
  ): Promise<{ courseId: string; blocks: string[] }[]>
  /**
   * Revisão curta da união de ferramentas. Muda quando um curso passa a ficar elegível,
   * some, ou seu registro vivo é editado; não lê nem devolve o JSON pesado de blocos.
   */
  getStudioUnlockRevision(userId: string, audience: CourseAudience): Promise<string>
  /**
   * Versão em LOTE do `listQualifyingJourneySlots` — slots qualificados por
   * degrau de VÁRIOS perfis numa query só (para o BFF derivar o nível/aura de
   * cada autor do fórum kids sem N+1). Mapa id→qualificados; perfil sem marco algum
   * some do mapa (o serviço trata como zero → nível Faísca/noob).
   */
  listQualifyingJourneySlotsForProfiles(
    profileIds: string[],
    audience: CourseAudience,
  ): Promise<Map<string, QualifyingByTier>>
  /**
   * Colocação do PERFIL no ranking de XP da VITRINE. Coorte (estilo Netflix) =
   * PERFIS (linhas de `gamification_profiles`, `privileged=false`) cuja CONTA
   * (`account_id`) tem ≥1 matrícula em curso da audiência. O `userId` é o perfil
   * (XP do perfil); o `accountId` decide a pertinência à coorte (acesso da conta).
   * **`null` quando a conta NÃO tem matrícula na audiência OU o perfil ainda não
   * tem XP positivo** — o service omite o `ranking`.
   */
  getRanking(
    userId: string,
    accountId: string,
    audience: CourseAudience,
    now: Date,
  ): Promise<GamificationRanking | null>
  /**
   * Leaderboard paginado de XP acumulado. A coorte contém somente clientes com
   * acesso ativo à audiência e XP positivo. O filtro de ids não recalcula posições.
   */
  listRanking(input: ListGamificationRankingInput): Promise<GamificationRankingPage>
  /**
   * Colocação no ranking para VÁRIOS perfis da MESMA conta (área dos pais): a posição do mês
   * na faixa de cada perfil (G1), uma leitura por faixa, não por perfil. Map vazio = conta
   * sem matrícula na audiência (sem acesso); sem posição = fora do ranking ou sem XP no mês.
   * Competition ranking (mesma regra do `getRanking`).
   */
  rankProfiles(
    accountId: string,
    profileIds: string[],
    audience: CourseAudience,
    now: Date,
  ): Promise<Map<string, number>>
  /**
   * A conta tem matrícula ativa que libera a vitrine informada (com a trava do degrau da família,
   * lote 12)? `ignoreFamilyTier`: a mesma pergunta sem a trava (só para escolher o motivo da recusa).
   */
  hasActiveAudienceAccess(
    accountId: string,
    audience: CourseAudience,
    now: Date,
    options?: { ignoreFamilyTier?: boolean },
  ): Promise<boolean>
  /**
   * Perfis de gamificação da audiência que pertencem À CONTA (`account_id`) entre os
   * `userIds` pedidos — AUTORIZA + traz xp/streak num só passo (resumo dos filhos na
   * área dos pais). Filtra pelo `account_id`: um `userId` de OUTRA conta não volta
   * (defesa em profundidade); perfil sem atividade (sem linha) simplesmente não volta.
   * Usa o índice `gamification_profiles_account_idx`.
   */
  /**
   * Perfis de gamificação por ids, SEM filtro de conta — leitura ADMIN (o RBAC é
   * do gateway; a versão dos PAIS é o `listByAccount`, que autoriza pela conta).
   * Perfil sem linha (nunca pontuou) simplesmente não volta.
   */
  listByUserIds(userIds: string[], audience: CourseAudience): Promise<GamificationProfileRecord[]>
  listByAccount(
    accountId: string,
    userIds: string[],
    audience: CourseAudience,
  ): Promise<GamificationProfileRecord[]>

  // ── Missões (progresso DERIVADO do ledger; claim idempotente) ─────────────
  /** Conta eventos de XP do tipo dado na janela `[from, to)` (progresso da missão). */
  countEventsInPeriod(
    userId: string,
    audience: CourseAudience,
    sourceTypes: XpSourceType[],
    from: Date,
    to: Date,
  ): Promise<number>
  /** Missões já resgatadas nos períodos dados → set de `<slug>:<periodKey>`. */
  listClaimedMissions(
    userId: string,
    audience: CourseAudience,
    periodKeys: string[],
  ): Promise<Set<string>>
  /**
   * Resgata o prêmio de uma missão CONCLUÍDA (o service revalida a conclusão antes).
   * Atômico sob o advisory lock: grava o claim (idempotente por slug+período) e, SÓ se
   * novo, credita XP + moedas (com teto diário). `claimed:false` = já resgatado.
   */
  claimMission(input: ClaimMissionInput): Promise<ClaimMissionResult>

  // ── Proteção de sequência (protetor grátis do mês + férias) ───────────────
  // A compra com moedas saiu em 28/11/2026 (Famílias e Escolas, lote 3; a rota responde 410).
  /** Define (ou limpa, com `from=to=null`) a janela de férias do perfil. */
  setVacation(
    userId: string,
    accountId: string | null,
    audience: CourseAudience,
    from: string | null,
    to: string | null,
    now: Date,
  ): Promise<void>

  // ── Ligas semanais (tier por semana; XP da semana DERIVADO do ledger) ─────
  /** Membership do perfil naquela semana (`null` = ainda não resolvida). */
  getLeagueMembership(
    userId: string,
    audience: CourseAudience,
    weekKey: string,
  ): Promise<LeagueMembershipRecord | null>
  /**
   * Trilhas por faixa (G1): a divisão (tier) da liga desta semana de vários perfis (a cor em volta do
   * avatar). Quem ainda não entrou na liga da semana, ou está fora do ranking (a chave dos pais ou
   * o padrão da faixa), fica fora do mapa: o avatar sem cor.
   */
  leagueTiersOf(
    userIds: readonly string[],
    audience: CourseAudience,
    weekKey: string,
  ): Promise<Map<string, string>>
  /** Membership MAIS RECENTE do perfil ANTES de `beforeWeekKey` (p/ resolver o tier). */
  getMostRecentLeagueMembership(
    userId: string,
    audience: CourseAudience,
    beforeWeekKey: string,
  ): Promise<LeagueMembershipRecord | null>
  /** Cria a membership da semana (idempotente — corrida de resoluções não duplica). */
  createLeagueMembership(
    userId: string,
    accountId: string,
    audience: CourseAudience,
    weekKey: string,
    tier: string,
    now: Date,
    /** Trilhas por faixa (G1): a faixa de quem entra na liga da semana (a coorte é por faixa). */
    band?: AgeBand | null,
  ): Promise<void>
  /**
   * userIds da coorte (audiência, semana, tier), filtrando matrícula ativa da conta. A chave dos
   * pais do ranking (lote 12) só vale na semana corrente de `now`: a semana fechada não muda.
   */
  listLeagueCohort(
    audience: CourseAudience,
    weekKey: string,
    tier: string,
    now: Date,
    /** Trilhas por faixa (G1): só a coorte desta faixa (`null` = as semanas de antes das faixas). */
    band?: AgeBand | null,
  ): Promise<string[]>
  /** Soma de XP por perfil na janela `[from, to)` (XP da semana, do ledger). */
  sumWeeklyXp(
    audience: CourseAudience,
    userIds: string[],
    from: Date,
    to: Date,
  ): Promise<Map<string, number>>
  /** Badges destravadas na janela `[from, to)` — bloco "Esta semana" do report dos pais. */
  countBadgesUnlockedInPeriod(
    userId: string,
    audience: CourseAudience,
    from: Date,
    to: Date,
  ): Promise<number>
  /**
   * CONTAS (account_id) com atividade de XP na vitrine dentro da janela — enumeração
   * dos destinatários do report semanal dos pais. Distinct, sem PII.
   */
  listActiveAccountsInPeriod(audience: CourseAudience, from: Date, to: Date): Promise<string[]>
  /** Perfis (userId) da CONTA na vitrine (gamification_profiles por account_id). */
  listProfileIdsByAccount(accountId: string, audience: CourseAudience): Promise<string[]>
}

export interface LeagueMembershipRecord {
  weekKey: string
  tier: string
  /** Trilhas por faixa (G1): a faixa da coorte; nula nas semanas de antes das faixas. */
  band: AgeBand | null
}

export interface ClaimMissionInput {
  userId: string
  audience: CourseAudience
  missionSlug: string
  periodKey: string
  rewardXp: number
  rewardCoins: number
  /** Data civil SP (teto diário das moedas do prêmio). */
  today: string
  now: Date
}
export interface ClaimMissionResult {
  claimed: boolean
  xpAwarded: number
  coinsAwarded: number
  coinBalance: number
}

/** Teto de protetores acumuláveis (anti-hoarding) — espelha o plano. */
export const MAX_STREAK_FREEZES = 5
