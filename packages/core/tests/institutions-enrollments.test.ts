import { describe, expect, test } from 'bun:test'
import {
  CHILD_NAME_ISSUE,
  CHILD_NAME_MAX,
  CHILD_NAME_MIN,
  childBirthDateIssue,
  ENROLLMENT_AUTHORIZATION_VERSION,
  ENROLLMENT_CONFIRM_OUTCOMES,
  ENROLLMENT_PLAN_SOURCES,
  enrollmentAuthorization,
  INSTITUTION_CODE_PUBLIC_STATES,
  INSTITUTION_CONTRACT_MODES,
  INSTITUTION_ENROLLMENT_ENDED_BY,
  INSTITUTION_ENROLLMENT_OPEN_STATUSES,
  INSTITUTION_ENROLLMENT_STATUSES,
  INSTITUTION_STATUSES,
  type InstitutionContractMode,
  institutionCodePublicState,
  institutionCodeStateMessage,
  institutionPhrase,
  institutionSellsCodePlan,
  isEnrollmentPlanSource,
  isInstitutionEnrollmentStatus,
  normalizeChildName,
  shortPersonName,
} from '../src/institutions'

// O código da instituição e a inscrição da família (Famílias e Escolas, lote 14): o vocabulário
// do contrato `docs/familias-e-escolas/contratos/lote-14-codigo.md` (seção 9.3).

describe('listas da inscrição', () => {
  test('os estados e as listas são os do contrato', () => {
    expect([...INSTITUTION_CODE_PUBLIC_STATES]).toEqual([
      'disponivel',
      'preparando',
      'pausada',
      'encerrada',
      'sem-plano',
    ])
    expect([...INSTITUTION_ENROLLMENT_STATUSES]).toEqual([
      'aguardando_pagamento',
      'aguardando_crianca',
      'confirmada',
      'cancelada',
      'encerrada',
    ])
    expect([...INSTITUTION_ENROLLMENT_OPEN_STATUSES]).toEqual([
      'aguardando_pagamento',
      'aguardando_crianca',
      'confirmada',
    ])
    expect([...INSTITUTION_ENROLLMENT_ENDED_BY]).toEqual(['familia', 'instituicao', 'equipe'])
    // Lote 16: a cortesia (o aceite do plano de cortesia; o funil nunca a manda).
    expect([...ENROLLMENT_PLAN_SOURCES]).toEqual(['pagamento', 'plano-existente', 'cortesia'])
    expect([...ENROLLMENT_CONFIRM_OUTCOMES]).toEqual([
      'confirmada',
      'aguardando_crianca',
      'ja_confirmada',
      'ignorada',
    ])
    expect(ENROLLMENT_AUTHORIZATION_VERSION).toBe('inscricao-2026-12-v1')
  })

  test('as abertas são estados da inscrição; as finais ficam fora', () => {
    for (const status of INSTITUTION_ENROLLMENT_OPEN_STATUSES)
      expect(isInstitutionEnrollmentStatus(status)).toBe(true)
    expect((INSTITUTION_ENROLLMENT_OPEN_STATUSES as readonly string[]).includes('cancelada')).toBe(
      false,
    )
    expect((INSTITUTION_ENROLLMENT_OPEN_STATUSES as readonly string[]).includes('encerrada')).toBe(
      false,
    )
    expect(isInstitutionEnrollmentStatus('pendente')).toBe(false)
    expect(isInstitutionEnrollmentStatus(undefined)).toBe(false)
    expect(isEnrollmentPlanSource('pagamento')).toBe(true)
    expect(isEnrollmentPlanSource('presente')).toBe(false)
  })

  test('os ids que viram CHECK no banco não têm curinga de LIKE nem aspas', () => {
    for (const value of [
      ...INSTITUTION_ENROLLMENT_STATUSES,
      ...INSTITUTION_ENROLLMENT_ENDED_BY,
      ...ENROLLMENT_PLAN_SOURCES,
    ])
      expect(/^[a-z][a-z_-]*$/.test(value)).toBe(true)
  })
})

