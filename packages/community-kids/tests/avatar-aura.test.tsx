import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { readStylesheet } from '../../ui/scripts/read-stylesheet.mjs'
import { AvatarWithAura } from '../src/components/kids/avatar-with-aura'
import { tierInfo } from '../src/lib/league-info'

/**
 * Trilhas por faixa (G1 e U1): a cor em volta do avatar é a divisão da liga da semana, no lugar do
 * posto da Jornada. O anel é uma sombra no próprio avatar.
 */
describe('AvatarWithAura', () => {
  test('com a divisão, o anel na cor dela; a forma do className continua (sombra segue o raio)', () => {
    const html = renderToStaticMarkup(
      <AvatarWithAura
        photoUrl="https://cdn.exemplo/lia.png"
        name="Lia"
        division="ouro"
        size="xl"
        className="rounded-[1.5rem]"
        label="Avatar de Lia"
      />,
    )
    expect(html).toContain('kids-aura kids-aura-xl')
    expect(html).toContain('rounded-[1.5rem]')
    expect(html).toContain(`--kids-aura-cor:${tierInfo('ouro').color}`)
    expect(html).toContain('aria-label="Avatar de Lia"')
  })

  test('sem divisão, ou com uma divisão que este app não conhece, sem anel', () => {
    for (const division of [undefined, null, 'divisao-nova-do-servidor']) {
      const html = renderToStaticMarkup(
        <AvatarWithAura photoUrl={null} name="Lia" division={division} />,
      )
      expect(html).not.toContain('kids-aura')
      expect(html).not.toContain('--kids-aura-cor')
    }
  })

  test('o anel tem regra por tamanho no tema', () => {
    const css = readStylesheet(join(import.meta.dir, '..', 'src', 'app', 'globals.css'))
    for (const rule of ['.kids-aura {', '.kids-aura-sm {', '.kids-aura-lg {', '.kids-aura-xl {'])
      expect(css).toContain(rule)
    // No vidro, o fio de dentro do vidro continua junto com o anel.
    expect(css).toContain('.kids-aura.kids-marca-vidro {')
  })
})
