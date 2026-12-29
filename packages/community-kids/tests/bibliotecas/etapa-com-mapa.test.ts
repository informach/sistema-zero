import { describe, expect, test } from 'bun:test'
import {
  EXPLORADOR_BASICO_STOPS,
  FAISCA_TRAILS,
  type FaiscaTrail,
} from '@sistemazero/core/activity-games'
import {
  constructorGames,
  constructorTitle,
} from '@sistemazero/core/activity-games/construtor-financas'
import { VILA_MISSOES, vilaTitle } from '@sistemazero/core/activity-games/vila'
import type { LearnerTrackItemView } from '@sistemazero/core/band-tracks'
import {
  desenhoDoDocumento,
  etapaTemMapa,
  mapaDaEtapa,
  niveisDaEtapa,
  provaDaEtapa,
  separarLaboratorios,
} from '../../src/components/kids/bibliotecas/etapa-com-mapa'
import {
  avancado,
  intermediario,
  titulos,
  vila,
} from '../../src/components/kids/computacao/catalogo'
import { catalogues } from '../support/catalogos-matematica'

/** A etapa biblioteca da trilha abre o mesmo mapa da página Bibliotecas, nunca o formulário. */
const atividades = (titulos: readonly string[]) =>
  titulos.map((title, i) => ({ id: `a${i}`, title, revisionId: `r${i}` }))
const daTrilha = (trilha: FaiscaTrail | undefined) => trilha?.stops.map((s) => s.title) ?? []

describe('a etapa biblioteca abre o mapa', () => {
  test('na Faísca e no Explorador, com a biblioteca completa', () => {
    const faisca = daTrilha(FAISCA_TRAILS.find((t) => t.perfil === 'faisca'))
    expect(faisca.length).toBeGreaterThan(0)
    expect(mapaDaEtapa(atividades(faisca))?.desenho.faixa).toBe('faisca')
    expect(etapaTemMapa(atividades(EXPLORADOR_BASICO_STOPS.map((s) => s.title)))).toBe(true)
    expect(etapaTemMapa(atividades(VILA_MISSOES.map((g) => vilaTitle(g.title))))).toBe(true)
    expect(etapaTemMapa(atividades(VILA_MISSOES.slice(1).map((g) => g.title)))).toBe(false)
  })

  test('em Matemática do Construtor em diante, em todos os níveis', () => {
    for (const casos of Object.values(catalogues)) {
      const completas = [...new Map(casos.map((c) => [c.id, c.atividade]))].map(([id, title]) => ({
        id,
        title,
        revisionId: `r-${id}`,
      }))
      expect(mapaDaEtapa(completas)?.desenho.materia).toBe('matematica')
      expect(etapaTemMapa(completas.slice(1))).toBe(false)
    }
  })

  test('em Educação financeira do Construtor, com todas as missões', () => {
    const missoes = atividades(constructorGames.map((g) => constructorTitle(g.title)))
    expect(etapaTemMapa(missoes)).toBe(true)
    expect(etapaTemMapa(missoes.slice(1))).toBe(false)
  })

  test('e a biblioteca comum ou vazia segue na lista', () => {
    expect(etapaTemMapa(atividades(['Contar moedas', 'Placar na tela']))).toBe(false)
    expect(etapaTemMapa([])).toBe(false)
  })
})

const biblioteca = (libraryId: string, titulos: readonly string[], done = 0) =>
  ({
    id: libraryId,
    library: { libraryId, activities: atividades(titulos), done, total: titulos.length },
  }) as unknown as LearnerTrackItemView
const curso = { id: 'curso', library: null } as unknown as LearnerTrackItemView

describe('a última ilha do mapa', () => {
  const mapa = biblioteca('mapa', ['Contar moedas', 'Placar na tela'])

  test('é a prova que vem depois na trilha, com o que já foi feito', () => {
    const prova = biblioteca('prova', ['Simulado'], 1)
    expect(provaDaEtapa({ id: 't', items: [mapa, curso, prova] }, mapa)).toEqual({
      nome: 'Simulado final',
      href: '/bibliotecas/atividade/a0?revisao=r0&biblioteca=prova&de=trilha-t',
      feito: true,
    })
  })

  test('não existe sem prova, nem quando a prova vem antes', () => {
    const prova = biblioteca('prova', ['Simulado'])
    expect(provaDaEtapa({ id: 't', items: [mapa, curso] }, mapa)).toBeNull()
    expect(provaDaEtapa({ id: 't', items: [prova, mapa] }, mapa)).toBeNull()
  })

  test('em Educação financeira se chama Revisão final', () => {
    const vila = biblioteca(
      'vila',
      VILA_MISSOES.map((g) => vilaTitle(g.title)),
    )
    const prova = biblioteca('prova', ['Revisão'])
    expect(provaDaEtapa({ id: 't', items: [vila, prova] }, vila)?.nome).toBe('Revisão final')
  })
})

