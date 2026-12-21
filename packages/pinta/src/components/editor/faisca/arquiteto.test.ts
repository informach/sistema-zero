/**
 * O Pinta do Arquiteto (17/12/2026): as contas puras da tela (`arquiteto.ts`) e dos contextos
 * (`arquitetoContextos.ts`). O trilho com os nomes e as letras do dicionário comum, os critérios e
 * o "Mudou depois", os contextos medidos, as cores com nome que recolorem TODOS os quadros, a
 * comparação A|B, as decisões e pendências, a continuidade dos estados e o estudo.
 */
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test'
import type { ArquitetoCriterio, ArquitetoWork } from '@sistemazero/core/creations/arquiteto-work'
import { ARQUITETO_FORMATO } from '@sistemazero/core/creations/named-versions'
import { PINTA_VECTOR_TOOL_NAMES } from '@sistemazero/core/creator-tools/tool-names'
import {
  createVectorBackgroundAsset,
  createVectorSpriteAsset,
  type VectorBackgroundAsset,
  type VectorSpriteAsset,
} from '../../../core/project'
import type { VectorShape } from '../../../vector/model'
import { DEFAULT_STYLE, makeRect } from '../../../vector/shapes'
import {
  ARQUITETO_TOOLS,
  abrirEstudo,
  apagarSetasDoAparelho,
  arquitetoLiberada,
  arquitetoToolFor,
  chaveDasSetas,
  comArquiteto,
  comSetas,
  conferirCriterio,
  coresEfetivas,
  criteriosQueMudaram,
  escolherVariacao,
  estadoDoCriterio,
  fazerAlternativa,
  ficarCom,
  gravarUsadas,
  lerContexto,
  lerUsadas,
  levarSetasDoAparelho,
  limpar,
  marcarCriterio,
  novaCorComNome,
  novaDecisao,
  novaPendencia,
  novaReferencia,
  novaSeta,
  novaVariacao,
  novoCriterio,
  pendenciasDoPlano,
  placarDaComparacao,
  prontoParaOJogo,
  quadroParaSuavizar,
  sairDoEstudo,
  saltosDaAnimacao,
  setasDoAparelho,
  setasValidas,
  suavizarQuadro,
  trabalhoDe,
  trocarCorComNome,
  trocarLado,
  votar,
} from './arquiteto'
import { comoDaltonismo, contraste, contrasteTexto, emCinza } from './arquitetoContextos'
import { ARQUITETO_COPY as C } from './arquitetoCopy'

// A tela só existe com o gravador ligado (passo B). ⚠️ Desligado, as versões (que passam pelo
// `withPintaSchemaStamp`) já saem sem o trabalho do Arquiteto, como o arquivo.
const gravaAntes = ARQUITETO_FORMATO.grava
beforeAll(() => {
  ARQUITETO_FORMATO.grava = true
})
afterAll(() => {
  ARQUITETO_FORMATO.grava = gravaAntes
})
afterEach(() => {
  localStorage.clear()
})

function forma(id: string, cor: string, x = 0, w = 20, grupo?: string): VectorShape {
  return {
    ...makeRect({ x, y: 0 }, { x: x + w, y: 20 }, { ...DEFAULT_STYLE, fill: cor, stroke: null }),
    id,
    ...(grupo ? { groupId: grupo } : {}),
  } as VectorShape
}

function cenario(shapes: VectorShape[], arquiteto?: ArquitetoWork): VectorBackgroundAsset {
  return {
    ...createVectorBackgroundAsset({ name: 'torre', width: 120, height: 160, now: 1 }),
    shapes,
    ...(arquiteto ? { arquiteto } : {}),
  }
}

function personagem(frames: VectorShape[][], arquiteto?: ArquitetoWork): VectorSpriteAsset {
  const asset = createVectorSpriteAsset({ name: 'guardia', frameSize: 64, now: 1 })
  const [base] = asset.animations
  if (!base) throw new Error('sem animação')
  return {
    ...asset,
    animations: [{ ...base, frames }],
    ...(arquiteto ? { arquiteto } : {}),
  }
}

