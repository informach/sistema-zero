import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { resolve } from 'node:path'
import {
  type HubWallInfo,
  type MyWallView,
  WALL_EMPTY_MESSAGE,
  WALL_EMPTY_PUBLISH_HINT,
  WALL_NO_GRADE_MESSAGE,
  WALL_PAUSED_MESSAGE,
} from '@sistemazero/core/institutions'
import type { HubThreadView } from '@sistemazero/member-shell/lib/types'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import {
  InstitutionWallClosing,
  InstitutionWallEmpty,
  InstitutionWallHeader,
  type InstitutionWallSetup,
} from '../src/components/kids/kids-institution-wall'
import { ShowcaseCard } from '../src/components/kids/kids-space-detail'
import { threadsQuery, type WallFilter, wallFilterQuery } from '../src/components/kids/mural-sort'
import { pickInitialChannel } from '../src/components/kids/space-channel'

// Famílias e Escolas, lote 17 (contrato `docs/familias-e-escolas/contratos/lote-17-mural.md`,
// seções 8 e 13.1): a tela C4. Os textos, os filtros ("Todos os jogos", um por ano e "Os meus",
// sem "Mais jogados"), o selo "Novo", o mural pausado, a criança sem ano e o 404 fora da lista.

const originalFetch = globalThis.fetch
beforeEach(() => {
  // O retorno da moderação (no cabeçalho) pede os avisos: nada a mostrar.
  globalThis.fetch = Object.assign(
    mock(async () =>
      Response.json({ unseen: 0, reportsState: 'protected_hold', reports: [], removed: [] }),
    ),
    { preconnect: originalFetch.preconnect },
  )
})
afterEach(() => {
  globalThis.fetch = originalFetch
  cleanup()
})

const SCHOOL = '0b6f2c1e-8d4a-4c3b-9a71-2f5e8d9c1a00'
const CLINIC = '7c1d9e2a-3b4f-4a5c-8d6e-1f2a3b4c5d6e'

const schoolWall: MyWallView = {
  slug: `mural-${SCHOOL}`,
  kind: 'instituicao',
  institution: { id: SCHOOL, kind: 'escola', name: 'Colégio Araucária' },
  segment: 'anos-finais',
  canPublish: true,
  paused: false,
}
const setup = (wall: MyWallView = schoolWall, publishHref: string | null = '/criar') =>
  ({ wall, label: 'Mural da escola', publishHref }) satisfies InstitutionWallSetup
const info = (over: Partial<HubWallInfo> = {}): HubWallInfo => ({
  kind: 'instituicao',
  institution: schoolWall.institution,
  segment: 'anos-finais',
  grades: ['ef6', 'ef7'],
  paused: false,
  ...over,
})

