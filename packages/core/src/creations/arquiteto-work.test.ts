import { describe, expect, test } from 'bun:test'
import {
  ARQUITETO_CONTEXTOS,
  ARQUITETO_VISTAS,
  ARQUITETO_WORK_LIMITS,
  type ArquitetoWork,
  sanitizeArquitetoWork,
  withoutArquitetoWork,
} from './arquiteto-work'

const IMPRESSAO = `v1:${'a'.repeat(64)}`
const EM = '2026-12-17T13:45:00.000Z'

const COMPLETO: ArquitetoWork = {
  criterios: [
    {
      id: 'c1',
      nome: 'Dá para ver à noite',
      contexto: 'noite',
      estado: 'conferido',
      evidencia: 'Contraste de 3,5 : 1 no contexto noite',
      impressao: IMPRESSAO,
    },
    {
      id: 'c2',
      nome: 'Silhueta clara',
      contexto: null,
      estado: 'hipotese',
      evidencia: '',
      impressao: null,
    },
  ],
  comparacao: { a: 'versao-a', b: 'versao-b', notas: { c1: 'A', c2: 'E' }, escolhida: 'A' },
  decisoes: [
    { id: 'd1', decidi: 'Capa escura', criterio: 'c1', vi: 'Some no céu', aberto: '', em: EM },
  ],
  pendencias: [
    { id: 'p1', texto: 'Olhos', lado: 'minima' },
    { id: 'p2', texto: 'Sombra', lado: 'depois' },
  ],
  referencias: [{ id: 'r1', nome: 'Zappy', tipo: 'zappy', como: 'Sugeriu a cor da capa' }],
  cores: [
    { id: 'pele', nome: 'Pele', cor: '#f2c79b' },
    { id: 'capa', nome: 'Capa', cor: '#2a3d8f' },
  ],
  variacoes: [{ id: 'v1', nome: 'Inverno', cores: { pele: '#e0b58a', capa: '#ffffff' } }],
  variacao: 'v1',
  relacoes: [
    {
      id: 'rel1',
      tipo: 'encostadas',
      pecas: ['0f8c1b0e-6a51-4f4b-9b0c-1d2e3f4a5b6c', '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d'],
    },
  ],
  previsoes: [{ id: 'pv1', texto: 'Previ A, deu B', acertou: false, em: EM }],
}

