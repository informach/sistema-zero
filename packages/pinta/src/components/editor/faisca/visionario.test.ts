/**
 * O Pinta do Visionário (18/12/2026): as contas puras da tela (`visionario.ts`). O trilho em grupos
 * com os nomes e as letras comuns, as novidades, o trabalho saneado pelo núcleo (`comVisionario`),
 * a Proposta com os critérios compartilhados com o Arquiteto, os marcos, os testes com pessoas, a
 * fase (protótipo | arte final), o custo e o estudo de simplificar.
 */
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { folgaDasEstimativas } from '@sistemazero/core/creations/visionario-work'
import { createVectorBackgroundAsset, type VectorBackgroundAsset } from '../../../core/project'
import type { VectorShape } from '../../../vector/model'
import { DEFAULT_STYLE, makePath, makeRect } from '../../../vector/shapes'
import { catmullRomToPath } from '../../../vector/smoothing'
import { trabalhoDe } from './arquiteto'
import {
  ajustarReal,
  avancarMarco,
  CHAVE_USADAS_DO_VISIONARIO,
  comCriteriosDaParte,
  comIntencao,
  comLicenca,
  comMudei,
  comVisionario,
  custoDoDesenho,
  type DesenhoDoVisionario,
  decisaoDosTestes,
  estadosEmPalavras,
  faseDe,
  gravarUsadasDoVisionario,
  idDaParte,
  kbEmTexto,
  lerUsadasDoVisionario,
  limitesDoQueRegistrei,
  metaDePeso,
  notaDoPeso,
  novoCriterioNaProposta,
  novoItemDaVersao,
  novoMarco,
  novoTeste,
  passarParaArte,
  renegociarMarco,
  simplificarDesenho,
  trabalhoDoVisionario,
  trocarItemDeLado,
  VISIONARIO_TOOLS,
  visionarioLiberada,
  visionarioToolFor,
  voltarAoPrototipo,
} from './visionario'
import { VISIONARIO_COPY as V } from './visionarioCopy'

beforeEach(() => localStorage.clear())
afterEach(() => localStorage.clear())

function cenario(shapes: VectorShape[] = []): DesenhoDoVisionario {
  return {
    ...createVectorBackgroundAsset({ name: 'torre', width: 120, height: 120 }),
    shapes,
  } as VectorBackgroundAsset
}

const trabalho = (asset: DesenhoDoVisionario) => trabalhoDoVisionario(asset)

describe('o trilho em grupos', () => {
  test('todas as ferramentas, nomes e letras do dicionário comum, na ordem da prancha', () => {
    expect(VISIONARIO_TOOLS.map((tool) => tool.tecla)).toEqual([
      'V',
      'A',
      'H',
      'B',
      'P',
      'L',
      'U',
      'Y',
      'S',
      'T',
      'G',
      null,
      'I',
      null,
      'E',
    ])
    expect(VISIONARIO_TOOLS.map((tool) => tool.grupo)).toEqual([
      'escolher',
      'escolher',
      'escolher',
      'desenhar',
      'desenhar',
      'desenhar',
      'desenhar',
      'desenhar',
      'desenhar',
      'desenhar',
      'cor',
      'cor',
      'cor',
      'combinar',
      'combinar',
    ])
    const novas = VISIONARIO_TOOLS.filter((tool) => tool.nova).map((tool) => tool.label)
    expect(novas).toEqual(['Polígono', 'Estrela'])
  })

  test('o atalho de teclado volta ao instrumento certo', () => {
    expect(visionarioToolFor('rect')).toBe('formas')
    expect(visionarioToolFor('ellipse')).toBe('formas')
    expect(visionarioToolFor('polygon')).toBe('poligono')
    expect(visionarioToolFor('star')).toBe('estrela')
    expect(visionarioToolFor('brush')).toBe('lapis')
    expect(visionarioToolFor('pan')).toBe('mao')
  })

  test('na aula, cada ferramenta segue a curadoria dela', () => {
    const so = (ids: string[]) => (id: string) => ids.includes(id)
    const liberadas = (ids: string[]) =>
      VISIONARIO_TOOLS.filter((tool) => visionarioLiberada(tool, so(ids))).map((tool) => tool.id)
    expect(liberadas(['select', 'ellipse', 'star'])).toEqual([
      'escolher',
      'formas',
      'estrela',
      'misturar',
    ])
    expect(liberadas(['polygon'])).toEqual(['poligono'])
  })

  test('as novidades vistas ficam no aparelho e lixo é ignorado', () => {
    expect(lerUsadasDoVisionario()).toEqual([])
    gravarUsadasDoVisionario(['poligono', 'alinhar', 'poligono'])
    expect(lerUsadasDoVisionario()).toEqual(['poligono', 'alinhar'])
    localStorage.setItem(CHAVE_USADAS_DO_VISIONARIO, JSON.stringify(['estrela', 'caneta', 3]))
    expect(lerUsadasDoVisionario()).toEqual(['estrela'])
    localStorage.setItem(CHAVE_USADAS_DO_VISIONARIO, '{')
    expect(lerUsadasDoVisionario()).toEqual([])
  })
})

