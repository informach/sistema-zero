/**
 * As contas puras do Pinta do Inventor (`inventor.ts`) e das camadas em grupos
 * (`inventorGrupos.ts`).
 */
import { describe, expect, test } from 'bun:test'
import { inventorCheckState } from '@sistemazero/core/creations/inventor-work'
import {
  createVectorSpriteAsset,
  type VectorFrame,
  type VectorSpriteAsset,
} from '../../../core/project'
import type { VectorShape } from '../../../vector/model'
import { DEFAULT_STYLE, makeRect } from '../../../vector/shapes'
import { camadasDoDesenho, quadrosDoDesenho } from './camadas'
import {
  ajustarAulas,
  ajustarQuadroAoDesenho,
  alternarContornoClaro,
  avancarParte,
  caixaDoDesenho,
  compararMudanca,
  contraste,
  contrasteEmTexto,
  corPrincipal,
  giroEmPalavras,
  INVENTOR_TOOLS,
  impressaoParaConferir,
  inventorToolFor,
  marcarConferencia,
  numeroEmTexto,
  planoDoInventor,
  proximaDependencia,
  proximoRitmo,
  quadroSegueDesenho,
  SEM_MUDANCA,
  tamanhoEmTexto,
  temContornoClaro,
} from './inventor'
import { acaoNoInventor, linhasDoInventor } from './inventorGrupos'

function forma(id: string, grupo: string, x: number, cor = '#1B5CF3'): VectorShape {
  return {
    ...makeRect({ x, y: 10 }, { x: x + 8, y: 26 }, { ...DEFAULT_STYLE, fill: cor }),
    id,
    groupId: grupo,
  } as VectorShape
}

/** Um robô de 64 com dois quadros e as camadas tronco, braço e olho. */
function robo(extra: Partial<VectorSpriteAsset> = {}): VectorSpriteAsset {
  const asset = createVectorSpriteAsset({ name: 'robo', frameSize: 64, now: 1 })
  const [base] = asset.animations
  if (!base) throw new Error('sem animação')
  const quadro = (n: number): VectorFrame => [
    forma(`tronco${n}`, 'tronco', 20),
    forma(`braco${n}`, 'braco', 30 + n, '#FF9F43'),
    forma(`olho${n}`, 'olho', 40, '#FFFFFF'),
  ]
  return {
    ...asset,
    animations: [{ ...base, frames: [quadro(1), quadro(2)] }],
    vectorLayers: [
      { id: 'tronco', name: 'Tronco' },
      { id: 'braco', name: 'Braço' },
      { id: 'olho', name: 'Olho' },
    ],
    ...extra,
  }
}

describe('o trilho do Inventor', () => {
  test('as letras REAIS do vetor, na ordem do canvas', () => {
    expect(INVENTOR_TOOLS.map((tool) => [tool.label, tool.tecla])).toEqual([
      ['Escolher', 'V'],
      ['Lápis', 'B'],
      ['Linha', 'L'],
      ['Formas', 'U'],
      ['Balde', 'G'],
      ['Apagar', 'E'],
      ['Pegar cor', 'I'],
      ['Mão', 'H'],
    ])
    expect(inventorToolFor('pan')).toBe('mao')
    expect(inventorToolFor('ellipse')).toBe('formas')
    expect(inventorToolFor('select')).toBe('escolher')
    expect(inventorToolFor('pen')).toBeNull()
  })
})

describe('comparar a mudança', () => {
  test('o que mudou e o que ficou igual, e o aviso da proporção', () => {
    expect(compararMudanca(SEM_MUDANCA).mudou).toEqual([])
    const girou = compararMudanca({ ...SEM_MUDANCA, r: 1 })
    expect(girou.mudou).toEqual(['a direção'])
    expect(girou.igual).toContain('o tamanho')
    const largo = compararMudanca({ ...SEM_MUDANCA, sw: 1 })
    expect(largo.mudou).toEqual(['o tamanho', 'a proporção'])
    expect(largo.proporcao).toBe(true)
    const maior = compararMudanca({ ...SEM_MUDANCA, sw: 1, sh: 1 })
    expect(maior.proporcao).toBe(false)
    // Oito oitavos = uma volta inteira: a direção é a mesma.
    expect(compararMudanca({ ...SEM_MUDANCA, r: 8 }).mudou).toEqual([])
  })

  test('o giro em oitavos de volta ou em graus', () => {
    expect(giroEmPalavras(0, false)).toBe('reto')
    expect(giroEmPalavras(45, false)).toBe('⅛ de volta')
    expect(giroEmPalavras(-90, false)).toBe('¾ de volta')
    expect(giroEmPalavras(45, true)).toBe('45°')
    expect(giroEmPalavras(30, false)).toBe('30°')
  })
})

