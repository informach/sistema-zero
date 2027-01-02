import { afterEach, expect, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands/vocabulary'
import { resetPageSessionIdForTests } from '@sistemazero/member-shell/lib/session-fetch'
import { cabeNoTecladoDaFaixa } from '@sistemazero/ui/kids/computador'
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { Keyboard } from 'lucide-react'
import {
  concluir,
  type Medida,
  proximaVisita,
  teclasParaRever,
  vazio,
} from '../../member-shell/src/components/simulador/pessoal/digitacao/historico'
import {
  licao,
  semanas,
  totalDeVisitas,
} from '../../member-shell/src/components/simulador/pessoal/digitacao/licoes'
import {
  guardarFaixa,
  percursoVazio,
} from '../../member-shell/src/components/simulador/pessoal/digitacao/percurso'
import { DigitacaoPessoal } from '../../member-shell/src/components/simulador/pessoal/digitacao/programa'
import { blocosDeReferencia } from '../../member-shell/src/components/simulador/pessoal/digitacao/ritmo'
import { usePercurso } from '../../member-shell/src/components/simulador/pessoal/digitacao/use-percurso'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

test('cada faixa tem doze grupos de cinco lições e todos os alvos servem ao teclado da prática', () => {
  for (const faixa of AGE_BANDS) {
    expect(semanas[faixa]).toHaveLength(12)
    for (let i = 0; i < totalDeVisitas; i++) {
      const { aquecer, praticar, texto } = licao(faixa, i)
      for (const frase of [aquecer, praticar, texto]) {
        expect(cabeNoTecladoDaFaixa(faixa, frase), `${faixa}: ${frase}`).toBe(true)
        if (faixa === 'faisca') expect(frase).toMatch(/^(?:[aeiou]+|[123]+)$/)
      }
    }
  }
})

test('as amostras usadas para comparar o ritmo cabem no teclado de cada faixa', () => {
  for (const faixa of AGE_BANDS)
    for (const conjunto of [blocosDeReferencia(faixa, 0), blocosDeReferencia(faixa, 1)]) {
      expect(conjunto.join('').length).toBeGreaterThanOrEqual(30)
      for (const texto of conjunto)
        expect(cabeNoTecladoDaFaixa(faixa, texto), `${faixa}: ${texto}`).toBe(true)
    }
})

const medida: Medida = {
  entrada: 'teclado',
  alvos: 10,
  dePrimeira: 8,
  erros: { f: 2 },
  comDica: false,
}

test('a mesma sessão não conta duas vezes e só recomenda revisão após trocas em dias distintos', () => {
  const primeira = concluir(vazio, { id: '1', dia: '2027-01-02', medida, visita: 0 })
  const repetida = concluir(primeira, { id: '1', dia: '2027-01-02', medida, visita: 0 })
  expect(repetida.registros).toHaveLength(1)
  expect(proximaVisita(repetida)).toBe(1)
  expect(teclasParaRever(repetida)).toEqual([])
  const nova = concluir(repetida, { id: '2', dia: '2027-01-03', medida, visita: 2 })
  expect(teclasParaRever(nova)).toEqual(['f'])
  expect(proximaVisita(nova)).toBe(1)
})

test('pausa no fim do aquecimento, retoma na próxima rodada e guarda a lição no perfil correto', async () => {
  const janela = {
    programa: { id: 'Digitação', nome: 'Digitação', cor: 'azul', icone: Keyboard },
  } as const
  const props = {
    janela,
    faixa: 'faisca',
    n: 0,
    perfil: 'teste-a',
    chave: 'qa:a',
    ativo: true,
  } as const
  const tela = render(<DigitacaoPessoal {...props} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Começar treino' }))
  fireEvent.click(screen.getByRole('button', { name: 'Usar campo de texto' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Digite o texto da folha' }), {
    target: { value: 'a' },
  })
  expect(await screen.findByRole('button', { name: 'Próxima rodada' })).toBeTruthy()
  expect(JSON.parse(localStorage.getItem('qa:a:digitacao:2') ?? '{}').sessao.etapa).toBe(1)
  tela.unmount()

  const retomada = render(<DigitacaoPessoal {...props} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Retomar treino' }))
  fireEvent.click(screen.getByRole('button', { name: 'Usar campo de texto' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Digite o texto da folha' }), {
    target: { value: 'aa' },
  })
  fireEvent.click(await screen.findByRole('button', { name: 'Próxima rodada' }))
  fireEvent.click(screen.getByRole('button', { name: 'Usar campo de texto' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Digite o texto da folha' }), {
    target: { value: 'a' },
  })
  fireEvent.click(await screen.findByRole('button', { name: 'Terminar treino' }))
  expect(await screen.findByRole('button', { name: 'Praticar mais' })).toBeTruthy()
  retomada.unmount()
  render(<DigitacaoPessoal {...props} perfil="teste-b" chave="qa:b" />)
  expect(await screen.findByRole('button', { name: 'Começar treino' })).toBeTruthy()
  expect(localStorage.getItem('qa:b:digitacao:2')).toBe(null)
})

test('o aquecimento recupera erros de outras lições, separando números e vogais na Faísca', async () => {
  const erros = { i: 2, '3': 1 }
  const ontem = concluir(vazio, { id: 'a', dia: '2027-01-01', medida: { ...medida, erros } })
  const hoje = concluir(ontem, { id: 'b', dia: '2027-01-02', medida: { ...medida, erros } })
  localStorage.setItem('qa:rever:digitacao:2', JSON.stringify(hoje))
  render(
    <DigitacaoPessoal
      janela={{ programa: { id: 'Digitação', nome: 'Digitação', cor: 'azul', icone: Keyboard } }}
      faixa="faisca"
      n={0}
      perfil="rever"
      chave="qa:rever"
      ativo
    />,
  )
  fireEvent.click(await screen.findByRole('button', { name: 'Começar treino' }))
  for (const tecla of ['i', '3']) {
    const teclado = await screen.findByRole('group', { name: 'Teclado' })
    const botao = teclado.querySelector<HTMLButtonElement>(`button[data-tecla="${tecla}"]`)!
    fireEvent.click(botao)
    fireEvent.click(botao)
    fireEvent.click(await screen.findByRole('button', { name: 'Próxima rodada' }))
  }
  expect(document.querySelector('.kz-dig-frase')?.getAttribute('aria-label')).toBe('aa')
  const guardado = JSON.parse(localStorage.getItem('qa:rever:digitacao:2')!)
  expect(guardado.registros).toHaveLength(4)
  expect(guardado.sessao.etapa).toBe(1)
})

test('Faísca pode digitar 1, 2 e 3 no teclado da rodada numérica sem trocar para um campo', async () => {
  const janela = {
    programa: { id: 'Digitação', nome: 'Digitação', cor: 'azul', icone: Keyboard },
  } as const
  render(
    <DigitacaoPessoal
      janela={janela}
      faixa="faisca"
      n={0}
      perfil="numeros"
      chave="qa:numeros"
      ativo
    />,
  )
  await screen.findByRole('button', { name: 'Começar treino' })
  fireEvent.click(screen.getByRole('tab', { name: 'Missões' }))
  const cartao = screen.getByText('Conte e toque').closest('li')!
  fireEvent.click(within(cartao as HTMLLIElement).getByRole('button', { name: 'Ver lições' }))
  fireEvent.click(within(cartao as HTMLLIElement).getByRole('button', { name: 'Lição 3' }))
  const teclado = await screen.findByRole('group', { name: 'Teclado' })
  expect(
    [...teclado.querySelectorAll('button[data-tecla]')].map((b) => b.getAttribute('data-tecla')),
  ).toEqual(['1', '2', '3'])
  const alvo = teclado.querySelector<HTMLButtonElement>('button[data-da-vez]')!
  fireEvent.click(alvo)
  expect(await screen.findByRole('button', { name: 'Próxima rodada' })).toBeTruthy()
})

test('Evolução mostra a rodada mais recente de cada forma de digitar', async () => {
  const primeira = concluir(vazio, { id: 'a', dia: '2027-01-01', medida })
  const naTela = concluir(primeira, {
    id: 'b',
    dia: '2027-01-02',
    medida: { ...medida, entrada: 'tela', dePrimeira: 9 },
  })
  const historico = concluir(naTela, {
    id: 'c',
    dia: '2027-01-03',
    medida: { ...medida, dePrimeira: 10 },
  })
  localStorage.setItem('qa:evolucao:digitacao:2', JSON.stringify(historico))
  render(
    <DigitacaoPessoal
      janela={{ programa: { id: 'Digitação', nome: 'Digitação', cor: 'azul', icone: Keyboard } }}
      faixa="construtor"
      n={2}
      perfil="evolucao"
      chave="qa:evolucao"
      ativo
    />,
  )
  await screen.findByRole('button', { name: 'Começar treino' })
  fireEvent.click(screen.getByRole('tab', { name: 'Evolução' }))
  const tecladoFisico = screen.getByRole('heading', { name: /^Teclado físico$/ })
  const tecladoNaTela = screen.getByRole('heading', { name: /^Teclas na tela$/ })
  expect(within(tecladoFisico.closest('section')!).getByText('10 de 10')).toBeTruthy()
  expect(within(tecladoNaTela.closest('section')!).getByText('9 de 10')).toBeTruthy()
})

test('a evolução do Inventor mantém a primeira prática da Faísca', async () => {
  const perfil = 'teste-migracao'
  const dia = '2021-05-04'
  localStorage.setItem(
    `sz:meu-computador:1:faisca:${perfil}:digitacao:2`,
    JSON.stringify(concluir(vazio, { medida, id: 'faísca:0', dia, visita: 0 })),
  )
  render(
    <DigitacaoPessoal
      janela={{ programa: { id: 'Digitação', nome: 'Digitação', cor: 'azul', icone: Keyboard } }}
      faixa="inventor"
      n={3}
      perfil={perfil}
      chave={`sz:meu-computador:1:inventor:${perfil}`}
      ativo
    />,
  )
  await screen.findByRole('button', { name: 'Começar treino' })
  fireEvent.click(screen.getByRole('tab', { name: 'Evolução' }))
  fireEvent.click(screen.getByRole('button', { name: 'Desde o começo' }))
  expect(screen.getByText(/04\/05\/2021 na faixa Faísca/)).toBeTruthy()
  expect(screen.getByText(/1 dia de prática · 1 lição concluída/)).toBeTruthy()
})

test('aplicar o percurso recebido não repete a leitura até o próximo foco', async () => {
  const { happyDOM } = window as unknown as { happyDOM: { setURL(url: string): void } }
  const endereco = window.location.href
  happyDOM.setURL('https://kids.test/meu-computador')
  const tag = document.createElement('meta')
  tag.name = 'sz-session'
  tag.content = '00000000-aaaa-4000-8000-000000000001'
  document.head.append(tag)
  const perfil = '00000000-aaaa-4000-8000-000000000003'
  const remoto = guardarFaixa(percursoVazio, 'construtor', vazio, '2027-01-01')
  const fetchOriginal = globalThis.fetch
  const requisicoes: string[] = []
  globalThis.fetch = Object.assign(
    async (_input: RequestInfo | URL, init?: RequestInit) => {
      requisicoes.push(init?.method ?? 'GET')
      return Response.json(remoto)
    },
    { preconnect: fetchOriginal.preconnect },
  )
  const { result, unmount } = renderHook(() => usePercurso(perfil, 'construtor', 'qa:sync'))
  try {
    await waitFor(() => expect(result.current.situacao).toBe('sincronizado'), { timeout: 2000 })
    expect(result.current.percurso).toEqual(remoto)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 430))
    })
    expect(requisicoes).toEqual(['GET'])
    act(() => window.dispatchEvent(new Event('focus')))
    await waitFor(() => expect(requisicoes).toEqual(['GET', 'GET']))
  } finally {
    unmount()
    tag.remove()
    happyDOM.setURL(endereco)
    globalThis.fetch = fetchOriginal
  }
})

test('novas rodadas são agrupadas sem cancelar a sincronização em curso', async () => {
  const anterior = window.location.href
  const antigoFetch = globalThis.fetch
  const meta = document.createElement('meta')
  meta.name = 'sz-session'
  meta.content = 'pagina-de-teste'
  document.head.appendChild(meta)
  resetPageSessionIdForTests()
  window.location.href = 'https://kids.test/meu-computador'
  const envios: RequestInit[] = []
  const primeira = Promise.withResolvers<Response>()
  globalThis.fetch = (async (_url: RequestInfo | URL, init?: RequestInit) => {
    if (init?.method !== 'PUT') return Response.json(percursoVazio)
    envios.push(init)
    return envios.length === 1 ? primeira.promise : Response.json(JSON.parse(String(init.body)))
  }) as typeof fetch
  const { result, unmount } = renderHook(() => usePercurso('teste-fila', 'construtor', 'qa:fila'))
  try {
    await waitFor(() => expect(result.current.situacao).toBe('sincronizado'), { timeout: 2500 })
    const fez = (id: string, visita: number) =>
      concluir(vazio, { id, visita, medida, dia: '2027-01-04' })
    act(() => result.current.registrar(fez('qa:1', 0)))
    await waitFor(() => expect(envios).toHaveLength(1), { timeout: 2500 })
    act(() => {
      result.current.registrar(fez('qa:2', 1))
      result.current.registrar(fez('qa:3', 2))
    })
    expect(envios[0]?.signal?.aborted).toBe(false)
    await act(async () => primeira.resolve(Response.json(JSON.parse(String(envios[0]?.body)))))
    await waitFor(() => expect(result.current.situacao).toBe('sincronizado'), { timeout: 2500 })
    expect(envios).toHaveLength(2)
    expect(Object.keys(JSON.parse(String(envios[1]?.body)).faixas.construtor.visitas)).toEqual([
      '0',
      '1',
      '2',
    ])
    expect(envios[0]?.signal?.aborted).toBe(false)
  } finally {
    unmount()
    globalThis.fetch = antigoFetch
    meta.remove()
    resetPageSessionIdForTests()
    window.location.href = anterior
  }
})
