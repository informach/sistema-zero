import { afterEach, describe, expect, test } from 'bun:test'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { LessonPlayerProvider } from '@sistemazero/member-shell/components/lesson-player-context'
import { comentarioDaAvaliacao } from '@sistemazero/member-shell/components/lesson-ui/avaliar-curso'
import { CourseRatingFlow } from '@sistemazero/member-shell/components/lesson-ui/course-rating-flow'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ListaDeAulas } from '../src/components/kids/aula/lista'
import { FaixaDaAula } from '../src/components/kids/moldura/faixa'
import { Providers } from '../src/components/providers'
import type { CourseDetailView } from '../src/lib/types'
import { ComRota } from './support/rota'

/** A lista de aulas ao lado da aula e o "Avalie este curso" dela, nas sete faixas. */

const fetchDeVerdade = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = fetchDeVerdade
})

const aula = (id: string, title: string, estado: { completed?: boolean; locked?: boolean }) => ({
  id,
  title,
  completed: false,
  locked: false,
  ...estado,
})
const curso = {
  title: 'Corre, Dino!',
  slug: 'corre-dino',
  coverImageUrl: null,
  progress: { percent: 40 },
  myRating: null,
  ratingState: 'ready',
  modules: [
    {
      id: 'm1',
      title: 'O Dino ganha vida',
      lessons: [
        aula('a1', 'Crie o Dino', { completed: true }),
        aula('a2', 'Faça o Dino pular', {}),
        aula('a3', 'Toque um som', { locked: true }),
      ],
    },
  ],
} as unknown as CourseDetailView

function abrir(faixa: AgeBand, mudar: { curso?: Partial<CourseDetailView>; voz?: boolean } = {}) {
  return render(
    <Providers>
      <FaixaDaAula band={faixa}>
        <LessonPlayerProvider
          value={{
            lessonId: 'a2',
            courseSlug: curso.slug,
            viewerId: 'ana',
            viewerWatermark: null,
            initialPositionSeconds: null,
            creatorBand: faixa,
            voiceInput: mudar.voz,
          }}
        >
          <ListaDeAulas
            curso={{ ...curso, ...mudar.curso }}
            cursoHref="/cursos/corre-dino"
            aulaId="a2"
            estrelasDaAtual={1}
            link="https://exemplo.test/corre-dino"
            quem={{ name: 'Debinha', age: 10, avatarUrl: null }}
            onFechar={() => {}}
          />
        </LessonPlayerProvider>
      </FaixaDaAula>
    </Providers>,
    { wrapper: ComRota },
  )
}
const servidor = (resposta = () => Response.json({ ok: true })) => {
  const corpos: unknown[] = []
  globalThis.fetch = Object.assign(
    async (_url: RequestInfo | URL, init?: RequestInit) => {
      if (init?.body) corpos.push(JSON.parse(String(init.body)))
      return resposta()
    },
    { preconnect() {} },
  )
  return corpos
}
const tocar = (nome: string | RegExp) => fireEvent.click(screen.getByRole('button', { name: nome }))
const titulo = (nome: string) => screen.findByRole('heading', { name: nome })

test('o comentário da avaliação junta as respostas tocadas e o texto livre', () => {
  expect(comentarioDaAvaliacao([], '')).toBe('')
  expect(comentarioDaAvaliacao(['Foi divertido', 'Gostei do meu jogo'], ' Quero mais ')).toBe(
    'Foi divertido. Gostei do meu jogo. Quero mais',
  )
})

describe.each([...AGE_BANDS])('a lista de aulas: %s', (faixa) => {
  test('diz onde a pessoa está, o que já fez e o que ainda não abre', () => {
    abrir(faixa)
    expect(
      screen.getByRole('link', { name: /Faça o Dino pular/ }).getAttribute('aria-current'),
    ).toBe('page')
    expect(screen.getByRole('link', { name: /Crie o Dino/ }).textContent).toContain('Feita')
    expect(screen.queryByRole('link', { name: /Toque um som/ }) === null).toBe(true)
    expect(screen.getByText('Abre depois da anterior')).toBeTruthy()
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('40')
  })

  test('depois de avaliar uma vez, o convite não volta', () => {
    abrir(faixa, { curso: { myRating: { rating: 5 } as never } })
    expect(screen.queryByRole('button', { name: 'Avalie este curso' }) === null).toBe(true)
  })
})

test('a Faísca reconhece as aulas na janela por imagem, estrelas e estado', () => {
  abrir('faisca')
  const janela = screen.getByRole('dialog', { name: 'Minhas aulas' })
  expect(janela.querySelectorAll('nav img')).toHaveLength(3)
  expect(screen.getByRole('img', { name: '3 de 3 estrelas' })).toBeTruthy()
  expect(screen.getByRole('img', { name: '0 de 3 estrelas' })).toBeTruthy()
  expect(screen.getByRole('img', { name: '1 de 3 estrelas' })).toBeTruthy()
  expect(janela.querySelectorAll('nav [aria-disabled]')).toHaveLength(1)
})

