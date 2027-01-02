import { BufferAttribute, BufferGeometry } from 'three'
import { type Malha, preparar } from './decodificar'

import { type ManifestoDaAventura, type Pacote, pacotesDaIlha } from './manifesto'

import { Reentrada } from './reentrada'

const reentrada = new Reentrada()
declare const ARQUIPELAGO_ARTE: ManifestoDaAventura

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

export function noWorker(
  worker: Pick<Worker, 'onmessage' | 'onerror' | 'onmessageerror' | 'postMessage'>,
  dados: Record<string, string>,
  signal: AbortSignal,
  instalar: (m: Malha) => void,
) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted()
    let ativo = true
    const encerrar = (falha?: unknown) => {
      if (!ativo) return
      ativo = false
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
      if (!ativo) return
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
  temAvatar: () => boolean,
  reserva: (dados: string) => Promise<void>,
  vestir: Promise<void>,
) {
  const manifesto = ARQUIPELAGO_ARTE
  const pacotes = pacotesDaIlha(manifesto, ilha)
  signal.throwIfAborted()
  const inicio = performance.now()
  let worker: Worker | undefined
  const anterior = reentrada.consumir(pacotes)
  const lote = anterior ?? new Map<string, Malha[]>()
  if (!anterior && typeof Worker !== 'undefined') {
    try {
      // Separar da versão imutável entregue antes do isolamento do Worker.
      const url = new URL(manifesto.worker, import.meta.url)
      url.searchParams.set('coep', '1')
      worker = new Worker(url, { type: 'module' })
      // A rede pode recusar o módulo antes de chegar o primeiro pacote.
      // Até noWorker instalar seus tratadores, cair direto na leitura local.
      worker.onerror = () => {
        worker?.terminate()
        worker = undefined
      }
    } catch {
      /* Caminho local em navegadores restritos. */
    }
  }
  const tempos: (Pick<Pacote, 'arquivo' | 'integridade' | 'setor'> & {
    bytes: number
    modelos: number
    rede: number
    preparacao: number
    worker: boolean
    reutilizado?: boolean
  })[] = []
  const fila = new AbortController()
  const cancelar = () => fila.abort(signal.reason)
  if (signal.aborted) cancelar()
  else signal.addEventListener('abort', cancelar, { once: true })
  async function buscar(p: Pacote) {
    const t = performance.now()
    const r = await fetch(new URL(p.arquivo, import.meta.url), {
      signal: fila.signal,
      integrity: p.integridade,
    })
    if (!r.ok) throw Error('Modelos indisponíveis • ' + p.setor)
    const dados: Record<string, string> = await r.json()
    if (p.ids.length !== Object.keys(dados).length || p.ids.some((id) => !Object.hasOwn(dados, id)))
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
    if (!anterior) {
      agendar(0)
      agendar(1)
    }
    for (let i = 0; i < pacotes.length; i++) {
      const pacote = pacotes[i]!
      if (anterior && pacote.setor !== 'substituto') {
        const t = performance.now()
        for (const m of anterior.get(pacote.integridade)!) destino[m.id] = montarGeometrias(m)
        tempos.push({
          arquivo: pacote.arquivo,
          bytes: 0,
          modelos: pacote.ids.length,
          integridade: pacote.integridade,
          setor: pacote.setor,
          rede: 0,
          preparacao: performance.now() - t,
          worker: false,
          reutilizado: true,
        })
        continue
      }
      if (pacote.setor === 'substituto') {
        // Na reentrada a leitura termina antes de o avatar personalizado chegar.
        // Dar uma oportunidade curta sem bloquear o substituto em rede lenta.
        if (anterior && !temAvatar()) {
          let timer: ReturnType<typeof setTimeout> | undefined
          try {
            await Promise.race([
              vestir,
              new Promise<void>((resolve) => {
                timer = setTimeout(resolve, 200)
              }),
            ])
          } finally {
            clearTimeout(timer)
          }
          signal.throwIfAborted()
        }
        if (temAvatar()) continue
      }
      const { dados, rede } = await (pendentes.get(i) ?? buscar(pacote))
      pendentes.delete(i)
      signal.throwIfAborted()
      agendar(i + 2)
      const t = performance.now()
      const modelos: Malha[] = []
      const instalar = (m: Malha) => {
        if (!signal.aborted && !Object.hasOwn(destino, m.id)) {
          destino[m.id] = montarGeometrias(m)
          modelos.push(m)
        }
      }
      if (pacote.setor === 'substituto') {
        if (!dados.reserva) throw Error('Montagem do avatar indisponível')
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
        lote.set(pacote.integridade, modelos)
      }
      tempos.push({
        arquivo: pacote.arquivo,
        bytes: pacote.bytes,
        modelos: pacote.ids.length,
        integridade: pacote.integridade,
        setor: pacote.setor,
        rede,
        preparacao: performance.now() - t,
        worker: !!worker && !dados.reserva,
      })
    }
    signal.throwIfAborted()
    guardarNaSaida(signal, lote)
    return { tempos, total: performance.now() - inicio }
  } finally {
    signal.removeEventListener('abort', cancelar)
    fila.abort()
    worker?.terminate()
  }
}

// Fora do escopo de carga para não reter a sessão durante o jogo.
function guardarNaSaida(signal: AbortSignal, lote: Map<string, Malha[]>) {
  signal.addEventListener('abort', () => reentrada.guardar(lote), { once: true })
}
