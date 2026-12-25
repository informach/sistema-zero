import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { AvatarConfiguratorClient } from '../src/components/cosmetics/avatar3d/configurator-client'

/** No celular a mesa do personagem não tem o menu: o Voltar aparece já enquanto o 3D baixa. */
test('enquanto o personagem abre, o Voltar já diz para onde vai', () => {
  const abrindo = (por: Parameters<typeof AvatarConfiguratorClient>[0]) =>
    renderToStaticMarkup(<AvatarConfiguratorClient {...por} />)
  expect(abrindo({ returnTo: '/perfil' })).toContain('aria-label="Voltar para Meu espaço"')
  expect(abrindo({ returnTo: '/' })).toContain('aria-label="Voltar para o Início"')
  expect(abrindo({ returnTo: '/perfil', onReturn: () => {} })).toContain(
    'aria-label="Voltar ao jogo"',
  )
  expect(abrindo({ returnTo: '/perfil', skin: 'adult' })).not.toContain('aria-label="Voltar')
})
