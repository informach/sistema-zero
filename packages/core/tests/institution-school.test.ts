import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  addSchoolDays,
  INSTITUTION_GRADES,
  isHighSchoolGrade,
  isSchoolClassTeacherRole,
  isSchoolContractInForce,
  isSchoolDay,
  isSchoolMonth,
  normalizeSchoolClassName,
  normalizeSchoolStepDetail,
  normalizeSchoolStepTitle,
  normalizeSchoolUnitName,
  normalizeSchoolYearLabel,
  SCHOOL_CONTRACT_NOTICE_DAYS,
  SCHOOL_HIGH_SCHOOL_GRADES,
  schoolChargeDefaultDueOn,
  schoolClassZappyRule,
  schoolContractEndAfterNotice,
  schoolInvoiceKeyRefusal,
  schoolYearTransitionAllowed,
} from '../src/institutions'

/** Sistema Zero Escola, lote E2 (04/12/2026): o vocabulário da escola. */
describe('a escola no core (E2)', () => {
  test('a regra do Zappy: desligada até o 5º, só na aula do 6º ao 9º, a da turma no médio', () => {
    for (const grade of ['ef1', 'ef2', 'ef3', 'ef4', 'ef5'] as const)
      expect(schoolClassZappyRule(grade, null)).toBe('desligado')
    for (const grade of ['ef6', 'ef7', 'ef8', 'ef9'] as const)
      expect(schoolClassZappyRule(grade, null)).toBe('em_aula')
    // Até o 9º, o que vier escolhido não vale (o banco nem aceita gravar).
    expect(schoolClassZappyRule('ef4', 'livre')).toBe('desligado')
    expect(schoolClassZappyRule('ef7', 'livre')).toBe('em_aula')
    expect(schoolClassZappyRule('em1', 'livre')).toBe('livre')
    expect(schoolClassZappyRule('em3', 'desligado')).toBe('desligado')
    expect(schoolClassZappyRule('em2', null)).toBe('em_aula')
    expect(INSTITUTION_GRADES.filter(isHighSchoolGrade)).toEqual([...SCHOOL_HIGH_SCHOOL_GRADES])
  })

  test('o aviso de 90 dias e o dia do calendário', () => {
    expect(SCHOOL_CONTRACT_NOTICE_DAYS).toBe(90)
    expect(schoolContractEndAfterNotice('2027-03-01')).toBe('2027-05-30')
    expect(schoolContractEndAfterNotice('2026-12-04')).toBe('2027-03-04')
    // Com o contrato: o aviso não estica o fim combinado e o fim nunca fica antes do começo.
    const contrato = { startsOn: '2027-02-01', endsOn: '2027-04-30' }
    expect(schoolContractEndAfterNotice('2027-03-01', contrato)).toBe('2027-04-30')
    expect(schoolContractEndAfterNotice('2027-01-10', contrato)).toBe('2027-04-10')
    expect(schoolContractEndAfterNotice('2027-03-01', { ...contrato, endsOn: null })).toBe(
      '2027-05-30',
    )
    expect(
      schoolContractEndAfterNotice('2026-09-01', { startsOn: '2027-02-01', endsOn: null }),
    ).toBe('2027-02-01')
    expect(addSchoolDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(isSchoolDay('2027-02-29')).toBe(false)
    expect(isSchoolDay('2028-02-29')).toBe(true)
    expect(isSchoolDay('2027-2-1')).toBe(false)
    expect(isSchoolDay(20270201)).toBe(false)
    expect(() => addSchoolDays('2027-02-30', 1)).toThrow(RangeError)
  })

  test('o mês da cobrança e o vencimento padrão no dia 10, nunca antes de hoje', () => {
    expect(isSchoolMonth('2027-03')).toBe(true)
    for (const month of ['2027-13', '2027-00', '2027-3', '27-03', null])
      expect(isSchoolMonth(month)).toBe(false)
    expect(schoolChargeDefaultDueOn('2027-03', '2026-12-04')).toBe('2027-03-10')
    expect(schoolChargeDefaultDueOn('2026-12', '2026-12-10')).toBe('2026-12-10')
    // Depois do dia 10, o padrão é hoje: a cobrança nunca nasce vencida.
    expect(schoolChargeDefaultDueOn('2026-12', '2026-12-11')).toBe('2026-12-11')
    expect(schoolChargeDefaultDueOn('2026-10', '2026-12-04')).toBe('2026-12-04')
  })

  test('o ano letivo só anda para a frente; o contrato em vigor é o ativo ou em aviso', () => {
    expect(schoolYearTransitionAllowed('planejado', 'ativo')).toBe(true)
    expect(schoolYearTransitionAllowed('planejado', 'encerrado')).toBe(true)
    expect(schoolYearTransitionAllowed('ativo', 'encerrado')).toBe(true)
    expect(schoolYearTransitionAllowed('ativo', 'ativo')).toBe(true)
    expect(schoolYearTransitionAllowed('ativo', 'planejado')).toBe(false)
    expect(schoolYearTransitionAllowed('encerrado', 'ativo')).toBe(false)
    expect(
      (['rascunho', 'ativo', 'em_aviso', 'encerrado'] as const).map((status) =>
        isSchoolContractInForce(status),
      ),
    ).toEqual([false, true, true, false])
    expect(['professor', 'coordenacao', 'gestao'].map(isSchoolClassTeacherRole)).toEqual([
      true,
      true,
      false,
    ])
  })

  test('os nomes aparados: unidade, ano, turma e passo', () => {
    expect(normalizeSchoolUnitName('  Unidade   Centro ')).toBe('Unidade Centro')
    expect(normalizeSchoolUnitName('X')).toBeNull()
    expect(normalizeSchoolYearLabel(' 2027 ')).toBe('2027')
    expect(normalizeSchoolYearLabel('   ')).toBeNull()
    expect(normalizeSchoolClassName('6º  A')).toBe('6º A')
    expect(normalizeSchoolClassName('x'.repeat(41))).toBeNull()
    expect(normalizeSchoolStepTitle('  Criar as turmas ')).toBe('Criar as turmas')
    expect(normalizeSchoolStepDetail('   ')).toBeNull()
    expect(normalizeSchoolStepDetail(' 88 alunos  nas 4 turmas ')).toBe('88 alunos nas 4 turmas')
  })

  test('G (revisão): a chave da nota fiscal é de um PDF e no formato do armazenamento', () => {
    expect(schoolInvoiceKeyRefusal('admin/attachments/9b1c.pdf')).toBeNull()
    expect(schoolInvoiceKeyRefusal('escolas/ipe/notas/2027-03.PDF')).toBeNull()
    for (const key of ['admin/attachments/9b1c.png', 'admin/attachments/9b1c.bin', 'nota'])
      expect(schoolInvoiceKeyRefusal(key)).toBe('A nota fiscal precisa ser um arquivo PDF.')
    for (const key of [
      '../segredo.pdf',
      '/absoluta.pdf',
      'com espaco.pdf',
      `${'a'.repeat(297)}.pdf`,
    ])
      expect(schoolInvoiceKeyRefusal(key)).toBe('A chave do arquivo da nota não vale.')
  })

  test('o subpath roda no navegador: só tipos do index e do preço, sem zod', () => {
    const source = readFileSync(join(import.meta.dir, '../src/institutions/school.ts'), 'utf8')
    const imports = [...source.matchAll(/^import .* from '([^']+)'/gm)].map((m) => m[1])
    // E3: a vista das vagas vem de `./school-students` (também só o tipo).
    expect(imports).toEqual(['../school-pricing', './index', './school-students'])
    expect(source).toContain(
      "import type { SchoolMonthlyPrice, SchoolPriceBand } from '../school-pricing'",
    )
    expect(source).toContain("import type { SchoolSeatsView } from './school-students'")
  })
})
