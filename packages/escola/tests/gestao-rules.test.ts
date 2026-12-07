import { describe, expect, test } from 'bun:test'
import { chargeStatus } from '../src/components/screens/contrato-screen'
import { personSituation } from '../src/components/screens/equipe-screen'
import {
  formatChargeMonth,
  formatDay,
  formatLongDay,
  formatWhen,
  greeting,
  joinNames,
  schoolWeek,
} from '../src/lib/escola-format'
import { teacherOptions, zappyTip } from '../src/lib/school-classes'
import {
  activityLabel,
  attentionItems,
  implantationChecklist,
  nextMeeting,
  unitScreenOf,
} from '../src/lib/unit-overview'
import { activities, charges, devices, implantation, NOW, people } from './fixtures/escola-data'

const now = new Date(NOW)

describe('A2: as frases e as datas do Escola (São Paulo)', () => {
  test('dia, dia longo, mês da cobrança, saudação e semana', () => {
    expect(formatDay('2027-12-18')).toBe('18/12/2027')
    expect(formatLongDay('2026-12-18T02:00:00.000Z')).toBe('17 de dezembro de 2026')
    expect(formatChargeMonth('2027-03', 2027)).toBe('Março')
    expect(formatChargeMonth('2026-12', 2027)).toBe('Dezembro de 2026')
    // 13h UTC é 10h em São Paulo.
    expect(greeting(now)).toBe('Bom dia')
    expect(schoolWeek(now)).toBe('semana de 8 a 12 de março')
    expect(formatWhen('2027-03-10T13:42:00.000Z', now)).toBe('Hoje, 10:42')
    expect(formatWhen('2027-03-09T17:05:00.000Z', now)).toBe('Ontem, 14:05')
    expect(formatWhen('2027-02-25T18:10:00.000Z', now)).toBe('25/02, 15:10')
    expect(joinNames(['4º A', '5º A', '5º B'])).toBe('4º A, 5º A e 5º B')
  })
})

describe('A2: a Visão da unidade (G2, G3 e G4)', () => {
  test('preparando é implantação; em uso sem alunos, só professores; com alunos, a unidade', () => {
    expect(unitScreenOf('preparando', 40)).toBe('passos')
    expect(unitScreenOf('em_uso', 0)).toBe('so-professores')
    expect(unitScreenOf('em_uso', 88)).toBe('unidade')
    // Sem a contagem (o serviço não respondeu), a visão da unidade com os cartões de erro.
    expect(unitScreenOf('em_uso', null)).toBe('unidade')
  })

  test('a lista da implantação lê o que já foi feito e o que a equipe marcou', () => {
    const list = implantationChecklist({
      role: 'gestao',
      seats: { contracted: 88, used: 0, reserved: 0, free: 88 },
      yearLabel: '2027',
      teachers: { active: 3, invited: 0, max: 4 },
      classes: [
        { name: '4º A', teachers: 1 },
        { name: '5º A', teachers: 1 },
      ],
      studentsOpen: 0,
      devices: { total: 12, ready: 0 },
      teamSteps: implantation.steps,
    })
    expect(list.total).toBe(8)
    expect(list.done).toBe(3)
    expect(list.items.map((i) => `${i.title}:${i.state}`).slice(0, 5)).toEqual([
      'Contrato aceito:done',
      'Convidar a equipe:done',
      'Criar as turmas:done',
      'Importar os alunos:now',
      'Preparar os tablets da escola:next',
    ])
    expect(list.items[0]?.detail).toBe('88 vagas para o ano letivo de 2027.')
    expect(list.items[1]?.detail).toBe('3 professores aceitaram. Ainda cabe mais 1.')
    expect(list.items[2]?.detail).toBe('4º A e 5º A, cada uma com professor.')
    expect(list.items[3]?.href).toBe('/alunos/importar')
    // Os passos da equipe vêm depois, com a data em texto.
    expect(list.items[5]?.status).toBe('Marcado para 27/01, 14h')
    expect(list.items[6]?.status).toBe('Até 19/01/2027')
  })

  test('a coordenação não ganha o caminho da Equipe', () => {
    const list = implantationChecklist({
      role: 'coordenacao',
      seats: null,
      yearLabel: null,
      teachers: { active: 0, invited: 1, max: 4 },
      classes: [],
      studentsOpen: null,
      devices: null,
      teamSteps: [],
    })
    expect(list.items[0]?.state).toBe('now')
    expect(list.items[1]?.href).toBeNull()
    expect(list.items[2]?.href).toBe('/turmas')
  })

  test('pede sua atenção: cobrança vencida (só a gestão), alunos esperando e tablet parado', () => {
    const vencida = { ...charges[0]!, dueOn: '2027-03-01' }
    const gestao = attentionItems({ role: 'gestao', devices, waiting: 2, charges: [vencida], now })
    expect(gestao.map((i) => i.title)).toEqual([
      'Cobrança de março vencida em 01/03/2027',
      '2 alunos esperando o acesso',
      'Tablet 08 sem uso há 12 dias',
    ])
    const coordenacao = attentionItems({
      role: 'coordenacao',
      devices: [],
      waiting: 0,
      charges: [vencida],
      now,
    })
    expect(coordenacao).toEqual([])
  })

  test('o nome da atividade e o próximo encontro', () => {
    expect(activityLabel(activities[0]!)).toBe('Jornada · A Chave do Farol · aula 1')
    expect(nextMeeting(implantation.steps, now)?.title).toBe('Revisão do primeiro mês')
  })
})

describe('A2: contrato, equipe e turmas', () => {
  test('a situação da cobrança vai sempre em texto', () => {
    expect(chargeStatus(charges[0]!, '2027-03-10')).toEqual({
      tone: 'wait',
      text: 'Vence em 10/03',
    })
    expect(chargeStatus(charges[0]!, '2027-03-11')).toEqual({
      tone: 'bad',
      text: 'Vencida em 10/03',
    })
    expect(chargeStatus(charges[1]!, '2027-03-10')).toEqual({ tone: 'ok', text: 'Paga em 09/02' })
  })

  test('a situação de cada pessoa da equipe', () => {
    expect(personSituation(people[0]!).text).toBe('Ativa')
    expect(personSituation(people[5]!).text).toBe('Convite vale até 16/03')
    expect(personSituation({ ...people[5]!, status: 'expired' }).text).toBe('Convite vencido')
  })

  test('quem pode dar aula e a dica do Zappy de cada faixa', () => {
    expect(teacherOptions(people).map((t) => t.name)).toEqual([
      'Carla Mendes',
      'Júlia Martins',
      'Marcos Lima',
      'Paula Ribeiro',
    ])
    expect(zappyTip('explorador')).toContain('fica desligada, em qualquer aparelho')
    // O 4º e o 5º ano (faixa Construtor) passaram a ter o Zappy na aula (decisão de 07/12/2026).
    expect(zappyTip('construtor')).toContain('só funciona quando o professor liga durante a aula')
    expect(zappyTip('visionario')).toContain('a escola escolhe a regra')
  })
})