const criterio = (extra: Partial<ArquitetoCriterio> = {}): ArquitetoCriterio => ({
  id: 'k1',
  nome: 'A capa aparece de noite',
  contexto: 'noite',
  estado: 'hipotese',
  evidencia: '',
  impressao: null,
  ...extra,
})

describe('o trilho', () => {
  test('na ordem do canvas, com os nomes e as letras do dicionário comum', () => {
    expect(ARQUITETO_TOOLS.map((tool) => tool.id)).toEqual([
      'escolher',
      'pontos',
      'lapis',
      'caneta',
      'linha',
      'formas',
      'texto',
      'balde',
      'degrade',
      'misturar',
      'apagar',
      'pegar',
      'mao',
    ])
    for (const tool of ARQUITETO_TOOLS) {
      if (tool.id === 'formas' || tool.id === 'degrade' || tool.id === 'misturar') continue
      const dicionario =
        PINTA_VECTOR_TOOL_NAMES[tool.vectorTool as keyof typeof PINTA_VECTOR_TOOL_NAMES]
      expect(tool.label).toBe(dicionario.nome)
      expect(tool.tecla).toBe(dicionario.tecla)
    }
    expect(ARQUITETO_TOOLS.filter((tool) => tool.nova).map((tool) => tool.id)).toEqual([
      'pontos',
      'caneta',
      'texto',
      'degrade',
      'misturar',
    ])
    // Degradê e Misturar agem na escolha: sem letra própria.
    expect(ARQUITETO_TOOLS.find((tool) => tool.id === 'degrade')?.tecla).toBeNull()
  })

  test('o atalho volta para o instrumento; Formas pega as quatro de arrastar', () => {
    expect(arquitetoToolFor('select')).toBe('escolher')
    expect(arquitetoToolFor('reshape')).toBe('pontos')
    expect(arquitetoToolFor('pen')).toBe('caneta')
    expect(arquitetoToolFor('ellipse')).toBe('formas')
    expect(arquitetoToolFor('star')).toBe('formas')
    expect(arquitetoToolFor('text')).toBe('texto')
  })

  test('na aula, só o que foi liberado (Formas com qualquer forma de arrastar)', () => {
    const liberada = (id: string) => ['select', 'ellipse'].includes(id)
    const ids = ARQUITETO_TOOLS.filter((tool) => arquitetoLiberada(tool, liberada)).map(
      (tool) => tool.id,
    )
    expect(ids).toEqual(['escolher', 'formas', 'misturar'])
  })

  test('as ferramentas novas já usadas ficam neste aparelho', () => {
    expect(lerUsadas()).toEqual([])
    gravarUsadas(['caneta', 'caneta', 'texto'])
    expect(lerUsadas()).toEqual(['caneta', 'texto'])
    localStorage.setItem('sz:pinta:arquiteto:usadas', '["lixo", "pontos"]')
    expect(lerUsadas()).toEqual(['pontos'])
  })
})

describe('o trabalho no documento', () => {
  test('partes vazias não são escritas; sem nada, o campo sai', () => {
    const asset = cenario([], { criterios: [criterio()] })
    const vazio = comArquiteto(asset, { criterios: [], comparacao: null, decisoes: [] })
    expect('arquiteto' in vazio).toBe(false)
    expect(comArquiteto(asset, { cores: [], pendencias: [] })).not.toHaveProperty('arquiteto')
    expect(trabalhoDe(vazio)).toEqual({})
  })

  test('o texto da criança é aparado, sem controle e no teto', () => {
    expect(limpar('  a\u0000b \n c  ')).toBe('a b c')
    expect(limpar('x'.repeat(300))).toHaveLength(160)
    expect(limpar('x'.repeat(300), 60)).toHaveLength(60)
  })
})

