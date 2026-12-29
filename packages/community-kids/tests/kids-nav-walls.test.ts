import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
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
import {
  courseMuralHref,
  creatorsNotInPlan,
  showChallengeCard,
} from '../src/lib/kids-walls-screens'

// Famílias e Escolas, lote 17 (regra adotada 70): o Mural dos Criadores sai SÓ com
// `creators === 'not-in-plan'` (o degrau da conta não lê o Mural, como o plano pelo código); a
// leitura que falha deixa o menu de sempre. Sem telas de instituição (03/12/2026): um mural de
// instituição que o hub ainda devolva não vira item do menu, herói nem link.

const SCHOOL = '0b6f2c1e-8d4a-4c3b-9a71-2f5e8d9c1a00'

const school: MyWallView = {
  slug: `mural-${SCHOOL}`,
  kind: 'instituicao',
  institution: { id: SCHOOL, kind: 'escola', name: 'Colégio Araucária' },
  segment: 'anos-finais',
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
// O Ranking virou item do menu (trilhas por faixa, U1): não é mais filho da Comunidade.
const TODAY = ['/comunidade', CREATORS_WALL_HREF, '/clube-dos-criadores']
const notInPlan: MyWallsView = { creators: 'not-in-plan', walls: [], defaultWall: null }

describe('o menu e o Mural dos Criadores', () => {
  test('leitura falha (null) = o menu de sempre', () => {
    expect(navWallsOf(null)).toBeNull()
    expect(hrefs(null)).toEqual(TODAY)
  })

  test('com o Mural aberto ou fechado: igual a sempre', () => {
    expect(hrefs({ creators: 'open', walls: [creators], defaultWall: creators.slug })).toEqual(
      TODAY,
    )
    // Fechado (o teaser de hoje) também fica: só o `not-in-plan` tira o Mural.
    expect(hrefs({ creators: 'locked', walls: [], defaultWall: null })).toEqual(TODAY)
  })

  test('not-in-plan: o Mural dos Criadores sai e o resto da Comunidade fica', () => {
    expect(navWallsOf(notInPlan)).toEqual({ hideCreators: true })
    expect(hrefs(notInPlan)).toEqual(['/comunidade', '/clube-dos-criadores'])
  })

  test('um mural de instituição devolvido pelo hub não vira item do menu', () => {
    const view: MyWallsView = {
      creators: 'open',
      walls: [creators, school],
      defaultWall: creators.slug,
    }
    expect(hrefs(view)).toEqual(TODAY)
    expect(hrefs({ ...view, creators: 'not-in-plan' })).toEqual([
      '/comunidade',
      '/clube-dos-criadores',
    ])
  })

  test('/murais não é mais rota do Kids: não acende a Comunidade nem está no proxy', () => {
    expect(navMatch(comunidade)).not.toContain('/murais')
    expect(navSectionOf(`/murais/${SCHOOL}`)).toBeNull()
    expect(backToSection(`/murais/${SCHOOL}`)).toBeNull()
    const proxy = readFileSync(resolve(import.meta.dir, '../src/proxy.ts'), 'utf8')
    expect(proxy).not.toContain('/murais')
  })

  test('os outros grupos não mudam com o Mural escondido', () => {
    const criar = NAV_ITEMS.find((item) => item.href === '/criar')
    if (!criar) throw new Error('o Criar sumiu do menu')
    expect(visibleChildren(criar, null, navWallsOf(notInPlan))).toEqual(
      visibleChildren(criar, null),
    )
  })
})

describe('as telas da Comunidade, do Início e do curso', () => {
  const withSchool: MyWallsView = { creators: 'not-in-plan', walls: [school], defaultWall: null }
  test('o herói da Comunidade some só para quem não lê o Mural', () => {
    expect(creatorsNotInPlan(null)).toBe(false)
    expect(creatorsNotInPlan({ creators: 'open', walls: [creators], defaultWall: null })).toBe(
      false,
    )
    expect(creatorsNotInPlan({ creators: 'locked', walls: [], defaultWall: null })).toBe(false)
    expect(creatorsNotInPlan(notInPlan)).toBe(true)
    expect(creatorsNotInPlan(withSchool)).toBe(true)
  })

  test('o desafio do mês e o link do curso', () => {
    expect(showChallengeCard(null)).toBe(true)
    expect(showChallengeCard(notInPlan)).toBe(false)
    expect(courseMuralHref(null)).toBeUndefined()
    expect(courseMuralHref({ creators: 'locked', walls: [], defaultWall: null })).toBeUndefined()
    // Sem telas de instituição, o link some mesmo com um mural de instituição na resposta.
    expect(courseMuralHref(withSchool)).toBeNull()
    expect(courseMuralHref(notInPlan)).toBeNull()
  })
})
