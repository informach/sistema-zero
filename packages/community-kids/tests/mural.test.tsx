import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, waitFor } from '@testing-library/react'
import { ComunidadeFaixaContext, ShowcaseCard } from '../src/components/kids/kids-space-detail'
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
} from './support/convivio'
import { renderNaFaixa } from './support/plataforma'

// O Mural da Faísca e do Explorador, com o orquestrador de verdade: mostrar com o sim de um adulto,
// jogar, dizer o que achou com uma frase pronta, fazer a própria versão e avisar a equipe.

const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => ({ push() {}, replace() {}, refresh() {}, back() {} }),
}))
const { KidsSpaceViewClient } = await import('../src/components/kids/kids-space-view-client')
const { PedidosDoMural } = await import('../src/components/kids/mural/pedidos')
const { JanelaNoAr } = await import('../src/components/kids/mural/janelas')
const { PaginaDosAvisos } = await import('../src/components/kids/mural/avisos')
const { PerfilPublico, EspacoFechado } = await import('../src/components/kids/mural/perfil-publico')
const { MuralFechado } = await import('../src/components/kids/convivio/fechado')

type Pequenos = 'faisca' | 'explorador'
const render = renderNaFaixa('explorador')

const originalFetch = globalThis.fetch
beforeEach(() => window.history.replaceState(null, '', '/mural-dos-criadores'))
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

const parede = canal('parede', { postingPolicy: 'staff_only' })
const LIVRE = { pro: false, allowedExtensions: [] } as never

function mural(
  hub: Partial<HubDeMentira> = {},
  dados: Parameters<typeof convivio>[0] = {},
  { equipe = false, faixa = 'explorador' }: { equipe?: boolean; faixa?: Pequenos } = {},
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
      faixa={faixa}
      isStaff={equipe}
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

test('a equipe segue na tela de sempre', async () => {
  const { view } = mural({}, {}, { equipe: true })
  await view.findByText('O peixe que pula')
  expect(view.queryByRole('button', { name: 'Mostrar uma criação' }) === null).toBe(true)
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

const post = {
  id: 't1',
  version: 1,
  channelId: 'mural',
  authorId: null,
  title: 'O peixe que pula',
  slug: 'o-peixe-que-pula',
  body: 'Uma descrição comprida do jogo.',
  isPinned: false,
  isLocked: false,
  status: 'published',
  pending: false,
  commentCount: 2,
  isShowcase: true,
  authorDisplayName: 'Ana',
  coverImageUrl: null,
  playId: null,
  playsCount: 0,
  reactions: [
    { emoji: '❤️', count: 9, reactedByMe: false },
    { emoji: '🔥', count: 3, reactedByMe: true },
  ],
} as unknown as HubThreadView

test('no Explorador o cartão é grande: nome, quem fez e o coração, sem o texto longo', () => {
  const view = render(
    <ComunidadeFaixaContext.Provider value="explorador">
      <ShowcaseCard thread={post} viewerId="v" onOpen={() => {}} />
    </ComunidadeFaixaContext.Provider>,
  )
  expect(view.getByText('O peixe que pula')).toBeTruthy()
  expect(view.getByText('Ana')).toBeTruthy()
  expect(view.getByText('Reações:').parentElement?.textContent).toContain('12')
  expect(view.queryByText('Uma descrição comprida do jogo.') === null).toBe(true)
  cleanup()
  // Nas outras faixas o cartão segue como era.
  const comum = render(
    <ComunidadeFaixaContext.Provider value="faisca">
      <ShowcaseCard thread={post} viewerId="v" onOpen={() => {}} />
    </ComunidadeFaixaContext.Provider>,
  )
  expect(comum.getByText('Uma descrição comprida do jogo.')).toBeTruthy()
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
