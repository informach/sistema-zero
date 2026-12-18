/**
 * As contas da casca de pixel por faixa (`pixelFaixa.ts`): ferramentas por faixa com o dicionário
 * comum, a curadoria que some, os tetos, as cores e o trabalho no documento (só com
 * `FAIXA_NO_PIXEL.liga`).
 */
import { afterEach, describe, expect, test } from 'bun:test'
import type {
  ArquitetoContexto,
  ArquitetoCriterio,
} from '@sistemazero/core/creations/arquiteto-work'
import { FAIXA_NO_PIXEL } from '@sistemazero/core/creations/named-versions'
import { PINTA_PIXEL_TOOL_NAMES } from '@sistemazero/core/creator-tools/tool-names'
import {
  createPixelBackgroundAsset,
  createPixelSpriteAsset,
  PINTA_LIMITS,
  resolveAssetPalette,
} from '../../../../core/project'
import {
  comArteDe,
  conferirCriterioNoPixel,
  contextosDoPixel,
  lerContextoDoPixel,
} from './contasDoArquiteto'
import {
  ajustesDoPixel,
  CINZAS_DO_PROTOTIPO,
  cinzasDaPaleta,
  comDecisao,
  comTrabalhoNoPixel,
  coresDaFaixa,
  corPrincipalDoPixel,
  custoDoPixel,
  FAISCA_PIXEL_CORES,
  faixaChega,
  ferramentasDoPixel,
  impressaoDoPixel,
  marcarConferenciaNoPixel,
  nomearCor,
  nomesDasCores,
  PIXEL_CAMADAS_MAX,
  pesoDoPixel,
  quadrosMaxDoPixel,
} from './pixelFaixa'

const ligadoAntes = FAIXA_NO_PIXEL.liga
afterEach(() => {
  FAIXA_NO_PIXEL.liga = ligadoAntes
})

describe('as ferramentas de cada faixa', () => {
  test('cada degrau leva o de baixo, com nome e letra do dicionário', () => {
    const ids = (band: Parameters<typeof ferramentasDoPixel>[0]) =>
      ferramentasDoPixel(band).map((item) => item.id)
    expect(ids('faisca')).toEqual(['pencil', 'eraser', 'fill'])
    expect(ids('explorador')).toEqual([
      'pencil',
      'eraser',
      'fill',
      'line',
      'rect',
      'ellipse',
      'picker',
    ])
    expect(ids('construtor')).toContain('select')
    expect(ids('construtor')).not.toContain('recolor')
    expect(ids('inventor')).toContain('recolor')
    expect(ids('arquiteto')).toEqual(ids('inventor'))
    for (const item of ferramentasDoPixel('arquiteto'))
      expect({ nome: item.nome, tecla: item.tecla }).toEqual(PINTA_PIXEL_TOOL_NAMES[item.id])
  })

  test('a ferramenta que a aula não liberou some', () => {
    const liberada = (id: string) => id !== 'eraser' && id !== 'mirror'
    expect(ferramentasDoPixel('explorador', liberada).map((item) => item.id)).not.toContain(
      'eraser',
    )
    expect(ajustesDoPixel('explorador', liberada)).toEqual(['grid', 'filled'])
    expect(ajustesDoPixel('faisca')).toEqual(['grid'])
    expect(ajustesDoPixel('inventor')).toEqual([
      'grid',
      'mirror',
      'filled',
      'flipH',
      'flipV',
      'rotate',
    ])
  })

  test('os tetos: quadros por faixa e as camadas do formato', () => {
    expect(quadrosMaxDoPixel('faisca')).toBe(0)
    expect(quadrosMaxDoPixel('explorador')).toBe(4)
    expect(quadrosMaxDoPixel('construtor')).toBe(8)
    expect(quadrosMaxDoPixel('inventor')).toBe(12)
    expect(quadrosMaxDoPixel('arquiteto')).toBe(12)
    expect(PIXEL_CAMADAS_MAX).toBe(PINTA_LIMITS.maxPixelLayers)
  })

  test('a Faísca vê 9 cores; as outras, a paleta toda sem o transparente', () => {
    const colors = ['', ...Array.from({ length: 15 }, (_, i) => `#0000${(i + 16).toString(16)}`)]
    expect(coresDaFaixa(colors, 'faisca')).toHaveLength(FAISCA_PIXEL_CORES)
    expect(coresDaFaixa(colors, 'explorador')).toHaveLength(15)
    expect(coresDaFaixa(colors, 'explorador')).not.toContain(0)
  })
})

