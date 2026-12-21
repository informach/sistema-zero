import { afterEach, expect, mock, test } from 'bun:test'
import { cleanup, render } from '@testing-library/react'
import { act, type ReactNode, use } from 'react'
import { FaiscaEspacoTopo } from '../src/components/kids/faisca/faisca-espaco'
import { bandTabletBar } from '../src/components/kids/faisca/faisca-nav'
import { FamilyWatchNotice } from '../src/components/kids/family-watch-notice'
import { KidsAvatar } from '../src/components/kids/kids-avatar'
import { PlatformSupports } from '../src/components/kids/platform-supports'
import { homeModel } from '../src/lib/home-model'
import type { MyCourseView } from '../src/lib/types'
import { emptyHome, homeCourse, homeCreation } from './fixtures/home-data'

const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ refresh() {} }) }))
const { FaiscaHome } = await import('../src/components/kids/home/faisca-home')
afterEach(cleanup)

const novidade: MyCourseView = {
  courseId: 'id-farol',
  courseSlug: 'farol',
  title: 'A Chave do Farol',
  subtitle: null,
  coverImageUrl: null,
  access: { accessType: 'course', expiresAt: null },
  progress: { completedLessons: 0, totalLessons: 12, percent: 0 },
  continueLessonId: null,
}

function renderHome(
  sources = emptyHome(),
  extra: { novidade?: MyCourseView; aviso?: boolean; avatar?: ReactNode } = {},
) {
  const model = homeModel(sources)
  return render(
    <PlatformSupports viewerId="viewer" band="faisca" readOnly={false}>
      <FaiscaHome
        greetName="Lia"
        avatar={extra.avatar}
        pintaAvailable
        model={model}
        creations={sources.creations.flatMap((read) => read.items)}
        novidade={extra.novidade ?? null}
        avisoFamilia={extra.aviso ? <FamilyWatchNotice variante="faisca" /> : undefined}
      />
    </PlatformSupports>,
  )
}

test('primeira vez: o Zappy se apresenta e o Começar leva à primeira proposta', () => {
  const view = renderHome()
  expect(view.getByRole('heading', { level: 1, name: 'Oi, Lia!' })).toBeTruthy()
  expect(view.getByText('Eu sou o Zappy! Vamos começar? Pinta.')).toBeTruthy()
  expect(view.getByRole('link', { name: 'Começar' }).getAttribute('href')).toBe('/pinta')
  expect(view.getByRole('link', { name: 'Quero desenhar' }).getAttribute('href')).toBe('/pinta')
  expect(view.getByText('Um adulto fica com você.')).toBeTruthy()
})

test.each([
  '/avatar-lia.webp',
  null,
])('a porta Meu espaço usa o mesmo retrato da página do perfil (%s)', (avatarPhotoUrl) => {
  const inicio = renderHome(emptyHome(), {
    avatar: avatarPhotoUrl ? <KidsAvatar photoUrl={avatarPhotoUrl} /> : undefined,
  })
  const porta = inicio.getByRole('link', { name: 'Meu espaço' })
  expect(porta.getAttribute('href')).toBe('/perfil')
  expect(porta.hasAttribute('data-segurar-para-ouvir')).toBe(true)
  const espaco = render(
    <FaiscaEspacoTopo nome="Lia" fotoDoAvatar={avatarPhotoUrl} trilhas={null} />,
  )
  const retrato = espaco.container.querySelector('[data-avatar-do-espaco]')
  if (avatarPhotoUrl) {
    expect(porta.querySelector('img')?.getAttribute('src')).toBe(avatarPhotoUrl)
    expect(retrato?.querySelector('img')?.getAttribute('src')).toBe(avatarPhotoUrl)
  } else {
    expect(porta.querySelector('img')).toBeNull()
    expect(porta.querySelector('svg title')?.textContent).toBe('Avatar padrão')
    expect(porta.querySelector('svg:has(title)')?.outerHTML).toBe(
      retrato?.querySelector('svg:has(title)')?.outerHTML,
    )
  }
})

test('a porta Meu espaço funciona enquanto o retrato do perfil carrega', async () => {
  const { promise, resolve } = Promise.withResolvers<string>()
  function RetratoDoPerfil() {
    return <KidsAvatar photoUrl={use(promise)} />
  }
  const view = await act(async () => renderHome(emptyHome(), { avatar: <RetratoDoPerfil /> }))
  const porta = view.getByRole('link', { name: 'Meu espaço' })
  expect(porta.getAttribute('href')).toBe('/perfil')
  expect(porta.querySelector('svg title')?.textContent).toBe('Avatar padrão')
  expect(view.getByRole('link', { name: 'Começar' })).toBeTruthy()

  await act(async () => resolve('/avatar-lia.webp'))
  expect(porta.querySelector('img')?.getAttribute('src')).toBe('/avatar-lia.webp')
  expect(view.getByRole('link', { name: 'Meu espaço' })).toBe(porta)
})

