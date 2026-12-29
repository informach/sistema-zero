import { describe, expect, it } from 'bun:test'
import { NAV_ITEMS, type NavItem, openGroupFor, visibleChildren } from '../src/components/kids/nav'

const item = (href: string): NavItem => {
  const found = NAV_ITEMS.find((nav) => nav.href === href)
  if (!found) throw new Error(`sem item ${href}`)
  return found
}
const rotulos = (href: string, tools: Parameters<typeof visibleChildren>[1]) =>
  visibleChildren(item(href), tools).map((child) => child.label)

describe('o que o menu oferece', () => {
  it('mostra só as ferramentas que a criança pode abrir', () => {
    // A régua é a mesma da página de destino: o menu não leva a porta trancada.
    expect(rotulos('/criar', ['estudio-completo', 'pinta'])).toEqual([
      'Minhas criações',
      'Estúdio',
      'Pinta',
    ])
  })

  it('sobrando só a página da parte, NÃO há lista a abrir', () => {
    // A criança Faísca ainda não tem ferramenta nenhuma. Um accordion de um item só
    // cobraria um clique a mais de quem mais precisa do caminho curto: o item volta a
    // ser um link direto para a página.
    expect(rotulos('/criar', [])).toEqual([])
  })

  it('sem o dado de posse, mostra TODAS (fail-open)', () => {
    // Um soluço de rede não pode encolher o menu na cara da criança; a página de
    // destino já tem a tela de "tente de novo".
    expect(rotulos('/criar', null)).toEqual([
      'Minhas criações',
      'Estúdio',
      'Pinta',
      'Pensa',
      'Molda',
      'Sonora',
      'Meu Computador',
    ])
  })

  it('Meu espaço e Comunidade não dependem de posse', () => {
    expect(rotulos('/perfil', [])).toEqual(['Meu perfil', 'Meu personagem', 'Meu quarto'])
    expect(rotulos('/comunidade', [])).toEqual([
      'Nossa turma',
      'Mural dos Criadores',
      'Clube dos Criadores',
    ])
  })

  it('Início e Trilhas continuam links simples', () => {
    expect(visibleChildren(item('/'), null)).toEqual([])
    expect(visibleChildren(item('/trilhas'), null)).toEqual([])
  })
})

describe('qual grupo fica aberto', () => {
  it('por padrão, o da página em que a criança está', () => {
    // É o que devolve o atalho: no Estúdio, o Pinta fica a UM clique.
    expect(openGroupFor('/estudio')).toBe('/criar')
    expect(openGroupFor('/pinta')).toBe('/criar')
    expect(openGroupFor('/quarto')).toBe('/perfil')
    expect(openGroupFor('/mural-dos-criadores')).toBe('/comunidade')
  })

  it('a escolha da criança vence enquanto ela não navega', () => {
    expect(openGroupFor('/estudio', '/perfil')).toBe('/perfil')
    // `null` = ela fechou o grupo da página, e ele continua fechado.
    expect(openGroupFor('/estudio', null)).toBeNull()
  })

  it('fora de qualquer seção, nenhum grupo abre', () => {
    // Os Recados voltam para a Comunidade pela setinha, mas não acendem o menu — e
    // também não devem abrir o grupo dela.
    expect(openGroupFor('/recados')).toBeNull()
  })

  it('em Trilhas e no Início não há grupo a abrir', () => {
    expect(openGroupFor('/')).toBe('/')
    expect(openGroupFor('/trilhas')).toBe('/trilhas')
    // A página do curso acende Trilhas.
    expect(openGroupFor('/cursos/um-curso')).toBe('/trilhas')
  })
})
