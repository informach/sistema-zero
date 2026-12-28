import { ProjectStructureAnalysisLimitError } from './project-analysis-limit'

/**
 * O RESULTADO de uma partida da Cena Viva (23/12/2026). Contar blocos aprovava o gato que pula
 * antes de andar, o que para longe da estrela e o jogo que termina com zero estrelas: o bloco
 * existia, mas não acontecia o que a aula ensina. Aqui a partida é simulada com os DADOS do
 * projeto (`cv:scene` da IR: casas e programas), sem executar código de ninguém:
 * - `start`: o que acontece depois da bandeira verde, nesta ordem;
 * - `tap`: o que acontece depois de tocar num personagem, também em ordem.
 *
 * ⚠️ As regras e os tempos são os do motor (`studio/src/official-extensions/cena-viva/
 * runtimeEngine.ts`). A prova `cenaResult.parity.test.ts`, no Estúdio, roda os mesmos projetos nos
 * dois e reprova a divergência: mudou o motor, mude aqui.
 */
export type CenaDeed =
  | 'walk'
  | 'jump'
  | 'meet'
  | 'star'
  | 'sound'
  | 'note'
  | 'face'
  | 'hide'
  | 'return-after-wait'
  | 'return-elsewhere'
  | 'light-on'
  | 'light-off'
  | 'finish'
  /** Onde o personagem está quando tudo para, contado a partir de outro personagem. */
  | 'stop'
export const CENA_DEEDS: readonly CenaDeed[] = [
  'walk',
  'jump',
  'meet',
  'star',
  'sound',
  'note',
  'face',
  'hide',
  'return-after-wait',
  'return-elsewhere',
  'light-on',
  'light-off',
  'finish',
  'stop',
]
export const CENA_EVENTS = [
  'comecar',
  'tocar',
  'encostar',
  'juntar',
  'acender',
  'cena',
  'sinal',
] as const
export type CenaEvent = (typeof CENA_EVENTS)[number]

export interface CenaResultStep {
  does: CenaDeed
  /** Quem faz (`pronta:gato`). Sem ele, qualquer personagem. */
  who?: string
  /** Só no `meet` e no `stop`: o outro personagem. */
  near?: string
  /** Só no `stop`: a distância até o `near`, em casas (positiva = à direita dele). */
  columns?: number
  /** Só no `stop`: a distância até o `near`, em casas (positiva = abaixo dele). */
  rows?: number
  /** Só no `stop`: quantos níveis acima do outro personagem na mesa 3D. */
  levels?: number
  /** O "Quando" do programa que fez isso. */
  when?: CenaEvent
  /** Pelo menos quantas vezes, contadas a partir do passo anterior (1 sem o campo). */
  times?: number
}
export interface CenaVivaResultRule {
  type: 'cenaVivaResult'
  start?: CenaResultStep[]
  tap?: { who: string; steps: CenaResultStep[] }
}

type Rec = Record<string, unknown>
const record = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v)
const active = (v: unknown): v is Rec => record(v) && v.disabled !== true && v.enabled !== false
const NAME = /^(pronta:)?[a-z0-9][a-z0-9-]{0,47}$/
const isName = (v: unknown): v is string => typeof v === 'string' && NAME.test(v)
const only = (v: Rec, keys: readonly string[]) => Object.keys(v).every((key) => keys.includes(key))
const whole = (v: unknown, min: number, max: number) =>
  Number.isInteger(v) && Number(v) >= min && Number(v) <= max

const COLUMNS = 6
const ROWS = 4
const MAX_STEPS = 10

function isStep(v: unknown): v is CenaResultStep {
  if (!record(v) || !only(v, ['does', 'who', 'near', 'columns', 'rows', 'levels', 'when', 'times']))
    return false
  if (!CENA_DEEDS.includes(v.does as CenaDeed)) return false
  if (v.who !== undefined && !isName(v.who)) return false
  if (v.near !== undefined && !isName(v.near)) return false
  if (v.times !== undefined && !whole(v.times, 1, 20)) return false
  if (v.when !== undefined && !CENA_EVENTS.includes(v.when as CenaEvent)) return false
  if (v.does === 'stop')
    return (
      v.who !== undefined &&
      v.near !== undefined &&
      v.who !== v.near &&
      v.when === undefined &&
      v.times === undefined &&
      (v.columns !== undefined || v.rows !== undefined || v.levels !== undefined) &&
      (v.columns === undefined || whole(v.columns, 1 - COLUMNS, COLUMNS - 1)) &&
      (v.rows === undefined || whole(v.rows, 1 - ROWS, ROWS - 1)) &&
      (v.levels === undefined || whole(v.levels, -5, 5))
    )
  if (v.columns !== undefined || v.rows !== undefined || v.levels !== undefined) return false
  // O encontro é dos dois, não de um programa; os outros feitos não têm "com quem".
  return v.does === 'meet'
    ? v.who !== undefined && v.near !== undefined && v.who !== v.near && v.when === undefined
    : v.near === undefined
}
const isSteps = (v: unknown): v is CenaResultStep[] =>
  Array.isArray(v) && v.length > 0 && v.length <= MAX_STEPS && v.every(isStep)

