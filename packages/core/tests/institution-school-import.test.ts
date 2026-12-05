import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  formatSchoolCsv,
  isSchoolEnrollmentOpen,
  normalizeSchoolGuardianEmail,
  normalizeSchoolLearnerName,
  normalizeSchoolRegistrationNumber,
  parseSchoolBirthDate,
  parseSchoolImportCsv,
  SCHOOL_ENROLLMENT_STATUSES,
  SCHOOL_IMPORT_COLUMNS,
  SCHOOL_IMPORT_HEADER_NAMES,
  SCHOOL_IMPORT_MAX_ROWS,
  SCHOOL_IMPORT_ROW_OUTCOMES,
  schoolClassMatchKey,
  schoolCsvCell,
  schoolImportSummary,
  schoolLearnerNameKey,
  schoolLearnerStableKey,
  schoolRecordsDeleteAfter,
  schoolSeatsView,
} from '../src/institutions'

const HOJE = '2026-12-04'

function ler(text: string) {
  const parsed = parseSchoolImportCsv(text, { today: HOJE })
  if (!parsed.ok) throw new Error(parsed.error)
  return parsed
}

function recusa(text: string): string {
  const parsed = parseSchoolImportCsv(text, { today: HOJE })
  if (parsed.ok) throw new Error('deveria recusar')
  return parsed.error
}

