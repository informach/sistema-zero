import { describe, expect, test } from 'bun:test'
import {
  artigoDoNome,
  blocosPalavra,
  CONSTRUTOR_SCENE_COPY,
  casasPalavra,
  ONome,
} from '../../../../core/faiscaSceneCopy'
import {
  groupSceneNodes,
  renameSceneNode,
  setSceneNodeFlag,
  transformSceneNodes,
} from '../../../../scene/commands'
import { createSceneProject } from '../../../../scene/createProject'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { identityMatrix } from '../../../../scene/matrix'
import { addScenePrimitiveStacked } from '../../../../scene/placement'
import { adjustScene } from '../sceneAdjustment'
import {
  construtorAlinhada,
  construtorBoneco,
  construtorConferir,
  construtorEncaixe,
  construtorEscala,
  construtorFaixa,
  construtorFlutuando,
  construtorMedida,
  construtorMedidas,
  construtorMoverDelta,
  construtorPassoDeTamanho,
  construtorPrevisaoDobro,
  construtorPrevisaoGiro,
  construtorRespostaDaPrevisao,
  construtorTravada,
  coveredMeshes,
  guardarPlano,
  lerPlano,
  nomeDaCopia,
  nomeDaPecaNova,
  nomeDeFabrica,
  nomeDoGrupo,
} from './construtorScene'

const say = CONSTRUTOR_SCENE_COPY.say
const empty = () => createSceneProject({ kind: 'empty', name: 'Ponte' })
const lastId = (document: MoldaSceneDocument) => document.nodes.at(-1)!.id
const box = (min: [number, number, number], max: [number, number, number]) => ({ min, max })

describe('as frases do Construtor: o artigo vem do nome que a criança deu', () => {
  test('gênero pelo nome, com as exceções', () => {
    expect(artigoDoNome('Tábua')).toBe('a')
    expect(artigoDoNome('Pilar 1')).toBe('o')
    expect(artigoDoNome('Degrau')).toBe('o')
    expect(artigoDoNome('Ponte')).toBe('a')
    expect(artigoDoNome('Torre do castelo')).toBe('a')
    expect(artigoDoNome('Corrimão')).toBe('o')
    expect(artigoDoNome('Mapa')).toBe('o')
    expect(artigoDoNome('Pedra')).toBe('a')
    expect(artigoDoNome('Grupo Ponte')).toBe('o')
    expect(say.chosen('Tábua')).toBe('A tábua está escolhida.')
    expect(say.chosen('Pilar 1')).toBe('O pilar 1 está escolhido.')
    expect(say.locked('Tábua')).toBe('A tábua está travada. Destrave em Partes para mudar.')
    expect(say.sized('Tábua', 'altura', true, 1.5)).toBe(
      'Ficou mais alta: 1½ blocos. A casa é a mesma?',
    )
    expect(say.sized('Pilar', 'comprimento', false, 0.5)).toBe(
      'Ficou mais curto: meio bloco. A casa é a mesma?',
    )
    expect(say.sized('Bola', 'tamanho', true, 1)).toBe(
      'Ficou mais grande: 1 bloco. A casa é a mesma?',
    )
    // Sigla fica como a criança escreveu.
    expect(ONome('TV velha')).toBe('O TV velha')
    expect(casasPalavra(0.5)).toBe('meia casa')
    expect(casasPalavra(1)).toBe('1 casa')
    expect(casasPalavra(2.5)).toBe('2½ casas')
    expect(blocosPalavra(2)).toBe('2 blocos')
    expect(say.added('Bloco', 'a casa C3')).toBe(
      'O bloco novo está na casa C3. Escreva um nome que diga o que ele é no modelo.',
    )
    expect(say.measured('Pilar 1', 'Pilar 2', 2, 0, false)).toBe(
      'Entre o pilar 1 e o pilar 2 cabem 2 casas, de lado. Ligue o Boneco para comparar.',
    )
    expect(say.measured('Pilar 1', 'Tábua', 1, 0, true)).toBe(
      'Entre o pilar 1 e a tábua cabe 1 casa, de lado. O boneco ocupa 1 casa: passa entre elas?',
    )
  })

  test('nomes de fábrica, da peça nova, da cópia e do grupo', () => {
    expect(nomeDeFabrica('Bloco 1')).toBe(true)
    expect(nomeDeFabrica('Rampa')).toBe(true)
    expect(nomeDeFabrica('Caixa 3')).toBe(true)
    expect(nomeDeFabrica('Degrau')).toBe(false)
    let document = addScenePrimitiveStacked(empty(), 'box', 'Bloco 1', [])
    document = addScenePrimitiveStacked(document, 'box', 'Bloco 4', [])
    expect(nomeDaPecaNova(document, 'Bloco')).toBe('Bloco 5')
    expect(nomeDaPecaNova(document, 'Rampa')).toBe('Rampa 1')
    document = addScenePrimitiveStacked(document, 'box', 'Tábua 2', [])
    expect(nomeDaCopia(document, 'Tábua')).toBe('Tábua 3')
    expect(nomeDaCopia(document, 'Pilar')).toBe('Pilar 2')
    expect(nomeDoGrupo('Ponte')).toBe('Grupo Ponte')
    expect(nomeDoGrupo('Grupo 1')).toBe('Grupo 1')
  })
})

