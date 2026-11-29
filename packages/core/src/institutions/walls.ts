/**
 * O mural de cada instituição (Famílias e Escolas, lote 17, tela C4). Contrato em
 * `docs/familias-e-escolas/contratos/lote-17-mural.md`, seções 2, 3, 13 e 15.3: o hub, o serviço
 * `institutions`, a borda, o member-shell, o Kids, o pacote `studio` e o Admin programam contra
 * estes nomes.
 *
 * - O espaço do mural mora no hub, um servidor por instituição (`institutionWallSlug`), com um
 *   canal por segmento na escola e o canal `parede` na clínica e na parceira.
 * - O `institutions` é a fonte da verdade e empurra o estado inteiro ao hub
 *   (`InstitutionWallSyncInput`, conferido por `parseInstitutionWallSyncInput`).
 * - As frases seguem a regra adotada 16: nenhuma usa artigo ou pronome para a criança, e o nome da
 *   instituição vai por `institutionPhrase`. Nenhuma tem travessão.
 *
 * ⚠️ Este arquivo é reexportado pelo `index.ts` e importa VALORES de lá (ciclo, como o
 * `learning/legacy-layout.ts`). Por isso nada do `./index` é lido no nível do módulo, só dentro das
 * funções: as constantes daqui são literais. O subpath roda no navegador: nada de zod.
 */

import { CREATOR_SHOWCASE_SLUGS } from '../creations/community-access'
import {
  INSTITUTION_GRADES,
  type InstitutionGrade,
  type InstitutionKind,
  type InstitutionLinkRole,
  type InstitutionStaffRole,
  type InstitutionStatus,
  institutionPhrase,
  isInstitutionGrade,
  isInstitutionKind,
  isInstitutionStatus,
  normalizeInstitutionName,
} from './index'

/** O slug do Mural dos Criadores Kids (o produto de sempre, para quem não tem vínculo). */
export const CREATORS_WALL_SLUG = CREATOR_SHOWCASE_SLUGS.kids

/**
 * A marca do espaço no hub (`spaces.wall_kind`, texto com CHECK escrito desta lista): o Mural dos
 * Criadores ou o mural de uma instituição. Valor novo exige migration no hub.
 */
export const WALL_KINDS = ['criadores', 'instituicao'] as const
export type WallKind = (typeof WALL_KINDS)[number]

/** Acréscimo ao contrato: a leitura da coluna `wall_kind`. */
export function isWallKind(value: unknown): value is WallKind {
  return typeof value === 'string' && (WALL_KINDS as readonly string[]).includes(value)
}

/**
 * Acréscimo ao contrato: as situações da instituição que o servidor do mural guarda
 * (`spaces.institution_status`, CHECK no hub). Em `preparando` o mural ainda não existe.
 */
export const INSTITUTION_WALL_STATUSES = [
  'em_uso',
  'pausada',
  'encerrada',
] as const satisfies readonly InstitutionStatus[]
export type InstitutionWallStatus = (typeof INSTITUTION_WALL_STATUSES)[number]

/**
 * Acréscimo ao contrato: quem tirou do ar (`threads.moderation_source` e
 * `comments.moderation_source`, CHECK no hub; nulo = `equipe`, as linhas antigas).
 */
export const WALL_MODERATION_SOURCES = ['equipe', 'instituicao'] as const
export type WallModerationSource = (typeof WALL_MODERATION_SOURCES)[number]

// ── Segmentos (regra adotada 4 e 60) ────────────────────────────────────────────────────────

/** Os canais do mural da escola (`channels.segment`, CHECK no hub). Só a escola tem segmento. */
export const WALL_SEGMENTS = ['anos-iniciais', 'anos-finais', 'ensino-medio'] as const
export type WallSegment = (typeof WALL_SEGMENTS)[number]

