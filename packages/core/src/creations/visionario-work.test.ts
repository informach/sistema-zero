import { describe, expect, test } from 'bun:test'
import {
  crescerPor,
  folgaDasEstimativas,
  metrosDe,
  perguntaInduz,
  resumoDosTestes,
  sanitizeVisionarioWork,
  VISIONARIO_ESCALA_PADRAO,
  VISIONARIO_ESCALAS,
  VISIONARIO_LICENCA_ROTULOS,
  VISIONARIO_LICENCAS,
  VISIONARIO_WORK_KEY,
  VISIONARIO_WORK_LIMITS,
  type VisionarioMarco,
  type VisionarioTeste,
  type VisionarioWork,
  visionarioAjustarReal,
  visionarioAvancarMarco,
  visionarioEncontros,
  visionarioNovoAprender,
  visionarioNovoMarco,
  visionarioRenegociarMarco,
  visionarioSemAprender,
  withoutVisionarioWork,
} from './visionario-work'

const EM = '2026-12-18T13:45:00.000Z'

const COMPLETO: VisionarioWork = {
  proposta: {
    objetivo: 'Uma guardiã que a turma reconhece de longe',
    publico: 'A turma do 1º ano, no tablet',
    criterios: [
      { id: 'c1', nome: 'Dá para ver à noite', origem: 'parte' },
      { id: 'c2', nome: 'Parece que protege', origem: 'meu' },
    ],
    primeira: [{ id: 'i1', texto: 'Parada e andando' }],
    fora: [{ id: 'i2', texto: 'Animação de pulo' }],
  },
  marcos: [
    { id: 'm1', nome: 'Protótipo', estimativa: 2, real: 3, estado: 'feito', recado: '' },
    {
      id: 'm2',
      nome: 'Arte final',
      estimativa: 3,
      real: null,
      estado: 'fazendo',
      recado: 'Fica para a próxima semana',
    },
  ],
  testes: [
    {
      id: 't1',
      quem: 'colega',
      pergunta: 'aberta',
      texto: 'O que você vê?',
      entendeu: 'Uma guarda',
      bate: 'sim',
      barreira: '',
      criterio: 'c2',
      em: EM,
    },
  ],
  licencas: { r1: 'minha', r2: 'livre' },
  mudei: { r2: 'Troquei as cores e a pose' },
  limites: [{ id: 'l1', texto: 'Some no fundo claro' }],
  proximo: 'Testar com mais duas pessoas',
  fase: 'arte',
  prototipoVersao: 'versao-prototipo',
  intencoes: { parado: 'Calma, vigiando' },
  aprender: [{ id: 'a1', texto: 'Sombras' }],
  escala: 0.8,
  cotas: [{ id: 'k1', peca: '0f8c1b0e-6a51-4f4b-9b0c-1d2e3f4a5b6c', eixo: 'y' }],
}

const teste = (over: Partial<VisionarioTeste>): VisionarioTeste => ({
  id: 't',
  quem: 'colega',
  pergunta: 'aberta',
  texto: '',
  entendeu: 'x',
  bate: 'sim',
  barreira: '',
  criterio: '',
  em: '',
  ...over,
})

const marco = (over: Partial<VisionarioMarco>): VisionarioMarco => ({
  id: 'm',
  nome: 'x',
  estimativa: 2,
  real: null,
  estado: 'afazer',
  recado: '',
  ...over,
})

