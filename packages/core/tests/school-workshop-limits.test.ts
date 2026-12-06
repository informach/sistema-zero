import { describe, expect, test } from 'bun:test'
import {
  isSchoolModule,
  SCHOOL_MODULE_LABELS,
  schoolWorkshopLimitsIssue,
  schoolWorkshopLimitsOf,
  schoolWorkshopStudentsFor,
} from '../src/institutions/school'

// As oficinas da escola (proposta Família): módulo do contrato com limites próprios.
const ok = {
  educatorsPerUnit: 4,
  simultaneousRooms: 1,
  formats: ['classroom', 'onsite'],
  studentsPerEncounter: 40,
  endsOn: null,
}
const contract = { startsOn: '2027-02-01', endsOn: '2027-12-20' }

describe('módulo Oficinas do contrato da escola', () => {
  test('é um módulo do contrato, ao lado da Biblioteca Escolar', () => {
    expect(isSchoolModule('oficinas')).toBe(true)
    expect(SCHOOL_MODULE_LABELS.oficinas).toBe('Oficinas')
  })

  test('limites: até 4 educadores, 1 sala, formatos conhecidos e o teto do formato', () => {
    expect(schoolWorkshopLimitsIssue(ok, contract)).toBeNull()
    expect(schoolWorkshopLimitsIssue({ ...ok, educatorsPerUnit: 5 })).toContain('de 1 a 4')
    expect(schoolWorkshopLimitsIssue({ ...ok, simultaneousRooms: 2 })).toContain('uma sala')
    expect(schoolWorkshopLimitsIssue({ ...ok, formats: [] })).toContain('formato')
    expect(schoolWorkshopLimitsIssue({ ...ok, formats: ['live'] })).toContain('formato')
    // Só grupo guiado: até 8 por encontro.
    expect(
      schoolWorkshopLimitsIssue({ ...ok, formats: ['guided_group'], studentsPerEncounter: 9 }),
    ).toContain('até 8')
    expect(schoolWorkshopLimitsIssue({ ...ok, endsOn: '2028-01-10' }, contract)).toContain(
      'dentro do contrato',
    )
    expect(schoolWorkshopLimitsIssue({ ...ok, extra: 1 })).toContain('só os limites')
  })

  test('guarda os formatos em ordem e calcula o alcance de cada formato', () => {
    const limits = schoolWorkshopLimitsOf({ ...ok, formats: ['classroom', 'onsite'] } as never)
    expect(limits.formats).toEqual(['onsite', 'classroom'])
    expect(schoolWorkshopStudentsFor(limits, 'classroom')).toBe(40)
    expect(schoolWorkshopStudentsFor(limits, 'guided_group')).toBe(0)
    expect(
      schoolWorkshopStudentsFor(
        { ...limits, formats: ['guided_group'], studentsPerEncounter: 30 },
        'guided_group',
      ),
    ).toBe(8)
  })
})