describe('conferir no jogo', () => {
  test('o contraste pela régua WCAG e a cor principal', () => {
    expect(contraste('#000000', '#FFFFFF')).toBeCloseTo(21, 5)
    expect(contraste('#1B5CF3', '#142040')).toBeLessThan(3)
    expect(contraste('#xyz', '#FFFFFF')).toBeNull()
    expect(contrasteEmTexto(3.96)).toBe('3,9')
    const quadro = robo().animations[0]?.frames[0] as VectorFrame
    // O tronco, o braço e o olho têm a mesma área: fica o primeiro maior (o tronco, azul).
    expect(corPrincipal(quadro)).toBe('#1B5CF3')
  })

  test('ajustar o quadro ao desenho: UM desenho novo, com 4 de folga, em todos os quadros', () => {
    const asset = robo()
    expect(quadroSegueDesenho(asset)).toBe(false)
    const ajustado = ajustarQuadroAoDesenho(asset)
    const caixa = caixaDoDesenho(asset)
    expect(caixa).not.toBeNull()
    expect(ajustado.frameWidth).toBe(Math.ceil((caixa?.width ?? 0) + 8))
    expect(ajustado.frameHeight).toBe(Math.ceil((caixa?.height ?? 0) + 8))
    const depois = caixaDoDesenho(ajustado)
    expect(depois?.x).toBeCloseTo(4, 5)
    expect(depois?.y).toBeCloseTo(4, 5)
    // Os dois quadros andaram juntos (o braço do 2º continua 1 à direita do 1º).
    const [q1, q2] = quadrosDoDesenho(ajustado)
    const braco = (frame: VectorFrame | undefined) =>
      frame?.find((shape) => shape.groupId === 'braco') as { x: number } | undefined
    expect((braco(q2)?.x ?? 0) - (braco(q1)?.x ?? 0)).toBeCloseTo(1, 5)
    expect(quadroSegueDesenho(ajustado)).toBe(true)
    expect(ajustarQuadroAoDesenho(ajustado)).toBe(ajustado)
  })

  test('contorno claro liga e desliga em todos os quadros', () => {
    const asset = robo()
    expect(temContornoClaro(asset)).toBe(false)
    const ligado = alternarContornoClaro(asset)
    expect(temContornoClaro(ligado)).toBe(true)
    const desligado = alternarContornoClaro(ligado)
    expect(temContornoClaro(desligado)).toBe(false)
  })

  test('a impressão ignora o trabalho do Inventor, nomes de camadas e cadeados; o desenho conta', async () => {
    const asset = robo()
    const agora = await impressaoParaConferir(asset)
    expect(agora).toMatch(/^v1:[a-f0-9]{64}$/)
    const marcado = marcarConferencia(asset, 'tamanho', agora)
    expect(marcado.checks).toEqual({ tamanho: agora as string })
    // Marcar, pôr plano, renomear e travar não mudam a impressão.
    const outro = acaoNoInventor(
      {
        ...marcado,
        plan: [
          {
            id: 'p1',
            name: 'Parte',
            state: 'fazer',
            dependsOn: null,
            check: '',
            estimate: 1,
            took: null,
          },
        ],
      },
      { tipo: 'cadeado', id: 'braco' },
    )
    const renomeado = acaoNoInventor(outro, { tipo: 'nome', id: 'tronco', nome: 'Corpo' })
    const mesma = await impressaoParaConferir(renomeado)
    expect(mesma).toBe(agora)
    expect(inventorCheckState(renomeado.checks, 'tamanho', mesma)).toBe('conferido')
    // Mexer no desenho muda: a conferência passa a "Mudou depois".
    const mexido = ajustarQuadroAoDesenho(renomeado)
    const nova = await impressaoParaConferir(mexido)
    expect(nova).not.toBe(agora)
    expect(inventorCheckState(mexido.checks, 'tamanho', nova)).toBe('mudou')
    // Desmarcar tira a chave (e o campo, quando fica vazio).
    expect('checks' in marcarConferencia(marcado, 'tamanho', null)).toBe(false)
  })
})

describe('animar, plano e arquivo', () => {
  test('o ritmo anda pelos números do canvas', () => {
    expect(proximoRitmo(8, 1)).toBe(10)
    expect(proximoRitmo(8, -1)).toBe(6)
    expect(proximoRitmo(16, 1)).toBe(16)
    expect(proximoRitmo(4, -1)).toBe(4)
    expect(proximoRitmo(7, 1)).toBe(8)
    expect(numeroEmTexto(1 / 8, 3)).toBe('0,125')
  })

  test('o plano junta as partes da missão com as do documento e calcula a espera', () => {
    const plano = planoDoInventor(undefined, [
      { id: 'corpo', name: 'Corpo' },
      { id: 'id com espaço', name: 'Aceno' },
    ])
    expect(plano.map((parte) => [parte.id, parte.dependsOn])).toEqual([
      ['corpo', null],
      ['m2', 'corpo'],
    ])
    const primeira = plano[0]
    if (!primeira) throw new Error('sem parte')
    const fazendo = avancarParte(primeira)
    expect(fazendo.state).toBe('fazendo')
    const feita = avancarParte(fazendo)
    expect(feita).toMatchObject({ state: 'feito', took: 1 })
    expect(ajustarAulas(feita, 1).took).toBe(2)
    expect(ajustarAulas(primeira, 1).estimate).toBe(2)
    // A dependência anda sem fechar ciclo: a parte 1 não pode depender da 2 (que depende dela).
    expect(proximaDependencia(plano, primeira)).toBeNull()
    const segunda = plano[1]
    if (!segunda) throw new Error('sem parte')
    expect(proximaDependencia(plano, segunda)).toBeNull()
  })

  test('o tamanho do arquivo em palavras', () => {
    expect(tamanhoEmTexto(800)).toBe('800 bytes')
    expect(tamanhoEmTexto(18 * 1024)).toBe('18 KB')
    expect(tamanhoEmTexto(1.25 * 1024 * 1024)).toBe('1,3 MB')
  })
})

