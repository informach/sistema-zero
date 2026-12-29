import { afterEach, describe, expect, jest, mock, test } from 'bun:test'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { useEffect } from 'react'
import {
  Carregando,
  FalhaParcial,
  RecursoFechado,
  SalvoComDesfazer,
  SucessoCalmo,
  useSalvoComDesfazer,
  Vazio,
} from '../src/components/familia/estados'
import { FaixaDaEquipe } from '../src/components/familia/estados/faixa-da-equipe'

// Mesa da família, lote 7 (prancha Estados): os componentes dos oito padrões. O registro de módulos
// do Bun é um só: a falha parcial lê o roteador pelo gancho, então este arquivo troca o
// `next/navigation` (como os outros que montam componentes com `useRouter`).
let atualizou = 0
const router = {
  back() {},
  forward() {},
  refresh() {
    atualizou += 1
  },
  push() {},
  replace() {},
  prefetch() {},
}
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => router }))

afterEach(() => {
  cleanup()
  jest.useRealTimers()
})

describe('Carregando', () => {
  test('aria-busy, o aviso para o leitor e os blocos que perdem o pulso com Menos movimento', () => {
    const { container } = render(
      <Carregando forma="linhas" linhas={4} rotulo="Carregando os recados…" />,
    )
    const raiz = container.querySelector('[data-sz-carregando="linhas"]')
    expect(raiz?.getAttribute('aria-busy')).toBe('true')
    expect(screen.getByRole('status').textContent).toBe('Carregando os recados…')
    const blocos = container.querySelectorAll('[data-sz-bloco]')
    expect(blocos.length).toBe(12)
    const classe = blocos[0]?.getAttribute('class') ?? ''
    expect(classe).toContain('motion-safe:animate-pulse')
    expect(classe).toContain('[html[data-sz-reduced-motion]_&]:animate-none')
    expect(blocos[0]?.getAttribute('aria-hidden')).toBe('true')
  })
})

describe('Vazio', () => {
  test('o que vai aparecer ali e o próximo passo', () => {
    render(
      <Vazio
        titulo="Ainda não há recados."
        texto="As respostas da equipe aparecem aqui."
        acao={{ rotulo: 'Mandar uma dúvida para a equipe', href: '/ajuda#falar' }}
      />,
    )
    expect(screen.getByRole('heading', { name: 'Ainda não há recados.' })).toBeTruthy()
    const link = screen.getByRole('link', { name: 'Mandar uma dúvida para a equipe' })
    expect(link.getAttribute('href')).toBe('/ajuda#falar')
  })
})

