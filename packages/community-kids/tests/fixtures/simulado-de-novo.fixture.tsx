import { afterEach, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ActivityPublicationContentSchema } from '@sistemazero/core/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '@sistemazero/core/activity-manifests'
import { act, cleanup, fireEvent } from '@testing-library/react'
import { forwardRef, type ReactNode } from 'react'
import { tentativaDoSimulado } from '../../../member-shell/tests/support/simulado-falso'
import { PLAYER_IDS } from './activity-player-view'

// O segundo botão da prova entregue, nas seis cascas: "Fazer de novo" com uma forma só e "Fazer
// outra prova" com duas, na ficha e no fim do resultado. As provas são as de Computação.
const pushes: string[] = []
mock.module('next/navigation', () => ({
  useRouter: () => ({ push: (url: string) => pushes.push(url), refresh() {} }),
  usePathname: () => '/bibliotecas',
}))
mock.module('next/link', () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))
mock.module('@/components/kids/mascot', () => ({ KidsMascot: () => null }))
mock.module('server-only', () => ({}))
mock.module('@sistemazero/studio/player', () => ({
  StudioProjectPlayer: forwardRef<HTMLIFrameElement, { title: string }>(function Fake(props, ref) {
    return <iframe ref={ref} title={props.title} />
  }),
}))
mock.module('@sistemazero/studio/project-validation', () => ({
  sanitizeProjectForHost: (project: unknown) => project,
}))
const { renderNaFaixa } = await import('../support/plataforma')
const { AttemptPlayer } = await import(
  '../../src/app/(app)/bibliotecas/tentativa/[attemptId]/attempt-player'
)
const { ActivitySheet } = await import(
  '../../src/app/(app)/bibliotecas/atividade/[activityId]/activity-sheet'
)

const FAIXAS = [
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
] as const
const NOVA = '7c000000-0000-4000-8000-000000000003'
const ANTIGA = '7a000000-0000-4000-8000-000000000001'
const PRIMEIRA = { id: '7c000000-0000-4000-8000-000000000001', title: 'Simulado de teste' }
const SEGUNDA = { id: '7c000000-0000-4000-8000-000000000002', title: 'Segunda prova de teste' }

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
  pushes.length = 0
  localStorage.clear()
})

function provaDa(faixa: string) {
  const manifesto = parseActivityManifestJson(
    readFileSync(
      resolve(
        import.meta.dir,
        `../../../../docs/aulas-interativas/${faixa}/computacao/avaliacoes/computacao-${faixa}-simulado-final.json`,
      ),
      'utf8',
    ),
  )
  const [atividade] = manifesto.kind === 'library' ? manifesto.activities : []
  if (!atividade) throw Error('Simulado sem atividade')
  const publicacao = ActivityPublicationContentSchema.parse(
    materializeActivityManifestContent(atividade.content, () => randomUUID()),
  )
  return {
    aberta: tentativaDoSimulado(publicacao).view(),
    entregue: tentativaDoSimulado(publicacao, {
      attemptId: PLAYER_IDS.attempt,
      respostas: ['opcao-1'],
    }).view(),
  }
}

