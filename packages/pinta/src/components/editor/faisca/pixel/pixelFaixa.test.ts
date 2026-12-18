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
import { createPixelSpriteAsset, PINTA_LIMITS } from '../../../../core/project'
import {
  comArteDe,
  conferirCriterioNoPixel,
  contextosDoPixel,
  lerContextoDoPixel,
} from './contasDoArquiteto'
import {
  ajustesDoPixel,
  comDecisao,
  comTrabalhoNoPixel,
  coresDaFaixa,
  corPrincipalDoPixel,
  FAISCA_PIXEL_CORES,
  ferramentasDoPixel,
  impressaoDoPixel,
  marcarConferenciaNoPixel,
  nomearCor,
  nomesDasCores,
  PIXEL_CAMADAS_MAX,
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
