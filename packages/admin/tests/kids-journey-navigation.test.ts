import { expect, test } from 'bun:test'
import {
  activeHref,
  canAccessSection,
  hrefForPlatform,
  pathIsPlatformScoped,
  visibleGroups,
} from '../src/components/admin/nav'

const path = '/admin/professor/jornada'

test('one Jornada entry reaches the single editor in both lenses, readable by staff (J6)', () => {
  for (const role of ['superadmin', 'admin', 'staff']) {
    const items = visibleGroups(role).flatMap((group) => group.items)
    const jornada = items.find((item) => item.href === path)
    expect(jornada?.label).toBe('Jornada')
    expect(jornada && hrefForPlatform(jornada, 'kids')).toBe(path)
    expect(jornada && hrefForPlatform(jornada, 'adult')).toBe(path)
    expect(canAccessSection(role, path)).toBe(true)
    expect(canAccessSection(role, '/admin/professor/jornada-adulta')).toBe(true)
  }
})

test('the single editor keeps its active navigation and does not follow the lens', () => {
  expect(activeHref(path)).toBe(path)
  expect(activeHref('/admin/professor/jornada-kids')).toBe(path)
  expect(pathIsPlatformScoped(path)).toBe(false)
})