describe('os critérios', () => {
  test('Hipótese, Conferido, Mudou depois e Não passou', () => {
    expect(estadoDoCriterio(criterio(), 'v1:a')).toBe('hipotese')
    const conferido = criterio({ estado: 'conferido', impressao: 'v1:a' })
    expect(estadoDoCriterio(conferido, 'v1:a')).toBe('conferido')
    expect(estadoDoCriterio(conferido, 'v1:b')).toBe('mudou')
    expect(estadoDoCriterio(conferido, null)).toBe('mudou')
    expect(estadoDoCriterio(criterio({ estado: 'naoPassou', impressao: 'v1:a' }), 'v1:b')).toBe(
      'naoPassou',
    )
    expect(criteriosQueMudaram({ criterios: [conferido, criterio({ id: 'k2' })] }, 'v1:b')).toBe(1)
  })

  test('novo critério nasce hipótese; sem nome ou acima de 12, nada', () => {
    expect(novoCriterio({}, '   ', null)).toBeNull()
    const novo = novoCriterio({}, ' Lê-se no ícone ', 'icone')
    expect(novo?.criterio).toMatchObject({
      nome: 'Lê-se no ícone',
      contexto: 'icone',
      estado: 'hipotese',
      impressao: null,
    })
    const cheio: ArquitetoWork = {
      criterios: Array.from({ length: 12 }, (_, i) => criterio({ id: `k${i}` })),
    }
    expect(novoCriterio(cheio, 'mais um', null)).toBeNull()
    const marcado = marcarCriterio(novo?.work ?? {}, novo?.criterio.id ?? '', false, ' vi ', 'v1:a')
    expect(marcado.criterios?.[0]).toMatchObject({
      estado: 'naoPassou',
      evidencia: 'vi',
      impressao: 'v1:a',
    })
  })
})

