#!/usr/bin/env -S bun --no-env-file
/**
 * Prova de sala online na staging (MP-20 e MP-24 do Multiplayer), com uma conta de teste.
 *
 * Perfis de teste, cada um com a própria sessão de estudo do Kids (o estado do navegador que um
 * Chromium isolado gravou: cookies, FORA do repositório). A anfitriã abre a sala do projeto salvo
 * na conta dela pelo BFF do Kids (`POST /api/multiplayer/salas`) e gera o convite; cada convidada
 * (`--convidada`, uma ou mais) pede; se for de OUTRA família, o responsável dela aprova pela borda
 * (`--borda` e `MP_PROVA_RESPONSAVEL_TOKEN`); a anfitriã aprova, e todas entram pela borda com o
 * host oficial do navegador (`createHostSession` + `createGatewayJoin`, o mesmo do app), sem
 * página. Desde 25/12 a criança que ainda não ganhou a extensão Multiplayer não abre sala
 * (`EXTENSION_LOCKED`): a anfitriã da prova é a prévia da equipe.
 *
 * Durante `--minutos`, cada jogadora manda um `move` a cada `--passo-ms` e a prova mede a ida e
 * volta até o estado confirmado trazer aquele `seq` (`privateState.lastInputSeq`). Registra, em
 * JSON por linha (`--saida`): conexões, quedas, voltas (com a geração da admissão nova), recusas,
 * estados confirmados por minuto e a latência (p50/p95/máx), e o estado combinado antes e depois
 * de cada volta (tick, revisão, lugar). Nada de cookie, bilhete ou código de convite vai à saída.
 *
 *   bun --no-env-file scripts/multiplayer/prova-staging-sala.ts \
 *     --kids https://community-kids-staging.up.railway.app \
 *     --anfitria <estado.json> --convidada <estado.json> --projeto <id> --minutos 30 --saida <arq>
 */
import { appendFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import type { ConfirmedSnapshot } from '../../packages/core/src/multiplayer'
import {
  createGatewayJoin,
  createHostSession,
  type HostAdmission,
  HostAdmissionError,
  type HostSession,
} from '../../packages/multiplayer-client/src/host'

const { values: args } = parseArgs({
  options: {
    kids: { type: 'string' },
    anfitria: { type: 'string' },
    convidada: { type: 'string', multiple: true },
    projeto: { type: 'string' },
    minutos: { type: 'string', default: '30' },
    'passo-ms': { type: 'string', default: '2000' },
    saida: { type: 'string' },
    /**
     * A borda (api-gateway), para a aprovação do responsável quando quem pede é de OUTRA família
     * (o pedido nasce `guardian_pending`). O token da sessão regular do responsável vem só pela
     * variável `MP_PROVA_RESPONSAVEL_TOKEN`, nunca por argumento nem pela saída.
     */
    borda: { type: 'string' },
    /**
     * Os valores do `move` das regras do jogo: `2d` (padrão) manda `[x, y]`; `3d` manda
     * `[x, z, 0]` (o `move` dos jogos 3D tem o pulo como terceiro argumento; a ponte só leva
     * números, e o "verdadeiro ou falso" vai como 1 ou 0).
     */
    movimento: { type: 'string', default: '2d' },
  },
})
const guestStates = args.convidada ?? []
if (!args.kids || !args.anfitria || !guestStates.length || !args.projeto || !args.saida) {
  console.error(
    'Uso: --kids <url> --anfitria <estado> --convidada <estado> [--convidada <estado>] --projeto <id> --saida <arq> [--borda <url>]',
  )
  process.exit(2)
}
const KIDS = new URL(args.kids).origin
const MINUTES = Number(args.minutos)
const STEP_MS = Number(args['passo-ms'])
const OUT = args.saida
if (!(MINUTES > 0) || !(STEP_MS >= 250)) throw new Error('--minutos e --passo-ms inválidos')

const started = Date.now()
function log(event: string, data: Record<string, unknown> = {}) {
  const line = JSON.stringify({
    t: new Date().toISOString(),
    s: (Date.now() - started) / 1000,
    event,
    ...data,
  })
  appendFileSync(OUT, `${line}\n`)
  console.log(line)
}

/** Um navegador sem página: os cookies da sessão de estudo, renovados pelas respostas do BFF. */
class KidsBrowser {
  readonly #jar = new Map<string, string>()
  #pageSession: string | null = null
  constructor(readonly who: string) {}

  static async fromState(who: string, path: string): Promise<KidsBrowser> {
    const state = JSON.parse(await readFile(path, 'utf8')) as {
      cookies: { name: string; value: string; domain: string }[]
    }
    const browser = new KidsBrowser(who)
    const host = new URL(KIDS).hostname
    for (const cookie of state.cookies)
      if (host.endsWith(cookie.domain.replace(/^\./, '')))
        browser.#jar.set(cookie.name, cookie.value)
    return browser
  }

  #absorb(response: Response) {
    for (const raw of response.headers.getSetCookie()) {
      const [pair, ...attributes] = raw.split(';')
      const at = pair?.indexOf('=') ?? -1
      if (!pair || at < 1) continue
      const name = pair.slice(0, at).trim()
      const value = pair.slice(at + 1).trim()
      const expired = attributes.some((attribute) => {
        const [key, val] = attribute.split('=').map((part) => part.trim())
        if (key?.toLowerCase() === 'max-age') return Number(val) <= 0
        if (key?.toLowerCase() === 'expires') return Date.parse(val ?? '') <= Date.now()
        return false
      })
      if (expired || value === '') this.#jar.delete(name)
      else this.#jar.set(name, value)
    }
  }

  #cookie() {
    return [...this.#jar].map(([name, value]) => `${name}=${value}`).join('; ')
  }

  /** A prova da sessão do documento (`<meta name="sz-session">`), como a página aberta tem. */
  async openPage() {
    const response = await fetch(`${KIDS}/estudio`, {
      headers: { cookie: this.#cookie(), accept: 'text/html' },
      redirect: 'manual',
    })
    this.#absorb(response)
    const html = await response.text()
    this.#pageSession = /<meta name="sz-session" content="([^"]+)"/.exec(html)?.[1] ?? null
    if (response.status !== 200 || !this.#pageSession)
      throw new Error(`${this.who}: a página do Estúdio não abriu (${response.status})`)
  }

  async call(
    method: 'GET' | 'POST',
    path: string,
    body?: unknown,
    extra: Record<string, string> = {},
  ) {
    const response = await fetch(`${KIDS}${path}`, {
      method,
      headers: {
        cookie: this.#cookie(),
        origin: KIDS,
        referer: `${KIDS}/estudio`,
        'sec-fetch-site': 'same-origin',
        accept: 'application/json',
        ...(this.#pageSession ? { 'x-sz-session': this.#pageSession } : {}),
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...extra,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
    })
    this.#absorb(response)
    const data: unknown = await response.json().catch(() => null)
    return { status: response.status, data: data as Record<string, any> | null }
  }
}

const codeOf = (data: Record<string, any> | null, status: number) =>
  typeof data?.error?.code === 'string' ? data.error.code : `HTTP_${status}`

const percentile = (values: number[], p: number) => {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))]
}

interface Player {
  readonly who: string
  readonly browser: KidsBrowser
  session: HostSession | null
  admissions: number
  generations: number[]
  slot: number | null
  snapshots: number
  minuteSnapshots: number
  pending: Map<number, number>
  rtts: number[]
  minuteRtts: number[]
  lastSnapshot: ConfirmedSnapshot | null
  lastStatus: string
  downSince: number | null
  outages: { from: string; ms: number }[]
  sent: number
  refused: number
  /** A reação: vai à sala e volta a todos sem passar pelo kernel nem pelo diário (transporte). */
  reactionAt: number | null
  /** O estado confirmado de antes da última queda, para comparar com o primeiro depois da volta. */
  beforeDrop: { tick: number; revision: number; at: number } | null
  awaitingFirst: boolean
  /** Estados confirmados com efeito ou resultado (o tick que espera o diário durável). */
  minuteWithEffects: number
  reactionRtts: number[]
  minuteReactionRtts: number[]
}

const host = await KidsBrowser.fromState('anfitria', args.anfitria)
const guests = await Promise.all(
  guestStates.map((path, index) =>
    KidsBrowser.fromState(index === 0 ? 'convidada' : `convidada${index + 1}`, path),
  ),
)
await host.openPage()
for (const guest of guests) await guest.openPage()
log('paginas-abertas', { convidadas: guests.length })

const created = await host.call(
  'POST',
  '/api/multiplayer/salas',
  { origin: { kind: 'saved-project', projectId: args.projeto } },
  { 'idempotency-key': `prova-${crypto.randomUUID()}` },
)
if (created.status !== 201) throw new Error(`criar sala: ${codeOf(created.data, created.status)}`)
const roomId = String(created.data?.room?.roomId)
let generation = Number(created.data?.room?.generation)
log('sala-criada', {
  roomId,
  generation,
  status: created.data?.room?.status,
  authorSlot: created.data?.room?.authorSlot,
})

const join = createGatewayJoin({ headers: { origin: KIDS } })

function admitFor(player: Player) {
  return async (): Promise<HostAdmission> => {
    const answer = await player.browser.call('POST', `/api/multiplayer/salas/${roomId}/entrada`, {
      generation,
    })
    if (answer.status !== 201 || !answer.data) {
      const code = codeOf(answer.data, answer.status)
      log('admissao-recusada', { who: player.who, code, httpStatus: answer.status })
      throw new HostAdmissionError(code)
    }
    player.admissions++
    const next = Number(answer.data.generation)
    if (Number.isInteger(next) && next > 0) {
      if (next !== generation)
        log('geracao-nova', { who: player.who, antes: generation, depois: next })
      generation = Math.max(generation, next)
      player.generations.push(next)
    }
    log('admissao', {
      who: player.who,
      n: player.admissions,
      generation: next,
      socketHost: new URL(String(answer.data.socketUrl)).host,
    })
    return {
      seat: answer.data.seat as HostAdmission['seat'],
      upgradeTicket: String(answer.data.upgradeTicket),
      socketUrl: String(answer.data.socketUrl),
    }
  }
}

function newPlayer(who: string, browser: KidsBrowser): Player {
  return {
    who,
    browser,
    session: null,
    admissions: 0,
    generations: [],
    slot: null,
    snapshots: 0,
    minuteSnapshots: 0,
    pending: new Map(),
    rtts: [],
    minuteRtts: [],
    lastSnapshot: null,
    lastStatus: 'connecting',
    downSince: null,
    outages: [],
    sent: 0,
    refused: 0,
    reactionAt: null,
    beforeDrop: null,
    awaitingFirst: false,
    minuteWithEffects: 0,
    reactionRtts: [],
    minuteReactionRtts: [],
  }
}

async function connect(player: Player) {
  const session = await createHostSession({
    admit: admitFor(player),
    join: (admission) => join(admission),
    lifecycle: null,
  })
  player.session = session
  player.lastStatus = session.status
  session.bridge.subscribeState((snapshot) => {
    const previous = player.lastSnapshot
    player.snapshots++
    player.minuteSnapshots++
    if (
      previous &&
      player.downSince === null &&
      previous.publicState.tick > snapshot.publicState.tick
    )
      log('tick-voltou', {
        who: player.who,
        antes: previous.publicState.tick,
        depois: snapshot.publicState.tick,
      })
    player.lastSnapshot = snapshot
    if (snapshot.effects.length > 0 || snapshot.outcomes.length > 0) player.minuteWithEffects++
    if (player.awaitingFirst && player.beforeDrop) {
      player.awaitingFirst = false
      log('primeiro-estado-depois', {
        who: player.who,
        tickAntes: player.beforeDrop.tick,
        tickDepois: snapshot.publicState.tick,
        revisaoAntes: player.beforeDrop.revision,
        revisaoDepois: snapshot.publicState.revision,
        msDesdeQueda: Date.now() - player.beforeDrop.at,
        lugar: player.slot,
        geracao: generation,
        geracaoDoProcesso: snapshot.processGeneration,
      })
    }
    const seen = snapshot.privateState.lastInputSeq
    if (seen !== null)
      for (const [seq, at] of player.pending)
        if (seq <= seen) {
          const rtt = Date.now() - at
          player.rtts.push(rtt)
          player.minuteRtts.push(rtt)
          player.pending.delete(seq)
        }
  })
  session.subscribeReactions((event) => {
    if (event.slot !== player.slot || player.reactionAt === null) return
    const rtt = Date.now() - player.reactionAt
    player.reactionAt = null
    player.reactionRtts.push(rtt)
    player.minuteReactionRtts.push(rtt)
  })
  session.subscribe(() => {
    const status = session.status
    if (session.info?.you && typeof (session.info.you as { slot?: unknown }).slot === 'number')
      player.slot = (session.info.you as { slot: number }).slot
    if (session.lastRefusal && player.refused === 0) player.refused++
    if (status === player.lastStatus) return
    const before = player.lastSnapshot
    if (status === 'reconnecting') {
      player.downSince = Date.now()
      player.beforeDrop = before
        ? { tick: before.publicState.tick, revision: before.publicState.revision, at: Date.now() }
        : null
      log('queda', {
        who: player.who,
        tick: before?.publicState.tick ?? null,
        revision: before?.publicState.revision ?? null,
        slot: player.slot,
      })
    } else if (status === 'connected' && player.downSince !== null) {
      const ms = Date.now() - player.downSince
      player.outages.push({ from: new Date(player.downSince).toISOString(), ms })
      player.downSince = null
      // O que foi mandado antes da queda não conta na ida e volta (a volta pode ter outra época).
      const lost = player.pending.size
      player.pending.clear()
      player.reactionAt = null
      player.awaitingFirst = true
      log('voltou', { who: player.who, ms, generation, slot: player.slot, semConfirmar: lost })
    } else if (status === 'closed') {
      log('sessao-fechou', { who: player.who })
    }
    player.lastStatus = status
  })
  void session.closed.then((reason) => log('fim-da-sessao', { who: player.who, reason }))
  log('conectada', { who: player.who, status: session.status })
}

const anfitria = newPlayer('anfitria', host)
const convidadas = guests.map((guest) => newPlayer(guest.who, guest))
await connect(anfitria)

/** O responsável da criança de outra família aprova pela borda, com a sessão regular dele. */
async function guardianApproves(who: string, requestId: string) {
  const token = process.env.MP_PROVA_RESPONSAVEL_TOKEN
  if (!args.borda || !token) throw new Error(`${who}: pedido de outra família sem --borda e token`)
  const response = await fetch(
    `${new URL(args.borda).origin}/multiplayer/v1/guardian/admissions/${requestId}/approve`,
    {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: '{}',
    },
  )
  const body = (await response.json().catch(() => null)) as Record<string, any> | null
  log('responsavel-aprovou', { who, httpStatus: response.status, status: body?.request?.status })
}

// Convite → pedido → (responsável, se for de outra família) → quem hospeda aprova.
const invitation = await host.call('POST', `/api/multiplayer/salas/${roomId}/convite`, {})
if (invitation.status !== 201)
  throw new Error(`convite: ${codeOf(invitation.data, invitation.status)}`)
const code = String(invitation.data?.invitation?.code)
for (const convidada of convidadas) {
  const guest = convidada.browser
  const asked = await guest.call('POST', '/api/multiplayer/convites/pedido', { code })
  if (asked.status !== 201)
    throw new Error(`pedido ${guest.who}: ${codeOf(asked.data, asked.status)}`)
  const requestId = String(asked.data?.request?.id)
  log('pedido', { who: guest.who, status: asked.data?.request?.status })
  if (asked.data?.request?.status === 'guardian_pending')
    await guardianApproves(guest.who, requestId)
  for (let i = 0; i < 20; i++) {
    const pending = await host.call('GET', `/api/multiplayer/salas/${roomId}/pedidos`)
    const mine = (pending.data?.requests ?? []).find((r: { id: string }) => r.id === requestId)
    if (mine) {
      const decided = await host.call(
        'POST',
        `/api/multiplayer/salas/${roomId}/pedidos/${requestId}/aprovar`,
        {},
      )
      log('aprovado', {
        who: guest.who,
        httpStatus: decided.status,
        status: decided.data?.request?.status,
      })
      break
    }
    await Bun.sleep(1000)
  }
  for (let i = 0; i < 20; i++) {
    const seen = await guest.call('GET', `/api/multiplayer/pedidos/${requestId}`)
    if (seen.data?.request?.status === 'approved') break
    await Bun.sleep(1000)
  }
  await connect(convidada)
}

// Prontas e começo (só quem hospeda começa). O "começar" só vale com todas prontas na sala: espera
// a sala dizer que estão prontas (até 20 s) e confere que a partida saiu do saguão; se não saiu,
// todas avisam de novo e quem hospeda começa outra vez (no máximo três vezes).
const pessoas = 1 + convidadas.length
const prontas = () =>
  ((anfitria.session?.info as { ready?: readonly unknown[] } | null | undefined)?.ready?.length ??
    0) >= pessoas
let tentativasDeComecar = 0
for (; tentativasDeComecar < 3; tentativasDeComecar++) {
  anfitria.session?.control('ready')
  for (const convidada of convidadas) convidada.session?.control('ready')
  for (let i = 0; i < 40 && !prontas(); i++) await Bun.sleep(500)
  anfitria.session?.control('start')
  for (let i = 0; i < 40 && anfitria.session?.info?.status === 'lobby'; i++) await Bun.sleep(500)
  if (anfitria.session?.info?.status !== 'lobby') break
}
log('comecou', {
  infoStatus: anfitria.session?.info?.status ?? null,
  tentativas: tentativasDeComecar + 1,
})

const players = [anfitria, ...convidadas]
const directions = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const
let tickOfStep = 0
const stepper = setInterval(() => {
  tickOfStep++
  for (const player of players) {
    const session = player.session
    if (session?.status !== 'connected' || !session.latest) continue
    const direction = directions[tickOfStep % directions.length] ?? [0, 0]
    const values: number[] = args.movimento === '3d' ? [...direction, 0] : [...direction]
    const seqBefore = session.latest.privateState.lastInputSeq ?? 0
    if (session.bridge.sendInput({ action: 'move', values: [...values] } as never)) {
      player.sent++
      // O host numera depois do último confirmado; a ida e volta conta desse número em diante.
      player.pending.set(Math.max(seqBefore, ...player.pending.keys()) + 1, Date.now())
    }
  }
}, STEP_MS)

// Uma reação a cada 10 s por jogadora (a sala aceita uma a cada 2 s por pessoa).
const reactionTimer = setInterval(() => {
  for (const player of players) {
    const session = player.session
    if (session?.status !== 'connected') continue
    if (session.react('boa')) player.reactionAt = Date.now()
  }
}, 10_000)

const minuteTimer = setInterval(() => {
  for (const player of players) {
    log('minuto', {
      who: player.who,
      status: player.session?.status ?? null,
      snapshots: player.minuteSnapshots,
      rttP50: percentile(player.minuteRtts, 50),
      rttP95: percentile(player.minuteRtts, 95),
      rttMax: player.minuteRtts.length ? Math.max(...player.minuteRtts) : null,
      rtts: player.minuteRtts.length,
      reacaoP50: percentile(player.minuteReactionRtts, 50),
      reacaoMax: player.minuteReactionRtts.length ? Math.max(...player.minuteReactionRtts) : null,
      reacoes: player.minuteReactionRtts.length,
      comEfeito: player.minuteWithEffects,
      geracaoDoProcesso: player.lastSnapshot?.processGeneration ?? null,
      infoStatus: player.session?.info?.status ?? null,
      tick: player.lastSnapshot?.publicState.tick ?? null,
      revision: player.lastSnapshot?.publicState.revision ?? null,
      slot: player.slot,
      generation,
      semResposta: [...player.pending.values()].filter((at) => Date.now() - at > 10_000).length,
    })
    player.minuteSnapshots = 0
    player.minuteRtts = []
    player.minuteReactionRtts = []
    player.minuteWithEffects = 0
  }
}, 60_000)

await Bun.sleep(MINUTES * 60_000)
clearInterval(stepper)
clearInterval(minuteTimer)
clearInterval(reactionTimer)

for (const player of players)
  log('resumo', {
    who: player.who,
    admissoes: player.admissions,
    geracoes: [...new Set(player.generations)],
    lugar: player.slot,
    estadosConfirmados: player.snapshots,
    enviados: player.sent,
    rttAmostras: player.rtts.length,
    rttP50: percentile(player.rtts, 50),
    rttP95: percentile(player.rtts, 95),
    rttP99: percentile(player.rtts, 99),
    rttMax: player.rtts.length ? Math.max(...player.rtts) : null,
    reacaoAmostras: player.reactionRtts.length,
    reacaoP50: percentile(player.reactionRtts, 50),
    reacaoP95: percentile(player.reactionRtts, 95),
    reacaoMax: player.reactionRtts.length ? Math.max(...player.reactionRtts) : null,
    quedas: player.outages,
    statusFinal: player.session?.status ?? null,
    tickFinal: player.lastSnapshot?.publicState.tick ?? null,
    revisaoFinal: player.lastSnapshot?.publicState.revision ?? null,
  })

for (const convidada of convidadas) await convidada.session?.close()
await anfitria.session?.close()
const ended = await host.call('POST', `/api/multiplayer/salas/${roomId}/fim`, { generation })
log('sala-encerrada', {
  httpStatus: ended.status,
  code: ended.status < 300 ? null : codeOf(ended.data, ended.status),
})
process.exit(0)