describe('FalhaParcial', () => {
  test('a parte que falhou e "Tentar de novo" pelo retorno de quem chama', () => {
    const tentar = mock(() => {})
    render(
      <FalhaParcial parte="o tempo de hoje" onTentar={tentar}>
        O limite continua valendo.
      </FalhaParcial>,
    )
    expect(screen.getByText('Não deu para ler o tempo de hoje agora.')).toBeTruthy()
    expect(screen.getByText('O limite continua valendo.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(tentar).toHaveBeenCalledTimes(1)
  })

  test('sem retorno, lê a página de novo (router.refresh); compacta esconde o apoio', () => {
    atualizou = 0
    render(
      <FalhaParcial parte="a agenda" compacta>
        Apoio que some
      </FalhaParcial>,
    )
    expect(screen.queryByText('Apoio que some') === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(atualizou).toBe(1)
  })

  test('sem tentar: só a frase', () => {
    render(<FalhaParcial tentar={false}>Não consegui carregar agora.</FalhaParcial>)
    expect(screen.queryByRole('button') === null).toBe(true)
  })
})

describe('RecursoFechado', () => {
  test('o pacote com o preço real, "Ver o pacote" e a volta', () => {
    render(<RecursoFechado pacoteHref="/pacote?curso=x" voltarHref="/aprender" />)
    expect(
      screen.getByRole('heading', { name: 'Este curso faz parte do pacote da família' }),
    ).toBeTruthy()
    expect(screen.getByText(/R\$\s?297 por mês/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ver o pacote' }).getAttribute('href')).toBe(
      '/pacote?curso=x',
    )
    expect(screen.getByRole('link', { name: 'Voltar ao curso' }).getAttribute('href')).toBe(
      '/aprender',
    )
  })
})

describe('SucessoCalmo', () => {
  test('o foco vai ao título', () => {
    render(
      <SucessoCalmo
        titulo="Acesso preparado"
        texto="O tablet já pode abrir o Kids."
        acoes={<button type="button">Voltar</button>}
      />,
    )
    const titulo = screen.getByRole('heading', { name: 'Acesso preparado' })
    expect(document.activeElement === titulo).toBe(true)
  })
})

/** Um interruptor com o "salvo, com Desfazer": desfazer grava o valor de antes. */
function Interruptor({ gravar }: { gravar: (valor: boolean) => Promise<boolean> | boolean }) {
  const aviso = useSalvoComDesfazer()
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          void Promise.resolve(gravar(true)).then(() =>
            aviso.mostrar({
              mensagem: 'Sofia não aparece mais no ranking.',
              desfazer: () => gravar(false),
            }),
          )
        }}
      >
        Mudar
      </button>
      <SalvoComDesfazer controle={aviso} />
    </div>
  )
}

/** Mostra o aviso logo ao montar (para o relógio falso). */
function AvisoAoMontar({ desfazer }: { desfazer?: () => boolean }) {
  const aviso = useSalvoComDesfazer()
  const { mostrar } = aviso
  useEffect(() => {
    mostrar({ mensagem: 'Limite de Theo salvo: 1 h 30 por dia.', desfazer })
  }, [mostrar, desfazer])
  return <SalvoComDesfazer controle={aviso} />
}

describe('SalvoComDesfazer', () => {
  test('some em 8 s; o foco em cima pausa e o Tab alcança o "Desfazer"', () => {
    jest.useFakeTimers()
    render(<AvisoAoMontar desfazer={() => true} />)
    expect(screen.getByRole('status').textContent).toContain(
      'Limite de Theo salvo: 1 h 30 por dia.',
    )
    act(() => jest.advanceTimersByTime(5_000))
    const desfazer = screen.getByRole('button', { name: 'Desfazer' })
    // O Tab chegou no botão: o prazo para enquanto o foco está nele.
    act(() => desfazer.focus())
    fireEvent.focus(desfazer)
    act(() => jest.advanceTimersByTime(20_000))
    expect(screen.queryByRole('button', { name: 'Desfazer' }) === null).toBe(false)
    // Saiu: volta a contar o que faltava (3 s) e some.
    fireEvent.blur(desfazer, { relatedTarget: document.body })
    act(() => jest.advanceTimersByTime(2_500))
    expect(screen.queryByRole('status') === null).toBe(false)
    act(() => jest.advanceTimersByTime(1_000))
    expect(screen.queryByRole('status') === null).toBe(true)
  })

  test.each([
    'mouse',
    'foco',
  ])('o prazo só volta quando saem o mouse e o foco, primeiro %s', (primeiro) => {
    jest.useFakeTimers()
    render(<AvisoAoMontar desfazer={() => true} />)
    const faixa = screen.getByRole('status')
    const botao = screen.getByRole('button', { name: 'Desfazer' })
    fireEvent.mouseEnter(faixa)
    fireEvent.focus(botao)
    const mouse = () => fireEvent.mouseLeave(faixa)
    const foco = () => fireEvent.blur(botao, { relatedTarget: document.body })
    if (primeiro === 'mouse') mouse()
    else foco()
    act(() => jest.advanceTimersByTime(9_000))
    expect(screen.queryByRole('status')).not.toBeNull()
    if (primeiro === 'mouse') foco()
    else mouse()
    act(() => jest.advanceTimersByTime(8_000))
    expect(screen.queryByRole('status')).toBeNull()
  })

  test('a resposta atrasada de Desfazer não fecha o aviso seguinte', async () => {
    let concluir!: (ok: boolean) => void
    const pendente = new Promise<boolean>((resolve) => {
      concluir = resolve
    })
    render(<Interruptor gravar={(valor) => valor || pendente} />)
    const mudar = screen.getByRole('button', { name: 'Mudar' })
    await act(async () => {
      fireEvent.click(mudar)
    })
    fireEvent.click(screen.getByRole('button', { name: 'Desfazer' }))
    await act(async () => {
      fireEvent.click(mudar)
    })
    await act(async () => {
      concluir(true)
    })
    expect(screen.queryByRole('status')).not.toBeNull()
  })

  test('o mouse em cima também pausa', () => {
    jest.useFakeTimers()
    render(<AvisoAoMontar />)
    const aviso = screen.getByRole('status')
    fireEvent.mouseEnter(aviso)
    act(() => jest.advanceTimersByTime(30_000))
    expect(screen.queryByRole('status') === null).toBe(false)
    // Sem `desfazer`, o aviso não oferece o botão.
    expect(screen.queryByRole('button') === null).toBe(true)
    fireEvent.mouseLeave(aviso)
    act(() => jest.advanceTimersByTime(8_000))
    expect(screen.queryByRole('status') === null).toBe(true)
  })

  test('"Desfazer" grava de novo o valor de antes e o aviso sai', async () => {
    const gravados: boolean[] = []
    render(
      <Interruptor
        gravar={async (valor) => {
          gravados.push(valor)
          return true
        }}
      />,
    )
    const origem = screen.getByRole('button', { name: 'Mudar' })
    origem.focus()
    fireEvent.click(origem)
    const desfazer = await screen.findByRole('button', { name: 'Desfazer' })
    // O botão volta a aceitar foco no mesmo commit, mesmo sem o próximo frame.
    const frame = globalThis.requestAnimationFrame
    try {
      globalThis.requestAnimationFrame = () => 0
      await act(async () => {
        desfazer.focus()
        fireEvent.click(desfazer)
      })
      expect(document.activeElement === origem).toBe(true)
    } finally {
      globalThis.requestAnimationFrame = frame
    }
    expect(gravados).toEqual([true, false])
    expect(screen.queryByRole('status') === null).toBe(true)
  })

  test('o desfazer que não gravou (false) mantém o aviso', async () => {
    let vez = 0
    render(
      <Interruptor
        gravar={async () => {
          vez += 1
          return vez === 1
        }}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Mudar' }))
    const desfazer = await screen.findByRole('button', { name: 'Desfazer' })
    await act(async () => {
      fireEvent.click(desfazer)
    })
    expect(screen.queryByRole('button', { name: 'Desfazer' }) === null).toBe(false)
  })
})

describe('A faixa da equipe no Família', () => {
  test('olhar: a frase de quem olha, sem "até" (o act não traz o fim)', () => {
    render(
      <FaixaDaEquipe
        primeiroNome="Mariana"
        studentName="Mariana Souza"
        actorName="Ana"
        mode="readonly"
      />,
    )
    const faixa = screen.getByRole('status')
    expect(faixa.getAttribute('data-sz-faixa-equipe')).toBe('olhar')
    expect(faixa.textContent).toContain(
      'Você está vendo a área de Mariana só para olhar. Nada muda sem Mariana.',
    )
    expect(faixa.textContent?.includes('até ')).toBe(false)
    expect(screen.getByRole('button', { name: 'Ativar edição' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Encerrar' })).toBeTruthy()
  })

  test('mudar: a frase própria e "até HH:MM" quando o fim vem', () => {
    render(
      <FaixaDaEquipe
        primeiroNome={null}
        studentName="conta@exemplo.com"
        actorName="Ana"
        mode="write"
        fim="2026-12-17T18:42:00.000Z"
      />,
    )
    const faixa = screen.getByRole('status')
    expect(faixa.getAttribute('data-sz-faixa-equipe')).toBe('mudar')
    expect(faixa.textContent).toContain(
      'Você pode fazer mudanças agora, como esta pessoa autorizou.',
    )
    expect(faixa.textContent).toContain('até 15:42')
    expect(screen.getByRole('button', { name: 'Desativar edição' })).toBeTruthy()
  })
})
