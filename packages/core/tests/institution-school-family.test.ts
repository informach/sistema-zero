import { describe, expect, test } from 'bun:test'
import {
  parseParentChildSchool,
  parseSchoolFamilyChild,
  SCHOOL_FAMILY_ACTIVITIES_MAX,
} from '../src/institutions'

// Lote F (Família com escola): as duas leituras que o Família faz da escola do filho. Fora da forma,
// `null`: a tela diz que não deu para ler, nunca que o filho não está numa escola.

const activity = {
  activityId: '3f0d0a62-4b8e-4b8f-9a0e-1f5a6d7c8b9a',
  title: 'A luz do farol',
  parentTitle: 'A Chave do Farol',
  kind: 'jornada_aula',
  number: 3,
  status: 'ativa',
  dueAt: '2027-03-17T03:00:00.000Z',
  dueOn: '2027-03-16',
  mayContinueAtHome: true,
  receivedAt: '2027-03-02T13:00:00.000Z',
  endedAt: null,
}
const enrollment = {
  institutionName: 'Escola Ipê Amarelo',
  unitName: 'Unidade Centro',
  className: '5º ano B',
  grade: 'ef5',
  teacherNames: ['Paula Ribeiro'],
  activeSince: '2027-02-02T12:00:00.000Z',
  activities: [activity],
}

describe('a escola do filho, como a família lê', () => {
  test('a resposta inteira passa; lista vazia é "não está numa escola"', () => {
    expect(parseSchoolFamilyChild({ school: { enrollments: [enrollment] } })).toEqual({
      enrollments: [enrollment],
    } as never)
    expect(parseSchoolFamilyChild({ school: { enrollments: [] } })).toEqual({ enrollments: [] })
  })

  test('fora da forma, nada', () => {
    for (const bad of [
      null,
      {},
      { school: null },
      { school: { enrollments: 'x' } },
      { school: { enrollments: [{ ...enrollment, grade: 'ef10' }] } },
      { school: { enrollments: [{ ...enrollment, teacherNames: [''] }] } },
      {
        school: { enrollments: [{ ...enrollment, activities: [{ ...activity, kind: 'plano' }] }] },
      },
      {
        school: {
          enrollments: [{ ...enrollment, activities: [{ ...activity, status: 'rascunho' }] }],
        },
      },
      {
        school: {
          enrollments: [
            {
              ...enrollment,
              activities: Array.from({ length: SCHOOL_FAMILY_ACTIVITIES_MAX + 1 }, () => activity),
            },
          ],
        },
      },
    ])
      expect(parseSchoolFamilyChild(bad)).toBeNull()
  })
})

describe('a vaga da escola nas chaves dos pais', () => {
  test('a vaga com a regra do Zappy; ausente ou torta, nada', () => {
    expect(parseParentChildSchool({ aiChat: false, reason: 'ano' })).toEqual({
      aiChat: false,
      reason: 'ano',
    })
    expect(parseParentChildSchool({ aiChat: true, reason: null })).toEqual({
      aiChat: true,
      reason: null,
    })
    expect(parseParentChildSchool(undefined)).toBeNull()
    expect(parseParentChildSchool({ aiChat: 'nao', reason: null })).toBeNull()
    expect(parseParentChildSchool({ aiChat: false, reason: 'outra' })).toBeNull()
  })
})