type Feita = Readonly<{ attemptId: string; state: string; variantId: string }>
function rede(
  { aberta, entregue }: ReturnType<typeof provaDa>,
  formas: readonly (typeof PRIMEIRA)[],
  feitas: readonly Feita[],
) {
  const comecos: string[] = []
  globalThis.fetch = Object.assign(
    async (entrada: RequestInfo | URL, init?: RequestInit) => {
      const url = String(entrada)
      if (url.startsWith('/api/bibliotecas/fichas/'))
        return Response.json({
          activityId: PLAYER_IDS.activity,
          libraryId: PLAYER_IDS.library,
          libraryAccess: {
            libraryId: PLAYER_IDS.library,
            title: 'Simulado',
            description: '',
            libraryLicenseId: PLAYER_IDS.license,
          },
          revisionId: PLAYER_IDS.revision,
          current: true,
          withdrawn: false,
          variants: formas,
          content: aberta.content,
        })
      if (url.startsWith('/api/bibliotecas/tentativas?'))
        return Response.json(
          feitas.map((feita) => ({
            ...feita,
            activityId: PLAYER_IDS.activity,
            libraryId: PLAYER_IDS.library,
            activityTitle: aberta.content.title,
            sharedSessionId: null,
            updatedAt: '2027-02-01T13:00:00.000Z',
          })),
        )
      if (url === '/api/bibliotecas/tentativas' && init?.method === 'POST') {
        comecos.push(JSON.parse(String(init.body)).variantId)
        return Response.json({ ...aberta, attempt: { ...aberta.attempt, id: NOVA } })
      }
      if (url === `/api/bibliotecas/tentativas/${PLAYER_IDS.attempt}`)
        return Response.json(entregue)
      return Response.json({}, { status: 404 })
    },
    { preconnect: originalFetch.preconnect },
  )
  return comecos
}
const ficha = (faixa: (typeof FAIXAS)[number]) =>
  renderNaFaixa(faixa)(
    <ActivitySheet
      subjectKey="child"
      activityId={PLAYER_IDS.activity}
      revisionId={PLAYER_IDS.revision}
      libraryId={PLAYER_IDS.library}
    />,
  )
/** Os botões pelo texto: a busca por papel relê a página inteira e fica lenta nas provas longas. */
const botao = (nome: string) =>
  [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === nome) ?? null
async function esperarBotao(nome: string) {
  for (let i = 0; i < 200 && !botao(nome); i++)
    await act(() => new Promise((ok) => setTimeout(ok, 5)))
  const achado = botao(nome)
  if (!achado) throw Error(`Botão ausente: ${nome}`)
  return achado
}
async function abriuANova() {
  for (let i = 0; i < 60 && !pushes.length; i++) await new Promise((ok) => setTimeout(ok, 5))
  expect(pushes.splice(0)).toEqual([`/bibliotecas/tentativa/${NOVA}?rodada=1`])
}
const feita = (variantId: string): Feita => ({ attemptId: ANTIGA, state: 'completed', variantId })

for (const faixa of FAIXAS)
  test(`${faixa}: uma forma diz "Fazer de novo"; duas dizem "Fazer outra prova", na ficha e no resultado`, async () => {
    const prova = provaDa(faixa)
    for (const [formas, nome, outro, esperada] of [
      [[PRIMEIRA], 'Fazer de novo', 'Fazer outra prova', PRIMEIRA.id],
      [[PRIMEIRA, SEGUNDA], 'Fazer outra prova', 'Fazer de novo', SEGUNDA.id],
    ] as const) {
      // Sem entrega: só o Começar.
      rede(prova, formas, [])
      ficha(faixa)
      await esperarBotao('Começar')
      expect(botao(nome) === null).toBe(true)
      cleanup()

      const daFicha = rede(prova, formas, [feita(PRIMEIRA.id)])
      ficha(faixa)
      await esperarBotao('Ver o resultado')
      expect(botao(outro) === null).toBe(true)
      fireEvent.click(await esperarBotao(nome))
      await abriuANova()
      expect(daFicha).toEqual([esperada])
      cleanup()

      const doResultado = rede(prova, formas, [feita(PRIMEIRA.id)])
      renderNaFaixa(faixa)(<AttemptPlayer attemptId={PLAYER_IDS.attempt} />)
      await esperarBotao('Ver a correção')
      fireEvent.click(await esperarBotao(nome))
      await abriuANova()
      expect(doResultado).toEqual([esperada])
      cleanup()
    }

    // Com a segunda aberta, o topo da ficha diz o nome dela.
    rede(
      prova,
      [PRIMEIRA, SEGUNDA],
      [{ attemptId: PLAYER_IDS.attempt, state: 'paused', variantId: SEGUNDA.id }],
    )
    ficha(faixa)
    await esperarBotao('Continuar')
    // O simulado do Explorador tem uma forma só e um nome curto fixo.
    if (faixa !== 'explorador')
      expect(document.body.textContent?.includes(SEGUNDA.title)).toBe(true)
  })