describe('avaliar o curso', () => {
  test('com as avaliações antigas em conferência, a lista explica em vez de convidar', () => {
    abrir('construtor', { curso: { ratingState: 'classification_pending' } })
    expect(screen.getByRole('status').textContent).toContain('avaliações está em conferência')
    expect(screen.queryByRole('button', { name: 'Avalie este curso' }) === null).toBe(true)
  })

  test('na Faísca é uma pergunta só, com três rostos', async () => {
    const corpos = servidor()
    abrir('faisca')
    tocar('Avalie este curso')
    await titulo('Você gostou deste curso?')
    expect((screen.getByRole('button', { name: 'Pronto!' }) as HTMLButtonElement).disabled).toBe(
      true,
    )
    tocar('Gostei um pouco')
    tocar('Pronto!')
    await titulo('Valeu por ajudar a gente!')
    expect(corpos).toEqual([{ rating: 3, comment: null, feedbackAnswers: null }])
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeTruthy()
  })

  test('no Explorador as estrelas têm palavra, e os porquês viram o comentário', async () => {
    const corpos = servidor()
    abrir('explorador')
    tocar('Avalie este curso')
    await titulo('O que você achou deste curso?')
    tocar('4 estrelas: Muito legal!')
    expect(screen.getByRole('status').textContent).toBe('Muito legal!')
    tocar('Continuar')
    await titulo('Por que você deu essas estrelas?')
    tocar('Foi divertido')
    tocar('Gostei do meu jogo')
    tocar('Enviar')
    await titulo('Valeu por ajudar a gente!')
    expect(corpos.at(-1)).toEqual({
      rating: 4,
      comment: 'Foi divertido. Gostei do meu jogo.',
      feedbackAnswers: null,
    })
    expect(screen.getByRole('link', { name: 'Voltar à trilha' }).getAttribute('href')).toBe(
      '/trilhas',
    )
  })

  test('do Construtor em diante: nota, porquê, seis perguntas, obrigado e o link', async () => {
    for (const faixa of [
      'construtor',
      'inventor',
      'arquiteto',
      'visionario',
      'realizador',
    ] as const) {
      const corpos = servidor()
      abrir(faixa)
      tocar('Avalie este curso')
      await titulo('O que você achou deste curso?')
      tocar('5 estrelas')
      await titulo('Por que você deu essas estrelas?')
      fireEvent.change(screen.getByLabelText('Conte como foi este curso'), {
        target: { value: 'Gostei do pulo.' },
      })
      tocar('Guardar e continuar')
      await titulo('Conte mais pra gente (se quiser)')
      const respostas = screen.getAllByRole('button', { name: 'Sim' })
      expect(respostas).toHaveLength(6)
      fireEvent.click(respostas[0] as HTMLElement)
      tocar('Guardar e continuar')
      await titulo('Valeu por ajudar a gente!')
      expect(corpos).toEqual([
        { rating: 5, comment: null, feedbackAnswers: null },
        { rating: 5, comment: 'Gostei do pulo.', feedbackAnswers: null },
        { rating: 5, comment: 'Gostei do pulo.', feedbackAnswers: { importantInfo: 'yes' } },
      ])
      // Só a pessoa adulta não vê a idade ao lado do nome.
      expect(screen.queryByText(/10 anos/) === null).toBe(faixa === 'realizador')
      tocar('Compartilhar')
      const link = (await screen.findByLabelText('Link da página do curso')) as HTMLInputElement
      expect(link.value).toBe('https://exemplo.test/corre-dino')
      cleanup()
    }
  })

  test('fora do Kids continua a janela da casa', async () => {
    render(
      <CourseRatingFlow
        courseSlug="corre-dino"
        initialRating={null}
        shareUrl={null}
        viewer={{ name: null, age: null, avatarUrl: null }}
      />,
      { wrapper: ComRota },
    )
    tocar('Avalie este curso')
    expect(await screen.findByRole('radiogroup')).toBeTruthy()
    expect(screen.queryByRole('button', { name: '5 estrelas' }) === null).toBe(true)
  })

  test('se não guardou, a janela diz o motivo e continua no mesmo passo', async () => {
    servidor(() => new Response(JSON.stringify({ message: 'x' }), { status: 500 }))
    abrir('inventor')
    tocar('Avalie este curso')
    await titulo('O que você achou deste curso?')
    tocar('2 estrelas')
    await waitFor(() => expect(screen.queryByRole('alert') !== null).toBe(true))
    await titulo('O que você achou deste curso?')
  })
})