describe('o trabalho no documento', () => {
  const sprite = () => createPixelSpriteAsset({ name: 'heroi', frameSize: 8 })

  test('desligado não grava nada; ligado grava e tira o campo vazio', () => {
    FAIXA_NO_PIXEL.liga = false
    const asset = sprite()
    expect(comTrabalhoNoPixel(asset, 'checks', { tamanho: 'v1:x' })).toBe(asset)
    FAIXA_NO_PIXEL.liga = true
    const marcado = comTrabalhoNoPixel(asset, 'checks', { tamanho: 'v1:x' })
    expect(marcado.checks).toEqual({ tamanho: 'v1:x' })
    expect('checks' in comTrabalhoNoPixel(marcado, 'checks', {})).toBe(false)
  })

  test('a impressão ignora o trabalho e o nome das camadas, mas não os pixels', async () => {
    FAIXA_NO_PIXEL.liga = true
    const asset = sprite()
    const antes = await impressaoDoPixel(asset)
    expect(antes).not.toBeNull()
    const marcado = marcarConferenciaNoPixel(asset, 'tamanho', antes)
    expect(marcado.checks?.tamanho).toBe(antes ?? undefined)
    const renomeado = {
      ...marcado,
      layers: marcado.layers.map((layer) => ({ ...layer, name: 'Outro nome' })),
    }
    expect(await impressaoDoPixel(renomeado)).toBe(antes)
    const [anim] = asset.animations
    const cel = anim?.frames[0]?.[0]
    if (!anim || !cel) throw new Error('sem quadro')
    const data = new Uint8Array(cel.data)
    data[0] = 2
    const pintado = {
      ...asset,
      animations: [{ ...anim, frames: [[{ ...cel, data }]] }],
    }
    expect(await impressaoDoPixel(pintado)).not.toBe(antes)
    expect(corPrincipalDoPixel({ ...cel, data }, ['', '#111111', '#22aa22'])).toBe('#22aa22')
  })

  test('Arquiteto: cores com nome e decisões', () => {
    FAIXA_NO_PIXEL.liga = true
    const asset = sprite()
    const nomeado = nomearCor(asset, '#FF0000', '  Capa  ')
    expect(nomeado && nomesDasCores(nomeado).get('#ff0000')).toBe('Capa')
    const renomeado = nomeado && nomearCor(nomeado, '#ff0000', 'Capa da noite')
    expect(renomeado?.arquiteto?.cores).toHaveLength(1)
    const semNome = renomeado && nomearCor(renomeado, '#ff0000', '')
    expect(semNome?.arquiteto).toBeUndefined()
    expect(comDecisao(asset, { decidi: '  ', vi: '', aberto: '' }, 0)).toBeNull()
    const decidido = comDecisao(asset, { decidi: 'Capa azul', vi: 'some na noite', aberto: '' }, 0)
    expect(decidido?.arquiteto?.decisoes?.[0]).toMatchObject({
      decidi: 'Capa azul',
      vi: 'some na noite',
      criterio: '',
      em: new Date(0).toISOString(),
    })
  })
})

describe('as contas do Arquiteto no pixel (contasDoArquiteto)', () => {
  const criterio = (contexto: ArquitetoContexto | null): ArquitetoCriterio => ({
    id: 'k1',
    nome: 'teste',
    contexto,
    estado: 'hipotese',
    evidencia: '',
    impressao: null,
  })
  const cores = ['', '#0f1a33', '#ffffff']
  const quadro = { width: 2, height: 1, data: new Uint8Array([1, 1]) }

  test('ícone 32 e de longe estão nos contextos; a tritanopia só com o apoio', () => {
    expect(contextosDoPixel(false)).toContain('icone')
    expect(contextosDoPixel(false)).toContain('longe')
    expect(contextosDoPixel(false)).not.toContain('tritanopia')
    expect(contextosDoPixel(true)).toContain('tritanopia')
  })

  test('o contexto do critério precisa estar ligado; o medido decide', () => {
    expect(conferirCriterioNoPixel(criterio('noite'), quadro, cores, ['dia'], null).tipo).toBe(
      'ligar',
    )
    const noite = conferirCriterioNoPixel(criterio('noite'), quadro, cores, ['noite'], null)
    // Azul-marinho no céu da noite some: a medida diz que não passou.
    expect(noite.tipo === 'marcar' && noite.passou).toBe(false)
    expect(lerContextoDoPixel('icone', quadro, cores).selo).toBe('olhar')
  })

  test('as vistas do Molda viram critério de olhar (nunca ficam presas)', () => {
    const frente = conferirCriterioNoPixel(criterio('frente'), quadro, cores, [], null)
    expect(frente.tipo).toBe('marcar')
    expect(frente.tipo === 'marcar' && frente.passou).toBe(true)
    const naoPassou = conferirCriterioNoPixel(criterio('lado'), quadro, cores, [], false)
    expect(naoPassou.tipo === 'marcar' && naoPassou.passou).toBe(false)
  })

  test('comArteDe traz a arte da A e mantém a identidade e o trabalho de agora', () => {
    FAIXA_NO_PIXEL.liga = true
    const a = createPixelSpriteAsset({ name: 'a', frameSize: 8 })
    const agora = comDecisao(
      { ...createPixelSpriteAsset({ name: 'agora', frameSize: 16 }) },
      { decidi: 'Capa', vi: '', aberto: '' },
      0,
    )
    if (!agora) throw new Error('decisão esperada')
    a.sourceRef = 'alternativa-anterior'
    const volta = comArteDe(agora, a)
    expect(volta).not.toHaveProperty('sourceRef')
    expect(a.sourceRef).toBe('alternativa-anterior')
    expect(volta?.id).toBe(agora.id)
    expect(volta?.name).toBe('agora')
    expect(volta?.frameWidth).toBe(8)
    expect(volta?.arquiteto?.decisoes?.[0]?.decidi).toBe('Capa')
  })
})