export function isCenaVivaResultRule(v: unknown): v is CenaVivaResultRule {
  return (
    record(v) &&
    v.type === 'cenaVivaResult' &&
    only(v, ['type', 'start', 'tap']) &&
    (v.start !== undefined || v.tap !== undefined) &&
    (v.start === undefined || isSteps(v.start)) &&
    (v.tap === undefined ||
      (record(v.tap) && only(v.tap, ['who', 'steps']) && isName(v.tap.who) && isSteps(v.tap.steps)))
  )
}

// ── a partida ────────────────────────────────────────────────────────────────────────────────

/** Um feito da partida, na ordem em que aconteceu. */
export interface CenaPlayedDeed {
  does: Exclude<CenaDeed, 'stop'>
  who: string
  near?: string
  when?: CenaEvent
}
export interface CenaPlayedActor {
  who: string
  column: number
  row: number
  level: number
}
export interface CenaPlay {
  /** O que aconteceu na fase. */
  deeds: CenaPlayedDeed[]
  /** Onde cada um ficou no fim da fase. */
  actors: CenaPlayedActor[]
  stars: number
  light: boolean
  ended: boolean
  /** O programa fez coisas demais, e a fase foi lida só até aí. */
  cut: boolean
}

type Step =
  | { m: 'passo'; arg: string }
  | { m: 'repetir'; times: number; steps: Step[] }
  | { m: 'se' | 'repetirAte'; condition: string; steps: Step[] }
  | { m: string; arg: string | undefined }
interface Script {
  quando: string
  quem: string
  com: string[]
  steps: Step[]
}
interface Frame {
  steps: Step[]
  i: number
  left: number
  until?: string
  iterations: number
  began: number
}
interface Trail {
  trail: Script[]
  budget: { left: number }
}
interface Thread {
  script: Script
  alive: boolean
  halted: boolean
  frames: Frame[]
  path: [number, number, number | null][]
  signal: Trail | null
}
interface Actor {
  who: string
  col: number
  row: number
  startCol: number
  startRow: number
  level: number
  visible: boolean
  hiddenFrom?: { col: number; row: number; level: number; waited: boolean }
}

const STEP_MS = 360
const JUMP_MS = 520
const NOTE_MS = 420
const SOUND_MS = 360
const TICK_MS = 16
const WAIT_MS: Record<string, number> = { '1': 500, '2': 1000, '3': 2000 }
const DIRECTION: Record<string, [number, number]> = {
  direita: [1, 0],
  esquerda: [-1, 0],
  cima: [0, -1],
  baixo: [0, 1],
}
const MAX_STARS = 3
const MAX_UNTIL_ITERATIONS = 1_000
const MAX_UNTIL_MS = 60_000
const MAX_SIGNALS = 128
/** Um "sempre" não acaba: meio minuto de jogo por fase já mostra tudo o que ele repete. */
const PHASE_MS = 30_000
/**
 * Um "sem parar" só de ações instantâneas faz milhares por segundo. A fase é lida até este teto e
 * vale o que já aconteceu: a criança não pode receber um erro por ter posto a carinha no Repetir.
 */
const MAX_WORK = 400_000