export const WALL_SEGMENT_LABELS: Readonly<Record<WallSegment, string>> = {
  'anos-iniciais': 'Anos iniciais',
  'anos-finais': 'Anos finais',
  'ensino-medio': 'Ensino médio',
}

export function isWallSegment(value: unknown): value is WallSegment {
  return typeof value === 'string' && (WALL_SEGMENTS as readonly string[]).includes(value)
}

const SEGMENT_OF_GRADE: Readonly<Record<InstitutionGrade, WallSegment>> = {
  ef1: 'anos-iniciais',
  ef2: 'anos-iniciais',
  ef3: 'anos-iniciais',
  ef4: 'anos-iniciais',
  ef5: 'anos-iniciais',
  ef6: 'anos-finais',
  ef7: 'anos-finais',
  ef8: 'anos-finais',
  ef9: 'anos-finais',
  em1: 'ensino-medio',
  em2: 'ensino-medio',
  em3: 'ensino-medio',
}

/**
 * Regra adotada 4: ef1–ef5 anos iniciais; ef6–ef9 anos finais; em1–em3 ensino médio.
 *
 * O vínculo sem ano NÃO tem segmento (regra adotada 60): quem chama confere o `g` antes. Valor fora
 * do vocabulário (ou ausente, à força) LANÇA `RangeError`: um segmento inventado abriria um canal.
 */
export function wallSegmentOfGrade(grade: InstitutionGrade): WallSegment {
  if (typeof grade !== 'string' || !Object.hasOwn(SEGMENT_OF_GRADE, grade))
    throw new RangeError(`Ano escolar fora do vocabulário: ${String(grade)}`)
  return SEGMENT_OF_GRADE[grade]
}

// ── Os canais do servidor da instituição ────────────────────────────────────────────────────

/** O canal único do mural da clínica e da parceira (o mesmo nome do Mural dos Criadores). */
export const INSTITUTION_WALL_CHANNEL = 'parede'

/** Escola: os três segmentos, nesta ordem; clínica e parceira: só `parede`. */
export function institutionWallChannels(
  kind: InstitutionKind,
): ReadonlyArray<{ slug: string; name: string; segment: WallSegment | null }> {
  if (kind === 'escola')
    return WALL_SEGMENTS.map((segment) => ({
      slug: segment,
      name: WALL_SEGMENT_LABELS[segment],
      segment,
    }))
  return [{ slug: INSTITUTION_WALL_CHANNEL, name: 'Parede', segment: null }]
}

// ── O slug (regra adotada 59) ───────────────────────────────────────────────────────────────

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const WALL_SLUG_PATTERN = /^mural-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/

/**
 * `mural-<id>` em minúsculas. Nunca muda e não depende do nome; o id na URL só escolhe, não
 * autoriza nada. Id que não é uuid LANÇA `RangeError` (o slug viraria lixo no hub).
 */
export function institutionWallSlug(institutionId: string): string {
  if (typeof institutionId !== 'string' || !UUID_PATTERN.test(institutionId))
    throw new RangeError('O id da instituição precisa ser um uuid.')
  return `mural-${institutionId.toLowerCase()}`
}

/**
 * O id da instituição de um slug de mural, ou `null`. Só a forma do `institutionWallSlug` vale
 * (tudo minúsculo, como os slugs do hub): `MURAL-…` ou o uuid em maiúsculas não são slug de mural.
 */
export function parseInstitutionWallSlug(slug: string): string | null {
  if (typeof slug !== 'string') return null
  return WALL_SLUG_PATTERN.exec(slug)?.[1] ?? null
}

/** O Mural dos Criadores Kids ou um mural de instituição. */
export function isKidsWallSlug(slug: string): boolean {
  return slug === CREATORS_WALL_SLUG || parseInstitutionWallSlug(slug) !== null
}

// ── Quem cuida do mural e o interruptor (regras adotadas 61 e 62) ───────────────────────────