/** Sistema Zero Escola, lote E3 (04/12/2026): a planilha da secretaria e a matrícula na turma. */
describe('a leitura da planilha (E3)', () => {
  test('separada por ponto e vírgula, com BOM, CRLF e os títulos em português', () => {
    const parsed = ler(
      '﻿Nome;Turma;Data de nascimento;E-mail do responsável\r\n' +
        'Theo Almeida Costa;5º B;14/03/2016;Mariana.Costa@Email.com\r\n' +
        'Bruno Tavares;5º B;21/08/2016;\r\n',
    )
    expect(parsed.separator).toBe(';')
    expect(parsed.columns).toEqual(['nome', 'turma', 'nascimento', 'email'])
    expect(parsed.ignoredColumns).toEqual([])
    expect(parsed.rows).toEqual([
      {
        line: 2,
        fullName: 'Theo Almeida Costa',
        className: '5º B',
        birthDate: '2016-03-14',
        birthDateText: '14/03/2016',
        guardianEmail: 'mariana.costa@email.com',
        registrationNumber: null,
        issues: [],
        nameKey: 'nome:theo almeida costa|2016-03-14',
        stableKey: 'nome:theo almeida costa|2016-03-14',
        duplicateOf: null,
      },
      expect.objectContaining({
        line: 3,
        fullName: 'Bruno Tavares',
        guardianEmail: null,
        issues: [],
        stableKey: 'nome:bruno tavares|2016-08-21',
      }),
    ])
  })

  test('separada por vírgula, com aspas, aspas dobradas e quebra de linha dentro das aspas', () => {
    const parsed = ler(
      'nome,turma,nascimento,email\n' +
        '"Costa, Theo Almeida",5º B,14/03/2016,mae@x.com\n' +
        '"Ana ""Nina"" Prado","6º\nA",30/01/2015,\n' +
        '\n' +
        'Yasmin Rocha,6º A,11/05/2015,\n',
    )
    expect(parsed.separator).toBe(',')
    expect(parsed.rows.map((r) => [r.line, r.fullName, r.className])).toEqual([
      [2, 'Costa, Theo Almeida', '5º B'],
      [3, 'Ana "Nina" Prado', '6º A'],
      // A linha em branco é pulada; a contagem das linhas segue a do arquivo.
      [6, 'Yasmin Rocha', '6º A'],
    ])
  })

  test('as colunas a mais são ignoradas (o Sistema Zero guarda só o mínimo); matrícula é opcional', () => {
    const parsed = ler(
      'Matrícula;Nome do aluno;Nome do responsável;Telefone da mãe;Turma;Nascimento\n' +
        '000123;Caio Nunes;Renato Nunes;11 99999-0000;5º B;3/2/2016\n',
    )
    expect(parsed.columns).toEqual(['matricula', 'nome', 'turma', 'nascimento'])
    expect(parsed.ignoredColumns).toEqual(['Nome do responsável', 'Telefone da mãe'])
    expect(parsed.rows[0]).toMatchObject({
      fullName: 'Caio Nunes',
      birthDate: '2016-02-03',
      registrationNumber: '123',
      stableKey: 'ra:123',
      nameKey: 'nome:caio nunes|2016-02-03',
    })
  })

  test('cada linha com problema leva a frase; a data que não existe fica de fora', () => {
    const parsed = ler(
      'nome;turma;nascimento;e-mail do responsável;matrícula\n' +
        'Caio Nunes;5º B;31/02/2016;renato.nunes@email.com;\n' +
        ';5º B;14/03/2016;;\n' +
        'Lia;;14/03/2016;;\n' +
        'Davi Souza;5º B;14/03/2030;;\n' +
        'Eva Lima;5º B;14/03/1990;sem e-mail;\n' +
        'Rui Matos;5º B;2016-03-14;;12#3\n',
    )
    expect(parsed.rows.map((r) => [r.line, r.issues])).toEqual([
      [2, ['Data de nascimento inválida. Use dd/mm/aaaa.']],
      [3, ['Falta o nome do aluno.']],
      [4, ['Falta a turma.']],
      [5, ['A data de nascimento está no futuro.']],
      [
        6,
        [
          'Confira a data de nascimento: a idade não parece de um aluno.',
          'O e-mail do responsável não parece um e-mail.',
        ],
      ],
      [7, ['O número de matrícula usa só letras e números (até 30).']],
    ])
    // A data errada continua para a tela mostrar; a linha com erro não tem chave.
    expect(parsed.rows[0]).toMatchObject({
      birthDate: null,
      birthDateText: '31/02/2016',
      stableKey: null,
      nameKey: null,
    })
  })

  test('a repetida aponta a primeira: a mesma chave, ou o mesmo nome e nascimento sem número', () => {
    const parsed = ler(
      'nome;turma;nascimento;matrícula\n' +
        'Theo Almeida Costa;5º B;14/03/2016;\n' +
        'THEO  ALMEIDA  COSTA;5º A;14/3/2016;\n' +
        'Sofia Costa;4º A;09/07/2017;77\n' +
        'Sofia Costa;4º A;09/07/2017;0077\n' +
        'Gêmea Igual;4º A;09/07/2017;10\n' +
        'Gemea Igual;4º A;09/07/2017;11\n' +
        'Theo Almeida Costa;5º B;14/03/2016;55\n',
    )
    expect(parsed.rows.map((r) => [r.line, r.duplicateOf])).toEqual([
      [2, null],
      // Maiúsculas, espaços e outra turma: o mesmo aluno (a turma não entra na chave).
      [3, 2],
      [4, null],
      // `0077` é o mesmo número de `77`.
      [5, 4],
      [6, null],
      // Mesmo nome e nascimento, números diferentes: dois alunos.
      [7, null],
      // Com número, mas a primeira não tinha: o mesmo aluno.
      [8, 2],
    ])
  })

  test('revisão: o título vale inteiro, da lista; parecido não vira coluna e o repetido recusa', () => {
    // "Data da matrícula", "Situação da matrícula", "Local de nascimento", "Professor da turma" e
    // "E-mail do aluno" só parecem as colunas: são ignoradas (antes, viravam matrícula, nascimento,
    // turma e e-mail, e a planilha era recusada por coluna repetida).
    const parsed = ler(
      'Nº de matrícula;Nome do aluno;Data da matrícula;Situação da matrícula;Turma;Professor da turma;' +
        'Data de nascimento;Local de nascimento;E-mail do aluno;E-mail do responsável\n' +
        '00123;Caio Nunes;01/02/2026;Ativa;5º B;Paula;03/02/2016;Recife;caio@escola.br;mae@email.com\n',
    )
    expect(parsed.columns).toEqual(['matricula', 'nome', 'turma', 'nascimento', 'email'])
    expect(parsed.ignoredColumns).toEqual([
      'Data da matrícula',
      'Situação da matrícula',
      'Professor da turma',
      'Local de nascimento',
      'E-mail do aluno',
    ])
    expect(parsed.rows[0]).toMatchObject({
      fullName: 'Caio Nunes',
      className: '5º B',
      birthDate: '2016-02-03',
      guardianEmail: 'mae@email.com',
      registrationNumber: '123',
      issues: [],
    })
    // Os nomes aceitos de cada coluna, com acento, maiúsculas e pontuação.
    for (const [titulos, colunas] of [
      ['ALUNO;Classe;Dt. Nasc.;E-mail;RA', ['nome', 'turma', 'nascimento', 'email', 'matricula']],
      [
        'Nome completo;Turma;Data nasc;Email do responsavel;Número de matrícula',
        ['nome', 'turma', 'nascimento', 'email', 'matricula'],
      ],
    ] as const)
      expect({ titulos, colunas: ler(`${titulos}\nAna Lima;5A;14/03/2016;;\n`).columns }).toEqual({
        titulos,
        colunas: [...colunas],
      })
    // Dois títulos aceitos da mesma coluna: a planilha é recusada.
    expect(recusa('Nome;Aluno;Turma;Nascimento\nAna;Ana;5A;14/03/2016')).toBe(
      'A coluna nome aparece mais de uma vez.',
    )
    expect(recusa('Nome;Turma;Nascimento;E-mail;E-mail do responsável\nAna;5A;14/03/2016;;')).toBe(
      'A coluna e-mail do responsável aparece mais de uma vez.',
    )
    expect(recusa('Nome do responsável;Turma;Nascimento\nRenato;5A;14/03/2016')).toBe(
      'Falta a coluna nome.',
    )
    // Cada título aceito pertence a uma coluna só.
    const todos = SCHOOL_IMPORT_COLUMNS.flatMap((c) => SCHOOL_IMPORT_HEADER_NAMES[c])
    expect(new Set(todos).size).toBe(todos.length)
  })

  test('revisão: o nome em qualquer alfabeto; menos de 2 letras recusa a linha', () => {
    const parsed = ler(
      'nome;turma;nascimento\n' +
        'Łukasz Øster;5A;14/03/2016\n' +
        'Ukasz Ster;5A;14/03/2016\n' +
        '김민준;5A;14/03/2016\n' +
        'Иван Петров;5A;14/03/2016\n' +
        '1 A;5A;14/03/2016\n' +
        '---a;5A;14/03/2016\n',
    )
    expect(parsed.rows.map((r) => [r.line, r.nameKey, r.duplicateOf, r.issues])).toEqual([
      // As letras sem decomposição (Ł, Ø) continuam: não é o mesmo aluno que "Ukasz Ster".
      [2, 'nome:łukasz øster|2016-03-14', null, []],
      [3, 'nome:ukasz ster|2016-03-14', null, []],
      // Hangul e cirílico continuam letras (antes, a chave ficava `nome:|...` e todos empatavam).
      [4, 'nome:김민준|2016-03-14', null, []],
      [5, 'nome:иван петров|2016-03-14', null, []],
      [6, null, null, ['O nome precisa ter pelo menos 2 letras.']],
      [7, null, null, ['O nome precisa ter pelo menos 2 letras.']],
    ])
    expect(normalizeSchoolLearnerName('Lé')).toBeNull()
    expect(normalizeSchoolLearnerName('A. B')).toBe('A. B')
    expect(normalizeSchoolLearnerName('9 B')).toBeNull()
  })

  test('revisão: os tamanhos contam caracteres (code points), como o char_length do banco', () => {
    const raro = '𠀀' // uma letra fora do plano básico: 2 unidades no JavaScript, 1 no Postgres
    expect(normalizeSchoolLearnerName(raro.repeat(2))).toBeNull()
    expect(normalizeSchoolLearnerName(raro.repeat(3))).toBe(raro.repeat(3))
    expect(normalizeSchoolLearnerName(raro.repeat(120))).toBe(raro.repeat(120))
    expect(normalizeSchoolLearnerName(raro.repeat(121))).toBeNull()
    const parsed = ler(
      'nome;turma;nascimento\n' +
        `${raro.repeat(2)};5A;14/03/2016\n` +
        `${raro.repeat(121)};5A;14/03/2016\n` +
        `Ana Lima;${raro.repeat(40)};14/03/2016\n` +
        `Bia Lima;${raro.repeat(41)};14/03/2016\n`,
    )
    expect(parsed.rows.map((r) => r.issues)).toEqual([
      ['O nome precisa ter de 3 a 120 caracteres.'],
      ['O nome precisa ter de 3 a 120 caracteres.'],
      [],
      ['O nome da turma tem mais de 40 caracteres.'],
    ])
    // O corte para a tela também conta caracteres: nenhuma letra partida ao meio.
    expect(parsed.rows[1]?.fullName).toBe(raro.repeat(120))
    expect(parsed.rows[3]?.className).toBe(raro.repeat(40))
  })

  test('a planilha inteira é recusada quando não dá para ler', () => {
    expect(recusa('')).toBe('A planilha está vazia.')
    expect(recusa('nome turma nascimento\nAna 5A 2016')).toContain('títulos das colunas')
    expect(recusa('nome;nascimento\nAna Lima;14/03/2016')).toBe('Falta a coluna turma.')
    expect(recusa('aluno;classe\nAna Lima;5A')).toBe('Falta a coluna nascimento.')
    expect(recusa('nome;turma;nascimento;nome\nAna;5A;14/03/2016;Ana')).toBe(
      'A coluna nome aparece mais de uma vez.',
    )
    expect(recusa('nome;turma;nascimento\n"Ana;5A;14/03/2016\n')).toBe(
      'Há aspas sem fechar perto da linha 2.',
    )
    expect(recusa('nome;turma;nascimento\n;;\n')).toBe('A planilha não tem nenhum aluno.')
    expect(recusa('nome;turma;nascimento\nJo�o;5A;14/03/2016')).toContain('CSV UTF-8')
    const muitas = Array.from(
      { length: SCHOOL_IMPORT_MAX_ROWS + 1 },
      (_, i) => `Aluno ${i};5A;14/03/2016`,
    )
    expect(recusa(`nome;turma;nascimento\n${muitas.join('\n')}`)).toBe(
      'A planilha tem 501 alunos. Envie até 500 por vez.',
    )
    expect(recusa(`nome;turma;nascimento\n${'x'.repeat(200_001)}`)).toContain('grande demais')
  })
})

