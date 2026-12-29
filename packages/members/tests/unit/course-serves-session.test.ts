import { describe, expect, test } from 'bun:test'
import {
  type CourseSession,
  courseServesSession,
} from '../../src/domain/course/course-distribution'

/** Jornada única (J4c): onde vale cada curso, pela sessão atestada (app, sujeito, equipe). */
const child: CourseSession = { app: 'kids', subjectKind: 'learner_profile', schoolStaff: false }
const familyAdult: CourseSession = {
  app: 'familia',
  subjectKind: 'adult_account',
  schoolStaff: false,
}
const kidsParent: CourseSession = { app: 'kids', subjectKind: 'adult_account', schoolStaff: false }
const teacher: CourseSession = { app: 'escola', subjectKind: 'adult_account', schoolStaff: true }
const exTeacher: CourseSession = { ...teacher, schoolStaff: false }
const oldToken: CourseSession = { app: null, subjectKind: 'adult_account', schoolStaff: false }

const kids = { audience: 'kids' as const, learner: 'child' as const }
const adult = { audience: 'adult' as const, learner: 'child' as const }

describe('curso pela sessão (J4c)', () => {
  test('a Jornada compartilhada serve a criança no Kids e o adulto no Família e no Escola', () => {
    const course = { ...kids, origin: 'shared_journey' as const, destination: null }
    expect(courseServesSession(course, child)).toBe(true)
    expect(courseServesSession(course, familyAdult)).toBe(true)
    expect(courseServesSession(course, teacher)).toBe(true)
    expect(courseServesSession(course, kidsParent)).toBe(false)
    expect(courseServesSession(course, { ...child, app: 'familia' })).toBe(false)
    // Sem o app, a régua do público: só a criança.
    expect(courseServesSession(course, oldToken)).toBe(false)
    expect(courseServesSession(course, { ...child, app: null })).toBe(true)
  })

  test('a cópia da Jornada só serve o adulto no Família', () => {
    const course = { ...adult, origin: 'journey_copy' as const, destination: 'familia' as const }
    expect(courseServesSession(course, familyAdult)).toBe(true)
    expect(courseServesSession(course, oldToken)).toBe(true)
    expect(courseServesSession(course, teacher)).toBe(false)
    expect(courseServesSession(course, child)).toBe(false)
  })

  test('o curso específico só vale no app de destino; o do Escola exige o vínculo de equipe', () => {
    const escola = { ...adult, origin: 'app_specific' as const, destination: 'escola' as const }
    expect(courseServesSession(escola, teacher)).toBe(true)
    expect(courseServesSession(escola, exTeacher)).toBe(false)
    expect(courseServesSession(escola, familyAdult)).toBe(false)
    const familia = { ...adult, origin: 'app_specific' as const, destination: 'familia' as const }
    expect(courseServesSession(familia, familyAdult)).toBe(true)
    expect(courseServesSession(familia, teacher)).toBe(false)
    const kidsOnly = { ...kids, origin: 'app_specific' as const, destination: 'kids' as const }
    expect(courseServesSession(kidsOnly, child)).toBe(true)
    expect(courseServesSession(kidsOnly, familyAdult)).toBe(false)
  })

  test('o curso para pais segue aberto ao responsável no Kids; token antigo e curso sem distribuição não mudam', () => {
    const parents = {
      audience: 'kids' as const,
      learner: 'parents' as const,
      origin: 'app_specific' as const,
      destination: 'familia' as const,
    }
    expect(courseServesSession(parents, kidsParent)).toBe(true)
    expect(courseServesSession(parents, familyAdult)).toBe(true)
    expect(courseServesSession(parents, child)).toBe(false)
    // O curso do Escola não tem régua de público: sem o app e o vínculo, fecha.
    const escola = { ...adult, origin: 'app_specific' as const, destination: 'escola' as const }
    expect(courseServesSession(escola, oldToken)).toBe(false)
    expect(courseServesSession(kids, familyAdult)).toBe(true)
  })
})