describe('o trabalho no documento', () => {
  test('comVisionario passa pelo saneador do núcleo e some quando nada sobra', () => {
    const base = cenario()
    const com = comVisionario(base, {
      fase: 'arte',
      testes: [{ id: 'x' } as never],
      licencas: { __proto__: 'minha', r1: 'livre' } as never,
    })
    expect(trabalho(com)).toEqual({ fase: 'arte', licencas: { r1: 'livre' } })
    const sem = comVisionario(com, { fase: undefined, licencas: {} })
    expect('visionario' in sem).toBe(false)
  })

  test('o critério da Proposta é o critério do Arquiteto, com o mesmo id', () => {
    const next = novoCriterioNaProposta(cenario(), '  Reconhece em 5 segundos ', 'silhueta')
    if (!next) throw new Error('critério recusado')
    const [doArquiteto] = trabalhoDe(next).criterios ?? []
    const [daProposta] = trabalho(next).proposta?.criterios ?? []
    expect(doArquiteto?.nome).toBe('Reconhece em 5 segundos')
    expect(doArquiteto?.contexto).toBe('silhueta')
    expect(doArquiteto?.estado).toBe('hipotese')
    expect(daProposta).toEqual({
      id: doArquiteto?.id ?? '',
      nome: 'Reconhece em 5 segundos',
      origem: 'meu',
    })
    expect(novoCriterioNaProposta(next, '   ')).toBeNull()
    let cheio: DesenhoDoVisionario = next
    for (let i = 0; i < 11; i++) cheio = novoCriterioNaProposta(cheio, `c${i}`) ?? cheio
    expect(trabalho(cheio).proposta?.criterios).toHaveLength(12)
    expect(novoCriterioNaProposta(cheio, 'mais um')).toBeNull()
  })

  test('os critérios da parte entram na Proposta e no Arquiteto com ids parte-N', () => {
    const base = cenario()
    expect(comCriteriosDaParte(base, undefined)).toBe(base)
    expect(comCriteriosDaParte(base, [])).toBe(base)
    const meu = novoCriterioNaProposta(base, 'Lê-se em 32 px')
    if (!meu) throw new Error('critério recusado')
    const com = comCriteriosDaParte(meu, ['Reconhece em 5 segundos', 'Até 40 KB'])
    const proposta = trabalho(com).proposta?.criterios ?? []
    expect(proposta.map((item) => [item.id, item.origem])).toEqual([
      [idDaParte(0), 'parte'],
      [idDaParte(1), 'parte'],
      [trabalhoDe(meu).criterios?.[0]?.id ?? '', 'meu'],
    ])
    const doArquiteto = trabalhoDe(com).criterios ?? []
    expect(doArquiteto.map((item) => item.id)).toEqual([
      trabalhoDe(meu).criterios?.[0]?.id ?? '',
      'parte-0',
      'parte-1',
    ])
    expect(doArquiteto[1]).toMatchObject({
      nome: 'Reconhece em 5 segundos',
      contexto: null,
      estado: 'hipotese',
    })
    // Já no documento: o mesmo desenho (nada a gravar de novo).
    expect(comCriteriosDaParte(com, ['Reconhece em 5 segundos', 'Até 40 KB'])).toBe(com)
    // Um critério da parte conferido não volta a hipótese.
    const conferido = {
      ...com,
      arquiteto: {
        ...trabalhoDe(com),
        criterios: doArquiteto.map((item) =>
          item.id === 'parte-0'
            ? { ...item, estado: 'conferido' as const, impressao: 'v1:x' }
            : item,
        ),
      },
    } as DesenhoDoVisionario
    expect(comCriteriosDaParte(conferido, ['Reconhece em 5 segundos', 'Até 40 KB'])).toBe(conferido)
    // Um teste pode apontar para o critério da parte.
    const feito = novoTeste(
      com,
      {
        quem: 'colega',
        pergunta: 'aberta',
        texto: '',
        entendeu: 'uma guardiã',
        bate: 'sim',
        barreira: '',
        criterio: 'parte-0',
      },
      '2026-12-18T10:00:00.000Z',
    )
    if (!feito.ok) throw new Error('teste recusado')
    expect(trabalho(feito.asset).testes?.[0]?.criterio).toBe('parte-0')
  })

  test('um item troca entre a primeira versão e fora dela', () => {
    const um = novoItemDaVersao(cenario(), 'Parado e Andando')
    if (!um) throw new Error('item recusado')
    const id = trabalho(um).proposta?.primeira[0]?.id ?? ''
    const fora = trocarItemDeLado(um, id)
    expect(trabalho(fora).proposta?.primeira).toEqual([])
    expect(trabalho(fora).proposta?.fora.map((item) => item.texto)).toEqual(['Parado e Andando'])
    const volta = trocarItemDeLado(fora, id)
    expect(trabalho(volta).proposta?.primeira.map((item) => item.texto)).toEqual([
      'Parado e Andando',
    ])
    expect(trocarItemDeLado(volta, 'nada')).toBe(volta)
  })

  test('marcos: avançar, o real, renegociar com recado e a folga das estimativas', () => {
    const com = novoMarco(cenario(), 'Protótipo testado', 1)
    if (!com) throw new Error('marco recusado')
    const id = trabalho(com).marcos?.[0]?.id ?? ''
    const fazendo = avancarMarco(com, id)
    expect(trabalho(fazendo).marcos?.[0]?.estado).toBe('fazendo')
    const feito = avancarMarco(fazendo, id)
    expect(trabalho(feito).marcos?.[0]).toMatchObject({ estado: 'feito', real: 1 })
    const levouMais = ajustarReal(feito, id, 1)
    expect(trabalho(levouMais).marcos?.[0]?.real).toBe(2)
    expect(folgaDasEstimativas(trabalho(levouMais).marcos ?? [])).toBe(1)
    expect(renegociarMarco(levouMais, id, 3, '   ')).toBeNull()
    const outro = novoMarco(levouMais, 'Arte', 2)
    if (!outro) throw new Error('marco recusado')
    const arte = trabalho(outro).marcos?.[1]?.id ?? ''
    const renegociado = renegociarMarco(outro, arte, 3, 'chega no dia 22')
    expect(trabalho(renegociado as DesenhoDoVisionario).marcos?.[1]).toMatchObject({
      estimativa: 3,
      recado: 'chega no dia 22',
    })
    expect(novoMarco(cenario(), '  ', 1)).toBeNull()
  })
})

