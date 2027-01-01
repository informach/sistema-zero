import { documentoSonora } from '@sistemazero/core/activity-games/sonora'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import {
  creationSourceFromServer,
  creationsCloudFor,
  type ServerCreationSource,
} from '../../lib/canonical-creations-cloud'
import {
  CLOUD_MESSAGES,
  type CloudCreationSummary,
  type CloudDownload,
  type CreationsCloud,
  messageForError,
} from '../../lib/creations-cloud'
import {
  createStudioGameMarks,
  creationNameSaved,
  SONORA_SONG_MARKS_API,
} from '../../lib/studio-game-marks'
import { capaEmDados } from './capa'
import {
  chaveSonora,
  faixasAte,
  type Galeria,
  lerGaleria,
  type Musica,
  mudouEm,
  sonsDoPerfil,
  validarGaleria,
} from './galeria'

/** `aqui`: ainda não subiu, e tentar de novo adianta. `soAqui`: a conta não guarda músicas. */
export type EstadoSonora = 'guardado' | 'guardando' | 'aqui' | 'soAqui'
type Faixa = AgeBand
export type Conta = { viewerId: string; audience: 'kids' | 'adult'; source?: ServerCreationSource }
const perfilDaConta = ({ audience, viewerId }: Conta) =>
  audience === 'adult' ? `adult:${viewerId}` : viewerId
export const chaveDaConta = (conta: Conta, faixa: Faixa) => chaveSonora(perfilDaConta(conta), faixa)
const tipoNaConta = (faixa: Faixa) => `sonora-${faixa}`
type Alteracao = (db: Galeria, copia?: { original: string; nova: string }) => void

function documento(db: Galeria, p: Musica) {
  return JSON.stringify({ v: 1, musica: p, versoes: db.versoes[p.id] ?? [] })
}
function marcar(
  db: Galeria,
  id: string,
  revisao: number,
  pendente: boolean,
  em = db.nuvem?.[id]?.em,
) {
  db.nuvem = { ...db.nuvem, [id]: { revisao, pendente, ...(em ? { em } : {}) } }
}
function pendente(db: Galeria, p: Musica) {
  const m = db.nuvem?.[p.id]
  return !m?.revisao || m.pendente !== false
}
const nomeDeCopia = (nome: string) =>
  `${nome.slice(0, 112).replace(/[\uD800-\uDBFF]$/, '')} (cópia)`
function copia(db: Galeria, p: Musica, nome?: string) {
  const id = crypto.randomUUID()
  const renomear = (m: Musica) => ({ ...m, id, nome: nome ?? nomeDeCopia(m.nome) })
  db.versoes[id] = (db.versoes[p.id] ?? []).map((v) => ({ ...v, p: renomear(v.p) }))
  return renomear(p)
}

/** Uma revisão por música, incluindo o laboratório de efeitos e todas as versões.
 * A marca e o conteúdo ficam na mesma gravação local. Se o navegador fechar
 * antes do commit, a próxima abertura encontra o trabalho ainda pendente.
 */