describe('o cabeçalho da C4', () => {
  test('o título, o subtítulo com os anos, "Publicar um jogo" e os filtros', () => {
    const chosen: WallFilter[] = []
    render(
      <InstitutionWallHeader
        setup={setup()}
        info={info()}
        filter={{ kind: 'all' }}
        onFilterChange={(filter) => chosen.push(filter)}
      />,
    )
    expect(screen.getByRole('heading', { name: 'Mural da escola' })).toBeTruthy()
    expect(
      screen.getByText(
        'Jogos do 6º e do 7º ano do Colégio Araucária. Só essas turmas veem este mural.',
      ),
    ).toBeTruthy()
    expect(screen.getByRole('link', { name: /Publicar um jogo/ }).getAttribute('href')).toBe(
      '/criar',
    )
    const chips = screen
      .getAllByRole('button')
      .map((button) => button.textContent ?? '')
      .filter((text) =>
        ['Todos os jogos', '6º ano', '7º ano', 'Os meus', 'Mais jogados'].includes(text),
      )
    expect(chips).toEqual(['Todos os jogos', '6º ano', '7º ano', 'Os meus'])
    fireEvent.click(screen.getByRole('button', { name: '6º ano' }))
    fireEvent.click(screen.getByRole('button', { name: 'Os meus' }))
    expect(chosen).toEqual([{ kind: 'grade', grade: 'ef6' }, { kind: 'mine' }])
  })

  test('sem jogo ainda: o subtítulo pelo segmento', () => {
    render(
      <InstitutionWallHeader
        setup={setup()}
        info={info({ grades: [] })}
        filter={{ kind: 'all' }}
        onFilterChange={() => {}}
      />,
    )
    expect(
      screen.getByText(
        'Jogos dos anos finais do Colégio Araucária. Só essas turmas veem este mural.',
      ),
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: '6º ano' })).toBeNull()
  })

  test('pausado: o recado e sem "Publicar um jogo"', () => {
    render(
      <InstitutionWallHeader
        setup={setup()}
        info={info({ paused: true })}
        filter={{ kind: 'all' }}
        onFilterChange={() => {}}
      />,
    )
    expect(screen.getByText(WALL_PAUSED_MESSAGE)).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Publicar um jogo/ })).toBeNull()
  })

  test('sem ano no vínculo: o recado, sem filtros nem publicar', () => {
    render(
      <InstitutionWallHeader
        setup={setup({ ...schoolWall, segment: null })}
        info={info({ segment: null, grades: [] })}
        filter={{ kind: 'all' }}
        onFilterChange={() => {}}
      />,
    )
    expect(screen.getByText(WALL_NO_GRADE_MESSAGE)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Todos os jogos' })).toBeNull()
    expect(screen.queryByRole('link', { name: /Publicar um jogo/ })).toBeNull()
  })

  test('a clínica: sem filtro por ano e sem "Publicar" sem o Estúdio no menu', () => {
    const clinic: MyWallView = {
      slug: `mural-${CLINIC}`,
      kind: 'instituicao',
      institution: { id: CLINIC, kind: 'clinica', name: 'Clínica Girassol' },
      segment: null,
      canPublish: true,
      paused: false,
    }
    render(
      <InstitutionWallHeader
        setup={{ wall: clinic, label: 'Mural da clínica', publishHref: null }}
        info={{
          kind: 'instituicao',
          institution: clinic.institution,
          segment: null,
          grades: [],
          paused: false,
        }}
        filter={{ kind: 'mine' }}
        onFilterChange={() => {}}
      />,
    )
    expect(
      screen.getByText(
        'Jogos das crianças da Clínica Girassol que participam do mural. Só quem participa vê este mural.',
      ),
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Todos os jogos' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Os meus' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    expect(screen.queryByRole('link', { name: /Publicar um jogo/ })).toBeNull()
  })
})

const NOW = new Date('2026-11-29T12:00:00.000Z')
function thread(over: Partial<HubThreadView> = {}): HubThreadView {
  return {
    id: 't1',
    version: 1,
    channelId: 'c1',
    authorId: null,
    title: 'Chuva de Meteoros',
    slug: 'chuva-de-meteoros',
    body: 'Desvie dos meteoros.',
    isPinned: false,
    isLocked: false,
    status: 'visible',
    pending: false,
    commentCount: 0,
    isShowcase: true,
    authorDisplayName: 'Sofia',
    coverImageUrl: null,
    playId: '11111111-1111-4111-8111-111111111111',
    reactions: [],
    attachments: [],
    lastActivityAt: '2026-11-28T12:00:00.000Z',
    createdAt: '2026-11-28T12:00:00.000Z',
    editedAt: null,
    authorGrade: 'ef6',
    ...over,
  }
}

describe('o cartão do mural da instituição', () => {
  test('"de Sofia · 6º ano", o selo "Novo" e "Jogar"', () => {
    render(
      <ShowcaseCard thread={thread()} viewerId="eu" onOpen={() => {}} wallCard={{ now: NOW }} />,
    )
    expect(screen.getByText('de Sofia · 6º ano')).toBeTruthy()
    expect(screen.getByText('Novo')).toBeTruthy()
    expect(screen.getByText('Jogar')).toBeTruthy()
  })

  test('com 7 dias ou mais, sem o selo; sem ano (clínica), só o nome', () => {
    render(
      <ShowcaseCard
        thread={thread({ createdAt: '2026-11-22T12:00:00.000Z', authorGrade: null })}
        viewerId="eu"
        onOpen={() => {}}
        wallCard={{ now: NOW }}
      />,
    )
    expect(screen.getByText('de Sofia')).toBeTruthy()
    expect(screen.queryByText('Novo')).toBeNull()
  })

  test('o cartão do Mural dos Criadores continua o de sempre', () => {
    render(<ShowcaseCard thread={thread()} viewerId="eu" onOpen={() => {}} />)
    expect(screen.getByText('por Sofia')).toBeTruthy()
    expect(screen.queryByText('Novo')).toBeNull()
  })
})