test('as missões extras preservam a identidade, a ordem e o mapa original', () => {
  const jogos = atividades(daTrilha(FAISCA_TRAILS.find((t) => t.perfil === 'faisca')))
  expect(separarLaboratorios(jogos).paradas).toBe(jogos)
  const lab = { id: 'lab', title: 'Laboratório · Sequências', revisionId: 'rev' }
  const misto = [...jogos.slice(0, 2), lab, ...jogos.slice(2)]
  expect(separarLaboratorios(misto)).toEqual({
    paradas: jogos,
    laboratorios: [{ nome: 'Sequências', atividade: lab }],
  })
  expect(mapaDaEtapa(misto)).toEqual(mapaDaEtapa(jogos))
  expect(mapaDaEtapa([lab])).toBeNull()
  expect(separarLaboratorios([{ title: 'Laboratório ·  ' }]).laboratorios).toEqual([])
})

test('link avulso antecipa apenas a arte do catálogo completo de Computação autorizado', () => {
  const items = titulos.map((title) => ({ title }))
  expect(desenhoDoDocumento()).toBeUndefined()
  expect(desenhoDoDocumento({ items, hasMore: true })).toBeUndefined()
  expect(desenhoDoDocumento({ items: items.slice(1), hasMore: false })).toBeUndefined()
  expect(desenhoDoDocumento({ items: [{ title: 'Outro curso' }], hasMore: false })).toBeUndefined()
  expect(desenhoDoDocumento({ items, hasMore: false })).toEqual({
    materia: 'computacao',
    nivel: 'basico',
    faixa: 'faisca',
  })
})

test('as missões do computador seguem o número do título, em qualquer ordem que o acervo venha', () => {
  const veio = [
    'Laboratório 3 · Dois cartazes',
    'O mapa sem enfeites',
    'Laboratório 1 · Onde está meu desenho?',
    'Laboratório 2 · Procure no mural',
  ].map((title) => ({ title }))
  const { paradas, laboratorios } = separarLaboratorios(veio)
  expect(paradas.map((p) => p.title)).toEqual(['O mapa sem enfeites'])
  expect(laboratorios.map((l) => l.nome)).toEqual([
    'Onde está meu desenho?',
    'Procure no mural',
    'Dois cartazes',
  ])
})

test('trocar o nível da Digitação preserva a trilha e não inclui outra faixa, curso ou desafio', () => {
  const items = [
    curso,
    biblioteca('feira', ['A feirinha do Zappy', 'Um par de frutas', 'Um par diferente']),
    biblioteca('base', ['Ache a vogal', 'O eco da letra', 'Troca de tecla']),
    biblioteca('outra', ['Mãos na base', 'Folha por folha', 'Canteiros separados']),
    biblioteca('meio', ['Três batidas', 'Dois sons', 'Um toque por vez']),
    biblioteca('prova', ['Desafio final']),
  ]
  expect(
    niveisDaEtapa({ id: 't', items }, { faixa: 'faisca', materia: 'empreendedorismo' })?.map(
      ({ id, href }) => [id, href],
    ),
  ).toEqual([['basico', '/trilhas/t/biblioteca/feira']])
  expect(
    niveisDaEtapa({ id: 't', items }, { faixa: 'faisca', materia: 'digitacao' })?.map(
      ({ id, href }) => [id, href],
    ),
  ).toEqual([
    ['basico', '/trilhas/t/biblioteca/base'],
    ['intermediario', '/trilhas/t/biblioteca/meio'],
  ])
})

test('Computação usa as etapas completas da mesma faixa, mesmo com laboratórios', () => {
  const items = [
    curso,
    biblioteca('base', ['Laboratório 1 · Cartaz', ...titulos]),
    biblioteca('vizinha', vila),
    biblioteca('incompleta', intermediario.slice(1)),
    biblioteca('teclado', ['Ache a vogal', 'O eco da letra', 'Troca de tecla']),
    biblioteca('meio', intermediario),
    biblioteca('fim', avancado),
    biblioteca('prova', ['Simulado final']),
  ]
  const trilha = { id: 't', items }
  expect(
    niveisDaEtapa(trilha, { faixa: 'faisca', materia: 'computacao' })?.map(({ id, href }) => [
      id,
      href,
    ]),
  ).toEqual([
    ['basico', '/trilhas/t/biblioteca/base'],
    ['intermediario', '/trilhas/t/biblioteca/meio'],
    ['avancado', '/trilhas/t/biblioteca/fim'],
  ])
  expect(niveisDaEtapa(trilha, { faixa: 'faisca', materia: 'matematica' })).toBeUndefined()
})
