import type { Logger } from '@sistemazero/core/logging'
import type { accessDecisionAudit } from './schema'

type Row = typeof accessDecisionAudit.$inferInsert
type Pending = {
  busy: boolean
  microtaskLimit: number
  rows: Row[]
  done: {
    promise: Promise<void>
    resolve: () => void
    reject: (reason: unknown) => void
  }
  timer: ReturnType<typeof setTimeout>
}

// Uma página qualifica quatro bibliotecas em paralelo. Limitar também as rajadas de outras telas.
const LIMIT = 4
const WINDOW_MS = 2
// Quando o banco ainda está ocupado, não multiplicar commits de quatro
// linhas na mesma rajada. Manter cada perfil em uma fila independente.
const BUSY_MS = 25
const BUSY_LIMIT = 16
// Em qualquer lote, reunir também as decisões
// que já estão prontas no mesmo turno, sem aumentar a espera do lote.
const BURST_LIMIT = 48
// Só aumentar a janela se três commits do perfil estiverem concorrendo e
// nenhum tiver terminado no último intervalo. Uma confirmação antecipa o envio.
const BACKLOG_MS = 55
const BACKLOG_WINDOW_MS = 60
// Na listagem e nos clientes que pedem leitura e início em paralelo, as conferências
// podem terminar alguns milissegundos à parte. O mapa combinado não tem esse par.
const PAGE_WINDOW_MS = 20

// Ao abrir uma aula o Kids lê curso e aula em paralelo. Cada autorização mantém sua
// própria linha, mesmo quando ambas consultam a mesma licença do curso ou da jornada.
function courseRead(row: Row) {
  return (
    row.action === 'read' &&
    (row.resource.kind === 'course' ||
      (row.resource.kind === 'journey' && row.resource.audience === 'kids'))
  )
}

function coursePair(rows: Row[]) {
  const [a, b] = rows
  if (rows.length !== 2 || !a || !b || !courseRead(a) || !courseRead(b)) return false
  return a.resource.kind === 'course' && b.resource.kind === 'course'
    ? a.resource.courseId === b.resource.courseId
    : a.resource.kind === 'journey' && b.resource.kind === 'journey'
}

/** No mapa, não gastar o restante da janela depois que as duas decisões chegaram.
 * Nas listagens as leituras são de bibliotecas distintas e podem completar o lote. */
function mapPair(rows: Row[]) {
  if (rows.length !== 2) return false
  const [a, b] = rows
  return (
    a?.resource.kind === 'activity_library' &&
    b?.resource.kind === 'activity_library' &&
    a.resource.libraryId === b.resource.libraryId &&
    a.resource.catalogAudience === b.resource.catalogAudience &&
    ((a.action === 'read' && b.action === 'start') || (a.action === 'start' && b.action === 'read'))
  )
}

/**
 * Só agrupa a escrita de decisões já verificadas do mesmo ator e perfil. Uma linha e um id por
 * decisão. A promessa de cada chamada só resolve depois que o PostgreSQL confirma o INSERT inteiro.
 * Nunca compartilhar uma decisão, repetir um commit incerto ou deslocar a janela de autoridade.
 */
export class DecisionAuditWriter {
  private readonly pending = new Map<string, Pending>()
  private readonly writing = new Map<string, { count: number; since: number }>()
  private rows = 0
  private writes = 0
  private slow = 0
  private peak = 0
  private courseReads = 0
  private courseInserts = 0
  private libraryReads = 0
  private slowLibraryReads = 0
  private peakLibraryRead = 0
  private mapReads = 0
  private mapInserts = 0
  private slowMapReads = 0
  private peakMapRead = 0

  constructor(
    private readonly insert: (rows: Row[]) => Promise<void>,
    private readonly logger?: Logger,
    private readonly reportIntervalMs = 60_000,
  ) {}

