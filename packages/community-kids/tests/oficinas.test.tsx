import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import type { LiveSessionSummary } from '@sistemazero/core/live'
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { Oficinas } from '../src/components/kids/oficinas/oficinas'
import { agenda, DIA, em, encontro } from './fixtures/oficinas-de-mentira'
import { renderNaFaixa } from './support/plataforma'
import { ComRota } from './support/rota'

/** A agenda das oficinas nas sete faixas, lida do BFF como no app. */

const ABERTO = encontro('aberto', -5 * 60_000, { occurrenceState: 'live' })
const MARCADO = encontro('marcado', 3 * DIA)
const REMARCADO = encontro('remarcado', 5 * DIA, { occurrenceStartsAt: em(6 * DIA) })
const CANCELADO = encontro('cancelado', 4 * DIA, { occurrenceState: 'cancelled' })
const GRAVADO = encontro('gravado', -10 * DIA, {
  occurrenceState: 'ended',
  recordingPublished: true,
})
const SEM_VIDEO = encontro('sem-video', -2 * DIA, { occurrenceState: 'ended' })

let responder: () => Response
const fetchDeVerdade = globalThis.fetch
beforeEach(() => {
  globalThis.fetch = Object.assign(async () => responder(), {
    preconnect: () => {},
  }) as typeof fetch
})
afterEach(() => {
  cleanup()
  window.localStorage.clear()
  globalThis.fetch = fetchDeVerdade
})

const abrir = (faixa: AgeBand, ...sessions: LiveSessionSummary[]) => {
  responder = () => Response.json(agenda(...sessions))
  return renderNaFaixa(faixa)(
    <ComRota>
      <Oficinas viewerId="ana" />
    </ComRota>,
  )
}
const ha = (texto: string | RegExp) => screen.queryAllByText(texto).length > 0
const linha = (nome: string) => {
  const achada = screen.getByText(nome).closest('li')
  if (!achada) throw new Error(`"${nome}" não está numa linha.`)
  return within(achada)
}