/** Escola: gestao, coordenacao, professor. Clínica e parceira: coordenacao. */
export const INSTITUTION_WALL_STAFF_ROLES: Readonly<
  Record<InstitutionKind, readonly InstitutionStaffRole[]>
> = {
  escola: ['gestao', 'coordenacao', 'professor'],
  clinica: ['coordenacao'],
  parceira: ['coordenacao'],
}

/** O papel vê o mural inteiro e tira do ar (sem publicar nem comentar). O profissional, nunca. */
export function isInstitutionWallStaffRole(
  kind: InstitutionKind,
  role: InstitutionLinkRole,
): boolean {
  return (
    isInstitutionKind(kind) &&
    (INSTITUTION_WALL_STAFF_ROLES[kind] as readonly string[]).includes(role)
  )
}

/** kind !== 'clinica' */
export function institutionMuralDefaultOn(kind: InstitutionKind): boolean {
  return kind !== 'clinica'
}

/** Só a clínica liga e desliga. */
export function institutionMuralToggleable(kind: InstitutionKind): boolean {
  return kind === 'clinica'
}

/** clinica + coordenacao */
export function isMuralToggleRole(kind: InstitutionKind, role: InstitutionLinkRole): boolean {
  return kind === 'clinica' && role === 'coordenacao'
}

// ── A sincronização `institutions` → hub (seção 2.4) ────────────────────────────────────────

/** O teto de perfis autorizados por mural (a lista vai inteira em cada sincronização). */
export const MAX_WALL_PARTICIPANTS = 1000

/** O corpo de `PUT /hub/internal/institution-walls/:institutionId`: o estado inteiro. */
export interface InstitutionWallSyncInput {
  kind: InstitutionKind
  name: string // normalizeInstitutionName
  status: InstitutionStatus
  muralOn: boolean
  /** Perfis autorizados (uuid, sem repetir); só na clínica; vazio nas outras. */
  participants: string[]
  /** Inteiro positivo (ms do pedido); só sobe. */
  version: number
}

/**
 * Confere o corpo da sincronização (inválido: o hub responde 400). Recusa (`null`) o que não é
 * objeto, tipo ou situação fora do vocabulário, nome que o `normalizeInstitutionName` recusa,
 * `muralOn` que não é booleano, versão que não é inteiro positivo, e `participants` que não é lista
 * de uuids distintos (comparados em minúsculas) com até `MAX_WALL_PARTICIPANTS`. Devolve o nome
 * normalizado e os uuids em minúsculas; fora da clínica a lista sai vazia (o hub não guarda
 * participante de escola nem de parceira). Campo desconhecido é ignorado: o `institutions` novo
 * com o hub antigo continua sincronizando o que o hub conhece.
 */
export function parseInstitutionWallSyncInput(input: unknown): InstitutionWallSyncInput | null {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return null
  const body = input as Record<string, unknown>
  const { kind, status, muralOn, version } = body
  if (!isInstitutionKind(kind) || !isInstitutionStatus(status)) return null
  if (typeof body.name !== 'string') return null
  const name = normalizeInstitutionName(body.name)
  if (name === null) return null
  if (typeof muralOn !== 'boolean') return null
  if (typeof version !== 'number' || !Number.isSafeInteger(version) || version < 1) return null
  const raw = body.participants
  if (!Array.isArray(raw) || raw.length > MAX_WALL_PARTICIPANTS) return null
  const participants: string[] = []
  const seen = new Set<string>()
  for (const entry of raw) {
    if (typeof entry !== 'string' || !UUID_PATTERN.test(entry)) return null
    const id = entry.toLowerCase()
    if (seen.has(id)) return null
    seen.add(id)
    participants.push(id)
  }
  return {
    kind,
    name,
    status,
    muralOn,
    participants: kind === 'clinica' ? participants : [],
    version,
  }
}

export interface InstitutionWallSyncResult {
  applied: boolean
  spaceSlug: string | null
}

// ── Os murais da criança (`GET /hub/my-walls`, seção 3.4) ───────────────────────────────────