describe('a situação do código', () => {
  const withCode: InstitutionContractMode[] = ['codigo']
  const withoutCode: InstitutionContractMode[] = ['grade', 'vagas']

  test('preparando, pausada e encerrada vêm da situação, com ou sem o modo do código', () => {
    for (const status of ['preparando', 'pausada', 'encerrada'] as const) {
      expect(institutionCodePublicState({ status, contractModes: withCode })).toBe(status)
      expect(institutionCodePublicState({ status, contractModes: withoutCode })).toBe(status)
      expect(institutionSellsCodePlan({ status, contractModes: withCode })).toBe(false)
    }
  })

  test('em uso: disponível com `codigo`, sem plano sem ele', () => {
    expect(institutionCodePublicState({ status: 'em_uso', contractModes: withCode })).toBe(
      'disponivel',
    )
    expect(
      institutionCodePublicState({ status: 'em_uso', contractModes: ['grade', 'codigo'] }),
    ).toBe('disponivel')
    expect(institutionCodePublicState({ status: 'em_uso', contractModes: withoutCode })).toBe(
      'sem-plano',
    )
    expect(institutionCodePublicState({ status: 'em_uso', contractModes: [] })).toBe('sem-plano')
  })

  test('vende o plano pelo código exatamente quando o código está disponível', () => {
    const modes: InstitutionContractMode[][] = [
      [],
      withCode,
      withoutCode,
      [...INSTITUTION_CONTRACT_MODES],
    ]
    for (const status of INSTITUTION_STATUSES)
      for (const contractModes of modes)
        expect(institutionSellsCodePlan({ status, contractModes })).toBe(
          institutionCodePublicState({ status, contractModes }) === 'disponivel',
        )
  })

  test('a frase de cada situação, com o artigo da instituição', () => {
    expect(institutionCodeStateMessage('preparando', 'Clínica Girassol')).toBe(
      'As inscrições pelo código da Clínica Girassol ainda não começaram. A Clínica Girassol avisa quando começarem.',
    )
    expect(institutionCodeStateMessage('preparando', 'Colégio Aurora')).toBe(
      'As inscrições pelo código do Colégio Aurora ainda não começaram. O Colégio Aurora avisa quando começarem.',
    )
    expect(institutionCodeStateMessage('preparando', 'Girassol')).toBe(
      'As inscrições pelo código de Girassol ainda não começaram. Girassol avisa quando começarem.',
    )
    // "Fale com" sem artigo, de propósito.
    expect(institutionCodeStateMessage('pausada', 'Clínica Girassol')).toBe(
      'As inscrições pelo código da Clínica Girassol estão pausadas. Fale com Clínica Girassol para saber quando voltam.',
    )
    expect(institutionCodeStateMessage('encerrada', 'Clínica Girassol')).toBe(
      'Este código não vale mais.',
    )
    expect(institutionCodeStateMessage('sem-plano', 'Clínica Girassol')).toBe(
      'Este código não dá acesso ao plano da família. Fale com quem passou o código para você.',
    )
  })
})

describe('institutionPhrase: o artigo pela primeira palavra', () => {
  const feminine = [
    'Clínica',
    'Escola',
    'Associação',
    'Fundação',
    'Casa',
    'ONG',
    'Creche',
    'Comunidade',
    'Rede',
    'Oficina',
    'Academia',
    'Sociedade',
    'Cooperativa',
    'Organização',
    'Instituição',
    'Biblioteca',
    'Brinquedoteca',
  ]
  const masculine = [
    'Colégio',
    'Instituto',
    'Projeto',
    'Centro',
    'Espaço',
    'Núcleo',
    'Grupo',
    'Programa',
    'Consultório',
    'Ateliê',
    'Clube',
    'Lar',
    'Coletivo',
    'Laboratório',
    'Polo',
    'Estúdio',
  ]

  test('feminino: A, da, na', () => {
    for (const word of feminine) {
      const name = `${word} Girassol`
      expect(institutionPhrase(name, 'sujeito')).toBe(`A ${name}`)
      expect(institutionPhrase(name, 'de')).toBe(`da ${name}`)
      expect(institutionPhrase(name, 'em')).toBe(`na ${name}`)
    }
  })

  test('masculino: O, do, no', () => {
    for (const word of masculine) {
      const name = `${word} Aurora`
      expect(institutionPhrase(name, 'sujeito')).toBe(`O ${name}`)
      expect(institutionPhrase(name, 'de')).toBe(`do ${name}`)
      expect(institutionPhrase(name, 'em')).toBe(`no ${name}`)
    }
  })

  test('sem acento, minúscula ou maiúscula: a tabela decide igual', () => {
    expect(institutionPhrase('clinica girassol', 'de')).toBe('da clinica girassol')
    expect(institutionPhrase('ESPAÇO CRIAR', 'em')).toBe('no ESPAÇO CRIAR')
    expect(institutionPhrase('Atelie Cor', 'sujeito')).toBe('O Atelie Cor')
    // A primeira palavra é a primeira sequência de letras: o hífen não esconde a palavra.
    expect(institutionPhrase('Clínica-Escola Sol', 'de')).toBe('da Clínica-Escola Sol')
  })

  test('fora da tabela: o nome sem artigo, de e em', () => {
    for (const name of ['Girassol', 'Semear', 'Turma do Bairro', 'Clinicas Unidas', 'Ludo Kids']) {
      expect(institutionPhrase(name, 'sujeito')).toBe(name)
      expect(institutionPhrase(name, 'de')).toBe(`de ${name}`)
      expect(institutionPhrase(name, 'em')).toBe(`em ${name}`)
    }
  })

  test('espaços sobrando saem', () => {
    expect(institutionPhrase('  Clínica   Girassol ', 'de')).toBe('da Clínica Girassol')
  })
})

