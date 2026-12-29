import { afterEach, describe, expect, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { cleanup, fireEvent, waitFor } from '@testing-library/react'
import { type Chamada, EU } from './support/convivio'
import { renderNaFaixa } from './support/plataforma'
import { conversa, mensagem, PARTE_DA_AULA, pedidoGuardado, recado } from './support/recados'
import { fingirNavegacao } from './support/rota'

// Os Recados, nas sete faixas: a lista, responder, pedir ajuda, o pedido que ainda não foi e o
// "Algo me incomodou".

let releituras = 0
await fingirNavegacao({
  useRouter: () => ({
    push() {},
    replace() {},
    refresh() {
      releituras++
    },
    back() {},
  }),
})
const { Recados } = await import('../src/components/kids/recados/recados')
const { RecadoAberto } = await import('../src/components/kids/recados/conversa')
const { textoDoPedido } = await import('../src/components/kids/recados/pedir-ajuda')

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

const CAIU = () => new Response('{}', { status: 503 })
function servidor(responder: (chamada: Chamada) => Response) {
  const chamadas: Chamada[] = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const chamada: Chamada = {
        metodo: init?.method ?? 'GET',
        caminho: String(input),
        corpo: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
      }
      chamadas.push(chamada)
      return responder(chamada)
    },
    { preconnect: originalFetch.preconnect },
  )
  return chamadas
}
/** Os pedidos guardados saem de `pedidos`; cada escrita, de `escrita`. */
const comPedidos = (pedidos: () => unknown[], escrita: (chamada: Chamada) => Response = CAIU) =>
  servidor((chamada) =>
    chamada.metodo === 'GET' ? Response.json({ requests: pedidos() }) : escrita(chamada),
  )
const envios = (chamadas: Chamada[]) =>
  chamadas.filter(({ metodo }) => metodo === 'POST').map(({ corpo }) => corpo as Conteudo)
type Conteudo = Record<string, string>

const abrirRecados = (faixa: AgeBand, props: Partial<Parameters<typeof Recados>[0]> = {}) =>
  renderNaFaixa(faixa)(<Recados recados={[]} proxima={null} viewerId={EU} voz={false} {...props} />)
type Tela = ReturnType<typeof abrirRecados>
const botao = (view: Tela, name: string | RegExp) =>
  view.getByRole('button', { name }) as HTMLButtonElement
const tocar = (view: Tela, name: string | RegExp) => fireEvent.click(botao(view, name))
const escrever = (view: Tela, campo: string, value: string) =>
  fireEvent.change(view.getByLabelText(campo), { target: { value } })
const sumiu = (view: Tela, texto: string | RegExp) =>
  expect(view.queryByText(texto) === null).toBe(true)

