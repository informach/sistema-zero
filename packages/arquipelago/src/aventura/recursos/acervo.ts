import { BufferAttribute, BufferGeometry } from 'three'
import { type Malha, preparar } from './decodificar'

interface Pacote {
  arquivo: string
  setor: string
  ids?: string[]
  integridade?: string
}
declare const ARQUIPELAGO_ARTE: { versao: number; pacotes: Pacote[]; worker: string }

export function montarGeometrias(m: Malha) {
  const cor = new BufferAttribute(m.rgb, 3),
    index = new BufferAttribute(m.indices, 1)
  const frames = m.quadros.map(({ pos, normal }) =>
    new BufferGeometry()
      .setAttribute('position', new BufferAttribute(pos, 3))
      .setAttribute('color', cor)
      .setAttribute('normal', new BufferAttribute(normal, 3))
      .setIndex(index),
  )
  return { d: m.d, frames }
}

function noWorker(
  worker: Worker,
  dados: Record<string, string>,
  signal: AbortSignal,
  instalar: (m: Malha) => void,
) {
  return new Promise<void>((resolve, reject) => {
    const encerrar = (falha?: unknown) => {
      signal.removeEventListener('abort', cancelar)
      worker.onmessage = worker.onerror = worker.onmessageerror = null
      clearTimeout(prazo)
      if (falha) reject(falha)
      else resolve()
    }
    const cancelar = () => encerrar(signal.reason)
    const prazo = setTimeout(() => encerrar(Error('Tempo excedido na leitura de modelos')), 30000)
    signal.addEventListener('abort', cancelar, { once: true })
    worker.onerror = worker.onmessageerror = () => encerrar(Error('Falha na preparação paralela'))
    worker.onmessage = ({ data }) => {
      if (data.fim) encerrar()
      else if (data.falhou) encerrar(Error('Pacote incompatível'))
      else
        try {
          instalar(data)
        } catch (e) {
          encerrar(e)
        }
    }
    try {
      worker.postMessage(dados)
    } catch (e) {
      encerrar(e)
    }
  })
}

export async function carregarAcervo(
  destino: Record<string, ReturnType<typeof montarGeometrias>>,
  signal: AbortSignal,
  ilha: number,
  arquivoLocal: string,
  temAvatar: () => boolean = () => false,
  reserva?: (dados: string) => Promise<void>,
) {
  const manifesto = typeof ARQUIPELAGO_ARTE === 'undefined' ? null : ARQUIPELAGO_ARTE
  const pacotes: Pacote[] = manifesto
    ? [...manifesto.pacotes]
    : [{ setor: 'comum', arquivo: arquivoLocal }]
  const ordem = ['comum', ilha ? 'bosque' : 'faisca', ilha ? 'faisca' : 'bosque', 'substituto']
  pacotes.sort((a, b) => ordem.indexOf(a.setor) - ordem.indexOf(b.setor))
  const inicio = performance.now()
  let worker: Worker | undefined
  if (manifesto && typeof Worker !== 'undefined') {
    try {
      worker = new Worker(new URL(manifesto.worker, import.meta.url), { type: 'module' })
    } catch {
      /* Caminho local em navegadores restritos. */
    }
  }
  const tempos = []
  const fila = new AbortController()
  const cancelar = () => fila.abort(signal.reason)
  if (signal.aborted) cancelar()
  else signal.addEventListener('abort', cancelar, { once: true })
  async function buscar(p: Pacote) {
    const t = performance.now()
    const r = await fetch(new URL(p.arquivo, import.meta.url), {
      signal: fila.signal,
      integrity: p.integridade ?? '',
    })
    if (!r.ok) throw Error('Modelos indisponíveis • ' + p.setor)
    const dados: Record<string, string> = await r.json()
    if (
      p.ids &&
      (p.ids.length !== Object.keys(dados).length || p.ids.some((id) => !Object.hasOwn(dados, id)))
    )
      throw Error('Pacote incompleto • ' + p.setor)
    return { dados, rede: performance.now() - t }
  }
  // Duas leituras no máximo. Depois de abrir o acervo comum, priorizar
  // a ilha do save. Não transferir o substituto se o avatar já estiver pronto.
  const pendentes = new Map<number, ReturnType<typeof buscar>>()
  function agendar(i: number) {
    const p = pacotes[i]
    if (!p || pendentes.has(i) || p.setor === 'substituto') return
    const leitura = buscar(p)
    pendentes.set(i, leitura)
    void leitura.catch(() => {})
  }
  try {
    signal.throwIfAborted()
    agendar(0)
    agendar(1)
    for (let i = 0; i < pacotes.length; i++) {
      const pacote = pacotes[i]!
      if (pacote.setor === 'substituto' && temAvatar()) continue
      const { dados, rede } = await (pendentes.get(i) ?? buscar(pacote))
      pendentes.delete(i)
      signal.throwIfAborted()
      agendar(i + 2)
      const t = performance.now()
      const instalar = (m: Malha) => {
        if (!signal.aborted && !Object.hasOwn(destino, m.id)) destino[m.id] = montarGeometrias(m)
      }
      if (pacote.setor === 'substituto' && dados.reserva) {
        if (!reserva) throw Error('Montagem do avatar indisponível')
        if (!temAvatar()) await reserva(dados.reserva)
        signal.throwIfAborted()
      } else {
        if (worker) {
          try {
            await noWorker(worker, dados, signal, instalar)
          } catch {
            worker.terminate()
            worker = undefined
            signal.throwIfAborted()
          }
        }
        if (!worker) await preparar(dados, 2, instalar, signal)
        if (Object.keys(dados).some((id) => !Object.hasOwn(destino, id)))
          throw Error('Modelo ausente')
      }
      tempos.push({
        arquivo: pacotes[i]!.arquivo,
        integridade: pacotes[i]!.integridade,
        setor: pacotes[i]!.setor,
        rede,
        preparacao: performance.now() - t,
        worker: !!worker && !dados.reserva,
      })
    }
    return { tempos, total: performance.now() - inicio }
  } finally {
    signal.removeEventListener('abort', cancelar)
    fila.abort()
    worker?.terminate()
  }
}
