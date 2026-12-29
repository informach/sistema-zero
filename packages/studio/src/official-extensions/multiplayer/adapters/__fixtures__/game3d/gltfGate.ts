/**
 * Portão do leitor de GLB para os testes do Bun (MP-36): segura o parse de um modelo até o teste
 * mandar, por janela, para provar modelos chegando em tempos diferentes em cada tela.
 *
 * Não toca no texto do runtime. Só o MÓDULO do leitor (`three/addons/loaders/GLTFLoader.js`, que
 * o runtime importa sob demanda) é trocado por uma subclasse do leitor real: o parse continua sendo
 * o do `three`, só que começa quando o portão da janela abre. A janela é reconhecida pelo nome do
 * nó do GLB (`moeda@janela-1`), porque o leitor não sabe de qual runtime veio o pedido.
 *
 * Só para o Bun (`bun:test`). No Chromium o atraso vem da rede (rota lenta por tela).
 */
import { mock } from 'bun:test'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { makeAnimatedGlb } from '../../../../__tests__/three3d/assetFixtures'

export interface ModelGate {
  /** Segura os modelos desta janela que começarem a ler (padrão: soltos). */
  hold(): void
  /** Solta os segurados e os próximos. */
  release(): void
  /** Quantos modelos desta janela esperam no portão. */
  held(): number
}

interface GateState {
  holding: boolean
  readonly queue: (() => void)[]
}

const gates = new Map<string, GateState>()
let nextTag = 1

/** A janela dona do GLB: o que vem depois de `@` no nome do primeiro nó. */
function tagOf(data: unknown): string | null {
  if (!(data instanceof ArrayBuffer) || data.byteLength < 20) return null
  const view = new DataView(data)
  if (view.getUint32(0, true) !== 0x46546c67) return null
  const length = view.getUint32(12, true)
  try {
    const json = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 20, length))) as {
      nodes?: { name?: string }[]
    }
    const name = json.nodes?.[0]?.name ?? ''
    const at = name.lastIndexOf('@')
    return at >= 0 ? name.slice(at + 1) : null
  } catch {
    return null
  }
}

class GatedGLTFLoader extends GLTFLoader {
  override parse(...args: Parameters<GLTFLoader['parse']>) {
    const run = () => super.parse(...args)
    const tag = tagOf(args[0])
    const gate = tag ? gates.get(tag) : undefined
    if (gate?.holding) gate.queue.push(run)
    else run()
  }
}

mock.module('three/addons/loaders/GLTFLoader.js', () => ({ GLTFLoader: GatedGLTFLoader }))

/** Um portão novo e os GLB desta janela (os mesmos modelos, com o nó marcado com a janela). */
export function createModelGate(models: readonly string[]): {
  gate: ModelGate
  assets: Record<string, { kind: 'model3d'; dataUrl: string }>
} {
  const tag = `janela-${nextTag++}`
  const state: GateState = { holding: false, queue: [] }
  gates.set(tag, state)
  return {
    gate: {
      hold() {
        state.holding = true
      },
      release() {
        state.holding = false
        for (const run of state.queue.splice(0)) run()
      },
      held: () => state.queue.length,
    },
    assets: Object.fromEntries(
      models.map((name) => [
        name,
        { kind: 'model3d' as const, dataUrl: makeAnimatedGlb(`${name}@${tag}`) },
      ]),
    ),
  }
}
