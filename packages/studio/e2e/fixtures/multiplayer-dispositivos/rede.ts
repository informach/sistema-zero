import type { BrowserContext, WebSocketRoute } from '@playwright/test'

/**
 * MP-57: a rede de um aparelho emulada no próprio contexto do navegador, igual nos três motores
 * (Chromium, Firefox e WebKit). O socket da sala passa pelo `routeWebSocket` do Playwright e as
 * requisições HTTP pelo `route`; cada direção do socket é um enlace com atraso, variação, perda e
 * banda.
 *
 * - **Perda:** o socket da sala é TCP, que não perde mensagem: o pacote perdido volta pela
 *   retransmissão, e ele e os de trás esperam (bloqueio de cabeça de fila). A perda é modelada
 *   assim, sem jogar mensagem fora.
 * - **Ordem:** o TCP entrega em ordem; a variação nunca troca duas mensagens de lugar.
 * - **Banda:** cada direção transmite uma mensagem por vez, no ritmo da banda.
 * - **Queda:** `cair()` fecha o socket como uma rede que sumiu (a página recebe 1006, sem fechamento
 *   combinado; o servidor recebe o fechamento sem o código de saída consentida, como na queda) e
 *   deixa o aparelho sem rede (o `setOffline` do contexto e nenhum socket novo) até `voltar()`.
 * - **Piscada:** `piscar(ms)` segura as duas direções sem fechar nada (o Wi-Fi que some por uns
 *   segundos e volta: o TCP sobrevive e entrega tudo de uma vez).
 *
 * Fica de fora o que a página não alcança: a banda das respostas HTTP (só o atraso de ida e volta é
 * emulado nelas) e a queda silenciosa longa, em que o servidor só percebe pelo ping (o navegador
 * responde o ping da borda sozinho, fora do alcance da rota).
 */
export interface PerfilDeRede {
  readonly nome: string
  /** Atraso de ida de cada mensagem, em ms (a ida e volta é o dobro). */
  readonly atrasoMs: number
  /** Variação somada ao atraso de cada mensagem (de 0 até este valor). */
  readonly variacaoMs: number
  /** Chance de um pacote se perder e esperar a retransmissão. */
  readonly perda: number
  /** A espera da retransmissão (o RTO mínimo do TCP é 200 ms, mais a ida e volta). */
  readonly retransmissaoMs: number
  /** A banda de cada direção, em bits por segundo. */
  readonly bandaBps: number
}

/** Wi-Fi de casa boa: 20 ms de ida e volta, sem perda. */
export const REDE_BOA: PerfilDeRede = {
  nome: 'Wi-Fi boa (20 ms de ida e volta, sem perda, 30 Mbit/s)',
  atrasoMs: 10,
  variacaoMs: 5,
  perda: 0,
  retransmissaoMs: 0,
  bandaBps: 30_000_000,
}

/** Rede móvel fraca: 300 ms de ida e volta, variação de até 160 ms, 3% de perda, 1 Mbit/s. */
export const REDE_RUIM: PerfilDeRede = {
  nome: 'móvel fraca (300 ms de ida e volta, variação até 160 ms, 3% de perda, 1 Mbit/s)',
  atrasoMs: 150,
  variacaoMs: 80,
  perda: 0.03,
  retransmissaoMs: 450,
  bandaBps: 1_000_000,
}

/** Sorteio com semente (mulberry32): a mesma semente dá a mesma rede em toda execução. */
export function sorteioCom(semente: number): () => number {
  let estado = semente >>> 0
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0
    let t = estado
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  }
}

type Mensagem = string | Buffer
type Item = { readonly chegada: number } & (
  | { readonly tipo: 'dado'; readonly dado: Mensagem }
  | { readonly tipo: 'fim'; readonly fim: () => void }
)

/** O que passou por um enlace: mensagens, bytes e o maior atraso visto. */
export interface ContagemDoEnlace {
  mensagens: number
  bytes: number
  retransmissoes: number
  maiorAtrasoMs: number
}

/** Uma direção do socket: atraso, variação, perda e banda, sempre em ordem. */
export class Enlace {
  readonly contagem: ContagemDoEnlace = {
    mensagens: 0,
    bytes: 0,
    retransmissoes: 0,
    maiorAtrasoMs: 0,
  }
  #fila: Item[] = []
  #ultimaSaida = 0
  #ultimaChegada = 0
  #seguraAte = 0
  #timer: ReturnType<typeof setTimeout> | null = null
  #parado = false

