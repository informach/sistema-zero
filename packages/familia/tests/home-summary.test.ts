import { describe, expect, test } from 'bun:test'
import { FALHOU, lido } from '../src/lib/home-data'
import {
  dataDoDia,
  decisoesFrase,
  homeSummary,
  juntarNomes,
  type ResumoCrianca,
  saudacao,
} from '../src/lib/home-summary'

const COURSE = { hasNextLesson: true, courseCount: 1 }

function crianca(
  name: string,
  { lessons = 0, days = 0, stats = true, usage = true } = {},
): ResumoCrianca {
  return {
    name,
    stats: stats ? lido({ week: { lessonsCompleted: lessons } }) : FALHOU,
    usage: usage ? lido({ activeDays: days }) : FALHOU,
  }
}

describe('a frase das decisões', () => {
  test('por extenso até dez, no singular com uma', () => {
    expect(decisoesFrase(0)).toBe('Acompanhe as descobertas da sua família.')
    expect(decisoesFrase(1)).toBe('Uma decisão espera por você.')
    expect(decisoesFrase(2)).toBe('Duas decisões esperam por você.')
    expect(decisoesFrase(3)).toBe('Três decisões esperam por você.')
    expect(decisoesFrase(10)).toBe('Dez decisões esperam por você.')
    expect(decisoesFrase(11)).toBe('11 decisões esperam por você.')
  })

  test('os nomes', () => {
    expect(juntarNomes(['Theo'])).toBe('Theo')
    expect(juntarNomes(['Theo', 'Sofia'])).toBe('Theo e Sofia')
    expect(juntarNomes(['Theo', 'Sofia', 'Lia'])).toBe('Theo, Sofia e Lia')
  })
})

describe('a frase-resumo do Início', () => {
  test('decisões e quem estudou (Inicio)', () => {
    expect(
      homeSummary({
        decisions: 3,
        children: [crianca('Theo', { days: 4 }), crianca('Sofia', { lessons: 2 })],
        course: COURSE,
      }),
    ).toBe('Três decisões esperam por você. Theo e Sofia usaram o Kids nesta semana.')
  })

  test('tudo em dia (InicioEmDia)', () => {
    expect(
      homeSummary({
        decisions: 0,
        children: [crianca('Theo', { days: 4 }), crianca('Sofia', { days: 1 })],
        course: COURSE,
      }),
    ).toBe('Acompanhe as descobertas da sua família. Theo e Sofia usaram o Kids nesta semana.')
  })

  test('uma criança diz em quantos dias (InicioUmaCrianca)', () => {
    expect(
      homeSummary({ decisions: 0, children: [crianca('Theo', { days: 4 })], course: COURSE }),
    ).toBe('Acompanhe as descobertas da sua família. Theo usou o Kids em 4 dias nesta semana.')
    expect(
      homeSummary({ decisions: 0, children: [crianca('Theo', { days: 1 })], course: COURSE }),
    ).toBe('Acompanhe as descobertas da sua família. Theo usou o Kids em 1 dia nesta semana.')
    expect(
      homeSummary({
        decisions: 0,
        children: [crianca('Theo', { lessons: 1, usage: false })],
        course: COURSE,
      }),
    ).toBe('Acompanhe as descobertas da sua família. Theo usou o Kids nesta semana.')
  })

  test('só quem estudou entra', () => {
    expect(
      homeSummary({
        decisions: 1,
        children: [crianca('Theo', { days: 2 }), crianca('Sofia')],
        course: COURSE,
      }),
    ).toBe('Uma decisão espera por você. Theo usou o Kids em 2 dias nesta semana.')
    expect(homeSummary({ decisions: 0, children: [crianca('Sofia')], course: COURSE })).toBe(
      'Acompanhe as descobertas da sua família.',
    )
  })

  test('a criança cuja leitura falhou (InicioIncompleto)', () => {
    expect(
      homeSummary({
        decisions: 0,
        children: [crianca('Theo'), crianca('Sofia', { stats: false })],
        course: COURSE,
      }),
    ).toBe(
      'Acompanhe as descobertas da sua família. A semana de Sofia não carregou, tente de novo daqui a pouco.',
    )
    expect(
      homeSummary({
        decisions: 0,
        children: [crianca('Theo', { stats: false }), crianca('Sofia', { stats: false })],
        course: COURSE,
      }),
    ).toBe(
      'Acompanhe as descobertas da sua família. As semanas de Theo e Sofia não carregaram, tente de novo daqui a pouco.',
    )
  })

  test('as decisões que não carregaram não viram "nada esperando"', () => {
    expect(
      homeSummary({ decisions: null, children: [crianca('Theo', { days: 3 })], course: COURSE }),
    ).toBe('Theo usou o Kids em 3 dias nesta semana.')
  })

  test('sem criança, a linha do curso (InicioSemCrianca)', () => {
    expect(homeSummary({ decisions: 0, children: [], course: COURSE })).toBe(
      'Seu curso continua de onde você parou.',
    )
    expect(
      homeSummary({
        decisions: null,
        children: [],
        course: { hasNextLesson: false, courseCount: 2 },
      }),
    ).toBe('Escolha um dos seus cursos para começar.')
    expect(
      homeSummary({
        decisions: null,
        children: [],
        course: { hasNextLesson: false, courseCount: 0 },
      }),
    ).toBe('Encontre cursos para estudar no seu ritmo em Aprender.')
  })
})

describe('a saudação e a data', () => {
  // 15/12/2026, 15h em São Paulo (18h UTC): uma terça.
  const TERCA_TARDE = new Date('2026-12-15T18:00:00.000Z')

  test('a saudação pela hora de São Paulo, com o apelido', () => {
    expect(saudacao(TERCA_TARDE, 'Mariana')).toBe('Boa tarde, Mariana')
    expect(saudacao(new Date('2026-12-15T11:00:00.000Z'), ' Mariana ')).toBe('Bom dia, Mariana')
    expect(saudacao(new Date('2026-12-16T01:00:00.000Z'), null)).toBe('Boa noite')
  })

  test('o sobretítulo com o dia de São Paulo, sem "-feira"', () => {
    expect(dataDoDia(TERCA_TARDE)).toBe('Terça, 15 de dezembro')
    // 02h UTC do dia 20 ainda é sábado, 19, em São Paulo.
    expect(dataDoDia(new Date('2026-12-20T02:00:00.000Z'))).toBe('Sábado, 19 de dezembro')
    expect(dataDoDia(new Date('2026-12-20T15:00:00.000Z'))).toBe('Domingo, 20 de dezembro')
  })
})
