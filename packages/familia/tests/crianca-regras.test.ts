import { describe, expect, test } from 'bun:test'
import type { ParentConsentOverviewItem } from '@sistemazero/core/consents'
import {
  CHILD_TABS,
  childEditHref,
  childHref,
  childPlaceOf,
  childTabOf,
} from '../src/app/(app)/minha-familia/parent-routes'
import {
  autorizacaoQueMudou,
  autorizacoesQueMudaram,
  dataDaDecisao,
  estadoDaAutorizacao,
  filtrarAutorizacoes,
  filtrosDisponiveis,
  ondeVale,
  ordenarAutorizacoes,
  paragrafos,
  paragrafosNovos,
  paraQueServe,
  versaoRotulo,
} from '../src/lib/crianca-autorizacoes'
import {
  abaPermitida,
  abasPermitidas,
  juntarTextosEDesenhos,
  permissoesDaGuarda,
  TODAS_AS_PERMISSOES,
} from '../src/lib/crianca-data'
import {
  dataPorExtenso,
  FAIXAS_DA_CRIANCA,
  faixasVizinhas,
  fraseDaProximaFaixa,
  proximaFaixa,
  proximaFaixaDaCrianca,
} from '../src/lib/crianca-faixa'
import {
  barrasDaSemana,
  botaoDoLimite,
  fraseDoRestante,
  hojeDeLimite,
  LIMITE_OUTROS,
  limiteRotulo,
  mediaDosDiasDeUso,
  periodoDaSemana,
  proximoEnvio,
  restanteHoje,
  TOCO,
} from '../src/lib/crianca-tempo'
import { formatAccessShortDate } from '../src/lib/study-access-view'
import { autorizacoesDoTheo, guardaDoTheo, THEO } from './fixtures/crianca-pagina'

// As regras puras da página da criança (Mesa da família, lote 3).

describe('os endereços da página da criança', () => {
  test('quatro abas; os nomes de antes caem no lugar novo', () => {
    expect(CHILD_TABS).toEqual(['semana', 'criacoes', 'limites', 'autorizacoes', 'perfil'])
    expect(childHref(THEO)).toBe(`/minha-familia/crianca/${THEO}`)
    expect(childHref(THEO, 'aparelhos')).toBe(`/minha-familia/crianca/${THEO}?aba=limites`)
    expect(childHref(THEO, 'autorizacoes')).toBe(`/minha-familia/crianca/${THEO}?aba=autorizacoes`)
    expect(childEditHref(THEO)).toBe(`/minha-familia/crianca/${THEO}?aba=perfil`)
  })

  test('a escola e o pedido do Mural só valem na Semana', () => {
    expect(childHref(THEO, 'escola')).toBe(`/minha-familia/crianca/${THEO}?onde=escola`)
    expect(childHref(THEO, 'semana', undefined, { onde: 'escola' })).toBe(
      `/minha-familia/crianca/${THEO}?onde=escola`,
    )
    expect(childHref(THEO, 'limites', undefined, { onde: 'escola', pedido: 'p' })).toBe(
      `/minha-familia/crianca/${THEO}?aba=limites`,
    )
    expect(childHref(THEO, undefined, 'aula-1', { pedido: 'p1' })).toBe(
      `/minha-familia/crianca/${THEO}?pedido=p1&aluno=aula-1`,
    )
    expect(childPlaceOf('escola', null)).toBe('escola')
    expect(childPlaceOf('semana', 'escola')).toBe('escola')
    expect(childPlaceOf('semana', 'qualquer')).toBe('casa')
    expect(childTabOf('autorizacoes')).toBe('autorizacoes')
  })
})

