import { describe, expect, test } from 'bun:test'
import type { CreatorCapability } from '@sistemazero/core/creator-tools'
import { renderToStaticMarkup } from 'react-dom/server'
import { ToolNotice } from '../src/components/community/tool-notice'
import {
  type CreativeToolKey,
  type ToolAccessState,
  toolInBand,
  toolLock,
  toolLockReason,
} from '../src/lib/tool-lock'

/**
 * A ferramenta fechada explica o motivo (Trilhas por faixa, T8): sem licença, a oferta de
 * continuidade (ou que ela volta a abrir, se já faz parte das ferramentas); sem a ferramenta na
 * faixa Realizador (só se a equipe editar a política); o Estúdio livre sem bloco conquistado nos
 * cursos. A régua é a MESMA do quadro `/criar`.
 */

const ALL_ACCESS = { 'estudio-completo': true, pinta: true, molda: true, pensa: true }
const REALIZADOR: CreatorCapability[] = [
  'studio',
  'pinta',
  'pinta-complete',
  'molda',
  'molda-intermediate',
  'molda-professional',
  'pensa',
  'ai',
  'bridge',
  'pro',
]

const tools = (capabilities: CreatorCapability[] = REALIZADOR) => ({
  band: 'realizador' as const,
  capabilities,
  upcoming: [],
  catalog: 'earned' as const,
})

const state = (over: Partial<ToolAccessState> = {}): ToolAccessState => ({
  access: ALL_ACCESS,
  tools: tools(),
  tier: { hasPalette: true, pro: true },
  ...over,
})

describe('toolLockReason (a régua do /criar e das páginas)', () => {
  test('sem a licença é plano, antes de olhar a faixa', () => {
    expect(toolLockReason('pinta', state({ access: { ...ALL_ACCESS, pinta: false } }))).toBe('plan')
    expect(toolLockReason('estudio-pro', state({ access: {} }))).toBe('plan')
  })

  test('o Realizador padrão abre tudo', () => {
    for (const tool of ['estudio', 'pinta', 'molda', 'pensa', 'estudio-pro'] as CreativeToolKey[])
      expect(toolLockReason(tool, state())).toBeNull()
  })

  test('a faixa limita recursos próprios; o quadro manual do Pensa independe do Zappy', () => {
    const semIa = state({ tools: tools(['studio', 'pinta', 'molda', 'pensa', 'pro']) })
    expect(toolLockReason('pensa', semIa)).toBeNull()
    expect(toolLockReason('pinta', semIa)).toBeNull()
    expect(toolLockReason('molda', state({ tools: tools(['studio']) }))).toBe('band')
    expect(toolLockReason('estudio-pro', state({ tier: { hasPalette: true, pro: false } }))).toBe(
      'band',
    )
  })

  test('o Estúdio sem bloco conquistado pede os cursos', () => {
    const semBlocos = state({ tier: { hasPalette: false, pro: true } })
    expect(toolLockReason('estudio', semBlocos)).toBe('no-blocks')
    expect(toolLockReason('estudio-pro', semBlocos)).toBe('no-blocks')
  })
})

describe('toolLock (o que o ToolNotice recebe)', () => {
  test('o Pensa fechado conserva o acesso aos quadros guardados', () => {
    const html = renderToStaticMarkup(
      <ToolNotice tool="pensa" lock={{ reason: 'plan', earned: true }} />,
    )
    expect(html).toContain('href="/criar/acervo/pensa"')
    expect(html).toContain('Ver criações guardadas')
  })
  test('plano com a ferramenta na faixa: volta a abrir', () => {
    expect(toolLock('estudio', state({ access: {} }))).toEqual({ reason: 'plan', earned: true })
    expect(toolInBand('pensa', tools([]))).toBe(true)
  })

  test('plano sem a ferramenta na faixa: sem promessa de volta', () => {
    expect(toolLock('pinta', state({ access: {}, tools: tools(['studio']) }))).toEqual({
      reason: 'plan',
      earned: false,
    })
  })

  test('nada fecha: sem cadeado', () => {
    expect(toolLock('pinta', state())).toBeNull()
  })
})

const notice = (tool: CreativeToolKey, value: ToolAccessState) =>
  renderToStaticMarkup(<ToolNotice tool={tool} lock={toolLock(tool, value)} />)

describe('ToolNotice por motivo', () => {
  test('plano com a ferramenta na faixa: volta a abrir com a assinatura', () => {
    const html = notice('estudio', state({ access: {} }))
    expect(html).toContain(
      'Criar à vontade no Estúdio faz parte do pacote da família. Com a assinatura, ele volta a abrir na sua conta, com o que você já fez.',
    )
    expect(html).toContain('Ver o pacote da família')
  })

  test('plano sem a ferramenta na faixa: o pacote e o botão para o cadeado do pacote', () => {
    const html = notice('pinta', state({ access: {}, tools: tools(['studio']) }))
    expect(html).toContain(
      'Criar à vontade no Pinta faz parte do pacote da família. Com ele, a ferramenta abre na sua conta.',
    )
    expect(html).not.toContain('Com a assinatura, ele')
    expect(html).toContain('href="/pacote?ferramenta=pinta"')
    expect(html).not.toContain('target="_blank"')
    expect(html).not.toContain('comunidade-dos-criadores')
  })

  test('plano do Estúdio Pro leva ao cadeado com a própria ferramenta', () => {
    expect(notice('estudio-pro', state({ access: {} }))).toContain(
      'href="/pacote?ferramenta=estudio-pro"',
    )
  })

  test('faixa: a ferramenta não está liberada para o Realizador, sem oferta', () => {
    const html = notice('molda', state({ tools: tools(['studio']) }))
    expect(html).toContain(
      'O Molda não está liberado para a faixa Realizador agora. Fale com a equipe se precisar dele.',
    )
    expect(html).not.toContain('Ver o pacote da família')
  })

  test('sem blocos: os cursos dão os primeiros, com o atalho para os cursos', () => {
    const html = notice('estudio', state({ tier: { hasPalette: false, pro: true } }))
    expect(html).toContain(
      'O Estúdio usa os blocos que você conquista nos cursos. Termine um curso para ganhar os primeiros.',
    )
    expect(html).toContain('href="/aprender"')
    expect(html).not.toContain('jornada')
  })

  test('sem motivo fica no recado genérico, sem botão de oferta', () => {
    const html = renderToStaticMarkup(<ToolNotice tool="molda" />)
    expect(html).toContain('Esta ferramenta ainda não está liberada para sua conta.')
    expect(html).not.toContain('Ver o pacote da família')
    expect(html).toContain('href="/criar"')
  })

  test('consulta indisponível e suporte somente-leitura não mostram motivo', () => {
    const lock = toolLock('pinta', state({ access: {} }))
    const unavailable = renderToStaticMarkup(<ToolNotice tool="pinta" lock={lock} unavailable />)
    expect(unavailable).toContain('Não foi possível conferir seu acesso agora.')
    expect(unavailable).not.toContain('Ver o pacote da família')
    const readOnly = renderToStaticMarkup(<ToolNotice tool="pinta" lock={lock} readOnly />)
    expect(readOnly).toContain('modo de consulta')
    expect(readOnly).not.toContain('Ver o pacote da família')
  })
})