function readSteps(body: unknown, depth = 0): Step[] {
  if (!Array.isArray(body)) return []
  if (depth > 32) throw new ProjectStructureAnalysisLimitError()
  return body.flatMap((node): Step[] => {
    if (!active(node) || node.type !== 'cv:command' || typeof node.method !== 'string') return []
    const args = Array.isArray(node.args) ? node.args.map(String) : []
    if (node.method === 'andar') {
      const count = Math.max(1, Math.min(5, Number(args[1]) || 1))
      return Array.from({ length: count }, () => ({ m: 'passo', arg: args[0] ?? '' }))
    }
    if (node.method === 'repetir')
      return [
        {
          m: 'repetir',
          times:
            args[0] === 'sempre'
              ? Number.POSITIVE_INFINITY
              : Math.max(1, Math.min(4, Number(args[0]) || 1)),
          steps: readSteps(node.body, depth + 1),
        },
      ]
    if (node.method === 'se' || node.method === 'repetirAte')
      return [{ m: node.method, condition: args[0] ?? '', steps: readSteps(node.body, depth + 1) }]
    return [{ m: node.method, arg: args[0] }]
  })
}

/** Uma partida simulada. `null` quando o projeto não tem uma cena da Cena Viva. */
export function playCenaViva(project: unknown) {
  const start =
    record(project) &&
    record(project.ir) &&
    record(project.ir.behavior) &&
    Array.isArray(project.ir.behavior.start)
      ? project.ir.behavior.start
      : []
  // Uma segunda cena no mesmo projeto substitui a primeira, como no motor.
  const scene = start.filter((node) => active(node) && node.type === 'cv:scene').at(-1)
  if (!record(scene) || !record(scene.stage)) return null
  const stage = scene.stage
  const table = stage.palco === '3d'

  const actors = new Map<string, Actor>()
  for (const member of Array.isArray(stage.elenco) ? stage.elenco : []) {
    if (!record(member) || !isName(member.quem) || actors.has(member.quem)) continue
    const col = Number(member.coluna)
    const row = Number(member.linha)
    if (!inside(col, row)) continue
    actors.set(member.quem, {
      who: member.quem,
      col,
      row,
      startCol: col,
      startRow: row,
      level: 0,
      visible: true,
    })
  }
  const scripts = (Array.isArray(scene.scripts) ? scene.scripts : []).flatMap((s): Script[] =>
    active(s) &&
    (CENA_EVENTS as readonly unknown[]).includes(s.quando) &&
    typeof s.quando === 'string' &&
    isName(s.quem)
      ? [
          {
            quando: s.quando,
            quem: s.quem,
            com: Array.isArray(s.com) ? s.com.map(String) : [],
            steps: readSteps(s.body),
          },
        ]
      : [],
  )

  let now = 0
  let order = 0
  let work = 0
  let queue: { at: number; order: number; fn: () => void }[] = []
  let threads: Thread[] = []
  let light = true
  let stars = 0
  let initialStars = 0
  let current = isName(stage.inicio) ? stage.inicio : 'pronta:praia'
  let ended = false
  let signalGeneration = 0
  let pendingSignals = 0
  let deeds: CenaPlayedDeed[] = []
  const touching = new Set<string>()

  const spend = () => {
    work += 1
  }
  function inside(col: number, row: number) {
    return col >= 0 && col < COLUMNS && row >= 0 && row < ROWS
  }
  const later = (fn: () => void, ms: number) =>
    queue.push({ at: now + Math.max(0, ms), order: order++, fn })
  const did = (does: CenaPlayedDeed['does'], thread: Thread) =>
    deeds.push({ does, who: thread.script.quem, when: thread.script.quando as CenaEvent })
  const pair = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)

  function finish(thread: Thread) {
    thread.alive = false
    threads = threads.filter((t) => t !== thread)
  }
  function halt(thread: Thread) {
    thread.halted = true
    finish(thread)
    return -1
  }
  function stopAll() {
    for (const thread of threads) thread.alive = false
    threads = []
    signalGeneration += 1
    pendingSignals = 0
  }
  /** `false` = a cadeia de sinais parou. */
  function startScript(script: Script, signal: (Trail & { from: Thread }) | null): boolean {
    if (signal) {
      if (signal.trail.includes(script) || signal.budget.left <= 0) {
        halt(signal.from)
        return false
      }
      signal.budget.left -= 1
    }
    for (const thread of threads) if (thread.script === script) thread.alive = false
    threads = threads.filter((t) => t.alive)
    if (!actors.has(script.quem)) return true
    const thread: Thread = {
      script,
      alive: true,
      halted: false,
      frames: [{ steps: script.steps, i: 0, left: 1, iterations: 0, began: now }],
      path: [],
      signal: signal ? { trail: [...signal.trail, script], budget: signal.budget } : null,
    }
    threads.push(thread)
    // Quem começa por uma pergunta olha depois que os outros arrumaram a cena (igual ao motor).
    const first = script.steps[0]
    const asks = script.quando === 'comecar' && first !== undefined && 'condition' in first
    const go = () => advance(thread)
    later(asks ? () => later(go, 0) : go, 0)
    return true
  }
  function fire(
    event: CenaEvent,
    match: (script: Script) => boolean = () => true,
    signal: (Trail & { from: Thread }) | null = null,
  ) {
    if (ended) return
    for (const script of scripts)
      if (script.quando === event && match(script) && !startScript(script, signal)) return
  }
  const signalOf = (thread: Thread) => (thread.signal ? { ...thread.signal, from: thread } : null)

  function checkContacts(moved: string, signal: (Trail & { from: Thread }) | null) {
    const a = actors.get(moved)
    if (!a) return
    for (const b of actors.values()) {
      if (b === a) continue
      spend()
      const key = pair(moved, b.who)
      const contact =
        a.visible && b.visible && a.col === b.col && a.row === b.row && a.level === b.level
      const before = touching.has(key)
      if (contact) touching.add(key)
      else touching.delete(key)
      if (!contact || before || ended) continue
      deeds.push({ does: 'meet', who: moved, near: b.who })
      fire(
        'encostar',
        (script) =>
          (script.quem === moved && script.com[0] === b.who) ||
          (script.quem === b.who && script.com[0] === moved),
        signal,
      )
    }
  }

  const untilLeft = (thread: Thread) =>
    thread.frames.reduce(
      (left, frame) => (frame.until ? Math.min(left, MAX_UNTIL_MS - (now - frame.began)) : left),
      Number.POSITIVE_INFINITY,
    )
  const schedule = (thread: Thread, ms: number) =>
    later(
      () => {
        if (thread.alive) advance(thread)
      },
      Math.min(ms, Math.max(0, untilLeft(thread))),
    )
  const holds = (condition: string) =>
    condition === 'luz-acesa'
      ? light
      : condition === 'luz-apagada'
        ? !light
        : stars === Number(condition.slice(9))

  function advance(thread: Thread) {
    let budget = 200
    while (thread.alive && work < MAX_WORK) {
      spend()
      if (untilLeft(thread) <= 0) {
        halt(thread)
        return
      }
      const cell = thread.path.shift()
      if (cell) {
        schedule(thread, moveTo(thread, cell[0], cell[1], cell[2]))
        return
      }
      const frame = thread.frames.at(-1)
      if (!frame) {
        finish(thread)
        return
      }
      if (frame.until && frame.i === 0) {
        if (holds(frame.until)) {
          thread.frames.pop()
          continue
        }
        if (frame.iterations >= MAX_UNTIL_ITERATIONS) {
          halt(thread)
          return
        }
        frame.iterations += 1
      }
      const step = frame.steps[frame.i]
      if (!step) {
        if (frame.until) {
          frame.i = 0
          schedule(thread, TICK_MS)
          return
        }
        if (frame.left > 1 && frame.steps.length) {
          frame.left -= 1
          frame.i = 0
        } else {
          thread.frames.pop()
          continue
        }
        if (--budget <= 0) {
          schedule(thread, TICK_MS)
          return
        }
        continue
      }
      frame.i += 1
      if ('condition' in step) {
        const inner = { steps: step.steps, i: 0, left: 1, iterations: 0, began: now }
        if (step.m === 'repetirAte') thread.frames.push({ ...inner, until: step.condition })
        else if (holds(step.condition) && step.steps.length) thread.frames.push(inner)
        if (--budget <= 0) {
          schedule(thread, TICK_MS)
          return
        }
        continue
      }
      if ('times' in step) {
        if (step.steps.length)
          thread.frames.push({
            steps: step.steps,
            i: 0,
            left: step.times,
            iterations: 0,
            began: now,
          })
        continue
      }
      const duration = run(thread, step.m, step.arg, frame.steps[frame.i])
      if (duration < 0) {
        finish(thread)
        return
      }
      if (!thread.alive) return
      if (duration > 0 || thread.path.length) {
        schedule(thread, duration)
        return
      }
      if (--budget <= 0) {
        schedule(thread, TICK_MS)
        return
      }
    }
  }

  function moveTo(thread: Thread, col: number, row: number, level: number | null): number {
    const a = actors.get(thread.script.quem)
    if (!a || !inside(col, row)) return 0
    const moved = a.col !== col || a.row !== row
    a.col = col
    a.row = row
    if (level !== null) a.level = level
    if (moved) did('walk', thread)
    const generation = signalGeneration
    later(() => {
      if (!thread.halted && generation === signalGeneration) checkContacts(a.who, signalOf(thread))
    }, STEP_MS)
    return STEP_MS
  }
  function pathTo(a: Actor, col: number, row: number, level: number) {
    const cells: [number, number, number | null][] = []
    let c = a.col
    let r = a.row
    let h = a.level
    while (c !== col) {
      c += col > c ? 1 : -1
      cells.push([c, r, null])
    }
    while (r !== row) {
      r += row > r ? 1 : -1
      cells.push([c, r, null])
    }
    while (h !== level) {
      h += level > h ? 1 : -1
      cells.push([c, r, h])
    }
    return cells
  }

  function run(thread: Thread, method: string, arg: string | undefined, next?: Step): number {
    const a = actors.get(thread.script.quem)
    if (!a) return 0
    switch (method) {
      case 'passo': {
        if (arg === 'subir' || arg === 'descer') {
          if (!table) return 0
          const level = Math.max(0, Math.min(5, a.level + (arg === 'subir' ? 1 : -1)))
          return moveTo(thread, a.col, a.row, level)
        }
        const d = DIRECTION[arg ?? '']
        if (!d) return 0
        // Na borda, o passo leva o seu tempo e ninguém sai do lugar.
        return inside(a.col + d[0], a.row + d[1])
          ? moveTo(thread, a.col + d[0], a.row + d[1], null)
          : STEP_MS
      }
      case 'pular':
        did('jump', thread)
        return JUMP_MS
      case 'irAte': {
        const target = actors.get(arg ?? '')
        if (target && target !== a) thread.path = pathTo(a, target.col, target.row, target.level)
        return 0
      }
      case 'voltar':
        thread.path = pathTo(a, a.startCol, a.startRow, 0)
        return 0
      case 'cara':
        did('face', thread)
        return 0
      case 'mostrar':
        // Um Aparecer solto não é uma volta. Guarde a casa de cada personagem até ele reaparecer.
        if (arg === 'sumir' && a.visible) {
          a.hiddenFrom = { col: a.col, row: a.row, level: a.level, waited: false }
          did('hide', thread)
        } else if (arg !== 'sumir' && a.hiddenFrom) {
          const from = a.hiddenFrom
          if (from.waited) did('return-after-wait', thread)
          if (from.col !== a.col || from.row !== a.row || from.level !== a.level)
            did('return-elsewhere', thread)
          delete a.hiddenFrom
        }
        a.visible = arg !== 'sumir'
        if (a.visible) checkContacts(a.who, signalOf(thread))
        else
          for (const key of [...touching]) if (key.split('|').includes(a.who)) touching.delete(key)
        return next && next.m === 'mostrar' && 'arg' in next && next.arg !== arg ? STEP_MS : 0
      case 'desenho':
        // No jeito da Faísca, a troca de pose leva um passo.
        return STEP_MS
      case 'luz': {
        const on = arg !== 'apagar'
        const was = light
        light = on
        if (on !== was) did(on ? 'light-on' : 'light-off', thread)
        if (on && !was) fire('acender', undefined, signalOf(thread))
        return 0
      }
      case 'som':
        did('sound', thread)
        return SOUND_MS
      case 'nota':
        did('note', thread)
        return NOTE_MS
      case 'esperar':
        if (a.hiddenFrom) a.hiddenFrom.waited = true
        return WAIT_MS[arg ?? ''] ?? 500
      case 'estrela':
        if (stars < MAX_STARS) changeStars(stars + 1, true, thread)
        return 0
      case 'iniciarEstrelas':
      case 'acrescentarEstrelas':
      case 'retirarEstrelas': {
        const amount = Number(arg)
        const minimum = method === 'iniciarEstrelas' ? 0 : 1
        if (!Number.isInteger(amount) || amount < minimum || amount > MAX_STARS) return 0
        if (method === 'iniciarEstrelas') {
          initialStars = amount
          changeStars(amount, false, thread)
        } else
          changeStars(
            stars + (method === 'retirarEstrelas' ? -amount : amount),
            method === 'acrescentarEstrelas',
            thread,
          )
        return 0
      }
      case 'reiniciarEstrelas':
        changeStars(initialStars, false, thread)
        return 0
      case 'enviarSinal':
        return sendSignal(thread, arg ?? '')
      case 'mudarCena':
        return changeScene(arg, signalOf(thread))
      case 'fim':
        did('finish', thread)
        ended = true
        stopAll()
        return -1
    }
    return 0
  }
  function changeStars(value: number, award: boolean, thread: Thread) {
    const before = stars
    stars = Math.max(0, Math.min(MAX_STARS, value))
    const reached = stars
    if (!award || reached <= before) return
    for (let i = before; i < reached; i++) did('star', thread)
    fire('juntar', (script) => Number(script.com[0]) === reached, signalOf(thread))
  }
  function sendSignal(thread: Thread, token: string): number {
    if (pendingSignals >= MAX_SIGNALS) return halt(thread)
    const signal = signalOf(thread) ?? {
      trail: [thread.script],
      budget: { left: MAX_SIGNALS },
      from: thread,
    }
    const generation = signalGeneration
    pendingSignals += 1
    later(() => {
      if (generation !== signalGeneration) return
      pendingSignals -= 1
      fire('sinal', (script) => script.com[0] === token, signal)
    }, TICK_MS)
    return TICK_MS
  }
  function changeScene(scene: string | undefined, signal: (Trail & { from: Thread }) | null) {
    const transition = scripts.some((script) => script.quando === 'cena')
    if (!isName(scene) || scene === current) return transition ? -1 : STEP_MS
    if (transition) stopAll()
    else {
      signalGeneration += 1
      pendingSignals = 0
    }
    current = scene
    if (!transition) return STEP_MS
    fire('cena', (script) => script.com[0] === scene, signal)
    return -1
  }

  /** Deixa a partida correr até tudo parar (ou um minuto de jogo) e conta o que aconteceu. */
  function settle(limitMs = PHASE_MS): CenaPlay {
    const until = now + limitMs
    work = 0
    while (work < MAX_WORK) {
      let first = 0
      for (let i = 1; i < queue.length; i++) {
        spend()
        const a = queue[i] as (typeof queue)[number]
        const b = queue[first] as (typeof queue)[number]
        if (a.at < b.at || (a.at === b.at && a.order < b.order)) first = i
      }
      const next = queue[first]
      if (!next || next.at > until) break
      queue = queue.filter((_, i) => i !== first)
      now = next.at
      next.fn()
    }
    const cut = work >= MAX_WORK
    now = queue.length ? until : now
    const played = {
      deeds,
      actors: [...actors.values()].map((a) => ({
        who: a.who,
        column: a.col,
        row: a.row,
        level: a.level,
      })),
      stars,
      light,
      ended,
      cut,
    }
    deeds = []
    return played
  }
  return {
    start(limitMs?: number) {
      fire('comecar')
      fire('cena', (script) => script.com[0] === current)
      return settle(limitMs)
    },
    tap(who: string, limitMs?: number) {
      if (actors.get(who)?.visible) fire('tocar', (script) => script.quem === who)
      return settle(limitMs)
    },
  }
}

