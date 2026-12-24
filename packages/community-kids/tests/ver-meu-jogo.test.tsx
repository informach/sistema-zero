import { afterEach, expect, test } from 'bun:test'
import { LocalGamePlayer } from '@sistemazero/member-shell/components/creator/public-player'
import type { LessonGame } from '@sistemazero/member-shell/components/lesson-player-context'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ArquitetoAulaConcluida } from '../src/components/kids/arquiteto/arquiteto-aula'
import { ExploradorAulaConcluida } from '../src/components/kids/explorador/explorador-aula'
import { FaiscaAulaConcluida } from '../src/components/kids/faisca/faisca-aula'

afterEach(cleanup)

const jogo = {
  project: { id: 'p', name: 'Oi, Gato!', kind: 'classic', installedExtensions: [], ir: null },
} as unknown as LessonGame

const festas = {
  Faísca: (props: { jogo: LessonGame | null; publicacaoPendente: boolean }) => (
    <FaiscaAulaConcluida
      feitos={[]}
      proximaHref={null}
      cursoHref="/cursos/gato"
      onFechar={() => {}}
      {...props}
    />
  ),
  Explorador: (props: { jogo: LessonGame | null; publicacaoPendente: boolean }) => (
    <ExploradorAulaConcluida
      ganhos={null}
      previsoes={null}
      proximaHref={null}
      cursoHref="/cursos/gato"
      onFechar={() => {}}
      {...props}
    />
  ),
  Arquiteto: (props: { jogo: LessonGame | null; publicacaoPendente: boolean }) => (
    <ArquitetoAulaConcluida
      aula="Aula"
      curso="Curso"
      ganhos={null}
      mostrarDias={false}
      mostrarLiga={false}
      feitos={[]}
      proximaHref={null}
      cursoHref="/cursos/gato"
      onFechar={() => {}}
      {...props}
    />
  ),
}

test('o jogo da Cena Viva se joga no toque: na tela estreita não vem o controle por cima', async () => {
  const largura = window.innerWidth
  Object.assign(window, { innerWidth: 700 })
  try {
    const projeto = (extensoes: Array<{ id: string }>) =>
      ({ project: { ...jogo.project, installedExtensions: extensoes } }) as unknown as LessonGame
    const { rerender } = render(
      <LocalGamePlayer game={projeto([{ id: 'cena-viva' }])} onBack={() => {}} />,
    )
    await screen.findByRole('button', { name: 'Jogar de novo' })
    expect(screen.queryByRole('button', { name: /Para cima/ }) === null).toBe(true)
    // O jogo de teclado continua ganhando os botões.
    rerender(<LocalGamePlayer key="teclado" game={projeto([])} onBack={() => {}} />)
    await screen.findByRole('button', { name: 'Jogar de novo' })
    expect(screen.queryByRole('button', { name: /Para cima/ }) !== null).toBe(true)
  } finally {
    Object.assign(window, { innerWidth: largura })
  }
})

for (const [faixa, Festa] of Object.entries(festas)) {
  test(`${faixa}: aula com jogo oferece "Ver meu jogo" e o Voltar devolve a festa`, async () => {
    render(Festa({ jogo, publicacaoPendente: false }))
    fireEvent.click(screen.getByRole('button', { name: 'Ver meu jogo' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Meu jogo' }) !== null).toBe(true),
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Voltar' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Meu jogo' }) === null).toBe(true),
    )
    expect(screen.queryByRole('button', { name: 'Ver meu jogo' }) !== null).toBe(true)
  })

  test(`${faixa}: aula sem jogo não manda mostrar nada a ninguém`, () => {
    render(Festa({ jogo: null, publicacaoPendente: false }))
    expect(screen.queryByRole('button', { name: 'Ver meu jogo' }) === null).toBe(true)
    expect(document.body.textContent).not.toMatch(/adulto|Quer mostrar/)
  })

  test(`${faixa}: falta o Mural e o aviso tem o caminho`, () => {
    render(Festa({ jogo: null, publicacaoPendente: true }))
    expect(screen.getByRole('link', { name: /no Mural$/ }).getAttribute('href')).toBe(
      '/cursos/gato#publicar',
    )
    expect(document.body.textContent).not.toContain('adulto')
  })
}
