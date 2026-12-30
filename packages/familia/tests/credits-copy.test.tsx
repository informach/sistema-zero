import { describe, expect, test } from 'bun:test'
import type { AiCreditsView } from '@sistemazero/core/ai-credits'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  AI_DISCLOSURE,
  AiCreditsPanel,
  CREDIT_USES,
} from '../src/components/community/profile/ai-credits-panel'
import { PublicProfileSettings } from '../src/components/community/public-profile-settings'

/**
 * Os créditos do Zappy e do Pensa em Meu perfil (20/10/2026): o que gasta crédito, o aviso de
 * transparência, a frase de "até renovar" uma vez só e o subtítulo fiel ao que a jornada liberou.
 */

const view = (over: Partial<AiCreditsView> = {}): AiCreditsView => ({
  unlimited: false,
  dayLimit: 10,
  dayRemaining: 6,
  monthLimit: 100,
  monthRemaining: 60,
  monthRenewsOn: '2026-11-01',
  ...over,
})

const RENEW = 'só sem a ajuda do Zappy até renovar'
const count = (html: string, part: string) => html.split(part).length - 1

test('preferências públicas remetem ao apelido único e não oferecem nome público paralelo', () => {
  const html = renderToStaticMarkup(
    <PublicProfileSettings
      initial={{ displayName: 'Nome Legado Privado', publicEnabled: true, voiceEnabled: false }}
      viewerId="adult"
      readOnly={false}
      ai={null}
    />,
  )
  expect(html).toContain('href="/boas-vindas?de=apelido"')
  expect(html).toContain('Conferir ou alterar meu apelido')
  expect(html).not.toContain('Nome Legado Privado')
  expect(html).not.toContain('id="displayName"')
})

describe('painel de créditos', () => {
  test('diz o que gasta crédito, inclusive o Mural e o Pro, e traz o aviso de transparência', () => {
    const html = renderToStaticMarkup(<AiCreditsPanel credits={view()} />)
    expect(html).toContain(CREDIT_USES)
    expect(CREDIT_USES).toContain('A descrição automática ao publicar no Mural também usa')
    expect(CREDIT_USES).toContain('construir com o Zappy no modo Pro')
    expect(CREDIT_USES).toContain('Registrar e organizar suas ideias no Pensa não gasta créditos.')
    expect(html).toContain(AI_DISCLOSURE)
    expect(AI_DISCLOSURE).toContain('assistente virtual')
    expect(count(html, RENEW)).toBe(1)
  })

  test('esgotado, o "até renovar" aparece uma vez só (no aviso)', () => {
    const html = renderToStaticMarkup(<AiCreditsPanel credits={view({ dayRemaining: 0 })} />)
    expect(html).toContain('Os créditos de hoje acabaram.')
    expect(count(html, RENEW)).toBe(1)
  })
})

describe('subtítulo de Créditos e voz', () => {
  const render = (pensaUnlocked: boolean) =>
    renderToStaticMarkup(
      <PublicProfileSettings
        initial={null}
        viewerId="viewer-1"
        readOnly={false}
        ai={{ credits: view(), voiceConfigured: false, pensaUnlocked }}
      />,
    )

  test('com o Pensa liberado, promete o Zappy e o Pensa', () => {
    expect(render(true)).toContain(
      'A ajuda do Zappy no Estúdio e no Pensa está disponível para sua conta. Aqui você vê quantos créditos restam.',
    )
  })

  test('sem o Pensa, não o promete', () => {
    const html = render(false)
    expect(html).toContain(
      'A ajuda do Zappy no Estúdio está disponível para sua conta. Aqui você vê quantos créditos restam.',
    )
    expect(html).not.toContain('e o Pensa já estão liberados')
  })
})