describe('a autorização', () => {
  const clinic = {
    institutionKind: 'clinica' as const,
    institutionName: 'Clínica Girassol',
    childName: 'Theo',
  }

  test('com profissional: autoriza o profissional, pelo nome', () => {
    const { responsibility, text } = enrollmentAuthorization({
      ...clinic,
      professionalName: 'Camila L.',
    })
    expect(responsibility).toBe('Sou responsável por Theo.')
    expect(text).toBe(
      'Autorizo Camila L., da Clínica Girassol, a ver o posto de Theo, o plano combinado com a nossa família, as aulas desse plano, com os projetos delas, e as habilidades praticadas nessas aulas. Camila L. não vê pagamentos, tempo de uso nem os recados de Theo com a escola, e não conversa com Theo pela plataforma. Posso encerrar quando quiser, na área dos pais.',
    )
  })

  test('sem profissional ("Ainda não sei"): autoriza a equipe', () => {
    const { text } = enrollmentAuthorization({ ...clinic, professionalName: null })
    expect(text).toBe(
      'Autorizo a equipe da Clínica Girassol a ver o posto de Theo, o plano combinado com a nossa família, as aulas desse plano, com os projetos delas, e as habilidades praticadas nessas aulas. A equipe não vê pagamentos, tempo de uso nem os recados de Theo com a escola, e não conversa com Theo pela plataforma. Posso encerrar quando quiser, na área dos pais.',
    )
    // Nome vazio vale como "Ainda não sei".
    expect(enrollmentAuthorization({ ...clinic, professionalName: '   ' }).text).toBe(text)
  })

  test('parceira: o mesmo texto, com o artigo do nome', () => {
    const { text } = enrollmentAuthorization({
      institutionKind: 'parceira',
      institutionName: 'Projeto Semear',
      childName: 'Lia',
      professionalName: null,
    })
    expect(text.startsWith('Autorizo a equipe do Projeto Semear a ver o posto de Lia,')).toBe(true)
  })

  test('escola: o que a escola vê, sem profissional', () => {
    const { responsibility, text } = enrollmentAuthorization({
      institutionKind: 'escola',
      institutionName: 'Escola Aurora',
      childName: 'Maya',
      professionalName: 'Lúcia P.',
    })
    expect(responsibility).toBe('Sou responsável por Maya.')
    expect(text).toBe(
      'A Escola Aurora vê o posto de Maya e o que Maya fizer nas aulas do contraturno, mesmo quando fizer em casa. O resto do que Maya criar continua sendo só da família. Posso encerrar quando quiser, na área dos pais.',
    )
  })

  test('nenhuma frase usa pronome ou artigo para a criança e o profissional', () => {
    const child = 'Ariel'
    const professional = 'Dani R.'
    const texts = (['clinica', 'parceira', 'escola'] as const).flatMap((institutionKind) =>
      [professional, null].map((professionalName) => {
        const out = enrollmentAuthorization({
          institutionKind,
          institutionName: 'Girassol',
          childName: child,
          professionalName,
        })
        return `${out.responsibility} ${out.text}`
      }),
    )
    for (const text of texts) {
      const padded = ` ${text.toLowerCase()} `
      for (const pronoun of [' ele ', ' ela ', ' dele ', ' dela ', ' nele ', ' nela ', ' lhe '])
        expect(padded.includes(pronoun)).toBe(false)
      for (const name of [child, professional])
        for (const article of [' o ', ' a ', ' do ', ' da ', ' no ', ' na ', ' pelo ', ' pela '])
          expect(padded.includes(`${article}${name.toLowerCase()}`)).toBe(false)
    }
  })

  test('o texto cabe no banco (até 2000) com os nomes mais longos', () => {
    for (const institutionKind of ['clinica', 'parceira', 'escola'] as const) {
      const { text } = enrollmentAuthorization({
        institutionKind,
        institutionName: `Clínica ${'x'.repeat(152)}`,
        childName: 'y'.repeat(CHILD_NAME_MAX),
        professionalName: `${'z'.repeat(80)} W.`,
      })
      expect(text.length).toBeLessThanOrEqual(2000)
    }
  })
})

