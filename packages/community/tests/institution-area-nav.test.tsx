import { describe, expect, mock, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { InstitutionSpaceSummaryView } from '@sistemazero/core/institutions'
import { renderToStaticMarkup } from 'react-dom/server'

/**
 * ⭐ O aluno adulto sem vínculo de área não vê nada novo (Famílias e Escolas, lote 19, seção 15.6;
 * regra adotada 91): sem vínculo de coordenação ou profissional numa clínica ou num projeto (só
 * escola, só aluno, nenhum), o layout nem consulta o serviço novo e o menu é exatamente o de hoje.
 *
 * ⚠️ `mock.module` não é isolado por arquivo no bun: o `next/navigation` é o de verdade espalhado,
 * só com o caminho e o roteador trocados (o mesmo molde de `menu-recolhivel.test.tsx`).
 */
const source = (relative: string) => readFileSync(resolve(import.meta.dir, '..', relative), 'utf8')

const navigation = await import('next/navigation')
let pathname = '/cursos'
mock.module('next/navigation', () => ({
  ...navigation,
  usePathname: () => pathname,
  useRouter: () => ({ push() {}, replace() {}, prefetch() {}, back() {}, refresh() {} }),
}))

const area = await import('../src/lib/institution-area')
const { safeReturnPath } = await import('../src/lib/institution-invitation')
const { NAV_ITEMS, institutionNavItem } = await import('../src/components/community/nav')
const { CommunityFrame } = await import('../src/components/community/community-frame')

const CLINIC = '11111111-1111-4111-8111-111111111111'
const PROJECT = '22222222-2222-4222-8222-222222222222'
const SCHOOL = '33333333-3333-4333-8333-333333333333'

const space = (over: Partial<InstitutionSpaceSummaryView> = {}): InstitutionSpaceSummaryView => ({
  id: CLINIC,
  name: 'Clínica Girassol',
  kind: 'clinica',
  status: 'em_uso',
  role: 'coordenacao',
  visit: null,
  viewerName: 'Sílvia Rocha',
  ...over,
})

const user = {
  id: 'conta-1',
  email: 'pessoa@exemplo.com',
  firstName: 'Ana',
  lastName: 'Lima',
  role: 'customer',
  status: 'active',
  avatarUrl: null,
} as unknown as Parameters<typeof CommunityFrame>[0]['user']

function frame(spaces?: readonly InstitutionSpaceSummaryView[] | null, path = '/cursos') {
  pathname = path
  return renderToStaticMarkup(
    <CommunityFrame user={user} banner={null} institutionSpaces={spaces}>
      <p>conteúdo</p>
    </CommunityFrame>,
  )
}

describe('quem tem a área (sessão)', () => {
  test('sem vínculo, só aluno ou só escola: falso; clínica ou projeto com papel da área: verdadeiro', () => {
    expect(area.shouldReadInstitutionSpaces(null)).toBe(false)
    expect(area.shouldReadInstitutionSpaces({})).toBe(false)
    expect(area.shouldReadInstitutionSpaces({ institutions: [] })).toBe(false)
    expect(
      area.shouldReadInstitutionSpaces({
        institutions: [
          { i: SCHOOL, k: 'escola', r: 'gestao' },
          { i: SCHOOL, k: 'escola', r: 'professor' },
          { i: CLINIC, k: 'clinica', r: 'aluno' },
        ],
      }),
    ).toBe(false)
    expect(
      area.shouldReadInstitutionSpaces({
        institutions: [{ i: CLINIC, k: 'clinica', r: 'coordenacao' }],
      }),
    ).toBe(true)
    expect(
      area.shouldReadInstitutionSpaces({
        institutions: [{ i: PROJECT, k: 'parceira', r: 'profissional' }],
      }),
    ).toBe(true)
  })

  test('a sessão de perfil ou do Kids nunca lê, mesmo com o vínculo', () => {
    const institutions = [{ i: CLINIC, k: 'clinica' as const, r: 'coordenacao' as const }]
    expect(
      area.shouldReadInstitutionSpaces({ institutions, activeProfile: { accountId: 'x' } }),
    ).toBe(false)
    expect(area.shouldReadInstitutionSpaces({ institutions, kids: { kind: 'parent' } })).toBe(false)
  })

  test('⭐ sem vínculo de área, o layout NEM chama o serviço novo', async () => {
    const listSpaces = mock(async () => [space()])
    expect(
      await area.readInstitutionSpacesForLayout({ institutions: [] }, listSpaces),
    ).toBeUndefined()
    expect(
      await area.readInstitutionSpacesForLayout(
        { institutions: [{ i: SCHOOL, k: 'escola', r: 'coordenacao' }] },
        listSpaces,
      ),
    ).toBeUndefined()
    expect(await area.readInstitutionSpacesForLayout(null, listSpaces)).toBeUndefined()
    expect(listSpaces).not.toHaveBeenCalled()

    const institutions = [{ i: CLINIC, k: 'clinica' as const, r: 'coordenacao' as const }]
    expect(await area.readInstitutionSpacesForLayout({ institutions }, listSpaces)).toEqual([
      space(),
    ])
    expect(listSpaces).toHaveBeenCalledTimes(1)
    const failing = mock(async (): Promise<InstitutionSpaceSummaryView[] | null> => {
      throw new Error('rede')
    })
    expect(await area.readInstitutionSpacesForLayout({ institutions }, failing)).toBeNull()
  })

  test('o layout do grupo logado passa pela régua e pelo prazo do shell', () => {
    const layout = source('src/app/(app)/layout.tsx')
    expect(layout).toContain(
      'readInstitutionSpacesForLayout(session, shell.institutionSpace.listSpaces)',
    )
    expect(layout).toContain('institutionSpaces={institutionSpaces}')
  })
})

describe('o menu do aluno', () => {
  test('⭐ sem vínculo, o menu é exatamente o de hoje (nada de área)', () => {
    expect(institutionNavItem(undefined)).toBeNull()
    expect(institutionNavItem([])).toBeNull()
    const semProp = renderToStaticMarkup(
      <CommunityFrame user={user} banner={null}>
        <p>conteúdo</p>
      </CommunityFrame>,
    )
    pathname = '/cursos'
    expect(frame(undefined)).toBe(semProp)
    expect(semProp).not.toContain('/instituicao')
    expect(semProp).not.toContain('Área da instituição')
    // Os itens de hoje continuam todos, na ordem.
    const hrefs = NAV_ITEMS.filter((item) => item.href !== '/arquipelago').map((item) => item.href)
    let last = -1
    for (const href of hrefs) {
      const at = semProp.indexOf(`href="${href}"`)
      expect(at > last).toBe(true)
      last = at
    }
  })

  test('com uma clínica, o item com o nome dela leva a /instituicao/<id>, antes de Recados', () => {
    const html = frame([space()])
    const aside = html.slice(html.indexOf('<aside id="community-sidebar"'))
    const item = aside.indexOf(`href="/instituicao/${CLINIC}"`)
    expect(item > 0).toBe(true)
    expect(aside.indexOf('Clínica Girassol') > item).toBe(true)
    expect(aside.indexOf('href="/recados"') > item).toBe(true)
  })

  test('com duas, ou com a leitura falha, "Área da instituição" e /instituicao', () => {
    expect(
      institutionNavItem([space(), space({ id: PROJECT, name: 'Projeto Sol', kind: 'parceira' })]),
    ).toMatchObject({ label: 'Área da instituição', href: '/instituicao' })
    expect(institutionNavItem(null)).toMatchObject({
      label: 'Área da instituição',
      href: '/instituicao',
    })
    expect(frame(null)).toContain('href="/instituicao"')
  })
})

describe('o login volta para a área', () => {
  test('safeReturnPath aceita /instituicao e recusa /instituicaoX', () => {
    for (const ok of [
      '/instituicao',
      `/instituicao/${CLINIC}`,
      `/instituicao/${CLINIC}/criancas`,
      '/instituicao?x=1',
    ])
      expect(safeReturnPath(ok)).toBe(ok)
    for (const bad of [
      '/instituicaoX',
      '/instituicao-falsa',
      '/instituicao/../cursos',
      '//instituicao',
    ])
      expect(safeReturnPath(bad)).toBeNull()
  })

  test('a régua do caminho da área e o aviso do login', () => {
    expect(area.isInstitutionAreaPath('/instituicao')).toBe(true)
    expect(area.isInstitutionAreaPath(`/instituicao/${CLINIC}`)).toBe(true)
    expect(area.isInstitutionAreaPath('/instituicaoX')).toBe(false)
    expect(area.isInstitutionAreaPath(null)).toBe(false)
    expect(source('src/app/(auth)/login/page.tsx')).toContain('AREA_TEXTS.loginNotice')
  })

  test('/instituicao é protegido no proxy e o login leva o destino; o convite segue público', () => {
    const proxy = source('src/proxy.ts')
    expect(proxy).toContain("'/instituicao',")
    expect(proxy).toContain("loginReturnPrefixes: ['/instituicao']")
    expect(proxy).not.toContain("'/convite")
  })
})

describe('as réguas da moldura', () => {
  test('o link das famílias, as iniciais, o papel e a situação', () => {
    expect(area.familyLink('https://sistemazero.com.br/', 'GIRASSOL-CRIAR')).toBe(
      'https://sistemazero.com.br/codigo/GIRASSOL-CRIAR',
    )
    expect(area.familyLink(undefined, 'GIRASSOL-CRIAR')).toBeNull()
    expect(area.familyLink('https://sistemazero.com.br', null)).toBeNull()
    expect(area.areaInitials('Clínica Girassol')).toBe('CG')
    expect(area.areaRoleLabel('coordenacao')).toBe('Coordenação')
    expect(area.areaRoleLabel('profissional')).toBe('Profissional')
    expect(area.areaRoleLabel(null)).toBe('Equipe do Sistema Zero')
    expect(area.chooseCardLine({ kind: 'parceira', role: 'profissional' })).toBe(
      'Projeto educativo · Profissional',
    )
    expect(area.areaStatusText('em_uso')).toBeNull()
    expect(area.areaStatusText('pausada')).toContain('O espaço está pausado')
  })
})