describe('quem vê o quê', () => {
  test('o perfil de antes tem todas as abas; a guarda nova, as das permissões', () => {
    expect(abasPermitidas(TODAS_AS_PERMISSOES, false)).toEqual([
      'semana',
      'criacoes',
      'limites',
      'autorizacoes',
      'perfil',
    ])
    const acompanha = permissoesDaGuarda(guardaDoTheo('companion', ['read_progress']))
    expect(acompanha).toMatchObject({
      semana: true,
      organiza: false,
      decide: false,
      principal: false,
    })
    expect(abasPermitidas(acompanha, false)).toEqual(['semana', 'criacoes', 'perfil'])
    const organiza = permissoesDaGuarda(guardaDoTheo('companion', ['organize_activities']))
    expect(abasPermitidas(organiza, false)).toEqual(['limites', 'perfil'])
    // A escola abre a Semana (pela escola) a quem não acompanha em casa.
    expect(abasPermitidas(organiza, true)).toEqual(['semana', 'limites', 'perfil'])
    const decide = permissoesDaGuarda(guardaDoTheo('principal', ['manage_consents']))
    expect(decide.principal).toBe(true)
    expect(abasPermitidas(decide, false)).toEqual(['limites', 'autorizacoes', 'perfil'])
    expect(abasPermitidas(permissoesDaGuarda(guardaDoTheo('companion', [])), false)).toEqual([
      'perfil',
    ])
  })

  test('a aba pedida fora do alcance vira a primeira permitida', () => {
    expect(abaPermitida('autorizacoes', ['semana', 'perfil'])).toBe('semana')
    expect(abaPermitida('perfil', ['semana', 'perfil'])).toBe('perfil')
    expect(abaPermitida('limites', [])).toBe('perfil')
  })
})

describe('as anotações das aulas', () => {
  const nota = (lessonId: string, kind: string, updatedAt: string) =>
    ({
      lessonId,
      lessonTitle: 'Aula',
      courseTitle: 'Curso',
      sectionTitle: null,
      kind,
      text: 'texto',
      spoken: false,
      updatedAt,
    }) as never
  const desenho = (lessonId: string, kind: string, updatedAt: string) =>
    ({
      lessonId,
      lessonTitle: 'Aula do desenho',
      courseTitle: 'Curso',
      kind,
      width: 160,
      height: 100,
      updatedAt,
      url: 'https://cdn.test/d.png',
    }) as never

  test('o desenho entra na anotação da mesma aula e do mesmo tipo; o resto vira linha própria', () => {
    const lista = juntarTextosEDesenhos(
      [nota('a', 'aprendi', '2026-12-10T10:00:00Z'), nota('b', 'reflexao', '2026-12-12T10:00:00Z')],
      [
        desenho('a', 'aprendi', '2026-12-10T10:00:00Z'),
        desenho('c', 'reflexao', '2026-12-14T10:00:00Z'),
      ],
    )
    expect(lista.map((item) => [item.lessonId, item.text, item.drawing !== null])).toEqual([
      ['c', null, true],
      ['b', 'texto', false],
      ['a', 'texto', true],
    ])
    expect(lista[0]?.lessonTitle).toBe('Aula do desenho')
  })
})

