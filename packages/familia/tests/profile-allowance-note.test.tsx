import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { ProfileAllowanceNote } from '../src/app/(app)/minha-familia/profile-allowance-note'

/**
 * O perfil extra no teto (lote 15, contrato `docs/familias-e-escolas/contratos/lote-15-planos.md`):
 * o recado da Família sobre o limite de perfis. A régua da oferta (`extraProfileOffer`, o preço lido
 * do catálogo) continua no Kids, com a tela Planos (`packages/community-kids/tests/conta-planos.test.tsx`);
 * os Planos abrem pela ponte `/kids/...` do Família.
 */
const text = (value: string) => value.replace(/\u00a0/g, ' ')
const page = () => text(document.body.textContent ?? '')

describe('lote 15: o perfil extra no teto (Família)', () => {
  test('com o plano ativo e abaixo do limite: "Incluir um perfil extra", com o preço da oferta', () => {
    render(
      <ProfileAllowanceNote
        allowance={{ kind: 'limited', maxProfiles: 2 }}
        profilesCount={2}
        extraProfile={{ priceText: 'R$ 39,90 por mês' }}
      />,
    )
    expect(page()).toContain(
      'Você usou todos os 2 perfis do seu plano. Cada criança a mais entra com um perfil extra, por R$ 39,90 por mês.',
    )
    expect(screen.getByRole('link', { name: 'Incluir um perfil extra' }).getAttribute('href')).toBe(
      '/kids/pais/conta/planos',
    )
  })
  test('sem plano ou no limite de perfis extras: o recado de antes', () => {
    render(
      <ProfileAllowanceNote allowance={{ kind: 'limited', maxProfiles: 2 }} profilesCount={2} />,
    )
    expect(screen.queryByRole('link', { name: 'Incluir um perfil extra' }) === null).toBe(true)
    expect(page()).toContain('fale com a gente no Atendimento')
    expect(
      screen.getByRole('link', { name: 'fale com a gente no Atendimento' }).getAttribute('href'),
    ).toBe('/ajuda')
  })
})
