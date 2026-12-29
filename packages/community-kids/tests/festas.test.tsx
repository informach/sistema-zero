import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import {
  AGE_BANDS,
  type AgeBand,
  type BandCelebrationView,
  type TrackRewardView,
} from '@sistemazero/core/age-bands'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ToolsGain } from '../src/lib/tools-gain'
import { fingirNavegacao } from './support/rota'

const push = mock((_href: string) => {})
await fingirNavegacao({ useRouter: () => ({ push }) })
const {
  FestaDaFaixaNova,
  FestaDaFerramenta,
  FestaDaTrilha,
  FestaDoCurso,
  FestaDoDesafio,
  JanelaDaConquista,
} = await import('../src/components/kids/moldura/festas')
const { FaixaDaAula } = await import('../src/components/kids/moldura/faixa')
const { FimDaAula } = await import('../src/components/kids/aula/fim')

/** As festas nas sete faixas (canvas de cada faixa, página "Menu, festas e avisos", 24/12/2026). */

beforeEach(() => push.mockClear())
afterEach(cleanup)

const na = (faixa: AgeBand, festa: React.ReactNode) => (
  <FaixaDaAula band={faixa}>{festa}</FaixaDaAula>
)
const chegada = (band: AgeBand, over: Partial<BandCelebrationView> = {}): BandCelebrationView => ({
  band,
  source: 'age',
  coins: 100,
  at: new Date().toISOString(),
  ...over,
})
const premio = (over: Partial<TrackRewardView> = {}): TrackRewardView => ({
  kind: 'track_complete',
  id: 'trilha-1',
  xp: 100,
  coins: 60,
  at: new Date().toISOString(),
  ...over,
})
const nada = () => {}
const amarelos = () => screen.getByRole('dialog').querySelectorAll('.kz-botao--seguir').length
const acoes = () =>
  Array.from(screen.getByRole('dialog').querySelectorAll('.kz-acoes .kz-botao')).map((botao) =>
    botao.textContent?.trim(),
  )
const ganhos = () =>
  Array.from(screen.getByRole('dialog').querySelectorAll('.kz-ganhos b')).map(
    (ganho) => ganho.textContent,
  )

