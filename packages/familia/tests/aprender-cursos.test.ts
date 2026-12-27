import { describe, expect, test } from 'bun:test'
import type { CourseNextStepEntry } from '@sistemazero/core/learning-identity'
import {
  andamentoDaTrilha,
  andamentoDoCurso,
  anotacoesDoCurso,
  aulasDoCursoComEstado,
  cursosParaVoce,
  estadoDoPasso,
  filtrarPorAcesso,
  filtrarPorBusca,
  filtroDeAcesso,
  gomosDaAula,
  linhaDaNota,
  linhasDoPasso,
  ordemDeContinuar,
  ordemDosCursos,
  outrasTrilhas,
  passoAtual,
  percentual,
  temLegenda,
  textosDaParte,
  tomDaTrilha,
} from '../src/lib/aprender-cursos'
import {
  aulaDeExemplo,
  CURSOS,
  cursoDeExemplo,
  TRILHA_CASA,
  trilhaDeExemplo,
} from './fixtures/aprender-cursos-exemplo'

// As regras puras das telas de cursos (Mesa da família, lote 4: Aprender, Trilha, Curso e Aula),
// com os dados de exemplo das pranchas.

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

function nota(
  courseId: string,
  courseSlug: string,
  extra: Partial<CourseNextStepEntry> = {},
): CourseNextStepEntry {
  return {
    kind: 'onde_parei',
    courseId,
    courseSlug,
    courseTitle: 'Curso',
    lessonId: null,
    lessonNumber: null,
    lessonTitle: null,
    text: 'Anotado',
    spoken: false,
    updatedAt: '2026-12-18T13:00:00.000Z',
    doneAt: null,
    ...extra,
  }
}

describe('Aprender', () => {
  test('a anotação diz a aula e o dia como a prancha', () => {
    const agora = new Date('2026-12-21T15:00:00.000Z')
    expect(
      linhaDaNota({ text: 'x', lessonNumber: 4, updatedAt: '2026-12-18T13:00:00.000Z' }, agora),
    ).toBe('Sua anotação na aula 4, sexta-feira')
    expect(
      linhaDaNota({ text: 'x', lessonNumber: null, updatedAt: '2026-12-21T10:00:00.000Z' }, agora),
    ).toBe('Sua anotação, hoje')
  })

  test('"Continue assistindo" põe primeiro o curso com a anotação mais recente', () => {
    const [vilao, tecnologia] = CURSOS
    if (!vilao || !tecnologia) throw new Error('exemplo incompleto')
    const entries = [
      nota(vilao.courseId, vilao.courseSlug, { updatedAt: '2026-12-10T10:00:00.000Z' }),
      nota(tecnologia.courseId, tecnologia.courseSlug, { updatedAt: '2026-12-18T10:00:00.000Z' }),
    ]
    expect(ordemDeContinuar([vilao, tecnologia], entries).map((c) => c.title)).toEqual([
      tecnologia.title,
      vilao.title,
    ])
    // Sem a leitura das anotações, a ordem do catálogo.
    expect(ordemDeContinuar([vilao, tecnologia], null)).toEqual([vilao, tecnologia])
  })

  test('"Cursos para você" alterna responsáveis e adulto e deixa de fora o que a conta não tem', () => {
    expect(cursosParaVoce(CURSOS).map((c) => c.courseSlug)).toEqual([
      'transformando-o-vilao-em-aliado',
      'tecnologia-para-aprender-a-vida-toda',
      'frustracoes-e-crises',
      'educacao-financeira',
    ])
    expect(cursosParaVoce(CURSOS, 3)).toHaveLength(3)
  })

  test('os filtros de "Todos os cursos" vêm da URL', () => {
    expect(filtroDeAcesso(null, null)).toBe('todos')
    expect(filtroDeAcesso('liberados', null)).toBe('liberados')
    expect(filtroDeAcesso(null, 'minha-lista')).toBe('lista')
    expect(filtroDeAcesso('qualquer', null)).toBe('todos')
    expect(ordemDosCursos('az')).toBe('az')
    expect(ordemDosCursos(null)).toBe('recentes')
    const salvos = new Set([CURSOS[3]?.courseId ?? ''])
    expect(filtrarPorAcesso(CURSOS, 'lista', salvos).map((c) => c.courseSlug)).toEqual([
      'educacao-financeira',
    ])
    expect(filtrarPorAcesso(CURSOS, 'liberados', salvos).some((c) => !c.hasAccess)).toBe(false)
    expect(filtrarPorAcesso(CURSOS, 'todos', salvos)).toHaveLength(CURSOS.length)
  })

  test('a busca aceita palavras sem acentos e respeita o acesso selecionado', () => {
    const meus = filtrarPorAcesso(CURSOS, 'liberados', new Set())
    expect(filtrarPorBusca(meus, ' VILAO ').map((c) => c.courseSlug)).toEqual([
      'transformando-o-vilao-em-aliado',
    ])
    expect(filtrarPorBusca(meus, 'Criar jogos com a família')).toHaveLength(0)
    expect(filtrarPorBusca(meus, '  ')).toEqual(meus)
    expect(filtrarPorBusca(meus, 'quiz')).toHaveLength(1)
  })

  test('o andamento de cada curso: travado, concluído, em andamento ou a começar', () => {
    expect(CURSOS.map((course) => andamentoDoCurso(course).kind)).toEqual([
      'andamento',
      'andamento',
      'concluido',
      'comecar',
      'travado',
    ])
    expect(andamentoDoCurso(CURSOS[0] as (typeof CURSOS)[number])).toEqual({
      kind: 'andamento',
      feitas: 4,
      total: 7,
      percent: 57,
    })
  })

  test('a trilha diz o que já foi feito, sem inventar zero', () => {
    expect(andamentoDaTrilha({ done: 2, total: 5 })).toBe('Você já fez 2 de 5')
    expect(andamentoDaTrilha({ done: 0, total: 5 })).toBe('Ainda não começou')
    expect(percentual(2, 5)).toBe(40)
    expect(percentual(3, 0)).toBe(0)
    expect(tomDaTrilha('criacao-de-jogos', 3)).toBe('criar')
  })
})