describe('as réguas e as chaves (E3)', () => {
  test('o nascimento: dd/mm/aaaa, com hora zerada, ou aaaa-mm-dd; a idade de um aluno', () => {
    expect(parseSchoolBirthDate('14/03/2016', HOJE)).toEqual({ ok: true, day: '2016-03-14' })
    expect(parseSchoolBirthDate('14-03-2016 00:00:00', HOJE)).toEqual({
      ok: true,
      day: '2016-03-14',
    })
    expect(parseSchoolBirthDate('2016-03-14', HOJE)).toEqual({ ok: true, day: '2016-03-14' })
    expect(parseSchoolBirthDate('29/02/2016', HOJE)).toEqual({ ok: true, day: '2016-02-29' })
    for (const errada of ['29/02/2017', '14/13/2016', '14/03/16', 'março de 2016'])
      expect(parseSchoolBirthDate(errada, HOJE).ok).toBe(false)
    // Dois anos completos no dia da planilha: entra; um dia antes, ainda não.
    expect(parseSchoolBirthDate('04/12/2024', HOJE).ok).toBe(true)
    expect(parseSchoolBirthDate('05/12/2024', HOJE).ok).toBe(false)
  })

  test('nome, e-mail e número de matrícula', () => {
    expect(normalizeSchoolLearnerName('  Ana   Clara  ')).toBe('Ana Clara')
    expect(normalizeSchoolLearnerName('Jo')).toBeNull()
    expect(normalizeSchoolLearnerName('1234')).toBeNull()
    expect(normalizeSchoolGuardianEmail(' Mae@Email.COM ')).toBe('mae@email.com')
    expect(normalizeSchoolGuardianEmail('mae@email')).toBeNull()
    expect(normalizeSchoolGuardianEmail('a@b.com;c@d.com')).toBeNull()
    expect(normalizeSchoolRegistrationNumber(' 2024.001-7 ')).toBe('20240017')
    expect(normalizeSchoolRegistrationNumber('')).toBeNull()
    expect(normalizeSchoolRegistrationNumber('0000')).toBe('0')
    expect(normalizeSchoolRegistrationNumber('12#3')).toBeUndefined()
    expect(normalizeSchoolRegistrationNumber('9'.repeat(31))).toBeUndefined()
  })

  test('a chave estável: o número quando existe; senão nome sem acento e nascimento', () => {
    expect(schoolLearnerNameKey('Gêmea  Ígual', '2017-07-09')).toBe('nome:gemea igual|2017-07-09')
    expect(
      schoolLearnerStableKey({
        fullName: 'Ana',
        birthDate: '2017-07-09',
        registrationNumber: 'A12',
      }),
    ).toBe('ra:A12')
    expect(
      schoolLearnerStableKey({
        fullName: 'Ana',
        birthDate: '2017-07-09',
        registrationNumber: null,
      }),
    ).toBe('nome:ana|2017-07-09')
  })

  test('o nome da turma comparado sem acento, sem º e sem "ano"', () => {
    for (const nome of ['5º ano B', '5º B', '5o B', '5B', '5 ano b', 'Turma 5º B', '5° B'])
      expect({ nome, chave: schoolClassMatchKey(nome) }).toEqual({ nome, chave: '5 b' })
    expect(schoolClassMatchKey('1ª série A')).toBe('1 a')
    expect(schoolClassMatchKey('1a série A')).toBe('1 a')
    expect(schoolClassMatchKey('6º ano - Manhã')).toBe('6 manha')
    expect(schoolClassMatchKey('5º A')).not.toBe(schoolClassMatchKey('5º B'))
  })

  test('a planilha baixada: ponto e vírgula, BOM, CRLF, aspas e nada de fórmula', () => {
    expect(schoolCsvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`)
    expect(schoolCsvCell('-2+3')).toBe("'-2+3")
    expect(schoolCsvCell('Costa; Theo')).toBe('"Costa; Theo"')
    expect(schoolCsvCell(null)).toBe('')
    expect(schoolCsvCell(40)).toBe('40')
    expect(formatSchoolCsv(['Turma', 'Aluno'], [['5º A', '@Ana']])).toBe(
      "﻿Turma;Aluno\r\n5º A;'@Ana\r\n",
    )
  })

  test('a matrícula, as vagas, o resumo e os 90 dias', () => {
    expect(SCHOOL_ENROLLMENT_STATUSES.filter(isSchoolEnrollmentOpen)).toEqual([
      'solicitada',
      'ativa',
    ])
    expect(schoolSeatsView(88, 80, 5)).toEqual({ contracted: 88, used: 80, reserved: 5, free: 3 })
    // O contrato que baixou abaixo das matrículas abertas não fica com vaga negativa.
    expect(schoolSeatsView(20, 18, 5).free).toBe(0)
    const summary = schoolImportSummary([{ outcome: 'ok' }, { outcome: 'ok' }, { outcome: 'erro' }])
    expect(Object.keys(summary)).toEqual([...SCHOOL_IMPORT_ROW_OUTCOMES])
    expect([summary.ok, summary.erro, summary.sem_vaga]).toEqual([2, 1, 0])
    expect(schoolRecordsDeleteAfter('2027-12-15')).toBe('2028-03-14')
  })

  test('os subpaths rodam no navegador: só a escola e entre eles, sem zod e sem o index', () => {
    for (const [file, expected] of [
      ['school-students.ts', ['./school']],
      ['school-import.ts', ['./school', './school-students']],
    ] as const) {
      const source = readFileSync(join(import.meta.dir, `../src/institutions/${file}`), 'utf8')
      const imports = [...source.matchAll(/^import [^;]*? from '([^']+)'/gms)].map((m) => m[1])
      expect({ file, imports }).toEqual({ file, imports: [...expected] })
    }
  })
})