describe('o vazio, o fim e a lista', () => {
  test('o mural vazio, com e sem a publicação aberta', () => {
    const { unmount } = render(<InstitutionWallEmpty canPublish />)
    expect(screen.getByText(WALL_EMPTY_MESSAGE)).toBeTruthy()
    expect(screen.getByText(WALL_EMPTY_PUBLISH_HINT)).toBeTruthy()
    unmount()
    render(<InstitutionWallEmpty canPublish={false} />)
    expect(screen.queryByText(WALL_EMPTY_PUBLISH_HINT)).toBeNull()
  })

  test('com um filtro ligado, a lista vazia fala do filtro e não do mural', () => {
    const mine = render(<InstitutionWallEmpty canPublish filter={{ kind: 'mine' }} />)
    expect(screen.getByText('Nenhum jogo seu aqui ainda.')).toBeTruthy()
    expect(screen.getByText(WALL_EMPTY_PUBLISH_HINT)).toBeTruthy()
    expect(screen.queryByText(WALL_EMPTY_MESSAGE)).toBeNull()
    mine.unmount()
    const grade = render(
      <InstitutionWallEmpty canPublish filter={{ kind: 'grade', grade: 'ef6' }} />,
    )
    expect(screen.getByText('Nenhum jogo do 6º ano aqui ainda.')).toBeTruthy()
    expect(screen.queryByText(WALL_EMPTY_PUBLISH_HINT)).toBeNull()
    grade.unmount()
    render(<InstitutionWallEmpty canPublish filter={{ kind: 'grade', grade: 'em1' }} />)
    expect(screen.getByText('Nenhum jogo da 1ª série aqui ainda.')).toBeTruthy()
  })

  test('"Quem cuida deste mural"', () => {
    render(<InstitutionWallClosing kind="escola" />)
    expect(screen.getByText('Quem cuida deste mural')).toBeTruthy()
    expect(
      screen.getByText(
        'A equipe do Sistema Zero e a escola cuidam do que aparece aqui. Publicar um jogo no mural da escola conta para a sua Jornada.',
      ),
    ).toBeTruthy()
  })

  test('os filtros na URL da lista e o canal que abre', () => {
    expect(threadsQuery('activity', null)).toBe('')
    expect(threadsQuery('activity', { kind: 'grade', grade: 'ef6' })).toBe('?grade=ef6')
    expect(threadsQuery('recent', { kind: 'mine' })).toBe('?sort=recent&mine=1')
    expect(wallFilterQuery({ kind: 'all' })).toBe('')
    // O hub só devolve o canal do segmento da criança: sem `parede`, o primeiro.
    expect(pickInitialChannel([{ slug: 'anos-finais' }], 'wall')?.slug).toBe('anos-finais')
    expect(pickInitialChannel([{ slug: 'x' }, { slug: 'parede' }], 'wall')?.slug).toBe('parede')
    expect(pickInitialChannel([], 'wall')).toBeNull()
  })
})

describe('a página do mural', () => {
  test('confere o uuid, 404 fora da lista e "tente de novo" sem a leitura', async () => {
    // Num processo próprio: os doubles dos módulos do servidor não vazam para os outros arquivos.
    const child = Bun.spawn(
      [
        process.execPath,
        'test',
        resolve(import.meta.dir, 'fixtures/institution-wall-page.fixture.tsx'),
      ],
      { cwd: resolve(import.meta.dir, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
    )
    const timer = setTimeout(() => child.kill(), 30_000)
    try {
      const [code, out, err] = await Promise.all([
        child.exited,
        new Response(child.stdout).text(),
        new Response(child.stderr).text(),
      ])
      expect(code, out + err).toBe(0)
      expect(out + err).toContain('1 pass')
    } finally {
      clearTimeout(timer)
      if (child.exitCode === null) child.kill()
    }
  }, 35_000)
})
