import { describe, expect, test } from 'bun:test'
import type { MyWallsView, MyWallView } from '@sistemazero/core/institutions'
import {
  backToSection,
  CREATORS_WALL_HREF,
  NAV_ITEMS,
  navMatch,
  navSectionOf,
  navWallsOf,
  visibleChildren,
} from '../src/components/kids/nav'
import { communityHeroFor, courseMuralHref, showChallengeCard } from '../src/lib/kids-walls-screens'

// Famílias e Escolas, lote 17 (contrato `docs/familias-e-escolas/contratos/lote-17-mural.md`,
// seção 8, regra adotada 70): um filho da Comunidade por mural de instituição; o Mural dos
// Criadores sai SÓ com `creators === 'not-in-plan'`; `/murais` acende a Comunidade; a leitura que
// falha deixa o menu de hoje.

const SCHOOL = '0b6f2c1e-8d4a-4c3b-9a71-2f5e8d9c1a00'
const SCHOOL_2 = '5a6b7c8d-9e0f-4a1b-8c2d-3e4f5a6b7c8d'
const PROJECT = '7c1d9e2a-3b4f-4a5c-8d6e-1f2a3b4c5d6e'

const school = (id: string, name: string): MyWallView => ({
  slug: `mural-${id}`,
  kind: 'instituicao',
  institution: { id, kind: 'escola', name },
  segment: 'anos-finais',
  canPublish: true,
  paused: false,
})
const project: MyWallView = {
  slug: `mural-${PROJECT}`,
  kind: 'instituicao',
  institution: { id: PROJECT, kind: 'parceira', name: 'Projeto Semear' },
  segment: null,
  canPublish: true,
  paused: false,
}
const creators: MyWallView = {
  slug: 'mural-dos-criadores',
  kind: 'criadores',
  institution: null,
  segment: null,
  canPublish: true,
  paused: false,
}

const comunidade = NAV_ITEMS.find((item) => item.href === '/comunidade')
if (!comunidade) throw new Error('a Comunidade sumiu do menu')
const hrefs = (view: MyWallsView | null) =>
  visibleChildren(comunidade, null, navWallsOf(view)).map((child) => child.href)
const TODAY = ['/comunidade', CREATORS_WALL_HREF, '/clube-dos-criadores', '/ranking']

describe('o menu com os murais', () => {
  test('leitura falha (null) = o menu de hoje', () => {
    expect(navWallsOf(null)).toBeNull()
    expect(hrefs(null)).toEqual(TODAY)
  })

  test('sem vínculo, com o Mural aberto: igual a hoje', () => {
    expect(hrefs({ creators: 'open', walls: [creators], defaultWall: creators.slug })).toEqual(
      TODAY,
    )
    // Fechado (o teaser de hoje) também fica: só o `not-in-plan` tira o Mural.
    expect(hrefs({ creators: 'locked', walls: [], defaultWall: null })).toEqual(TODAY)
  })

  test('um filho por mural de instituição, logo depois do Mural dos Criadores', () => {
    const view: MyWallsView = {
      creators: 'open',
      walls: [creators, school(SCHOOL, 'Colégio Araucária'), project],
      defaultWall: creators.slug,
    }
    expect(hrefs(view)).toEqual([
      '/comunidade',
      CREATORS_WALL_HREF,
      `/murais/${SCHOOL}`,
      `/murais/${PROJECT}`,
      '/clube-dos-criadores',
      '/ranking',
    ])
    const labels = visibleChildren(comunidade, null, navWallsOf(view)).map((child) => child.label)
    expect(labels).toContain('Mural da escola')
    expect(labels).toContain('Mural do projeto')
  })

  test('not-in-plan: o Mural dos Criadores sai e o da escola fica', () => {
    const view: MyWallsView = {
      creators: 'not-in-plan',
      walls: [school(SCHOOL, 'Colégio Araucária')],
      defaultWall: `mural-${SCHOOL}`,
    }
    expect(hrefs(view)).toEqual([
      '/comunidade',
      `/murais/${SCHOOL}`,
      '/clube-dos-criadores',
      '/ranking',
    ])
  })

  test('duas escolas: o rótulo leva o nome de cada uma', () => {
    const view: MyWallsView = {
      creators: 'not-in-plan',
      walls: [school(SCHOOL, 'Colégio Araucária'), school(SCHOOL_2, 'Escola Ipê')],
      defaultWall: null,
    }
    const labels = visibleChildren(comunidade, null, navWallsOf(view)).map((child) => child.label)
    expect(labels).toContain('Mural · Colégio Araucária')
    expect(labels).toContain('Mural · Escola Ipê')
  })

  test('/murais acende a Comunidade e a setinha volta para ela', () => {
    expect(navMatch(comunidade)).toContain('/murais')
    expect(navSectionOf(`/murais/${SCHOOL}`)?.href).toBe('/comunidade')
    expect(backToSection(`/murais/${SCHOOL}`)).toEqual({
      href: '/comunidade',
      label: 'Voltar à Comunidade',
    })
  })

  test('os outros grupos não ganham os murais', () => {
    const criar = NAV_ITEMS.find((item) => item.href === '/criar')
    if (!criar) throw new Error('o Criar sumiu do menu')
    const view: MyWallsView = {
      creators: 'not-in-plan',
      walls: [school(SCHOOL, 'Colégio Araucária')],
      defaultWall: null,
    }
    expect(visibleChildren(criar, null, navWallsOf(view))).toEqual(visibleChildren(criar, null))
  })
})

describe('as telas da Comunidade, do Início e do curso', () => {
  const notInPlan: MyWallsView = {
    creators: 'not-in-plan',
    walls: [school(SCHOOL, 'Colégio Araucária')],
    defaultWall: null,
  }
  test('o herói da Comunidade', () => {
    expect(communityHeroFor(null)).toEqual({ kind: 'creators' })
    expect(communityHeroFor({ creators: 'open', walls: [creators], defaultWall: null })).toEqual({
      kind: 'creators',
    })
    expect(communityHeroFor(notInPlan)).toEqual({
      kind: 'institution',
      label: 'Mural da escola',
      href: `/murais/${SCHOOL}`,
    })
    expect(communityHeroFor({ creators: 'not-in-plan', walls: [], defaultWall: null })).toEqual({
      kind: 'none',
    })
  })

  test('o desafio do mês e o link do curso', () => {
    expect(showChallengeCard(null)).toBe(true)
    expect(showChallengeCard(notInPlan)).toBe(false)
    expect(courseMuralHref(null)).toBeUndefined()
    expect(courseMuralHref({ creators: 'locked', walls: [], defaultWall: null })).toBeUndefined()
    expect(courseMuralHref(notInPlan)).toBe(`/murais/${SCHOOL}`)
    expect(courseMuralHref({ creators: 'not-in-plan', walls: [], defaultWall: null })).toBeNull()
  })
})