export interface MyWallView {
  slug: string
  kind: WallKind
  institution: { id: string; kind: InstitutionKind; name: string } | null
  segment: WallSegment | null
  canPublish: boolean
  paused: boolean
}

export interface MyWallsView {
  creators: 'open' | 'locked' | 'not-in-plan'
  walls: MyWallView[]
  defaultWall: string | null
}

/** A ordem dos murais de instituição no padrão do Compartilhar: a clínica por último. */
const DEFAULT_WALL_RANK: Readonly<Record<InstitutionKind, number>> = {
  escola: 0,
  parceira: 1,
  clinica: 2,
}
const UNKNOWN_WALL_RANK = 3

/**
 * O padrão do Compartilhar (regra adotada 63): o mural do post de agora, se a criança ainda
 * publica nele; senão o Mural dos Criadores; senão escola, projeto e clínica, nessa ordem.
 *
 * Só contam os murais com `canPublish` (o pausado e o dos Criadores só de visita ficam de fora).
 * Empate no mesmo tipo: o primeiro da lista. Nenhum mural para publicar: `null`.
 */
export function defaultWallSlug(
  walls: readonly MyWallView[],
  current?: string | null,
): string | null {
  const publishable = walls.filter((wall) => wall.canPublish === true)
  if (current) {
    const now = publishable.find((wall) => wall.slug === current)
    if (now) return now.slug
  }
  const creators = publishable.find((wall) => wall.kind === 'criadores')
  if (creators) return creators.slug
  let best: MyWallView | null = null
  let bestRank = Number.POSITIVE_INFINITY
  for (const wall of publishable) {
    if (wall.kind !== 'instituicao') continue
    // Mural de instituição sem a instituição (não devia existir): depois de todos.
    const rank =
      wall.institution !== null && isInstitutionKind(wall.institution.kind)
        ? DEFAULT_WALL_RANK[wall.institution.kind]
        : UNKNOWN_WALL_RANK
    if (rank < bestRank) {
      best = wall
      bestRank = rank
    }
  }
  return best?.slug ?? null
}

/** O que o detalhe do servidor traz de um mural (`GET /hub/spaces/:slug`). */
export interface HubWallInfo {
  kind: WallKind
  institution: { id: string; kind: InstitutionKind; name: string } | null
  segment: WallSegment | null
  /** Anos com jogo visível no canal da criança (só escola). */
  grades: InstitutionGrade[]
  paused: boolean
}

/** Quem tirou do ar, como o autor e a equipe leem (`removedBy`). */
export type WallRemovedBy = 'equipe' | InstitutionKind

// ── O interruptor e a autorização (o `institutions`) ────────────────────────────────────────

export interface EnrollmentMuralView {
  on: boolean
  consent: boolean
  consentAt: string | null
}

export interface InstitutionMuralView {
  kind: InstitutionKind
  toggleable: boolean
  on: boolean
  /** Famílias que autorizaram (só clínica; `null` nas outras). */
  consents: number | null
  syncedAt: string | null
  pendingSync: boolean
}

export interface SetInstitutionMuralInput {
  on: boolean
}

export interface StaffSetInstitutionMuralInput extends SetInstitutionMuralInput {
  reason: string
}

// ── Textos (seção 13) ───────────────────────────────────────────────────────────────────────
// Nenhuma frase usa artigo ou pronome para a criança; o nome da instituição vai por
// `institutionPhrase`. "Você" e "seu" falam com quem lê (a criança ou a família), como na tela.

