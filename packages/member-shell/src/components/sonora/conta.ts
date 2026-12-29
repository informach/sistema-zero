import { documentoSonora } from '@sistemazero/core/activity-games/sonora'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import {
  creationSourceFromServer,
  creationsCloudFor,
  type ServerCreationSource,
} from '../../lib/canonical-creations-cloud'
import type { CreationsCloud } from '../../lib/creations-cloud'
import {
  chaveSonora,
  type Galeria,
  lerGaleria,
  type Musica,
  sonsDoPerfil,
  validarGaleria,
} from './galeria'

export type EstadoSonora = 'guardado' | 'guardando' | 'aqui'
type Faixa = AgeBand
export type Conta = { viewerId: string; audience: 'kids' | 'adult'; source?: ServerCreationSource }
type Alteracao = (db: Galeria, copia?: { original: string; nova: string }) => void

function documento(db: Galeria, p: Musica) {
  return JSON.stringify({ v: 1, musica: p, versoes: db.versoes[p.id] ?? [] })
}
function marcar(db: Galeria, id: string, revisao: number, pendente: boolean) {
  db.nuvem = { ...db.nuvem, [id]: { revisao, pendente } }
}
function pendente(db: Galeria, p: Musica) {
  const m = db.nuvem?.[p.id]
  return !m?.revisao || m.pendente !== false
}
function copia(db: Galeria, p: Musica) {
  const id = crypto.randomUUID()
  const renomear = (m: Musica) => ({
    ...m,
    id,
    nome: `${m.nome.slice(0, 112).replace(/[\uD800-\uDBFF]$/, '')} (cópia)`,
  })
  db.versoes[id] = (db.versoes[p.id] ?? []).map((v) => ({ ...v, p: renomear(v.p) }))
  return renomear(p)
}

/** Uma revisão por música, incluindo o laboratório de efeitos e todas as versões.
 * A marca e o conteúdo ficam na mesma gravação local. Se o navegador fechar
 * antes do commit, a próxima abertura encontra o trabalho ainda pendente.
 */
export class ContaSonora {
  private readonly chave: string
  private readonly tipo: string
  private fechada = false
  private lendo: Promise<boolean> | undefined
  private falha = false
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
    this.chave = chaveSonora(
      conta.audience === 'adult' ? `adult:${conta.viewerId}` : conta.viewerId,
      faixa,
    )
    this.tipo = `sonora-${faixa}`
    this.cancelar = cloud.subscribe(() => this.indicar())
  }
  ler() {
    return lerGaleria(this.chave, this.faixa)
  }
  private escrever(db: Galeria) {
    localStorage.setItem(
      this.chave,
      JSON.stringify({ lista: db.lista, versoes: db.versoes, nuvem: db.nuvem }),
    )
  }
  private indicar() {
    if (this.fechada) return
    try {
      const s = this.cloud.getState()
      if (
        this.falha ||
        s.deviceOnly ||
        s.migrating ||
        ['offline', 'unsupported', 'error'].includes(s.status)
      )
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
    marcar(banco, p.id, banco.nuvem?.[p.id]?.revisao ?? 0, true)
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
            kind: this.tipo,
            formatVersion: 1,
            updatedAt: Date.now(),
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
  private async baixar(id: string) {
    const item = await this.cloud.download(id)
    if (this.fechada) return
    if (!item || item.summary.kind !== this.tipo || item.summary.itemId !== id)
      throw Error('Música indisponível.')
    const raw = JSON.parse(item.json)
    if (
      !documentoSonora.safeParse(raw).success ||
      raw.musica.id !== id ||
      raw.musica.band !== this.faixa ||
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
    marcar(db, id, item.summary.revision, false)
    this.escrever(db)
    this.mudou(db, duplicada ? { original: id, nova: duplicada.id } : undefined)
    if (duplicada) this.enviar(duplicada.id)
  }
  atualizar() {
    if (this.lendo) return this.lendo
    this.falha = false
    this.estado('guardando')
    this.lendo = this.conciliar()
      .then(() => !this.falha && !this.fechada)
      .catch(() => {
        this.falha = true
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
    const itens = await this.cloud.list({ pageTimeoutMs: 4000 })
    if (this.fechada) return
    const banco = this.ler()
    const pendencias = new Set(banco?.lista.filter((m) => pendente(banco, m)).map((m) => m.id))
    for (const item of itens) {
      if (this.fechada) return
      if (item.kind !== this.tipo || item.deletedAt) continue
      const id = item.itemId
      if ((banco?.nuvem?.[id]?.revisao ?? 0) >= item.revision) continue
      pendencias.delete(id)
      if (this.emFila(id)) continue
      try {
        await this.baixar(id)
      } catch {
        this.falha = true
      }
    }
    for (const id of pendencias) {
      if (!this.emFila(id)) this.enviar(id)
    }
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
    const completa = await sync.atualizar()
    signal?.throwIfAborted()
    const perfil = conta.audience === 'adult' ? `adult:${conta.viewerId}` : conta.viewerId
    const itens = sonsDoPerfil(perfil, faixa)
    if (!completa && !itens.length) throw Error('Galeria indisponível.')
    return { itens, completa }
  } finally {
    signal?.removeEventListener('abort', encerrar)
    encerrar()
  }
}
