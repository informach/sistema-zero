import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  atorDaEquipe,
  type CursoNoAmbiente,
  escolherTrilha,
  lerTrilha,
  ordenarItens,
  planoDasMarcacoes,
  planoDaTrilha,
  type TrilhaArquivo,
  type TrilhaNoAmbiente,
} from './trilha-por-faixa'

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

const arquivo = (): TrilhaArquivo =>
  lerTrilha({
    versao: 1,
    publico: 'kids',
    faixa: 'faisca',
    area: 'criacao-de-jogos',
    nome: 'Criação de Jogos · Faísca',
    objetivo: 'Criar os primeiros jogos com blocos de figura, sem precisar ler.',
    metas: ['Fazer o personagem andar'],
    cursos: [
      { slug: 'oi-gato', titulo: 'Oi, Gato!', bncc: ['EI03CO02'], competencias: ['pedir-ajuda'] },
      {
        slug: 'acende-e-apaga',
        titulo: 'Acende e apaga',
        bncc: ['EI03CO06', 'EI03CO07'],
        competencias: ['rever-uma-decisao'],
      },
    ],
  })

const semMarcacoes: CursoNoAmbiente['marcacoes'] = {
  ageBand: null,
  allAges: false,
  primaryArea: null,
  supportCourseId: null,
  bnccCodes: [],
  socioSkills: [],
}
const curso = (
  n: number,
  slug: string,
  marcacoes: Partial<CursoNoAmbiente['marcacoes']> = {},
): CursoNoAmbiente => ({
  id: id(n),
  slug,
  titulo: slug,
  status: 'draft',
  marcacoes: { ...semMarcacoes, ...marcacoes },
})
const marcados = () => [
  curso(1, 'oi-gato', {
    ageBand: 'faisca',
    primaryArea: 'criacao-de-jogos',
    bnccCodes: ['EI03CO02'],
    socioSkills: ['pedir-ajuda'],
  }),
  curso(2, 'acende-e-apaga', {
    ageBand: 'faisca',
    primaryArea: 'criacao-de-jogos',
    // Outra ordem: o conjunto é o mesmo e nada muda.
    bnccCodes: ['EI03CO07', 'EI03CO06'],
    socioSkills: ['rever-uma-decisao'],
  }),
]

const trilhaNoAmbiente = (over: Partial<TrilhaNoAmbiente> = {}): TrilhaNoAmbiente => ({
  id: id(100),
  name: 'Criação de Jogos · Faísca',
  audience: 'kids',
  areaSlug: 'criacao-de-jogos',
  ageBand: 'faisca',
  archived: false,
  status: 'draft',
  version: 3,
  items: [],
  ...over,
})

describe('o arquivo da trilha', () => {
  test('o arquivo da faixa Faísca no repositório é válido', () => {
    const caminho = resolve(
      import.meta.dir,
      '../../../docs/aulas-interativas/faisca/criacao-de-jogos/trilha.json',
    )
    const trilha = lerTrilha(JSON.parse(readFileSync(caminho, 'utf8')))
    expect(trilha.cursos).toHaveLength(7)
  })

  test('recusa habilidade fora do catálogo, competência desconhecida e curso repetido', () => {
    const base = JSON.parse(JSON.stringify(arquivo()))
    const com = (mudar: (t: typeof base) => void) => {
      const copia = JSON.parse(JSON.stringify(base))
      mudar(copia)
      return () => lerTrilha(copia)
    }
    expect(
      com((t) => {
        t.cursos[0].bncc = ['EI03CO99']
      }),
    ).toThrow()
    expect(
      com((t) => {
        t.cursos[0].competencias = ['coragem']
      }),
    ).toThrow()
    expect(
      com((t) => {
        t.cursos[1].slug = 'oi-gato'
      }),
    ).toThrow()
    // Realizador existe em ambos os aplicativos; a audiência permanece explícita.
    const kidsRealizador = { ...base, publico: 'kids', faixa: 'realizador' }
    expect(lerTrilha(kidsRealizador).publico).toBe('kids')
    expect(lerTrilha(kidsRealizador).faixa).toBe('realizador')
    expect(lerTrilha({ ...base, publico: 'adult', faixa: 'realizador' }).publico).toBe('adult')
    expect(
      com((t) => {
        t.publico = 'adult'
      }),
    ).toThrow()
  })
})