/** Aparado e com os espaços juntados (nomes que entram no meio de uma frase). */
function oneLine(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

const WALL_NAME_BY_KIND: Readonly<Record<InstitutionKind, string>> = {
  escola: 'Mural da escola',
  clinica: 'Mural da clínica',
  parceira: 'Mural do projeto',
}

/** "Mural dos Criadores" | "Mural da escola" | "Mural da clínica" | "Mural do projeto". */
export function wallName(wall: Pick<MyWallView, 'kind' | 'institution'>): string {
  if (wall.kind === 'criadores') return 'Mural dos Criadores'
  const kind = wall.institution?.kind
  return kind !== undefined && isInstitutionKind(kind) ? WALL_NAME_BY_KIND[kind] : 'Mural'
}

/**
 * O rótulo do menu e o título da página: `wallName`; com outro mural do mesmo tipo na lista (duas
 * escolas, por exemplo), "Mural · <nome da instituição>".
 */
export function wallNavLabel(wall: MyWallView, all: readonly MyWallView[]): string {
  const institution = wall.institution
  if (wall.kind !== 'instituicao' || institution === null) return wallName(wall)
  const twin = all.some(
    (other) =>
      other.slug !== wall.slug &&
      other.kind === 'instituicao' &&
      other.institution?.kind === institution.kind,
  )
  return twin ? `Mural · ${oneLine(institution.name)}` : wallName(wall)
}

const WALL_GRADE_LABELS: Readonly<Record<InstitutionGrade, string>> = {
  ef1: '1º ano',
  ef2: '2º ano',
  ef3: '3º ano',
  ef4: '4º ano',
  ef5: '5º ano',
  ef6: '6º ano',
  ef7: '7º ano',
  ef8: '8º ano',
  ef9: '9º ano',
  em1: '1ª série',
  em2: '2ª série',
  em3: '3ª série',
}

/** O ano curto do filtro e do cartão: '6º ano' | '1ª série'. */
export function wallGradeLabel(grade: InstitutionGrade): string {
  return WALL_GRADE_LABELS[grade]
}

/** "a", "a e b", "a, b e c". */
function joinWithE(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`
}

/** "do 6º e do 7º ano", "da 1ª e da 2ª série", "do 9º ano e da 1ª série". */
function gradesPhrase(grades: readonly InstitutionGrade[]): string {
  const ordinal = (grade: InstitutionGrade) => WALL_GRADE_LABELS[grade].split(' ')[0] ?? ''
  const fundamental = grades.filter((g) => g.startsWith('ef')).map((g) => `do ${ordinal(g)}`)
  const medio = grades.filter((g) => g.startsWith('em')).map((g) => `da ${ordinal(g)}`)
  const parts: string[] = []
  if (fundamental.length > 0) parts.push(`${joinWithE(fundamental)} ano`)
  if (medio.length > 0) parts.push(`${joinWithE(medio)} série`)
  return joinWithE(parts)
}

const SEGMENT_PHRASE: Readonly<Record<WallSegment, string>> = {
  'anos-iniciais': 'dos anos iniciais',
  'anos-finais': 'dos anos finais',
  'ensino-medio': 'do ensino médio',
}

/**
 * O subtítulo da C4:
 * - escola com anos: "Jogos do 6º e do 7º ano do Colégio Araucária. Só essas turmas veem este
 *   mural." (com um ano, "Só essa turma vê este mural."; no ensino médio, "da 1ª e da 2ª série");
 * - escola sem jogo ainda: "Jogos dos anos finais do Colégio Araucária. Só essas turmas veem este
 *   mural." (sem segmento, que é a criança sem ano: "Jogos das turmas do …");
 * - clínica: "Jogos das crianças da Clínica Girassol que participam do mural. Só quem participa vê
 *   este mural.";
 * - projeto: "Jogos das crianças do Projeto Semear. Só quem faz parte do projeto vê este mural."
 * Os anos saem na ordem do vocabulário, sem repetir; valor fora dele é ignorado.
 */
export function wallSubtitle(input: {
  institutionKind: InstitutionKind
  institutionName: string
  segment: WallSegment | null
  grades: readonly InstitutionGrade[]
}): string {
  const from = institutionPhrase(input.institutionName, 'de')
  if (input.institutionKind === 'clinica')
    return `Jogos das crianças ${from} que participam do mural. Só quem participa vê este mural.`
  if (input.institutionKind === 'parceira')
    return `Jogos das crianças ${from}. Só quem faz parte do projeto vê este mural.`
  const grades = INSTITUTION_GRADES.filter((grade) => input.grades.includes(grade))
  if (grades.length > 0) {
    const who =
      grades.length === 1 ? 'Só essa turma vê este mural.' : 'Só essas turmas veem este mural.'
    return `Jogos ${gradesPhrase(grades)} ${from}. ${who}`
  }
  const segment =
    input.segment !== null && isWallSegment(input.segment)
      ? SEGMENT_PHRASE[input.segment]
      : 'das turmas'
  return `Jogos ${segment} ${from}. Só essas turmas veem este mural.`
}

const SHARE_AUDIENCE: Readonly<Record<InstitutionKind, (from: string) => string>> = {
  escola: (from) => `Só as turmas ${from} veem.`,
  clinica: (from) => `Só quem participa do mural ${from} vê.`,
  parceira: (from) => `Só quem faz parte ${from} vê.`,
}

/**
 * Quem vê, na opção do Compartilhar: "Com crianças do Brasil inteiro." (Criadores); "Só as turmas
 * do Colégio Araucária veem."; "Só quem participa do mural da Clínica Girassol vê."; "Só quem faz
 * parte do Projeto Semear vê."
 */
export function wallShareAudience(wall: MyWallView): string {
  if (wall.kind === 'criadores') return 'Com crianças do Brasil inteiro.'
  const institution = wall.institution
  if (institution === null || !isInstitutionKind(institution.kind)) return 'Só quem faz parte vê.'
  return SHARE_AUDIENCE[institution.kind](institutionPhrase(institution.name, 'de'))
}

/** A linha do autor no cartão: "de Sofia · 6º ano"; sem ano (clínica, projeto), "de Sofia". */
export function wallAuthorLine(name: string, grade: InstitutionGrade | null): string {
  const author = `de ${oneLine(name)}`
  return grade !== null && isInstitutionGrade(grade)
    ? `${author} · ${WALL_GRADE_LABELS[grade]}`
    : author
}

const CARE_WHO: Readonly<Record<InstitutionKind, { who: string; wall: string }>> = {
  escola: { who: 'a escola', wall: 'no mural da escola' },
  clinica: { who: 'a clínica', wall: 'no mural da clínica' },
  parceira: { who: 'o projeto', wall: 'no mural do projeto' },
}

/** O cartão do fim da C4, "Quem cuida deste mural" (regra adotada 65: diz a verdade). */
export function wallCareTexts(kind: InstitutionKind): { title: string; text: string } {
  const care = CARE_WHO[kind]
  return {
    title: 'Quem cuida deste mural',
    text: `A equipe do Sistema Zero e ${care.who} cuidam do que aparece aqui. Publicar um jogo ${care.wall} conta para a sua Jornada.`,
  }
}

const REMOVED_BY_PHRASE: Readonly<Record<InstitutionKind, string>> = {
  escola: 'A escola tirou do ar.',
  clinica: 'A clínica tirou do ar.',
  parceira: 'O projeto tirou do ar.',
}

/** Avisos da equipe (13.3). `equipe` → `null`: a tela mantém o texto de hoje. */
export function wallRemovedByPhrase(by: WallRemovedBy): string | null {
  if (by === 'equipe' || !isInstitutionKind(by)) return null
  return REMOVED_BY_PHRASE[by]
}

const NEW_WALL_POST_MS = 7 * 24 * 60 * 60 * 1000

/**
 * O selo "Novo": publicado há menos de 7 dias (exatamente 7 dias já não é novo). Data ilegível
 * não é nova; data um pouco à frente do relógio (aparelho adiantado) é.
 */
export function isNewWallPost(createdAt: string, now: Date): boolean {
  const created = Date.parse(createdAt)
  const nowMs = now.getTime()
  if (!Number.isFinite(created) || !Number.isFinite(nowMs)) return false
  return nowMs - created < NEW_WALL_POST_MS
}

export const WALL_PAUSED_MESSAGE =
  'O mural está pausado. Dá para ver e jogar, mas não publicar agora.'

export const WALL_NO_GRADE_MESSAGE = 'O mural da escola abre quando a escola informar o seu ano.'

export const WALL_EMPTY_MESSAGE = 'Ainda não há jogos neste mural.'

/**
 * Acréscimo ao contrato (13.1): a segunda frase do mural vazio, só com a publicação aberta. O
 * "ele" é o jogo, nunca a criança.
 */
export const WALL_EMPTY_PUBLISH_HINT = 'Publique o seu e ele aparece aqui.'

/** Acréscimo ao contrato (13.5): o bloco do Admin enquanto `pendingSync`. */
export const MURAL_PENDING_SYNC_MESSAGE = 'O mural ainda está sendo preparado.'

/**
 * A área dos pais, na página da inscrição confirmada da clínica (13.4, B10 adaptada): o título, o
 * estado do mural, a caixa da autorização e os dois recados depois de salvar.
 */
export function muralConsentTexts(input: {
  childName: string
  institutionName: string
  on: boolean
}): {
  heading: string
  status: string
  label: string
  saved: string
  removed: string
} {
  const child = oneLine(input.childName)
  return {
    heading: `Mural ${institutionPhrase(input.institutionName, 'de')}`,
    status: input.on
      ? `O mural da clínica está ligado. ${child} só participa com a sua autorização.`
      : `O mural da clínica está desligado. Se a clínica ligar, ${child} só participa com a sua autorização.`,
    label: `Deixar ${child} participar do mural da clínica. As outras famílias da clínica vão ver os jogos de ${child} e saber que ${child} tem atendimento ali.`,
    saved: 'Autorização guardada.',
    removed: `${child} não participa mais do mural da clínica.`,
  }
}

/** "4 famílias autorizaram.", "1 família autorizou.", "Nenhuma família autorizou ainda." */
function consentsSentence(consents: number | null): string | null {
  if (consents === null || !Number.isFinite(consents)) return null
  const n = Math.max(0, Math.floor(consents))
  if (n === 0) return 'Nenhuma família autorizou ainda.'
  return n === 1 ? '1 família autorizou.' : `${n} famílias autorizaram.`
}

/**
 * O bloco "Mural" do Admin (13.5). Clínica desligada: o aviso e "Ligar o mural da Clínica
 * Girassol"; ligada: "Ligado. 4 famílias autorizaram." e "Desligar o mural". Escola e projeto: a
 * frase de que o mural está ligado, sem botão. O "sendo preparado" é `MURAL_PENDING_SYNC_MESSAGE`.
 */
export function muralAdminTexts(input: {
  kind: InstitutionKind
  name: string
  on: boolean
  consents: number | null
}): { status: string; action: string | null } {
  if (input.kind === 'clinica') {
    if (!input.on)
      return {
        status:
          'Desligado. Se ligar, cada família decide, na área dos pais, se a criança participa. Quem não autorizar não aparece.',
        action: `Ligar o mural ${institutionPhrase(input.name, 'de')}`,
      }
    const consents = consentsSentence(input.consents)
    return {
      status: consents === null ? 'Ligado.' : `Ligado. ${consents}`,
      action: 'Desligar o mural',
    }
  }
  if (input.kind === 'escola')
    return {
      status: input.on
        ? 'O mural da escola está ligado para as crianças com vínculo, separado por segmento.'
        : 'O mural da escola está desligado.',
      action: null,
    }
  return {
    status: input.on
      ? 'O mural do projeto está ligado para as crianças com vínculo.'
      : 'O mural do projeto está desligado.',
    action: null,
  }
}