describe('o Visionário no pixel (18/12/2026)', () => {
  test('leva o Arquiteto inteiro: as mesmas ferramentas, letras e quadros', () => {
    expect(faixaChega('visionario', 'arquiteto')).toBe(true)
    expect(faixaChega('arquiteto', 'visionario')).toBe(false)
    expect(ferramentasDoPixel('visionario')).toEqual(ferramentasDoPixel('arquiteto'))
    expect(quadrosMaxDoPixel('visionario')).toBe(quadrosMaxDoPixel('arquiteto'))
    expect(ajustesDoPixel('visionario')).toEqual(ajustesDoPixel('arquiteto'))
    // A curadoria da aula vale igual.
    expect(ferramentasDoPixel('visionario', (id) => id === 'pencil').map((f) => f.id)).toEqual([
      'pencil',
    ])
  })

  test('o custo: quadradinhos pintados e cores em todos os quadros, e os quadros', () => {
    const asset = createPixelSpriteAsset({ name: 'heroi', frameSize: 8 })
    const animation = asset.animations[0]
    const cel = animation?.frames[0]?.[0]
    if (!animation || !cel) throw new Error('quadro esperado')
    cel.data[0] = 1
    cel.data[1] = 2
    cel.data[2] = 2
    animation.frames.push([{ ...cel, data: new Uint8Array(cel.data.length).fill(0) }])
    const segundo = animation.frames[1]?.[0]
    if (!segundo) throw new Error('quadro esperado')
    segundo.data[5] = 3
    expect(custoDoPixel(asset)).toEqual({ pintados: 4, cores: 3, quadros: 2 })
    // Camada escondida não conta (o que o jogo mostra é o achatado das visíveis).
    const escondida = { ...asset, layers: asset.layers.map((l) => ({ ...l, visible: false })) }
    expect(custoDoPixel(escondida)).toEqual({ pintados: 0, cores: 0, quadros: 2 })
    const ceu = createPixelBackgroundAsset({ name: 'ceu', width: 8, height: 8 })
    expect(custoDoPixel(ceu)).toEqual({ pintados: 0, cores: 0, quadros: 1 })
  })

  test('o peso é o do .pinta.json e cresce com o desenho', () => {
    const asset = createPixelSpriteAsset({ name: 'heroi', frameSize: 8 })
    const vazio = pesoDoPixel(asset)
    expect(vazio).toBeGreaterThan(0)
    const animation = asset.animations[0]
    const cel = animation?.frames[0]?.[0]
    if (!animation || !cel) throw new Error('quadro esperado')
    animation.frames.push([{ ...cel, data: new Uint8Array(cel.data.length).fill(4) }])
    expect(pesoDoPixel(asset) ?? 0).toBeGreaterThan(vazio ?? 0)
  })

  test('as cinzas do protótipo: 4 cores da paleta perto do cinza, do claro ao escuro', () => {
    const colors = resolveAssetPalette(createPixelSpriteAsset({ name: 'heroi', frameSize: 8 }))
    const cinzas = cinzasDaPaleta(colors)
    expect(cinzas).toHaveLength(CINZAS_DO_PROTOTIPO)
    expect(cinzas).not.toContain(0)
    const luz = (index: number) => {
      const hex = colors[index] ?? '#000000'
      const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))
      return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0)
    }
    const luzes = cinzas.map(luz)
    expect([...luzes].sort((a, b) => b - a)).toEqual(luzes)
    // Uma paleta com cinzas de verdade: são elas que entram.
    const comCinzas = [
      '',
      '#ff0000',
      '#eeeeee',
      '#00ff00',
      '#999999',
      '#0000ff',
      '#444444',
      '#111111',
    ]
    expect(cinzasDaPaleta(comCinzas)).toEqual([2, 4, 6, 7])
  })
})