describe('a agenda das oficinas', () => {
  for (const faixa of AGE_BANDS) {
    test(`${faixa}: a sala aberta é a primeira coisa, e o link é um <a>`, async () => {
      abrir(faixa, ABERTO, MARCADO)
      const entrar = await screen.findByRole('link', { name: 'Entrar na sala' })
      expect(entrar.getAttribute('href')).toBe('/oficinas/aulas/aberto')
      expect(ha('Ao vivo agora')).toBe(true)
      expect(screen.getAllByRole('heading', { level: 1 }).length).toBe(1)
      expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Oficinas')
    })

    test(`${faixa}: sem a sala aberta não existe "Entrar na sala"`, async () => {
      abrir(faixa, MARCADO)
      await screen.findByRole('link', { name: 'Ver o encontro' })
      expect(ha('Entrar na sala')).toBe(false)
    })

    test(`${faixa}: sem nenhum encontro, diz quando ele aparece e dá um caminho`, async () => {
      abrir(faixa)
      const crianca = faixa === 'faisca' || faixa === 'explorador'
      const titulo =
        faixa === 'faisca'
          ? 'A próxima oficina aparece aqui'
          : crianca
            ? 'Nenhuma oficina por enquanto'
            : 'Sua próxima oficina vai aparecer aqui'
      await screen.findByText(titulo)
      expect(ha('Como você quer participar?')).toBe(false)
      // No recado, e não a seta do alto, que também leva ao Início.
      const caminho = screen
        .getAllByRole('link', { name: crianca ? /para o Início/ : 'Ver meus recados' })
        .at(-1)
      expect(caminho?.getAttribute('href')).toBe(crianca ? '/' : '/recados')
    })

    test(`${faixa}: quando a agenda não vem, dá para tentar de novo`, async () => {
      let vezes = 0
      responder = () => {
        vezes += 1
        return Response.json({ error: { code: 'X', message: 'fora' } }, { status: 503 })
      }
      renderNaFaixa(faixa)(
        <ComRota>
          <Oficinas viewerId="ana" />
        </ComRota>,
      )
      await screen.findByText('As oficinas não vieram agora')
      expect(ha('Os seus encontros continuam marcados.')).toBe(true)
      const antes = vezes
      fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
      await waitFor(() => expect(vezes > antes).toBe(true))
    })
  }

  test('Faísca: um encontro só, com o dia e quem conduz, e um adulto à mão', async () => {
    abrir('faisca', MARCADO, REMARCADO, GRAVADO)
    await screen.findByText('Encontro marcado')
    expect(ha(/, com Helena$/)).toBe(true)
    expect(screen.getByRole('button', { name: 'Chamar um adulto' })).toBeDefined()
    expect(ha('Encontro remarcado')).toBe(false)
    expect(ha('Encontro gravado')).toBe(false)
  })

  test('Explorador: os outros encontros são cartões, e o cancelado não abre', async () => {
    abrir('explorador', ABERTO, MARCADO, CANCELADO, GRAVADO)
    await screen.findByText('Os encontros')
    expect(ha('Vai entrar com vídeo? Chame um adulto para ajudar!')).toBe(true)
    expect(linha('Encontro gravado').getByRole('link').textContent).toContain('Ver de novo')
    expect(linha('Encontro marcado').getByRole('link').textContent).toContain('Ver o encontro')
    expect(linha('Encontro cancelado').queryAllByRole('link').length).toBe(0)
  })

  test('Explorador revela três cartões por vez antes de buscar outra página', async () => {
    responder = () =>
      Response.json({
        ...agenda(ABERTO, MARCADO, CANCELADO, SEM_VIDEO, GRAVADO),
        nextCursor: 'mais',
      })
    renderNaFaixa('explorador')(
      <ComRota>
        <Oficinas viewerId="ana" />
      </ComRota>,
    )
    await screen.findByText('Os encontros')

    const mais = () => screen.getByRole('button', { name: 'Ver mais' })
    expect(ha('Encontro gravado')).toBe(false)
    let buscas = 0
    responder = () => {
      buscas++
      return Response.json(agenda(REMARCADO))
    }
    fireEvent.click(mais())
    expect(ha('Encontro gravado')).toBe(true)
    expect(buscas).toBe(0)
    fireEvent.click(mais())
    await screen.findByText('Encontro remarcado')
    expect(buscas).toBe(1)
    expect(ha('Ver mais')).toBe(false)
    expect(ha('Encontro gravado')).toBe(true)
  })

  test('do Construtor em diante: a turma, o que vem e o que já aconteceu, em linhas', async () => {
    for (const faixa of [
      'construtor',
      'inventor',
      'arquiteto',
      'visionario',
      'realizador',
    ] as const) {
      abrir(faixa, ABERTO, REMARCADO, CANCELADO, GRAVADO, SEM_VIDEO)
      await screen.findByText('Suas oficinas')
      const oficina = linha('Oficina do robô')
      expect(
        oficina.getByText('Turma Cometa, 5 encontros, 2 já aconteceram, com Helena') !== null,
      ).toBe(true)
      expect(oficina.getByText('1 gravação para rever') !== null).toBe(true)
      expect(linha('Encontro remarcado').getByText('Data nova') !== null).toBe(true)
      expect(linha('Encontro cancelado').getByText('Cancelado') !== null).toBe(true)
      expect(linha('Encontro cancelado').queryAllByRole('link').length).toBe(0)
      expect(linha('Encontro gravado').getByRole('link').textContent).toContain('Ver de novo')
      expect(linha('Encontro gravado').getByText(/Dá para rever até /) !== null).toBe(true)
      const semVideo = linha('Encontro sem-video')
      expect(semVideo.getByText('Sem gravação publicada')).toBeTruthy()
      expect(semVideo.getByText(/Dá para continuar até/)).toBeTruthy()
      expect(semVideo.queryByText(/para rever|está chegando/)).toBeNull()
      expect(semVideo.getByRole('link').textContent).toContain('Continuar')
      cleanup()
    }
  })

  test('a última semana para rever aparece escrita, e o prazo vencido não abre', async () => {
    abrir(
      'construtor',
      encontro('acabando', -27 * DIA, { occurrenceState: 'ended', recordingPublished: true }),
      encontro('vencido', -40 * DIA, { occurrenceState: 'ended', recordingPublished: true }),
    )
    await screen.findByText('Já aconteceram')
    expect(linha('Encontro acabando').getByText(/dias? para rever/) !== null).toBe(true)
    expect(linha('Encontro vencido').getByText('Prazo encerrado') !== null).toBe(true)
    expect(linha('Encontro vencido').queryAllByRole('link').length).toBe(0)
  })
})

describe('"Como você quer participar?"', () => {
  test('é só do Inventor, fica guardado no aparelho e volta marcado', async () => {
    abrir('inventor', MARCADO)
    await screen.findByText('Como você quer participar?')
    expect(ha(/começa com a câmera e o microfone desligados/)).toBe(true)
    expect(ha(/Pedir ajuda chama só quem está conduzindo/)).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: /Sem câmera/ }))
    expect(window.localStorage.getItem('sz:oficina:jeito:ana')).toBe('sem-camera')
    cleanup()
    abrir('inventor', MARCADO)
    const escolhido = await screen.findByRole('button', { name: /Sem câmera/ })
    await waitFor(() => expect(escolhido.getAttribute('aria-pressed')).toBe('true'))
    cleanup()
    abrir('arquiteto', MARCADO)
    await screen.findByText('Encontro marcado')
    expect(ha('Como você quer participar?')).toBe(false)
  })
})