describe('as casas da mesa presa no Construtor', () => {
  test('a faixa de casas e o texto, no singular e no plural', () => {
    expect(construtorFaixa(box([-1, 0, -1], [1, 2, 1]), 5)).toEqual({
      c0: 2,
      c1: 2,
      l0: 2,
      l1: 2,
      texto: 'a casa C3',
    })
    expect(construtorFaixa(box([-3, 0, -1], [3, 1, 1]), 5).texto).toBe('as casas B3 a D3')
  })

  test('o Mover leva o canto de menor coordenada para a casa tocada, preso na mesa', () => {
    // Um bloco de 1 casa, no meio: para A1 ele anda -4 e -4.
    expect(construtorMoverDelta(box([-1, 0, -1], [1, 2, 1]), { coluna: 0, fileira: 0 }, 5)).toEqual(
      [-4, -4],
    )
    // Uma tábua de 3 casas que não cabe a partir de D: fica presa na borda (C a E).
    expect(construtorMoverDelta(box([-3, 0, -1], [3, 1, 1]), { coluna: 3, fileira: 2 }, 5)).toEqual(
      [2, 0],
    )
  })

  test('o encaixe depois de girar: linha de casa mais perto e de volta para dentro', () => {
    const [dx, dz] = construtorEncaixe(box([-1.4, 0, -0.6], [0.6, 2, 1.4]), 5, true)
    expect(dx).toBeCloseTo(0.4, 9)
    expect(dz).toBeCloseTo(-0.4, 9)
    // Sem encaixe (virada ⅛), só volta para dentro da mesa.
    expect(construtorEncaixe(box([4, 0, 0], [6, 2, 2]), 5, false)).toEqual([-1, 0])
  })

  test('alinhada: reta ou ¼ de volta sim; ⅛ não; o telhado nasce reto', () => {
    let document = addScenePrimitiveStacked(empty(), 'box', 'Tábua', [])
    const id = lastId(document)
    expect(construtorAlinhada(document, [id])).toBe(true)
    document = adjustScene(document, [id], 'rotate', [0, 90, 0])
    expect(construtorAlinhada(document, [id])).toBe(true)
    document = adjustScene(document, [id], 'rotate', [0, 45, 0])
    expect(construtorAlinhada(document, [id])).toBe(false)
    const roof = addScenePrimitiveStacked(empty(), 'roof', 'Telhado', [])
    expect(construtorAlinhada(roof, [lastId(roof)])).toBe(true)
  })
})