describe('a lista', () => {
  const recados = [
    recado('t1', {
      title: 'A estrela brilhante',
      contextType: 'mural_publication',
      unread: true,
      lastMessagePreview: 'Adorei a **estrela**!',
    }),
    recado('t2', { lastMessagePreview: 'Consegui!', lastMessageRole: 'student' }),
  ]

  test('cada recado diz do que fala, e só o novo tem o selo e o botão amarelo', () => {
    comPedidos(() => [])
    const view = abrirRecados('construtor', { recados })
    expect(view.getByRole('heading', { name: 'Suas conversas' })).toBeTruthy()
    const novo = view.getByRole('link', { name: 'A estrela brilhante' })
    expect(novo.getAttribute('href')).toBe('/recados/t1')
    const cartao = novo.closest('li')
    expect(cartao?.getAttribute('data-novo')).toBe('true')
    expect(cartao?.textContent).toContain('Seu jogo')
    expect(cartao?.textContent).toContain('Novo')
    expect(cartao?.textContent).toContain('Adorei a estrela !')
    const lido = view.getByRole('link', { name: 'Conversa com a equipe' }).closest('li')
    expect(lido?.hasAttribute('data-novo')).toBe(false)
    expect(lido?.textContent).toContain('Você: Consegui!')
    expect(view.container.querySelectorAll('.kz-botao--seguir')).toHaveLength(1)
    expect(view.getByRole('heading', { name: 'Como funciona um recado' })).toBeTruthy()
  })

  test('Faísca: sem o assunto, sem o título da lista e sem o "Como funciona"', () => {
    comPedidos(() => [])
    const view = abrirRecados('faisca', { recados })
    sumiu(view, 'Seu jogo')
    sumiu(view, 'Suas conversas')
    sumiu(view, 'Como funciona um recado')
  })

  test('sem recado e sem resposta: cada um com a sua frase, e pedir ajuda continua', () => {
    comPedidos(() => [])
    const semConversas = abrirRecados('inventor')
    sumiu(semConversas, 'Como funciona um recado')
    expect(semConversas.getByText('Tudo tranquilo por aqui')).toBeTruthy()
    cleanup()
    const vazio = abrirRecados('explorador')
    expect(vazio.getByText('Tudo tranquilo por aqui')).toBeTruthy()
    expect(vazio.getByRole('link', { name: 'Continuar criando' }).getAttribute('href')).toBe(
      '/criar',
    )
    cleanup()
    expect(abrirRecados('faisca').getByText('Nenhum recado agora')).toBeTruthy()
    cleanup()
    const falhou = abrirRecados('explorador', { recados: null })
    expect(falhou.getByText('Os recados não vieram agora')).toBeTruthy()
    expect(botao(falhou, 'Preciso de ajuda').disabled).toBe(false)
  })

  test('"Ver mais" busca a página seguinte sem repetir; a falha fica dita', async () => {
    let cai = true
    servidor(({ caminho }) => {
      if (!caminho.includes('?before=')) return Response.json({ requests: [] })
      if (cai) return CAIU()
      return Response.json({
        threads: [recados[1], recado('t3', { title: 'Mais antigo' })],
        nextCursor: null,
      })
    })
    const view = abrirRecados('arquiteto', { recados, proxima: 'c1' })
    tocar(view, 'Ver mais')
    await view.findByRole('alert')
    cai = false
    tocar(view, 'Ver mais')
    await view.findByText('Mais antigo')
    expect(view.getAllByRole('link', { name: 'Conversa com a equipe' })).toHaveLength(1)
    expect(view.queryByRole('button', { name: 'Ver mais' }) === null).toBe(true)
  })
})

describe('o pedido que ainda não foi', () => {
  test('enviar de novo leva a versão, e o que foi sai da lista', async () => {
    let foi = false
    const chamadas = comPedidos(
      () => (foi ? [] : [pedidoGuardado(), pedidoGuardado({ id: 'p2', state: 'canceled' })]),
      () => {
        foi = true
        return Response.json({ state: 'delivered', requestId: 'p1', conversationId: 'c1' })
      },
    )
    const view = abrirRecados('construtor')
    await view.findByText('“O som do meu jogo sumiu.”')
    expect(view.getByText('Não foi ainda. Está guardado aqui.')).toBeTruthy()
    tocar(view, 'Enviar de novo')
    await view.findByText(/Seu pedido foi!/)
    expect(chamadas.find(({ metodo }) => metodo === 'POST')).toEqual({
      metodo: 'POST',
      caminho: '/api/members/help-requests/p1/retry',
      corpo: { expectedVersion: 4 },
    })
    await waitFor(() => sumiu(view, '“O som do meu jogo sumiu.”'))
  })

  test('"Não enviar" cancela', async () => {
    const chamadas = comPedidos(
      () => [pedidoGuardado()],
      () => Response.json({ state: 'canceled', requestId: 'p1' }),
    )
    const view = abrirRecados('faisca')
    fireEvent.click(await view.findByRole('button', { name: 'Não enviar' }))
    await view.findByText('Pronto, não vai ser enviado.')
    expect(chamadas.some(({ caminho }) => caminho.endsWith('/p1/cancel'))).toBe(true)
  })

  test('os guardados que não vieram são ditos, com nova tentativa', async () => {
    let cai = true
    servidor(() => (cai ? CAIU() : Response.json({ requests: [pedidoGuardado()] })))
    const view = abrirRecados('faisca')
    await view.findByText('Seus pedidos guardados não vieram agora')
    cai = false
    tocar(view, 'Tentar de novo')
    await view.findByText('Esperando para enviar')
  })
})