describe('os testes com pessoas', () => {
  const campos = {
    quem: 'Colega da turma com um rótulo comprido demais para caber aqui',
    pergunta: 'aberta' as const,
    texto: 'O que você acha que isso faz no jogo?',
    entendeu: 'Uma cavaleira que guarda a torre',
    bate: 'sim' as const,
    barreira: '',
    criterio: '',
  }

  test('um registro sem dado pessoal: só o rótulo curto', () => {
    expect(novoTeste(cenario(), { ...campos, entendeu: ' ' }, '2026-12-18T10:00:00.000Z')).toEqual({
      ok: false,
      motivo: 'incompleto',
    })
    expect(novoTeste(cenario(), { ...campos, bate: null }, '2026-12-18T10:00:00.000Z').ok).toBe(
      false,
    )
    const feito = novoTeste(cenario(), campos, '2026-12-18T10:00:00.000Z')
    if (!feito.ok) throw new Error('teste recusado')
    const [teste] = trabalho(feito.asset).testes ?? []
    expect(teste?.quem.length).toBeLessThanOrEqual(40)
    expect(teste?.em).toBe('2026-12-18T10:00:00.000Z')
    const semQuem = novoTeste(cenario(), { ...campos, quem: '' }, '2026-12-18T10:00:00.000Z')
    if (!semQuem.ok) throw new Error('teste recusado')
    expect(trabalho(semQuem.asset).testes?.[0]?.quem).toBe('Uma pessoa')
  })

  test('virar decisão: pede testes e um critério, e escreve no diário do Arquiteto', () => {
    const com = novoCriterioNaProposta(cenario(), 'Vê a lança no celular')
    if (!com) throw new Error('critério recusado')
    const resumo = { entenderam: 0, validos: 0, barreiras: [] }
    expect(decisaoDosTestes(com, resumo, '2026-12-18T10:00:00.000Z')).toBeNull()
    const criterio = trabalhoDe(com).criterios?.[0]?.id ?? ''
    const feito = novoTeste(
      com,
      { ...campos, bate: 'parcial', barreira: 'A lança some', criterio },
      '2026-12-18T10:00:00.000Z',
    )
    if (!feito.ok) throw new Error('teste recusado')
    const decidido = decisaoDosTestes(
      feito.asset,
      { entenderam: 0, validos: 1, barreiras: ['A lança some'] },
      '2026-12-18T10:00:00.000Z',
    )
    const [decisao] = trabalhoDe(decidido as DesenhoDoVisionario).decisoes ?? []
    expect(decisao?.decidi).toBe(V.decidiDoTeste)
    expect(decisao?.criterio).toBe(criterio)
    expect(decisao?.vi).toContain('A lança some')
    const semCriterio = novoTeste(cenario(), campos, '2026-12-18T10:00:00.000Z')
    if (!semCriterio.ok) throw new Error('teste recusado')
    expect(
      decisaoDosTestes(
        semCriterio.asset,
        { entenderam: 1, validos: 1, barreiras: [] },
        '2026-12-18T10:00:00.000Z',
      ),
    ).toBeNull()
  })
})