test('retomar: o Continuar abre o trabalho e as criações aparecem com a ferramenta', () => {
  const view = renderHome({
    ...emptyHome(),
    creations: [{ items: [homeCreation], complete: true }],
  })
  expect(view.getByRole('link', { name: 'Continuar' }).getAttribute('href')).toBe(homeCreation.href)
  expect(view.getByRole('heading', { name: 'Minhas criações' })).toBeTruthy()
  const blocos = view.getByRole('navigation', { name: 'Escolha o que fazer' })
  expect(blocos.querySelectorAll('a')).toHaveLength(3)
})

test('curso: as estrelas mostram a parte de 3 das aulas concluídas', () => {
  const view = renderHome({ ...emptyHome(), courses: [homeCourse(1, 'aula-2')] })
  expect(view.getByRole('img', { name: '1 de 3 estrelas acesas' })).toBeTruthy()
})

test('canvas do Início: a novidade vem depois das portas e antes das criações', () => {
  const view = renderHome(
    { ...emptyHome(), creations: [{ items: [homeCreation], complete: true }] },
    { novidade, aviso: true },
  )
  const novidadeH = view.getByRole('heading', { name: 'Novidade!' })
  const criacoes = view.getByRole('heading', { name: 'Minhas criações' })
  const portas = view.getByRole('navigation', { name: 'Escolha o que fazer' })
  const depois = (a: Node, b: Node) =>
    Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
  expect(depois(portas, novidadeH)).toBe(true)
  expect(depois(novidadeH, criacoes)).toBe(true)
  expect(view.getByRole('link', { name: 'A Chave do Farol' }).getAttribute('href')).toBe(
    '/cursos/farol?de=inicio',
  )
  for (const porta of portas.querySelectorAll('a')) {
    expect(porta.hasAttribute('data-segurar-para-ouvir')).toBe(true)
  }
  // O nome da criação aparece uma vez, legível, e o cartão tem o selo da ferramenta.
  expect(view.getByRole('link', { name: homeCreation.title })).toBeTruthy()
  expect(view.getByText('Sua família vê o que você faz aqui e quanto tempo você usa.')).toBeTruthy()
})

test('canvas do Início: primeira vez sem novidade, mesmo com uma no ar', () => {
  const view = renderHome(emptyHome(), { novidade })
  expect(view.queryByRole('heading', { name: 'Novidade!' }) === null).toBe(true)
})

test('canvas do Início: sem criações, a prateleira convida a fazer a primeira', () => {
  const view = renderHome({ ...emptyHome(), courses: [homeCourse(1, 'aula-2')] })
  expect(view.getByRole('heading', { name: 'Minhas criações' })).toBeTruthy()
  expect(view.getByRole('link', { name: /Faça sua primeira criação/ }).getAttribute('href')).toBe(
    '/criar',
  )
  expect(view.queryByRole('link', { name: 'Ver todas' }) === null).toBe(true)
})

test('canvas do Início: curso com as 3 estrelas acesas vira "Rever"', () => {
  const view = renderHome({
    ...emptyHome(),
    availableTools: [],
    courses: [homeCourse(3, 'aula-3')],
  })
  expect(view.getByRole('img', { name: '3 de 3 estrelas acesas' })).toBeTruthy()
  expect(view.getByRole('link', { name: 'Rever' })).toBeTruthy()
})

test('o tablet em pé usa a barra de baixo nas páginas das faixas da proposta visual', () => {
  expect(bandTabletBar('faisca', '/')).toBe(true)
  expect(bandTabletBar('faisca', '/trilhas')).toBe(true)
  expect(bandTabletBar('explorador', '/')).toBe(true)
  expect(bandTabletBar('construtor', '/')).toBe(true)
  // O Inventor e o Arquiteto também usam a barra de baixo no tablet em pé (as pranchas T1).
  expect(bandTabletBar('inventor', '/')).toBe(true)
  expect(bandTabletBar('arquiteto', '/')).toBe(true)
  expect(bandTabletBar(null, '/')).toBe(false)
  expect(bandTabletBar('faisca', '/cursos/oi-gato/aulas/a1')).toBe(false)
  expect(bandTabletBar('faisca', '/estudio')).toBe(false)
  // A galeria da ferramenta na Faísca segue com a barra de baixo; o jogo aberto, não.
  expect(bandTabletBar('faisca', '/estudio', true)).toBe(true)
  expect(bandTabletBar('faisca', '/quarto')).toBe(false)
})