describe('um recado aberto', () => {
  const abrir = (faixa: AgeBand, figura: Parameters<typeof RecadoAberto>[0]['figura'] = null) =>
    renderNaFaixa(faixa)(<RecadoAberto threadId="t1" viewerId={EU} voz={false} figura={figura} />)
  const DO_JOGO = { capa: '/capa.png', jogar: '/jogar/j1' }
  const doJogo = conversa([mensagem('m1', 'teacher', 'Testou com 4 passos?')], {
    title: 'A estrela brilhante',
    contextType: 'mural_publication',
  })
  const daConversa = (dela: typeof doJogo, escrita: (chamada: Chamada) => Response = CAIU) =>
    servidor((chamada) =>
      chamada.metodo === 'GET' && chamada.caminho.endsWith('/t1')
        ? Response.json(dela)
        : chamada.caminho.endsWith('/messages')
          ? escrita(chamada)
          : Response.json({ ok: true }),
    )

  test.each([
    'faisca',
    'explorador',
    'construtor',
    'inventor',
    'arquiteto',
    'realizador',
  ] as const)('%s: abre o jogo de que a equipe fala, em outra aba, e marca como lido', async (faixa) => {
    const chamadas = daConversa(doJogo)
    const view = abrir(faixa, DO_JOGO)
    await view.findByText('Testou com 4 passos?')
    const jogar = view.getByRole('link', { name: 'Abrir o jogo' })
    expect(jogar.getAttribute('href')).toBe('/jogar/j1')
    expect(jogar.getAttribute('target')).toBe('_blank')
    await waitFor(() =>
      expect(chamadas.some(({ caminho }) => caminho.endsWith('/t1/read'))).toBe(true),
    )
  })

  test('a dúvida da aula leva de volta à parte dela', async () => {
    daConversa(
      conversa([mensagem('m1', 'student', 'Não entendi', { helpContext: PARTE_DA_AULA })], {
        title: 'O gato pula duas vezes',
        contextType: 'lesson_section',
      }),
    )
    const view = abrir('construtor', { capa: '/capa.png', jogar: null })
    const voltar = await view.findByRole('link', { name: 'Voltar à parte' })
    expect(voltar.getAttribute('href')).toBe(
      `/cursos/o-gato/aulas/${PARTE_DA_AULA.lessonId}#section=${PARTE_DA_AULA.sectionId}`,
    )
    expect(view.getByText('O pulo do gato')).toBeTruthy()
    expect(view.queryByRole('link', { name: 'Abrir o jogo' }) === null).toBe(true)
  })

  test('Explorador: a frase pronta vai no toque; a falha repete a mesma operação', async () => {
    let cai = true
    const chamadas = daConversa(doJogo, () =>
      cai
        ? CAIU()
        : Response.json({
            ...doJogo,
            messages: [...doJogo.messages, mensagem('m2', 'student', 'Vou testar!')],
          }),
    )
    const view = abrir('explorador')
    await view.findByText('Testou com 4 passos?')
    expect(view.queryAllByRole('textbox')).toHaveLength(0)
    tocar(view, 'Vou testar!')
    await view.findByRole('alert')
    cai = false
    tocar(view, 'Vou testar!')
    await waitFor(() => expect(view.queryAllByText('Vou testar!')).toHaveLength(2))
    const [primeira, segunda] = chamadas
      .filter(({ caminho }) => caminho.endsWith('/messages'))
      .map(({ corpo }) => corpo as Conteudo)
    expect(segunda?.id).toBe(primeira?.id as string)
    tocar(view, 'Escrever')
    expect(view.getByLabelText('Resposta para a equipe')).toBeTruthy()
  })

  test('Faísca abre a mensagem anterior com um toque mesmo ao buscar outra página', async () => {
    servidor(({ caminho }) => {
      if (caminho.endsWith('/t1')) {
        return Response.json(conversa([mensagem('m2', 'teacher', 'Fim')], { nextCursor: 'm2' }))
      }
      if (caminho.endsWith('/t1?before=m2')) {
        return Response.json(
          conversa([mensagem('m0', 'teacher', 'Começo'), mensagem('m1', 'teacher', 'Meio')]),
        )
      }
      return Response.json({ ok: true })
    })
    const view = abrir('faisca')
    await view.findByText('Fim')
    tocar(view, 'Ver mensagens antigas')
    await view.findByText('Meio')
    sumiu(view, 'Fim')
    tocar(view, 'Ver mensagens antigas')
    await view.findByText('Começo')
    tocar(view, 'Ver a próxima mensagem')
    await view.findByText('Meio')
  })

  test('Faísca: responde com uma figura, sem escrever, e vê uma mensagem por vez', async () => {
    const depois = conversa([
      mensagem('m0', 'teacher', 'Oi!'),
      mensagem('m1', 'teacher', 'Adorei o seu jogo.'),
    ])
    let cai = true
    const chamadas = daConversa(depois, () =>
      cai
        ? CAIU()
        : Response.json({
            ...depois,
            messages: [...depois.messages, mensagem('m2', 'student', 'Que legal!')],
          }),
    )
    const view = abrir('faisca')
    await view.findByText('Adorei o seu jogo.')
    expect(view.getByRole('heading', { level: 1 }).textContent).toBe('Helena')
    sumiu(view, 'Oi!')
    tocar(view, 'Ver mensagens antigas')
    await view.findByText('Oi!')
    sumiu(view, 'Adorei o seu jogo.')
    tocar(view, 'Ver a próxima mensagem')
    await view.findByText('Adorei o seu jogo.')
    expect(view.queryAllByRole('textbox')).toHaveLength(0)
    expect(botao(view, 'Enviar').disabled).toBe(true)
    tocar(view, 'Que legal!')
    tocar(view, 'Enviar')
    await view.findByRole('alert')
    cai = false
    tocar(view, /^(Enviar|Tentar de novo)$/)
    await waitFor(() => expect(view.queryAllByText('Que legal!')).toHaveLength(2))
    expect(envios(chamadas).at(-1)).toMatchObject({ body: 'Que legal!', spoken: false })
  })

  test('do Construtor em diante a resposta que não foi continua na caixa', async () => {
    daConversa(doJogo)
    const view = abrir('visionario')
    await view.findByText('Testou com 4 passos?')
    escrever(view, 'Resposta para a equipe', 'Vou mudar a fase 2')
    tocar(view, 'Enviar')
    await view.findByText('Não foi agora. A sua resposta continua aqui.')
    expect(
      (view.getByLabelText('Resposta para a equipe') as unknown as HTMLTextAreaElement).value,
    ).toBe('Vou mudar a fase 2')
    expect(botao(view, 'Tentar de novo').disabled).toBe(false)
  })

  test('o recado que não existe leva aos Recados; o que não abriu pode ser tentado', async () => {
    servidor(() => new Response('{}', { status: 404 }))
    const semRecado = abrir('explorador')
    await semRecado.findByText('Este recado não está mais aqui')
    expect(semRecado.getByRole('link', { name: 'Ver meus recados' }).getAttribute('href')).toBe(
      '/recados',
    )
    cleanup()
    servidor(CAIU)
    const semAbrir = abrir('arquiteto')
    await semAbrir.findByText('O recado não abriu agora')
    daConversa(doJogo)
    tocar(semAbrir, 'Tentar de novo')
    await semAbrir.findByText('Testou com 4 passos?')
  })
})