describe('sanitizeArquitetoWork', () => {
  test('ida e volta igual (também pelo JSON)', () => {
    expect(sanitizeArquitetoWork(COMPLETO)).toEqual(COMPLETO)
    const json = JSON.parse(JSON.stringify(COMPLETO))
    expect(JSON.stringify(sanitizeArquitetoWork(json))).toBe(JSON.stringify(COMPLETO))
  })

  test('nada válido devolve undefined', () => {
    for (const raw of [undefined, null, 0, 'texto', [], {}, { criterios: [] }, { cores: 'x' }])
      expect(sanitizeArquitetoWork(raw)).toBeUndefined()
  })

  test('nunca lança, nem com getter que lança', () => {
    const hostil = {
      get criterios(): never {
        throw new Error('boom')
      },
    }
    expect(sanitizeArquitetoWork(hostil)).toBeUndefined()
    const ciclo: Record<string, unknown> = {}
    ciclo.criterios = [ciclo]
    ciclo.variacoes = [{ id: 'v', nome: 'x', cores: ciclo }]
    expect(() => sanitizeArquitetoWork(ciclo)).not.toThrow()
  })

  test('tetos: itens a mais saem, textos aparados e cortados', () => {
    const muitos = (n: number, make: (i: number) => object) =>
      Array.from({ length: n }, (_, i) => make(i))
    const work = sanitizeArquitetoWork({
      criterios: muitos(20, (i) => ({ id: `c${i}`, nome: `Critério ${i}` })),
      decisoes: muitos(70, (i) => ({ id: `d${i}`, decidi: 'x' })),
      pendencias: muitos(40, (i) => ({ id: `p${i}`, texto: 'x', lado: 'minima' })),
      referencias: muitos(30, (i) => ({ id: `r${i}`, nome: 'x', tipo: 'mim' })),
      cores: muitos(20, (i) => ({ id: `k${i}`, nome: 'x', cor: '#000000' })),
      variacoes: muitos(10, (i) => ({ id: `v${i}`, nome: 'x', cores: { k0: '#ffffff' } })),
      relacoes: muitos(40, (i) => ({ id: `l${i}`, tipo: 'alinhadas', pecas: ['a', 'b'] })),
      previsoes: muitos(40, (i) => ({ id: `pv${i}`, texto: 'x', acertou: true })),
    })
    expect(work?.criterios?.length).toBe(ARQUITETO_WORK_LIMITS.criterios)
    expect(work?.criterios?.at(-1)?.id).toBe(`c${ARQUITETO_WORK_LIMITS.criterios - 1}`)
    expect(work?.decisoes?.length).toBe(ARQUITETO_WORK_LIMITS.decisoes)
    expect(work?.pendencias?.length).toBe(ARQUITETO_WORK_LIMITS.pendencias)
    expect(work?.referencias?.length).toBe(ARQUITETO_WORK_LIMITS.referencias)
    expect(work?.cores?.length).toBe(ARQUITETO_WORK_LIMITS.cores)
    expect(work?.variacoes?.length).toBe(ARQUITETO_WORK_LIMITS.variacoes)
    expect(work?.relacoes?.length).toBe(ARQUITETO_WORK_LIMITS.relacoes)
    expect(work?.previsoes?.length).toBe(ARQUITETO_WORK_LIMITS.previsoes)

    const textos = sanitizeArquitetoWork({
      criterios: [{ id: 'c', nome: `  Nome\n\tcom   espaços ${'n'.repeat(200)}` }],
      decisoes: [{ id: 'd', decidi: 'y'.repeat(500), vi: '  \u0000 vi  ', aberto: 42 }],
    })
    expect(textos?.criterios?.[0]?.nome.startsWith('Nome com espaços n')).toBe(true)
    expect(textos?.criterios?.[0]?.nome.length).toBe(ARQUITETO_WORK_LIMITS.nome)
    expect(textos?.decisoes?.[0]).toMatchObject({ vi: 'vi', aberto: '', em: '', criterio: '' })
    expect(textos?.decisoes?.[0]?.decidi.length).toBe(ARQUITETO_WORK_LIMITS.texto)
  })

  test('ids inválidos ou repetidos caem (fica o primeiro)', () => {
    const work = sanitizeArquitetoWork({
      pendencias: [
        { id: 'p1', texto: 'primeira', lado: 'minima' },
        { id: 'p1', texto: 'repetida', lado: 'depois' },
        { id: 'com espaço', texto: 'x', lado: 'minima' },
        { id: '__proto__', texto: 'x', lado: 'minima' },
        { id: 'x'.repeat(41), texto: 'x', lado: 'minima' },
        { texto: 'sem id', lado: 'minima' },
        'lixo',
      ],
    })
    expect(work?.pendencias).toEqual([{ id: 'p1', texto: 'primeira', lado: 'minima' }])
  })

  test('enums fora do vocabulário', () => {
    const work = sanitizeArquitetoWork({
      criterios: [
        { id: 'c1', nome: 'A', contexto: 'marte', estado: 'talvez', impressao: IMPRESSAO },
        { id: 'c2', nome: 'B', estado: 'naoPassou', impressao: 'v1:curta' },
      ],
      pendencias: [{ id: 'p', texto: 'x', lado: 'agora' }],
      referencias: [{ id: 'r', nome: 'x', tipo: 'internet' }],
      relacoes: [{ id: 'l', tipo: 'coladas', pecas: ['a', 'b'] }],
    })
    // Estado desconhecido volta a hipótese (e hipótese não guarda impressão).
    expect(work?.criterios?.[0]).toMatchObject({
      contexto: null,
      estado: 'hipotese',
      impressao: null,
    })
    expect(work?.criterios?.[1]).toMatchObject({ estado: 'naoPassou', impressao: null })
    expect(work?.pendencias).toBeUndefined()
    expect(work?.referencias).toBeUndefined()
    expect(work?.relacoes).toBeUndefined()
  })

  test('decisão e comparação só apontam para critérios que existem', () => {
    const work = sanitizeArquitetoWork({
      criterios: [{ id: 'c1', nome: 'A' }],
      decisoes: [{ id: 'd', decidi: 'x', criterio: 'sumiu' }],
      comparacao: { a: 'va', b: 'vb', notas: { c1: 'B', sumiu: 'A', c1x: 'Z' }, escolhida: 'C' },
    })
    expect(work?.decisoes?.[0]?.criterio).toBe('')
    expect(work?.comparacao).toEqual({ a: 'va', b: 'vb', notas: { c1: 'B' }, escolhida: null })
  })

  test('comparação inválida não é escrita', () => {
    for (const comparacao of [
      null,
      { a: 'va', b: 'va' },
      { a: 'va' },
      { a: 'v a', b: 'vb' },
      'A',
    ]) {
      const work = sanitizeArquitetoWork({
        comparacao,
        pendencias: [{ id: 'p', texto: 'x', lado: 'depois' }],
      })
      expect(work !== undefined && 'comparacao' in work).toBe(false)
    }
  })

  test('cores em #rrggbb minúsculo; variação só com cores existentes', () => {
    const work = sanitizeArquitetoWork({
      cores: [
        { id: 'pele', nome: 'Pele', cor: '#F2C79B' },
        { id: 'curta', nome: 'Curta', cor: '#fff' },
        { id: 'nome', nome: 'Nome', cor: 'red' },
      ],
      variacoes: [
        { id: 'v1', nome: 'Inverno', cores: { pele: '#ABCDEF', curta: '#000000', zz: '#111111' } },
        { id: 'v2', nome: 'Vazia', cores: { zz: '#111111' } },
        { id: 'v3', nome: 'Sem cores' },
      ],
      variacao: 'v2',
    })
    expect(work?.cores).toEqual([{ id: 'pele', nome: 'Pele', cor: '#f2c79b' }])
    expect(work?.variacoes).toEqual([{ id: 'v1', nome: 'Inverno', cores: { pele: '#abcdef' } }])
    // A variação em uso que caiu volta às cores de base (o campo não é escrito).
    expect(work?.variacao).toBeUndefined()
  })

  test('relação precisa de duas peças distintas', () => {
    const work = sanitizeArquitetoWork({
      relacoes: [
        { id: 'l1', tipo: 'apoiada', pecas: ['a', 'a'] },
        { id: 'l2', tipo: 'apoiada', pecas: ['a'] },
        { id: 'l3', tipo: 'apoiada', pecas: ['a', 'b', 'c'] },
        { id: 'l4', tipo: 'apoiada', pecas: ['a', 'com espaço'] },
        { id: 'l5', tipo: 'espelhadas', pecas: ['a', 'b'] },
      ],
    })
    expect(work?.relacoes).toEqual([{ id: 'l5', tipo: 'espelhadas', pecas: ['a', 'b'] }])
  })

  test('previsão: acertou só com true; data fora do ISO fica vazia', () => {
    const work = sanitizeArquitetoWork({
      previsoes: [
        { id: 'a', texto: 'x', acertou: 'sim', em: 'ontem' },
        { id: 'b', texto: '', acertou: true },
      ],
    })
    expect(work?.previsoes).toEqual([{ id: 'a', texto: 'x', acertou: false, em: '' }])
  })
})

