import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { CLASSIC_SHELL_HOST_PATH } from '@sistemazero/member-shell/lib/studio-classic-shell-host'
import nextConfig from '../next.config'

/**
 * A4: a aula da professora roda no Escola com a régua da aula do Família (vídeo, bloco interativo
 * em `srcdoc`, Estúdio, Pinta e Molda), e a folha do app é a gerada com o tema das aulas.
 */
type Rule = { source: string; headers: { key: string; value: string }[] }
const rules = (await nextConfig.headers?.()) as Rule[]
const csp = rules
  .find((rule) => rule.source === '/:path*')
  ?.headers.find((header) => header.key === 'Content-Security-Policy')?.value

describe('A4: a CSP e a folha da aula no Escola', () => {
  test('a CSP base do app abre o que a aula usa e mantém os ganhos duros', () => {
    expect(csp).toContain(
      "frame-src 'self' blob: https://www.youtube-nocookie.com https://player.vimeo.com",
    )
    expect(csp).toContain("media-src 'self' blob: data: https:")
    expect(csp).toContain("'wasm-unsafe-eval'")
    expect(csp).toContain("object-src 'none'")
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).toContain("form-action 'self'")
  })

  // Revisão da A4: a fala (voz para texto) não funciona no Escola (sem `VOICE_INPUT_ENABLED` e sem
  // `OPENROUTER_API_KEY`, e o player não liga `voiceInput`). O microfone fica fechado, como na A1.
  test('o microfone e a câmera ficam fechados no Escola', () => {
    const permissions = rules
      .find((rule) => rule.source === '/:path*')
      ?.headers.find((header) => header.key === 'Permissions-Policy')?.value
    expect(permissions).toBe('camera=(), microphone=(), geolocation=()')
  })

  test('só a casca da prévia do Clássico aceita a própria origem, na última regra', () => {
    const last = rules.at(-1)
    expect(last?.source).toBe(CLASSIC_SHELL_HOST_PATH)
    expect(last?.headers.find((header) => header.key === 'x-frame-options')?.value).toBe(
      'SAMEORIGIN',
    )
  })

  test('o layout usa a folha gerada, e o globals.css traz os pares de cada editor', () => {
    const app = join(import.meta.dir, '..', 'src', 'app')
    expect(readFileSync(join(app, 'layout.tsx'), 'utf8')).toContain(
      "import './globals.generated.css'",
    )
    const css = readFileSync(join(app, 'globals.css'), 'utf8')
    for (const piece of [
      '@import "../../../studio/src/styles/studio.css"',
      '@import "../../../pinta/src/styles/pinta.css"',
      '@import "../../../molda/src/styles/molda.css"',
      '@import "../../../member-shell/src/styles/scene.css"',
      '@import "@sistemazero/ui/theme-kids.css"',
      '@source "../../../member-shell/src"',
      '@source "../../../studio/src"',
    ])
      expect({ piece, presente: css.includes(piece) }).toEqual({ piece, presente: true })
    // Os @import vêm antes de qualquer @source (depois, o CSS os descarta em silêncio).
    const semComentarios = css.replace(/\/\*[\s\S]*?\*\//g, '')
    expect(semComentarios.lastIndexOf('@import')).toBeLessThan(semComentarios.indexOf('@source'))
  })
})

// Trilhas por faixa (U3): a Jornada saiu do Escola. O link salvo (a área, o curso e a aula) leva às
// Trilhas com o mesmo slug e o mesmo id, de forma permanente (308).
describe('os endereços antigos da Jornada', () => {
  test('/jornada e tudo debaixo dela vão para /trilhas, permanentes', async () => {
    expect(await nextConfig.redirects?.()).toEqual([
      { source: '/jornada', destination: '/trilhas', permanent: true },
      { source: '/jornada/:path*', destination: '/trilhas/:path*', permanent: true },
    ])
  })
})