describe('as marcações dos cursos', () => {
  test('curso sem marcações recebe faixa, área, BNCC e competências do arquivo', () => {
    const plano = planoDasMarcacoes(arquivo(), [
      curso(1, 'oi-gato', { supportCourseId: null }),
      curso(2, 'acende-e-apaga'),
      curso(3, 'outro-curso'),
    ])
    expect(plano.map((m) => [m.slug, m.courseId, m.muda])).toEqual([
      ['oi-gato', id(1), ['faixa', 'área', 'BNCC', 'competências']],
      ['acende-e-apaga', id(2), ['faixa', 'área', 'BNCC', 'competências']],
    ])
    expect(plano[1]?.corpo).toEqual({
      ageBand: 'faisca',
      allAges: false,
      primaryArea: 'criacao-de-jogos',
      supportCourseId: null,
      bnccCodes: ['EI03CO06', 'EI03CO07'],
      socioSkills: ['rever-uma-decisao'],
    })
  })

  test('já marcado como o arquivo: nada muda; o curso de apoio que já existe fica', () => {
    const cursos = marcados()
    expect(planoDasMarcacoes(arquivo(), cursos).every((m) => m.muda.length === 0)).toBe(true)
    const comApoio = [curso(1, 'oi-gato', { supportCourseId: id(9) }), cursos[1] as CursoNoAmbiente]
    expect(planoDasMarcacoes(arquivo(), comApoio)[0]?.corpo.supportCourseId).toBe(id(9))
  })

  test('curso que falta ou que aparece duas vezes no ambiente é recusado', () => {
    expect(() => planoDasMarcacoes(arquivo(), [curso(1, 'oi-gato')])).toThrow('acende-e-apaga')
    expect(() => planoDasMarcacoes(arquivo(), [...marcados(), curso(3, 'oi-gato')])).toThrow(
      'mesmo endereço',
    )
  })
})

describe('a trilha', () => {
  test('escolhe a única em uso do público, da área e da faixa', () => {
    const outras = [
      trilhaNoAmbiente({ id: id(101), archived: true }),
      trilhaNoAmbiente({ id: id(102), ageBand: 'explorador' }),
      trilhaNoAmbiente({ id: id(103), areaSlug: 'computacao' }),
      trilhaNoAmbiente({ id: id(104), audience: 'adult' }),
    ]
    expect(escolherTrilha(arquivo(), outras)).toBeNull()
    const certa = trilhaNoAmbiente()
    expect(escolherTrilha(arquivo(), [...outras, certa])).toBe(certa)
    const duas = [certa, trilhaNoAmbiente({ id: id(105) })]
    expect(() => escolherTrilha(arquivo(), duas)).toThrow('--id-da-trilha')
    expect(escolherTrilha(arquivo(), duas, id(105).toUpperCase())?.id).toBe(id(105))
    expect(() => escolherTrilha(arquivo(), duas, id(101))).toThrow()
  })

  test('sem trilha: cria em rascunho com o nome, o objetivo, as metas e os cursos na ordem', () => {
    const plano = planoDaTrilha(arquivo(), marcados(), null)
    expect(plano).toEqual({
      acao: 'criar',
      corpo: {
        name: 'Criação de Jogos · Faísca',
        objective: 'Criar os primeiros jogos com blocos de figura, sem precisar ler.',
        audience: 'kids',
        areaSlug: 'criacao-de-jogos',
        ageBand: 'faisca',
        nextTrackId: null,
        goals: ['Fazer o personagem andar'],
        items: [
          { kind: 'course', id: id(1), challenge: false },
          { kind: 'course', id: id(2), challenge: false },
        ],
      },
    })
  })

  test('curso ainda sem a faixa da trilha: recusa e manda marcar antes', () => {
    const cursos = marcados()
    cursos[1] = curso(2, 'acende-e-apaga')
    expect(() => planoDaTrilha(arquivo(), cursos, null)).toThrow('passo marcar')
    // "Para todas as idades" entra em qualquer trilha.
    cursos[1] = curso(2, 'acende-e-apaga', { allAges: true })
    expect(planoDaTrilha(arquivo(), cursos, null).acao).toBe('criar')
  })

  test('trilha que já existe: os cursos entram juntos e na ordem; o resto fica onde está', () => {
    const pinta = { kind: 'course' as const, id: id(50), challenge: false }
    const atividade = { kind: 'activity' as const, id: id(60), challenge: false }
    const atual = trilhaNoAmbiente({
      items: [
        { ...atividade, position: 3 },
        { kind: 'course', id: id(2), challenge: false, position: 2 },
        { ...pinta, position: 1 },
      ],
    })
    expect(planoDaTrilha(arquivo(), marcados(), atual)).toEqual({
      acao: 'mudar',
      id: id(100),
      publicada: false,
      corpo: {
        version: 3,
        items: [
          pinta,
          { kind: 'course', id: id(1), challenge: false },
          { kind: 'course', id: id(2), challenge: false },
          atividade,
        ],
      },
    })
    // Rodar de novo com a trilha já assim: nada a fazer.
    const pronta = trilhaNoAmbiente({
      items: [
        pinta,
        { kind: 'course', id: id(1), challenge: false },
        { kind: 'course', id: id(2), challenge: false },
        atividade,
      ].map((item, position) => ({ ...item, position })),
    })
    expect(planoDaTrilha(arquivo(), marcados(), pronta)).toEqual({ acao: 'nada', id: id(100) })
  })

  test('trilha publicada: recusa mudar sem a escolha explícita, que avisa o antes e o depois', () => {
    const publicada = trilhaNoAmbiente({
      status: 'published',
      items: [
        { kind: 'course', id: id(2), challenge: false, position: 0, title: 'Acende e apaga' },
      ],
    })
    expect(() => planoDaTrilha(arquivo(), marcados(), publicada)).toThrow('--trilha-publicada')
    expect(() => planoDaTrilha(arquivo(), marcados(), publicada)).toThrow(
      `Antes: Acende e apaga. Depois: ${id(1)} → Acende e apaga.`,
    )
    expect(planoDaTrilha(arquivo(), marcados(), publicada, { trilhaPublicada: true })).toEqual({
      acao: 'mudar',
      id: id(100),
      publicada: true,
      corpo: {
        version: 3,
        items: [
          { kind: 'course', id: id(1), challenge: false },
          { kind: 'course', id: id(2), challenge: false },
        ],
      },
    })
    // Publicada e já na ordem: nada a fazer, sem pedir a escolha.
    const emOrdem = trilhaNoAmbiente({
      status: 'published',
      items: [id(1), id(2)].map((curso, position) => ({
        kind: 'course' as const,
        id: curso,
        challenge: false,
        position,
      })),
    })
    expect(planoDaTrilha(arquivo(), marcados(), emOrdem)).toEqual({ acao: 'nada', id: id(100) })
  })

  test('ordenarItens: sem nenhum dos cursos, o bloco vai para o fim; a marca de desafio fica', () => {
    const outro = { kind: 'course' as const, id: id(70), challenge: true }
    expect(ordenarItens([outro], [id(1), id(2)])).toEqual([
      outro,
      { kind: 'course', id: id(1), challenge: false },
      { kind: 'course', id: id(2), challenge: false },
    ])
    const nosso = { kind: 'course' as const, id: id(2), challenge: true }
    expect(ordenarItens([nosso, outro], [id(1), id(2)])).toEqual([
      { kind: 'course', id: id(1), challenge: false },
      nosso,
      outro,
    ])
  })
})