describe('withoutArquitetoWork', () => {
  test('tira a chave e não mexe no original', () => {
    const doc = { width: 32, arquiteto: COMPLETO }
    const sem = withoutArquitetoWork(doc)
    expect(sem).toEqual({ width: 32 })
    expect(doc.arquiteto).toBe(COMPLETO)
  })

  test('sem a chave devolve a mesma referência', () => {
    const doc = { width: 32 }
    expect(withoutArquitetoWork(doc)).toBe(doc)
  })
})

describe('setas entre estados e as vistas do Molda (18/12/2026)', () => {
  test('setas: as duas pontas diferentes, o quando aparado, o teto', () => {
    const work = sanitizeArquitetoWork({
      setas: [
        { id: 's1', de: 'parado', para: 'andando', quando: '  aperta a seta  ' },
        { id: 's2', de: 'parado', para: 'parado', quando: 'nunca' },
        { id: 's3', de: 'andando', para: 'parado' },
        ...Array.from({ length: 40 }, (_, i) => ({ id: `x${i}`, de: 'a', para: `b${i}` })),
      ],
    })
    expect(work?.setas?.[0]).toEqual({
      id: 's1',
      de: 'parado',
      para: 'andando',
      quando: 'aperta a seta',
    })
    expect(work?.setas?.some((seta) => seta.id === 's2')).toBe(false)
    expect(work?.setas?.[1]).toEqual({ id: 's3', de: 'andando', para: 'parado', quando: '' })
    expect(work?.setas?.length).toBe(ARQUITETO_WORK_LIMITS.setas)
  })

  test('critério conferido de uma vista do Molda guarda a vista', () => {
    const work = sanitizeArquitetoWork({
      criterios: [
        { id: 'c1', nome: 'Dá para ver a porta', contexto: 'frente', estado: 'hipotese' },
      ],
    })
    expect(work?.criterios?.[0]?.contexto).toBe('frente')
    for (const vista of ARQUITETO_VISTAS) expect(ARQUITETO_CONTEXTOS.includes(vista)).toBe(true)
  })
})
