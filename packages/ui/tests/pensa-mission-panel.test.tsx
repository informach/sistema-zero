/**
 * A missão do Pensa dentro das oficinas (20/10/2026, desenho aprovado). O pacote não tem DOM de
 * teste: a marcação estática prova o que cada estado mostra. O clique e o foco ficam nos testes
 * do Estúdio, do Pinta e do Molda, que montam o painel de verdade.
 */
import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { CreatorPresentationProvider } from '../src/components/ui/creator-presentation'
import { PensaMissionPanel } from '../src/components/ui/pensa-mission-panel'
import type { PensaMissionSession } from '../src/components/ui/pensa-mission-session'
import { missionSessionFixture } from './mission-fixture'

function html(session: PensaMissionSession, recovery?: string) {
  return renderToStaticMarkup(
    <PensaMissionPanel session={session} recovery={recovery ? <p>{recovery}</p> : undefined} />,
  )
}
const texto = (markup: string) =>
  markup
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

describe('PensaMissionPanel', () => {
  test('aberta: o estado, qual missão é, o que fazer, como conferir e as ações', () => {
    const session = { ...missionSessionFixture(), order: { index: 4, total: 9 } }
    const markup = html(session)
    const lido = texto(markup)
    expect(lido).toContain('Missão do plano')
    expect(lido).toContain('Fazendo Missão 4 de 9 · Bosque')
    expect(lido).toContain('Desenhar a nave')
    expect(lido).toContain('Crie a nave do seu jogo.')
    expect(lido).toContain('Como deve ser')
    expect(lido).toContain('Como conferir')
    expect(lido).toContain('Pronto quando: Você reconhece a nave.')
    expect(lido).toContain('Conferi e está pronto')
    expect(lido).toContain('A missão fica pronta e a próxima aparece aqui.')
    expect(lido).toContain('Ajuda para esta missão')
    expect(lido).toContain('Voltar ao plano')
    expect(lido).toContain('Onde parei')
    // Um botão de cor só: o de conferir.
    expect(markup.match(/kz-botao--projeto/g)?.length).toBe(1)
  })

  test('sem o plano carregado, nada de número inventado', () => {
    const lido = texto(html(missionSessionFixture()))
    expect(lido).toContain('Bosque')
    expect(lido).not.toMatch(/missão \d+ de \d+/i)
  })

  test('"Onde parei" começa no Construtor', () => {
    const na = (band: 'explorador' | 'construtor') =>
      texto(
        renderToStaticMarkup(
          <CreatorPresentationProvider value={{ band, tone: 'light', preferences: {} } as never}>
            <PensaMissionPanel session={missionSessionFixture()} />
          </CreatorPresentationProvider>,
        ),
      )
    expect(na('explorador')).not.toContain('Onde parei')
    expect(na('construtor')).toContain('Onde parei')
  })

  test('fechada: a linha com o estado, o nome e "Ver a missão", sem o corpo', () => {
    const session = {
      ...missionSessionFixture(),
      collapsed: true,
      order: { index: 4, total: 9 },
    }
    const lido = texto(html(session))
    expect(lido).toBe('Fazendo Desenhar a nave Missão 4 de 9 Ver a missão')
  })

  test('fechada com recado, o recado fica', () => {
    const session = { ...missionSessionFixture(), collapsed: true }
    expect(texto(html(session, 'Este desenho não está neste aparelho.'))).toContain(
      'Este desenho não está neste aparelho.',
    )
  })

  test('jogo em equipe: a linha lilás diz quem programa e recebe a arte', () => {
    const session = { ...missionSessionFixture(), handoffTo: { name: 'Bia' } }
    const lido = texto(html(session))
    expect(lido).toContain(
      'Você faz as artes. Bia programa e recebe o que você criar nesta missão.',
    )
    expect(lido).toContain('Depois de conferir, Bia encontra esta arte no Estúdio.')
    // Sem o primeiro nome, a frase fala de quem programa, sem inventar um nome.
    const semNome = texto(html({ ...missionSessionFixture(), handoffTo: { name: null } }))
    expect(semNome).toContain(
      'Você faz as artes. Quem programa recebe o que você criar nesta missão.',
    )
    expect(semNome).toContain('Depois de conferir, quem programa encontra esta arte no Estúdio.')
    // Missão de programação não tem entrega para outra pessoa.
    const feature = missionSessionFixture()
    feature.mission = {
      ...feature.mission,
      kind: 'feature',
      destination: 'studio',
    } as PensaMissionSession['mission']
    expect(texto(html({ ...feature, handoffTo: { name: 'Bia' } }))).not.toContain(
      'Você faz as artes',
    )
  })

  test('pronta: o recado da próxima missão, o caminho e o "Quero mexer de novo"', () => {
    const session = missionSessionFixture()
    session.progress = { ...session.progress, status: 'completed' }
    session.nextMission = { title: 'Faça a nave voar', destination: 'studio' }
    session.nextMissionLabel = 'Continuar no Estúdio'
    const lido = texto(html(session))
    expect(lido).toContain('Missão pronta. A próxima é Faça a nave voar, no Estúdio.')
    expect(lido).toContain('Continuar no Estúdio')
    expect(lido).toContain('Quero mexer de novo')
    expect(lido).toContain('Pronta')
    expect(lido).not.toContain('Conferi e está pronto')
  })

  test('pronta e sem próxima missão, "Voltar ao plano" aparece uma vez só', () => {
    const session = missionSessionFixture()
    session.progress = { ...session.progress, status: 'completed' }
    session.nextMissionLabel = 'Voltar ao plano'
    const lido = texto(html(session))
    expect(lido.match(/Voltar ao plano/g)?.length).toBe(1)
    expect(lido).toContain('Missão pronta.')
    // Com próxima missão, o caminho de volta continua ao lado da ajuda.
    session.nextMissionLabel = 'Continuar meu caminho'
    expect(texto(html(session)).match(/Voltar ao plano/g)?.length).toBe(1)
    expect(texto(html(session))).toContain('Continuar meu caminho')
  })

  test('as ações da preparação, do teste e da reconferência', () => {
    const setup = missionSessionFixture()
    setup.mission = {
      ...setup.mission,
      kind: 'setup',
      destination: 'studio',
      setup: {
        type: 'extensions',
        authoring: 'blocks',
        runtimeExtensionId: 'game-2d',
        requiredAuxiliaryExtensionIds: [],
        recommendation: 'Recomendo Jogo 2D.',
      },
    } as PensaMissionSession['mission']
    expect(texto(html(setup))).toContain('Já preparei')
    const review = missionSessionFixture()
    review.progress = { ...review.progress, validity: 'needs_review' }
    expect(texto(html(review))).toContain('Conferi de novo')
  })

  test('a ajuda lista só as referências com endereço', () => {
    const session = missionSessionFixture()
    session.references = [
      { kind: 'lesson', id: 'a', title: 'Cliques e sprites', href: '/cursos/x/aulas/y' },
      { kind: 'help', id: 'b', title: 'Sem link', href: null },
    ]
    const markup = html(session)
    expect(texto(markup)).toContain('Aulas e ajudas para rever')
    expect(markup).toContain('href="/cursos/x/aulas/y"')
    expect(texto(markup)).not.toContain('Sem link')
  })
})