  append(row: Row, dispatch?: 'map_read'): Promise<void> {
    const map =
      dispatch === 'map_read' && row.resource.kind === 'activity_library' && row.action === 'read'
    const key = `${map ? 'map' : 'page'}:${row.actorUserId}:${row.profileId}`
    // A primeira leitura vai direto para o banco. Se o mesmo perfil abrir
    // outras enquanto o INSERT está em voo, juntá-las apenas até ele sair,
    // até o teto do lote ou até o limite curto. Uma listagem segue independente.
    const writing = this.writing.get(key)
    if (map && !writing) return this.write(key, [row], true)
    let batch = this.pending.get(key)
    if (!batch) {
      // Uma rajada pode ocupar o pool inteiro antes do limiar de 25 ms.
      // Depois de dois envios em voo, concentrar os próximos desde já.
      const elapsed = writing ? performance.now() - writing.since : 0
      const busy = !!writing && (writing.count >= 2 || elapsed >= BUSY_MS)
      const backlog = writing && writing.count >= 3 && elapsed >= BACKLOG_MS
      // Com o banco ocupado, as decisões da página podem chegar em ondas.
      // Reusar a janela curta das bibliotecas e liberá-la se um INSERT terminar.
      const wait = backlog
        ? BACKLOG_WINDOW_MS
        : busy || (!map && (row.resource.kind === 'activity_library' || courseRead(row)))
          ? PAGE_WINDOW_MS
          : WINDOW_MS
      batch = {
        busy,
        // Sob fila persistente, aguardar a primeira confirmação, o teto ou o timer já armado.
        microtaskLimit: backlog ? BURST_LIMIT : busy ? BUSY_LIMIT : LIMIT,
        rows: [],
        done: Promise.withResolvers<void>(),
        timer: setTimeout(() => this.flush(key, map), wait),
      }
      this.pending.set(key, batch)
    }
    batch.rows.push(row)
    const pair = !batch.busy && (mapPair(batch.rows) || coursePair(batch.rows))
    // O primeiro par segue imediatamente. Com uma gravação em curso, aproveitar
    // os demais pares prontos neste turno, sem esperar a confirmação anterior.
    if (batch.rows.length === BURST_LIMIT || (pair && !writing)) this.flush(key, map)
    else if (pair || batch.rows.length === batch.microtaskLimit) {
      queueMicrotask(() => {
        if (this.pending.get(key) === batch) this.flush(key, map)
      })
    }
    return batch.done.promise
  }

  private async write(key: string, rows: Row[], map: boolean) {
    const active = this.writing.get(key) ?? { count: 0, since: performance.now() }
    active.count++
    this.writing.set(key, active)
    try {
      await this.persist(rows, map)
    } finally {
      active.count--
      if (!active.count) this.writing.delete(key)
      else active.since = performance.now()
      // Cada lote é independente. Mesmo um erro libera o próximo, sem reenvio.
      if (map || rows.length === BURST_LIMIT || this.pending.get(key)?.busy) this.flush(key, map)
    }
  }

  private flush(key: string, map: boolean) {
    const batch = this.pending.get(key)
    if (!batch) return
    this.pending.delete(key)
    clearTimeout(batch.timer)
    const write = this.write(key, batch.rows, map)
    void write.then(batch.done.resolve, batch.done.reject)
  }

  private async persist(rows: Row[], map = false) {
    const start = performance.now()
    await this.insert(rows)
    if (!this.logger) return
    // Somente medidas agregadas, sem ids, recursos ou dados de contas.
    const end = performance.now()
    const elapsed = end - start
    if (map) {
      this.mapInserts++
      this.mapReads += rows.length
      if (elapsed >= 500) this.slowMapReads += rows.length
      this.peakMapRead = Math.max(this.peakMapRead, elapsed)
    }
    this.rows += rows.length
    this.writes++
    if (elapsed >= 500) this.slow++
    this.peak = Math.max(this.peak, elapsed)
    const reads = rows.filter(courseRead).length
    if (reads) {
      this.courseReads += reads
      this.courseInserts++
    }
    // Distinguir o custo da leitura de bibliotecas dos demais INSERTs do serviço.
    // Se o lote esperar pelo disco, a espera é a mesma para todas as suas decisões.
    for (const row of rows) {
      if (row.resource.kind !== 'activity_library' || row.action !== 'read') continue
      this.libraryReads++
      if (elapsed >= 500) this.slowLibraryReads++
      this.peakLibraryRead = Math.max(this.peakLibraryRead, elapsed)
    }
    // Publicar a janela mesmo que não haja outra decisão após a rajada.
    // Apenas um temporizador por janela com tráfego, sem consultar o banco.
    if (this.writes === 1) setTimeout(() => this.report(), this.reportIntervalMs).unref()
  }

  private report() {
    const summary = {
      decisions: this.rows,
      inserts: this.writes,
      slowInserts: this.slow,
      peakMs: Math.round(this.peak),
      courseReads: this.courseReads,
      courseInserts: this.courseInserts,
      libraryReads: this.libraryReads,
      slowLibraryReads: this.slowLibraryReads,
      peakLibraryReadMs: Math.round(this.peakLibraryRead),
      mapReads: this.mapReads,
      mapInserts: this.mapInserts,
      slowMapReads: this.slowMapReads,
      peakMapReadMs: Math.round(this.peakMapRead),
    }
    this.rows = this.writes = this.slow = this.peak = 0
    this.courseReads = this.courseInserts = 0
    this.libraryReads = this.slowLibraryReads = this.peakLibraryRead = 0
    this.mapInserts = this.mapReads = this.slowMapReads = this.peakMapRead = 0
    this.logger?.info('access.audit.writes', summary)
  }
}
