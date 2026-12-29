import { expect, test } from 'bun:test'
import { NAV_ITEMS, PROFILE_LINKS, visibleCommunityNav } from '../src/components/community/nav'

test('Arquipélago (no menu do perfil) só aparece quando o serviço libera o público adulto', () => {
  expect(NAV_ITEMS.some((item) => item.href === '/arquipelago')).toBe(false)
  expect(
    visibleCommunityNav(PROFILE_LINKS, false).some((item) => item.href === '/arquipelago'),
  ).toBe(false)
  expect(
    visibleCommunityNav(PROFILE_LINKS, true).some((item) => item.href === '/arquipelago'),
  ).toBe(true)
})
