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
) {
  const manifesto = typeof ARQUIPELAGO_ARTE === 'undefined' ? null : ARQUIPELAGO_ARTE
  const pacotes: Pacote[] = manifesto
    ? [...manifesto.pacotes]
    : [{ setor: 'comum', arquivo: arquivoLocal }]
  const ordem = ['comum', ilha ? 'bosque' : 'faisca', ilha ? 'faisca' : 'bosque']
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
  async function buscar(p: Pacote) {
    const t = performance.now()
    const r = await fetch(new URL(p.arquivo, import.meta.url), {
      signal,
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
  // No máximo dois pacotes em trânsito. Enquanto a ilha atual é preparada,
  // buscar a vizinha. A ativação espera todos os apoios e colisores.
  try {
    let proximo = buscar(pacotes[0]!)
    for (let i = 0; i < pacotes.length; i++) {
      const { dados, rede } = await proximo
      signal.throwIfAborted()
      if (i + 1 < pacotes.length) {
        proximo = buscar(pacotes[i + 1]!)
        void proximo.catch(() => {})
      }
      const t = performance.now()
      const instalar = (m: Malha) => {
        if (!signal.aborted && !Object.hasOwn(destino, m.id)) destino[m.id] = montarGeometrias(m)
      }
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
      tempos.push({
        arquivo: pacotes[i]!.arquivo,
        integridade: pacotes[i]!.integridade,
        setor: pacotes[i]!.setor,
        rede,
        preparacao: performance.now() - t,
        worker: !!worker,
      })
    }
    return { tempos, total: performance.now() - inicio }
  } finally {
    worker?.terminate()
  }
}
