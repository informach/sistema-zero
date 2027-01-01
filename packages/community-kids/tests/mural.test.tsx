import { afterEach, beforeEach, expect, test } from 'bun:test'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { cleanup, fireEvent, waitFor, within } from '@testing-library/react'
import { criacoesDoIndice } from '../src/lib/mural-criacoes'
import type { HubThreadView } from '../src/lib/types'
import {
  CAPA,
  canal,
  convivio,
  EU,
  type HubDeMentira,
  hubDeMentira,
  pedido,
  publicacao,
  resposta,
} from './support/convivio'
import './support/editor'
import { renderNaFaixa } from './support/plataforma'
import { fingirNavegacao } from './support/rota'

// O Mural nas sete faixas, com o orquestrador de verdade: mostrar com o sim de um adulto, jogar,
// dizer o que achou, fazer a própria versão e avisar a equipe.

await fingirNavegacao({
  useRouter: () => ({ push() {}, replace() {}, refresh() {}, back() {} }),
})
const { KidsSpaceViewClient } = await import('../src/components/kids/kids-space-view-client')
const { PedidosDoMural } = await import('../src/components/kids/mural/pedidos')
const { JanelaNoAr } = await import('../src/components/kids/mural/janelas')
const { PaginaDosAvisos } = await import('../src/components/kids/mural/avisos')
const { PerfilPublico, EspacoFechado } = await import('../src/components/kids/mural/perfil-publico')
const { MuralFechado } = await import('../src/components/kids/convivio/fechado')

const render = renderNaFaixa('explorador')

const originalFetch = globalThis.fetch
beforeEach(() => window.history.replaceState(null, '', '/mural-dos-criadores'))
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

const parede = canal('parede', { postingPolicy: 'staff_only' })
const LIVRE = {
  javascript: true,
  pro: false,
  allowedExtensions: [],
  codeBandName: 'Arquiteto',
} as never

function mural(
  hub: Partial<HubDeMentira> = {},
  dados: Parameters<typeof convivio>[0] = {},
  { equipe = false, faixa = 'explorador' }: { equipe?: boolean; faixa?: AgeBand } = {},
) {
  const { chamadas, responder } = hubDeMentira({
    canais: [parede],
    publicacoes: [publicacao('peixe')],
    faixa,
    ...hub,
  })
  globalThis.fetch = Object.assign(responder, { preconnect: originalFetch.preconnect })
  const view = renderNaFaixa(faixa)(
    <KidsSpaceViewClient
      slug="mural-dos-criadores"
      viewerId={EU}
      mode="wall"
      isStaff={equipe}
      lockedView={null}
      remixTier={LIVRE}
      convivio={convivio(dados)}
    />,
  )
  return { view, chamadas }
}
const escritas = (chamadas: ReturnType<typeof hubDeMentira>['chamadas'], trecho: string) =>
  chamadas.filter((item) => item.metodo !== 'GET' && item.caminho.includes(trecho))

test('o Mural: os jogos com jogar, quem fez e o coração; abre em Novos e troca para Mais jogados', async () => {
  const { view, chamadas } = mural()
  await view.findByRole('button', { name: 'Abrir O peixe que pula' })
  expect(view.getByRole('link', { name: 'Jogar O peixe que pula' }).getAttribute('href')).toBe(
    '/jogar/10000000-0000-4000-8000-000000000001',
  )
  expect(view.getByText('de Bia')).toBeTruthy()
  expect(view.queryByText('Quem criou') === null).toBe(true)
  expect(view.getByRole('tab', { name: 'Novos' }).getAttribute('aria-selected')).toBe('true')
  expect(view.getByRole('link', { name: 'Clube' }).getAttribute('href')).toBe(
    '/clube-dos-criadores',
  )
  fireEvent.click(view.getByRole('tab', { name: 'Mais jogados' }))
  await waitFor(() =>
    expect(chamadas.some((item) => item.caminho.includes('sort=plays'))).toBe(true),
  )
})

test('o coração do cartão conta na hora e desfaz se o hub recusar', async () => {
  const { view, chamadas } = mural({
    antes: (chamada) =>
      chamada.metodo === 'DELETE'
        ? Response.json({ error: { code: 'X', message: 'Não deu.' } }, { status: 500 })
        : null,
  })
  fireEvent.click(await view.findByRole('button', { name: 'Gostei: 9' }))
  await view.findByRole('button', { name: 'Gostei: 10' })
  expect(escritas(chamadas, '/reactions')[0]?.corpo).toEqual({ emoji: '❤️' })
  fireEvent.click(view.getByRole('button', { name: 'Gostei: 10' }))
  await waitFor(() => expect(escritas(chamadas, '/reactions')).toHaveLength(2))
  await view.findByRole('button', { name: 'Gostei: 10' })
})