describe('intenções, créditos e limites', () => {
  test('a intenção por chave; vazio tira', () => {
    const com = comIntencao(cenario(), 'parado', '  vigiando, calma ')
    expect(trabalho(com).intencoes).toEqual({ parado: 'vigiando, calma' })
    expect('visionario' in comIntencao(com, 'parado', '')).toBe(false)
  })

  test('licença e "o que mudei" por referência; igual devolve o mesmo desenho', () => {
    const com = comLicenca(cenario(), 'r1', 'referencia')
    expect(trabalho(com).licencas).toEqual({ r1: 'referencia' })
    expect(comLicenca(com, 'r1', 'referencia')).toBe(com)
    const mudei = comMudei(com, 'r1', 'olhei o elmo')
    expect(trabalho(mudei).mudei).toEqual({ r1: 'olhei o elmo' })
    expect(comMudei(mudei, 'r1', 'olhei o elmo')).toBe(mudei)
  })

  test('"Trazer do que registrei": barreiras e o que ficou fora, sem repetir', () => {
    expect(limitesDoQueRegistrei(cenario())).toBeNull()
    const item = novoItemDaVersao(cenario(), 'Pulando')
    if (!item) throw new Error('item recusado')
    const fora = trocarItemDeLado(item, trabalho(item).proposta?.primeira[0]?.id ?? '')
    const feito = novoTeste(
      fora,
      {
        quem: 'colega',
        pergunta: 'aberta',
        texto: '',
        entendeu: 'uma menina',
        bate: 'parcial',
        barreira: 'A lança some',
        criterio: '',
      },
      '2026-12-18T10:00:00.000Z',
    )
    if (!feito.ok) throw new Error('teste recusado')
    const trazido = limitesDoQueRegistrei(feito.asset)
    expect(trabalho(trazido as DesenhoDoVisionario).limites?.map((item) => item.texto)).toEqual([
      'A lança some',
      'Pulando',
    ])
    expect(limitesDoQueRegistrei(trazido as DesenhoDoVisionario)).toBeNull()
  })
})