describe('camadas em grupos', () => {
  test('Novo grupo leva a camada; o grupo é uma linha com as camadas dele', () => {
    const asset = acaoNoInventor(robo(), {
      tipo: 'novoGrupo',
      camada: 'braco',
      grupo: 'bracos',
      nome: 'Braços',
    })
    expect(asset.vectorLayerGroups).toEqual([{ id: 'bracos', name: 'Braços' }])
    expect(camadasDoDesenho(asset).find((camada) => camada.id === 'braco')?.groupId).toBe('bracos')
    expect(
      linhasDoInventor(asset).map((linha) =>
        linha.tipo === 'grupo' ? `grupo:${linha.grupo.name}` : linha.camada.name,
      ),
    ).toEqual(['Olho', 'grupo:Braços', 'Tronco'])
  })

  test('olho e cadeado do grupo valem para todos os quadros num desenho só', () => {
    const comGrupo = acaoNoInventor(robo(), {
      tipo: 'novoGrupo',
      camada: 'braco',
      grupo: 'bracos',
      nome: 'Braços',
    })
    const escondido = acaoNoInventor(comGrupo, { tipo: 'olhoGrupo', grupo: 'bracos' })
    expect(escondido.vectorLayerGroups?.[0]?.hidden).toBe(true)
    for (const frame of quadrosDoDesenho(escondido))
      expect(frame.find((shape) => shape.groupId === 'braco')?.hidden).toBe(true)
    const travado = acaoNoInventor(escondido, { tipo: 'cadeadoGrupo', grupo: 'bracos' })
    for (const frame of quadrosDoDesenho(travado))
      expect(frame.find((shape) => shape.groupId === 'braco')?.locked).toBe(true)
    const destravado = acaoNoInventor(travado, { tipo: 'cadeadoGrupo', grupo: 'bracos' })
    expect(camadasDoDesenho(destravado).find((camada) => camada.id === 'braco')?.locked).toBe(false)
    expect(destravado.vectorLayerGroups?.[0]?.locked).toBeUndefined()
  })

  test('subir o grupo e a camada reordena todos os quadros; na ponta, nada muda', () => {
    const asset = robo()
    const subiu = acaoNoInventor(asset, { tipo: 'ordemCamada', camada: 'tronco', passo: -1 })
    expect(subiu.vectorLayers?.map((layer) => layer.id)).toEqual(['braco', 'tronco', 'olho'])
    for (const frame of quadrosDoDesenho(subiu))
      expect(frame.map((shape) => shape.groupId)).toEqual(['braco', 'tronco', 'olho'])
    expect(acaoNoInventor(asset, { tipo: 'ordemCamada', camada: 'olho', passo: -1 })).toBe(asset)
    const comGrupo = acaoNoInventor(asset, {
      tipo: 'novoGrupo',
      camada: 'tronco',
      grupo: 'corpo',
      nome: 'Corpo',
    })
    const grupoNaFrente = acaoNoInventor(comGrupo, {
      tipo: 'ordemGrupo',
      grupo: 'corpo',
      passo: -1,
    })
    // Um passo para a frente: o grupo Corpo passa o Braço (fica atrás do Olho).
    expect(grupoNaFrente.vectorLayers?.map((layer) => layer.id)).toEqual([
      'braco',
      'tronco',
      'olho',
    ])
    for (const frame of quadrosDoDesenho(grupoNaFrente))
      expect(frame.map((shape) => shape.groupId)).toEqual(['braco', 'tronco', 'olho'])
    expect(grupoNaFrente.vectorLayerGroups).toEqual([{ id: 'corpo', name: 'Corpo' }])
  })

  test('até 12 camadas e 8 grupos', () => {
    let asset = robo()
    for (let i = 0; i < 12; i += 1) asset = acaoNoInventor(asset, { tipo: 'nova', id: `n${i}` })
    expect(camadasDoDesenho(asset)).toHaveLength(12)
    let grupos = asset
    for (let i = 0; i < 10; i += 1) {
      const camada = camadasDoDesenho(grupos)[i]
      if (!camada) break
      grupos = acaoNoInventor(grupos, {
        tipo: 'novoGrupo',
        camada: camada.id,
        grupo: `g${i}`,
        nome: `G${i}`,
      })
    }
    expect(grupos.vectorLayerGroups).toHaveLength(8)
  })
})