/** Os passos pedidos, na ordem, dentro do que aconteceu na fase. */
function happened(steps: readonly CenaResultStep[], play: CenaPlay): boolean {
  let at = 0
  for (const step of steps) {
    if (step.does === 'stop') {
      const who = play.actors.find((a) => a.who === step.who)
      const near = play.actors.find((a) => a.who === step.near)
      if (
        !who ||
        !near ||
        (step.columns !== undefined && who.column - near.column !== step.columns) ||
        (step.rows !== undefined && who.row - near.row !== step.rows) ||
        (step.levels !== undefined && who.level - near.level !== step.levels)
      )
        return false
      continue
    }
    let missing = step.times ?? 1
    while (missing > 0) {
      const deed = play.deeds[at++]
      if (!deed) return false
      if (
        deed.does === step.does &&
        (step.does === 'meet'
          ? (deed.who === step.who && deed.near === step.near) ||
            (deed.who === step.near && deed.near === step.who)
          : (step.who === undefined || deed.who === step.who) &&
            (step.when === undefined || deed.when === step.when))
      )
        missing -= 1
    }
  }
  return true
}

export function evaluatesCenaVivaResult(rule: CenaVivaResultRule, project: unknown): boolean {
  if (!isCenaVivaResultRule(rule)) return false
  const match = playCenaViva(project)
  if (!match) return false
  const start = match.start()
  if (rule.start && !happened(rule.start, start)) return false
  return !rule.tap || happened(rule.tap.steps, match.tap(rule.tap.who))
}