describe('Tamanho, ×2 e ÷2', () => {
  test('as medidas por peça e o passo de meio bloco, com as recusas', () => {
    const b = box([0, 0, 0], [2, 4, 2])
    expect(construtorMedidas('bloco', b).map((m) => [m.id, m.size])).toEqual([
      ['comprimento', 2],
      ['largura', 2],
      ['altura', 4],
    ])
    expect(construtorMedidas('bola', b).map((m) => m.id)).toEqual(['tamanho'])
    expect(construtorMedidas('tubo', b).map((m) => [m.id, m.axes])).toEqual([
      ['largura', [0, 2]],
      ['altura', [1]],
    ])
    expect(construtorMedidas('anel', b).map((m) => m.id)).toEqual(['largura', 'grossura'])
    expect(construtorPassoDeTamanho(2, true, 5)).toEqual({ ok: true, size: 3 })
    expect(construtorPassoDeTamanho(1, false, 5)).toEqual({ ok: false, reason: 'min' })
    expect(construtorPassoDeTamanho(10, true, 5)).toEqual({ ok: false, reason: 'max' })
  })

  test('÷2 recusa o que ficaria menor que meio bloco; ×2 recusa o que passa da mesa', () => {
    const thin = box([0, 0, 0], [1, 2, 2])
    expect(construtorEscala([thin], thin, 0.5, 5)).toEqual({
      ok: false,
      reason: 'pequena',
      comprimento: 1,
    })
    const cube = box([0, 0, 0], [2, 2, 2])
    expect(construtorEscala([cube], cube, 0.5, 5)).toEqual({ ok: true })
    const long = box([0, 0, 0], [6, 1, 2])
    expect(construtorEscala([long], long, 2, 5)).toEqual({
      ok: false,
      reason: 'nao-cabe',
      comprimento: 12,
    })
    const fits = box([0, 0, 0], [4, 1, 2])
    expect(construtorEscala([fits], fits, 2, 5)).toEqual({ ok: true })
  })
})

describe('o Prever', () => {
  test('girar: mesmas casas ou as casas novas, com a ordem pelo sentido', () => {
    const same = construtorPrevisaoGiro('o bloco', '¼', 'a casa C3', 'a casa C3', 1)
    expect(same.pergunta).toBe('Girando ¼, o bloco vai ocupar quais casas?')
    expect(same.opcoes.map((o) => o.nome)).toEqual(['As mesmas de agora', 'Outras casas'])
    expect(same.certo).toBe('mesmas')
    const other = construtorPrevisaoGiro('a tábua', '¼', 'as casas B3 a D3', 'as casas C2 a C4', 1)
    expect(other.pergunta).toBe(
      'Hoje a tábua está nas casas B3 a D3. Girando ¼, vai ocupar quais casas?',
    )
    expect(other.opcoes.map((o) => o.nome)).toEqual(['As casas C2 a C4', 'As mesmas de agora'])
    expect(
      construtorPrevisaoGiro('a tábua', '⅛', 'as casas B3 a D3', 'as casas B2 a D4', -1).opcoes.map(
        (o) => o.id,
      ),
    ).toEqual(['antes', 'depois'])
    expect(construtorRespostaDaPrevisao(other, 'depois')).toBe(
      'Você previu certo! Agora ocupa as casas C2 a C4.',
    )
    expect(construtorRespostaDaPrevisao(other, 'antes')).toBe(
      'Você disse "As mesmas de agora". Agora ocupa as casas C2 a C4. Olhe de Cima para conferir.',
    )
    expect(construtorRespostaDaPrevisao(other, null)).toBe(
      'Agora ocupa as casas C2 a C4. Da próxima vez, tente prever.',
    )
  })

  test('dobrar: cabe na mesa?', () => {
    const fits = construtorPrevisaoDobro('a tábua', true, 0, 5)
    expect(fits.pergunta).toBe('Dobrando tudo, a tábua ainda cabe na mesa de 5 casas?')
    expect(fits.certo).toBe('cabe')
    const no = construtorPrevisaoDobro('a tábua', false, 12, 5)
    expect(no.certo).toBe('nao')
    expect(no.explica).toBe('Não coube: ficaria com 6 casas de comprimento.')
  })
})