describe('sanitizeVisionarioWork', () => {
  test('ida e volta igual (também pelo JSON)', () => {
    expect(sanitizeVisionarioWork(COMPLETO)).toEqual(COMPLETO)
    const json = JSON.parse(JSON.stringify(COMPLETO))
    expect(JSON.stringify(sanitizeVisionarioWork(json))).toBe(JSON.stringify(COMPLETO))
    expect(VISIONARIO_WORK_KEY).toBe('visionario')
  })

  test('nada válido devolve undefined', () => {
    for (const raw of [
      undefined,
      null,
      0,
      'texto',
      [],
      {},
      { marcos: [] },
      { proposta: { objetivo: '   ' } },
      { escala: 2 },
      { fase: 'final' },
      { licencas: [] },
    ])
      expect(sanitizeVisionarioWork(raw)).toBeUndefined()
  })

  test('nunca lança, nem com getter que lança', () => {
    const hostil = {
      get marcos(): never {
        throw new Error('boom')
      },
    }
    expect(sanitizeVisionarioWork(hostil)).toBeUndefined()
    const ciclo: Record<string, unknown> = {}
    ciclo.marcos = [ciclo]
    ciclo.licencas = ciclo
    ciclo.proposta = { criterios: [ciclo], primeira: ciclo }
    expect(() => sanitizeVisionarioWork(ciclo)).not.toThrow()
    const proxy = new Proxy(
      {},
      {
        ownKeys() {
          throw new Error('boom')
        },
        get() {
          throw new Error('boom')
        },
      },
    )
    expect(sanitizeVisionarioWork({ proposta: proxy, licencas: proxy })).toBeUndefined()
  })

  test('tetos: itens a mais saem, textos aparados e cortados', () => {
    const muitos = (n: number, make: (i: number) => object) =>
      Array.from({ length: n }, (_, i) => make(i))
    const mapa = (n: number, value: string) =>
      Object.fromEntries(Array.from({ length: n }, (_, i) => [`r${i}`, value]))
    const work = sanitizeVisionarioWork({
      proposta: {
        objetivo: 'x',
        criterios: muitos(20, (i) => ({ id: `c${i}`, nome: `C${i}`, origem: 'meu' })),
        primeira: muitos(25, (i) => ({ id: `p${i}`, texto: 'x' })),
        fora: muitos(25, (i) => ({ id: `f${i}`, texto: 'x' })),
      },
      marcos: muitos(20, (i) => ({ id: `m${i}`, nome: 'x', estimativa: 1, estado: 'afazer' })),
      testes: muitos(50, (i) => ({
        id: `t${i}`,
        quem: 'colega',
        pergunta: 'aberta',
        entendeu: 'x',
        bate: 'sim',
      })),
      licencas: mapa(30, 'minha'),
      mudei: mapa(30, 'x'),
      limites: muitos(20, (i) => ({ id: `l${i}`, texto: 'x' })),
      aprender: muitos(20, (i) => ({ id: `a${i}`, texto: 'x' })),
      intencoes: mapa(30, 'x'),
      cotas: muitos(20, (i) => ({ id: `k${i}`, peca: 'no', eixo: 'x' })),
    })
    expect(work?.proposta?.criterios.length).toBe(VISIONARIO_WORK_LIMITS.criterios)
    expect(work?.proposta?.criterios.at(-1)?.id).toBe(`c${VISIONARIO_WORK_LIMITS.criterios - 1}`)
    // Primeira versão e "fora" dividem o mesmo teto.
    expect(work?.proposta?.primeira.length).toBe(25)
    expect(work?.proposta?.fora.length).toBe(VISIONARIO_WORK_LIMITS.versao - 25)
    expect(work?.marcos?.length).toBe(VISIONARIO_WORK_LIMITS.marcos)
    expect(work?.testes?.length).toBe(VISIONARIO_WORK_LIMITS.testes)
    expect(Object.keys(work?.licencas ?? {}).length).toBe(VISIONARIO_WORK_LIMITS.referencias)
    expect(Object.keys(work?.mudei ?? {}).length).toBe(VISIONARIO_WORK_LIMITS.referencias)
    expect(work?.limites?.length).toBe(VISIONARIO_WORK_LIMITS.limites)
    expect(work?.aprender?.length).toBe(VISIONARIO_WORK_LIMITS.aprender)
    expect(Object.keys(work?.intencoes ?? {}).length).toBe(VISIONARIO_WORK_LIMITS.intencoes)
    expect(work?.cotas?.length).toBe(VISIONARIO_WORK_LIMITS.cotas)

    const textos = sanitizeVisionarioWork({
      proposta: { objetivo: `  Objetivo\n\tcom   espaços ${'o'.repeat(300)}`, publico: 42 },
      testes: [
        {
          id: 't',
          quem: `  alguém de casa ${'q'.repeat(80)}`,
          pergunta: 'tarefa',
          entendeu: ' \u0000 entendeu ',
          bate: 'parcial',
          barreira: 7,
          em: 'ontem',
        },
      ],
      intencoes: { parado: 'n'.repeat(200) },
    })
    expect(textos?.proposta?.objetivo.startsWith('Objetivo com espaços o')).toBe(true)
    expect(textos?.proposta?.objetivo.length).toBe(VISIONARIO_WORK_LIMITS.texto)
    expect(textos?.proposta?.publico).toBe('')
    expect(textos?.testes?.[0]?.quem.length).toBe(VISIONARIO_WORK_LIMITS.quem)
    expect(textos?.testes?.[0]).toMatchObject({
      entendeu: 'entendeu',
      texto: '',
      barreira: '',
      criterio: '',
      em: '',
    })
    expect(textos?.intencoes?.parado?.length).toBe(VISIONARIO_WORK_LIMITS.nome)
  })

  test('ids inválidos ou repetidos caem (fica o primeiro)', () => {
    const work = sanitizeVisionarioWork({
      limites: [
        { id: 'l1', texto: 'primeiro' },
        { id: 'l1', texto: 'repetido' },
        { id: 'com espaço', texto: 'x' },
        { id: '__proto__', texto: 'x' },
        { id: 'x'.repeat(41), texto: 'x' },
        { texto: 'sem id' },
        { id: 'l2', texto: '   ' },
        'lixo',
      ],
    })
    expect(work?.limites).toEqual([{ id: 'l1', texto: 'primeiro' }])
  })

  test('primeira versão e "fora" nunca repetem id entre as duas listas', () => {
    const work = sanitizeVisionarioWork({
      proposta: {
        primeira: [
          { id: 'i1', texto: 'dentro' },
          { id: 'i2', texto: 'dentro também' },
        ],
        fora: [
          { id: 'i1', texto: 'fora com o mesmo id' },
          { id: 'i3', texto: 'fora' },
        ],
      },
    })
    expect(work?.proposta?.primeira.map((i) => i.id)).toEqual(['i1', 'i2'])
    expect(work?.proposta?.fora).toEqual([{ id: 'i3', texto: 'fora' }])
  })

  test('enums que definem o item fora do vocabulário derrubam o item', () => {
    const work = sanitizeVisionarioWork({
      proposta: {
        criterios: [
          { id: 'c1', nome: 'A', origem: 'equipe' },
          { id: 'c2', nome: 'B', origem: 'parte' },
        ],
      },
      marcos: [
        { id: 'm1', nome: 'x', estimativa: 2, estado: 'quase' },
        { id: 'm2', nome: 'x', estimativa: 0, estado: 'afazer' },
        { id: 'm3', nome: 'x', estimativa: 21, estado: 'afazer' },
        { id: 'm4', nome: 'x', estimativa: 1.5, estado: 'afazer' },
        { id: 'm5', nome: 'x', estimativa: 3, estado: 'feito', real: 99 },
      ],
      testes: [
        { id: 't1', quem: 'colega', pergunta: 'sugestiva', entendeu: 'x', bate: 'sim' },
        { id: 't2', quem: 'colega', pergunta: 'aberta', entendeu: 'x', bate: 'talvez' },
        { id: 't3', quem: '', pergunta: 'aberta', entendeu: 'x', bate: 'sim' },
        { id: 't4', quem: 'colega', pergunta: 'aberta', entendeu: '', bate: 'sim' },
      ],
      licencas: { r1: 'cc-by', r2: 'naosei' },
      cotas: [
        { id: 'k1', peca: 'no', eixo: 'w' },
        { id: 'k2', peca: 'com espaço', eixo: 'x' },
        { id: 'k3', peca: 'no', eixo: 'z' },
      ],
      fase: 'esboco',
    })
    expect(work?.proposta?.criterios).toEqual([{ id: 'c2', nome: 'B', origem: 'parte' }])
    // Só o marco com o número de encontros certo fica; o real fora de 1 a 20 vira null.
    expect(work?.marcos).toEqual([
      { id: 'm5', nome: 'x', estimativa: 3, real: null, estado: 'feito', recado: '' },
    ])
    expect(work?.testes).toBeUndefined()
    expect(work?.licencas).toEqual({ r2: 'naosei' })
    expect(work?.cotas).toEqual([{ id: 'k3', peca: 'no', eixo: 'z' }])
    expect(work?.fase).toBeUndefined()
  })

  test('o teste só aponta para um critério que existe na Proposta', () => {
    const work = sanitizeVisionarioWork({
      proposta: { criterios: [{ id: 'c1', nome: 'A', origem: 'meu' }] },
      testes: [
        {
          id: 't1',
          quem: 'colega',
          pergunta: 'aberta',
          entendeu: 'x',
          bate: 'sim',
          criterio: 'c1',
        },
        {
          id: 't2',
          quem: 'colega',
          pergunta: 'aberta',
          entendeu: 'x',
          bate: 'sim',
          criterio: 'sumiu',
        },
      ],
    })
    expect(work?.testes?.map((t) => t.criterio)).toEqual(['c1', ''])
    const semProposta = sanitizeVisionarioWork({
      testes: [
        {
          id: 't1',
          quem: 'colega',
          pergunta: 'aberta',
          entendeu: 'x',
          bate: 'sim',
          criterio: 'c1',
        },
      ],
    })
    expect(semProposta?.testes?.[0]?.criterio).toBe('')
  })

  test('mapas por id: só chaves no padrão, nunca __proto__, valor válido', () => {
    const raw = JSON.parse(
      '{"licencas":{"__proto__":"minha","r 1":"minha","ok":"referencia","v":"outra"},' +
        '"mudei":{"__proto__":"x","r1":"  mudei a cor  ","r2":""},' +
        '"intencoes":{"__proto__":"x","parado":"Calma"}}',
    )
    const work = sanitizeVisionarioWork(raw)
    expect(work?.licencas).toEqual({ ok: 'referencia' })
    expect(work?.mudei).toEqual({ r1: 'mudei a cor' })
    expect(work?.intencoes).toEqual({ parado: 'Calma' })
    for (const mapa of [work?.licencas, work?.mudei, work?.intencoes])
      expect(Object.hasOwn(mapa ?? {}, '__proto__')).toBe(false)
    expect(Object.getPrototypeOf(work?.licencas)).toBe(Object.prototype)
  })

  test('escala só 0,5, 0,8 ou 1 metro por bloco', () => {
    expect(VISIONARIO_ESCALAS).toEqual([0.5, 0.8, 1])
    expect(VISIONARIO_ESCALA_PADRAO).toBe(1)
    for (const escala of VISIONARIO_ESCALAS)
      expect(sanitizeVisionarioWork({ escala })?.escala).toBe(escala)
    for (const escala of [0, 0.7, 2, '1', null, Number.NaN])
      expect(sanitizeVisionarioWork({ escala })).toBeUndefined()
  })

  test('versão do protótipo, fase e próximo passo', () => {
    expect(
      sanitizeVisionarioWork({ prototipoVersao: 'v 1', fase: 'prototipo', proximo: '  ' }),
    ).toEqual({ fase: 'prototipo' })
    expect(sanitizeVisionarioWork({ prototipoVersao: '__proto__' })).toBeUndefined()
  })

  test('licenças: as quatro opções têm nome para a tela', () => {
    expect([...VISIONARIO_LICENCAS]).toEqual(['minha', 'livre', 'referencia', 'naosei'])
    for (const licenca of VISIONARIO_LICENCAS)
      expect(VISIONARIO_LICENCA_ROTULOS[licenca].length).toBeGreaterThan(0)
  })
})