describe('o tempo', () => {
  test('os rótulos do limite e o botão aceso', () => {
    expect([null, 30, 60, 90, 120, 135].map(limiteRotulo)).toEqual([
      'Sem limite',
      '30 min',
      '1 h',
      '1 h 30',
      '2 h',
      '2 h 15',
    ])
    expect(botaoDoLimite(90)).toBe(90)
    expect(botaoDoLimite(null)).toBeNull()
    expect(botaoDoLimite(135)).toBe('outro')
    expect(LIMITE_OUTROS[0]).toBe(15)
    expect(LIMITE_OUTROS.at(-1)).toBe(720)
    expect(LIMITE_OUTROS.every((minutos) => minutos % 15 === 0)).toBe(true)
  })

  test('as barras dos 7 dias terminam hoje; dia sem registro é dia sem uso', () => {
    const barras = barrasDaSemana(
      [
        { day: '2026-12-13', seconds: 1800 },
        { day: '2026-12-15', seconds: 3600 },
        { day: '2026-12-01', seconds: 99_999 },
      ],
      '2026-12-15',
    )
    expect(barras.map((barra) => barra.rotulo)).toEqual([
      'qua',
      'qui',
      'sex',
      'sáb',
      'dom',
      'seg',
      'hoje',
    ])
    expect(barras.map((barra) => barra.altura)).toEqual([TOCO, TOCO, TOCO, TOCO, 0.5, TOCO, 1])
    expect(barras.filter((barra) => barra.hoje).map((barra) => barra.dia)).toEqual(['2026-12-15'])
    expect(barrasDaSemana([], '2026-12-15').every((barra) => barra.altura === TOCO)).toBe(true)
  })

  test('hoje, a média e o que sobra', () => {
    expect(hojeDeLimite({ todaySeconds: 3240 }, 90)).toBe('Hoje 54 min de 1 h 30')
    expect(hojeDeLimite({ todaySeconds: 3240 }, null)).toBe('Hoje 54 min')
    expect(mediaDosDiasDeUso({ weekSeconds: 4 * 2880, activeDays: 4 })).toBe(
      'média de 48 min nos dias de uso',
    )
    expect(mediaDosDiasDeUso({ weekSeconds: 0, activeDays: 0 })).toBeNull()
    expect(restanteHoje({ todaySeconds: 3240 }, 90)).toBe(36 * 60)
    expect(restanteHoje({ todaySeconds: 9000 }, 90)).toBe(0)
    expect(restanteHoje({ todaySeconds: 10 }, null)).toBeNull()
    expect(fraseDoRestante(36 * 60)).toBe('hoje ainda tem 36 min')
    expect(fraseDoRestante(0)).toBe('o tempo de hoje já acabou')
    expect(fraseDoRestante(null)).toBeNull()
  })

  test('a semana em palavras e o próximo resumo por e-mail', () => {
    expect(periodoDaSemana('2026-12-15')).toBe('de 9 a 15 de dezembro')
    expect(periodoDaSemana('2026-12-04')).toBe('de 28 de novembro a 4 de dezembro')
    expect(periodoDaSemana('2027-01-02')).toBe('de 27 de dezembro a 2 de janeiro')
    expect(proximoEnvio('2026-12-18T20:00:00.000Z')).toBe(
      'O próximo sai na sexta-feira, 18 de dezembro.',
    )
    expect(proximoEnvio('2026-12-19T20:00:00.000Z')).toBe(
      'O próximo sai no sábado, 19 de dezembro.',
    )
    expect(proximoEnvio(null)).toBeNull()
    expect(proximoEnvio('não é data')).toBeNull()
  })

  test('a data curta dos aparelhos usa o dia de São Paulo e o ano da referência', () => {
    const agora = new Date('2026-12-22T12:00:00Z')
    expect(formatAccessShortDate('2026-12-22T03:00:00Z', agora)).toBe('hoje')
    expect(formatAccessShortDate('2026-12-22T02:59:59Z', agora)).toBe('ontem')
    expect(formatAccessShortDate('2026-12-20T12:00:00Z', agora)).toBe('20 dez')
    expect(formatAccessShortDate('2025-12-20T12:00:00Z', agora)).toBe('20 dez 2025')
  })
})

describe('a faixa', () => {
  test('três faixas vizinhas, sem a faixa adulta', () => {
    expect(FAIXAS_DA_CRIANCA).not.toContain('realizador')
    expect(faixasVizinhas('explorador').map((item) => [item.band, item.atual])).toEqual([
      ['faisca', false],
      ['explorador', true],
      ['construtor', false],
    ])
    expect(faixasVizinhas('faisca').map((item) => item.band)).toEqual([
      'faisca',
      'explorador',
      'construtor',
    ])
    expect(faixasVizinhas('visionario').map((item) => item.band)).toEqual([
      'inventor',
      'arquiteto',
      'visionario',
    ])
  })

  test('a próxima faixa pela idade; a da turma e a última de criança não prometem data', () => {
    const proxima = proximaFaixa({ band: 'explorador', source: 'age' }, '2018-05-20', '2026-12-15')
    expect(proxima).toEqual({ band: 'construtor', idade: 9, em: '2027-05-20' })
    expect(proxima && fraseDaProximaFaixa(proxima)).toBe(
      'Passa para a faixa Construtor aos 9 anos.',
    )
    expect(proximaFaixa({ band: 'explorador', source: 'age' }, null, '2026-12-15')?.em).toBeNull()
    expect(proximaFaixa({ band: 'explorador', source: 'class' }, '2018-05-20', '2026-12-15')).toBe(
      null,
    )
    expect(proximaFaixa({ band: 'visionario', source: 'age' }, '2011-01-01', '2026-12-15')).toBe(
      null,
    )
    expect(dataPorExtenso('2028-03-08')).toBe('8 de março de 2028')
  })

  test('no cabeçalho: sem retrato, só com a faixa da idade pela data de nascimento', () => {
    expect(
      proximaFaixaDaCrianca({ band: 'explorador', birthDate: '2018-05-20' }, null, '2026-12-15')
        ?.band,
    ).toBe('construtor')
    // A faixa da turma (diferente da idade) não diz quando muda.
    expect(
      proximaFaixaDaCrianca({ band: 'construtor', birthDate: '2018-05-20' }, null, '2026-12-15'),
    ).toBeNull()
    expect(proximaFaixaDaCrianca({ band: 'explorador', birthDate: null }, null, '2026-12-15')).toBe(
      null,
    )
  })
})

