import { afterEach, expect, mock, test } from 'bun:test'
import type { PensaFaiscaStory } from '@sistemazero/core/pensa/faisca'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { act } from 'react'
import { buildCenaScene } from '../official-extensions/cena-viva/codec'
import {
  cenaStageFromPensaStory,
  cenaVivaIRFromPensaStory,
} from '../official-extensions/cena-viva/pensaStory'
import { buildProjectFromIR } from '../projects/projectFromIR'
import { useProjectStore } from '../state/projectStore'
import { IdeaStrip } from './IdeaStrip'

afterEach(() => {
  cleanup()
  useProjectStore.setState({ project: null, isDirty: false })
})

const story: PensaFaiscaStory = {
  titulo: 'O sapo na lagoa',
  quem: 'sapo',
  onde: 'lagoa',
  passos: [
    { lugar: 'primeiro', acao: 'pular', figura: null },
    { lugar: 'depois', acao: null, figura: 'peixe' },
    { lugar: 'final', acao: 'feliz', figura: null },
  ],
}

test('a faixa mostra o palco e os passos, e o Feito chega com o bloco embaixo do sapo', async () => {
  const project = {
    ...buildProjectFromIR('O sapo na lagoa', cenaVivaIRFromPensaStory(story, '2d')),
    id: 'ideia-0a1b2c3d4e5f40718899aabbccddeeff',
  }
  useProjectStore.setState({ project, isDirty: false })
  const onBack = mock(() => {})
  const { rerender } = render(
    <IdeaStrip save={async () => {}} idea={{ story, projectId: project.id, onBack }} />,
  )

  expect(screen.getByRole('complementary', { name: 'Minha ideia' })).toBeTruthy()
  expect(screen.getByText('sapo')).toBeTruthy()
  expect(screen.getByText('lagoa')).toBeTruthy()
  expect(screen.getByText('O sapo pula')).toBeTruthy()
  expect(screen.getByText('O peixe aparece')).toBeTruthy()
  expect(screen.getByText('O sapo fica feliz')).toBeTruthy()
  expect(
    screen.getByText('Use os blocos do sapo para fazer cada passo. A ideia é sua: pode mudar!'),
  ).toBeTruthy()
  expect(screen.getByText('0 de 2 feitos')).toBeTruthy()
  expect(screen.queryByText('Feito')).toBeNull()

  const ir = project.ir as unknown as { behavior: Record<string, unknown> }
  act(() => {
    useProjectStore.setState({
      project: {
        ...project,
        ir: {
          ...ir,
          behavior: {
            ...ir.behavior,
            start: [
              buildCenaScene(
                [
                  {
                    quando: 'comecar',
                    quem: 'pronta:sapo',
                    com: [],
                    body: [{ type: 'cv:command', method: 'pular', args: [] } as never],
                  },
                ],
                cenaStageFromPensaStory(story, '2d'),
              ),
            ],
          },
        } as never,
      },
    })
  })
  expect(screen.getAllByText('Feito')).toHaveLength(1)
  expect(screen.getByText('1 de 2 feitos')).toBeTruthy()
  const oneStep = { ...story, passos: story.passos.slice(0, 1) }
  rerender(
    <IdeaStrip save={async () => {}} idea={{ story: oneStep, projectId: project.id, onBack }} />,
  )
  expect(screen.getByText('Vamos testar!')).toBeTruthy()

  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao meu plano' }))
  })
  expect(onBack).toHaveBeenCalledTimes(1)

  // Fechada, vira a linha do pé com o nome da ideia.
  fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
  expect(screen.getByRole('region', { name: 'Minha ideia' }).textContent).toContain(
    'O sapo na lagoa',
  )
  expect(screen.queryByText('O sapo pula') === null).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Ver a minha ideia' }))
  expect(screen.getByText('O sapo pula')).toBeTruthy()
})

test('a ideia sem título usa o nome uma vez e distingue mudar de cena de andar', () => {
  render(
    <IdeaStrip
      save={async () => {}}
      idea={{
        story: {
          ...story,
          titulo: 'Minha ideia',
          passos: [{ lugar: 'primeiro', acao: 'cena', figura: null }],
        },
        projectId: 'ideia-cena',
      }}
    />,
  )
  expect(screen.getByText('O sapo muda de cena')).toBeTruthy()
  // O nome do painel já diz: não se repete como título da história.
  expect(screen.getAllByText('Minha ideia')).toHaveLength(1)
})

test('com o Quem desenhado, a faixa mostra o desenho e fala dele nos passos', () => {
  render(
    <IdeaStrip
      save={async () => {}}
      idea={{
        story: {
          ...story,
          quem: null,
          tracosQuem: [[{ x: 14, y: 25 }]],
          passos: [{ lugar: 'primeiro', acao: 'som', figura: null }],
        },
        projectId: 'ideia-x',
      }}
    />,
  )
  expect(screen.getByText('O desenho faz um som')).toBeTruthy()
  expect(screen.getByText('Meu desenho')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Voltar ao meu plano' })).toBeNull()
})

test('no jogo anterior à importação, a faixa mostra o desenho como parte do plano', () => {
  const oldStory = { ...story, quem: null }
  const project = buildProjectFromIR(oldStory.titulo, cenaVivaIRFromPensaStory(oldStory, '2d'))
  useProjectStore.setState({ project, isDirty: false })
  render(
    <IdeaStrip
      save={async () => {}}
      idea={{
        story: { ...oldStory, tracosQuem: [[{ x: 14, y: 25 }]] },
        projectId: project.id,
      }}
    />,
  )
  expect(screen.getByText('Meu desenho')).toBeTruthy()
  expect(screen.getByText(/O jogo abriu com os personagens que você guardou/)).toBeTruthy()
  expect(screen.queryByText(/Use os blocos do desenho/)).toBeNull()
})

test('falha ao guardar mantém o editor e a volta só acontece após a nova gravação', async () => {
  const onBack = mock(() => {})
  let failed = true
  const save = mock(async () => {
    if (failed) throw new Error('offline')
  })
  render(<IdeaStrip save={save} idea={{ story, projectId: 'ideia-x', onBack }} />)
  const back = screen.getByRole('button', { name: 'Voltar ao meu plano' })
  await act(async () => {
    fireEvent.click(back)
  })
  expect(onBack).not.toHaveBeenCalled()
  expect(screen.getByRole('alert').textContent).toContain('Tente de novo')
  failed = false
  await act(async () => {
    fireEvent.click(back)
  })
  expect(onBack).toHaveBeenCalledTimes(1)
  expect(save).toHaveBeenCalledTimes(2)
})

test('a leitura do quadro falhou: a faixa não some, diz que a ideia não veio e tenta de novo', () => {
  const retry = mock(() => {})
  render(
    <IdeaStrip
      save={async () => {}}
      idea={{ story: null, projectId: 'ideia-0a1b2c3d4e5f40718899aabbccddeeff', retry }}
    />,
  )
  expect(screen.getByRole('region', { name: 'Minha ideia' })).toBeTruthy()
  expect(screen.getByRole('alert').textContent).toContain('Sua ideia não veio agora')
  fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
  expect(retry).toHaveBeenCalledTimes(1)
})