describe('withoutVisionarioWork', () => {
  test('tira a chave e não mexe no original', () => {
    const doc = { width: 32, visionario: COMPLETO }
    expect(withoutVisionarioWork(doc)).toEqual({ width: 32 })
    expect(doc.visionario).toBe(COMPLETO)
  })

  test('sem a chave devolve a mesma referência', () => {
    const doc = { width: 32 }
    expect(withoutVisionarioWork(doc)).toBe(doc)
  })
})

describe('as contas comuns', () => {
  test('perguntaInduz: a pergunta que repete a intenção já dá a resposta', () => {
    const intencao = 'A guardiã lança a bola de luz'
    expect(perguntaInduz('Você acha que a guardiã lança a bola?', intencao)).toEqual([
      'guardiã',
      'lança',
      'bola',
    ])
    // Sem acento e em maiúsculas conta igual.
    expect(perguntaInduz('É uma GUARDIA?', intencao)).toEqual(['guardiã'])
    // Aberta: nenhuma palavra da intenção.
    expect(perguntaInduz('O que você vê?', intencao)).toEqual([])
    // Palavras curtas e comuns não contam.
    expect(perguntaInduz('Isso é para o jogo de luz?', 'Isso é para o jogo de luz')).toEqual([])
    expect(perguntaInduz('', intencao)).toEqual([])
    expect(perguntaInduz('qualquer', '')).toEqual([])
  })

  test('resumoDosTestes: a pergunta que induz fica fora da conta', () => {
    const resumo = resumoDosTestes([
      teste({ id: 'a', bate: 'sim' }),
      teste({ id: 'b', bate: 'parcial', barreira: 'Fundo claro' }),
      teste({ id: 'c', bate: 'nao', barreira: 'Fundo claro' }),
      teste({ id: 'd', pergunta: 'induz', bate: 'sim', barreira: 'Pequeno' }),
      teste({ id: 'e', pergunta: 'tarefa', bate: 'sim' }),
    ])
    expect(resumo).toEqual({
      validos: 4,
      entenderam: 2,
      emParte: 1,
      induzidos: 1,
      barreiras: ['Fundo claro', 'Pequeno'],
    })
    expect(resumoDosTestes([])).toEqual({
      validos: 0,
      entenderam: 0,
      emParte: 0,
      induzidos: 0,
      barreiras: [],
    })
  })

  test('folgaDasEstimativas: média do real menos o estimado nos marcos feitos', () => {
    expect(folgaDasEstimativas([])).toBeNull()
    expect(folgaDasEstimativas([marco({ estado: 'fazendo', real: 5 })])).toBeNull()
    expect(folgaDasEstimativas([marco({ estado: 'feito', real: null })])).toBeNull()
    expect(
      folgaDasEstimativas([
        marco({ id: 'a', estado: 'feito', estimativa: 2, real: 3 }),
        marco({ id: 'b', estado: 'feito', estimativa: 4, real: 4 }),
        marco({ id: 'c', estado: 'feito', estimativa: 1, real: 3 }),
        marco({ id: 'd', estado: 'fazendo', estimativa: 1, real: 9 }),
      ]),
    ).toBe(1)
    expect(
      folgaDasEstimativas([
        marco({ id: 'a', estado: 'feito', estimativa: 3, real: 2 }),
        marco({ id: 'b', estado: 'feito', estimativa: 3, real: 3 }),
        marco({ id: 'c', estado: 'feito', estimativa: 3, real: 3 }),
      ]),
    ).toBe(-0.3)
  })

  test('metrosDe e crescerPor', () => {
    expect(metrosDe(4, 1)).toBe(4)
    expect(metrosDe(4, 0.5)).toBe(2)
    expect(metrosDe(5, 0.8)).toBeCloseTo(4)
    expect(crescerPor(2)).toEqual({ comprimento: 2, area: 4, volume: 8 })
    expect(crescerPor(1.5)).toEqual({ comprimento: 1.5, area: 2.25, volume: 3.375 })
  })
})