describe('os contextos', () => {
  test('as contas: WCAG, cinza e daltonismo', () => {
    expect(contraste('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrasteTexto(3.456)).toBe('3,5 : 1')
    expect(emCinza('#ffffff')).toBe('#ffffff')
    expect(emCinza('#000000')).toBe('#000000')
    // Vermelho e verde puros ficam parecidos para quem tem deuteranopia.
    const r = comoDaltonismo('#ff0000', 'deuteranopia')
    const g = comoDaltonismo('#00ff00', 'deuteranopia')
    expect(contraste(r, g)).toBeLessThan(contraste('#ff0000', '#00ff00') + 1)
    expect(comoDaltonismo('nada', 'protanopia')).toBe('nada')
  })

  test('céu do dia e da noite medem a cor principal e dizem o número', () => {
    const escuro = [forma('a', '#1b2540', 0, 60)]
    const dia = lerContexto('dia', escuro)
    expect(dia.selo).toBe('passa')
    expect(dia.nota).toContain(': 1')
    const noite = lerContexto('noite', escuro)
    expect(noite.selo).toBe('naoPassa')
    expect(noite.razao).toBeLessThan(3)
    expect(lerContexto('icone', escuro).selo).toBe('olhar')
    expect(lerContexto('dia', []).nota).toBe(C.nada)
  })

  test('sem cor: duas cores de tom parecido pedem conferir', () => {
    const parecidas = [forma('a', '#ff0000', 0, 60), forma('b', '#00a000', 60, 50)]
    expect(lerContexto('semcor', parecidas).selo).toBe('confira')
    const separadas = [forma('a', '#000000', 0, 60), forma('b', '#ffffff', 60, 50)]
    expect(lerContexto('semcor', separadas).selo).toBe('passa')
    expect(lerContexto('semcor', [forma('a', '#000000')]).selo).toBe('olhar')
  })

  test('conferir um critério: o contexto precisa estar ligado; o medido decide sozinho', () => {
    const escuro = [forma('a', '#1b2540', 0, 60)]
    expect(conferirCriterio(criterio(), escuro, ['dia'], null)).toEqual({
      tipo: 'ligar',
      contexto: 'noite',
    })
    const medido = conferirCriterio(criterio(), escuro, ['noite'], null)
    expect(medido).toMatchObject({ tipo: 'marcar', passou: false })
    expect(conferirCriterio(criterio(), [], ['noite'], null)).toEqual({ tipo: 'nada' })
    const olhado = conferirCriterio(criterio({ contexto: 'icone' }), escuro, ['icone'], true)
    expect(olhado).toEqual({
      tipo: 'marcar',
      passou: true,
      evidencia: C.evidenciaOlhei(C.contexto.icone),
    })
    expect(conferirCriterio(criterio({ contexto: null }), escuro, [], false)).toEqual({
      tipo: 'marcar',
      passou: false,
      evidencia: C.evidenciaSemContexto,
    })
  })
})

describe('as cores com nome', () => {
  test('trocar a cor recolore as formas dela em TODOS os quadros, num desenho novo', () => {
    const asset = personagem([
      [forma('a', '#d9462e'), forma('b', '#2f5bbf', 30)],
      [forma('c', '#D9462E'), forma('d', '#2f5bbf', 30)],
    ])
    const comCor = novaCorComNome(asset, 'Capa', '#D9462E')
    expect(comCor).not.toBeNull()
    const capa = trabalhoDe(comCor as VectorSpriteAsset).cores?.[0]
    expect(capa).toMatchObject({ nome: 'Capa', cor: '#d9462e' })
    const trocado = trocarCorComNome(comCor as VectorSpriteAsset, capa?.id ?? '', '#7B2F8E')
    const quadros = trocado.animations[0]?.frames ?? []
    expect(quadros.map((frame) => frame.map((shape) => shape.fill))).toEqual([
      ['#7b2f8e', '#2f5bbf'],
      ['#7b2f8e', '#2f5bbf'],
    ])
    expect(trabalhoDe(trocado).cores?.[0]?.cor).toBe('#7b2f8e')
    // A mesma cor não muda nada (mesma referência).
    expect(trocarCorComNome(trocado, capa?.id ?? '', '#7b2f8e')).toBe(trocado)
  })

  test('nome vazio, cor inválida ou 16 cores: recusa', () => {
    const asset = cenario([])
    expect(novaCorComNome(asset, '  ', '#ffffff')).toBeNull()
    expect(novaCorComNome(asset, 'Pele', 'vermelho')).toBeNull()
    const cheio = cenario([], {
      cores: Array.from({ length: 16 }, (_, i) => ({ id: `c${i}`, nome: `C${i}`, cor: '#000000' })),
    })
    expect(novaCorComNome(cheio, 'Mais', '#ffffff')).toBeNull()
  })

  test('a variação troca a paleta inteira e volta à base', () => {
    const base = cenario([forma('a', '#e9b48c'), forma('b', '#d9462e', 30)], {
      cores: [
        { id: 'pele', nome: 'Pele', cor: '#e9b48c' },
        { id: 'capa', nome: 'Capa', cor: '#d9462e' },
      ],
    })
    const comVariacao = novaVariacao(base, 'Sombra') as VectorBackgroundAsset
    const sombra = trabalhoDe(comVariacao).variacao ?? ''
    // A variação nasce com as cores de agora: as formas não mudam.
    expect(comVariacao.shapes).toEqual(base.shapes)
    // Trocar a capa na variação muda as formas e a variação, não a base.
    const capaNova = trocarCorComNome(comVariacao, 'capa', '#7b2f8e')
    expect(capaNova.shapes.map((shape) => shape.fill)).toEqual(['#e9b48c', '#7b2f8e'])
    expect(trabalhoDe(capaNova).cores?.[1]?.cor).toBe('#d9462e')
    expect(coresEfetivas(trabalhoDe(capaNova))[1]?.cor).toBe('#7b2f8e')
    // Voltar à base volta as cores das formas.
    const naBase = escolherVariacao(capaNova, null)
    expect(naBase.shapes.map((shape) => shape.fill)).toEqual(['#e9b48c', '#d9462e'])
    const deNovo = escolherVariacao(naBase, sombra)
    expect(deNovo.shapes.map((shape) => shape.fill)).toEqual(['#e9b48c', '#7b2f8e'])
    expect(novaVariacao(cenario([]), 'Sem cores')).toBeNull()
  })
})

describe('Comparar', () => {
  test('"Fazer uma alternativa" guarda a A; o placar e "Ficar com a A" voltam a versão', () => {
    const asset = cenario([forma('a', '#d9462e', 0, 80)], {
      criterios: [criterio(), criterio({ id: 'k2', nome: 'Silhueta', contexto: 'silhueta' })],
    })
    const alt = fazerAlternativa(asset, { now: 10, id: 'va' }) as VectorBackgroundAsset
    expect(alt.versions?.[0]).toMatchObject({ id: 'va', name: C.nomeDaAlternativa })
    expect(trabalhoDe(alt).comparacao).toEqual({ a: 'va', b: 'agora', notas: {}, escolhida: null })
    // A B (o desenho de agora) muda.
    const mudou = { ...alt, shapes: [forma('a', '#d9462e', 0, 30)] }
    expect(placarDaComparacao(trabalhoDe(mudou))).toMatchObject({ faltam: 2, vencedora: null })
    const votado = comArquiteto(
      mudou,
      votar(votar(trabalhoDe(mudou), 'k1', 'A'), 'k2', 'E'),
    ) as VectorBackgroundAsset
    expect(placarDaComparacao(trabalhoDe(votado))).toEqual({
      a: 1,
      b: 0,
      e: 1,
      faltam: 0,
      vencedora: 'A',
    })
    const ficou = ficarCom(votado, 'A', { now: 20, newId: 'vb', jogo: true })
    expect(ficou?.shapes[0]).toMatchObject({ id: 'a' })
    expect((ficou as VectorBackgroundAsset).shapes).toEqual(asset.shapes)
    const work = trabalhoDe(ficou as VectorBackgroundAsset)
    expect(work.comparacao?.escolhida).toBe('A')
    expect(work.decisoes?.[0]).toMatchObject({
      decidi: C.decidiFicar('A'),
      criterio: 'k1',
      vi: C.viComparacao(true),
    })
    // O desenho de antes (a B) fica em Versões.
    expect(ficou?.versions?.some((versao) => versao.id === 'vb')).toBe(true)
  })
})

describe('Decisões, pendências e referências', () => {
  test('a decisão pede "decidi" e o critério; entra no topo do diário', () => {
    const work: ArquitetoWork = { criterios: [criterio()] }
    expect(novaDecisao(work, { decidi: '', criterio: 'k1', vi: '', aberto: '' }, 'x')).toBeNull()
    expect(novaDecisao(work, { decidi: 'Capa curta', criterio: '', vi: '', aberto: '' }, 'x')).toBe(
      null,
    )
    const um = novaDecisao(work, { decidi: 'Capa curta', criterio: 'k1', vi: ' ', aberto: '' }, 'e')
    const dois = novaDecisao(um ?? {}, { decidi: 'Lança', criterio: 'k1', vi: '', aberto: '' }, 'e')
    expect(dois?.decisoes?.map((item) => item.decidi)).toEqual(['Lança', 'Capa curta'])
  })

  test('pendências trocam de lado; as do plano entram sem repetir', () => {
    const work = novaPendencia({}, 'Parado e Andando', 'minima') ?? {}
    const id = work.pendencias?.[0]?.id ?? ''
    expect(trocarLado(work, id).pendencias?.[0]?.lado).toBe('depois')
    const doPlano = pendenciasDoPlano(work, [{ name: 'parado e andando' }, { name: 'Pulando' }])
    expect(doPlano.pendencias?.map((item) => item.texto)).toEqual(['Parado e Andando', 'Pulando'])
    expect(novaPendencia({}, '  ', 'minima')).toBeNull()
  })

  test('a referência guarda o tipo (com a sugestão do Zappy) e o "como informou"', () => {
    const work = novaReferencia({}, 'Contorno claro', 'zappy', 'Testei e não usei.')
    expect(work?.referencias?.[0]).toMatchObject({
      nome: 'Contorno claro',
      tipo: 'zappy',
      como: 'Testei e não usei.',
    })
    expect(C.tipos.zappy).toBe('Sugestão do Zappy')
    expect(novaReferencia({}, '', 'mim', '')).toBeNull()
  })
})

describe('Estados', () => {
  test('a continuidade aponta o quadro que salta (o último volta ao primeiro)', () => {
    const parado = [forma('a', '#000000', 10, 10, 'corpo')]
    const longe = [forma('a', '#000000', 40, 10, 'corpo')]
    expect(saltosDaAnimacao([parado], 64)).toEqual([])
    expect(saltosDaAnimacao([parado, parado], 64)).toEqual([])
    expect(saltosDaAnimacao([parado, parado, longe], 64)).toEqual([1, 2])
  })

  test('"Suavizar": o quadro fora do lugar vai para o meio do caminho; o resto não muda', () => {
    const em = (x: number) => [forma('c', '#000000', x, 20, 'capa'), forma('p', '#111111', 0)]
    // Quadros 0, 1, 40, 1: o 3º salta dos dois lados (é ele o fora do lugar).
    const frames = [em(0), em(2), em(40), em(2)]
    const saltos = saltosDaAnimacao(frames, 64)
    expect(saltos).toEqual([1, 2])
    expect(quadroParaSuavizar(saltos, frames.length)).toBe(2)
    const novos = suavizarQuadro(frames, 2, 64)
    expect(novos?.[2]?.[0]).toMatchObject({ x: 2 })
    // A forma solta que não salta fica onde estava; os outros quadros são os mesmos.
    expect(novos?.[2]?.[1]).toBe(frames[2]?.[1])
    expect(novos?.[0]).toBe(frames[0])
    expect(saltosDaAnimacao(novos ?? [], 64)).toEqual([])
    // O salto no fim volta ao começo: 40, 0, 0 → o 1º é o fora do lugar.
    expect(quadroParaSuavizar(saltosDaAnimacao([em(40), em(0), em(0)], 64), 3)).toBe(0)
    // Com dois quadros não há meio do caminho; sem salto, nada.
    expect(quadroParaSuavizar([0, 1], 2)).toBeNull()
    expect(quadroParaSuavizar([], 4)).toBeNull()
    expect(suavizarQuadro([em(0), em(40)], 1, 64)).toBeNull()
    expect(suavizarQuadro([em(0), em(0), em(0)], 1, 64)).toBeNull()
  })

  test('as setas moram no trabalho: válidas, no teto, e a seta cuja animação sumiu some', () => {
    const animacoes = [{ id: 'parado' }, { id: 'andando' }]
    const lista = novaSeta(
      [],
      { de: 'parado', para: 'andando', quando: ' quando anda ' },
      animacoes,
    )
    expect(lista).toMatchObject([{ de: 'parado', para: 'andando', quando: 'quando anda' }])
    expect(lista?.[0]?.id).toMatch(/^s[0-9a-z]+$/)
    expect(novaSeta([], { de: 'parado', para: 'parado', quando: 'x' }, animacoes)).toBeNull()
    expect(novaSeta([], { de: 'parado', para: 'sumiu', quando: 'x' }, animacoes)).toBeNull()
    expect(novaSeta([], { de: 'parado', para: 'andando', quando: '  ' }, animacoes)).toBeNull()
    const cheia = Array.from({ length: 24 }, (_, i) => ({
      id: `s${i}`,
      de: 'parado',
      para: 'andando',
      quando: 'x',
    }))
    expect(novaSeta(cheia, { de: 'andando', para: 'parado', quando: 'y' }, animacoes)).toBeNull()
    const comSumida = [...(lista ?? []), { id: 's9', de: 'pulando', para: 'parado', quando: 'z' }]
    expect(setasValidas(comSumida, animacoes)).toEqual(lista ?? [])
    const asset = personagem([[forma('a', '#000000')]])
    const comElas = comSetas(asset, lista ?? [])
    expect(comElas.arquiteto?.setas).toEqual(lista ?? [])
    expect('arquiteto' in comSetas(comElas, [])).toBe(false)
  })

  test('as setas antigas do aparelho vão para o documento só se ele não tiver nenhuma', () => {
    const asset = personagem([[forma('a', '#000000')]])
    const id = asset.animations[0]?.id ?? ''
    expect(setasDoAparelho(asset.id)).toEqual([])
    localStorage.setItem(chaveDasSetas(asset.id), '{"de":1}')
    expect(setasDoAparelho(asset.id)).toEqual([])
    const outro = {
      ...asset,
      animations: [...asset.animations, { ...asset.animations[0]!, id: 'b' }],
    }
    localStorage.setItem(
      chaveDasSetas(asset.id),
      JSON.stringify([
        { de: id, para: 'b', quando: 'quando pula' },
        { de: id, para: 'sumiu', quando: 'quando cai' },
      ]),
    )
    const antigas = setasDoAparelho(asset.id)
    expect(antigas.map((seta) => seta.quando)).toEqual(['quando pula', 'quando cai'])
    const levado = levarSetasDoAparelho(outro, antigas)
    expect(levado.arquiteto?.setas?.map((seta) => seta.quando)).toEqual(['quando pula'])
    // O documento já tem setas: as dele vencem; o cenário não tem estados.
    expect(levarSetasDoAparelho(levado, antigas)).toBe(levado)
    const torre = cenario([forma('a', '#000000')])
    expect(levarSetasDoAparelho(torre, antigas)).toBe(torre)
    apagarSetasDoAparelho(asset.id)
    expect(localStorage.getItem(chaveDasSetas(asset.id))).toBeNull()
  })
})

describe('Usar no jogo', () => {
  test('liberado só com critérios, todos conferidos com a impressão de agora', () => {
    const agora = `v1:${'a'.repeat(64)}`
    expect(prontoParaOJogo({}, agora)).toEqual({ pronto: false, motivo: 'semCriterios' })
    const conferido = criterio({ estado: 'conferido', impressao: agora })
    expect(prontoParaOJogo({ criterios: [conferido] }, agora)).toEqual({ pronto: true })
    expect(prontoParaOJogo({ criterios: [conferido, criterio({ id: 'k2' })] }, agora)).toEqual({
      pronto: false,
      motivo: 'faltam',
      quantos: 1,
    })
    // Mudou depois também falta conferir.
    expect(prontoParaOJogo({ criterios: [conferido] }, `v1:${'b'.repeat(64)}`)).toMatchObject({
      motivo: 'faltam',
    })
    const naoPassou = criterio({
      id: 'k3',
      nome: 'Silhueta',
      estado: 'naoPassou',
      impressao: agora,
    })
    expect(prontoParaOJogo({ criterios: [conferido, naoPassou] }, agora)).toEqual({
      pronto: false,
      motivo: 'naoPassou',
      nomes: ['Silhueta'],
    })
  })

  test('um critério de vista do Molda é de olhar no Pinta (não pede para ligar)', () => {
    for (const vista of ['frente', 'lado', 'cima', 'perspectiva'] as const) {
      expect(lerContexto(vista, [forma('a', '#000000')])).toEqual({
        selo: 'olhar',
        nota: C.contexto[vista],
        razao: null,
      })
    }
    const deFrente = criterio({ contexto: 'frente' })
    expect(conferirCriterio(deFrente, [forma('a', '#000000')], [], true)).toEqual({
      tipo: 'marcar',
      passou: true,
      evidencia: C.evidenciaOlhei(C.contexto.frente),
    })
  })
})

describe('o estudo', () => {
  test('"Experimentar num estudo" guarda o desenho; "Voltar ao desenho" o traz de volta', () => {
    const asset = cenario([forma('a', '#000000')])
    const aberto = abrirEstudo(asset, 'Degradê', { now: 1, id: 'est' }) as VectorBackgroundAsset
    expect(aberto.versions?.[0]?.name).toBe(C.antesDoEstudo('Degradê'))
    const mexido = { ...aberto, shapes: [...aberto.shapes, forma('b', '#ffffff', 30)] }
    const voltou = sairDoEstudo(mexido, 'est', 'Degradê', { now: 2, newId: 'est2' })
    expect(voltou?.shapes).toEqual(asset.shapes)
    expect(voltou?.versions?.map((versao) => versao.name)).toEqual([C.nomeDoEstudo('Degradê')])
    expect(sairDoEstudo(mexido, 'sumiu', 'Degradê', { now: 2, newId: 'est3' })).toBeNull()
  })
})