test('o jogo aberto: jogar, três frases prontas e nenhuma caixa de texto', async () => {
  const { view, chamadas } = mural()
  fireEvent.click(await view.findByRole('button', { name: 'Abrir O peixe que pula' }))
  await view.findByRole('heading', { level: 1, name: 'O peixe que pula' })
  expect(view.queryAllByRole('textbox')).toHaveLength(0)
  fireEvent.click(view.getByRole('button', { name: /Me fez rir/ }))
  await waitFor(() => expect(escritas(chamadas, '/reactions')).toHaveLength(1))
  expect(escritas(chamadas, '/reactions')[0]?.corpo).toEqual({ emoji: '😂' })
  expect(view.getByRole('button', { name: /Me fez rir/ }).getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(view.getByRole('button', { name: 'Voltar para o Mural' }))
  await view.findByRole('heading', { level: 1, name: 'Mural' })
})

test('fazer a minha versão pergunta antes; o jogo com blocos novos só pode ser jogado', async () => {
  const { view } = mural()
  fireEvent.click(await view.findByRole('button', { name: 'Abrir O peixe que pula' }))
  fireEvent.click(await view.findByRole('button', { name: 'Fazer a minha versão' }))
  expect(view.getByRole('dialog').textContent).toContain('O nome de Bia aparece junto')
  fireEvent.click(view.getByRole('button', { name: 'Agora não' }))
  cleanup()
  const fechado = mural({
    publicacoes: [
      publicacao('peixe', {
        studioMeta: { pro: false, extensions: ['mundo3d'] },
      } as Partial<HubThreadView>),
    ],
  }).view
  fireEvent.click(await fechado.findByRole('button', { name: 'Abrir O peixe que pula' }))
  fireEvent.click(await fechado.findByRole('button', { name: 'Fazer a minha versão' }))
  expect(fechado.getByRole('dialog').textContent).toContain('Jogar, você já pode!')
})

test('algo me incomodou: a opção vira o motivo, e o obrigado aparece na própria janela', async () => {
  const { view, chamadas } = mural()
  fireEvent.click(await view.findByRole('button', { name: 'Abrir O peixe que pula' }))
  fireEvent.click(await view.findByRole('button', { name: 'Algo me incomodou' }))
  const avisar = view.getByRole('button', { name: 'Avisar a equipe' }) as HTMLButtonElement
  expect(avisar.disabled).toBe(true)
  fireEvent.click(view.getByRole('button', { name: 'Me deu medo' }))
  fireEvent.click(avisar)
  await view.findByRole('dialog', { name: 'Obrigado por avisar' })
  expect(escritas(chamadas, '/report')[0]?.corpo).toMatchObject({ reason: 'Me deu medo' })
})

test('o próprio jogo tem o cartão e não tem o aviso; o jogo só de jogar não pede opinião', async () => {
  const { view, chamadas } = mural({
    publicacoes: [
      publicacao('meu', { title: 'Meu jogo', authorId: EU }),
      publicacao('so-jogar', { title: 'Só jogar', gameOnly: true }),
    ],
  })
  fireEvent.click(await view.findByRole('button', { name: 'Abrir Meu jogo' }))
  await view.findByRole('button', { name: 'Fazer o cartão' })
  expect(view.queryByRole('button', { name: 'Algo me incomodou' }) === null).toBe(true)
  fireEvent.click(view.getByRole('button', { name: 'Voltar para o Mural' }))
  fireEvent.click(await view.findByRole('button', { name: 'Abrir Só jogar' }))
  await view.findByRole('heading', { level: 1, name: 'Só jogar' })
  expect(view.queryByText('Diga o que achou') === null).toBe(true)
  expect(chamadas.some((item) => item.caminho.includes('so-jogar/comments'))).toBe(false)
})

test('mostrar: escolher, combinar e pedir; o pedido leva só o projeto', async () => {
  const { view, chamadas } = mural({
    antes: (chamada) =>
      chamada.caminho === '/api/mural/pedidos'
        ? Response.json({
            pedido: pedido('pendente', { projetoId: 'gato-na-praia', titulo: 'Gato na praia' }),
          })
        : null,
  })
  fireEvent.click(await view.findByRole('button', { name: 'Mostrar uma criação' }))
  const continuar = view.getByRole('button', { name: 'Continuar' }) as HTMLButtonElement
  expect(continuar.disabled).toBe(true)
  fireEvent.click(view.getByRole('button', { name: 'Gato na praia' }))
  fireEvent.click(continuar)
  await view.findByRole('heading', { level: 2, name: 'Três combinados do Mural' })
  expect(view.getByRole('heading', { level: 1, name: 'Mostrar uma criação' })).toBeTruthy()
  fireEvent.click(view.getByRole('button', { name: 'Está combinado' }))
  await view.findByText('Pedido enviado!')
  expect(escritas(chamadas, '/api/mural/pedidos')).toEqual([
    {
      metodo: 'POST',
      caminho: '/api/mural/pedidos',
      corpo: { projetoId: 'gato-na-praia', combinados: true },
    },
  ])
  fireEvent.click(view.getByText('Voltar para o Mural'))
  expect(view.getByText('Esperando um adulto')).toBeTruthy()
})

test('sem jogo guardado, o convite para abrir o Estúdio', async () => {
  const { view } = mural({}, { criacoes: [] })
  fireEvent.click(await view.findByRole('button', { name: 'Mostrar uma criação' }))
  expect(view.getByText('Você ainda não tem um jogo guardado')).toBeTruthy()
  expect(view.getByRole('link', { name: 'Abrir o Estúdio' }).getAttribute('href')).toBe('/estudio')
})

for (const faixa of AGE_BANDS) {
  test(`Mural da faixa ${faixa} mantém Ver mais se a primeira página só tinha links desligados`, async () => {
    const { view } = mural(
      {
        antes: ({ caminho }) =>
          caminho.includes('/channels/parede/threads') && !caminho.includes('cursor=')
            ? Response.json({ items: [], nextCursor: 'outra', hasMore: true, audienceBand: faixa })
            : null,
      },
      {},
      { faixa },
    )
    fireEvent.click(await view.findByRole('button', { name: 'Ver mais' }))
    await view.findByRole('button', { name: 'Abrir O peixe que pula' })
    expect(view.queryByRole('button', { name: 'Ver mais' })).toBeNull()
  })
}

test('Mural vazio e Mural sem resposta: o convite de mostrar continua', async () => {
  const vazio = mural({ publicacoes: [] }).view
  await vazio.findByText('O Mural está esperando o primeiro jogo')
  expect(vazio.getAllByRole('button', { name: 'Mostrar uma criação' })).toHaveLength(1)
  cleanup()
  let caiu = true
  const falha = mural({
    antes: (chamada) =>
      caiu && chamada.caminho.includes('/threads?') ? new Response('{}', { status: 500 }) : null,
  }).view
  await falha.findByText('Os jogos não vieram agora')
  expect(falha.getByRole('button', { name: 'Mostrar uma criação' })).toBeTruthy()
  caiu = false
  fireEvent.click(falha.getByRole('button', { name: 'Tentar de novo' }))
  await falha.findByRole('button', { name: 'Abrir O peixe que pula' })
})

test('"Ver no Mural" abre o jogo do endereço e devolve o endereço da página', async () => {
  window.history.replaceState(null, '', '/mural-dos-criadores?jogo=x')
  const jogo = '20000000-0000-4000-8000-000000000002'
  const { view } = mural(
    {
      publicacoes: [
        publicacao('peixe'),
        publicacao('antigo', { title: 'Meu antigo', channelId: 'fora', playId: jogo }),
      ],
      meus: [{ id: 'antigo', title: 'Meu antigo', playId: jogo }],
    },
    { abrir: { jogo } },
  )
  await view.findByRole('heading', { level: 1, name: 'Meu antigo' })
  expect(window.location.search).toBe('')
})

test('na Faísca o cartão só abre o jogo: sem ordem, tema, Clube nem número', async () => {
  const { view } = mural({}, {}, { faixa: 'faisca' })
  await view.findByRole('button', { name: 'Abrir O peixe que pula' })
  expect(view.getByText('Bia')).toBeTruthy()
  expect(view.getByRole('button', { name: 'Mostrar o meu' })).toBeTruthy()
  expect(view.queryAllByRole('tab')).toHaveLength(0)
  for (const name of ['Clube', 'Jogar O peixe que pula'])
    expect(view.queryByRole('link', { name }) === null).toBe(true)
  expect(view.queryByRole('button', { name: /Gostei/ }) === null).toBe(true)
})

test('na Faísca o jogo aberto tem Jogar, Gostei! e o recadinho por figura', async () => {
  const { view, chamadas } = mural({}, {}, { faixa: 'faisca' })
  fireEvent.click(await view.findByRole('button', { name: 'Abrir O peixe que pula' }))
  await view.findByText('Mande um recadinho')
  expect(view.getByRole('link', { name: 'Jogar' }).getAttribute('target')).toBe('_blank')
  expect(view.queryByRole('button', { name: 'Fazer a minha versão' }) === null).toBe(true)
  expect(view.queryAllByRole('textbox')).toHaveLength(0)
  fireEvent.click(view.getByRole('button', { name: 'Gostei!' }))
  await waitFor(() => expect(escritas(chamadas, '/reactions')).toHaveLength(1))
  expect(view.getByRole('button', { name: 'Gostei!' }).getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(view.getByRole('button', { name: 'Ficou lindo!' }))
  await waitFor(() => expect(escritas(chamadas, '/reactions')).toHaveLength(2))
})

test('na Faísca algo me incomodou é uma figura, sem microfone nem caixa de texto', async () => {
  const { view, chamadas } = mural({}, { voz: true }, { faixa: 'faisca' })
  fireEvent.click(await view.findByRole('button', { name: 'Abrir O peixe que pula' }))
  fireEvent.click(await view.findByRole('button', { name: 'Algo me incomodou' }))
  expect(view.getByRole('dialog', { name: 'Que bom que você veio contar' })).toBeTruthy()
  expect(view.queryAllByRole('textbox')).toHaveLength(0)
  expect(view.queryByRole('button', { name: 'Falar' }) === null).toBe(true)
  fireEvent.click(view.getByRole('button', { name: 'Outra criança' }))
  fireEvent.click(view.getByRole('button', { name: 'Enviar' }))
  await view.findByRole('dialog', { name: 'Você fez bem em contar' })
  expect(escritas(chamadas, '/report')[0]?.corpo).toMatchObject({
    reason: 'Quem ou o que incomodou? Outra criança',
  })
})

test('na Faísca sem jogo no Mural, o convite é fazer um', async () => {
  const { view } = mural({ publicacoes: [] }, {}, { faixa: 'faisca' })
  await view.findByText('Os jogos vão aparecer aqui')
  expect(view.getByRole('link', { name: 'Fazer um jogo' }).getAttribute('href')).toBe('/estudio')
})

test('um adulto já tinha liberado: a janela manda pôr no Mural', async () => {
  const { view } = mural({
    antes: (chamada) =>
      chamada.caminho === '/api/mural/pedidos'
        ? Response.json({
            pedido: pedido('aprovado', { projetoId: 'gato-na-praia', titulo: 'Gato na praia' }),
          })
        : null,
  })
  fireEvent.click(await view.findByRole('button', { name: 'Mostrar uma criação' }))
  fireEvent.click(view.getByRole('button', { name: 'Gato na praia' }))
  fireEvent.click(view.getByRole('button', { name: 'Continuar' }))
  fireEvent.click(view.getByRole('button', { name: 'Está combinado' }))
  await view.findByRole('dialog', { name: 'Um adulto já liberou este jogo!' })
  expect(view.getByText('Liberado!')).toBeTruthy()
  expect(view.getByRole('button', { name: 'Pôr no Mural: Gato na praia' })).toBeTruthy()
})

test('o pedido que não foi guarda a escolha e deixa tentar de novo', async () => {
  let caiu = true
  const { view } = mural({
    antes: (chamada) =>
      chamada.caminho !== '/api/mural/pedidos'
        ? null
        : caiu
          ? new Response('{}', { status: 500 })
          : Response.json({ pedido: pedido('pendente') }),
  })
  fireEvent.click(await view.findByRole('button', { name: 'Mostrar uma criação' }))
  fireEvent.click(view.getByRole('button', { name: 'Gato na praia' }))
  fireEvent.click(view.getByRole('button', { name: 'Continuar' }))
  fireEvent.click(view.getByRole('button', { name: 'Está combinado' }))
  await view.findByRole('dialog', { name: 'Não deu para pedir agora' })
  caiu = false
  fireEvent.click(view.getByRole('button', { name: 'Tentar de novo' }))
  await view.findByText('Pedido enviado!')
})

test('a equipe publica uma seleção e precisa dizer para qual faixa', async () => {
  const { view, chamadas } = mural({}, { criacoes: null }, { equipe: true, faixa: 'realizador' })
  fireEvent.click(await view.findByRole('button', { name: 'Publicar seleção da equipe' }))
  fireEvent.click(view.getByRole('button', { name: 'Uma ideia nova' }))
  fireEvent.change(await view.findByRole('textbox', { name: 'Mensagem da conversa' }), {
    target: { value: 'Joguem estes três.' },
  })
  const enviar = view.getByRole('button', { name: 'Começar conversa' }) as HTMLButtonElement
  expect(enviar.disabled).toBe(true)
  fireEvent.change(view.getByRole('combobox', { name: 'Faixa da publicação' }), {
    target: { value: 'inventor' },
  })
  fireEvent.click(enviar)
  await waitFor(() => expect(escritas(chamadas, '/channels/parede/threads')).toHaveLength(1))
  expect(escritas(chamadas, '/channels/parede/threads')[0]?.corpo).toMatchObject({
    title: 'Tive uma ideia e quero mostrar!',
    body: 'Joguem estes três.',
    targetAgeBand: 'inventor',
  })
})

test('o Mural fechado fala com a criança, sem compra', () => {
  const view = render(<MuralFechado />)
  expect(view.getByRole('link', { name: 'Ver meus jogos' }).getAttribute('href')).toBe('/estudio')
  fireEvent.click(view.getByRole('button', { name: 'Mostrar para um adulto' }))
  expect(view.getByRole('dialog').textContent).toContain('Preciso de um adulto aqui!')
})

const pedidos = (lista: ReturnType<typeof pedido>[] | null, comAEquipe: string[] = []) =>
  render(
    <PedidosDoMural
      viewerId={EU}
      fonte={convivio().fonte}
      autor="Lia"
      pedidosIniciais={lista}
      comAEquipe={comAEquipe}
    />,
  )

test('Meus pedidos: cada estado com a frase e o que fazer', () => {
  const view = pedidos([
    pedido('pendente'),
    pedido('aprovado', { recado: 'Adorei o farol!' }),
    pedido('publicado', { playId: '10000000-0000-4000-8000-000000000001' }),
    pedido('recusado', { recado: 'Tire o seu nome do título.' }),
  ])
  expect(view.getByText('Esperando um adulto')).toBeTruthy()
  expect(view.getByText('Um adulto liberou!')).toBeTruthy()
  expect(view.getByText(/Adorei o farol!/)).toBeTruthy()
  expect(view.getByText(/Tire o seu nome do título\./)).toBeTruthy()
  expect(view.getByRole('button', { name: 'Pôr no Mural: Jogo aprovado' })).toBeTruthy()
  expect(view.getByRole('link', { name: 'Ver no Mural' }).getAttribute('href')).toBe(
    '/mural-dos-criadores?jogo=10000000-0000-4000-8000-000000000001',
  )
  expect(view.getByRole('link', { name: 'Mudar o jogo' }).getAttribute('href')).toBe(
    '/estudio?projeto=jogo-recusado',
  )
})

test('o jogo que a equipe ainda confere não oferece "Ver no Mural"', () => {
  const enviado = pedido('publicado', { playId: '10000000-0000-4000-8000-000000000001' })
  const view = pedidos([enviado], [enviado.id])
  expect(view.getByText('A equipe está olhando')).toBeTruthy()
  expect(view.queryByRole('link', { name: 'Ver no Mural' }) === null).toBe(true)
})

test('mandar o jogo com a equipe ainda por olhar: sem festa de jogo no ar nem endereço', () => {
  const view = render(
    <JanelaNoAr
      jogo={{ titulo: 'Gato', capa: null, playUrl: null, playId: null }}
      autor="Lia"
      onFechar={() => undefined}
      onVer={() => undefined}
    />,
  )
  expect(view.getByRole('dialog', { name: 'Seu jogo foi para a equipe!' })).toBeTruthy()
  expect(view.getByRole('button', { name: 'Voltar para o Mural' })).toBeTruthy()
  expect(view.queryByRole('button', { name: /Ver no Mural|Fazer o cartão/ }) === null).toBe(true)
})

test('o projeto de uma aula ou oficina manda voltar para ela', () => {
  const view = pedidos([
    pedido('aprovado', { projetoId: 'sz_aula_a_b' }),
    pedido('recusado', { projetoId: 'sz_oficina_a' }),
  ])
  expect(view.getByText('Volte para a aula e toque em Compartilhar.')).toBeTruthy()
  expect(view.queryByRole('button', { name: /Pôr no Mural/ }) === null).toBe(true)
  expect(view.queryByRole('link', { name: 'Mudar o jogo' }) === null).toBe(true)
})

test('a recusa sem recado mostra a frase padrão; sem pedido e sem resposta têm a sua tela', () => {
  expect(pedidos([pedido('recusado')]).getByText(/preferiu não mostrar desta vez/)).toBeTruthy()
  cleanup()
  expect(pedidos([]).getByText('Você ainda não fez um pedido')).toBeTruthy()
  cleanup()
  expect(pedidos(null).getByText('Os seus pedidos não vieram agora')).toBeTruthy()
})

test('avisos: o motivo, mudar o jogo e pedir para olhar de novo uma vez', async () => {
  const jogo = '10000000-0000-4000-8000-000000000001'
  let pediu = false
  const fora = {
    targetType: 'thread',
    targetId: 'peixe',
    status: 'hidden',
    excerpt: 'O peixe que pula',
    jogo: { playId: jogo, capa: null },
    reason: 'O título tem o seu nome completo.',
    moderatedAt: '2026-12-24T12:00:00Z',
    removedBy: 'equipe',
    canAppeal: true,
    appeal: null,
  }
  const { chamadas, responder } = hubDeMentira({
    canais: [],
    publicacoes: [],
    antes: (chamada) => {
      if (chamada.caminho.endsWith('/appeal')) {
        pediu = true
        return Response.json({ ok: true })
      }
      if (chamada.caminho !== '/api/hub/my-moderation') return null
      return Response.json({
        unseen: 1,
        reportsState: 'protected_hold',
        reports: [],
        removed: [
          pediu
            ? {
                ...fora,
                canAppeal: false,
                appeal: { status: 'open', createdAt: '2026-12-24', resolvedAt: null, note: null },
              }
            : fora,
          {
            ...fora,
            targetId: 'volta',
            excerpt: 'O sapo feliz',
            status: 'visible',
            canAppeal: false,
            appeal: {
              status: 'accepted',
              createdAt: '2026-12-24',
              resolvedAt: '2026-12-24',
              note: null,
            },
          },
        ],
      })
    },
  })
  globalThis.fetch = Object.assign(responder, { preconnect: originalFetch.preconnect })
  const view = render(
    <PaginaDosAvisos viewerId={EU} voz={false} projetos={{ [jogo]: 'o-peixe' }} />,
  )
  await view.findByText('Saiu do Mural')
  expect(view.getByText('O título tem o seu nome completo.')).toBeTruthy()
  expect(view.getByText('Voltou ao Mural')).toBeTruthy()
  expect(view.getByRole('link', { name: 'Mudar o jogo' }).getAttribute('href')).toBe(
    '/estudio?projeto=o-peixe',
  )
  fireEvent.click(view.getByRole('button', { name: 'Pedir para olhar de novo' }))
  fireEvent.click(view.getByRole('button', { name: 'Já mudei o que pediram' }))
  fireEvent.click(view.getByRole('button', { name: 'Pedir' }))
  await view.findByText('A equipe está olhando')
  expect(escritas(chamadas, '/appeal')).toEqual([
    {
      metodo: 'POST',
      caminho: '/api/hub/threads/peixe/appeal',
      corpo: { message: 'Já mudei o que pediram' },
    },
  ])
  expect(view.queryByRole('button', { name: 'Pedir para olhar de novo' }) === null).toBe(true)
})

const deBeto = {
  profileId: '00000000-0000-4000-8000-0000000000bb',
  name: 'Beto',
  avatarPhotoUrl: null,
  room: null,
  xp: 1240,
  ranking: { position: 4 },
  badges: [{ slug: 'first-showcase' }, { slug: 'conquista-nova-do-servidor' }],
} as unknown as Parameters<typeof PerfilPublico>[0]['profile']
const jogosDeBeto = (total: number) =>
  ({
    profileId: deBeto.profileId,
    nextCursor: null,
    items: Array.from({ length: total }, (_, i) => ({
      publicationKey: `jogo-${i}`,
      title: `Jogo ${i}`,
      coverUrl: null,
      playId: '10000000-0000-4000-8000-000000000001',
      ageBand: 'explorador',
      publishedAt: '2026-05-01T12:00:00Z',
    })),
  }) as unknown as Parameters<typeof PerfilPublico>[0]['portfolio']

test('o espaço de outra criança: os jogos dela, sem ranking; a Faísca não lê números', () => {
  const explorador = render(
    <PerfilPublico profile={deBeto} portfolio={jogosDeBeto(3)} viewerId={EU} />,
  )
  expect(explorador.getByRole('heading', { level: 1, name: 'O espaço de Beto' })).toBeTruthy()
  expect(explorador.getByText('Faixa Explorador, 3 jogos no Mural')).toBeTruthy()
  expect(explorador.getByRole('link', { name: 'Jogar Jogo 0' }).getAttribute('href')).toBe(
    '/jogar/10000000-0000-4000-8000-000000000001',
  )
  cleanup()
  const faisca = renderNaFaixa('faisca')(
    <PerfilPublico profile={deBeto} portfolio={jogosDeBeto(0)} viewerId={EU} />,
  )
  expect(faisca.queryByText(/jogos? no Mural/) === null).toBe(true)
  expect(faisca.getByText('Ainda não tem jogo aqui')).toBeTruthy()
})

test('o espaço fechado não diz de quem é nem quem fechou', () => {
  const view = render(<EspacoFechado />)
  expect(view.getByText('Este espaço não está aberto')).toBeTruthy()
  expect(view.getAllByRole('link', { name: 'Voltar para o Mural' })).toHaveLength(2)
})

// Do Construtor em diante: a mesma tela, com as palavras de cada pessoa.

const completo = {
  body: 'Minha escolha: a porta só abre com a chave.',
  commentCount: 3,
  reactions: [
    { emoji: '❤️', count: 9, reactedByMe: false },
    { emoji: '🔥', count: 5, reactedByMe: true },
  ],
  primeiroComentario: {
    id: 'c1',
    authorId: null,
    authorKind: 'learner_profile' as const,
    authorDisplayName: 'Ana',
    authorPublic: false,
    isOwn: false,
    texto: 'Gostei da porta escondida.',
  },
} satisfies Partial<HubThreadView>

test('no Construtor o cartão conta comentários, reações e jogadas e traz o primeiro comentário', async () => {
  const { view } = mural(
    { publicacoes: [publicacao('porta', completo)] },
    {},
    { faixa: 'construtor' },
  )
  await view.findByText('Minha escolha: a porta só abre com a chave.')
  for (const [nome, total] of [
    ['Comentários', '3'],
    ['Reações', '14'],
    ['Jogadas', '3'],
  ])
    expect(view.getByText(`${nome}:`).parentElement?.textContent).toContain(total)
  expect(view.getByText('Comentário de Ana:').parentElement?.textContent).toBe(
    'Comentário de Ana: Gostei da porta escondida.',
  )
  // Copiar o link, o cartão e a própria versão ficam no jogo aberto.
  expect(
    view.queryAllByRole('button', { name: /Copiar link|Cartão|Fazer a minha versão/ }),
  ).toHaveLength(0)
  cleanup()
  const arquiteto = mural(
    { publicacoes: [publicacao('porta', completo)] },
    { criacoes: null },
    { faixa: 'arquiteto' },
  ).view
  await arquiteto.findByText('Minha escolha: a porta só abre com a chave.')
  expect(arquiteto.queryByText('Reações:') === null).toBe(true)
  expect(arquiteto.queryByText('Comentário de Ana:') === null).toBe(true)
})

test('do Construtor em diante, a ordem e "Quem criou" vão ao hub', async () => {
  const { view, chamadas } = mural({}, {}, { faixa: 'construtor' })
  await view.findByText('O peixe que pula')
  expect(view.getByRole('tab', { name: 'Atividade' }).getAttribute('aria-selected')).toBe('true')
  fireEvent.click(view.getByRole('tab', { name: 'Mais jogados' }))
  fireEvent.click(view.getByRole('tab', { name: 'Equipe' }))
  await waitFor(() =>
    expect(
      chamadas.some(
        ({ caminho }) => caminho.includes('sort=plays') && caminho.includes('origin=team'),
      ),
    ).toBe(true),
  )
  // Sem turma da oficina ao vivo não há "Minha turma".
  expect(view.queryByRole('tab', { name: 'Minha turma' }) === null).toBe(true)
})

test('do Construtor em diante o jogo aberto recebe comentário e reação', async () => {
  const { view, chamadas } = mural(
    { publicacoes: [publicacao('porta', completo)], respostas: [resposta('r1')] },
    {},
    { faixa: 'construtor' },
  )
  fireEvent.click(await view.findByRole('button', { name: 'Abrir O peixe que pula' }))
  await view.findByRole('heading', { level: 2, name: 'Comentários' })
  fireEvent.change(await view.findByRole('textbox', { name: 'Seu comentário' }), {
    target: { value: 'Gostei da chave.' },
  })
  fireEvent.click(view.getByRole('button', { name: 'Comentar' }))
  await waitFor(() => expect(escritas(chamadas, '/comments')).toHaveLength(1))
  expect(escritas(chamadas, '/comments')[0]?.corpo).toEqual({
    body: 'Gostei da chave.',
    attachmentIds: [],
  })
  expect(view.getByRole('button', { name: 'Copiar link' })).toBeTruthy()
})

for (const faixa of ['explorador', 'construtor'] as const) {
  test(`quem só ganhou o presente vê e joga, sem comentar, reagir nem copiar (${faixa})`, async () => {
    const { view } = mural(
      {
        publicacoes: [publicacao('porta', completo)],
        antes: ({ caminho }) =>
          /^\/api\/hub\/spaces\/[^/]+$/.test(caminho)
            ? Response.json({
                id: 'espaco',
                slug: 'mural-dos-criadores',
                name: 'Mural dos Criadores',
                description: null,
                iconUrl: null,
                audience: 'kids',
                audienceBand: faixa,
                locked: false,
                canInteract: false,
              })
            : null,
      },
      {},
      { faixa },
    )
    fireEvent.click(await view.findByRole('button', { name: 'Abrir O peixe que pula' }))
    if (faixa === 'explorador') {
      const lista = await view.findByRole('list', { name: 'O que acharam' })
      expect(lista.textContent).toContain('Gostei')
      expect(lista.querySelectorAll('li')).toHaveLength(3)
      expect(lista.querySelector('button')).toBeNull()
    } else {
      await view.findByText(
        'Você pode ver e jogar os projetos. Os comentários e as reações estão desativados para este perfil.',
      )
      expect(view.queryByRole('group', { name: 'Reações' })).toBeNull()
    }
    expect(view.getByRole('link', { name: 'Jogar' })).toBeTruthy()
    expect(view.queryByRole('textbox') === null).toBe(true)
    expect(view.queryByRole('button', { name: 'Fazer a minha versão' }) === null).toBe(true)
  })
}

test('"De onde veio" sai do post; o post antigo tem a frase na descrição, uma vez só', async () => {
  const abrir = async (extra: Partial<HubThreadView>) => {
    const { view } = mural({ publicacoes: [publicacao('porta', extra)] }, {}, { faixa: 'inventor' })
    fireEvent.click(await view.findByRole('button', { name: 'Abrir O peixe que pula' }))
    await view.findByRole('heading', { level: 2, name: 'Sobre o jogo' })
    return view
  }
  const novo = await abrir({
    origem: [
      { tipo: 'pinta', quantidade: 2 },
      { tipo: 'recorded', quantidade: 1 },
    ],
  })
  expect(novo.getByText('De onde veio').parentElement?.textContent).toBe(
    'De onde veioDesenhos meus do Pinta (2); sons que gravei (1)',
  )
  cleanup()
  const antigo = await abrir({ body: 'Meu jogo.\n\nDe onde veio: desenhos meus do Pinta (1)' })
  expect(antigo.queryByRole('heading', { name: 'De onde veio' }) === null).toBe(true)
  expect(antigo.container.textContent).toContain('De onde veio: desenhos meus do Pinta (1)')
})

test('quem não precisa de pedido põe o jogo direto do Estúdio', async () => {
  const { view } = mural({}, { criacoes: null, pedidos: [] }, { faixa: 'arquiteto' })
  const link = await view.findByRole('link', { name: 'Pôr um jogo no Mural' })
  expect(link.getAttribute('href')).toBe('/estudio')
  expect(view.queryByRole('button', { name: 'Mostrar uma criação' }) === null).toBe(true)
})

test('no Construtor o pedido só sai com os três combinados marcados', async () => {
  const { view, chamadas } = mural(
    {
      antes: ({ caminho }) =>
        caminho === '/api/mural/pedidos'
          ? Response.json({ pedido: pedido('pendente', { projetoId: 'gato-na-praia' }) })
          : null,
    },
    {},
    { faixa: 'construtor' },
  )
  fireEvent.click(await view.findByRole('button', { name: 'Mostrar uma criação' }))
  fireEvent.click(view.getByRole('button', { name: 'Gato na praia' }))
  fireEvent.click(view.getByRole('button', { name: 'Continuar' }))
  await view.findByRole('heading', { level: 2, name: 'Antes de mostrar, confira com um adulto' })
  const pedir = view.getByRole('button', { name: 'Pedir para um adulto' }) as HTMLButtonElement
  const caixas = view.getAllByRole('checkbox')
  expect(caixas).toHaveLength(3)
  for (const caixa of caixas) {
    expect(pedir.disabled).toBe(true)
    fireEvent.click(caixa)
  }
  fireEvent.click(pedir)
  await view.findByText('Pedido enviado!')
  expect(escritas(chamadas, '/api/mural/pedidos')[0]?.corpo).toEqual({
    projetoId: 'gato-na-praia',
    combinados: true,
  })
})

test('no Construtor todos os pedidos ficam no Mural, com o recado inteiro do adulto', async () => {
  const { view } = mural(
    {},
    {
      pedidos: [
        pedido('pendente'),
        pedido('aprovado', { recado: 'Adorei o farol!' }),
        pedido('publicado'),
        pedido('recusado'),
      ],
    },
    { faixa: 'construtor' },
  )
  await view.findByRole('heading', { level: 2, name: 'Seus pedidos' })
  for (const texto of [
    'Esperando um adulto',
    'Aprovado! Falta pôr no Mural',
    'Aprovado pela família e enviado ao Mural',
    'Não foi desta vez',
    'Recado de um adulto da sua família: “Adorei o farol!”',
  ])
    expect(view.getByText(texto)).toBeTruthy()
  expect(view.getByText(/preferiu não mostrar desta vez/)).toBeTruthy()
  expect(view.getByRole('button', { name: 'Pôr no Mural: Jogo aprovado' })).toBeTruthy()
  cleanup()
  const falhou = mural({}, { pedidos: null }, { faixa: 'construtor' }).view
  await falhou.findByText(/Não deu para ver os seus pedidos agora/)
})

test('o jogo com código diz a faixa em que o código chega', async () => {
  const { view } = mural(
    {
      publicacoes: [publicacao('codigo', { studioMeta: { pro: true, extensions: [] } as never })],
    },
    {},
    { faixa: 'construtor' },
  )
  fireEvent.click(await view.findByRole('button', { name: 'Abrir O peixe que pula' }))
  await view.findByText('na faixa Arquiteto')
})

test('do Construtor em diante o espaço mostra XP, posição, ano e as conquistas ganhas', () => {
  const view = renderNaFaixa('inventor')(
    <PerfilPublico profile={deBeto} portfolio={jogosDeBeto(2)} viewerId={EU} />,
  )
  expect(view.getByText('1.240 XP')).toBeTruthy()
  expect(view.getByText('4º lugar')).toBeTruthy()
  expect(view.getAllByText('Faixa Explorador, 2026')).toHaveLength(2)
  // A conquista que esta versão não conhece fica de fora.
  const conquistas = view.getByRole('region', { name: 'Conquistas' })
  expect(within(conquistas).getAllByRole('listitem')).toHaveLength(1)
  cleanup()
  const vazio = renderNaFaixa('inventor')(
    <PerfilPublico profile={deBeto} portfolio={jogosDeBeto(0)} viewerId={EU} />,
  )
  expect(vazio.getByText('Beto ainda não tem jogo no Mural')).toBeTruthy()
})

test('os outros jogos do espaço vêm por página; o perfil que fechou no meio esconde a lista', async () => {
  const { chamadas, responder } = hubDeMentira({
    canais: [],
    publicacoes: [],
    antes: ({ caminho }) =>
      caminho.includes('/api/perfil-publico/') ? Response.json({}, { status: 403 }) : null,
  })
  globalThis.fetch = Object.assign(responder, { preconnect: originalFetch.preconnect })
  const view = renderNaFaixa('construtor')(
    <PerfilPublico
      profile={deBeto}
      portfolio={{ ...jogosDeBeto(1), nextCursor: 'depois' } as ReturnType<typeof jogosDeBeto>}
      viewerId={EU}
    />,
  )
  fireEvent.click(view.getByRole('button', { name: 'Ver mais' }))
  await view.findByText('Estes jogos saíram do Mural')
  expect(chamadas[0]?.caminho).toContain('cursor=depois')
  expect(view.queryByText('Jogo 0') === null).toBe(true)
})

test('os jogos do índice da conta: só os vivos, com id do Estúdio e miniatura pequena', () => {
  expect(
    criacoesDoIndice({
      status: 200,
      body: {
        items: [
          { itemId: 'gato', name: 'Gato', itemUpdatedAt: '2026-12-11', thumb: CAPA },
          { itemId: 'velho', deletedAt: '2026-12-10' },
          { itemId: 'sem nome ok', name: 'Torto', itemUpdatedAt: '2026-12-11' },
          {
            itemId: 'fora',
            name: '  ',
            itemUpdatedAt: '2026-12-11',
            thumb: 'https://x.test/a.png',
          },
        ],
      },
    }),
  ).toEqual([
    { projetoId: 'gato', titulo: 'Gato', capa: CAPA, atualizadoEm: '2026-12-11' },
    { projetoId: 'fora', titulo: 'Meu jogo', capa: null, atualizadoEm: '2026-12-11' },
  ])
  expect(criacoesDoIndice({ status: 503, body: null })).toEqual([])
})