export class ContaSonora {
  private readonly chave: string
  /** As chaves das faixas por onde a criança já passou, neste aparelho. */
  private readonly deAntes: readonly (readonly [chave: string, faixa: Faixa])[]
  private readonly tipos: ReadonlySet<string>
  private fechada = false
  private lendo: Promise<boolean> | undefined
  private falha = false
  /** A conta recusou já na leitura: ela não guarda músicas. */
  private recusada = false
  private readonly enviando = new Set<string>()
  private readonly cancelar: () => void
  constructor(
    readonly faixa: Faixa,
    conta: Conta,
    private readonly mudou: Alteracao,
    private readonly estado: (e: EstadoSonora) => void,
    private readonly ativo: () => string | undefined,
    private readonly cloud: CreationsCloud = creationsCloudFor(
      creationSourceFromServer(conta.source),
      {
        tool: 'sonora',
        viewerId: conta.viewerId,
        audience: conta.audience,
        idleMs: 800,
        maxFormatVersion: 1,
      },
    ),
  ) {
    this.chave = chaveDaConta(conta, faixa)
    const faixas = faixasAte(faixa)
    this.tipos = new Set(faixas.map(tipoNaConta))
    this.deAntes = faixas
      .filter((antes) => antes !== faixa)
      .map((antes) => [chaveDaConta(conta, antes), antes] as const)
    this.cancelar = cloud.subscribe(() => this.indicar())
  }
  ler() {
    return lerGaleria(this.chave, this.faixa)
  }
  private escrever(db: Galeria, chave = this.chave) {
    localStorage.setItem(
      chave,
      JSON.stringify({ lista: db.lista, versoes: db.versoes, nuvem: db.nuvem }),
    )
  }
  /**
   * A criança mudou de faixa: o que ainda não subiu na faixa de antes vem para esta galeria. O que já
   * está na conta chega por ela, na leitura.
   */
  private herdar() {
    for (const [chave, faixa] of this.deAntes) {
      try {
        const antes = lerGaleria(chave, faixa)
        const vem = antes?.lista.filter((m) => pendente(antes, m)) ?? []
        if (!antes || !vem.length) continue
        const db = this.ler() ?? { lista: [], versoes: {} }
        for (const m of vem) {
          if (!db.lista.some(({ id }) => id === m.id)) {
            db.lista.push(m)
            db.versoes[m.id] = antes.versoes[m.id] ?? []
            marcar(db, m.id, antes.nuvem?.[m.id]?.revisao ?? 0, true, mudouEm(antes, m.id))
          }
          antes.lista = antes.lista.filter(({ id }) => id !== m.id)
          delete antes.versoes[m.id]
          delete antes.nuvem?.[m.id]
        }
        // Primeiro a galeria nova: se faltar espaço, a de antes continua inteira.
        this.escrever(db)
        this.escrever(antes, chave)
        this.mudou(db)
      } catch {
        // Uma galeria antiga que não abre fica como está.
      }
    }
  }
  private indicar() {
    if (this.fechada) return
    try {
      const s = this.cloud.getState()
      if (this.recusada || s.deviceOnly || s.lastError === CLOUD_MESSAGES.forbidden)
        return this.estado('soAqui')
      if (this.falha || s.migrating || ['offline', 'unsupported', 'error'].includes(s.status))
        return this.estado('aqui')
      if (s.pending || this.lendo) return this.estado('guardando')
      const db = this.ler()
      this.estado(db && !db.lista.some((p) => pendente(db, p)) ? 'guardado' : 'aqui')
    } catch {
      this.estado('aqui')
    }
  }
  /** Uma aba só pode salvar a música que editou. Conservar as demais do disco,
   * inclusive uma edição concorrente da mesma música em outra aba. */
  guardar(base: Galeria, anterior: Galeria | null) {
    const p = base.lista[0]
    if (!p || this.fechada) throw Error('Galeria indisponível.')
    const banco = this.ler() ?? { lista: [], versoes: {} }
    const antes = anterior?.lista.find((m) => m.id === p.id)
    const disco = banco.lista.find((m) => m.id === p.id)
    if (antes && anterior && documento(anterior, antes) === documento(base, p)) return
    let nova = p
    if (
      disco &&
      (!antes || !anterior || documento(anterior, antes) !== documento(banco, disco)) &&
      documento(base, p) !== documento(banco, disco)
    ) {
      nova = copia(banco, disco)
      banco.lista.unshift(nova)
    }
    banco.lista = [p, ...banco.lista.filter((m) => m.id !== p.id)]
    banco.versoes[p.id] = base.versoes[p.id] ?? []
    marcar(banco, p.id, banco.nuvem?.[p.id]?.revisao ?? 0, true, Date.now())
    this.escrever(banco)
    if (nova !== p) {
      this.mudou(banco, { original: nova.id, nova: p.id })
      this.enviar(nova.id)
    }
    this.enviar(p.id)
  }
  private enviar(id: string) {
    if (this.fechada) return
    this.enviando.add(id)
    let enviado = ''
    this.cloud.enqueueUpload(
      id,
      async () => {
        const db = this.ler()
        const p = db?.lista.find((m) => m.id === id)
        if (!db || !p || !pendente(db, p)) {
          this.enviando.delete(id)
          return null
        }
        enviado = documento(db, p)
        return {
          json: enviado,
          meta: {
            itemId: id,
            name: p.nome,
            kind: tipoNaConta(p.band),
            formatVersion: 1,
            updatedAt: mudouEm(db, id) || Date.now(),
            thumb: capaEmDados(p),
            baseRevision: db.nuvem?.[id]?.revisao ?? 0,
          },
        }
      },
      ({ revision }) => {
        this.enviando.delete(id)
        const db = this.ler()
        const p = db?.lista.find((m) => m.id === id)
        if (!p || !db || (db.nuvem?.[id]?.revisao ?? 0) >= revision) return
        const mudou = documento(db, p) !== enviado
        marcar(db, id, revision, mudou)
        this.escrever(db)
        if (mudou) this.enviar(id)
        this.indicar()
      },
      async () => {
        this.enviando.delete(id)
        await this.baixar(id)
      },
    )
    this.indicar()
  }
  /** Muda a galeria guardada, avisa a tela e manda para a conta o que mudou. */
  private mudar(fazer: (db: Galeria) => string) {
    const db = this.ler() ?? { lista: [], versoes: {} }
    const id = fazer(db)
    this.escrever(db)
    this.mudou(db)
    this.enviar(id)
    return id
  }
  private achar(db: Galeria, id: string) {
    const p = db.lista.find((m) => m.id === id)
    if (!p || this.fechada) throw Error('Música indisponível.')
    return p
  }
  /** Nunca substituir uma edição em andamento ou uma base ainda não sincronizada. */
  renomearPelaFamilia(id: string, nome: string) {
    if (this.fechada || this.falha || this.lendo || this.ativo() === id) return false
    this.renomear(id, nome)
    return true
  }
  async nomeConfirmado(id: string, nome: string) {
    if (this.fechada) return false
    return creationNameSaved(this.cloud, id, nome)
  }
  renomear(id: string, nome: string) {
    this.mudar((db) => {
      this.achar(db, id).nome = nome
      marcar(db, id, db.nuvem?.[id]?.revisao ?? 0, true, Date.now())
      return id
    })
  }
  /** A cópia leva as versões guardadas. Devolve o id dela. */
  copiar(id: string, nome?: string) {
    return this.mudar((db) => {
      const nova = copia(db, this.achar(db, id), nome)
      db.lista.push(nova)
      marcar(db, nova.id, 0, true, Date.now())
      return nova.id
    })
  }
  private esquecer(id: string) {
    const db = this.ler()
    if (!db) return
    db.lista = db.lista.filter((m) => m.id !== id)
    delete db.versoes[id]
    delete db.nuvem?.[id]
    this.escrever(db)
    this.mudou(db)
  }
  /** A conta apagou a música que ainda mudava aqui: ela segue com outro id, e nada se perde. */
  private recomecar(id: string) {
    const db = this.ler()
    const pos = db?.lista.findIndex((m) => m.id === id) ?? -1
    const p = db?.lista[pos]
    if (!db || !p) return false
    const nova = copia(db, p, p.nome)
    db.lista[pos] = nova
    delete db.versoes[id]
    delete db.nuvem?.[id]
    marcar(db, nova.id, 0, true, Date.now())
    this.escrever(db)
    this.mudou(db, { original: id, nova: nova.id })
    this.enviar(nova.id)
    return true
  }
  /**
   * Apaga de vez, aqui e na conta. Lança quando a conta não confirma, e a música continua: apagar só
   * neste aparelho faria a música voltar na próxima leitura.
   */
  async apagar(id: string) {
    const soAqui = this.cloud.getState().deviceOnly || !this.cloud.supported
    if (!soAqui && this.enviando.has(id)) await this.cloud.confirm(id, { timeoutMs: 8000 })
    const revisao = this.ler()?.nuvem?.[id]?.revisao ?? 0
    if (revisao) await this.cloud.remove(id, revisao)
    this.esquecer(id)
  }
  private async baixar(id: string, anterior?: Promise<void>) {
    // A rede pode adiantar a próxima música. Mesmo se ela falhar antes,
    // a aplicação no disco respeita a ordem da conta e relê as edições locais.
    let item: CloudDownload | null
    try {
      item = await this.cloud.download(id)
    } finally {
      if (anterior) await anterior
    }
    if (this.fechada) return
    if (!item && this.recomecar(id)) return
    if (!item || !this.tipos.has(item.summary.kind) || item.summary.itemId !== id)
      throw Error('Música indisponível.')
    const raw = JSON.parse(item.json)
    if (
      !documentoSonora.safeParse(raw).success ||
      raw.musica.id !== id ||
      tipoNaConta(raw.musica.band) !== item.summary.kind ||
      raw.musica.nome.trim() !== item.summary.name ||
      (item.summary.formatVersion ?? 1) !== 1
    )
      throw Error('Versão desconhecida.')
    const { musica, versoes } = raw
    const entrada = validarGaleria({ lista: [musica], versoes: { [id]: versoes } }, this.faixa)
    const db = this.ler() ?? { lista: [], versoes: {} }
    if ((db.nuvem?.[id]?.revisao ?? 0) >= item.summary.revision) return
    const pos = db.lista.findIndex((p) => p.id === id)
    const local = db.lista[pos]
    let duplicada: Musica | undefined
    if (local && documento(db, local) !== documento(entrada, musica)) {
      if (pendente(db, local)) {
        // A original continua intacta na conta. O trabalho divergente ganha
        // id próprio e leva também as versões que estavam neste dispositivo.
        duplicada = copia(db, local)
        db.lista[pos] = duplicada
      } else if (this.ativo() === id) {
        // Não substituir o trabalho aberto nem afirmar que ele é a última revisão.
        this.falha = true
        return
      }
    }
    if (local && !duplicada) db.lista[pos] = musica
    else db.lista.push(musica)
    db.versoes[id] = versoes
    marcar(db, id, item.summary.revision, false, item.summary.itemUpdatedAt)
    this.escrever(db)
    this.mudou(db, duplicada ? { original: id, nova: duplicada.id } : undefined)
    if (duplicada) this.enviar(duplicada.id)
  }
  atualizar(background = false) {
    if (this.lendo) return this.lendo
    this.falha = false
    this.recusada = false
    if (!background) this.estado('guardando')
    this.lendo = this.conciliar()
      .then(() => !this.falha && !this.fechada)
      .catch((erro) => {
        this.falha = true
        this.recusada = messageForError(erro) === CLOUD_MESSAGES.forbidden
        return false
      })
      .finally(() => {
        this.lendo = undefined
        this.indicar()
      })
    return this.lendo
  }
  private emFila(id: string) {
    const status = this.cloud.getItemState(id).status
    return status === 'saving' || status === 'offline'
  }
  private async conciliar() {
    this.herdar()
    const itens = await this.cloud.list({ pageTimeoutMs: 4000 })
    if (this.fechada) return
    const banco = this.ler()
    const pendencias = new Set(banco?.lista.filter((m) => pendente(banco, m)).map((m) => m.id))
    if (banco) this.completar(banco, itens, pendencias)
    let anterior: Promise<void> | undefined
    for (const item of itens) {
      if (this.fechada) return
      const id = item.itemId
      if (item.deletedAt) {
        if (anterior) await anterior
        anterior = undefined
        if (this.fechada) return
        // Apagada em outro aparelho. A que mudou aqui depois disso continua, como música nova.
        if (!banco?.nuvem?.[id] || this.emFila(id)) continue
        if (pendencias.delete(id)) this.recomecar(id)
        else if (this.ativo() !== id) this.esquecer(id)
        continue
      }
      if (!this.tipos.has(item.kind)) continue
      if ((banco?.nuvem?.[id]?.revisao ?? 0) >= item.revision) continue
      pendencias.delete(id)
      if (this.emFila(id)) continue
      const proxima = this.baixar(id, anterior).catch(() => {
        this.falha = true
      })
      // No máximo duas transferências, independentemente do tamanho da galeria.
      if (anterior) await anterior
      anterior = proxima
    }
    if (anterior) await anterior
    for (const id of pendencias) {
      if (!this.emFila(id)) this.enviar(id)
    }
  }
  /** As músicas guardadas antes das capas ganham a delas, e a hora em que mudaram vem da conta. */
  private completar(
    banco: Galeria,
    itens: readonly CloudCreationSummary[],
    pendencias: Set<string>,
  ) {
    let mudou = false
    for (const { itemId: id, kind, deletedAt, revision, itemUpdatedAt, thumb } of itens) {
      const marca = banco.nuvem?.[id]
      if (!this.tipos.has(kind) || deletedAt || marca?.revisao !== revision || pendencias.has(id))
        continue
      if (marca.em && thumb) continue
      marcar(banco, id, revision, !thumb, marca.em ?? itemUpdatedAt)
      if (!thumb) pendencias.add(id)
      mudou = true
    }
    if (!mudou) return
    this.escrever(banco)
    this.mudou(banco)
  }
  async concluir() {
    // Uma recusa por base vencida termina o envio antes de baixar a outra revisão.
    // Esperar também essa decisão e depois escoar as cópias geradas.
    await Promise.allSettled(
      [...this.enviando].map((id) => this.cloud.confirm(id, { timeoutMs: 8000 })),
    )
    await this.cloud.flush({ timeoutMs: 8000 })
  }
  fechar() {
    if (this.fechada) return
    this.fechada = true
    this.cancelar()
    if (!this.enviando.size && !this.cloud.getState().pending) {
      this.cloud.dispose()
      return
    }
    void this.concluir()
      .catch(() => {})
      .finally(() => this.cloud.dispose())
  }
}

