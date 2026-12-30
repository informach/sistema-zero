/**
 * MP-51: o plano de jogo de cada exemplo de referência do Multiplayer, para os ensaios que jogam os
 * exemplos de verdade: o e2e da tela de cada exemplo no editor (`packages/studio/e2e/` e
 * `e2e-runtime/`) e a execução nativa dos exemplos Python baixados
 * (`scripts/test-local-multiplayer.ts --exemplos`, com `packages/multiplayer-python/testes/ensaio_exemplo.py`).
 *
 * Tudo sai do catálogo (`packages/studio/src/examples/multiplayer/catalog.ts`): o arquétipo, os
 * pontos do kernel (`kernelPoint`), o alcance (`REACH`) e as teclas que o próprio exemplo ensina.
 * Nada aqui decide a partida: o plano diz só para onde cada pessoa anda e o que aperta.
 *
 * Uso: bun scripts/multiplayer/exemplos-de-referencia.ts [saida.json]
 */
import { writeFileSync } from 'node:fs'
import { multiplayerExamples } from '../../packages/studio/src/examples/multiplayer/catalog'
import {
  HERO_START,
  kernelPoint,
  REACH,
} from '../../packages/studio/src/examples/multiplayer/rules'
import type { MultiplayerExample } from '../../packages/studio/src/examples/multiplayer/types'

export type TipoDoPlano =
  | 'cooperacao'
  | 'desenho'
  | 'turnos'
  | 'bandeira'
  | 'corrida'
  | 'coleta'
  | 'hibrido'

export interface PlanoDoExemplo {
  readonly id: string
  /** O nome de arquivo do exemplo (`python-pygame-turnos`). */
  readonly arquivo: string
  readonly motor: string
  readonly linguagem: 'javascript' | 'python'
  /** O modo das regras (nos híbridos, o mais competitivo das fases). */
  readonly modo: string
  readonly nome: string
  readonly tipo: TipoDoPlano
  readonly dimensao: '2d' | '3d'
  /** Distância para encostar (unidades do kernel). */
  readonly alcance: number
  /**
   * As teclas que o exemplo ensina (nomes do Playwright): o que soma 1, o Espaço, as equipes (Sol
   * e Lua) e, no híbrido, a de cada baú (o número dele, na ordem de `baus`).
   */
  readonly teclas: {
    readonly um: string
    readonly espaco: string
    readonly sol: string
    readonly lua: string
    readonly baus: readonly string[]
  }
  /**
   * Onde o personagem de cada vaga nasce (pontos do kernel): quem entra atrasado na partida ainda
   * sabe de onde cada um saiu, mesmo se ele já andou.
   */
  readonly inicios: Readonly<Record<string, readonly number[]>>
  readonly itens: readonly (readonly number[])[]
  readonly bandeira: readonly number[] | null
  readonly chegada: readonly number[] | null
  readonly baus: readonly (readonly number[])[]
  readonly estrelas: readonly (readonly number[])[]
  readonly paraVencer: number
  readonly alvo: number
  readonly marcas: number
  readonly equipes: readonly string[]
}

/**
 * As teclas na tela da criança: no plano, 1 e S/L; nos motores 3D JavaScript, Q e Q/E. Os baús do
 * híbrido são 1, 2 e 3 em todos os motores.
 */
function teclasDo(example: MultiplayerExample) {
  const tresD =
    example.project.programmingLanguage === 'javascript' && example.space.dimension === '3d'
  const baus =
    example.blueprint.kind === 'hybrid'
      ? ['1', '2', '3'].slice(0, example.blueprint.theme.chests.length)
      : []
  return tresD
    ? { um: 'q', espaco: 'Space', sol: 'q', lua: 'e', baus }
    : { um: '1', espaco: 'Space', sol: 's', lua: 'l', baus }
}

export function planoDoExemplo(example: MultiplayerExample): PlanoDoExemplo {
  const { blueprint, space } = example
  const ponto = (p: readonly [number, number]) => kernelPoint(space, p)
  const vazio = {
    itens: [] as number[][],
    bandeira: null as number[] | null,
    chegada: null as number[] | null,
    baus: [] as number[][],
    estrelas: [] as number[][],
    paraVencer: 0,
    alvo: 0,
    marcas: 0,
    equipes: [] as string[],
  }
  let tipo: TipoDoPlano
  let dados = vazio
  if (blueprint.kind === 'cooperative') {
    tipo = 'cooperacao'
    dados = { ...vazio, itens: blueprint.theme.items.map(ponto) }
  } else if (blueprint.kind === 'drawing') {
    tipo = 'desenho'
    dados = { ...vazio, marcas: blueprint.theme.marks }
  } else if (blueprint.kind === 'turns') {
    tipo = 'turnos'
    dados = { ...vazio, alvo: blueprint.theme.target }
  } else if (blueprint.kind === 'hybrid') {
    tipo = 'hibrido'
    dados = {
      ...vazio,
      baus: blueprint.theme.chests.map(ponto),
      estrelas: blueprint.theme.stars.map(ponto),
      paraVencer: blueprint.theme.toWin,
      equipes: blueprint.theme.teams.map((team) => team.id),
    }
  } else if (blueprint.theme.kind === 'flag') {
    tipo = 'bandeira'
    dados = { ...vazio, bandeira: ponto(blueprint.theme.flag) }
  } else if (blueprint.theme.kind === 'race') {
    tipo = 'corrida'
    dados = { ...vazio, chegada: ponto(blueprint.theme.finish) }
  } else {
    tipo = 'coleta'
    dados = {
      ...vazio,
      itens: blueprint.theme.items.map(ponto),
      paraVencer: blueprint.theme.toWin,
    }
  }
  return {
    id: example.id,
    arquivo: example.id.replace(/^multiplayer:/, '').replaceAll(':', '-'),
    motor: example.engineId,
    linguagem: example.project.programmingLanguage,
    modo: example.mode,
    nome: example.name,
    tipo,
    dimensao: space.dimension,
    alcance: REACH * space.spread,
    teclas: teclasDo(example),
    inicios: Object.fromEntries(
      ([1, 2, 3, 4] as const).map((vaga) => [String(vaga), ponto(HERO_START[vaga])]),
    ),
    ...dados,
  }
}

export const PLANOS_DOS_EXEMPLOS: readonly PlanoDoExemplo[] =
  multiplayerExamples.map(planoDoExemplo)

if (import.meta.main) {
  const saida = process.argv[2]
  const texto = `${JSON.stringify(PLANOS_DOS_EXEMPLOS, null, 2)}\n`
  if (saida) writeFileSync(saida, texto)
  else process.stdout.write(texto)
}