describe('--ator: a pessoa da equipe que roda', () => {
  test('obrigatório, um uuid, sem o ator fictício dos scripts antigos', () => {
    const pessoa = '5b1f2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d'
    expect(atorDaEquipe(pessoa)).toBe(pessoa)
    expect(atorDaEquipe(pessoa.toUpperCase())).toBe(pessoa)
    for (const torto of [undefined, '', 'helena', '1234', `${pessoa} `])
      expect(() => atorDaEquipe(torto)).toThrow('--ator <uuid>')
    for (const ficticio of [
      '00000000-0000-4000-8000-00000000a007',
      '00000000-0000-0000-0000-000000000000',
    ])
      expect(() => atorDaEquipe(ficticio)).toThrow('fictício')
  })
})

test('bibliotecas seguem os cursos na ordem do arquivo, sem perder unidades ou duplicar itens', () => {
  const trilha = lerTrilha({ ...arquivo(), bibliotecas: ['treino', 'final'] })
  const bibliotecas = [
    { id: id(4), slug: 'final', state: 'published' },
    { id: id(3), slug: 'treino', state: 'published' },
  ]
  expect(() => planoDaTrilha(trilha, marcados(), null)).toThrow('treino')
  expect(() =>
    planoDaTrilha(trilha, marcados(), null, {
      bibliotecas: [...bibliotecas, { ...bibliotecas[1]! }],
    }),
  ).toThrow('treino')
  expect(() =>
    planoDaTrilha(trilha, marcados(), null, {
      bibliotecas: [...bibliotecas.slice(1), { ...bibliotecas[0]!, state: 'draft' }],
    }),
  ).toThrow('final')
  const novo = planoDaTrilha(trilha, marcados(), null, { bibliotecas })
  if (novo.acao !== 'criar') throw Error('Faltou criar a trilha.')
  expect(novo.corpo.items).toEqual(
    [1, 2, 3, 4].map((n) => ({ kind: n > 2 ? 'library' : 'course', id: id(n), challenge: false })),
  )
  const items = novo.corpo.items.map((item, position) => ({ ...item, position, unitId: id(10) }))
  const atual = trilhaNoAmbiente({ items })
  expect(planoDaTrilha(trilha, marcados(), atual, { bibliotecas })).toEqual({
    acao: 'nada',
    id: atual.id,
  })
  const alterada = planoDaTrilha(
    trilha,
    marcados(),
    { ...atual, items: items.slice(1) },
    { bibliotecas },
  )
  if (alterada.acao !== 'mudar') throw Error('Faltou acrescentar o curso.')
  expect(alterada.corpo.items[1]?.unit).toBe(id(10))
})