  constructor(
    private readonly perfil: PerfilDeRede,
    private readonly sorteio: () => number,
    private readonly entregar: (dado: Mensagem) => void,
    private readonly agora: () => number = () => performance.now(),
  ) {}

  enviar(dado: Mensagem) {
    if (this.#parado) return
    const tamanho = typeof dado === 'string' ? Buffer.byteLength(dado) : dado.byteLength
    const chegada = this.#chegada(tamanho)
    this.contagem.mensagens++
    this.contagem.bytes += tamanho
    this.#fila.push({ tipo: 'dado', dado, chegada })
    this.#agendar()
  }

  /** O fechamento vai depois do que já estava a caminho (como o FIN do TCP). */
  fechar(fim: () => void) {
    if (this.#parado) return
    this.#fila.push({ tipo: 'fim', fim, chegada: this.#chegada(0) })
    this.#agendar()
  }

  /** A queda: o que estava a caminho some e nada mais passa. */
  parar() {
    this.#parado = true
    this.#fila = []
    if (this.#timer) clearTimeout(this.#timer)
    this.#timer = null
  }

  /** A piscada: nada chega até `ms` a partir de agora; depois chega tudo, na ordem. */
  segurar(ms: number) {
    this.#seguraAte = Math.max(this.#seguraAte, this.agora() + ms)
    this.#ultimaChegada = Math.max(this.#ultimaChegada, this.#seguraAte)
    this.#fila = this.#fila.map((item) =>
      item.chegada < this.#seguraAte ? { ...item, chegada: this.#seguraAte } : item,
    )
    if (this.#timer) clearTimeout(this.#timer)
    this.#timer = null
    this.#agendar()
  }

  #chegada(tamanho: number): number {
    const agora = this.agora()
    const transmissao = (tamanho * 8 * 1000) / this.perfil.bandaBps
    const saida = Math.max(agora, this.#ultimaSaida) + transmissao
    this.#ultimaSaida = saida
    let atraso = this.perfil.atrasoMs + this.sorteio() * this.perfil.variacaoMs
    if (this.perfil.perda > 0 && this.sorteio() < this.perfil.perda) {
      atraso += this.perfil.retransmissaoMs
      this.contagem.retransmissoes++
    }
    const chegada = Math.max(saida + atraso, this.#ultimaChegada, this.#seguraAte)
    this.#ultimaChegada = chegada
    this.contagem.maiorAtrasoMs = Math.max(this.contagem.maiorAtrasoMs, Math.round(chegada - agora))
    return chegada
  }

  #agendar() {
    if (this.#timer || this.#parado) return
    const primeiro = this.#fila[0]
    if (!primeiro) return
    this.#timer = setTimeout(
      () => {
        this.#timer = null
        const agora = this.agora()
        while (!this.#parado) {
          const item = this.#fila[0]
          if (!item || item.chegada > agora + 1) break
          this.#fila.shift()
          if (item.tipo === 'dado') this.entregar(item.dado)
          else item.fim()
        }
        this.#agendar()
      },
      Math.max(0, primeiro.chegada - this.agora()),
    )
  }
}

interface Conexao {
  readonly pagina: WebSocketRoute
  readonly servidor: WebSocketRoute
  readonly subida: Enlace
  readonly descida: Enlace
  morta: boolean
}

/** Um fechamento do socket da sala: quem fechou, o código e quando (ms desde a rede ligada). */
export interface Fechamento {
  readonly lado: 'pagina' | 'servidor' | 'queda'
  readonly code: number | undefined
  readonly reason: string | undefined
  readonly ms: number
}

export interface RedeEmulada {
  readonly perfil: PerfilDeRede
  /** A rede some: o socket da sala cai e nada novo passa até `voltar()`. */
  cair(): Promise<void>
  voltar(): Promise<void>
  /** Segura as duas direções por `ms`, sem fechar o socket. */
  piscar(ms: number): void
  /** Sockets da sala abertos por este aparelho (cada volta abre um novo). */
  readonly sockets: () => number
  /** Cada fechamento do socket da sala, para o diagnóstico. */
  readonly fechamentos: () => readonly Fechamento[]
  readonly contagem: () => { subida: ContagemDoEnlace; descida: ContagemDoEnlace }
}

const espera = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

function somar(total: ContagemDoEnlace, parte: ContagemDoEnlace) {
  total.mensagens += parte.mensagens
  total.bytes += parte.bytes
  total.retransmissoes += parte.retransmissoes
  total.maiorAtrasoMs = Math.max(total.maiorAtrasoMs, parte.maiorAtrasoMs)
}

/** Liga a rede emulada num contexto novo (antes da primeira página). */
export async function emularRede(
  contexto: BrowserContext,
  perfil: PerfilDeRede,
  semente: number,
): Promise<RedeEmulada> {
  const sorteio = sorteioCom(semente)
  const conexoes = new Set<Conexao>()
  const encerradas = {
    subida: { mensagens: 0, bytes: 0, retransmissoes: 0, maiorAtrasoMs: 0 },
    descida: { mensagens: 0, bytes: 0, retransmissoes: 0, maiorAtrasoMs: 0 },
  }
  let fora = false
  let sockets = 0
  const ligada = performance.now()
  const fechamentos: Fechamento[] = []
  const anotar = (lado: Fechamento['lado'], code: number | undefined, reason: string | undefined) =>
    fechamentos.push({ lado, code, reason, ms: Math.round(performance.now() - ligada) })

  function largar(conexao: Conexao) {
    if (!conexoes.delete(conexao)) return
    somar(encerradas.subida, conexao.subida.contagem)
    somar(encerradas.descida, conexao.descida.contagem)
  }

  await contexto.route('**/*', async (rota) => {
    if (fora) return rota.abort('internetdisconnected')
    let ms = 2 * perfil.atrasoMs + sorteio() * perfil.variacaoMs
    if (perfil.perda > 0 && sorteio() < perfil.perda) ms += perfil.retransmissaoMs
    await espera(ms)
    if (fora) return rota.abort('internetdisconnected')
    await rota.continue()
  })

  await contexto.routeWebSocket(
    () => true,
    (pagina) => {
      if (fora) {
        // Sem rede, o socket novo não abre (a página vê o fechamento anormal, sem `open`).
        pagina.close({ code: 1006, reason: '' })
        return
      }
      sockets++
      const servidor = pagina.connectToServer()
      const conexao: Conexao = {
        pagina,
        servidor,
        subida: new Enlace(perfil, sorteio, (dado) => servidor.send(dado)),
        descida: new Enlace(perfil, sorteio, (dado) => pagina.send(dado)),
        morta: false,
      }
      conexoes.add(conexao)
      pagina.onMessage((dado) => conexao.subida.enviar(dado))
      servidor.onMessage((dado) => conexao.descida.enviar(dado))
      pagina.onClose((code, reason) => {
        if (conexao.morta) return
        anotar('pagina', code, reason)
        conexao.morta = true
        conexao.descida.parar()
        conexao.subida.fechar(() => {
          largar(conexao)
          servidor.close({ code, reason })
        })
      })
      servidor.onClose((code, reason) => {
        if (conexao.morta) return
        anotar('servidor', code, reason)
        conexao.morta = true
        conexao.subida.parar()
        conexao.descida.fechar(() => {
          largar(conexao)
          pagina.close({ code, reason })
        })
      })
    },
  )

  return {
    perfil,
    async cair() {
      fora = true
      await contexto.setOffline(true)
      for (const conexao of [...conexoes]) {
        anotar('queda', 1006, '')
        conexao.morta = true
        conexao.subida.parar()
        conexao.descida.parar()
        largar(conexao)
        // A página: fechamento anormal (1006). O servidor: o socket some sem a saída
        // consentida (4000); o navegador só fecha um socket com 1000 ou 3000 a 4999.
        conexao.pagina.close({ code: 1006, reason: '' })
        conexao.servidor.close({ code: 1000, reason: '' })
      }
    },
    async voltar() {
      fora = false
      await contexto.setOffline(false)
    },
    piscar(ms) {
      for (const conexao of conexoes) {
        conexao.subida.segurar(ms)
        conexao.descida.segurar(ms)
      }
    },
    sockets: () => sockets,
    fechamentos: () => [...fechamentos],
    contagem() {
      const subida = { ...encerradas.subida }
      const descida = { ...encerradas.descida }
      for (const conexao of conexoes) {
        somar(subida, conexao.subida.contagem)
        somar(descida, conexao.descida.contagem)
      }
      return { subida, descida }
    },
  }
}