describe('Trilha', () => {
  const { track, outras } = trilhaDeExemplo()

  test('o passo atual e o estado de cada passo, por extenso', () => {
    const atual = passoAtual(track.items)
    expect(atual).toBe(2)
    expect(track.items.map((item, index) => estadoDoPasso(item, index, atual))).toEqual([
      'feito',
      'feito',
      'em-andamento',
      'a-fazer',
      'a-fazer',
    ])
    // O primeiro não feito e não começado é "A seguir".
    expect(estadoDoPasso({ done: false, lessons: { done: 0, total: 5 } }, 3, 3)).toBe('a-seguir')
    expect(passoAtual([{ done: true }])).toBe(-1)
  })

  test('as linhas de cada passo', () => {
    expect(track.items.map(linhasDoPasso)).toEqual([
      { kicker: 'Curso · 7 aulas', linha: 'com Helena' },
      { kicker: 'Atividade da Biblioteca', linha: 'Para fazer junto com a criança' },
      { kicker: 'Curso · 8 aulas', linha: 'com Júlio · 1 de 8 aulas' },
      { kicker: 'Curso · 5 aulas', linha: 'com Vivianne Lima' },
      { kicker: 'Curso · 20 aulas', linha: 'com Equipe Sistema Zero' },
    ])
  })

  test('"Outras trilhas" tira a aberta e as vazias', () => {
    expect(outrasTrilhas(outras, TRILHA_CASA).map((t) => t.name)).toEqual([
      'Apoiar a preparação matemática',
      'Criação de Jogos',
    ])
    expect(outrasTrilhas(null, TRILHA_CASA)).toEqual([])
  })
})

describe('Curso e aula', () => {
  test('as aulas do curso com o estado e o número contado no curso', () => {
    const course = cursoDeExemplo()
    const [modulo] = aulasDoCursoComEstado(course, id(105))
    expect(modulo?.aulas.map((aula) => `${aula.number}:${aula.estado}`)).toEqual([
      '1:feita',
      '2:feita',
      '3:feita',
      '4:feita',
      '5:aqui',
      '6:aberta',
      '7:aberta',
    ])
  })

  test('as duas anotações da aula vêm do tipo certo', () => {
    const course = { courseId: id(1), courseSlug: 'vilao' }
    expect(
      anotacoesDoCurso(
        [
          nota(id(1), 'vilao', { text: 'Parei aqui' }),
          nota(id(1), 'vilao', { kind: 'ideia', text: 'Tentar no café' }),
          nota(id(2), 'outro', { kind: 'ideia', text: 'De outro curso' }),
        ],
        course,
      ),
    ).toEqual({ ondeParei: 'Parei aqui', ideia: 'Tentar no café' })
    expect(anotacoesDoCurso([], course)).toEqual({ ondeParei: null, ideia: null })
  })

  test('os gomos, a legenda e o que o "Ouvir" lê na parte aberta', () => {
    const { lesson } = aulaDeExemplo()
    const sections = lesson.sectionProgress?.sections ?? []
    expect(gomosDaAula(sections, 1)).toEqual(['feita', 'aqui', 'depois', 'depois'])
    expect(temLegenda(lesson, 1)).toBe(true)
    expect(temLegenda(lesson, 0)).toBe(false)
    const textos = textosDaParte(lesson, 1)
    expect(textos[0]).toBe('A frase de acolhimento')
    expect(textos.join(' ')).toContain('Para levar: acolher primeiro, combinar depois.')
    expect(textos.join(' ')).not.toMatch(/[*>]/)
  })
})