describe('marcos e "O que eu quero aprender" (comuns ao Pinta e ao Molda)', () => {
  test('marco novo: nome aparado, estimativa presa de 1 a 20, a fazer; recusa vazio, teto e id', () => {
    expect(visionarioNovoMarco({}, '  Protótipo \n testado ', 0, 'm1')).toEqual({
      marcos: [
        {
          id: 'm1',
          nome: 'Protótipo testado',
          estimativa: 1,
          real: null,
          estado: 'afazer',
          recado: '',
        },
      ],
    })
    expect(visionarioNovoMarco({}, 'Arte', 33.4, 'm1')?.marcos?.[0]?.estimativa).toBe(20)
    expect(visionarioNovoMarco({}, 'Arte', 2.6, 'm1')?.marcos?.[0]?.estimativa).toBe(3)
    expect(visionarioNovoMarco({}, '   ', 2, 'm1')).toBeNull()
    expect(visionarioNovoMarco({}, 'Arte', 2, 'id inválido')).toBeNull()
    const um: VisionarioWork = { marcos: [marco({ id: 'm1' })] }
    expect(visionarioNovoMarco(um, 'Arte', 2, 'm1')).toBeNull()
    expect(visionarioNovoMarco(um, 'Arte', 2, 'm2')?.marcos?.map((m) => m.id)).toEqual(['m1', 'm2'])
    const cheio: VisionarioWork = {
      marcos: Array.from({ length: VISIONARIO_WORK_LIMITS.marcos }, (_, i) =>
        marco({ id: `m${i}` }),
      ),
    }
    expect(visionarioNovoMarco(cheio, 'Mais um', 2, 'mx')).toBeNull()
    const longo = visionarioNovoMarco({}, 'x'.repeat(200), 2, 'm1')
    expect(longo?.marcos?.[0]?.nome).toHaveLength(VISIONARIO_WORK_LIMITS.nome)
    expect(visionarioEncontros(-3)).toBe(1)
  })

  test('avançar: a fazer → fazendo → feito com o real = estimativa → a fazer sem real', () => {
    const work: VisionarioWork = {
      marcos: [marco({ id: 'm1', estimativa: 3 }), marco({ id: 'm2' })],
    }
    const fazendo = visionarioAvancarMarco(work, 'm1')
    expect(fazendo?.marcos?.[0]).toMatchObject({ estado: 'fazendo', real: null })
    const feito = visionarioAvancarMarco({ ...work, ...fazendo }, 'm1')
    expect(feito?.marcos?.[0]).toMatchObject({ estado: 'feito', real: 3 })
    expect(feito?.marcos?.[1]).toEqual(marco({ id: 'm2' }))
    const reaberto = visionarioAvancarMarco({ ...work, ...feito }, 'm1')
    expect(reaberto?.marcos?.[0]).toMatchObject({ estado: 'afazer', real: null })
    expect(visionarioAvancarMarco(work, 'nao-existe')).toBeNull()
    // O original não muda.
    expect(work.marcos?.[0]?.estado).toBe('afazer')
  })

  test('o real ±1 só no marco feito, preso entre 1 e 20', () => {
    const feito: VisionarioWork = {
      marcos: [marco({ id: 'm1', estado: 'feito', estimativa: 2, real: 2 })],
    }
    expect(visionarioAjustarReal(feito, 'm1', 1)?.marcos?.[0]?.real).toBe(3)
    expect(visionarioAjustarReal(feito, 'm1', -1)?.marcos?.[0]?.real).toBe(1)
    const noChao: VisionarioWork = { marcos: [marco({ id: 'm1', estado: 'feito', real: 1 })] }
    expect(visionarioAjustarReal(noChao, 'm1', -1)?.marcos?.[0]?.real).toBe(1)
    const noTeto: VisionarioWork = { marcos: [marco({ id: 'm1', estado: 'feito', real: 20 })] }
    expect(visionarioAjustarReal(noTeto, 'm1', 1)?.marcos?.[0]?.real).toBe(20)
    // Sem real anotado, parte da estimativa.
    const semReal: VisionarioWork = {
      marcos: [marco({ id: 'm1', estado: 'feito', estimativa: 4 })],
    }
    expect(visionarioAjustarReal(semReal, 'm1', 1)?.marcos?.[0]?.real).toBe(5)
    expect(
      visionarioAjustarReal({ marcos: [marco({ id: 'm1', estado: 'fazendo' })] }, 'm1', 1),
    ).toBeNull()
    expect(visionarioAjustarReal(feito, 'outro', 1)).toBeNull()
  })

  test('renegociar pede recado; troca a estimativa (presa) e guarda o recado aparado', () => {
    const work: VisionarioWork = { marcos: [marco({ id: 'm1', estimativa: 2, estado: 'fazendo' })] }
    expect(visionarioRenegociarMarco(work, 'm1', 3, '   ')).toBeNull()
    expect(visionarioRenegociarMarco(work, 'outro', 3, 'chega dia 22')).toBeNull()
    expect(visionarioRenegociarMarco(work, 'm1', 40, '  chega no\tdia 22 ')?.marcos?.[0]).toEqual(
      marco({ id: 'm1', estimativa: 20, estado: 'fazendo', recado: 'chega no dia 22' }),
    )
  })

  test('aprender: aparado, sem repetir (maiúsculas não contam), no teto; tirar', () => {
    const um = visionarioNovoAprender({}, '  curvas com a  Caneta ', 'a1')
    expect(um).toEqual({ aprender: [{ id: 'a1', texto: 'curvas com a Caneta' }] })
    const work: VisionarioWork = { ...um }
    expect(visionarioNovoAprender(work, 'CURVAS COM A CANETA', 'a2')).toBeNull()
    expect(visionarioNovoAprender(work, '  ', 'a2')).toBeNull()
    expect(visionarioNovoAprender(work, 'Sombras', 'a1')).toBeNull()
    expect(visionarioNovoAprender(work, 'Sombras', 'a2')?.aprender?.map((a) => a.texto)).toEqual([
      'curvas com a Caneta',
      'Sombras',
    ])
    const cheio: VisionarioWork = {
      aprender: Array.from({ length: VISIONARIO_WORK_LIMITS.aprender }, (_, i) => ({
        id: `a${i}`,
        texto: `coisa ${i}`,
      })),
    }
    expect(visionarioNovoAprender(cheio, 'mais uma', 'ax')).toBeNull()
    expect(visionarioSemAprender(work, 'a1')).toEqual({ aprender: [] })
    expect(visionarioSemAprender(work, 'nao-existe')).toBeNull()
    // O pedaço passa pelo saneador como está.
    expect(sanitizeVisionarioWork(visionarioNovoAprender({}, 'Luz', 'a1'))).toEqual({
      aprender: [{ id: 'a1', texto: 'Luz' }],
    })
  })
})