describe('faixa nova', () => {
  test('na Faísca, a família aparece antes de revelar o presente', async () => {
    const fechar = mock(nada)
    render(
      na(
        'faisca',
        <FestaDaFaixaNova chegada={chegada('faisca')} nome="Bia" mostraLiga onFechar={fechar} />,
      ),
    )
    expect(screen.getByRole('heading', { name: 'Parabéns, Bia!' })).toBeTruthy()
    expect(screen.getByText('Tem um presente esperando por você.')).toBeTruthy()
    expect(screen.queryByText(/100 moedas/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Abrir o presente' }))
    expect(await screen.findByText('Presente: +100 moedas')).toBeTruthy()
    expect(fechar).not.toHaveBeenCalled()
  })

  test('no Explorador, os parabéns com o presente vêm antes do que chegou', async () => {
    const fechar = mock(nada)
    render(
      na(
        'explorador',
        <FestaDaFaixaNova
          chegada={chegada('explorador')}
          nome="Bia"
          mostraLiga
          onFechar={fechar}
        />,
      ),
    )
    expect(screen.getByRole('heading', { name: 'Parabéns, Bia!' })).toBeTruthy()
    expect(screen.queryByText(/100 moedas/) === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir o presente' }))
    expect(await screen.findByRole('heading', { name: 'Agora você é Explorador!' })).toBeTruthy()
    // O Mural já existe na Faísca: não é novidade.
    expect(ganhos()).toEqual(['+100 moedas de presente', 'Liga', 'Blocos novos'])
    expect(amarelos()).toBe(1)
    expect(fechar).not.toHaveBeenCalled()
  })

  test('pela turma não há aniversário, e a Liga escondida pela família não é anunciada', () => {
    const turma = { source: 'class', coins: 0 } as const
    const { rerender } = render(
      na(
        'explorador',
        <FestaDaFaixaNova
          chegada={chegada('explorador', turma)}
          nome="Bia"
          mostraLiga={false}
          onFechar={nada}
        />,
      ),
    )
    expect(ganhos()).toEqual(['Blocos novos'])
    rerender(
      na(
        'inventor',
        <FestaDaFaixaNova
          chegada={chegada('inventor', turma)}
          nome="Bia"
          mostraLiga={false}
          onFechar={nada}
        />,
      ),
    )
    expect(screen.getByRole('heading', { name: 'Faixa nova, Bia!' })).toBeTruthy()
    expect(screen.queryByText('No placar') === null).toBe(true)
    expect(acoes()).toEqual(['Ver minhas trilhas novas', 'Continuar'])
  })

  test('do Construtor em diante conta o placar e o que a trilha já traz pronto', () => {
    render(
      na(
        'construtor',
        <FestaDaFaixaNova
          chegada={chegada('construtor')}
          nome="Bia"
          trilha={{ nome: 'Criação de Jogos', feitas: 2 }}
          mostraLiga
          onFechar={nada}
        />,
      ),
    )
    expect(screen.getByRole('img', { name: 'Medalha da faixa Construtor' })).toBeTruthy()
    expect(screen.getByText('No placar')).toBeTruthy()
    expect(screen.getByText('Criação de Jogos já começa com 2 aventuras feitas.')).toBeTruthy()
    expect(acoes()).toEqual(['Ver minhas trilhas novas', 'Gastar no quarto'])
  })
})

describe('trilha completa', () => {
  const festa = (faixa: AgeBand, trofeu = true, reward = premio()) =>
    na(
      faixa,
      <FestaDaTrilha
        premio={reward}
        trilha={null}
        trofeu={trofeu}
        desafios={{ quantos: 3, ensino: 'Matemática' }}
        onFechar={nada}
      />,
    )

  test.each([
    ['faisca', ['Continuar', 'Ver no quarto'], []],
    ['explorador', ['Ver no quarto', 'Escolher outra trilha'], ['+100 XP', '+60 moedas']],
    ['construtor', ['Ver minhas trilhas', 'Ver no quarto'], ['+100 XP', '+60 moedas']],
    ['realizador', ['Ver minhas trilhas', 'Ver no quarto'], ['+100 XP', '+60 moedas']],
  ] as const)('%s: os botões e o que ganhou', (faixa, botoes, ganhou) => {
    render(festa(faixa))
    expect(screen.getByRole('dialog', { name: 'Você completou a trilha!' })).toBeTruthy()
    expect(acoes()).toEqual([...botoes])
    expect(ganhos()).toEqual([...ganhou])
    expect(amarelos()).toBe(1)
  })

  test('sem troféu novo não fala do quarto, e sem moedas não promete moeda', () => {
    render(festa('explorador', false, premio({ coins: 0 })))
    expect(acoes()).toEqual(['Escolher outra trilha'])
    expect(ganhos()).toEqual(['+100 XP'])
  })

  test('conta os desafios que esperam do Construtor em diante', () => {
    render(festa('construtor'))
    expect(screen.getByText(/Ainda tem 3 desafios de Matemática esperando/)).toBeTruthy()
  })
})

describe('foi além', () => {
  const festa = (faixa: AgeBand, faixaDoDesafio: string | null) =>
    na(
      faixa,
      <FestaDoDesafio
        premio={premio({ kind: 'challenge' })}
        titulo="Missão Aurora"
        faixaDoDesafio={faixaDoDesafio}
        conquista={null}
        onFechar={nada}
      />,
    )

  test('diz de que faixa era o desafio só quando dá para saber', () => {
    const { rerender } = render(festa('explorador', 'Construtor'))
    expect(screen.getByText('Este desafio é da faixa Construtor, e você fez.')).toBeTruthy()
    rerender(festa('explorador', null))
    expect(screen.getByText('Este desafio é de uma faixa à frente, e você fez.')).toBeTruthy()
    rerender(festa('inventor', 'Arquiteto'))
    expect(
      screen.getByText(/Terminou Missão Aurora.*Quando você chegar na faixa Arquiteto/),
    ).toBeTruthy()
  })

  test('o XP em dobro aparece na pílula e, no cartão do Arquiteto em diante, embaixo do número', () => {
    const { unmount } = render(festa('construtor', null))
    expect(ganhos()[0]).toBe('+100 XP, em dobro')
    unmount()
    render(festa('arquiteto', null))
    expect(ganhos()[0]).toBe('+100 XP')
    expect(screen.getByText('em dobro')).toBeTruthy()
  })
})

describe('ferramenta nova', () => {
  const ref = (label: string, family = 'Jogo 2D') => ({
    key: `${family} › ${label}`,
    family,
    label,
  })
  const ganho = (quantas: number): ToolsGain => ({
    novas: Array.from({ length: quantas }, (_, i) => ref(`🔊 Gaveta ${i}`)),
    cresceram: [],
  })
  const festa = (faixa: AgeBand, gain: ToolsGain) =>
    na(faixa, <FestaDaFerramenta ganho={gain} onFechar={nada} />)

  test('mostra o nome das gavetas sem o emoji do editor', () => {
    render(festa('construtor', ganho(3)))
    expect(screen.getByRole('dialog', { name: 'Você ganhou 3 ferramentas novas!' })).toBeTruthy()
    expect(ganhos()).toEqual(['Gaveta 0', 'Gaveta 1', 'Gaveta 2'])
    expect(screen.getByText(/Ficam em Jogo 2D/)).toBeTruthy()
    expect(acoes()).toEqual(['Continuar'])
  })

  /** 🚨 A festa já estourou a tela por enumerar todas as gavetas: o teto é contrato. */
  test('🚨 ganho grande para no teto e resume o resto, com nome para o leitor de tela', () => {
    render(festa('explorador', ganho(30)))
    expect(ganhos()).toHaveLength(5)
    expect(ganhos().at(-1)).toBe('+26')
    expect(screen.getByText('e mais 26 ferramentas')).toBeTruthy()
    expect(acoes()).toEqual(['Abrir o Estúdio'])
  })

  test('nunca esconde UMA gaveta atrás de "+1"', () => {
    render(festa('explorador', ganho(5)))
    expect(ganhos()).toHaveLength(5)
    expect(ganhos().some((texto) => texto?.startsWith('+'))).toBe(false)
  })

  test('com famílias misturadas, não elege uma', () => {
    render(festa('construtor', { novas: [ref('A'), ref('B', 'Jogo 3D')], cresceram: [] }))
    expect(screen.queryByText(/Ficam em/) === null).toBe(true)
  })

  test('na Faísca, só a frase curta e o caminho do Estúdio', () => {
    render(festa('faisca', ganho(3)))
    expect(screen.getByRole('dialog', { name: 'Você ganhou blocos novos!' })).toBeTruthy()
    expect(ganhos()).toEqual([])
    expect(acoes()).toEqual(['Abrir o Estúdio', 'Depois'])
  })
})

test('o curso feito oferece o certificado só quando ele existe', () => {
  const curso = { titulo: 'O robô explorador', capa: null, certificado: true }
  const { rerender } = render(<FestaDoCurso curso={curso} onFechar={nada} />)
  expect(screen.getByRole('link', { name: 'Pegar o certificado' })).toBeTruthy()
  rerender(<FestaDoCurso curso={{ ...curso, certificado: false }} onFechar={nada} />)
  expect(acoes()).toEqual(['Próximo curso'])
  expect(screen.getByRole('link', { name: 'Próximo curso' }).getAttribute('href')).toBe('/trilhas')
})

test('a conquista é uma janela com um botão só', () => {
  render(na('construtor', <JanelaDaConquista slug="quiz-perfect" onFechar={nada} />))
  const janela = within(screen.getByRole('dialog', { name: 'Na mosca!' }))
  expect(janela.getByText('Conquista nova')).toBeTruthy()
  expect(janela.getAllByRole('button').map((botao) => botao.textContent)).toEqual(['Continuar'])
})

test('tocar fora fecha só o cartão do Arquiteto em diante; antes, há o Fechar', async () => {
  for (const faixa of AGE_BANDS) {
    const fechar = mock(nada)
    const curso = { titulo: 'X', capa: null, certificado: false }
    const { container, unmount } = render(
      na(faixa, <FestaDoCurso curso={curso} onFechar={fechar} />),
    )
    const cartao = ['arquiteto', 'visionario', 'realizador'].includes(faixa)
    expect(screen.queryByRole('button', { name: 'Fechar' }) === null).toBe(cartao)
    const fundo = container.ownerDocument.querySelector('.kz-festa')
    if (fundo) fireEvent.click(fundo)
    if (cartao) await waitFor(() => expect(fechar).toHaveBeenCalledTimes(1))
    else expect(fechar).not.toHaveBeenCalled()
    unmount()
  }
})

const concluida = (conquistas: string[], curso: boolean, onFechar: () => void) =>
  na(
    'explorador',
    <FimDaAula
      aula="A aula 1"
      curso={{ href: '/cursos/c', titulo: 'O robô explorador' }}
      ganhos={null}
      mostrarDias
      mostrarLiga={false}
      previsoes={null}
      casos={null}
      investigacao={null}
      feitos={[]}
      conte={null}
      jogo={null}
      faltaPublicar={false}
      progresso={50}
      proximaHref="/cursos/c/aulas/2"
      depois={{
        conquistas,
        curso: curso
          ? { titulo: 'O robô explorador', entrega: null, capa: null, certificado: false }
          : null,
      }}
      onFechar={onFechar}
    />,
  )

test('depois da aula: a conquista nova aparece e só então a próxima aula abre', async () => {
  const fechar = mock(nada)
  render(concluida(['first-lesson'], false, fechar))
  fireEvent.click(screen.getByRole('link', { name: 'Continuar' }))
  expect(push).not.toHaveBeenCalled()
  expect(screen.getByText('Conquista nova')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Legal!' }))
  await waitFor(() => expect(push).toHaveBeenCalledWith('/cursos/c/aulas/2'))
  // O fim fica na tela até a próxima aula chegar.
  expect(fechar).not.toHaveBeenCalled()
  expect(screen.getByRole('dialog', { name: 'Aula concluída!' })).toBeTruthy()
})

test('na última aula, a festa do curso vem depois da conquista', async () => {
  render(concluida(['first-lesson'], true, nada))
  fireEvent.click(screen.getByRole('link', { name: 'Continuar' }))
  fireEvent.click(screen.getByRole('button', { name: 'Legal!' }))
  expect(await screen.findByRole('dialog', { name: 'Curso feito!' })).toBeTruthy()
  expect(push).not.toHaveBeenCalled()
})