describe('o nome curto do profissional', () => {
  test('primeiro nome e a inicial do último', () => {
    expect(shortPersonName('Camila Souza Lima')).toBe('Camila L.')
    expect(shortPersonName('  ana   maria da silva ')).toBe('ana S.')
    expect(shortPersonName('Lúcia Élida')).toBe('Lúcia É.')
  })

  test('uma palavra fica inteira; vazio ou null dá null', () => {
    expect(shortPersonName('Camila')).toBe('Camila')
    expect(shortPersonName('   ')).toBeNull()
    expect(shortPersonName('')).toBeNull()
    expect(shortPersonName(null)).toBeNull()
  })

  test('último pedaço sem letra não vira inicial', () => {
    expect(shortPersonName('Camila -')).toBe('Camila')
    expect(shortPersonName('Camila (Mila)')).toBe('Camila M.')
  })
})

describe('o nome da criança nova', () => {
  test('aparado, espaços juntados, NFC', () => {
    expect(normalizeChildName('  Theo   Lima ')).toBe('Theo Lima')
    expect(normalizeChildName('Joa\u0303o')).toBe('João')
    expect(normalizeChildName('Ana\nClara')).toBe('Ana Clara')
  })

  test('de 3 a 60 caracteres, a régua do cadastro de perfil do auth', () => {
    expect(CHILD_NAME_MIN).toBe(3)
    expect(CHILD_NAME_MAX).toBe(60)
    expect(normalizeChildName('Lu')).toBeNull()
    expect(normalizeChildName('  Lu  ')).toBeNull()
    expect(normalizeChildName('Liz')).toBe('Liz')
    expect(normalizeChildName('a'.repeat(60))).toBe('a'.repeat(60))
    expect(normalizeChildName('a'.repeat(61))).toBeNull()
    // O acento composto vira um caractere só antes de contar.
    expect(normalizeChildName(`${'a'.repeat(59)}e\u0301`)).toBe(`${'a'.repeat(59)}é`)
  })

  test('caractere de controle recusa', () => {
    expect(normalizeChildName('Theo\u0000')).toBeNull()
    expect(normalizeChildName('The\u001bo')).toBeNull()
  })

  test('a frase da recusa diz o tamanho', () => {
    expect(CHILD_NAME_ISSUE).toBe('Escreva como a criança é chamada, com 3 a 60 caracteres.')
  })
})

describe('a data de nascimento da criança nova', () => {
  const noon = new Date('2026-11-29T15:00:00Z')

  test('data real, no formato AAAA-MM-DD', () => {
    expect(childBirthDateIssue('2018-05-10', noon)).toBeNull()
    expect(childBirthDateIssue('2020-02-29', noon)).toBeNull()
    expect(childBirthDateIssue('', noon)).toBe('Informe a data de nascimento da criança.')
    expect(childBirthDateIssue('   ', noon)).toBe('Informe a data de nascimento da criança.')
    for (const wrong of ['10/05/2018', '2018-5-10', ' 2018-05-10', '2021-02-29', '2018-13-01'])
      expect(childBirthDateIssue(wrong, noon)).toBe('Confira a data de nascimento.')
  })

  test('hoje vale; amanhã, não', () => {
    expect(childBirthDateIssue('2026-11-29', noon)).toBeNull()
    expect(childBirthDateIssue('2026-11-30', noon)).toBe(
      'A data de nascimento não pode ser depois de hoje.',
    )
  })

  test('perto da meia-noite vale o dia de São Paulo, não o de Greenwich', () => {
    // 02h30 de 30/11 em UTC ainda é 23h30 de 29/11 em São Paulo.
    const lateNight = new Date('2026-11-30T02:30:00Z')
    expect(childBirthDateIssue('2026-11-30', lateNight)).toBe(
      'A data de nascimento não pode ser depois de hoje.',
    )
    expect(childBirthDateIssue('2026-11-29', lateNight)).toBeNull()
    // Faz 18 anos em 30/11: ainda 17 às 23h30 de São Paulo; 18 à meia-noite.
    expect(childBirthDateIssue('2008-11-30', lateNight)).toBeNull()
    expect(childBirthDateIssue('2008-11-30', new Date('2026-11-30T03:00:00Z'))).toBe(
      'A inscrição é para crianças e adolescentes com menos de 18 anos.',
    )
  })

  test('menos de 18 anos, sem piso', () => {
    expect(childBirthDateIssue('2008-11-29', noon)).toBe(
      'A inscrição é para crianças e adolescentes com menos de 18 anos.',
    )
    expect(childBirthDateIssue('2008-11-30', noon)).toBeNull()
    expect(childBirthDateIssue('1990-01-01', noon)).toBe(
      'A inscrição é para crianças e adolescentes com menos de 18 anos.',
    )
    expect(childBirthDateIssue('2026-11-01', noon)).toBeNull()
  })
})