describe('preciso de ajuda', () => {
  const entregue = () =>
    Response.json({ state: 'delivered', requestId: 'p1', conversationId: 'c1' })

  test('Explorador: só o assunto já vale; o pedido entregue leva à conversa', async () => {
    const antes = releituras
    const chamadas = comPedidos(() => [], entregue)
    const view = abrirRecados('explorador')
    tocar(view, 'Preciso de ajuda')
    expect(botao(view, 'Enviar').disabled).toBe(true)
    tocar(view, 'Meu jogo')
    tocar(view, 'Enviar')
    // O texto já existe antes do efeito que abre a janela com showModal().
    await view.findByRole('dialog', { name: 'Seu pedido foi!' })
    expect(envios(chamadas)[0]).toEqual({
      operationId: expect.any(String),
      purpose: 'general_help',
      origin: { kind: 'general' },
      body: 'Preciso de ajuda. Assunto: Meu jogo',
    } as never)
    expect(view.getByRole('link', { name: 'Ver nos Recados' }).getAttribute('href')).toBe(
      '/recados/c1',
    )
    expect(releituras).toBeGreaterThan(antes)
    expect(textoDoPedido('Minha aula', ' Não achei ')).toBe('Não achei\n\nAssunto: Minha aula')
    expect(textoDoPedido(null, '  ')).toBe('')
  })

  test('Faísca: três figuras, sem caixa de escrever', () => {
    comPedidos(() => [])
    const view = abrirRecados('faisca')
    tocar(view, 'Preciso de ajuda')
    for (const nome of ['Meu jogo', 'Minha aula', 'Outra coisa'])
      expect(botao(view, nome)).toBeTruthy()
    expect(view.queryAllByRole('textbox')).toHaveLength(0)
  })

  test('o pedido que ficou guardado não diz que foi, e aparece esperando', async () => {
    let guardou = false
    comPedidos(
      () => (guardou ? [pedidoGuardado()] : []),
      () => {
        guardou = true
        return Response.json({ state: 'route_pending', requestId: 'p1', version: 1 })
      },
    )
    const view = abrirRecados('construtor')
    tocar(view, /^Preciso de ajuda/)
    escrever(view, 'Conte o que aconteceu', 'Travou')
    tocar(view, 'Enviar')
    await view.findByText('Seu pedido ficou guardado')
    sumiu(view, 'Seu pedido foi!')
    await view.findByText('Esperando para enviar')
  })

  test('a falha guarda o que foi contado e repete a mesma operação', async () => {
    let cai = true
    const chamadas = comPedidos(
      () => [],
      () => (cai ? CAIU() : entregue()),
    )
    const view = abrirRecados('arquiteto')
    tocar(view, /^Preciso de ajuda/)
    escrever(view, 'Conte o que você já tentou', 'Dúvida')
    tocar(view, 'Enviar')
    // O botão, e não o título: a janela é escrita um instante antes de abrir.
    await view.findByRole('button', { name: 'Agora não' })
    tocar(view, 'Agora não')
    tocar(view, /^Preciso de ajuda/)
    expect(
      (view.getByLabelText('Conte o que você já tentou') as unknown as HTMLTextAreaElement).value,
    ).toBe('Dúvida')
    cai = false
    tocar(view, 'Enviar')
    await view.findByText('Seu pedido foi!')
    const [primeira, segunda] = envios(chamadas)
    expect(segunda?.operationId).toBe(primeira?.operationId as string)
  })

  test('Inventor: as três partes viram o texto de sempre do pedido', async () => {
    const chamadas = comPedidos(() => [], entregue)
    const view = abrirRecados('inventor')
    tocar(view, /^Preciso de ajuda/)
    escrever(view, 'O que você queria fazer?', 'parar o drone na parede')
    escrever(view, 'O que você já tentou?', 'mudei a velocidade')
    tocar(view, 'Enviar')
    await view.findByText('Seu pedido foi!')
    expect(envios(chamadas)[0]?.body).toBe(
      'Eu queria: parar o drone na parede\nJá tentei: mudei a velocidade',
    )
  })
})

