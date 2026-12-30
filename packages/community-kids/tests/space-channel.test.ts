import { describe, expect, test } from 'bun:test'
import {
  canaisVisiveis,
  pickInitialChannel,
  podeVerFotosDoArquipelago,
  WALL_CHANNEL_SLUG,
} from '../src/components/kids/space-channel'

describe('Fotos do Arquipélago no Clube', () => {
  const fotos = { slug: 'fotos-do-arquipelago' }
  const geral = { slug: 'geral' }
  const canais = [fotos, geral]
  const clube = 'clube-dos-criadores'
  test('apenas quem administra vê Fotos, sem mudar a ordem', () => {
    for (const role of ['admin', 'superadmin']) {
      expect(canaisVisiveis(canais, clube, podeVerFotosDoArquipelago({ role }))).toEqual(canais)
      expect(podeVerFotosDoArquipelago({ role, activeProfile: {} })).toBe(false)
      expect(podeVerFotosDoArquipelago({ role, kids: {} })).toBe(false)
    }
  })
  test('não abre Fotos por padrão nem oferece o canal à equipe sem papel administrativo', () => {
    for (const session of [null, { role: 'staff' }, { role: 'member' }, { role: 'support' }]) {
      const permitidos = canaisVisiveis(canais, clube, podeVerFotosDoArquipelago(session))
      expect(permitidos).toEqual([geral])
      expect(pickInitialChannel(permitidos, 'forum')).toBe(geral)
    }
    expect(pickInitialChannel(canaisVisiveis([fotos], clube, false), 'forum')).toBeNull()
    expect(canaisVisiveis(canais, 'mural-dos-criadores', false)).toEqual(canais)
    expect(canais).toEqual([fotos, geral])
  })
})

describe('pickInitialChannel', () => {
  test('forum usa o primeiro canal da ordenacao', () => {
    const channels = [{ slug: 'geral' }, { slug: WALL_CHANNEL_SLUG }]
    expect(pickInitialChannel(channels, 'forum')).toEqual({ slug: 'geral' })
  })

  test('mural usa o canal parede mesmo quando outro vem antes', () => {
    const channels = [{ slug: 'avisos' }, { slug: WALL_CHANNEL_SLUG }]
    expect(pickInitialChannel(channels, 'wall')).toEqual({ slug: WALL_CHANNEL_SLUG })
  })

  // Sem o `parede` na resposta do hub, o mural abre o primeiro canal que veio.
  test('mural sem parede abre o primeiro canal; sem canal nenhum, nada', () => {
    expect(pickInitialChannel([{ slug: 'anos-finais' }], 'wall')).toEqual({ slug: 'anos-finais' })
    expect(pickInitialChannel([], 'wall')).toBeNull()
  })
})