/** As marcas das músicas que a criança tirou da galeria. O adulto não tem: ele apaga de vez. */
export const marcasDasMusicas = ({ audience, viewerId }: Conta) =>
  audience === 'kids'
    ? createStudioGameMarks({ viewerId, basePath: SONORA_SONG_MARKS_API })
    : undefined

/** Os ids das músicas tiradas, para o Estúdio não as oferecer. Falha = nada escondido. */
async function musicasTiradas(conta: Conta): Promise<ReadonlySet<string>> {
  try {
    const marcas = await marcasDasMusicas(conta)?.list()
    return new Set(marcas?.removed.map((marca) => marca.itemId))
  } catch {
    return new Set()
  }
}

// O Estúdio pode abrir antes do Sonora em um aparelho novo. Uma falha na
// consulta não significa que o perfil ainda não criou músicas.
export async function listarParaEstudio(faixa: Faixa, conta: Conta, signal?: AbortSignal) {
  const sync = new ContaSonora(
    faixa,
    conta,
    () => {},
    () => {},
    () => undefined,
  )
  const encerrar = () => sync.fechar()
  signal?.addEventListener('abort', encerrar, { once: true })
  try {
    signal?.throwIfAborted()
    const [completa, tiradas] = await Promise.all([sync.atualizar(), musicasTiradas(conta)])
    signal?.throwIfAborted()
    const itens = sonsDoPerfil(perfilDaConta(conta), faixa, tiradas)
    if (!completa && !itens.length) throw Error('Galeria indisponível.')
    return { itens, completa }
  } finally {
    signal?.removeEventListener('abort', encerrar)
    encerrar()
  }
}