describe('algo me incomodou', () => {
  const recebido = () => Response.json({ received: true }, { status: 201 })

  test('até o Explorador basta tocar em quem foi; a falha repete a chave', async () => {
    let cai = true
    const chamadas = comPedidos(
      () => [],
      () => (cai ? CAIU() : recebido()),
    )
    const view = abrirRecados('explorador')
    tocar(view, 'Algo me incomodou')
    expect(botao(view, 'Enviar').disabled).toBe(true)
    tocar(view, 'Algo que vi aqui')
    tocar(view, 'Enviar')
    await view.findByRole('alert')
    cai = false
    tocar(view, 'Tentar de novo')
    await view.findByRole('dialog', { name: 'Obrigado por contar' })
    const [primeira, segunda] = envios(chamadas)
    expect(primeira).toMatchObject({ about: 'content', body: 'Algo que vi aqui' })
    expect(segunda?.idempotencyKey).toBe(primeira?.idempotencyKey as string)
  })

  test('do Construtor em diante é preciso contar; nada fica listado', async () => {
    const chamadas = comPedidos(() => [], recebido)
    const view = abrirRecados('arquiteto')
    tocar(view, /^Algo me incomodou/)
    tocar(view, 'Outro participante')
    expect(botao(view, 'Enviar').disabled).toBe(true)
    escrever(view, 'O que aconteceu?', 'Alguém me assustou.')
    tocar(view, 'Enviar')
    await view.findByRole('dialog', { name: 'Recebemos o seu relato' })
    expect(chamadas.find(({ metodo }) => metodo === 'POST')).toEqual({
      metodo: 'POST',
      caminho: '/api/ajuda/relato',
      corpo: { idempotencyKey: expect.any(String), body: 'Alguém me assustou.', about: 'child' },
    })
    fireEvent.click(await view.findByRole('button', { name: 'Voltar para Recados' }))
    await waitFor(() => sumiu(view, 'Recebemos o seu relato'))
    sumiu(view, 'Alguém me assustou.')
    sumiu(view, 'Esperando para enviar')
  })
})