describe('o boneco e o Medir', () => {
  test('no chão, embaixo de uma tábua a 2 blocos: passa raspando; mais alta, com folga', () => {
    const tabua = { id: 't', bounds: box([-3, 4, -1], [3, 5, 1]) }
    const at = construtorBoneco([tabua], { coluna: 2, fileira: 2 }, 5)
    expect(at.bounds).toEqual(box([-1, 0, -1], [1, 4, 1]))
    expect(at.acima).toEqual({ id: 't', altura: 2, folga: 0 })
    const high = construtorBoneco(
      [{ id: 't', bounds: box([-3, 6, -1], [3, 7, 1]) }],
      { coluna: 2, fileira: 2 },
      5,
    )
    expect(high.acima?.folga).toBe(1)
    // Uma peça baixa dentro da casa: o boneco sobe nela e nada passa por cima.
    const low = construtorBoneco(
      [{ id: 'b', bounds: box([-1, 0, -1], [1, 2, 1]) }],
      { coluna: 2, fileira: 2 },
      5,
    )
    expect(low.subiu).toBe(true)
    expect(low.bounds.min[1]).toBe(2)
    expect(low.acima).toBeNull()
  })

  test('o Medir conta as casas vazias e liga as bordas', () => {
    const m = construtorMedida(box([-5, 0, -1], [-3, 4, 1]), box([1, 0, -1], [3, 4, 1]))
    expect(m.dx).toBe(2)
    expect(m.dz).toBe(0)
    expect(m.from).toEqual([-3, 0.05, 0])
    expect(m.to).toEqual([1, 0.05, 0])
  })
})

describe('as conferências, as travas e o Plano', () => {
  test('nada flutuando, vistas, nomes, boneco e versão de hoje', () => {
    let document = addScenePrimitiveStacked(empty(), 'box', 'Bloco 1', [])
    const id = lastId(document)
    const now = Date.UTC(2026, 11, 17, 15)
    let checks = construtorConferir({
      document,
      vistas: new Set(['mesa']),
      bonecoUsado: false,
      now,
    })
    expect(checks.map((c) => [c.id, c.ok])).toEqual([
      ['flutuando', true],
      ['vistas', false],
      ['nomes', false],
      ['boneco', false],
      ['versao', false],
    ])
    expect(checks[1]!.nota).toBe('Falta: frente, lado, cima')
    expect(checks[2]!.nota).toBe('Tem peça com nome de fábrica, como "Bloco 1"')
    // A peça no ar acusa; depois, nome, vistas, boneco e versão de hoje.
    const up = identityMatrix()
    up[13] = 3
    document = renameSceneNode(transformSceneNodes(document, [id], up), id, 'Degrau')
    expect(construtorFlutuando(document)).toEqual([id])
    document = {
      ...document,
      versions: [{ id: 'v1', name: 'Primeira', createdAt: now, snapshot: {} as never }],
    }
    checks = construtorConferir({
      document,
      vistas: new Set(['mesa', 'front', 'right', 'top']),
      bonecoUsado: true,
      now,
    })
    expect(checks.map((c) => c.ok)).toEqual([false, true, true, true, true])
    expect(checks[0]!.nota).toBe('O degrau está no ar. Leve para o chão ou para uma peça.')
  })

  test('peças cobertas por um grupo e quem trava', () => {
    let document = addScenePrimitiveStacked(empty(), 'box', 'Pilar', [])
    const pilar = lastId(document)
    document = groupSceneNodes(document, [pilar], { name: 'Ponte' })
    const group = lastId(document)
    expect(coveredMeshes(document, [group])).toEqual([pilar])
    expect(construtorTravada(document, [pilar])).toBeNull()
    document = setSceneNodeFlag(document, [group], 'locked', true)
    expect(construtorTravada(document, [pilar])).toBe('Ponte')
  })

  test('o Plano: a lista da criança ou as partes do Pensa, guardado no aparelho', () => {
    const memory = new Map<string, string>()
    const store = {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => {
        memory.set(key, value)
      },
    }
    expect(lerPlano('p1', undefined, store)).toEqual([])
    guardarPlano('p1', [{ id: 'a', nome: 'Os pilares', coluna: 1 }], store)
    expect(memory.has('sz:molda:plano:p1')).toBe(true)
    expect(lerPlano('p1', undefined, store)).toEqual([{ id: 'a', nome: 'Os pilares', coluna: 1 }])
    expect(
      lerPlano(
        'p1',
        [
          { id: 'a', name: 'Os pilares' },
          { id: 'b', name: 'A tábua' },
        ],
        store,
      ),
    ).toEqual([
      { id: 'a', nome: 'Os pilares', coluna: 1 },
      { id: 'b', nome: 'A tábua', coluna: 0 },
    ])
    memory.set('sz:molda:plano:p2', '{ruim')
    expect(lerPlano('p2', undefined, store)).toEqual([])
  })
})