describe('as autorizações', () => {
  const linhas = autorizacoesDoTheo().items as readonly ParentConsentOverviewItem[]

  test('plataforma, depois oficinas, depois escola; os filtros só com linha deles', () => {
    const ordem = ordenarAutorizacoes(linhas).map((item) => item.context.kind)
    expect(ordem.indexOf('workshop_session')).toBeGreaterThan(ordem.lastIndexOf('platform'))
    expect(filtrosDisponiveis(linhas)).toEqual(['todas', 'oficinas'])
    expect(
      filtrarAutorizacoes(linhas, 'oficinas').every(
        (item) => item.context.kind === 'workshop_session',
      ),
    ).toBe(true)
    expect(filtrarAutorizacoes(linhas, 'escola')).toEqual([])
    expect(filtrarAutorizacoes(linhas, 'todas')).toHaveLength(linhas.length)
  })

  test('onde vale, o estado em palavras e para que serve, sem gênero', () => {
    expect(ondeVale({ context: { kind: 'platform' }, contextName: null } as never)).toBe(
      'Para toda a plataforma',
    )
    expect(ondeVale({ context: { kind: 'workshop_session' }, contextName: 'X' } as never)).toBe(
      'Oficina',
    )
    expect(ondeVale({ context: { kind: 'institution' }, contextName: 'Ipê' } as never)).toBe(
      'Escola: Ipê',
    )
    expect(ondeVale({ context: { kind: 'institution' }, contextName: null } as never)).toBe(
      'Escola',
    )
    expect(estadoDaAutorizacao({ state: 'pending', versionChanged: true } as never)).toEqual({
      rotulo: 'Aguardando sua decisão',
      tom: 'atencao',
    })
    expect(estadoDaAutorizacao({ state: 'denied', versionChanged: false } as never).rotulo).toBe(
      'Não autorizado',
    )
    expect(paraQueServe('live_camera', 'Theo')).toBe(
      'A turma vê o rosto de Theo durante o encontro.',
    )
    expect(paraQueServe('support_access', 'Theo')).toContain('30 minutos')
  })

  test('o que mudou: a da plataforma primeiro, e quantas pedem decisão', () => {
    expect(autorizacaoQueMudou(linhas)?.purpose).toBe('social_publication')
    expect(autorizacoesQueMudaram(linhas)).toBe(1)
    expect(autorizacaoQueMudou([])).toBeNull()
    const soOficina = [
      { versionChanged: true, context: { kind: 'workshop_session', sessionId: 's' } },
    ] as unknown as ParentConsentOverviewItem[]
    expect(autorizacaoQueMudou(soOficina)).toBe(soOficina[0] ?? null)
  })

  test('a versão, a data da decisão e o antes e agora', () => {
    expect(versaoRotulo('2026-08-10T12:00:00Z', '3')).toBe('versão de agosto')
    expect(versaoRotulo(null, '3')).toBe('versão 3')
    expect(dataDaDecisao('2026-12-12T15:00:00Z')).toBe('12 de dez. de 2026')
    expect(paragrafosNovos('Um.\n\nDois  antigo.', 'Um.\n\nDois novo.\r\n\r\nTrês.')).toEqual([
      { texto: 'Um.', novo: false },
      { texto: 'Dois novo.', novo: true },
      { texto: 'Três.', novo: true },
    ])
    expect(paragrafosNovos(null, 'Só.\n\nAgora.')).toEqual([
      { texto: 'Só.', novo: false },
      { texto: 'Agora.', novo: false },
    ])
    expect(paragrafos('A\n \nB\n\n')).toEqual(['A', 'B'])
  })
})
