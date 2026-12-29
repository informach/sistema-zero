import { describe, expect, it } from 'bun:test'
import type { MyWallsView, MyWallView } from '@sistemazero/core/institutions'
import {
  institutionWallPath,
  institutionWallsOf,
  readMyWallsView,
  readWallFromForm,
  shareWallsOf,
  wallUrl,
} from '../src/lib/kids-walls'

const SCHOOL = '0b6f2c1e-8d4a-4c3b-9a71-2f5e8d9c1a00'
const CLINIC = '7c1d9e2a-3b4f-4a5c-8d6e-1f2a3b4c5d6e'
const SCHOOL_SLUG = `mural-${SCHOOL}`
const CLINIC_SLUG = `mural-${CLINIC}`

const creatorsWall: MyWallView = {
  slug: 'mural-dos-criadores',
  kind: 'criadores',
  institution: null,
  segment: null,
  canPublish: true,
  paused: false,
}
const schoolWall: MyWallView = {
  slug: SCHOOL_SLUG,
  kind: 'instituicao',
  institution: { id: SCHOOL, kind: 'escola', name: 'Colégio Araucária' },
  segment: 'anos-finais',
  canPublish: true,
  paused: false,
}
const clinicWall: MyWallView = {
  slug: CLINIC_SLUG,
  kind: 'instituicao',
  institution: { id: CLINIC, kind: 'clinica', name: 'Clínica Girassol' },
  segment: null,
  canPublish: false,
  paused: true,
}
const view: MyWallsView = {
  creators: 'open',
  walls: [creatorsWall, schoolWall, clinicWall],
  defaultWall: 'mural-dos-criadores',
}

describe('readWallFromForm', () => {
  const form = (wall?: string) => {
    const data = new FormData()
    if (wall !== undefined) data.set('wall', wall)
    return data
  }
  it('ausente ou vazio = o mural de sempre', () => {
    expect(readWallFromForm(form(), 'mural-dos-criadores')).toBe('mural-dos-criadores')
    expect(readWallFromForm(form(''), 'mural-dos-criadores')).toBe('mural-dos-criadores')
  })
  it('o Mural dos Criadores e o mural de uma instituição passam', () => {
    expect(readWallFromForm(form('mural-dos-criadores'), 'x')).toBe('mural-dos-criadores')
    expect(readWallFromForm(form(SCHOOL_SLUG), 'x')).toBe(SCHOOL_SLUG)
  })
  it('fora do vocabulário = null (o BFF responde 400)', () => {
    expect(readWallFromForm(form('clube-dos-criadores'), 'x')).toBeNull()
    expect(readWallFromForm(form('mural-dos-criadores-adulto'), 'x')).toBeNull()
    expect(readWallFromForm(form(`mural-${SCHOOL.toUpperCase()}`), 'x')).toBeNull()
    expect(readWallFromForm(form('mural-123'), 'x')).toBeNull()
    const file = new FormData()
    file.set('wall', new File(['x'], 'wall.txt'))
    expect(readWallFromForm(file, 'x')).toBeNull()
  })
})

describe('wallUrl', () => {
  it('o Mural dos Criadores e o mural da instituição, com e sem o post', () => {
    expect(wallUrl('mural-dos-criadores')).toBe('/mural-dos-criadores')
    expect(wallUrl('mural-dos-criadores', 't 1')).toBe('/mural-dos-criadores?thread=t%201')
    expect(wallUrl(SCHOOL_SLUG, 'abc')).toBe(`/murais/${SCHOOL}?thread=abc`)
    expect(institutionWallPath(SCHOOL.toUpperCase())).toBe(`/murais/${SCHOOL}`)
  })
  it('o Mural adulto continua no endereço de sempre', () => {
    expect(wallUrl('mural-dos-criadores-adulto', 'x')).toBe('/mural-dos-criadores-adulto?thread=x')
  })
})

describe('readMyWallsView', () => {
  it('lê a resposta do hub', () => {
    expect(readMyWallsView(view)).toEqual(view)
  })
  it('recusa o que não é a resposta (o menu de hoje)', () => {
    expect(readMyWallsView(null)).toBeNull()
    expect(readMyWallsView({ creators: 'talvez', walls: [], defaultWall: null })).toBeNull()
    expect(readMyWallsView({ creators: 'open', walls: 'x', defaultWall: null })).toBeNull()
  })
  it('tira o mural torto, o repetido e o padrão que não está na lista', () => {
    const read = readMyWallsView({
      creators: 'not-in-plan',
      walls: [
        schoolWall,
        schoolWall,
        // id da instituição diferente do slug
        { ...schoolWall, slug: CLINIC_SLUG },
        // Criadores com outro slug
        { ...creatorsWall, slug: 'mural-dos-criadores-adulto' },
        // segmento fora do vocabulário
        { ...clinicWall, segment: 'creche' },
        { ...clinicWall, canPublish: 'sim' },
      ],
      defaultWall: 'mural-dos-criadores',
    })
    expect(read?.walls.map((wall) => wall.slug)).toEqual([SCHOOL_SLUG])
    expect(read?.defaultWall).toBeNull()
    expect(read?.creators).toBe('not-in-plan')
  })
  it('os murais de instituição, na ordem do hub', () => {
    expect(institutionWallsOf(view).map((wall) => wall.slug)).toEqual([SCHOOL_SLUG, CLINIC_SLUG])
    expect(institutionWallsOf(null)).toEqual([])
  })
})

describe('shareWallsOf', () => {
  it('só os murais em que publica, com o nome e quem vê', () => {
    expect(shareWallsOf(view)).toEqual({
      walls: [
        {
          id: 'mural-dos-criadores',
          name: 'Mural dos Criadores',
          audience: 'Com crianças do Brasil inteiro.',
        },
        {
          id: SCHOOL_SLUG,
          name: 'Mural da escola',
          audience: 'Só as turmas do Colégio Araucária veem.',
        },
      ],
      defaultWall: 'mural-dos-criadores',
    })
  })
  it('sem o padrão do hub na lista, a régua do core escolhe', () => {
    const noCreators: MyWallsView = {
      creators: 'not-in-plan',
      walls: [schoolWall, clinicWall],
      defaultWall: 'mural-dos-criadores',
    }
    expect(shareWallsOf(noCreators).defaultWall).toBe(SCHOOL_SLUG)
  })
  it('nenhum mural para publicar: lista vazia e padrão nulo', () => {
    const none: MyWallsView = { creators: 'locked', walls: [clinicWall], defaultWall: null }
    expect(shareWallsOf(none)).toEqual({ walls: [], defaultWall: null })
  })
})