describe('protótipo e arte final', () => {
  test('sem fase escrita começa no protótipo; passar para a arte guarda a versão num desenho só', () => {
    const base = cenario([
      { ...makeRect({ x: 0, y: 0 }, { x: 10, y: 10 }, DEFAULT_STYLE), id: 'a' },
    ])
    expect(faseDe(trabalho(base))).toBe('prototipo')
    const arte = passarParaArte(base, { now: 1, id: 'proto-1' })
    if (!arte) throw new Error('não coube')
    expect(arte.versions?.map((versao) => versao.name)).toEqual([V.nomeDoPrototipo])
    expect(trabalho(arte)).toMatchObject({ fase: 'arte', prototipoVersao: 'proto-1' })
    const volta = voltarAoPrototipo(arte)
    expect(faseDe(trabalho(volta))).toBe('prototipo')
    expect(volta.versions).toEqual(arte.versions)
  })
})

describe('o custo', () => {
  const tremido = Array.from({ length: 40 }, (_, i) => ({ x: i * 2, y: 20 + (i % 2) * 0.4 }))
  const traco = { ...makePath(catmullRomToPath(tremido), DEFAULT_STYLE), id: 't' } as VectorShape
  const caixa = { ...makeRect({ x: 0, y: 0 }, { x: 10, y: 10 }, DEFAULT_STYLE), id: 'r' }

  test('formas e pontos de todos os quadros', () => {
    const custo = custoDoDesenho(cenario([caixa, traco]))
    expect(custo.formas).toBe(2)
    expect(custo.pontos).toBe(4 + 40)
  })

  test('simplificar tira pontos dos traços e deixa o resto', () => {
    const base = cenario([caixa, traco])
    const simples = simplificarDesenho(base) as VectorBackgroundAsset
    expect(simples).not.toBe(base)
    expect(simples.shapes[0]).toBe(caixa)
    expect(custoDoDesenho(simples).pontos).toBeLessThan(custoDoDesenho(base).pontos)
    const soCaixa = cenario([caixa])
    expect(simplificarDesenho(soCaixa)).toBe(soCaixa)
  })

  test('a meta de peso vem do critério com KB, e o voto do peso é medido', () => {
    expect(metaDePeso(['Reconhece em 5 s', 'Até 40 KB por personagem'])).toEqual({
      indice: 1,
      bytes: 40 * 1024,
    })
    expect(metaDePeso(['Até 2,5 kb'])?.bytes).toBe(2560)
    expect(metaDePeso(['nada de peso'])).toBeNull()
    expect(notaDoPeso(100, 120, 200)).toBe('E')
    expect(notaDoPeso(100, 300, 200)).toBe('A')
    expect(notaDoPeso(300, 100, 200)).toBe('B')
    expect(notaDoPeso(400, 300, 200)).toBe('B')
    expect(kbEmTexto(18 * 1024)).toBe('18 KB')
    expect(kbEmTexto(2560)).toBe('2,5 KB')
  })

  test('os estados em palavras', () => {
    expect(estadosEmPalavras(['Parado'])).toBe('Parado')
    expect(estadosEmPalavras(['Parado', 'Andando'])).toBe('Parado e Andando')
    expect(estadosEmPalavras(['Parado', 'Andando', 'Pulando'])).toBe('Parado, Andando e Pulando')
  })
})
