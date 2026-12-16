import { describe, expect, test } from 'bun:test'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  conversaHref,
  FAMILIA_REDIRECTS,
  FAMILIA_ROUTES,
  familiaRedirects,
  recadoDaCriancaHref,
  recadoHref,
  trilhaHref,
} from '../src/lib/familia-routes'

const APP = join(import.meta.dir, '..', 'src', 'app', '(app)')
// O checkout fora da moldura (Mesa da família, lote 6: `/conta/assinar`) mora no grupo `(checkout)`.
const CHECKOUT = join(import.meta.dir, '..', 'src', 'app', '(checkout)')

/** O arquivo da página que o Next serve num caminho, num dos grupos de rotas do app. */
function pageFile(path: string): string | null {
  return pageFileIn(APP, path) ?? pageFileIn(CHECKOUT, path)
}

/** O arquivo da página num grupo (`:param` vira o `[segmento]` da pasta). */
function pageFileIn(root: string, path: string): string | null {
  const parts = path.split('/').filter(Boolean)
  let dir = root
  for (const part of parts) {
    if (part.startsWith(':')) {
      const dynamic = existsSync(dir)
        ? readdirSync(dir).find((name) => /^\[[^.\]]+\]$/.test(name))
        : undefined
      if (!dynamic) return null
      dir = join(dir, dynamic)
    } else dir = join(dir, part)
  }
  const file = join(dir, 'page.tsx')
  return existsSync(file) ? file : null
}

describe('os endereços do Família (proposta de 03/12/2026)', () => {
  test('todo destino do menu e das abas tem página', () => {
    for (const path of Object.values(FAMILIA_ROUTES)) expect(pageFile(path)).not.toBeNull()
  })

  test('cada endereço antigo vai, com 308, para uma página que existe; o antigo não tem página', () => {
    for (const { source, destination } of FAMILIA_REDIRECTS) {
      expect(source.startsWith('/api')).toBe(false)
      expect(pageFile(destination)).not.toBeNull()
      expect(pageFile(source)).toBeNull()
    }
    expect(familiaRedirects().every((entry) => entry.permanent)).toBe(true)
  })

  test('a tabela de redirecionamentos', () => {
    expect(Object.fromEntries(FAMILIA_REDIRECTS.map((r) => [r.source, r.destination]))).toEqual({
      '/cursos': '/aprender',
      '/cursos/trilha/:track': '/aprender/trilhas/:track',
      '/cursos/etapa/:level': '/aprender',
      '/maestrias': '/aprender',
      '/maestrias/:area': '/aprender',
      '/criar/jornada': '/aprender',
      '/criar/jornada/etapa/:level': '/aprender',
      '/criar/jornada/maestrias': '/aprender',
      '/criar/jornada/maestrias/:area': '/aprender',
      '/criar/ferramentas': '/criar',
      '/criar/mural': '/comunidade/mural',
      '/certificados': '/aprender/certificados',
      '/mural-dos-criadores-adulto': '/comunidade/mural',
      '/compras': '/conta/compras',
      '/perfil': '/conta',
      '/minha-familia/nova-crianca': '/minha-familia/criancas/nova',
      '/minha-familia/duplas': '/minha-familia/fazer-junto',
      '/minha-familia/oficinas': '/minha-familia/fazer-junto',
      '/oficinas': '/aprender/oficinas',
      '/progresso': '/aprender/percurso',
      '/desafios': '/comunidade/tema-do-mes',
      '/minha-familia/recados': '/recados',
    })
  })

  test('o next.config.ts usa a tabela', () => {
    const config = readFileSync(join(import.meta.dir, '..', 'next.config.ts'), 'utf8')
    expect(config).toContain('return familiaRedirects()')
  })

  test('os links com parâmetro escapam o segmento', () => {
    expect(trilhaHref('a b')).toBe('/aprender/trilhas/a%20b')
    expect(conversaHref('a/b')).toBe('/comunidade/conversas/a%2Fb')
  })

  test('Mesa da família, lote 5: o Tema do mês e a conversa moram na Comunidade', () => {
    expect(FAMILIA_ROUTES.temaDoMes).toBe('/comunidade/tema-do-mes')
    expect(FAMILIA_ROUTES.ranking).toBe('/ranking')
    expect(pageFile('/comunidade/conversas/:id')).not.toBeNull()
    expect(pageFile('/comunidade/tema-do-mes')).not.toBeNull()
    expect(pageFile('/desafios')).toBeNull()
  })

  test('Mesa da família, lote 6: os recados das crianças moram nos Recados', () => {
    expect(recadoHref('a/b')).toBe('/recados/a%2Fb')
    expect(recadoDaCriancaHref('c 1', 'd/2')).toBe('/recados/crianca/c%201/d%2F2')
    expect(pageFile('/recados')).not.toBeNull()
    expect(pageFile('/recados/:threadId')).not.toBeNull()
    expect(pageFile('/recados/crianca/:childId/:conversaId')).not.toBeNull()
    expect(pageFile('/minha-familia/recados')).toBeNull()
    expect(pageFile('/ajuda')).not.toBeNull()
  })
})
